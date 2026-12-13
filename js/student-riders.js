import {contact,touchdown} from './ride-takeover.js';
import {studentRideSites} from './student-ride-routes.js';
import {prepareActivity,sampleActivity} from './campus-activity.js';
import {createCampusWalkerFactory} from './campus-person.js';
import {parkedRideMesh} from './parked-ride-model.js';
import {parkedCarBlocks} from './parked-cars.js';
import {poseFallen} from './campus-person.js';
import {planFall,fallHead} from './pedestrian-fall.js';
import {intersection} from './scooter-encounters.js';

const pickupRadius=4;
const turnAngle=(from,to)=>Math.atan2(Math.sin(to-from),Math.cos(to-from));
const clamp01=n=>Math.max(0,Math.min(1,n));
function beat(t,a,b) {
  const k=clamp01((t-a)/(b-a));
  return k*k*(3-2*k);
}

// Each outfit shares its geometry across campus. Only nearby students' joints
// are posed and drawn; the orange bikes and scooters each cost one draw call.
function cloneOutfit(template,label) {
  const figure=template.figure.clone();
  const joint=part=>figure.children[template.figure.children.indexOf(part)];
  const torso=joint(template.torso);
  const limbs=template.limbs.map(({leg,arm,side})=>{
    const thigh=joint(leg);
    return {leg:thigh,knee:thigh.children[0],arm:joint(arm),side};
  });
  figure.scale.setScalar(1);
  figure.name=label;
  figure.traverse(obj=>{obj.castShadow=false;});
  return {figure,torso,limbs};
}

function ridePose(actor,time) {
  const {kind,torso,limbs}=actor;
  const bike=kind==='bike';
  const cadence=actor.phase;
  const sway=actor.pose.moving ? Math.sin(cadence)*.012 : 0;
  const deck=bike ? 0 : .19;
  const rise=bike ? .035 : deck-.045;
  torso.position.set(0,bike?.058:rise,bike?-.459:-.081);
  torso.rotation.set(bike?.29:.080,0,sway);
  for(const {leg,knee,arm,side} of limbs) {
    // Two-link legs keep each sneaker on its pedal or on the scooter deck.
    const hipY=.96+rise, hipZ=bike?-.19:side*.036;
    const footY=bike?.32+side*.15*Math.cos(cadence):deck+.02;
    const footZ=bike?-.035+side*.15*Math.sin(cadence):side*.112;
    const y=hipY-footY, z=footZ-hipZ, l1=.415, l2=.53;
    const d=Math.min(l1+l2-.0001,Math.hypot(y,z));
    const first=-Math.atan2(z,y)-Math.acos(Math.max(-1,Math.min(1,(d*d+l1*l1-l2*l2)/(2*d*l1))));
    const second=Math.atan2(-z-l1*Math.sin(first),y-l1*Math.cos(first));
    leg.position.set(side*(bike?.112:.057),hipY,hipZ);
    leg.rotation.set(first,0,0);
    knee.rotation.set(second-first,0,0);
    arm.position.set(side*.206,bike?1.34:1.377+rise,bike?.032:.044);
    arm.rotation.set(bike?-.81:-.82,0,side*.076);
  }
  // Small weight shifts remain visible from behind the backpack.
  if (!bike && actor.pose.moving) torso.rotation.z+=Math.sin(time*1.7)*.016;
}

// Follow the route the stolen vehicle actually took, then run back along it.
// A wall, drop, fast travel or a flyer breaks the pursuit rather than allowing
// a pedestrian to cut through an obstacle. The sidewalk clock pauses until
// they get back to the point where they left it.
export function pursuitStep(chase, viewer, dt, campus, scene) {
  if(dt<=0)return true;
  const path=chase.path, last=path.at(-1);
  chase.time+=dt;
  if(!chase.returning){
    const gap=viewer ? Math.hypot(viewer.x-last.x,viewer.z-last.z) : Infinity;
    // A boosted getaway can fill the path before the rider even stands.
    // Follow the recorded portion instead of cancelling a perfectly safe chase.
    if(chase.time>5.8 || viewer?.travelMode==='fly' || chase.distance>24)
      chase.returning=true;
    else if(path.length>100)chase.returning=chase.index+2>=path.length;
    else if(gap>5)chase.returning=true;
    else if(gap>.32){
      const count=Math.ceil(gap/.32);
      for(let i=1;i<=count;i++){
        const x=last.x+(viewer.x-last.x)*i/count,z=last.z+(viewer.z-last.z)*i/count;
        const previous=path.at(-1),y=campus.surfaceHeight(x,z,previous.y);
        if(!Number.isFinite(y)||Math.abs(y-previous.y)>.43||!campus.canStand(x,z,y)||
           (scene&&parkedCarBlocks(scene,x,z,y))){chase.returning=true;break;}
        path.push({x,y,z});
      }
    }
    if(chase.time>.8&&path.length===1)chase.returning=true;
  }
  // Keep recording the getaway while the rider is getting back up.
  let budget=Math.min(dt,Math.max(0,chase.time-(chase.readyAt??.85)))*4.7;
  chase.running=false;
  while(budget>0){
    const next=path[chase.returning?chase.index:chase.index+1];
    if(!next || (!chase.returning && chase.index+2>=path.length)) break;
    const dx=next.x-chase.x,dz=next.z-chase.z,d=Math.hypot(dx,dz),k=d?Math.min(budget/d,1):1;
    if(d>.001){chase.heading=Math.atan2(dx,dz);chase.running=true;}
    chase.x+=dx*k;chase.z+=dz*k;chase.y+=(next.y-chase.y)*k;
    budget-=d*k;chase.distance+=d*k;
    if(k===1)chase.index+=chase.returning?-1:1;
  }
  return chase.index>=0;
}
// Davy's shoulder reaches the rider at .16 s. The rider's hips trace the
// arc and the whole rig rotates around them, rather than pivoting at the feet.
const rejoin=2.08;
function planTakeover(ride,player,side,scene,campus,reduced) {
  const rx=Math.cos(ride.yaw),rz=-Math.sin(ride.yaw);
  const approach=(player.x-ride.x)*rx+(player.z-ride.z)*rz;
  if(Math.abs(approach)>.12)side=-Math.sign(approach);
  // Move with the vehicle through contact, then coast a little farther.
  const roll=ride.speed*contact,carry=ride.speed*.4;
  const endY=campus.surfaceHeight(ride.x+rz*roll,ride.z-rx*roll,ride.y);
  const initial={side,dx:0,dy:0,dz:0,reduced:true};
  if(!reduced && Math.abs(endY-ride.y)<.36 && stand(rz*roll,-rx*roll,endY)) {
    for(const distance of [1.55,1.1,.72])for(const sign of [side,-side]) {
      const dx=rz*carry+rx*distance*sign,dz=-rx*carry+rz*distance*sign;
      const y=campus.surfaceHeight(ride.x+dx,ride.z+dz,ride.y);
      if(!(Math.abs(y-ride.y)<.36))continue;
      // Check the arc, the path back to the sidewalk, and enough room
      // beyond the landing point to lie flat without clipping a wall.
      let clear=true;
      for(let i=1;i<=10&&clear;i++){
        const k=i/10;
        clear=stand(dx*k,dz*k,ride.y+(y-ride.y)*k) &&
          stand(rz*roll+(dx-rz*roll)*k,-rx*roll+(dz+rx*roll)*k,endY+(y-endY)*k) &&
          stand(dx+rx*k*sign,dz+rz*k*sign,y);
      }
      if(clear)return {side:sign,dx,dy:y-ride.y,dz,rollX:rz*roll,rollY:endY-ride.y,rollZ:-rx*roll,reduced:false};
    }
  }
  // A quiet sidestep for reduced motion, or if neither side is clear.
  for(const offset of [side*1.05,-side*1.05,side*.55,-side*.55]) {
    const dx=rx*offset,dz=rz*offset;
    const y=campus.surfaceHeight(ride.x+dx,ride.z+dz,ride.y);
    if(Math.abs(y-ride.y)<.36&&stand(dx,dz,y)&&stand(dx*.5,dz*.5,(ride.y+y)*.5))
      return {...initial,dx,dz,dy:y-ride.y,side:Math.sign(offset)};
  }
  return initial;
  function stand(dx,dz,expected) {
    const x=ride.x+dx,z=ride.z+dz,y=campus.surfaceHeight(x,z,expected);
    return Math.abs(y-expected)<.19&&campus.canStand(x,z,y)&&!parkedCarBlocks(scene,x,z,y);
  }
}

function takeoverPose(actor,t,time,pitch,shadow) {
  const {figure,limbs,torso,pose,reaction:r}=actor;
  const {side}=r;
  const bike=actor.kind==='bike';
  ridePose(actor,time);
  const flight=clamp01((t-contact)/(touchdown-contact));
  const release=beat(t,contact,contact+.13);
  const rise=beat(t,1.15,1.55);
  const run=beat(t,1.64,rejoin);
  const wave=beat(t,1.36,1.6)*(1-beat(t,1.85,rejoin));
  const bounce=Math.sin(Math.PI*clamp01((t-touchdown)/.24));
  const windup=Math.min(1,t/contact);
  const out=flight*(1.45-.45*flight);
  const offset=(roll,total)=>(roll*windup+(total-roll)*out)*(1-run);
  const floor=pose.y+offset(r.rollY,r.dy);
  shadow.set(pose.x+offset(r.rollX,r.dx),floor,pose.z+offset(r.rollZ,r.dz));
  // The bike rider tucks into a cartwheel, the scooter rider spins like
  // a corkscrew. Both finish on their backpacks, facing the sky.
  const turn=flight*(1+.12*(1-flight));
  const roll=side*(Math.PI*2.5*turn-Math.PI*.5*rise-.16*bounce);
  const twist=side*(Math.PI*.5*beat(flight,.12,.93)+(bike?0:Math.PI*2*beat(flight,.08,.9)));
  figure.rotation.set(-pitch*(1-release),r.heading,roll,'YXZ');
  figure.rotateY(twist);
  const height=.96-.73*flight+4*(bike?1.16:.94)*flight*(1-flight)+.16*bounce+
    .73*Math.sin(rise*Math.PI/2);
  // Transform the hip-to-feet offset into world coordinates. This also
  // starts exactly at the previous mounted pose, including on a hill.
  const foot=figure.position.set(0,-.96,0).applyQuaternion(figure.quaternion);
  const hill=.96*Math.sin(pitch)*(1-release);
  foot.x+=shadow.x-hill*Math.sin(r.heading);
  foot.y+=floor+height+.96*(Math.cos(pitch)-1)*(1-release);
  foot.z+=shadow.z-hill*Math.cos(r.heading);
  if(!release)return;
  const seated=1-release;
  torso.position.multiplyScalar(seated);
  torso.rotation.x*=seated;
  torso.rotation.z*=seated;
  const flail=release*(1-beat(flight,.7,1));
  const tuck=beat(t,contact,.38)*(1-beat(t,1.48,1.64));
  const stride=Math.sin((t-1.64)*15)*Math.sin(Math.PI*run);
  for(const {leg,knee,arm,side:s} of limbs){
    const wind=Math.sin(flight*10+s*1.4);
    leg.position.x=leg.position.x*seated+s*.095*release;
    leg.position.y=leg.position.y*seated+.96*release;
    leg.position.z*=seated;
    leg.rotation.x=leg.rotation.x*seated-tuck*(bike?1.36:.99)+flail*wind*.55+s*stride*.62;
    leg.rotation.z=s*(.45*flail+.13*tuck);
    knee.rotation.x=knee.rotation.x*seated+tuck*(bike?1.84:1.34)+flail*.35*wind+Math.max(0,s*stride)*.6;
    arm.position.x=arm.position.x*seated+s*.209*release;
    arm.position.y=arm.position.y*seated+1.377*release;
    arm.position.z*=seated;
    arm.rotation.x=arm.rotation.x*seated-flail*(1.6+wind)-s*stride*.6;
    arm.rotation.z=s*(.035+.041*seated+1.22*tuck+flail*(.6-.46*wind));
    if(s===side)arm.rotation.x-=wave*(2.6+.34*Math.sin(t*30));
  }
}

function footPose(actor,elapsed,viewer,time,pitch,shadow) {
  const {figure,limbs,pose,reaction}=actor;
  if(reaction && !reaction.reduced && elapsed<rejoin)return takeoverPose(actor,elapsed,time,pitch,shadow);
  standPose(actor);
  if(reaction?.reduced && elapsed<3.55){
    const amount=beat(elapsed,0,.45)*(1-beat(elapsed,2.25,3.55));
    figure.position.x+=reaction.dx*amount;
    figure.position.z+=reaction.dz*amount;
    figure.position.y+=reaction.dy*amount;
    if(viewer){
      const yaw=Math.atan2(viewer.x-figure.position.x,viewer.z-figure.position.z);
      figure.rotation.y+=turnAngle(figure.rotation.y,yaw)*amount;
    }
    for(const {arm,side:s} of limbs)arm.rotation.z=s*(.04+.72*amount);
    shadow.copy(figure.position);
    return;
  }
  const p=actor.pursuit,run=actor.run;
  const stroll=pose.moving ? Math.sin(time*5.4+actor.phase) : 0;
  const stride=p ? (p.running ? Math.sin(time*12) : 0) : stroll;
  if(p)figure.position.set(p.x,p.y+.045*Math.abs(stride)*run,p.z);
  // Ease from the last protest into the chase, even when Davy stopped
  // and the recorded path is only a single point.
  const blend=beat(elapsed,rejoin,rejoin+.19);
  const facing=actor.heading;
  const start=reaction ? reaction.heading+reaction.side*Math.PI/2 : facing;
  figure.rotation.set(.18*run,start+turnAngle(start,facing)*blend,0,'YXZ');
  for(const {leg,knee,arm,side:s} of limbs){
    leg.rotation.x=(s*stride*(.41+.23*run)-.13*run)*blend;
    knee.rotation.x=Math.max(0,s*stride)*(.18+.49*run)*blend;
    arm.rotation.x=-s*stride*(.33+.39*run)*blend;
    if(s===1)arm.rotation.x+=(-2.2+.32*Math.sin(time*15)-arm.rotation.x)*actor.protest;
  }
  shadow.set(figure.position.x,p?.y??pose.y,figure.position.z);
}

// Stand the rider's joints up straight so a fall starts from a person, not a seat.
function standPose(actor){
  const {torso,limbs}=actor;
  torso.position.set(0,0,0);torso.rotation.set(0,0,0);
  for(const {leg,knee,arm,side} of limbs){
    leg.position.set(side*.095,.96,0);leg.rotation.set(0,0,0);knee.rotation.set(0,0,0);
    arm.position.set(side*.209,1.377,0);arm.rotation.set(0,0,side*.035);
  }
}
const crashCooldown=9;

export function createStudentRiders(T,scene,campus,{isClaimed,canTake,tryClaim}) {
  const makePerson=createCampusWalkerFactory(T);
  const templates=Array.from({length:6},(_,i)=>makePerson({name:'Commuter'},i));
  const actors=studentRideSites.map((site,i)=>{
    const {id,kind,label}=site;
    const rig=cloneOutfit(templates[i%templates.length],'Student · '+label+' · '+kind);
    scene.add(rig.figure);
    const route=prepareActivity(site.route,campus.surfaceHeight,(x,z,y)=>y);
    const occupied=!isClaimed(id);
    const ridingSpeed=route.cycle ? route.speed*route.duration/route.cycle : route.speed;
    const actor={id,kind,...rig,route,ridingSpeed,occupied,pose:{},clock:0,phase:i*1.37,heading:null,run:0,protest:0,
      ride:{id,kind,label,x:0,z:0,y:0,yaw:0,speed:0,occupied:true},crash:null,cooldown:0,lastX:NaN,lastZ:NaN,crashes:0};
    // What a collision sees: the rider and their vehicle as one narrow box.
    actor.target={kind:'rider',x:0,y:0,z:0,prevX:0,prevZ:0,yaw:0,halfWidth:.34,halfLength:kind==='bike'?.88:.6,
      carry:'papers',head:{x:0,y:0,z:0},dazed:0,down:false,
      react(type,side,impact){if(type==='hit')crash(actor,side,impact);}};
    return actor;
  });
  let time=0,lastViewer=null,reduce=false;
  // Knock a student off their ride. The vehicle skids on along its old line.
  function crash(actor,side,impact={}){
    if(!actor.occupied||actor.crash||impact.reducedMotion)return false;
    const {pose}=actor,heading=actor.heading??pose.heading;
    const fx=Math.sin(heading),fz=Math.cos(heading);
    const dx=impact.dx??fx,dz=impact.dz??fz,length=Math.hypot(dx,dz)||1;
    const speed=Math.max(5,(impact.speed??0)+actor.ridingSpeed*.5);
    const fall=planFall(pose.x,pose.y,pose.z,heading,side<0?-1:1,{dx:dx/length,dz:dz/length,speed},
      actor.crashes++%3,campus.surfaceHeight,campus.canStand);
    let slide=Math.min(2.6,.6+actor.ridingSpeed*.25);
    for(let i=0;i<4&&slide>.1;i++){
      const x=pose.x+fx*slide,z=pose.z+fz*slide;
      if(campus.canStand(x,z,pose.y)&&Math.abs(campus.surfaceHeight(x,z,pose.y)-pose.y)<.4&&!parkedCarBlocks(scene,x,z,pose.y))break;
      slide*=.5;
    }
    actor.crash={start:time,fall,side:side<0?-1:1,slide,fx,fz,spin:(side<0?-1:1)*(.6+Math.random()*.8),
      tip:Math.random()<.5?-1:1,x:pose.x,y:pose.y,z:pose.z};
    actor.cooldown=crashCooldown;
    Object.assign(actor.target,{down:true,fall,dazed:0});
    actor.ride.speed=0;
    return true;
  }
  const meshes={};
  for(const kind of ['bike','scooter']) {
    meshes[kind]=parkedRideMesh(T,scene,kind,actors.filter(actor=>actor.kind===kind).length,false);
    meshes[kind].name='Students riding '+(kind==='bike'?'bikes':'scooters');
    meshes[kind].frustumCulled=false;
  }
  const transform=new T.Object3D(),nextPose={};
  const shadeMaterial=new T.MeshBasicMaterial({color:0x313329,opacity:.19,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  const shadeShape=new T.CircleGeometry(1,12);shadeShape.rotateX(-Math.PI/2);
  const shade=new T.InstancedMesh(shadeShape,shadeMaterial,actors.length);
  shade.name='Student ride contact shadows';shade.frustumCulled=false;scene.add(shade);
  const events=[],visibleTargets=[];

  // A moving rider who runs into someone (or into Davy on foot) goes down too.
  function collide(actor,viewer,people,reducedMotion){
    const {pose,target}=actor;
    if(!actor.occupied||actor.crash||actor.cooldown>0||reducedMotion||!pose.moving||!Number.isFinite(actor.lastX))return;
    const mx=pose.x-actor.lastX,mz=pose.z-actor.lastZ,travel=Math.hypot(mx,mz);
    if(travel<1e-4||travel>4)return;
    const dx=mx/travel,dz=mz/travel,speed=actor.ridingSpeed;
    const meets=(x,z,y,radius)=>{
      if(Math.abs(y-pose.y)>1.5)return false;
      return intersection(actor.lastX-x,actor.lastZ-z,pose.x-x,pose.z-z,{kind:'person',radius},.3)<Infinity;
    };
    if(viewer?.travelMode==='walk'&&!viewer.stunned&&meets(viewer.x,viewer.z,viewer.floorY??viewer.y,.36)){
      const side=(viewer.x-pose.x)*dz-(viewer.z-pose.z)*dx>=0?1:-1;
      crash(actor,-side,{dx,dz,speed:speed+3});
      events.push({type:'viewer',x:viewer.x,y:viewer.floorY??viewer.y,z:viewer.z,dx,dz,speed,rider:target});
      return;
    }
    for(const person of people??[]){
      if(person.down||person.kind&&person.kind!=='person')continue;
      if(Math.abs(person.x-pose.x)>3||Math.abs(person.z-pose.z)>3)continue;
      if(!meets(person.x,person.z,person.y,person.radius??.33))continue;
      const side=(person.x-pose.x)*dz-(person.z-pose.z)*dx>=0?1:-1;
      person.react?.('hit',side,{dx,dz,speed:speed+2,reducedMotion});
      crash(actor,-side,{dx,dz,speed:speed+2});
      events.push({type:'pedestrian',x:person.x,y:person.y,z:person.z,dx,dz,speed,target:person,rider:target});
      return;
    }
  }
  // Riderless vehicle on its side, sliding, then lifted back onto the route.
  function crashedVehicle(actor,t){
    const c=actor.crash,f=c.fall;
    const skid=1-Math.pow(1-Math.min(1,t/.75),2);
    const back=Math.max(0,Math.min(1,(t-f.resume)/Math.max(.2,f.duration-f.resume-.1)));
    const lift=back*back*(3-2*back),down=Math.min(1,t/.22)*(1-lift);
    const slide=c.slide*skid*(1-lift);
    transform.position.set(c.x+c.fx*slide,c.y+.05*down,c.z+c.fz*slide);
    transform.rotation.set(0,actor.heading+Math.PI+c.spin*skid*(1-lift),c.tip*1.42*down,'YXZ');
  }
  function update(dt,viewer,{people,reducedMotion=false}={}) {
    time+=dt;lastViewer=viewer;reduce=reducedMotion;
    events.length=0;visibleTargets.length=0;
    meshes.bike.count=meshes.scooter.count=shade.count=0;
    for(const actor of actors) {
      // Continue can reclaim a ride after the commuter fleet was created.
      if(actor.occupied && isClaimed(actor.id))actor.occupied=false;
      const {route,figure,pose,ride}=actor;
      const elapsed=actor.reaction ? time-actor.reaction.start : Infinity;
      actor.cooldown=Math.max(0,actor.cooldown-dt);
      if(actor.crash&&time-actor.crash.start>=actor.crash.fall.duration){
        actor.crash=null;Object.assign(actor.target,{down:false,fall:null,dazed:0});
      }
      // A crashed rider's route waits until they are back on the vehicle.
      if(actor.crash){}
      else if(actor.occupied)actor.clock+=dt;
      else if(actor.pursuit){
        if(reducedMotion||!pursuitStep(actor.pursuit,viewer,dt,campus,scene))actor.pursuit=null;
      }else if(elapsed>=2.25)actor.clock+=dt*1.18/actor.ridingSpeed;
      sampleActivity(route,actor.clock,pose);
      const visible=!viewer || (pose.x-viewer.x)**2+(pose.z-viewer.z)**2<128**2;
      const heading=actor.pursuit?.heading??pose.heading;
      if(figure.visible && visible && actor.heading!==null)actor.heading+=turnAngle(actor.heading,heading)*-Math.expm1(-dt*10);
      else actor.heading=heading;
      if(elapsed>=rejoin && (actor.pursuit || actor.run>.001 || actor.protest>.001)){
        const k=-Math.expm1(-dt*13);
        actor.run+=((actor.pursuit?.running ? 1 : 0)-actor.run)*k;
        actor.protest+=((actor.pursuit&&!actor.pursuit.returning ? 1 : 0)-actor.protest)*k;
      }
      figure.visible=visible;
      if(actor.occupied) {
        ride.x=pose.x;ride.z=pose.z;ride.y=pose.y;ride.yaw=actor.heading+Math.PI;
        ride.speed=pose.moving&&!actor.crash ? actor.ridingSpeed : 0;
        actor.phase+=dt*ride.speed*2.5;
        const {target}=actor;
        target.prevX=Number.isFinite(actor.lastX)?actor.lastX:pose.x;target.prevZ=Number.isFinite(actor.lastZ)?actor.lastZ:pose.z;
        target.x=pose.x;target.y=pose.y;target.z=pose.z;target.yaw=actor.heading;
        if(visible&&dt>0&&(!viewer||(pose.x-viewer.x)**2+(pose.z-viewer.z)**2<70**2)){
          collide(actor,viewer,people,reducedMotion);
          if(!actor.crash)visibleTargets.push(target);
        }
      }
      actor.lastX=pose.x;actor.lastZ=pose.z;
      if(!visible)continue;
      if(actor.crash){
        // Off the ride: tumble like any pedestrian, then climb back on.
        const t=time-actor.crash.start;
        figure.position.set(pose.x,pose.y,pose.z);
        figure.rotation.set(0,actor.heading,0,'YXZ');
        standPose(actor);
        const fallen=poseFallen(actor,actor.crash.fall,t,actor.crash.side);
        actor.target.dazed=fallen.dazed;
        if(fallen.dazed)fallHead(actor.crash.fall,fallen,actor.target.head);
        const mesh=meshes[actor.kind];
        crashedVehicle(actor,t);
        transform.scale.set(1,1,1);transform.updateMatrix();mesh.setMatrixAt(mesh.count++,transform.matrix);
        transform.position.set(figure.position.x,pose.y+.024,figure.position.z);
        transform.rotation.set(0,actor.heading,0,'YXZ');transform.scale.set(.3,1,.3);
        transform.updateMatrix();shade.setMatrixAt(shade.count++,transform.matrix);
        continue;
      }
      sampleActivity(route,actor.clock+.13,nextPose);
      const run=Math.hypot(nextPose.x-pose.x,nextPose.z-pose.z);
      const pitch=run>.03?Math.max(-.42,Math.min(.42,Math.atan2(nextPose.y-pose.y,run))):0;
      figure.rotation.set(actor.occupied?-pitch:0,actor.heading,0,'YXZ');
      figure.position.set(pose.x,pose.y,pose.z);
      if(actor.occupied) {
        ridePose(actor,time);
        const mesh=meshes[actor.kind];
        transform.rotation.set(pitch,ride.yaw,0,'YXZ');transform.position.copy(figure.position);
        transform.scale.set(1,1,1);transform.updateMatrix();mesh.setMatrixAt(mesh.count++,transform.matrix);
      }else footPose(actor,elapsed,viewer,time,pitch,transform.position);
      transform.position.y+=.024;
      transform.rotation.set(-pitch,actor.heading,0,'YXZ');
      transform.scale.set(actor.occupied?.28:.22,1,actor.occupied?.80:.23);
      transform.updateMatrix();shade.setMatrixAt(shade.count++,transform.matrix);
    }
    for(const mesh of [meshes.bike,meshes.scooter,shade])mesh.instanceMatrix.needsUpdate=true;
    return events;
  }
  function nearby(player,kind,exclude,swap=false) {
    let closest=null,limit=pickupRadius;
    for(const actor of actors) {
      if(!actor.occupied || actor.crash || (kind && actor.kind!==kind) || exclude?.includes(actor.id))continue;
      const r=actor.ride,d=Math.hypot(r.x-player.x,r.z-player.z);
      if(d<=limit && canTake(r,player,swap)){limit=d;closest=r;}
    }
    return closest;
  }
  function take(id,player,swap=false) {
    const actor=actors.find(r=>r.id===id);
    if(!actor?.occupied || actor.crash || !tryClaim(actor.ride,player,swap))return null;
    const ride={...actor.ride},side=actors.indexOf(actor)%2===0?1:-1;
    const reduced=reduce||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const reaction=planTakeover(ride,player,side,scene,campus,reduced);
    actor.occupied=false;
    actor.reaction={...reaction,heading:actor.heading,start:time};
    if(!reaction.reduced){
      const {x,y,z}=ride;
      const {side,dx,dy,dz}=reaction;
      ride.takeover={side,dx,dy,dz};
      actor.pursuit={x,y,z,heading:actor.heading,path:[{x,y,z}],time:0,distance:0,index:0,readyAt:rejoin};
    }
    update(0,lastViewer,{reducedMotion:reduce});
    return ride;
  }
  update(0,campus.spawn);
  return {update,nearby,take,targets:()=>visibleTargets,crash(id,side,impact){const a=actors.find(r=>r.id===id);return a?crash(a,side,impact):false;},
    // Scooter heist guidance should only offer rides that can be taken.
    get riders(){return actors.filter(a=>a.occupied&&!a.crash).map(a=>a.ride);}};
}

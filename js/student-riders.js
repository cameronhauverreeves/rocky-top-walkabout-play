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
    if (chase.time>5.8 || gap>5 || viewer?.travelMode==='fly'||chase.distance>24 || path.length>100)
      chase.returning=true;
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
  let budget=chase.time<.85?0:dt*4.7;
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
function footPose(actor,elapsed,viewer,time) {
  const {figure,torso,limbs,pose,reaction}=actor;
  torso.position.set(0,0,0);torso.rotation.set(0,0,0);
  const reacting=reaction && elapsed<2.25;
  const reduced=reaction?.reduced;
  let gesture=0,side=1;
  if(reacting) {
    const settle=1-Math.exp(-elapsed*6.5);
    side=reaction.side;
    figure.position.x+=reaction.dx*settle;
    figure.position.z+=reaction.dz*settle;
    figure.position.y+=reaction.dy*settle+(reduced?0:.23*Math.sin(Math.PI*clamp01(elapsed/.52)));
    gesture=reduced?.16:Math.sin(Math.PI*clamp01(elapsed/2.25))*(.72+.24*Math.sin(elapsed*9));
    if(viewer) {
      const yaw=Math.atan2(viewer.x-figure.position.x,viewer.z-figure.position.z);
      figure.rotation.y+=turnAngle(figure.rotation.y,yaw)*clamp01(elapsed*3);
    }
    figure.rotation.z=side*gesture*.14;
  } else if(reaction) {
    // Ease out of the sidestep and back into the pedestrian flow.
    const blend=1-clamp01((elapsed-2.25)/1.3);
    figure.position.x+=reaction.dx*blend;figure.position.z+=reaction.dz*blend;
    figure.position.y+=reaction.dy*blend;
  }
  const stride=!reacting && pose.moving ? Math.sin(time*5.4+actor.phase) : 0;
  for(const {leg,knee,arm,side:s} of limbs) {
    leg.position.set(s*.095,.96,0);
    leg.rotation.set(s*stride*.41,0,0);
    knee.rotation.set(Math.max(0,-s*stride)*.18+gesture*.30,0,0);
    arm.position.set(s*.209,1.377,0);
    arm.rotation.set(-s*stride*.33-(s===side?1.65:.65)*gesture,0,s*(.04+gesture*1.05));
  }
  if(actor.pursuit && elapsed>.36){
    const p=actor.pursuit,run=p.running ? Math.sin(time*12) : 0;
    const blend=clamp01((elapsed-.36)/.48);
    figure.position.set(figure.position.x*(1-blend)+p.x*blend,figure.position.y*(1-blend)+p.y*blend+.045*Math.abs(run),figure.position.z*(1-blend)+p.z*blend);
    figure.rotation.set(.12,p.heading,0,'YXZ');
    torso.rotation.x=.075;
    for(const {leg,knee,arm,side:s} of limbs){
      leg.rotation.x=s*run*.64-.13;
      knee.rotation.x=Math.max(0,s*run)*.67;
      arm.rotation.x=s===1&&!p.returning ? -2.2+.32*Math.sin(time*15) : -s*run*.72-.15;
    }
  }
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
    const actor={id,kind,...rig,route,ridingSpeed,occupied,pose:{},clock:0,phase:i*1.37,heading:null,
      ride:{id,kind,label,x:0,z:0,y:0,yaw:0,speed:0,occupied:true},crash:null,cooldown:0,lastX:NaN,lastZ:NaN,crashes:0};
    // What a collision sees: the rider and their vehicle as one narrow box.
    actor.target={kind:'rider',x:0,y:0,z:0,prevX:0,prevZ:0,yaw:0,halfWidth:.34,halfLength:kind==='bike'?.88:.6,
      carry:'papers',head:{x:0,y:0,z:0},dazed:0,down:false,
      react(type,side,impact){if(type==='hit')crash(actor,side,impact);}};
    return actor;
  });
  let time=0,lastViewer=null;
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
    time+=dt;lastViewer=viewer;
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
      if(figure.visible && visible && actor.heading!==null)actor.heading+=turnAngle(actor.heading,pose.heading)*-Math.expm1(-dt*10);
      else actor.heading=pose.heading;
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
      }else footPose(actor,elapsed,viewer,time);
      transform.position.copy(figure.position);transform.position.y=(actor.pursuit?.y??pose.y)+.024;
      transform.rotation.set(-pitch,actor.heading,0,'YXZ');
      transform.scale.set(actor.occupied?.28:.22,1,actor.occupied?.80:.23);
      transform.updateMatrix();shade.setMatrixAt(shade.count++,transform.matrix);
    }
    for(const mesh of [meshes.bike,meshes.scooter,shade])mesh.instanceMatrix.needsUpdate=true;
    return events;
  }
  function nearby(player,kind,exclude) {
    let closest=null,limit=pickupRadius;
    for(const actor of actors) {
      if(!actor.occupied || actor.crash || (kind && actor.kind!==kind) || exclude?.includes(actor.id))continue;
      const r=actor.ride,d=Math.hypot(r.x-player.x,r.z-player.z);
      if(d<=limit && canTake(r,player)){limit=d;closest=r;}
    }
    return closest;
  }
  function take(id,player) {
    const actor=actors.find(r=>r.id===id);
    if(!actor?.occupied || actor.crash || !tryClaim(actor.ride,player))return null;
    const ride={...actor.ride},side=actors.indexOf(actor)%2===0?1:-1;
    const reaction={dx:0,dz:0,dy:0,side,start:time,reduced:globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches};
    for(const offset of [side*1.05,-side*1.05,side*.55,-side*.55]) {
      const dx=offset*Math.cos(ride.yaw),dz=-offset*Math.sin(ride.yaw);
      const x=ride.x+dx,z=ride.z+dz,y=campus.surfaceHeight(x,z,ride.y);
      if(Math.abs(y-ride.y)<.36 && campus.canStand(x,z,y) &&
         campus.canStand(ride.x+dx*.5,ride.z+dz*.5,(ride.y+y)*.5) && !parkedCarBlocks(scene,x,z,y)){
        Object.assign(reaction,{dx,dz,dy:y-ride.y,side:Math.sign(offset)});break;
      }
    }
    actor.occupied=false;actor.reaction=reaction;
    if(!reaction.reduced){
      const {x,y,z}=ride;
      actor.pursuit={x,y,z,heading:actor.heading,path:[{x,y,z}],time:0,distance:0,index:0};
    }
    update(0,lastViewer);
    return ride;
  }
  update(0,campus.spawn);
  return {update,nearby,take,targets:()=>visibleTargets,crash(id,side,impact){const a=actors.find(r=>r.id===id);return a?crash(a,side,impact):false;},
    // Scooter heist guidance should only offer rides that can be taken.
    get riders(){return actors.filter(a=>a.occupied&&!a.crash).map(a=>a.ride);}};
}

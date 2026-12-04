import {studentRideSites} from './student-ride-routes.js';
import {prepareActivity,sampleActivity} from './campus-activity.js';
import {createCampusWalkerFactory} from './campus-person.js';
import {parkedRideMesh} from './parked-ride-model.js';
import {parkedCarBlocks} from './parked-cars.js';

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
}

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
    return {id,kind,...rig,route,ridingSpeed,occupied,pose:{},clock:0,phase:i*1.37,heading:null,
      ride:{id,kind,label,x:0,z:0,y:0,yaw:0,speed:0,occupied:true}};
  });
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
  let time=0,lastViewer=null;

  function update(dt,viewer) {
    time+=dt;lastViewer=viewer;
    meshes.bike.count=meshes.scooter.count=shade.count=0;
    for(const actor of actors) {
      const {route,figure,pose,ride}=actor;
      const elapsed=actor.reaction ? time-actor.reaction.start : Infinity;
      if(actor.occupied)actor.clock+=dt;
      else if(elapsed>=2.25)actor.clock+=dt*1.18/actor.ridingSpeed;
      sampleActivity(route,actor.clock,pose);
      const visible=!viewer || (pose.x-viewer.x)**2+(pose.z-viewer.z)**2<128**2;
      if(figure.visible && visible && actor.heading!==null)actor.heading+=turnAngle(actor.heading,pose.heading)*-Math.expm1(-dt*10);
      else actor.heading=pose.heading;
      figure.visible=visible;
      if(actor.occupied) {
        ride.x=pose.x;ride.z=pose.z;ride.y=pose.y;ride.yaw=actor.heading+Math.PI;
        ride.speed=pose.moving ? actor.ridingSpeed : 0;
        actor.phase+=dt*ride.speed*2.5;
      }
      if(!visible)continue;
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
      transform.position.copy(figure.position);transform.position.y=pose.y+.024;
      transform.rotation.set(-pitch,actor.heading,0,'YXZ');
      transform.scale.set(actor.occupied?.28:.22,1,actor.occupied?.80:.23);
      transform.updateMatrix();shade.setMatrixAt(shade.count++,transform.matrix);
    }
    for(const mesh of [meshes.bike,meshes.scooter,shade])mesh.instanceMatrix.needsUpdate=true;
  }
  function nearby(player,kind) {
    let closest=null,limit=pickupRadius;
    for(const actor of actors) {
      if(!actor.occupied || kind && actor.kind!==kind)continue;
      const r=actor.ride,d=Math.hypot(r.x-player.x,r.z-player.z);
      if(d<=limit && canTake(r,player)){limit=d;closest=r;}
    }
    return closest;
  }
  function take(id,player) {
    const actor=actors.find(r=>r.id===id);
    if(!actor?.occupied || !tryClaim(actor.ride,player))return null;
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
    update(0,lastViewer);
    return ride;
  }
  update(0,campus.spawn);
  return {update,nearby,take,get riders(){return actors.filter(a=>a.occupied).map(a=>a.ride);}};
}

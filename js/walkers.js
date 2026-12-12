import { activityRoutes, prepareActivity, sampleActivity } from './campus-activity.js';
import {createCampusWalkerFactory,attachReaction} from './campus-person.js';
import {createNeighborhoodScenes} from './neighborhood-scenes.js';
export {createCampusWalkerFactory} from './campus-person.js';

// Crowd sidewalks are measured on approach: within this many metres beyond
// the 160 m view range, with at most this many milliseconds spent per frame.
export const fillReach=60,fillBudget=2.5;

// Parts turning about the same joint share a mesh and its vertex-colour ink.
export function addWalkers(T, scene, floorHeight, pathSegments, groundContactY, {quarry=false,canStand}={}) {
  const makePerson=createCampusWalkerFactory(T);
  // The library cyclist belongs to the same takeable fleet as the other student riders.
  const walkers=activityRoutes(pathSegments,quarry).filter(path=>path.role!=='cyclist').map((path,i)=>{
    const rig=makePerson(path,i);
    const {figure}=rig;
    scene.add(figure);
    // The campus-wide crowd measures its sidewalks only when someone gets close.
    const route=prepareActivity(path,floorHeight,groundContactY,{defer:!!path.crowd});
    return {...rig,route,reaction:attachReaction(rig,i,floorHeight,canStand),pose:{},baseYaw:0,strideOffset:(i*.91)%6.28,
      late:path.mappedSidewalk&&!path.talking&&!path.carry&&i%4===0,offset:0};
  });

  const nearbyTargets=[];
  const localScenes=createNeighborhoodScenes(T,scene,makePerson,floorHeight,quarry,canStand);
  let lastTime=0;
  const phone=new T.BoxGeometry(.094,.174,.02);
  const casing=new T.MeshLambertMaterial({color:'#213d41'}),screen=new T.MeshBasicMaterial({color:'#f6cb8b'});
  let nextReaction=0;
  scene.userData.witness=(point)=>{
    if(lastTime<nextReaction)return;
    let count=0;
    for(const w of walkers){
      if(!w.figure.visible||w.reaction.target.down||w.cycle||w.route.role==='skybridge')continue;
      const p=w.figure.position,d=Math.hypot(point.x-p.x,point.z-p.z);
      if(d<1.45||d>21||Math.abs((point.y??point.floorY)-p.y)>3.4)continue;
      const filming=count%2===0&&!w.drink;
      if(filming&&!w.phone){
        const cell=new T.Mesh(phone,casing);cell.name='Caught on camera';
        cell.position.set(0,-.45,.12);
        const light=new T.Mesh(phone,screen);
        light.scale.set(.82,.87,.24);light.position.z=-.011;
        cell.add(light);w.limbs[1].arm.add(cell);w.phone=cell;
      }
      w.witness={start:lastTime+.09*count,x:point.x,z:point.z,filming};
      if(++count===5)break;
    }
    if(count)nextReaction=lastTime+2;
  };
  const waiting=[];
  function update(time,viewer){
    const delta=time-lastTime;
    lastTime=time;
    nearbyTargets.length=0;
    waiting.length=0;
    for(const walker of walkers){
      const {route,figure,limbs,cycle,pose,strideOffset,reaction,drink}=walker;
      const distance=viewer?(route.points[0][0]-viewer.x)**2+(route.points[0][1]-viewer.z)**2:0;
      if(!route.ready){
        figure.visible=false;
        if(distance<(160+fillReach)**2)waiting.push([distance,route]);
        continue;
      }
      const since=time-(walker.witness?.start??-Infinity);
      const watching=since>=0&&since<3.1&&!reaction.target.down;
      const phase=(time+strideOffset*9)%43;
      const rushing=walker.late&&phase<7.5&&!watching&&!reaction.target.down;
      if(delta>0&&delta<.25)walker.offset+=delta*(watching?-1:rushing?1.95:0);
      sampleActivity(route,reaction.activityTime(time)+walker.offset,pose);
      const distant=viewer && (pose.x-viewer.x)**2+(pose.z-viewer.z)**2>160**2;
      const wasVisible=figure.visible;
      figure.visible=!distant;
      if(!figure.visible)continue;
      const stride=pose.moving&&!watching?Math.sin(time*(rushing?11.2:5.7+route.speed)+strideOffset):0;
      const hipDrop=cycle?0:.94*(1-Math.cos(stride*.41))*figure.scale.y;
      figure.position.set(pose.x,pose.y-hipDrop,pose.z);
      figure.rotation.set(rushing?.095:0,walker.baseYaw,0,'YXZ');
      if(drink){drink.position.y=-.42;drink.rotation.set(0,0,0);}
      if(wasVisible && delta>0 && delta<.25){
        const heading=watching?Math.atan2(walker.witness.x-pose.x,walker.witness.z-pose.z):pose.heading;
        const difference=heading-figure.rotation.y;
        figure.rotation.y+=Math.atan2(Math.sin(difference),Math.cos(difference))*(1-Math.exp(-delta*9));
      }else figure.rotation.y=pose.heading;
      walker.baseYaw=figure.rotation.y;
      if(cycle)cycle(time,pose.moving);
      for(const {leg,arm,side} of limbs){
        leg.rotation.set(stride*side*.41,0,0);arm.rotation.x=-stride*side*.32-.065;
        arm.rotation.z=side*.035;
        const gesture=Math.max(0,Math.sin(time*1.2+strideOffset));
        if(side===1 && pose.talking && route.gesture==='talk'){
          arm.rotation.x-=.39*gesture;arm.rotation.z+=.19*gesture;
        }else if(side===1 && (route.gesture==='bag'||(route.gesture==='wave'&&!pose.moving))){
          arm.rotation.x-=route.gesture==='bag'?.38:1.17;arm.rotation.z+=.16;
        }
      }
      if(walker.phone)walker.phone.visible=watching&&walker.witness.filming;
      if(watching){
        if(walker.witness.filming){
          limbs[1].arm.rotation.set(-1.73,0,-.19);
          walker.phone.rotation.x=1.73;
          limbs[0].arm.rotation.x=-.68;
        }else{
          figure.rotation.x=.08+.095*Math.abs(Math.sin(since*10));
          limbs[0].arm.rotation.set(-1.47,0,-.27);
          limbs[1].arm.rotation.x=-.5;
        }
      }else if(rushing&&pose.moving){
        figure.position.y+=hipDrop+.042*Math.abs(stride);
        for(const {arm,leg,side} of limbs){
          arm.rotation.x=-stride*side*.7-.15;
          leg.rotation.x=stride*side*.65-.1;
        }
      }
      if(!cycle){
        reaction.update(time);
        if(rushing&&pose.moving&&!reaction.target.down)for(const {knee,side} of limbs)knee.rotation.x=Math.max(0,stride*side)*.7;
        nearbyTargets.push(reaction.target);
      }
    }
    localScenes(time,viewer,nearbyTargets);
    // Measure the nearest waiting sidewalks first, a few milliseconds a frame.
    if(waiting.length){
      waiting.sort((a,b)=>a[0]-b[0]);
      const until=performance.now()+fillBudget;
      for(const [,route] of waiting){route.fillHeights();if(performance.now()>until)break;}
    }
  }
  update.pending=()=>walkers.filter(w=>!w.route.ready).length;
  update.targets=()=>nearbyTargets;
  // Return only local speakers, with one source per conversation. The engine
  // pans these from the avatar's position and handles their falloff.
  update.voicesNear=(x,z)=>{
    const nearby=[];
    for(const {figure,pose} of walkers){
      if(!figure.visible||!pose.talking)continue;
      const d=(x-pose.x)**2+(z-pose.z)**2;
      if(d<26**2&&!nearby.some(p=>(pose.x-p.x)**2+(pose.z-p.z)**2<4))
        nearby.push({x:pose.x,y:pose.y+1.53,z:pose.z,d});
    }
    return nearby.sort((a,b)=>a.d-b.d).slice(0,3);
  };
  return update;
}

import { activityRoutes, prepareActivity, sampleActivity } from './campus-activity.js';
import {createCampusWalkerFactory,attachReaction} from './campus-person.js';
import {createNeighborhoodScenes} from './neighborhood-scenes.js';
export {createCampusWalkerFactory} from './campus-person.js';

// Parts turning about the same joint share a mesh and its vertex-colour ink.
export function addWalkers(T, scene, floorHeight, pathSegments, groundContactY, {quarry=false,canStand}={}) {
  const makePerson=createCampusWalkerFactory(T);
  // The library cyclist belongs to the same takeable fleet as the other student riders.
  const walkers=activityRoutes(pathSegments,quarry).filter(path=>path.role!=='cyclist').map((path,i)=>{
    const rig=makePerson(path,i);
    const {figure}=rig;
    scene.add(figure);
    const route=prepareActivity(path,floorHeight,groundContactY);
    return {...rig,route,reaction:attachReaction(rig,i,floorHeight,canStand),pose:{},baseYaw:0,strideOffset:(i*.91)%6.28};
  });

  const nearbyTargets=[];
  const localScenes=createNeighborhoodScenes(T,scene,makePerson,floorHeight,quarry,canStand);
  let lastTime=0;
  function update(time,viewer){
    const delta=time-lastTime;
    lastTime=time;
    nearbyTargets.length=0;
    for(const walker of walkers){
      const {route,figure,limbs,cycle,pose,strideOffset,reaction,drink}=walker;
      sampleActivity(route,reaction.activityTime(time),pose);
      const distant=viewer && (pose.x-viewer.x)**2+(pose.z-viewer.z)**2>160**2;
      const wasVisible=figure.visible;
      figure.visible=!distant;
      if(!figure.visible)continue;
      const stride=pose.moving?Math.sin(time*(5.7+route.speed)+strideOffset):0;
      const hipDrop=cycle?0:.94*(1-Math.cos(stride*.41))*figure.scale.y;
      figure.position.set(pose.x,pose.y-hipDrop,pose.z);
      figure.rotation.set(0,walker.baseYaw,0);
      if(drink){drink.position.y=-.42;drink.rotation.set(0,0,0);}
      if(wasVisible && delta>0 && delta<.25){
        const difference=pose.heading-figure.rotation.y;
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
      if(!cycle){
        reaction.update(time);
        nearbyTargets.push(reaction.target);
      }
    }
    localScenes(time,viewer,nearbyTargets);
  }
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

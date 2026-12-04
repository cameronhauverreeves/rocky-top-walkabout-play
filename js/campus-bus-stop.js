import {createCampusWalkerFactory,attachReaction} from './campus-person.js';

const limit=(p)=>Math.max(0,Math.min(1,p));
function follow(points,progress){
  const part=limit(progress)*(points.length-1),i=Math.min(points.length-2,Math.floor(part)),f=part-i;
  const [a,b]=points.slice(i,i+2);
  return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
}
export function createBusStop(T,scene,kit,stop,floor,canStand){
  const fx=Math.sin(stop.yaw),fz=Math.cos(stop.yaw),root=new T.Group();
  root.name='Volunteer Boulevard · Middle Drive bus stop';scene.add(root);
  const where=([side,along])=>[stop.x-fz*side+fx*along,stop.z+fx*side+fz*along];
  const bench=kit.assembly(root,'Campus stop bench');
  const [bx,bz]=where([5.3,0]);bench.pivot.position.set(bx,floor(bx,bz),bz);
  bench.pivot.rotation.y=stop.yaw;
  for(const x of [-.21,0,.21])bench.box([x,.47,0],[.18,.095,2.5],'#7e6450');
  for(const y of [.77,.96])bench.box([-.31,y,0],[.075,.14,2.5],'#816753');
  for(const z of [-.87,.87]){
    bench.box([0,.22,z],[.40,.44,.07],'#485452');bench.box([-.31,.69,z],[.058,.71,.058],'#485452');
  }
  bench.finish();
  const factory=createCampusWalkerFactory(T);
  const actors=Array.from({length:5},(_,i)=>{
    const rig=factory({name:i===4?'Student running for the bus':'Campus bus passenger '+(i+1),role:i%2?'fan':'student',coffee:i===0},i);
    root.add(rig.figure);
    const sittingLegs=kit.assembly(rig.figure,'Bent knees and shoes');
    const trouser=new T.Color().fromBufferAttribute(rig.limbs[0].leg.geometry.attributes.color,0);
    for(const x of [-.10,.10]){
      sittingLegs.rod([x,.93,0],[x,.87,.40],.086,trouser);
      sittingLegs.ball([x,.87,.40],[.080,.083,.08],trouser);
      sittingLegs.rod([x,.87,.4],[x,.52,.39],.060,trouser);
      sittingLegs.ball([x,.49,.44],[.078,.059,.13],'#494b43');
      sittingLegs.box([x,.448,.44],[.145,.035,.23],'#c9bea3');
    }
    sittingLegs.finish();
    return {...rig,sittingLegs:sittingLegs.pivot,reaction:attachReaction(rig,i,floor,canStand),x:NaN,z:NaN,y:0,heading:stop.yaw,groundX:Infinity,groundZ:Infinity};
  });
  const targets=[];
  return {targets,update(time,arrival,visit,viewer){
    targets.length=0;
    root.visible=!viewer||Math.hypot(viewer.x-stop.x,viewer.z-stop.z)<220;
    if(!root.visible)return;
    const t=time-arrival;
    for(const [i,a] of actors.entries()){
      const seat=[5.18,i%2===0?-.66:.61],door=[.83,3.68];let pos,sitting=0,stretch=0,moving=false;
      if(i===4){
        // The late student arrives just after the door closes, catches their
        // breath and walks back along the curb for the next loop.
        const start=[5.1,-13.7],near=[3.6,2.9];
        if(t<9)pos=start;
        else if(t<15){pos=follow([start,near],(t-9)/6);moving=true;}
        else if(t<21){pos=near;stretch=Math.sin(Math.PI*(t-15)/6);}
        else if(t<36){pos=follow([near,start],(t-21)/15);moving=true;}
        else pos=start;
      }else{
        const boards=(Math.floor(i/2)+visit)%2===0;
        const progress=(t-(boards?6.1:1.0)-(i%2)*1.3)/(boards?4.5:4.75);
        a.figure.visible=a.reaction.target.down||(boards?progress<1:progress>0);
        if(!a.figure.visible)continue;
        const path=[seat,[4.4,seat[1]+.35],[3.9,3.45],[2.35,3.68],door];
        pos=follow(path,boards?progress:1-progress);
        sitting=boards?1-limit(progress*6):limit((progress-.84)*6.25);
        moving=progress>0&&progress<1;
        // Departing friends walk past the waiting pair before sitting down.
        if(!boards && pos[0]>3.8){
          const passing=limit((12.5-t)/2.2)*limit((pos[0]-3.8)/.65);
          pos[0]+=1.15*passing;sitting*=1-passing;
        }
      }
      const [x,z]=where(pos),dx=x-a.x,dz=z-a.z;
      if(Math.hypot(dx,dz)>.0001&&moving)a.heading=Math.atan2(dx,dz);
      if(!moving && sitting>.5)a.heading=stop.yaw+Math.PI/2;
      if(Math.hypot(x-a.groundX,z-a.groundZ)>.22){
        a.y=floor(x,z,a.y||undefined);a.groundX=x;a.groundZ=z;
      }
      const legs=moving?Math.sin(time*(i===4&&t<15?13:6.8)+i)*.48:0;
      a.figure.position.set(x,a.y-sitting*.44,z);a.figure.rotation.set(stretch*.45,a.heading,0);
      for(const {arm,leg,side} of a.limbs){
        a.sittingLegs.visible=sitting>.72&&!a.reaction.target.down;leg.visible=!a.sittingLegs.visible;
        leg.rotation.set(side*legs-sitting*.76,0,0);arm.rotation.x=-.08-side*legs-sitting*.42-stretch*.82;
        arm.rotation.z=side*.035;
      }
      if(a.drink){a.drink.position.set(.015,-.42,.115);a.drink.rotation.set(0,0,0);}
      a.reaction.update(time);a.x=x;a.z=z;
      if(pos[0]>1.45)targets.push(a.reaction.target);
    }
  }};
}

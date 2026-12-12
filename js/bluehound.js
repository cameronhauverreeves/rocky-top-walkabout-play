import {vehicleParts} from './vehicle-parts.js';
import {prepareActivity,sampleActivity} from './campus-activity.js';
import {hillWalk} from './walk-route.js';
import {walks} from './quarry-amenities.js';

// Pepper, an original local bluetick in a checker scarf, sniffs along one
// campus walk at a time. She changes blocks only when both are out of sight.
export function createHound(T,scene,campus,{quarry,player,announce,award}){
  const dog=new T.Group();
  dog.name='Pepper · roaming bluetick';
  dog.visible=false;scene.add(dog);
  const kit=vehicleParts(T);
  const coat='#364354',black='#202832',blue='#75868c',cream='#ffedd3',rust='#bc723d',orange='#f67a29';
  const torso=kit.assembly(dog,'Blue mottled coat');
  torso.ball([0,.44,-.01],[.164,.19,.365],blue);
  torso.ball([0,.50,-.095],[.17,.164,.294],coat);
  torso.ball([0,.44,.196],[.171,.212,.19],cream);
  torso.rod([0,.48,.186],[0,.655,.28],.148,blue);
  for(const side of [-1,1]){
    for(let i=0;i<9;i++)torso.ball([side*(.135+.008*(i%2)),.38+(i%3)*.034,-.15+i*.045],[.024,.017,.021],i%3===0?cream:coat);
    torso.ball([side*.112,.483,.19],[.072,.12,.11],coat);
  }
  torso.rod([0,.563,.226],[0,.642,.268],.161,orange);
  for(let i=0;i<16;i++){
    const a=i*Math.PI/8;
    torso.ball([Math.sin(a)*.151,.612-.063*Math.cos(a),.241+.139*Math.cos(a)],[.035,.028,.035],i%2?cream:orange);
  }
  torso.ball([0,.471,.396],[.038,.045,.014],'#f2b644');
  torso.finish();
  const face=kit.assembly(dog,'Scenting the breeze',[0,.689,.304]);
  face.ball([0,0,0],[.16,.156,.167],coat);
  face.ball([0,-.055,.13],[.107,.079,.14],rust);
  face.ball([0,-.04,.195],[.091,.062,.099],cream);
  face.ball([0,-.015,.275],[.065,.039,.033],black);
  face.ball([0,-.116,.206],[.069,.018,.067],black);
  face.ball([0,-.146,.227],[.041,.045,.023],'#d27866');
  const ears=[];
  for(const side of [-1,1]){
    face.ball([side*.088,.015,.128],[.029,.033,.028],black);
    face.ball([side*.091,.023,.15],[.009,.009,.01],cream);
    face.ball([side*.095,.055,.116],[.041,.018,.019],rust);
    const ear=kit.assembly(face.pivot,'Floppy ear',[side*.14,.048,-.017]);
    ear.ball([side*.036,-.122,-.026],[.05,.17,.087],black);
    ear.ball([side*.05,-.217,-.035],[.044,.081,.079],coat);
    ears.push(ear.finish());
  }
  const head=face.finish();
  const tail=kit.assembly(dog,'White-tipped tail',[0,.49,-.292]);
  tail.rod([0,0,0],[0,.14,-.27],.029,coat);
  tail.rod([0,.14,-.27],[0,.24,-.327],.022,cream);
  const wag=tail.finish(),legs=[];
  for(const side of [-1,1])for(const end of [-1,1]){
    const leg=kit.assembly(dog,'Paw',[side*.098,.431,end*.205]);
    leg.ball([0,-.087,0],[.059,.141,.076],end<0?coat:blue);
    leg.rod([0,-.154,0],[0,-.253,-.027],.032,rust);
    leg.rod([0,-.253,-.027],[0,-.384,.014],.028,cream);
    leg.ball([0,-.39,.034],[.044,.039,.063],cream);
    legs.push({pivot:leg.finish(),direction:side*end});
  }
  kit.dispose();
  const paths=quarry ? [walks[2],walks[6]] :
    [hillWalk.slice(0,14),hillWalk.slice(-15),[[36,-41],[54,-57],[70,-89],[70.47,-108.26]]];
  const routes=paths.map(points=>prepareActivity({points,speed:1.78,waits:{2:2.7}},campus.surfaceHeight,null,{defer:true}));
  let index=0,clock=0,age=0,faceYaw=0,greeting=0,earned=false;
  const pose={};
  const close=(d)=>dog.visible&&Math.abs(player.floorY-pose.y)<1.45&&Math.hypot(player.x-pose.x,player.z-pose.z)<d;
  function update(dt,viewer,reduced){
    const step=reduced?0:dt;
    age+=step;greeting=Math.max(0,greeting-dt);
    const nearPath=r=>r.points.some(([x,z])=>Math.abs(viewer.x-x)<92&&Math.abs(viewer.z-z)<92);
    const route=routes[index];
    dog.visible=nearPath(route);
    if(!dog.visible){
      const next=(index+1)%routes.length;
      if(age>74&&!nearPath(routes[next])){index=next;age=clock=0;}
      return;
    }
    route.fillHeights();
    const pause=greeting>0||close(2.65)&&viewer.travelMode==='walk';
    if(!pause)clock+=step;
    sampleActivity(route,clock,pose);
    const desired=pause?Math.atan2(player.x-pose.x,player.z-pose.z):pose.heading;
    faceYaw+=Math.atan2(Math.sin(desired-faceYaw),Math.cos(desired-faceYaw))*(reduced?1:1-Math.exp(-dt*8));
    const stepWave=pose.moving&&!pause?Math.sin(clock*11):0;
    const excited=greeting>0&&!reduced?Math.sin(age*12):0;
    dog.position.set(pose.x,pose.y+.032*Math.abs(stepWave)+.082*Math.max(0,excited),pose.z);
    dog.rotation.y=faceYaw;
    for(const {direction,pivot} of legs)pivot.rotation.x=direction*stepWave*.48;
    ears[0].rotation.z=-.11-.14*Math.abs(stepWave)-.14*Math.abs(excited);
    ears[1].rotation.z=-ears[0].rotation.z;
    head.rotation.x=pause?-.38:-.06+.48*Math.max(0,Math.sin(clock*1.3));
    head.rotation.z=pause?.24*Math.sin(age*3):0;
    wag.rotation.y=(pause?.92:.41)*Math.sin(age*(pause?12:6));
  }
  return {update,prompt:()=>close(3.2)&&greeting===0?'Pet Pepper':'',interact(){
    if(!close(3.2)||greeting>0)return false;
    greeting=3;
    announce('Pepper approves of the hat.');
    if(!earned){earned=true;award({id:'hound',label:'Bluetick buddy',points:175});}
    return true;
  }};
}

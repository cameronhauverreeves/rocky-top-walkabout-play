// A small commuter bike for the library plaza. Frame, brakes and handlebar
// share a draw call, with independent wheels and two hinged pedaling legs.
import {vehicleParts} from './vehicle-parts.js';

export function makeCampusCycle(T,figure,shirt,skin,pants) {
  const {assembly,wheelRing,dispose}=vehicleParts(T);
  const body=assembly(figure,'Commuter bike');
  const teal='#436e70',ink='#263b3e',alloy='#b6c3b7',brown='#724c38';
  const crank=[0,.32,-.035],saddle=[0,.92,-.21],head=[0,.89,.40],rear=[0,.34,-.55],front=[0,.34,.55];
  body.rod(crank,saddle,.028,teal);body.rod(crank,[0,.72,.43],.031,teal);
  body.rod(saddle,head,.026,teal);body.rod(head,[0,.72,.43],.032,teal);
  for(const side of [-1,1]){
    const end=[side*.047,rear[1],rear[2]];
    body.rod(crank,end,.013,teal);body.rod(saddle,end,.013,teal);
    body.rod([0,.72,.43],[side*.047,front[1],front[2]],.015,alloy);
  }
  body.ball([0,.966,-.202],[.095,.034,.141],brown);
  body.rod(head,[0,1.06,.42],.018,alloy);body.rod([-.25,1.06,.42],[.25,1.06,.42],.015,alloy);
  for(const side of [-1,1]){
    body.rod([side*.19,1.06,.42],[side*.30,1.06,.42],.023,ink);
    const shoulder=[side*.185,1.391,.021],elbow=[side*.238,1.175,.159],wrist=[side*.254,1.076,.412];
    body.rod(shoulder,elbow,.061,shirt);body.rod(elbow,wrist,.043,skin);
    body.ball(wrist,[.043,.043,.055],skin);
  }
  body.finish();
  const wheels=[rear,front].map(center=>{
    const part=assembly(figure,'Rolling wheel',center);
    wheelRing(part,.315,.024,0,ink,5);wheelRing(part,.290,.009,0,alloy,4);
    for(let n=0;n<12;n++){
      const angle=n*Math.PI/6;
      part.rod([n%2?.018:-.018,0,0],[0,.288*Math.cos(angle),.288*Math.sin(angle)],.004,alloy);
    }
    return part.finish();
  });
  const legs=[-1,1].map(side=>{
    const thigh=assembly(figure,'Cyclist thigh',[side*.117,.967,-.203]);
    thigh.rod([0,0,0],[0,-.445,0],.077,pants);thigh.ball([0,-.445,0],[.066,.06,.068],pants);
    const hip=thigh.finish(),shin=assembly(hip,'Cyclist shin',[0,-.445,0]);
    shin.rod([0,0,0],[0,-.426,0],.052,pants);
    const knee=shin.finish(),shoe=assembly(knee,'Pedal and shoe',[0,-.426,0]);
    shoe.ball([0,.01,.035],[.067,.041,.108],'#e2d0aa');
    shoe.box([0,-.035,0],[.12,.024,.07],ink);
    return {hip,knee,foot:shoe.finish(),side};
  });
  figure.traverse(part=>{if(part.isMesh)part.castShadow=false;});
  dispose();
  return function updateCycle(time,moving) {
    const phase=moving?time*6:0;
    for(const wheel of wheels)wheel.rotation.x=time*8;
    for(const {hip,knee,foot,side} of legs){
      const y=hip.position.y-(.34+side*.166*Math.cos(phase)),z=-.035+side*.166*Math.sin(phase)-hip.position.z;
      const d=Math.min(.870,Math.hypot(y,z)),l1=.445,l2=.426;
      const hipAngle=-Math.atan2(z,y)-Math.acos(Math.max(-1,Math.min(1,(d*d+l1*l1-l2*l2)/(2*d*l1))));
      const shinAngle=Math.atan2(-z-l1*Math.sin(hipAngle),y-l1*Math.cos(hipAngle));
      hip.rotation.x=hipAngle;knee.rotation.x=shinAngle-hipAngle;foot.rotation.x=-shinAngle;
    }
  };
}

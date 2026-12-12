// Shared clock for both characters, the camera and the two impact cues.
// This only stages the stunt. Ownership and steering change on the first frame.
export const contact=.16, touchdown=.89;
function ease(t,start,end){
  const k=Math.min(1,Math.max(0,(t-start)/(end-start)));
  return k*k*(3-2*k);
}

export function createTakeover(start,pickup) {
  const {side,dx,dy,dz}=pickup.takeover;
  const {x,y,z,yaw,speed}=pickup;
  const rightX=side*Math.cos(yaw),rightZ=-side*Math.sin(yaw);
  const hit={type:'snatch',x:x-Math.sin(yaw)*speed*contact,y,z:z-Math.cos(yaw)*speed*contact,dx:rightX,dz:rightZ};
  const land={type:'flop',x:x+dx,y:y+dy,z:z+dz,dx:rightX,dz:rightZ};
  const state={side,start,age:0,advance};
  function advance(dt,events) {
    const t=state.age+dt;
    if(state.age<contact && t>=contact)events.push(hit);
    if(state.age<touchdown && t>=touchdown)events.push(land);
    if(state.age<1.34 && t>=1.34)events.push({type:'protest',bike:pickup.kind==='bike'});
    state.age=t;
    state.approach=1-ease(t,0,contact);
    state.check=ease(t,.025,contact)*(1-ease(t,contact,.32));
    state.vault=ease(t,.095,.31)*(1-ease(t,.31,.51));
    state.plant=ease(t,.42,.53)*(1-ease(t,.53,.73));
    state.pop=ease(t,contact,.34)*(1-ease(t,.34,.56));
    state.reveal=ease(t,0,.38)*(1-ease(t,.84,1.44));
    return t<1.44;
  }
  advance(0);
  return state;
}

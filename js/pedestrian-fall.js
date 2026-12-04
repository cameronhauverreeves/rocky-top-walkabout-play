// A short, authored stunt in metres and seconds. The feet skid, the body tips
// around a world-space axis, and the actor gets a beat on the ground to react.
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const beat=(t,a,b)=>ease((t-a)/(b-a));
export function planFall(x,y,z,yaw,side,impact,variant,floor,canStand){
  const strength=clamp(((impact?.speed??8)-2.7)/12);
  const direction=Math.atan2(impact?.dx??-Math.sin(yaw),impact?.dz??-Math.cos(yaw))+side*.12;
  const dx=Math.sin(direction),dz=Math.cos(direction);
  const atGround=(a,b,previous)=>{
    const h=floor?.(a,b,previous);
    return Number.isFinite(h)&&Math.abs(h-previous)<.72?h:previous;
  };
  const ground=atGround(x,z,y);
  let distance=0,landing=ground;
  const wanted=.43+strength*1.13;
  for(let step=1;step<=6;step++){
    const d=wanted*step/6,px=x+dx*d,pz=z+dz*d;
    const h=floor?.(px,pz,landing)??landing;
    if(!Number.isFinite(h)||Math.abs(h-landing)>.27||canStand&&!canStand(px,pz,landing))break;
    distance=d;landing=h;
  }
  const headHeight=atGround(x+dx*(distance+1.45),z+dz*(distance+1.45),landing);
  const slope=Math.atan2(headHeight-landing,1.45);
  const facing=direction+Math.PI+side*[.16,.48,-.35][variant];
  const turn=Math.atan2(Math.sin(facing-yaw),Math.cos(facing-yaw));
  const rest=.94+.25*strength+.10*variant,rise=rest+.34;
  return {x,y,z,yaw,dx,dz,distance,ground,landing,turn,slope,strength,side,variant,rest,rise,duration:rise+1.25};
}

export function fallPose(f,t){
  const shock=beat(t,0,.12)*(1-beat(t,.18,.45));
  const down=beat(t,.10,.57),rise=beat(t,f.rise,f.rise+.70);
  const land=clamp((t-.57)/.24),bounce=Math.sin(Math.PI*land)*(1-land);
  const skid=1-Math.pow(1-clamp((t-.06)/.78),2);
  const release=beat(t,f.rise+.57,f.duration);
  const flail=beat(t,.01,.20)*(1-beat(t,.42,.73));
  const kick=beat(t,.17,.43)*(1-beat(t,.72,.99));
  const brace=beat(t,f.rest,f.rise+.15)*(1-beat(t,f.rise+.44,f.rise+.76));
  const tilt=(Math.PI*.495-f.slope)*down*(1-rise)-.12*shock-.11*bounce;
  const hop=(.10+.19*f.strength)*Math.sin(Math.PI*clamp((t-.04)/.53))+.095*bounce;
  return {x:f.x+f.dx*f.distance*skid,z:f.z+f.dz*f.distance*skid,
    y:f.y+(f.ground-f.y)*down+(f.landing-f.ground)*skid+hop+.22*down*(1-rise),
    tilt,yaw:f.yaw+f.turn*down,release,flail,kick,brace,down:down*(1-rise),shock};
}

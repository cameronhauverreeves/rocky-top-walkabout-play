// A short, authored stunt in metres and seconds. The feet skid, the body tips
// around a world-space axis, and the actor gets a beat on the ground to react.
// A fast hit first throws the body clear: it flips about its middle, lands,
// skids, sees stars for a moment, then gets up and shakes a fist.
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const beat=(t,a,b)=>ease((t-a)/(b-a));
// Feet-to-middle distance used to spin a thrown body around its centre.
const middle=.9;
// The ground timeline time at which a toppling body first lies flat.
const flat=.57;
export const launchSpeed=6.5;

function clearPath(x,z,dx,dz,y,wanted,floor,canStand,steps,climb){
  let distance=0,landing=y;
  for(let step=1;step<=steps;step++){
    const d=wanted*step/steps,px=x+dx*d,pz=z+dz*d;
    const h=floor?.(px,pz,landing)??landing;
    if(!Number.isFinite(h)||Math.abs(h-landing)>climb||canStand&&!canStand(px,pz,landing))break;
    distance=d;landing=h;
  }
  return {distance,landing};
}

export function planFall(x,y,z,yaw,side,impact,variant,floor,canStand){
  const speed=impact?.speed??8;
  const strength=clamp((speed-2.7)/12);
  const direction=Math.atan2(impact?.dx??-Math.sin(yaw),impact?.dz??-Math.cos(yaw))+side*.12;
  const dx=Math.sin(direction),dz=Math.cos(direction);
  const atGround=(a,b,previous)=>{
    const h=floor?.(a,b,previous);
    return Number.isFinite(h)&&Math.abs(h-previous)<.72?h:previous;
  };
  const ground=atGround(x,z,y);
  // A thrown body clears small steps and kerbs before it touches down.
  const throwStrength=clamp((speed-launchSpeed)/10);
  let air=0,apex=0,flips=0,twist=0,thrown=0,touchdown=ground;
  if(speed>=launchSpeed){
    const flight=clearPath(x,z,dx,dz,ground,.9+4.3*throwStrength,floor,canStand,10,.45);
    if(flight.distance>.6){
      thrown=flight.distance;touchdown=flight.landing;
      air=.30+.36*throwStrength;apex=.38+1.75*throwStrength;
      flips=speed>=11?1:0;
      twist=side*Math.PI*(variant===1?2:1)*throwStrength;
    }
  }
  const sx=x+dx*thrown,sz=z+dz*thrown;
  const slide=clearPath(sx,sz,dx,dz,touchdown,thrown?.35+.85*throwStrength:.43+strength*1.13,floor,canStand,6,.27);
  const {distance,landing}=slide;
  const headHeight=atGround(sx+dx*(distance+1.45),sz+dz*(distance+1.45),landing);
  const slope=Math.atan2(headHeight-landing,1.45);
  const facing=direction+Math.PI+side*[.16,.48,-.35][variant];
  const turn=Math.atan2(Math.sin(facing-yaw),Math.cos(facing-yaw));
  // Strong hits leave the person seeing stars a little longer, then a fist shake.
  const rest=.94+.25*strength+.10*variant+(air?.35:0),rise=rest+.34;
  const fist=strength>.2?.95:0;
  const releaseAt=rise+.57+fist;
  // Ground-phase times are shifted by the throw. These two are in real seconds.
  const shift=air?air-flat:0;
  return {x,y,z,yaw,dx,dz,distance,ground,landing,turn,slope,strength,side,variant,rest,rise,
    air,apex,flips,twist,thrown,touchdown,fist,releaseAt,restAt:rest+shift,resume:releaseAt+shift,
    duration:releaseAt+.68+shift};
}

// Ground phase: the body topples (or, after a throw, lands flat) and skids.
function groundPose(f,t,x,y,z,ground,thrown){
  const shock=thrown?0:beat(t,0,.12)*(1-beat(t,.18,.45));
  const down=thrown?1:beat(t,.10,flat);
  const rise=beat(t,f.rise,f.rise+.70);
  const land=clamp((t-flat)/.24),bounce=Math.sin(Math.PI*land)*(1-land)*(thrown?1.6:1);
  const skid=thrown?1-Math.pow(1-clamp((t-flat)/.55),2):1-Math.pow(1-clamp((t-.06)/.78),2);
  const release=beat(t,f.releaseAt,f.releaseAt+.68);
  const flail=thrown?.55*(1-beat(t,flat,.85)):beat(t,.01,.20)*(1-beat(t,.42,.73));
  const kick=beat(t,.17,.43)*(1-beat(t,.72,.99));
  const brace=beat(t,f.rest,f.rise+.15)*(1-beat(t,f.rise+.44,f.rise+.76));
  const tilt=(Math.PI*.495-f.slope)*down*(1-rise)-.12*shock-.11*bounce;
  const hop=thrown?.13*bounce:(.10+.19*f.strength)*Math.sin(Math.PI*clamp((t-.04)/.53))+.095*bounce;
  // Face the direction the hit came from, raise a fist, then turn back.
  const standing=beat(t,f.rise+.45,f.rise+.75);
  const shake=f.fist?standing*(1-beat(t,f.releaseAt-.18,f.releaseAt+.25)):0;
  const glare=f.fist?Math.atan2(-f.dx,-f.dz):f.yaw+f.turn;
  const settled=f.yaw+f.turn+(thrown?f.twist:0);
  const yaw=settled+Math.atan2(Math.sin(glare-settled),Math.cos(glare-settled))*standing*(f.fist?1:0);
  const dazed=down*(1-rise)*beat(t,flat+.15,flat+.35);
  return {x:x+f.dx*f.distance*skid,z:z+f.dz*f.distance*skid,
    y:y+(ground-y)*down+(f.landing-ground)*skid+hop+.22*down*(1-rise),
    tilt,yaw,release,flail,kick,brace,down:down*(1-rise),shock,shake,dazed,airborne:0};
}

export function fallPose(f,t){
  if(!f.air)return groundPose(f,t,f.x,f.y,f.z,f.ground,false);
  if(t>=f.air){
    const sx=f.x+f.dx*f.thrown,sz=f.z+f.dz*f.thrown;
    return groundPose(f,t-f.air+flat,sx,f.touchdown,sz,f.touchdown,true);
  }
  // Ballistic middle of the body, with the feet placed around it.
  const p=clamp(t/f.air),lying=Math.PI*.495-f.slope;
  const turnRate=Math.pow(p,.85);
  const tilt=(lying+2*Math.PI*f.flips)*turnRate;
  const startY=f.ground+middle,endY=f.touchdown+.22+middle*Math.cos(lying);
  const reach=f.thrown+middle*Math.sin(lying);
  const cy=startY+(endY-startY)*p+4*f.apex*p*(1-p);
  const cx=f.x+f.dx*reach*p,cz=f.z+f.dz*reach*p;
  const c=Math.cos(tilt),s=Math.sin(tilt);
  const yaw=f.yaw+f.turn*ease(p)+f.twist*(1-Math.pow(1-p,2));
  const lift=beat(t,0,.08);
  return {x:cx-middle*s*f.dx,y:cy-middle*c,z:cz-middle*s*f.dz,tilt,yaw,release:0,
    flail:lift,kick:.6+.4*Math.sin(t*19),brace:0,down:1,shock:1-lift,shake:0,dazed:0,airborne:1};
}

// Head position for the stars that circle a dazed person.
export function fallHead(f,pose,out){
  const c=Math.cos(pose.tilt),s=Math.sin(pose.tilt);
  out.x=pose.x+f.dx*1.62*s;out.y=pose.y+1.62*c+.28;out.z=pose.z+f.dz*1.62*s;
  return out;
}

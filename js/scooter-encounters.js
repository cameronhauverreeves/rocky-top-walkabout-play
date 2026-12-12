// Sweep relative to the other traveler so two moving objects cannot skip past one
// another between frames. A vehicle's narrow side stays narrow even on a diagonal.
export function intersection(ax,az,bx,bz,target,margin) {
  const dx=bx-ax,dz=bz-az;
  if (target.kind==='person') {
    const radius=target.radius+margin;
    const c=ax*ax+az*az-radius*radius;
    if(c<=0)return 0;
    const a=dx*dx+dz*dz,b=ax*dx+az*dz,disc=b*b-a*c;
    if(a<1e-9||disc<0)return Infinity;
    const t=(-b-Math.sqrt(disc))/a;
    return t>=0&&t<=1?t:Infinity;
  }
  const s=Math.sin(target.yaw),c=Math.cos(target.yaw);
  let entry=0,exit=1;
  for(const [start,delta,extent] of [
    [ax*c-az*s,dx*c-dz*s,target.halfWidth+margin],
    [ax*s+az*c,dx*s+dz*c,target.halfLength+margin]
  ]){
    if(Math.abs(delta)<1e-8){if(Math.abs(start)>extent)return Infinity;continue;}
    const t1=(-extent-start)/delta,t2=(extent-start)/delta;
    entry=Math.max(entry,Math.min(t1,t2));exit=Math.min(exit,Math.max(t1,t2));
    if(entry>exit)return Infinity;
  }
  return entry;
}

// How far off the centre line a contact can be and still count as a full hit,
// as a share of the combined reach. Only a near dead-centre hit is a crash;
// anything wider pushes the person out of the way and Davy carries on.
export const glanceShare=.15, clipSpeed=3, clipFling=10;

// The person's offset from the line of travel at contact: a share near 0 is
// dead centre, near 1 is a brush with the edge. Only people and riders glance.
export function glance(from,target,dx,dz,t,riderSpeed){
  if(riderSpeed<clipSpeed||target.kind!=='person'&&target.kind!=='rider')return null;
  const length=Math.hypot(dx,dz);
  if(length<1e-6)return null;
  const ux=dx/length,uz=dz/length;
  // Rider position relative to the target at the moment of contact.
  const fraction=Number.isFinite(t)?t:0;
  const px=from.x-(target.prevX??target.x)+dx*fraction,pz=from.z-(target.prevZ??target.z)+dz*fraction;
  const along=px*ux+pz*uz,ox=px-along*ux,oz=pz-along*uz,offset=Math.hypot(ox,oz);
  let reach=target.radius+.31;
  if(target.kind!=='person'){
    const s=Math.sin(target.yaw??0),c=Math.cos(target.yaw??0);
    reach=target.halfWidth*Math.abs(-uz*c-ux*s)+target.halfLength*Math.abs(-uz*s+ux*c)+.31;
  }
  if(offset<glanceShare*reach)return null;
  // Out from the rider's line, with a little of the rider's own motion.
  const outX=-ox/offset,outZ=-oz/offset,fx=outX+ux*.55,fz=outZ+uz*.55,f=Math.hypot(fx,fz);
  // Which side of the rider they were on: right is +1, as for the full hit.
  const side=outX*-uz+outZ*ux>=0?1:-1;
  return {dx:fx/f,dz:fz/f,side,share:offset/reach};
}

export function createScooterEncounters(onNearMiss) {
  const ignored=new Map();
  let dodged=new WeakSet();
  let cooldown=0;
  function reset(){ignored.clear();dodged=new WeakSet();cooldown=0;}
  function update(dt,from,to,heading,groups,{reducedMotion=false,hold=.85,reach=1.35}={}){
    cooldown=Math.max(0,cooldown-dt);
    for(const [target,time] of ignored){
      if(time>dt)ignored.set(target,time-dt);
      else if(Math.hypot(to.x-target.x,to.z-target.z)>(target.halfLength??target.radius)+1.6)ignored.delete(target);
    }
    if(cooldown||dt<=0)return;
    const riderSpeed=Math.hypot(to.x-from.x,to.z-from.z)/dt;
    let victim,first=Infinity,dodge,near;
    for(const group of groups)for(const target of group??[]){
      const bx=to.x-target.x,bz=to.z-target.z;
      const ax=from.x-(target.prevX??target.x),az=from.z-(target.prevZ??target.z);
      const bound=(target.halfLength??target.radius)+4;
      if(Math.min(ax,bx)>bound||Math.max(ax,bx)<-bound||Math.min(az,bz)>bound||Math.max(az,bz)<-bound){dodged.delete(target);continue;}
      if(ignored.has(target)||target.down||target.kind==='person'&&riderSpeed<1.1)continue;
      const relativeSpeed=Math.hypot(bx-ax,bz-az)/dt;
      if(relativeSpeed<1.1)continue;
      const t=intersection(ax,az,bx,bz,target,.31);
      // Mounting next to a car, or ending a crash cooldown in a crowd,
      // can start a frame already touching. Let the rider pull away.
      if(t===0 && ax*(bx-ax)+az*(bz-az)>=0)continue;
      const y=from.y+(to.y-from.y)*(Number.isFinite(t)?t:1);
      if(y>target.y+(target.kind==='bus'?2.8:reach)||y+1.45<target.y)continue;
      if(t<first){first=t;victim=target;}
      else if(!victim&&target.kind==='person'&&relativeSpeed>2.5&&ax*(bx-ax)+az*(bz-az)<0&&intersection(ax,az,bx,bz,target,.98)<Infinity)dodge=target;
      // Count the closest pass only after actually clearing the target.
      // Approaching a bumper and heading straight into it isn't a near miss.
      if(onNearMiss && riderSpeed>4 && relativeSpeed>3 && !victim &&
          ax*(bx-ax)+az*(bz-az)<0 && bx*(bx-ax)+bz*(bz-az)>=0 &&
          intersection(ax,az,bx,bz,target,1.05)<Infinity)near=target;
    }
    if(near&&!victim)onNearMiss(near);
    const target=victim??dodge;
    if(!target)return;
    const side=(target.x-to.x)*Math.cos(heading)-(target.z-to.z)*Math.sin(heading)>=0?1:-1;
    if(!victim){
      if(!dodged.has(target)){target.react?.('dodge',side,{reducedMotion});dodged.add(target);}
      return;
    }
    ignored.set(target,1.6);
    const dx=to.x-from.x-(target.x-(target.prevX??target.x)),dz=to.z-from.z-(target.z-(target.prevZ??target.z));
    const travel=Math.hypot(dx,dz),speed=travel/dt;
    const clip=glance(from,target,dx,dz,first,riderSpeed);
    if(clip){
      // Caught on the edge of the path: knock them sideways and carry on.
      cooldown=Math.min(hold,.2);
      const fling=Math.min(15,Math.max(clipFling,speed*1.2));
      target.react?.('hit',clip.side,{dx:clip.dx,dz:clip.dz,speed:fling,glancing:true,reducedMotion});
      return {target,side:clip.side,fraction:first,speed,glancing:true,dx:clip.dx,dz:clip.dz};
    }
    cooldown=hold;
    target.react?.('hit',side,{dx:dx/travel,dz:dz/travel,speed,reducedMotion});
    return {target,side,fraction:first,speed};
  }
  return {update,reset};
}

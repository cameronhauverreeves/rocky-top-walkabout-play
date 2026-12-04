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

export function createScooterEncounters() {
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
    let victim,first=Infinity,dodge;
    for(const group of groups)for(const target of group??[]){
      const bx=to.x-target.x,bz=to.z-target.z;
      const ax=from.x-(target.prevX??target.x),az=from.z-(target.prevZ??target.z);
      const bound=(target.halfLength??target.radius)+4;
      if(Math.min(ax,bx)>bound||Math.max(ax,bx)<-bound||Math.min(az,bz)>bound||Math.max(az,bz)<-bound){dodged.delete(target);continue;}
      if(ignored.has(target)||target.down||target.kind==='person'&&riderSpeed<1.1)continue;
      const relativeSpeed=Math.hypot(bx-ax,bz-az)/dt;
      if(relativeSpeed<1.1)continue;
      const t=intersection(ax,az,bx,bz,target,.31);
      const y=from.y+(to.y-from.y)*(Number.isFinite(t)?t:1);
      if(y>target.y+(target.kind==='bus'?2.8:reach)||y+1.45<target.y)continue;
      if(t<first){first=t;victim=target;}
      else if(!victim&&target.kind==='person'&&relativeSpeed>2.5&&ax*(bx-ax)+az*(bz-az)<0&&intersection(ax,az,bx,bz,target,.98)<Infinity)dodge=target;
    }
    const target=victim??dodge;
    if(!target)return;
    const side=(target.x-to.x)*Math.cos(heading)-(target.z-to.z)*Math.sin(heading)>=0?1:-1;
    if(!victim){
      if(!dodged.has(target)){target.react?.('dodge',side,{reducedMotion});dodged.add(target);}
      return;
    }
    ignored.set(target,1.6);cooldown=hold;
    const dx=to.x-from.x-(target.x-(target.prevX??target.x)),dz=to.z-from.z-(target.z-(target.prevZ??target.z));
    const travel=Math.hypot(dx,dz),speed=travel/dt;
    target.react?.('hit',side,{dx:dx/travel,dz:dz/travel,speed,reducedMotion});
    return {target,side,fraction:first,speed};
  }
  return {update,reset};
}

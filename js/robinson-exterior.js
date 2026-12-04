import { ways } from './geography.js';
import { ROBINSON_LOBBY, ROBINSON_ENTRY_EDGE, ROBINSON_REAR_EDGE, ROBINSON_REAR_FRACTION,
  robinsonFloor, apron, apronHeight, rearFloor, rearStair, rearStairHeight, rearHalfWidth, rearFootHeight } from './robinson-layout.js';

const limestone = '#dfd1b3', stoneShade = '#b6a98e', metal = '#bac1b6', glass = '#657d80';

// Give each glass leaf thickness and turn it on its hinge. The opening between
// the leaves stays empty all the way into the reception room.
function doorLeaves(ctx,face,center,y) {
  const half=ROBINSON_LOBBY.doorWidth/2, top=ROBINSON_LOBBY.doorHeight;
  for(const side of [-1,1]){
    const hinge=face.point(center+side*(half+.035),0,-.05);
    const tip=face.point(center+side*(half-.025),0,-1.11);
    const leaf=ctx.facade(ctx.batch,[hinge[0],hinge[2]],[tip[0],tip[2]],side<0);
    const w=leaf.length;
    leaf.band(0,.065,y+.025,y+top,.03,metal,-.035);
    leaf.band(w-.085,w,y+.025,y+top,.03,metal,-.035);
    leaf.band(.065,w-.085,y+.025,y+.21,.03,metal,-.035);
    leaf.band(.065,w-.085,y+top-.09,y+top,.03,metal,-.035);
    leaf.panel(.065,w-.085,y+.21,y+top-.09,0,'walls-galleryWindow',glass);
    leaf.band(.065,w-.085,y+.93,y+1.0,.05,metal,-.025);
    leaf.band(.16,w-.14,y+.99,y+1.035,.105,'#d8d8c9',.04);
  }
}

function portal(ctx,f,s,y) {
  const half=ROBINSON_LOBBY.doorWidth/2, h=ROBINSON_LOBBY.doorHeight;
  const radius=half+.10, archBand=.23, crown=.62, head=y+h+.08;
  const archY=t=>head+crown*(1-Math.abs(t)**1.65);
  // The masonry is built around the arch, including its recessed soffit and
  // fanlight above the door frame. No pane spans the clear opening below.
  for(let i=0;i<12;i++){
    const t0=i/6-1,t1=(i+1)/6-1,x0=s+t0*radius,x1=s+t1*radius;
    const o0=s+t0*(radius+archBand),o1=s+t1*(radius+archBand);
    const y0=archY(t0), y1=archY(t1);
    const p=(x,z,d)=>f.point(x,z,d);
    ctx.batch.quad(ctx.wallKey,p(o0,y0+archBand,0),p(o1,y1+archBand,0),
      p(o1,head+crown+archBand+.06,0),p(o0,head+crown+archBand+.06,0),ctx.wall);
    ctx.batch.quad('structure',p(x0,y0,.19),p(x1,y1,.19),p(o1,y1+archBand,.19),p(o0,y0+archBand,.19),i%3===1?'#e8dac0':limestone);
    ctx.batch.quad('structure',p(x0,y0,.19),p(x1,y1,.19),p(x1,y1,-.12),p(x0,y0,-.12),stoneShade);
    ctx.batch.quad('walls-campusWindow',p(x0,head-.035,-.09),p(x1,head-.035,-.09),p(x1,y1,-.09),p(x0,y0,-.09),glass);
  }
  for(const side of [-1,1]){
    const edge=s+side*radius, outside=s+side*(radius+archBand);
    const left=Math.min(edge,outside),right=Math.max(edge,outside);
    f.band(left,right,y-.04,head+.016,.18,limestone,-.18);
    f.band(left-.04,right+.04,head-.1,head+.025,.235,limestone,.11);
    for(let h0=.48;h0<h;h0+=.45) f.panel(left,right,y+h0,y+h0+.012,.186,'structure',stoneShade);
    const l=side<0?s-radius:s+half,r=side<0?s-half:s+radius;
    f.band(l,r,y,head,.01,metal,-.16);
  }
  f.band(s-radius,s+radius,y+h,head,-.005,metal,-.16);
  for(const offset of [-.54,0,.54]) f.panel(s+offset-.023,s+offset+.023,head-.01,archY(offset/radius),-.06,'structure',metal);
  doorLeaves(ctx,f,s,y);
  return {half:radius+archBand,cap:head+crown+archBand+.06};
}

function bayWindows(ctx,f,s,top,y) {
  const eave=top-.08, gableRise=3.45;
  const ridge=eave+gableRise, front=.075;
  const left=s-f.length/2,right=s+f.length/2;
  ctx.batch.tri(ctx.wallKey,f.point(left,eave,front),f.point(right,eave,front),f.point(s,ridge,front),ctx.wall,
    [[0,0],[f.length/2.7,0],[f.length/5.4,gableRise/1.45]]);
  // A narrow limestone coping outlines the red-brick gable.
  for(const x of [left,right]){
    ctx.batch.quad('structure',f.point(x,eave,.14),f.point(s,ridge,.14),f.point(s,ridge+.13,.14),f.point(x,eave+.13,.14),limestone);
    ctx.batch.quad('roofs',f.point(x,eave+.13,.14),f.point(s,ridge+.13,.14),f.point(s,ridge+.13,-2.35),f.point(x,eave+.13,-2.35),'#984f3a');
  }
  function window(x,low,w,h,d){
    f.band(x-w/2-.06,x+w/2+.06,low-.07,low+h+.06,d+.012,limestone,d-.10);
    f.panel(x-w/2,x+w/2,low,low+h,d+.03,'walls-campusWindow',glass);
    f.panel(x-.024,x+.024,low,low+h,d+.045,'structure',metal);
    f.panel(x-w/2,x+w/2,low+h*.57,low+h*.57+.035,d+.05,'structure',metal);
  }
  const first=y+3.62, last=eave-3.47;
  for(let row=0;row<3;row++){
    const low=first+(last-first)*row/2;
    // Stacked canted oriels are the first thing visible over the entrance arch.
    const outline=[[-1.36,.02],[-.98,.47],[.98,.47],[1.36,.02]];
    for(let i=1;i<outline.length;i++){
      const [a,d]=outline[i-1],[b,e]=outline[i],p=f.point(s+a,0,d),q=f.point(s+b,0,e);
      const face=ctx.facade(ctx.batch,[p[0],p[2]],[q[0],q[2]],true);
      face.band(0,face.length,low-.42,low+1.67,.045,limestone,-.08);
      face.band(-.045,face.length+.045,low-.42,low-.29,.105,limestone,.015);
      windowOnOriel(face,low);
      ctx.batch.quad('structure',f.point(s+a,low-.42,d),f.point(s+b,low-.42,e),f.point(s+b,low-.42,0),f.point(s+a,low-.42,0),stoneShade);
      ctx.batch.quad('structure',f.point(s+a,low+1.67,d),f.point(s+b,low+1.67,e),f.point(s+b,low+1.67,0),f.point(s+a,low+1.67,0),limestone);
    }
    for(const offset of [-2.56,2.56]) window(s+offset,low+.02,.38,1.27,.035);
  }
  for(const side of [-1,1]) window(s+side*2.56,y+.66,.37,1.31,.025);
  const tile=.405, checkerY=last+1.85;
  for(let r=0;r<3;r++) for(let c=0;c<6;c++) {
    if((r+c)%2===0) f.panel(s+(c-3)*tile,s+(c-2)*tile,checkerY+r*tile,checkerY+(r+1)*tile,.10,'structure',limestone);
  }
  window(s,eave+.12,.43,1.19,.15);
}

function windowOnOriel(f,low) {
  f.panel(.065,f.length-.065,low,low+1.48,.066,'walls-campusWindow',glass);
  if(f.length>1) for(const i of [1,2]) {
    const x=f.length*i/3;
    f.panel(x-.034,x+.034,low,low+1.48,.083,'structure',limestone);
  }
  f.panel(.055,f.length-.055,low+.86,low+.90,.083,'structure',metal);
}

function apronPaving(ctx,f,s,y){
  const {halfWidth, levelDepth, end}=apron;
  const sample=(d,u)=>apronHeight(ctx.groundHeight,y,u,d);
  for(const [d0,d1] of [[0,levelDepth],[levelDepth,end]]){
    for(const [u0,u1] of [[-halfWidth,0],[0,halfWidth]]){
      const corners=[[u0,d0],[u1,d0],[u1,d1],[u0,d1]];
      ctx.batch.quad('concrete',...corners.map(([u,d])=>f.point(s+u,sample(d,u),d)),'#c9c2af',
        corners.map(([u,d])=>[u/2,d/2]));
    }
  }
  for(const side of [-halfWidth,halfWidth]){
    const corners=[0,levelDepth,end].map(d=>f.point(s+side,sample(d,side),d));
    for(let i=1;i<corners.length;i++){
      const a=corners[i-1],b=corners[i];
      ctx.batch.quad('structure',a,b,[b[0],b[1]-.4,b[2]],[a[0],a[1]-.4,a[2]],stoneShade);
    }
  }
  ctx.access.add(f,s,halfWidth,end,sample);
}

function courtyardSteps(ctx) {
  // Campus footway at the southwest corner of the terrace, at the stair shown
  // in UT's dedication photo. The other side follows its existing graded path.
  const [foot,head]=ways.find(w=>w.id==='w962532629').points;
  const length=Math.hypot(head[0]-foot[0],head[1]-foot[1]);
  const dx=(head[0]-foot[0])/length,dz=(head[1]-foot[1])/length;
  const left=[foot[0]-dz,foot[1]+dx],right=[foot[0]+dz,foot[1]-dx];
  const f=ctx.facade(ctx.batch,left,right,true), center=f.length/2, half=1.11;
  const n=Math.ceil(length/.37), run=length/n;
  const grade=(u,d)=>{const p=f.point(center+u,0,d);return ctx.groundHeight(p[0],p[2]);};
  const levels=Array.from({length:n},(_,i)=>Math.max(...[-half,0,half].map(u=>grade(u,(i+1)*run)))+.10);
  for(let i=0;i<n;i++){
    const a=i*run,b=a+run,y=levels[i],prev=i?levels[i-1]:grade(0,0);
    ctx.batch.quad('concrete',f.point(center-half,y,a),f.point(center+half,y,a),f.point(center+half,y,b),f.point(center-half,y,b),'#c5bfaa');
    if(Math.abs(y-prev)>.015) ctx.batch.quad('structure',f.point(center-half,prev,a),f.point(center+half,prev,a),f.point(center+half,y,a),f.point(center-half,y,a),stoneShade);
  }
  for(const side of [-1,1]){
    for(let i=0;i<n;i+=4){
      const j=Math.min(i+4,n),at=i*run,to=j*run,y=levels[i],end=levels[Math.min(j,n-1)];
      const u=center+side*(half+.075),color='#4c5149';
      const a=f.point(u,y+.445,at);
      ctx.box(a[0],a[1],a[2],.052,.89,.052,0,color);
      const postThickness=.032;
      for(const off of [-postThickness,postThickness]){
        ctx.batch.quad('structure',f.point(u+off,y+.87,at),f.point(u+off,end+.87,to),f.point(u+off,end+.925,to),f.point(u+off,y+.925,at),color);
      }
      ctx.batch.quad('structure',f.point(u-postThickness,y+.925,at),f.point(u-postThickness,end+.925,to),
        f.point(u+postThickness,end+.925,to),f.point(u+postThickness,y+.925,at),color);
    }
  }
  ctx.access.add(f,center,half,length,d=>levels[Math.min(n-1,Math.max(0,Math.floor(d/run)))]);
}

function rearSteps(ctx,f,s,y) {
  const {landing,run,count,rise}=rearStair, end=landing+run*count;
  const point=(u,h,d)=>f.point(s+u,h,d);
  const drawTread=(d0,d1,h,prev)=>{
    const a=rearHalfWidth(d0), b=rearHalfWidth(d1);
    ctx.batch.quad('concrete',point(-a,h,d0),point(a,h,d0),point(b,h,d1),point(-b,h,d1),'#bcbba9');
    if(prev>h) ctx.batch.quad('structure',point(-a,prev,d0),point(a,prev,d0),point(a,h,d0),point(-a,h,d0),'#9f9987');
  };
  drawTread(0,landing,y,y);
  for(let i=0;i<count;i++) drawTread(landing+i*run,landing+(i+1)*run,y-(i+1)*rise,y-i*rise);
  // Level the foot of the stairs into the approach. The court falls across
  // the steps, so the far edge follows the grade on each side individually.
  const half=rearHalfWidth(end), outer=end+rearStair.apron;
  const foot=(s,d)=>point(s,rearFootHeight(ctx.groundHeight,y,s,d),d);
  const skirts=(p,q)=>ctx.batch.quad('structure',p,q,[q[0],q[1]-.75,q[2]],[p[0],p[1]-.75,p[2]],stoneShade);
  for(const [l,r] of [[-half,0],[0,half]]){
    ctx.batch.quad('concrete',foot(l,end),foot(r,end),foot(r,outer),foot(l,outer),'#c0bdab',
      [[l/2,0],[r/2,0],[r/2,.46],[l/2,.46]]);
    skirts(foot(l,outer),foot(r,outer));
  }
  for(const s of [-half,half]) skirts(foot(s,end),foot(s,outer));
  function wallTop(d) {
    const t=Math.max(0,Math.min(1,(d-landing)/(end-landing)));
    return y+.87-t*(count*rise+.42);
  }
  for(const side of [-1,1]){
    for(let i=0;i<=count;i++){
      const a=i===0?0:landing+(i-1)*run, b=landing+i*run;
      const h0=wallTop(a),h1=wallTop(b), ia=side*rearHalfWidth(a),ib=side*rearHalfWidth(b);
      const oa=ia+side*.28,ob=ib+side*.28, bottom=y-count*rise-.9;
      const uv=[[a/2.7,bottom/1.4],[b/2.7,bottom/1.4],[b/2.7,h1/1.4],[a/2.7,h0/1.4]];
      for(const [xa,xb] of [[ia,ib],[oa,ob]]) ctx.batch.quad(ctx.wallKey,
        point(xa,bottom,a),point(xb,bottom,b),point(xb,h1,b),point(xa,h0,a),ctx.wall,uv);
      ctx.batch.quad('structure',point(ia-side*.04,h0+.045,a),point(ib-side*.04,h1+.045,b),
        point(ob+side*.04,h1+.045,b),point(oa+side*.04,h0+.045,a),limestone);
      if(i===count) ctx.batch.quad(ctx.wallKey,point(ib,bottom,b),point(ob,bottom,b),point(ob,h1,b),point(ib,h1,b),ctx.wall);
    }
  }
  const bar='#454f48', first=landing-.11, last=end-.06;
  for(const d of [first,landing+run*4,last]){
    const h=rearStairHeight(y,d),p=point(0,h+.448,d);
    ctx.box(p[0],p[1],p[2],.058,.896,.058,0,bar);
  }
  const ends=[[first,y+.915],[last,y-count*rise+.915]];
  for(const [d,h] of ends){
    const p=point(0,h-.065,d);
    ctx.box(p[0],p[1],p[2],.065,.13,.065,0,bar);
  }
  const [[a,h0],[b,h1]]=ends;
  for(const x of [-.031,.031]) ctx.batch.quad('structure',point(x,h0-.025,a),point(x,h1-.025,b),point(x,h1+.03,b),point(x,h0+.03,a),bar);
  ctx.batch.quad('structure',point(-.031,h0+.03,a),point(-.031,h1+.03,b),point(.031,h1+.03,b),point(.031,h0+.03,a),bar);
  ctx.access.add(f,s,rearHalfWidth(end),end,(d,u)=>Math.abs(u)<=rearHalfWidth(d)?rearStairHeight(y,d):undefined);
}

function rearEntrance(ctx) {
  const f=ctx.faces[ROBINSON_REAR_EDGE],s=f.length*ROBINSON_REAR_FRACTION;
  const y=rearFloor(ctx.groundHeight),h=ROBINSON_LOBBY.doorHeight,half=ROBINSON_LOBBY.doorWidth/2;
  const left=s-half-.10,right=s+half+.10,head=y+h+.48;
  f.wall(0,left,ctx.bottom,ctx.top,0,ctx.wallKey,ctx.wall);
  f.wall(right,f.length,ctx.bottom,ctx.top,0,ctx.wallKey,ctx.wall);
  f.wall(left,right,ctx.bottom,y,0,ctx.wallKey,ctx.wall);
  f.wall(left,right,head,ctx.top,0,ctx.wallKey,ctx.wall);
  f.returns(left,right,y,head,.09,-.10,stoneShade);
  f.band(left,s-half,y,head,.04,metal,-.09);
  f.band(s+half,right,y,head,.04,metal,-.09);
  f.band(left,right,head,head+.19,.12,limestone,-.035);
  f.panel(s-half,s+half,y+h,head,-.045,'walls-campusWindow',glass);
  f.panel(s-.034,s+.034,y+h,head,-.008,'structure',metal);
  f.band(s-half,s+half,y+h,y+h+.078,.04,metal,-.10);
  doorLeaves(ctx,f,s,y);
  for(let n=0;n<5;n++){
    const low=y+.77+n*3.20;
    if(low+1.5>ctx.top-.3)break;
    for(const [x,w] of [[s,1.05],[f.length*.77,1.32]]){
      if(n===0&&x===s)continue;
      f.panel(x-w/2,x+w/2,low,low+1.48,.026,'walls-campusWindow',glass);
      f.band(x-w/2-.07,x+w/2+.07,low-.085,low+.02,.105,limestone);
      f.panel(x-.028,x+.028,low,low+1.48,.05,'structure',metal);
    }
    if(n===1||n===3)f.band(0,f.length,low-.43,low-.29,.10,limestone);
  }
  rearSteps(ctx,f,s,y);
}

export function drawRobinsonEntrance(ctx){
  const f=ctx.faces[ROBINSON_ENTRY_EDGE],s=f.length/2,y=robinsonFloor(ctx.groundHeight);
  const door=portal(ctx,f,s,y);
  f.wall(0,s-door.half,ctx.bottom,ctx.top,0,ctx.wallKey,ctx.wall);
  f.wall(s+door.half,f.length,ctx.bottom,ctx.top,0,ctx.wallKey,ctx.wall);
  f.wall(s-door.half,s+door.half,ctx.bottom,y,0,ctx.wallKey,ctx.wall);
  f.wall(s-door.half,s+door.half,door.cap,ctx.top,0,ctx.wallKey,ctx.wall);
  bayWindows(ctx,f,s,ctx.top,y);
  apronPaving(ctx,f,s,y);
  courtyardSteps(ctx);
  rearEntrance(ctx);
}

// East Lawn is aligned to the Student Union facade and the mapped Fulmer sidewalk.
// The USGS ground survey predates these terraces. Each constructed surface
// below supplies both its visible top and the floor picked by the walker.
import { along, inRing, SpatialGrid } from './campus-surfaces.js';
import { drawGalleryApron, galleryApronFloor, gallerySoilCeiling } from './mortgage-plaza.js';
import { landcover, points } from './geography.js';

const axisLength=Math.hypot(.414,.910),ux=-.414/axisLength,uz=-.910/axisLength;
const origin=[147.83,-313.48];
function world(u,v){return [origin[0]+u*ux-v*uz,origin[1]+u*uz+v*ux];}
function local(x,z){
  const dx=x-origin[0],dz=z-origin[1];
  return [dx*ux+dz*uz,-dx*uz+dz*ux];
}
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
export function eastLawnContains(x,z) {
  if(x<112||x>179||z< -391||z> -297)return false;
  const [u,v]=local(x,z);
  return u>=-10.5&&u<=66.5&&v>=.25&&v<=23.8;
}
export function unionPlantingClear(x,z){return eastLawnContains(x,z);}
const picnicCourt=[[178.9,-186.0],[190.5,-197.75],[196.8,-202.05],[195.24,-194.45],
  [193.99,-189.42],[192.60,-186.83],[191.31,-184.92],[189.44,-182.58],
  [187.59,-180.82],[185.95,-178.70],[182.8,-180.05]];
const concourse=[[194.24,-233.75],[198.43,-236.22],[203.8,-238.67],[207,-239.49],
  [212.85,-228.72],[217.81,-219.6],[220.55,-215.45],[217.65,-207.60],
  [211.13,-207.67],[205.1,-202.44],[198.8,-209.5],[192.45,-221.89],[191.57,-226.62]];
const bridgeLawn=landcover.find(a=>a.id==='w1477806502');
const picnicLevel=(x,z)=>31.99+.008*(x-188)-.010*(z+187);

export function addUnionLandscape(THREE,batch,sticks,network,ground) {
  const blocks=new SpatialGrid(12),patches=[];
  const cap='#d6cbbc',pave='#d1c9ba',metal='#444746',turf='#708644';
  function registerBlock(a,b,width,low,high,endLow=low,endHigh=high){
    const [x,z]=a,[ex,ez]=b,dx=ex-x,dz=ez-z;
    blocks.add({x,z,dx,dz,d2:dx*dx+dz*dz,width,low,high,endLow,endHigh},
      Math.min(x,ex)-width,Math.min(z,ez)-width,Math.max(x,ex)+width,Math.max(z,ez)+width);
  }
  drawGalleryApron(batch,registerBlock);
  function blocked(x,z,previous){
    return blocks.get(x,z).some(b=>{
      const t=b.d2?clamp(((x-b.x)*b.dx+(z-b.z)*b.dz)/b.d2,0,1):0;
      if(Number.isFinite(previous)&&(previous>=b.high+t*(b.endHigh-b.high)-.001||previous+1.75<=b.low+t*(b.endLow-b.low)))return false;
      return (x-b.x-t*b.dx)**2+(z-b.z-t*b.dz)**2<b.width*b.width;
    });
  }
  const at=(p,y)=>[p[0],y,p[1]];
  function beam(a,b,w,loA,loB,hiA,hiB,color,key='structure'){
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(l<.001)return;
    const nx=-(b[1]-a[1])/l*w/2,nz=(b[0]-a[0])/l*w/2;
    const q=(p,y,s)=>[p[0]+s*nx,y,p[1]+s*nz];
    for(const s of [-1,1])batch.quad(key,q(a,loA,s),q(b,loB,s),q(b,hiB,s),q(a,hiA,s),color,
      [[0,loA/1.19],[l/2.71,loB/1.19],[l/2.71,hiB/1.19],[0,hiA/1.19]]);
    batch.quad('structure',q(a,hiA,1),q(b,hiB,1),q(b,hiB,-1),q(a,hiA,-1),color);
    for(const [p,lo,hi] of [[a,loA,hiA],[b,loB,hiB]])
      batch.quad(key,q(p,lo,-1),q(p,lo,1),q(p,hi,1),q(p,hi,-1),color);
  }
  function masonry(a,b,lowA,lowB,topA,topB,w=.36){
    beam(a,b,w,lowA,lowB,topA-.09,topB-.09,'#dfcbbd','walls-unionMasonry');
    beam(a,b,w+.09,topA-.095,topB-.095,topA,topB,cap);
    registerBlock(a,b,w/2+.08,lowA,topA,lowB,topB);
  }
  function rail(a,b,ya,yb) {
    const l=Math.hypot(a[0]-b[0],a[1]-b[1]),n=Math.ceil(l/1.85);
    sticks.push([at(a,ya+.91),at(b,yb+.91),.036,metal]);
    for(let i=0;i<=n;i++){
      const t=i/n,p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],y=ya+(yb-ya)*t;
      sticks.push([at(p,y),at(p,y+.91),.031,metal]);
    }
    registerBlock(a,b,.11,ya,ya+.95,yb,yb+.95);
  }
  function lawnPoint(u,v,y){return at(world(u,v),y);}
  function rect(u0,u1,v0,v1,height,color=pave,key='concrete',walk=true){
    const h=typeof height==='function'?height:()=>height;
    const corners=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
    batch.quad(key,...corners.map(([u,v])=>lawnPoint(u,v,h(u,v))),color,corners.map(([u,v])=>[u/2.8,v/2.8]));
    if(walk)patches.push({u0,u1,v0,v1,h});
  }
  const wall=(u1,v1,u2,v2,lowA,lowB,highA,highB,w)=>masonry(world(u1,v1),world(u2,v2),lowA,lowB,highA,highB,w);
  const lawnRail=(u1,v1,u2,v2,h1,h2)=>rail(world(u1,v1),world(u2,v2),h1,h2);
  function shrub(p,y,w,h,seed){
    const colors=['#617b47','#708348','#586f44','#73824c'];
    const rings=[[.64,.10],[1,.43],[.82,.76],[.39,.93]].map(([width,height])=>
      Array.from({length:8},(_,i)=>{
        const a=i*Math.PI/4+seed*1.7,f=width*w*(.93+.11*Math.sin(seed+1.6*i));
        return [p[0]+Math.cos(a)*f,y+h*(height+.05*Math.sin(i*3.8+seed)),p[1]+Math.sin(a)*f*.84];
      }));
    for(let i=0;i<8;i++){
      const next=(i+1)%8;
      for(let row=1;row<rings.length;row++)
        batch.quad('structure',rings[row-1][i],rings[row-1][next],rings[row][next],rings[row][i],colors[(seed+(row===3&&i%3===0?1:0))%4]);
      batch.tri('structure',rings[3][i],rings[3][next],at(p,y+h),colors[seed%4]);
    }
  }
  function chair(u,v,y,facing=1){
    const wood='#cd6427';
    // Adirondack back and seat slats. The open space beneath the arms reads
    // even when viewed along the seating row from the opposite end of the lawn.
    for(let i=0;i<4;i++){
      const b=v-.28+i*.15;
      rect(u-.29,u+.27,b,b+.13,y+.39,wood,'structure',false);
      const back=(x,height,s)=>lawnPoint(u+facing*x,b+s,height);
      batch.quad('structure',back(-.25,y+.36,0),back(-.25,y+.36,.13),
        back(-.50,y+.96-Math.abs(1.5-i)*.035,.13),back(-.50,y+.96-Math.abs(1.5-i)*.035,0),wood);
    }
    for(const side of [-.33,.33]){
      rect(u-.34,u+.32,v+side-.044,v+side+.044,y+.62,wood,'structure',false);
      for(const off of [-.22,.23])
        sticks.push([lawnPoint(u+off,v+side,y+.01),lawnPoint(u+off,v+side,y+.60),.042,wood]);
    }
    registerBlock(world(u-.22,v),world(u+.12,v),.34,y,y+.90);
  }
  function disc(u,v,y,r,n,color){
    const mid=lawnPoint(u,v,y);
    for(let i=0;i<n;i++){
      const edge=a=>lawnPoint(u+r*Math.cos(a),v+r*Math.sin(a),y);
      batch.tri('structure',mid,edge(i*2*Math.PI/n),edge((i+1)*2*Math.PI/n),color);
    }
  }
  function bistro(u,v,y) {
    disc(u,v,y+.76,.59,12,'#6e6d65');
    sticks.push([lawnPoint(u,v,y),lawnPoint(u,v,y+.75),.065,metal]);
    for(const s of [-.9,.9]){
      disc(u,v+s,y+.41,.26,8,'#565959');
      const rear=v+s+Math.sign(s)*.22;
      for(const side of [-.18,.18]){
        sticks.push([lawnPoint(u+side,rear,y+.025),lawnPoint(u+side,rear,y+.80),.024,metal]);
        sticks.push([lawnPoint(u+side,v+s-Math.sign(s)*.16,y+.025),lawnPoint(u+side,v+s-Math.sign(s)*.16,y+.41),.024,metal]);
      }
      for(const h of [.64,.74]){
        batch.quad('structure',lawnPoint(u-.22,rear,y+h),lawnPoint(u+.22,rear,y+h),
          lawnPoint(u+.22,rear,y+h+.065),lawnPoint(u-.22,rear,y+h+.065),'#465957');
      }
    }
    registerBlock(world(u,v),world(u,v),.59,y,y+.76);
  }
  for(const table of galleryTables){
    const {x,z}=table;
    bistro(...local(x,z),galleryApronFloor(x,z));
  }
  // Crosswalk from the Walters side and central auditorium doors are offset.
  // Use the finished project photograph to anchor the north flight to Fulmer
  // and center the upper flight on the existing glass pavilion's doorway.
  const lowerY=31.72,lowerCourt=(u)=>31.08+.64*clamp((u+10.5)/26,0,1);
  rect(-10.5,15.5,.32,22,lowerCourt);
  rect(15.5,31.5,.32,22,lowerY);
  for(let i=0;i<7;i++){
    rect(16+15.5*i/7,16+15.5*(i+1)/7,5.1,16.8,lowerY+.035,i%2?'#6c8345':turf,'event-turf');
  }
  // Long, shallow lawn seating looks toward the stage at the south end.
  const tierEnd=45.3,tierRun=(tierEnd-31.5)/4;
  for(let i=0;i<4;i++){
    const u=31.5+i*tierRun,y=lowerY+(i+1)*.405;
    rect(u+.36,u+tierRun,3.3,15.4,y,turf,'event-turf');
    rect(u,u+.36,3.3,15.4,y+.032,cap,'structure');
    wall(u,3.15,u,15.55,y-.44,y-.44,y+.032,y+.032,.24);
  }
  const terrace=34.39,porch=35.52;
  // A continuous outside stair with broad landings follows the turf tiers.
  function longitudinalFlight(u0,u1,v0,v1,bottom,top,count){
    for(let i=0;i<count;i++) {
      const a=u0+(u1-u0)*i/count,b=u0+(u1-u0)*(i+1)/count;
      const y=bottom+(top-bottom)*(i+1)/count,previous=bottom+(top-bottom)*i/count;
      rect(a,b,v0,v1,y,pave,'tread');
      batch.quad('structure',lawnPoint(a,v0,previous),lawnPoint(a,v1,previous),lawnPoint(a,v1,y),lawnPoint(a,v0,y),'#b7aea0');
    }
  }
  for(let i=0;i<4;i++){
    const u=31.5+i*tierRun,y=lowerY+i*.405;
    longitudinalFlight(u,u+1.08,15.55,19,y,y+.405,3);
    rect(u+1.08,u+tierRun,15.55,19,y+.405);
    rect(u,u+tierRun,.32,3.15,lowerY+i*.405+.405);
  }
  // The perimeter strip beside the facade is also reached from the lower lawn.
  longitudinalFlight(30.2,31.5,.32,3.15,lowerY,lowerY+.405,3);
  longitudinalFlight(45.3,48.6,15.55,19,lowerY+4*.405,terrace,7);
  lawnRail(45.1,18.88,48.7,18.88,lowerY+4*.405,terrace);
  rect(45.3,48.6,.32,15.55,terrace);
  wall(45.3,.55,45.3,15.4,lowerY+1.58,lowerY+1.58,terrace+.07,terrace+.07,.32);
  rect(48.6,66.5,.32,19,terrace);
  const entryCenter=62.2;
  function acrossFlight(center,width,outside,inside,bottom,top,count){
    for(let i=0;i<count;i++){
      const v=outside+(inside-outside)*i/count,next=outside+(inside-outside)*(i+1)/count;
      const y0=bottom+(top-bottom)*i/count,y=bottom+(top-bottom)*(i+1)/count;
      rect(center-width/2,center+width/2,next,v,y,pave,'tread');
      batch.quad('structure',lawnPoint(center-width/2,v,y0),lawnPoint(center+width/2,v,y0),
        lawnPoint(center+width/2,v,y),lawnPoint(center-width/2,v,y),'#b0a79a');
    }
    for(const s of [-1,1])lawnRail(center+s*(width/2-.10),outside+.18,
      center+s*(width/2-.10),inside-.18,bottom,top);
  }
  // Short northern flight from the café terrace to the east pavilion.
  rect(entryCenter-4.3,66.5,-.5,3.6,porch);
  acrossFlight(entryCenter,5.2,7.1,3.6,terrace,porch,7);
  for(const s of [-1,1])wall(entryCenter+s*3.0,3.6,entryCenter+s*3.0,7.1,terrace-.1,terrace-.1,porch+.20,terrace+.16);
  wall(58.0,.52,58.0,3.56,terrace-.15,terrace-.15,porch+.14,porch+.14);
  // Walk ties into the public sidewalk at the surveyed grade, including across
  // the new crosswalk. The middle entrance is a sloped paved apron.
  const streetV=26.2;
  const streetY=u=>ground(...world(u,streetV))+.16;
  function connector(center,half,fromV,fromY) {
    const f=(u,v)=>fromY+(streetY(u)-fromY)*clamp((v-fromV)/(streetV-fromV),0,1);
    for(let i=0;i<4;i++)rect(center-half,center+half,fromV+(streetV-fromV)*i/4,fromV+(streetV-fromV)*(i+1)/4,f);
  }
  connector(1.0,1.2,22,lowerCourt(1.0));
  connector(24.1,1.55,22,lowerY);
  const main=54.0,stairBottom=streetY(main)+.10;
  acrossFlight(main,4.0,24.7,20.2,stairBottom,terrace,9);
  rect(main-2,main+2,19,20.2,terrace);
  connector(main,2,24.7,stairBottom);
  for(const [a,b] of [[-8.9,-.45],[2.4,22.25],[25.95,31.2]])
    wall(a,21.94,b,21.94,lowerCourt(a)-.42,lowerCourt(b)-.42,lowerCourt(a)+.18,lowerCourt(b)+.18,.30);
  for(const s of [-1,1]){
    const u=main+s*2.25,outer=u+s*5.1;
    wall(u,24.5,u,20.15,stairBottom-.32,terrace-.55,stairBottom+.13,terrace+.16);
    wall(u,20.15,outer,19.0,terrace-.90,terrace-.90,terrace+.17,terrace+.17);
  }
  wall(48.8,18.9,51.75,18.9,terrace-.90,terrace-.90,terrace+.14,terrace+.14);
  wall(56.25,18.9,66.4,18.9,terrace-1.30,terrace-1.10,terrace+.14,terrace+.14);
  for(let i=0;i<11;i++){
    const u=3.3+i*1.68,p=world(u,22.64);
    shrub(p,ground(...p)+.04,.39,.49,i);
  }
  for(let i=0;i<8;i++){
    const u=56.8+i*1.22,p=world(u,19.65);
    shrub(p,ground(...p)+.05,.43,.61,17+i);
  }
  // Soil strips under the pencil trees separate the seating lawn from the
  // brick dining wing. Leave openings at the two ground-level doors.
  for(const [a,b] of [[1.4,11.3],[16.5,30.5],[32.0,34.4],[35.5,37.6],[39.1,41.4]]){
    const y=u=>u<31.5?lowerCourt(u):lowerY+.405*(1+Math.floor((u-31.5)/tierRun));
    rect(a,b,.37,2.09,(u)=>y(u)+.035,'#675843','mulch');
    for(let u=a+.56;u<b;u+=1.42){
      const p=world(u,1.22);
      shrub(p,y(u)+.035,.47,.42,Math.round(u*3));
    }
  }
  // Brick cheek beneath the outer stair hides each raised landing's footing.
  for(let i=0;i<4;i++){
    const u=31.5+i*tierRun,y=lowerY+i*.405;
    const low=(a)=>Math.min(y-.42,ground(...world(a,19.09))-.45);
    beam(world(u,19.04),world(u+1.08,19.04),.15,low(u),low(u+1.08),y+.13,y+.405,'#d2bca9','walls-unionMasonry');
    beam(world(u+1.08,19.04),world(u+tierRun,19.04),.15,low(u+1.08),low(u+tierRun),y+.405,y+.405,'#d2bca9','walls-unionMasonry');
  }
  // A wood-lined open stage canopy and two tension sails identify the south
  // court. The two membranes meet at different heights on the four masts.
  const roofHeight=(u,v)=>lowerCourt(12)+3.20+(v-4)*.18;
  rect(8.0,14.2,4.0,14.1,roofHeight,'#686968','structure',false);
  rect(8.0,14.2,4.0,14.1,(u,v)=>roofHeight(u,v)-.13,'#ae9876','structure',false);
  for(const u of [8.35,13.85]) for(const v of [4.4,13.7]){
    const p=world(u,v);
    sticks.push([at(p,lowerCourt(u)),at(p,roofHeight(u,v)),.10,metal]);
    registerBlock(p,p,.18,lowerCourt(u),roofHeight(u,v));
  }
  for(const v of [4.05,14.05])beam(world(8,v),world(14.2,v),.12,roofHeight(0,v)-.18,roofHeight(0,v)-.18,roofHeight(0,v),roofHeight(0,v),metal);
  const sails=[[-8.8,7.3,4.5],[-8.4,19.8,3.65],[3.4,20.5,4.55],[4.95,8.2,3.84]];
  const sailPts=sails.map(([u,v,dy])=>{
    const p=world(u,v),y=lowerCourt(u);
    sticks.push([at(p,y),at(p,y+dy+.22),.104,'#645a4d']);
    registerBlock(p,p,.17,y,y+dy);
    return lawnPoint(u,v,y+dy);
  });
  function sail(a,b,c,color){
    const centre=a.map((v,i)=>(v+b[i]+c[i])/3);centre[1]-=.42;
    batch.tri('structure',a,b,centre,color);batch.tri('structure',b,c,centre,color);batch.tri('structure',c,a,centre,color);
  }
  sail(sailPts[0],sailPts[1],sailPts[2],'#58a6b9');
  sail(sailPts[0],sailPts[2],sailPts[3],'#dd8b3f');
  for(const [u,v] of [[-6,10],[-2,11],[1,17],[-5,17],[10,18.7],[48.9,9.2],[53.7,13.9],[62.8,13.1]])bistro(u,v,u>40?terrace:lowerCourt(u));
  // Orange seats face the low rectangular fire table and the green.
  rect(26.55,31.35,19.7,20.65,lowerY+.43,'#ac9682','structure',false);
  beam(world(26.55,20.15),world(31.35,20.15),.91,lowerY,lowerY,lowerY+.41,lowerY+.41,'#b5a18d');
  registerBlock(world(26.60,20.15),world(31.30,20.15),.50,lowerY,lowerY+.44);
  rect(26.85,31.05,19.96,20.39,lowerY+.442,'#584c42','structure',false);
  for(const [u,v,s] of [[18,8,1],[23,15,-1],[26,7,1],[26.9,8,1],[30,11,-1],[48,5,-1],[48,7,-1],[48,10,-1],[48,12,-1]])chair(u,v,u>=45?terrace:lowerY,s);

  // Blueberry Falls winds below the elevated Johnson–Ward walk. Follow the
  // mapped concrete walk, its three bench recesses, and its two stair branches.
  const routes=new Map(network.paths.filter(p=>['w686489230','w962914332','w962914333','w300521400'].includes(p.id)).map(p=>[p.id,p]));
  const bridge=routes.get('w300521400');
  const abut=along(bridge,80.8),rise=along(bridge,98);
  const tangent=[rise.x-abut.x,rise.z-abut.z],span=Math.hypot(...tangent);
  const ux=tangent[0]/span,uz=tangent[1]/span;
  // The older bare-earth survey carries the high abutment through the new
  // terrace. Grade the exposed side from the lower pavement up to the court.
  function outsideBank(x,z){
    if(x<173||x>215||z< -217||z> -174)return Infinity;
    const dx=x-abut.x,dz=z-abut.z,d=dx*ux+dz*uz,side=-dx*uz+dz*ux;
    if(d< -1.8||d>37||side< -15||side> -3.25)return Infinity;
    const outsideX=abut.x+d*ux+13.5*uz,outsideZ=abut.z+d*uz-13.5*ux;
    const lower=ground(outsideX,outsideZ),court=picnicLevel(x,z);
    const across=clamp((side+13.5)/5.5,0,1)*clamp((d+.5)/10,0,1);
    return Math.min(ground(x,z),lower+(court-lower)*across);
  }
  const path=routes.get('w686489230');
  function shifted(path,distance,offset) {
    const p=along(path,distance);
    if(distance>.05&&distance<path.length-.05){
      const a=along(path,distance-.05),b=along(path,distance+.05),l=Math.hypot(b.x-a.x,b.z-a.z);
      p.nx=-(b.z-a.z)/l;p.nz=(b.x-a.x)/l;
    }
    return [p.x+offset*p.nx,p.z+offset*p.nz];
  }
  if(path){
    // Slightly raised edging controls the bank on the outside of each bend.
    // Leave path intersections and the mapped bench alcoves clear.
    for(const [from,to,s] of [[4,17,-1],[33,48,-1],[51.5,60,-1],[13,26,1],[34.5,43,1]]){
      const n=Math.ceil((to-from)/1.6);
      for(let i=0;i<n;i++){
        const a=shifted(path,from+(to-from)*i/n,s*(path.width/2+.08)),b=shifted(path,from+(to-from)*(i+1)/n,s*(path.width/2+.08));
        const lo=ground(...a),hi=ground(...b);
        beam(a,b,.14,lo-.1,hi-.1,lo+.235,hi+.235,'#bdb8a8');
      }
    }
  }
  const benches=[
    [[153.73,-148.67],[153.13,-150.77],[156.34,-151.94],[157.01,-149.84]],
    [[183.70,-167.27],[181.90,-168.25],[182.96,-170.83],[185.35,-169.75]],
    [[178.06,-153.88],[179.18,-152.50],[175.74,-149.42],[174.84,-151.18]]
  ];
  for(const ring of benches)batch.quad('concrete',...ring.map(p=>at(p,ground(...p)+.19)),pave,ring.map(([x,z])=>[x/2.4,z/2.4]));
  for(const id of ['w962914332','w962914333']){
    const flight=routes.get(id);
    if(!flight)continue;
    for(const s of [-1,1]){
      const w=flight.width/2+.14,a=shifted(flight,0,s*w),b=shifted(flight,flight.length,s*w);
      const h0=flight.treadY(0),h1=flight.treadY(flight.length);
      beam(a,b,.28,h0-.4,h1-.35,h0+.17,h1+.17,'#c4b8a5');
      registerBlock(a,b,.20,h0-.4,h0+.17,h1-.35,h1+.17);
    }
  }
  const contour=picnicCourt.map(p=>new THREE.Vector2(...p));
  for(const indices of THREE.ShapeUtils.triangulateShape(contour,[])){
    const p=indices.map(i=>picnicCourt[i]);
    batch.tri('concrete',...p.map(p=>at(p,picnicLevel(...p))),pave,p.map(([x,z])=>[x/2.55,z/2.55]));
  }
  // The overlook has a tall scored concrete retaining face seen from Fulmer,
  // with a black guard above it. The lower garden softens the toe of the wall.
  for(let i=2;i<8;i++){
    const a=picnicCourt[i],b=picnicCourt[i+1],ha=picnicLevel(...a),hb=picnicLevel(...b);
    beam(a,b,.40,Math.min(27.35,ground(...a)-.6),Math.min(27.35,ground(...b)-.6),ha+.095,hb+.095,'#bcae94');
    beam(a,b,.46,ha+.07,hb+.07,ha+.15,hb+.15,cap);
    rail(a,b,ha+.04,hb+.04);
    sticks.push([at(a,ha+.48),at(b,hb+.48),.026,metal]);
  }
  // Plant the toe on the narrow shelf between the upper overlook and the
  // steps below. All shrubs stay on the planting side of the concrete walk.
  const planter=[[189.74,-182.9],[191.65,-185.4],[193.35,-188.1],[195.26,-190.4],[197.38,-192.7],[199.5,-195],[202.68,-198.45],[204.8,-200.75]];
  for(const [i,p] of planter.entries()){
    shrub(p,Math.min(ground(...p),outsideBank(...p))+.025,.83+.12*Math.sin(i),.82+.13*Math.cos(i),42+i);
    const q=[p[0]+.32,p[1]+.49];shrub(q,Math.min(ground(...q),outsideBank(...q)),.58,.56,57+i);
  }
  // The broad paved concourse below the elevated walkway wraps a small oval
  // of lawn. Its sidewalk continues directly past the undercroft dining doors.
  const rings=[concourse,bridgeLawn.ring],vectors=rings.map(r=>r.map(p=>new THREE.Vector2(...p)));
  const all=rings.flat();
  const concourseY=(p)=>Math.min(ground(...p),outsideBank(...p))+.23;
  function slopeTriangle(a,b,c,level,material,color){
    const arr=[a,b,c],edges=arr.map((p,i)=>Math.hypot(p[0]-arr[(i+1)%3][0],p[1]-arr[(i+1)%3][1]));
    const longest=Math.max(...edges);
    if(longest>1.8){
      const i=edges.indexOf(longest),a=arr[i],b=arr[(i+1)%3],c=arr[(i+2)%3],mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
      slopeTriangle(a,mid,c,level,material,color);slopeTriangle(mid,b,c,level,material,color);return;
    }
    batch.tri(material,...arr.map(p=>at(p,level(p))),color,arr.map(([x,z])=>[x/3.1,z/3.1]));
  }
  for(const tri of THREE.ShapeUtils.triangulateShape(vectors[0],[vectors[1]]))slopeTriangle(...tri.map(i=>all[i]),concourseY,'concrete',pave);
  // The elevation mesh is cut down to expose the neighbouring stair treads.
  // Restore the narrow surveyed planting shelf above that cut beneath shrubs.
  const bed=landcover.find(a=>a.id==='w1566583847').ring;
  for(const tri of THREE.ShapeUtils.triangulateShape(bed.map(p=>new THREE.Vector2(...p)),[]))
    slopeTriangle(...tri.map(i=>bed[i]),p=>Math.min(ground(...p),outsideBank(...p))+.06,'mulch','#76664d');
  for(const [i,p] of terraceTables.entries()){
    const y=picnicLevel(...p);
    const round=(r,h,c)=>{
      for(let k=0;k<12;k++){
        const pos=a=>[p[0]+r*Math.cos(a),y+h,p[1]+r*Math.sin(a)];
        batch.tri('structure',at(p,y+h),pos(k*Math.PI/6),pos((k+1)*Math.PI/6),c);
      }
    };
    round(.68,.80,'#72716b');
    sticks.push([at(p,y),at(p,y+.80),.075,metal]);
    for(const t of [.14,2.24,4.33]){
      const q=[p[0]+.89*Math.cos(t),p[1]+.89*Math.sin(t)];
      beam([q[0]-.19,q[1]],[q[0]+.19,q[1]],.42,y+.39,y+.39,y+.43,y+.43,'#676c65');
      sticks.push([at(q,y),at(q,y+.41),.05,metal]);
    }
    if(i%2===0){
      sticks.push([at(p,y+.79),at(p,y+2.53),.036,metal]);
      for(let k=0;k<8;k++){
        const rim=a=>[p[0]+1.44*Math.cos(a),y+2.14,p[1]+1.44*Math.sin(a)];
        batch.tri('structure',at(p,y+2.58),rim(k*Math.PI/4),rim((k+1)*Math.PI/4),i%4===0?'#c9bea5':'#a9a58b');
      }
    }
    registerBlock(p,p,.68,y,y+.82);
  }
  // The curb at the lower fork tracks the triangular lawn. Its cut ends
  // allow the two individual flights to meet their concrete landings.
  const lowerBed=[[192.51,-175.9],[206.17,-173.44],[206.93,-174.15],[202.09,-188.73],[201.38,-189],[196.82,-183.73],[192.15,-176.85]];
  for(let i=1;i<lowerBed.length-1;i++){
    const a=lowerBed[i],b=lowerBed[i+1],n=Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/1.5));
    for(let j=0;j<n;j++){
      const p=[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n],q=[a[0]+(b[0]-a[0])*(j+1)/n,a[1]+(b[1]-a[1])*(j+1)/n];
      const lo=ground(...p),hi=ground(...q);
      beam(p,q,.15,lo-.1,hi-.1,lo+.24,hi+.24,'#c5beaf');
    }
  }
  // Blueberry Falls is a pondless rock cascade in the narrow cut between two
  // mapped planting beds beside Claxton. Its lowest pool is behind the bend.
  const creek=[[166.56,-146.4],[166.82,-144.45],[168.02,-142.35],[168.40,-140.18],
    [168.65,-138.3],[168.24,-136.5],[167.38,-134.58],[166.28,-133.02],[165.08,-131.68]];
  function rock(p,r,h,seed){
    const base=ground(...p),angle=seed*2.4,color=['#948a77','#a19681','#887e6d','#ada28b'][seed%4];
    const ring=(i,top)=>{
      const a=i*2*Math.PI/6+angle,f=r*(.91+.13*Math.sin(i*4.31+seed))*(top?.69:1);
      return [p[0]+Math.cos(a)*f,base+(top?h*(.86+.11*Math.sin(i+seed)):-.04),p[1]+Math.sin(a)*f*.79];
    };
    for(let i=0;i<6;i++){
      batch.quad('structure',ring(i,false),ring(i+1,false),ring(i+1,true),ring(i,true),color);
      batch.tri('structure',ring(i,true),ring(i+1,true),at(p,base+h),color);
    }
  }
  for(let i=1;i<creek.length;i++){
    const a=creek[i-1],b=creek[i],len=Math.hypot(a[0]-b[0],a[1]-b[1]),nx=-(b[1]-a[1])/len,nz=(b[0]-a[0])/len;
    const stream=(p,s)=>[p[0]+s*nx,ground(p[0]+s*nx,p[1]+s*nz)+.095,p[1]+s*nz];
    batch.quad('structure',stream(a,-.42),stream(a,.42),stream(b,.45),stream(b,-.45),i%3===0?'#93aaa3':'#698780');
    for(const s of [-1,1]){
      const offset=.49+.13*Math.sin(i+s),p=[a[0]+nx*s*offset,a[1]+nz*s*offset];
      rock(p,.60+.13*Math.cos(i*2),.30+.09*Math.sin(i),2*i+(s===1?1:0));
      if((i+s)%3===0){
        const q=[p[0]+nx*s*.93,p[1]+nz*s*.93];
        shrub(q,ground(...q)+.025,.67,.74,i+8);
      }
    }
  }
  if(bridge){
    // Tapered limestone bases, upper brick pier and longitudinal steel girders
    // below the west span, as seen looking uphill from the Fulmer sidewalk.
    const near=80.8,far=25;
    for(const offset of [-4.77,-1.6,1.6,4.77]){
      const a=shifted(bridge,near,offset),b=shifted(bridge,far,offset),ya=bridge.deckY(near),yb=bridge.deckY(far);
      beam(a,b,.34,ya-.97,yb-.97,ya-.42,yb-.42,'#635e56');
      beam(a,b,.54,ya-1.00,yb-1.00,ya-.90,yb-.90,'#575750');
    }
    // The deck's upper brick parapet sits on a concrete stem facing the
    // lower seating area. The level difference increases toward the Union.
    for(let d=81;d<116;d+=1){
      const side=-(bridge.width/2+.055),a=shifted(bridge,d,side),b=shifted(bridge,d+1,side);
      const ya=bridge.deckY(d),yb=bridge.deckY(d+1);
      beam(a,b,.38,Math.min(picnicLevel(...a),outsideBank(...a))-.4,Math.min(picnicLevel(...b),outsideBank(...b))-.4,ya-.52,yb-.52,'#bcb19b');
    }
    for(const d of [near,far])for(const offset of [-4.64,4.64]){
      const p=along(bridge,d),c=shifted(bridge,d,offset),y=bridge.deckY(d),base=ground(...c)-.10;
      const a=[c[0]-p.nx*.90,c[1]-p.nz*.90],b=[c[0]+p.nx*.90,c[1]+p.nz*.90],ledge=y-3.50;
      beam(a,b,2.42,Math.min(base,ledge-.10),Math.min(base,ledge-.10),ledge,ledge,'#c4b9a4');
      beam(a,b,2.20,ledge,ledge,y-.38,y-.38,'#d4b8a5','walls-unionMasonry');
      beam(a,b,2.35,ledge-.14,ledge-.14,ledge+.11,ledge+.11,'#d1c6b4');
      registerBlock(a,b,1.12,base,y-.33);
    }
  }
  function patchAt(u,v){
    for(let i=patches.length-1;i>=0;i--){
      const p=patches[i];
      if(u>=p.u0-1e-7&&u<=p.u1+1e-7&&v>=p.v0-1e-7&&v<=p.v1+1e-7)return p.h(u,v);
    }
  }
  function surface(x,z,previous){
    const galleryFloor=galleryApronFloor(x,z);
    if(galleryFloor!==undefined)return galleryFloor;
    if(x>178&&x<198&&z> -203&&z< -177&&inRing(x,z,picnicCourt)){
      const y=picnicLevel(x,z);
      if(!Number.isFinite(previous)||previous<y+2.1)return y;
    }
    if(x>190&&x<222&&z> -241&&z< -201&&inRing(x,z,concourse)&&!inRing(x,z,bridgeLawn.ring)){
      const y=concourseY([x,z]);
      if(!Number.isFinite(previous)||Math.abs(previous-y)<1.3)return y;
    }
    const bank=outsideBank(x,z);
    if(Number.isFinite(bank)&&(!Number.isFinite(previous)||Math.abs(previous-bank)<1.3))return bank;
    if(x<112||x>181||z< -393||z> -294)return;
    const [u,v]=local(x,z);
    return patchAt(u,v);
  }
  function terrainCeiling(x,z){
    const galleryCeiling=gallerySoilCeiling(x,z);
    if(Number.isFinite(galleryCeiling))return galleryCeiling;
    // A grid vertex just outside this low terrace can still support a triangle
    // whose tip crosses the dining floor. Cut one full grid diagonal past the
    // footprint, along the soil side of the existing retaining wall.
    if(x>176.9&&x<198.8&&z> -204.1&&z< -176.7){
      for(let i=0;i<picnicCourt.length;i++){
        const a=picnicCourt[i],b=picnicCourt[(i+1)%picnicCourt.length];
        const dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz),0,1);
        if((x-a[0]-t*dx)**2+(z-a[1]-t*dz)**2<3.25)return Math.min(picnicLevel(x,z),outsideBank(x,z))-.21;
      }
    }
    const y=surface(x,z,undefined);
    return Number.isFinite(y)?y-.21:Infinity;
  }
  return {surface,terrainCeiling,blocked};
}

const terraceTables=[[190.8,-188.32],[193.31,-193.82],[192.23,-191.10],[187.46,-183.91],
  [189.43,-186.03],[189.60,-194.41],[192.66,-197.19]];
const galleryTables=points.filter(p=>p.type==='picnic_table'&&galleryApronFloor(p.x,p.z)!==undefined);
export const unionTerraceFurniture=new Set([
  ...[271,273,274,278,282,283,284].map(n=>'n14306510'+n),
  ...galleryTables.map(p=>p.id)
]);

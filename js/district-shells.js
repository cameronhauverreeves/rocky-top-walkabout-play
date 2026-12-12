import { facade } from './library-union-masonry.js';
import { readEnvelope,drawEnvelope } from './building-envelope.js';
import { doorLocation,belowGrade,elevatedLevels,exteriorProfiles,academic,student,neighborhood } from './campus-profiles.js';
import { buildingApproaches } from './building-approaches.js';
import { addFortDetails } from './fort-houses.js';
import { addAnnexDetails } from './buildings-annexes.js';
import { addFraternityDetails } from './fraternity-park.js';
import { addCurrentDetails } from './current-grounds.js';
import { SpatialGrid,boundsOf,inPolygon } from './campus-surfaces.js';

const families={
  collegiate:['#955f4d','#d2c8ae','Brick','punched',3.55,3.75],
  modern:['#a77965','#c5bfb2','Brick','ribbon',4.25,3.8],
  curtain:['#84989d','#aaa9a2','Metal','curtain',4.0,4.05],
  tower:['#9e8776','#c5c0ae','Stone','vertical',3.4,3.55],
  civic:['#bdb5a2','#d5cfbd','Stone','vertical',4.25,4.05],
  cottage:['#d2c4aa','#eee4cf','Siding','punched',3.25,3.00],
  lodge:['#96604c','#ded5c1','Brick','punched',3.3,3.1],
  church:['#a09385','#d4c7b1','Stone','vertical',4.5,4.5],
  theatre:['#a27865','#c9bfad','Brick','sparse',5.4,4.0],
  arena:['#9a786b','#c9c3b6','Metal','sparse',7.5,5.0],
  industry:['#b0aaa1','#a5aaa6','Metal','sparse',6.0,4.3],
  garage:['#b4afa1','#bdb9ad','Concrete','open',6.4,3.12],
  retail:['#9b755e','#d1c7b7','Brick','storefront',4.8,3.65],
  apartment:['#aa7d65','#d3c8b3','Brick','punched',3.50,3.12],
  utility:['#a19b8c','#b8b3a6','Concrete','sparse',3.9,3.2]
};
const clamp=(a,l,h)=>Math.min(h,Math.max(l,a));
const signedArea=r=>r.reduce((v,a,i)=>{const b=r[(i+1)%r.length];return v+a[0]*b[1]-b[0]*a[1];},0);
const hex=c=>typeof c==='string'&&/^#[0-9a-f]{3,8}$/i.test(c);
const features=p=>new Set(Array.isArray(p.feature)?p.feature:p.feature?[p.feature]:[]);
function chooseFamily(b) {
  const t=b.type;
  if(t==='church')return 'church';
  if(t==='garage'||t==='parking')return 'garage';
  if(t==='house'||t==='detached')return 'cottage';
  if(t==='apartments'||t==='dormitory')return 'apartment';
  if(t==='industrial')return 'industry';
  if(t==='retail'||t==='commercial')return 'retail';
  return 'collegiate';
}
function makeBox(batch) {
  return function box(x,y,z,w,h,d,angle=0,color='#c5beb0',key='structure') {
    if(w<=0||d<=0||h<=0)return;
    const cs=Math.cos(angle),sn=Math.sin(angle);
    const corner=(i,j,k)=>[x+i*w/2*cs+k*d/2*sn,y+j*h/2,z-i*w/2*sn+k*d/2*cs];
    const low=[corner(-1,-1,-1),corner(1,-1,-1),corner(1,-1,1),corner(-1,-1,1)];
    const high=[corner(-1,1,-1),corner(1,1,-1),corner(1,1,1),corner(-1,1,1)];
    for(let i=0;i<4;i++) {const j=(i+1)%4;batch.quad(key,low[j],low[i],high[i],high[j],color);}
    batch.quad(key,high[3],high[2],high[1],high[0],color);batch.quad(key,...low,color);
  };
}
function blockOn(ctx,f,s,depth,w,h,d,cy,color,key='structure'){
  const p=f.point(s,cy,depth);ctx.box(p[0],p[1],p[2],w,h,d,-Math.atan2(f.dz,f.dx),color,key);
}
function rawWall(batch,f,a,b,lower,upperA,upperB,key,color,depth=0) {
  if(b-a<.01||Math.max(upperA,upperB)<=lower+.005)return;
  batch.quad(key,f.point(a,lower,depth),f.point(b,lower,depth),f.point(b,upperB,depth),f.point(a,upperA,depth),color,
    [[a/3,lower/1.45],[b/3,lower/1.45],[b/3,upperB/1.45],[a/3,upperA/1.45]]);
}
function surfaceProfile(row,top,spans=[]) {
  function at(t,direction=0){
    const search=clamp(t+direction*.000001,0,1);
    const span=spans.find(v=>v[0]<=search&&v[1]>=search);
    if(span){
      const part=clamp((t-span[0])/(span[1]-span[0]||1),0,1);
      return span[2]+part*(span[3]-span[2]);
    }
    if(!row)return top;
    const pos=clamp(t,0,1)*(row.length-1),i=Math.floor(pos),part=pos-i;
    return row[i]*(1-part)+row[Math.min(i+1,row.length-1)]*part;
  }
  at.joints=[...new Set(spans.flatMap(v=>[v[0],v[1]]))].sort((a,b)=>a-b);
  at.steps=at.joints.filter(t=>Math.abs(at(t,-1)-at(t,1))>.48);
  return at;
}
function makeFace(batch,ring,i,hole=false){
  const a=ring[i],b=ring[(i+1)%ring.length],cw=(signedArea(ring)<0)!==hole;
  const face=facade(batch,a,b,cw);
  face.detail=facade({finishWalls:[],quad:(key,...rest)=>batch.quad('window-reveals',...rest)},a,b,cw);
  return face;
}
export function createBuildingAccess() {
  const grid=new SpatialGrid(30),frames=new SpatialGrid(32),openings=new Map();
  return {
    addFrame(building,floors,columns,terrain) {
      const b=boundsOf(building.ring);
      const standing=(x,z,hint)=>{
        const floor=Number.isFinite(hint)?hint:terrain(x,z);
        return floors.find(y=>Math.abs(y-floor)<=.32 && y>=terrain(x,z)-.06);
      };
      openings.set(building.id,(x,z,hint)=>{
        const floor=standing(x,z,hint)??(Number.isFinite(hint)?hint:terrain(x,z));
        return !columns.blocked(x,z,floor)&&!floors.some(y=>floor+1.74>y-.42 && floor<y-.01);
      });
      frames.add({building,standing},b.minX,b.minZ,b.maxX,b.maxZ);
    },
    open(id,x,z,y){return openings.get(id)?.(x,z,y);},
    add(face,s,half,depth,sample) {
      const at=face.point(s,0);
      const reach=half+depth+1;
      grid.add({face,s,half,depth,sample},at[0]-reach,at[2]-reach,at[0]+reach,at[2]+reach);
    },
    surface(x,z,previous) {
      for(const frame of frames.get(x,z))if(inPolygon(x,z,frame.building))return frame.standing(x,z,previous);
      for(const e of grid.get(x,z)){
        const p=e.face.point(e.s,0),dx=x-p[0],dz=z-p[2],side=dx*e.face.dx+dz*e.face.dz,front=dx*e.face.nx+dz*e.face.nz;
        if(Math.abs(side)>e.half||front<-.04||front>e.depth)continue;
        const h=e.sample(front,side);
        if(!Number.isFinite(previous)||Math.abs(h-previous)<.62)return h;
      }
    }
  };
}

function drawDoor(ctx,f,s,low,width,hi) {
  const {batch,trim}=ctx,left=s-width/2,right=s+width/2,depth=-.23;
  f.returns(left,right,low,hi,.035,depth,trim);
  const service=ctx.family==='utility'||ctx.family==='industry'&&width>2.4;
  if(service){
    f.panel(left,right,low,hi,depth,'structure',width>2.4?'#8c9391':'#747c78');
    if(width>2.4){
      for(let y=low+.21;y<hi-.09;y+=.25)f.panel(left+.04,right-.04,y,y+.025,depth+.018,'structure','#747b78');
    }else f.band(right-.22,right-.18,low+.86,low+1.09,depth+.085,'#c3c4b9',depth);
    f.panel(left,right,hi-.10,hi,depth+.025,'structure',trim);
    return;
  }
  // Deep bronze jambs and a warm transom read even in the shade.
  f.panel(left,right,low,hi,depth,'walls-campusWindow','#465b60');
  if(hi-low>2.1){
    f.panel(left+.08,right-.08,hi-.46,hi-.12,depth+.016,'structure','#d7b582');
    for(const side of [-1,1]){
      const u=s+side*width*.25;
      f.panel(u-.018,u+.018,hi-.46,hi-.12,depth+.023,'structure','#645245');
    }
    f.band(left-.085,right+.085,hi-.08,hi+.085,.16,trim,.01);
  }
  f.panel(left+.04,right-.04,low+.035,low+.21,depth+.035,'structure','#765339');
  f.panel(left,left+.09,low,hi,depth+.04,'structure','#616765');f.panel(right-.09,right,low,hi,depth+.04,'structure','#616765');
  f.panel(left,right,hi-.12,hi,depth+.035,'structure',trim);
  if(width>1.35)f.panel(s-.04,s+.04,low,hi-.06,depth+.04,'structure','#555d5e');
  f.panel(left,right,hi-.51,hi-.46,depth+.05,'structure','#77807d');
  for(const side of width>1.35?[-1,1]:[1]){
    const pull=s+side*(width>1.35?.13:width*.34);
    f.band(pull-.023,pull+.023,low+.79,low+1.27,depth+.115,'#d5b884',depth+.04);
  }
  batch.quad('structure',f.point(left,low+.04,.12),f.point(right,low+.04,.12),f.point(right,low+.04,depth),f.point(left,low+.04,depth),'#c6c0b1');
}
function opening(ctx,f,lo,hi,bottom,top,style) {
  const span=hi-lo,h=top-bottom,isGlass=style==='curtain',depth=style==='open'?-.62:isGlass?-.10:-.22;
  f.detail.returns(lo,hi,bottom,top,.01,depth,ctx.reveal);
  if(style==='open')return;
  f.panel(lo,hi,bottom,top,depth,'walls-campusWindow',ctx.glass);
  const divider=isGlass||style==='ribbon'||style==='storefront'?1.4:style==='vertical'?1.20:1.8;
  const count=Math.max(1,Math.round(span/divider));
  for(let i=1;i<count;i++){const x=lo+i*span/count;f.detail.panel(x-.027,x+.027,bottom,top,depth+.025,'structure',ctx.frameTint);}
  if(h>1.15)f.detail.panel(lo,hi,style==='storefront'?top-.53:bottom+h*.62,style==='storefront'?top-.475:bottom+h*.62+.048,depth+.035,'structure',ctx.frameTint);
  if(style==='punched'||style==='vertical')f.detail.band(lo-.075,hi+.075,bottom-.09,bottom+.018,.10,ctx.trim,-.02);
}
function facadeBays(ctx,f,edge,heightAt,outer=true) {
  const {profile,building,bottom,top,wall,wallKey,styles,entry,groundHeight,batch,storyHeight}=ctx;
  if(f.length<.03||profile.hideFaces?.includes(edge))return;
  const groundAt=s=>{const p=f.point(s,0,.22);return groundHeight(p[0],p[2]);};
  const width=profile.bays||ctx.defaults[4],n=Math.max(1,Math.round(f.length/width));
  const events=[0,f.length,...heightAt.steps.filter(t=>t>.001&&t<.999).map(t=>t*f.length)];
  for(let i=1;i<n;i++)events.push(f.length*i/n);
  let door=null;
  const hasDoor=outer&&edge===entry.index&&f.length>1.26;
  if(hasDoor){
    const w=Math.min(f.length*.81,['retail','industry','arena','garage'].includes(ctx.family)?3.08:ctx.family==='cottage'?1.05:1.94);
    const s=clamp(entry.fraction*f.length,w/2+.04,f.length-w/2-.04);
    door={s,width:w,a:s-w*.5,b:s+w*.5,y:entry.ground+ctx.entryRise+.055};
    for(let i=events.length-1;i>=0;i--)if(events[i]>door.a-.52&&events[i]<door.b+.52&&events[i]!==0&&events[i]!==f.length)events.splice(i,1);
    events.push(door.a,door.b);
  }
  const secondary=outer?buildingApproaches[building.id]?.slice(2)||[]:[];
  let extraDoor;
  if(!hasDoor&&f.length>2.5)for(let i=0;i<secondary.length;i+=2)if(secondary[i]===edge){
    const s=clamp(secondary[i+1]*f.length,1.04,f.length-1.04);
    extraDoor={s,width:1.68,a:s-.84,b:s+.84,y:groundAt(s)+.10};events.push(extraDoor.a,extraDoor.b);break;
  }
  const localDoor=door||extraDoor;
  if(localDoor){for(let i=events.length-1;i>=0;i--)if(events[i]>localDoor.a+.001&&events[i]<localDoor.b-.001)events.splice(i,1);}
  events.sort((a,b)=>a-b);
  const lowerFloor=ctx.floorY;
  for(let k=1;k<events.length;k++){
    const a=events[k-1],b=events[k],w=b-a;if(w<.015)continue;
    const mid=(a+b)/2,divisions=[a,...heightAt.joints.map(t=>t*f.length).filter(u=>u>a+.015&&u<b-.015),b];
    const height=(u,d)=>Math.max(bottom+.25,heightAt(u/f.length,d));
    const ceiling=Math.min(...divisions.flatMap((u,i)=>[i?height(u,-1):Infinity,i<divisions.length-1?height(u,1):Infinity]));
    const grade=Math.min(groundAt(a),groundAt(b)),inDoor=localDoor&&mid>localDoor.a-.001&&mid<localDoor.b+.001;
    function fill(lo,hi,y,h){rawWall(batch,f,lo,hi,y,h,h,wallKey,wall);}
    const dark=ctx.family==='industry'&&w>2.6;
    let cursor=bottom;
    if(inDoor){
      const y=localDoor.y,h=Math.min(y+(dark?3.45:2.65),ceiling-.15);
      if(h>y+1.2){fill(a,b,bottom,y);drawDoor(ctx,f,localDoor.s,y,localDoor.width,h);cursor=h;}
    }
    const first=Math.floor((grade-lowerFloor)/storyHeight),last=Math.ceil((ceiling-lowerFloor)/storyHeight);
    const tiny=w<1.25;
    for(let level=first;level<last&&level<38;level++){
      const y=lowerFloor+level*storyHeight,style=styles;
      const storefront=style==='storefront'||style==='curtain',open=style==='open';
      const foot=y+(open?.78:storefront?.16:style==='vertical'?.54:.87);
      const head=y+storyHeight-(open?.42:storefront?.34:style==='vertical'?.35:.55);
      if(tiny||foot<cursor+.04||head>ceiling-.13||foot<grade+.12||head-foot<.72||profile.blankFaces?.includes(edge)||style==='none')continue;
      if(style==='sparse'&&((k+level)%3!==0||f.length<8))continue;
      const fraction=(style==='ribbon'||open) ? .87 :storefront?.91:style==='vertical'?.51:.55;
      const pad=w*(1-fraction)/2,l=a+pad,r=b-pad;
      fill(a,b,cursor,foot);fill(a,l,foot,head);fill(r,b,foot,head);
      opening(ctx,f,l,r,foot,head,style);
      if(open)f.panel(a,b,foot-.19,foot,.035,'structure',ctx.trim);
      cursor=head;
    }
    const flat=profile.roof==='flat'||(!ctx.envelope&&ctx.defaultRoof==='flat');
    const thickness=flat?.18:.12;
    for(let i=1;i<divisions.length;i++){
      const lo=divisions[i-1],hi=divisions[i],ha=height(lo,1),hb=height(hi,-1);
      rawWall(batch,f,lo,hi,cursor,ha,hb,wallKey,wall);
      batch.quad('structure',f.point(lo,ha-thickness,.04),f.point(hi,hb-thickness,.04),f.point(hi,hb+.025,.04),f.point(lo,ha+.025,.04),ctx.trim);
    }
  }
}
function portal(ctx) {
  const {entry:e,access,groundHeight,batch,profile,styles,trim}=ctx;
  const f=e.face;if(!f||f.length<1.6)return;
  const s=e.fraction*f.length,flags=features(profile);
  const heritage=flags.has('portico'),porch=heritage||flags.has('porch')||flags.has('arcade');
  const width=Math.min(f.length*.95,profile.porchWidth||(heritage?8.1:porch?9.0:flags.has('glassAtrium')?6.2:4.15)),half=width/2;
  const depth=profile.porchDepth||(porch?2.65:flags.has('steps')?1.25:.68);
  const platform=e.ground+ctx.entryRise+.04,landing=porch?depth:Math.min(depth,1.3);
  const n=ctx.entryRise>0?Math.max(1,Math.round(ctx.entryRise/.145)):0,end=landing+n*.33+.70;
  const sample=(d,u)=>{
    const g=f.point(s+u,0,end),outside=groundHeight(g[0],g[2])+.03;
    if(d<landing)return platform;
    if(n&&d<landing+n*.33)return platform-(Math.floor((d-landing)/.33)+1)*ctx.entryRise/n;
    const t=clamp((d-landing-n*.33)/.70,0,1);return (platform-ctx.entryRise)*(1-t)+outside*t;
  };
  function deck(a,b,yAt){
    const points=[[s-half,a],[s+half,a],[s+half,b],[s-half,b]].map(([u,d])=>f.point(u,yAt(d,u-s),d));
    batch.quad('concrete',...points,'#c3bbab',[[0,a/3],[width/3,a/3],[width/3,b/3],[0,b/3]]);
    if(Math.abs(b-end)<.001){
      const [p,q]=points.slice(2);
      batch.quad('structure',p,q,[q[0],q[1]-.8,q[2]],[p[0],p[1]-.8,p[2]],'#aca696');
    }
    for(const side of [0,1]){
      const p=points[side],q=points[3-side];batch.quad('structure',p,q,[q[0],Math.min(q[1]-.09,groundHeight(q[0],q[2])-.80),q[2]],[p[0],Math.min(p[1]-.09,groundHeight(p[0],p[2])-.80),p[2]],'#a79e8e');
    }
  }
  deck(0,landing,()=>platform);
  for(let j=0;j<n;j++){
    const a=landing+j*.33,b=a+.33,h=platform-(j+1)*ctx.entryRise/n;
    deck(a,b,()=>h);
    batch.quad('structure',f.point(s-half,h,a),f.point(s+half,h,a),f.point(s+half,h+ctx.entryRise/n,a),f.point(s-half,h+ctx.entryRise/n,a),'#9f978a');
  }
  deck(landing+n*.33,end,sample);access.add(f,s,half,end,sample);
  if(porch||flags.has('canopy')||flags.has('glassAtrium')){
    const canopyY=platform+(profile.porchHeight||(heritage?Math.min(6.0,ctx.top-platform-.85):3.2));
    if(canopyY<platform+2.2)return;
    const reach=porch?depth:1.7;
    blockOn(ctx,f,s,reach*.51,width,.25,reach,canopyY,trim);
    if(porch){
      const count=profile.porchColumns||(width>5.8?4:2),h=canopyY-platform-.13;
      for(let i=0;i<count;i++){
        const u=s-half+.23+(width-.46)*i/(count-1);
        blockOn(ctx,f,u,reach-.24,.36,h,.36,platform+h*.5,trim);
        blockOn(ctx,f,u,reach-.24,.48,.23,.48,platform+.115,trim);
      }
      if(heritage){
        batch.tri('structure',f.point(s-half,canopyY+.17,reach),f.point(s+half,canopyY+.17,reach),f.point(s,canopyY+1.45,reach),trim);
        for(const side of [-1,1])batch.quad('roofs',f.point(s,canopyY+1.47,-.10),f.point(s,canopyY+1.47,reach+.10),f.point(s+half*side,canopyY+.16,reach+.10),f.point(s+half*side,canopyY+.16,-.10),'#736b60');
      }
    }
  }
}

function clipped(poly,fn) {
  const out=[];
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],da=fn(a),db=fn(b);
    if(da>=-.0001)out.push(a);
    if((da>0&&db<0)||(da<0&&db>0)){const t=da/(da-db);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}
  }
  return out;
}
function modeledRoof(ctx) {
  const {THREE,batch,building:b,frame,top,defaultRoof:shape,profile}=ctx,color=profile.roofColor||((shape==='hip'||shape==='gable')?'#766659':'#aaa79d');
  if(shape==='flat'||frame.d<1.5){ctx.roof(b.ring,b.holes||[],top+.02,color);return;}
  const half=frame.d/2,run=frame.w/2;
  const u=p=>(p[0]-frame.x)*frame.ux+(p[1]-frame.z)*frame.uz,v=p=>-(p[0]-frame.x)*frame.uz+(p[1]-frame.z)*frame.ux;
  const rise=profile.roofRise??Math.min(shape==='barrel'?7:5.1,half*(shape==='gable'?.48:.39));
  let planes;
  if(shape==='hip')planes=[p=>1+v(p)/half,p=>1-v(p)/half,p=>(run+u(p))/half,p=>(run-u(p))/half];
  else if(shape==='gable')planes=[p=>1+v(p)/half,p=>1-v(p)/half];
  const out=(pts,height)=>{
    for(let i=1;i<pts.length-1;i++)batch.tri('roofs',...[pts[0],pts[i+1],pts[i]].map(p=>[p[0],top+rise*height(p),p[1]]),color);
  };
  const rings=[b.ring,...(b.holes||[])],contours=rings.map(r=>r.map(p=>new THREE.Vector2(...p))),flat=rings.flat();
  const triangles=THREE.ShapeUtils.triangulateShape(contours[0],contours.slice(1));
  const barrel=t=>Math.sqrt(Math.max(0,1-(2*t-1)**2)),strips=shape==='sawtooth'?Math.max(2,Math.round(frame.d/5.5)):10;
  for(const idx of triangles){
    const tri=idx.map(i=>flat[i]);
    if(planes){
      for(let j=0;j<planes.length;j++){
        let q=tri;for(let k=0;k<planes.length&&q.length;k++)if(k!==j)q=clipped(q,p=>planes[k](p)-planes[j](p));out(q,planes[j]);
      }
    }else for(let j=0;j<strips;j++){
      const a=-half+2*half*j/strips,b0=a+2*half/strips,q=clipped(clipped(tri,p=>v(p)-a),p=>b0-v(p));
      const h0=shape==='sawtooth'?0:barrel(j/strips),h1=shape==='sawtooth'?1:barrel((j+1)/strips);
      out(q,p=>h0+(h1-h0)*(v(p)-a)/(b0-a));
      if(shape==='sawtooth'&&j<strips-1){
        const edge=q.filter(p=>Math.abs(v(p)-b0)<.001);
        if(edge.length===2)batch.quad('walls-campusWindow',[edge[0][0],top,edge[0][1]],[edge[1][0],top,edge[1][1]],[edge[1][0],top+rise,edge[1][1]],[edge[0][0],top+rise,edge[0][1]],'#657a80');
      }
    }
  }
  const height=p=>{
    if(planes)return Math.max(0,Math.min(...planes.map(fn=>fn(p))));
    const t=clamp((v(p)+half)/(2*half),0,1);
    return shape==='sawtooth'?(t*strips)%1:barrel(t);
  };
  for(const ring of rings)for(let i=0;i<ring.length;i++){
    const a=ring[i],c=ring[(i+1)%ring.length],n=Math.max(1,Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])/2.5));
    const at=t=>[a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t];
    for(let j=0;j<n;j++){
      const p=at(j/n),q=at((j+1)/n);if(height(p)+height(q)<.001)continue;
      batch.quad(ctx.wallKey,[p[0],top,p[1]],[q[0],top,q[1]],[q[0],top+rise*height(q),q[1]],[p[0],top+rise*height(p),p[1]],ctx.wall);
    }
  }
}
function coveredStructure(ctx) {
  const b=ctx.building,raised=elevatedLevels(b),bridge=b.type==='bridge'||raised>0,sail=b.type==='tarp';
  const lo=ctx.base+(raised?raised*3.35:bridge?5.3:sail?3.1:3.25);
  const h=bridge?3.5:sail?.07:.24,ring=b.ring;
  if(sail){
    const center=[ring.reduce((sum,p)=>sum+p[0],0)/ring.length,lo+.65,ring.reduce((sum,p)=>sum+p[1],0)/ring.length];
    ring.forEach(([x,z],i)=>{const b=ring[(i+1)%ring.length];ctx.batch.tri('roofs',[x,lo,z],[b[0],lo,b[1]],center,'#d3c6a8');});
  }else{
    ctx.roof(ring,b.holes||[],lo+h,'#b1b2a9');
    ctx.roof(ring,b.holes||[],lo-(bridge?.30:0),'#a1a199');
  }
  for(let i=0;i<ring.length;i++){
    const f=ctx.faces[i];if(!f||f.length<.1)continue;
    if(!sail)f.panel(0,f.length,lo,lo+h,.01,bridge?'walls-campusWindow':'structure',bridge?'#789399':'#d0cbbd');
    if(bridge){
      const n=Math.max(1,Math.round(f.length/1.55));for(let j=0;j<n;j++)f.panel(j*f.length/n,j*f.length/n+.085,lo,lo+h,.05,'structure','#adae9f');
      f.panel(0,f.length,lo-.32,lo+.25,.065,'structure','#b6b9b0');f.panel(0,f.length,lo+h-.14,lo+h+.08,.055,'structure','#c6c7b9');
    }else{
      const p=f.point(0,0,-.12),g=ctx.groundHeight(p[0],p[2]);ctx.box(p[0],(g+lo)*.5,p[2],sail?.095:.20,Math.max(.1,lo-g),sail?.095:.20,0,'#737d78');
    }
  }
}
function facadeFeatures(ctx){
  const flags=features(ctx.profile),f=ctx.entry.face;if(!f||f.length<2.4)return;
  const s=ctx.entry.fraction*f.length,y=ctx.entry.ground,top=ctx.top;
  if(flags.has('fins')) {
    const count=Math.max(2,Math.min(24,Math.round(f.length/3.45)));
    for(let i=0;i<=count;i++)blockOn(ctx,f,(i+.08)*f.length/(count+.16),.33,.22,Math.max(.5,top-y-.78),.67,(top+y)/2,ctx.trim);
  }
  if(flags.has('glassAtrium')){
    const w=Math.min(8.7,f.length*.75),a=clamp(s-w/2,0,f.length-w),hi=Math.min(top-.50,y+11.8);
    if(hi>y+4.1){
      f.panel(a,a+w,y+3.33,hi,.34,'walls-campusWindow',ctx.glass);
      const n=Math.max(2,Math.round(w/1.35));for(let i=0;i<=n;i++){const x=a+w*i/n;f.band(x-.045,x+.045,y+3.28,hi,.44,ctx.frameTint,.32);}
      for(let v=y+3.32;v<=hi;v+=1.65)f.panel(a,a+w,v,v+.075,.43,'structure',ctx.frameTint);
    }
  }
}
export function drawBuilding(THREE,batch,building,groundHeight,orientedFrame,flatRoof,access,sign,roofParking=[]) {
  if(belowGrade(building))return;
  const boxes=makeBox(batch);
  function prepare(b,profile,allowSurvey) {
    const frame=orientedFrame(b.ring);if(!frame)return null;
    const values=b.ring.map(p=>groundHeight(...p)).sort((a,b)=>a-b);
    const base=values[Math.floor((values.length-1)*.50)],bottom=values[0]-.47;
    const family=families[profile.family]?profile.family:chooseFamily(b),defaults=families[family];
    const faces=b.ring.map((v,i)=>makeFace(batch,b.ring,i));
    const entry=doorLocation(b,profile);entry.face=faces[entry.index];entry.ground=groundHeight(entry.x+entry.face.nx*.48,entry.z+entry.face.nz*.48);
    const survey=allowSurvey&&profile.survey!==false?readEnvelope(b):null;
    const nominal=profile.stories||b.levels||(['cottage','lodge'].includes(family)?2:family==='utility'||family==='retail'?1:family==='industry'?1:frame.w*frame.d>1350?4:3);
    const measuredHeight=Number(profile.height)||b.height;
    // Current building records take precedence when a replacement occupies the older footprint.
    const envelope=survey&&(!measuredHeight||Math.abs(survey.median-base-measuredHeight)<Math.max(4,measuredHeight*.25))?survey:null;
    const top=envelope?.top??(base+(measuredHeight||nominal*defaults[5]));
    const estimatedStories=(profile.stories||b.levels)?nominal:Math.max(1,Math.round((top-base)/defaults[5]));
    const storyHeight=clamp((top-base)/estimatedStories,2.65,['arena','industry','church','theatre'].includes(family)?6.6:4.8);
    const floorY=entry.ground+.10;
    const wall=hex(profile.wall)?profile.wall:defaults[0],trim=hex(profile.trim)?profile.trim:defaults[1];
    const defaultRoof=profile.roof||b.tags?.['roof:shape']||(['cottage','lodge','church'].includes(family)?'gable':'flat');
    const flags=features(profile),entryRise=(flags.has('steps')||flags.has('portico')) ? .435 : 0;
    let layers=profile.material||b.tags?.['building:material']||defaults[2];
    if(family==='apartment'&&profile.wall&&profile.wall.toLowerCase()==='#ffffff')layers='Stone';
    const material=({brick:'Brick',concrete:'Concrete',metal:'Metal',glass:'Metal',sandstone:'Stone',stone:'Stone',wood:'Siding'})[layers]||layers;
    return {THREE,batch,building:b,profile,frame,bottom,base,top,entry,faces,box:boxes,facade,roof:flatRoof,groundHeight,access,sign,roofParking,
      family,defaults,wall,trim,wallKey:'walls-exterior'+(['Brick','Concrete','Metal','Siding','Stone'].includes(material)?material:defaults[2]),
      glass:hex(profile.glass)?profile.glass:family==='cottage'?'#64777a':'#647e86',frameTint:family==='cottage'||family==='collegiate'?'#b8bab0':'#899294',reveal:'#a69886',
      styles:profile.windows||defaults[3],floorY,storyHeight,entryRise,envelope,defaultRoof};
  }
  function shell(ctx) {
    if(!ctx)return;
    const {building:b,profile,base,top,envelope}=ctx;
    if(elevatedLevels(b)>0||['tarp','roof','bridge'].includes(b.type)){coveredStructure(ctx);return;}
    let index=0;
    for(const f of ctx.faces) {facadeBays(ctx,f,index,surfaceProfile(envelope?.eaves[index],top,envelope?.edges[index]));index++;}
    for(const hole of b.holes||[])for(let i=0;i<hole.length;i++){
      facadeBays(ctx,makeFace(batch,hole,i,true),index,surfaceProfile(envelope?.eaves[index],top,envelope?.edges[index]),false);index++;
    }
    if(envelope)drawEnvelope(batch,envelope,ctx);else modeledRoof(ctx);
    if(ctx.family==='garage'){
      for(let y=base+ctx.storyHeight;y<top-.6;y+=ctx.storyHeight)ctx.roof(b.ring,b.holes||[],y,'#aaa99c');
    }
    if(!profile.customPortal&&profile.entry!==false&&ctx.family!=='utility'&&b.ring.length>2)portal(ctx);
    facadeFeatures(ctx);
  }
  const profile=exteriorProfiles[building.id]||{},ctx=prepare(building,profile,!profile.parts);
  if(!ctx)return;
  if(profile.retired&&neighborhood.replaceNeighborhoodShell?.(ctx))return;
  if(profile.skip)return;
  if(student.replaceStudentShell?.(ctx)||academic.replaceAcademicShell?.(ctx)||neighborhood.replaceNeighborhoodShell?.(ctx))return;
  if(profile.parts){
    for(const part of profile.parts){
      const indices=Array.isArray(part)?part:part.indices,ring=indices.map(i=>building.ring[i]);
      shell(prepare({...building,ring,holes:[]},{...profile,entry:0,hideFaces:[],blankFaces:[],...(Array.isArray(part)?{}:part)},false));
    }
  }else shell(ctx);
  academic.addAcademicDetails?.(ctx);student.addStudentDetails?.(ctx);neighborhood.addNeighborhoodDetails?.(ctx);addFraternityDetails(ctx);addAnnexDetails(ctx);addFortDetails(ctx);
  addCurrentDetails(ctx);
}

import {addHperWalks,hperOwnsCrossing} from './hper-sidewalks.js';
import {isWaterfrontTrail} from './waterfront-ground.js';
import { SpatialGrid, along, boundsOf, inPolygon, makePath, nearestOnSegment } from './campus-surfaces.js';
import { sidewalkAreas, curbRamps, wallLines, crossingMarks, surveyCrossings } from './hardscape-survey.js';
import { sidewalkMesh, surveyPaint, pavedAreas } from './hardscape-mesh.js';
import { stadiumOwnsArea, stadiumOwnsPath } from './stadium-landscape.js';
import { mallBricks } from './pedestrian-joins.js';

const alreadyPaved=new Set(['w1313518864','w1313518871','w1313518872','w1314246175','w1314758190','w1314758191','w1314758192','w1314758200']);
const measuredCrossings=new Set(surveyCrossings);
const isCrossing=path=>path.tags?.footway==='crossing';
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));

// Query the same triangles as the road renderer. Paint laid on a separately
// sampled terrain can disappear below the carriageway on cambered intersections.
export function triangleIndex(size) {
  const grid=new SpatialGrid(size);
  function add(a,b,c) {
    const ux=b[0]-a[0],uz=b[2]-a[2],vx=c[0]-a[0],vz=c[2]-a[2],det=ux*vz-uz*vx;
    if(Math.abs(det)<1e-7)return;
    grid.add({a,ux,uz,vx,vz,det,du:b[1]-a[1],dv:c[1]-a[1]},Math.min(a[0],b[0],c[0]),Math.min(a[2],b[2],c[2]),
      Math.max(a[0],b[0],c[0]),Math.max(a[2],b[2],c[2]));
  }
  function height(x,z) {
    let y;
    for(const f of grid.get(x,z)){
      const dx=x-f.a[0],dz=z-f.a[2],s=(dx*f.vz-dz*f.vx)/f.det,t=(dz*f.ux-dx*f.uz)/f.det;
      if(s>=-.00001&&t>=-.00001&&s+t<=1.00001) y=Math.max(y??-Infinity,f.a[1]+s*f.du+t*f.dv);
    }
    return y;
  }
  return {add,height};
}
export function createHardscape(terrain) {
  const surveyed=new SpatialGrid(16),ramps=new SpatialGrid(6),walls=new SpatialGrid(8);
  const roads=triangleIndex(12),pavement=triangleIndex(12);
  const surveyBounds=[];
  for(const a of sidewalkAreas) {
    const b=boundsOf(a.ring);
    surveyBounds.push([b.minX-5,b.minZ-5,b.maxX+5,b.maxZ+5]);
    surveyed.add(a,b.minX,b.minZ,b.maxX,b.maxZ);
  }
  for(const r of curbRamps){
    const [x,z]=r.p;
    ramps.add(r,x-4.5,z-4.5,x+4.5,z+4.5);
  }
  const inSurvey=(x,z)=>surveyed.get(x,z).some(a=>inPolygon(x,z,a));
  const roadY=(x,z)=>roads.height(x,z)??terrain(x,z)+.11;
  function rampLength(r) {return clamp(.09/Math.max(.025,r.slope/100),.82,2.6);}
  function rampFloor(x,z) {
    for(const r of ramps.get(x,z)) {
      const [dx,dz]=[x-r.p[0],z-r.p[1]],[u,v]=r.v;
      const toward=dx*u+dz*v,side=-dx*v+dz*u,w=clamp(r.width,.85,4.2),l=rampLength(r);
      if(r.kind==='parallel') {
        if(toward>0.5||toward< -w+.5||Math.abs(side)>w/2+l)continue;
        return terrain(x,z)+.115+.09*clamp((Math.abs(side)-w/2)/l,0,1);
      }
      if(toward>.5||toward<.5-l||Math.abs(side)>w/2+.32)continue;
      return terrain(x,z)+.115+.09*clamp((.5-toward)/l,0,1);
    }
  }
  const surface=(x,z,prev)=>{
    const y=rampFloor(x,z)??pavement.height(x,z);
    if(y!==undefined&&(!Number.isFinite(prev)||Math.abs(prev-y)<1.2))return y;
  };
  function blocked(x,z,prev) {
    return walls.get(x,z).some(({s,half,topA,topB,baseA,baseB})=>{
      const {dist,at}=nearestOnSegment(s,x,z),t=at/s.length;
      return dist<half+.09&&(!Number.isFinite(prev)||
        prev<topA+(topB-topA)*t+.017&&prev+1.75>baseA+(baseB-baseA)*t);
    });
  }
  function draw(batch,network,clearAt) {
    const ground=(x,z)=>rampFloor(x,z)??terrain(x,z)+.192;
    function mesh([vertices,index],material,color,level,walk=false,skip) {
      const verts=vertices.map(([x,z])=>[x,level(x,z),z]);
      for(let i=0;i<index.length;i+=3) {
        const tri=[verts[index[i]],verts[index[i+1]],verts[index[i+2]]];
        const x=(tri[0][0]+tri[1][0]+tri[2][0])/3,z=(tri[0][2]+tri[1][2]+tri[2][2])/3;
        if(skip&&skip(x,z))continue;
        const trail=vertices===sidewalkMesh[0]&&isWaterfrontTrail(x,z);
        batch.tri(trail?'asphalt':material,...tri,trail?'#727679':color,tri.map(p=>[p[0]/3.2,p[2]/3.2]));
        if(walk)pavement.add(...tri);
      }
    }
    for(const [id,key,data] of pavedAreas) {
      if(alreadyPaved.has(id)||stadiumOwnsArea(id))continue;
      const pavers=key==='paving_stones'||key==='sett';
      mesh(data,pavers?'pavers':'concrete',pavers?'#c4aa93':'#cec8b9',(x,z)=>terrain(x,z)+.12,true,clearAt);
    }
    mesh(sidewalkMesh,'concrete','#d8d1c4',ground,true);
    addHperWalks(batch,network,terrain,pavement,roads);
    const paintY=(x,z)=>roadY(x,z)+.034;
    for(const stripes of surveyPaint)mesh(stripes,'mark','#e6e4d8',paintY);

    const quad=(key,ring,height,color)=>batch.quad(key,...ring.map(([x,z])=>[x,height(x,z),z]),color,ring.map(([x,z])=>[x/3.2,z/3.2]));
    for(const path of network.paths){
      if(!isCrossing(path)||hperOwnsCrossing(path.id)||stadiumOwnsPath(path.id)||measuredCrossings.has(path.id)||mallBricks.includes(path.id))continue;
      const kind=crossingMarks[path.id];
      if(!kind||kind==='unknown'||kind==='no')continue;
      const w=clamp(path.width,1.6,7.2);
      function strip(from,to,left,right,material='mark',tint='#e5e2d6'){
        const point=(d,side)=>{const f=along(path,d);return [f.x+f.nx*side,f.z+f.nz*side];};
        for(let a=from;a<to-.001;a+=1.4){
          const b=Math.min(a+1.4,to);
          quad(material,[point(a,left),point(b,left),point(b,right),point(a,right)],paintY,tint);
        }
      }
      if(kind==='surface'){strip(0,path.length,-w/2,w/2,'pavers','#b8987e');continue;}
      if(kind!=='zebra'){
        for(const side of [-1,1])strip(0,path.length,side*w/2-.09,side*w/2+.09);
      }
      if(kind==='zebra'||kind.startsWith('ladder')){
        const count=Math.max(1,Math.round(path.length/.92));
        for(let i=0;i<count;i++)strip(path.length*(i+.21)/count,path.length*(i+.70)/count,-w/2,w/2);
      }
    }
    const domeColors={1:'#9f5a47',2:'#d2a733',3:'#454540',4:'#dad5c5',5:'#647c8b',6:'#898781'};
    for(const r of curbRamps){
      const [u,v]=r.v,[x,z]=r.p,w=clamp(r.width,.85,4.2),l=rampLength(r);
      const point=(side,toward)=>[x+u*toward-v*side,z+v*toward+u*side];
      const slab=(a,b,c,d,y,color,key)=>quad(key,[point(a,c),point(a,d),point(b,d),point(b,c)],y,color);
      const level=(px,pz)=>(rampFloor(px,pz)??ground(px,pz))+.009;
      if(r.kind==='parallel'){
        for(const [a,b] of [[-w/2-l,-w/2],[-w/2,w/2],[w/2,w/2+l]])slab(a,b,.49-w,.49,level,'#cfc8bb','concrete');
      }else slab(-w/2,w/2,.49-l,.49,level,'#cfc8bb','concrete');
      if(!r.dome)continue;
      const depth=clamp(r.domeDepth||.61,.28,.92),tint=domeColors[r.dome]??'#ab9b80';
      slab(-w/2+.06,w/2-.06,.45-depth,.45,(x,z)=>level(x,z)+.012,tint,'tactile');
    }
    for(const record of wallLines){
      const path=makePath(record),curb=record.kind==='kerb',retaining=record.kind==='retaining_wall';
      const half=curb?.085:retaining?.22:.17;
      for(const s of path.segments){
        const count=Math.ceil(s.length/2.8),nx=-s.uz,nz=s.ux;
        for(let i=0;i<count;i++){
          const start=s.length*i/count,end=s.length*(i+1)/count;
          const a=[s.ax+s.ux*start,s.az+s.uz*start],b=[s.ax+s.ux*end,s.az+s.uz*end];
          if(clearAt((a[0]+b[0])/2,(a[1]+b[1])/2))continue;
          const profile=([x,z])=>{
            const h=terrain(x,z),left=terrain(x+1.3*nx,z+1.3*nz),right=terrain(x-1.3*nx,z-1.3*nz);
            return [Math.min(left,right,h)-.2,curb?h+.18:retaining?Math.max(Math.max(left,right)+.15,h+.43):h+1.04];
          };
          const [floorA,topA]=profile(a),[floorB,topB]=profile(b);
          const pos=(p,side,h)=>[p[0]+nx*side,h,p[1]+nz*side];
          const skin=record.concrete||curb?'structure':'walls-unionMasonry';
          for(const side of [-half,half]) {
            batch.quad(skin,pos(a,side,floorA),pos(b,side,floorB),pos(b,side,topB),pos(a,side,topA),
              record.concrete||curb?'#acaaa2':'#b99e8d',[[start/2.7,floorA/1.18],[end/2.7,floorB/1.18],[end/2.7,topB/1.18],[start/2.7,topA/1.18]]);
            if(!curb)batch.quad('structure',pos(a,side*1.12,topA-.09),pos(b,side*1.12,topB-.09),pos(b,side*1.12,topB+.018),pos(a,side*1.12,topA+.018),'#c6c0ae');
          }
          batch.quad('structure',pos(a,-half*1.12,topA+.018),pos(b,-half*1.12,topB+.018),pos(b,half*1.12,topB+.018),pos(a,half*1.12,topA+.018),'#d2cbb9');
          if(!curb)walls.add({s:{ax:a[0],az:a[1],ux:s.ux,uz:s.uz,length:end-start,start:0},half,topA,topB,baseA:floorA,baseB:floorB},
            Math.min(a[0],b[0])-1,Math.min(a[1],b[1])-1,Math.max(a[0],b[0])+1,Math.max(a[1],b[1])+1);
        }
      }
    }
  }
  const terrainCeiling=(x,z)=>Math.min(roads.height(x,z)??Infinity,pavement.height(x,z)??Infinity)-.155;
  return {draw,inSurvey,roads,pavement,rampFloor,surface,blocked,terrainCeiling,surveyBounds};
}

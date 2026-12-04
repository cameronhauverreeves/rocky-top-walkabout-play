import { roadGrading } from './road-grading.js';
import { boundsOf } from './campus-surfaces.js';
import { roadSpans, roadOutlines, medianOutlines, summittAprons, lanePaint, turnStencils } from './hper-road-survey.js';

// Replace just the authored span, continuing into the original campus way at
// each boundary node. Sparse named ways may extend far beyond this district.
export function hperReplacesRoad(path,station) {
  const span=roadSpans[path.id];
  if(!span)return false;
  return station>=path.segments[span[0]].start && station<(path.segments[span[1]]?.start??path.length);
}

function clip(points,axis,limit,keepAbove) {
  const result=[];
  let a=points.at(-1),aIn=keepAbove?a[axis]>=limit:a[axis]<=limit;
  for(const b of points){
    const bIn=keepAbove?b[axis]>=limit:b[axis]<=limit;
    if(aIn!==bIn){
      const t=(limit-a[axis])/(b[axis]-a[axis]);
      const cut=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
      cut[axis]=limit;
      result.push(cut);
    }
    if(bIn)result.push(b);
    a=b;aIn=bIn;
  }
  return result;
}

// Triangulation preserves the round street returns and median holes. Cut the
// triangles on one common survey grid so adjoining surfaces share their grade,
// including long diagonal curbs and the wide Pat Head Summitt intersection.
export function gridTriangles(T,polygon,emit) {
  const rings=[polygon.ring,...(polygon.holes??[])].map(r=>r.map(([x,z])=>new T.Vector2(x,z)));
  const triangles=T.ShapeUtils.triangulateShape(rings[0],rings.slice(1));
  const vertices=rings.flat().map(p=>[p.x,p.y]),cell=2.5;
  for(const indices of triangles){
    const tri=indices.map(index=>vertices[index]);
    const z0=Math.floor(Math.min(...tri.map(p=>p[1]))/cell),z1=Math.ceil(Math.max(...tri.map(p=>p[1]))/cell);
    for(let j=z0;j<z1;j++){
      const lower=clip(tri,1,j*cell,true);
      if(lower.length<3)continue;
      const row=clip(lower,1,(j+1)*cell,false);
      if(row.length<3)continue;
      const x0=Math.floor(Math.min(...row.map(p=>p[0]))/cell),x1=Math.ceil(Math.max(...row.map(p=>p[0]))/cell);
      for(let i=x0;i<x1;i++){
        const left=clip(row,0,i*cell,true);
        if(left.length<3)continue;
        const cut=clip(left,0,(i+1)*cell,false);
        const [a]=cut;
        for(let k=1;k<cut.length-1;k++){
          const b=cut[k],c=cut[k+1];
          const area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
          if(Math.abs(area)>.000001)emit(area<0?[a,b,c]:[a,c,b]);
        }
      }
    }
  }
}

export function addHperRoads(T,batch,survey,hardscape){
  // Follow the short changes of grade at Brown's promenade, the corner by
  // Temple, and the uphill landing of the Music Center's footbridge.
  hardscape.surveyBounds.push([-254,116,-163,191],[-114,185,-74,230]);
  const tiles=new Set();
  const tile=(x,z)=>Math.floor(x/10)*2048+Math.floor(z/10);
  const {clearRoadBed,terrainCeiling}=roadGrading(survey,boundsOf(roadOutlines.flatMap(p=>p.ring)));
  function pave(shape,key,tint,offset,index){
    gridTriangles(T,shape,points=>{
      const xyz=points.map(([x,z])=>[x,survey(x,z)+offset,z]);
      batch.tri(key,...xyz,tint,points.map(([x,z])=>[x/3.2,z/3.2]));
      if(index)index.add(...xyz);
      if(index===hardscape.roads)clearRoadBed(xyz);
      // Mesh cell boundaries (2.5 m) coincide with tile boundaries (10 m).
      tiles.add(tile((points[0][0]+points[1][0]+points[2][0])/3,(points[0][1]+points[1][1]+points[2][1])/3));
    });
  }
  for(const shape of roadOutlines)pave(shape,'street-asphalt','#797671',.11,hardscape.roads);

  for(const apron of summittAprons)pave(apron,'concrete','#cdc7b8',.172,hardscape.pavement);

  for(const shape of medianOutlines){
    pave(shape,'lawn','#8d9b4e',.203);
    const {ring}=shape;
    // A narrow two-faced curb gives each island a real silhouette at street level.
    const signed=ring.reduce((a,p,i)=>{const q=ring[(i+1)%ring.length];return a+p[0]*q[1]-p[1]*q[0];},0);
    for(let i=0;i<ring.length;i++){
      const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1];
      const length=Math.hypot(dx,dz),steps=Math.max(1,Math.ceil(length/2.5));
      if(length<.001)continue;
      const nx=-dz/length*Math.sign(signed),nz=dx/length*Math.sign(signed);
      const corner=(t,inset,height)=>{
        const x=a[0]+dx*t+nx*inset,z=a[1]+dz*t+nz*inset;
        return [x,survey(x,z)+height,z];
      };
      for(let j=0;j<steps;j++){
        const from=j/steps,to=(j+1)/steps;
        batch.quad('structure',corner(from,0,.105),corner(to,0,.105),corner(to,0,.22),corner(from,0,.22),'#969587');
        batch.quad('structure',corner(from,0,.22),corner(to,0,.22),corner(to,.17,.221),corner(from,.17,.221),'#c6bba5');
      }
    }
  }

  const roadY=(x,z)=>(hardscape.roads.height(x,z)??survey(x,z)+.11)+.018;
  const tones={white:'#ede6d6',yellow:'#debd73',stop:'#e7e0d1',bay:'#dcdacf',hatch:'#deddd1'};
  for(const [a,b,style] of lanePaint){
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
    const half=style==='stop'?.18:style==='bay'?.052:.074,nx=-dz/length*half,nz=dx/length*half;
    const steps=Math.ceil(length/1.3);
    const edge=(t,s)=>{
      const x=a[0]+dx*t+nx*s,z=a[1]+dz*t+nz*s;
      return [x,roadY(x,z),z];
    };
    for(let i=0;i<steps;i++)batch.quad('mark',edge(i/steps,1),edge((i+1)/steps,1),edge((i+1)/steps,-1),edge(i/steps,-1),tones[style]);
  }
  for(const ring of turnStencils){
    gridTriangles(T,{ring},points=>{
      const vertices=points.map(([x,z])=>[x,roadY(x,z),z]);
      batch.tri('mark',...vertices,tones.white);
    });
  }
  return {near:(x,z)=>tiles.has(tile(x,z)),terrainCeiling};
}

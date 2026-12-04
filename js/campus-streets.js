import { flushMedianDecks, medianPaint } from './campus-street-medians.js';
import { gridTriangles } from './hper-roads.js';
import { campusStreetIds, campusStreetOutlines, streetWalkCuts, streetPaint, streetCurbs } from './campus-street-survey.js';
import { streetCells } from './campus-street-mesh.js';
import { roadGrading } from './road-grading.js';
import { mapBounds } from './aerial.js';

export { campusStreetIds, streetWalkCuts };

// Walk along both sides of one continuous line. At a bend the two segments
// share a miter, so a curb cap or painted stripe has no crack or pointed overlap.
function ribbon(points,spacing,emit) {
  const normals=[];
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],dx=points[i][0]-x,dz=points[i][1]-z,len=Math.hypot(dx,dz);
    normals.push(len?[-dz/len,dx/len]:[0,0]);
  }
  const closed=points[0][0]===points.at(-1)[0]&&points[0][1]===points.at(-1)[1];
  const joins=points.map((p,i)=>{
    const a=closed&&i===0?normals.at(-1):normals[Math.max(0,i-1)];
    const b=closed&&i===normals.length?normals[0]:normals[Math.min(normals.length-1,i)];
    const scale=1/Math.max(.6,1+a[0]*b[0]+a[1]*b[1]);
    return [(a[0]+b[0])*scale,(a[1]+b[1])*scale];
  });
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i];
    const dx=b[0]-a[0],dz=b[1]-a[1],steps=Math.ceil(Math.hypot(dx,dz)/spacing);
    const vertex=(j)=>{
      const t=j/steps,normal=j===0?joins[i-1]:j===steps?joins[i]:normals[i-1];
      return [a[0]+dx*t,a[1]+dz*t,...normal];
    };
    for(let j=0;j<steps;j++)emit(vertex(j),vertex(j+1));
  }
}

export function addCampusStreets(THREE,batch,survey,roads,pavingEdges) {
  const grading=roadGrading(survey);
  const {minX,minZ,maxX}=mapBounds,cellSize=5,columns=(maxX-minX)/cellSize;
  // The packed grid stores a delta to the next occupied cell, followed by 0
  // for a complete tile, or the count of clipped faces with byte-sized X/Z.
  // Only street-edge cells carry individual vertex coordinates.
  const bytes=atob(streetCells);
  let offset=0,cell=-1;
  function varint() {
    let value=0,shift=0,byte;
    do {byte=bytes.charCodeAt(offset++);value+=(byte&127)*2**shift;shift+=7;}while(byte&128);
    return value;
  }
  const vertex=(x,z)=>[x,survey(x,z)+.11,z];
  function face(a,b,c) {
    roads.add(a,b,c);
    grading.clearRoadBed([a,b,c]);
  }
  function uv(p){return [p[0]/3.2,p[2]/3.2];}
  while(offset<bytes.length){
    cell+=varint();
    const x=minX+cell%columns*cellSize,z=minZ+Math.floor(cell/columns)*cellSize;
    const header=varint(),count=header>>1,concrete=Boolean(header&1);
    const material=concrete?'concrete':'street-asphalt',tint=concrete?'#b5b0a5':'#797671';
    if(count===0){
      // Follow the terrain mesh diagonal, from (x+5,z) to (x,z+5).
      const a=vertex(x+5,z),b=vertex(x,z),c=vertex(x,z+5),d=vertex(x+5,z+5);
      batch.quad(material,a,b,c,d,tint,[uv(a),uv(b),uv(c),uv(d)]);
      face(a,b,c);face(a,c,d);
    }else{
      const next=()=>vertex(x+bytes.charCodeAt(offset++)/50,z+bytes.charCodeAt(offset++)/50);
      for(let i=0;i<count;i++){
        const a=next(),b=next(),c=next();
        batch.tri(material,a,b,c,tint,[uv(a),uv(b),uv(c)]);
        face(a,b,c);
      }
    }
  }
  // These are flush traffic dividers. Keep the asphalt gaps at turn pockets and
  // the light pedestrian tables on the same physical plane as the brick inlay.
  const medianTints={asphalt:'#797671',concrete:'#ccc3af',pavers:'#a45e57'};
  for(const shape of flushMedianDecks){
    const key=shape.type==='asphalt'?'street-asphalt':shape.type;
    gridTriangles(THREE,shape,points=>{
      const [a,b,c]=points.map(([x,z])=>vertex(x,z));
      batch.tri(key,a,b,c,medianTints[shape.type],[uv(a),uv(b),uv(c)]);
      face(a,b,c);
    });
  }
  // The outlines describe the perimeter of each joined carriageway, including
  // islands. Drawing a shoulder for individual grid cells would seam the road.
  for(const shape of campusStreetOutlines){
    for(const ring of [shape.ring,...shape.holes??[]]){
      let area=0;
      for(let i=0,j=ring.length-1;i<ring.length;j=i++)area+=ring[j][0]*ring[i][1]-ring[i][0]*ring[j][1];
      const outward=(area>0?-1:1)*(ring===shape.ring?1:-1);
      ribbon([...ring,ring[0]],2,(a,b)=>{
        function edge([x,z,nx,nz]){
          // The packed perimeter is rounded to 2 cm. Start just on the drawn
          // asphalt so no light leaks between it and the sloping verge.
          x-=nx*outward*.035;z-=nz*outward*.035;
          const y=roads.height(x,z);
          if(y!==undefined)return [x,y,z];
        }
        const start=edge(a),end=edge(b);
        if(start&&end)pavingEdges.add(start,end,a[2]*outward,a[3]*outward,b[2]*outward,b[3]*outward);
      });
    }
  }
  const height=(x,z)=>roads.height(x,z)??survey(x,z)+.11;
  const side=([x,z,nx,nz],d,y)=>[x+nx*d,y,z+nz*d];
  for(const points of streetCurbs){
    // The signed outside edge faces the sidewalk or verge. Sample the asphalt
    // just inside it, leaving the inset walk/road mouths flush at grade.
    ribbon(points,3,(a,b)=>{
      const h=p=>height(p[0]-p[2]*.06,p[1]-p[3]*.06);
      const ha=h(a),hb=h(b);
      const ca=side(a,.025,ha+.105),cb=side(b,.025,hb+.105);
      batch.quad('structure',side(a,.025,ha-.07),side(b,.025,hb-.07),cb,ca,'#a99e8f');
      batch.quad('structure',ca,cb,side(b,.21,hb+.107),side(a,.21,ha+.107),'#cdc1a9');
      batch.quad('structure',side(a,.21,ha+.107),side(b,.21,hb+.107),
        side(b,.21,hb-.12),side(a,.21,ha-.12),'#a99e8f');
    });
  }
  function paint(points,color,halfWidth) {
    ribbon(points,1.6,(a,b)=>{
      function edge(p,d){
        const [x,,z]=side(p,d,0);
        return [x,height(x,z)+.024,z];
      }
      batch.quad('mark',edge(a,halfWidth),edge(b,halfWidth),edge(b,-halfWidth),edge(a,-halfWidth),color);
    });
  }
  for(const [opposing,points] of streetPaint)paint(points,opposing?'#d3af68':'#dbd6c6',.064);
  for(const points of medianPaint)paint(points,'#d4ad61',.055);
  return grading;
}

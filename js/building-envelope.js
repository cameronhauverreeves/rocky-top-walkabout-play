import { buildingSurveys } from './building-surveys.js';

// The lidar mesh can meet the same footprint edge at two different storeys.
// Read the eave directly from its triangles so a low porch never stretches
// the wall diagonally into the roof of the main building.
function roofEdges(building,pts,faces) {
  const edges=new Map();
  for(const face of faces)for(let i=0;i<3;i++){
    const a=face[i],b=face[(i+1)%3],key=Math.min(a,b)*65536+Math.max(a,b);
    edges.set(key,edges.has(key)?null:[a,b]);
  }
  const sides=[building.ring,...(building.holes||[])].flatMap(ring=>ring.map((a,i)=>{
    const b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1];
    return {a,dx,dz,len:Math.hypot(dx,dz),spans:[]};
  }));
  for(const edge of edges.values()){
    if(!edge)continue;
    const p=pts[edge[0]],q=pts[edge[1]];
    let nearest=null,matchError=.15,from,to;
    for(const side of sides){
      const {a,dx,dz,len}=side;if(len<.1)continue;
      const px=p[0]-a[0],pz=p[2]-a[1],qx=q[0]-a[0],qz=q[2]-a[1];
      const error=Math.max(Math.abs(dx*pz-dz*px),Math.abs(dx*qz-dz*qx))/len;
      if(error>=matchError)continue;
      const u=(px*dx+pz*dz)/(len*len),v=(qx*dx+qz*dz)/(len*len);
      if(Math.min(u,v)<-.095/len||Math.max(u,v)>1+.095/len||Math.abs(u-v)*len<.06)continue;
      nearest=side;matchError=error;from=u;to=v;
    }
    if(nearest){
      const span=from<=to?[from,to,p[1],q[1]]:[to,from,q[1],p[1]];
      span[0]=Math.max(0,span[0]);span[1]=Math.min(1,span[1]);
      nearest.spans.push(span);
    }
  }
  return sides.map(({spans,len})=>{
    spans.sort((a,b)=>a[0]-b[0]);
    for(let i=1;i<spans.length;i++)if(Math.abs(spans[i][0]-spans[i-1][1])*len<.17){
      const joint=(spans[i][0]+spans[i-1][1])*.5;spans[i][0]=spans[i-1][1]=joint;
    }
    if(spans.length){
      if(spans[0][0]*len<.12)spans[0][0]=0;
      if((1-spans.at(-1)[1])*len<.12)spans.at(-1)[1]=1;
    }
    return spans;
  });
}

// Data layout: vertex/triangle/riser counts, xyz vertices, triangle indices,
// upper/lower ends of step walls, then a sampled eave profile for each plan edge.
export function readEnvelope(building) {
  const record=buildingSurveys[building.id];
  if(!record)return null;
  const bytes=Uint8Array.from(atob(record[1]),ch=>ch.charCodeAt(0)),v=new DataView(bytes.buffer);
  let cursor=0;
  const u=()=>{const n=v.getUint16(cursor,true);cursor+=2;return n;};
  const s=()=>{const n=v.getInt16(cursor,true)/10;cursor+=2;return n;};
  const n=u(),triangles=u(),rises=u(),[ox,oz]=building.ring[0];
  const pts=Array.from({length:n},()=>[ox+s(),s(),oz+s()]);
  const faces=Array.from({length:triangles},()=>[u(),u(),u()]);
  const risers=Array.from({length:rises},()=>[ox+s(),oz+s(),s(),s(),ox+s(),oz+s(),s(),s()]);
  const eaves=[];
  while(cursor<bytes.length)eaves.push(Array.from({length:u()},s));
  const heights=pts.map(p=>p[1]).sort((a,b)=>a-b);
  return {pts,faces,risers,eaves,edges:roofEdges(building,pts,faces),color:'#'+record[0],top:heights[Math.floor(.90*(n-1))],median:heights[Math.floor(.50*(n-1))]};
}

export function drawEnvelope(batch,envelope,ctx) {
  const {profile,wall,wallKey,family}=ctx;
  for(const [a,b,c] of envelope.faces)batch.tri('roofs',envelope.pts[a],envelope.pts[b],envelope.pts[c],profile.roofColor||envelope.color);
  const residential=['cottage','apartment','lodge'].includes(family);
  for(const [ax,az,ah,al,bx,bz,bh,bl] of envelope.risers){
    const dx=bx-ax,dz=bz-az,span=Math.hypot(dx,dz);
    if(span<.06)continue;
    const point=(u,y,depth=0)=>[ax+u*dx-dz/span*depth,y,az+u*dz+dx/span*depth];
    const panel=(a,b,la,lb,ha,hb)=>{
      batch.quad(wallKey,point(a,la),point(b,lb),point(b,hb),point(a,ha),wall,
        [[a*span/3,la/1.45],[b*span/3,lb/1.45],[b*span/3,hb/1.45],[a*span/3,ha/1.45]]);
    };
    const sill=Math.max(al,bl)+.52,head=Math.min(sill+1.65,ah-.36,bh-.36);
    if(!residential||span<2.7||head-sill<1.15||Math.abs(al-bl)>1.1){
      panel(0,1,al,bl,ah,bh);continue;
    }
    // Windows on a setback storey look out over the lower porch or wing.
    const left=.5-.58/span,right=.5+.58/span;
    const low=t=>al+(bl-al)*t,high=t=>ah+(bh-ah)*t;
    panel(0,left,al,low(left),ah,high(left));panel(right,1,low(right),bl,high(right),bh);
    panel(left,right,low(left),low(right),sill,sill);panel(left,right,head,head,high(left),high(right));
    const corners=[[left,sill],[right,sill],[right,head],[left,head]];
    for(let i=0;i<4;i++){
      const a=corners[i],b=corners[(i+1)%4];
      batch.quad('window-reveals',point(...a),point(...b),point(...b,-.12),point(...a,-.12),ctx.trim);
    }
    batch.quad('walls-campusWindow',...corners.map(v=>point(...v,-.12)),ctx.glass);
    const bar=sill+(head-sill)*.53;
    batch.quad('window-reveals',point(left,bar,-.10),point(right,bar,-.10),point(right,bar+.06,-.10),point(left,bar+.06,-.10),ctx.frameTint);
  }
}

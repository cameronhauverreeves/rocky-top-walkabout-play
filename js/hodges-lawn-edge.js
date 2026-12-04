// Street View from 35.9545677,-83.9296025 shows a single flush course of
// grey-brown pavers where the Humanities lawn meets the library-side sidewalk.
// Top vertices follow the same two triangles as each section of the walkway.
export function addHodgesLawnEdge(batch,path,from,to,[leftA,leftB,rightB,rightA]){
  const junction=(x,z)=>path.segments.find(s=>s.ax===x&&s.az===z)?.start;
  const start=junction(17.09,-42.99),end=junction(52.81,-75.06);
  if(start===undefined||end===undefined)return;
  const lo=Math.max(from,start+1.18),hi=Math.min(to,end-1.18);
  if(hi-lo<.002)return;
  const width=.16/path.width;
  function point(d,fraction,lift){
    const t=(d-from)/(to-from);
    const vertices=fraction<=t?[leftA,leftB,rightB]:[leftA,rightB,rightA];
    const weights=fraction<=t?[1-t,t-fraction,fraction]:[1-fraction,t,fraction-t];
    return [0,1,2].map(i=>vertices[0][i]*weights[0]+vertices[1][i]*weights[1]+vertices[2][i]*weights[2]+(i===1?lift:0));
  }
  function band(a,b,outside,inside,h,color){
    batch.quad('trim',point(a,outside,h),point(b,outside,h),point(b,inside,h),point(a,inside,h),color);
  }
  band(lo,hi,0,width,.004,'#595950');
  const palette=['#726f66','#817e73','#66675e','#77776d','#6d6d65','#838077','#78766d'];
  const pitch=.215,joint=.008;
  for(let k=Math.floor((lo-start)/pitch);start+k*pitch<hi;k++){
    const a=Math.max(lo,start+k*pitch+joint/2),b=Math.min(hi,start+(k+1)*pitch-joint/2);
    if(b-a<.002)continue;
    const tint=palette[(k*3+Math.floor(k/5))%palette.length];
    band(a,b,0,width-.005/path.width,.009,tint);
    batch.quad('structure',point(a,0,-.057),point(b,0,-.057),point(b,0,.009),point(a,0,.009),tint);
  }
}

// A blade is only a few centimetres tall. Anchor it to the triangles we
// actually display, including the terrain cuts around stairways.
export function terrainSampler(bounds,chunkSize) {
  const countX=Math.ceil((bounds.maxX-bounds.minX)/chunkSize),tiles=[];
  const key=(x,z)=>Math.floor((x-bounds.minX)/chunkSize)+countX*Math.floor((z-bounds.minZ)/chunkSize);
  function add(xs,zs,positions){
    tiles[key(xs[0],zs[0])]={xs,zs,positions};
  }
  function interval(stations,value){
    let lo=0,hi=stations.length-1;
    while(hi-lo>1){
      const mid=(hi+lo)>>>1;
      if(value<stations[mid])hi=mid;else lo=mid;
    }
    return lo;
  }
  function height(x,z) {
    if(x<bounds.minX||x>=bounds.maxX||z<bounds.minZ||z>=bounds.maxZ)return;
    const tile=tiles[key(x,z)];
    if(!tile)return;
    const {xs,zs,positions:p}=tile,i=interval(xs,x),j=interval(zs,z);
    const u=(x-xs[i])/(xs[i+1]-xs[i]),v=(z-zs[j])/(zs[j+1]-zs[j]);
    const row=xs.length*3,a=row*j+i*3+1,b=a+row,c=a+3,d=b+3;
    return u+v<=1?p[a]+u*(p[c]-p[a])+v*(p[b]-p[a]):
      p[d]+(1-u)*(p[b]-p[d])+(1-v)*(p[c]-p[d]);
  }
  return {add,height};
}

export function roadGrading(survey,bounds) {
  // A 5 m terrain triangle can bridge over a curved or steep road even with
  // all of its on-road vertices lowered. Compare both planes and recess just
  // the supporting terrain vertices that would otherwise break the surface.
  const cut=new Map(),sampledGround=new Map();
  const key=(col,row)=>col*2048+row;
  function terrainVertex(i,j){
    const id=key(i,j);
    if(!sampledGround.has(id))sampledGround.set(id,survey(i*5,j*5));
    return sampledGround.get(id);
  }
  function clearRoadBed(vertices){
    const col=Math.floor(vertices.reduce((s,p)=>s+p[0],0)/15),row=Math.floor(vertices.reduce((s,p)=>s+p[2],0)/15);
    const a=terrainVertex(col,row),b=terrainVertex(col+1,row),c=terrainVertex(col,row+1),d=terrainVertex(col+1,row+1);
    let drop=0;
    const delta=([x,y,z])=>{
      const u=x/5-col,v=z/5-row;
      const ground=u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
      drop=Math.max(drop,ground-y+.058);
    };
    const diagonal=5*(col+row+1);
    for(let i=0;i<3;i++){
      const p=vertices[i],q=vertices[(i+1)%3];
      delta(p);
      const h=p[0]+p[2]-diagonal,k=q[0]+q[2]-diagonal;
      if(h*k<0){
        const t=h/(h-k);
        delta(p.map((v,j)=>v+t*(q[j]-v)));
      }
    }
    if(drop>0)for(const id of [key(col,row),key(col+1,row),key(col,row+1),key(col+1,row+1)])
      cut.set(id,Math.max(cut.get(id)??0,drop));
  }
  function terrainCeiling(x,z){
    if(bounds&&(x<bounds.minX-10||x>bounds.maxX+10||z<bounds.minZ-10||z>bounds.maxZ+10))return Infinity;
    const i=Math.floor(x/5),j=Math.floor(z/5),u=x/5-i,v=z/5-j;
    const a=cut.get(key(i,j))??0,b=cut.get(key(i+1,j))??0,c=cut.get(key(i,j+1))??0,d=cut.get(key(i+1,j+1))??0;
    const diff=(1-u)*((1-v)*a+v*c)+u*((1-v)*b+v*d);
    return diff>0?survey(x,z)-diff:Infinity;
  }
  return {clearRoadBed,terrainCeiling};
}

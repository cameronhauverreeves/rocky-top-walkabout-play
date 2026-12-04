// These five surveyed ways are one brick passage across Volunteer Boulevard.
// Derive both sides of each joint once so its opposing wedges share a corner.
export const mallBricks=['w1494972255','w1076102658','w1494972264','w1494972263','w1494972259'];
export function drawMallBricks(batch,ways,height,roads,pavement) {
  const byId=new Map(ways.map(p=>[p.id,p])),points=[];
  for(const id of mallBricks){
    const path=byId.get(id);
    for(const [x,z] of path.points.slice(points.length?1:0))points.push([x,z]);
  }
  const across=(a,b)=>{
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
    return [-dz/len,dx/len];
  };
  const crossSections=points.map((p,i)=>{
    const a=across(points[Math.max(0,i-1)],points[Math.max(1,i)]);
    const b=across(points[Math.min(i,points.length-2)],points[Math.min(i+1,points.length-1)]);
    const denom=1+a[0]*b[0]+a[1]*b[1];
    return [(a[0]+b[0])/denom,(a[1]+b[1])/denom];
  });
  let station=0;
  for(let i=0;i<points.length-1;i++){
    const a=points[i],b=points[i+1],an=crossSections[i],bn=crossSections[i+1];
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]),steps=Math.ceil(len/.8);
    const point=(t,off)=>{
      const x=a[0]+(b[0]-a[0])*t+(an[0]+(bn[0]-an[0])*t)*off;
      const z=a[1]+(b[1]-a[1])*t+(an[1]+(bn[1]-an[1])*t)*off;
      const road=roads.height(x,z),walk=pavement.height(x,z);
      return [x,Math.max((road??(height(x,z)+.18))+.038,(walk??-Infinity)+.016),z];
    };
    for(let j=0;j<steps;j++)for(let k=0;k<6;k++){
      const l=(k-3)*.9667,r=l+.9667,t=j/steps,u=(j+1)/steps;
      const quad=[point(t,l),point(u,l),point(u,r),point(t,r)];
      batch.quad('pavers',...quad,'#bd977b',[[l/3,station/3+t*len/3],[l/3,(station+u*len)/3],[r/3,(station+u*len)/3],[r/3,(station+t*len)/3]]);
    }
    station+=len;
  }
}

// The shore-side and hill-side paths both terminate on Circle Drive's
// centerline in OSM. End their physical concrete at the actual carriageway.
export function circleDriveClip(network){
  const street=network.paths.find(p=>p.id==='w19543664'),node=[313.86,-330.71];
  const outgoing=street.segments.find(s=>s.ax===node[0]&&s.az===node[1]);
  const incoming=street.segments.find(s=>s.bx===node[0]&&s.bz===node[1]);
  const dx=outgoing.ux+incoming.ux,dz=outgoing.uz+incoming.uz,len=Math.hypot(dx,dz);
  return function(batch,id,quad,color,uv){
    const direction=id==='w681634554'?1:-1;
    const distance=v=>direction*((v[0]-node[0])*dz-(v[2]-node[1])*dx)/len-street.width/2;
    const vertex=quad.map((p,i)=>[...p,...uv[i]]);
    const clipped=[];
    for(let i=0;i<vertex.length;i++){
      const a=vertex[i],b=vertex[(i+1)%vertex.length],da=distance(a),db=distance(b);
      if(da>=0)clipped.push(a);
      if((da>=0)!==(db>=0))clipped.push(a.map((v,k)=>v+(b[k]-v)*da/(da-db)));
    }
    for(let i=1;i<clipped.length-1;i++){
      const tri=[clipped[0],clipped[i],clipped[i+1]];
      batch.tri('concrete',...tri.map(v=>v.slice(0,3)),color,tri.map(v=>v.slice(3)));
    }
  };
}

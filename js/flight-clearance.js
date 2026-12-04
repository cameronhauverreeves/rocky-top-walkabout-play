// A top-down height map of the architecture. A single lookup can be used for
// each forward probe, including a rooftop, an open courtyard, or a seating row.
// The terrain itself stays continuous through the game's existing sampler.
export function createFlightFloor(T,scene,bounds,groundHeight) {
  const cell=1.25, width=Math.ceil((bounds.maxX-bounds.minX)/cell);
  const depth=Math.ceil((bounds.maxZ-bounds.minZ)/cell), scale=16;
  let heights;

  function stamp(a,b,c) {
    const ux=b.x-a.x,uz=b.z-a.z,vx=c.x-a.x,vz=c.z-a.z;
    const det=ux*vz-uz*vx;
    // A wall's cap, parapet, or roof already gives its height.
    if(Math.abs(det)<.08)return;
    const minX=Math.max(0,Math.floor((Math.min(a.x,b.x,c.x)-bounds.minX)/cell));
    const maxX=Math.min(width-1,Math.floor((Math.max(a.x,b.x,c.x)-bounds.minX)/cell));
    const minZ=Math.max(0,Math.floor((Math.min(a.z,b.z,c.z)-bounds.minZ)/cell));
    const maxZ=Math.min(depth-1,Math.floor((Math.max(a.z,b.z,c.z)-bounds.minZ)/cell));
    const dyU=b.y-a.y,dyV=c.y-a.y, top=Math.max(a.y,b.y,c.y);
    const x0=bounds.minX+(minX+.5)*cell-a.x;
    // Allow small overlaps at mesh seams and catch thin scoreboard edges.
    const margin=.33/Math.abs(det);
    const uMargin=margin*(Math.abs(vx)+Math.abs(vz));
    const vMargin=margin*(Math.abs(ux)+Math.abs(uz));
    const wMargin=margin*(Math.abs(vx-ux)+Math.abs(vz-uz));
    for(let iz=minZ;iz<=maxZ;iz++){
      const dz=bounds.minZ+(iz+.5)*cell-a.z;
      let u=(x0*vz-dz*vx)/det,v=(dz*ux-x0*uz)/det;
      const row=iz*width;
      for(let ix=minX;ix<=maxX;ix++,u+=cell*vz/det,v-=cell*uz/det){
        if(u < -uMargin || v < -vMargin || u+v > 1+wMargin)continue;
        const height=Math.ceil(scale*Math.min(top,a.y+u*dyU+v*dyV));
        if(height>heights[row+ix])heights[row+ix]=height;
      }
    }
  }

  function build() {
    heights=new Int16Array(width*depth);
    heights.fill(-32768);
    const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
    const matrix=new T.Matrix4(),identity=new T.Matrix4();
    function stampMesh(mesh,transform) {
      const pos=mesh.geometry.attributes.position,ids=mesh.geometry.index?.array;
      const n=ids?.length??pos.count,local=transform.equals(identity);
      for(let i=0;i<n;i+=3){
        a.fromBufferAttribute(pos,ids?ids[i]:i);
        b.fromBufferAttribute(pos,ids?ids[i+1]:i+1);
        c.fromBufferAttribute(pos,ids?ids[i+2]:i+2);
        if(!local){a.applyMatrix4(transform);b.applyMatrix4(transform);c.applyMatrix4(transform);}
        stamp(a,b,c);
      }
    }
    scene.updateMatrixWorld(true);
    scene.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const n=mesh.name;
      if(mesh.isInstancedMesh){
        if(mesh.geometry.type!=='BoxGeometry' ||
           !(n==='Neyland field equipment and structures'||n.startsWith('Neyland grounds ·')))return;
        for(let i=0;i<mesh.count;i++){
          mesh.getMatrixAt(i,matrix);
          stampMesh(mesh,matrix.premultiply(mesh.matrixWorld));
        }
      }else if(/^Campus (structure|roof-aerial|.*[Rr]oof|solid|concrete|asphalt|pavers|road|aggregate|event-turf|lawn)$/.test(n) ||
               /^(Ayres Hall |Neyland · |Neyland grandstands|Shields–Watkins Field)/.test(n) ||
               /^HPER (masonry|roof|structure|walkway)$/.test(n) ||
               n==='Campus water'||n==='Tennessee River'||n==='Third Creek'||mesh.parent?.name==='Henley Street Bridge'){
        stampMesh(mesh,mesh.matrixWorld);
      }
    });
  }
  return function flightFloor(x,z) {
    if(!heights)build();
    const floor=groundHeight(x,z);
    const ix=Math.floor((x-bounds.minX)/cell),iz=Math.floor((z-bounds.minZ)/cell);
    if(ix<0||ix>=width||iz<0||iz>=depth)return floor;
    return Math.max(floor,heights[iz*width+ix]/scale);
  };
}

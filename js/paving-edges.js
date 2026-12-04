import { mapBounds } from './aerial.js';
import { triangleIndex } from './campus-hardscape.js';

// Extend each existing ground tile so the shoulders share its material, camera
// collision, culling and draw call. Keep the terrain grid first in the buffers.
function extendTile(THREE,geometry,patch) {
  for(const [name,values] of [['position',patch.positions],['uv',patch.uv]]) {
    const original=geometry.getAttribute(name),extended=new Float32Array(original.array.length+values.length);
    extended.set(original.array);
    extended.set(values,original.array.length);
    geometry.setAttribute(name,new THREE.BufferAttribute(extended,original.itemSize));
  }
  const old=geometry.index.array,total=geometry.getAttribute('position').count;
  const indices=total>65535?new Uint32Array(old.length+patch.indices.length):new Uint16Array(old.length+patch.indices.length);
  indices.set(old);indices.set(patch.indices,old.length);
  geometry.setIndex(new THREE.BufferAttribute(indices,1));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
}

// Record the actual edges as paving is drawn. The terrain triangles they meet
// are built later, after the road bed and stair cuts have been applied.
export function createPavingEdges() {
  const edges=[];
  const floor=triangleIndex(6);
  function add(a,b,ax,az,bx=ax,bz=az) {
    edges.push(...a,ax,az,...b,bx,bz);
  }
  function finish(THREE,terrain,paved) {
    const {minX,minZ,maxX,maxZ}=mapBounds;
    const patches=new Map(),ends=new Map();
    const ground=terrain.height;
    function append(tile,vertices){
      let patch=patches.get(tile);
      if(!patch){
        patch={positions:[],uv:[],indices:[]};
        patches.set(tile,patch);
      }
      const first=tile.getAttribute('position').count+patch.positions.length/3;
      for(const [vx,vy,vz] of vertices){
        patch.positions.push(vx,vy,vz);
        patch.uv.push((vx-minX)/(maxX-minX),(maxZ-vz)/(maxZ-minZ));
      }
      for(let j=1;j+1<vertices.length;j++){
        patch.indices.push(first,first+j,first+j+1);
        floor.add(vertices[0],vertices[j],vertices[j+1]);
      }
    }
    function rememberEnd(section,other,tile){
      if(section.gap<.24)return;
      const [x,y,z]=section.top,key=[x,y,z,...section.toe].map(n=>Math.round(n*100)).join(',');
      if(ends.has(key)){ends.delete(key);return;}
      ends.set(key,{section,tile,dx:x-other.top[0],dz:z-other.top[2]});
    }
    function verge(x,y,z,nx,nz) {
      const bed=ground(x,z);
      const gap=y-bed;
      // Keep real drops, retaining walls and bridge abutments open.
      if(!Number.isFinite(gap)||gap>1.08||gap<-.14)return;
      const reach=Math.min(1.8,Math.max(.34,2.3*gap));
      const ox=x+nx*reach,oz=z+nz*reach,oy=ground(ox,oz);
      if(!Number.isFinite(oy)||Math.abs(y-oy)>1.65)return;
      return {gap,top:[x,y-.012,z],toe:[ox,oy-.018,oz]};
    }
    for(let i=0;i<edges.length;i+=10) {
      const ax=edges[i],ay=edges[i+1],az=edges[i+2],anx=edges[i+3],anz=edges[i+4];
      const bx=edges[i+5],by=edges[i+6],bz=edges[i+7],bnx=edges[i+8],bnz=edges[i+9];
      let a=verge(ax,ay,az,anx,anz),b=verge(bx,by,bz,bnx,bnz);
      if(!a&&!b)continue;
      if(!a||!b){
        // A short strip can start on normal soil and finish over a real
        // drop. Keep its connected portion up to the grade boundary.
        let inside=a?0:1,outside=a?1:0,tip=a??b;
        for(let j=0;j<5;j++){
          const t=(inside+outside)/2;
          const section=verge(ax+(bx-ax)*t,ay+(by-ay)*t,az+(bz-az)*t,anx+(bnx-anx)*t,anz+(bnz-anz)*t);
          if(section){inside=t;tip=section;}else outside=t;
        }
        if(Math.abs(inside-(a?0:1))<.01)continue;
        if(a)b=tip;else a=tip;
      }
      if(Math.max(a.gap,b.gap)<.09)continue;
      // A path can join or cross another without sharing its survey vertices.
      // Only build a shoulder where the land is exposed on the outside.
      const x=(a.top[0]+b.top[0])/2,z=(a.top[2]+b.top[2])/2,nx=(anx+bnx)/2,nz=(anz+bnz)/2;
      const adjacent=paved(x+.09*nx,z+.09*nz);
      if(adjacent!==undefined && adjacent>(a.top[1]+b.top[1])/2-.15)continue;
      const vertices=[a.top,b.top,b.toe,a.toe];
      if((bx-ax)*nz-(bz-az)*nx>0)vertices.reverse();
      const tile=terrain.tileAt(x,z);
      if(!tile)continue;
      append(tile,vertices);
      rememberEnd(a,b,tile);
      rememberEnd(b,a,tile);
    }
    // At a corner or where a strip stops, its exposed triangular end used
    // to hang in the air. Return this end to the terrain around the corner.
    for(const {section:{top,toe},dx,dz,tile} of ends.values()){
      const [x,,z]=top,rx=toe[0]-x,rz=toe[2]-z,turn=rx*dz-rz*dx>0?1:-1;
      const vertices=[top,toe];
      for(let k=1;k<=3;k++){
        const angle=turn*k*Math.PI/3,cs=Math.cos(angle),sn=Math.sin(angle);
        const px=x+rx*cs-rz*sn,pz=z+rx*sn+rz*cs;
        vertices.push([px,ground(px,pz)-.018,pz]);
      }
      if(vertices.some(p=>!Number.isFinite(p[1])))continue;
      if(turn>0)vertices.splice(1,vertices.length-1,...vertices.slice(1).reverse());
      append(tile,vertices);
    }
    edges.length=0;
    for(const [tile,patch] of patches)extendTile(THREE,tile,patch);
    for(const tile of terrain.tiles)tile.computeVertexNormals();
  }
  return {add,finish,height:floor.height};
}

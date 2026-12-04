// Small outdoor obstacles share the coordinates and vertical extent of the mesh
// that placed them. An elevated walkway can cross above the same fence or pier.
import {SpatialGrid, boundsOf, inRing} from './campus-surfaces.js';

export function walkObstacles(){
  const grid=new SpatialGrid(8);
  function record(ring,touches,lo,hi){
    const b=boundsOf(ring);
    grid.add({touches,lo,hi},b.minX-.5,b.minZ-.5,b.maxX+.5,b.maxZ+.5);
  }
  function fence(a,b,lo,hi,pad=.18){
    const dx=b[0]-a[0],dz=b[1]-a[1],len2=dx*dx+dz*dz;
    record([a,b],(x,z)=>{
      const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(len2||1)));
      return (x-a[0]-dx*t)**2+(z-a[1]-dz*t)**2<pad*pad;
    },lo,hi);
  }
  function solid(ring,lo,hi){record(ring,(x,z)=>inRing(x,z,ring),lo,hi);}
  function blocked(x,z,y){
    return grid.get(x,z).some(o=>(!Number.isFinite(y)||y+1.74>o.lo && y<o.hi-.12)&&o.touches(x,z));
  }
  return {fence,solid,blocked};
}

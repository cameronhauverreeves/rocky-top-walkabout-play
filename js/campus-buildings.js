import { renderPedBusiness, pedBusinessMaterials } from './ped-business.js';
import { renderPedUpper } from './ped-upper.js';
import { renderPedGeography } from './ped-geography.js';
import { renderHillEnclosure, pedWalkMaterials } from './ped-walk.js';
import { libraryUnionMaterials, renderLibraryUnion } from './library-union.js';
import { exteriorMaterials,makeExteriorSigns } from './exterior-materials.js';
import { drawBuilding,createBuildingAccess } from './district-shells.js';
import { student } from './campus-profiles.js';
import { mapBounds } from './aerial.js';

export function orientedFrame(ring, preferred) {
  let best, area=Infinity;
  const axes=preferred?[preferred]:ring.map((p,i)=>{
    const q=ring[(i+1)%ring.length];return [q[0]-p[0],q[1]-p[1]];
  });
  for(const axis of axes) {
    const len=Math.hypot(...axis);
    if(len<0.1)continue;
    let ux=axis[0]/len,uz=axis[1]/len;
    let u=ring.map(p=>p[0]*ux+p[1]*uz),v=ring.map(p=>-p[0]*uz+p[1]*ux);
    let amin=Math.min(...u),amax=Math.max(...u),bmin=Math.min(...v),bmax=Math.max(...v);
    const w=amax-amin,d=bmax-bmin;
    if(w*d>=area)continue;
    area=w*d;
    const x=ux*(amin+amax)/2-uz*(bmin+bmax)/2,z=uz*(amin+amax)/2+ux*(bmin+bmax)/2;
    if(d>w&&!preferred){best={x,z,ux:-uz,uz:ux,w:d,d:w};}
    else best={x,z,ux,uz,w,d};
  }
  return best;
}

export function renderBuildings(THREE,buildings,groundHeight,batch,skip) {
  const steps=campusBuildingSteps(THREE,buildings,groundHeight,batch,skip);
  let step=steps.next();
  while(!step.done)step=steps.next();
  return step.value;
}

export function* campusBuildingSteps(THREE,buildings,groundHeight,batch,skip) {
  const access=createBuildingAccess(),signs=makeExteriorSigns(THREE,batch);
  const roofParking=[];
  const styles={...libraryUnionMaterials(THREE),...pedBusinessMaterials(THREE),...pedWalkMaterials(THREE),
    ...exteriorMaterials(THREE),...student.studentMaterials(THREE),...signs.materials};
  function lid(ring,holes,y,color,aerial=false) {
    const rings=[ring,...(holes||[])],flat=rings.flat();
    const contours=rings.map(points=>points.map(p=>new THREE.Vector2(...p)));
    const faces=THREE.ShapeUtils.triangulateShape(contours[0],contours.slice(1));
    const {minX,minZ,maxX,maxZ}=mapBounds;
    for(const [a,b,c] of faces){
      const points=[flat[a],flat[c],flat[b]],coords=points.map(([x,z])=>[x,y,z]);
      if(aerial){
        const uv=points.map(([x,z])=>[(x-minX)/(maxX-minX),(maxZ-z)/(maxZ-minZ)]);
        batch.tri('roof-aerial',...coords,'#fbf6ed',uv);
      }else batch.tri('roofs',...coords,color);
    }
  }
  const aerialRoof=(ring,holes,y,color)=>lid(ring,holes,y,color,true);
  const blockSize=Math.max(1,Math.ceil(buildings.length/6));
  for(const [index,b] of buildings.entries()){
    if(index && index%blockSize===0)yield [52+index/blockSize, 'Raising the campus buildings'];
    if(skip.has(b.id)||b.ring.length<3)continue;
    const bottom=Math.min(...b.ring.map(p=>groundHeight(...p)))-.5;
    if(renderLibraryUnion(THREE,batch,b,bottom,aerialRoof)||
       renderPedBusiness(THREE,batch,b,bottom)||renderPedUpper(THREE,batch,b,bottom)||
       renderPedGeography(THREE,batch,b,bottom,aerialRoof)||renderHillEnclosure(batch,b,bottom))continue;
    const model={tri:batch.tri,quad:batch.quad,finishWalls:[]};
    drawBuilding(THREE,model,b,groundHeight,orientedFrame,lid,access,signs.add,roofParking);
    for(const finish of model.finishWalls)finish();
  }
  return {styles,access,roofParking};
}

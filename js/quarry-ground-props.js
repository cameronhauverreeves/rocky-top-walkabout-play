import {canopyMaterial,crownGeometry} from './foliage.js';
import {SpatialGrid} from './campus-surfaces.js';

// Repeated small details share GPU buffers, including all the rails and chair slats.
export function quarryProps(T,scene) {
  const geometry={box:new T.BoxGeometry(),round:new T.CylinderGeometry(.5,.5,1,12),
    rock:new T.IcosahedronGeometry(.5,0),shade:new T.ConeGeometry(.5,1,8),
    crown:crownGeometry(T,false),shrub:new T.IcosahedronGeometry(.5,1)};
  const groups=new Map(), dummy=new T.Object3D(), color=new T.Color();
  const items=new SpatialGrid(8);
  function prop(kind,x,y,z,width,height,depth,ink,angle=0,tilt=0,roll=0){
    dummy.position.set(x,y,z); dummy.scale.set(width,height,depth); dummy.rotation.set(tilt,angle,roll,'YXZ');dummy.updateMatrix();
    save(kind,dummy.matrix,ink);
  }
  function save(kind,matrix,ink){
    // From the pool deck only a few of the hillsides are visible. Keep their
    // foliage separate so a street-level camera can skip whole groves.
    const e=matrix.elements,tile=kind==='crown'?80:100;
    const key=kind+':'+Math.floor(e[12]/tile)+':'+Math.floor(e[14]/tile);
    let group=groups.get(key);
    if(!group){group={kind,list:[]};groups.set(key,group);}
    group.list.push([matrix.clone(),ink]);
  }
  const unit=new T.Vector3(0,1,0), axis=new T.Vector3();
  function bar(a,b,w,ink,round=false){
    axis.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);const length=axis.length();if(!length)return;
    dummy.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
    dummy.scale.set(w,length,w);dummy.quaternion.setFromUnitVectors(unit,axis.normalize());dummy.updateMatrix();
    save(round?'round':'box',dummy.matrix,ink);
  }
  function obstacle(x,z,radius,top){
    items.add({top,contains:(px,pz)=>(px-x)**2+(pz-z)**2<radius*radius},x-radius,z-radius,x+radius,z+radius);
  }
  function boxObstacle(x,z,width,depth,angle,top){
    const c=Math.cos(angle),s=Math.sin(angle),w=width*.5,d=depth*.5;
    const ex=Math.abs(c)*w+Math.abs(s)*d,ez=Math.abs(s)*w+Math.abs(c)*d;
    const contains=(px,pz)=>Math.abs((px-x)*c-(pz-z)*s)<=w && Math.abs((px-x)*s+(pz-z)*c)<=d;
    items.add({top,contains},x-ex,z-ez,x+ex,z+ez);
  }
  function fenceObstacle(a,b,width){
    const dx=b[0]-a[0],dz=b[2]-a[2];
    boxObstacle((a[0]+b[0])/2,(a[2]+b[2])/2,width,Math.hypot(dx,dz)+.08,Math.atan2(dx,dz),Math.max(a[1],b[1]));
  }
  function blocked(x,z,y=-Infinity){return items.get(x,z).some(p=>y<p.top && p.contains(x,z));}
  function top(x,z){let y=-Infinity;for(const p of items.get(x,z))if(p.contains(x,z))y=Math.max(y,p.top);return y;}
  function finish(){
    const ordinary=new T.MeshLambertMaterial(),leaves=canopyMaterial(T);
    for(const {kind,list} of groups.values()){
      const mat=kind==='crown'?leaves:ordinary;
      const mesh=new T.InstancedMesh(geometry[kind],mat,list.length);
      list.forEach(([m,ink],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,color.set(ink));});
      mesh.name='Quarry Trail '+kind+' details';mesh.castShadow=kind!=='shrub';mesh.receiveShadow=true;mesh.computeBoundingSphere();scene.add(mesh);
    }
  }
  return {prop,bar,obstacle,boxObstacle,fenceObstacle,blocked,top,finish};
}

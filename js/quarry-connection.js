// The campus and property surveys share a vertical datum but use separate local origins.
import {quarryRouteLegs} from './quarry-route-data.js';
import {henleyWalkY,henleyDeckY} from './henley-bridge.js';
import {SpatialGrid,boundsOf,inPolygon,inRing} from './campus-surfaces.js';
import {skyline,riverReach} from './knoxville-survey.js';

const meters=6378137*Math.PI/180;
const cosLat=lat=>Math.cos(lat*Math.PI/180);
const qx=(-83.931825+83.930)*meters*cosLat(35.954), qz=(35.954-35.9323733)*meters;
const scale=cosLat(35.954)/cosLat(35.9323733);
export const onCampusMap=([x,z])=>[qx+x*scale,qz+z];
export const onQuarryMap=([x,z])=>[(x-qx)/scale,z-qz];
export const regionalBounds={minX:-1050,minZ:-650,maxX:1510,maxZ:2750};
const footprint=(x,z,b)=>x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ;

// The overlapping collars let the player turn around at the boundary without bouncing between scenes.
export function crossesDistrict(quarry,x,z){
  if(!quarry)[x,z]=onQuarryMap([x,z]);
  return quarry ? x < -450 || x > 420 || z < -405 || z > 271 :
    x > -427 && x < 397 && z > -382 && z < 248;
}
export const trailPoints=[],trailSections=[];
let length=0;
for(const [name,points] of quarryRouteLegs){
  for(const p of points){
    const last=trailPoints.at(-1);
    if(last){
      const dx=p[0]-last[0],dz=p[1]-last[1],len=Math.hypot(dx,dz);
      if(len<.1)continue;
      trailSections.push({a:last,dx,dz,len,name,start:length});length+=len;
    }
    trailPoints.push(p);
  }
}
export const trailLength=length;
export const quarryLocalTrail=trailPoints.map(onQuarryMap);
export function trailPosition(x,z){
  let distance=Infinity,at=0,name='';
  for(const s of trailSections){
    const dx=x-s.a[0],dz=z-s.a[1],t=Math.max(0,Math.min(1,(dx*s.dx+dz*s.dz)/(s.len*s.len)));
    const d=(dx-t*s.dx)**2+(dz-t*s.dz)**2;
    if(d<distance){distance=d;at=s.start+t*s.len;name=s.name;}
  }
  return {distance:Math.sqrt(distance),at,name};
}

export function travelSign(T,scene,x,y,z,yaw,label,sub){
  const c=document.createElement('canvas');c.width=512;c.height=158;
  const ctx=c.getContext('2d');ctx.fillStyle='#234640';ctx.fillRect(0,0,512,158);
  ctx.fillStyle='#e78c40';ctx.fillRect(0,0,512,10);ctx.fillStyle='#fff2cf';
  ctx.font='bold 58px sans-serif';ctx.fillText(label,18,78);
  ctx.font='33px sans-serif';ctx.fillText(sub,20,132,475);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
  const group=new T.Group();group.position.set(x,y,z);group.rotation.y=yaw;scene.add(group);
  const pole=new T.Mesh(new T.BoxGeometry(.10,2.28,.10),new T.MeshLambertMaterial({color:0x493d31}));
  pole.position.y=1.14;group.add(pole);
  const plate=new T.Mesh(new T.BoxGeometry(2.3,.71,.075),new T.MeshLambertMaterial({color:0x25463e}));
  plate.position.y=2.14;group.add(plate);
  const face=new T.Mesh(new T.PlaneGeometry(2.25,.69),new T.MeshBasicMaterial({map}));
  face.position.set(0,2.14,.04);group.add(face);group.name=label+' trail sign';
}

// Lay the road and its shoulders over the same terrain triangles used for walking.
export function extendCampusTravel(T,scene,world){
  const original=world.bounds,within=(x,z)=>footprint(x,z,original);
  const terrain=(x,z)=>within(x,z)?world.surfaceHeight(x,z):world.regionalHeight(x,z);
  const positions=[],colors=[],contact=new SpatialGrid(20),houses=new SpatialGrid(60);
  for(const [,height,ring] of skyline){
    const b=boundsOf(ring);if(!footprint(b.minX,b.minZ,regionalBounds))continue;
    houses.add({ring,top:world.regionalHeight((b.minX+b.maxX)/2,(b.minZ+b.maxZ)/2)+height},b.minX,b.minZ,b.maxX,b.maxZ);
  }
  function triangle(a,b,c,col){
    const dx=b[0]-a[0],dz=b[2]-a[2],ex=c[0]-a[0],ez=c[2]-a[2],det=dx*ez-ex*dz;
    if(Math.abs(det)<1e-7)return;
    const points=det<0?[a,b,c]:[a,c,b];for(const p of points){positions.push(...p);colors.push(col.r,col.g,col.b);}
    contact.add({a,dx,dz,ex,ez,det,by:b[1]-a[1],cy:c[1]-a[1]},Math.min(a[0],b[0],c[0]),Math.min(a[2],b[2],c[2]),Math.max(a[0],b[0],c[0]),Math.max(a[2],b[2],c[2]));
  }
  const lanes=[new T.Color('#a7a495'),new T.Color('#5e6362'),new T.Color('#adab9d')];
  const approach=trailSections.find(s=>s.name!=='Henley Bridge');
  const paved=[];
  for(const s of trailSections){
    if(s.name==='Henley Bridge')continue;
    const steps=Math.ceil(s.len/3);
    for(let k=0;k<steps;k++)paved.push([s.a[0]+s.dx*k/steps,s.a[1]+s.dz*k/steps,s.start+s.len*k/steps,s.name]);
  }
  paved.push([...trailPoints.at(-1),length,'Cherokee Trail']);
  // The riverwalk starts just beyond the slanted south abutment. Tuck the
  // whole first row under the sidewalk so neither the mesh nor contact has a gap.
  paved[0][0]-=.45*approach.dx/approach.len;
  paved[0][1]-=.45*approach.dz/approach.len;
  let last;
  for(let i=0;i<paved.length;i++){
    const [x,z,at,name]=paved[i],a=paved[Math.max(0,i-1)],b=paved[Math.min(i+1,paved.length-1)];
    const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1,width=name==='Henley riverfront walk'?1.65:4.25;
    const blend=Math.min(1,Math.max(0,(at-approach.start)/35));
    const row=[-width,-width+.65,width-.65,width].map(t=>{
      const px=x-t*dz/len,pz=z+t*dx/len;
      return [px,(1-blend)*henleyDeckY(x,z,true)+blend*(terrain(px,pz)+.28),pz];
    });
    if(last)for(let j=0;j<3;j++){triangle(last[j],row[j],last[j+1],lanes[j]);triangle(last[j+1],row[j],row[j+1],lanes[j]);}
    last=row;
  }
  const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(positions,3));geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.computeVertexNormals();
  const road=new T.Mesh(geom,new T.MeshLambertMaterial({vertexColors:true}));road.name='South Knoxville route';road.userData.cameraFloor=true;road.receiveShadow=true;scene.add(road);
  function roadY(x,z){
    for(const t of contact.get(x,z)){
      const dx=x-t.a[0],dz=z-t.a[2],u=(dx*t.ez-dz*t.ex)/t.det,v=(dz*t.dx-dx*t.dz)/t.det;
      if(u>=-.00001&&v>=-.00001&&u+v<=1.00001)return t.a[1]+u*t.by+v*t.cy;
    }
  }
  function outsideFloor(x,z){return henleyWalkY(x,z)??world.regionalHeight(x,z);}
  function house(x,z){return houses.get(x,z).find(h=>inRing(x,z,h.ring));}
  const river=riverReach.map(p=>({p,b:boundsOf(p.ring)}));
  const ground=(x,z,y)=>roadY(x,z)??(within(x,z)?world.surfaceHeight(x,z,y):outsideFloor(x,z));
  if(typeof document!=='undefined'){
    const first=trailSections[0];
    travelSign(T,scene,first.a[0]+1,henleyDeckY(...first.a,true),first.a[1]-1,Math.atan2(-first.dx,-first.dz),'Quarry Trail','3.7 km via Henley Bridge');
    for(let i=1;i<trailSections.length;i++){
      const s=trailSections[i],prev=trailSections[i-1];
      if(prev.name===s.name||s.name==='Rocky Shore Lane'||prev.name==='Henley Bridge')continue;
      for(const returning of [false,true]){
        const incoming=returning?s:prev,dir=returning?-1:1;
        const fx=incoming.dx/incoming.len*dir,fz=incoming.dz/incoming.len*dir;
        const x=s.a[0]-fx*5-fz*5.8,z=s.a[1]-fz*5+fx*5.8;
        const exit=returning?prev:s;
        const turn=dir*(fx*exit.dz-fz*exit.dx)/exit.len;
        const arrow=turn>.24?'Right':turn<-.24?'Left':'Ahead';
        travelSign(T,scene,x,terrain(x,z),z,Math.atan2(-fx,-fz),returning?'UT campus':'Quarry Trail',arrow+' · '+exit.name.replace(' Avenue',' Ave'));
      }
    }
  }
  return {...world,bounds:regionalBounds,
    surfaceHeight:ground, groundHeight:(x,z)=>within(x,z)?world.groundHeight(x,z):outsideFloor(x,z),
    canStand(x,z,y){
      if(!footprint(x,z,regionalBounds))return false;
      if(roadY(x,z)!==undefined)return true;
      if(within(x,z))return world.canStand(x,z,y);
      return henleyWalkY(x,z,y)!==undefined||(!house(x,z)&&!river.some(({b,p})=>footprint(x,z,b)&&inPolygon(x,z,p)));
    },
    flightFloor(x,z){
      const base=within(x,z)?world.flightFloor(x,z):Math.max(outsideFloor(x,z),house(x,z)?.top??-Infinity);
      return Math.max(base,roadY(x,z)??-Infinity);
    },
    dropSupport(x,z,y){
      const pavement=roadY(x,z);
      if(pavement!==undefined&&pavement<=y+.001)return pavement;
      if(within(x,z))return world.dropSupport(x,z,y);
      const ground=outsideFloor(x,z);return ground<=y+.001?ground:undefined;
    },
    bikeSurface(x,z,y){return roadY(x,z)!==undefined||henleyWalkY(x,z,y)!==undefined?'paved':within(x,z)?world.bikeSurface(x,z,y):'grass';},
  };
}

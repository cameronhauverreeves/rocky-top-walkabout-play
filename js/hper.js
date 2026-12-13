import {masonryTile} from './printed-surfaces.js';

export const hperId='w155024560';
const ox=-246.21,oz=257.28;
const ux=-25.68/Math.hypot(25.68,22.31),uz=22.31/Math.hypot(25.68,22.31);
const floorY=43.18; // Just above the highest surveyed point within the covered passage.
const gym={left:-35,right:0,back:-24.31,front:28.99};
const piers=[8.5,17,25.5], edges=[.64,17.73], halfPier=.67;
const seats=[7,25], benchV=37.3, bollardV=38.5;
const bollards=[4.2,10.9,18.4,30.3];
export const hperAngle=Math.atan2(-uz,ux);
export const hperPoint=(u,v)=>[ox+ux*u-uz*v,oz+uz*u+ux*v];
export const hperLocal=(x,z)=>[(x-ox)*ux+(z-oz)*uz,-(x-ox)*uz+(z-oz)*ux];
const near=(x,z)=>x>=-324&&x<=-179&&z>=188&&z<=319;
const rect=(u,v,x0,x1,z0,z1)=>u>=x0&&u<=x1&&v>=z0&&v<=z1;
const doorMin=7.15,doorMax=10.85;

export function addHperExterior(T,scene,groundHeight,grade=groundHeight,sidewalkY=()=>undefined){
  const group=new T.Group();
  group.name='HPER exterior and covered walk';
  group.rotation.y=hperAngle;group.position.set(ox,floorY,oz);
  scene.add(group);
  const masonry=masonryTile(T,{columns:10,rows:15,palette:['#f5e5d8','#f3e1cd','#eadacf','#f7e5d4','#edddcd'],
    joint:'#b3aaa0',edge:'#f8ecdf',seed:379});
  const layers=new Map(),inks=new Map();
  function face(kind,p,color){
    if(!layers.has(kind))layers.set(kind,{p:[],index:[],uv:[],colors:[]});
    const layer=layers.get(kind),start=layer.p.length/3;
    if(!inks.has(color))inks.set(color,new T.Color(color));
    const ink=inks.get(color);
    const [a,b,c]=p,ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],bx=c[0]-a[0],by=c[1]-a[1],bz=c[2]-a[2];
    const nx=Math.abs(ay*bz-az*by),ny=Math.abs(az*bx-ax*bz),nz=Math.abs(ax*by-ay*bx);
    for(const [x,y,z] of p){
      layer.p.push(x,y,z);layer.colors.push(ink.r,ink.g,ink.b);
      layer.uv.push((nx>nz&&nx>ny?z:x)/2.75,(ny>nx&&ny>nz?z:y)/1.54);
    }
    layer.index.push(start,start+1,start+2);
    if(p.length===4)layer.index.push(start,start+2,start+3);
  }
  function box(kind,x0,x1,z0,z1,y0,y1,tint){
    const a=[x0,y0,z0],b=[x1,y0,z0],c=[x1,y0,z1],d=[x0,y0,z1];
    const e=[x0,y1,z0],f=[x1,y1,z0],g=[x1,y1,z1],h=[x0,y1,z1];
    face(kind,[a,b,c,d],tint);face(kind,[e,h,g,f],tint);
    face(kind,[a,e,f,b],tint);face(kind,[d,c,g,h],tint);
    face(kind,[a,d,h,e],tint);face(kind,[b,f,g,c],tint);
  }
  const brick='#ab735a',brickDark='#945c47',lintel='#b47d60',cutStone='#c0b5a3';
  const iron='#334044',glass='#435e64',roof='#898d86',coping='#cac3b0',inside='#dad1b6';
  const shell=(x0,x1,z0,z1,y0,y1,color=brick)=>box('masonry',x0,x1,z0,z1,y0,y1,color);
  const metal=(x0,x1,z0,z1,y0,y1,color)=>box('structure',x0,x1,z0,z1,y0,y1,color);
  const detail=(x0,x1,z0,z1,y0,y1,color)=>box('details',x0,x1,z0,z1,y0,y1,color);
  function lid(x0,x1,z0,z1,top){
    box('roof',x0,x1,z0,z1,top-.24,top,roof);
    const t=.21;
    for(const z of [z0,z1-t])box('roof',x0,x1,z,z+t,top,top+.22,coping);
    for(const x of [x0,x1-t])box('roof',x,x+t,z0+t,z1-t,top,top+.22,coping);
  }

  // The gym and the narrower solid wing have separate roofs. Its front wall,
  // side returns, partition and door heads enclose a real volume behind the portal.
  const {back,front,left}=gym;
  shell(left,0,front-.33,front,-1.8,12.03);
  shell(left,0,back,back+.33,-1.8,12.03);
  shell(left,left+.26,back+.33,front-.33,-1.8,11.85,inside);
  shell(-.32,0,back+.33,doorMin,-1.8,12.03);
  shell(-.32,0,doorMax,front-.33,-1.8,12.03);
  shell(-.32,0,doorMin,doorMax,3.08,12.03);
  lid(left,0,back,front,12.03);
  // The track-facing side has small high steel windows; the street wall is mostly brick.
  for(const x of [-32,-26,-20,-14,-8,-3]){
    detail(x-1.62,x+1.62,back-.13,back,7.45,9.12,cutStone);
    detail(x-1.49,x+1.49,back-.15,back-.12,7.6,8.98,glass);
    detail(x-.035,x+.035,back-.17,back-.15,7.58,9.00,iron);
  }
  for(const z of [back+.34,front-.34]){
    const innerZ=z<0?z+.023:z-.023;
    shell(left+.26,-.32,Math.min(z,innerZ),Math.max(z,innerZ),.02,11.75,inside);
    const padZ=z<0?z+.09:z-.09;
    for(let x=-33.9;x<-1.5;x+=2){
      detail(x,x+1.95,Math.min(innerZ,padZ),Math.max(innerZ,padZ),.10,1.52,'#506761');
    }
    detail(left+.3,-.34,Math.min(z,padZ),Math.max(z,padZ),2.48,2.62,'#b97741');
  }
  // Interior trusses run from wall to wall above the long sideline.
  function strut(x0,y0,x1,y1,z,width,tint){
    const len=Math.hypot(x1-x0,y1-y0),dx=(y1-y0)*width/(2*len),dy=-(x1-x0)*width/(2*len);
    face('details',[[x0-dx,y0-dy,z],[x1-dx,y1-dy,z],[x1+dx,y1+dy,z],[x0+dx,y0+dy,z]],tint);
  }
  for(let z=back+2.0;z<front;z+=6.8){
    detail(left+.23,-.24,z-.08,z+.08,10.98,11.12,'#727f78');
    detail(left+.23,-.24,z-.09,z+.09,11.66,11.83,'#8b9388');
    for(let i=0;i<14;i++)strut(left+.26+i*2.46,i%2?11.65:11.10,left+.26+(i+1)*2.46,i%2?11.10:11.65,z,.085,'#859183');
  }
  metal(left,-.01,back,front,-.25,-.045,'#a99370');
  // Lower service strip on the far side of the gym and its inset track-side loading bay.
  shell(-53.05,left,back,front,-1.9,9.33);
  shell(-58,-53.05,-19.95,25.15,-1.9,9.33);
  lid(-53.05,left,back,front,9.33);lid(-58,-53.05,-19.95,25.15,9.33);
  const smallL=34,smallR=62,smallB=-17.4,smallF=35.35;
  shell(smallL,smallR,smallB,smallF,-1.9,9.55);
  lid(smallL,smallR,smallB,smallF,9.55);
  for(const x of [38,48,57]){
    detail(x-1.07,x+1.07,smallF,smallF+.11,1.36,3.08,cutStone);
    detail(x-.94,x+.94,smallF+.11,smallF+.14,1.51,2.94,glass);
  }
  for(const z of [-12,-4,4,12,26]){
    detail(smallR,smallR+.09,z-1.27,z+1.27,2.1,3.75,cutStone);
    detail(smallR+.09,smallR+.12,z-1.12,z+1.12,2.22,3.61,glass);
  }
  // Brick piers and deep lintels frame four open bays on both sides of the canopy.
  // The eye can see clear through at ground level and the floor continues into the inner court.
  for(const v of edges){
    for(const u of piers){
      shell(u-halfPier,u+halfPier,v-.59,v+.59,-.18,4.52,brickDark);
      shell(u-.76,u+.76,v-.68,v+.68,4.25,4.65,lintel);
    }
    shell(0,34,v-.57,v+.57,4.45,8.70,brick);
    metal(0,34,v-.64,v+.64,8.70,8.82,coping);
    detail(0,34,v-.60,v+.60,4.43,4.51,brickDark);
  }
  box('roof',0,34,.32,18.05,8.35,8.68,roof);
  for(const x of [0,8.5,17,25.5,33.7]){
    metal(x-.13,x+.13,1.2,17.17,4.54,4.98,'#806f60');
  }
  // Flat soffit below the deep brick parapet as in the street photograph.
  metal(.02,33.98,.90,17.47,4.92,5.08,'#a79882');
  for(const x of [4.2,12.8,21.2,29.7])for(const v of [4.0,14.4]){
    detail(x-.49,x+.49,v-.17,v+.17,4.85,4.93,iron);
    detail(x-.43,x+.43,v-.11,v+.11,4.83,4.86,'#f0deaa');
  }

  // Both recessed doors are held open against the reveals. The full central
  // opening has no glass or other geometry between the passage and the courts.
  metal(-.43,.08,doorMin-.13,doorMin+.03,-.03,3.08,iron);
  metal(-.43,.08,doorMax-.03,doorMax+.13,-.03,3.08,iron);
  metal(-.44,.09,doorMin-.10,doorMax+.10,2.98,3.13,iron);
  metal(-.08,.08,doorMin+.03,doorMax-.03,2.52,2.98,glass);
  metal(-.09,.10,doorMin,doorMax,2.47,2.53,iron);
  for(const v of [doorMin+.10,doorMax-.10]){
    metal(-1.55,-.06,v-.046,v+.046,.04,2.43,iron);
    detail(-1.45,-.16,v-.059,v+.059,.55,2.31,glass);
    detail(-1.43,-.18,v-.075,v+.075,.89,.98,'#c5c6b6');
  }

  // The forecourt slopes gradually to existing footpaths on either side of the block.
  function pavingY(u,v){
    if(v>=0&&v<=18.4)return 0;
    const distance=v<0?-v:v-18.4,span=v<0?8:9.6;
    const [x,z]=hperPoint(u,v);
    return ((sidewalkY(x,z)??grade(x,z)+.168)-floorY)*Math.min(1,distance/span);
  }
  for(let u=0;u<34;u+=2)for(let v=-8;v<28;v+=2){
    const tile=[[u,v],[u,v+2],[u+2,v+2],[u+2,v]];
    const top=tile.map(([x,z])=>[x,pavingY(x,z)-.002,z]);
    face('walkway',top,((u+v)/2)%3===0?'#c8c0af':'#cfc6b7');
  }
  for(const u of [6,12,18,24,30]){
    for(let v=-8;v<28;v+=2){
      face('details',[[u,v],[u,v+2],[u+.035,v+2],[u+.035,v]].map(([a,b])=>[a,pavingY(a,b)+.003,b]),'#a29e92');
    }
  }
  for(const v of [-6,0,6,12,18,24,28]){
    for(let u=0;u<34;u+=2){
      face('details',[[u,v],[u,v+.035],[u+2,v+.035],[u+2,v]].map(([a,b])=>[a,pavingY(a,b)+.004,b]),'#a29e92');
    }
  }
  // Benches flank the central route from Andy Holt. Their bearing leaves the
  // path through the passage and the door approach unobstructed.
  for(const u of seats){
    const z=benchV,y=pavingY(u,z);
    for(const dx of [-1.13,1.13])detail(u+dx-.055,u+dx+.055,z-.30,z+.25,y+.02,y+.48,iron);
    for(let i=0;i<5;i++)detail(u-1.47,u+1.47,z-.34+i*.13,z-.23+i*.13,y+.46,y+.52,'#655847');
    for(let i=0;i<3;i++)detail(u-1.47,u+1.47,z-.33,z-.24,y+.67+i*.14,y+.75+i*.14,iron);
  }
  for(const u of bollards){
    const z=bollardV,y=pavingY(u,z);
    detail(u-.10,u+.10,z-.10,z+.10,y-.03,y+.97,iron);
    detail(u-.085,u+.085,z-.085,z+.085,y+.97,y+1.01,'#67706a');
  }
  // Two modest signs identify the building on the street and the entrance under the canopy.
  function wallSign(text,sub,w,h,x,y,z,rotation){
    const tile=document.createElement('canvas');tile.width=768;tile.height=160;
    const ctx=tile.getContext('2d');
    ctx.fillStyle='#253936';ctx.fillRect(0,0,768,160);ctx.fillStyle='#dd8a36';ctx.fillRect(0,0,768,9);
    ctx.fillStyle='#f3e9d1';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='bold 57px Arial';ctx.fillText(text,384,57,695);
    ctx.font='30px Arial';ctx.fillText(sub,384,119,700);
    const map=new T.CanvasTexture(tile);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const plaque=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshLambertMaterial({map,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-1}));
    plaque.name='HPER lettering';plaque.position.set(x,y,z);plaque.rotation.y=rotation;group.add(plaque);
  }
  const signU=-8.4, signV=front+1.7;
  const signBase=groundHeight(...hperPoint(signU,signV))-floorY;
  for(const side of [-1,1])detail(signU+side*1.0-.055,signU+side*1.0+.055,
    signV-.055,signV+.055,signBase-.12,signBase+1.43,iron);
  detail(signU-1.24,signU+1.24,signV-.07,signV+.07,signBase+.56,signBase+1.45,iron);
  wallSign('HPER','Physical Education & Recreation',2.44,.84,signU,signBase+1.005,signV+.073,0);
  wallSign('BADMINTON','Gym entrance',3.4,.73,.075,3.57,9,Math.PI/2);

  for(const [key,layer] of layers){
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(layer.p,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(layer.colors,3));
    geometry.setIndex(layer.index);
    if(key==='masonry')geometry.setAttribute('uv',new T.Float32BufferAttribute(layer.uv,2));
    geometry.computeVertexNormals();geometry.computeBoundingSphere();
    const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:key==='masonry'?masonry:null});
    const mesh=new T.Mesh(geometry,material);mesh.name='HPER '+key;
    mesh.castShadow=key!=='walkway';mesh.receiveShadow=true;group.add(mesh);
  }

  function canStand(x,z,feet=-Infinity){
    if(!near(x,z))return;
    const [u,v]=hperLocal(x,z),body=.22;
    if(rect(u,v,0,34,0,18.4)){
      for(const p of piers)for(const edge of edges)if(Math.abs(u-p)<halfPier+body&&Math.abs(v-edge)<.59+body)return false;
    }
    if(u>=-1.55-body&&u<=-.06+body){
      for(const leaf of [doorMin+.10,doorMax-.10])if(Math.abs(v-leaf)<.245)return false;
    }
    if(u>=-.32-body&&u<=body&&v>back-body&&v<front+body)return v>doorMin+.25&&v<doorMax-.25;
    if(rect(u,v,left+.26+body,-.32-body,back+.33+body,front-.33-body))return true;
    if(rect(u,v,-53.05-body,body,back-body,front+body)||
       rect(u,v,-58-body,-53.05, -19.95-body,25.15+body)||
       rect(u,v,smallL-body,smallR+body,smallB-body,smallF+body))return false;
    for(const p of seats)if(Math.abs(u-p)<1.65&&Math.abs(v-benchV)<.52){
      const height=v<benchV-.12?1.03:.52;
      if(feet<floorY+pavingY(p,benchV)+height)return false;
    }
    for(const p of bollards)if(Math.abs(u-p)<.29&&Math.abs(v-bollardV)<.29&&feet<floorY+pavingY(p,bollardV)+1.01)return false;
    if(Math.abs(u-signU)<1.44&&Math.abs(v-signV)<.28)return false;
    if(rect(u,v,0,34,-8,28))return true;
  }
  function surface(x,z){
    if(!near(x,z))return;
    const [u,v]=hperLocal(x,z);
    if(rect(u,v,left,0,back,front))return floorY+.018;
    if(rect(u,v,0,34,-8,28))return floorY+pavingY(u,v);
  }
  function inGym(x,z){
    if(!near(x,z))return false;
    const [u,v]=hperLocal(x,z);
    return rect(u,v,left+.26,-.32,back+.33,front-.33);
  }
  function ceiling(x,z){
    if(!near(x,z))return;
    const [u,v]=hperLocal(x,z);
    if(rect(u,v,-.43,.11,doorMin,doorMax))return floorY+2.47;
    if(rect(u,v,0,34,.08,18.3)){
      const underLintel=edges.some(edge=>Math.abs(v-edge)<=.65);
      return floorY+(underLintel?4.43:4.54);
    }
    if(rect(u,v,left,0,back,front))return floorY+10.98;
  }
  return {canStand,surface,inGym,ceiling,floorY};
}

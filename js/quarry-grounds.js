import {quarryBounds,quarryBuildings,quarryRoads,quarryLots,groundAt,quarryTreeCover} from './quarry-layout.js';
import { autumnCrowns } from './foliage.js';
import {inRing,boundsOf} from './campus-surfaces.js';
import {inkRandom} from './printed-surfaces.js';
import {quarryProps} from './quarry-ground-props.js';
import {addParkedCars} from './parked-cars.js';
import {blendQuarryTerrainEdge,neighboringRoad} from './quarry-backdrop.js';
import {quarryPools,deckRing,quarryCourt,gateApron,gateIsland,islandHeight,walks,drawQuarryAmenities,drawQuarryEntrance} from './quarry-amenities.js';

const deckY=groundAt(-18,4)+.15;
const expand=(b,p)=>({minX:b.minX-p,minZ:b.minZ-p,maxX:b.maxX+p,maxZ:b.maxZ+p});
const inBox=(x,z,b)=>x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ;
const poolBounds=expand(boundsOf(deckRing),4);
const islandBounds=boundsOf(gateIsland);
const frontApron=[[12.7,-13.6],[18.6,-16.8],[23.4,-5.6],[16.0,-2.9]];
const frontSidewalk=[[8.8,-26.7],[16,-27.5],[19,-16],[12.2,-13.4]];
const poolZones=quarryPools.map(p=>({...p,box:boundsOf(p.ring)}));
const bldgZones=quarryBuildings.map(b=>({...b,box:expand(boundsOf(b.ring),4)}));
const lotZones=quarryLots.map(b=>({...b,box:expand(boundsOf(b.ring),1)}));
function touchLine(x,z,a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));
  return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);
}
function lineDistance(x,z,points,loop=false){
  let d=Infinity;const count=points.length;
  for(let i=loop?0:1;i<count;i++)d=Math.min(d,touchLine(x,z,points[(i+count-1)%count],points[i]));
  return d;
}
const insideDeck=(x,z)=>inBox(x,z,poolBounds)&&inRing(x,z,deckRing);
const onBuilding=(x,z,pad=0)=>bldgZones.some(b=>inBox(x,z,b.box)&&(inRing(x,z,b.ring)||(pad>0&&lineDistance(x,z,b.ring,true)<pad)));
const onLot=(x,z)=>lotZones.some(b=>inBox(x,z,b.box)&&inRing(x,z,b.ring));
const onRoad=(x,z,margin=0)=>inRing(x,z,gateApron)||quarryRoads.some(r=>lineDistance(x,z,r.points)<r.width/2+margin);
const onPath=(x,z,margin=0)=>inRing(x,z,frontApron)||inRing(x,z,frontSidewalk)||walks.some(w=>lineDistance(x,z,w)<1.05+margin);
const onWater=(x,z)=>poolZones.some(p=>inBox(x,z,p.box)&&inRing(x,z,p.ring));
const inCourt=(x,z)=>x>-28&&x<-10&&z>-79&&z<-53&&inRing(x,z,quarryCourt.ring);
function entranceGrounds(approaches){
  const paths=[],beds=[];
  for(const {x,z,dx,dz,width,steps} of approaches){
    const at=(distance,side=0)=>[x+dx*distance-dz*side,z+dz*distance+dx*side];
    if(steps){
      const points=[at(-.2),at(3.4)];
      paths.push({points,width,steps,box:expand(boundsOf(points),6)});
      continue;
    }
    let end=1.6;
    for(let d=0;d<=16;d+=.4){
      const [px,pz]=at(d);
      if(onWater(px,pz)||inCourt(px,pz)||onBuilding(px,pz))break;
      if(onPath(px,pz)||onLot(px,pz)||onRoad(px,pz)||insideDeck(px,pz)){end=d;break;}
    }
    const points=[at(-2.7),at(end)];
    paths.push({points,width:Math.min(2.15,width),box:expand(boundsOf(points),5)});
    // Keep the threshold clear, with low groups set into the grass by each jamb.
    for(const side of [-1,1]){
      const points=[];
      for(const offset of [2.5,3.7,5.05]){
        const p=at(-1.28,side*offset),[px,pz]=p;
        if(onBuilding(px,pz,.36)||onLot(px,pz)||onRoad(px,pz,.85)||onPath(px,pz,.85)||insideDeck(px,pz)||inCourt(px,pz))continue;
        points.push(p);
      }
      if(points.length)beds.push(points);
    }
  }
  function onAccess(x,z,pad=0,pavedOnly=false){
    return paths.some(p=>(!pavedOnly||!p.steps)&&inBox(x,z,p.box)&&lineDistance(x,z,p.points)<p.width*.5+pad);
  }
  return {paths,beds,onAccess};
}
function grade(x,z){
  const y=groundAt(x,z);
  if(!inBox(x,z,poolBounds))return y;
  if(insideDeck(x,z))return deckY;
  const mix=Math.min(1,lineDistance(x,z,deckRing,true)/3);
  return deckY*(1-mix)+y*mix;
}

// The color plate contains only drawn vector land uses. Painted stripes, gardens, and
// parking islands stay on the same surface on which the visitor walks and rides.
function groundPlate(T,extent,entries){
  const canvas=document.createElement('canvas'),w=extent.maxX-extent.minX,h=extent.maxZ-extent.minZ;
  const px=4;canvas.width=Math.ceil(w*px);canvas.height=Math.ceil(h*px);
  const ctx=canvas.getContext('2d',{alpha:false}),random=inkRandom(729271);
  ctx.scale(px,px);ctx.translate(-extent.minX,-extent.minZ);
  ctx.fillStyle='#869253';ctx.fillRect(extent.minX,extent.minZ,w,h);
  ctx.lineCap='round';ctx.lineJoin='round';
  function path(points,close=false){
    ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);if(close)ctx.closePath();
  }
  function stroke(points,ink,width,closed=false){path(points,closed);ctx.strokeStyle=ink;ctx.lineWidth=width;ctx.stroke();}
  function fill(ring,color){path(ring,true);ctx.fillStyle=color;ctx.fill();}
  for(let z=extent.minZ;z<extent.maxZ;z+=2.6)for(let x=extent.minX;x<extent.maxX;x+=2.6){
    const v=quarryTreeCover(x,z),t=.5+.5*Math.sin(x*.026+Math.sin(z*.029))*Math.cos(z*.024);
    const green=['#839357','#889656','#929a58','#919954'][Math.min(3,Math.floor(t*4))];
    ctx.fillStyle=v>.48?'#697648':green;ctx.fillRect(x,z,2.9,2.9);
  }
  for(let i=0;i<w*h*.18;i++){
    const x=extent.minX+random()*w,z=extent.minZ+random()*h;
    ctx.fillStyle=i%2?'rgba(202,196,120,.15)':'rgba(59,84,57,.13)';ctx.fillRect(x,z,.2+random()*.7,.13+random()*.38);
  }
  for(const {ring} of bldgZones){stroke(ring,'#73694a',2.2,true);stroke(ring,'#816e54',1.25,true);}
  for(const bed of entries.beds){
    const [x,z]=bed[0];
    stroke([[x-.01,z],...bed],'#766549',1.8);
  }
  for(const {points,width,steps} of entries.paths){
    if(steps)continue;
    stroke(points,'#b6ab94',width+.18);
    stroke(points,'#d0c9b4',width);
  }
  for(const lot of quarryLots){stroke(lot.ring,'#c3bc9f',.48,true);fill(lot.ring,'#676764');}
  stroke(gateApron,'#bdb299',.34,true);fill(gateApron,'#626463');
  for(const road of quarryRoads){
    const publicRoad=road.type==='tertiary';
    stroke(road.points,publicRoad?'#bcb79f':'#a9a28c',road.width+.48);
  }
  for(const road of quarryRoads)stroke(road.points,road.type==='tertiary'?'#51575a':'#626463',road.width);
  for(const walk of walks){stroke(walk,'#c3b99a',2.42);stroke(walk,'#d1cbb5',1.94);}
  fill(frontSidewalk,'#ccc5b1');
  fill(frontApron,'#a87f6a');stroke(frontApron,'#d4c6a7',.28,true);
  ctx.save();path(frontApron,true);ctx.clip();
  ctx.translate(16,-12);ctx.rotate(-.39);
  for(let i=-31;i<=31;i++){
    const v=i*.37;
    stroke([[-11,v],[11,v]],'#bea18a',.056);
    for(let j=-16;j<16;j++){const u=(j+(i%2)*.5)*.83;stroke([[u,v],[u,v+.37]],'#bea18a',.046);}
  }
  ctx.restore();
  fill(deckRing,'#c4bba5');stroke(deckRing,'#b4aa92',.22,true);
  ctx.save();path(deckRing,true);ctx.clip();
  for(let x=-43;x<27;x+=2.3)stroke([[x-18,-35],[x+9,32]],'#ada894',.055);
  for(let z=-40;z<42;z+=2.7)stroke([[-38,z+11],[15,z-10]],'#ada894',.055);
  ctx.restore();
  fill(quarryCourt.ring,'#94846a');stroke(quarryCourt.ring,'#b6a387',.53,true);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}

function parkingLayout(){
  const lines=[],bays=[];
  for(const lot of quarryLots)for(const row of lot.rows??[]){
    for(let k=1;k<row.points.length;k++){
      const a=row.points[k-1],b=row.points[k],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      const n=Math.round(len/2.73);if(n<1)continue;
      const nx=-dz*row.side/len,nz=dx*row.side/len,angle=Math.atan2(nx,nz);
      for(let i=0;i<=n;i++){
        const x=a[0]+dx*i/n,z=a[1]+dz*i/n;
        lines.push([[x,z],[x+nx*row.depth,z+nz*row.depth]]);
        if(i<n)bays.push({x:x+dx/(n*2)+nx*row.depth/2,z:z+dz/(n*2)+nz*row.depth/2,angle,lot:lot.id,depth:row.depth});
      }
    }
  }
  return {lines,bays};
}

function terrain(T,scene,entries,outerHeight){
  const ext=expand(quarryBounds,62), texture=groundPlate(T,ext,entries);
  const material=new T.MeshLambertMaterial({map:texture});
  const fine=document.createElement('canvas');fine.width=128;fine.height=128;
  const pen=fine.getContext('2d');pen.fillStyle='#eeeeee';pen.fillRect(0,0,128,128);
  const rng=inkRandom(1367);
  for(let i=0;i<2100;i++){pen.fillStyle=i%3?'#e0e0e0':'#ffffff';pen.fillRect(rng()*128,rng()*128,1+rng()*1.7,.5+rng());}
  const grain=new T.CanvasTexture(fine);grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.anisotropy=4;
  material.onBeforeCompile=s=>{
    s.uniforms.quarryGrain={value:grain};
    s.vertexShader='varying vec2 quarryMeters;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nquarryMeters=position.xz;');
    s.fragmentShader='uniform sampler2D quarryGrain; varying vec2 quarryMeters;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=.70+.33*texture2D(quarryGrain,quarryMeters*.47).r;');
  };
  blendQuarryTerrainEdge(T,material);
  const w=ext.maxX-ext.minX,h=ext.maxZ-ext.minZ,step=2.5;
  const nx=Math.ceil(w/step),nz=Math.ceil(h/step),field=[];
  for(let j=0;j<=nz;j++){const row=new Float32Array(nx+1);for(let i=0;i<=nx;i++)row[i]=grade(ext.minX+i*step,ext.minZ+j*step);field.push(row);}
  for(let jj=0;jj<nz;jj+=24)for(let ii=0;ii<nx;ii+=24){
    const positions=[],uv=[],idx=[],rows=Math.min(24,nz-jj),cols=Math.min(24,nx-ii);
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const x=ext.minX+(ii+i)*step,z=ext.minZ+(jj+j)*step;
      positions.push(x,field[jj+j][ii+i],z);uv.push((x-ext.minX)/w,1-(z-ext.minZ)/h);
      if(i<cols&&j<rows){const a=j*(cols+1)+i,b=a+1,c=a+cols+1,d=c+1;idx.push(a,c,b,b,c,d);}
    }
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    const mesh=new T.Mesh(g,material);mesh.name='Quarry Trail terrain';mesh.userData.cameraFloor=true;mesh.receiveShadow=true;scene.add(mesh);
  }
  return function height(x,z){
    const sx=(x-ext.minX)/step,sz=(z-ext.minZ)/step,i=Math.floor(sx),j=Math.floor(sz);if(i<0||i>=nx||j<0||j>=nz)return outerHeight(x,z);
    const u=sx-i,v=sz-j,a=field[j][i],b=field[j][i+1],c=field[j+1][i],d=field[j+1][i+1];
    return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
  };
}

// Narrow paint needs sharp edges at walking height. Drape it over the same terrain
// triangles as the bikes and feet, keeping the broad ground texture inexpensive.
function addPavementMarkings(T,scene,parking,height){
  const vertices=[],colors=[],triangles=[],ink=new T.Color();
  function stripe(a,b,offset,width,tint){
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
    if(length<.05)return;
    const nx=-dz/length,nz=dx/length,steps=Math.ceil(length/.85);
    ink.set(tint);
    for(let i=0;i<=steps;i++){
      const index=vertices.length/3;
      for(const edge of [offset-width/2,offset+width/2]){
        const x=a[0]+dx*i/steps+nx*edge,z=a[1]+dz*i/steps+nz*edge;
        vertices.push(x,height(x,z)+.018,z);colors.push(ink.r,ink.g,ink.b);
      }
      if(i)triangles.push(index-2,index-1,index,index,index-1,index+1);
    }
  }
  for(const road of quarryRoads){
    if(road.type!=='tertiary')continue;
    for(let i=1;i<road.points.length;i++){
      for(const offset of [-.14,.14])stripe(road.points[i-1],road.points[i],offset,.12,'#dbb456');
    }
  }
  for(const [a,b] of parking.lines)stripe(a,b,0,.115,'#d9d7c6');
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(triangles);g.computeVertexNormals();
  const mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  mesh.name='Cherokee Trail road paint and parking stripes';mesh.receiveShadow=true;scene.add(mesh);
}

export function addQuarryGrounds(T,scene,approaches,backdrop){
  const entries=entranceGrounds(approaches);
  const parking=parkingLayout(),height=terrain(T,scene,entries,backdrop.height),props=quarryProps(T,scene),random=inkRandom(452811);
  const {prop,bar,obstacle}=props;
  const pedestrianRoutes=[{from:[10.1,-26.7],to:[-4.8,-26.7]},{from:[-26.8,-74.5],to:[-29.3,-58.2]}];
  const birdPerches=[];
  function tree(x,z,size,broad=true){
    const y=height(x,z),turn=random()*Math.PI*2,trunk=broad?.030:.022;
    birdPerches.push({x,y:y+size*.68,z});
    prop('round',x,y+size*.24,z,size*trunk,size*.48,size*trunk,'#69573e');
    const [baseInk,tipInk]=autumnCrowns[Math.floor(random()*autumnCrowns.length)];
    const color=broad ? baseInk : '#597550';
    prop('crown',x,y+size*.70,z,size*(broad?.67:.34),size*(broad?.62:.78),size*(broad?.72:.37),color,turn);
    if(broad&&size>6){
      const dx=Math.cos(turn)*size*.115,dz=Math.sin(turn)*size*.115;
      bar([x,y+size*.27,z],[x+dx,y+size*.55,z+dz],size*.023,'#6c5946',true);
      prop('crown',x+dx,y+size*.61,z+dz,size*.48,size*.43,size*.46,tipInk,turn+.84);
    }
    obstacle(x,z,Math.max(.28,size*trunk*.55),y+size*.94);
  }
  function blockedPlant(x,z){
    return onBuilding(x,z,2.3)||onLot(x,z)||onRoad(x,z,2.4)||onPath(x,z,1.6)||entries.onAccess(x,z,1.6)||insideDeck(x,z)||inCourt(x,z)||neighboringRoad(x,z,2.4);
  }
  // Crown probabilities are sampled from the orthophoto; small groups extend over the
  // visible ridge beyond the boundary so the horizon stays wooded from the lower drive.
  const {minX,minZ,maxX,maxZ}=quarryBounds;
  for(let j=minZ-48;j<maxZ+48;j+=7.5)for(let i=minX-48;i<maxX+48;i+=7.5){
    const x=i+random()*6.3,z=j+random()*6.3,inside=inBox(x,z,quarryBounds),cover=quarryTreeCover(x,z);
    const edgeDistance=Math.max(minX-x,x-maxX,minZ-z,z-maxZ);
    const outerDensity=.32-.22*Math.min(1,Math.max(0,(edgeDistance-15)/33));
    if(inside?(cover<.34||random()>.26+cover*.72):random()>outerDensity)continue;
    if(blockedPlant(x,z))continue;
    tree(x,z,(inside&&cover<.58?4.8:7.2)+random()*5.9,random()>.17);
    if(cover>.70 && random()>.52)prop('shrub',x+.55,height(x,z)+.58,z+1.2,2.5,1.45,2.1,'#6f844e');
  }
  // Narrow conifers screen the long western side of the patio in the property photographs.
  for(const [a,b,n] of [[[ -28.6,-13.4],[-24.1,-.6],7],[[-24.7,-23.4],[-23.1,-26.5],3]]){
    for(let i=0;i<n;i++){const t=i/(n-1),x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t,s=2.65+random()*.4;
      if(!entries.onAccess(x,z,.8))prop('crown',x,deckY+s/2,z,1.06,s*.98,1.27,'#516c49',random()*5);}
  }
  addPavementMarkings(T,scene,parking,height);
  drawQuarryAmenities(T,scene,props,deckY,height);
  drawQuarryEntrance(T,scene,props,height);
  populateQuarryParking(T,scene,props,parking.bays,height,entries.onAccess);
  for(const [x,z] of [[22,-25],[28,8],[-57,-37],[-57,-76],[26,-104],[31,-153],[-80,-155],[66,86],[-11,73],[-144,-194]]){
    if(onBuilding(x,z)||onRoad(x,z,.5)||entries.onAccess(x,z,.3))continue;
    const y=height(x,z),a=random()*6,dx=Math.cos(a),dz=Math.sin(a),post='#515850';
    prop('round',x,y+2.85,z,.115,5.7,.115,post);bar([x,y+5.65,z],[x+dx*.74,y+5.81,z+dz*.74],.073,post);
    prop('box',x+dx*.80,y+5.78,z+dz*.8,.63,.15,.37,'#424a47',-a);
    prop('box',x+dx*.8,y+5.69,z+dz*.8,.53,.042,.29,'#efe0aa',-a);obstacle(x,z,.22,y+5.7);
  }
  const leaves=['#678354','#7b8e55','#92965d'];
  for(const bed of entries.beds)for(const [x,z] of bed){
    if(entries.onAccess(x,z,.75))continue;
    const s=.82+random()*.35;
    prop('shrub',x,height(x,z)+s*.28,z,s*1.28,s*.67,s*.99,leaves[Math.floor(random()*leaves.length)],random()*6);
  }
  props.finish();
  function surfaceHeight(x,z){
    const onIsland=inBox(x,z,islandBounds)&&inRing(x,z,gateIsland);
    return Math.max(height(x,z)+(onIsland?islandHeight:0),backdrop.roadY(x,z)??-Infinity);
  }
  return {pedestrianRoutes,birdPerches,surfaceHeight,blocked:(x,z,y)=>onWater(x,z)||props.blocked(x,z,y),
    bikeSurface:(x,z)=>insideDeck(x,z)||onLot(x,z)||onRoad(x,z)||onPath(x,z)||entries.onAccess(x,z,0,true)||neighboringRoad(x,z)?'paved':inCourt(x,z)?'loose':'grass',
    flightFloor:(x,z)=>Math.max(surfaceHeight(x,z),props.top(x,z))};
}

function populateQuarryParking(T,scene,{prop,boxObstacle},bays,height,onAccess){
  const random=inkRandom(3081),spots=[],door=scene.userData.groceryDoor;
  let grocerySpot,nearest=Infinity;
  for(const {x,z,angle,lot,depth} of bays){
    if(random()>.52)continue;
    const compact=depth<4.7,yaw=angle+(random()>.48?Math.PI:0),sin=Math.sin(yaw),cos=Math.cos(yaw);
    const halfLength=compact?1.87:2.33;
    const fits=[-.96,0,.96].every(u=>[-halfLength,0,halfLength].every(v=>{
      const px=x+cos*u+sin*v,pz=z-sin*u+cos*v;
      return onLot(px,pz)&&!onBuilding(px,pz,.12)&&!onPath(px,pz,.12)&&!onRoad(px,pz,.03)&&!onAccess(px,pz,.18);
    }));
    if(!fits)continue;
    // Adjacent surveyed rows sometimes bend into one another at the corner.
    const overlap=spots.some(p=>{
      const dx=x-p.x,dz=z-p.z;
      if(Math.hypot(dx,dz)>5.15)return false;
      const relative=yaw-p.yaw,c=Math.abs(Math.cos(relative)),s=Math.abs(Math.sin(relative));
      return Math.abs(dx*cos-dz*sin)<1+.98*c+p.halfLength*s &&
        Math.abs(dx*sin+dz*cos)<halfLength+.98*s+p.halfLength*c &&
        Math.abs(dx*Math.cos(p.yaw)-dz*Math.sin(p.yaw))<1+.98*c+halfLength*s &&
        Math.abs(dx*Math.sin(p.yaw)+dz*Math.cos(p.yaw))<p.halfLength+.98*s+halfLength*c;
    });
    if(overlap)continue;
    const spot={x,z,yaw,compact,lot,halfLength};spots.push(spot);
    if(!door)continue;
    const dx=door.approach[0]-x,dz=door.approach[1]-z,distance=Math.hypot(dx,dz);
    if(-sin*dx-cos*dz<2.7||distance>=nearest)continue;
    nearest=distance;grocerySpot=spot;
  }
  let general=spots;
  if(grocerySpot){
    // The opening trunk in the Building 1 scene is articulated for this sedan.
    const {x,z,yaw:a}=grocerySpot,y=height(x,z),width=1.78,len=4.05,c='#69807c';
    const p=(u,v,h)=>[x+u*Math.cos(a)+v*Math.sin(a),y+h,z-u*Math.sin(a)+v*Math.cos(a)];
    prop('box',...p(0,0,.57),width,.52,len,c,a);prop('box',...p(0,-.12,.96),width*.89,.42,len*.53,'#566867',a);
    prop('box',...p(0,-.16,1.185),width*.86,.055,len*.47,c,a);
    for(const u of [-width/2,width/2])for(const v of [-len*.29,len*.29])prop('round',...p(u*.97,v,.32),.55,.18,.55,'#424541',a,0,Math.PI/2);
    for(const u of [-width*.33,width*.33])prop('box',...p(u,len*.5,.65),.33,.10,.029,'#d9d6bb',a);
    boxObstacle(x,z,width+.08,len+.08,a,y+1.24);
    const backX=-Math.sin(a),backZ=-Math.cos(a);
    const stand=[x+backX*(len/2+.6),z+backZ*(len/2+.6)];
    door.car={x,z,y,angle:a,len,width,backX,backZ,stand};
    scene.userData.parkedCars=[{kind:'car',x,z,y,yaw:a,halfWidth:width/2,halfLength:len/2,lot:grocerySpot.lot}];
    general=spots.filter(p=>p!==grocerySpot&&touchLine(p.x,p.z,stand,door.approach)>2.85);
  }
  addParkedCars(T,scene,general,height);
}

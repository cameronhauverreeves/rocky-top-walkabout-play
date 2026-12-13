import {addStadiumPassages,gate21Point,gate21Spawn,stadiumEntrySurface,stadiumEntrySideWall,stadiumEntryTerrainCeiling,stadiumPassageCeiling} from './neyland-entry.js';
import { addWestRoadBridge } from './west-road-bridges.js';
import { westDeckWays } from './west-deck-levels.js';
import { addCampusStreets, campusStreetIds, streetWalkCuts } from './campus-streets.js';
import {hperReplacesWalk} from './hper-sidewalks.js';
import {addKnoxvilleSetting} from './knoxville-setting.js';
import {isHenleyWay,henleyWalkY} from './henley-bridge.js';
import {addNeylandBowl,stadiumBowlBlocked} from './neyland-bowl.js';
import {addNeylandSurroundings,neylandRiverMaterial} from './neyland-surroundings.js';
import {addNeylandStructure,neylandRampSurface,neylandRampPassage} from './neyland-structure.js';
import {addNeylandGameDay,fieldSurface,neylandLocal} from './neyland-game-day.js';
import {addWaterfrontEdges} from './waterfront-ground.js';
import {addNeylandWorks} from './neyland-works.js';
import {addActiveCampusSites,activeSitePlantingClear,activeCampusCeiling} from './active-campus-sites.js';
import {buildings} from './campus-footprints.js';
import {districtCover} from './district-ground-cover.js';
import {quadCover,addQuadGrounds,quadWorksBlocked} from './quad-grounds.js';
import {addLotMarkings} from './lot-markings.js';
import {campusParkingSpaces} from './campus-parking-spaces.js';
import {addParkedCars} from './parked-cars.js';
import {clearCommons} from './commons-crossing.js';
import {addRailwayGround} from './railway-ground.js';
import {addHillGrounds, hillReplacesPath} from './hill-grounds.js';
import { addDistrictFields } from './district-fields.js';
import { createGroundFinish, detailGroundFinish } from './ground-finishes.js';
import { addHodgesLawnEdge } from './hodges-lawn-edge.js';
import { addHodgesMallPaving } from './lawn-coverage.js';
import { addSealPlaza, sealCenter } from './seal-plaza.js';
import { addLawnLitter } from './lawn-litter.js';
import { applyLawnMaterial } from './lawn-material.js';
import { addLawnBlades } from './lawn-blades.js';
import { applySoil } from './planting-soil.js';
import { terrainSampler } from './terrain-sampler.js';
import { createPavingEdges } from './paving-edges.js';
import { createFlightFloor } from './flight-clearance.js';
import { addHperExterior, hperId } from './hper.js';
import {drawAndyHoltCycleway} from './andy-holt-cycleway.js';
import { addHperRoads, hperReplacesRoad } from './hper-roads.js';
import { addHperBadminton } from './hper-badminton.js';
import { createRobinsonAccess } from './robinson-layout.js';
import { addRobinsonLobby } from './robinson-lobby.js';
import { createHardscape, triangleIndex } from './campus-hardscape.js';
import { addUnionLandscape, unionPlantingClear, unionTerraceFurniture } from './union-landscape.js';
import { addStadiumLandscape, stadiumPlantingClear, stadiumOwnsPath } from './stadium-landscape.js';
import { campusWays as ways } from './campus-ways.js';
import { addPedWalk, mallLamps } from './ped-walk.js';
import { hillBridge, westFlights, westLandings } from './ped-paths.js';
import { upperEntryDeck,heslerEntryContact } from './ped-upper.js';
import { pedBusinessSurfaceHeight, pedBusinessPorchIsOpen, pedBusinessBlocked } from './ped-business.js';
import { pedGeographySurface } from './ped-geography.js';
import { pavingMaterial } from './paving.js';
import { waters, points, landcover, geoMeta } from './geography.js';
import { groundHeight as survey } from './elevation.js';
import { prepareCampusPlanting, plantingCoverage, renderCampusPlanting } from './campus-planting.js';
import { canopy } from './canopy.js';
import { aerialURL, mapBounds } from './aerial.js';
import { orientedFrame, campusBuildingSteps } from './campus-buildings.js';
import { student,neighborhood,openAtGrade } from './campus-profiles.js';
import { landmarkModel } from './landmark-models.js';
import { addNeylandExterior } from './neyland-facade.js';
import { buildHodgesApproach } from './hodges-approach.js';
import { mallBricks, drawMallBricks, circleDriveClip } from './pedestrian-joins.js';
import { hodgesPorchIsOpen,underUnionGallery } from './library-union.js';
import { buildSurfaceNetwork, SpatialGrid, inPolygon, boundsOf, along } from './campus-surfaces.js';

const footprint = (name) => buildings.find(b=>b.name===name);
const ayres = footprint('Ayres Hall');
const stadium = footprint('Neyland Stadium');
const field = landcover.find(area=>area.name.includes('Watkins Field'));
const torch = points.find(p=>p.name==='Torchbearer Statue');
const stepLine=ways.find(w=>w.id==='w681634781');
const bridgeLine=ways.find(w=>w.id==='w300521400');
const loosePathMaterials=new Set(['dirt','gravel','fine_gravel','unpaved']);
function named(id,title,model,view,area) {
  return {id,title,x:model[0],z:model[1],viewX:view[0],viewZ:view[1],kicker:area};
}
const ayresFrame=orientedFrame(ayres.ring);
const fieldFrame=orientedFrame(field.ring);
const lower=stepLine.points.at(-1);
export const landmarks=[
  {...named('ayres','Ayres Hall',[ayresFrame.x,ayresFrame.z],[346.33,-444.72],'The Hill'),
    pitch:.25, inspectAt:[[369.07,-376.86]]},
  {...named('union','Student Union',[152,-270],[156.90,-385.84],'Phillip Fulmer Way'),
    lookX:117,lookZ:-367,pitch:.17,inspectAt:[[179.19,-194.86],[221.36,-414.73],[160,-300]]},
  {...named('hodges','John C. Hodges Library',[14,-117],[100.73,-117.82],'Volunteer Boulevard'),
    lookX:52,lookZ:-125.5,pitch:.25,inspectAt:[[22.32,-56.86],[68.48,-106.01]]},
  named('torch','The Torchbearer',[torch.x,torch.z],[torch.x+5,torch.z+7],'Circle Park'),
  {...named('neyland','Neyland Stadium',gate21Point(0),gate21Spawn,'Gate 21 Plaza'),
    lookX:gate21Point(18)[0],lookZ:gate21Point(18)[1],pitch:.06,inspectAt:[[304,-164.2],[334,-151],[353,-34]]},
  {...named('river','Tennessee River',[870,-302],[862.5,-308.32],'Vol Navy docks'),
    lookX:888,lookZ:-332,pitch:.03,inspectAt:[[884.79,-347.24],[598,56.26]]},
  named('hillsteps','The Hill steps',stepLine.points[6],lower,'The Hill'),
  named('pedbridge','Pedestrian bridge',bridgeLine.points[1],bridgeLine.points[0],'Student Union'),
  {...named('seal','University Seal',sealCenter,[80.35,-104.68],'Johnson–Ward Pedestrian Walkway'),
    pitch:-.30},
  {...named('tailgate','Fulmer Way tailgate',[243.57,-158.09],[239.60,-155.33],'Phillip Fulmer Way'),
    pitch:-.09},
];
// From this landing the two mature trees frame the clock above the entrance.
const stairStart=stepLine.points[5];
export const spawn={x:stairStart[0],z:stairStart[1],yaw:Math.atan2(stairStart[0]-ayresFrame.x,stairStart[1]-ayresFrame.z),pitch:0.32};

// Unit normals need much less precision than positions. WebGL expands
// signed normalized bytes back to [-1,1] in the vertex fetch on phones.
export function packNormals(THREE,geometry) {
  const values=geometry.attributes.normal.array;
  const packed=new Int8Array(values.length);
  for(let i=0;i<values.length;i++)packed[i]=Math.round(values[i]*127);
  geometry.setAttribute('normal',new THREE.BufferAttribute(packed,3,true));
}
function geometryBatch(THREE,scene,mobile) {
  const groups=new Map(),colors=new Map(),detailTiles=[];
  const raisedLawn=triangleIndex(5),treads=triangleIndex(5),eventTurf=triangleIndex(5);
  const pavingKeys=new Set(['asphalt','street-asphalt','concrete','pavers','aggregate','tactile']);
  const defaultUV=[[0,0],[1,0],[1,1],[0,1]];
  function groupFor(key,p) {
    if(key==='roofs')key='structure';
    const x=Math.floor(p[0]/150),z=Math.floor(p[2]/150),id=key+'/'+x+'/'+z;
    let g=groups.get(id);
    if(!g) {
      g={key,x,z,capacity:64,count:0,used:0,positions:new Float32Array(192),
        colors:new Uint8Array(192),indices:new Uint32Array(96),
        uv:key.startsWith('walls-')||key==='roof-aerial'||pavingKeys.has(key)?new Float32Array(128):null};
      groups.set(id,g);
    }
    return g;
  }
  function grow(buffer,length){
    const out=new buffer.constructor(length);out.set(buffer);return out;
  }
  function polygon(key,points,color,uv) {
    const isTread=key==='tread'||key==='paver-tread';
    const surface=isTread?treads:key==='lawn'?raisedLawn:key==='event-turf'?eventTurf:null;
    if(isTread)key=key==='paver-tread'?'pavers':'concrete';
    const g=groupFor(key,points[0]),start=g.count,n=points.length,size=n===4?6:3;
    if(surface){
      surface.add(points[0],points[1],points[2]);
      if(n===4)surface.add(points[0],points[2],points[3]);
    }
    if(g.count+n>g.capacity){
      g.capacity*=2;g.positions=grow(g.positions,g.capacity*3);g.colors=grow(g.colors,g.capacity*3);
      if(g.uv)g.uv=grow(g.uv,g.capacity*2);
    }
    if(g.used+size>g.indices.length)g.indices=grow(g.indices,g.indices.length*2);
    // Adjacent panes pick up the same light within a room. Use world
    // coordinates so warmed windows stay put as geometry tiles change.
    if(key==='walls-campusWindow'&&n===4){
      const p=points[0],q=points[2];
      const room=Math.imul(Math.floor((p[0]+q[0])/8),10717)^
        Math.imul(Math.floor((p[2]+q[2])/8),8831)^Math.imul(Math.floor((p[1]+q[1])/6.7),19813);
      const light=(Math.imul(room^(room>>>11),0x45d9f3b)>>>24);
      if(light<17)color=light<6?'#deae70':'#b0946e';
      else if(light<47)color='#416165';
      else if(light>224)color='#243943';
    }
    let tint=colors.get(color);
    if(!tint){
      const c=new THREE.Color(color);tint=[Math.round(c.r*255),Math.round(c.g*255),Math.round(c.b*255)];colors.set(color,tint);
    }
    for(let i=0;i<n;i++){
      g.positions.set(points[i],g.count*3);g.colors.set(tint,g.count*3);
      if(g.uv)g.uv.set(uv[i],g.count*2);
      g.count++;
    }
    g.indices[g.used++]=start;g.indices[g.used++]=start+1;g.indices[g.used++]=start+2;
    if(n===4){g.indices[g.used++]=start;g.indices[g.used++]=start+2;g.indices[g.used++]=start+3;}
  }
  function tri(key,a,b,c,color,uv=defaultUV){polygon(key,[a,b,c],color,uv);}
  function quad(key,a,b,c,d,color,uv=defaultUV){polygon(key,[a,b,c,d],color,uv);}
  function* finish(styles) {
    const ortho=new THREE.TextureLoader().load(aerialURL);
    ortho.colorSpace=THREE.SRGBColorSpace;ortho.anisotropy=6;
    const generic=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.95});
    const lineMat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-1});
    const lawn=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
    applyLawnMaterial(THREE,lawn);
    const eventTurf=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});
    applyLawnMaterial(THREE,eventTurf,null,true);
    const soil=new THREE.MeshLambertMaterial({color:0x66533f,side:THREE.DoubleSide});
    applySoil(THREE,soil);
    const paving=Object.fromEntries([...pavingKeys].map(key=>[key,pavingMaterial(THREE,key==='street-asphalt'?'asphalt':key)]));
    paving['street-asphalt'].userData.charcoalInk=true;
    const aerial=new THREE.MeshLambertMaterial({map:ortho,vertexColors:true,side:THREE.DoubleSide});
    const blockSize=Math.max(1,Math.ceil(groups.size/4));
    let completed=0;
    for(const [id,g] of groups){
      if(completed && completed%blockSize===0)yield [64+completed/blockSize, 'Finishing the brickwork'];
      const key=g.key;
      const material=key.startsWith('walls-')?styles[key.slice(6)]:key==='roof-aerial'?aerial:
        (key==='lawn'?lawn:key==='event-turf'?eventTurf:key==='mulch'?soil:paving[key])||(['road','mark','trim'].includes(key)?lineMat:generic);
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.BufferAttribute(g.positions.slice(0,g.count*3),3));
      geometry.setAttribute('color',new THREE.BufferAttribute(g.colors.slice(0,g.count*3),3,true));
      if(g.uv)geometry.setAttribute('uv',new THREE.BufferAttribute(g.uv.slice(0,g.count*2),2));
      const indices=g.indices.subarray(0,g.used);
      geometry.setIndex(new THREE.BufferAttribute(g.count<=65535?Uint16Array.from(indices):indices.slice(),1));
      geometry.computeVertexNormals();geometry.computeBoundingSphere();
      if(mobile)packNormals(THREE,geometry);
      const mesh=new THREE.Mesh(geometry,material);
      mesh.name='Campus '+(key==='street-asphalt'?'asphalt':key);mesh.receiveShadow=true;
      mesh.castShadow=key.startsWith('walls-')||key==='structure'||key==='roof-aerial'||key==='window-reveals';
      if(key==='window-reveals')detailTiles.push({mesh,x:g.x*150,z:g.z*150});
      scene.add(mesh);groups.delete(id);completed++;
    }
  }
  // At long range the panes and openings remain visible. Only the individual
  // jamb returns, sash bars and projecting sills drop below the detail threshold.
  function setDetail(x,z){
    for(const t of detailTiles){
      const dx=Math.max(t.x-x,0,x-t.x-150),dz=Math.max(t.z-z,0,z-t.z-150);
      t.mesh.visible=dx*dx+dz*dz<145*145;
    }
  }
  return {tri,quad,finish,setDetail,raisedLawn,treads,eventTurf};
}

function* addGround(THREE,scene,height,surfaces,approach,union,stadium,coverage,hardscape,hill,districtStreet) {
  const {minX,minZ,maxX,maxZ}=mapBounds;
  const finish=createGroundFinish(THREE,landcover,surfaces.paths,coverage.overrides);
  const material=new THREE.MeshLambertMaterial({map:finish.texture});
  const mask=new THREE.CanvasTexture(coverage.canvas);mask.anisotropy=4;
  applySoil(THREE,material,mask);
  applyLawnMaterial(THREE,material,mask);
  detailGroundFinish(THREE,material);
  const baseSize=5,chunk=baseSize*40;
  const sampledTerrain=terrainSampler(mapBounds,chunk);
  const tiles=[],columns=Math.ceil((maxX-minX)/chunk);
  const tileAt=(x,z)=>tiles[Math.floor((z-minZ)/chunk)*columns+Math.floor((x-minX)/chunk)];
  const stairGrid=new SpatialGrid();
  for(const path of surfaces.paths.filter(p=>p.treadY||westLandings.has(p.id))) {
    for(const seg of path.segments){
      const pad=path.width/2+baseSize;
      stairGrid.add(true,Math.min(seg.ax,seg.bx)-pad,Math.min(seg.az,seg.bz)-pad,Math.max(seg.ax,seg.bx)+pad,Math.max(seg.az,seg.bz)+pad);
    }
  }
  // Graded courts and stair landings need a finer cut than the campus-wide grid.
  // Build the same stations along shared tile edges wherever a focus crosses one.
  const [cx,cz]=approach.center;
  const regions=[[-57,-491,23,-389],[304,-441,413,-361],[cx-22,cz-22,cx+22,cz+22],[237,-349,324,-271],
    [111,-392,184,-293],[127,-312,153,-272],[128,-220,217,-129],[238,-252,299,-194],[343,-55,399,17],[326,-164,402,-124],[363,-94,428,-45]];
  function stations(start,end,axis,regions,surveyZones) {
    const coords=[];
    for(let v=start;v<end;v+=baseSize){
      coords.push(v);
      if(regions.some(r=>v>=r[axis]-baseSize&&v<r[axis+2])){
        for(let j=1;j<4;j++)if(v+j*1.25<end)coords.push(v+j*1.25);
      }else if(surveyZones.some(r=>v>=r[axis]-baseSize&&v<r[axis+2])&&v+2.5<end)coords.push(v+2.5);
    }
    coords.push(end);return coords;
  }
  for(let startZ=minZ;startZ<maxZ;startZ+=chunk){
    yield [39+Math.floor(13*(startZ-minZ)/(maxZ-minZ)), 'Shaping the Knoxville terrain'];
    for(let startX=minX;startX<maxX;startX+=chunk){
      const endX=Math.min(maxX,startX+chunk),endZ=Math.min(maxZ,startZ+chunk);
      const touchesTile=([x0,z0,x1,z1])=>endX>=x0&&startX<=x1&&endZ>=z0&&startZ<=z1;
      const zones=regions.filter(touchesTile),surveyZones=hardscape.surveyBounds.filter(touchesTile);
      const detailed=zones.length>0;
      const xs=stations(startX,endX,0,zones,surveyZones),zs=stations(startZ,endZ,1,zones,surveyZones);
      const nx=xs.length-1,nz=zs.length-1;
      const pos=[],uv=[],indices=[];
      for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
        const x=xs[i],z=zs[j];
        let y=height(x,z);
        // Match the coarse neighbor exactly at a subdivided tile boundary.
        if((detailed||surveyZones.length)&&(i===0||i===nx||j===0||j===nz)) {
          const edgeZ=i===0||i===nx, offset=edgeZ?z-startZ:x-startX;
          const remainder=offset%baseSize, t=remainder/baseSize;
          if(remainder) y=edgeZ?height(x,z-remainder)*(1-t)+height(x,z-remainder+baseSize)*t:
            height(x-remainder,z)*(1-t)+height(x-remainder+baseSize,z)*t;
        }
        const playingSurface=fieldSurface(x,z);
        if(playingSurface!==undefined)y=Math.min(y,playingSurface-.15);
        y=Math.min(y,hardscape.terrainCeiling(x,z),districtStreet.terrainCeiling(x,z),stadiumEntryTerrainCeiling(x,z));
        if(detailed)y=Math.min(y,approach.terrainCeiling(x,z),union.terrainCeiling(x,z),stadium.terrainCeiling(x,z),hill.terrainCeiling(x,z),activeCampusCeiling(x,z));
        if(stairGrid.get(x,z).length) for(const hit of surfaces.hits(x,z,3.7)) {
          const west=westFlights.has(hit.path.id)||westLandings.has(hit.path.id);
          if(west&&hit.dist>hit.path.width/2+1.6)continue;
          if(hit.path.treadY) y=Math.min(y,hit.path.treadY(hit.at)-0.22);
          else if(west&&hit.path.landingY)y=Math.min(y,hit.path.landingY(hit.at,x,z)-.20);
        }
        pos.push(x,y,z);
        uv.push((x-minX)/(maxX-minX),(maxZ-z)/(maxZ-minZ));
        if(i<nx&&j<nz){const a=j*(nx+1)+i;indices.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2);}
      }
      const g=new THREE.BufferGeometry();g.setIndex(indices);
      g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      tiles.push(g);
      sampledTerrain.add(xs,zs,g.attributes.position.array);
      const mesh=new THREE.Mesh(g,material);mesh.receiveShadow=true;mesh.name='USGS terrain';
      if(nx>=2 && nz>=2)mesh.userData.terrainGrid={nx,nz};
      scene.add(mesh);
    }
  }
  return {height:sampledTerrain.height,bikeSurface:finish.bikeSurface,tiles,tileAt};
}

function addPaths(batch,network,height,sticks,hardscape,edges) {
  const clipDrive=circleDriveClip(network);
  const sidewalks=triangleIndex(12);
  const rails=new SpatialGrid(8);
  // Each landing meets the full end edge of the next stair flight. At a bend
  // the two centerlines have different normals, which otherwise leaves a
  // triangular hole beside the middle handrail.
  const stairEnds=new Map();
  for(const flight of network.paths.filter(p=>westFlights.has(p.id))){
    for(const end of [0,-1]){
      const edge=flight.segments.at(end);
      stairEnds.set(flight.points.at(end).join(','),[-edge.uz,edge.ux]);
    }
  }
  const streets=new Set(['trunk','primary','secondary','tertiary','residential','unclassified','primary_link','secondary_link','tertiary_link','trunk_link']);
  const sign=(p,y,offset)=>[p.x+p.nx*offset,y,p.z+p.nz*offset];
  function rail(a,b,h1,h2,offset,terminal) {
    const p=sign(a,h1+0.98,offset),q=sign(b,h2+0.98,offset);
    sticks.push([p,q,.042,'#48504b']);
    sticks.push([sign(a,h1,offset),p,.044,'#595c53']);
    if(terminal)sticks.push([sign(b,h2,offset),q,.044,'#595c53']);
    const dx=q[0]-p[0],dz=q[2]-p[2],length2=dx*dx+dz*dz;
    if(length2>.0001)rails.add({x:p[0],z:p[2],dx,dz,length2,h1,h2},
      Math.min(p[0],q[0])-.14,Math.min(p[2],q[2])-.14,Math.max(p[0],q[0])+.14,Math.max(p[2],q[2])+.14);
  }
  function railBlocked(x,z,feet){
    return rails.get(x,z).some(r=>{
      const dx=x-r.x,dz=z-r.z,t=Math.max(0,Math.min(1,(dx*r.dx+dz*r.dz)/r.length2));
      if((dx-r.dx*t)**2+(dz-r.dz*t)**2>=.14**2)return false;
      const base=r.h1+(r.h2-r.h1)*t;
      return !Number.isFinite(feet)||feet<base+1.022&&feet+1.75>base;
    });
  }
  for(const path of network.paths){
    if(path.id==='w1352359031')continue; // Graded with the full seal plaza and its approaches.
    if(path.id==='w1474042886'||westDeckWays.has(path.id)||isHenleyWay(path.id)||mallBricks.includes(path.id)||path.id==='w1353401784'||path.id==='w1076102657'||path.id==='w681634553')continue;
    const {width,length}=path,half=width/2;
    if(path.tags?.tunnel==='yes'||path.id==='w1494970312'||stadiumOwnsPath(path.id)||path.tags?.footway==='crossing')continue;
    const isRoad=streets.has(path.type)||path.type==='service';
    const aggregate=loosePathMaterials.has(path.tags?.surface);
    if(isRoad&&campusStreetIds.has(path.id))continue;
    const sidewalkCuts=streetWalkCuts[path.id]??[];
    const color=aggregate?(path.tags.surface==='dirt'?'#aa9474':'#b9b4a5'):isRoad?'#797671':path.tags?.surface==='paving_stones'||path.type==='pedestrian'?'#bda694':path.type==='cycleway'?'#81847d':'#c9c2b0';
    const isStep=Boolean(path.treadY),isBridge=Boolean(path.deckY);
    const spacing = isStep?length/path.count:isBridge?3.0:isRoad?3.4:1.9;
    const distances=new Set([...path.segments.map(s=>s.start),...path.treadEdges??[],...path.landingEdges??[]]);
    for(const [a,b] of sidewalkCuts){distances.add(a);distances.add(b);}
    if(!path.treadEdges)for(let i=0;i<Math.ceil(length/spacing);i++)distances.add(Math.min(length,i*spacing));
    distances.add(length);
    const stations=[...distances].sort((a,b)=>a-b).filter((x,i,all)=>!i||x-all[i-1]>.001);
    function station(d) {
      const pos=along(path,d);
      if(westLandings.has(path.id)&&(d===0||d===length)){
        const point=d===0?path.points[0]:path.points.at(-1);
        const normal=stairEnds.get(point.join(','));
        if(normal){
          const direction=pos.nx*normal[0]+pos.nz*normal[1]<0?-1:1;
          pos.nx=direction*normal[0];
          pos.nz=direction*normal[1];
        }
      } else if(d>0.02&&d<length-.02){
        const before=along(path,d-.02),after=along(path,d+.02);
        const size=Math.hypot(after.x-before.x,after.z-before.z);
        if(size>0){pos.nx=-(after.z-before.z)/size;pos.nz=(after.x-before.x)/size;}
      }
      return pos;
    }

    for(let i=0;i<stations.length-1;i++){
      const from=stations[i],to=stations[i+1],a=station(from),b=station(to);
      if(path.id==='w681634552' && (from+to)/2>=path.segments[4].start && (from+to)/2<path.segments[10].start)continue;
      const mid=along(path,(from+to)/2);
      if(sidewalkCuts.some(([a,b])=>(from+to)/2>=a&&(from+to)/2<=b))continue;
      if(isRoad&&hperReplacesRoad(path,(from+to)/2))continue;
      if(hillReplacesPath(path.id,mid.x,mid.z))continue;
      if(!isRoad&&!isBridge&&!isStep&&hperReplacesWalk(path.id,mid.x,mid.z,(from+to)/2))continue;
      if(!isRoad&&!isBridge&&!isStep&&hardscape.inSurvey(mid.x,mid.z))continue;
      const tread=isStep?path.treadY((from+to)/2):0;
      function surface(pos,d,offset){
        if(isStep)return tread;
        if(isBridge)return path.deckY(d);
        const x=pos.x+pos.nx*offset,z=pos.z+pos.nz*offset;
        if(path.landingY)return path.landingY(d,x,z);
        if(!isRoad)return hardscape.rampFloor(x,z)??height(x,z)+.18;
        return height(x,z)+.11;
      }
      const edge=(point,d,offset)=>sign(point,surface(point,d,offset),offset);
      const endLeft=edge(b,to,half),endRight=edge(b,to,-half);
      const cobbled=['paving_stones','sett'].includes(path.tags?.surface)||path.id===hillBridge&&from>106;
      const paving=aggregate?'aggregate':isRoad&&path.tags?.surface!=='concrete'?'street-asphalt':path.tags?.surface==='asphalt'?'asphalt':cobbled?'pavers':'concrete';
      const tile=isStep?2.4:3.2;
      // Sample the full road width. On a hillside the curb and the center of a
      // wide street can have very different grades.
      const lanes=isStep||isBridge?1:Math.ceil(width/(isRoad?3.3:2.5));
      const followsTerrain=!path.landingY||Math.abs(path.landingY((from+to)/2,mid.x,mid.z)-height(mid.x,mid.z))<.30;
      const atGrade=!isStep&&!isBridge&&followsTerrain&&!path.tags?.tunnel&&path.tags?.covered!=='yes'&&
        path.id!=='w681634554'&&path.id!=='w1351674014';
      for(let strip=0;strip<lanes;strip++){
        const l=half-width*strip/lanes,r=half-width*(strip+1)/lanes;
        const v=[edge(a,from,l),edge(b,to,l),edge(b,to,r),edge(a,from,r)];
        const uv=[[l/tile,from/tile],[l/tile,to/tile],[r/tile,to/tile],[r/tile,from/tile]];
        if(path.id==='w681634554'||path.id==='w1351674014')clipDrive(batch,path.id,v,color,uv);
        else if(isStep)batch.quad(cobbled?'paver-tread':'tread',...v,'#c8bfae',uv);
        else batch.quad(paving,...v,color,uv);
        if(!isRoad&&!isBridge&&!isStep&&path.id!=='w681634554'&&path.id!=='w1351674014'){
          sidewalks.add(v[0],v[1],v[2]);sidewalks.add(v[0],v[2],v[3]);
        }
        // These two pedestrian links span the east end of the protected bike lane.
        // The traveler uses the same concrete top that is drawn at the crossing.
        if(path.id==='w1352359041'||path.id==='w1352359047'){
          hardscape.pavement.add(v[0],v[1],v[2]);hardscape.pavement.add(v[0],v[2],v[3]);
        }
        if(path.id==='w1352359034')addHodgesLawnEdge(batch,path,from,to,v);
        if(isRoad&&!isBridge){
          hardscape.roads.add(v[0],v[1],v[2]);hardscape.roads.add(v[0],v[2],v[3]);
        }
        if(atGrade){
          if(strip===0)edges.add(v[0],v[1],a.nx,a.nz,b.nx,b.nz);
          if(strip===lanes-1)edges.add(v[3],v[2],-a.nx,-a.nz,-b.nx,-b.nz);
          if(from===0)edges.add(v[0],v[3],-a.nz,a.nx);
          if(to===length)edges.add(v[1],v[2],b.nz,-b.nx);
        }
      }
      if(isStep) {
        const next=path.treadY(to+.001);
        batch.quad('structure',endLeft,endRight,sign(b,next,-half),sign(b,next,half),'#8b837a');
        for(const side of [-half,half]){
          const aLow=Math.min(tread-.18,height(a.x+a.nx*side,a.z+a.nz*side)-.18);
          const bLow=Math.min(tread-.18,height(b.x+b.nx*side,b.z+b.nz*side)-.18);
          batch.quad('structure',sign(a,tread,side),sign(b,tread,side),sign(b,bLow,side),sign(a,aLow,side),'#9e9282');
        }
      }
      if(isBridge){
        const depth=isRoad?.85:.48;
        for(const side of [-half,half]){
          batch.quad('structure',sign(a,path.deckY(from),side),sign(b,path.deckY(to),side),
            sign(b,path.deckY(to)-depth,side),sign(a,path.deckY(from)-depth,side),'#9e9c90');
        }
        batch.quad('structure',sign(a,path.deckY(from)-depth,-half),sign(b,path.deckY(to)-depth,-half),
          sign(b,path.deckY(to)-depth,half),sign(a,path.deckY(from)-depth,half),'#89897d');
      }
    }
    if((isBridge||isStep&&path.tags?.handrail==='yes')&&path.id!==hillBridge&&!westFlights.has(path.id)&&!upperEntryDeck(path.id)){
      const gap=isBridge?3.2:2;
      const count=Math.max(1,Math.ceil(length/gap));
      for(let i=0;i<count;i++){
        const d1=i*length/count,d2=(i+1)*length/count;
        const y=c=>isStep?path.treadY(c):path.deckY(c);
        for(const side of [half-.12,-half+.12])rail(station(d1),station(d2),y(d1),y(d2),side,i===count-1);
      }
    }
  }
  return {...sidewalks,railBlocked};
}

function* installModels(THREE,scene,mobile) {
  function place(id,frame,localX,localZ,scaleX,scaleY,scaleZ,base){
    const {object}=landmarkModel(THREE,id);
    const root=new THREE.Group();root.position.set(frame.x,base,frame.z);
    root.rotation.y=Math.atan2(-frame.uz,frame.ux);
    root.scale.set(scaleX,scaleY,scaleZ);
    object.position.set(-localX,0,-localZ);
    root.add(object);scene.add(root);
  }
  const a={...ayresFrame};
  if(a.ux>0){a.ux*=-1;a.uz*=-1;} // Local +Z is the north-facing Cumberland Avenue entrance.
  place('ayres',a,0,-20,a.w/39.5,1.65,a.d/16.2,survey(a.x,a.z));
  const stadiumRoot=new THREE.Group();
  stadiumRoot.name='Neyland Stadium';
  stadiumRoot.position.set(fieldFrame.x,22,fieldFrame.z);
  stadiumRoot.rotation.y=Math.atan2(.804697811,-.593684625);
  scene.add(stadiumRoot);
  addNeylandBowl(THREE,stadiumRoot);
  yield [73, 'Building the stadium concourses'];
  addNeylandStructure(THREE,stadiumRoot);
  yield [74, 'Painting Shields–Watkins Field'];
  addNeylandGameDay(THREE,stadiumRoot,mobile);
  place('torch',{x:torch.x,z:torch.z,ux:1,uz:0},-39,25,1,1,1,survey(torch.x,torch.z));
}

function polygonGrid(features) {
  const grid=new SpatialGrid(45);
  for(const feature of features){
    const b=boundsOf(feature.ring);
    grid.add(feature,b.minX,b.minZ,b.maxX,b.maxZ);
  }
  return grid;
}
function waterMesh(THREE,scene,area,riverMaterial){
  const outer=area.ring.map(p=>new THREE.Vector2(...p));
  const holes=area.holes.map(h=>h.map(p=>new THREE.Vector2(...p)));
  const verts=[outer,...holes].flat();
  const faces=THREE.ShapeUtils.triangulateShape(outer,holes);
  const positions=verts.flatMap(p=>[p.x,area.type==='river'?6.82:survey(p.x,p.y)+.22,p.y]);
  const geometry=new THREE.BufferGeometry();geometry.setIndex(faces.flatMap(([a,b,c])=>[a,c,b]));
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.computeVertexNormals();
  const material=area.type==='river'?riverMaterial:new THREE.MeshStandardMaterial({color:0x56817b,side:THREE.DoubleSide,roughness:.58,metalness:.15});
  const mesh=new THREE.Mesh(geometry,material);mesh.name=area.name||'Campus water';scene.add(mesh);
}

function drawFurniture(THREE,scene,height) {
  const elements=[],seats=new SpatialGrid(8);
  const add=(x,y,z,w,h,d,color,rotation=0)=>elements.push({x,y,z,w,h,d,color,rotation});
  for(const p of points){
    const y=height(p.x,p.z);
    if(unionTerraceFurniture.has(p.id))continue;
    if(p.type==='tree')continue;
    if(p.type==='bench'||p.type==='picnic_table'){
      // Use the actual boards for contact, so a landing on the seat
      // stays below the narrow backrest and the adjacent aisle stays open.
      function board(offset,h,w,t,d,color){
        add(p.x,y+h,p.z+offset,w,t,d,color);
        const l=p.x-w/2,r=p.x+w/2,b=p.z+offset-d/2,f=p.z+offset+d/2;
        seats.add({l,r,b,f,y,top:y+h+t/2},l,b,r,f);
      }
      board(0,.47,1.9,.15,.62,'#826449');
      board(-.26,.79,1.9,.58,.12,'#997754');
      for(const side of [-.63,.63])add(p.x+side,y+.23,p.z,.12,.52,.47,'#4e524a');
      if(p.type==='picnic_table')board(.84,.8,2.05,.12,.76,'#a48866');
    }
    if(mallLamps.has(p.id))continue;
    if(p.type==='street_lamp'||p.type==='traffic_signals'||p.type==='bus_stop'){
      const h=p.type==='street_lamp'?5.2:p.type==='traffic_signals'?4.15:2.8;
      add(p.x,y+h/2,p.z,.14,h,.14,'#565c56');
      if(p.type==='street_lamp'){
        add(p.x,y+h,p.z+.38,.15,.13,.91,'#494c44');
        add(p.x,y+h-.12,p.z+.73,.4,.22,.42,'#daca9e');
      }else if(p.type==='traffic_signals'){
        add(p.x,y+h-.44,p.z+.11,.35,.89,.27,'#9e8853');
        add(p.x,y+h-.66,p.z+.26,.17,.18,.035,'#63786a');
      }else add(p.x,y+h-.2,p.z,.49,.66,.09,'#cf873b');
    }
  }
  function pieces(geometry,items,mat){
    const chunks=new Map(),obj=new THREE.Object3D();
    for(const item of items){const key=Math.floor(item.x/220)+'/'+Math.floor(item.z/220);if(!chunks.has(key))chunks.set(key,[]);chunks.get(key).push(item);}
    for(const chunk of chunks.values()){
      const mesh=new THREE.InstancedMesh(geometry,mat,chunk.length);
      chunk.forEach((item,i)=>{
        obj.position.set(item.x,item.y,item.z);obj.scale.set(item.w,item.h,item.d);obj.rotation.set(0,item.rotation||0,0);obj.updateMatrix();
        mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,new THREE.Color(item.color));
      });
      mesh.castShadow=true;mesh.receiveShadow=true;mesh.computeBoundingSphere();scene.add(mesh);
    }
  }
  const plain=new THREE.MeshLambertMaterial();
  pieces(new THREE.BoxGeometry(1,1,1),elements,plain);
  return (x,z,feet)=>seats.get(x,z).some(s=>x>=s.l&&x<=s.r&&z>=s.b&&z<=s.f&&
    (!Number.isFinite(feet)||feet<s.top&&feet+1.75>s.y));
}

function drawPoles(THREE,scene,sticks){
  const tiles=new Map();
  for(const item of sticks){
    const key=Math.floor(item[0][0]/250)+'/'+Math.floor(item[0][2]/250);
    if(!tiles.has(key))tiles.set(key,[]);tiles.get(key).push(item);
  }
  const geom=new THREE.CylinderGeometry(.9,1,1,6),mat=new THREE.MeshLambertMaterial(),obj=new THREE.Object3D(),axis=new THREE.Vector3(0,1,0);
  const origin=new THREE.Vector3(),end=new THREE.Vector3(),dir=new THREE.Vector3();
  for(const part of tiles.values()){
    const mesh=new THREE.InstancedMesh(geom,mat,part.length);
    part.forEach(([a,b,width,color],i)=>{
      origin.fromArray(a);end.fromArray(b);dir.subVectors(end,origin);
      obj.position.copy(origin).lerp(end,.5);obj.scale.set(width,Math.max(.001,dir.length()),width);
      obj.quaternion.setFromUnitVectors(axis,dir.normalize());obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,new THREE.Color(color));
    });mesh.computeBoundingSphere();mesh.castShadow=true;scene.add(mesh);
  }
}

export function buildCampus(THREE,scene){
  const steps=campusBuildSteps(THREE,scene);
  let step=steps.next();
  while(!step.done)step=steps.next();
  return step.value;
}

export function* campusBuildSteps(THREE,scene,{ mobile=false }={}){
  yield [23, 'Laying out campus streets'];
  const {bounds}=geoMeta;
  const network=buildSurfaceNetwork(ways,survey);
  const batch=geometryBatch(THREE,scene,mobile),sticks=[];
  const hardscape=createHardscape(survey);
  const pavingEdges=createPavingEdges();
  const hperStreet=addHperRoads(THREE,batch,survey,hardscape);
  const streets=addCampusStreets(THREE,batch,survey,hardscape.roads,pavingEdges);
  const westBridge=addWestRoadBridge(THREE,batch,sticks,survey,hardscape.roads);
  const districtStreet={terrainCeiling:(x,z)=>Math.min(hperStreet.terrainCeiling(x,z),streets.terrainCeiling(x,z))};
  yield [27, 'Joining the campus walkways'];
  const sidewalks=addPaths(batch,network,survey,sticks,hardscape,pavingEdges);
  addHodgesMallPaving(batch,network.paths,survey);
  const unionLandscape=addUnionLandscape(THREE,batch,sticks,network,survey);
  const stadiumLandscape=addStadiumLandscape(THREE,batch,sticks,network);
  hardscape.draw(batch,network,unionPlantingClear);
  const streetPoleBlocked=drawAndyHoltCycleway(batch,network,survey,hardscape,sticks);
  yield [31, 'Building the steps to the Hill'];
  drawMallBricks(batch,network.paths,survey,hardscape.roads,hardscape.pavement);
  const pedWalk=addPedWalk(THREE,batch,sticks,network,survey,landcover,points);
  const library=footprint('John C. Hodges Library');
  const approach=buildHodgesApproach(batch,sticks,survey,library.ring);
  addQuadGrounds(batch,sticks,survey);
  const hill=addHillGrounds(THREE,batch,sticks,survey);
  yield [34, 'Laying out the lawns'];
  const clearPlanting=(x,z)=>clearCommons(x,z)||activeSitePlantingClear(x,z)||quadWorksBlocked(x,z)||hill.pavedAt(x,z)||unionPlantingClear(x,z)||stadiumPlantingClear(x,z)||hardscape.inSurvey(x,z);
  const courtyardBeds=quadCover.filter(area=>area.id==='hess-court-bed').map(area=>({...area,type:'shrubbery'}));
  const groundFootprints=buildings.filter(b=>!openAtGrade(b));
  const planting=prepareCampusPlanting(survey,network,groundFootprints,[...landcover,...courtyardBeds],points,canopy,clearPlanting,waters,districtCover);
  yield [35, 'Tracing the lawn edges'];
  const coverage=plantingCoverage(planting,landcover,network.paths,groundFootprints,waters,districtCover);
  yield [37, 'Coloring the campus grounds'];
  const ground=yield* addGround(THREE,scene,survey,network,approach,unionLandscape,stadiumLandscape,coverage,hardscape,hill,districtStreet);
  pavingEdges.finish(THREE,ground,(x,z)=>hardscape.roads.height(x,z)??sidewalks.height(x,z)??hardscape.pavement.height(x,z));
  if(mobile)for(const tile of ground.tiles)packNormals(THREE,tile);
  function visibleGroundHeight(x,z){
    const base=ground.height(x,z);
    if(base!==undefined)return Math.max(base,pavingEdges.height(x,z)??base);
  }
  hill.finishBanks(batch,ground.height);
  const sealPlaza=addSealPlaza(THREE,batch,sticks,survey,visibleGroundHeight,sidewalks.height,hardscape.pavement);
  yield [52, 'Raising the campus buildings'];
  // The photographed Gate 21 foregate replaces its mapped one-story extrusion.
  const skip=new Set([ayres.id,stadium.id,hperId,'w1313509601','w1187509570']);
  const {styles,access,roofParking}=yield* campusBuildingSteps(THREE,buildings,survey,batch,skip);
  yield [58, 'Shaping the riverfront'];
  addDistrictFields(batch,ground.height);
  addLotMarkings(batch,ground.height);
  addParkedCars(THREE,scene,[...campusParkingSpaces(),...roofParking],ground.height);
  addRailwayGround(batch,ground.height);
  addWaterfrontEdges(batch,ground.height);
  const worksBlocked=addNeylandWorks(batch,ground.height);
  const neylandGrounds=addNeylandSurroundings(THREE,scene,batch,sticks,ground.height,network);
  yield [61, 'Opening the campus interiors'];
  const hper=addHperExterior(THREE,scene,ground.height,survey,hardscape.pavement.height);
  const badminton=addHperBadminton(THREE,scene,hper.floorY);
  const robinson=createRobinsonAccess(survey);
  const reception=addRobinsonLobby(THREE,scene,survey);
  const activeSiteBlocked=addActiveCampusSites(batch,sticks,ground.height);
  student.addSportsGrounds(THREE,batch,landcover,buildings,survey);
  yield [64, 'Finishing the brickwork'];
  Object.assign(styles,hill.materials,sealPlaza.materials);
  yield* batch.finish(styles);
  yield [68, 'Drawing the Knoxville skyline'];
  const riverMaterial=neylandRiverMaterial(THREE);
  for(const water of waters)waterMesh(THREE,scene,water,riverMaterial);
  const regionalHeight=addKnoxvilleSetting(THREE,scene,ground.height,riverMaterial);
  yield [72, 'Building Neyland Stadium'];
  yield* installModels(THREE,scene,mobile);
  yield [75, 'Raising the stadium gates'];
  const inNeylandFacade=addNeylandExterior(THREE,scene);
  addStadiumPassages(THREE,scene);
  const buildingsAt=polygonGrid(buildings.filter(b=>!openAtGrade(b)&&b.id!=='w1313509601')),waterAt=polygonGrid(waters);
  yield [76, 'Planting the campus trees'];
  const seatBlocked=drawFurniture(THREE,scene,survey);
  const plantingHeight=(x,z)=>Math.max(batch.raisedLawn.height(x,z)??-Infinity,visibleGroundHeight(x,z)??survey(x,z));
  const showPlantDetail=renderCampusPlanting(THREE,scene,plantingHeight,planting,[...pedWalk.shrubs,...hill.groundShrubs(visibleGroundHeight)],unionLandscape.surface,mobile);
  drawPoles(THREE,scene,sticks);
  yield [80, 'Filling in the lawns'];
  const lawnHeight=(x,z)=>{
    const lawn=batch.raisedLawn.height(x,z);
    if(lawn!==undefined)return Math.max(lawn,visibleGroundHeight(x,z)??lawn);
    if(coverage.isTurf(x,z))return visibleGroundHeight(x,z);
  };
  const grass=addLawnBlades(THREE,scene,lawnHeight,mobile);
  const showLeafLitter=addLawnLitter(THREE,scene,planting.trees,coverage,visibleGroundHeight,mobile);
  function setDetail(x,z,eyeY){
    batch.setDetail(x,z);
    badminton.setDetail(x,z,eyeY);
    reception.update(x,z);
    grass.update(x,z,eyeY);
    showPlantDetail(x,z,eyeY);
    showLeafLitter(x,z,eyeY);
  }
  function canStand(x,z,prev){
    const hallAccess=robinson.canStand(x,z);
    if(hallAccess!==undefined)return hallAccess && !reception.blocked(x,z,prev);
    const gymAccess=hper.canStand(x,z,prev);
    if(gymAccess!==undefined)return gymAccess && !badminton.blocked(x,z,prev);
    if(henleyWalkY(x,z,prev)!==undefined)return true;
    if(x<bounds.minX+.5||x>bounds.maxX-.5||z<bounds.minZ+.5||z>bounds.maxZ-.5)return false;
    if(stadiumEntrySideWall(x,z,prev))return false;
    if(stadiumEntrySurface(x,z)!==undefined)return !inNeylandFacade(x,z);
    if(seatBlocked(x,z,prev)||neylandGrounds.blocked(x,z)||streetPoleBlocked(x,z,prev)||sealPlaza.blocked(x,z,prev))return false;
    if(neylandGrounds.surface(x,z)!==undefined)return true;
    const entry=heslerEntryContact(x,z,prev);
    if(entry?.blocked||pedWalk.blocked(x,z,prev)||sidewalks.railBlocked(x,z,prev))return false;
    if(entry?.floor!==undefined&&Number.isFinite(prev)&&Math.abs(prev-entry.floor)<.55)return true;
    const waysHere=network.hits(x,z);
    const onDeck=waysHere.some(h=>h.path.deckY&&(!Number.isFinite(prev)||Math.abs(prev-h.path.deckY(h.at))<1.1));
    if(onDeck||neylandRampPassage(x,z,prev))return true;
    if(unionLandscape.blocked(x,z,prev)||stadiumLandscape.blocked(x,z,prev)||hardscape.blocked(x,z,prev)||planting.treeBlocked(x,z,prev))return false;
    if(activeSiteBlocked(x,z,prev)||worksBlocked(x,z,prev)||quadWorksBlocked(x,z)||hill.blocked(x,z,prev)||inNeylandFacade(x,z)||approach.blocked(x,z,prev)||pedBusinessBlocked(x,z))return false;
    if(waterAt.get(x,z).some(w=>inPolygon(x,z,w)))return false;
    const passage=waysHere.some(h=>h.path.tags?.tunnel==='building_passage'||h.path.tags?.covered==='yes');
    if(!passage&&buildingsAt.get(x,z).some(b=>b.id!==stadium.id&&inPolygon(x,z,b)&&
      !(b.id===library.id&&hodgesPorchIsOpen(x,z))&&!pedBusinessPorchIsOpen(b.id,x,z)&&
      !(b.id==='w681635821'&&underUnionGallery(x,z,prev??survey(x,z)))&&
      !access.open(b.id,x,z,prev)&&!student.studentPassage(b.id,x,z,prev)&&!neighborhood.neighborhoodPassage(b.id,x,z)))return false;
    if(Math.abs(x-fieldFrame.x)<160&&Math.abs(z-fieldFrame.z)<160){
      if(stadiumBowlBlocked(...neylandLocal(x,z)))return false;
    }
    return true;
  }
  function surfaceHeight(x,z,previousY) {
    const hallFloor=robinson.surface(x,z);
    if(hallFloor!==undefined)return hallFloor;
    const gymFloor=hper.surface(x,z);
    if(gymFloor!==undefined)return gymFloor;
    const bridge=westBridge.height(x,z,previousY)??henleyWalkY(x,z,previousY);
    if(bridge!==undefined)return bridge;
    const stadiumFloor=stadiumEntrySurface(x,z)??neylandGrounds.surface(x,z)??neylandRampSurface(x,z,previousY)??fieldSurface(x,z);
    if(stadiumFloor!==undefined)return stadiumFloor;
    if(hodgesPorchIsOpen(x,z))return 42.06;
    const upper=hill.surfaceHeight(x,z)??pedGeographySurface(x,z)??pedBusinessSurfaceHeight(x,z)??approach.stairHeight(x,z)??pedWalk.surface(x,z,previousY);
    if(upper!==undefined&&upper!==null)return upper;
    const focused=unionLandscape.surface(x,z,previousY)??stadiumLandscape.surface(x,z,previousY);
    if(focused!==undefined){
      // From above, select the top deck. A walker underneath stays on Fulmer.
      for(const {path,at} of network.hits(x,z)){
        if(!path.deckY)continue;
        const deck=path.deckY(at);
        if(deck>focused+.65&&(!Number.isFinite(previousY)||Math.abs(previousY-deck)<.75))return deck;
      }
      return focused;
    }
    const studentFloor=student.studentSurface(x,z,previousY);
    if(studentFloor!==undefined&&studentFloor!==null)return studentFloor;
    const threshold=heslerEntryContact(x,z,previousY)?.floor;
    if(threshold!==undefined&&(!Number.isFinite(previousY)||Math.abs(previousY-threshold)<.55))return threshold;
    const deck=network.deckHeight(x,z,previousY);
    if(deck!==undefined)return deck;
    // Use exactly the drawn tread, sidewalk and terrain triangles. A path's
    // rounded search radius used to extend its floor beyond the visible edge.
    const tread=batch.treads.height(x,z);
    const sidewalk=sidewalks.height(x,z),pavement=hardscape.surface(x,z,previousY);
    const road=hardscape.roads.height(x,z),lawn=batch.raisedLawn.height(x,z);
    const entrance=access.surface(x,z,previousY);
    const groundFloor=visibleGroundHeight(x,z)??survey(x,z);
    const atGrade=Math.max(groundFloor,sidewalk??-Infinity,pavement??-Infinity,road??-Infinity,lawn??-Infinity);
    if(tread!==undefined && (!Number.isFinite(previousY)||Math.abs(previousY-tread)<1.0)){
      return Math.max(tread,sidewalk??-Infinity,pavement??-Infinity,entrance??-Infinity);
    }
    return Math.max(atGrade,entrance??-Infinity);
  }
  function dropSupport(x,z,fromY){
    // Ground travel follows connected surfaces. In free fall the first floor
    // under the rider wins, even over another path or a second ramp tier.
    const ceiling=fromY+.001;
    let highest;
    for(const y of [
      visibleGroundHeight(x,z)??survey(x,z), sidewalks.height(x,z), hardscape.surface(x,z),
      hardscape.roads.height(x,z), batch.raisedLawn.height(x,z), batch.treads.height(x,z),
      access.surface(x,z), robinson.surface(x,z), hper.surface(x,z),
      westBridge.height(x,z), henleyWalkY(x,z), network.deckBelow(x,z,ceiling), heslerEntryContact(x,z,fromY)?.floor,
      stadiumEntrySurface(x,z), neylandGrounds.surface(x,z), neylandRampSurface(x,z,undefined,ceiling), fieldSurface(x,z),
      hodgesPorchIsOpen(x,z)?42.06:undefined, hill.surfaceHeight(x,z), pedGeographySurface(x,z),
      pedBusinessSurfaceHeight(x,z), approach.stairHeight(x,z), pedWalk.surface(x,z),
      unionLandscape.surface(x,z), stadiumLandscape.surface(x,z), student.studentSurface(x,z,undefined,ceiling)
    ]){
      if(Number.isFinite(y)&&y<=ceiling&&(highest===undefined||y>highest))highest=y;
    }
    return highest;
  }
  function bikeSurface(x,z,floorY){
    if(stadiumEntrySurface(x,z)!==undefined)return 'paved';
    if(robinson.surface(x,z)!==undefined)return 'paved';
    if(hper.surface(x,z)!==undefined)return 'paved';
    // Test constructed surfaces at wheel height before sampling the ground map
    // below them. A rider on Fulmer Way passes underneath the pedestrian deck.
    const matches=y=>y!==undefined&&Math.abs(y-floorY)<.3;
    if(matches(batch.treads.height(x,z)))return 'steps';
    if(westBridge.height(x,z,floorY)!==undefined||henleyWalkY(x,z,floorY)!==undefined || neylandRampSurface(x,z,floorY)!==undefined)return 'paved';
    let pathAtGrade=null;
    for(const hit of network.hits(x,z)){
      const {path,at}=hit;
      if(path.deckY&&matches(path.deckY(at)))return 'paved';
      if(path.deckY||path.treadY||path.tags?.tunnel==='yes'||stadiumOwnsPath(path.id)||hillReplacesPath(path.id,x,z)||hperReplacesWalk(path.id,x,z,at))continue;
      if(!pathAtGrade||hit.dist<pathAtGrade.dist)pathAtGrade=hit;
    }
    if(matches(batch.eventTurf.height(x,z))||matches(batch.raisedLawn.height(x,z)))return 'grass';
    if(hill.pavedAt(x,z)||matches(hardscape.pavement.height(x,z)))return 'paved';
    if(matches(hardscape.roads.height(x,z)))return 'paved';
    if(pathAtGrade&&Math.abs(floorY-survey(x,z))<.36){
      return loosePathMaterials.has(pathAtGrade.path.tags?.surface)?'loose':'paved';
    }
    const organic=coverage.sample(x,z);
    return organic===1?'grass':organic?'loose':ground.bikeSurface(x,z);
  }
  function crossesPavingJoin(ax,az,ay,bx,bz,by){
    // Independently surveyed pieces of an at-grade route can meet at different
    // heights. Apply this only across the same mapped walk or road at ground level.
    if(Math.abs(by-ay)>1.15 || Math.abs(ay-survey(ax,az))>1.05 || Math.abs(by-survey(bx,bz))>1.05)return false;
    const atEnd=network.hits(bx,bz);
    return network.hits(ax,az).some(({path})=>
      !path.deckY && !path.treadY && path.tags?.tunnel!=='yes' && atEnd.some(hit=>hit.path===path));
  }
  yield [83, 'Mapping the Knoxville rooftops'];
  const flightFloor=createFlightFloor(THREE,scene,bounds,(x,z)=>visibleGroundHeight(x,z)??survey(x,z));
  return {landmarks,spawn,bounds,regionalHeight,groundHeight:survey,surfaceHeight,dropSupport,bikeSurface,flightFloor,canStand,crossesPavingJoin,setDetail,
    birdPerches:planting.trees.map(([x,z,h,,,,base])=>({x,y:base+h*.68,z})),
    inHperGym:hper.inGym, inRobinsonLobby:robinson.inLobby,
    nearDeskSign:(x,z)=>robinson.inLobby(x,z) && Math.hypot(x-reception.signCenter.x,z-reception.signCenter.z)<5.2,
    flightCeiling:(x,z)=>robinson.ceiling(x,z)??hper.ceiling(x,z)??stadiumPassageCeiling(x,z),
    isWalkable:(x,z)=>canStand(x,z,undefined),colliders:[],update:badminton.update};
}

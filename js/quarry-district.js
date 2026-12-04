import { addQuarryBuildings } from './quarry-buildings.js';
import { addQuarryBackdrop, travelBounds } from './quarry-backdrop.js';
import { addQuarryGrounds } from './quarry-grounds.js';
import { groundAt, quarryBounds, quarryBuildings, quarryLots, quarryOrigin, quarryRoads } from './quarry-layout.js';
import { quarryCourt, quarryPools } from './quarry-amenities.js';
import { quarryMap } from './quarry-map.js';
import { boundsOf } from './campus-surfaces.js';
import { terrainDatumM } from './elevation.js';

const sitePlan='https://entrata.quarrytrail.com/knoxville/quarry-trail/map-and-directions/';
const directory=quarryBuildings.filter(b=>b.kind==='apartment'||b.kind==='clubhouse')
  .map(b=>({...b,box:boundsOf(b.ring)})).sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}));
const clubhouse=directory.find(b=>b.kind==='clubhouse');
const sandstone=directory.find(b=>b.kind==='apartment' && /\b12\b/.test(b.name));
const center=ring=>{
  const b=boundsOf(ring);
  return [(b.minX+b.maxX)/2,(b.minZ+b.maxZ)/2];
};
function landmark(id,title,[x,z]){
  return {id,title,x,z,viewX:x,viewZ:z};
}
const landmarks=[
  landmark('clubhouse','Clubhouse',center(clubhouse.ring)),
  landmark('pool-deck','Pool courtyard',center(quarryPools[1].ring)),
  landmark('rec-yard','Recreation courtyard',center(quarryCourt.ring)),
  landmark('sandstone','Sandstone Loop',center(sandstone.ring)),
  landmark('cherokee','Cherokee Trail entrance',[-19.2,-237.2])
];
const guides={
  clubhouse:{title:'Clubhouse',area:'Quarry Trail clubhouse',
    description:'Find the clubhouse at the bend in Highland Crest Way. The pool courtyard sits on the other side of the building.',
    fact:'The community site plan labels the clubhouse as Building 4, among fourteen numbered apartment buildings.',
    source:sitePlan,sourceLabel:'Quarry Trail community site map'},
  'pool-deck':{title:'Pool courtyard',area:'Quarry Trail pool courtyard',
    description:'Walk along the pool deck for a close view of the pergola, lounge chairs and the clubhouse overlooking the water.',
    fact:'Quarry Trail lists three pools on the property.',
    source:'https://quarrytrail.com/perks/',sourceLabel:'Quarry Trail amenities'},
  'rec-yard':{title:'Recreation courtyard',area:'Quarry Trail recreation courtyard',
    description:'Follow the path between Buildings 5 and 6 to the fenced courtyard.',
    fact:'A footpath links this pair of apartment buildings to the cluster of pools beside the clubhouse.',
    source:sitePlan,sourceLabel:'Quarry Trail community site map'},
  cherokee:{title:'Cherokee Trail entrance',area:'Slate Run Way at Cherokee Trail',
    description:'Look for the Quarry Trail sign and white rail fences. Follow Slate Run Way downhill from Cherokee Trail to explore the apartments.',
    fact:'Slate Run Way meets Highland Crest Way just inside this entrance.',
    source:'https://www.google.com/maps/@35.9346305,-83.9320647,0a,73.7y,218h,90t/data=!3m4!1e1!3m2!1ssqcIVdyzQtjm2Xmye1WLKQ!2e0',
    sourceLabel:'Street view at Cherokee Trail'},
  sandstone:{title:'Sandstone Loop',area:'Sandstone Loop Way',
    description:'Walk or ride around the loop between Buildings 7 and 12. From here the drives connect back to Highland Crest Way.',
    fact:'The site plan shows Sandstone Loop Way wrapping around two long residential buildings.',
    source:sitePlan,sourceLabel:'Quarry Trail community site map'}
};
function placeAt(x,z){
  if(Math.min(x-travelBounds.minX,travelBounds.maxX-x,z-travelBounds.minZ,travelBounds.maxZ-z)<9)return 'Edge of the modeled neighborhood';
  let near=null,best=15;
  for(const b of directory){
    const {minX,maxX,minZ,maxZ}=b.box;
    const distance=Math.hypot(Math.max(0,minX-x,x-maxX),Math.max(0,minZ-z,z-maxZ));
    if(distance<best){near=b;best=distance;}
  }
  return near ? 'Quarry Trail · '+near.name : 'Quarry Trail';
}
function viewAt([x,z],[lookX,lookZ],pitch=.06){return {x,z,lookX,lookZ,pitch};}
function approach(b,world){
  const modeled=world.buildings.arrival?.(b.id);
  if(modeled && world.canStand(modeled.x,modeled.z))return modeled;
  const target=center(b.ring);
  let best=null, score=Infinity;
  for(const way of quarryRoads){
    for(let i=1;i<way.points.length;i++){
      const [ax,az]=way.points[i-1],[bx,bz]=way.points[i],dx=bx-ax,dz=bz-az;
      const t=Math.max(0,Math.min(1,((target[0]-ax)*dx+(target[1]-az)*dz)/(dx*dx+dz*dz||1)));
      const p=[ax+t*dx,az+t*dz],d=Math.hypot(p[0]-target[0],p[1]-target[1]);
      if(d<score && world.canStand(...p)){best=p;score=d;}
    }
  }
  return best && viewAt(best,target);
}
function buildWorld(T,scene){
  const steps=buildSteps(T,scene);
  let step=steps.next();
  while(!step.done)step=steps.next();
  return step.value;
}
function* buildSteps(T,scene){
  yield [23, 'Shaping the Quarry Trail hillside'];
  const backdrop=addQuarryBackdrop(T,scene);
  yield [40, 'Building the Quarry Trail apartments'];
  const buildings=addQuarryBuildings(T,scene);
  yield [62, 'Laying out paths and courtyards'];
  const grounds=addQuarryGrounds(T,scene,buildings.approaches,backdrop);
  yield [83, 'Mapping the Quarry Trail stops'];
  const {minX,maxX,minZ,maxZ}=travelBounds;
  const world={bounds:travelBounds,landmarks,buildings,groundHeight:grounds.surfaceHeight,
    pedestrianRoutes:grounds.pedestrianRoutes,
    birdPerches:grounds.birdPerches,
    canStand(x,z,y){return x>minX&&x<maxX&&z>minZ&&z<maxZ&&!buildings.blocked(x,z,y)&&!grounds.blocked(x,z,y)&&!backdrop.blocked(x,z);},
    surfaceHeight(x,z,y){return buildings.surface(x,z,y) ?? grounds.surfaceHeight(x,z,y) ?? groundAt(x,z);},
    dropSupport(x,z,fromY){
      const ceiling=fromY+.001, landing=buildings.surface(x,z,ceiling,true);
      const ground=grounds.surfaceHeight(x,z)??groundAt(x,z);
      return ground<=ceiling?Math.max(ground,landing??ground):landing;
    },
    flightFloor(x,z){return Math.max(grounds.flightFloor(x,z),buildings.flightFloor?.(x,z)??-Infinity,backdrop.roofY(x,z)??-Infinity);},
    flightCeiling:buildings.ceiling,
    landingHeight:buildings.surface,
    breezewayAt:buildings.breezewayAt,
    bikeSurface(x,z,y){return buildings.walkSurface?.(x,z,y) ?? grounds.bikeSurface(x,z,y);},
  };
  // Frame each stop from navigable ground with clearance for the chase camera.
  const views=[
    viewAt([25,-18],[5,-2],.04),
    viewAt([-20.7,-3.2],[-10,4],-.13),
    viewAt([-17,-48],[-23,-75],.055),
    viewAt([-80,-65],[-97,-80],.04),
    viewAt([-22,-250.7],[-28.5,-238.5],.035),
  ];
  for(const [i,stop] of landmarks.entries()){
    const v=views[i]; Object.assign(stop,{viewX:v.x,viewZ:v.z,lookX:v.lookX,lookZ:v.lookZ,pitch:v.pitch});
  }
  const v=views[0];
  world.spawn={x:v.x,z:v.z,yaw:Math.atan2(v.x-v.lookX,v.z-v.lookZ),pitch:v.pitch};
  return world;
}
function configureInterface(){
  const el=id=>document.getElementById(id);
  document.title='Quarry Trail · Rocky Top Walkabout';
  document.querySelector('.brand-location').textContent='QUARRY TRAIL · SOUTH KNOXVILLE';
  document.querySelector('.brand').href='?view=walk';
  el('scene').setAttribute('aria-label','Quarry Trail view. Use the arrow keys or the on-screen stick to walk and turn.');
  el('stage').setAttribute('aria-label','3D Quarry Trail apartment complex');
  el('map-heading').textContent='Quarry Trail map';
  el('map-stadium-flight').textContent='Fly over Quarry Trail';
  el('minimap-button').setAttribute('aria-label','Open Quarry Trail map');
  document.querySelector('.minimap-title > span').lastChild.textContent=' PROPERTY MAP';
  document.querySelector('.landmark-heading h2').textContent='Quarry Trail';
  el('home-button').setAttribute('aria-label','Return to the clubhouse');
  el('home-button').title='Return to the clubhouse';
  el('zoom-home').setAttribute('aria-label','Fit property');
  el('district-travel').href='?view=walk';
  el('district-travel').textContent='Return to UT campus';
  el('campus-sources').hidden=true;
  el('quarry-sources').hidden=false;
  el('quarry-download').append(el('download-data'));
  el('intro').querySelector('h1').innerHTML='Quarry<br><em>Trail.</em>';
  el('intro-description').textContent='Explore the apartments, clubhouse and pool courtyard.';
  el('intro').querySelector('.guided-choices').hidden=true;
  document.querySelector('.guide-fact .eyebrow').textContent='PROPERTY NOTE';
  el('fallback-map').textContent='Open property map';
}
export const quarryDistrict={buildWorld,buildSteps,configureInterface,landmarks,guides,directory,placeAt,
  map:quarryMap, mapCenter:{cx:(quarryBounds.minX+quarryBounds.maxX)/2,cz:(quarryBounds.minZ+quarryBounds.maxZ)/2},
  overlook(portrait){
    const b=quarryBounds, lookX=(b.minX+b.maxX)/2, lookZ=(b.minZ+b.maxZ)/2;
    return {x:lookX+(portrait?8:65),z:b.maxZ-7,eye:groundAt(lookX,lookZ)+(portrait?300:215),
      lookX,lookZ,lookY:groundAt(lookX,lookZ)+4};
  },
  datum:terrainDatumM,
  mapData:{origin:quarryOrigin,coordinates:"Metres east and south of origin",bounds:quarryBounds,buildings:quarryBuildings,roads:quarryRoads,parking:quarryLots,pools:quarryPools,recreationCourtyard:quarryCourt},
  buildingName:id=>directory.find(b=>b.id===id)?.name,
  buildingArrival(id,world){const b=directory.find(b=>b.id===id);return b&&approach(b,world);}
};

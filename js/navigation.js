import { campusWays as ways } from './campus-ways.js';
import { buildings } from './campus-footprints.js';
import { buildingName,doorLocation,openAtGrade,exteriorProfiles } from './campus-profiles.js';
import { inPolygon } from './campus-surfaces.js';
import { mapBounds } from './aerial.js';
import { hperId, hperPoint } from './hper.js';
import { ROBINSON_ID, robinsonPoint, robinsonRearPoint } from './robinson-layout.js';

function insideStudyArea([x, z]) {
  return x > mapBounds.minX + 2 && x < mapBounds.maxX - 2 &&
    z > mapBounds.minZ + 2 && z < mapBounds.maxZ - 2;
}

const pedestrian = new Set(['pedestrian', 'footway', 'path', 'steps', 'cycleway', 'living_street']);
const sidewalkSegments = [];
for (const way of ways) {
  if (!pedestrian.has(way.type) || way.tags?.access === 'private' || way.tags?.indoor === 'yes') continue;
  for (let i = 1; i < way.points.length; i++) {
    const a = way.points[i - 1], b = way.points[i];
    if (insideStudyArea(a) && insideStudyArea(b)) sidewalkSegments.push({ a, b, way });
  }
}

// Some service yards and riverfront blocks have a mapped street but no separate sidewalk.
const shoulders=[];
const localStreets=new Set(['residential','living_street','unclassified','service','tertiary','secondary']);
for(const way of ways){
  if(!localStreets.has(way.type)||way.bridge||way.layer>0||way.tags?.tunnel==='yes'||['private','no'].includes(way.tags?.access))continue;
  for(let i=1;i<way.points.length;i++){
    const a=way.points[i-1],b=way.points[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
    if(length<.2)continue;
    const offset=(way.width/2+.75)/length;
    for(const side of [-1,1]){
      const ox=-dz*offset*side,oz=dx*offset*side;
      const start=[a[0]+ox,a[1]+oz],end=[b[0]+ox,b[1]+oz];
      if(insideStudyArea(start)&&insideStudyArea(end))shoulders.push({a:start,b:end,way});
    }
  }
}

function bounds(building) {
  const xs = building.ring.map(p => p[0]), zs = building.ring.map(p => p[1]);
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
}

export const directory = buildings.filter(b => buildingName(b) && b.ring.length >= 3 && !openAtGrade(b)).map(b => {
  const rect = bounds(b);
  return { id: String(b.id), name: buildingName(b), x: (rect.minX + rect.maxX) / 2, z: (rect.minZ + rect.maxZ) / 2, rect, building: b };
}).filter(b => insideStudyArea([b.x, b.z])).sort((a, b) => a.name.localeCompare(b.name));

export function closestDirectoryEntry(x, z) {
  let best = null, bestDist = 40;
  for (const b of directory) {
    const { minX, maxX, minZ, maxZ } = b.rect;
    const dist = Math.hypot(Math.max(minX - x, 0, x - maxX), Math.max(minZ - z, 0, z - maxZ));
    if (dist < bestDist) { bestDist = dist; best = b; }
  }
  return best;
}

export function buildingView(entry, canStand, entrance) {
  if(entry.id===ROBINSON_ID){
    if(entrance==='geier'){
      const [x,z]=robinsonRearPoint(.66,5.05),[lookX,lookZ]=robinsonRearPoint(.66,0);
      if(canStand(x,z))return {x,z,lookX,lookZ,pitch:.08};
    }
    // Arrive on the curved courtyard walk, facing the opening in the arch.
    const [x,z]=robinsonPoint(-.45,-3.53),[lookX,lookZ]=robinsonPoint(0,3.5);
    if(canStand(x,z))return {x,z,lookX,lookZ,pitch:.07};
  }
  if(entry.id===hperId){
    const [x,z]=hperPoint(14,32),[lookX,lookZ]=hperPoint(8,8);
    return {x,z,lookX,lookZ,pitch:.045};
  }
  const building=entry.building,door=doorLocation(building),ring=building.ring;
  const pose=exteriorProfiles[building.id]?.view;
  if(pose&&canStand(pose[0],pose[1]))return {x:pose[0],z:pose[1],lookX:pose[2]??door.x,lookZ:pose[3]??door.z,pitch:pose[4]??.14};
  const a0=ring[door.index],b0=ring[(door.index+1)%ring.length];
  const area=ring.reduce((sum,p,i)=>{const q=ring[(i+1)%ring.length];return sum+p[0]*q[1]-q[0]*p[1];},0);
  const length=Math.hypot(b0[0]-a0[0],b0[1]-a0[1])||1,normal=(area<0?-1:1)/length;
  const nx=(b0[1]-a0[1])*normal,nz=(a0[0]-b0[0])*normal;
  const distance=Math.min(38,Math.max(14,Math.hypot(entry.rect.maxX-entry.rect.minX,entry.rect.maxZ-entry.rect.minZ)*.31));
  const targetX=door.x+nx*distance,targetZ=door.z+nz*distance,choices=[];
  function addCandidate({a,b,way}){
    const dx=b[0]-a[0],dz=b[1]-a[1];
    const t=Math.max(0,Math.min(1,((targetX-a[0])*dx+(targetZ-a[1])*dz)/(dx*dx+dz*dz||1)));
    const x=a[0]+dx*t,z=a[1]+dz*t,front=(x-door.x)*nx+(z-door.z)*nz;
    const score=Math.hypot(x-targetX,z-targetZ)+(front<1.5?22:0)+Math.max(0,distance*.67-Math.hypot(x-door.x,z-door.z))*2+(way.type==='steps'||way.bridge?8:0);
    choices.push({x,z,score,lookX:door.x,lookZ:door.z});
  }
  function reachable(){
    choices.sort((a,b)=>a.score-b.score);
    return choices.find(p=>!inPolygon(p.x,p.z,building)&&canStand(p.x,p.z));
  }
  sidewalkSegments.forEach(addCandidate);
  const sidewalk=reachable();
  if(sidewalk&&Math.hypot(sidewalk.x-door.x,sidewalk.z-door.z)<Math.max(46,distance*1.45))return sidewalk;
  choices.length=0;
  shoulders.forEach(addCandidate);
  const verge=reachable();
  const arrival=verge&&(!sidewalk||verge.score<sidewalk.score)?verge:sidewalk;
  if(arrival&&Math.hypot(arrival.x-door.x,arrival.z-door.z)<65)return arrival;
  // At the map boundary some parcels have no recorded approach inside the crop.
  // Try a clear line of sight on the entrance side before a remote street.
  for(const fraction of [1,.7,.45])for(const offset of [0,-.32,.32]){
    const x=door.x+distance*(nx*fraction-nz*offset),z=door.z+distance*(nz*fraction+nx*offset);
    if([1,.75,.5,.25].every(t=>{
      const px=door.x+(x-door.x)*t,pz=door.z+(z-door.z)*t;
      return !inPolygon(px,pz,building)&&canStand(px,pz);
    }))return {x,z,lookX:door.x,lookZ:door.z};
  }
  return arrival??null;
}

export function walkerRoutes(destinations, canStand) {
  // Leave the landmark arrival and its third-person camera room on the sidewalk.
  function nearArrival(a,b,length) {
    const dx=b[0]-a[0],dz=b[1]-a[1];
    return destinations.some(({viewX,viewZ})=>{
      const t=Math.max(0,Math.min(1,((viewX-a[0])*dx+(viewZ-a[1])*dz)/(length*length)));
      return Math.hypot(a[0]+t*dx-viewX,a[1]+t*dz-viewZ)<7;
    });
  }
  // These areas sit outside the landmark arrivals. Use the same surveyed
  // clear sidewalks for the library mall, music students, dorms and Greek Row.
  const districts=[
    ['Humanities and Social Sciences','Heading to Humanities'],
    ['Natalie L. Haslam Music Center','Heading to rehearsal','instrument'],
    ['Robinson Hall','Resident walking to Robinson Hall'],
    ['Delta Tau Delta Fraternity','Student on Fraternity Park Drive'],
    ['Art and Architecture','Carrying a studio portfolio','portfolio'],
    ['J.D. Tickle Engineering Building','Bringing plans to the engineering building','plans'],
    ['Stokely Hall','Heading back to Stokely'],
    ['Presidential Court Building','Walking to lunch'],
    ['Clement Hall','Resident heading home'],
    ['Volunteer Hall Apartments','Heading back from class'],
    ['RecSports (TRECS)','Walking to the rec center'],
    ['Magnolia Hall','Walking across West Campus'],
    ['Andy Holt Tower','Dropping off drawings','plans'],
    ['Perkins Hall','Heading to lab'],
    ['Laurel Residence Hall','Heading out from Laurel Hall'],
  ].map(([name,activity,carry])=>{
    const b=directory.find(entry=>entry.name===name);
    return b && {viewX:b.x,viewZ:b.z,activity,carry};
  }).filter(Boolean);
  const sidewalks = sidewalkSegments.filter(({a,b,way})=>{
    if(way.bridge || way.type==='steps' || way.layer>0)return false;
    const distance=Math.hypot(b[0]-a[0],b[1]-a[1]);
    return distance>=9 && distance<=85 && !nearArrival(a,b,distance);
  });
  const occupied=new Set();
  const clearLine=(a,b,side=0)=>{
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),count=Math.ceil(length/.32);
    const ox=-dz/length*side,oz=dx/length*side;
    for(let k=0;k<=count;k++)if(!canStand(a[0]+dx*k/count+ox,a[1]+dz*k/count+oz))return false;
    return true;
  };
  const placed=[...destinations,...districts].map(({viewX,viewZ,activity,carry})=>{
    const candidates=sidewalks.map(({a,b})=>({
      a,b,distance:((a[0]+b[0])*.5-viewX)**2+((a[1]+b[1])*.5-viewZ)**2,
    })).sort((a,b)=>a.distance-b.distance);
    // Test the nearest sidewalks first. Close spacing catches a post or
    // tree well between the way's two mapped endpoints.
    for(const {a,b} of candidates){
      if(occupied.has(a))continue;
      if(clearLine(a,b)){occupied.add(a);return {from:a,to:b,name:activity,carry};}
    }
    return null;
  }).filter(Boolean);
  return placed.concat(crowdRoutes(sidewalks,occupied,clearLine,placed.length));
}

// Everyday foot traffic spread over the whole campus: one walker in each
// busy block of sidewalk, and every third one walking and talking with a friend.
const crowdErrands=[
  ['Walking to class'],['Heading to the library'],['Coffee run'],['Back to the dorm'],
  ['Late for a lecture'],['On the way to lunch'],['Cutting across campus'],['Heading to office hours'],
  ['Carrying a studio portfolio','portfolio'],['Walking to practice'],['Off to the lab','plans'],['Meeting a friend'],
];
export const crowdCell=72;
export function crowdRoutes(sidewalks,occupied,clearLine,first=0){
  const cells=new Map();
  for(const segment of sidewalks){
    if(occupied.has(segment.a))continue;
    const x=(segment.a[0]+segment.b[0])/2,z=(segment.a[1]+segment.b[1])/2;
    const key=Math.floor(x/crowdCell)+','+Math.floor(z/crowdCell);
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(segment);
  }
  const routes=[];
  // Busy blocks first: a cell with several sidewalks is part of the core campus.
  const blocks=[...cells.entries()].filter(([,list])=>list.length>=3).sort(([a],[b])=>a<b?-1:a>b?1:0);
  for(const [n,[,list]] of blocks.entries()){
    // Prefer a longer walk near the middle of the list for a stable choice.
    const ordered=[...list].sort((p,q)=>Math.hypot(q.b[0]-q.a[0],q.b[1]-q.a[1])-Math.hypot(p.b[0]-p.a[0],p.b[1]-p.a[1]));
    const segment=ordered.find(({a,b})=>!occupied.has(a)&&clearLine(a,b));
    if(!segment)continue;
    occupied.add(segment.a);
    const [name,carry]=crowdErrands[n%crowdErrands.length];
    const index=first+routes.length;
    const pair=n%3===0&&clearLine(segment.a,segment.b,.42)&&clearLine(segment.a,segment.b,-.42);
    if(pair){
      routes.push({from:segment.a,to:segment.b,name:'Friends walking together',side:-.42,pairOf:index,crowd:true});
      routes.push({from:segment.a,to:segment.b,name:'Friends walking together',side:.42,pairOf:index,crowd:true});
    }else routes.push({from:segment.a,to:segment.b,name,carry,crowd:true});
  }
  return routes;
}

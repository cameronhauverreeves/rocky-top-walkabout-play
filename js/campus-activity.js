// Local metres along the modeled library approach and surveyed campus paths.
// Each beat has a duration, so different characters can share an encounter.
import { hillWalk } from './walk-route.js';
import { neylandApproach } from './neyland-walk.js';
import { hperPoint } from './hper.js';
import { walks as quarryWalks } from './quarry-amenities.js';

const length = (a,b) => Math.hypot(b[0]-a[0],b[1]-a[1]);

function route(name, points, options = {}) {
  return { name, points, speed:1.28, ...options };
}

// Move a pair to either side of a path. Compute the normal from the whole
// corner so the offsets stay on the same side when the pavement bends.
function offset(points, side) {
  return points.map(([x,z],i) => {
    const a=points[Math.max(0,i-1)], b=points[Math.min(points.length-1,i+1)];
    const distance=length(a,b)||1;
    return [x-(b[1]-a[1])*side/distance,z+(b[0]-a[0])*side/distance];
  });
}

export function libraryCycleRoute() {
  // The cyclist loops around the round pedestrian plaza beside the library.
  // At second 12 the westbound student waits on the edge to let them pass.
  const bike=[[49.85,-81.07],[63.53,-93.54],[67.67,-97.33],[67.01,-100.25],
    [67.28,-103.25],[68.48,-106.01],[70.47,-108.26],[73.07,-109.78],[76.01,-110.41],
    [79,-110.08],[81.74,-108.85],[83.96,-106.82],[85.52,-103.97],[86.02,-100.76],
    [85.43,-97.57],[83.47,-94.50],[81.30,-92.67],[78.25,-91.54],[75.01,-91.49],
    [71.94,-92.55],[69.40,-94.57],[67.67,-97.33],[63.53,-93.54],[49.85,-81.07]];
  const insideLane=offset(bike,.64);
  const start=insideLane[0],end=insideLane.at(-1);
  // Ease around the west turnaround on a half circle into the return lane.
  const cx=(start[0]+end[0])/2,cz=(start[1]+end[1])/2,rx=end[0]-cx,rz=end[1]-cz;
  for(let step=1;step<=6;step++){
    const a=step*Math.PI/6;
    insideLane.push([cx+rx*Math.cos(a)-rz*Math.sin(a),cz+rz*Math.cos(a)+rx*Math.sin(a)]);
  }
  return route('Cyclist circling the library plaza',insideLane,{speed:2.65,
    role:'cyclist',loop:true,cycle:36.4});
}

function hodgesPlaza() {
  const porch=[[64.56,-118.14],[65.66,-115.69],[67.58,-111.36],[68.63,-108.95]];
  const towardUnion=[[69.94,-107.79],...hillWalk.slice(7,26),[125.8,-151.8]];
  const towardMall=[[67.70,-106.08],[66.61,-103.37],[66.40,-100.10],[67.04,-97.71],...hillWalk.slice(0,3).reverse()];
  return [
    route('Students leaving Hodges · library to Union',[...offset(porch,-.44),...towardUnion],{
      speed:1.2,halfPeriod:91,voices:[[0,13]],gesture:'talk'}),
    route('Students leaving Hodges · waiting at the plaza',[...offset(porch,.44),...towardMall],{
      speed:1.2,halfPeriod:91,waits:{4:3.9},voices:[[0,13]],gesture:'talk'}),
    libraryCycleRoute(),
  ];
}

function campusActivities() {
  const stadiumWay=[[278.62,21.91],[290.62,11.49],[307.76,-3.38],[311.62,-6.76],[318.29,-12.48],
    [319.19,-13.25],[335.23,-26.98],[338.51,-30.41],[345.34,-37.72],[348.41,-42.21],
    [350.5,-43.04],[356.96,-48.25]];
  const gate21=neylandApproach.slice(49);
  const skybridge=[[283.50,-324.0],[291.22,-308.87]];
  const routes=hodgesPlaza();
  for(const [i,delay] of [0,6.3].entries()) {
    routes.push(route('Hesler skybridge crossing '+(i+1),offset(skybridge,i===0?1.76:-1.76),{
      floor:51.44,speed:i===0?1.05:1.20,offset:delay,halfPeriod:i===0?22:28,role:'skybridge'}));
  }
  routes.push(route('Walking into the HPER gym',[[12,35],[12,24],[12,9],[6,9],[-1.4,9]].map(([u,v])=>hperPoint(u,v)),{
    speed:1.18,offset:9,waits:{4:6},gesture:'bag'}));
  for(const [i,side] of [-.45,.45].entries()){
    routes.push(route('Fans walking Peyton Manning Pass '+(i+1),offset(stadiumWay,side),{
      role:'fan',speed:1.34,offset:40+i*.28,talking:true,gesture:'talk'}));
    routes.push(route('Friends arriving at Gate 21 '+(i+1),offset(gate21,side),{
      role:'fan',speed:1.20,offset:31+i*.25,waits:{[gate21.length-1]:8},talking:true,gesture:'wave'}));
  }
  const union=neylandApproach.slice(21,40);
  routes.push(route('Walking down from the Union',union,{role:'fan',speed:1.35,offset:16}));
  return routes;
}

function quarryActivities() {
  const clubhouse=[...quarryWalks[0].slice(1,-1).reverse(),...quarryWalks[1].slice(1)];
  // Turn back one metre short of the pool fence so both friends fit side by side.
  const poolWalk=[[-9.2,26.28],...quarryWalks[5].slice(1)];
  const entranceWalk=quarryWalks[10];
  const buildingOne=quarryWalks[6].slice(0,4);
  return [
    route('Neighbors leaving the clubhouse',offset(clubhouse,-.37),{speed:1.12,offset:16,talking:true,gesture:'talk'}),
    route('Neighbors leaving the clubhouse',offset(clubhouse,.37),{speed:1.12,offset:16.2,talking:true,gesture:'talk'}),
    route('Resident returning to Building 1',buildingOne,{speed:1.27,offset:12,waits:{3:5}}),
    ...[-.38,.38].map((side,i)=>route('Fans meeting near the pool',offset(poolWalk,side),{
      role:'fan',speed:1.19,offset:7+i*.3,waits:{2:7},talking:true,gesture:'talk'})),
    route('Resident walking home from Cherokee Trail',entranceWalk,{speed:1.31,offset:12}),
  ];
}

export function activityRoutes(paths, quarry) {
  const quarryNames=['Resident by the clubhouse','Walker beside the recreation courtyard'];
  const neighborhood = paths.map((path,i)=>{
    // Friends share one timetable and walk on either side of the line.
    const k=path.pairOf??i,speed=1.12+(k%4)*.08,friends=!!path.side;
    return route(path.name||(quarry&&quarryNames[i])||'Campus student',friends?offset([path.from,path.to],path.side):[path.from,path.to],{
      carry:path.carry,waits:path.name?{1:2+k%5}:undefined,talking:friends,crowd:path.crowd,
      mappedSidewalk:true,speed,offset:(.37*k+.34)%1*length(path.from,path.to)/speed,
      gesture:friends?'talk':i%3===1?'bag':null});
  });
  return neighborhood.concat(quarry?quarryActivities():campusActivities());
}

// A route has a timed outward trip, a rest at the destination, and (for
// pedestrians) a walk home. Two people can keep the same appointment even
// when their paths split or one pauses to let a bike through.
export function prepareActivity(route, floorHeight, groundContactY, {defer=false}={}) {
  const legs=[], {points,speed}=route;
  let elapsed=0;
  for(let i=0;i<points.length;i++) {
    const a=points[i], b=points[i+1], last=legs.at(-1);
    const hold=route.waits?.[i]??0;
    if(hold) {
      legs.push({a,b:a,distance:0,start:elapsed,end:elapsed+hold,angle:last?.angle??0,heights:[]});
      elapsed+=hold;
    }
    if(!b) break;
    const d=length(a,b); if(d<.001)continue;
    legs.push({a,b,distance:d,start:elapsed,end:elapsed+d/speed,angle:Math.atan2(b[0]-a[0],b[1]-a[1]),heights:[]});
    elapsed=legs.at(-1).end;
  }
  const prepared={...route,legs,duration:elapsed,half:Math.max(elapsed+(route.mappedSidewalk?0:1.4),route.halfPeriod||0),ready:false};
  // Ground heights are the costly part. A deferred route fills them later,
  // when the walker first comes near enough to be seen.
  prepared.fillHeights=()=>{
    if(prepared.ready)return;
    let previousY;
    for(const leg of legs){
      const {a,b,distance}=leg;
      if(!distance){
        const last=legs[legs.indexOf(leg)-1];
        leg.heights=[last?.heights.at(-1)??route.floor??floorHeight(...a)];
        continue;
      }
      const count=Math.max(1,Math.ceil(distance/(route.mappedSidewalk ? .85 : 1.0)));
      leg.heights=[];
      for(let j=0;j<=count;j++) {
        const t=j/count,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t;
        const y=route.floor??floorHeight(x,z,previousY);
        previousY=route.mappedSidewalk?groundContactY(x,z,y):y;
        leg.heights.push(previousY);
      }
    }
    prepared.ready=true;
  };
  if(!defer)prepared.fillHeights();
  return prepared;
}

export function sampleActivity(route,time,out) {
  const period=route.loop?(route.cycle||route.duration):2*route.half;
  const clock=((time+(route.offset||0))%period+period)%period;
  const reverse=!route.loop&&clock>route.half;
  const local=route.loop ? clock*route.duration/period : reverse?period-clock:clock;
  const leg=route.legs.find(leg=>local<=leg.end)||route.legs.at(-1);
  const progress=Math.max(0,Math.min(1,(local-leg.start)/(leg.end-leg.start)));
  const inMotion=leg.distance>0&&local<route.duration;
  out.x=leg.a[0]+(leg.b[0]-leg.a[0])*progress;
  out.z=leg.a[1]+(leg.b[1]-leg.a[1])*progress;
  const index=progress*(leg.heights.length-1),j=Math.floor(index);
  out.y=leg.heights[j]+((leg.heights[j+1]??leg.heights[j])-leg.heights[j])*(index-j);
  out.heading=leg.angle+(reverse?Math.PI:0);
  out.moving=inMotion;
  out.talking=!!route.talking||!!route.voices?.some(([start,end])=>local>=start&&local<=end);
  return out;
}

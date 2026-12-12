// The race starts are world locations. Clock time begins on the first
// checkpoint, including a first scooter pickup anywhere on the map.
import { deliveryDefinitions } from './campus-deliveries.js';
import { gate21Point, stadiumEntrySurface } from './neyland-entry.js';
import { neylandApproach } from './neyland-walk.js';
import { sealCenter as seal } from './seal-plaza.js';
import { hillWalk } from './walk-route.js';
import { trailPoints } from './quarry-connection.js';
import { campusWays } from './campus-ways.js';

const robinson = deliveryDefinitions.find(d => d.id === 'game-ball').handoff.route;
const field = [451.205,-109.995];
// About 70 seconds of uninterrupted running. Leave room to mount the
// Hodges bike, steer around the plaza and take a few four-second hits.
const kickoff = 100;
const slice = (line,first,last) => line.slice(first,last+1);
const last = hillWalk.length-1;
export const tagRadius=.89;

function gate(label,cleared,route,radius = 3.6,extras) {
  const [x,z] = route.at(-1), [ax,az] = route.at(-2);
  return { label,cleared,route,x,z,marker:'race',radius,heading:Math.atan2(x-ax,z-az),...extras };
}

const activities = [
  {
    id:'scooter-heist', title:'The Great Scooter Heist', limit:90,
    description:'Grab five different scooters. Your first pickup starts the 90-second clock. Steal from a student for 6 extra seconds.',
    steps:Array.from({length:5},(_,i)=>gate(
      i ? 'Swap to another scooter' : 'Grab your first scooter',
      ['One down. Four to go!', 'Two scooters. Zero paperwork.', 'Three! Campus record in sight.', 'Four! One more ride.', 'Five scooters. Somebody call parking services.'][i],
      slice(neylandApproach,0,1),3,{marker:'scooter',heist:true}))
  },
  {
    id:'storm-field', title:'Storm the Field', foot:true,
    description:'Sprint through Gate 21 to midfield on foot. Dodge the roving stewards in lime vests. Each tag costs 6 seconds.',
    steps:[
      gate('Start on foot at Gate 21','Go! Dodge the stewards.',neylandApproach.slice(-3)),
      gate('Through the tunnel to the sideline','On the field! Head for the T.',[gate21Point(0),gate21Point(90)],3.5,{y:22.15}),
      gate('Reach the Power T at midfield','Touchdown!',[gate21Point(90),field],4,{y:22.15})
    ]
  },
  {
    id:'floor-lava', title:'The Floor Is Lava',
    description:'Cross campus from Robinson to the pedestrian bridge. Grass burns your last checkpoint. Follow the pavement. On wheels, you can hop short gaps.',
    steps:[
      gate('Start outside Robinson Hall','Grass is lava! Stick to the paths.',slice(robinson,1,3)),
      gate('Follow Andy Holt toward HPER','First safe spot!',slice(robinson,3,24)),
      gate('Cross Ped Walkway to Hodges','Last stretch. Stay off the grass!',slice(robinson,24,robinson.length-neylandApproach.length-1)),
      gate('Reach the pedestrian bridge','Cool soles, Davy.',hillWalk.slice(0,38),5,{y:36.78})
    ]
  },
  {
    id:'game-day-chaos', title:'Game Day Chaos', limit:kickoff,
    description:'Beat kickoff from Hodges to Gate 21. A bike helps. Each fan you hit costs 4 seconds.',
    steps:[
      gate('Start on Ped Walkway at Hodges',kickoff+' seconds until kickoff!',[robinson[robinson.length-neylandApproach.length-2],neylandApproach[0]]),
      gate('Pass the cheering section','It’s getting crowded.',slice(neylandApproach,0,20),4),
      gate('Cross at Phillip Fulmer Way','Gate 21 is just ahead!',slice(neylandApproach,20,45),4),
      gate('Make it to Gate 21','Just in time for kickoff!',neylandApproach.slice(45),5)
    ]
  },
  {
    id:'seal-curse', title:'The Seal Curse',
    description:'Step on the University Seal. Outrun a swarm of flying exams up the Hill before bad luck catches you. Get to Ayres to break the curse.',
    steps:[
      gate('Step onto the University Seal','Cursed! Run before the exams catch you.',[hillWalk[11],seal],2.3),
      gate('Escape over the bridge','The exams are still coming!',[seal,...hillWalk.slice(12,38)],5,{y:36.78}),
      gate('Beat the curse to Ayres Hall','Curse lifted. Straight A’s!',slice(hillWalk,37,last))
    ]
  },
  {
    id:'late-for-class', title:'Late for Class', limit:420,
    description:'Race from Quarry Trail to Ayres in seven minutes. For a shorter approach, visit Quarry Trail from the map, grab a scooter and tap “Late for Class”. The clock starts on Cherokee Trail.',
    steps:[
      // After crossing from the property the northbound player passes this
      // point on the same road, 7 metres beyond the district boundary.
      gate('Find the start on Cherokee Trail','Class starts in 7 minutes!', [trailPoints[142],trailPoints[141]],6),
      gate('Follow the road over Henley Bridge','Turn left at the end of the bridge!',trailPoints.slice(0,142).reverse(),8),
      // Stay between the rails all the way up the Hill steps. The crossing
      // with Circle Drive is on another level. Finish at Ayres' north walk.
      gate('Make it to Ayres before the bell','Made it before roll call!',[
        [348.47,-459.08],[346.24,-454.35],[345.72,-449.74],[346.33,-444.72],
        [347.8,-438.83],[350.07,-431.85],[351.48,-425.83],[352.22,-423.94],[353.44,-407.99]
      ],5)
    ]
  },
];

export const sidequests = activities.map(q=>({
  ...q,sidequest:true,timed:true,startMode:q.foot?'walk':'scooter',
  start:q.steps[0].route[0],lookAt:q.steps[0].route[1]
}));

// Both clocks exclude the approach. A completed trip always earns bronze.
// Faster ground routes can win silver and gold.
export const medalTimes = {
  'game-ball':[105,180], 'lost-notebook':[14,27], 'birdie-duty':[47,95],
  'hot-coffee':[42,90], 'strip-chase':[55,115], 'smokeys-sprint':[16,24],
  'hilltop-postcards':[55,105], 'scooter-heist':[43,68], 'floor-lava':[85,165],
  'game-day-chaos':[45,70], 'storm-field':[31,46], 'seal-curse':[45,78],
  // The 4.27 km scooter route includes several tight turns and the Hill climb.
  'late-for-class':[340,380]
};
export function medalFor(id,time) {
  if (!Number.isFinite(time) || time<=0) return 'Bronze';
  const [gold,silver] = medalTimes[id];
  return time <= gold ? 'Gold' : time <= silver ? 'Silver' : 'Bronze';
}

// Rendering and collision use this same parametric lane. The steward
// never sweeps the full width of the tunnel, leaving an open passing side.
function lane(point,next,radius,speed,phase) {
  const dx=next[0]-point[0],dz=next[1]-point[1],length=Math.hypot(dx,dz);
  return {x:point[0],z:point[1],nx:-dz/length,nz:dx/length,radius,speed,phase};
}
const hazards = {
  'storm-field':[22,39,58,72,99,110,124,134].map((d,i)=>
    lane(gate21Point(d),gate21Point(d+1),i<4?1.7:4,.95+(i%3)*.24,i*3.52)),
  'game-day-chaos':[1,3,13,18,22,26,27,31,34,39,43,46,48,51,52,53,54].map((n,i)=>
    lane(neylandApproach[n],neylandApproach[n+1],i<11?1.45:2.45,1.2+(i%4)*.19,i*3.23))
};
export function hazardPoses(id,time) {
  return hazards[id]?.map(({x,z,nx,nz,radius,speed,phase})=>{
    const t=time*speed+phase, d=Math.sin(t)*radius;
    return {x:x+nx*d,z:z+nz*d,yaw:Math.atan2(nx,nz)+(Math.cos(t)<0?Math.PI:0),stride:t*5};
  }) ?? [];
}

export function hazardHeight(id,x,z,heightAt) {
  return id==='storm-field' ? stadiumEntrySurface(x,z)??22.15 : heightAt(x,z);
}

function checkCrowd(run,pose) {
  const {id,motionTime,last,hazards:before}=run;
  const {x,z,y,heightAt}=pose;
  run.hazards=hazardPoses(id,motionTime);
  const contacts=[];
  let tag=-1;
  // Sweep relative motion between frames. A boosted rider can cover the
  // entire diameter of a fan's ring in one frame. Never sweep a teleport.
  const sweep=before && last && Math.hypot(x-last.x,z-last.z)<4;
  run.hazards.forEach((p,i)=>{
    const dx=x-p.x,dz=z-p.z;
    const inside=Math.hypot(dx,dz)<tagRadius;
    if (!inside && !sweep) return;
    let t=0;
    if (!inside) {
      const vx=last.x-before[i].x-dx, vz=last.z-before[i].z-dz;
      const length2=vx*vx+vz*vz;
      if (!length2) return;
      t=Math.min(1,Math.max(0,-(dx*vx+dz*vz)/length2));
      if (Math.hypot(dx+t*vx,dz+t*vz)>=tagRadius) return;
    }
    // Match the visible actor's floor, especially near bridges and tunnels.
    if (heightAt && Number.isFinite(y)) {
      const playerY=t && Number.isFinite(last.y) ? y+t*(last.y-y) : y;
      if (Math.abs(playerY-hazardHeight(id,p.x,p.z,heightAt))>1.65) return;
    }
    if (inside) contacts.push(i);
    if (tag<0 && !run.contacts?.includes(i)) tag=i;
  });
  run.contacts=contacts;
  if (tag<0 || motionTime<(run.immuneUntil??0)) return null;
  run.immuneUntil=motionTime+1.6;
  run.tag=tag;
  run.elapsed+=id==='storm-field'?6:4;
  return event(run,id==='storm-field'?'Tagged! +6 seconds':'Foam finger to the face! +4 seconds');
}

// Reward a passing steal without sending players after a distant moving
// target when a parked scooter is just as close. In pickup range, match E.
export function heistSuggestion(run,origin,candidates) {
  let best,score=Infinity;
  for (const r of candidates) {
    if (r.kind!=='scooter' || run.taken?.includes(r.id) || run.held===r.id) continue;
    const distance=Math.hypot(r.x-origin.x,r.z-origin.z);
    const accessible=withinPickupRange(origin,r);
    const moving=r.occupied ? Math.min(22,distance*.25-5) : 0;
    const wrongLevel=distance<5 && Math.abs(origin.floorY-r.y)>1.15;
    const cost=accessible ? distance-30 : distance+moving+(wrongLevel?25:0)-(r.id===run.suggested?6:0);
    if (cost<score) { best=r;score=cost; }
  }
  run.suggested=best?.id;
  return best;
}
function withinPickupRange(origin,ride) {
  return origin && ride && Math.hypot(ride.x-origin.x,ride.z-origin.z)<=(ride.occupied?4:3.2)
    && !(Math.abs(origin.floorY-ride.y)>1.15);
}

// Parked scooters sit just off the path network. Route via a nearby path
// node with a clear last stretch, never through the wall of a nearby building.
export function parkedRideApproach(origin,ride,mode,approach,canStand=()=>true) {
  const end=[ride.x,ride.z];
  const nodes=new Map();
  const radius=Math.min(40,Math.hypot(origin[0]-ride.x,origin[1]-ride.z)*.5);
  for (const way of campusWays) {
    if (!['footway','steps','path','pedestrian','cycleway','living_street'].includes(way.type)
      || ['private','no'].includes(way.tags?.access) || way.tags?.indoor==='yes' || way.tags?.foot==='no') continue;
    for (const point of way.points) {
      const gap=Math.hypot(point[0]-ride.x,point[1]-ride.z);
      if (gap<=radius) nodes.set(point.join(),{point,gap});
    }
  }
  const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  function visible(a,b) {
    const steps=Math.max(1,Math.ceil(distance(a,b)/.5));
    for (let i=1;i<=steps;i++) {
      if (!canStand(a[0]+(b[0]-a[0])*i/steps,a[1]+(b[1]-a[1])*i/steps)) return false;
    }
    return true;
  }
  if (distance(origin,end)<18 && visible(origin,end)) return [origin,end];
  // Some paths (including the one at Aquatic) are disconnected stubs.
  // Try nearby alternatives, bounding the work when a rider is off-network.
  const nearest=[...nodes.values()].sort((a,b)=>a.gap-b.gap);
  for (const join of nearest.slice(0,5)) {
    if (!visible(end,join.point)) continue;
    const path=approach(origin,{route:[join.point]},false,mode);
    if (!path.length) continue;
    // At Andy Holt, the walking network sends you around a block just to
    // reach the opposite sidewalk. Cross a short, clear gap instead.
    let walked=0;
    for (let i=1;i<path.length;i++) {
      walked+=distance(path[i-1],path[i]);
      const direct=distance(origin,path[i]);
      if (direct<20 && walked>direct+25 && visible(origin,path[i])) {
        return [origin,...path.slice(i),end];
      }
    }
    return [...path,end];
  }
  return [];
}

const event = (run,label,type='challenge') => ({type,id:run.id,label});
function reset(run,label) {
  for (const key of Object.keys(run)) if(key!=='id') delete run[key];
  Object.assign(run,{step:0,elapsed:0});
  return event(run,label,'reset');
}

export function playSidequest(challenge,run,pose,dt,advance) {
  const {id,steps,limit,foot}=challenge;
  const {x,z,y,mode,rideId,grounded,surface}=pose;
  const step=steps[run.step];
  if (mode==='fly' || foot && mode!=='walk')
    return run.step ? reset(run,foot?'Run the field on foot. Back to Gate 21!':'Stay on the ground. Try again!') : null;
  if (!run.step && grounded===false && !step.heist) return null;
  // A failed run while stationary on the Seal must not restart every
  // frame. Re-arm once Davy has stepped clear of the stone.
  if (run.leaveSeal) {
    if (Math.hypot(x-step.x,z-step.z) <= step.radius) return null;
    delete run.leaveSeal;
  }
  let penalty=null;
  if (run.step) {
    const prev=run.last;
    // A moving scooter pickup can pull the player up to four metres.
    if (prev && Math.hypot(x-prev.x,z-prev.z)>4.5+dt*40) return reset(run,'Stay on the course. Try again!');
    run.elapsed+=dt;
    run.motionTime=(run.motionTime??0)+Math.min(.1,dt);
    if (hazards[id]) penalty=checkCrowd(run,pose);
    if (limit && run.elapsed>limit+(run.bonus??0)) return reset(run,id==='late-for-class'?'Missed the bell! Restart at Quarry Trail.':
      id==='scooter-heist'?'Time’s up. Grab a different scooter to retry.':'Missed kickoff! Try again at Hodges.');
  }
  run.last={x,z,y};

  if (step.heist) {
    const previous=run.held;
    run.held = mode==='scooter' ? rideId : null;
    // Starting the challenge already on a scooter isn't a pickup.
    if (previous===undefined || !run.held || previous===run.held) return null;
    run.taken??=[];
    if (run.taken.includes(rideId)) return event(run,'Already counted. Find a different scooter.');
    run.taken.push(rideId);
    const bonus=run.occupied?.has(rideId);
    if (bonus) run.bonus=(run.bonus??0)+6;
    const result=advance();
    if (bonus && result.type==='step') result.label+=' +6 seconds!';
    return result;
  }

  if (run.step && id==='floor-lava') {
    const hot=grounded!==false && surface==='grass';
    // Ignore single-frame seams at the edge of a curb.
    run.burn=hot?(run.burn??0)+dt:0;
    if (!hot) run.scorched=false;
    if (run.burn>.12 && !run.scorched) {
      run.scorched=true;
      run.step--;
      if (!run.step) return reset(run,'Hot feet! Try again at Robinson.');
      return event(run,'Hot feet! Go back one checkpoint.');
    }
    if (hot) return null;
  }
  if (run.step && id==='seal-curse') {
    // The curse pursues Davy's footprints rather than cutting through buildings.
    const curse=run.curse;
    const distance=Math.hypot(x-curse.x,z-curse.z);
    curse.gap=Math.min(36,curse.gap + (distance>.4 ? distance:0) - dt*3.35);
    if (distance>.4) {
      curse.path.push({x,z,y});
      if (curse.path.length>96) curse.path.shift();
      Object.assign(curse,{x,z,y});
    }
    if (curse.gap<=0) {
      const start=steps[0];
      const onSeal=Math.hypot(x-start.x,z-start.z)<=start.radius;
      const loss=reset(run,onSeal ? 'Caught! Step off the Seal and back on to retry.' : 'Caught! Return to the Seal to retry.');
      if (onSeal) run.leaveSeal=true;
      return loss;
    }
  }
  if (step.y!==undefined && Math.abs(y-step.y)>2) return penalty;
  if (Math.hypot(x-step.x,z-step.z)>step.radius) return penalty;
  if (!run.step && id==='seal-curse') {
    run.curse={gap:27,path:[{x,z,y}],x,z,y};
    run.motionTime=0;
  }
  const result=advance();
  if (penalty && result.type==='step') result.label=penalty.label+' · '+result.label;
  return result;
}

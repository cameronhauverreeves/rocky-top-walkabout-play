// The race starts are world locations. Clock time begins on the first
// checkpoint, including a first scooter pickup anywhere on the map.
import { deliveryDefinitions } from './campus-deliveries.js';
import { gate21Point, stadiumEntrySurface } from './neyland-entry.js';
import { neylandApproach } from './neyland-walk.js';
import { sealCenter as seal } from './seal-plaza.js';
import { startCurse, freezeExams, pursueExams } from './seal-curse.js';
import { hillWalk } from './walk-route.js';
import { trailPoints } from './quarry-connection.js';
import { campusWays } from './campus-ways.js';
import { makePath, along } from './campus-surfaces.js';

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

// Wide approach gates keep the bridge race moving. Thread the smaller
// checker flags for a time bonus without making a wide turn a missed gate.
const classLegs=[
  [141,114,'Follow Cherokee Trail'],
  [114,76,'Turn onto Scottish Pike'],
  [76,48,'Reach West Blount Avenue'],
  [48,32,'Turn toward the river'],
  [32,8,'Take the Henley Bridge ramp'],
  [8,0,'Cross Henley Bridge'],
];
const activities = [
  {
    id:'scooter-heist', title:'The Great Scooter Heist', limit:90,
    description:'Swap through five scooters in 90 seconds. Steal a moving one for 6 extra seconds.',
    steps:Array.from({length:5},(_,i)=>gate(
      i ? 'Swap to another scooter' : 'Grab your first scooter',
      ['One down. Four to go!', 'Two scooters. Zero paperwork.', 'Three! Campus record in sight.', 'Four! One more ride.', 'Five scooters. Somebody call parking services.'][i],
      slice(neylandApproach,0,1),3,{marker:'scooter',heist:true}))
  },
  {
    id:'storm-field', title:'Storm the Field', foot:true,
    description:'Sprint from Gate 21 to the Power T. Skim the gold rings to save time. A tag costs 6 seconds.',
    steps:[
      gate('Start on foot at Gate 21','Skim gold −1s · Red tag +6s',neylandApproach.slice(-3)),
      gate('Run through the tunnel','On the field! Head for the T.',[gate21Point(0),gate21Point(90)],3.5,{y:22.15}),
      gate('Reach the Power T at midfield','Touchdown!',[gate21Point(90),field],4,{y:22.15})
    ]
  },
  {
    id:'floor-lava', title:'The Floor Is Lava',
    description:'Race from Robinson to the bridge. Grass fills the heat gauge. Overheat and lose 5 seconds, or stay cool and save 2 per flag.',
    steps:[
      gate('Find the Robinson Hall start','Stay cool · Overheating adds 5s',slice(robinson,1,3)),
      gate('Follow Andy Holt to HPER','HPER',slice(robinson,3,24)),
      gate('Pass Brown Hall','Brown Hall',slice(robinson,24,35)),
      gate('Reach Hodges Library','Hodges',slice(robinson,35,robinson.length-neylandApproach.length-1)),
      gate('Pass the University Seal','Ped Walkway',hillWalk.slice(0,12)),
      gate('Finish on the bridge','Cool soles, Davy!',hillWalk.slice(11,38),5,{y:36.78})
    ]
  },
  {
    id:'game-day-chaos', title:'Game Day Chaos', limit:kickoff,
    description:'Get from Hodges to Gate 21 in 100 seconds. Skim gold to gain a second. Hitting a fan costs 4.',
    steps:[
      gate('Start on Ped Walkway at Hodges','Skim gold +1s · Hit red −4s',[robinson[robinson.length-neylandApproach.length-2],neylandApproach[0]]),
      gate('Pass the cheering section','It’s getting crowded.',slice(neylandApproach,0,20),4),
      gate('Cross at Phillip Fulmer Way','Gate 21 is just ahead!',slice(neylandApproach,20,45),4),
      gate('Make it to Gate 21','Just in time for kickoff!',neylandApproach.slice(45),5)
    ]
  },
  {
    id:'seal-curse', title:'The Seal Curse',
    description:'Step on the Seal. Outrun the flying exams to Ayres Hall. The bridge freezes them for 4 seconds.',
    steps:[
      gate('Step onto the University Seal','Outrun the exams!',[hillWalk[11],seal],2.3),
      gate('Escape over the bridge','Bridge shield! Exams frozen for 4s.',[seal,...hillWalk.slice(12,38)],5,{y:36.78}),
      gate('Beat the curse to Ayres Hall','Curse lifted. Straight A’s!',slice(hillWalk,37,last))
    ]
  },
  {
    id:'late-for-class', title:'Late for Class', limit:420,
    description:'Ride from Quarry Trail to Ayres in 7 minutes. Split each pair of flags to add 5 seconds to the bell.',
    steps:[
      // After crossing from the property the northbound player passes this
      // point on the same road, 7 metres beyond the district boundary.
      gate('Find the start on Cherokee Trail','Class starts in 7 minutes!', [trailPoints[142],trailPoints[141]],6),
      ...classLegs.map(([from,to,label])=>gate(label,'Checkpoint cleared',trailPoints.slice(to,from+1).reverse(),10,{timeGate:true,halfWidth:to===8?1:2.8})),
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
  steps:q.steps.map((s,i)=>({...s,sign:s.heist?'SWAP':!i?'START':i===q.steps.length-1?'FINISH':
    s.timeGate?'+5 SEC':q.id==='seal-curse'?'FREEZE':q.id==='storm-field'?'FIELD':'GATE '+i})),
  start:q.steps[0].route[0],lookAt:q.steps[0].route[1]
}));

// Both clocks exclude the approach. A completed trip always earns bronze.
// Faster ground routes can win silver and gold.
export const medalTimes = {
  'game-ball':[105,180], 'lost-notebook':[14,27], 'birdie-duty':[47,95],
  'hot-coffee':[42,90], 'strip-chase':[55,115], 'smokeys-sprint':[16,24],
  'hilltop-postcards':[55,105], 'scooter-heist':[43,68], 'floor-lava':[105,200],
  'game-day-chaos':[45,70], 'storm-field':[31,46], 'seal-curse':[54,82],
  // The 4.27 km scooter route includes several tight turns and the Hill climb.
  'late-for-class':[340,380]
};
export function medalFor(id,time) {
  if (!Number.isFinite(time) || time<=0) return 'Bronze';
  const [gold,silver] = medalTimes[id];
  return time <= gold ? 'Gold' : time <= silver ? 'Silver' : 'Bronze';
}

// Leave the first boost, checkpoints and sharpest bends clear. Teach
// the timing on straight pavement before adding a few quicker crossings.
const tunnel=makePath({points:[gate21Point(0),field]});
const approach=makePath({points:neylandApproach});
export const dodgeRadius=1.7;
const hazards = {
  'storm-field':[22,39,58,72,99,110,124,134].map((d,i)=>({
    ...along(tunnel,d),radius:i<4?1.7:3,speed:.83+(i%3)*.16,phase:i*3.52
  })),
  'game-day-chaos':[14,70,94,121,157,179,201,222,261,298,321,375].map((d,i)=>({
    ...along(approach,d),radius:d<270?1.55:2.25,speed:.97+(i%4)*.14,phase:i*2.22
  }))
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
  if(!(pose.dt>0))return null;
  const {id,motionTime,last,hazards:before}=run;
  const {x,z,y,heightAt}=pose;
  run.hazards=hazardPoses(id,motionTime);
  const spent=run.spent??=[];
  const contacts=[];
  let tag=-1, dodge=-1;
  // Sweep relative motion between frames. A boosted rider can cover the
  // entire diameter of a fan's ring in one frame. Never sweep a teleport.
  const frame=Math.min(.1,pose.dt);
  const sweep=before && last && Math.hypot(x-last.x,z-last.z)<40*frame+.1;
  if(!sweep)run.passing=null;
  run.hazards.forEach((p,i)=>{
    const dx=x-p.x,dz=z-p.z;
    const gap=Math.hypot(dx,dz),inside=gap<tagRadius;
    if (!inside && !sweep) return;
    let t=0,nearest=gap;
    if (!inside) {
      const vx=last.x-before[i].x-dx, vz=last.z-before[i].z-dz;
      const length2=vx*vx+vz*vz;
      if (!length2) return;
      t=Math.min(1,Math.max(0,-(dx*vx+dz*vz)/length2));
      nearest=Math.hypot(dx+t*vx,dz+t*vz);
      if (nearest>dodgeRadius && run.passing!==i) return;
    }
    // Match the visible actor's floor, especially near bridges and tunnels.
    if (heightAt && Number.isFinite(y)) {
      const playerY=t && Number.isFinite(last.y) ? y+t*(last.y-y) : y;
      if (Math.abs(playerY-hazardHeight(id,p.x,p.z,heightAt))>1.65) {
        if(run.passing===i)run.passing=null;
        return;
      }
    }
    if(nearest<tagRadius){
      spent[i]=true;
      if(run.passing===i)run.passing=null;
      if (inside) contacts.push(i);
      if (tag<0 && !run.contacts?.includes(i)) tag=i;
      return;
    }
    // The lane's forward axis is fixed as the fan moves sideways. Only
    // crossing it toward the finish can score, and only after clearing
    // the red zone. A fan sweeping past a stationary player never pays.
    if(spent[i])return;
    const lane=hazards[id][i],{nx,nz}=lane;
    const from=(last.x-lane.x)*nz-(last.z-lane.z)*nx;
    const forward=(x-lane.x)*nz-(z-lane.z)*nx;
    if(from<0 && forward>=0) {
      const f=-from/(forward-from);
      const at=motionTime-(1-f)*frame;
      const across=(last.x+f*(x-last.x)-lane.x)*nx+(last.z+f*(z-last.z)-lane.z)*nz;
      const offset=Math.sin(lane.speed*at+lane.phase)*lane.radius;
      if(Math.abs(across-offset)<=dodgeRadius)run.passing=i;
    }
    if(run.passing!==i)return;
    if(forward<0 || forward<from-.01 || pose.grounded===false)run.passing=null;
    else if(forward>=tagRadius) {
      run.passing=null;
      spent[i]=true;
      dodge=i;
    }
  });
  run.contacts=contacts;
  const field=id==='storm-field';
  if(tag>=0 && motionTime>=(run.immuneUntil??0)){
    run.immuneUntil=motionTime+1.6;
    run.tag=tag;
    run.tags=(run.tags??0)+1;
    run.streak=0;
    const seconds=field?6:4;
    run.elapsed+=seconds;
    return {...event(run,field?'Tagged! +6s':'Fan hit! −4s'),crowd:'hit',seconds};
  }
  if(dodge>=0) {
    run.dodge=dodge;
    run.dodgeAt=motionTime;
    run.dodges=(run.dodges??0)+1;
    run.streak=(run.streak??0)+1;
    run.bestStreak=Math.max(run.bestStreak??0,run.streak);
    // A boosted scooter can earn a second at the first fan before the
    // countdown even ticks. Let that credit carry into the rest of the race.
    run.elapsed-=1;
    const cue=run.streak>1?'Dodge ×'+run.streak+' · ':'Close dodge! ';
    return {...event(run,cue+(field?'−1s':'+1s')),crowd:'dodge',seconds:-1};
  }
  return null;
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
// Keep just the scorecard when the active run is cleared. Scene objects,
// route histories and the rider lookup never need to survive a finish.
function scorecard({step,elapsed,curse,bonus=0,burns=0,clean=0,dodges=0,tags=0}) {
  return {step,elapsed,bonus,burns,clean,dodges,tags,tightest:curse?.tightest??curse?.gap};
}
function reset(run,label,failed=false) {
  const result=failed ? {failed:true,stats:scorecard(run)} : {};
  for (const key of Object.keys(run)) if(key!=='id') delete run[key];
  Object.assign(run,{step:0,elapsed:0});
  return {...event(run,label,'reset'),...result};
}

export function playSidequest(challenge,run,pose,dt,advance) {
  const {id,steps,limit,foot}=challenge;
  const {x,z,y,mode,rideId,grounded,surface}=pose;
  const step=steps[run.step];
  // A retry places the player back on their own starting spot. Give them
  // time to orient the camera and find the stick before starting the clock.
  const ready=run.readyOrigin;
  if(ready) {
    const moved=Math.hypot(x-ready.x,z-ready.z);
    if(moved<.1)return null;
    if(moved>4 || mode==='fly')delete run.readyOrigin;
  }
  function clearGate(){
    const result=advance();
    if(result.type==='complete')result.stats=scorecard(run);
    return result;
  }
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
      id==='scooter-heist'?'Time’s up. Grab a different scooter to retry.':'Missed kickoff! Try again at Hodges.',true);
  }
  const before=run.last;
  run.last={x,z,y};

  if (step.heist) {
    const previous=run.held;
    run.held = mode==='scooter' ? rideId : null;
    // Starting the challenge already on a scooter isn't a pickup.
    if (previous===undefined || !run.held || previous===run.held) return null;
    run.taken??=[];
    if (run.taken.includes(rideId)) return event(run,'Already counted. Find a different scooter.');
    run.taken.push(rideId);
    const bonus=run.stolenId===rideId || run.occupied?.has(rideId);
    run.stolenId=null;
    if (bonus) run.bonus=(run.bonus??0)+6;
    const result=clearGate();
    if (result.type==='step') result.label=bonus?'Stolen! +6s on the clock':run.step===4?'One scooter left!':run.step+' of 5 scooters';
    return result;
  }

  if (run.step && id==='floor-lava') {
    // Shortcuts are a risk, not a checkpoint reset. Airborne hops avoid
    // heating up, but can't instantly erase a bad landing.
    const hot=grounded!==false && surface==='grass';
    run.cooling=!hot;
    run.heat=Math.max(0,Math.min(1,(run.heat??0)+(hot?dt/.72:-dt*1.9)));
    // One burn per crossing. Give players time to steer back onto pavement
    // without a stream of penalties while they're looking for an exit.
    if(!run.heat)run.overheated=false;
    if (run.heat>=1 && !run.overheated) {
      run.overheated=true;
      run.burns=(run.burns??0)+1;
      run.singed=true;
      run.elapsed+=5;
      run.burnAt=run.motionTime;
      penalty={...event(run,'Hot feet! +5s'),bad:true};
    }
  }
  if (run.step && id==='seal-curse') {
    pursueExams(run.curse,pose,run.step,step,dt);
    if (run.curse.gap<=0) {
      const start=steps[0];
      const onSeal=Math.hypot(x-start.x,z-start.z)<=start.radius;
      const loss=reset(run,onSeal ? 'Caught! Step off the Seal and back on to retry.' : 'Caught! Return to the Seal to retry.',true);
      if (onSeal) run.leaveSeal=true;
      return loss;
    }
  }
  if (step.y!==undefined && Math.abs(y-step.y)>2) return penalty;
  if (!run.readyOrigin && Math.hypot(x-step.x,z-step.z)>step.radius) return penalty;
  delete run.readyOrigin;
  let gateResult,reward;
  if (step.timeGate) {
    // Judge the crossing at the flag line, not at the edge of the much
    // wider checkpoint. Interpolate even if the scooter crosses in one tick.
    const sx=Math.sin(step.heading),sz=Math.cos(step.heading);
    const along=(x-step.x)*sx+(z-step.z)*sz;
    const from=(before.x-step.x)*sx+(before.z-step.z)*sz;
    const across=(x-step.x)*sz-(z-step.z)*sx;
    const near=Math.hypot(across,along)<1.4;
    // The turn at Scottish Pike is sharper than 90 degrees. Someone
    // cutting the corner can be well down the next road without ever
    // crossing this plane. Accept that exit as a wide pass.
    if (!near && along<0) {
      const [outX,outZ]=steps[run.step+1].route[1];
      const outward=(x-before.x)*(outX-step.x)+(z-before.z)*(outZ-step.z);
      const prior=Math.hypot(before.x-step.x,before.z-step.z);
      if(outward<=0 || prior>step.radius || Math.hypot(across,along)<=prior)return null;
    }
    const fraction=from<0 && along>=0 ? -from/(along-from) : 1;
    const offset=across+((before.x-x)*sz-(before.z-z)*sx)*(1-fraction);
    if ((near || (from<=0 && along>=0)) && Math.abs(offset)<=step.halfWidth) {
      run.bonus=(run.bonus??0)+5;
      reward='time-gate';
      gateResult='Through the flags! +5s';
    } else gateResult='Wide pass · No bonus';
  }
  if (run.step && id==='floor-lava') {
    if (!run.singed) {
      run.clean=(run.clean??0)+1;
      run.elapsed-=Math.min(2,run.elapsed*.5);
      reward='cool';
      gateResult='Cool shoes! −2s';
    } else gateResult=step.cleared+' · Cooled off';
    run.heat=0;
    run.overheated=false;
    run.singed=false;
  }
  if (id==='seal-curse') {
    if (!run.step) {
      run.curse=startCurse(pose);
      run.motionTime=0;
    } else if (run.step===1) freezeExams(run.curse);
  }
  const result=clearGate();
  if (result.type==='step') {
    if(gateResult)result.label=gateResult;
    if(reward)result.reward=reward;
    if(penalty)Object.assign(result,{label:penalty.label,crowd:penalty.crowd,seconds:penalty.seconds,bad:penalty.bad});
  }
  return result;
}

import { along, makePath } from './campus-surfaces.js';
import { boostCrossings, rideBoostPads } from './ride-boosts.js';

const launchPads = rideBoostPads.filter(p=>p.id.startsWith('strip-west-1'));

const clamp = (v,min,max) => Math.max(min,Math.min(max,v));
const wrap = (path,s) => ((s % path.length) + path.length) % path.length;
const point = (path,s) => along(path,wrap(path,s));
function heading(path,s) {
  const a = point(path,s-1.2), b = point(path,s+1.2);
  return Math.atan2(b.x-a.x,b.z-a.z);
}
function curvature(path,s) {
  const delta = heading(path,s+2)-heading(path,s-2);
  return Math.atan2(Math.sin(delta),Math.cos(delta))/4;
}

// Limit lateral acceleration through the two hairpins. Look ahead by the
// braking distance so he slows on the straight and rolls back on at the exit.
function bendLimit(path,s,speed) {
  for (let d=0; d<speed*speed/12; d+=2) {
    const curve = Math.abs(curvature(path,s+d));
    if (curve>.01) speed = Math.min(speed,Math.sqrt(6/curve+12*d));
  }
  return speed;
}

export function createChase(step,saved) {
  const {route,startIndex} = step.chase;
  const path = makePath({points:[...route,route[0]]});
  const station = saved?.station ?? path.segments[startIndex].start;
  const {x,z} = point(path,station);
  return {...step,x,z,path,station,heading:heading(path,station),speed:0,lean:0,
    chasing:!!saved,resuming:!!saved,reachable:false,previous:null,boost:0,
    launchPad:saved?.launched ? null : boostCrossings(launchPads,()=>0)};
}

// Closest approach of the two moving centres, including the space between
// frames. A reset, fast travel or change of level must never sweep the road.
function contact(before,x,z,radius,dt) {
  if (Math.hypot(x,z)<=radius) return true;
  if (!before) return false;
  const dx=x-before.x, dz=z-before.z, length2=dx*dx+dz*dz;
  if (!length2 || length2>(.5+42*dt)**2) return false;
  const t=clamp(-(before.x*dx+before.z*dz)/length2,0,1);
  return Math.hypot(before.x+t*dx,before.z+t*dz)<=radius;
}

export function pursue(rider,pose,dt) {
  const {x,z,mode,grounded,speed,targetHeight,y} = pose;
  const {chase,path} = rider;
  const mounted = (mode==='scooter'||mode==='bike') && grounded!==false;
  const level = !Number.isFinite(targetHeight) || !Number.isFinite(y) || Math.abs(targetHeight-y)<1.65;
  const gap = Math.hypot(x-rider.x,z-rider.z);
  if (rider.resuming) {
    if (!mounted || (speed??2)<1) return null;
    rider.resuming=false;
  }
  const launching = !rider.chasing;
  if (launching) {
    // Finding a ride, reading directions and lining up are all untimed.
    if (!mounted || gap>chase.spot || (speed??2)<1) return null;
    // A nearby player on the next block has not entered the avenue yet.
    const across=(x-rider.x)*Math.cos(rider.heading)-(z-rider.z)*Math.sin(rider.heading);
    if (Math.abs(across)>14) return null;
    // Cumberland slopes down from the shop. Check height at the grab,
    // not from half a block away. Don't launch while Davy rides away.
    if (gap>7 && Number.isFinite(pose.heading) &&
      (x-rider.x)*Math.sin(pose.heading)+(z-rider.z)*Math.cos(pose.heading)<0) return null;
    rider.chasing = true;
  }
  rider.boost = Math.max(0,rider.boost-dt);
  const pace = (mode==='bike' ? chase.bikePace : chase.sprint) + 4.8*Math.min(1,rider.boost/.5);
  // If Davy wipes out or misses the turn, coast to a stop within sight.
  // Never reverse, teleport or grant immunity when he closes the gap.
  const throttle = mounted ? clamp((78-gap)/36,0,1) : 0;
  const want = bendLimit(path,rider.station,pace*throttle);
  const oldSpeed = rider.speed;
  rider.speed += clamp(want-oldSpeed,-6*dt,6*dt);
  rider.station += dt*(oldSpeed+rider.speed)*.5;
  const at = point(path,rider.station);
  // One visible kick off the same launch strip Davy can use. This is
  // tied to the paint, never the player's proximity or ability to catch.
  if (rider.launchPad?.crossing(rider.x,rider.z,at.x,at.z,0)) {
    rider.boost=1.9;
    rider.launchPad=null;
  }
  rider.x = at.x;
  rider.z = at.z;
  rider.heading = heading(path,rider.station);
  const bank = clamp(-curvature(path,rider.station)*rider.speed**2/14,-.33,.33);
  rider.lean += (bank-rider.lean)*-Math.expm1(-8*dt);
  const dx=x-rider.x,dz=z-rider.z;
  rider.reachable = mounted && level && Math.hypot(dx,dz)<10;
  const caught = mounted && level && contact(rider.previous,dx,dz,rider.radius,dt);
  rider.previous = mounted && level ? {x:dx,z:dz} : null;
  if (caught) return 'caught';
  return launching ? 'spotted' : null;
}

// Only paint the stretch behind the moving briefcase. Align the start to
// intervals of 50 m so the arrows stay planted while the endpoint advances.
// Taking the last stretch across the lap seam also works in either hairpin.
export function chaseTrail({path,station,x,z}) {
  const start=Math.max(0,Math.floor((station-100)/50)*50);
  const a=point(path,start);
  const points=[[a.x,a.z]];
  for (let lap=Math.floor(start/path.length); lap<=Math.floor(station/path.length); lap++) {
    for (const s of path.segments) {
      const at=lap*path.length+s.start;
      if (at>start && at<station) points.push([s.ax,s.az]);
    }
  }
  points.push([x,z]);
  return makePath({points});
}

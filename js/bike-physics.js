import { startDrop, advanceDrop, supportBelow } from './ground-drop.js';

// Distances in metres, time in seconds. The bike faces its local negative Z.
const wheelbase = 1.06;
const gravity = 9.81;
const airDrag = .0043;
export const scooterMaxSpeed = 35*.44704;
export const rideBoostDuration = 2.15;
// Rolling loss (m/s²), extra drag on rough ground, usable cornering acceleration.
const surfaces = {
  paved: {rolling:.10, roughDrag:0, cornering:5.9},
  loose: {rolling:.26, roughDrag:.010, cornering:4.1},
  grass: {rolling:.49, roughDrag:.021, cornering:3.7},
  steps: {rolling:.86, roughDrag:.17, cornering:2.5},
};
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));

export function createBikePhysics(campus, motion, vehicle='bike', parkedCarBlocks) {
  const electric = vehicle==='scooter';
  const boostCap = electric ? 23 : 23.5;
  const maxSteer = (electric ? 54 : 35) * Math.PI / 180;
  const turningGrip = electric ? 1.65 : 1;
  const steeringResponse = electric ? 13 : 10;
  let sampledX, sampledZ, sampledYaw, sampledY;
  let surface, sinSlope, cosSlope;
  let contactX, contactZ, contactY;
  let backHeld = false, backing = false;
  let boostedRunout = false;

  function boost() {
    if (motion.speed <= 1) return;
    // A distinct kick at the paint, followed by a sustained push. Brushing the
    // next pad while charged can extend the boost but cannot stack the kick.
    if (!motion.boostTime) motion.speed = Math.min(boostCap, motion.speed + 1.8);
    motion.boostTime = rideBoostDuration;
    boostedRunout = true;
  }

  function stop() {
    backHeld = backing = false;
    motion.tricks?.clear();
    motion.boostTime = 0;
    boostedRunout = false;
    motion.bank = 0;
    if(electric)motion.motorPower=0;
    sampledX = undefined;
  }

  function readGround(player) {
    if (sampledX !== undefined && Math.hypot(player.x-sampledX, player.z-sampledZ) < .35 &&
        Math.abs(player.floorY-sampledY) < .12 && Math.abs(motion.yaw-sampledYaw) < .13) return;
    sampledX = player.x; sampledZ = player.z; sampledY = player.floorY; sampledYaw = motion.yaw;
    motion.surface = campus.bikeSurface(player.x,player.z,player.floorY);
    surface = surfaces[motion.surface] ?? surfaces.paved;
    const dx = -.5 * wheelbase * Math.sin(motion.yaw), dz = -.5 * wheelbase * Math.cos(motion.yaw);
    const front = campus.surfaceHeight(player.x+dx,player.z+dz,player.floorY);
    const rear = campus.surfaceHeight(player.x-dx,player.z-dz,player.floorY);
    // A wheel over the edge of a bridge cannot pull the other one down to the road below.
    const supported = Math.abs(front-player.floorY) < .65 && Math.abs(rear-player.floorY) < .65;
    let rise = supported ? clamp((front-rear)/wheelbase,-.65,.65) : 0;
    // Independently leveled paths can put one wheel on a lip. Use the local
    // terrain grade for traction there, keeping the actual wheel heights for display.
    if (electric && supported && motion.surface !== 'steps' && campus.groundHeight &&
        Math.abs(front+rear-2*player.floorY) > .16) {
      const frontGround=campus.groundHeight(player.x+dx,player.z+dz);
      const rearGround=campus.groundHeight(player.x-dx,player.z-dz);
      if (Math.abs(front-frontGround)<.75 && Math.abs(rear-rearGround)<.75)
        rise=clamp((frontGround-rearGround)/wheelbase,-.65,.65);
    }
    cosSlope = 1 / Math.hypot(1,rise);
    sinSlope = rise * cosSlope;
  }

  function nextSpeed(v, h, pedal, brake, sprint) {
    // A rider steadies a stopped bicycle with a foot. Reverse is a deliberate foot push.
    if (v === 0 && (brake > 0 || (pedal <= 0 && !backing))) return 0;
    const speed = Math.abs(v);
    const direction = Math.sign(v) || (backing ? -1 : 1);
    // The hub motor supplies launch torque, then becomes power-limited at speed.
    // Small scooter tyres also dissipate more energy on grass and stair treads.
    const power = electric ? 35 : sprint ? 9.2 : 4.9;
    const launch = electric ? 3.65 : sprint ? 3.7 : 3.15;
    const drive = backing ? -2.2 * clamp(1-speed/1.4,0,1) : Math.max(0,pedal)*Math.min(launch,power/Math.max(1,speed));
    // The scooter's motor carries it up a hill or a flight of steps: it cancels
    // most of the grade, and climbing treads rattle less than bouncing down them.
    const climbing = electric && direction > 0 && sinSlope > .02 && !backing;
    const onSteps = surface === surfaces.steps;
    const roughness = electric ? (climbing && onSteps ? .28 : 1.6) : 1;
    const drag = (airDrag+surface.roughDrag*roughness)*speed*speed + surface.rolling*cosSlope*(climbing && onSteps ? .55 : 1);
    const hillAssist = climbing ? Math.max(0,pedal) * Math.min(6.5, gravity*sinSlope) * (onSteps ? .82 : .62) : 0;
    const brakeGrip = surface === surfaces.paved ? 6.7 : Math.min(5.7,surface.cornering+1.35);
    const braking = brake * Math.max(brakeGrip,gravity*Math.abs(sinSlope)+1.15);
    // A rider can plant a foot to start on a steep verge in either direction.
    // Fade the assist by walking pace on the bike, jogging pace on the scooter.
    const uphill = Math.max(0, direction * gravity * sinSlope);
    const pushOffSpeed = electric ? 3 : 1.5;
    const pushing = direction * uphill * Math.min(1,Math.abs(drive)/2) * clamp(1-speed/pushOffSpeed,0,1);
    const motorCap=electric?scooterMaxSpeed:19;
    const charged=motion.boostTime>0;
    // The painted strip pushes through the tires. The last half second eases
    // out and braking cuts the assist immediately, even in a corner.
    const assist=charged ? 12.4*Math.min(1,motion.boostTime/.45)*clamp((boostCap-v)/2.25,0,1) : 0;
    const scrub=(motion.tricks?.scrub||0)*(1.35+speed*.092);
    const a = (drive+pushing+assist+hillAssist)*(1-brake) - gravity*sinSlope - direction*(drag+braking+scrub);
    const next = v + a*h;
    // Crossing zero ends the roll. Starting in the other direction takes its own input.
    if (direction*next <= 0) return 0;
    const limit=charged ? boostCap : boostedRunout ? Math.max(motorCap,v-2.5*h) : motorCap;
    return clamp(next,-1.4,limit);
  }

  function connected(ax,az,ay,bx,bz,by,tolerance) {
    const heightChange = Math.abs(by-ay);
    if (heightChange <= tolerance || campus.crossesPavingJoin?.(ax,az,ay,bx,bz,by)) return true;
    // Paving and planting meshes meet at different elevations. Accept low
    // at-grade transitions while preserving stair risers and raised deck edges.
    if (!electric || heightChange > .65 || !campus.groundHeight) return false;
    const fromGround=Math.abs(ay-campus.groundHeight(ax,az)), toGround=Math.abs(by-campus.groundHeight(bx,bz));
    if (!(fromGround <= .75 && toGround <= .75)) return false;
    const a=campus.bikeSurface(ax,az,ay), b=campus.bikeSurface(bx,bz,by);
    return (a === 'paved' || b === 'paved') && a !== 'steps' && b !== 'steps';
  }

  function followsGrade(ax,az,ay,bx,bz,by) {
    const dx=bx-ax, dz=bz-az, rise=by-ay;
    if (rise > 1.4*Math.hypot(dx,dz)) return false;
    // A high tip reading can be a continuous bank under the wheel. A wall
    // of the same height has a sudden jump in this short ground profile.
    for (const fraction of [.25,.5,.75]) {
      const x=ax+fraction*dx, z=az+fraction*dz, expected=ay+fraction*rise;
      const y=campus.surfaceHeight(x,z,ay);
      if (!Number.isFinite(y) || Math.abs(y-expected)>.12 || !campus.canStand(x,z,y)) return false;
    }
    return true;
  }

  function tryMove(player,distance,mid,end) {
    contactX = undefined;
    const x = player.x - Math.sin(mid)*distance, z = player.z - Math.cos(mid)*distance;
    const leading = Math.sign(distance)*.65;
    const tipX = x-leading*Math.sin(end), tipZ = z-leading*Math.cos(end);
    const currentY = player.floorY;
    const floor = campus.surfaceHeight(x,z,currentY);
    const inAir = player.fallSpeed != null;
    // A fast airborne wheel can intersect an uphill landing during the
    // horizontal sweep, before the vertical gravity sweep for this substep.
    const landsOnRise = inAir && floor > currentY && floor-currentY <= .32 &&
      Math.abs(floor-campus.surfaceHeight(player.x,player.z,currentY)) <= .32;
    const dropping = (inAir && !landsOnRise) || floor < currentY-.32;
    const bodyY = dropping ? currentY : floor;
    // At riding speed the encounter system handles vehicle contact with its crash animation.
    if (Math.abs(motion.speed)<1.1 && parkedCarBlocks?.(x,z,bodyY)) return false;
    // Walk-in buildings stop a ride at the door (leaving one is always allowed).
    const doorway = campus.noRide?.(tipX,tipZ) ?? campus.noRide?.(x,z);
    if (doorway && !campus.noRide(player.x,player.z)) {
      motion.doorBlocked = doorway; return false;
    }
    if (!Number.isFinite(floor) || !campus.canStand(x,z,currentY)) {
      contactX=x; contactZ=z; contactY=currentY; return false;
    }
    if (!campus.canStand(tipX,tipZ,bodyY)) {
      contactX=tipX; contactZ=tipZ; contactY=bodyY; return false;
    }
    // The leading wheel can clear a lip before the rider's weight leaves the
    // platform. Only a rise into the wheel or body can stop horizontal motion.
    if (floor > currentY && !landsOnRise) {
      if (!connected(player.x,player.z,currentY,x,z,floor,.32)) return false;
      if (inAir && supportBelow(campus,x,z,currentY) === undefined) return false;
    }
    const tipFloor=campus.surfaceHeight(tipX,tipZ,bodyY);
    if (!Number.isFinite(tipFloor) || (tipFloor > bodyY && !connected(x,z,bodyY,tipX,tipZ,tipFloor,.55) &&
        (Math.abs(bodyY-floor)>.18 || !followsGrade(x,z,floor,tipX,tipZ,tipFloor)))) return false;
    player.x = x; player.z = z;
    if (landsOnRise) player.fallSpeed = null;
    if (!dropping) player.floorY = floor;
    else if (player.fallSpeed == null) startDrop(player);
    motion.yaw = end;
    return true;
  }

  function advance(player,distance,curvature) {
    const yawDelta=distance*curvature;
    const mid=motion.yaw+yawDelta*.5, end=motion.yaw+yawDelta;
    if (tryMove(player,distance,mid,end)) return 1;
    if (!electric || motion.speed < 1.2 || contactX === undefined) return 0;
    // Estimate the outward normal at the actual contact. For a glancing hit,
    // project velocity along the wall and sweep that movement again.
    let nx=0,nz=0;
    for (let i=0;i<12;i++) {
      const a=i*Math.PI/6, dx=Math.sin(a), dz=Math.cos(a);
      if (campus.canStand(contactX+dx*.26,contactZ+dz*.26,contactY)) { nx+=dx; nz+=dz; }
    }
    const len=Math.hypot(nx,nz);
    if (len<1) return 0;
    nx/=len; nz/=len;
    const vx=-Math.sin(mid), vz=-Math.cos(mid), impact=-(vx*nx+vz*nz);
    if (impact<=0 || impact>.68) return 0;
    const tangentYaw=Math.atan2(-(vx+impact*nx),-(vz+impact*nz));
    const slideYaw=end+Math.atan2(Math.sin(tangentYaw-end),Math.cos(tangentYaw-end));
    const retained=Math.sqrt(1-impact*impact)*.94;
    return tryMove(player,distance*retained,slideYaw,slideYaw) ? retained : 0;
  }

  function ride(player, dt, pedal, turn, sprint, brake) {
    if (dt <= 0) return 0;
    const oldYaw = motion.yaw;
    if (pedal < 0 && !backHeld) backing = motion.speed <= .04;
    backHeld = pedal < 0;
    if (!backHeld) backing = false;
    if (backHeld && !backing) brake = Math.max(brake,-pedal);
    if (motion.speed < 0 && pedal > 0) brake = 1;
    if (brake || backHeld) motion.boostTime=0;
    let traveled = 0, phaseChange = 0;
    const initialSpeed=motion.speed;
    // Keep axle collision sweeps short even on slower devices or fast descents.
    const steps = Math.max(1,Math.ceil(dt * Math.max(60,(Math.abs(motion.speed)+1)/.20)));
    const h = dt / steps;
    const tricks=motion.tricks;
    for (let i=0; i<steps; i++) {
      if (motion.boostTime>0) motion.boostTime=Math.max(0,motion.boostTime-h);
      if (!motion.boostTime && motion.speed<=(electric?scooterMaxSpeed:19)) boostedRunout=false;
      if(player.fallSpeed==null){
        readGround(player);
        tricks?.beforeRoll(player,motion,campus,h,turn,brake);
        if(motion.boostTime>0)boostedRunout=true;
      }
      if (player.fallSpeed != null) {
        tricks?.inAir(player,motion,h);
        // No tyre grip in midair. Carry the take-off velocity until a wheel
        // lands or the rider actually hits the side of an obstacle.
        // Lift first on the way up so a positive grade can't snap a jump
        // straight back to the pavement before it has left the ground.
        const rising=player.fallSpeed<0;
        if(rising)advanceDrop(player,campus,h);
        const stride = motion.speed*h;
        const retained = stride === 0 ? 0 : advance(player,stride,0);
        traveled += stride*retained;
        motion.speed *= retained;
        motion.bank *= Math.exp(-3*h);
        if(!rising)advanceDrop(player,campus,h);
        tricks?.landed(player,motion,campus);
        sampledX = undefined;
        continue;
      }
      if (motion.surface==='steps') motion.boostTime=0;
      const v = nextSpeed(motion.speed,h,pedal,brake,sprint);
      const speed = Math.abs(v);
      // Big handlebar angles for walking-speed U-turns; progressively wider arcs at speed.
      // Keep a boosted rider able to hold the course at the extra top speed.
      const boostGrip = boostedRunout ? 1 + .35*clamp((speed-14)/8,0,1) : 1;
      const grip = surface.cornering*turningGrip*boostGrip*(1-.28*brake)*(1+1.42*(tricks?.scrub||0));
      const steerLimit = Math.atan(wheelbase*grip / (speed*speed + wheelbase*grip/Math.tan(maxSteer)));
      const target = -turn*steerLimit;
      motion.steering += (target-motion.steering) * (1-Math.exp(-steeringResponse*h));
      if (electric && speed<1 && turn) {
        // Pivot in place, blending into the rolling turn as the rider pushes off.
        const direction = v < 0 ? -1 : 1;
        motion.yaw -= turn * direction * 1.95 * (1-speed) * h;
      }
      const curvature = clamp(Math.tan(motion.steering)/wheelbase, -grip/Math.max(.1,v*v), grip/Math.max(.1,v*v));
      const stride = (motion.speed+v)*.5*h;
      const originX=player.x,originZ=player.z;
      const retained = stride === 0 ? 0 : advance(player,stride*cosSlope,curvature);
      motion.speed = retained ? v*retained : 0;
      if (!retained) motion.boostTime=0;
      if (retained) {
        traveled += stride*retained;
        if (!electric && v > 0 && pedal > 0 && brake === 0) phaseChange += Math.min(12, v/(.38+.065*v))*h;
      }
      const targetBank = retained ? clamp(Math.atan2(motion.speed*motion.speed*curvature,gravity),-.94,.94) : 0;
      motion.bank += (targetBank-motion.bank) * (1-Math.exp(-7*h));
      tricks?.afterRoll(player,motion,campus,originX,originZ,h);
      if (player.fallSpeed != null) {
        motion.speed *= cosSlope;
        advanceDrop(player,campus,h);
        tricks?.landed(player,motion,campus);
        sampledX = undefined;
      }
    }
    motion.travel += traveled;
    motion.moving = Math.abs(traveled) > .0001;
    motion.cadence = phaseChange/dt;
    motion.phase = (motion.phase+phaseChange) % (2*Math.PI);
    if(electric){
      motion.motorPower=motion.speed>0 ? Math.max(0,pedal)*(1-brake) : 0;
      const load=clamp((motion.speed-initialSpeed)/(dt*4),-1,1);
      motion.driveLoad+=(load-motion.driveLoad)*(1-Math.exp(-8*dt));
    }
    return motion.yaw-oldYaw;
  }
  return {ride,stop,boost};
}

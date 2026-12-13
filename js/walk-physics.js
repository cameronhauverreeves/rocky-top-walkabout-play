import {advanceDrop, startDrop} from './ground-drop.js';

// A sprint clears about four metres on level ground. Keep the shorter,
// punchier arc separate from the gravity used for a ride or an ordinary fall.
const jumpSpeed = 5.15, jumpGravity = 14, headroom = 1.94;
const grace = .1, buffer = .14;

export function createWalkPhysics(player) {
  let queued = 0, edgeTime = 0, takeoffY = 0;
  const lastClear = {};
  const motion = {
    vx:0, vz:0, jumping:false, age:0, lift:0, clearance:0, landing:0,
    press(){ queued = buffer; },
    release(){ queued = 0; },
    reset, move, step
  };
  function reset(){
    queued = edgeTime = motion.vx = motion.vz = motion.age = motion.lift = motion.clearance = motion.landing = 0;
    motion.jumping = false;
  }

  // Never move uphill into a bank on ascent. Once below its surface
  // there may be no floor left for the downward sweep to find.
  function step(world,x,z){
    const floor = world.surfaceHeight(x,z,player.floorY);
    const rise = floor-player.floorY;
    if (!Number.isFinite(rise)) return false;
    if (player.fallSpeed != null) {
      if (rise > (player.fallSpeed<0 ? 0 : .10)) return false;
      if (motion.jumping && (world.flightCeiling?.(x,z,player.floorY) ?? Infinity) < player.floorY+headroom) return false;
      if (rise >= 0 && player.fallSpeed >= 0) {
        player.floorY = floor;
        player.fallSpeed = null;
      }
    } else if (rise < -.36) {
      startDrop(player);
      edgeTime = grace;
    } else {
      if (rise>.46 && !world.crossesPavingJoin?.(player.x,player.z,player.floorY,x,z,floor)) return false;
      // A last small step after landing can cross the edge of a rail
      // at ankle height even when the previous height tested clear.
      if (motion.landing && rise && world.canStand && !world.canStand(x,z,floor)) return false;
      player.floorY = floor;
    }
    player.x = x;
    player.z = z;
    return true;
  }

  function launch(world,vx,vz){
    const roof = world.flightCeiling?.(player.x,player.z,player.floorY) ?? Infinity;
    const room = roof-player.floorY-headroom;
    queued = 0;
    if (room < .08) return;
    if (player.fallSpeed == null) {
      motion.vx = vx;
      motion.vz = vz;
    }
    edgeTime = motion.age = motion.landing = 0;
    takeoffY = player.floorY;
    Object.assign(lastClear,{x:player.x,z:player.z,floorY:takeoffY});
    motion.jumping = true;
    player.fallSpeed = -Math.min(jumpSpeed,Math.sqrt(2*jumpGravity*room));
  }

  function trackLanding(world,support,footX,footZ) {
    if (!world.canStand) return;
    const {x,z,floorY,fallSpeed} = player;
    if (fallSpeed==null) {
      // Where surveyed paving overlaps terrain, use the same level as
      // the next walking step. A different storey is never a correction.
      const floor = world.surfaceHeight(x,z,floorY);
      if (Math.abs(floor-floorY)<.35 && world.canStand(x,z,floor)) player.floorY = floor;
      else if (!world.canStand(x,z,floorY)) Object.assign(player,lastClear);
    } else if (support!=null && world.canStand(footX,footZ,support)) {
      // A low rail may be clear at the apex but solid at boot height.
      // If the jump falls short, land at the last clear spot along the arc.
      lastClear.x=footX; lastClear.z=footZ; lastClear.floorY=support;
    }
  }

  function move(world,dt,vx,vz,walkStep){
    if (dt<=0) return;
    if (player.fallSpeed==null && !vx && !vz && !queued) {
      motion.landing = Math.max(0,motion.landing-dt);
      return;
    }
    const steps = Math.max(1,Math.ceil(dt * Math.max(60,Math.hypot(motion.vx,motion.vz)/.13)));
    const h = dt / steps;
    for (let i=0; i<steps; i++) {
      if (queued>0 && (player.fallSpeed==null || edgeTime>0)) launch(world,vx,vz);
      queued = Math.max(0,queued-h);
      edgeTime = Math.max(0,edgeTime-h);
      motion.landing = Math.max(0,motion.landing-h);
      const airborne = player.fallSpeed != null;
      if (!airborne && !vx && !vz) continue;
      if (motion.jumping && (vx || vz)) {
        // Releasing the stick coasts. Steering bends the arc gradually.
        const steer = -Math.expm1(-3.6*h);
        motion.vx += (vx-motion.vx)*steer;
        motion.vz += (vz-motion.vz)*steer;
      }
      const dx = (airborne ? motion.vx : vx)*h;
      const dz = (airborne ? motion.vz : vz)*h;
      const {x,z} = player;
      // Lift before moving on uphill launches, then sweep down at the
      // new horizontal position on descent so a step can catch the feet.
      const rising = player.fallSpeed<0;
      let support;
      if (rising) {
        support = advanceDrop(player,world,h,jumpGravity);
        const roof = world.flightCeiling?.(x,z,player.floorY) ?? Infinity;
        if (player.floorY+headroom>roof) {
          player.floorY = roof-headroom;
          player.fallSpeed = 0;
        }
      }
      if ((dx || dz) && !walkStep(x+dx,z+dz,true) && dx && dz) {
        walkStep(x+dx,player.z);
        walkStep(player.x,z+dz);
      }
      if (player.fallSpeed != null) {
        motion.vx = (player.x-x)/h;
        motion.vz = (player.z-z)/h;
        if (!rising) support = advanceDrop(player,world,h,motion.jumping ? jumpGravity : undefined);
      }
      if (motion.jumping) {
        trackLanding(world,support,rising ? x : player.x,rising ? z : player.z);
        if (player.fallSpeed!=null) {
          motion.age += h;
          motion.clearance = support == null ? Infinity : Math.max(0,player.floorY-support);
          motion.lift = Math.max(0,player.floorY-takeoffY);
        }
      }
      if (player.fallSpeed == null) {
        if (motion.jumping) motion.landing = .2;
        motion.jumping = false;
        motion.vx = motion.vz = motion.lift = motion.clearance = edgeTime = 0;
      }
    }
  }
  return motion;
}

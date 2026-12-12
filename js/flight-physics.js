// Forward is local -Z. World distances are metres, attitudes are radians.
const clamp = (value, min, max) => Math.min(max,Math.max(min,value));
const blend = (rate, dt) => -Math.expm1(-rate*dt);
const floorClearance = 2.1;
// Holding dive into the ground (rather than gliding down) ends the flight:
// fast enough and Davy hits and rolls, slower and he simply touches down.
export const crashSpeed = 8;

// Sample a footprint, not just the point between Davy's feet. Prefer a short
// sidestep over teleporting across a street when a pole or a car is below.
export function findLanding(campus, player, flight, blocked) {
  const footprint = [[0,0],[.36,0],[-.36,0],[0,.36],[0,-.36]];
  for (let radius=0; radius<=180; radius+=radius<4 ? 1 : 4) {
    const samples = radius===0 ? 1 : Math.max(12,Math.ceil(radius*.35));
    for (let i=0;i<samples;i++) {
      const a = flight.yaw+2*Math.PI*i/samples;
      const x = player.x-radius*Math.sin(a), z = player.z-radius*Math.cos(a);
      const floorY = campus.landingHeight?.(x,z,flight.y) ?? campus.surfaceHeight(x,z,flight.y);
      if (!Number.isFinite(floorY) || floorY>flight.y+.35) continue;
      const clear = footprint.every(([dx,dz])=>{
        const px=x+dx,pz=z+dz,y=campus.surfaceHeight(px,pz,floorY);
        if (!Number.isFinite(y) || Math.abs(y-floorY)>.4 || !campus.canStand(px,pz,y) || blocked(px,pz,y)) return false;
        const roof=campus.flightCeiling?.(px,pz,y);
        return roof===undefined || (roof>=y+1.9 && flight.y<roof);
      });
      if (clear) return {x,z,floorY};
    }
  }
}

export function createFlight(campus) {
  const {minX,maxX,minZ,maxZ} = campus.bounds;
  const state = {y:0,yaw:0,pitch:0,bank:0,speed:0,boost:0,hover:false,roll:0};
  let verticalSpeed = 0, stickPitch = 0, launchTime = 0, ceiling = 260;
  let underCover = false, coveredFloor = 0;
  let rollTime = 0, rollDirection = 0, clearance = 0, strike = null;

  function launch(player, preset = {}) {
    state.y = preset.y ?? player.floorY;
    state.yaw = preset.yaw ?? player.yaw;
    state.pitch = preset.pitch ?? 0;
    state.bank = state.boost = state.roll = 0;
    rollTime = rollDirection = 0;
    state.speed = preset.speed ?? 0;
    state.hover = preset.hover ?? false;
    stickPitch = state.pitch;
    verticalSpeed = 0;
    launchTime = preset.y === undefined ? 0 : 2;
    ceiling = Math.max(260,campus.groundHeight(player.x,player.z)+230,state.y);
    coveredFloor = player.floorY;
    clearance = state.y-campus.flightFloor(player.x,player.z);
    // A reload keeps its altitude. Recover the passage as well, including
    // when the pilot was already touching the headroom limit at save time.
    const cap = campus.flightCeiling?.(player.x,player.z,coveredFloor);
    underCover = ((clearance < -1.9 && state.y-clearance > coveredFloor+3) || cap >= state.y+1.9) &&
      (preset.y === undefined || campus.canStand(player.x,player.z,coveredFloor));
    player.altitude = state.y-campus.groundHeight(player.x,player.z);
  }

  function floorAt(x,z) {
    const top = campus.flightFloor(x,z);
    // A porch or bridge can be directly overhead when taking off. Follow the
    // walkable passage until the rider reaches open sky, then use the upper surface.
    if (underCover && (top > coveredFloor+3 || campus.flightCeiling?.(x,z,coveredFloor)>coveredFloor+1.9) && campus.canStand(x,z,coveredFloor)) {
      return campus.surfaceHeight(x,z,coveredFloor);
    }
    return top;
  }

  function step(player,h,throttle,turn,lift,boost) {
    launchTime = Math.min(2,launchTime+h);
    const launching = 1-launchTime/2;
    const brake = Math.max(0,-throttle);
    state.boost += (boost*(1-brake)-state.boost)*blend(4,h);
    const targetBank = -turn*(.44+.61*Math.min(1,state.speed/23));
    state.bank += (targetBank-state.bank)*blend(3.8,h);
    const yawRate = clamp(25*Math.tan(state.bank)/(state.speed+8),-1.65,1.65);
    state.yaw += yawRate*h;
    const fx = -Math.sin(state.yaw), fz = -Math.cos(state.yaw);

    // Transfer between forward speed and height. Level flight settles to a
    // comfortable cruise; braking shifts weight back and can hold a hover.
    const trim = (21+15*Math.max(0,throttle)+23*state.boost)*(1-brake);
    const drive = clamp((trim-state.speed)*.52,-4,9+9*state.boost);
    const turnDrag = 1.4*Math.sin(state.bank)**2*Math.min(1,state.speed/16);
    const acceleration = drive - 8.2*Math.sin(state.pitch)*(1-brake) - turnDrag - brake*12;
    state.speed = clamp(state.speed+acceleration*h,0,67);
    stickPitch += (lift*(lift>0?.69:.84)-stickPitch)*blend(2.7,h);
    const ground = floorAt(player.x,player.z);
    const underside=underCover ? campus.flightCeiling?.(player.x,player.z,coveredFloor) : undefined;
    const upperLimit = underCover ? Math.max(ground,underside!==undefined ?
      underside-1.95 : campus.flightFloor(player.x,player.z)-2.4) : Infinity;
    const headroom = upperLimit-ground;
    const margin = Math.min(headroom,floorClearance*(1-launching));
    let liftSpeed = Math.max(state.speed,12)*Math.sin(stickPitch) + 13*launching;
    const forwardSpeed = state.speed*Math.cos(state.pitch);
    const look = 1.7+.52*forwardSpeed;
    const ahead = floorAt(clamp(player.x+fx*look,minX,maxX),clamp(player.z+fz*look,minZ,maxZ));
    // Round out a dive before a slope or a reachable roofline. A tall facade
    // still stops horizontal travel until the pilot climbs clear or turns away.
    const clearanceFloor = ahead-ground < 3+.45*look ? Math.max(ground,ahead) : ground;
    const roomBelow = state.y-clearanceFloor-margin;
    const recovery = roomBelow > 0 ? -Math.sqrt(2*22*roomBelow) : Math.min(13,-roomBelow*3);
    liftSpeed = Math.max(liftSpeed,recovery);
    liftSpeed = Math.min(liftSpeed,Math.sqrt(2*19*Math.max(0,ceiling-state.y)));
    verticalSpeed += clamp((liftSpeed-verticalSpeed)*3,-28,29)*h;
    const nextY = Math.min(ceiling,Math.max(ground+margin,state.y+verticalSpeed*h));
    // Diving with the ground right below: report the strike for the game to resolve.
    if (!strike && lift < -.4 && !underCover && launching === 0 && nextY <= ground+margin+.15 && verticalSpeed < .5)
      strike = {speed:Math.hypot(forwardSpeed,verticalSpeed),dx:fx,dz:fz,y:ground};
    if (underCover) {
      state.y = Math.min(nextY,upperLimit);
      if (state.y < nextY) verticalSpeed = Math.min(0,verticalSpeed);
    } else state.y = nextY;
    if ((state.y >= ceiling && verticalSpeed>0) || (state.y <= ground+margin && verticalSpeed<0)) verticalSpeed = 0;
    const flightPitch = Math.atan2(verticalSpeed,Math.max(12,forwardSpeed));
    state.pitch += (clamp(flightPitch,-.91,.84)-state.pitch)*blend(5,h);

    const stride = forwardSpeed*h, x = player.x+fx*stride, z = player.z+fz*stride;
    const canMove = (px,pz) => {
      if (px < minX+1 || px > maxX-1 || pz < minZ+1 || pz > maxZ-1) return false;
      const center = floorAt(px,pz);
      // Give the flyer room for his outstretched body in front of a wall.
      const nose = floorAt(px+fx, pz+fz);
      if (underCover) {
        const ceilingY=campus.flightCeiling?.(px,pz,coveredFloor);
        if (ceilingY!==undefined && state.y+1.9>ceilingY) return false;
      }
      return Math.max(center,nose) <= state.y-margin+.28;
    };
    if (canMove(x,z)) {
      player.x=x; player.z=z;
    } else if (stride>0) {
      // Scrub speed and slide along a facade on a glancing approach. A head-on
      // approach stops while leaving both climbing and steering available.
      const alongX = Math.abs(fx)>.001 && canMove(x,player.z);
      const alongZ = Math.abs(fz)>.001 && canMove(player.x,z);
      let tangent = 0;
      if (alongX && (!alongZ || Math.abs(fx)>Math.abs(fz))) {
        player.x=x; tangent=Math.abs(fx);
      } else if (alongZ) {
        player.z=z; tangent=Math.abs(fz);
      }
      state.speed *= Math.exp(-12*(1-tangent)*h);
    }
    if (underCover) {
      coveredFloor = campus.surfaceHeight(player.x,player.z,coveredFloor);
      if (campus.flightFloor(player.x,player.z)<=coveredFloor+3 && !(campus.flightCeiling?.(player.x,player.z,coveredFloor)>coveredFloor+1.9)) underCover=false;
    }
  }

  function roll(direction=1) {
    if (rollDirection || state.hover || underCover || state.speed<10 || clearance<4) return false;
    // Screen-right input uses a negative body bank, matching normal steering.
    rollDirection = direction<0 ? 1 : -1;
    rollTime = 0;
    return true;
  }

  function update(player,dt,{throttle=0,turn=0,lift=0,boost=0} = {}) {
    strike = null;
    if (!(dt>0)) return;
    if (state.hover && !(throttle || turn || lift || boost)) return;
    state.hover=false;
    throttle=clamp(throttle,-1,1); turn=clamp(turn,-1,1);
    lift=clamp(lift,-1,1); boost=clamp(Number(boost),0,1);
    const elapsed = Math.min(.12,dt);
    const steps = Math.ceil(elapsed*90);
    for(let i=0;i<steps && !strike;i++) step(player,elapsed/steps,throttle,turn,lift,boost);
    player.altitude = state.y-campus.groundHeight(player.x,player.z);
    clearance = state.y-campus.flightFloor(player.x,player.z);
    if (rollDirection) {
      rollTime = Math.min(1,rollTime+elapsed/.82);
      const eased=rollTime*rollTime*(3-2*rollTime);
      state.roll = rollDirection*2*Math.PI*eased;
      if (rollTime===1) state.roll=rollDirection=0;
    }
    return strike;
  }
  return {state,launch,update,roll};
}

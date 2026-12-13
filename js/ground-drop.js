// floorY follows the traveler through the air. Only contact with a supporting
// surface ends a fall; a change in the ground far below cannot move the rider.
const gravity = 9.81;

export function supportBelow(campus,x,z,fromY) {
  const y = campus.dropSupport ? campus.dropSupport(x,z,fromY) : campus.surfaceHeight(x,z,fromY);
  return Number.isFinite(y) && y <= fromY + .002 ? y : undefined;
}

export function startDrop(player) {
  if (player.fallSpeed == null) player.fallSpeed = 0;
}

// A bench or railing blocks at boot height but need not be part of
// the terrain mesh. Only look for its top between a clear point above
// and a blocked point below, never by snapping up from the base.
function obstacleTop(world,x,z,lo,hi){
  if (!(lo<hi) || !world.canStand || world.canStand(x,z,lo) || !world.canStand(x,z,hi)) return;
  while (hi-lo > .002) {
    const mid = (lo+hi)*.5;
    if (world.canStand(x,z,mid)) hi = mid;
    else lo = mid;
  }
  return hi;
}

// Track a cap along a slight grade, but don't lift onto a taller object.
export const capStep = .06;
export function followTop(world,x,z,terrain,y) {
  return obstacleTop(world,x,z,Math.max(terrain,y-capStep),y+capStep);
}

export function advanceDrop(player,campus,dt,acceleration=gravity,contact) {
  if (player.fallSpeed == null || dt <= 0) return;
  let support = supportBelow(campus,player.x,player.z,player.floorY);
  const nextY = player.floorY - (player.fallSpeed + .5 * acceleration * dt) * dt;
  if (contact) {
    const lo = Math.max(nextY,support ?? -Infinity);
    const top = obstacleTop(campus,player.x,player.z,lo,player.floorY);
    contact.onTop = top!==undefined;
    if (contact.onTop) support = top;
  }
  if (support !== undefined && nextY <= support) {
    player.floorY = support;
    player.fallSpeed = null;
  } else {
    player.floorY = nextY;
    player.fallSpeed += acceleration * dt;
  }
  return support;
}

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

export function advanceDrop(player,campus,dt,acceleration=gravity) {
  if (player.fallSpeed == null || dt <= 0) return;
  const support = supportBelow(campus,player.x,player.z,player.floorY);
  const nextY = player.floorY - (player.fallSpeed + .5 * acceleration * dt) * dt;
  if (support !== undefined && nextY <= support) {
    player.floorY = support;
    player.fallSpeed = null;
  } else {
    player.floorY = nextY;
    player.fallSpeed += acceleration * dt;
  }
  return support;
}

import {sharedRideSites} from './shared-ride-sites.js';
import {trailPoints, quarryLocalTrail, crossesDistrict} from './quarry-connection.js';

// Ride sites mark surveyed outdoor walks, even after someone takes the ride.
export function rescueSpot(world, player, quarry, blocked) {
  const origin = Number.isFinite(player.x) && Number.isFinite(player.z) ? player : world.spawn;
  const sites = sharedRideSites.filter(site => site.district === (quarry ? 'quarry' : 'campus'));
  const trail = (quarry ? quarryLocalTrail : trailPoints).map(([x,z]) => ({x,z,label:'the Quarry Trail route'}));
  const candidates = [...sites,...trail, {...world.spawn,label:'the starting path'}]
    .filter(p => !crossesDistrict(quarry,p.x,p.z))
    .sort((a,b) => Math.hypot(a.x-origin.x,a.z-origin.z) - Math.hypot(b.x-origin.x,b.z-origin.z));

  for (const site of candidates) {
    // Land beside parked vehicles, with room to move and turn in every direction.
    for (const [dx,dz] of [[2,0],[-2,0],[0,2],[0,-2],[0,0]]) {
      const x=site.x+dx, z=site.z+dz;
      if (Math.hypot(x-origin.x,z-origin.z)<3 || crossesDistrict(quarry,x,z)) continue;
      const y=world.surfaceHeight(x,z);
      if (!Number.isFinite(y)) continue;
      const open = [[0,0],[1,0],[-1,0],[0,1],[0,-1]].every(([ox,oz]) => {
        const px=x+ox, pz=z+oz, py=world.surfaceHeight(px,pz,y);
        return Number.isFinite(py) && Math.abs(py-y)<.4 && world.canStand(px,pz,py) && !blocked(px,pz,py);
      });
      if (open) return {x,z,floorY:y,label:site.label};
    }
  }
  return null;
}

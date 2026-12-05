// Walk-in buildings are for walking. Bikes and scooters stop at the door;
// Davy hops off and goes in on foot.
import { buildings } from './campus-footprints.js';
import { inPolygon, boundsOf } from './campus-surfaces.js';

export const walkInBuildings = {
  r21459078: 'Neyland Stadium',
  w155024560: 'HPER',
  w515682143: 'Robinson Hall',
};

export function createNoRideZones(list = buildings) {
  const zones = list.filter(b => walkInBuildings[b.id]).map(b => ({ b, name: walkInBuildings[b.id], ...boundsOf(b.ring) }));
  // The name of the walk-in building at (x, z), if any.
  return (x, z) => {
    for (const zone of zones) {
      if (x < zone.minX || x > zone.maxX || z < zone.minZ || z > zone.maxZ) continue;
      if (inPolygon(x, z, zone.b)) return zone.name;
    }
    return null;
  };
}

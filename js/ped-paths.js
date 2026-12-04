// The west stair bends between Hesler and Austin Peay. Each mapped way is a
// separate flight or landing; the widths below also control surface picking.
export const westFlights = new Set([4026,4024,4022,4020,4018,4013,4011,4015].map(n=>'w135167'+n));
export const westLandings = new Set([4025,4023,4021,4019,4017,4012,4016,4014].map(n=>'w135167'+n));
export const hillBridge = 'w300521400';
export const unionDoorApron = [[174.8,-196.4],[181.0,-202.0],[197.5,-215.1],[194.5,-217.05],[178.0,-210.45],[173.2,-200.8]];
export const haslamDoorApron = [[124.1,-160.3],[121.0,-165.4],[149.7,-179.95],[155.1,-183.3],[162.1,-179.7],[139.4,-157.0],[133.1,-150.9]];
export const hillArrival = [[242.9,-277.6],[250.5,-286.1],[255.3,-289.0],[260.1,-285.3],[264.2,-277.0],[254.4,-269.2],[247.8,-271.8]];
const mallWidths=new Map([
  ['w686489230',3.1], ['w962914332',3.4], ['w962914333',3.0],
  ['w1352359032',5.7], ['w1494972255',5.9], ['w1353401784',5.3],
  ['w1076102658',5.8], ['w1494972263',5.8], ['w1494972264',5.8], ['w1494972259',5.8]
]);
export function walkwayWidth(id) {
  if(westFlights.has(id)||westLandings.has(id)) return 5.4;
  if(id==='w686926235'||id==='w609318375')return 5.4;
  return mallWidths.get(id);
}

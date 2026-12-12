import { campusWays } from './campus-ways.js';
import { challenges } from './campus-challenges.js';
import { makePath, nearestOnSegment } from './campus-surfaces.js';
import { trailPoints, onQuarryMap } from './quarry-connection.js';

const pedestrianTypes = new Set(['footway','steps','path','pedestrian','cycleway','living_street']);
const streets = new Set(['residential','unclassified','tertiary','secondary','service','primary','tertiary_link','secondary_link','primary_link']);
const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
const pointKey = ([x,z]) => x.toFixed(2) + ',' + z.toFixed(2);

// Relative travel time per metre. Keep paths in the riding network for the
// last stretch to a building and for shortcuts like Ped Walkway.
function rideWeight({type,tags}) {
  if (type === 'cycleway') return .8;
  if (type === 'steps' || tags?.bicycle === 'no') return 4;
  if (tags?.footway === 'sidewalk' || tags?.footway === 'access_aisle') return 1.85;
  if (tags?.footway === 'crossing') return 1.1;
  if (type === 'service') return tags?.service === 'parking_aisle' ? 1.6 : 1.15;
  if (pedestrianTypes.has(type)) return 1.35;
  return 1;
}

function buildGraph(riding, localRoads) {
  const nodes = new Map(), edges = [];
  function node(point) {
    const key = pointKey(point);
    if (!nodes.has(key)) nodes.set(key,{point,links:new Map()});
    return nodes.get(key);
  }
  function addLine(points, surveyed = false, way) {
    const weight = riding && way ? rideWeight(way) : 1;
    let a;
    for (const point of points) {
      const b = node(point);
      if (a && b !== a) {
        let edge = a.links.get(b);
        if (!edge) {
          const length = distance(a.point,b.point);
          // A divided street's correct carriageway is preferable to riding
          // against traffic. Never strand a rider on a one-way stub.
          const reverse = riding && way?.tags?.oneway === 'yes' ? 1.6 : 1;
          edge = {a,b,length,forward:length*weight,backward:length*weight*reverse};
          edges.push(edge);
          a.links.set(b,edge);
          b.links.set(a,edge);
        }
        // Prefer the authored passages through doors, around work sites and into Gate 21.
        if (surveyed && !edge.surveyed) {
          edge.surveyed = true;
          edge.forward *= .85;
          edge.backward *= .85;
        }
      }
      a = b;
    }
  }
  if (localRoads) {
    for (const way of localRoads) addLine(way.points,false,way);
    return {nodes,edges};
  }
  for (const way of campusWays) {
    if (['private','no'].includes(way.tags?.access) || way.tags?.indoor === 'yes') continue;
    const foot = pedestrianTypes.has(way.type) && way.tags?.foot !== 'no';
    if (foot || (riding && streets.has(way.type) && way.tags?.bicycle !== 'no')) {
      addLine(way.points,false,way);
    }
  }
  for (const challenge of challenges) {
    for (const step of challenge.steps) {
      addLine(step.route,true);
      if (step.chase) addLine(step.chase.route,true);
      if (riding && step.rideRoute) addLine(step.rideRoute,true);
    }
  }
  const sprint = challenges.find(c => c.id === 'smokeys-sprint');
  const cycleway = campusWays.find(way => way.id === 'w1474042886');
  addLine([cycleway.points[0],sprint.steps[0].route[0]],true);
  // The cycle track ends just short of the 20th Street intersection. Join
  // across its open mouth rather than turning riders back to the next crossing.
  if (riding) {
    const andyHolt = campusWays.find(way => way.id === 'w1312011829');
    addLine([andyHolt.points[0],cycleway.points[0]],false,cycleway);
  }
  // The property-to-campus trail has a short apron
  // between the surveyed route and the nearest mapped sidewalk intersection.
  addLine([[915.25,-577.89],...trailPoints],true);
  // Walk over Henley at the West Hill Avenue intersection before heading west.
  addLine([[909.36,-588.03],[900.15,-583.58],[890.96,-579.9],[888.5,-578.74]]);
  return {nodes,edges};
}

function clearLine(a,b,canStand,spacing) {
  const count = Math.max(1,Math.ceil(distance(a,b)/spacing));
  for (let i=1; i<=count; i++) {
    const t = i/count;
    if (!canStand(a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t)) return false;
  }
  return true;
}

// Distances run outward from the destination. This also tells us which mapped
// routes actually connect before snapping a player onto one of them.
function distances(goal,blocked) {
  const cost = new Map([[goal,0]]), next = new Map(), open = new Set([goal]);
  while (open.size) {
    let current, best = Infinity;
    for (const candidate of open) {
      const d = cost.get(candidate);
      if (d < best) {current=candidate;best=d;}
    }
    open.delete(current);
    for (const [neighbor,edge] of current.links) {
      if (blocked.has(edge)) continue;
      const score = best + (neighbor === edge.a ? edge.forward : edge.backward);
      if (score >= (cost.get(neighbor) ?? Infinity)) continue;
      cost.set(neighbor,score);
      next.set(neighbor,current);
      open.add(neighbor);
    }
  }
  return {cost,next};
}

export function createChallengeNavigation(canStand = () => true) {
  // Lazy, independent caches keep changing rides from invalidating the
  // pedestrian tree or leaving a rider on the last pedestrian route.
  const walk = planner(canStand,false), ride = planner(canStand,true);
  return (origin,target,requireStartLine = false,mode = 'walk') => {
    if (requireStartLine && onStartGrid(origin,target)) return [origin,target.route.at(-1)];
    return (mode === 'scooter' || mode === 'bike' ? ride : walk)(origin,target,requireStartLine);
  };
}

// Already lined up between the staging point and the stripe. Routing to
// the back of the grid here would show overlapping arrows in both directions.
export function onStartGrid([x,z],target) {
  const dx=target.x-x,dz=target.z-z;
  const sine=Math.sin(target.heading),cosine=Math.cos(target.heading);
  const ahead=dx*sine+dz*cosine;
  const [sx,sz]=target.route[0];
  return ahead>0 && ahead<=Math.hypot(target.x-sx,target.z-sz) &&
    Math.abs(dx*cosine-dz*sine)<=target.radius;
}

// The start gate is just across the scene boundary. Join the driveways
// to the northbound road on the east side of the property, in local metres.
export function quarryRaceApproach(origin,roads,canStand=()=>true,walks=[]) {
  const goal=challenges.find(c=>c.id==='late-for-class').steps[0].route.at(-1);
  const north=trailPoints.slice(trailPoints.findIndex(p=>distance(p,goal)<.01)).reverse().map(onQuarryMap);
  const road=makePath({points:north});
  const exit=roads.filter(r=>r.name==='Cherokee Trail').flatMap(r=>r.points)
    .sort(([ax],[bx])=>bx-ax)[0];
  const join=nearestStation(road,...exit);
  if(nearestStation(road,...origin).at>=join.at)return road;
  const plan=planner(canStand,true,roads), target={route:[exit]};
  let driveway=plan(origin,target);
  // From a courtyard, a fence may block every direct line to the street.
  // Try a nearby paved corner before falling back to the main trail.
  if(!driveway.length){
    const corners=walks.flat().filter(p=>distance(origin,p)<24)
      .sort((a,b)=>distance(origin,a)-distance(origin,b));
    for(const p of corners){
      if(!clearLine(origin,p,canStand,.5))continue;
      const via=plan(p,target);
      if(via.length){driveway=[origin,...via];break;}
    }
  }
  if(!driveway.length)return road;
  // The first few metres can simply be the gap from a parked ride to
  // the driveway. Don't call that a sharp turn out of the parking space.
  if(driveway.length>2 && distance(driveway[0],driveway[1])<8)driveway.shift();
  return makePath({points:[...driveway,...routeFromStation(road,join.at).slice(1)]});
}

function planner(canStand,riding,localRoads) {
  const blocked = new Set(), verified = new Set();
  let graph, lastGoal, tree;
  function routeFrom(origin,target,requireStartLine = false) {
    graph ??= buildGraph(riding,localRoads);
    const finish = target.route.at(-1);
    // Race time starts on a directional crossing. Bring players up behind the line.
    const goal = graph.nodes.get(pointKey(requireStartLine ? target.route[0] : finish));
    if (!goal) return [];
    if (goal !== lastGoal) {lastGoal=goal;tree=null;}
    for (let attempt=0; attempt<8; attempt++) {
      tree ??= distances(goal,blocked);
      const candidates = [];
      for (const edge of graph.edges) {
        if (!tree.cost.has(edge.a) || blocked.has(edge)) continue;
        const a = edge.a.point, b = edge.b.point, dx = b[0]-a[0], dz = b[1]-a[1];
        const t = Math.max(0,Math.min(1,((origin[0]-a[0])*dx + (origin[1]-a[1])*dz)/(edge.length*edge.length)));
        const join = [a[0]+t*dx,a[1]+t*dz], gap = distance(origin,join);
        if (gap > (localRoads ? 65 : 32)) continue;
        const costA = tree.cost.get(edge.a)+t*(riding ? edge.backward : edge.length);
        const costB = tree.cost.get(edge.b)+(1-t)*(riding ? edge.forward : edge.length);
        candidates.push({edge,join,gap,via:costA < costB ? edge.a : edge.b, remaining:Math.min(costA,costB)});
      }
      candidates.sort((a,b)=>a.gap-b.gap);
      // At a junction several edges share the same join point. Prefer the one
      // already going toward the goal; don't send the player back around a loop.
      // Allow a rider beside a street to join the nearby lane, but never
      // repeatedly skip farther out just because it shortens the route.
      let start, limit = Infinity;
      for (const c of candidates) {
        if (c.gap > limit) break;
        if (start && c.gap+c.remaining >= start.gap+start.remaining) continue;
        if (c.gap > .16 && !clearLine(origin,c.join,canStand,.65)) continue;
        if (!c.edge.surveyed && !clearLine(c.join,c.via.point,canStand,1.2)) continue;
        if (!riding) limit = c.gap + 1;
        else if (!start) limit = c.gap + 6;
        start=c;
      }
      if (!start) return [];
      const points = [origin,start.join,start.via.point];
      let current = start.via, failed = false;
      while (current !== goal) {
        const next = tree.next.get(current), edge = current.links.get(next);
        if (!edge.surveyed && !verified.has(edge)) {
          if (!clearLine(current.point,next.point,canStand,1.2)) {
            blocked.add(edge);failed=true;
          } else verified.add(edge);
        }
        current=next;
        points.push(current.point);
      }
      if (failed) {tree=null;continue;}
      if (requireStartLine) points.push(...target.route.slice(1));
      return makePath({points}).points;
    }
    return [];
  }
  return routeFrom;
}

export function nearestStation(path, x, z) {
  let best;
  for (const segment of path.segments) {
    const hit = nearestOnSegment(segment,x,z);
    if (!best || hit.dist < best.dist) best = hit;
  }
  return best;
}

export function routeFromStation(path,at) {
  const points = [];
  for (const s of path.segments) {
    if (s.start+s.length <= at) continue;
    if (!points.length) {
      const d = Math.max(0,at-s.start);
      points.push([s.ax+s.ux*d,s.az+s.uz*d]);
    }
    points.push([s.bx,s.bz]);
  }
  return points;
}

// Keep the return trip on the divided avenue. Leave time to coast down
// from a boost before suggesting a U-turn, and accept an earlier turn too.
export function returnFromChase(pose,turnBack,east) {
  const west = makePath({points:turnBack.lane});
  const near = nearestStation(west,pose.x,pose.z);
  if (near.dist>8 || !Number.isFinite(pose.yaw)) return null;
  const lane = west.segments.find(s=>s.start+s.length>=near.at);
  if (-lane.ux*Math.sin(pose.yaw)-lane.uz*Math.cos(pose.yaw)<.4) return null;
  const index = turnBack.crossings.find(i=>west.segments[i-1].start+west.segments[i-1].length>=near.at+42)
    ?? turnBack.crossings.at(-1);
  const outgoing = routeFromStation(makePath({points:west.points.slice(0,index+1)}),near.at);
  const turn = west.points[index];
  const back = nearestStation(east,...turn);
  return [...outgoing,...routeFromStation(east,back.at)];
}

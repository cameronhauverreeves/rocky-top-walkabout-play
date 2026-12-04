import { campusWays } from './campus-ways.js';
import { challenges } from './campus-challenges.js';
import { makePath, nearestOnSegment } from './campus-surfaces.js';
import { trailPoints } from './quarry-connection.js';

const pedestrianTypes = new Set(['footway','steps','path','pedestrian','cycleway','living_street']);
const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
const pointKey = ([x,z]) => x.toFixed(2) + ',' + z.toFixed(2);

function buildGraph() {
  const nodes = new Map(), edges = [];
  function node(point) {
    const key = pointKey(point);
    if (!nodes.has(key)) nodes.set(key,{point,links:new Map()});
    return nodes.get(key);
  }
  function addLine(points, surveyed = false) {
    let a;
    for (const point of points) {
      const b = node(point);
      if (a && b !== a) {
        let edge = a.links.get(b);
        if (!edge) {
          edge = {a,b,length:distance(a.point,b.point)};
          edges.push(edge);
          a.links.set(b,edge);
          b.links.set(a,edge);
        }
        // Prefer the authored passages through doors, around work sites and into Gate 21.
        if (surveyed) edge.surveyed = true;
      }
      a = b;
    }
  }
  for (const way of campusWays) {
    if (pedestrianTypes.has(way.type) && !['private','no'].includes(way.tags?.access) &&
        way.tags?.foot !== 'no' && way.tags?.indoor !== 'yes') addLine(way.points);
  }
  for (const challenge of challenges) {
    for (const step of challenge.steps) addLine(step.route,true);
  }
  const sprint = challenges.find(c => c.id === 'smokeys-sprint');
  const cycleway = campusWays.find(way => way.id === 'w1474042886');
  addLine([cycleway.points[0],sprint.steps[0].route[0]],true);
  // The property-to-campus trail and the HPER courtyard each have a short apron
  // between the surveyed route and the nearest mapped sidewalk intersection.
  addLine([[915.25,-577.89],...trailPoints],true);
  // Walk over Henley at the West Hill Avenue intersection before heading west.
  addLine([[909.36,-588.03],[900.15,-583.58],[890.96,-579.9],[888.5,-578.74]]);
  const hper = challenges.find(c => c.id === 'birdie-duty');
  addLine([[-282.95,231.17], hper.steps[0].route.at(-1)],true);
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
// sidewalks actually connect before snapping a player onto one of them.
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
      const score = best + edge.length * (edge.surveyed ? .85 : 1);
      if (score >= (cost.get(neighbor) ?? Infinity)) continue;
      cost.set(neighbor,score);
      next.set(neighbor,current);
      open.add(neighbor);
    }
  }
  return {cost,next};
}

export function createChallengeNavigation(canStand = () => true) {
  const blocked = new Set(), verified = new Set();
  let graph, lastGoal, tree;
  function routeFrom(origin,target,requireStartLine = false) {
    graph ??= buildGraph();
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
        if (gap > 32) continue;
        const costA = tree.cost.get(edge.a)+t*edge.length, costB = tree.cost.get(edge.b)+(1-t)*edge.length;
        candidates.push({edge,join,gap,via:costA < costB ? edge.a : edge.b, remaining:Math.min(costA,costB)});
      }
      candidates.sort((a,b)=>a.gap-b.gap);
      // At a junction several edges share the same join point. Prefer the one
      // already going toward the goal; don't send the player back around a loop.
      let start;
      for (const c of candidates) {
        if (start && c.gap > start.gap + 1) break;
        if (start && c.gap+c.remaining >= start.gap+start.remaining) continue;
        if (c.gap > .16 && !clearLine(origin,c.join,canStand,.65)) continue;
        if (!c.edge.surveyed && !clearLine(c.join,c.via.point,canStand,1.2)) continue;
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

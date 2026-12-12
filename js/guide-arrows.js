// Wayfinding for new players: a few quiet chevrons painted on the ground along
// the route ahead, a tall beacon over the goal, and a watcher that notices
// when Davy is heading the wrong way.
import {createTurnSigns,routeTurns,nextTurn} from './route-turns.js';
import { makePath, along, nearestOnSegment } from './campus-surfaces.js';

// Sparse and short-sighted on purpose: enough to show the way, not a runway.
export const arrowSpacing = 10, arrowReach = 42;

// Where Davy is along a route: distance from it and how far along it he is.
export function routeProgress(path, x, z) {
  let best = { dist: Infinity, at: 0 };
  for (const segment of path.segments) {
    const near = nearestOnSegment(segment, x, z);
    if (near.dist < best.dist) best = near;
  }
  return { ...best, remaining: Math.max(0, path.length - best.at) + best.dist };
}

// Stations for the chevrons ahead of Davy. They are fixed to the route, like
// paint on the road, so they stay put as he passes them. Nothing is painted
// before `from`: the walk from the kerb out to the road gets no arrows, so
// they start out on the road itself.
export function arrowStations(length, at, from = 0) {
  const lead = Math.max(at, from - 5);
  const start = from + Math.ceil((lead + 5 - from) / arrowSpacing) * arrowSpacing;
  const end = Math.min(length - 6, lead + arrowReach);
  const stations = [];
  for (let s = start; s <= end; s += arrowSpacing) stations.push(s);
  return stations;
}

// `clear` lists spots to leave bare, such as the boost strips.
export function createGuideArrows(T, scene, heightAt, { clear = [] } = {}) {
  // A flat chevron pointing along +Z.
  const shape = new T.Shape();
  shape.moveTo(-.75, -.32); shape.lineTo(0, .42); shape.lineTo(.75, -.32);
  shape.lineTo(.47, -.5); shape.lineTo(0, -.04); shape.lineTo(-.47, -.5); shape.closePath();
  const geometry = new T.ShapeGeometry(shape);
  geometry.rotateX(Math.PI / 2);
  const material = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .7, depthWrite: false,
    side: T.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const count = Math.ceil(arrowReach / arrowSpacing) + 2;
  const mesh = new T.InstancedMesh(geometry, material, count);
  mesh.name = 'Route arrows'; mesh.frustumCulled = false; mesh.count = 0;
  scene.add(mesh);
  const near = new T.Color('#f39a3c'), far = new T.Color('#c98a55'), color = new T.Color();
  const matrix = new T.Matrix4(), turn = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
  const at = new T.Vector3(), size = new T.Vector3();
  const signs=createTurnSigns(T,scene,heightAt);
  const bank=new T.Quaternion(), lateral=new T.Vector3(1,0,0);
  let lastPoints, lastAfter, lastFrom, path, turns=[], cue=null;
  const heights=new Map();

  function update(points, pose, time, { visible=true, reducedMotion=false, paintFrom=0,
      showTurns=false, speed=0, riding=false, after=null } = {}) {
    mesh.visible=false;
    let progress=null;
    if(visible && points?.length>1) {
      if(points!==lastPoints || after!==lastAfter || paintFrom!==lastFrom) {
        lastPoints=points; lastAfter=after; lastFrom=paintFrom;
        path=makePath({points});
        // The next checkpoint may be right on the corner. Read through
        // it for the exit angle without painting past the current objective.
        const end=points.at(-1);
        const through=after?.length && Math.hypot(end[0]-after[0][0],end[1]-after[0][1])<2;
        const look=through ? makePath({points:points.concat(after.slice(1))}) : path;
        turns=routeTurns(look,paintFrom).filter(turn=>turn.at<=path.length);
        heights.clear();
      }
      if(path.length>2)progress=routeProgress(path,pose.x,pose.z);
    }
    cue=showTurns ? nextTurn(turns,progress,pose,speed,riding,cue) : null;
    signs.update(cue,pose,time,riding,reducedMotion);
    if(!progress || progress.dist>=45)return progress;
    mesh.visible=true;
    const stations = arrowStations(path.length, progress.at, paintFrom);
    let hint = pose.floorY, n = 0;
    for (const station of stations) {
      const p=along(path,station);
      if (clear.some(c => Math.hypot(c.x - p.x, c.z - p.z) < 4)) continue;
      let sample=heights.get(station);
      if(!sample){
        const y=heightAt(p.x,p.z,hint);
        if(!Number.isFinite(y))continue;
        // Fit the long axis to the pavement so an uphill arrow keeps its tip.
        const front=along(path,station+1.1),back=along(path,station-1.1);
        const rise=heightAt(front.x,front.z,y)-heightAt(back.x,back.z,y);
        sample={y,pitch:Math.abs(rise)<1.5?-Math.atan2(rise,2.2):0,
          yaw:Math.atan2(front.x-back.x,front.z-back.z)};
        heights.set(station,sample);
      }
      const {y,pitch,yaw}=sample;
      hint=y;
      turn.setFromAxisAngle(up,yaw).multiply(bank.setFromAxisAngle(lateral,pitch));
      const ahead = Math.min(1, Math.max(0, station - progress.at) / (arrowReach + paintFrom));
      // Long, like road paint, so they still read from a low camera.
      size.set(1.5, 1, 2.6);
      matrix.compose(at.set(p.x, y + .07, p.z), turn, size);
      mesh.setMatrixAt(n, matrix);
      // Steady paint, a little fainter toward the far end. No flashing.
      mesh.setColorAt(n, color.copy(near).lerp(far, ahead));
      if (++n >= count) break;
    }
    mesh.count = n;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    return progress;
  }
  return { update, mesh, signs:signs.mesh, get cue(){ return cue; } };
}

// A tall column of light over the goal, visible from across campus.
export function createGoalBeacon(T, scene) {
  const canvas = typeof document !== 'undefined' ? document.createElement('canvas') : null;
  let map = null;
  if (canvas) {
    canvas.width = 4; canvas.height = 128;
    const g = canvas.getContext('2d'), fade = g.createLinearGradient(0, 0, 0, 128);
    fade.addColorStop(0, 'rgba(255,214,140,0)'); fade.addColorStop(.55, 'rgba(255,170,80,.55)');
    fade.addColorStop(1, 'rgba(255,190,100,.95)');
    g.fillStyle = fade; g.fillRect(0, 0, 4, 128);
    map = new T.CanvasTexture(canvas);
  }
  const material = new T.MeshBasicMaterial({ color: 0xffb65c, map, transparent: true, depthWrite: false,
    side: T.DoubleSide, toneMapped: false, opacity: .8 });
  const height = 90;
  const column = new T.Mesh(new T.CylinderGeometry(1.1, 1.6, height, 20, 1, true), material);
  const core = new T.Mesh(new T.CylinderGeometry(.28, .4, height, 10, 1, true), material.clone());
  core.material.opacity = .95;
  const beacon = new T.Group();
  beacon.name = 'Goal beacon'; beacon.add(column, core); beacon.visible = false;
  column.position.y = core.position.y = height / 2;
  scene.add(beacon);
  function update(target, y, pose, time, reducedMotion = false) {
    if (!target || !Number.isFinite(y)) { beacon.visible = false; return; }
    const distance = Math.hypot(target.x - pose.x, target.z - pose.z);
    // Fades out as Davy arrives, so the marker itself takes over up close.
    const show = Math.max(0, Math.min(1, target.chase ? (distance - 50) / 15 : (distance - 14) / 26));
    beacon.visible = show > 0;
    if (!beacon.visible) return;
    beacon.position.set(target.x, y, target.z);
    const pulse = reducedMotion ? 1 : .85 + .15 * Math.sin(time * 2.4);
    column.material.opacity = .55 * show * pulse;
    core.material.opacity = .9 * show;
    const grow = 1 + Math.min(1.5, distance / 400);
    beacon.scale.set(grow, 1, grow);
  }
  return { update, group: beacon };
}

// Notices Davy drifting away from the goal: the distance still to go has
// grown by `rise` metres over the last few seconds, or he is well off route.
export function createWrongWayWatch({ rise = 28, window = 7, offRoute = 45, cooldown = 22 } = {}) {
  let samples = [], quietUntil = -Infinity, offSince = null;
  return {
    reset() { samples = []; offSince = null; },
    check(time, remaining, distanceFromRoute, moving) {
      if (!Number.isFinite(remaining)) return false;
      samples.push([time, remaining]);
      while (samples.length && samples[0][0] < time - window) samples.shift();
      const best = Math.min(...samples.map(([, r]) => r));
      offSince = distanceFromRoute > offRoute ? offSince ?? time : null;
      const drifting = moving && remaining - best > rise;
      const lost = offSince !== null && time - offSince > 4;
      if ((drifting || lost) && time >= quietUntil) {
        quietUntil = time + cooldown; samples = []; offSince = null;
        return true;
      }
      return false;
    },
  };
}

export const wrongWayLines = [
  'Wrong way, Davy! Follow the orange arrows.',
  'Hold your horses! The arrows on the ground point the right way.',
  'That’s not it. Look for the glowing beacon and the orange arrows.',
  'Turned around? The orange arrows will get you back on track.',
];

import { deliveryDefinitions } from './campus-deliveries.js';
import { hillWalk } from './walk-route.js';
import { campusWays } from './campus-ways.js';
import { makePath, along, nearestOnSegment } from './campus-surfaces.js';
import { rideBoostPads } from './ride-boosts.js';
import { sidequests, medalFor, playSidequest } from './campus-sidequests.js';

function stop(label, cleared, route, extra = {}) {
  const [x, z] = route.at(-1);
  return { label, cleared, route, x, z, radius: 4, ...extra };
}

const seal = [80.35, -104.68];
const cycleway = makePath(campusWays.find(way => way.id === 'w1474042886'));
function trackPoint(station) {
  const { x, z } = along(cycleway, station);
  return [x, z];
}
function trackLeg(from, to) {
  return [trackPoint(from), ...cycleway.segments
    .filter(segment => segment.start > from && segment.start < to)
    .map(segment => [segment.ax, segment.az]), trackPoint(to)];
}
const strips = ['andy-1', 'andy-2', 'andy-3', 'andy-4'].map(id => rideBoostPads.find(pad => pad.id === id));
const startLine = 15, gridStart = 4, finishLine = 285;
const sprintSteps = [
  stop('Ride across the start line', 'The clock is running', trackLeg(gridStart, startLine)),
];
let previousStation = startLine;
for (const [index, pad] of strips.entries()) {
  sprintSteps.push(stop('Ride over boost strip ' + (index + 1), 'Checkpoint ' + (index + 1),
    trackLeg(previousStation, pad.station), { radius: pad.halfWidth, padId: pad.id }));
  previousStation = pad.station;
}
sprintSteps.push(stop('Cross the checkerboard finish', 'Across the finish line', trackLeg(previousStation, finishLine)));
for (const step of sprintSteps) {
  const [x, z] = step.route.at(-2);
  step.heading = Math.atan2(step.x - x, step.z - z);
  step.marker = 'race';
}

// Routes use the same pavement and passage centerlines as the campus map.
// Each step supplies the line from the previous stop to the current destination.
export const challenges = [
  ...deliveryDefinitions.map(({ pickup, handoff, item, ...challenge }) => ({
    ...challenge, steps:[pickup, handoff].map(({ label, cleared, route, ...details }, i) =>
      stop(label, cleared, route, { marker:i ? 'handoff' : 'pickup', item, radius:2, ...details })),
  })),
  {
    id: 'smokeys-sprint', title: 'Smokey’s Sprint', timed: true, startMode: 'scooter',
    description: 'Race the Andy Holt cycleway by bike or scooter. Hit four boost strips and beat your best time.',
    start: trackPoint(gridStart), lookAt: trackPoint(startLine), steps: sprintSteps,
  },
  {
    id: 'hilltop-postcards', title: 'Hilltop Postcards', timed: false, startMode: 'walk',
    description: 'Frame and collect three campus postcards with Inspect on the climb from the university seal to Ayres Hall.',
    start: hillWalk[11], lookAt: seal,
    steps: [
      stop('Inspect the University Seal', 'Seal postcard stamped', [hillWalk[11], seal], { inspect: 'seal', marker: 'postcard', radius: 14 }),
      stop('Inspect the pedestrian bridge', 'Bridge postcard stamped', [seal, ...hillWalk.slice(12, 38)], { inspect: 'pedbridge', marker: 'postcard', radius: 14, y: 36.78 }),
      stop('Inspect Ayres Hall', 'Ayres postcard stamped', hillWalk.slice(37), { inspect: 'ayres', marker: 'postcard', radius: 14 }),
    ],
  },
  ...sidequests,
];

const byId = new Map(challenges.map(challenge => [challenge.id, challenge]));

// A moving stop rides along its line: round and round a loop, or back and
// forth along an open line. `travel` is the distance ridden (negative when he
// has turned round on a loop); the stop's x, z and heading are updated in
// place so the marker, map and arrow all follow it.
export function chasePose(chase, travel) {
  chase.path ??= makePath({ points: chase.loop ? [...chase.route, chase.route[0]] : chase.route });
  const length = chase.path.length;
  if (chase.loop) {
    const at = along(chase.path, ((travel % length) + length) % length);
    return { x: at.x, z: at.z, heading: Math.atan2(at.nz, -at.nx) + (chase.dir < 0 ? Math.PI : 0) };
  }
  const lap = ((travel % (2 * length)) + 2 * length) % (2 * length);
  const back = lap > length, at = along(chase.path, back ? 2 * length - lap : lap);
  const heading = Math.atan2(at.nz, -at.nx) + (back ? Math.PI : 0);
  return { x: at.x, z: at.z, heading };
}

// What the prankster shouts as the chase goes. Shown as a brief caption.
export const chaseCues = {
  spotted: 'PRANKSTER: “Nope! Not today!” He guns it down Cumberland!',
  escape1: 'PRANKSTER: “Ha! Not so fast!” He stamps the deck and shoots ahead!',
  escape2: 'PRANKSTER: “You AGAIN?!” He squeezes out one last burst!',
  close: 'PRANKSTER: “How are you this fast?!” He’s out of tricks. Grab it!',
  slack: 'PRANKSTER: “Too slow! Maybe try the boost strips, Daniel Boone!”',
  dodge: 'PRANKSTER: “Ha! Wrong way!” He spins round and takes off.',
  lost: 'He’s slowed down. Get back on Cumberland and find him.',
};
// How fast he wants to go for a given gap. Spotted, he never just waits.
export function chaseSpeed(chase, gap, spotted, bursting = false) {
  if (!spotted) return chase.cruise;
  if (bursting) return chase.burst;
  return gap > 70 ? chase.slack : gap > 25 ? chase.flee : chase.sprint;
}
export const flightChallengeGoal = 3;
const saveKey = 'rocky-top-walkabout:challenges:v1';
const rideMode = mode => mode === 'bike' || mode === 'scooter';
const emptyRecord = () => ({ finishes: 0, bestSeconds: null, medal:null });

function readSave(storage) {
  let data;
  try { data = JSON.parse(storage?.getItem(saveKey) ?? 'null'); } catch { /* Unavailable or damaged save. */ }
  const records = {}, checkpoints = {}, clocks = {};
  const legacyBall = data?.deliveryLayout !== 1;
  for (const { id, timed, steps } of challenges) {
    const saved = data?.checkpoints?.[id];
    if (!(id === 'game-ball' && legacyBall) && !timed && Number.isInteger(saved) && saved > 0 && saved < steps.length) checkpoints[id] = saved;
    const clock = data?.clocks?.[id];
    if (checkpoints[id] && Number.isFinite(clock?.elapsed) && clock.elapsed>=0)
      clocks[id]={elapsed:clock.elapsed, assisted:!!clock.assisted};
    const item = data?.records?.[id];
    if (!Number.isSafeInteger(item?.finishes) || item.finishes <= 0) continue;
    const bestSeconds = Number.isFinite(item.bestSeconds) && item.bestSeconds > 0 ? item.bestSeconds : null;
    records[id] = { finishes:item.finishes, bestSeconds, medal:medalFor(id,bestSeconds) };
  }
  const id = data?.active?.id, challenge = byId.get(id);
  // The old football journey started at Hodges and had four different stops.
  // Keep its completion record, but start a returning courier at Robinson.
  const step = id === 'game-ball' && legacyBall ? 0 : data?.active?.step;
  const active = challenge && Number.isInteger(step) && step >= 0 && step < challenge.steps.length
    ? { id, step: challenge.timed ? 0 : step, elapsed: 0 } : null;
  if (active?.step) {
    checkpoints[active.id] = active.step;
    Object.assign(active,clocks[id] ?? {assisted:true});
  }
  return { active, records, checkpoints, clocks };
}

export function createChallenges(storage) {
  const state = readSave(storage);
  let previous = null;
  const definition = () => byId.get(state.active?.id);
  // A restored pursuit goes straight to update() without calling start().
  function resetChase() {
    const step=definition()?.steps[state.active.step];
    if (!step?.chase) return;
    step.chase.dir = 1;
    state.active.travel = step.chase.startAt ?? 0;
    state.active.pursuit = null;
    Object.assign(step, chasePose(step.chase,state.active.travel));
  }
  resetChase();
  let heistMarker;
  const target = () => {
    const step=definition()?.steps[state.active.step];
    if (!step?.heist) return step ?? null;
    // A moving suggestion belongs to this player, never the navigation graph.
    if (heistMarker?.source!==step) heistMarker={...step,source:step};
    return heistMarker;
  };
  const record = id => state.records[id] ?? emptyRecord();
  const checkpoint = id => state.checkpoints[id] ?? 0;
  const completedCount = () => Object.keys(state.records).length;
  function rememberClock() {
    const run=state.active;
    if (run?.step && !definition().timed) state.clocks[run.id]={elapsed:run.elapsed,assisted:!!run.assisted};
  }
  function save() {
    rememberClock();
    try {
      // Elapsed times belong to uninterrupted rides. Only checkpoint progress
      // for untimed activities is resumed on the next visit.
      storage?.setItem(saveKey, JSON.stringify({ deliveryLayout:1, records: state.records, checkpoints: state.checkpoints, clocks:state.clocks, active: state.active && {
        id: state.active.id, step: definition().timed ? 0 : state.active.step,
      } }));
    } catch { /* Play still works when storage is full or disabled. */ }
  }

  function start(id, resume = false) {
    if (!byId.has(id)) return false;
    rememberClock();
    previous = null;
    if (!resume) {delete state.checkpoints[id]; delete state.clocks[id];}
    state.active = { id, step: checkpoint(id), elapsed: 0, travel: 0 };
    if (state.active.step) Object.assign(state.active,state.clocks[id] ?? {assisted:true});
    resetChase();
    save();
    return true;
  }
  function quit() {
    if (state.active) {
      delete state.checkpoints[state.active.id];
      delete state.clocks[state.active.id];
    }
    previous = null;
    state.active = null;
    save();
  }
  function interrupt() {
    previous = null;
    if (!definition()?.timed) {
      if (state.active?.step) save();
      return false;
    }
    if (state.active.step === 0) return false;
    state.active = {id:state.active.id,step:0,elapsed:0};
    // The stored timed activity already points to the start line.
    return true;
  }
  function advance() {
    const { id, step, elapsed } = state.active;
    const challenge = definition(), label = target().cleared;
    if (step + 1 < challenge.steps.length) {
      state.active.step++;
      if (!challenge.timed) {
        state.checkpoints[id] = state.active.step;
        save();
      }
      return { type: 'step', id, step, label, elapsed };
    }
    const old = record(id), ranked = elapsed>0 && !state.active.assisted;
    const personalBest = ranked && (!old.bestSeconds || elapsed < old.bestSeconds);
    const bestSeconds = personalBest ? elapsed : old.bestSeconds;
    const medal=medalFor(id,ranked ? elapsed : null);
    state.records[id] = { finishes: old.finishes + 1, bestSeconds, medal:medalFor(id,bestSeconds) };
    const earnedFlight = old.finishes === 0 && completedCount() === flightChallengeGoal;
    quit();
    const cooled = challenge.cools ? elapsed > challenge.cools : undefined;
    return { type: 'complete', id, step, label, elapsed, personalBest, bestSeconds, medal, sidequest:!!challenge.sidequest, earnedFlight, cooled };
  }
  // A real chase: he rides away from Davy the whole time, just under a
  // scooter's top speed. Davy reels him in, faster off the boost strips, and
  // snatches the briefcase from right alongside. Cut him off head-on and he
  // spins round. Along the way he shouts the odd taunt.
  function pursue(step, x, z, mode, seconds) {
    const chase = step.chase, run = state.active;
    run.pursuit ??= { speed: chase.cruise, spotted: false, clock: 0, dodgeAt: 0, cueAt: -Infinity, close: false,
      escapes: 0, burst: 0, escapedAt: -Infinity };
    const p = run.pursuit;
    p.clock += seconds;
    p.burst = Math.max(0, p.burst - seconds);
    const gap = Math.hypot(x - step.x, z - step.z);
    let cue = null;
    if (!p.spotted && gap < chase.spot && mode !== 'fly') { p.spotted = true; cue = 'spotted'; }
    else if (p.spotted && gap > chase.lose) { p.spotted = false; p.close = false; cue = 'lost'; }
    // Cut off head-on: Davy is on the road just ahead of him, in his way.
    // Measured along the lap, so rounding a U-turn with Davy behind is not it.
    const length = chase.path.length, mine = (((run.travel ?? 0) % length) + length) % length;
    let davy = { dist: Infinity, at: 0 };
    for (const segment of chase.path.segments) {
      const hit = nearestOnSegment(segment, x, z);
      if (hit.dist < davy.dist) davy = hit;
    }
    let lead = (davy.at - mine) * (chase.dir ?? 1);
    lead -= Math.round(lead / length) * length;
    if (p.spotted && davy.dist < 5 && lead > 0 && lead < 12 && gap > step.radius && p.clock >= p.dodgeAt) {
      chase.dir = -(chase.dir ?? 1);
      p.dodgeAt = p.clock + 6;
      cue = 'dodge';
    }
    // Right on his tail: a burst while he has one left, then he is done for.
    if (p.spotted && gap < chase.escapeGap && p.escapes < chase.escapes && p.clock - p.escapedAt > 6) {
      p.escapes++; p.escapedAt = p.clock; p.burst = chase.burstTime;
      p.speed = Math.max(p.speed, chase.burst - 3);
      cue = 'escape' + p.escapes;
    } else if (p.spotted && !p.close && p.escapes >= chase.escapes && p.burst <= 0 && gap < 8) { p.close = true; cue ??= 'close'; }
    const want = chaseSpeed(chase, gap, p.spotted, p.burst > 0);
    // He pulls away briskly but takes a moment to ease off.
    p.speed += (want - p.speed) * Math.min(1, seconds * (want > p.speed ? 2.2 : 1.1));
    if (p.spotted && gap > 70 && p.clock - p.cueAt > 12) cue ??= 'slack';
    run.travel = (run.travel ?? 0) + seconds * p.speed * (chase.dir ?? 1);
    Object.assign(step, chasePose(chase, run.travel));
    if (mode !== 'fly' && p.burst <= 0 && Math.hypot(x - step.x, z - step.z) <= step.radius) return advance();
    // The story beats always speak; the odd taunt waits its turn.
    if (!cue || ((cue === 'slack' || cue === 'lost') && p.clock - p.cueAt < 4)) return null;
    p.cueAt = p.clock;
    return { type: 'chase', id: state.active.id, cue, label: chaseCues[cue] };
  }
  // `dt` is wall-clock time, so a race clock counts slow frames too. `frameDt`
  // is the game's own step: a chased rider moves on it, in step with Davy's
  // scooter, so a slow computer never hands the prankster a head start.
  function update(pose) {
    const { x, z, y, mode, dt, frameDt } = pose;
    const challenge = definition();
    if (!challenge || !Number.isFinite(x) || !Number.isFinite(z)) return null;
    const seconds = Number.isFinite(dt) ? Math.max(0, dt) : 0;
    if (challenge.sidequest) return playSidequest(challenge,state.active,pose,seconds,advance);
    // Delivery clocks start when picking up the item, chase time when the
    // prankster spots Davy, postcard time at the first stamp.
    if (!challenge.timed && (state.active.step || state.active.pursuit?.spotted || state.active.elapsed)) {
      state.active.elapsed+=seconds;
      if (mode==='fly') state.active.assisted=true;
    }
    if (mode === 'fly' || (challenge.timed && !rideMode(mode))) {
      return challenge.timed && interrupt() ? { type: 'reset', id: challenge.id, label: 'Return to the start line to race again' } : null;
    }
    const step = target();
    if (step.chase) return pursue(step, x, z, mode, Number.isFinite(frameDt) ? Math.max(0, frameDt) : seconds);
    if (step.inspect || step.interaction) return null;
    if (challenge.timed && previous && Math.hypot(x - previous.x, z - previous.z) > 3 + seconds * 38) {
      const reset = interrupt();
      previous = { x, z };
      return reset ? { type: 'reset', id: challenge.id, label: 'Return to the start line to race again' } : null;
    }
    if (challenge.timed && state.active.step > 0) state.active.elapsed += seconds;
    const before = previous;
    previous = { x, z };
    if (Number.isFinite(step.y) && Number.isFinite(y) && Math.abs(y - step.y) > 3) return null;
    if (challenge.timed) {
      // A direction-aware crossing handles a fast scooter between rendered frames.
      // The clock starts at the line, not when the player opens the activity.
      if (!before) return null;
      const sine = Math.sin(step.heading), cosine = Math.cos(step.heading);
      const from = (before.x - step.x) * sine + (before.z - step.z) * cosine;
      const to = (x - step.x) * sine + (z - step.z) * cosine;
      if (from >= 0 || to < 0) return null;
      const fraction = -from / (to - from);
      const offCenter = (before.x + (x - before.x) * fraction - step.x) * cosine -
        (before.z + (z - before.z) * fraction - step.z) * sine;
      if (Math.abs(offCenter) > step.radius) return null;
      if (state.active.step === 0) state.active.elapsed = (1 - fraction) * seconds;
      if (state.active.step === challenge.steps.length - 1) state.active.elapsed -= (1 - fraction) * seconds;
      return advance();
    }
    return Math.hypot(x - step.x, z - step.z) <= step.radius ? advance() : null;
  }
  function inReach(step, { x, z, mode, y }) {
    return mode !== 'fly' && Math.hypot(x - step.x, z - step.z) <= step.radius &&
      (step.y === undefined || Math.abs(y - step.y) <= 1.1);
  }
  function canInteract(pose) {
    const step = target();
    return Boolean(step?.interaction) && inReach(step, pose);
  }
  function interact(pose) {
    return canInteract(pose) ? advance() : null;
  }
  function canInspect(id, pose) {
    const step = target();
    return !!step?.inspect && step.inspect === id && inReach(step, pose);
  }
  function inspect(id, pose) {
    return canInspect(id, pose) ? advance() : null;
  }
  return { start, quit, checkpoint, interrupt, update, inspect, canInspect, interact, canInteract, record, save,
    get completedCount() { return completedCount(); },
    get flightUnlocked() { return completedCount() >= flightChallengeGoal; },
    get active() { return state.active; }, get target() { return target(); } };
}

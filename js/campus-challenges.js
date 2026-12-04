import { neylandWalk } from './neyland-walk.js';
import { hillWalk } from './walk-route.js';
import { campusWays } from './campus-ways.js';
import { makePath, along } from './campus-surfaces.js';
import { rideBoostPads } from './ride-boosts.js';

function stop(label, cleared, route, extra = {}) {
  const [x, z] = route.at(-1);
  return { label, cleared, route, x, z, radius: 4, ...extra };
}

const seal = [80.35, -104.68];
const ballPickup = [28, -61.82];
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
  {
    id: 'game-ball', title: 'Game Ball Run', timed: false, startMode: 'walk',
    description: 'Bring the game ball from Hodges Library through Gate 21 to the sideline.',
    start: neylandWalk[0], lookAt: ballPickup,
    steps: [
      stop('Pick up the football at Hodges', 'Game ball picked up', [neylandWalk[0], ballPickup], { marker: 'ball', radius: 2.8 }),
      stop('Carry the ball past Blueberry Falls', 'Ball through Blueberry Falls', [ballPickup, ...neylandWalk.slice(1, 41)], { marker: 'relay' }),
      stop('Carry the ball through Gate 21', 'Ball through Gate 21', neylandWalk.slice(40, -1), { marker: 'relay', radius: 3 }),
      stop('Deliver the ball to the sideline', 'Game ball delivered', neylandWalk.slice(-2), { marker: 'relay', radius: 4, y: 22.15 }),
    ],
  },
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
];

const byId = new Map(challenges.map(challenge => [challenge.id, challenge]));
const saveKey = 'rocky-top-walkabout:challenges:v1';
const rideMode = mode => mode === 'bike' || mode === 'scooter';
const emptyRecord = () => ({ finishes: 0, bestSeconds: null });

function readSave(storage) {
  let data;
  try { data = JSON.parse(storage?.getItem(saveKey) ?? 'null'); } catch { /* Unavailable or damaged save. */ }
  const records = {}, checkpoints = {};
  for (const { id, timed, steps } of challenges) {
    const saved = data?.checkpoints?.[id];
    if (!timed && Number.isInteger(saved) && saved > 0 && saved < steps.length) checkpoints[id] = saved;
    const item = data?.records?.[id];
    if (!Number.isSafeInteger(item?.finishes) || item.finishes <= 0) continue;
    records[id] = { finishes: item.finishes,
      bestSeconds: timed && Number.isFinite(item.bestSeconds) && item.bestSeconds > 0 ? item.bestSeconds : null };
  }
  const id = data?.active?.id, challenge = byId.get(id), step = data?.active?.step;
  const active = challenge && Number.isInteger(step) && step >= 0 && step < challenge.steps.length
    ? { id, step: challenge.timed ? 0 : step, elapsed: 0 } : null;
  if (active?.step) checkpoints[active.id] = active.step;
  return { active, records, checkpoints };
}

export function createChallenges(storage) {
  const state = readSave(storage);
  let previous = null;
  const definition = () => byId.get(state.active?.id);
  const target = () => definition()?.steps[state.active.step] ?? null;
  const record = id => state.records[id] ?? emptyRecord();
  const checkpoint = id => state.checkpoints[id] ?? 0;
  function save() {
    try {
      // Elapsed times belong to uninterrupted rides. Only checkpoint progress
      // for the two untimed activities is resumed on the next visit.
      storage?.setItem(saveKey, JSON.stringify({ records: state.records, checkpoints: state.checkpoints, active: state.active && {
        id: state.active.id, step: definition().timed ? 0 : state.active.step,
      } }));
    } catch { /* Play still works when storage is full or disabled. */ }
  }

  function start(id, resume = false) {
    if (!byId.has(id)) return false;
    previous = null;
    if (!resume) delete state.checkpoints[id];
    state.active = { id, step: checkpoint(id), elapsed: 0 };
    save();
    return true;
  }
  function quit() {
    if (state.active) delete state.checkpoints[state.active.id];
    previous = null;
    state.active = null;
    save();
  }
  function interrupt() {
    previous = null;
    if (!definition()?.timed || state.active.step === 0) return false;
    state.active.step = 0;
    state.active.elapsed = 0;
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
    const old = record(id), personalBest = challenge.timed && (!old.bestSeconds || elapsed < old.bestSeconds);
    const bestSeconds = personalBest ? elapsed : old.bestSeconds;
    state.records[id] = { finishes: old.finishes + 1, bestSeconds };
    quit();
    return { type: 'complete', id, step, label, elapsed, personalBest, bestSeconds };
  }
  function update({ x, z, y, mode, dt }) {
    const challenge = definition();
    if (!challenge || !Number.isFinite(x) || !Number.isFinite(z)) return null;
    if (mode === 'fly' || (challenge.timed && !rideMode(mode))) {
      return interrupt() ? { type: 'reset', id: challenge.id, label: 'Return to the start line to race again' } : null;
    }
    const step = target();
    if (step.inspect) return null;
    const seconds = Number.isFinite(dt) ? Math.max(0, dt) : 0;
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
  function canInspect(id, { x, z, mode, y }) {
    const step = target();
    return mode !== 'fly' && !!step?.inspect && step.inspect === id &&
      Math.hypot(x - step.x, z - step.z) <= step.radius &&
      (step.y === undefined || Math.abs(y - step.y) <= 1.1);
  }
  function inspect(id, pose) {
    return canInspect(id, pose) ? advance() : null;
  }
  return { start, quit, checkpoint, interrupt, update, inspect, canInspect, record, get active() { return state.active; }, get target() { return target(); } };
}

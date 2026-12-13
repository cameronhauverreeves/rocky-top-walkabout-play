import { deliveryDefinitions } from './campus-deliveries.js';
import { sealCenter as seal } from './seal-plaza.js';
import { hillWalk } from './walk-route.js';
import { campusWays } from './campus-ways.js';
import { makePath, along } from './campus-surfaces.js';
import { createChase, pursue } from './strip-chase.js';
import { rideBoostPads } from './ride-boosts.js';
import { sidequests, medalFor, playSidequest } from './campus-sidequests.js';

function stop(label, cleared, route, extra = {}) {
  const [x, z] = route.at(-1);
  return { label, cleared, route, x, z, radius: 4, ...extra };
}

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
    description: 'Stamp a postcard at the University Seal, the pedestrian bridge and Ayres Hall. Collect all three in your album.',
    start: hillWalk[11], lookAt: seal,
    steps: [
      stop('Stamp a postcard at the University Seal', 'Seal postcard stamped', [hillWalk[11], seal], { inspect: 'seal', marker: 'postcard', radius: 14 }),
      stop('Stamp a postcard at the pedestrian bridge', 'Bridge postcard stamped', [seal, ...hillWalk.slice(12, 38)], { inspect: 'pedbridge', marker: 'postcard', radius: 14, y: 36.78 }),
      stop('Stamp a postcard at Ayres Hall', 'Ayres postcard stamped', hillWalk.slice(37), { inspect: 'ayres', marker: 'postcard', radius: 14 }),
    ],
  },
  ...sidequests,
];

const byId = new Map(challenges.map(challenge => [challenge.id, challenge]));

export const flightChallengeGoal = 3;
const saveKey = 'rocky-top-walkabout:challenges:v1';
const rideMode = mode => mode === 'bike' || mode === 'scooter';
const emptyRecord = () => ({ finishes: 0, bestSeconds: null, medal:null });

function readSave(storage) {
  let data;
  try { data = JSON.parse(storage?.getItem(saveKey) ?? 'null'); } catch { /* Unavailable or damaged save. */ }
  const records = {}, checkpoints = {}, clocks = {};
  const legacyBall = data?.deliveryLayout !== 1;
  for (const { id, timed, steps, sidequest } of challenges) {
    const saved = data?.checkpoints?.[id];
    if (!(id === 'game-ball' && legacyBall) && !timed && Number.isInteger(saved) && saved > 0 && saved < steps.length) checkpoints[id] = saved;
    const clock = data?.clocks?.[id];
    if (checkpoints[id] && Number.isFinite(clock?.elapsed) && clock.elapsed>=0)
      clocks[id]={elapsed:clock.elapsed, assisted:!!clock.assisted};
    const item = data?.records?.[id];
    if (!Number.isSafeInteger(item?.finishes) || item.finishes <= 0) continue;
    const bestSeconds = Number.isFinite(item.bestSeconds) && item.bestSeconds > 0 ? item.bestSeconds : null;
    records[id] = { finishes:item.finishes, bestSeconds, medal:medalFor(id,bestSeconds) };
    if (sidequest && bestSeconds && Array.isArray(item.splits) && item.splits.length===steps.length-2 &&
        item.splits.every(t=>Number.isFinite(t) && t>=0)) records[id].splits=item.splits;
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
  // The pursuit starts before the first handoff. Unlike a carried item
  // it has no positive step number to identify a paused run.
  const pursuing=active && challenge.steps[active.step].chase;
  const chase = pursuing ? data?.active?.chase : data?.pausedChase;
  if (!checkpoints['strip-chase'] && Number.isFinite(chase?.station) &&
      chase.station>=0 && chase.station<1e7 && Number.isFinite(chase.elapsed) && chase.elapsed>=0) {
    if (pursuing) {
      active.elapsed=chase.elapsed;
      active.assisted=!!chase.assisted;
    }
    return {active,records,checkpoints,clocks,chase};
  }
  return {active,records,checkpoints,clocks};
}

export function createChallenges(storage) {
  const state = readSave(storage);
  let previous = null;
  const definition = () => byId.get(state.active?.id);
  // Each playthrough owns its moving marker. Keep the authored stop fixed
  // so another run (and the approach planner) always starts near Walgreens.
  let rider;
  function resetChase(saved) {
    const step=definition()?.steps[state.active.step];
    rider=step?.chase ? createChase(step,saved) : null;
  }
  resetChase(state.chase);
  let heistMarker;
  const target = () => {
    const step=definition()?.steps[state.active.step];
    if (step?.chase) return rider;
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
    if (rider?.chasing) state.chase={station:rider.station,launched:!rider.launchPad,
      elapsed:run.elapsed,assisted:!!run.assisted};
  }
  function save() {
    rememberClock();
    try {
      // The Strip has two moving participants. Resume the briefcase on
      // the same block as Davy instead of sending him back to the start.
      storage?.setItem(saveKey, JSON.stringify({ deliveryLayout:1, records: state.records, checkpoints: state.checkpoints, clocks:state.clocks,
        pausedChase:rider ? undefined : state.chase, active: state.active && {
        id: state.active.id, step: definition().timed ? 0 : state.active.step,
        chase:rider?.chasing ? state.chase : undefined,
      } }));
    } catch { /* Play still works when storage is full or disabled. */ }
  }

  function start(id, resume = false) {
    if (!byId.has(id)) return false;
    rememberClock();
    previous = null;
    if (!resume) {delete state.checkpoints[id]; delete state.clocks[id];}
    state.active = { id, step: checkpoint(id), elapsed: 0 };
    if (state.active.step) Object.assign(state.active,state.clocks[id] ?? {assisted:true});
    if (id==='strip-chase') {
      if (!resume) state.chase=undefined;
      if (state.chase) Object.assign(state.active,{elapsed:state.chase.elapsed,assisted:!!state.chase.assisted});
    }
    resetChase(state.chase);
    save();
    return true;
  }
  function quit() {
    if (state.active) {
      if (state.active.id==='strip-chase') state.chase=undefined;
      delete state.checkpoints[state.active.id];
      delete state.clocks[state.active.id];
    }
    previous = null;
    state.active = null;
    rider = null;
    save();
  }
  function interrupt() {
    previous = null;
    if (rider) {
      rider.previous=null;
      if (rider.chasing) {
        rider.resuming=true;
        rider.speed=rider.lean=0;
        save();
      }
    }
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
      if (rider) state.chase=undefined;
      rider = null;
      if (!challenge.timed) {
        state.checkpoints[id] = state.active.step;
        save();
      }
      const event={ type:'step', id, step, label, elapsed };
      if(challenge.sidequest && step>0){
        // Compare the same checkpoint on the player's best complete run.
        // A failed attempt never overwrites these splits.
        (state.active.splits??=[]).push(elapsed);
        const best=record(id).splits?.[step-1];
        if(best!=null)event.split=elapsed-best;
      }
      return event;
    }
    const old = record(id), ranked = elapsed>0 && !state.active.assisted;
    const personalBest = ranked && (!old.bestSeconds || elapsed < old.bestSeconds);
    const bestSeconds = personalBest ? elapsed : old.bestSeconds;
    const medal=medalFor(id,ranked ? elapsed : null);
    state.records[id] = { finishes: old.finishes + 1, bestSeconds, medal:medalFor(id,bestSeconds) };
    if (challenge.sidequest) state.records[id].splits=personalBest?state.active.splits:old.splits;
    const earnedFlight = old.finishes === 0 && completedCount() === flightChallengeGoal;
    quit();
    const cooled = challenge.cools ? elapsed > challenge.cools : undefined;
    return { type: 'complete', id, step, label, elapsed, personalBest, bestSeconds, previousBest:old.bestSeconds, medal, sidequest:!!challenge.sidequest, earnedFlight, cooled };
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
    if (!challenge.timed && (state.active.step || rider?.chasing || state.active.elapsed)) {
      if (!rider?.resuming) state.active.elapsed+=seconds;
      if (mode==='fly') state.active.assisted=true;
    }
    if (mode==='fly' && rider) rider.previous=null;
    if (mode === 'fly' || (challenge.timed && !rideMode(mode))) {
      return challenge.timed && interrupt() ? { type: 'reset', id: challenge.id, label: 'Return to the start line to race again' } : null;
    }
    const step = target();
    if (step.chase) {
      const cue = pursue(step,pose,Math.min(.25,Number.isFinite(frameDt) ? Math.max(0,frameDt) : seconds));
      if (cue==='caught') return advance();
      return cue ? {type:'chase',id:challenge.id,cue,label:'He’s off! Follow the briefcase.'} : null;
    }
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
      // Mounting directly on the stripe should allow a forward launch.
      if (from > 0 || to < 0 || to <= from || (!state.active.step && pose.grounded===false)) return null;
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
    get arcade() { return !!definition()?.sidequest; },
    // A ready player is physically on START. Show where to go next even
    // before moving a wheel, while the scoring gate remains at the start.
    get objective() { return state.active?.readyOrigin ? definition().steps[1] : target(); },
    get prioritizeRide() {
      const current = definition();
      return !!(rider || (current?.timed && !current.foot));
    },
    get pausedChase() { return !!state.chase && !rider; },
    get completedCount() { return completedCount(); },
    get flightUnlocked() { return completedCount() >= flightChallengeGoal; },
    get active() { return state.active; }, get target() { return target(); } };
}

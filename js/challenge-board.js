import { challenges, flightChallengeGoal } from './campus-challenges.js';
import { makePath, along } from './campus-surfaces.js';
import { createChallengeNavigation, nearestStation, routeFromStation } from './challenge-navigation.js';

const photos = {
  'game-ball': './assets/challenge-game-ball.webp',
  'lost-notebook': './assets/challenge-lost-notebook.webp',
  'birdie-duty': './assets/challenge-birdie-duty.webp',
  'smokeys-sprint': './assets/challenge-smokeys-sprint.webp',
  'hilltop-postcards': './assets/challenge-hilltop-postcards.webp',
  'hot-coffee': './assets/challenge-hot-coffee.webp',
  'strip-chase': './assets/challenge-strip-chase.webp',
};

function clock(seconds) {
  const tenths = Math.round(seconds * 10);
  return Math.floor(tenths / 600) + ':' + String(Math.floor(tenths / 10) % 60).padStart(2, '0') + '.' + tenths % 10;
}

const cargoNames = { football:'Game ball', notebook:'Field notebook', shuttles:'Shuttlecocks', coffee:'Hot coffee', briefcase:'Graded midterms' };
const deliveryReplies = {
  'game-ball': '“That’s our game ball. We’re ready for kickoff!”',
  'lost-notebook': '“My field notes! I’d have had to wing this whole tour.”',
  'birdie-duty': '“Fresh birdies! We can play the deciding game.”',
  'hot-coffee': '“Coffee! Now I can finish grading.”',
  'strip-chase': '“My midterms! Only slightly scuffed.”',
};
const postcardNames = {seal:'University Seal', pedbridge:'Pedestrian Bridge', ayres:'Ayres Hall'};
const printKey = 'rocky-top-walkabout:postcard:';

export function createChallengeBoard(game, { select, restart, leave, canStand }, storage) {
  const get = id => document.getElementById(id);
  const dialog = get('challenge-dialog');
  const hud = get('challenge-hud');
  const cards = new Map();
  const resultBox = get('challenge-result');
  const groups = new Map();
  const find = id => challenges.find(challenge => challenge.id === id);

  // Capture only the 3D view. Each stamp is a photograph from this player's
  // own camera, framed on the landscape paper even on a portrait phone.
  const prints = new Map();
  for (const id of Object.keys(postcardNames)) {
    try {
      const saved = storage?.getItem(printKey + id);
      if (saved?.startsWith('data:image/jpeg;base64,')) prints.set(id, saved);
    } catch {}
  }
  function fillPrint(figure, id, url) {
    const image = document.createElement('img');
    const caption = document.createElement('figcaption');
    image.src = url;
    image.alt = 'Your view at ' + postcardNames[id];
    caption.textContent = postcardNames[id];
    figure.replaceChildren(image, caption);
  }
  function capture(id, sceneCanvas) {
    const photo = document.createElement('canvas');
    photo.width = 480;
    photo.height = 300;
    const scale = Math.max(photo.width / sceneCanvas.width, photo.height / sceneCanvas.height);
    const w = sceneCanvas.width * scale, h = sceneCanvas.height * scale;
    try {
      photo.getContext('2d').drawImage(sceneCanvas, (480-w)/2, (300-h)/2, w, h);
      const url = photo.toDataURL('image/jpeg', .79);
      prints.set(id, url);
      try { storage?.setItem(printKey + id, url); } catch {}
      fillPrint(get('fresh-postcard'), id, url);
    } catch { return false; }
    return true;
  }
  function prepareAlbum(result) {
    const album = get('postcard-album');
    album.hidden = prints.size === 0;
    if (!prints.size) return;
    const list = get('postcard-prints');
    list.replaceChildren();
    for (const id of Object.keys(postcardNames)) {
      if (!prints.has(id)) continue;
      const figure = document.createElement('figure');
      figure.className = 'postcard-print';
      fillPrint(figure, id, prints.get(id));
      list.append(figure);
    }
    get('postcard-count').textContent = prints.size + ' / 3';
    if (result?.id === 'hilltop-postcards') album.open = true;
  }

  function createCard(challenge) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'challenge-card';
    const art = document.createElement('img');
    art.alt = '';
    art.src = photos[challenge.id];
    art.width = 132;
    art.height = 120;
    const copy = document.createElement('span');
    copy.className = 'challenge-copy';
    const title = document.createElement('strong');
    title.textContent = challenge.title;
    const description = document.createElement('span');
    description.className = 'challenge-description';
    description.textContent = challenge.description;
    const action = document.createElement('span');
    action.className = 'challenge-card-action';
    const length = challenge.steps.reduce((total, step) => total + makePath({points:step.route}).length, 0);
    const timing = document.createElement('span');
    timing.className = 'challenge-trip';
    if (challenge.timed) {
      const course = length - makePath({points:challenge.steps[0].route}).length;
      timing.textContent = Math.round(course / 10) * 10 + ' m timed course · Reach the start at Andy Holt';
    } else {
      const afterFirst = length - makePath({points:challenge.steps[0].route}).length;
      timing.textContent = Math.round(afterFirst / 10) * 10 + ' m from ' +
        (challenge.steps[0].interaction ? 'pickup to delivery' : 'first to last postcard');
    }
    copy.append(title, description, timing, action);
    button.append(art, copy);
    button.addEventListener('click', () => select(challenge));
    const group = challenge.steps.some(step => step.marker === 'handoff') ? 'Campus errands' : 'Race & explore';
    if (!groups.has(group)) {
      const section = document.createElement('section');
      const heading = document.createElement('h3');
      heading.textContent = group;
      section.append(heading);
      get('challenge-list').append(section);
      groups.set(group, section);
    }
    groups.get(group).append(button);
    return {button, action};
  }

  function prepare(result) {
    prepareAlbum(result);
    let completed = 0;
    for (const challenge of challenges) {
      if (!cards.has(challenge.id)) cards.set(challenge.id, createCard(challenge));
      const { button, action } = cards.get(challenge.id);
      const record = game.record(challenge.id);
      const current = game.active?.id === challenge.id;
      if (record.finishes) completed++;
      const verb = current || game.checkpoint(challenge.id) ? 'Continue' : record.finishes ? 'Replay' : 'Start';
      action.textContent = verb + ' →';
      action.dataset.record = record.finishes
        ? (challenge.timed ? 'Best ' + clock(record.bestSeconds) : '✓ Completed') : '';
      button.setAttribute('aria-label', [verb + ' ' + challenge.title, challenge.description.replace(/[.!]$/, ''), action.dataset.record].filter(Boolean).join('. '));
      button.classList.toggle('is-current', current);
    }
    get('flight-reward').textContent = game.flightUnlocked
      ? 'Flight unlocked · Use Fly to take off.'
      : 'Unlock flight · ' + game.completedCount + ' of ' + flightChallengeGoal + ' different challenges completed';
    get('challenge-total').textContent = completed + ' of ' + challenges.length + ' completed';
    get('leave-challenge').hidden = get('restart-challenge').hidden = !game.active;
    resultBox.hidden = !result;
    if (result) {
      const c = find(result.id);
      resultBox.textContent = '✓ ' + c.title + ' complete' +
        (c.timed ? ' · ' + clock(result.elapsed) + (result.personalBest ? ' · Personal best!' : '') : '!') + (result.earnedFlight ? ' · Flight unlocked!' : '');
    }
  }

  const approach = createChallengeNavigation(canStand);
  let currentTarget, authored, roads, directions, route, lastSearch, paintFrom = 0;
  function track(pose,mode) {
    const target = game.target;
    hud.hidden = !pose || !target;
    if (hud.hidden) {
      currentTarget = route = lastSearch = null; paintFrom = 0;
      return;
    }
    const challenge = find(game.active.id);
    const startLine = challenge.timed && game.active.step === 0;
    const origin = [pose.x,pose.z];
    get('challenge-hud-title').textContent = challenge.title;
    get('challenge-hud-count').textContent = (game.active.step + 1) + '/' + challenge.steps.length;
    get('challenge-next').textContent = target.label;
    const cargo = get('challenge-cargo');
    cargo.hidden = !target.item || target.marker === 'pickup' || target.marker === 'chase';
    if (!cargo.hidden) cargo.textContent = cargoNames[target.item];

    if (target !== currentTarget) {
      currentTarget = target;
      authored = makePath({points:target.route});
      roads = target.roads ? makePath({points:target.roads}) : null;
      directions = (target.directions ?? []).map(hint => ({
        at:nearestStation(authored,...hint.at).at, text:hint.text,
      }));
      route = lastSearch = null;
    }
    let closest = route && nearestStation(route,...origin);
    const local = nearestStation(authored,...origin);
    // A detour or switching challenges can put a player anywhere in town. Find
    // a fresh approach on selection and when they stray from the current path.
    if (!lastSearch || ((!closest || closest.dist > 14) &&
        Math.hypot(origin[0]-lastSearch[0],origin[1]-lastSearch[1]) > 8)) {
      lastSearch=origin;
      const onCourse = challenge.timed && !startLine;
      let points;
      paintFrom = 0;
      const onRoads = roads && nearestStation(roads,...origin);
      if (onCourse || (!startLine && local && local.dist < 4)) {
        points = onCourse ? target.route : routeFromStation(authored,local.at);
      } else if (onRoads && onRoads.dist < 70) {
        // A suggested ride by road, past the boost strips, then the usual way in.
        const ride = routeFromStation(roads,onRoads.at);
        points = [origin,...ride,...target.route];
        // Arrows are road paint: none on the way from the kerb out to the road.
        paintFrom = Math.hypot(ride[0][0]-origin[0],ride[0][1]-origin[1]);
      } else {
        points = approach(origin,target,startLine);
      }
      route = points.length > 1 ? makePath({points}) : null;
      closest = route && nearestStation(route,...origin);
    }

    const direct = Math.hypot(target.x-pose.x, target.z-pose.z);
    const hint = local?.dist < 13 && directions.findLast(hint => hint.at <= local.at + 2);
    let text = hint?.text ?? '';
    if (startLine) {
      text = (mode === 'bike' || mode === 'scooter')
        ? 'Cross the line on Andy Holt in the direction of the boost strips.'
        : 'Pick up a bike or scooter by the Andy Holt start line, then ride across.';
    } else if (!route && direct > target.radius + 2) {
      text = 'Head toward the marker. A mapped route will appear near a connected path.';
    }
    const landing = mode === 'fly' && direct < 18 && !challenge.timed;
    if (landing) text = 'Land to reach the marker on the ground.';
    const turn = get('challenge-turn');
    turn.hidden = !text || (!startLine && !landing && direct < target.radius + 1);
    if (!turn.hidden) turn.textContent = text;
    let aim = target, remaining = direct;
    // Close to a moving target, point straight at him rather than along a path.
    const onHisTail = target.chase && direct < 70;
    if (onHisTail) {
      turn.hidden = false;
      turn.textContent = mode !== 'bike' && mode !== 'scooter'
        ? 'You’ll never catch him on foot. Grab a scooter!'
        : direct < 10 ? 'Almost! Pull up right alongside him and grab it.'
        : 'He’s getting away! Hit the boost strips to close the gap.';
    } else if (closest && direct > target.radius && route.length > .01) {
      aim = along(route, closest.at + (closest.dist > 8 ? 0 : 4));
      remaining = closest.dist + route.length - closest.at;
    }
    const angle = pose.yaw - Math.atan2(pose.x-aim.x, pose.z-aim.z);
    get('challenge-bearing').style.transform = 'rotate(' + angle + 'rad)';
    get('challenge-distance').textContent = Math.round(remaining) + ' m';
    const timer = get('challenge-clock');
    timer.hidden = !challenge.timed;
    if (challenge.timed) timer.textContent = clock(game.active.elapsed);
    if (challenge.cools && game.active.step > 0) {
      // Count down the coffee's heat; once it is gone, say so plainly.
      const left = challenge.cools - game.active.elapsed;
      timer.hidden = false;
      timer.textContent = left > 0 ? '☕ Hot · ' + clock(left) : '☕ Gone cold';
      timer.classList.toggle('is-cold', left <= 0);
    } else timer.classList.remove('is-cold');
  }
  get('restart-challenge').addEventListener('click', () => {
    if (game.active) restart(find(game.active.id));
  });
  get('leave-challenge').addEventListener('click', leave);
  let nextErrand;
  function receipt(event, recipient) {
    const challenge = find(event.id);
    get('delivery-heading').textContent = '✓ ' + challenge.title + ' complete';
    get('delivery-reply').textContent = [deliveryReplies[event.id], recipient].filter(Boolean).join(' — ');
    const errands = challenges.filter(activity => activity.steps.some(step => step.marker === 'handoff'));
    const index = errands.indexOf(challenge);
    nextErrand = [...errands.slice(index+1), ...errands.slice(0,index)].find(activity => !game.record(activity.id).finishes);
    get('next-errand').textContent = nextErrand ? 'Next · ' + nextErrand.title : 'More challenges';
    get('delivery-reward').hidden = !event.earnedFlight;
    get('delivery-receipt').hidden = false;
  }
  function dismissReceipt() {
    const panel = get('delivery-receipt');
    if (panel.contains(document.activeElement)) get('scene').focus({preventScroll:true});
    panel.hidden = true;
  }
  get('next-errand').addEventListener('click', () => {
    if (nextErrand) select(nextErrand);
    else get('challenges-button').click();
  });
  return { dialog, prepare, track, capture, receipt, dismissReceipt, get route() { return route?.points; }, get paintFrom() { return paintFrom; } };
}

import { challenges } from './campus-challenges.js';
import { makePath, along, nearestOnSegment } from './campus-surfaces.js';

const photos = {
  'game-ball': './assets/challenge-game-ball.webp',
  'smokeys-sprint': './assets/challenge-smokeys-sprint.webp',
  'hilltop-postcards': './assets/challenge-hilltop-postcards.webp',
};

function clock(seconds) {
  const tenths = Math.round(seconds * 10);
  return Math.floor(tenths / 600) + ':' + String(Math.floor(tenths / 10) % 60).padStart(2, '0') + '.' + tenths % 10;
}

const postcardNames = {seal:'University Seal', pedbridge:'Pedestrian Bridge', ayres:'Ayres Hall'};
const printKey = 'rocky-top-walkabout:postcard:';

export function createChallengeBoard(game, { select, restart, leave }, storage) {
  const get = id => document.getElementById(id);
  const dialog = get('challenge-dialog');
  const hud = get('challenge-hud');
  const cards = new Map();
  const resultBox = get('challenge-result');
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
    copy.append(title, description, action);
    button.append(art, copy);
    button.addEventListener('click', () => select(challenge));
    get('challenge-list').append(button);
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
    get('challenge-total').textContent = completed + ' of ' + challenges.length + ' completed';
    get('leave-challenge').hidden = get('restart-challenge').hidden = !game.active;
    resultBox.hidden = !result;
    if (result) {
      const c = find(result.id);
      resultBox.textContent = '✓ ' + c.title + ' complete' +
        (c.timed ? ' · ' + clock(result.elapsed) + (result.personalBest ? ' · Personal best!' : '') : '!');
    }
  }

  let currentTarget, route;
  function track(pose) {
    const target = game.target;
    hud.hidden = !pose || !target;
    if (hud.hidden) return;
    const challenge = find(game.active.id);
    get('challenge-hud-title').textContent = challenge.title;
    get('challenge-hud-count').textContent = (game.active.step + 1) + '/' + challenge.steps.length;
    get('challenge-next').textContent = target.label;
    if (target !== currentTarget) {
      currentTarget = target;
      route = makePath({points:target.route});
    }
    // Follow the path around buildings and through the stadium gate. When a
    // player takes a shortcut straight to the objective, point at the finish.
    let aim = target, remaining = Math.hypot(target.x-pose.x, target.z-pose.z);
    if (remaining > Math.max(target.radius, 9) && route.length) {
      let closest;
      for (const segment of route.segments) {
        const hit = nearestOnSegment(segment, pose.x, pose.z);
        if (!closest || hit.dist < closest.dist) closest = hit;
      }
      aim = along(route, closest.at + (closest.dist > 10 ? 0 : 7));
      remaining = closest.dist + route.length - closest.at;
    }
    const angle = pose.yaw - Math.atan2(pose.x-aim.x, pose.z-aim.z);
    get('challenge-bearing').style.transform = 'rotate(' + angle + 'rad)';
    get('challenge-distance').textContent = Math.round(remaining) + ' m';
    const timer = get('challenge-clock');
    timer.hidden = !challenge.timed;
    if (challenge.timed) timer.textContent = clock(game.active.elapsed);
  }
  get('restart-challenge').addEventListener('click', () => {
    if (game.active) restart(find(game.active.id));
  });
  get('leave-challenge').addEventListener('click', leave);
  return { dialog, prepare, track, capture };
}

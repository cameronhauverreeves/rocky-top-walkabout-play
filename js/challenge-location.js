import { challenges } from './campus-challenges.js';

const key = 'rocky-top-walkabout:challenge-location:v1';
const modes = new Set(['walk', 'bike', 'scooter', 'fly']);
const coordinates = ['x', 'z', 'floorY', 'yaw', 'pitch', 'heading', 'altitude'];

function validPose(pose) {
  return modes.has(pose?.mode) && coordinates.every(field => Number.isFinite(pose[field]));
}

function campusUrl(href) {
  const url = new URL(href);
  return ['quarry', 'quarry-trail'].includes(url.searchParams.get('view')) ? null : url.href;
}

// Session storage scopes the physical position to this tab. Challenge records and
// carried items continue to use the game's existing, longer-lived progress save.
export function saveChallengeLocation(storage, href, active, pose) {
  try {
    const url = campusUrl(href);
    const challenge = challenges.find(activity => activity.id === active?.id);
    if (!url || !challenge || !challenge.steps[active.step] || !Number.isInteger(active.step) || !validPose(pose)) {
      storage?.removeItem(key);
      return;
    }
    // The race clock restarts on reload, even if Davy is halfway around the course.
    const step = challenge.timed ? 0 : active.step;
    storage?.setItem(key, JSON.stringify({ url, id:challenge.id, step, pose }));
  } catch {
    // Browsers can disable storage or run out of space during pagehide.
    try { storage?.removeItem(key); } catch {}
  }
}

export function takeChallengeLocation(storage, href, active, navigationType) {
  try {
    const saved = storage?.getItem(key);
    storage?.removeItem(key);
    if (!saved || !active || navigationType !== 'reload') return null;
    const data = JSON.parse(saved);
    const url = campusUrl(href);
    if (url && data?.url === url && data.id === active.id && data.step === active.step && validPose(data.pose)) {
      return data.pose;
    }
  } catch { /* Invalid or unavailable session data falls back to a normal arrival. */ }
  return null;
}

// Unlike a tab reload, Continue can happen tomorrow in another tab. A bookmark
// only applies to this errand and step. A different step must start in place.
const bookmarkKey=id=>'rocky-top-walkabout:continue:v1:'+id;
export function clearBookmark(storage,id){
  try {storage?.removeItem(bookmarkKey(id));}catch{}
}
export function writeBookmark(storage,active,pose) {
  if(!active || !validPose(pose))return;
  try {storage?.setItem(bookmarkKey(active.id),JSON.stringify({id:active.id,step:active.step,pose}));}catch{}
}
export function readBookmark(storage,active) {
  if(!active)return null;
  try {
    const saved=JSON.parse(storage?.getItem(bookmarkKey(active.id)));
    if(saved?.id===active.id && saved.step===active.step && validPose(saved.pose))return saved.pose;
  }catch{}
  return null;
}

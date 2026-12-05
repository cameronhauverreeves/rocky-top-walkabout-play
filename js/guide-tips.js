// One tip at a time, in plain words, until the player has actually done it.
// A finished lesson is remembered so returning players are not taught twice.
export const tipsKey = 'rocky-top-walkabout:tips:';

export function createGuideTips(root, storage) {
  const text = root?.querySelector('.guide-tip-text');
  let lesson = null, index = 0, doneAt = null, name = null;
  const learned = id => { try { return storage?.getItem(tipsKey + id) === '1'; } catch { return false; } };
  function show() {
    // A tip that no longer applies (say, hop off when already on foot) is passed over.
    while (lesson[index]?.skip?.()) index++;
    if (index >= lesson.length) { finish(); return; }
    const tip = lesson[index];
    root.classList.remove('is-done');
    text.innerHTML = tip.html;
    root.hidden = false;
  }
  function finish() {
    try { storage?.setItem(tipsKey + name, '1'); } catch { /* Tips still work without storage. */ }
    lesson = null; root.hidden = true;
  }
  return {
    // Start a lesson unless it was finished before (or another is running).
    start(id, tips, { force = false } = {}) {
      if (!root || (lesson && !force) || (!force && learned(id))) return false;
      lesson = tips; index = 0; doneAt = null; name = id;
      show();
      return true;
    },
    // Check the current tip; a ticked tip lingers for a beat, then the next.
    update(time) {
      if (!lesson) return;
      const tip = lesson[index];
      if (doneAt === null && tip.done()) { doneAt = time; root.classList.add('is-done'); }
      if (doneAt !== null && time - doneAt > .9) {
        doneAt = null;
        if (++index >= lesson.length) finish(); else show();
      }
    },
    hide(hidden) { if (root && lesson) root.hidden = hidden; },
    stop() { if (lesson) finish(); },
    learned,
    get active() { return name && lesson ? name : null; },
    get tip() { return lesson?.[index] ?? null; },
  };
}

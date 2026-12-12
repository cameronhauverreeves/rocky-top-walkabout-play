// A handheld-RPG style text box: a name tab, text typed out a letter at a
// time, and a bobbing arrow when the line is done. Press to finish the line,
// press again for the next one. The game drives it with update(dt).
export const lettersPerSecond = 48;

export function createStoryBox(root) {
  const name = root.querySelector('.story-name'), text = root.querySelector('.story-text');
  const spoken = root.querySelector('.story-spoken'), next = root.querySelector('.story-next');
  let lines = [], index = 0, shown = 0, done = null, instant = false;

  function show() {
    const [speaker, line] = lines[index];
    name.hidden = !speaker;
    name.textContent = speaker ?? '';
    shown = instant ? line.length : 0;
    text.textContent = line.slice(0, shown);
    spoken.textContent = (speaker ? speaker + ': ' : '') + line;
    next.hidden = shown < line.length;
  }
  function open(story, {onClose, reducedMotion = false} = {}) {
    if (!story?.length) { onClose?.(); return; }
    lines = story; index = 0; done = onClose; instant = reducedMotion;
    root.hidden = false;
    show();
  }
  function close() {
    root.hidden = true;
    const finished = done;
    lines = []; done = null;
    finished?.();
  }
  // Finish typing the line, or move on to the next one.
  function advance() {
    if (root.hidden) return;
    const line = lines[index][1];
    if (shown < line.length) {
      shown = line.length;
      text.textContent = line;
      next.hidden = false;
      return;
    }
    if (++index < lines.length) show();
    else close();
  }
  function update(dt) {
    if (root.hidden) return;
    const line = lines[index][1];
    if (shown >= line.length) return;
    shown = Math.min(line.length, shown + dt * lettersPerSecond);
    text.textContent = line.slice(0, Math.floor(shown));
    next.hidden = shown < line.length;
  }
  root.addEventListener('click', advance);
  function cancel() { done = null; close(); }
  return { open, advance, update, skip:close, cancel, get showing() { return !root.hidden; },
    get line() { return lines[index]; } };
}

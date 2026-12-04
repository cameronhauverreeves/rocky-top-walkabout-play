// Camera angles follow Three.js: looking right decreases yaw, looking up increases pitch.
export function createLookControls(canvas, { enabled, manualEnabled = () => true, onLook, onLockChange, preferences }) {
  const doc = canvas.ownerDocument;
  const sceneTouches = new Set();
  let gesture = null, requested = false, wasLocked = false, lastUnlock = -Infinity;
  let lockDenied = false;
  let supported = typeof canvas.requestPointerLock === 'function';
  const frame = doc.defaultView.frameElement;
  if (frame?.hasAttribute('sandbox') && !frame.sandbox.contains('allow-pointer-lock')) supported = false;

  const canLook = () => enabled() && manualEnabled();

  function turn(dx, dy, scale) {
    if ((!dx && !dy) || !canLook()) return;
    const prefs = preferences();
    const gain = scale * prefs.sensitivity;
    onLook(-dx * gain, dy * gain * (prefs.invertY ? 1 : -1) * .84);
  }
  function release() {
    // The active drag can already be canceled by a second finger while the
    // browser still has the first finger captured on the canvas.
    const pointers = new Set(sceneTouches);
    if (gesture) pointers.add(gesture.id);
    gesture = null;
    sceneTouches.clear();
    for (const pointer of pointers) {
      if (canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
    }
    requested = false;
    if (doc.pointerLockElement === canvas) doc.exitPointerLock();
  }
  function consumeEscape() {
    // Browsers can dispatch the native unlock before or after the Escape key.
    if (doc.pointerLockElement === canvas || wasLocked || requested) {
      release();
      return true;
    }
    return performance.now() - lastUnlock < 180;
  }
  function requestLock() {
    if (!canLook() || !supported || requested || doc.pointerLockElement) return;
    requested = true;
    try {
      // Safari versions with the original API return void here.
      canvas.requestPointerLock()?.catch(lockFailed);
    } catch (error) {
      lockFailed(error);
    }
  }
  function lockFailed(error) {
    // A sandbox/policy failure lasts for this page. Transient denial (for
    // example just after Escape) still allows retry on a later deliberate click.
    if (error?.name === 'SecurityError' || error?.name === 'NotSupportedError') supported = false;
    if (!requested) return;
    requested = false;
    lockDenied = true;
    onLockChange(false);
  }

  doc.addEventListener('pointerlockchange', () => {
    const locked = doc.pointerLockElement === canvas;
    if (locked && (!requested || !canLook())) {
      doc.exitPointerLock();
      return;
    }
    requested = false;
    if (locked === wasLocked) return;
    wasLocked = locked;
    if (locked) lockDenied = false;
    else lastUnlock = performance.now();
    onLockChange(locked);
  });
  doc.addEventListener('pointerlockerror', lockFailed);
  // Relative mouse movement continues when the virtual cursor reaches the edge.
  doc.addEventListener('mousemove', e => {
    if (doc.pointerLockElement === canvas) turn(e.movementX, e.movementY, .003);
  });

  canvas.addEventListener('pointerdown', e => {
    if (!canLook() || doc.pointerLockElement || e.button !== 0 ||
        e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.pointerType === 'touch') {
      sceneTouches.add(e.pointerId);
      if (sceneTouches.size > 1) {
        // A second finger on the scene starts a different gesture. A thumb
        // held on the separate movement stick never enters this set.
        gesture = null;
        return;
      }
    }
    if (gesture) return;
    canvas.focus({ preventScroll: true });
    gesture = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (gesture?.id !== e.pointerId) return;
    if (!canLook()) { release(); return; }
    const dx = e.clientX - gesture.x, dy = e.clientY - gesture.y;
    if (!gesture.moved && Math.hypot(dx, dy) < 4) return;
    gesture.moved = true;
    gesture.x = e.clientX;
    gesture.y = e.clientY;
    // A phone-width swipe turns around. Larger screens need less rotation per pixel.
    const scale = e.pointerType === 'touch' ? Math.PI / Math.max(350, Math.min(720, canvas.clientWidth)) : .004;
    turn(dx, dy, scale);
  });
  canvas.addEventListener('pointerup', e => {
    sceneTouches.delete(e.pointerId);
    if (gesture?.id !== e.pointerId) return;
    const click = !gesture.moved && Math.hypot(e.clientX - gesture.x, e.clientY - gesture.y) < 4;
    gesture = null;
    if (click && e.pointerType === 'mouse') requestLock();
  });
  for (const type of ['pointercancel', 'lostpointercapture']) {
    canvas.addEventListener(type, e => {
      sceneTouches.delete(e.pointerId);
      if (gesture?.id === e.pointerId) gesture = null;
    });
  }
  // Trackpad users can pan over the scene without holding a click. Leave
  // pinch zoom and browser shortcuts alone; scrolling menus is independent.
  canvas.addEventListener('wheel', e => {
    if (!canLook() || gesture || doc.pointerLockElement || e.ctrlKey || e.metaKey || e.altKey) return;
    const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1;
    e.preventDefault();
    turn(e.deltaX * unit, e.deltaY * unit, .0035);
  }, { passive: false });

  return {
    get dragging() { return !!gesture?.moved; },
    get locked() { return doc.pointerLockElement === canvas; },
    get canLock() { return manualEnabled() && supported && !lockDenied; },
    consumeEscape, release,
  };
}

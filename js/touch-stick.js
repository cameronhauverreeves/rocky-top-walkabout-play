// Keep a quiet band on both axes. A slightly off-centre push shouldn't
// veer, and a sideways turn at rest shouldn't engage reverse.
function axis(value, full) {
  const dead = .17;
  if (Math.abs(value) <= dead) return 0;
  return Math.sign(value) * Math.min(1, (Math.abs(value) - dead) / (full - dead));
}

export function bindTouchStick(pad, stick) {
  const thumb = pad.firstElementChild;
  let cx, cy, range, travel;

  function move(event) {
    const dx = event.clientX - cx, dz = event.clientY - cy;
    // Beyond the rim keep steering by angle. A full diagonal keeps enough
    // forward input to sprint while turning, on foot and on a bike.
    const span = Math.max(range, Math.hypot(dx, dz));
    const turn = axis(dx / span, .82);
    stick.x = turn * (.6 + .4 * Math.abs(turn));
    stick.z = axis(dz / span, .73);
    pad.classList.toggle('full-forward', stick.z < -.88);
    const scale = travel / Math.max(1, Math.hypot(stick.x, stick.z));
    thumb.style.transform = 'translate(' + stick.x * scale + 'px,' + stick.z * scale + 'px)';
  }

  function clear() {
    const id = stick.id;
    Object.assign(stick, { id:null, x:0, z:0 });
    pad.classList.remove('held', 'full-forward');
    thumb.style.transform = '';
    if (id !== null && pad.hasPointerCapture(id)) pad.releasePointerCapture(id);
  }

  pad.addEventListener('pointerdown', event => {
    // A second thumb can start steering while the first holds Climb or Hop.
    if (stick.id !== null || event.button !== 0) return;
    event.preventDefault();
    // Read layout once per press. CSS sets different pad sizes in landscape.
    const box = pad.getBoundingClientRect();
    const size = Math.min(box.width, box.height);
    if (!size) return;
    cx = box.left + box.width / 2;
    cy = box.top + box.height / 2;
    range = size * .4;
    travel = Math.max(0, (size - thumb.offsetWidth) / 2 - 1);
    pad.setPointerCapture(event.pointerId);
    stick.id = event.pointerId;
    pad.classList.add('held');
    move(event);
  });
  pad.addEventListener('pointermove', event => {
    if (event.pointerId !== stick.id) return;
    if (event.pointerType === 'mouse' && !event.buttons) clear();
    else move(event);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    pad.addEventListener(type, event => {
      if (event.pointerId === stick.id) clear();
    });
  }
  return clear;
}

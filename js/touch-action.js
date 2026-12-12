// A thumb on the stick owns the primary touch. Browsers don't reliably
// synthesize a click for the other thumb, even when it taps a real button.
export function bindTouchAction(button, activate = () => button.click()) {
  let tap = null, suppressClick = false;
  const inside = e => e.clientX >= tap.left && e.clientX <= tap.right &&
    e.clientY >= tap.top && e.clientY <= tap.bottom;

  button.addEventListener('pointerdown', e => {
    suppressClick = false;
    if (e.pointerType !== 'touch' || e.isPrimary || button.disabled || tap) return;
    const {left,right,top,bottom} = button.getBoundingClientRect();
    tap = {id:e.pointerId, left,right,top,bottom};
    button.setPointerCapture(e.pointerId);
  });
  button.addEventListener('pointermove', e => {
    if (tap?.id === e.pointerId && !inside(e)) tap.cancelled = true;
  });
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    button.addEventListener(type, e => {
      if (tap?.id !== e.pointerId) return;
      const fire = type === 'pointerup' && !tap.cancelled && inside(e);
      tap = null;
      suppressClick = true;
      if (fire && !button.disabled && !button.closest('[hidden],[inert]')) activate();
    });
  }
  // If Safari also sends a compatibility click, consume only that click.
  // A new press resets the guard. Keyboard, programmatic and accessibility
  // activations have detail zero and continue through the normal handler.
  button.addEventListener('click', e => {
    if (!suppressClick || !e.detail) return;
    suppressClick = false;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
}

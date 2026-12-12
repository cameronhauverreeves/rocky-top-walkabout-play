// Keep landmarks tucked away until requested, including on wide screens.
// A deliberate tap overrides the automatic choice for the current stretch.
export function createFieldGuideRail(card, openButton, closeButton) {
  const compact = matchMedia('(max-width: 560px), (pointer: coarse) and (orientation: landscape) and (max-height: 540px)');
  let active = false, traveling = false, override = null;
  let movingSince = null, lastMovement = -Infinity;

  function display() {
    const expanded = override ?? false;
    const focus = document.activeElement;
    card.hidden = !expanded;
    card.classList.toggle('guide-open', active && expanded);
    closeButton.hidden = !active || !expanded;
    openButton.hidden = !active || expanded;
    openButton.setAttribute('aria-expanded', String(expanded));
    if (active && !expanded && card.contains(focus)) openButton.focus({preventScroll: true});
    else if (active && expanded && focus === openButton) closeButton.focus({preventScroll: true});
  }

  openButton.addEventListener('click', () => { override = true; display(); });
  closeButton.addEventListener('click', () => { override = false; display(); });
  compact.addEventListener('change', () => { override = null; display(); });
  display();
  return {
    start() { active = true; display(); },
    update(now, speed) {
      if (speed > .28) {
        movingSince ??= now;
        lastMovement = now;
      } else {
        movingSince = null;
      }
      const moving = traveling ? now - lastMovement < 2400 : movingSince !== null && now - movingSince > 360;
      if (moving === traveling) return;
      traveling = moving;
      // Keep an explicitly opened list usable while keyboard focus is inside it.
      if (moving && card.contains(document.activeElement)) return;
      override = null;
      display();
    }
  };
}

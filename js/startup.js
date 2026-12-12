const loader = document.getElementById('campus-loader');
const meter = document.getElementById('loading-meter');
const percent = document.getElementById('loading-percent');
const label = document.getElementById('loading-stage');
const retry = document.getElementById('loading-retry');

function report(value, message) {
  loader.style.setProperty('--load-progress', `${value}%`);
  meter.setAttribute('aria-valuenow', String(value));
  percent.textContent = `${value}%`;
  if (label.textContent !== message) label.textContent = message;
}

// Give the browser a paint between CPU-heavy pieces of the 3D world build.
let lastPaint = -Infinity;
async function showStage(value, message) {
  report(value, message);
  // Several quick build steps can share a frame. Keep the first paint and
  // the last two (first render and completion) even on a fast connection.
  if (value < 96 && performance.now() - lastPaint < 24) return;
  await new Promise(resolve => {
    if (document.hidden) setTimeout(resolve, 0);
    else requestAnimationFrame(() => setTimeout(resolve, 0));
  });
  lastPaint = performance.now();
}

async function launch() {
  const downloading = 'Loading maps and game files';
  await showStage(1, downloading);
  // These are shared dependencies of app.js. Module imports reuse the same fetch.
  let downloadProgress = 1;
  function counted(module, weight) {
    return module.then(() => {
      downloadProgress += weight;
      if (retry.hidden) report(downloadProgress, downloading);
    });
  }
  const [game] = await Promise.all([
    import('./app.js'),
    counted(import('./three.module.min.js'), 5),
    counted(import('./elevation.js'), 5),
    counted(import('./geography.js'), 3),
    counted(import('./campus-footprints.js'), 3),
  ]);
  const playable = await game.startGame(showStage);
  if (playable) await showStage(100, 'Ready to explore');
  document.getElementById('app').inert = false;
  loader.classList.add('loader-finishing');
  loader.inert = true;
  if (playable && !document.getElementById('view-controls').hidden) {
    document.getElementById('scene').focus({preventScroll: true});
  }
  if (playable && !matchMedia('(prefers-reduced-motion: reduce)').matches && loader.animate) {
    await loader.animate([{opacity: 1}, {opacity: 0}], {duration: 150, easing: 'ease-out'}).finished.catch(() => {});
  }
  loader.hidden = true;
}

launch().catch(error => {
  console.error('The simulator could not load.', error);
  retry.hidden = false;
  label.textContent = 'The game couldn’t load. Check your connection and try again.';
  meter.hidden = true;
  percent.hidden = true;
});

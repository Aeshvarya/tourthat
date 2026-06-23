// main.js
// ─────────────────────────────────────────────────────────────────────────────
// The router. It loads a property's tour.json, decides whether to show the 360°
// baseline or the 3D splat, wires the HUD (share, mode toggle, controls hint),
// and lets you switch modes if both exist.
//
// URL params:
//   ?tour=/tours/sample/tour.json   load a property config (the normal way)
//   ?mode=360 | splat               force a starting mode (optional)
//   ?scene=<splat-url>              legacy: jump straight to a bare splat
// With no params it loads the bundled demo so the dev server shows something.
// ─────────────────────────────────────────────────────────────────────────────

import { startTour360 } from './tour360.js';
// NOTE: splat.js (and its heavy Gaussian-splat library) is imported lazily inside
// renderSplat() so a 360-only listing never downloads it — matters on mobile data.

// ── DOM refs ────────────────────────────────────────────────────────────────
const container = document.getElementById('canvas-container');
const loaderEl = document.getElementById('loader');
const loaderFill = document.getElementById('loader-fill');
const loaderPercent = document.getElementById('loader-percent');
const noSceneEl = document.getElementById('no-scene');
const propertyBadgeEl = document.getElementById('property-badge');
const propertyNameEl = document.getElementById('property-name');
const controlsHintEl = document.getElementById('controls-hint');
const shareBtnEl = document.getElementById('share-btn');
const modeBtnEl = document.getElementById('mode-btn');
const toastEl = document.getElementById('toast');

// ── Small HUD helpers ─────────────────────────────────────────────────────────
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  setTimeout(() => toastEl.classList.remove('show'), 2500);
}

function setLoader(fraction) {
  const p = Math.max(0, Math.min(100, Math.round(fraction * 100)));
  loaderFill.style.width = `${p}%`;
  loaderPercent.textContent = p >= 100 ? 'Ready' : `Loading… ${p}%`;
}

function showLoader() {
  loaderFill.style.width = '0%';
  loaderPercent.textContent = 'Loading…';
  loaderEl.classList.remove('hidden');
}

function hideLoader() {
  setLoader(1);
  setTimeout(() => loaderEl.classList.add('hidden'), 400);
}

function controlItem(key, label) {
  return `<div class="control-item"><span class="key">${key}</span> ${label}</div>`;
}

// Each mode is driven differently, so the on-screen hint changes with it.
function setControlsHint(mode) {
  if (mode === '360') {
    propertyBadgeEl.textContent = '360° Tour';
    controlsHintEl.innerHTML =
      controlItem('Drag', 'Look') +
      controlItem('Arrows', 'Walk') +
      controlItem('Scroll', 'Zoom');
  } else {
    propertyBadgeEl.textContent = '3D Tour';
    controlsHintEl.innerHTML =
      controlItem('W A S D', 'Move') +
      controlItem('Mouse', 'Look') +
      controlItem('Scroll', 'Speed');
  }
}

shareBtnEl.addEventListener('click', () => {
  navigator.clipboard
    .writeText(window.location.href)
    .then(() => showToast('Link copied to clipboard!'))
    .catch(() => showToast('Copy failed — long-press the URL'));
});

// ── Mode rendering ────────────────────────────────────────────────────────────
// We keep a handle on whatever is currently mounted so we can tear it down
// cleanly before mounting the other mode (otherwise two WebGL contexts leak).
let current = null; // { viewer, type }
let activeConfig = null;
let activeMode = null;

function teardown() {
  if (!current) return;
  try {
    if (current.type === 'splat') current.viewer.dispose?.();
    else current.viewer.destroy?.();
  } catch (e) {
    console.warn('teardown error (non-fatal):', e);
  }
  current = null;
  container.innerHTML = '';
}

function render360(config) {
  showLoader();
  // Safety net: never let the loader hang forever — reveal after 12s regardless
  // and log so a real failure is debuggable instead of a black screen.
  const safety = setTimeout(() => {
    console.warn('360 tour: ready signal not received in 12s — revealing anyway.');
    hideLoader();
  }, 12000);

  const viewer = startTour360(container, config, {
    onReady: () => {
      clearTimeout(safety);
      hideLoader();
    },
    onError: (err) => {
      clearTimeout(safety);
      console.error('360 tour failed to load a room:', err);
      loaderPercent.textContent = 'Failed to load room';
    },
  });
  current = { viewer, type: '360' };
  activeMode = '360';
  setControlsHint('360');
  updateModeButton();
}

async function renderSplat(config) {
  showLoader();
  try {
    const { startSplat } = await import('./splat.js');
    const viewer = await startSplat(container, config.splat, setLoader);
    hideLoader();
    current = { viewer, type: 'splat' };
    activeMode = 'splat';
    setControlsHint('splat');
    updateModeButton();
  } catch (err) {
    console.error('splat load failed:', err);
    loaderPercent.textContent = 'Failed to load 3D scene';
    // Reliability rule: a broken splat must never strand the buyer.
    // Fall back to the always-working 360 tour if we have rooms.
    if ((config.rooms || []).length > 0) {
      showToast('3D unavailable — showing 360° tour');
      teardown();
      render360(config);
    }
  }
}

function render(config, mode) {
  teardown();
  if (mode === 'splat') renderSplat(config);
  else render360(config);
}

// The toggle only makes sense when BOTH layers exist for this property.
function updateModeButton() {
  const hasBoth = (activeConfig?.rooms || []).length > 0 && !!activeConfig?.splat;
  modeBtnEl.hidden = !hasBoth;
  if (hasBoth) modeBtnEl.textContent = activeMode === 'splat' ? 'View 360°' : 'View in 3D';
}

modeBtnEl.addEventListener('click', () => {
  const next = activeMode === 'splat' ? '360' : 'splat';
  render(activeConfig, next);
});

// ── Boot ──────────────────────────────────────────────────────────────────────
function resolveStartMode(config, forced) {
  const has360 = (config.rooms || []).length > 0;
  const hasSplat = !!config.splat;
  let mode = forced || config.defaultMode || (has360 ? '360' : 'splat');
  // Never start in a mode we can't actually render — fall back to the other.
  if (mode === 'splat' && !hasSplat) mode = '360';
  if (mode === '360' && !has360) mode = 'splat';
  return has360 || hasSplat ? mode : null;
}

async function boot() {
  const params = new URLSearchParams(window.location.search);
  const tourUrl = params.get('tour');
  const sceneUrl = params.get('scene');
  const forcedMode = params.get('mode');

  let config;
  if (tourUrl) {
    // Normal path: load the property's config file.
    const res = await fetch(decodeURIComponent(tourUrl));
    if (!res.ok) throw new Error(`Couldn't load tour: ${res.status}`);
    config = await res.json();
  } else if (sceneUrl) {
    // Legacy path: a bare splat URL with no surrounding tour.
    config = { property: { name: params.get('name') || '' }, splat: decodeURIComponent(sceneUrl), rooms: [] };
  } else {
    // No params → show the bundled demo so the app is never blank.
    const res = await fetch('/tours/sample/tour.json');
    config = await res.json();
  }

  activeConfig = config;
  if (config.property?.name) propertyNameEl.textContent = config.property.name;

  const mode = resolveStartMode(config, forcedMode);
  if (!mode) {
    loaderEl.classList.add('hidden');
    noSceneEl.classList.add('visible');
    return;
  }
  render(config, mode);
}

boot().catch((err) => {
  console.error(err);
  loaderEl.classList.add('hidden');
  noSceneEl.classList.add('visible');
});

import '../styles/main.css';

import { SEASONS, defaultSeasonFor, applySeasonToDocument } from './seasons.js';
import { DEFAULT_BRAND_PALETTE, extractLogoPalette, applyBrandToDocument, BRAND } from './brand.js';
import { LAYOUTS, STYLES, listLayouts, listStyles, presetsFor } from './frames/registry.js';
import { MOTIF_STICKERS, rng } from './frames/motifs.js';
import { renderComposite, motifCanvas } from './render.js';
import { FILTERS } from './filters.js';
import { loadOttyPack, loadLocalFiles } from './otty.js';
import { startCamera, stopCamera, listCameras, captureFrame, filesToCanvases, explainCameraError } from './camera.js';
import { attachStickerEditor, newStickerId } from './stickers.js';
import { exportBlob, fileName, download, copyImage, shareImage } from './export.js';
import { startAmbient } from './ambient.js';
import { mountTree } from './tree.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const PREF_KEY = 'offy-photobooth:prefs:v3';
const MAX_SLOTS = 4;
const WORDS = ['zero', 'one', 'two', 'three', 'four'];

/* ---------------- state ---------------- */
const state = {
  screen: 'landing',
  season: defaultSeasonFor(),
  layout: 'strip-4',
  style: 'gingham',
  photos: Array(MAX_SLOTS).fill(null),
  filter: 'none',
  title: null,
  subline: null,
  dateStamp: false,
  stickers: [],
  frameMascot: 'auto',
  mirror: true,
  countdown: 3,
  deviceId: null,
  selectedSlot: null,
  selectedSticker: null,
  exportScale: 2,
  exportFormat: 'png',
};
const PREF_FIELDS = ['season', 'layout', 'style', 'filter', 'dateStamp', 'mirror', 'countdown', 'exportScale', 'exportFormat', 'frameMascot'];
try {
  const saved = JSON.parse(localStorage.getItem(PREF_KEY) || '{}');
  PREF_FIELDS.forEach((k) => { if (k in saved) state[k] = saved[k]; });
  if (!LAYOUTS[state.layout]) state.layout = 'strip-4';
  if (!STYLES[state.style]) state.style = 'gingham';
  if (!SEASONS[state.season]) state.season = defaultSeasonFor();
} catch { /* storage unavailable */ }
const savePrefs = () => {
  try { localStorage.setItem(PREF_KEY, JSON.stringify(Object.fromEntries(PREF_FIELDS.map((k) => [k, state[k]])))); } catch { /* ignore */ }
};

let brand = DEFAULT_BRAND_PALETTE;
let otty = { items: [], manifestStatus: '' };
let logoImg = null;
let camReady = false;
let shooting = false;
let cancelShoot = false;

const slotCount = () => LAYOUTS[state.layout].slots.length;
const slotAspect = (i) => { const s = LAYOUTS[state.layout].slots[Math.min(i, slotCount() - 1)]; return s.w / s.h; };
const renderCtx = () => ({ brand, ottyItems: otty.items, logoImg });

/* ---------------- toast ---------------- */
let toastTimer;
function toast(msg, ms = 2600) {
  const t = $('#toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
}

/* ---------------- sample photos (landing hero) ---------------- */
function makeSample(i, seasonId) {
  const c = document.createElement('canvas'); c.width = 640; c.height = 480;
  const ctx = c.getContext('2d');
  const r = rng(i * 31 + (seasonId === 'tet' ? 7 : 1));
  const pal = seasonId === 'tet'
    ? [['#F8D9A8', '#E7A1A9'], ['#F6E3B8', '#F0B9C3'], ['#FCE7C2', '#E8B36A'], ['#F9D2D8', '#F4C27A']]
    : [['#D9CBB0', '#7E9A86'], ['#E8D8BE', '#A9887A'], ['#CFC2A8', '#6F8C78'], ['#E3D3B5', '#B18A6E']];
  const [a, b] = pal[i % 4];
  const g = ctx.createLinearGradient(0, 0, 640, 480); g.addColorStop(0, a); g.addColorStop(1, b);
  ctx.fillStyle = g; ctx.fillRect(0, 0, 640, 480);
  for (let k = 0; k < 18; k++) {
    ctx.fillStyle = `rgba(255,${230 + r() * 25 | 0},${190 + r() * 50 | 0},${0.15 + r() * 0.25})`;
    ctx.beginPath(); ctx.arc(r() * 640, r() * 240, 10 + r() * 40, 0, Math.PI * 2); ctx.fill();
  }
  const people = 1 + (i % 2);
  for (let p = 0; p < people; p++) {
    const cx = people === 1 ? 320 + (r() - 0.5) * 60 : 220 + p * 200;
    ctx.fillStyle = `rgba(60,40,30,${0.32 + p * 0.06})`;
    ctx.beginPath(); ctx.ellipse(cx, 230, 62, 76, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx, 480, 150, 150, 0, Math.PI, 0); ctx.fill();
  }
  return c;
}

/* ---------------- season & brand ---------------- */
function setSeason(id) {
  state.season = id;
  applySeasonToDocument(id);
  const s = SEASONS[id];
  $$('.season-switch button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.season === id)));
  $('#topbar-note').textContent = id === 'tet' ? `${s.greeting} · 2027` : 'Merry Christmas & Happy New Year';
  $('#in-title').placeholder = s.greeting;
  $('#in-sub').placeholder = s.subline;
  savePrefs();
  buildPresets(); buildStickerTray();
  renderAll();
}

/* ---------------- screens ---------------- */
function go(screen) {
  state.screen = screen;
  $$('.screen').forEach((el) => el.classList.toggle('is-active', el.id === 'screen-' + screen));
  if (screen === 'booth') { renderBooth(); startCam(); } else { stopCamera(); camReady = false; }
  if (screen === 'studio') { state.selectedSlot = null; buildPresets(); renderStudioControls(); requestAnimationFrame(renderPreview); }
  document.body.classList.toggle('on-landing', screen === 'landing');
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
}

/* sample photos used by preset thumbnails before any photo is taken */
let heroSamples = {};

/* ---------------- booth ---------------- */
function buildLayoutSeg(container, onPick) {
  container.innerHTML = '';
  listLayouts().forEach((L) => {
    const b = document.createElement('button');
    b.setAttribute('role', 'radio');
    b.dataset.layout = L.id;
    b.textContent = L.label;
    b.setAttribute('aria-checked', String(L.id === state.layout));
    b.onclick = () => onPick(L.id);
    container.appendChild(b);
  });
}

function setLayout(id) {
  const old = LAYOUTS[state.layout], next = LAYOUTS[id];
  if (old !== next) {
    state.stickers = state.stickers.map((s) => ({ ...s, x: (s.x / old.w) * next.w, y: (s.y / old.h) * next.h, w: (s.w / old.w) * next.w }));
  }
  state.layout = id;
  if (state.selectedSlot != null && state.selectedSlot >= next.slots.length) state.selectedSlot = null;
  savePrefs();
  renderBooth(); renderStudioControls(); buildPresets(); renderPreview();
}

function renderBooth() {
  buildLayoutSeg($('#booth-layouts'), setLayout);
  const n = slotCount();
  const filled = state.photos.slice(0, n).filter(Boolean).length;
  $('#booth-count').textContent = `${filled} of ${n} taken`;
  $('#chip-count').textContent = `${filled}/${n}`;
  $('#btn-develop').disabled = filled === 0 || shooting;
  $$('#countdown-seg button').forEach((b) => b.setAttribute('aria-checked', String(+b.dataset.countdown === state.countdown)));
  $('#btn-mirror').setAttribute('aria-pressed', String(state.mirror));
  $('#btn-mirror').textContent = state.mirror ? 'Mirrored' : 'Not mirrored';
  $('#stage').classList.toggle('mirrored', state.mirror);
  const btn = $('#btn-shoot');
  const empty = state.photos.slice(0, n).filter((p) => !p).length;
  btn.textContent = shooting ? 'Stop'
    : state.selectedSlot != null ? `Retake ${state.selectedSlot + 1}`
    : empty === n ? `Take ${WORDS[n]}`
    : empty > 0 ? `Take ${empty} more`
    : 'Retake all';
  renderThumbs($('#booth-thumbs'), 'booth');
  updateGuide();
}

function updateGuide(activeIndex) {
  const stage = $('#stage'), guide = $('#guide'), video = $('#video');
  const vw = video.videoWidth || 16, vh = video.videoHeight || 9;
  if (camReady && video.videoWidth) stage.style.aspectRatio = `${vw} / ${vh}`;
  const i = activeIndex ?? state.selectedSlot ?? Math.max(0, state.photos.slice(0, slotCount()).findIndex((p) => !p));
  const a = slotAspect(i), v = vw / vh;
  let w = 100, h = 100;
  if (a < v) w = (a / v) * 100; else h = (v / a) * 100;
  Object.assign(guide.style, { width: w + '%', height: h + '%', left: (100 - w) / 2 + '%', top: (100 - h) / 2 + '%' });
  guide.hidden = !camReady;
  $('#guide-label').textContent = `frame ${i + 1} of ${slotCount()}`;
}

const thumbUrl = new WeakMap();
function urlFor(c) {
  if (!thumbUrl.has(c)) {
    const t = document.createElement('canvas');
    const k = 200 / Math.max(c.width, c.height);
    t.width = Math.round(c.width * k); t.height = Math.round(c.height * k);
    t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
    thumbUrl.set(c, t.toDataURL('image/jpeg', 0.75));
  }
  return thumbUrl.get(c);
}

function swapPhotos(a, b) {
  if (a === b) return;
  const p = state.photos;
  [p[a], p[b]] = [p[b], p[a]];
  if (state.selectedSlot === a) state.selectedSlot = b;
  renderBooth(); renderStudioControls(); renderPreview();
  toast(`Swapped ${a + 1} ↔ ${b + 1}`, 1400);
}

function renderThumbs(container, where) {
  const n = slotCount();
  container.innerHTML = '';
  for (let i = 0; i < n; i++) {
    const s = LAYOUTS[state.layout].slots[i];
    const el = document.createElement('div');
    el.className = 'thumb' + (where === 'booth' && state.selectedSlot === i ? ' selected' : '');
    el.style.setProperty('--ar', `${s.w} / ${s.h}`);
    el.dataset.slot = i;
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    const photo = state.photos[i];
    el.setAttribute('aria-label', photo ? `Photo ${i + 1}. ${where === 'booth' ? 'Select to retake' : 'Retake in booth'}` : `Empty slot ${i + 1}`);
    if (photo) {
      const img = document.createElement('img'); img.src = urlFor(photo); img.alt = ''; img.draggable = false;
      el.appendChild(img);
      const x = document.createElement('button'); x.className = 'x'; x.textContent = '✕'; x.title = 'Remove photo';
      x.onclick = (e) => { e.stopPropagation(); state.photos[i] = null; if (state.selectedSlot === i) state.selectedSlot = null; renderBooth(); renderStudioControls(); renderPreview(); };
      x.onpointerdown = (e) => e.stopPropagation();
      el.appendChild(x);
    } else {
      el.textContent = String(i + 1);
    }
    const activate = () => {
      if (where === 'studio') { state.selectedSlot = i; go('booth'); state.selectedSlot = i; renderBooth(); return; }
      state.selectedSlot = state.selectedSlot === i ? null : i;
      renderBooth();
    };
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(); } });
    // pointer-based drag to swap (works for mouse and touch)
    el.addEventListener('pointerdown', (e) => {
      if (shooting) return;
      const start = { x: e.clientX, y: e.clientY };
      let ghost = null, over = null;
      const move = (ev) => {
        if (!ghost && photo && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 8) {
          ghost = el.cloneNode(true);
          Object.assign(ghost.style, { position: 'fixed', pointerEvents: 'none', opacity: '0.85', zIndex: 20, width: el.offsetWidth + 'px', transform: 'rotate(-4deg)' });
          document.body.appendChild(ghost);
        }
        if (ghost) {
          ghost.style.left = ev.clientX - el.offsetWidth / 2 + 'px'; ghost.style.top = ev.clientY - el.offsetHeight / 2 + 'px';
          const t = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.thumb');
          if (over && over !== t) over.classList.remove('drop');
          over = t && t !== el && t.parentElement === container ? t : null;
          over?.classList.add('drop');
        }
      };
      const up = () => {
        window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
        if (ghost) { ghost.remove(); if (over) swapPhotos(i, +over.dataset.slot); }
        else activate();
      };
      window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    });
    container.appendChild(el);
  }
}

async function startCam() {
  const msg = $('#cam-msg');
  msg.hidden = false;
  $('#cam-msg-text').textContent = 'Starting camera…';
  $('#btn-retry').parentElement.hidden = true;
  try {
    await startCamera($('#video'), state.deviceId);
    if (state.screen !== 'booth') { stopCamera(); return; }
    camReady = true;
    msg.hidden = true;
    const cams = await listCameras();
    const sel = $('#camera-select');
    sel.hidden = cams.length < 2;
    sel.innerHTML = cams.map((c, k) => `<option value="${c.deviceId}">${(c.label || 'Camera ' + (k + 1)).replace(/</g, '')}</option>`).join('');
    const track = $('#video').srcObject?.getVideoTracks?.()[0];
    const current = track?.getSettings?.().deviceId;
    if (current) sel.value = current;
  } catch (err) {
    camReady = false;
    $('#cam-msg-text').textContent = explainCameraError(err);
    $('#btn-retry').parentElement.hidden = false;
  }
  updateGuide();
}

async function shoot() {
  if (shooting) { cancelShoot = true; return; }
  if (!camReady) { toast('The camera is off — upload photos instead, or tap Retry.'); return; }
  const n = slotCount();
  let targets = state.selectedSlot != null ? [state.selectedSlot] : [...Array(n).keys()].filter((i) => !state.photos[i]);
  const fullRun = state.selectedSlot == null;
  if (!targets.length) targets = [...Array(n).keys()];
  shooting = true; cancelShoot = false;
  renderBooth();
  const cd = $('#countdown'), flash = $('#flash');
  for (const i of targets) {
    updateGuide(i);
    for (let k = state.countdown; k > 0 && !cancelShoot; k--) {
      cd.textContent = k; cd.classList.remove('tick'); void cd.offsetWidth; cd.classList.add('tick');
      await sleep(1000);
    }
    cd.textContent = '';
    if (cancelShoot) break;
    flash.classList.remove('on'); void flash.offsetWidth; flash.classList.add('on');
    state.photos[i] = captureFrame($('#video'), { mirror: state.mirror, aspect: slotAspect(i) });
    renderThumbs($('#booth-thumbs'), 'booth');
    await sleep(state.countdown ? 700 : 450);
  }
  shooting = false;
  state.selectedSlot = null;
  renderBooth();
  const done = state.photos.slice(0, n).every(Boolean);
  if (done && fullRun && !cancelShoot) { toast('Developing your strip…', 1400); await sleep(900); go('studio'); }
}

async function addUploads(fileList, { thenStudio = false } = {}) {
  const canvases = await filesToCanvases(fileList);
  if (!canvases.length) { toast('Those files did not look like images.'); return; }
  const n = slotCount();
  if (state.selectedSlot != null && canvases.length === 1) {
    state.photos[state.selectedSlot] = canvases[0];
  } else {
    const order = [...[...Array(n).keys()].filter((i) => !state.photos[i]), ...[...Array(n).keys()].filter((i) => state.photos[i])];
    canvases.slice(0, n).forEach((c, k) => { state.photos[order[k]] = c; });
    canvases.slice(n).forEach((c) => { const free = state.photos.findIndex((p, i) => i >= n && !p); if (free >= 0) state.photos[free] = c; });
    if (canvases.length > MAX_SLOTS) toast(`Used the first ${MAX_SLOTS} photos.`);
  }
  state.selectedSlot = null;
  renderBooth(); renderStudioControls(); renderPreview();
  if (thenStudio) go('studio');
  else toast(`${canvases.length} photo${canvases.length > 1 ? 's' : ''} added`, 1500);
}

/* ---------------- studio ---------------- */
function layoutIcon(L) {
  return `<svg viewBox="0 0 ${L.w} ${L.h}" aria-hidden="true"><rect width="${L.w}" height="${L.h}" rx="${L.w * 0.06}" fill="none" stroke="currentColor" stroke-width="${L.w * 0.06}"/>${L.slots.map((s) => `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" fill="currentColor"/>`).join('')}</svg>`;
}

function renderStudioControls() {
  const lc = $('#layout-chips'); lc.innerHTML = '';
  listLayouts().forEach((L) => {
    const b = document.createElement('button');
    b.innerHTML = layoutIcon(L) + `<span>${L.label}</span>`;
    b.setAttribute('aria-pressed', String(L.id === state.layout));
    b.onclick = () => setLayout(L.id);
    lc.appendChild(b);
  });
  const sc = $('#style-chips'); sc.innerHTML = '';
  listStyles().forEach((S) => {
    const b = document.createElement('button');
    b.textContent = S.label;
    b.setAttribute('aria-pressed', String(S.id === state.style));
    b.onclick = () => { state.style = S.id; savePrefs(); renderStudioControls(); markPresets(); renderPreview(); };
    sc.appendChild(b);
  });
  const fc = $('#filter-chips'); fc.innerHTML = '';
  FILTERS.forEach((F) => {
    const b = document.createElement('button');
    b.textContent = F.label;
    b.setAttribute('aria-pressed', String(F.id === state.filter));
    b.onclick = () => { state.filter = F.id; savePrefs(); renderStudioControls(); renderPreview(); };
    fc.appendChild(b);
  });
  $('#tg-date').checked = state.dateStamp;
  $('#in-title').value = state.title ?? '';
  $('#in-sub').value = state.subline ?? '';
  $$('#scale-seg button').forEach((b) => b.setAttribute('aria-checked', String(+b.dataset.scale === state.exportScale)));
  $$('#format-seg button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.format === state.exportFormat)));
  const L = LAYOUTS[state.layout];
  $('#export-size').textContent = `${L.w * state.exportScale} × ${L.h * state.exportScale}px`;
  renderThumbs($('#studio-thumbs'), 'studio');
}

function buildPresets() {
  const wrap = $('#presets'); wrap.innerHTML = '';
  const photos = state.photos.some(Boolean) ? state.photos : (heroSamples[state.season] ||= [0, 1, 2, 3].map((i) => makeSample(i, state.season)));
  presetsFor(state.season).forEach((P) => {
    const b = document.createElement('button');
    b.className = 'preset';
    b.dataset.layout = P.layout; b.dataset.style = P.style;
    const c = document.createElement('canvas');
    const L = LAYOUTS[P.layout];
    renderComposite(c, { ...state, layout: P.layout, style: P.style, photos, stickers: [], dateStamp: false }, { ...renderCtx(), scale: 160 / L.h });
    b.appendChild(c);
    const span = document.createElement('span'); span.textContent = P.label; b.appendChild(span);
    b.onclick = () => { state.style = P.style; setLayout(P.layout); markPresets(); };
    wrap.appendChild(b);
  });
  markPresets();
}
function markPresets() {
  $$('#presets .preset').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.layout === state.layout && b.dataset.style === state.style)));
}

function buildStickerTray() {
  const tray = $('#sticker-tray'); tray.innerHTML = '';
  const pal = SEASONS[state.season].palette;
  const add = (label, src, sticker) => {
    const b = document.createElement('button');
    b.title = label; b.setAttribute('aria-label', 'Add sticker: ' + label);
    const img = document.createElement('img'); img.src = src; img.alt = '';
    b.appendChild(img);
    b.onclick = () => addSticker(sticker);
    tray.appendChild(b);
  };
  otty.items.forEach((it) => add(it.label, it.src || it.img.toDataURL?.() || '', { kind: 'otty', ref: it.id }));
  Object.entries(MOTIF_STICKERS).filter(([, d]) => d.seasons.includes(state.season)).forEach(([key, d]) => {
    add(d.label, motifCanvas(key, pal).toDataURL(), { kind: 'motif', ref: key });
  });
}

function addSticker({ kind, ref }) {
  const f = LAYOUTS[state.layout];
  const r = Math.random;
  const sk = {
    id: newStickerId(), kind, ref,
    x: f.w * (0.3 + r() * 0.4), y: f.h * (0.25 + r() * 0.5),
    w: Math.min(f.w, f.h) * (kind === 'otty' ? 0.45 : 0.28),
    rot: (r() - 0.5) * 0.4,
  };
  state.stickers = [...state.stickers, sk];
  state.selectedSticker = sk.id;
  renderPreview();
  $('#preview').focus({ preventScroll: true });
}

function renderOttyPanel() {
  const missing = otty.items.filter((i) => i.missing).length;
  const local = otty.items.filter((i) => i.source === 'local').length;
  $('#otty-status').textContent = `${otty.items.length} image${otty.items.length === 1 ? '' : 's'} · ${otty.manifestStatus}` +
    (missing ? ` · ${missing} missing (placeholder shown)` : '') + (local ? ` · ${local} loaded from this device` : '');
  $('#otty-list').innerHTML = otty.items.map((it) => `
    <div class="otty-item"><img src="${it.src || it.img.toDataURL?.() || ''}" alt="" /><span>${it.label.replace(/</g, '')}</span>
    <span class="badge ${it.missing ? 'missing' : it.source === 'local' ? 'local' : ''}">${it.missing ? 'missing' : it.source === 'local' ? 'local' : it.seasons.join(' · ')}</span></div>`).join('');
  const sel = $('#sel-mascot');
  sel.innerHTML = `<option value="auto">Auto (match season)</option>` + otty.items.map((it) => `<option value="${it.id}">${it.label.replace(/</g, '')}</option>`).join('');
  sel.value = otty.items.some((i) => i.id === state.frameMascot) ? state.frameMascot : 'auto';
}

let previewQueued = false;
function renderPreview() {
  if (state.screen !== 'studio' || previewQueued) return;
  previewQueued = true;
  requestAnimationFrame(() => {
    previewQueued = false;
    const wrap = $('#preview-wrap'), canvas = $('#preview');
    const f = LAYOUTS[state.layout];
    const cs = getComputedStyle(wrap);
    const innerW = wrap.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const innerH = wrap.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const k = Math.max(0.05, Math.min(innerW / f.w, innerH / f.h));
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.style.width = f.w * k + 'px'; canvas.style.height = f.h * k + 'px';
    renderComposite(canvas, state, { ...renderCtx(), scale: k * dpr, uiScale: k, selectedId: state.selectedSticker });
  });
}

function renderAll() {
  if (state.screen === 'studio') renderPreview();
  if (state.screen === 'booth') renderBooth();
}

function setTab(tab) {
  $$('.panel-tabs button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
  $$('.panel-block').forEach((el) => el.classList.toggle('is-open', el.dataset.tab === tab));
  const p = $('#panel'); if (p) p.scrollTop = 0;
}

/* ---------------- export ---------------- */
async function doExport(kind) {
  const scale = state.exportScale;
  const format = kind === 'copy' ? 'png' : state.exportFormat;
  const exportState = { ...state, selectedSticker: null };
  const name = fileName(state, format, scale);
  try {
    if (kind === 'copy') {
      await copyImage(exportBlob(exportState, renderCtx(), { scale, format: 'png' }));
      toast('Copied to clipboard');
      return;
    }
    const blob = await exportBlob(exportState, renderCtx(), { scale, format });
    if (kind === 'share') {
      const shared = await shareImage(blob, name).catch((e) => e?.name === 'AbortError');
      if (shared) return;
      const r = await download(blob, name);
      if (r === 'saved') toast('Sharing is not available here, so it was saved instead.');
      return;
    }
    const r = await download(blob, name);
    const L = LAYOUTS[state.layout];
    if (r === 'saved') toast(`Saved ${L.w * scale}×${L.h * scale} ${format.toUpperCase()}`);
  } catch (e) {
    console.error(e);
    toast(e?.message || 'Could not export this image.');
  }
}

/* ---------------- wiring ---------------- */
function wire() {
  $$('.season-switch button').forEach((b) => (b.onclick = () => setSeason(b.dataset.season)));
  $$('[data-go]').forEach((el) => el.addEventListener('click', (e) => { e.preventDefault(); go(el.dataset.go); }));
  $('#booth-upload').onchange = (e) => { addUploads(e.target.files); e.target.value = ''; };
  $('#cam-upload').onchange = (e) => { addUploads(e.target.files); e.target.value = ''; };
  $('#btn-retry').onclick = () => startCam();
  $('#btn-mirror').onclick = () => { state.mirror = !state.mirror; savePrefs(); renderBooth(); };
  $('#camera-select').onchange = (e) => { state.deviceId = e.target.value; startCam(); };
  $$('#countdown-seg button').forEach((b) => (b.onclick = () => { state.countdown = +b.dataset.countdown; savePrefs(); renderBooth(); }));
  $('#btn-shoot').onclick = shoot;
  $('#btn-develop').onclick = () => go('studio');
  $('#video').addEventListener('loadedmetadata', () => updateGuide());
  document.addEventListener('keydown', (e) => {
    if (state.screen === 'booth' && e.code === 'Space' && !e.target.closest('input,select,textarea,button,[role=button]')) { e.preventDefault(); shoot(); }
    if (state.screen === 'booth' && e.key === 'Escape' && shooting) cancelShoot = true;
  });

  $$('.panel-tabs button').forEach((b) => (b.onclick = () => setTab(b.dataset.tab)));
  setTab('frames');
  $('#in-title').oninput = (e) => { state.title = e.target.value.trim() ? e.target.value : null; renderPreview(); };
  $('#in-sub').oninput = (e) => { state.subline = e.target.value.trim() ? e.target.value : null; renderPreview(); };
  $('#tg-date').onchange = (e) => { state.dateStamp = e.target.checked; savePrefs(); renderPreview(); };
  $('#btn-clear-stickers').onclick = () => { state.stickers = []; state.selectedSticker = null; renderPreview(); };
  $('#sel-mascot').onchange = (e) => { state.frameMascot = e.target.value; savePrefs(); renderPreview(); buildPresets(); };
  const onOttyFiles = async (e) => {
    const items = await loadLocalFiles(e.target.files);
    e.target.value = '';
    if (!items.length) { toast('No PNG / WebP images found there.'); return; }
    otty.items = [...otty.items, ...items];
    renderOttyPanel(); buildStickerTray(); buildPresets(); renderPreview();
    toast(`Added ${items.length} Otty image${items.length > 1 ? 's' : ''} for this session`);
  };
  $('#otty-folder').onchange = onOttyFiles;
  $('#otty-files').onchange = onOttyFiles;
  $$('#scale-seg button').forEach((b) => (b.onclick = () => { state.exportScale = +b.dataset.scale; savePrefs(); renderStudioControls(); }));
  $$('#format-seg button').forEach((b) => (b.onclick = () => { state.exportFormat = b.dataset.format; savePrefs(); renderStudioControls(); }));
  $('#btn-download').onclick = () => doExport('download');
  $('#btn-copy').onclick = () => doExport('copy');
  $('#btn-share').onclick = () => doExport('share');
  $('#btn-reset').onclick = () => {
    state.photos = Array(MAX_SLOTS).fill(null); state.stickers = []; state.selectedSticker = null; state.title = null; state.subline = null;
    go('booth');
  };

  attachStickerEditor($('#preview'), {
    frame: () => LAYOUTS[state.layout],
    stickers: () => state.stickers,
    update: (list) => { state.stickers = list; renderPreview(); },
    selected: () => state.selectedSticker,
    select: (id) => { state.selectedSticker = id; renderPreview(); },
    sources: () => ({ otty: otty.items, palette: SEASONS[state.season].palette }),
    uiScale: () => $('#preview').clientWidth / LAYOUTS[state.layout].w,
  });

  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(renderAll, 120); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && state.screen === 'booth' && !shooting) { stopCamera(); camReady = false; } else if (!document.hidden && state.screen === 'booth' && !camReady) startCam(); });
}

/* ---------------- boot ---------------- */
async function boot() {
  wire();
  applySeasonToDocument(state.season);
  applyBrandToDocument(brand);
  setSeason(state.season);
  document.body.classList.add('on-landing');
  startAmbient($('#ambient'), () => state.season);
  mountTree($('#tree'), { getSeason: () => state.season, onActivate: () => go('booth') });

  const fontLoads = [
    '400 20px "Fraunces"', 'italic 400 20px "Fraunces"', '600 20px "Fraunces"', '400 20px "Great Vibes"', '400 20px "Special Elite"', '600 20px "Lexend"', '500 20px "Montserrat"',
    '500 20px "Be Vietnam Pro"', '600 20px "Be Vietnam Pro"', '700 20px "Be Vietnam Pro"', '800 20px "Be Vietnam Pro"',
  ].map((f) => document.fonts?.load(f, 'Chúc Mừng Năm Mới Merry Christmas').catch(() => {}));
  const [pal, pack, logo] = await Promise.all([
    extractLogoPalette(BRAND.logoUrl),
    loadOttyPack(DEFAULT_BRAND_PALETTE),
    new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = BRAND.logoUrl; }),
    ...fontLoads,
  ]);
  brand = pal; applyBrandToDocument(brand);
  otty = pack; logoImg = logo;
  renderOttyPanel(); buildStickerTray(); buildPresets();
  renderAll();
  document.fonts?.ready.then(renderAll);
}

boot();

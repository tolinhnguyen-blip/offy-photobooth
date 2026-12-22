// Character-art season tree for the landing hero.
//  xmas → a pine tree woven from the letters of "offy", with blinking
//         ornaments, a gold star, wrapped gifts and falling snow.
//  tet  → a blossoming tree: brown branches, hoa mai (gold) on one side,
//         hoa đào (pink) on the other, red lanterns, drifting petals.
// The whole tree is one click target ("tap the tree to start").
import { rng } from './frames/motifs.js';

const FONT = 'ui-monospace, "SF Mono", Menlo, Consolas, "Courier New", monospace';
const LETTERS = 'offyOFFYotty*+xo%#&@';

function buildXmas(cols, rows, r) {
  const cells = [];
  const cx = Math.floor(cols / 2);
  const top = 2;
  const treeRows = rows - top - 8;
  const tiers = [[0, 0.36], [0.26, 0.68], [0.56, 1]];
  const green = ['#7BE0A0', '#5FD08F', '#A8F0C2', '#3FBF7A', '#CFF7DD'];
  for (let y = 0; y < treeRows; y++) {
    const t = y / treeRows;
    let half = 0;
    tiers.forEach(([a, b]) => {
      if (t >= a && t <= b) half = Math.max(half, ((t - a) / (b - a)) * (2 + b * Math.min(cols * 0.42, rows * 0.62)));
    });
    half = Math.floor(half);
    for (let dx = -half; dx <= half; dx++) {
      if (r() < 0.12 && Math.abs(dx) < half) continue;
      const edge = Math.abs(dx) >= half - 1;
      const orn = !edge && r() < 0.075;
      cells.push({
        x: cx + dx, y: top + y,
        ch: orn ? (r() < 0.5 ? 'o' : '@') : LETTERS[(r() * LETTERS.length) | 0],
        color: orn ? ['#FFBFC7', '#FFD86B', '#FFFFFF', '#FF8FA3'][(r() * 4) | 0] : green[(r() * green.length) | 0],
        blink: orn ? r() * 6.28 : edge && r() < 0.2 ? r() * 6.28 : null,
        shimmer: !orn && r() < 0.05,
      });
    }
  }
  // star
  [[0, -1, '*'], [-1, 0, '*'], [0, 0, '★'], [1, 0, '*'], [0, 1, '*']].forEach(([dx, dy, ch]) =>
    cells.push({ x: cx + dx, y: top - 1 + dy, ch, color: '#FFD86B', blink: r() * 6.28, star: true }));
  // trunk
  const ty = top + treeRows;
  for (let y = 0; y < 3; y++) for (let dx = -2; dx <= 2; dx++) cells.push({ x: cx + dx, y: ty + y, ch: '#', color: '#C08457' });
  // gifts
  const gift = (gx, w, h, body, ribbon) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const rib = x === Math.floor(w / 2) || y === 0;
      cells.push({ x: gx + x, y: ty + 3 - h + y + 2, ch: rib ? '=' : '%', color: rib ? ribbon : body });
    }
  };
  gift(cx - 13, 6, 4, '#FFBFC7', '#FFFFFF');
  gift(cx + 6, 5, 3, '#9FB6FF', '#FFD86B');
  gift(cx - 6, 3, 2, '#FFD86B', '#FF8FA3');
  gift(cx + 12, 4, 5, '#FFFFFF', '#FF8FA3');
  return cells;
}

function buildTet(cols, rows, r) {
  const cells = [];
  const cx = Math.floor(cols / 2);
  const base = rows - 5;
  const put = (x, y, ch, color, extra = {}) => cells.push({ x: Math.round(x), y: Math.round(y), ch, color, ...extra });
  const bark = ['#C08457', '#A86E45', '#D69A6B'];
  const blossoms = [];
  // trunk
  let x = cx, y = base;
  for (let k = 0; k < rows * 0.2; k++) {
    put(x - 1, y, k % 4 ? '(' : '|', bark[k % 3]); put(x, y, '|', bark[(k + 1) % 3]); put(x + 1, y, k % 3 ? ')' : '|', bark[(k + 2) % 3]);
    y -= 1; if (r() < 0.3) x += r() < 0.5 ? -1 : 1;
  }
  const grow = (sx, sy, angle, len, depth) => {
    let px = sx, py = sy;
    for (let i = 0; i < len; i++) {
      angle += (r() - 0.5) * 0.3;
      px += Math.cos(angle) * 1.6; py += Math.sin(angle);
      const ch = Math.abs(Math.cos(angle)) < 0.35 ? '|' : Math.cos(angle) > 0 === Math.sin(angle) < 0 ? '/' : '\\';
      put(px, py, ch, bark[i % 3]);
      if (i > len * 0.4 && r() < 0.35) blossoms.push([px, py]);
      if (depth < 3 && i > 2 && r() < 0.16) grow(px, py, angle + (r() < 0.5 ? -0.7 : 0.7), len * 0.6, depth + 1);
    }
    blossoms.push([px, py]);
  };
  const crown = y;
  for (let b = 0; b < 9; b++) grow(x, crown + 1 + Math.abs(b - 4) * 0.8, -Math.PI / 2 + (b - 4) * 0.36, rows * 0.24 + r() * 5, 0);
  blossoms.forEach(([bx, by]) => {
    const mai = bx < cx;
    const n = 5 + ((r() * 6) | 0);
    for (let k = 0; k < n; k++) {
      put(bx + (r() - 0.5) * 6, by + (r() - 0.5) * 3, r() < 0.5 ? '✿' : r() < 0.5 ? '*' : 'o',
        mai ? ['#FFD86B', '#FFC53D', '#FFE9A8'][(r() * 3) | 0] : ['#FFBFC7', '#FF8FA3', '#FFE1E6'][(r() * 3) | 0],
        { blink: r() < 0.3 ? r() * 6.28 : null });
    }
  });
  // lanterns
  const lantern = (lx, ly) => {
    put(lx, ly - 1, '|', '#FFD86B');
    put(lx - 1, ly, '(', '#FF5A4E'); put(lx, ly, '#', '#FF5A4E', { blink: r() * 6.28 }); put(lx + 1, ly, ')', '#FF5A4E');
    put(lx - 1, ly + 1, '(', '#E2382E'); put(lx, ly + 1, '#', '#E2382E'); put(lx + 1, ly + 1, ')', '#E2382E');
    put(lx, ly + 2, '"', '#FFD86B');
  };
  // hang lanterns under a few outer branch tips
  const tips = blossoms.filter(([bx]) => Math.abs(bx - cx) > 8).sort((a, b) => a[0] - b[0]);
  [0.08, 0.35, 0.65, 0.92].forEach((q) => { const t = tips[Math.floor(q * (tips.length - 1))]; if (t) lantern(Math.round(t[0]), Math.round(t[1]) + 3); });
  // pot
  for (let yy = 0; yy < 3; yy++) for (let dx = -6 + yy; dx <= 6 - yy; dx++) put(cx + dx, base + 1 + yy, yy === 0 ? '=' : '%', yy === 0 ? '#FFD86B' : '#E2382E');
  return cells;
}

export function mountTree(canvas, { getSeason, onActivate }) {
  const ctx = canvas.getContext('2d');
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, fs = 14, cw = 8, lh = 14, cols = 0, rows = 0;
  let cells = [], season = null, flakes = [], ox = 0, oy = 0;

  const rebuild = () => {
    season = getSeason();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    rows = 44; fs = Math.max(6, Math.min(18, H / rows, W / (rows * 1.45 * 0.62))); lh = fs; cw = fs * 0.62;
    cols = Math.floor(W / cw);
    const r = rng(season === 'tet' ? 88 : 12);
    cells = (season === 'tet' ? buildTet(cols, rows, r) : buildXmas(cols, rows, r)).filter((c) => c.x >= 1 && c.x < cols - 1 && c.y >= 0 && c.y < rows);
    ox = (W - cols * cw) / 2; oy = (H - rows * lh) / 2;
    flakes = Array.from({ length: 70 }, () => ({ x: Math.random() * W, y: Math.random() * H, v: 0.3 + Math.random() * 0.8, s: Math.random() * 6.28 }));
  };

  const draw = (t) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.textBaseline = 'top';
    // falling snow / petals behind the tree
    for (const f of flakes) {
      if (!reduce) { f.y += f.v; f.s += 0.02; f.x += Math.sin(f.s) * 0.4; if (f.y > H) { f.y = -6; f.x = Math.random() * W; } }
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = season === 'tet' ? (f.v > 0.7 ? '#FFBFC7' : '#FFD86B') : '#FFFFFF';
      ctx.font = `${fs * 0.8}px ${FONT}`;
      ctx.fillText(season === 'tet' ? '·' : f.v > 0.8 ? '*' : '.', f.x, f.y);
    }
    ctx.globalAlpha = 1;
    let lastFont = '';
    for (const c of cells) {
      let a = 1;
      if (c.blink != null && !reduce) a = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(t / 380 + c.blink));
      if (c.shimmer && !reduce && Math.random() < 0.01) c.ch = LETTERS[(Math.random() * LETTERS.length) | 0];
      const font = `${c.star ? 700 : 500} ${c.star ? fs * 1.25 : fs}px ${FONT}`;
      if (font !== lastFont) { ctx.font = font; lastFont = font; }
      ctx.globalAlpha = a;
      ctx.fillStyle = c.color;
      if (c.blink != null) { ctx.shadowColor = c.color; ctx.shadowBlur = 8 * a; }
      ctx.fillText(c.ch, ox + c.x * cw, oy + c.y * lh);
      if (c.blink != null) ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1;
  };

  let raf, last = 0;
  const loop = (t) => {
    if (getSeason() !== season) rebuild();
    if (t - last > 33) { draw(t); last = t; }
    if (!reduce && !document.hidden) raf = requestAnimationFrame(loop);
  };
  const start = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); };
  rebuild();
  start();
  new ResizeObserver(() => { rebuild(); draw(performance.now()); }).observe(canvas);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
  canvas.addEventListener('click', onActivate);
  canvas.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onActivate(); } });
  return { refresh: () => { rebuild(); start(); } };
}

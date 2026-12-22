// Procedural seasonal motifs, drawn as vectors on a 2D canvas so they stay
// crisp at any export scale and never taint the canvas (no remote images).

export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/* ---------------- Christmas ---------------- */

// Pine silhouette. (x, y) = base centre, h = total height.
export function drawPine(ctx, x, y, h, c = {}) {
  const green = c.green || '#1F5A3A';
  const dark = c.dark || '#173F2A';
  const trunk = c.trunk || '#6B4A2E';
  const w = h * 0.62;
  ctx.save();
  ctx.fillStyle = trunk;
  ctx.fillRect(x - h * 0.045, y - h * 0.12, h * 0.09, h * 0.12);
  const tiers = 3;
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const base = y - h * 0.1 - t * h * 0.26;
    const top = base - h * 0.42;
    const half = (w / 2) * (1 - t * 0.28);
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.quadraticCurveTo(x + half * 0.45, base - h * 0.2, x + half, base);
    ctx.quadraticCurveTo(x, base - h * 0.06, x - half, base);
    ctx.quadraticCurveTo(x - half * 0.45, base - h * 0.2, x, top);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? dark : green;
    ctx.fill();
  }
  ctx.restore();
}

// Decorated Christmas tree: pine + ornaments + star.
export function drawXmasTree(ctx, x, y, h, c = {}, seed = 7) {
  drawPine(ctx, x, y, h, c);
  const r = rng(seed);
  const colors = [c.berry || '#B3263A', c.gold || '#C9A24B', c.cream || '#F3E7CF'];
  ctx.save();
  for (let i = 0; i < 9; i++) {
    const ty = y - h * (0.18 + r() * 0.62);
    const spread = ((y - ty) / h);
    const maxHalf = h * 0.3 * (1 - spread * 0.85);
    const tx = x + (r() * 2 - 1) * maxHalf * 0.75;
    ctx.beginPath();
    ctx.arc(tx, ty, h * 0.026, 0, Math.PI * 2);
    ctx.fillStyle = colors[i % colors.length];
    ctx.fill();
  }
  ctx.restore();
  drawTwinkle(ctx, x, y - h * 0.92, h * 0.09, c.gold || '#E2B84B');
}

export function drawTwinkle(ctx, x, y, r, color = '#fff') {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

export function drawSnowflake(ctx, x, y, r, color = '#fff', lw) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = lw || Math.max(1, r * 0.14);
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(0, -r);
    ctx.moveTo(0, -r * 0.55); ctx.lineTo(r * 0.25, -r * 0.78);
    ctx.moveTo(0, -r * 0.55); ctx.lineTo(-r * 0.25, -r * 0.78);
    ctx.stroke();
  }
  ctx.restore();
}

function leafPath(ctx, len, wid) {
  // Spiky holly-ish leaf along +x axis.
  ctx.beginPath();
  ctx.moveTo(0, 0);
  const spikes = 3;
  for (let i = 1; i <= spikes; i++) {
    const t = i / (spikes + 1);
    const bulge = Math.sin(t * Math.PI) * wid;
    ctx.quadraticCurveTo(len * (t - 0.12), -bulge * 0.6, len * t, -bulge);
  }
  ctx.lineTo(len, 0);
  for (let i = spikes; i >= 1; i--) {
    const t = i / (spikes + 1);
    const bulge = Math.sin(t * Math.PI) * wid;
    ctx.lineTo(len * t, bulge);
    ctx.quadraticCurveTo(len * (t - 0.12), bulge * 0.6, len * (t - 0.25), Math.sin((t - 0.25) * Math.PI) * wid);
  }
  ctx.closePath();
}

export function drawHolly(ctx, x, y, s, rot = 0, c = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.fillStyle = c.green || '#1F5A3A';
  ctx.save(); ctx.rotate(-0.5); leafPath(ctx, s, s * 0.32); ctx.fill(); ctx.restore();
  ctx.save(); ctx.rotate(Math.PI + 0.5); leafPath(ctx, s, s * 0.32); ctx.fill(); ctx.restore();
  ctx.fillStyle = c.berry || '#B3263A';
  const br = s * 0.15;
  [[0, -br * 0.6], [-br * 1.4, br * 0.6], [br * 1.4, br * 0.6]].forEach(([bx, by]) => {
    ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
  });
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.arc(-br * 0.35, -br * 0.95, br * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

/* ---------------- Tết ---------------- */

function petalShape(ctx, len, wid, notch) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(wid * 1.1, -len * 0.25, wid * 0.95, -len * 0.95, notch ? wid * 0.28 : 0, -len);
  if (notch) {
    ctx.quadraticCurveTo(0, -len * 0.86, -wid * 0.28, -len);
  }
  ctx.bezierCurveTo(-wid * 0.95, -len * 0.95, -wid * 1.1, -len * 0.25, 0, 0);
  ctx.closePath();
}

// kind: 'mai' (yellow apricot) | 'dao' (pink peach)
export function drawBlossom(ctx, x, y, r, rot = 0, kind = 'mai', c = {}) {
  const isMai = kind === 'mai';
  const petal = c.petal || (isMai ? '#F4C21B' : '#F49AB2');
  const edge = c.edge || (isMai ? '#E3A20F' : '#E5738F');
  const center = c.center || (isMai ? '#D9731A' : '#C2415E');
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 5);
    petalShape(ctx, r, r * (isMai ? 0.42 : 0.46), !isMai);
    const g = ctx.createLinearGradient(0, 0, 0, -r);
    g.addColorStop(0, edge);
    g.addColorStop(0.45, petal);
    g.addColorStop(1, petal);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }
  // stamens
  ctx.strokeStyle = center;
  ctx.lineWidth = Math.max(0.8, r * 0.05);
  ctx.fillStyle = center;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const L = r * 0.38;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * L, Math.sin(a) * L); ctx.stroke();
    ctx.beginPath(); ctx.arc(Math.cos(a) * L, Math.sin(a) * L, r * 0.055, 0, Math.PI * 2); ctx.fill();
  }
  ctx.beginPath(); ctx.arc(0, 0, r * 0.14, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawBud(ctx, x, y, r, rot, kind = 'mai', c = {}) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot);
  ctx.fillStyle = c.edge || (kind === 'mai' ? '#E9B21A' : '#EC8AA4');
  ctx.beginPath(); ctx.ellipse(0, -r * 0.5, r * 0.45, r * 0.6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = c.leaf || '#5E7A2E';
  ctx.beginPath(); ctx.ellipse(0, 0, r * 0.3, r * 0.22, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawPetal(ctx, x, y, r, rot, color) {
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot);
  petalShape(ctx, r, r * 0.5, false);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.restore();
}

// Tapered branch with twigs, blossoms and buds.
export function drawBlossomBranch(ctx, x, y, angle, len, kind, seed = 3, c = {}) {
  const r = rng(seed);
  const bark = c.bark || '#5B3A26';
  const pts = [];
  const steps = 14;
  let a = angle, px = x, py = y;
  for (let i = 0; i <= steps; i++) {
    pts.push([px, py]);
    a += (r() - 0.5) * 0.28;
    px += Math.cos(a) * (len / steps);
    py += Math.sin(a) * (len / steps);
  }
  ctx.save();
  ctx.lineCap = 'round';
  ctx.strokeStyle = bark;
  const baseW = Math.max(2, len * 0.035);
  for (let i = 0; i < steps; i++) {
    ctx.lineWidth = baseW * (1 - i / steps) + 1;
    ctx.beginPath(); ctx.moveTo(...pts[i]); ctx.lineTo(...pts[i + 1]); ctx.stroke();
  }
  const blossoms = [];
  // twigs
  for (let i = 3; i < steps; i += 2) {
    const [bx, by] = pts[i];
    const side = r() > 0.5 ? 1 : -1;
    const ta = angle + side * (0.6 + r() * 0.5);
    const tl = len * (0.12 + r() * 0.12) * (1 - i / steps * 0.5);
    const ex = bx + Math.cos(ta) * tl, ey = by + Math.sin(ta) * tl;
    ctx.lineWidth = Math.max(1, baseW * 0.35 * (1 - i / steps));
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo((bx + ex) / 2 + side * 4, (by + ey) / 2, ex, ey); ctx.stroke();
    blossoms.push([ex, ey]);
    if (r() > 0.4) blossoms.push([(bx + ex) / 2, (by + ey) / 2]);
  }
  for (let i = 2; i <= steps; i += 3) blossoms.push(pts[i]);
  const br = len * 0.075;
  blossoms.forEach(([bx, by], i) => {
    if (i % 4 === 3) drawBud(ctx, bx, by, br * 0.7, r() * 6, kind, c);
    else drawBlossom(ctx, bx, by, br * (0.75 + r() * 0.45), r() * 6, kind, c);
  });
  // a few leaves for mai
  if (kind === 'mai') {
    ctx.fillStyle = c.leaf || '#6C8A2F';
    for (let i = 4; i < steps; i += 4) {
      const [lx, ly] = pts[i];
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(angle + 1.1);
      ctx.beginPath(); ctx.ellipse(br * 0.7, 0, br * 0.7, br * 0.25, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
  ctx.restore();
}

export function drawLantern(ctx, x, y, s, c = {}) {
  const red = c.red || '#C8312B';
  const gold = c.gold || '#D9A425';
  ctx.save();
  ctx.translate(x, y);
  // string
  ctx.strokeStyle = gold; ctx.lineWidth = Math.max(1, s * 0.03);
  ctx.beginPath(); ctx.moveTo(0, -s * 0.35); ctx.lineTo(0, 0); ctx.stroke();
  // top cap
  ctx.fillStyle = gold;
  ctx.fillRect(-s * 0.2, 0, s * 0.4, s * 0.09);
  // body
  const bodyTop = s * 0.09, bodyH = s * 0.62;
  const g = ctx.createRadialGradient(-s * 0.08, bodyTop + bodyH * 0.4, s * 0.05, 0, bodyTop + bodyH / 2, s * 0.42);
  g.addColorStop(0, c.glow || '#F0644E'); g.addColorStop(1, red);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, bodyTop + bodyH / 2, s * 0.36, bodyH / 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(120,20,10,0.35)'; ctx.lineWidth = Math.max(1, s * 0.02);
  [-0.6, -0.2, 0.2, 0.6].forEach((k) => {
    ctx.beginPath(); ctx.ellipse(0, bodyTop + bodyH / 2, Math.abs(k) * s * 0.36, bodyH / 2, 0, 0, Math.PI * 2); ctx.stroke();
  });
  // bottom cap
  ctx.fillStyle = gold;
  ctx.fillRect(-s * 0.16, bodyTop + bodyH - s * 0.02, s * 0.32, s * 0.08);
  // tassel
  ctx.strokeStyle = red; ctx.lineWidth = Math.max(1, s * 0.025);
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(i * s * 0.025, bodyTop + bodyH + s * 0.06); ctx.lineTo(i * s * 0.04, bodyTop + bodyH + s * 0.3); ctx.stroke();
  }
  ctx.restore();
}

/* ---------------- shared ---------------- */

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

// Sticker-able motif ids → draw into a unit box centred at (0,0), size 1.
import { bow, feltStar, discoBall, heart } from './patterns.js';

export const MOTIF_STICKERS = {
  bow: { label: 'Bow', seasons: ['xmas', 'tet'], draw: (ctx, s, p) => bow(ctx, 0, -s * 0.12, s * 0.9, p.accent) },
  feltStar: { label: 'Felt star', seasons: ['xmas', 'tet'], draw: (ctx, s, p) => feltStar(ctx, 0, 0, s * 0.42, 0.15, p.accent) },
  disco: { label: 'Disco ball', seasons: ['xmas', 'tet'], draw: (ctx, s) => discoBall(ctx, 0, 0, s * 0.44) },
  heart: { label: 'Heart', seasons: ['xmas', 'tet'], draw: (ctx, s, p) => heart(ctx, 0, 0, s * 0.85, p.accent) },
  pine: { label: 'Pine', seasons: ['xmas'], draw: (ctx, s, p) => drawPine(ctx, 0, s * 0.48, s * 0.95, { green: p.primary, dark: p.primaryDark }) },
  tree: { label: 'Tree', seasons: ['xmas'], draw: (ctx, s, p) => drawXmasTree(ctx, 0, s * 0.48, s * 0.92, { green: p.primary, dark: p.primaryDark, berry: p.accent, gold: p.gold, cream: p.secondary }) },
  holly: { label: 'Holly', seasons: ['xmas'], draw: (ctx, s, p) => drawHolly(ctx, 0, 0, s * 0.45, -0.3, { green: p.primary, berry: p.accent }) },
  snowflake: { label: 'Snow', seasons: ['xmas'], draw: (ctx, s, p) => { drawSnowflake(ctx, 0, 0, s * 0.45, 'rgba(60,90,120,0.28)', s * 0.075); drawSnowflake(ctx, 0, 0, s * 0.45, '#ffffff', s * 0.05); } },
  twinkle: { label: 'Twinkle', seasons: ['xmas', 'tet'], draw: (ctx, s, p) => drawTwinkle(ctx, 0, 0, s * 0.48, p.gold) },
  mai: { label: 'Apricot blossom', seasons: ['tet'], draw: (ctx, s) => drawBlossom(ctx, 0, 0, s * 0.46, 0.2, 'mai') },
  dao: { label: 'Peach blossom', seasons: ['tet'], draw: (ctx, s) => drawBlossom(ctx, 0, 0, s * 0.46, 0.2, 'dao') },
  lantern: { label: 'Lantern', seasons: ['tet'], draw: (ctx, s, p) => drawLantern(ctx, 0, -s * 0.2, s * 0.62, { red: p.accent, gold: p.gold }) },
  maiBranch: { label: 'Apricot branch', seasons: ['tet'], draw: (ctx, s) => drawBlossomBranch(ctx, -s * 0.45, s * 0.35, -0.7, s * 1.0, 'mai', 11) },
  daoBranch: { label: 'Peach branch', seasons: ['tet'], draw: (ctx, s) => drawBlossomBranch(ctx, -s * 0.45, s * 0.35, -0.7, s * 1.0, 'dao', 23) },
};

// Cute print patterns and ornaments for the frame styles: gingham, stripes,
// polka dots, wavy ribbon borders, bows, felt stars, lace trims, ticket
// perforations, cut-out paper labels and a disco ball. All vector, all
// deterministic, so preview and 3× export match.
import { rng } from './motifs.js';
import { alpha, shade } from '../color.js';

export function gingham(ctx, x, y, w, h, color, bg, cell = 22) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = alpha(color, 0.5);
  for (let cx = x; cx < x + w; cx += cell * 2) ctx.fillRect(cx, y, cell, h);
  for (let cy = y; cy < y + h; cy += cell * 2) ctx.fillRect(x, cy, w, cell);
  ctx.restore();
}

export function stripes(ctx, x, y, w, h, colors, width = 26) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  let i = 0;
  for (let sx = x; sx < x + w; i++) {
    const c = colors[i % colors.length];
    const sw = Array.isArray(c) ? c[1] : width;
    ctx.fillStyle = Array.isArray(c) ? c[0] : c;
    ctx.fillRect(sx, y, sw + 0.5, h);
    sx += sw;
  }
  ctx.restore();
}

export function dots(ctx, x, y, w, h, color, r = 6, gap = 34) {
  ctx.save();
  ctx.fillStyle = color;
  for (let row = 0, cy = y + gap / 2; cy < y + h + r; cy += gap * 0.87, row++) {
    for (let cx = x + (row % 2 ? gap / 2 : 0); cx < x + w + r; cx += gap) {
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

export function starPath(ctx, x, y, r, rot = -Math.PI / 2, inner = 0.45) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * Math.PI) / 5;
    const rr = i % 2 ? r * inner : r;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
}

// Rounded rectangle whose edge ripples like a ribbon (the wavy frame look).
export function wavyRectPath(ctx, x, y, w, h, amp = 6, wave = 36, r = 18) {
  const pts = [];
  const step = 2;
  const seg = (x0, y0, x1, y1, nx, ny) => {
    const L = Math.hypot(x1 - x0, y1 - y0);
    for (let d = 0; d < L; d += step) pts.push([x0 + ((x1 - x0) * d) / L, y0 + ((y1 - y0) * d) / L, nx, ny]);
  };
  const arc = (cx, cy, a0) => {
    for (let a = a0; a < a0 + Math.PI / 2; a += step / Math.max(r, 1)) pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a), Math.sin(a)]);
  };
  seg(x + r, y, x + w - r, y, 0, -1); arc(x + w - r, y + r, -Math.PI / 2);
  seg(x + w, y + r, x + w, y + h - r, 1, 0); arc(x + w - r, y + h - r, 0);
  seg(x + w - r, y + h, x + r, y + h, 0, 1); arc(x + r, y + h - r, Math.PI / 2);
  seg(x, y + h - r, x, y + r, -1, 0); arc(x + r, y + r, Math.PI);
  const total = pts.length * step;
  const waves = Math.max(4, Math.round(total / wave));
  ctx.beginPath();
  pts.forEach(([px, py, nx, ny], i) => {
    const o = amp * Math.sin((i / pts.length) * waves * Math.PI * 2);
    i ? ctx.lineTo(px + nx * o, py + ny * o) : ctx.moveTo(px + nx * o, py + ny * o);
  });
  ctx.closePath();
}

// White matte with a wavy edge and a ribbon line, around a photo slot.
export function wavyMatte(ctx, s, { matte = '#FFFFFF', ribbon, inset = 11, amp = 4.5, lw = 5, shadow = true, scale = 1 }) {
  ctx.save();
  if (shadow) { ctx.shadowColor = 'rgba(60,20,20,0.18)'; ctx.shadowBlur = 12 * scale; ctx.shadowOffsetY = 4 * scale; }
  wavyRectPath(ctx, s.x - inset - 5, s.y - inset - 5, s.w + (inset + 5) * 2, s.h + (inset + 5) * 2, amp, 64, 22);
  ctx.fillStyle = matte; ctx.fill();
  ctx.restore();
  ctx.save();
  wavyRectPath(ctx, s.x - inset * 0.55, s.y - inset * 0.55, s.w + inset * 1.1, s.h + inset * 1.1, amp * 0.9, 60, 18);
  ctx.strokeStyle = ribbon; ctx.lineWidth = lw; ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.strokeStyle = alpha('#FFFFFF', 0.55); ctx.lineWidth = lw * 0.28;
  ctx.stroke();
  ctx.restore();
}

export function bow(ctx, x, y, s, color, rot = 0) {
  const dark = shade(color, -0.14), light = shade(color, 0.12);
  ctx.save();
  ctx.translate(x, y); ctx.rotate(rot);
  ctx.lineJoin = 'round';
  // tails
  [[-1, 0.15], [1, -0.1]].forEach(([d, tw]) => {
    ctx.beginPath();
    ctx.moveTo(d * s * 0.05, s * 0.05);
    ctx.bezierCurveTo(d * s * 0.2, s * 0.35, d * s * (0.1 + tw), s * 0.6, d * s * 0.32, s * 0.95);
    ctx.lineTo(d * s * 0.22, s * 0.86); ctx.lineTo(d * s * 0.16, s * 0.98);
    ctx.bezierCurveTo(d * s * 0.02, s * 0.62, d * s * 0.08, s * 0.35, -d * s * 0.04, s * 0.08);
    ctx.closePath();
    ctx.fillStyle = dark; ctx.fill();
  });
  // loops
  [-1, 1].forEach((d) => {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(d * s * 0.25, -s * 0.42, d * s * 0.62, -s * 0.36, d * s * 0.56, -s * 0.02);
    ctx.bezierCurveTo(d * s * 0.52, s * 0.22, d * s * 0.25, s * 0.18, 0, 0);
    ctx.fillStyle = color; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(d * s * 0.06, -s * 0.02);
    ctx.bezierCurveTo(d * s * 0.24, -s * 0.2, d * s * 0.4, -s * 0.2, d * s * 0.44, -s * 0.04);
    ctx.strokeStyle = dark; ctx.lineWidth = Math.max(1, s * 0.035); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(d * s * 0.2, -s * 0.24);
    ctx.quadraticCurveTo(d * s * 0.4, -s * 0.3, d * s * 0.5, -s * 0.18);
    ctx.strokeStyle = alpha(light, 0.9); ctx.lineWidth = Math.max(1, s * 0.03); ctx.stroke();
  });
  // knot
  ctx.beginPath(); ctx.ellipse(0, 0, s * 0.1, s * 0.12, 0, 0, Math.PI * 2);
  ctx.fillStyle = dark; ctx.fill();
  ctx.beginPath(); ctx.ellipse(-s * 0.02, -s * 0.03, s * 0.04, s * 0.05, 0, 0, Math.PI * 2);
  ctx.fillStyle = alpha(light, 0.8); ctx.fill();
  ctx.restore();
}

export function feltStar(ctx, x, y, r, rot, color, stitch = '#FFF4EC', scale = 1) {
  ctx.save();
  ctx.shadowColor = 'rgba(60,10,10,0.28)'; ctx.shadowBlur = 8 * scale; ctx.shadowOffsetY = 3 * scale;
  starPath(ctx, x, y, r, rot - Math.PI / 2, 0.48);
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, shade(color, 0.08)); g.addColorStop(1, shade(color, -0.06));
  ctx.fillStyle = g; ctx.fill();
  ctx.restore();
  // felt fuzz
  const rr = rng(Math.round(x * 7 + y));
  ctx.save();
  starPath(ctx, x, y, r, rot - Math.PI / 2, 0.48); ctx.clip();
  for (let i = 0; i < 60; i++) {
    ctx.fillStyle = alpha(rr() > 0.5 ? '#FFFFFF' : '#000000', 0.05);
    ctx.fillRect(x + (rr() - 0.5) * 2 * r, y + (rr() - 0.5) * 2 * r, 2, 2);
  }
  ctx.restore();
  ctx.save();
  starPath(ctx, x, y, r * 0.8, rot - Math.PI / 2, 0.48);
  ctx.setLineDash([r * 0.09, r * 0.07]);
  ctx.strokeStyle = alpha(stitch, 0.85); ctx.lineWidth = Math.max(1, r * 0.04);
  ctx.stroke();
  ctx.restore();
}

// Scalloped lace trim along a horizontal edge. dir = 1 scallops hang down.
export function lace(ctx, x, y, w, color, bg, size = 14, dir = 1) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(x, dir > 0 ? y - size * 0.6 : y, w, size * 0.6);
  for (let cx = x + size; cx < x + w + size; cx += size * 2) {
    ctx.beginPath(); ctx.arc(cx, y, size, dir > 0 ? 0 : Math.PI, dir > 0 ? Math.PI : Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = bg;
  for (let cx = x + size; cx < x + w + size; cx += size * 2) {
    ctx.beginPath(); ctx.arc(cx, y + dir * size * 0.42, size * 0.26, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx - size * 0.55, y + dir * size * 0.12, size * 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + size * 0.55, y + dir * size * 0.12, size * 0.12, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = color;
  for (let cx = x + size; cx < x + w; cx += size) {
    ctx.beginPath(); ctx.arc(cx, y + dir * size * 1.35, size * 0.14, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Small check border used around photos in the polka-dot look.
export function checkBorder(ctx, s, w, color, bg) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(s.x - w, s.y - w, s.w + w * 2, s.h + w * 2);
  ctx.rect(s.x, s.y, s.w, s.h);
  ctx.clip('evenodd');
  gingham(ctx, s.x - w, s.y - w, s.w + w * 2, s.h + w * 2, color, shade(color, 0.12), 5);
  ctx.strokeStyle = shade(color, -0.12); ctx.lineWidth = 2;
  ctx.strokeRect(s.x - w + 1, s.y - w + 1, s.w + w * 2 - 2, s.h + w * 2 - 2);
  ctx.restore();
}

// Paper strip labels with typewriter words (cut-out collage text).
export function cutoutLabel(ctx, text, x, y, size, { ink = '#2B2420', paper = '#EFE7D8', align = 'center', seed = 1, font }) {
  const r = rng(seed);
  ctx.save();
  ctx.font = font || `400 ${size}px "Special Elite", "Courier New", monospace`;
  ctx.textBaseline = 'middle';
  const words = text.split(/\s+/).filter(Boolean);
  const widths = words.map((wd) => ctx.measureText(wd).width + size * 0.5);
  const total = widths.reduce((a, b) => a + b, 0) + (words.length - 1) * size * 0.12;
  let cx = align === 'center' ? x - total / 2 : x;
  words.forEach((wd, i) => {
    const ww = widths[i];
    const rot = (r() - 0.5) * 0.06;
    const dy = (r() - 0.5) * size * 0.12;
    ctx.save();
    ctx.translate(cx + ww / 2, y + dy); ctx.rotate(rot);
    ctx.shadowColor = 'rgba(40,20,10,0.22)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
    ctx.fillStyle = paper;
    ctx.fillRect(-ww / 2, -size * 0.62, ww, size * 1.24);
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = ink; ctx.textAlign = 'center';
    ctx.fillText(wd, 0, size * 0.04);
    ctx.restore();
    cx += ww + size * 0.12;
  });
  ctx.restore();
  return total;
}

export function discoBall(ctx, x, y, r, seed = 5) {
  const rr = rng(seed);
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, '#F4F4F4'); g.addColorStop(1, '#3A3A3A');
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  const n = 12;
  for (let i = 0; i < n; i++) {
    const lat0 = -Math.PI / 2 + (i * Math.PI) / n, lat1 = lat0 + Math.PI / n;
    const y0 = y + Math.sin(lat0) * r, y1 = y + Math.sin(lat1) * r;
    const rowR = Math.cos((lat0 + lat1) / 2) * r;
    const cols = Math.max(4, Math.round(rowR / (r / 7)));
    for (let j = 0; j < cols; j++) {
      const u0 = -1 + (2 * j) / cols, u1 = u0 + 2 / cols;
      const x0 = x + u0 * rowR, x1 = x + u1 * rowR;
      const light = 0.35 + rr() * 0.55 - (u0 + (y0 - y) / r) * 0.15;
      const v = Math.max(40, Math.min(250, light * 255)) | 0;
      ctx.fillStyle = `rgb(${v},${v},${v + 6})`;
      ctx.fillRect(x0 + 0.8, y0 + 0.8, x1 - x0 - 1.6, y1 - y0 - 1.6);
    }
  }
  ctx.restore();
  ctx.save();
  ctx.fillStyle = '#FFFFFF';
  ctx.globalAlpha = 0.9;
  [[-0.4, -0.45, 0.2], [0.3, 0.1, 0.12]].forEach(([dx, dy, s]) => {
    const sx = x + dx * r, sy = y + dy * r, k = s * r;
    ctx.beginPath(); ctx.moveTo(sx, sy - k); ctx.quadraticCurveTo(sx, sy, sx + k, sy); ctx.quadraticCurveTo(sx, sy, sx, sy + k);
    ctx.quadraticCurveTo(sx, sy, sx - k, sy); ctx.quadraticCurveTo(sx, sy, sx, sy - k); ctx.fill();
  });
  ctx.restore();
}

export function heart(ctx, x, y, s, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo(-s * 0.55, -s * 0.05, -s * 0.35, -s * 0.5, 0, -s * 0.22);
  ctx.bezierCurveTo(s * 0.35, -s * 0.5, s * 0.55, -s * 0.05, 0, s * 0.35);
  ctx.fillStyle = color; ctx.fill();
  ctx.beginPath(); ctx.ellipse(-s * 0.2, -s * 0.2, s * 0.07, s * 0.1, -0.6, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
  ctx.restore();
}

// Long ticket with scallop-cut sides (theater ticket look).
export function ticket(ctx, f, { paper, bg, line, inset = 14, hole = 11 }) {
  ctx.save();
  ctx.fillStyle = paper;
  ctx.fillRect(inset, inset, f.w - inset * 2, f.h - inset * 2);
  ctx.fillStyle = bg;
  const gap = hole * 3.2;
  for (let y = inset + gap / 2; y < f.h - inset; y += gap) {
    ctx.beginPath(); ctx.arc(inset, y, hole, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(f.w - inset, y, hole, 0, Math.PI * 2); ctx.fill();
  }
  [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, b]) => {
    ctx.beginPath(); ctx.arc(a ? f.w - inset : inset, b ? f.h - inset : inset, hole * 1.6, 0, Math.PI * 2); ctx.fill();
  });
  const m = inset + hole + 8;
  ctx.strokeStyle = line; ctx.lineWidth = 2;
  ctx.strokeRect(m, m, f.w - m * 2, f.h - m * 2);
  ctx.lineWidth = 1;
  ctx.strokeRect(m + 5, m + 5, f.w - (m + 5) * 2, f.h - (m + 5) * 2);
  ctx.restore();
}

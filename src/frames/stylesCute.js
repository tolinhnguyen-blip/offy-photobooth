// Print-shop frame looks: gingham with wavy ribbon and bows, polka dots with
// lace and felt stars, a theater ticket, a star border and candy stripes.
// Each look has a Christmas and a Tết colorway.
import {
  gingham, stripes, dots, starPath, wavyRectPath, wavyMatte, bow, feltStar,
  lace, checkBorder, cutoutLabel, ticket,
} from './patterns.js';
import { roundRect } from './motifs.js';
import { slotCorners } from './seasonDecor.js';
import { alpha, shade } from '../color.js';

const SCRIPT = '"Great Vibes", "Brush Script MT", cursive';
const SERIF = '"Fraunces", Georgia, serif';
const SANS = '"Montserrat", "Be Vietnam Pro", system-ui, sans-serif';
const HEAD = '"Lexend", "Be Vietnam Pro", system-ui, sans-serif';

const C = {
  xmas: { red: '#C8202F', deep: '#7A1520', green: '#2F6B3A', cream: '#FBF3E4', pink: '#F4B8C2', gold: '#E2B84B', mocha: '#5A1A22', starOn: '#F6B7C3', blush: '#FBE4E7' },
  tet: { red: '#D7262E', deep: '#8E1616', green: '#6C8A2F', cream: '#FFF8EC', pink: '#F7A8B8', gold: '#F2B705', mocha: '#F4A7B5', starOn: '#8E1616', blush: '#FCE3E8' },
};
const col = (season) => C[season.id] || C.xmas;

function fit(ctx, text, fontFn, size, maxW) {
  let s = size;
  for (let i = 0; i < 40; i++) { ctx.font = fontFn(s); if (ctx.measureText(text).width <= maxW) break; s *= 0.94; }
  ctx.font = fontFn(s);
  return s;
}
function text(ctx, str, x, y, fontFn, size, maxW, color, tracking = 0) {
  if (!str) return 0;
  ctx.save();
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${tracking * size}px`;
  const s = fit(ctx, str, fontFn, size, maxW);
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${tracking * s}px`;
  ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
  ctx.restore();
  return s;
}
const base = (o) => ({
  matte: null, matteW: 0, radius: 6, align: 'center', upper: false,
  titleFont: (s) => `400 ${s}px ${SCRIPT}`, subFont: (s) => `600 ${s}px ${SANS}`, titleSize: 0.1,
  particle: '#FFFFFF', ...o,
});

// Shared caption: a wavy plaque with a script title and a tracked sub-line.
function plaqueCaption(ctx, f, env, { fill, ribbon, ink, sub, left, right, titleFont = (s) => `400 ${s}px ${SCRIPT}` }) {
  const c = f.caption;
  const L = left ?? c.x, R = right ?? c.x + c.w;
  const w = R - L - 12, h = c.h * 0.62;
  const x = L + 6, y = c.y + (c.h - h) / 2 - c.h * 0.03;
  ctx.save();
  ctx.shadowColor = 'rgba(60,20,20,0.15)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
  wavyRectPath(ctx, x, y, w, h, 4, 56, 20);
  ctx.fillStyle = fill; ctx.fill();
  ctx.restore();
  ctx.save();
  wavyRectPath(ctx, x + 8, y + 8, w - 16, h - 16, 3.5, 52, 16);
  ctx.strokeStyle = ribbon; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
  const cx = x + w / 2;
  text(ctx, env.title, cx, y + h * 0.43, titleFont, h * 0.42, w - 40, ink);
  text(ctx, (env.sub || '').toUpperCase(), cx, y + h * 0.76, (s) => `600 ${s}px ${SANS}`, h * 0.13, w - 50, sub, 0.22);
}

export const CUTE_STYLES = {
  gingham: {
    id: 'gingham',
    label: 'Gingham',
    tokens: (p, b, season) => base({ bgTop: col(season).cream, bgBottom: col(season).cream, ink: col(season).deep, sub: col(season).red, slotEmpty: '#FFFFFF', radius: 16 }),
    background(ctx, f, env) {
      const c = col(env.season);
      gingham(ctx, 0, 0, f.w, f.h, env.season.id === 'tet' ? c.pink : c.red, env.season.id === 'tet' ? '#FFF5F7' : c.cream, 18);
    },
    slotUnder(ctx, f, env, s) {
      const c = col(env.season);
      wavyMatte(ctx, s, { ribbon: env.season.id === 'tet' ? c.red : c.green, scale: env.scale });
    },
    overSlot(ctx, f, env, s, i) {
      const c = col(env.season);
      const bs = Math.min(s.w, s.h, 400) * 0.34;
      const color = env.season.id === 'tet' ? c.gold : c.red;
      if (i === 0) bow(ctx, s.x + s.w - bs * 0.35, s.y - bs * 0.05, bs, color, 0.18);
      if (i === f.slots.length - 1 && f.slots.length > 1) bow(ctx, s.x + bs * 0.35, s.y + s.h + bs * 0.02, bs * 0.85, color, -0.2);
      if (f.slots.length === 1) bow(ctx, s.x + bs * 0.3, s.y + s.h, bs * 0.8, color, -0.2);
    },
    caption() {},
    captionText(ctx, f, env, o) {
      const c = col(env.season);
      plaqueCaption(ctx, f, env, { ...o, fill: '#FFFFFF', ribbon: env.season.id === 'tet' ? c.red : c.green, ink: c.deep, sub: c.red });
    },
  },

  polka: {
    id: 'polka',
    label: 'Polka & lace',
    tokens: (p, b, season) => base({ bgTop: col(season).cream, bgBottom: col(season).cream, ink: col(season).deep, sub: col(season).deep, slotEmpty: '#FFFFFF', radius: 0 }),
    background(ctx, f, env) {
      const c = col(env.season);
      const dot = env.season.id === 'tet' ? c.red : c.deep;
      dots(ctx, 0, 0, f.w, f.h, alpha(dot, 0.9), 5.5, 30);
      lace(ctx, 0, 18, f.w, dot, c.cream, 11, 1);
      lace(ctx, 0, f.h - 18, f.w, dot, c.cream, 11, -1);
    },
    slotUnder(ctx, f, env, s) {
      const c = col(env.season);
      checkBorder(ctx, s, 12, env.season.id === 'tet' ? c.red : c.red, c.cream);
    },
    overSlot(ctx, f, env, s, i) {
      const c = col(env.season);
      const r = Math.min(s.w, s.h) * 0.2;
      const color = env.season.id === 'tet' ? c.red : c.deep;
      const stitch = env.season.id === 'tet' ? '#FFE9A8' : '#FFF1E6';
      if (i % 2 === 0) feltStar(ctx, s.x + r * 0.15, s.y + s.h - r * 0.1, r, -0.25, color, stitch, env.scale);
      else feltStar(ctx, s.x + s.w - r * 0.15, s.y + s.h - r * 0.2, r * 0.9, 0.2, color, stitch, env.scale);
      if (i === 0) feltStar(ctx, s.x + s.w - r * 0.2, s.y + r * 0.1, r * 0.8, 0.3, color, stitch, env.scale);
    },
    caption() {},
    captionText(ctx, f, env) {
      const c = f.caption;
      const size = Math.min(c.h * 0.21, (c.w / Math.max(8, (env.title || '').length)) * 1.3);
      if (env.title) cutoutLabel(ctx, env.title, c.x + c.w / 2, c.y + c.h * 0.36, size, { seed: 3 });
      if (env.sub) cutoutLabel(ctx, env.sub, c.x + c.w / 2, c.y + c.h * 0.66, size * 0.75, { seed: 9 });
    },
  },

  ticket: {
    id: 'ticket',
    label: 'Ticket',
    tokens: (p, b, season) => base({ bgTop: col(season).deep, bgBottom: col(season).deep, ink: col(season).deep, sub: col(season).deep, slotEmpty: '#F3E9DC', radius: 0 }),
    background(ctx, f, env) {
      const c = col(env.season);
      const bg = env.season.id === 'tet' ? '#A3121A' : c.deep;
      ctx.fillStyle = bg; ctx.fillRect(0, 0, f.w, f.h);
      ticket(ctx, f, { paper: c.cream, bg, line: env.season.id === 'tet' ? c.red : c.deep, inset: 12, hole: 10 });
    },
    slotUnder(ctx, f, env, s) {
      const c = col(env.season);
      ctx.save();
      ctx.strokeStyle = env.season.id === 'tet' ? c.red : c.deep; ctx.lineWidth = 2;
      ctx.strokeRect(s.x - 4, s.y - 4, s.w + 8, s.h + 8);
      ctx.restore();
    },
    overSlot() {},
    caption() {},
    captionText(ctx, f, env) {
      const c = f.caption, k = col(env.season);
      const ink = env.season.id === 'tet' ? k.red : k.deep;
      const cx = c.x + c.w / 2;
      ctx.save();
      ctx.fillStyle = ink;
      [[-1, 0.6], [0, 1], [1, 0.6]].forEach(([d, s]) => { starPath(ctx, cx + d * c.h * 0.07, c.y + c.h * (d ? 0.1 : 0.085), c.h * 0.035 * s); ctx.fill(); });
      ctx.restore();
      text(ctx, env.title, cx, c.y + c.h * 0.25, (s) => `400 ${s}px ${SCRIPT}`, c.h * 0.2, c.w - 20, ink);
      // info row: ROW · SHOW · date
      const top = c.y + c.h * 0.4, h = c.h * 0.27;
      const cols = [0.22, 0.22, 0.56].map((q) => q * c.w);
      ctx.save();
      ctx.strokeStyle = ink; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(c.x, top); ctx.lineTo(c.x + c.w, top);
      ctx.moveTo(c.x, top + h); ctx.lineTo(c.x + c.w, top + h);
      ctx.moveTo(c.x + cols[0], top); ctx.lineTo(c.x + cols[0], top + h);
      ctx.moveTo(c.x + cols[0] + cols[1], top); ctx.lineTo(c.x + cols[0] + cols[1], top + h);
      ctx.stroke();
      ctx.restore();
      const d = env.date;
      const label = (s) => `500 ${s}px ${SERIF}`, big = (s) => `600 ${s}px ${SERIF}`;
      text(ctx, 'Row', c.x + cols[0] / 2, top + h * 0.26, label, h * 0.24, cols[0] - 8, ink);
      text(ctx, 'A1', c.x + cols[0] / 2, top + h * 0.66, big, h * 0.46, cols[0] - 8, ink);
      text(ctx, 'Show', c.x + cols[0] + cols[1] / 2, top + h * 0.26, label, h * 0.24, cols[1] - 8, ink);
      text(ctx, String(d.getDate()).padStart(2, '0'), c.x + cols[0] + cols[1] / 2, top + h * 0.66, big, h * 0.46, cols[1] - 8, ink);
      const rx = c.x + cols[0] + cols[1] + cols[2] / 2;
      text(ctx, d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }), rx, top + h * 0.3, label, h * 0.24, cols[2] - 12, ink);
      text(ctx, String(d.getFullYear()), rx, top + h * 0.7, big, h * 0.3, cols[2] - 12, ink);
      // marquee
      const my = c.y + c.h * 0.8;
      ctx.save(); ctx.strokeStyle = ink; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(c.x, my - c.h * 0.07); ctx.lineTo(c.x + c.w, my - c.h * 0.07); ctx.moveTo(c.x, my + c.h * 0.07); ctx.lineTo(c.x + c.w, my + c.h * 0.07); ctx.stroke();
      ctx.restore();
      const m = `${(env.title || 'Keep the moment').toUpperCase()}  ★  ${(env.sub || '').toUpperCase()}`;
      text(ctx, m, cx, my, (s) => `600 ${s}px ${SERIF}`, c.h * 0.075, c.w - 10, ink, 0.04);
    },
  },

  stars: {
    id: 'stars',
    label: 'Star border',
    tokens: (p, b, season) => base({ bgTop: col(season).mocha, bgBottom: col(season).mocha, ink: col(season).starOn, sub: col(season).starOn, slotEmpty: shade(col(season).mocha, 0.12), radius: 8 }),
    background(ctx, f, env) {
      const c = col(env.season);
      ctx.fillStyle = c.mocha; ctx.fillRect(0, 0, f.w, f.h);
      const s0 = f.slots[0];
      const mx = s0.x / 2, my = s0.y / 2;
      const r = Math.min(s0.x, s0.y) * 0.44;
      const sp = r * 2.7;
      ctx.fillStyle = c.starOn;
      const put = (x, y) => { starPath(ctx, x, y, r); ctx.fill(); };
      const nx = Math.max(2, Math.round((f.w - 2 * mx) / sp));
      for (let i = 0; i <= nx; i++) { const x = mx + (i * (f.w - 2 * mx)) / nx; put(x, my); put(x, f.h - my); }
      const ny = Math.max(2, Math.round((f.h - 2 * my) / sp));
      for (let i = 1; i < ny; i++) { const y = my + (i * (f.h - 2 * my)) / ny; put(mx, y); put(f.w - mx, y); }
    },
    slotUnder(ctx, f, env, s) {
      ctx.save();
      roundRect(ctx, s.x - 5, s.y - 5, s.w + 10, s.h + 10, 12);
      ctx.fillStyle = alpha('#000000', 0.18); ctx.fill();
      ctx.restore();
    },
    overSlot() {},
    caption() {},
    captionText(ctx, f, env) {
      const c = f.caption, k = col(env.season);
      text(ctx, env.title, c.x + c.w / 2, c.y + c.h * 0.4, (s) => `400 ${s}px ${SCRIPT}`, c.h * 0.32, c.w - 30, k.starOn);
      text(ctx, (env.sub || '').toUpperCase(), c.x + c.w / 2, c.y + c.h * 0.68, (s) => `600 ${s}px ${SANS}`, c.h * 0.075, c.w - 40, alpha(k.starOn, 0.9), 0.25);
    },
  },

  stripes: {
    id: 'stripes',
    label: 'Candy stripes',
    tokens: (p, b, season) => base({ bgTop: col(season).cream, bgBottom: col(season).cream, ink: col(season).deep, sub: col(season).red, slotEmpty: '#FFFFFF', radius: 12 }),
    background(ctx, f, env) {
      const c = col(env.season);
      const set = env.season.id === 'tet'
        ? [[c.pink, 26], [c.cream, 20], ['#F2C14E', 8], [c.cream, 20]]
        : [[c.red, 26], [c.cream, 22], [c.green, 6], [c.cream, 22]];
      stripes(ctx, 0, 0, f.w, f.h, set);
    },
    slotUnder(ctx, f, env, s) {
      ctx.save();
      ctx.shadowColor = 'rgba(60,20,20,0.22)'; ctx.shadowBlur = 14 * (env.scale || 1); ctx.shadowOffsetY = 5 * (env.scale || 1);
      roundRect(ctx, s.x - 12, s.y - 12, s.w + 24, s.h + 24, 22);
      ctx.fillStyle = col(env.season).cream; ctx.fill();
      ctx.restore();
    },
    overSlot(ctx, f, env, s, i) { if (i === 0) slotCorners(ctx, f, env, s, i, 0.9); },
    caption() {},
    captionText(ctx, f, env) {
      const c = f.caption, k = col(env.season);
      const w = c.w * 0.92, h = c.h * 0.5, x = c.x + (c.w - w) / 2, y = c.y + c.h * 0.2;
      ctx.save();
      ctx.shadowColor = 'rgba(60,20,20,0.2)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
      roundRect(ctx, x, y, w, h, h / 2); ctx.fillStyle = k.cream; ctx.fill();
      ctx.restore();
      ctx.save(); roundRect(ctx, x + 7, y + 7, w - 14, h - 14, (h - 14) / 2); ctx.setLineDash([7, 6]); ctx.strokeStyle = env.season.id === 'tet' ? k.red : k.green; ctx.lineWidth = 2.2; ctx.stroke(); ctx.restore();
      text(ctx, env.title, x + w / 2, y + h * 0.42, (s) => `italic 400 ${s}px ${SERIF}`, h * 0.36, w - 50, k.deep);
      text(ctx, (env.sub || '').toUpperCase(), x + w / 2, y + h * 0.74, (s) => `600 ${s}px ${SANS}`, h * 0.13, w - 60, k.red, 0.22);
    },
  },
};

// Otty × brand: soft blue gingham, wavy ribbon mattes, pink bows.
export const OTTY_STYLE = {
  id: 'otty-mascot',
  label: 'Otty',
  usesMascots: true,
  tokens: (p, b) => base({
    bgTop: '#FFFFFF', bgBottom: '#FFFFFF', ink: b.primary, sub: b.ink, slotEmpty: b.primarySoft, radius: 14,
    titleFont: (s) => `600 ${s}px ${HEAD}`, subFont: (s) => `500 ${s}px ${SANS}`, titleSize: 0.085, align: 'left',
  }),
  background(ctx, f, env) {
    gingham(ctx, 0, 0, f.w, f.h, env.b.secondary, '#FFFFFF', 18);
  },
  slotUnder(ctx, f, env, s) { wavyMatte(ctx, s, { ribbon: env.b.primary, scale: env.scale }); },
  overSlot(ctx, f, env, s, i) {
    const bs = Math.min(s.w, s.h, 400) * 0.32;
    if (i === 0) bow(ctx, s.x + bs * 0.35, s.y - bs * 0.05, bs, '#F28AA0', -0.18);
    if (i === 0) slotCorners(ctx, f, env, { ...s, x: s.x + s.w * 0.75, w: s.w * 0.25 }, 1, 0.8);
  },
  caption() {},
  captionText(ctx, f, env, o) {
    plaqueCaption(ctx, f, env, { ...o, fill: '#FFFFFF', ribbon: '#F28AA0', ink: env.b.primary, sub: env.b.ink, titleFont: (s) => `600 ${s * 0.78}px ${HEAD}` });
  },
};

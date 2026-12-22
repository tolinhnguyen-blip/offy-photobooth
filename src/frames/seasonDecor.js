// Season-specific decoration painters. Styles call these with an intensity,
// so every style automatically gets Christmas and Tết variants.
import {
  rng, drawPine, drawXmasTree, drawHolly, drawSnowflake, drawTwinkle,
  drawBlossom, drawBlossomBranch, drawLantern, drawPetal,
} from './motifs.js';
import { alpha } from '../color.js';

function insideAnySlot(f, x, y, m = 0) {
  return f.slots.some((s) => x > s.x - m && x < s.x + s.w + m && y > s.y - m && y < s.y + s.h + m);
}

// Background particles: snow (xmas) or petals (tet). Drawn before photos and
// kept out of the slots so faces stay clean.
export function ambient(ctx, f, env, density = 1) {
  const { season, p, t } = env;
  if (density <= 0) return;
  const r = rng(env.seed + 101);
  const n = Math.round(((f.w * f.h) / 9000) * density);
  ctx.save();
  for (let i = 0; i < n; i++) {
    const x = r() * f.w, y = r() * f.h;
    if (insideAnySlot(f, x, y, 6)) continue;
    const k = r();
    if (season.id === 'xmas') {
      const col = t.particle || p.particle;
      if (k < 0.08) drawSnowflake(ctx, x, y, 5 + r() * 7, alpha(col, 0.85), 1.4);
      else if (k < 0.14) drawTwinkle(ctx, x, y, 4 + r() * 6, alpha(p.gold, 0.9));
      else {
        ctx.fillStyle = alpha(col, 0.35 + r() * 0.5);
        ctx.beginPath(); ctx.arc(x, y, 1.2 + r() * 3.2, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      if (k < 0.1) drawTwinkle(ctx, x, y, 3 + r() * 5, alpha(p.gold, 0.85));
      else if (k < 0.55) drawPetal(ctx, x, y, 5 + r() * 7, r() * 6.28, alpha('#F49AB2', 0.55 + r() * 0.35));
      else drawPetal(ctx, x, y, 5 + r() * 6, r() * 6.28, alpha('#F2BE22', 0.5 + r() * 0.35));
    }
  }
  ctx.restore();
}

// Small motif clusters at photo corners.
export function slotCorners(ctx, f, env, slot, i, scale = 1) {
  const { season, p } = env;
  const r = rng(env.seed + i * 17);
  const s = Math.min(slot.w, slot.h) * 0.16 * scale;
  const corners = i % 2 === 0
    ? [[slot.x + s * 0.15, slot.y + s * 0.1, -0.6], [slot.x + slot.w - s * 0.1, slot.y + slot.h - s * 0.1, 2.4]]
    : [[slot.x + slot.w - s * 0.15, slot.y + s * 0.1, 0.6], [slot.x + s * 0.1, slot.y + slot.h - s * 0.1, -2.4]];
  if (season.id === 'xmas') {
    corners.forEach(([x, y, rot]) => drawHolly(ctx, x, y, s, rot, { green: p.primary, berry: p.accent }));
  } else {
    corners.forEach(([x, y], k) => {
      const kind = (i + k) % 2 ? 'dao' : 'mai';
      drawBlossom(ctx, x, y, s * 0.55, r() * 6, kind);
      drawBlossom(ctx, x + s * 0.55 * (k ? -1 : 1), y + s * 0.18, s * 0.32, r() * 6, kind === 'mai' ? 'dao' : 'mai');
    });
  }
}

// Scene behind/around the caption: pine skyline or blossom branches.
// `reserve` = {left, right} fraction of the caption width kept clear (mascots).
export function captionScene(ctx, f, env, opts = {}) {
  const { season, p } = env;
  const c = f.caption;
  const intensity = opts.intensity ?? 1;
  const reserveR = opts.reserveRight || 0;
  const r = rng(env.seed + 7);
  ctx.save();
  if (season.id === 'xmas') {
    const groundY = c.y + c.h - 6;
    const maxH = Math.min(c.h * 0.42, 150) * intensity;
    const usable = c.w * (1 - reserveR);
    const count = Math.max(4, Math.round(usable / 52));
    // snowy ground
    ctx.fillStyle = alpha(opts.ground || '#FFFFFF', 0.9);
    ctx.beginPath();
    ctx.moveTo(c.x - 8, groundY + 8);
    for (let k = 0; k <= 12; k++) {
      const gx = c.x + (usable * k) / 12;
      ctx.lineTo(gx, groundY - Math.sin(k * 1.3) * 4 - 3);
    }
    ctx.lineTo(c.x + usable + 8, groundY + 8);
    ctx.closePath(); ctx.fill();
    for (let k = 0; k < count; k++) {
      const x = c.x + (usable * (k + 0.5)) / count + (r() - 0.5) * 12;
      const edge = Math.abs(k - (count - 1) / 2) / ((count - 1) / 2 || 1);
      const h = maxH * (0.5 + (1 - edge) * 0.25 + r() * 0.25) * (edge > 0.7 ? 1.15 : 1);
      const isCenterTree = !opts.noCenterTree && k === Math.floor(count / 2) && reserveR === 0;
      if (isCenterTree) continue;
      if (edge > 0.55 || r() > 0.6) {
        const decorate = r() > 0.55;
        if (decorate) drawXmasTree(ctx, x, groundY, h, { green: p.primary, dark: p.primaryDark, berry: p.accent, gold: p.gold, cream: p.secondary }, k + env.seed);
        else drawPine(ctx, x, groundY, h * 0.9, { green: p.primary, dark: p.primaryDark });
      }
    }
  } else {
    const len = Math.min(c.w * 0.56, c.h * 1.3) * intensity;
    drawBlossomBranch(ctx, c.x - 10, c.y + c.h - 4, -0.55, len, 'mai', env.seed + 5);
    if (reserveR === 0) {
      ctx.save();
      ctx.translate(c.x + c.w, 0); ctx.scale(-1, 1);
      drawBlossomBranch(ctx, -10, c.y + c.h - 4, -0.55, len, 'dao', env.seed + 9);
      ctx.restore();
    }
    if (opts.lanterns !== false) {
      const ls = Math.min(c.h * 0.42, 110) * intensity;
      const lx = reserveR ? c.x + c.w * (1 - reserveR) - ls * 0.6 : c.x + c.w - ls * 0.4;
      drawLantern(ctx, c.x + ls * 0.45, c.y + ls * 0.4, ls, { red: p.accent, gold: p.gold });
      drawLantern(ctx, lx, c.y + ls * 0.3, ls * 0.8, { red: p.accent, gold: p.gold });
      ctx.restore();
      // keep the caption text clear of the lanterns
      return { insetL: ls * 0.85, insetR: reserveR ? 0 : ls * 0.85 };
    }
  }
  ctx.restore();
  return null;
}

// Single tiny glyph (minimal / modern styles).
export function glyph(ctx, x, y, s, env, color) {
  const { season, p } = env;
  if (season.id === 'xmas') {
    if (color) drawPine(ctx, x, y + s / 2, s, { green: color, dark: color, trunk: color });
    else drawXmasTree(ctx, x, y + s / 2, s, { green: p.primary, dark: p.primaryDark, berry: p.accent, gold: p.gold, cream: p.secondary }, 3);
  } else {
    drawBlossom(ctx, x - s * 0.28, y, s * 0.36, 0.3, 'mai');
    drawBlossom(ctx, x + s * 0.3, y + s * 0.08, s * 0.3, 1.2, 'dao');
  }
}

// Frame styles. Each style is data + a few paint hooks. All hooks receive
// (ctx, frame, env) where env = { season, p: season palette, b: brand palette,
// t: resolved tokens, seed, mascots }.
import { ambient, slotCorners, captionScene, glyph } from './seasonDecor.js';
import { mix, shade, alpha } from '../color.js';
import { roundRect } from './motifs.js';
import { CUTE_STYLES, OTTY_STYLE } from './stylesCute.js';

const SERIF = '"Fraunces", Georgia, "Times New Roman", serif';
const SANS = '"Be Vietnam Pro", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

export const STYLES = {
  pastel: {
    id: 'pastel',
    label: 'Pastel',
    tokens: (p) => ({
      bgTop: mix(p.paper, p.secondary, 0.55),
      bgBottom: mix(p.paper, p.soft, 0.6),
      ink: p.ink,
      sub: alpha(p.ink, 0.6),
      matte: '#FFFFFF', matteW: 10, radius: 16,
      slotEmpty: mix(p.paper, p.soft, 0.5),
      particle: '#FFFFFF',
      titleFont: (s) => `italic 400 ${s}px ${SERIF}`,
      subFont: (s) => `500 ${s}px ${SANS}`,
      titleSize: 0.105, align: 'center', upper: false,
    }),
    background(ctx, f, env) { ambient(ctx, f, env, 1); },
    overSlot(ctx, f, env, s, i) { slotCorners(ctx, f, env, s, i, 0.9); },
    caption(ctx, f, env) { return captionScene(ctx, f, env, { intensity: 0.8 }); },
  },

  cute: {
    id: 'cute',
    label: 'Cute',
    tokens: (p, b, season) => ({
      bgTop: season.id === 'tet' ? mix(p.secondary, '#FFFFFF', 0.25) : mix(p.accent, '#FFFFFF', 0.78),
      bgBottom: season.id === 'tet' ? mix(p.soft, '#FFFFFF', 0.2) : mix(p.accent, '#FFFFFF', 0.7),
      dots: alpha('#FFFFFF', 0.55),
      ink: season.id === 'tet' ? p.accent : p.primaryDark,
      sub: season.id === 'tet' ? p.ink : p.accent,
      matte: '#FFFFFF', matteW: 14, radius: 30, stitch: season.id === 'tet' ? p.accent : p.accent,
      slotEmpty: '#FFF9F2',
      particle: '#FFFFFF',
      titleFont: (s) => `800 ${s}px ${SANS}`,
      subFont: (s) => `600 ${s}px ${SANS}`,
      titleSize: 0.1, align: 'center', upper: false,
    }),
    background(ctx, f, env) {
      const step = 34;
      ctx.fillStyle = env.t.dots;
      for (let y = 0; y < f.h + step; y += step) {
        for (let x = (y / step) % 2 ? step / 2 : 0; x < f.w + step; x += step) {
          ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
        }
      }
      ambient(ctx, f, env, 0.6);
    },
    overSlot(ctx, f, env, s, i) { slotCorners(ctx, f, env, s, i, 1.3); },
    caption(ctx, f, env) { return captionScene(ctx, f, env, { intensity: 1 }); },
  },

  modern: {
    id: 'modern',
    label: 'Modern',
    tokens: (p, b, season) => {
      const bg = season.id === 'tet' ? shade(p.accent, -0.2) : p.primaryDark;
      return {
        bgTop: bg, bgBottom: shade(bg, -0.05),
        ink: p.paper, sub: p.gold,
        matte: null, matteW: 0, radius: 0, hairline: p.gold,
        slotEmpty: shade(bg, 0.08),
        particle: p.gold,
        titleFont: (s) => `700 ${s}px ${SANS}`,
        subFont: (s) => `500 ${s}px ${SANS}`,
        titleSize: 0.068, align: 'center', upper: true, tracking: 0.14,
      };
    },
    background(ctx, f, env) { ambient(ctx, f, env, 0.25); },
    overSlot(ctx, f, env, s) {
      ctx.strokeStyle = env.t.hairline; ctx.lineWidth = 2;
      ctx.strokeRect(s.x - 9, s.y - 9, s.w + 18, s.h + 18);
    },
    caption(ctx, f, env) {
      const c = f.caption;
      glyph(ctx, c.x + c.w / 2, c.y + c.h * 0.2, Math.min(56, c.h * 0.24), env, env.t.hairline);
    },
    titleY: 0.55, subY: 0.75,
  },

  minimal: {
    id: 'minimal',
    label: 'Minimal',
    tokens: (p) => ({
      bgTop: p.paper, bgBottom: p.paper,
      ink: p.ink, sub: alpha(p.ink, 0.5),
      matte: null, matteW: 0, radius: 2, hairline: alpha(p.ink, 0.14),
      slotEmpty: mix(p.paper, p.soft, 0.35),
      particle: p.soft,
      titleFont: (s) => `400 ${s}px ${SERIF}`,
      subFont: (s) => `400 ${s}px ${SANS}`,
      titleSize: 0.075, align: 'center', upper: false,
    }),
    background() {},
    overSlot(ctx, f, env, s) {
      ctx.strokeStyle = env.t.hairline; ctx.lineWidth = 1;
      ctx.strokeRect(s.x + 0.5, s.y + 0.5, s.w - 1, s.h - 1);
    },
    caption(ctx, f, env) {
      const c = f.caption;
      glyph(ctx, c.x + c.w / 2, c.y + c.h * 0.22, Math.min(46, c.h * 0.2), env);
    },
    titleY: 0.56, subY: 0.74,
  },

  ...CUTE_STYLES,
  'otty-mascot': OTTY_STYLE,
};

export const STYLE_ORDER = ['gingham', 'polka', 'ticket', 'stars', 'stripes', 'otty-mascot', 'pastel', 'cute', 'modern', 'minimal'];

// One renderer for preview and export, so what you see is what you save.
import { resolveFrame } from './frames/registry.js';
import { roundRect, hashString, MOTIF_STICKERS } from './frames/motifs.js';
import { filtered } from './filters.js';
import { mascotsForFrame } from './otty.js';
import { alpha } from './color.js';

const motifCache = new Map();
export function motifCanvas(key, seasonPalette) {
  const ck = key + '|' + seasonPalette.primary;
  if (motifCache.has(ck)) return motifCache.get(ck);
  const def = MOTIF_STICKERS[key];
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.translate(256, 256);
  def?.draw(ctx, 512, seasonPalette);
  motifCache.set(ck, c);
  return c;
}

export function stickerSource(st, ottyItems, seasonPalette) {
  if (st.kind === 'otty') return ottyItems.find((i) => i.id === st.ref)?.img || null;
  if (st.kind === 'motif') return motifCanvas(st.ref, seasonPalette);
  return null;
}

export function stickerBox(st, src) {
  const ar = src ? (src.naturalHeight || src.height) / (src.naturalWidth || src.width) : 1;
  return { w: st.w, h: st.w * ar };
}

function coverDraw(ctx, src, s) {
  const sw = src.naturalWidth || src.videoWidth || src.width;
  const sh = src.naturalHeight || src.videoHeight || src.height;
  const k = Math.max(s.w / sw, s.h / sh);
  const cw = s.w / k, ch = s.h / k;
  ctx.drawImage(src, (sw - cw) / 2, (sh - ch) / 2, cw, ch, s.x, s.y, s.w, s.h);
}

function fitText(ctx, text, fontFn, size, maxW, tracking = 0) {
  let s = size;
  for (let i = 0; i < 30; i++) {
    ctx.font = fontFn(s);
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${tracking * s}px`;
    if (ctx.measureText(text).width <= maxW) break;
    s *= 0.94;
  }
  return s;
}

export function formatStamp(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getMonth() + 1)} ${p(d.getDate())} '${String(d.getFullYear()).slice(2)}`;
}

export function renderComposite(canvas, st, opts) {
  const { scale = 1, brand, ottyItems = [], logoImg, selectedId = null, uiScale = scale } = opts;
  const frame = resolveFrame(st, brand);
  const f = frame.layout, S = frame.style, t = frame.tokens, season = frame.season;
  const W = Math.round(f.w * scale), H = Math.round(f.h * scale);
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';

  const seed = hashString(f.id + S.id + season.id);
  const mascots = S.usesMascots ? mascotsForFrame(ottyItems, season.id, st.frameMascot) : [];
  const twoMascots = S.usesMascots && f.w >= 800 && mascots.length > 1;
  const env = {
    season, p: season.palette, b: brand, t, seed, scale, mascotCount: twoMascots ? 2 : 1,
    title: (st.title ?? season.greeting) || '', sub: (st.subline ?? season.subline) || '',
    date: st.date ? new Date(st.date) : new Date(),
  };

  // 1. background
  const g = ctx.createLinearGradient(0, 0, 0, f.h);
  g.addColorStop(0, t.bgTop); g.addColorStop(1, t.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, f.w, f.h);
  S.background(ctx, f, env);

  // 2. photo slots
  const lastFilled = f.slots.reduce((acc, _, i) => (st.photos[i] ? i : acc), -1);
  f.slots.forEach((s, i) => {
    if (S.slotUnder) S.slotUnder(ctx, f, env, s, i);
    else if (t.matte) {
      const m = t.matteW;
      ctx.save();
      ctx.shadowColor = 'rgba(40,20,10,0.16)';
      ctx.shadowBlur = 16 * scale; ctx.shadowOffsetY = 5 * scale;
      ctx.fillStyle = t.matte;
      roundRect(ctx, s.x - m, s.y - m, s.w + m * 2, s.h + m * 2, t.radius + m);
      ctx.fill();
      ctx.restore();
      if (t.stitch) {
        ctx.save();
        ctx.setLineDash([9, 7]); ctx.lineWidth = 2.2; ctx.strokeStyle = alpha(t.stitch, 0.75);
        roundRect(ctx, s.x - m / 2, s.y - m / 2, s.w + m, s.h + m, t.radius + m / 2);
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.save();
    roundRect(ctx, s.x, s.y, s.w, s.h, t.radius);
    ctx.clip();
    const photo = st.photos[i];
    if (photo) {
      coverDraw(ctx, filtered(photo, st.filter), s);
    } else {
      ctx.fillStyle = t.slotEmpty;
      ctx.fillRect(s.x, s.y, s.w, s.h);
      const r = Math.min(s.w, s.h) * 0.14;
      ctx.strokeStyle = alpha(t.ink === '#FFFFFF' ? '#FFFFFF' : t.ink, 0.28);
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 8]);
      ctx.beginPath(); ctx.arc(s.x + s.w / 2, s.y + s.h / 2, r, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = alpha(t.ink, 0.4);
      ctx.font = `600 ${r * 0.8}px "Be Vietnam Pro", system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i + 1), s.x + s.w / 2, s.y + s.h / 2 + 1);
    }
    if (st.dateStamp && i === (lastFilled >= 0 ? lastFilled : f.slots.length - 1)) {
      const fs = Math.max(16, Math.min(s.w, s.h) * 0.075);
      ctx.font = `600 ${fs}px "Courier New", ui-monospace, monospace`;
      ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
      ctx.shadowColor = 'rgba(255,120,20,0.9)'; ctx.shadowBlur = 6 * scale;
      ctx.fillStyle = '#FF9A3C';
      ctx.fillText(formatStamp(st.date ? new Date(st.date) : new Date()), s.x + s.w - fs * 0.7, s.y + s.h - fs * 0.6);
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  });
  f.slots.forEach((s, i) => S.overSlot(ctx, f, env, s, i));

  // 3. caption: mascots reserve room, then scene, then text
  const c = f.caption;
  const mascotPlacements = [];
  if (S.usesMascots && mascots.length) {
    const anchors = f.mascotAnchors.slice(0, twoMascots ? 2 : 1);
    anchors.forEach((a, k) => {
      const img = mascots[k]?.img;
      if (!img) return;
      const h = a.h * f.h;
      const ar = (img.naturalWidth || img.width) / (img.naturalHeight || img.height);
      const w = h * ar;
      mascotPlacements.push({ img, x: a.x * f.w - w / 2, y: a.y * f.h - h, w, h });
    });
  }
  let left = c.x, right = c.x + c.w, align = t.align;
  if (mascotPlacements.length) {
    right = Math.min(right, mascotPlacements[0].x + mascotPlacements[0].w * 0.08);
    if (mascotPlacements[1]) { left = Math.max(left, mascotPlacements[1].x + mascotPlacements[1].w * 0.92); align = 'center'; }
  }
  const capInfo = (!(S.usesMascots && twoMascots) && S.caption(ctx, f, env, { left, right })) || {};
  left += capInfo.insetL || 0; right -= capInfo.insetR || 0;
  const textW = right - left;
  const title = env.title, sub = env.sub;
  if (S.captionText) {
    S.captionText(ctx, f, env, { left, right });
  } else {
    const tTitle = t.upper ? title.toUpperCase() : title;
    const tSub = t.upper ? sub.toUpperCase() : sub;
    const titleY = c.y + c.h * (S.titleY ?? 0.3);
    const subY = c.y + c.h * (S.subY ?? 0.5);
    const ax = align === 'center' ? left + textW / 2 : left + 4;
    ctx.textAlign = align === 'center' ? 'center' : 'left';
    ctx.textBaseline = 'middle';
    if (tTitle) {
      const size = fitText(ctx, tTitle, t.titleFont, t.titleSize * Math.max(f.w, 600), textW - 8, t.tracking || 0);
      ctx.font = t.titleFont(size);
      ctx.fillStyle = t.ink;
      ctx.fillText(tTitle, ax, titleY);
    }
    if (tSub) {
      const size = fitText(ctx, tSub, t.subFont, Math.max(f.w, 600) * 0.034, textW - 8, 0.12);
      ctx.font = t.subFont(size);
      if ('letterSpacing' in ctx) ctx.letterSpacing = `${size * 0.12}px`;
      ctx.fillStyle = t.sub;
      ctx.fillText(tSub, ax, subY);
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    }
  }

  // 4. mascots
  mascotPlacements.forEach((m) => {
    ctx.save();
    ctx.shadowColor = 'rgba(20,30,80,0.18)'; ctx.shadowBlur = 14 * scale; ctx.shadowOffsetY = 4 * scale;
    // never mirrored: the mascot's hoodie carries lettering
    ctx.drawImage(m.img, m.x, m.y, m.w, m.h);
    ctx.restore();
  });

  // 5. stickers
  (st.stickers || []).forEach((sk) => {
    const src = stickerSource(sk, ottyItems, season.palette);
    if (!src) return;
    const { w, h } = stickerBox(sk, src);
    ctx.save();
    ctx.translate(sk.x, sk.y);
    ctx.rotate(sk.rot || 0);
    if (sk.flip) ctx.scale(-1, 1);
    ctx.drawImage(src, -w / 2, -h / 2, w, h);
    ctx.restore();
    if (sk.id === selectedId) drawHandles(ctx, sk, w, h, uiScale);
  });

  return { frame, mascotPlacements };
}

function drawHandles(ctx, sk, w, h, ui) {
  ctx.save();
  ctx.translate(sk.x, sk.y);
  ctx.rotate(sk.rot || 0);
  ctx.strokeStyle = '#1F49BF';
  ctx.lineWidth = 2 / ui;
  ctx.setLineDash([6 / ui, 5 / ui]);
  ctx.strokeRect(-w / 2, -h / 2, w, h);
  ctx.setLineDash([]);
  const r = handleRadius(ui);
  // resize / rotate handle (bottom-right)
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.arc(w / 2, h / 2, r * 0.45, 0.3, Math.PI * 1.6); ctx.stroke();
  // delete handle (top-right)
  ctx.fillStyle = '#C8312B';
  ctx.beginPath(); ctx.arc(w / 2, -h / 2, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(w / 2 - r * 0.4, -h / 2 - r * 0.4); ctx.lineTo(w / 2 + r * 0.4, -h / 2 + r * 0.4);
  ctx.moveTo(w / 2 + r * 0.4, -h / 2 - r * 0.4); ctx.lineTo(w / 2 - r * 0.4, -h / 2 + r * 0.4);
  ctx.stroke();
  ctx.restore();
}

export function handleRadius(ui) { return 12 / ui; }

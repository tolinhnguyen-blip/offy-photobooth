// Layout definitions in base units (1x). Exports multiply by 2x / 3x.
// A layout is pure geometry: canvas size, photo slots, caption box and
// anchor points where mascots may sit. Styles decide how it all looks.

function column({ id, label, w, h, count, pad, gap, captionH, mascotAnchors }) {
  const slotW = w - pad * 2;
  const slotH = (h - pad * 2 - captionH - gap * (count - 1)) / count;
  const slots = Array.from({ length: count }, (_, i) => ({
    x: pad, y: pad + i * (slotH + gap), w: slotW, h: slotH,
  }));
  const capY = pad + count * slotH + (count - 1) * gap;
  return {
    id, label, w, h, slots,
    caption: { x: pad, y: capY, w: slotW, h: h - capY - pad * 0.5 },
    mascotAnchors,
  };
}

export const LAYOUTS = {
  'strip-3': column({
    id: 'strip-3', label: 'Strip · 3', w: 600, h: 1800, count: 3, pad: 44, gap: 26, captionH: 300,
    mascotAnchors: [{ x: 0.80, y: 0.985, h: 0.17, align: 'bottom' }, { x: 0.15, y: 0.985, h: 0.12, align: 'bottom' }],
  }),
  'strip-4': column({
    id: 'strip-4', label: 'Strip · 4', w: 600, h: 1800, count: 4, pad: 40, gap: 22, captionH: 260,
    mascotAnchors: [{ x: 0.80, y: 0.988, h: 0.155, align: 'bottom' }, { x: 0.15, y: 0.988, h: 0.11, align: 'bottom' }],
  }),
  'duo-vertical': column({
    id: 'duo-vertical', label: 'Duo · vertical', w: 800, h: 1400, count: 2, pad: 52, gap: 30, captionH: 270,
    mascotAnchors: [{ x: 0.84, y: 0.985, h: 0.24, align: 'bottom' }, { x: 0.14, y: 0.985, h: 0.16, align: 'bottom' }],
  }),
  'grid-2x2': (() => {
    const w = 1200, h = 1500, pad = 56, gap = 28, captionH = 270;
    const sw = (w - pad * 2 - gap) / 2;
    const sh = (h - pad * 2 - captionH - gap) / 2;
    const slots = [0, 1, 2, 3].map((i) => ({
      x: pad + (i % 2) * (sw + gap), y: pad + Math.floor(i / 2) * (sh + gap), w: sw, h: sh,
    }));
    const capY = pad + sh * 2 + gap;
    return {
      id: 'grid-2x2', label: 'Grid · 2×2', w, h, slots,
      caption: { x: pad, y: capY, w: w - pad * 2, h: h - capY - pad * 0.5 },
      mascotAnchors: [{ x: 0.88, y: 0.99, h: 0.25, align: 'bottom' }, { x: 0.11, y: 0.99, h: 0.19, align: 'bottom' }],
    };
  })(),
  'polaroid-single': (() => {
    const w = 1000, h = 1220, pad = 64;
    const s = w - pad * 2;
    return {
      id: 'polaroid-single', label: 'Polaroid', w, h,
      slots: [{ x: pad, y: pad, w: s, h: s }],
      caption: { x: pad, y: pad + s, w: s, h: h - pad - s - pad * 0.3 },
      mascotAnchors: [{ x: 0.86, y: 0.995, h: 0.27, align: 'bottom' }, { x: 0.12, y: 0.995, h: 0.18, align: 'bottom' }],
    };
  })(),
};

export const LAYOUT_ORDER = ['strip-4', 'strip-3', 'grid-2x2', 'polaroid-single', 'duo-vertical'];

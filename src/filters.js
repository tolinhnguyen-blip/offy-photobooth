// Subtle photo filters done with pixel math (works in every browser, unlike
// ctx.filter which some engines ignore). Sources are same-origin canvases, so
// getImageData never hits a tainted canvas.

export const FILTERS = [
  { id: 'none', label: 'Natural' },
  { id: 'warm', label: 'Warm' },
  { id: 'cool', label: 'Frost' },
  { id: 'rosy', label: 'Rosy' },
  { id: 'fade', label: 'Faded' },
  { id: 'film', label: 'Film' },
  { id: 'mono', label: 'Mono' },
];

const clamp = (v) => (v < 0 ? 0 : v > 255 ? 255 : v);

function lut(fn) { const a = new Uint8ClampedArray(256); for (let i = 0; i < 256; i++) a[i] = clamp(fn(i)); return a; }
const contrast = (k) => (v) => (v - 128) * k + 128;

const SPECS = {
  warm: { r: lut((v) => v * 1.05 + 6), g: lut((v) => v * 1.01 + 2), b: lut((v) => v * 0.93), sat: 1.04 },
  cool: { r: lut((v) => v * 0.95), g: lut((v) => v * 1.0 + 2), b: lut((v) => v * 1.05 + 8), sat: 0.95 },
  rosy: { r: lut((v) => v * 1.04 + 5), g: lut((v) => v * 0.98), b: lut((v) => v * 1.01 + 4), sat: 1.0 },
  fade: { r: lut((v) => 22 + v * 0.88), g: lut((v) => 20 + v * 0.88), b: lut((v) => 26 + v * 0.86), sat: 0.82 },
  film: { r: lut((v) => contrast(1.08)(v) * 1.03 + 4), g: lut(contrast(1.06)), b: lut((v) => contrast(1.05)(v) * 0.95 + 6), sat: 0.92, grain: 9 },
  mono: { mono: true, r: lut(contrast(1.08)), g: lut(contrast(1.08)), b: lut(contrast(1.08)), sat: 0 },
};

const cache = new WeakMap();

export function filtered(src, id) {
  if (!src || id === 'none' || !SPECS[id]) return src;
  let m = cache.get(src);
  if (!m) { m = new Map(); cache.set(src, m); }
  if (m.has(id)) return m.get(id);
  const w = src.width, h = src.height;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(src, 0, 0);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const s = SPECS[id];
  let seed = 1234567;
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i], g = d[i + 1], b = d[i + 2];
    const L = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    if (s.sat !== 1) { r = L + (r - L) * s.sat; g = L + (g - L) * s.sat; b = L + (b - L) * s.sat; }
    r = s.r[clamp(r) | 0]; g = s.g[clamp(g) | 0]; b = s.b[clamp(b) | 0];
    if (s.grain) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      const n = ((seed / 0x7fffffff) - 0.5) * s.grain;
      r += n; g += n; b += n;
    }
    d[i] = r; d[i + 1] = g; d[i + 2] = b;
  }
  ctx.putImageData(img, 0, 0);
  m.set(id, c);
  return c;
}

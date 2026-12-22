// Offy brand tokens. The defaults below were sampled from
// public/assets/brand/offy-logo.png; at runtime extractLogoPalette() re-reads
// the logo pixels so swapping the logo file re-tints the Otty pack.

export const BRAND = {
  name: 'offy',
  product: 'offy photobooth',
  logoUrl: 'assets/brand/offy-logo.png',
};

export const DEFAULT_BRAND_PALETTE = derivePalette('#1F49BF');

export function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
export function rgbToHex([r, g, b]) {
  return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('').toUpperCase();
}
export function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0; const l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  return [h * 360, s, l];
}
export function hslToHex(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360;
  const f = (p, q, t) => {
    if (t < 0) t += 1; if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  let r, g, b;
  if (s === 0) { r = g = b = l; } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    r = f(p, q, h + 1 / 3); g = f(p, q, h); b = f(p, q, h - 1 / 3);
  }
  return rgbToHex([r * 255, g * 255, b * 255]);
}

// Build the full token set from one primary colour.
export function derivePalette(primaryHex) {
  const [h, s, l] = rgbToHsl(hexToRgb(primaryHex));
  return {
    primary: primaryHex.toUpperCase(),
    primaryDark: hslToHex(h, s, Math.max(0.12, l - 0.14)),
    primarySoft: hslToHex(h, Math.min(1, s * 0.75), 0.93),
    secondary: hslToHex(h, s * 0.55, 0.84), // pale periwinkle, as on the brand site
    accent: hslToHex(h + 180 - 8, 0.85, 0.56), // warm amber complement
    ink: hslToHex(h, s * 0.6, 0.16),
    paper: hslToHex(h, 0.4, 0.985),
    pink: '#FFBFC7', // highlight pink from the brand site
    pinkSoft: '#F6D3D8',
    page: '#F7F7F7',
  };
}

export async function extractLogoPalette(url = BRAND.logoUrl) {
  try {
    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i); i.onerror = rej; i.src = url;
    });
    const c = document.createElement('canvas');
    c.width = c.height = 48;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, 48, 48);
    const { data } = ctx.getImageData(0, 0, 48, 48);
    const buckets = new Map();
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 200) continue;
      const rgb = [data[i], data[i + 1], data[i + 2]];
      const [, sat, lig] = rgbToHsl(rgb);
      if (sat < 0.35 || lig > 0.85 || lig < 0.1) continue; // skip white / grey
      const key = rgb.map((v) => v >> 4).join(',');
      const b = buckets.get(key) || { n: 0, r: 0, g: 0, b: 0 };
      b.n++; b.r += rgb[0]; b.g += rgb[1]; b.b += rgb[2];
      buckets.set(key, b);
    }
    const top = [...buckets.values()].sort((a, b) => b.n - a.n)[0];
    if (!top) return DEFAULT_BRAND_PALETTE;
    return derivePalette(rgbToHex([top.r / top.n, top.g / top.n, top.b / top.n]));
  } catch {
    return DEFAULT_BRAND_PALETTE;
  }
}

export function applyBrandToDocument(p) {
  const root = document.documentElement;
  for (const [k, v] of Object.entries(p)) {
    root.style.setProperty(`--b-${k.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase())}`, v);
  }
}

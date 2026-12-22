// Otty mascot pack loader.
//  - Reads assets/otty/manifest.json (served from public/assets/otty/).
//  - Tries .webp first, then .png, per item.
//  - Missing files become a drawn placeholder badge so frames never break.
//  - Local files / folders picked by the user are added instantly (blob URLs,
//    same-origin, so canvas export stays untainted).

const BASE = 'assets/otty/';
const FALLBACK_MANIFEST = {
  items: [
    { id: 'otty-xmas-star', label: 'Otty · star ornament', webp: 'otty-xmas-star.webp', png: 'otty-xmas-star.png', seasons: ['xmas'] },
    { id: 'otty-xmas-gift', label: 'Otty · gift', webp: 'otty-xmas-gift.webp', png: 'otty-xmas-gift.png', seasons: ['xmas'] },
    { id: 'otty-thumbs-up', label: 'Otty · thumbs up', webp: 'otty-thumbs-up.webp', png: 'otty-thumbs-up.png', seasons: ['xmas', 'tet'] },
    { id: 'otty-party', label: 'Otty · party horn', webp: 'otty-party.webp', png: 'otty-party.png', seasons: ['xmas', 'tet'] },
  ],
};

function loadImage(src) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => res(img);
    img.onerror = () => rej(new Error('missing ' + src));
    img.src = src;
  });
}

export function placeholderBadge(label = 'otty', brand) {
  const c = document.createElement('canvas');
  c.width = 360; c.height = 440;
  const ctx = c.getContext('2d');
  const blue = brand?.primary || '#1F49BF';
  ctx.fillStyle = blue;
  ctx.beginPath(); ctx.ellipse(180, 250, 150, 180, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  [[120, 200], [240, 200]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI * 2); ctx.fill(); });
  ctx.beginPath(); ctx.ellipse(180, 255, 34, 24, 0, 0, Math.PI * 2); ctx.fill();
  ctx.font = '700 40px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label.slice(0, 12), 180, 350);
  ctx.font = '500 22px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.globalAlpha = 0.8;
  ctx.fillText('image missing', 180, 385);
  return c;
}

export async function loadOttyPack(brand) {
  let manifest = FALLBACK_MANIFEST;
  let manifestStatus = 'built-in list';
  try {
    const r = await fetch(BASE + 'manifest.json', { cache: 'no-cache' });
    if (r.ok) { manifest = await r.json(); manifestStatus = 'manifest.json'; }
  } catch { /* offline or file:// — use fallback list */ }

  const items = await Promise.all((manifest.items || []).map(async (it) => {
    const candidates = [it.webp, it.png, it.file].filter(Boolean).map((f) => BASE + f);
    for (const src of candidates) {
      try {
        const img = await loadImage(src);
        return { ...it, img, src, source: 'manifest', missing: false };
      } catch { /* try next */ }
    }
    return { ...it, img: placeholderBadge(it.label?.replace('Otty · ', '') || it.id, brand), src: null, source: 'manifest', missing: true };
  }));
  return { items, manifestStatus };
}

const IMAGE_RE = /\.(png|webp|jpe?g|gif|avif|svg)$/i;

export async function loadLocalFiles(fileList) {
  const files = [...fileList].filter((f) => f.type.startsWith('image/') || IMAGE_RE.test(f.name));
  const out = [];
  for (const f of files) {
    const url = URL.createObjectURL(f);
    try {
      const img = await loadImage(url);
      const base = f.name.replace(/\.[^.]+$/, '');
      const seasons = /tet|tết|mai|dao|đào|lunar/i.test(base) ? ['tet'] : /xmas|christmas|santa|noel/i.test(base) ? ['xmas'] : ['xmas', 'tet'];
      out.push({ id: 'local-' + base + '-' + out.length, label: base, img, src: url, seasons, source: 'local', missing: false });
    } catch { URL.revokeObjectURL(url); }
  }
  return out;
}

// Pick which mascots decorate the frame for a season.
export function mascotsForFrame(items, seasonId, choice = 'auto') {
  const usable = items.filter((i) => !i.missing || i.source === 'manifest');
  if (choice !== 'auto') {
    const picked = usable.find((i) => i.id === choice);
    if (picked) return [picked, ...usable.filter((i) => i !== picked && i.seasons?.includes(seasonId))];
  }
  const seasonal = usable.filter((i) => i.seasons?.includes(seasonId) && !i.missing);
  const exclusive = seasonal.filter((i) => i.seasons.length === 1);
  const ordered = [...exclusive, ...seasonal.filter((i) => !exclusive.includes(i))];
  return ordered.length ? ordered : usable;
}

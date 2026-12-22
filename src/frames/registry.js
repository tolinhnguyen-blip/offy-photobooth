// Data-driven frame registry.
//
// A *frame* = layout (geometry) × style (look) × season (palette + motifs).
// Presets are named combinations shown as one-tap cards in the studio.
// To add one, push an entry to PRESETS (or call registerPreset at runtime).
import { LAYOUTS, LAYOUT_ORDER } from './layouts.js';
import { STYLES, STYLE_ORDER } from './styles.js';
import { SEASONS } from '../seasons.js';

export const PRESETS = [
  { id: 'red-gingham', label: 'Red gingham', layout: 'strip-4', style: 'gingham', seasons: ['xmas'] },
  { id: 'lace-dots', label: 'Lace & dots', layout: 'strip-3', style: 'polka', seasons: ['xmas'] },
  { id: 'theater-ticket', label: 'Theater ticket', layout: 'strip-4', style: 'ticket', seasons: ['xmas'] },
  { id: 'mocha-stars', label: 'Mocha stars', layout: 'strip-3', style: 'stars', seasons: ['xmas'] },
  { id: 'candy-cane', label: 'Candy cane', layout: 'grid-2x2', style: 'stripes', seasons: ['xmas'] },
  { id: 'pink-gingham', label: 'Pink gingham', layout: 'strip-4', style: 'gingham', seasons: ['tet'] },
  { id: 'lucky-dots', label: 'Lucky dots', layout: 'strip-3', style: 'polka', seasons: ['tet'] },
  { id: 'lantern-ticket', label: 'Lantern ticket', layout: 'strip-4', style: 'ticket', seasons: ['tet'] },
  { id: 'peach-stars', label: 'Peach stars', layout: 'strip-3', style: 'stars', seasons: ['tet'] },
  { id: 'blossom-stripes', label: 'Blossom stripes', layout: 'grid-2x2', style: 'stripes', seasons: ['tet'] },
  { id: 'otty-strip', label: 'Otty strip', layout: 'strip-4', style: 'otty-mascot', seasons: ['xmas', 'tet'] },
  { id: 'otty-polaroid', label: 'Otty polaroid', layout: 'polaroid-single', style: 'otty-mascot', seasons: ['xmas', 'tet'] },
  { id: 'paper-quiet', label: 'Paper quiet', layout: 'polaroid-single', style: 'minimal', seasons: ['xmas', 'tet'] },
];

export function registerLayout(def) { LAYOUTS[def.id] = def; if (!LAYOUT_ORDER.includes(def.id)) LAYOUT_ORDER.push(def.id); }
export function registerStyle(def) { STYLES[def.id] = def; if (!STYLE_ORDER.includes(def.id)) STYLE_ORDER.push(def.id); }
export function registerPreset(def) { PRESETS.push(def); }

export function listLayouts() { return LAYOUT_ORDER.map((id) => LAYOUTS[id]).filter(Boolean); }
export function listStyles() { return STYLE_ORDER.map((id) => STYLES[id]).filter(Boolean); }
export function presetsFor(seasonId) { return PRESETS.filter((p) => !p.seasons || p.seasons.includes(seasonId)); }

export function resolveFrame({ layout, style, season }, brandPalette) {
  const L = LAYOUTS[layout] || LAYOUTS['strip-4'];
  const S = STYLES[style] || STYLES.gingham;
  const Z = SEASONS[season] || SEASONS.xmas;
  return { layout: L, style: S, season: Z, tokens: S.tokens(Z.palette, brandPalette, Z) };
}

export { LAYOUTS, STYLES };

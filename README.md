# offy photobooth

A seasonal photo booth for the browser: live webcam or photo upload → countdown and flash → a decorated strip you can sticker, filter and save at 2× or 3×.
It runs entirely on the device: no photo is ever uploaded.

Two seasons, one toggle in the header:

| Season | id | Motifs | Palette |
|---|---|---|---|
| Christmas | `xmas` | pine trees, decorated tree, holly, snow, twinkles | evergreen · cream · berry |
| Tết | `tet` | hoa mai vàng, hoa đào hồng, lồng đèn, falling petals | apricot gold · blush · ivory |

## Run it

```bash
npm install
npm run dev        # http://localhost:5173 (the camera needs https or localhost)
npm run build      # static files in dist/, deploy anywhere
npm run check:names
```

## Where to drop Otty images

```
public/assets/otty/
├── manifest.json          ← list every image here
├── otty-xmas-star.webp    ← WebP is tried first…
├── otty-xmas-star.png     ← …then PNG
└── …
```

1. Export the mascot with a **transparent background** (PNG or WebP; ~900 px on the long side is plenty).
2. Copy it into `public/assets/otty/`.
3. Add an entry to `manifest.json`:

```json
{
  "id": "otty-lantern",
  "label": "Otty · lantern",
  "webp": "otty-lantern.webp",
  "png": "otty-lantern.png",
  "seasons": ["tet"],
  "tags": ["frame", "sticker"]
}
```

`seasons` decides where it appears: the Otty frame style uses season-only items first (`["xmas"]` or `["tet"]`), then shared ones.
If a listed file is missing, a blue "image missing" badge is drawn instead and the Otty pack panel flags it, so nothing breaks.

**Testing without editing files:** in the studio, use *Otty pack → Load folder…* or *Load images…* to pick PNG/WebP files from your computer. They're added for the session right away (as stickers and frame mascots). Filenames containing `tet`, `mai`, `dao` or `lunar` are tagged Tết, and filenames containing `xmas`, `christmas`, `santa` or `noel` are tagged Christmas. Any other file shows up in both seasons.

### Brand look

The UI follows the Offy / Officience site: brand blue `#1F49BF` bands, pink highlight `#FFBFC7`, light grey page `#F7F7F7`, white square cards, Lexend headings, Montserrat body, square buttons and star · asterisk · ring shapes. The seasons only add accents (pine green and berry, or mai gold and đào pink). These tokens are the `--b-*` variables at the top of `styles/main.css`.

### Otty palette

The Otty frame style takes its colors from the Offy logo (`public/assets/brand/offy-logo.png`).
At startup `src/brand.js → extractLogoPalette()` samples the logo's dominant saturated color (currently `#1F49BF`) and derives:

| token | use |
|---|---|
| `primary` | title, slot ring |
| `primaryDark` / `ink` | sub-line, dark text |
| `primarySoft` / `paper` | frame background |
| `secondary` | sky-tint particles |
| `accent` | warm amber complement, confetti |

Swap the logo file and the Otty frames re-tint. The same tokens are exposed to CSS as `--b-*`.

## Registering frames

A frame is **layout × style × season**, all plain data.

- **Layouts** (`src/frames/layouts.js`): `strip-3`, `strip-4`, `grid-2x2`, `polaroid-single`, `duo-vertical`. Each one sets the canvas size in 1× units, the photo `slots`, the `caption` box and the `mascotAnchors`.
- **Styles** (`src/frames/styles.js`, print looks in `src/frames/stylesCute.js`): `gingham`, `polka`, `ticket`, `stars`, `stripes`, `otty-mascot`, `pastel`, `cute`, `modern`, `minimal`. Ornaments (wavy ribbon, bows, felt stars, lace, ticket cut-outs, paper labels, disco ball) live in `src/frames/patterns.js`. A style can replace the photo matte with `slotUnder` and the caption with `captionText`. Each style has `tokens(seasonPalette, brandPalette, season)` plus paint hooks `background`, `overSlot`, `caption`.
- **Seasons** (`src/seasons.js`): palette, greeting copy, motifs, particles.
- **Presets** (`src/frames/registry.js → PRESETS`): named one-tap combinations shown in the studio.

Add a preset:

```js
// src/frames/registry.js
{ id: 'otty-duo', label: 'Otty duo', layout: 'duo-vertical', style: 'otty-mascot', seasons: ['tet'] },
```

Add a layout or style at runtime:

```js
import { registerLayout, registerStyle } from './frames/registry.js';

registerLayout({
  id: 'strip-2-wide', label: 'Strip · 2 wide', w: 1200, h: 900,
  slots: [{ x: 40, y: 40, w: 550, h: 600 }, { x: 610, y: 40, w: 550, h: 600 }],
  caption: { x: 40, y: 660, w: 1120, h: 220 },
  mascotAnchors: [{ x: 0.9, y: 0.99, h: 0.3 }],
});
```

Season motifs are vector drawings in `src/frames/motifs.js`, so they stay sharp at 3× and never taint the export canvas.

## How it fits together

```
index.html            three screens: landing → booth → studio
src/main.js           state, UI wiring, booth flow
src/camera.js         getUserMedia, readable errors, capture, uploads (EXIF-aware)
src/render.js         the one renderer for preview, presets and export
src/filters.js        subtle pixel filters (works in Safari too)
src/stickers.js       drag / scale / rotate / delete stickers on the canvas
src/otty.js           manifest loader, webp→png→placeholder fallback, local picker
src/export.js         2×/3× PNG/JPG, clipboard copy, Web Share
src/ambient.js        background snow / petals (off with reduced motion)
src/tree.js           landing hero tree in characters: pine (xmas) or mai/đào (tet); tap to start
```

**CORS-safe export.** Every pixel comes from same-origin files, `blob:` URLs of the user's own picks, webcam frames copied into canvases, or vector drawings. No remote images are drawn, so `toBlob()` can't hit a tainted-canvas error.

## Keyboard

- **Booth:** <kbd>Space</kbd> takes the photo and <kbd>Esc</kbd> stops a run.
- **Studio** (with a sticker selected): the arrows nudge it, <kbd>[</kbd> <kbd>]</kbd> rotate, <kbd>-</kbd> <kbd>+</kbd> resize and <kbd>Del</kbd> removes it.

## Name check

`npm run check:names` greps the source and `dist/` for any name, string or URL carried over from the UX reference. It exits non-zero if it finds one.

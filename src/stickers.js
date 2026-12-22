// Draggable / resizable / rotatable stickers on the preview canvas.
// Drag body = move · bottom-right handle = scale + rotate · red handle = delete
// Keyboard (canvas focused): arrows nudge, [ ] rotate, - + resize, Del removes.
import { stickerSource, stickerBox, handleRadius } from './render.js';

let uid = 0;
export const newStickerId = () => 'sk' + Date.now().toString(36) + (uid++);

export function attachStickerEditor(canvas, api) {
  // api: { frame(), stickers(), update(list), selected(), select(id), sources(), uiScale() }
  let drag = null;

  const toFrame = (e) => {
    const r = canvas.getBoundingClientRect();
    const f = api.frame();
    return { x: ((e.clientX - r.left) / r.width) * f.w, y: ((e.clientY - r.top) / r.height) * f.h };
  };
  const local = (sk, pt) => {
    const dx = pt.x - sk.x, dy = pt.y - sk.y;
    const c = Math.cos(-(sk.rot || 0)), s = Math.sin(-(sk.rot || 0));
    return { x: dx * c - dy * s, y: dx * s + dy * c };
  };
  const box = (sk) => {
    const { otty, palette } = api.sources();
    return stickerBox(sk, stickerSource(sk, otty, palette));
  };

  canvas.addEventListener('pointerdown', (e) => {
    const pt = toFrame(e);
    const list = api.stickers();
    const sel = list.find((s) => s.id === api.selected());
    const hr = handleRadius(api.uiScale()) * 1.6;
    if (sel) {
      const { w, h } = box(sel);
      const l = local(sel, pt);
      if (Math.hypot(l.x - w / 2, l.y + h / 2) < hr) {
        api.update(list.filter((s) => s !== sel)); api.select(null); return;
      }
      if (Math.hypot(l.x - w / 2, l.y - h / 2) < hr) {
        drag = {
          mode: 'transform', id: sel.id,
          a0: Math.atan2(pt.y - sel.y, pt.x - sel.x), rot0: sel.rot || 0,
          d0: Math.hypot(pt.x - sel.x, pt.y - sel.y), w0: sel.w,
        };
        canvas.setPointerCapture(e.pointerId); e.preventDefault(); return;
      }
    }
    for (let i = list.length - 1; i >= 0; i--) {
      const sk = list[i];
      const { w, h } = box(sk);
      const l = local(sk, pt);
      if (Math.abs(l.x) <= w / 2 && Math.abs(l.y) <= h / 2) {
        api.select(sk.id);
        // bring to front
        api.update([...list.slice(0, i), ...list.slice(i + 1), sk]);
        drag = { mode: 'move', id: sk.id, ox: pt.x - sk.x, oy: pt.y - sk.y };
        canvas.setPointerCapture(e.pointerId); e.preventDefault();
        canvas.focus({ preventScroll: true });
        return;
      }
    }
    api.select(null);
  });

  canvas.addEventListener('pointermove', (e) => {
    const pt = toFrame(e);
    const list = api.stickers();
    if (!drag) {
      // cursor hint
      const sel = list.find((s) => s.id === api.selected());
      let cur = 'default';
      if (sel) {
        const { w, h } = box(sel); const l = local(sel, pt); const hr = handleRadius(api.uiScale()) * 1.6;
        if (Math.hypot(l.x - w / 2, l.y - h / 2) < hr) cur = 'nwse-resize';
        else if (Math.hypot(l.x - w / 2, l.y + h / 2) < hr) cur = 'pointer';
      }
      if (cur === 'default' && list.some((sk) => { const { w, h } = box(sk); const l = local(sk, pt); return Math.abs(l.x) <= w / 2 && Math.abs(l.y) <= h / 2; })) cur = 'grab';
      canvas.style.cursor = cur;
      return;
    }
    const f = api.frame();
    const next = list.map((sk) => {
      if (sk.id !== drag.id) return sk;
      if (drag.mode === 'move') {
        return { ...sk, x: Math.max(0, Math.min(f.w, pt.x - drag.ox)), y: Math.max(0, Math.min(f.h, pt.y - drag.oy)) };
      }
      const a = Math.atan2(pt.y - sk.y, pt.x - sk.x);
      const d = Math.hypot(pt.x - sk.x, pt.y - sk.y);
      let rot = drag.rot0 + (a - drag.a0);
      const snap = Math.round(rot / (Math.PI / 12)) * (Math.PI / 12);
      if (Math.abs(rot - snap) < 0.04) rot = snap; // soft snap every 15°
      return { ...sk, rot, w: Math.max(24, Math.min(f.w * 1.5, drag.w0 * (d / drag.d0))) };
    });
    api.update(next, { transient: true });
  });

  const end = (e) => {
    if (drag) { drag = null; api.update(api.stickers()); try { canvas.releasePointerCapture(e.pointerId); } catch {} }
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  canvas.addEventListener('wheel', (e) => {
    const id = api.selected(); if (!id) return;
    e.preventDefault();
    const k = e.deltaY < 0 ? 1.06 : 1 / 1.06;
    api.update(api.stickers().map((s) => (s.id === id ? { ...s, w: Math.max(24, s.w * k) } : s)));
  }, { passive: false });

  canvas.addEventListener('keydown', (e) => {
    const id = api.selected(); if (!id) return;
    const step = e.shiftKey ? 20 : 4;
    const ops = {
      ArrowLeft: (s) => ({ ...s, x: s.x - step }), ArrowRight: (s) => ({ ...s, x: s.x + step }),
      ArrowUp: (s) => ({ ...s, y: s.y - step }), ArrowDown: (s) => ({ ...s, y: s.y + step }),
      '[': (s) => ({ ...s, rot: (s.rot || 0) - 0.087 }), ']': (s) => ({ ...s, rot: (s.rot || 0) + 0.087 }),
      '-': (s) => ({ ...s, w: Math.max(24, s.w / 1.08) }), '=': (s) => ({ ...s, w: s.w * 1.08 }), '+': (s) => ({ ...s, w: s.w * 1.08 }),
    };
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault(); api.update(api.stickers().filter((s) => s.id !== id)); api.select(null); return;
    }
    if (e.key === 'Escape') { api.select(null); return; }
    const op = ops[e.key]; if (!op) return;
    e.preventDefault();
    api.update(api.stickers().map((s) => (s.id === id ? op(s) : s)));
  });
}

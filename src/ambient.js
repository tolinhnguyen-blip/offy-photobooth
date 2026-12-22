// Subtle page-level ambience: falling snow (xmas) or drifting petals (tet).
// Pauses when the tab is hidden; disabled for prefers-reduced-motion.
import { drawPetal } from './frames/motifs.js';

export function startAmbient(canvas, getSeason) {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, flakes = [];
  const resize = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    const n = Math.round(Math.min(60, (W * H) / 26000));
    flakes = Array.from({ length: n }, () => spawn(true));
  };
  const spawn = (anywhere) => ({
    x: Math.random() * W, y: anywhere ? Math.random() * H : -20,
    r: 1.5 + Math.random() * 3, vy: 0.25 + Math.random() * 0.6, sway: Math.random() * 6.28,
    rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.02, hue: Math.random(),
  });
  window.addEventListener('resize', resize);
  resize();
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(50, now - last) / 16.7; last = now;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const season = getSeason();
    for (const f of flakes) {
      f.y += f.vy * dt; f.sway += 0.01 * dt; f.rot += f.vr * dt;
      f.x += Math.sin(f.sway) * 0.3 * dt;
      if (f.y > H + 20) Object.assign(f, spawn(false));
      if (season === 'tet') {
        drawPetal(ctx, f.x, f.y, f.r * 2.6, f.rot, f.hue > 0.4 ? 'rgba(244,154,178,0.55)' : 'rgba(242,190,34,0.5)');
      } else {
        ctx.fillStyle = 'rgba(31,73,191,0.16)';
        ctx.shadowBlur = 0;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
        ctx.shadowBlur = 0;
      }
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

// High-DPI export. Everything drawn comes from same-origin files, blob URLs or
// vector motifs, so toBlob() never throws a tainted-canvas SecurityError.
import { renderComposite } from './render.js';

export async function exportBlob(state, ctx, { scale = 2, format = 'png', quality = 0.92 } = {}) {
  await document.fonts?.ready;
  const canvas = document.createElement('canvas');
  renderComposite(canvas, state, { ...ctx, scale, selectedId: null });
  const type = format === 'jpg' ? 'image/jpeg' : 'image/png';
  return new Promise((res, rej) => {
    try {
      canvas.toBlob((b) => (b ? res(b) : rej(new Error('Export failed'))), type, quality);
    } catch (e) { rej(e); }
  });
}

export function fileName(state, format, scale) {
  const d = new Date();
  const stamp = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
  return `offy-photobooth-${state.season}-${state.layout}-${stamp}@${scale}x.${format}`;
}

// Inside a hosted artifact frame, plain <a download> is blocked; the host's
// downloads capability saves the file instead (null everywhere else).
let hostDownloads;
async function host() {
  if (hostDownloads !== undefined) return hostDownloads;
  if (!window.claude?.use) return null; // plain website: use <a download>
  hostDownloads = await Promise.race([
    window.claude.use('downloads').catch(() => null),
    new Promise((r) => setTimeout(() => r(null), 3000)),
  ]);
  return hostDownloads;
}
setTimeout(() => { host().catch(() => {}); }, 0);

export async function download(blob, name) {
  if (await host()) {
    try { await hostDownloads.save({ filename: name, data: blob }); return 'saved'; }
    catch (e) { if (e?.code === 'declined') return 'declined'; if (e?.code === 'rate_limited') throw new Error('A save is already waiting for your answer.'); }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'saved';
}

export async function copyImage(blobPromise) {
  if (!navigator.clipboard || !window.ClipboardItem) throw new Error('Clipboard images are not supported in this browser.');
  // Passing a promise keeps Safari's user-gesture requirement happy.
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': blobPromise })]);
}

export async function shareImage(blob, name) {
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    await navigator.share({ files: [file], title: 'offy photobooth' });
    return true;
  }
  return false;
}

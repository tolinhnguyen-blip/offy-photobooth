// Webcam helpers: getUserMedia with readable errors, device switching and
// frame capture into a same-origin canvas (mirror baked in when chosen).

let stream = null;

export function cameraSupported() {
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
}

export function explainCameraError(err) {
  const name = err?.name || '';
  if (!window.isSecureContext) return 'The camera needs a secure page (https or localhost). You can still upload photos.';
  if (!cameraSupported()) return 'This browser cannot open a camera here. Upload photos instead.';
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
      return 'Camera access was not allowed here. Allow it when asked (the page may reload once), then tap Retry — or upload photos.';
    case 'NotFoundError':
    case 'OverconstrainedError':
      return 'No camera turned up on this device. Upload photos instead.';
    case 'NotReadableError':
    case 'AbortError':
      return 'The camera is busy in another app or tab. Close it and retry.';
    default:
      return 'The camera could not start (' + (name || 'unknown error') + '). Retry or upload photos.';
  }
}

export async function startCamera(video, deviceId) {
  stopCamera();
  if (!cameraSupported()) throw Object.assign(new Error('unsupported'), { name: 'NotSupportedError' });
  const video_ = deviceId
    ? { deviceId: { exact: deviceId }, width: { ideal: 1920 }, height: { ideal: 1080 } }
    : { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1080 } };
  stream = await navigator.mediaDevices.getUserMedia({ video: video_, audio: false });
  video.srcObject = stream;
  video.muted = true;
  video.playsInline = true;
  await video.play().catch(() => {});
  await new Promise((r) => (video.readyState >= 2 ? r() : video.addEventListener('loadeddata', r, { once: true })));
  return stream;
}

export function stopCamera() {
  if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
}

export async function listCameras() {
  try {
    const all = await navigator.mediaDevices.enumerateDevices();
    return all.filter((d) => d.kind === 'videoinput');
  } catch { return []; }
}

// Capture the area of the video matching `aspect` (w/h), like the framing guide.
export function captureFrame(video, { mirror = true, aspect = 4 / 3, maxSide = 1600 } = {}) {
  const vw = video.videoWidth, vh = video.videoHeight;
  let cw = vw, ch = vw / aspect;
  if (ch > vh) { ch = vh; cw = vh * aspect; }
  const k = Math.min(1, maxSide / Math.max(cw, ch));
  const c = document.createElement('canvas');
  c.width = Math.round(cw * k); c.height = Math.round(ch * k);
  const ctx = c.getContext('2d');
  if (mirror) { ctx.translate(c.width, 0); ctx.scale(-1, 1); }
  ctx.drawImage(video, (vw - cw) / 2, (vh - ch) / 2, cw, ch, 0, 0, c.width, c.height);
  return c;
}

// Uploaded files → same-origin canvases (EXIF orientation honoured).
export async function filesToCanvases(files, maxSide = 1800) {
  const out = [];
  for (const f of [...files]) {
    if (!f.type.startsWith('image/')) continue;
    try {
      let bmp;
      try { bmp = await createImageBitmap(f, { imageOrientation: 'from-image' }); }
      catch { bmp = await createImageBitmap(f); }
      const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas');
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      bmp.close?.();
      out.push(c);
    } catch { /* skip unreadable file */ }
  }
  return out;
}

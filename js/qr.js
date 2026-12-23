// QR codes: draw one, or read one with the camera (the built-in reader when the device has one, otherwise jsQR).
import { toast } from './ui.js';
import qrcode from './vendor/qrcode.mjs';

export function qrSvg(text, alt = 'QR code') {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true, alt });
}

// Resolves with the text of the code, or null when they stop, leave the page, or none is found within a minute.
export async function scanQR(video, btn) {
  if (!navigator.mediaDevices?.getUserMedia) { toast('The camera is not available here. Paste the code’s text instead.', 'err'); return null; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); }
  catch { toast('Camera permission was not given. Paste the code’s text instead.', 'err'); return null; }
  video.srcObject = stream;
  video.classList.remove('hidden');
  await video.play().catch(() => {});
  btn.disabled = true;
  const detector = 'BarcodeDetector' in window ? new window.BarcodeDetector({ formats: ['qr_code'] }) : null;
  if (!detector && !window.jsQR) await new Promise((res) => { const s = document.createElement('script'); s.src = 'js/vendor/jsQR.js'; s.onload = res; s.onerror = res; document.head.append(s); });
  const canvas = document.createElement('canvas');
  const g = canvas.getContext('2d', { willReadFrequently: true });
  const stop = () => { stream.getTracks().forEach(t => t.stop()); video.classList.add('hidden'); btn.disabled = false; };
  const started = Date.now();
  return new Promise((resolve) => {
    const tick = async () => {
      if (!video.isConnected) { stop(); resolve(null); return; }   // they left this screen: turn the camera off
      if (Date.now() - started > 60000) { stop(); toast('No code was found.', 'err'); resolve(null); return; }
      if (video.readyState >= 2) {
        try {
          if (detector) {
            const codes = await detector.detect(video);
            if (codes[0]?.rawValue) { stop(); resolve(codes[0].rawValue); return; }
          } else if (window.jsQR) {
            canvas.width = video.videoWidth; canvas.height = video.videoHeight;
            g.drawImage(video, 0, 0);
            const img = g.getImageData(0, 0, canvas.width, canvas.height);
            const code = window.jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
            if (code?.data) { stop(); resolve(code.data); return; }
          }
        } catch { /* keep trying */ }
      }
      setTimeout(tick, 220);
    };
    tick();
  });
}

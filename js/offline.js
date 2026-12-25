// The web app without the internet (iPhones, and browsers on other devices). See sw.js. Inside the Android, iPhone and Windows
// apps every file is there already.
import { S, APPLE } from './state.js';

const possible = () => !S.native && location.protocol === 'https:' && 'serviceWorker' in navigator && 'caches' in window;
let list = null;
// Of the songs, iPhones use the softer copies and everything else the normal ones (see music.js).
const mine = ([p]) => !p.startsWith('media/music/') || !p.endsWith('.mp3') || p.endsWith('-soft.mp3') === APPLE;
const files = async () => (list ||= await fetch('offline.json').then((r) => (r.ok ? r.json() : null)).then((f) => f && { ...f, files: f.files.filter(mine) }).catch(() => null));
const box = async () => { const names = (await caches.keys()).filter((n) => n.startsWith('sb-texts-')), now = (await files())?.cache; return names.includes(now) ? now : now || ''; };

export function startOffline() {
  if (!possible()) return;
  let reload = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reload) { reload = false; location.reload(); } });
  const opened = Date.now();
  navigator.serviceWorker.register('sw.js').then((reg) => {
    const use = () => { if (reg.waiting && navigator.serviceWorker.controller) { reload = true; reg.waiting.postMessage('use-now'); } };
    // A new version that is ready when the app opens is used at once. One that arrives later waits for the next time.
    if (reg.waiting && Date.now() - opened < 4000) use();
    setInterval(() => reg.update().catch(() => {}), 6 * 3600e3);
  }).catch(() => {});
  navigator.storage?.persist?.().catch(() => {});
}

// Everything on this phone: { all, kept, size } in files and bytes, or null where this does not apply.
export async function kept() {
  if (!possible()) return null;
  const f = await files(); if (!f) return null;
  const have = new Set((await (await caches.open(await box())).keys()).map((r) => decodeURI(new URL(r.url).pathname))), at = new URL('./', location.href).pathname;
  const missing = f.files.filter(([p]) => !have.has(decodeURI(at) + p));
  return { all: f.files.length, kept: f.files.length - missing.length, size: missing.reduce((n, [, s]) => n + s, 0), missing: missing.map(([p]) => p) };
}
export async function keepAll(progress, signal) {
  const k = await kept(); if (!k) throw new Error('This browser cannot keep the whole Bible without the internet.');
  const store = await caches.open(await box()); let done = 0, failed = 0; const todo = [...k.missing];
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (todo.length && !signal?.aborted) {
      const p = todo.shift();
      try { const r = await fetch(p, { signal }); if (!r.ok) throw new Error(String(r.status)); const url = new URL(p, location.href).href; if (!(await store.match(url))) await store.put(url, r); else await r.body?.cancel(); }
      catch (e) { if (e.name === 'QuotaExceededError') throw new Error('There is not enough free space on this device.'); failed++; if (failed > 12) throw new Error('The internet connection stopped. What came through is kept; try again later.'); }
      progress?.(++done / k.missing.length);
    }
  }));
  if (failed) throw new Error('A few parts did not come through. Try again to finish.');
}

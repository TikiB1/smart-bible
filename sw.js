// Keeps the web app on the phone, so it opens without the internet. scripts/build-web.mjs fills in the two lines below when it
// prepares the app for its public address. The Android, iPhone and Windows apps have every file inside and do not use this.
const VERSION = '1.1.3-f381a70648bf', TEXTS_VERSION = '0d4acdea5cc9';
const CORE = ["css/app.css","css/get.css","css/steps.css","data/kjv/1CH.json","data/kjv/1CO.json","data/kjv/1JN.json","data/kjv/1KI.json","data/kjv/1PE.json","data/kjv/1SA.json","data/kjv/1TH.json","data/kjv/1TI.json","data/kjv/2CH.json","data/kjv/2CO.json","data/kjv/2JN.json","data/kjv/2KI.json","data/kjv/2PE.json","data/kjv/2SA.json","data/kjv/2TH.json","data/kjv/2TI.json","data/kjv/3JN.json","data/kjv/ACT.json","data/kjv/AMO.json","data/kjv/COL.json","data/kjv/DAN.json","data/kjv/DEU.json","data/kjv/ECC.json","data/kjv/EPH.json","data/kjv/EST.json","data/kjv/EXO.json","data/kjv/EZK.json","data/kjv/EZR.json","data/kjv/GAL.json","data/kjv/GEN.json","data/kjv/HAB.json","data/kjv/HAG.json","data/kjv/HEB.json","data/kjv/HOS.json","data/kjv/ISA.json","data/kjv/JAS.json","data/kjv/JDG.json","data/kjv/JER.json","data/kjv/JHN.json","data/kjv/JOB.json","data/kjv/JOL.json","data/kjv/JON.json","data/kjv/JOS.json","data/kjv/JUD.json","data/kjv/LAM.json","data/kjv/LEV.json","data/kjv/LUK.json","data/kjv/MAL.json","data/kjv/MAT.json","data/kjv/MIC.json","data/kjv/MRK.json","data/kjv/NAM.json","data/kjv/NEH.json","data/kjv/NUM.json","data/kjv/OBA.json","data/kjv/PHM.json","data/kjv/PHP.json","data/kjv/PRO.json","data/kjv/PSA.json","data/kjv/REV.json","data/kjv/ROM.json","data/kjv/RUT.json","data/kjv/SNG.json","data/kjv/TIT.json","data/kjv/ZEC.json","data/kjv/ZEP.json","data/manifest.json","favicon.ico","fonts/barlow-semi-condensed-latin-400-normal.woff2","fonts/barlow-semi-condensed-latin-500-normal.woff2","fonts/barlow-semi-condensed-latin-600-normal.woff2","fonts/barlow-semi-condensed-latin-700-normal.woff2","fonts/crimson-pro-latin-400-italic.woff2","fonts/crimson-pro-latin-400-normal.woff2","fonts/crimson-pro-latin-600-italic.woff2","fonts/crimson-pro-latin-600-normal.woff2","fonts/great-vibes-latin-400-normal.woff2","img/apple-touch-icon.png","img/favicon.png","img/icon-192.png","img/icon-512.png","img/icon-maskable-512.png","img/logo.webp","index.html","js/aitasks.js","js/aiui.js","js/answers.js","js/api.js","js/app.js","js/art.js","js/bibledata.js","js/biblesearch.js","js/books.js","js/churches.js","js/commands.js","js/dash.js","js/designer.js","js/devotions.js","js/ear.js","js/facts.js","js/famous.js","js/gamedata.js","js/google.js","js/guides.js","js/handout.js","js/home.js","js/install.js","js/layout.js","js/lessons.js","js/mini.js","js/music.js","js/native.js","js/news.js","js/nowplaying.js","js/offline.js","js/paper.js","js/people.js","js/places.js","js/plans.js","js/player.js","js/print.js","js/qr.js","js/refparser.js","js/scholar.js","js/scholarkit.js","js/site.js","js/soundout.js","js/speech.js","js/state.js","js/store.js","js/stories.js","js/talker.js","js/teacher.js","js/templates.js","js/theater.js","js/themes.js","js/times.js","js/tts.js","js/ui.js","js/vendor/claude.js","js/vendor/jsQR.js","js/vendor/qrcode.mjs","js/versecounts.js","js/views/audio.js","js/views/bible.js","js/views/church.js","js/views/events.js","js/views/first.js","js/views/games.js","js/views/grow.js","js/views/journal.js","js/views/library.js","js/views/live.js","js/views/meditation.js","js/views/pickers.js","js/views/prayer.js","js/views/search.js","js/views/sermon.js","js/views/serve.js","js/views/settings.js","js/views/share.js","js/views/study.js","js/views/visual.js","js/views/youth.js","js/welcome.js","js/words.js","manifest.webmanifest"];

const SHELL = `sb-shell-${VERSION}`, TEXTS = `sb-texts-${TEXTS_VERSION}`;
const core = new Set(CORE.map((p) => new URL(p, self.registration.scope).href));
const plain = (url) => { const u = new URL(url); u.hash = ''; u.search = ''; return u.href; };

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const box = await caches.open(SHELL), list = [...core];
    // A few at a time: a phone on a weak connection finishes this way, and files that came through are not asked for again.
    for (let i = 0; i < list.length; i += 8) {
      await Promise.all(list.slice(i, i + 8).map(async (url) => {
        if (await box.match(url)) return;
        const r = await fetch(`${url}?v=${VERSION}`, { cache: 'reload' });       // its own address for each version: no web host hands out an old copy
        if (!r.ok) throw new Error(`${url} ${r.status}`);
        await box.put(url, r);
      }));
    }
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const name of await caches.keys()) if (/^sb-/.test(name) && name !== SHELL && name !== TEXTS) await caches.delete(name);
    await self.clients.claim();
  })());
});
self.addEventListener('message', (e) => { if (e.data === 'use-now') self.skipWaiting(); });

// iPhones play sound only when they can ask for a part of the file.
async function part(request, response) {
  const m = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') || '');
  if (!m || response.status !== 200) return response;
  const data = await response.blob(), size = data.size;
  const from = m[1] ? +m[1] : Math.max(0, size - +m[2]), to = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
  if (from > to || from >= size) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
  return new Response(data.slice(from, to + 1), { status: 206, headers: { 'Content-Type': response.headers.get('Content-Type') || '', 'Content-Range': `bytes ${from}-${to}/${size}`, 'Content-Length': String(to - from + 1), 'Accept-Ranges': 'bytes' } });
}

async function answer(request) {
  const url = plain(request.url);
  if (request.mode === 'navigate') {
    // The page of this version, so it always fits the files beside it. A new version is fetched in the background.
    const page = await caches.match(core.has(url) ? url : new URL('index.html', self.registration.scope).href, { cacheName: SHELL });
    return page || fetch(request);
  }
  if (core.has(url)) { const r = await caches.match(url, { cacheName: SHELL }); if (r) return part(request, r); }
  const kept = await caches.match(url, { cacheName: TEXTS });
  if (kept) return part(request, kept);
  const r = await fetch(url, { credentials: 'same-origin' });
  if (!r.ok || r.status !== 200) return r;
  try { await (await caches.open(TEXTS)).put(url, r.clone()); } catch { /* the phone is full: it still works with the internet */ }
  return part(request, r);
}
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.href.startsWith(self.registration.scope)) return;
  if (/\/(?:sw\.js|get\.html|version\.json|api\/)|\.(?:apk|exe)$/.test(url.pathname)) return;       // always from the internet
  if (e.request.mode !== 'navigate' && !core.has(plain(url.href)) && !/\/(?:data|media|img|fonts|js|css)\//.test(url.pathname)) return;
  e.respondWith(answer(e.request));
});

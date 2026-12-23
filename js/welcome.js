// The animated intro (golden light and logo reveal) and her welcome prayer with moving lips and captions.
import { S, setPref, emit, APPLE } from './state.js';
import { esc } from './ui.js';
import { syncToAudio, showAll } from './talker.js';
import * as music from './music.js';
const LOGO = new URL('img/logo.webp', document.baseURI).href; // full address: url() inside a CSS variable resolves against the stylesheet

let meta = null;
let playing = null;
// One player for the prayer. An iPhone plays sound only in a player that was touched by a tap, so the tap that opens the
// app wakes this one, and the prayer can begin a moment later.
const voice = new Audio();
let awake = !APPLE;
const wake = () => { if (!awake) { awake = true; voice.load(); } };
const chosen = (m) => m.versions[S.prefs.introVoice] || m.versions.henrietta;
function ready(m) {
  const url = new URL(chosen(m).file, document.baseURI).href;
  if (voice.src !== url) voice.src = url;
}

async function loadMeta() {
  if (!meta) meta = await fetch('media/welcome-prayer.json', { cache: 'no-cache' }).then(r => r.json());
  return meta;
}

// The recordings of the opening prayer that this copy of the app carries.
export const prayerVoices = async () => Object.keys((await loadMeta()).versions);

function captionBox() {
  let el = document.querySelector('.caption-line');
  if (!el) {
    el = document.createElement('div');
    el.className = 'caption-line';
    el.setAttribute('aria-live', 'off');
    const slot = document.querySelector('.caption-slot') || document.getElementById('stage') || document.body;
    slot.append(el);
  }
  return el;
}

// Play the welcome prayer with the talking face. Resolves when it ends or is stopped.
export async function playWelcome() {
  if (playing) { stopWelcome(); return; }
  wake();
  const mine = playing = { audio: voice, end() { if (playing === mine) playing = null; } };
  let m; try { m = await loadMeta(); } catch { mine.end(); return; }
  if (playing !== mine) return;                       // stopped before it began
  const v = chosen(m), audio = voice, listening = new AbortController();
  ready(m);
  if (audio.currentTime) audio.currentTime = 0;
  const release = music.hold('welcome');
  const stopLips = syncToAudio(audio, v.lips, m.fps || 30);
  const cap = captionBox();
  let raf = 0, lastPhrase = -1;
  const paint = () => {
    const t = audio.currentTime;
    const idx = v.phrases.findIndex(p => t >= p.t0 - 0.15 && t <= p.t1 + 0.6);
    if (idx !== lastPhrase) {
      lastPhrase = idx;
      cap.innerHTML = idx < 0 ? '' : v.phrases[idx].words.map(([w], k) => `<span class="w" data-k="${k}">${esc(w)}</span>`).join(' ');
      cap.style.visibility = idx < 0 ? 'hidden' : 'visible';
    }
    if (idx >= 0) {
      v.phrases[idx].words.forEach(([, a, b], k) => {
        const s = cap.children[k];
        if (!s) return;
        s.classList.toggle('on', t >= a && t <= b + 0.05);
        s.classList.toggle('done', t > b + 0.05);
      });
    }
    raf = requestAnimationFrame(paint);
  };
  return new Promise((resolve) => {
    const end = () => {
      if (playing !== mine) return;
      listening.abort();
      cancelAnimationFrame(raf); stopLips(); release(); cap.remove(); playing = null; showAll('R');
      emit('welcome', false);
      resolve();
    };
    mine.end = end;
    audio.addEventListener('ended', end, { signal: listening.signal });
    audio.addEventListener('error', end, { signal: listening.signal });
    emit('welcome', true);
    audio.play().then(() => { raf = requestAnimationFrame(paint); }).catch(end);
  });
}

export function stopWelcome() {
  if (!playing) return;
  playing.audio.pause();
  playing.end();
}
export const welcomePlaying = () => !!playing;

// Intro overlay: rays of golden light, the logo revealed with a gleam, then "Tap to enter".
// With the welcome prayer on, entering plays it over the home screen; music starts afterwards.
export function runIntro({ withPrayer }) {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'intro';
    el.innerHTML = `<div class="rays"></div><div class="glow"></div><div class="logo" style="background-image:url(${LOGO});--logo:url(${LOGO})" role="img" aria-label="Dr. Brinson's Smart Bible"></div>
      <div class="tap hidden">Tap anywhere to enter</div>
      <button type="button" class="btn ghost sm skip">Skip</button>`;
    document.body.append(el);
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('lit')));
    if (withPrayer) loadMeta().then(ready).catch(() => {});           // on its way while the logo shines
    let done = false;
    const finish = (play) => {
      if (done) return; done = true;
      el.classList.add('out');
      setTimeout(() => el.remove(), 900);
      if (play) wake();
      music.unlock(false);
      setPref('introSeen', true);
      if (play) {
        setTimeout(() => playWelcome().then(() => { music.unlock(true); }), 650);
      } else music.unlock(true);
      resolve();
    };
    const tapReady = setTimeout(() => { el.querySelector('.tap').classList.remove('hidden'); }, 2300);
    el.addEventListener('click', (e) => {
      if (e.target.closest('.skip')) { clearTimeout(tapReady); finish(false); return; }
      if (Date.now() - start < 700) return;
      clearTimeout(tapReady);
      finish(withPrayer);
    });
    const start = Date.now();
    // Without the prayer there is nothing to wait for: continue on our own.
    if (!withPrayer) setTimeout(() => finish(false), 3200);
  });
}

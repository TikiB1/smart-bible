// Tells the phone, browser or computer what is playing, so the buttons on Bluetooth headphones, speakers, keyboards,
// the car and the lock screen work. The Bible reading comes first; the music has the buttons when nothing is being read.
import { S, emit, APPLE } from './state.js';

let bible = null, music = null;      // { playing, title, text, background, press(action) }
let musicToo = false;                // the last pause also silenced the music, so play brings both back
let last = '';

export function setNowPlaying(who, info) {
  if (who === 'bible') bible = info; else music = info;
  sync();
}

// play, pause, toggle, stop, next, previous, forward, back, or unplugged (the headphones were disconnected)
export function press(action) {
  const sounding = !!(bible?.playing || music?.playing);
  if (action === 'toggle') action = sounding ? 'pause' : 'play';
  if (action === 'pause' || action === 'stop' || action === 'unplugged') {
    if (action === 'unplugged' && sounding) emit('toast', { msg: 'Headphones disconnected, so the sound is paused.', ms: 5000 });
    if (sounding) musicToo = !!music?.playing;
    if (bible?.playing) bible.press('pause');
    if (music?.playing) music.press('pause');
    if (action === 'stop') bible?.press('stop');
  } else if (action === 'play') {
    if (bible) bible.press('play');
    if (musicToo || !bible) music?.press('play');
    musicToo = false;
  } else (bible?.playing || !music?.playing ? bible || music : music)?.press(action);
}

function sync() {
  const show = bible?.playing ? bible : music?.playing ? music : bible || music;
  const playing = !!(bible?.playing || music?.playing);
  const info = show ? { active: true, playing, background: !!bible || !!music?.background, title: show.title, text: show.text } : { active: false };
  const key = JSON.stringify(info);
  if (key === last) return;
  last = key;
  if (S.native?.mediaSession) S.native.mediaSession(info).catch(() => {});
  else browserControls(info);
}

const BUTTONS = { play: 'play', pause: 'pause', stop: 'stop', nexttrack: 'next', previoustrack: 'previous', seekforward: 'forward', seekbackward: 'back' };
function browserControls(info) {
  const ms = navigator.mediaSession;
  if (!ms || !window.MediaMetadata) return;
  ms.metadata = info.active ? new MediaMetadata({ title: info.title, artist: info.text, album: "Dr. Brinson's Smart Bible", artwork: [192, 512].map(n => ({ src: new URL(`img/icon-${n}.png`, document.baseURI).href, sizes: `${n}x${n}`, type: 'image/png' })) }) : null;
  ms.playbackState = !info.active ? 'none' : info.playing ? 'playing' : 'paused';
  for (const [name, action] of Object.entries(BUTTONS)) {
    try { ms.setActionHandler(name, info.active ? () => press(action) : null); } catch { /* this browser does not have that button */ }
  }
  quietTrack(!!bible?.playing && !music?.playing);
}

// Browsers give the buttons only to pages that play audio, and a reading voice does not count. So a silent track plays under it.
let quiet = null;
function quietPlayer() {
  if (!quiet) {
    const rate = 8000, n = rate * 10, b = new Uint8Array(44 + n).fill(128), d = new DataView(b.buffer);
    const text = (at, s) => [...s].forEach((c, i) => { b[at + i] = c.charCodeAt(0); });
    text(0, 'RIFF'); d.setUint32(4, 36 + n, true); text(8, 'WAVEfmt ');
    d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, rate, true); d.setUint32(28, rate, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true);
    text(36, 'data'); d.setUint32(40, n, true);
    quiet = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' })));
    quiet.loop = true;
  }
  return quiet;
}
function quietTrack(on) {
  if (on) quietPlayer().play().catch(() => { /* the browser wants a tap first; reading works without it */ });
  else quiet?.pause();
}
// An iPhone plays only what a tap has touched.
if (APPLE) window.addEventListener('click', () => { if (!S.native) quietPlayer().load(); }, { once: true, capture: true });

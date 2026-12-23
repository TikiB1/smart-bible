// App-wide state, device preferences and a tiny event bus.
const PREF_KEY = 'sb.prefs';
const DEFAULT_PREFS = {
  tr: 'kjv', order: '1611', textSize: 20, readerFont: 'serif', lineHeight: 1.7, redLetters: true,
  ttsRate: 1, ttsPitch: 1, ttsVoice: '', ttsFollow: true, ttsContinue: true,
  music: true, musicVolume: 0.32, musicTrack: 'all', musicShuffle: false, musicBackground: false,
  musicAutoOff: true, musicServiceTimes: true, musicListen: false, musicResumeAfter: false,
  handsFree: false, voiceReplies: true, vibrate: true, captionSize: 34, captionLight: false,
  liveAuto: true, liveRead: false, serviceTimes: null,
  introSeen: false, introMode: 'first', introVoice: 'henrietta', reduceMotion: false, theme: 'royal',
};

function loadPrefs() {
  try { return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem(PREF_KEY) || '{}') }; } catch { return { ...DEFAULT_PREFS }; }
}

export const S = {
  user: null,                              // who is using the app (store.js): always somebody, signed in or not
  platform: 'web',
  native: null,
  prefs: loadPrefs(),
  route: { name: '', params: {}, query: new URLSearchParams() },
  daily: null,
  church: null,
  bus: new EventTarget(),
};

export function emit(type, detail) { S.bus.dispatchEvent(new CustomEvent(type, { detail })); }
export function on(type, fn) {
  const h = (e) => fn(e.detail);
  S.bus.addEventListener(type, h);
  return () => S.bus.removeEventListener(type, h);
}

export function setPref(key, value) {
  S.prefs[key] = value;
  try { localStorage.setItem(PREF_KEY, JSON.stringify(S.prefs)); } catch { /* storage full or blocked */ }
  emit('pref', { key, value });
}

// True while the app is out of sight. The phone app reports it itself, because it keeps the page running
// to read the Bible with the screen off.
let away = null;
export const appHidden = () => away ?? document.hidden;
// An iPhone or iPad. In its browser, sound and speech wait for a tap, and only the buttons on its side change the loudness.
export const APPLE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// The Android and iPhone apps, not the web version or the computer program. They carry one large background picture.
export const phoneApp = () => !!S.native && S.native.kind !== 'desktop';
export function setAway(v) { away = v; emit('away', v); }
document.addEventListener('visibilitychange', () => { if (away === null) emit('away', document.hidden); });

// Small local store for things that belong to this device (last read spot, drafts).
export const local = {
  get(key, dflt = null) { try { const v = localStorage.getItem('sb.' + key); return v == null ? dflt : JSON.parse(v); } catch { return dflt; } },
  set(key, value) { try { localStorage.setItem('sb.' + key, JSON.stringify(value)); } catch { /* ignore */ } },
  del(key) { localStorage.removeItem('sb.' + key); },
};

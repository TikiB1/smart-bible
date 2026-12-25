// Background gospel music (uplifting church choir songs, see assets/music-src/choir-songs.json) with automatic quiet time:
// it fades out while Live Church listens to the preacher, during the church's service times, when the microphone
// hears service-opening words ("let us pray", "open your Bibles to..."), while the app reads aloud, and on request.
import { S, emit, on, setPref, appHidden } from './state.js';
import { findRefs } from './refparser.js';
import { setNowPlaying } from './nowplaying.js';

const audio = new Audio();
audio.preload = 'none';
// On an iPhone a web page cannot change the loudness: it always reads back as full. Softer copies of the songs play there,
// and the music rests while the app reads aloud.
audio.volume = 0.5;
export const loudnessFixed = audio.volume !== 0.5;
const fileOf = (t) => (loudnessFixed && t.soft) || t.file;
let tracks = [];
let index = 0;
let unlocked = false;            // a user gesture has happened, so playback is allowed
let wantPlay = false;            // should be playing if nothing stops it
let ducked = false;
let rampTimer = null;
let quietUntil = 0;              // automatic quiet time (church in session)
let quietReason = '';
let manualOverride = 0;          // user pressed play during quiet time: honour it until this time
let hiddenPaused = false;
let heard = false;               // it has played since the app opened
let ours = false;                // this pause was asked for by the app itself
let interrupted = false;         // a call or another app took the sound: do not take it back until it is returned or the user presses play
let startedAt = 0;               // when a song last began to sound
const blockers = new Set();      // things that need silence right now (intro, story theater, audio Bible)

const base = () => Math.max(0, Math.min(1, S.prefs.musicVolume ?? 0.32));
const target = () => (ducked ? base() * 0.14 : base());          // the choir sings words, so it is only a whisper under the reading voice

function hush() { if (!audio.paused) { ours = true; audio.pause(); } }

function rampTo(v, ms = 900, then) {
  clearInterval(rampTimer);
  const from = audio.volume, start = performance.now();
  if (ms <= 0) { audio.volume = v; then?.(); return; }
  rampTimer = setInterval(() => {
    const k = Math.min(1, (performance.now() - start) / ms);
    audio.volume = Math.max(0, Math.min(1, from + (v - from) * (k * k * (3 - 2 * k))));
    if (k >= 1) { clearInterval(rampTimer); then?.(); }
  }, 30);
}

function order() {
  const sel = S.prefs.musicTrack || 'all';
  const one = tracks.filter(t => t.id === sel);
  return one.length ? one : tracks;                  // also when the chosen song is no longer in the app
}

function load(i) {
  const list = order();
  if (!list.length) return false;
  index = ((i % list.length) + list.length) % list.length;
  const t = list[index];
  if (!audio.src.endsWith(fileOf(t))) { audio.src = fileOf(t); }
  return true;
}

function blockedReason() {
  if (blockers.has('ear') || blockers.has('live')) return 'Live Church is open';
  if (blockers.size) return 'Something else is playing';
  if (Date.now() < quietUntil && Date.now() > manualOverride) return quietReason || 'Church is in session';
  if (appHidden() && !S.prefs.musicBackground) return 'The app is in the background';
  return '';
}

async function apply() {
  const reason = blockedReason();
  const should = S.prefs.music && wantPlay && unlocked && !reason && tracks.length && !interrupted;
  if (should) {
    if (!audio.src) load(index);
    if (audio.paused) {
      audio.volume = 0;
      try { await audio.play(); } catch { waitForGesture(); return status(); }
    }
    rampTo(target(), 1600);
  } else if (!audio.paused) {
    rampTo(0, loudnessFixed ? 0 : 1200, () => { if (!(S.prefs.music && wantPlay && unlocked && !blockedReason())) hush(); });
  }
  status();
}

function status() {
  if (!audio.paused) heard = true;
  const t = order()[index], church = blockers.has('ear') || Date.now() < quietUntil;
  const show = t && S.prefs.music && (!audio.paused || (heard && !church));
  setNowPlaying('music', show ? { playing: !audio.paused, background: !!S.prefs.musicBackground, title: t.title, text: 'Gospel music', press: button } : null);
  emit('music', state());
}

// The buttons on headphones, a speaker, the car or the lock screen
function button(action) {
  if (action === 'play') play();
  else if (action === 'pause') { wantPlay = false; clearInterval(rampTimer); hush(); status(); }
  else if (action === 'next') next();
  else if (action === 'previous') { if (audio.currentTime > 4 || order().length < 2) audio.currentTime = 0; else skip(-1); }
}

export function state() {
  const t = order()[index];
  return { enabled: !!S.prefs.music, playing: !audio.paused && audio.volume > 0.01, interrupted, want: wantPlay, track: t || null, tracks, volume: base(), quiet: Date.now() < quietUntil, quietReason, quietUntil, blocked: blockedReason() };
}

function waitForGesture() {
  if (waitForGesture.on) return;
  waitForGesture.on = true;
  const go = () => { waitForGesture.on = false; unlocked = true; for (const e of taps) window.removeEventListener(e, go, true); apply(); };
  const taps = loudnessFixed ? ['touchend', 'click', 'keydown'] : ['pointerdown', 'keydown'];       // an iPhone counts a tap only once the finger is lifted
  for (const e of taps) window.addEventListener(e, go, true);
}

audio.addEventListener('ended', () => { const list = order(); if (S.prefs.musicShuffle && list.length > 1) { let n; do { n = Math.floor(Math.random() * list.length); } while (n === index); load(n); } else load(index + 1); apply(); });
audio.addEventListener('error', () => { if (tracks.length > 1) { load(index + 1); setTimeout(apply, 1500); } });
audio.addEventListener('play', () => { ours = false; interrupted = false; startedAt = Date.now(); status(); });
audio.addEventListener('pause', () => { if (!ours && !audio.ended) { interrupted = true; clearInterval(rampTimer); } ours = false; status(); });
// A song that has just begun takes the sound from the reading voice for a moment. Nothing else has interrupted it then.
export const justStarted = () => !audio.paused && Date.now() - startedAt < 2500;

// ---------- public controls ----------
export async function init() {
  try {
    const r = await fetch('media/music/tracks.json', { cache: 'no-cache' });
    tracks = (await r.json()).tracks || [];
  } catch { tracks = []; }
  load(0);
  on('speaking', (v) => duck(!!v));
  on('pref', ({ key }) => {
    if (key === 'musicVolume') rampTo(target(), 200);
    if (key === 'musicTrack') { load(0); if (!audio.paused) { hush(); const t = order()[0]; audio.src = t ? fileOf(t) : ''; } apply(); }
    if (key === 'music') interrupted = false;
    if (key === 'music' || key === 'musicBackground' || key === 'musicServiceTimes') { checkServiceTimes(); apply(); }
  });
  on('away', (gone) => { if (gone && !S.prefs.musicBackground && !audio.paused) { hiddenPaused = true; clearInterval(rampTimer); hush(); } else if (!gone && hiddenPaused) { hiddenPaused = false; apply(); } });
  setInterval(() => { checkServiceTimes(); if (wantPlay) apply(); }, 60000);
  apply();                       // the app may have asked for music before the list of songs arrived
}

// Called after the intro or any first tap: allowed to make sound now.
export function unlock(autoStart = true) {
  unlocked = true;
  if (loudnessFixed && audio.paused) audio.load();          // touched by the tap: an iPhone lets it play later on
  if (autoStart && S.prefs.music) { wantPlay = true; checkServiceTimes(); }
  apply();
}

export function play(id) {
  unlocked = true;
  interrupted = false;
  if (!S.prefs.music) setPref('music', true);
  if (id) { setPref('musicTrack', id); }
  wantPlay = true;
  if (Date.now() < quietUntil) manualOverride = quietUntil;    // the user asked: play anyway
  apply();
}

export function pause() { wantPlay = false; apply(); }
export function toggle() { if (!audio.paused && wantPlay) pause(); else play(); }
function skip(d) { const was = audio.src; load(index + d); if (audio.src === was) audio.currentTime = 0; hush(); interrupted = false; wantPlay = true; unlocked = true; apply(); }
export function next() { skip(1); }
export function setVolume(v) { setPref('musicVolume', Math.max(0, Math.min(1, v))); }
let resting = 0;
export function duck(v) {
  if (ducked === v) return;
  ducked = v;
  if (loudnessFixed) { clearTimeout(resting); if (v) { blockers.add('voice'); apply(); } else resting = setTimeout(() => { blockers.delete('voice'); apply(); }, 1500); return; }
  if (v) rampTo(target(), 400); else setTimeout(() => { if (!ducked) rampTo(target(), 1500); }, 1500);
}

// Something needs silence for a while (welcome prayer, Story Theater, audio Bible narration).
export function hold(key) { blockers.add(key); apply(); return () => { blockers.delete(key); apply(); }; }

export function quiet(ms, reason) {
  quietUntil = Math.max(quietUntil, Date.now() + ms);
  quietReason = reason;
  manualOverride = 0;
  apply();
}
export function endQuiet() { quietUntil = 0; quietReason = ''; apply(); }

// ---------- knowing when church is in session ----------
function parseTime(s) {
  const m = String(s || '').match(/(\d{1,2})(?::(\d{2}))?\s*(a\.?m\.?|p\.?m\.?)?/i);
  if (!m) return null;
  let h = +m[1]; const min = +(m[2] || 0); const ap = (m[3] || '').toLowerCase();
  if (ap.startsWith('p') && h < 12) h += 12;
  if (ap.startsWith('a') && h === 12) h = 0;
  return h * 60 + min;
}
const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

// When services are: a person's own times (Settings, Live Church), or else the usual ones.
export const serviceTimes = () => (Array.isArray(S.prefs.serviceTimes) ? S.prefs.serviceTimes : S.church?.services || []);

export function serviceNow(services = serviceTimes()) {
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  for (const s of services) {
    const day = DAYS.findIndex(d => String(s.day || '').toLowerCase().startsWith(d.slice(0, 3)));
    const start = parseTime(s.time);
    if (day < 0 || start == null) continue;
    const length = /worship|service|celebration/i.test(s.name || '') ? 150 : 100;
    // same day, from 15 minutes before to the end
    if (now.getDay() === day && mins >= start - 15 && mins <= start + length) return { ...s, endsAt: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, start + length).getTime() };
  }
  return null;
}

let lastServiceKey = '';
function checkServiceTimes() {
  if (!S.prefs.musicAutoOff || !S.prefs.musicServiceTimes) return;
  const s = serviceNow();
  if (!s) { lastServiceKey = ''; return; }
  const key = `${s.day}${s.time}${new Date().toDateString()}`;
  if (key === lastServiceKey) return;
  lastServiceKey = key;
  if (Date.now() < manualOverride) return;
  quiet(Math.max(60e3, s.endsAt - Date.now()), `${s.name || 'Church service'} is in session`);
  if (wantPlay && S.prefs.music) emit('toast', { msg: `${s.name || 'Church service'} time: the music is paused until the service ends.` });
}

const CUES = [
  /\blet(?: u|')?s pray\b/, /\blet us (?:pray|bow|stand|worship|go to god)\b/, /\bbow (?:your|our) heads?\b/, /\bclose (?:your|our) eyes\b/,
  /\bopen (?:your|our) bibles?\b/, /\bturn (?:in your bibles?|with me)\b/, /\b(?:please|will you|would you) (?:stand|rise)\b/, /\bif you are able\b.*\bstand\b/,
  /\bgood morning(?:,)? (?:church|saints|family|true light|everybody|everyone)\b/, /\bwelcome to (?:true light|our (?:service|worship)|the house of)\b/,
  /\bcall to worship\b/, /\blet the church say amen\b/, /\bcan i get an amen\b/, /\bgiving honor to god\b/, /\bthe lord be with you\b/, /\bour scripture (?:reading|text)\b/,
];

// The microphone heard something (hands-free listening). If it sounds like church starting, go quiet.
export function serviceCue(text) {
  if (!S.prefs.musicAutoOff || !S.prefs.musicListen) return false;
  if (!(wantPlay && S.prefs.music) || audio.paused) return false;
  const t = String(text || '').toLowerCase();
  const hit = CUES.some(re => re.test(t)) || findRefs(t).some(r => r.strong && /turn|open|text|scripture|read/.test(t));
  if (!hit) return false;
  quiet(2 * 3600e3, 'Church is starting');
  emit('toast', { msg: 'It sounds like church is starting, so the music is paused. Say "play music" to bring it back.' });
  emit('buzz', [80, 60, 80]);
  return true;
}


// The audio Bible player. There is one reading at a time, shared by the Audio Bible, the Bible reader and the library,
// so it keeps going while you browse or turn the screen off, and the buttons on headphones, a speaker, the car or the
// lock screen always control the same thing.
import { S, emit, on, local } from './state.js';
import { BOOKS, CANON } from './books.js';
import { getChapter, getCanonChapter, chaptersOf, refLabel } from './bibledata.js';
import { speak, stopSpeaking } from './tts.js';
import { setNowPlaying } from './nowplaying.js';
import * as music from './music.js';
import { track } from './dash.js';
import { keepScreenOn } from './ui.js';

const FORGET_MS = 10 * 60 * 1000;    // paused this long: the headphone buttons go back to the music
let cur = null;                      // { spot, from, label, v, i, first, end, chapters, playing }
let turn = 0;                        // changes with every new request, so an older reading never carries on
let waiting = false;                 // paused by a phone call; goes on by itself afterwards
let sleepAtEnd = false, sleepTimer = 0, forgetTimer = 0;
let screenOff = null;                // lets the screen turn off again

// A place to read: { kind: 'bible', id: 'JHN', ch: 3, tr } or { kind: 'canon', id: 'enoch', ch: 1, tr }
export const sameSpot = (a, b) => !!a && !!b && a.kind === b.kind && a.id === b.id && a.ch === b.ch;
export const spotHash = (s) => (s.kind === 'canon' ? `#/canon/${s.id}/${s.ch}${s.tr ? `?tr=${s.tr}` : ''}` : `#/bible/${s.id}/${s.ch}`);
export const state = () => (cur ? { ...cur, active: true, verse: cur.v[cur.i]?.[0] || 0 } : { active: false, playing: false, v: [], i: 0, verse: 0 });

async function load(spot) {
  if (spot.kind === 'canon') {
    const c = await getCanonChapter({ id: spot.id, tr: spot.tr, ch: spot.ch });
    const name = CANON.find(x => x.id === spot.id)?.title || c.title, chapters = c.chapters || 1;
    return { v: c.chapter?.v || [], chapters, label: chapters > 1 ? `${name} ${spot.ch}` : name };
  }
  const c = await getChapter({ tr: spot.tr || S.prefs.tr, book: spot.id, ch: spot.ch, order: S.prefs.order });
  return { v: c.v, chapters: chaptersOf(spot.id), label: refLabel(spot.id, spot.ch) };
}

// The chapter before or after. The Bible goes round from Revelation to Genesis; other books stop at their last chapter.
function beside(spot, d, chapters) {
  if (spot.kind === 'canon') { const ch = spot.ch + d; return ch < 1 || ch > chapters ? null : { ...spot, ch }; }
  const ids = BOOKS.map(b => b.id);
  let i = ids.indexOf(spot.id), ch = spot.ch + d;
  if (ch < 1) { i = (i - 1 + ids.length) % ids.length; ch = chaptersOf(ids[i]); } else if (ch > chaptersOf(spot.id)) { i = (i + 1) % ids.length; ch = 1; }
  return { ...spot, id: ids[i], ch };
}

const ORDINAL = { 1: 'First', 2: 'Second', 3: 'Third' };
function announce(label, from = 0, to = 0) {
  const s = label.replace(/^([123]) /, (_, n) => `${ORDINAL[n]} `);
  const verses = !from ? '' : to > from ? `, verses ${from} to ${to}` : `, verse ${from}`;
  return `${/^Psalm /.test(s) ? s : s.replace(/ (\d+)$/, ', chapter $1')}${verses}. `;
}

// Start reading a chapter. i: the first verse (by position), end: stop after this verse number, from: 'audio' or 'reader'.
export async function play(spot, { i = 0, end = 0, from = 'audio' } = {}) {
  const mine = ++turn;
  waiting = false;
  stopSpeaking();
  let c;
  try { c = await load(spot); if (!c.v.length) throw new Error('There is nothing to read aloud in this chapter.'); }
  catch (e) {
    if (mine !== turn) return false;
    emit('toast', { msg: e.message, kind: 'err' });
    if (cur) { cur.playing = false; changed(); }
    return false;
  }
  if (mine !== turn) return false;
  const first = Math.max(0, Math.min(i, c.v.length - 1));
  cur = { spot, from, end, ...c, first, i: first, playing: true };
  run();
  return true;
}

async function run() {
  const c = cur, mine = ++turn;
  let silent = 0;
  c.playing = true;
  while (c.i < c.v.length && !(c.end && c.v[c.i][0] > c.end)) {
    changed();
    if (c.spot.kind === 'bible') local.set('audioSpot', { book: c.spot.id, ch: c.spot.ch, i: c.i });
    // Say where it is from: at the start of a chapter, and once before a chosen passage.
    const lead = c.end ? (c.i === c.first && !c.told ? announce(c.label, c.v[c.i][0], c.end) : '') : c.i === 0 ? announce(c.label) : '', began = Date.now();
    c.told = true;
    const ok = await speak(lead + c.v[c.i][1], { onWord: (at) => { if (mine === turn) emit('player-word', { i: c.i, at: at - lead.length }); } });
    if (mine !== turn) return;
    if (!ok) { c.playing = false; changed(); return; }          // something else is speaking now, or the voice failed
    // No voice can say a verse this fast: it is broken and silent, so do not race through the Bible.
    silent = Date.now() - began < c.v[c.i][1].length * 8 ? silent + 1 : 0;
    if (silent > 2) {
      c.i -= 2; c.playing = false; changed();
      emit('toast', { msg: 'This reading voice is not making any sound. Choose another voice in Settings.', kind: 'err', ms: 7000 });
      return;
    }
    c.i++;
  }
  if (c.end) { c.i = c.v.length; c.playing = false; changed(); return; }
  track('listen', `${c.spot.id}.${c.spot.ch}`);
  const next = S.prefs.ttsContinue && !sleepAtEnd ? beside(c.spot, 1, c.chapters) : null;
  if (next) { play(next, { from: c.from }); return; }
  if (sleepAtEnd) { sleepAtEnd = false; emit('toast', { msg: 'Sleep timer: stopped at the end of the chapter.' }); }
  c.playing = false;
  changed();
}

export function pause() {
  waiting = false;
  if (!cur?.playing) return;
  turn++;
  cur.playing = false;
  stopSpeaking();
  changed();
}

export function resume() {
  if (!cur || cur.playing) return;
  if (cur.i >= cur.v.length) cur.i = cur.end ? cur.first : 0;   // it had finished: read it again
  waiting = false;
  run();
}

// Stop and hand the headphone buttons back to the music.
export function stop() { pause(); cur = null; changed(); }

export function verse(d) {
  if (!cur) return;
  const was = cur.playing;
  turn++;
  stopSpeaking();
  cur.end = 0;
  cur.i = Math.max(0, Math.min(cur.v.length - 1, cur.i + d));
  if (was) run(); else changed();
}

export async function chapter(d) {
  if (!cur) return;
  const next = beside(cur.spot, d, cur.chapters);
  if (!next) { emit('toast', { msg: d > 0 ? 'This is the last chapter.' : 'This is the first chapter.' }); return; }
  await play(next, { from: cur.from });
}

// 'end' (of the chapter), a number of minutes, or 0 for off
export function sleep(v) {
  clearTimeout(sleepTimer);
  sleepAtEnd = v === 'end';
  if (+v) sleepTimer = setTimeout(() => { if (cur?.playing) { pause(); emit('toast', { msg: 'Sleep timer: reading stopped.' }); } }, v * 60000);
}

function changed() {
  clearTimeout(forgetTimer);
  // A web page may stop reading when a phone's screen turns off. The phone app keeps going.
  if (!S.native && !!cur?.playing !== !!screenOff) { if (screenOff) { screenOff(); screenOff = null; } else screenOff = keepScreenOn(); }
  if (cur) {
    const n = cur.v[cur.i]?.[0];
    setNowPlaying('bible', { playing: cur.playing, background: true, title: n && cur.i ? `${cur.label}:${n}` : cur.label, text: 'Audio Bible', press: button });
    if (!cur.playing) forgetTimer = setTimeout(() => setNowPlaying('bible', null), FORGET_MS);
  } else setNowPlaying('bible', null);
  emit('player', state());
}

// The headphone, car and lock screen buttons
function button(action) {
  if (action === 'play') resume();
  else if (action === 'pause') pause();
  else if (action === 'stop') stop();
  else if (action === 'next') chapter(1);
  else if (action === 'previous') { if (cur && cur.i > 2) { const was = cur.playing; verse(-cur.i); if (!was) resume(); } else chapter(-1); }
  else if (action === 'forward') verse(1);
  else if (action === 'back') verse(-1);
}

export function initPlayer() {
  // Another app, a call or an alarm took the sound (lost), for a moment (passing) or for good, or gave it back.
  S.native?.on?.('audioFocus', ({ lost, passing, call }) => {
    if (!lost) { if (waiting) resume(); return; }
    // Our own music also takes the sound for a moment when a song starts. Then nothing is wrong, so keep reading.
    setTimeout(() => {
      if (!cur?.playing || (!call && music.justStarted())) return;
      pause();
      waiting = !!passing;
    }, call ? 0 : 300);
  });
  // "Next chapter" and "read it to me" from any other screen
  on('voice', ({ cmd }) => {
    if (!cur || ['audio', 'bible', 'canon'].includes(S.route.name)) return;
    if (cmd === 'read') resume(); else if (cmd === 'stop') pause(); else if (cmd === 'next') chapter(1); else if (cmd === 'prev') chapter(-1);
  });
}

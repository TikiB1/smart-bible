// Live Church. This device's own microphone listens to the preacher: the words become large captions, and every Bible
// passage that is mentioned ("Turn with me to John chapter 3, verse 16") comes up by itself with the verse highlighted.
// It needs no sign-in and no other computer, and it keeps listening while the person looks at other pages of the app.
import { S, emit, on, local, appHidden } from './state.js';
import { findRefs, normalize } from './refparser.js';
import { ALL_BOOKS } from './books.js';
import { VERSES } from './versecounts.js';
import { listen, foregroundOn, speechBlockedReason, speechSupported } from './speech.js';
import { isSpeaking } from './tts.js';
import * as music from './music.js';
import { buzz, toast, keepScreenOn } from './ui.js';
import { track } from './dash.js';

const KEEP = 8 * 3600e3;                 // the list of passages starts afresh for the next service
const QUIET = 40 * 60e3;                 // nothing heard for this long: church is over, let the microphone rest
const st = { on: false, hearing: false, partial: '', lines: [], passages: [], current: null, verse: 0, began: 0, heardAt: 0, error: '' };
let ctl = null, waiting = false, bySelf = false, freeMusic = null, screenOff = null, lastAt = 0, quietTimer = null, wordsAt = 0, onSince = 0;

const was = local.get('service', null);
if (was && Date.now() - was.at < KEEP) { st.passages = was.passages || []; st.began = was.began || 0; st.current = st.passages.at(-1) || null; st.verse = st.current?.from || 0; }
const keep = () => local.set('service', { at: Date.now(), began: st.began, passages: st.passages.slice(-80) });

export const live = () => st;
const changed = (what, more = {}) => emit('live', { what, ...more });
export const isTalking = () => st.hearing && Date.now() - wordsAt < 1600;

// ---------- passages ----------
const same = (a, b) => (a.book || a.canon) === (b.book || b.canon) && a.ch === b.ch;
export function show(r, words = '') {
  const ref = { book: r.book || '', canon: r.canon || '', ch: r.ch, from: r.from || 0, to: r.to || 0, label: r.label };
  st.current = ref; st.verse = ref.from; lastAt = Date.now();
  st.began ||= Date.now();
  if (st.passages.at(-1)?.label !== ref.label) st.passages.push({ ...ref, at: Date.now(), words });
  keep();
  changed('ref');
  buzz([80, 60, 80]);
  track('live', ref.label);
}
// The same passage does not come up twice, and "John 3" does not replace the "John 3:16" that was just heard.
function heard(r, words) {
  const c = st.current, soon = Date.now() - lastAt < 20000;
  if (c && soon && (r.label === c.label || (!r.from && same(r, c)))) return;
  show(r, words);
}
export function verse(n) {
  const c = st.current;
  if (!c) return;
  const last = c.book ? VERSES[c.book]?.[c.ch - 1] || 200 : 400;
  if (n < 1 || n > last) return;
  st.verse = n;
  changed('verse');
}
export function forget(i) { st.passages.splice(i, 1); keep(); changed('list'); }
export function fresh() { Object.assign(st, { lines: [], passages: [], current: null, verse: 0, partial: '', began: st.on ? Date.now() : 0 }); local.del('service'); changed('list'); changed('ref'); }

// ---------- listening ----------
function hear() {
  waiting = false;
  ctl = listen({
    mode: 'live', continuous: true, interim: true, phrases: ALL_BOOKS.map((b) => b.name),
    onPartial: (t) => { st.partial = t; wordsAt = Date.now(); changed('words'); },
    onFinal: (t) => {
      st.partial = ''; st.lines = [...st.lines, t].slice(-60); st.heardAt = wordsAt = Date.now();
      changed('words');
      if (isSpeaking() && !S.prefs.liveRead) return;          // the app is reading aloud: that is not the preacher
      const refs = findRefs(t).filter((r) => r.strong), r = refs.at(-1);
      if (r) { heard(r, t.slice(Math.max(0, r.index - 30), r.index + 50).trim()); return; }
      const m = normalize(t).match(/\bverse (\d{1,3})\b/);     // "verse seventeen" moves the highlight
      if (m) verse(+m[1]);
    },
    onPassage: (t) => { const r = findRefs(t)[0]; if (r) heard(r, ''); },     // the computer version has a second listener that knows only passages
    onError: (m) => { const quietly = bySelf && !st.heardAt; stop(); st.error = m; changed('state'); if (!quietly) toast(m, 'err', 7000); },
    onState: (s) => { const now = s === 'listening'; if (now) { local.set('micOk', true); st.error = ''; } if (now !== st.hearing) { st.hearing = now; changed('state'); } },
    onTaken: () => { ctl = null; st.hearing = false; waiting = true; changed('state'); },
  });
}

// auto: it was started by opening the page or by the clock, not by a tap on the button.
export function start({ auto = false } = {}) {
  if (st.on) return true;
  bySelf = auto;
  const why = speechBlockedReason() || (speechSupported() ? '' : 'Voice recognition is not available on this device.');
  if (why) { st.error = why; changed('state'); return false; }
  st.on = true; st.error = ''; st.heardAt = 0; onSince = Date.now(); st.began ||= Date.now();
  freeMusic ||= music.hold('ear');
  music.quiet(3 * 3600e3, 'Church is in session');
  screenOff ||= keepScreenOn();
  clearInterval(quietTimer);
  quietTimer = setInterval(() => { if (Date.now() - Math.max(st.heardAt, onSince) > QUIET) { stop(); toast('It has been quiet for a while, so Live Church stopped listening.', '', 6000); } }, 60e3);
  hear();
  changed('state');
  return true;
}
export function stop() {
  if (!st.on) return;
  st.on = false; st.hearing = false; st.partial = ''; waiting = false;
  ctl?.stop(); ctl = null;
  clearInterval(quietTimer);
  freeMusic?.(); freeMusic = null; screenOff?.(); screenOff = null;
  // The music comes back by itself only when they want that, or when this was just a quick try.
  if (!music.serviceNow() && (S.prefs.musicResumeAfter || (!st.passages.length && Date.now() - onSince < 120e3))) music.endQuiet();
  begunFor = serviceKey();                                       // they stopped it: do not start again by itself during this service
  changed('state');
}

// Someone spoke a note or a prayer into another box: go on listening to the preacher afterwards.
on('mic', ({ state, mode }) => {
  if (!waiting || !st.on || mode === 'live' || state !== 'stopped') return;
  setTimeout(() => { if (waiting && st.on && !foregroundOn()) hear(); }, 600);
});

// ---------- church time: it starts by itself ----------
let begunFor = '';
const serviceKey = () => { const s = music.serviceNow(); return s ? `${s.day}${s.time}${new Date().toDateString()}` : ''; };
function churchTime() {
  if (!S.prefs.liveAuto || st.on || appHidden() || !local.get('micOk', false) || document.querySelector('.intro')) return;
  const key = serviceKey();
  if (!key || key === begunFor) return;
  begunFor = key;
  if (start({ auto: true })) toast(`${music.serviceNow().name}: Smart Bible is listening for the preacher's Bible passages.`, 'ok', 6000);
}
let timer = null;
export function initEar() {
  if (timer) return;
  timer = setInterval(churchTime, 30e3);
  setTimeout(churchTime, 5000);
}

// ---------- notes from the service ----------
const clock = (t) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
export function serviceTitle() {
  const t = st.began || Date.now(), d = new Date(t);
  const s = music.serviceNow() || music.serviceTimes().find((x) => x.day === d.toLocaleDateString('en-US', { weekday: 'long' }));
  return `${s?.name || 'Church service'}, ${d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`;
}
export function serviceNotes(own = '') {
  return [`Bible passages from the message:`, ...st.passages.map((p) => `• ${p.label} (${clock(p.at)})`), own && `\nMy notes:\n${own}`].filter(Boolean).join('\n');
}

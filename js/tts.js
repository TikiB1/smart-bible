// Read-aloud: the browser's voices on the web and desktop, the phone's own voice engine in the app.
// speak() reports each word as it is spoken (onWord) so the reader can highlight it and the face can move.
import { S, emit, APPLE } from './state.js';

let current = null;       // { cancel() }
let seq = 0;              // one number per utterance

// Say once what went wrong, however many verses were waiting to be read.
let toldAt = 0;
function voiceProblem(msg) {
  if (Date.now() - toldAt < 8000) return;
  toldAt = Date.now();
  emit('toast', { msg, kind: 'err', ms: 7000 });
}
const WEB_PROBLEMS = {
  'not-allowed': 'The browser is waiting for a tap. Press play to hear it.',
  network: 'This voice needs the internet. Connect, or choose another voice in Settings.',
};

// An iPhone lets a web page speak only after it has spoken during a tap. So the first tap says an empty line.
if (APPLE && window.speechSynthesis) {
  window.addEventListener('click', () => {
    if (S.native?.speak || speechSynthesis.speaking) return;
    speechSynthesis.speak(new SpeechSynthesisUtterance(''));
  }, { once: true, capture: true });
}

export function ttsAvailable() { return !!(S.native?.speak || window.speechSynthesis); }

export async function listVoices() {
  if (S.native?.voices) {
    try { const r = await S.native.voices(); return (r?.voices || []).map(v => ({ id: v.id, name: v.name, lang: v.lang, local: true })); } catch { return []; }
  }
  if (!window.speechSynthesis) return [];
  let v = speechSynthesis.getVoices();
  if (!v.length) {
    await new Promise(r => { const t = setTimeout(r, 1200); speechSynthesis.addEventListener('voiceschanged', () => { clearTimeout(t); r(); }, { once: true }); });
    v = speechSynthesis.getVoices();
  }
  return v.filter(x => /^en/i.test(x.lang)).map(x => ({ id: x.voiceURI, name: x.name.replace(/^Microsoft /, '').replace(/ - English.*$/, ''), lang: x.lang, local: x.localService }))
    .sort((a, b) => (b.local - a.local) || a.name.localeCompare(b.name));
}

function pickVoice(id) {
  const all = speechSynthesis.getVoices();
  return all.find(v => v.voiceURI === id) || all.find(v => /en-US/i.test(v.lang) && /aria|jenny|natural|female|zira|samantha/i.test(v.name)) || all.find(v => /^en/i.test(v.lang)) || null;
}

function halt() {
  seq++;
  if (current) { const c = current; current = null; c.cancel(); }
}

export function stopSpeaking() {
  halt();
  emit('speaking', false);
}

// Speak one piece of text. Resolves when finished (true) or stopped (false).
export function speak(text, { rate = S.prefs.ttsRate, pitch = S.prefs.ttsPitch, voice = S.prefs.ttsVoice, onWord, onStart } = {}) {
  halt();
  const my = ++seq;
  const words = [...String(text).matchAll(/\S+/g)].map(m => ({ i: m.index, len: m[0].length }));
  return new Promise((resolve) => {
    let done = false, timer = null, gotBoundary = false;
    const finish = (ok) => { if (done) return; done = true; clearInterval(timer); if (current?.my === my) current = null; emit('speaking', false); resolve(ok); };
    // When a voice gives no word events, estimate the timing so highlighting still follows along.
    const estimate = () => {
      let k = 0;
      const perWord = 60000 / (165 * rate);
      timer = setInterval(() => {
        if (gotBoundary || done) { clearInterval(timer); return; }
        if (k < words.length) { onWord?.(words[k].i, words[k].len, k); k++; }
      }, perWord);
    };
    if (S.native?.speak) {
      const offs = [];
      const cleanup = () => offs.forEach(f => f());
      offs.push(S.native.on('ttsWord', (e) => { if (my !== seq) return; gotBoundary = true; const k = words.findIndex(w => w.i >= e.start) ; onWord?.(e.start, (e.end - e.start) || 1, k); }));
      offs.push(S.native.on('ttsDone', (e) => { if (e?.id && e.id !== String(my)) return; cleanup(); if (e?.problem) voiceProblem(e.problem); finish(!e?.problem); }));
      current = { my, cancel: () => { cleanup(); S.native.stopSpeaking().catch(() => {}); finish(false); } };
      emit('speaking', true);
      S.native.speak({ text: String(text), rate, pitch, voice, id: String(my) }).then(() => { onStart?.(); setTimeout(() => { if (!gotBoundary && !done) estimate(); }, 700); })
        .catch((e) => { cleanup(); if (!done) voiceProblem(e?.message || 'The reading voice could not start.'); finish(false); });
      return;
    }
    if (!window.speechSynthesis) { resolve(false); return; }
    const u = new SpeechSynthesisUtterance(String(text));
    const v = pickVoice(voice);
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-US';
    u.rate = Math.max(0.5, Math.min(2, rate)); u.pitch = Math.max(0.5, Math.min(2, pitch));
    let began = false;
    u.onstart = () => { began = true; onStart?.(); setTimeout(() => { if (!gotBoundary && !done) estimate(); }, 700); };
    u.onboundary = (e) => { if (e.name && e.name !== 'word') return; gotBoundary = true; const k = words.findIndex(w => w.i >= e.charIndex); onWord?.(e.charIndex, e.charLength || words[k]?.len || 1, k); };
    u.onend = () => { if (!began && !done) voiceProblem('The reading voice did not start on this device. Choose another voice in Settings.'); finish(began); };
    u.onerror = (e) => { if (!done && e.error !== 'interrupted' && e.error !== 'canceled') voiceProblem(WEB_PROBLEMS[e.error] || 'The reading voice stopped working. Try again, or choose another voice in Settings.'); finish(false); };
    current = { my, u, cancel: () => { speechSynthesis.cancel(); finish(false); } };      // u: kept here, or some browsers forget to say that it ended
    emit('speaking', true);
    if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
    speechSynthesis.speak(u);
    // A page that may not speak yet is told nothing at all.
    if (APPLE) setTimeout(() => { if (!began && !done && !speechSynthesis.speaking && !speechSynthesis.pending) { voiceProblem(WEB_PROBLEMS['not-allowed']); finish(false); } }, 1500);
    // Chrome on a computer stops its online voices after about 15 seconds unless nudged.
    if (v?.localService === false && !/Android/i.test(navigator.userAgent)) {
      const keep = setInterval(() => { if (done) { clearInterval(keep); return; } if (speechSynthesis.speaking && !speechSynthesis.paused) { speechSynthesis.pause(); speechSynthesis.resume(); } }, 12000);
    }
  });
}

export const isSpeaking = () => !!current;

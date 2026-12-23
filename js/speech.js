// Speech recognition. One microphone session runs at a time:
//  - a foreground session (live church captions, prayer dictation) takes priority;
//  - the "ambient" session (hands-free commands such as "open Bible", and listening for church to start)
//    runs whenever nothing else needs the microphone, and resumes afterwards.
// Web uses the browser's SpeechRecognition; the phone app and the desktop app use their native engines.
import { S, emit, APPLE } from './state.js';
import { publicHome } from './site.js';

const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

// On an iPhone only Safari itself can listen, not the icon on the Home Screen and not other browsers.
const onIcon = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const inSafari = () => `On an iPhone, only Safari can listen. Open Safari, go to ${(publicHome() || location.origin).replace(/^https?:\/\//, '')} and use it there. You can also type each passage.`;

export function speechSupported() { return !!(S.native?.startListening || SR); }
export function speechBlockedReason() {
  if (S.native?.startListening) return '';
  if (!window.isSecureContext) return 'Voice features need a secure connection. Use the Smart Bible app for your phone or computer.';
  if (!SR && APPLE) return inSafari();
  if (!SR) return 'This browser does not support voice recognition. Try Google Chrome or Microsoft Edge, or use the Smart Bible app.';
  return '';
}

// Where the words are worked out. Browsers and some phones use an online service, so say so plainly.
export function speechPrivacy() {
  const k = S.native?.kind;
  if (k === 'desktop') return 'The words are worked out on this computer. No sound is recorded or sent anywhere.';
  if (k === 'android') return 'Your phone turns the speech into text: on the phone itself when it can, otherwise with the phone’s online speech service. This app does not record or keep any sound.';
  if (k === 'ios') return 'Your iPhone turns the speech into text: on the phone itself when it can, otherwise with Apple’s online speech service. This app does not record or keep any sound.';
  return 'Your browser turns the speech into text. Chrome and Edge use their own online service for this. This app does not record or keep any sound.';
}

let fg = null, ambient = null, engine = null, engineFor = null;

function webEngine(o) {
  const rec = new SR();
  rec.continuous = !!o.continuous; rec.interimResults = !!o.interim; rec.lang = o.lang || 'en-US'; rec.maxAlternatives = 1;
  let stopped = false, quick = 0, startedAt = 0;
  rec.onresult = (e) => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const r = e.results[i];
      if (r.isFinal) o.onFinal(r[0].transcript.trim(), r[0].confidence || 0.8);
      else interim += r[0].transcript;
    }
    if (interim.trim()) o.onPartial(interim.trim());
  };
  rec.onerror = (e) => {
    if (e.error === 'no-speech' || e.error === 'aborted') return;
    const fatal = APPLE && e.error === 'service-not-allowed' ? (onIcon() ? inSafari() : 'Dictation is turned off on this iPhone. Open the Settings app, then General, Keyboard, and turn on Enable Dictation. Then try again.') : { 'not-allowed': 'Microphone permission was turned off. Allow the microphone for this app in your browser or phone settings.', 'service-not-allowed': 'Voice recognition is turned off in this browser.', 'audio-capture': 'No microphone was found.', network: 'Voice recognition needs an internet connection in this browser.', 'language-not-supported': 'English voice recognition is not available here.' }[e.error];
    if (fatal) { stopped = true; o.onError(fatal); }
  };
  rec.onstart = () => { startedAt = Date.now(); o.onState('listening'); };
  rec.onend = () => {
    if (stopped || !o.continuous) { o.onState('stopped'); return; }
    quick = Date.now() - startedAt < 2000 ? quick + 1 : 0;
    if (quick > 6) { stopped = true; o.onError('The microphone keeps stopping. Tap the microphone to try again.'); o.onState('stopped'); return; }
    setTimeout(() => { if (!stopped) { try { rec.start(); } catch { /* already started */ } } }, quick ? 300 * quick : 60);
  };
  try { rec.start(); } catch (e) { setTimeout(() => o.onError('Could not start the microphone.'), 0); }
  return { stop() { stopped = true; try { rec.abort(); } catch { /* not running */ } } };
}

function nativeEngine(o) {
  const offs = [
    S.native.on('speechPartial', (e) => o.onPartial(e.text || '')),
    S.native.on('speechResult', (e) => o.onFinal(e.text || '', e.confidence ?? 0.8)),
    S.native.on('speechPassage', (e) => { if (e.text) o.onPassage(e.text); }),        // the desktop app has a second listener that knows only passages
    S.native.on('speechError', (e) => { if (e.fatal) o.onError(e.message || 'The microphone stopped.'); }),
    S.native.on('speechState', (e) => o.onState(e.state)),
  ];
  S.native.startListening({ continuous: !!o.continuous, partial: !!o.interim, lang: o.lang || 'en-US', mode: o.mode || 'dictation', phrases: o.phrases || [] })
    .catch((e) => o.onError(e?.message || 'Could not start the microphone.'));
  return { stop() { offs.forEach(f => f()); S.native.stopListening().catch(() => {}); } };
}

function run(which) {
  engine?.stop(); engine = null; engineFor = null;
  const sess = which === 'fg' ? fg : ambient;
  if (!sess) return;
  if (which === 'ambient' && document.hidden && !S.native) return;
  const make = S.native?.startListening ? nativeEngine : SR ? webEngine : null;
  if (!make) { sess.onError?.(speechBlockedReason() || 'Voice recognition is not available on this device.'); return; }
  engineFor = which;
  engine = make({
    ...sess.opts,
    onPartial: (t) => sess.onPartial?.(t),
    onFinal: (t, c) => { if (t) sess.onFinal?.(t, c); },
    onPassage: (t) => sess.onPassage?.(t),
    onError: (m) => { sess.onError?.(m); emit('mic', { state: 'error', mode: sess.opts.mode, message: m }); },
    onState: (s) => { sess.onState?.(s); emit('mic', { state: s, mode: sess.opts.mode }); },
  });
}

// Foreground listening. Returns { stop() }.
export function listen({ onPartial, onFinal, onPassage, onError, onState, onTaken, continuous = true, interim = true, lang, mode = 'dictation', phrases = [] } = {}) {
  if (fg) { const before = fg; before.ctrl.stop(); before.onTaken?.(); }      // the newest wish gets the microphone
  const sess = { onPartial, onFinal, onPassage, onError, onState, onTaken, opts: { continuous, interim, lang, mode, phrases } };
  const ctrl = {
    stop() {
      if (fg !== sess) return;
      fg = null;
      if (engineFor === 'fg') { engine?.stop(); engine = null; engineFor = null; }
      emit('mic', { state: 'stopped', mode });
      if (ambient) setTimeout(() => { if (!fg && ambient && !engine) run('ambient'); }, 400);
    },
  };
  sess.ctrl = ctrl;
  fg = sess;
  run('fg');
  return ctrl;
}

// Hands-free listening in the background of the app. Pass null to turn it off.
export function setAmbient(handler) {
  ambient = handler ? { ...handler, opts: { continuous: true, interim: false, mode: 'commands', phrases: handler.phrases || [] } } : null;
  if (fg) return;
  if (ambient) run('ambient');
  else if (engineFor === 'ambient') { engine.stop(); engine = null; engineFor = null; emit('mic', { state: 'stopped', mode: 'commands' }); }
}

export const ambientOn = () => !!ambient;
export const foregroundOn = () => !!fg;

document.addEventListener('visibilitychange', () => {
  if (S.native) return;          // the apps manage their own microphone
  if (document.hidden) { if (engineFor === 'ambient') { engine.stop(); engine = null; engineFor = null; } }
  else if (ambient && !fg && !engine) run('ambient');
});

// Short dictation into a text box (prayer journal, notes). Resolves when the user stops.
export function dictateInto(textarea, button) {
  if (!speechSupported()) return null;
  const base = textarea.value ? textarea.value.replace(/\s*$/, ' ') : '';
  let finals = '';
  const ctrl = listen({
    mode: 'dictation',
    onPartial: (t) => { textarea.value = base + finals + t; },
    onFinal: (t) => { finals += punctuate(t) + ' '; textarea.value = base + finals; textarea.dispatchEvent(new Event('input')); },
    onError: (m) => { button?.classList.remove('on'); emit('toast', { msg: m, kind: 'err' }); },
    onState: (s) => { if (s === 'listening' || s === 'stopped') button?.classList.toggle('on', s === 'listening'); },
  });
  return ctrl;
}

// A "Speak" button for a text box: tap to start dictating, tap again (or leave the page) to stop.
export function wireDictation(textarea, button) {
  if (!button) return () => {};
  if (!speechSupported()) { button.classList.add('hidden'); return () => {}; }
  button.classList.remove('hidden');
  let ctrl = null, watch = null;
  const stop = () => { ctrl?.stop(); ctrl = null; clearInterval(watch); button.classList.remove('on'); window.removeEventListener('hashchange', stop); };
  button.addEventListener('click', () => {
    if (ctrl) { stop(); return; }
    const why = speechBlockedReason();
    if (why) { emit('toast', { msg: why, kind: 'err' }); return; }
    button.classList.add('on');
    ctrl = dictateInto(textarea, button);
    window.addEventListener('hashchange', stop);
    watch = setInterval(() => { if (!document.contains(button)) stop(); }, 800);   // the dialog or page closed
    textarea.focus();
  });
  return stop;
}

function punctuate(t) {
  let s = t.trim().replace(/\s+(period|full stop)\b/gi, '.').replace(/\s+comma\b/gi, ',').replace(/\s+question mark\b/gi, '?').replace(/\s+exclamation (point|mark)\b/gi, '!').replace(/\s*new (line|paragraph)\s*/gi, '\n');
  if (s && !/[.!?,\n]$/.test(s)) s += '.';
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// The speaking lady: mouth and eye frames laid over her picture, driven either by the recorded
// welcome prayer's lip-sync track or, for read-aloud, by the words as the device voice speaks them.
import { S } from './state.js';
import { speak, stopSpeaking } from './tts.js';

const BOX = { mouth: [696, 182, 98, 72], eyes: [682, 116, 116, 50] };
const FRAMES = { C: 'closed', L: 'slight', A: 'ah', O: 'oh' };
let faces = new Set();

// Create the face layers inside `parent`. (ox, oy) is the design-unit position of parent's top-left corner.
export function mountFace(parent, ox = 0, oy = 0) {
  const layer = (name, box) => {
    const d = document.createElement('div');
    d.className = `face face-${name}`;
    d.style.cssText = `left:calc(${box[0] - ox} * var(--u));top:calc(${box[1] - oy} * var(--u));width:calc(${box[2]} * var(--u));height:calc(${box[3]} * var(--u));background-image:url(img/face/${name === 'eyes' ? 'eyes-closed' : 'mouth-' + name}.webp)`;
    parent.append(d);
    return d;
  };
  const mouths = Object.fromEntries(Object.entries(FRAMES).map(([k, n]) => [k, layer(n, BOX.mouth)]));
  const eyes = layer('eyes', BOX.eyes);
  let shown = null, blinkTimer = null, alive = true;
  const face = {
    show(v) {
      const el = mouths[v] || null;
      if (el === shown) return;
      shown?.classList.remove('on');
      el?.classList.add('on');
      shown = el;
    },
    blink() { eyes.classList.add('on'); setTimeout(() => eyes.classList.remove('on'), 150); },
    destroy() { alive = false; clearTimeout(blinkTimer); faces.delete(face); Object.values(mouths).forEach(m => m.remove()); eyes.remove(); },
  };
  const loop = () => { if (!alive) return; blinkTimer = setTimeout(() => { if (!S.prefs.reduceMotion) face.blink(); loop(); }, 3000 + Math.random() * 3200); };
  loop();
  faces.add(face);
  return face;
}

const each = (fn) => faces.forEach(fn);
export const showAll = (v) => each(f => f.show(v));

// Follow a recorded audio file with its lip-sync letters (30 per second).
export function syncToAudio(audio, lips, fps = 30) {
  let raf = 0, alive = true;
  const tick = () => {
    if (!alive) return;
    const i = Math.floor(audio.currentTime * fps);
    showAll(audio.paused || audio.ended ? 'R' : (lips[i] || 'R'));
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => { alive = false; cancelAnimationFrame(raf); showAll('R'); };
}

// Rough mouth shapes for a written word, used while the device voice is speaking it.
function shapesFor(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  const out = [];
  for (let i = 0; i < w.length; i++) {
    const c = w[i];
    if ('aeiouy'.includes(c)) out.push(c === 'o' || c === 'u' || (c === 'w') ? 'O' : c === 'a' ? 'A' : 'L');
    else if ('mbp'.includes(c)) out.push('C');
    else if ('fvw'.includes(c)) out.push(c === 'w' ? 'O' : 'L');
    else if (i % 2 === 0) out.push('L');
  }
  if (!out.length) out.push('L');
  return out;
}

let wordTimer = null;
function mouthWord(word, rate = 1) {
  clearInterval(wordTimer);
  const shapes = shapesFor(word);
  const step = Math.max(55, 85 / rate);
  let i = 0;
  wordTimer = setInterval(() => {
    if (i < shapes.length) showAll(shapes[i++]);
    else { clearInterval(wordTimer); showAll('R'); }
  }, step);
}

// Have her say something with the device voice, moving her mouth with each word.
export async function say(text, { onWord, rate = S.prefs.ttsRate } = {}) {
  try {
    return await speak(text, {
      rate,
      onWord: (i, len, k) => { mouthWord(text.substr(i, len), rate); onWord?.(i, len, k); },
    });
  } finally { clearInterval(wordTimer); showAll('R'); }
}
export function hush() { stopSpeaking(); clearInterval(wordTimer); showAll('R'); }

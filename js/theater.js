// Story Theater: an animated Bible story stage. Scenes have painted backgrounds, characters that bob and
// talk while their lines are read aloud (each with their own voice pitch), and narration captions.
import { S } from './state.js';
import { esc, icon, keepScreenOn } from './ui.js';
import { speak, stopSpeaking, ttsAvailable } from './tts.js';

const BG = {
  desert: 'linear-gradient(180deg,#ffe2ad 0%,#f6c27a 45%,#e3a15a 70%,#c98545 100%)',
  sea: 'linear-gradient(180deg,#9fdcff 0%,#4fb3f0 40%,#1f78c8 70%,#0f4f8f 100%)',
  night: 'radial-gradient(2px 2px at 20% 20%,#fff 50%,transparent 51%),radial-gradient(2px 2px at 70% 12%,#fff 50%,transparent 51%),radial-gradient(1.5px 1.5px at 45% 30%,#fff 50%,transparent 51%),radial-gradient(1.5px 1.5px at 85% 35%,#fff 50%,transparent 51%),linear-gradient(180deg,#070b2a 0%,#18265a 60%,#2b1d4e 100%)',
  palace: 'linear-gradient(180deg,#3c1563 0%,#6d2fa3 50%,#b8862f 85%,#8a5f1f 100%)',
  garden: 'linear-gradient(180deg,#c9f0ff 0%,#a8e6a1 55%,#4caf50 80%,#2e7d32 100%)',
  city: 'linear-gradient(180deg,#ffe0a8 0%,#f0c27f 45%,#c79a63 75%,#94704a 100%)',
  mountain: 'linear-gradient(180deg,#a8c8ff 0%,#d4ecff 40%,#8fae74 70%,#5b7445 100%)',
  temple: 'linear-gradient(180deg,#fff3d6 0%,#ecd09a 50%,#c89e62 80%,#94703f 100%)',
  field: 'linear-gradient(180deg,#d6f5ff 0%,#fbe7a1 50%,#a9d36b 75%,#6e9c3a 100%)',
  boat: 'linear-gradient(180deg,#b9e2ff 0%,#64a9e0 45%,#2a6fb0 72%,#164a7c 100%)',
  cave: 'radial-gradient(circle at 50% 40%,#5a4636 0%,#2b2019 55%,#100b08 100%)',
  sky: 'linear-gradient(180deg,#7fd3ff 0%,#a9e4ff 45%,#e6f7ff 80%,#ffffff 100%)',
  storm: 'linear-gradient(180deg,#1d2633 0%,#3a4a5e 45%,#26374a 72%,#121b26 100%)',
  river: 'linear-gradient(180deg,#d8f3ff 0%,#a8e0c0 45%,#4aa8d8 72%,#2a7ba6 100%)',
};
const WATER = new Set(['sea', 'boat', 'storm', 'river']);
const SUNNY = new Set(['desert', 'field', 'garden', 'city', 'mountain', 'temple', 'sky', 'river']);

function scenery(bg) {
  let s = '';
  if (SUNNY.has(bg)) s += '<circle cx="86" cy="14" r="7" fill="#fff6c9" opacity=".95"/>';
  if (bg === 'night') s += '<path d="M84 8a7 7 0 1 0 6 10a6 6 0 1 1 -6 -10z" fill="#fff4c2"/>';
  if (bg === 'mountain') s += '<path d="M0 62 L22 30 L38 52 L58 22 L80 50 L100 34 L100 70 L0 70Z" fill="#6f8f5a" opacity=".85"/>';
  if (bg === 'field' || bg === 'garden') s += '<path d="M0 64 Q25 54 50 62 T100 60 L100 100 L0 100Z" fill="#7cb342" opacity=".7"/>';
  if (bg === 'garden') s += '<g fill="#2e7d32"><circle cx="12" cy="50" r="7"/><circle cx="88" cy="48" r="8"/></g><g fill="#6d4c41"><rect x="11" y="54" width="2" height="10"/><rect x="87" y="53" width="2" height="11"/></g>';
  if (bg === 'city') s += '<g fill="#a77b4f" opacity=".9"><rect x="4" y="42" width="14" height="24"/><rect x="20" y="34" width="12" height="32"/><rect x="70" y="38" width="12" height="28"/><rect x="84" y="46" width="12" height="20"/></g><g fill="#5d4037"><rect x="9" y="50" width="3" height="5"/><rect x="24" y="42" width="3" height="5"/><rect x="74" y="46" width="3" height="5"/></g>';
  if (bg === 'temple' || bg === 'palace') s += `<g fill="${bg === 'temple' ? '#e6cf9c' : '#d9b45a'}" opacity=".9"><rect x="10" y="22" width="5" height="44"/><rect x="25" y="22" width="5" height="44"/><rect x="70" y="22" width="5" height="44"/><rect x="85" y="22" width="5" height="44"/><path d="M5 22 L50 6 L95 22Z"/></g>`;
  if (bg === 'desert') s += '<path d="M0 66 Q20 56 40 64 T80 60 T100 62 L100 100 L0 100Z" fill="#d99a52" opacity=".8"/>';
  if (WATER.has(bg)) s += `<path d="M0 70 Q6 66 12 70 T24 70 T36 70 T48 70 T60 70 T72 70 T84 70 T96 70 T108 70 L108 100 L0 100Z" fill="${bg === 'storm' ? '#1b2a3a' : '#0e5ea8'}" opacity=".65"/>`;
  if (bg === 'boat') s += '<path d="M30 66 L70 66 L64 74 L36 74Z" fill="#7b4a2a"/><rect x="49" y="40" width="2" height="26" fill="#5d3a1f"/><path d="M51 42 L66 62 L51 62Z" fill="#f3ead7"/>';
  if (bg === 'storm') s += '<path d="M60 4 L54 18 L59 18 L52 32 L66 14 L60 14 L66 4Z" fill="#ffe873" opacity=".9"/><g fill="#55667a" opacity=".9"><ellipse cx="25" cy="10" rx="20" ry="7"/><ellipse cx="75" cy="8" rx="22" ry="7"/></g>';
  if (bg === 'cave') s += '<path d="M0 0 L100 0 L100 30 Q80 10 50 14 Q20 10 0 30Z" fill="#1a120c"/>';
  return `<svg viewBox="0 0 100 100" preserveAspectRatio="none" style="position:absolute;inset:0;width:100%;height:100%">${s}</svg>`;
}

const ANIMALS = { lion: '🦁', sheep: '🐑', lamb: '🐑', dove: '🕊️', raven: '🐦', bird: '🐦', fish: '🐟', 'great fish': '🐋', whale: '🐋', donkey: '🐴', ass: '🐴', horse: '🐴', camel: '🐪', serpent: '🐍', snake: '🐍', cow: '🐄', goat: '🐐', dog: '🐕', bear: '🐻', frog: '🐸', locust: '🦗', ram: '🐏', eagle: '🦅', fox: '🦊', ox: '🐂' };
const hash = (s) => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const ROBES = ['#8e44ad', '#2e86de', '#c0392b', '#16a085', '#d35400', '#6c5ce7', '#b33771', '#227093', '#218c74', '#cd6133'];
const SKIN = ['#8d5524', '#a0662f', '#c68642', '#e0ac69', '#6b3e1f', '#b07a4b'];
const isGod = (n) => /^(god|the lord|lord|lord god|voice of god)$/i.test(String(n).trim());
const isJesus = (n) => /^(jesus|jesus christ|christ)$/i.test(String(n).trim());
const isAngel = (n) => /angel|gabriel|michael/i.test(n);

export function figure(name) {
  const n = String(name || '').trim(), low = n.toLowerCase();
  const animal = Object.keys(ANIMALS).find(k => low === k || low.endsWith(' ' + k) || low.startsWith(k + ' '));
  if (isGod(n)) return '<svg class="fig" viewBox="0 0 60 80" aria-hidden="true"><defs><radialGradient id="gl"><stop offset="0" stop-color="#fffbe6"/><stop offset=".5" stop-color="#ffe27a" stop-opacity=".9"/><stop offset="1" stop-color="#ffd24a" stop-opacity="0"/></radialGradient></defs><circle cx="30" cy="34" r="30" fill="url(#gl)"/><g stroke="#fff6c9" stroke-width="2" opacity=".8"><path d="M30 0v12M30 56v12M4 34h12M44 34h12M11 15l8 8M41 45l8 8M49 15l-8 8M19 45l-8 8"/></g></svg>';
  if (animal) return `<div class="fig" style="display:grid;place-items:center;font-size:clamp(40px,7vw,84px);line-height:1">${ANIMALS[animal]}</div>`;
  const h = hash(n), robe = isJesus(n) ? '#f5f1e6' : isAngel(n) ? '#fffef7' : ROBES[h % ROBES.length], skin = SKIN[(h >>> 3) % SKIN.length];
  const sash = isJesus(n) ? '#c0392b' : '#e8c35a', hair = ['#2b1a10', '#3b2414', '#1a1a1a', '#5b3a1e', '#8a8a8a'][(h >>> 5) % 5];
  const big = /goliath|giant/i.test(n), crown = /king|queen|pharaoh|herod/i.test(n);
  const beard = !/queen|mary|ruth|esther|naomi|martha|woman|girl|hannah|sarah|rebekah|rachel|leah|miriam|deborah|eve|elisabeth|anna|child|boy|david|samuel|joseph/i.test(n);
  return `<svg class="fig" viewBox="0 0 60 80" aria-hidden="true" style="${big ? 'width:clamp(80px,13vw,160px)' : ''}">
    ${isAngel(n) ? '<path d="M18 40 Q2 30 6 54 Q14 48 22 50Z M42 40 Q58 30 54 54 Q46 48 38 50Z" fill="#fff" opacity=".9"/><ellipse cx="30" cy="4" rx="9" ry="2.5" fill="none" stroke="#ffd54a" stroke-width="2"/>' : ''}
    <path d="M13 79 L19 36 Q30 28 41 36 L47 79Z" fill="${robe}" stroke="rgba(0,0,0,.25)"/>
    <path d="M22 44 L38 44 L37 48 L23 48Z" fill="${sash}"/>
    <circle cx="30" cy="20" r="11" fill="${skin}"/>
    <path d="M19 19 Q20 7 30 7 Q40 7 41 19 Q36 12 30 12 Q24 12 19 19Z" fill="${hair}"/>
    ${beard ? `<path d="M21 23 Q30 36 39 23 Q36 30 30 30 Q24 30 21 23Z" fill="${hair}"/>` : ''}
    <circle cx="26" cy="19" r="1.4" fill="#1b0b00"/><circle cx="34" cy="19" r="1.4" fill="#1b0b00"/>
    <ellipse class="mouth" cx="30" cy="25" rx="2.6" ry="1.1" fill="#5a1f1f"/>
    ${crown ? '<path d="M21 9 L24 2 L27 7 L30 1 L33 7 L36 2 L39 9Z" fill="#ffd24a" stroke="#b8860b"/>' : ''}
    ${isJesus(n) ? '<circle cx="30" cy="18" r="15" fill="none" stroke="#ffe27a" stroke-width="1.5" opacity=".8"/>' : ''}
  </svg>`;
}

// A scene as beats in the order they are heard: told by the narrator, or spoken by somebody on the stage.
export const beatsIn = (sc) => sc.beats || [{ t: sc.narration || '' }, ...(sc.lines || []).map((l) => ({ who: l.who, t: l.text }))];
// Long text is shown and read a few sentences at a time, so that it never covers the picture.
function pieces(text, max = 170) {
  const out = [];
  for (const s of String(text).match(/[^.!?]+[.!?]*[”’"')]*\s*/g) || [String(text)]) {
    if (out.length && (out.at(-1) + s).length <= max) out[out.length - 1] += s;
    else if (s.length <= max * 1.5) out.push(s);
    else for (const p of s.match(/[^,;:]+[,;:]*\s*/g) || [s]) { if (out.length && (out.at(-1) + p).length <= max && !/[.!?][”’"')]*\s*$/.test(out.at(-1))) out[out.length - 1] += p; else out.push(p); }
  }
  return out.map((s) => s.trim()).filter(Boolean);
}
const pitchFor = (name) => isGod(name) ? 0.7 : /goliath|giant/i.test(name) ? 0.55 : /child|boy|girl|david|samuel/i.test(name) ? 1.35 : /mary|ruth|esther|naomi|queen|woman|martha|hannah|sarah/i.test(name) ? 1.2 : 0.85 + (hash(name) % 5) * 0.08;

// Mounts a player into `el`. Returns { destroy() }. onDone(story) runs when the last scene ends.
export function mountTheater(el, story, { onDone, autoplay = false } = {}) {
  let screenOff = null;
  let tok = 0, scene = 0, playing = false, voice = ttsAvailable() && S.prefs.storyVoice !== false;
  el.innerHTML = `<div class="theater" role="region" aria-label="${esc(story.title)}">
      <div class="bg"></div><div class="scen"></div><div class="actors"></div>
      <div class="line hidden" aria-live="polite"></div><div class="narr" aria-live="polite"></div>
      <div class="ttl"><div>${esc(story.title)}<div style="font:600 clamp(13px,1.8vw,18px) var(--ui);margin-top:8px">${esc(story.ref || '')}</div></div></div>
    </div>
    <div class="row" style="justify-content:center;margin-top:10px">
      <button type="button" class="icon-btn t-prev" aria-label="Previous scene">${icon('prev')}</button>
      <button type="button" class="btn gold t-play">${icon('play')} Play story</button>
      <button type="button" class="icon-btn t-next" aria-label="Next scene">${icon('next')}</button>
      <button type="button" class="icon-btn t-voice ${voice ? 'on' : ''}" aria-label="Read aloud" title="Read aloud">${icon(voice ? 'volume' : 'mute')}</button>
      <span class="dim t-count"></span>
    </div>`;
  const $ = (s) => el.querySelector(s);
  const bg = $('.bg'), scen = $('.scen'), actors = $('.actors'), line = $('.line'), narr = $('.narr'), ttl = $('.ttl'), playBtn = $('.t-play');
  const total = story.scenes.length;

  function show(i) {
    const sc = story.scenes[i];
    scene = i;
    ttl.classList.add('hidden');
    bg.style.background = BG[sc.background] || BG.field;
    scen.innerHTML = scenery(sc.background);
    const cast = [...new Set([...(sc.characters || []), ...(sc.lines || []).map(l => l.who)])].slice(0, 5);
    actors.innerHTML = cast.map(c => `<div class="actor" data-who="${esc(c)}" style="animation-delay:-${(hash(c) % 20) / 10}s">${figure(c)}<span class="nm">${esc(c)}</span></div>`).join('');
    // The people stand above the words, however long the longest part of this scene is.
    const told = beatsIn(sc).filter((b) => !b.who && b.t).flatMap((b) => pieces(b.t));
    let high = 0; for (const t of told) { tellIt(sc, t); high = Math.max(high, narr.offsetHeight); }
    actors.parentElement.style.setProperty('--tell', `${high}px`);
    tellIt(sc, told[0] || '');
    line.classList.add('hidden');
    $('.t-count').textContent = `Scene ${i + 1} of ${total}`;
  }
  function tellIt(sc, text) { narr.innerHTML = `<b style="color:#ffe27a">${esc(sc.setting || '')}</b>${sc.setting && text ? ' — ' : ''}${esc(text)}`; }
  const talk = (who) => actors.querySelectorAll('.actor').forEach(a => a.classList.toggle('talk', a.dataset.who === who));
  const wait = (ms, t) => new Promise(r => { const end = Date.now() + ms; const tick = () => (t !== tok || Date.now() >= end) ? r() : setTimeout(tick, 120); tick(); });
  async function say(text, opts, t) {
    if (voice) { const ok = await speak(text, { rate: S.prefs.ttsRate * 0.95, ...opts }); if (!ok && t === tok) await wait(400, t); }
    else await wait(Math.min(9000, Math.max(2200, text.length * 60)), t);
  }
  async function play(from) {
    const t = ++tok;
    playing = true; paintBtn();
    for (let i = from; i < total; i++) {
      if (t !== tok) return;
      show(i);
      for (const b of beatsIn(story.scenes[i])) for (const p of pieces(b.t, b.who ? 190 : 170)) {
        if (t !== tok) return;
        if (!b.who) { line.classList.add('hidden'); tellIt(story.scenes[i], p); await say(p, {}, t); continue; }
        talk(b.who);
        line.classList.remove('hidden');
        line.innerHTML = `<b>${esc(b.who)}:</b> “${esc(p)}”`;
        await say(p, { pitch: pitchFor(b.who) }, t);
        talk(null);
      }
      if (t !== tok) return;
      await wait(900, t);
    }
    if (t !== tok) return;
    playing = false; paintBtn();
    line.classList.add('hidden');
    ttl.classList.remove('hidden');
    ttl.innerHTML = `<div>The End<div style="font:600 clamp(14px,2vw,20px)/1.4 var(--ui);margin-top:10px;max-width:30em">${esc(story.moral || '')}</div></div>`;
    if (voice && story.moral) speak(story.moral, {});
    onDone?.(story);
  }
  function pause() { tok++; playing = false; stopSpeaking(); talk(null); paintBtn(); }
  function paintBtn() {
    if (playing !== !!screenOff) { if (screenOff) { screenOff(); screenOff = null; } else screenOff = keepScreenOn(); }
    playBtn.innerHTML = playing ? `${icon('pause')} Pause` : `${icon('play')} ${scene || !ttl.classList.contains('hidden') ? 'Play' : 'Play story'}`; }

  playBtn.onclick = () => (playing ? pause() : play(ttl.classList.contains('hidden') ? scene : 0));
  $('.t-next').onclick = () => { const p = playing; pause(); show(Math.min(total - 1, scene + 1)); if (p) play(scene); };
  $('.t-prev').onclick = () => { const p = playing; pause(); show(Math.max(0, scene - 1)); if (p) play(scene); };
  $('.t-voice').onclick = (e) => { voice = !voice && ttsAvailable(); e.currentTarget.classList.toggle('on', voice); e.currentTarget.innerHTML = icon(voice ? 'volume' : 'mute'); if (!voice) stopSpeaking(); };
  if (autoplay) play(0);
  return { destroy() { pause(); }, play: () => play(0) };
}

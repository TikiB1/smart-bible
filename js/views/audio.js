// Audio Bible: chapter-by-chapter narration with voice choice, speed, the words lit up as they are read,
// a sleep timer, listening bookmarks, and play that keeps going chapter after chapter.
// The reading itself lives in player.js, so it carries on while you browse or turn the screen off.
import { S, setPref, local, on } from '../state.js';
import { api } from '../api.js';
import { $, esc, icon, toast } from '../ui.js';
import { BOOKS, CANON } from '../books.js';
import { getChapter, refLabel, chaptersOf } from '../bibledata.js';
import { listVoices, ttsAvailable } from '../tts.js';
import * as player from '../player.js';
import { mountSoundCard } from '../soundout.js';
import { passagePicker } from './pickers.js';

let sleepChoice = '0';

export default async function audio(el, ctx) {
  ctx.title('Audio Bible', 'Listen to the Word');
  const saved = local.get('audioSpot', null);
  const now = player.state();
  const at = now.active && now.spot.kind === 'bible' ? { book: now.spot.id, ch: now.spot.ch } : saved || {};
  el.innerHTML = `<div class="view-head"><h1>Audio Bible</h1><p>Listen anywhere.</p></div>
    ${ttsAvailable() ? '' : '<div class="notice err">This device has no reading voice. On Android, install "Speech Services by Google"; on Windows, add a voice in Settings → Time & language → Speech.</div>'}
    <div class="card player">
      <div class="pp"></div>
      <div class="now-ref script" style="text-align:center;font-size:44px"></div>
      <div class="now-text"></div>
      <div class="progress"><i style="width:0%"></i></div>
      <div class="big">
        <button type="button" class="icon-btn prevc" aria-label="Previous chapter" title="Previous chapter">${icon('prev')}</button>
        <button type="button" class="icon-btn back" aria-label="Back one verse" title="Back one verse">${icon('left')}</button>
        <button type="button" class="icon-btn main play" aria-label="Play">${icon('play')}</button>
        <button type="button" class="icon-btn fwd" aria-label="Forward one verse" title="Forward one verse">${icon('right')}</button>
        <button type="button" class="icon-btn nextc" aria-label="Next chapter" title="Next chapter">${icon('next')}</button>
      </div>
      <div class="row" style="justify-content:center">
        <label class="row" style="gap:6px">Speed <select class="rate" style="width:auto">${[...new Set([0.7, 0.8, 0.9, 1, 1.1, 1.25, 1.5, S.prefs.ttsRate])].sort((a, b) => a - b).map(r => `<option value="${r}" ${r === S.prefs.ttsRate ? 'selected' : ''}>${r}×</option>`).join('')}</select></label>
        <label class="row" style="gap:6px">Voice <select class="voice" style="width:auto;max-width:220px"><option value="">Default voice</option></select></label>
        <label class="row" style="gap:6px">Sleep <select class="sleep" style="width:auto">${[['0', 'Off'], ['15', '15 min'], ['30', '30 min'], ['60', '1 hour'], ['end', 'End of chapter']].map(([v, t]) => `<option value="${v}" ${v === sleepChoice ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      </div>
      <div class="row" style="justify-content:center"><label class="check"><input type="checkbox" class="cont" ${S.prefs.ttsContinue ? 'checked' : ''}> Keep going to the next chapter</label>
        <button type="button" class="btn sm ghost mark">${icon('bookmark')} Bookmark this spot</button></div>
    </div>
    <div class="sound"></div>
    <div class="sec-title">Listening bookmarks</div><div class="list marks"></div>
    <p class="dim">${S.native && S.native.kind !== 'desktop' ? 'Tip: reading keeps going with the screen off or while you use other apps.' : 'Tip: in a phone’s web browser, reading can stop when the screen turns off. The Smart Bible phone app keeps going.'} The music gets softer while the Bible is being read.</p>`;

  const nowRef = $('.now-ref', el), nowText = $('.now-text', el), bar = $('.progress i', el), playBtn = $('.play', el);
  // the chapter picked on screen; the player may be reading something else (a library book, for example)
  const picker = passagePicker($('.pp', el), { withVerses: false, book: at.book, ch: at.ch, onChange: (p) => { if (player.state().playing) begin(p, 0); else { player.stop(); showChapter(p); } } });
  const begin = (p, i) => player.play({ kind: 'bible', id: p.book, ch: p.ch }, { i });
  const savedSpot = (p) => (saved && saved.book === p.book && saved.ch === p.ch ? saved.i || 0 : 0);
  const stopCard = mountSoundCard($('.sound', el));

  listVoices().then(vs => {
    $('.voice', el).innerHTML = '<option value="">Default voice</option>' + vs.map(v => `<option value="${esc(v.id)}" ${v.id === S.prefs.ttsVoice ? 'selected' : ''}>${esc(v.name)}</option>`).join('');
  }).catch(() => {});
  $('.voice', el).onchange = (e) => setPref('ttsVoice', e.target.value);
  $('.rate', el).onchange = (e) => setPref('ttsRate', +e.target.value);
  $('.cont', el).onchange = (e) => setPref('ttsContinue', e.target.checked);

  async function showChapter({ book, ch }, i = 0) {
    nowRef.textContent = refLabel(book, ch);
    bar.style.width = '0%';
    try { const { v } = await getChapter({ tr: S.prefs.tr, book, ch, order: S.prefs.order }); if (!player.state().active) nowText.innerHTML = v[i] ? esc(v[i][1]) : ''; } catch (e) { nowText.textContent = e.message; }
  }

  let words = [], shown = '';
  function paint(s) {
    playBtn.innerHTML = icon(s.playing ? 'pause' : 'play');
    playBtn.setAttribute('aria-label', s.playing ? 'Pause' : 'Play');
    if (!s.active) return;
    nowRef.textContent = s.label + (s.verse ? `:${s.verse}` : '');
    bar.style.width = `${Math.round((s.i / Math.max(1, s.v.length)) * 100)}%`;
    if (s.spot.kind === 'bible') { const p = picker.get(); if (p.book !== s.spot.id || p.ch !== s.spot.ch) picker.set({ book: s.spot.id, ch: s.spot.ch }); }
    const text = s.v[Math.min(s.i, s.v.length - 1)]?.[1] || '', key = `${s.label}:${s.i}`;
    if (key === shown) return;
    shown = key;
    words = text.split(/(\s+)/);
    nowText.innerHTML = words.map((w, k) => (/\S/.test(w) ? `<span class="w" data-k="${k}">${esc(w)}</span>` : w)).join('');
  }
  const offPlayer = on('player', paint);
  const offWord = on('player-word', ({ at: charAt }) => {
    let pos = 0, idx = -1;
    for (let k = 0; k < words.length; k++) { if (pos >= charAt) { idx = k; break; } pos += words[k].length; }
    nowText.querySelector('.w.on')?.classList.remove('on');
    if (charAt >= 0) nowText.querySelector(`.w[data-k="${idx}"]`)?.classList.add('on');
  });

  playBtn.onclick = () => {
    const s = player.state();
    if (s.playing) player.pause();
    else if (s.active) player.resume();
    else { const p = picker.get(); begin(p, savedSpot(p)); }
  };
  $('.back', el).onclick = () => player.verse(-1);
  $('.fwd', el).onclick = () => player.verse(1);
  const chStep = (d) => {
    if (player.state().playing) { player.chapter(d); return; }
    player.stop();
    const p = picker.get(), ids = BOOKS.map(b => b.id);
    let bi = ids.indexOf(p.book), ch = p.ch + d;
    if (ch < 1) { bi = (bi - 1 + ids.length) % ids.length; ch = chaptersOf(ids[bi]); } else if (ch > chaptersOf(p.book)) { bi = (bi + 1) % ids.length; ch = 1; }
    picker.set({ book: ids[bi], ch }); showChapter({ book: ids[bi], ch });
  };
  $('.prevc', el).onclick = () => chStep(-1);
  $('.nextc', el).onclick = () => chStep(1);
  $('.sleep', el).onchange = (e) => {
    sleepChoice = e.target.value;
    player.sleep(sleepChoice === 'end' ? 'end' : +sleepChoice);
    if (sleepChoice === 'end') toast('Will stop at the end of this chapter.');
    else if (+sleepChoice) toast(`Will stop in ${sleepChoice} minutes.`);
  };

  // listening bookmarks (saved with your other bookmarks)
  const marks = $('.marks', el);
  async function loadMarks() {
    try {
      const r = await api('/api/bookmarks');
      const list = r.items.filter(b => b.color === 'audio');
      marks.innerHTML = list.length ? list.map(b => `<div class="item"><span class="avatar">${icon('volume')}</span><span class="grow"><span class="t">${esc(b.label)}</span></span><button type="button" class="btn sm" data-play="${esc(b.ref)}">Play</button><button type="button" class="icon-btn" data-del="${b.id}" aria-label="Delete">${icon('trash')}</button></div>`).join('') : '<p class="dim">No listening bookmarks yet.</p>';
    } catch (e) { marks.innerHTML = `<p class="dim">${esc(e.message)}</p>`; }
  }
  marks.onclick = async (e) => {
    const p = e.target.closest('[data-play]'), d = e.target.closest('[data-del]');
    if (p) {
      const [id, c, v] = p.dataset.play.split('.');
      player.play({ kind: CANON.some(x => x.id === id) ? 'canon' : 'bible', id, ch: +c }, { i: Math.max(0, (+v || 1) - 1) });
    }
    if (d) { await api(`/api/bookmarks/${d.dataset.del}`, { method: 'DELETE' }).catch(() => {}); loadMarks(); }
  };
  $('.mark', el).onclick = async () => {
    const s = player.state(), p = picker.get();
    const id = s.active ? s.spot.id : p.book, ch = s.active ? s.spot.ch : p.ch, n = s.verse || 1;
    try { await api('/api/bookmarks', { method: 'POST', body: { ref: `${id}.${ch}.${n}`, label: `${s.active ? s.label : refLabel(id, ch)}:${n}`, tr: S.prefs.tr, color: 'audio' } }); toast('Bookmarked.', 'ok'); loadMarks(); }
    catch (e) { toast(e.message, 'err'); }
  };
  loadMarks();

  if (now.active) paint(now); else { const p = picker.get(); showChapter(p, savedSpot(p)); }
  const offVoice = on('voice', ({ cmd }) => {
    if (cmd === 'read' && !player.state().playing) playBtn.click();
    else if (cmd === 'stop') player.pause();
    else if (cmd === 'next') chStep(1);
    else if (cmd === 'prev') chStep(-1);
  });
  return () => { offVoice(); offPlayer(); offWord(); stopCard(); };
}

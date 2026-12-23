// The Live Church page: large captions of what the preacher says, the passage with the verse highlighted, and everything
// that was mentioned, ready to keep or send. The listening itself is in ear.js, so it goes on while you look at other pages.
import { S, on, local, setPref } from '../state.js';
import { api } from '../api.js';
import { $, $$, esc, icon, toast, buzz, confirmBox, shareText, debounce } from '../ui.js';
import { refHash, parseRef } from '../refparser.js';
import { passage } from '../bibledata.js';
import { speechPrivacy } from '../speech.js';
import { ttsAvailable } from '../tts.js';
import * as music from '../music.js';
import * as player from '../player.js';
import * as ear from '../ear.js';
import { versesHtml } from './bible.js';

const clock = (t) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

export default async function live(el, ctx) {
  ctx.title('Live Church', 'It listens to the preacher and opens each passage');
  const releaseMusic = music.hold('live');                // the gospel music stays off on this page
  const st = ear.live();
  el.innerHTML = `<div class="view-head"><h1>Live Church</h1><p>Your ${S.native?.kind === 'desktop' ? 'computer' : 'phone'} listens to the preacher and opens each passage.</p></div>
    <div class="card gold stack">
      <div class="row"><button type="button" class="btn lg mic"></button><div class="meter" aria-hidden="true">${'<i></i>'.repeat(14)}</div><span class="spacer"></span><span class="pill live on-air hidden">● LISTENING</span></div>
      <div class="heard dim" aria-live="polite"></div>
      <div class="row"><input type="text" class="manual" placeholder="Or type a passage, e.g. Romans 8:28" aria-label="Type a passage" style="flex:1 1 200px;width:auto"><button type="button" class="btn send">${icon('right')} Show it</button></div></div>
    <div class="card stack"><div class="live-ref"></div><div class="live-verse reader blocks" style="max-height:62vh;overflow:auto;position:relative;text-align:left"></div>
      <div class="row pas hidden" style="justify-content:center"><button type="button" class="icon-btn vprev" title="Previous verse" aria-label="Previous verse">${icon('up')}</button><button type="button" class="icon-btn vnext" title="Next verse" aria-label="Next verse">${icon('down')}</button>
        <a class="btn sm ghost open" href="#/bible">${icon('bookOpen')} Open in my Bible</a></div></div>
    <div class="captions ${S.prefs.captionLight ? 'light' : ''}" style="--cs:${S.prefs.captionSize}"></div>
    <div class="card stack"><div class="row between"><b>Passages from this service</b><button type="button" class="btn sm ghost newlist">${icon('refresh')} Start a new list</button></div><div class="row chips"></div>
      <label class="field"><span>My notes</span><textarea rows="3" class="mynotes" maxlength="8000" placeholder="What is God saying to you today?">${esc(local.get('serviceNotes', ''))}</textarea></label>
      <div class="row"><button type="button" class="btn gold keep">${icon('check')} Keep in my journal</button><button type="button" class="btn sendall">${icon('share')} Send</button></div></div>
    <div class="card stack"><label class="row" style="gap:8px">${icon('type')} Caption size <input type="range" class="cs" min="20" max="64" value="${S.prefs.captionSize}" style="flex:1"></label>
      <div class="row"><label class="check"><input type="checkbox" class="lt" ${S.prefs.captionLight ? 'checked' : ''}> Black on white</label><label class="check"><input type="checkbox" class="vb" ${S.prefs.vibrate ? 'checked' : ''}> Vibrate on a new passage</label>
      ${ttsAvailable() ? `<label class="check"><input type="checkbox" class="rd" ${S.prefs.liveRead ? 'checked' : ''}> Read each passage to me (headphones)</label>` : ''}
      <label class="check"><input type="checkbox" class="at" ${S.prefs.liveAuto ? 'checked' : ''}> Start by itself at service times</label></div>
      <small class="dim">${esc(speechPrivacy())} <a href="#/settings?tab=Live%20Church">Set the service times</a></small></div>`;

  const refEl = $('.live-ref', el), verseEl = $('.live-verse', el), caps = $('.captions', el), openBtn = $('.open', el), micBtn = $('.mic', el), heard = $('.heard', el), pas = $('.pas', el);

  // ---- the passage ----
  let shown = '', turn = 0;
  async function drawRef(fresh) {
    const r = ear.live().current, mine = ++turn;
    pas.classList.toggle('hidden', !r);
    if (!r) { shown = ''; refEl.textContent = 'Waiting for the first passage…'; verseEl.innerHTML = ''; return; }
    refEl.textContent = r.label; openBtn.href = refHash(r);
    const place = `${r.book || r.canon} ${r.ch}`;
    if (place !== shown) {
      try { const all = await passage({ ...r, from: 0, to: 0 }, S.prefs.tr); if (mine !== turn) return; verseEl.innerHTML = versesHtml(all); shown = place; }
      catch (e) { if (mine === turn) verseEl.innerHTML = `<p class="dim">${esc(e.message)}</p>`; return; }
    }
    mark();
    if (fresh) { readPassage(); refEl.style.animation = 'none'; void refEl.offsetWidth; refEl.style.animation = 'flash 1.2s'; }
  }
  function mark() {
    const { current: r, verse: n } = ear.live();
    $$('.v.target', verseEl).forEach(x => x.classList.remove('target'));
    if (!r) return;
    if (!n) { verseEl.scrollTop = 0; return; }
    const to = n === r.from ? Math.max(n, r.to || n) : n;
    for (let k = n; k <= to; k++) verseEl.querySelector(`.v[data-n="${k}"]`)?.classList.add('target');
    const v = verseEl.querySelector(`.v[data-n="${n}"]`);
    if (v) verseEl.scrollTo({ top: v.offsetTop - verseEl.clientHeight / 3, behavior: S.prefs.reduceMotion ? 'auto' : 'smooth' });
  }
  // Quiet listening: each passage is read into this person's headphones, never out loud in the sanctuary.
  const quietEars = async () => { try { return (await S.native.audioOutput()).kind !== 'phone'; } catch { return true; } };
  async function readPassage() {
    const r = ear.live().current;
    if (!r || !S.prefs.liveRead || !ttsAvailable()) return;
    if (S.native?.audioOutput && !(await quietEars())) {
      setPref('liveRead', false); const box = $('.rd', el); if (box) box.checked = false;
      toast('Connect your headphones first, so it does not play out loud in church.', 'err', 6000);
      return;
    }
    const n = r.from || 1;
    player.play(r.canon ? { kind: 'canon', id: r.canon, ch: r.ch } : { kind: 'bible', id: r.book, ch: r.ch, tr: S.prefs.tr }, { i: n - 1, end: r.from ? r.to || n : 0, from: 'live' });
  }

  // ---- listening ----
  function drawState() {
    const { on: listening, hearing, error } = ear.live();
    micBtn.innerHTML = listening ? `${icon('micOff')} Stop listening` : `${icon('mic')} Start listening`;
    micBtn.classList.toggle('gold', !listening); micBtn.classList.toggle('danger', listening);
    $('.on-air', el).classList.toggle('hidden', !hearing);
    if (!listening) heard.textContent = error || 'Tap Start listening when church begins. It hears “Turn to John chapter 3, verse 16” and opens it for you.';
    else if (!hearing) heard.textContent = 'Turning on the microphone…';
    else drawWords();
  }
  function drawWords() {
    const { partial, lines, hearing } = ear.live();
    caps.innerHTML = lines.slice(-3).map(l => `<span>${esc(l)}</span>`).join(' ') + (partial ? ` <span class="interim">${esc(partial)}</span>` : '') || `<span class="dim">${hearing ? 'Listening…' : 'The preacher’s words appear here in large letters.'}</span>`;
    caps.scrollTop = caps.scrollHeight;
    if (hearing) heard.textContent = partial ? `Hearing: ${partial}` : 'Listening. When a passage is mentioned, it opens here.';
  }
  function drawList() {
    const { passages } = ear.live();
    $('.chips', el).innerHTML = passages.length ? passages.map((p, i) => `<button type="button" class="btn sm ghost" data-p="${i}">${esc(p.label)} <small class="dim">${clock(p.at)}</small></button>`).join('') : '<span class="dim">Every passage that is mentioned is listed here.</span>';
    $('.newlist', el).classList.toggle('hidden', !passages.length);
  }
  const bars = $$('.meter i', el);
  const meter = setInterval(() => { const talk = ear.isTalking(), l = ear.live().hearing; bars.forEach(b => { b.style.height = `${talk ? 15 + Math.random() * 85 : l ? 12 + Math.random() * 10 : 8}%`; }); }, 130);

  micBtn.onclick = () => { if (ear.live().on) ear.stop(); else ear.start(); };
  const manual = () => { const r = parseRef($('.manual', el).value); if (!r) { toast('Type a passage like John 3:16.', 'err'); return; } $('.manual', el).value = ''; ear.show(r, 'typed'); };
  $('.send', el).onclick = manual;
  $('.manual', el).onkeydown = (e) => { if (e.key === 'Enter') manual(); };
  $('.vnext', el).onclick = () => ear.verse((ear.live().verse || 0) + 1);
  $('.vprev', el).onclick = () => ear.verse((ear.live().verse || 2) - 1);
  $('.chips', el).onclick = (e) => { const b = e.target.closest('[data-p]'); const p = b && ear.live().passages[+b.dataset.p]; if (p) ear.show(p); };
  $('.newlist', el).onclick = async () => { if (await confirmBox('Clear this list of passages and your notes for this service?', { ok: 'Start a new list' })) { ear.fresh(); local.del('serviceNotes'); $('.mynotes', el).value = ''; } };
  const notes = $('.mynotes', el);
  notes.oninput = debounce(() => local.set('serviceNotes', notes.value), 400);
  const whole = () => ear.serviceNotes(notes.value.trim());
  $('.keep', el).onclick = async () => {
    if (!ear.live().passages.length && !notes.value.trim()) { toast('There is nothing to keep yet.', 'err'); return; }
    try { await api('/api/journal', { method: 'POST', body: { kind: 'sermon-notes', title: ear.serviceTitle(), body: whole() } }); toast('Kept in your journal, under Sermon notes.', 'ok', 5000, { label: 'Open', onClick: () => { location.hash = '#/journal'; } }); buzz(40); }
    catch (e) { toast(e.message, 'err'); }
  };
  $('.sendall', el).onclick = () => shareText({ title: ear.serviceTitle(), text: `${ear.serviceTitle()}\n\n${whole()}\n\nFrom Dr. Brinson's Smart Bible` });
  $('.cs', el).oninput = (e) => { setPref('captionSize', +e.target.value); caps.style.setProperty('--cs', e.target.value); };
  $('.lt', el).onchange = (e) => { setPref('captionLight', e.target.checked); caps.classList.toggle('light', e.target.checked); };
  $('.vb', el).onchange = (e) => setPref('vibrate', e.target.checked);
  $('.at', el).onchange = (e) => setPref('liveAuto', e.target.checked);
  $('.rd', el)?.addEventListener('change', (e) => { setPref('liveRead', e.target.checked); if (e.target.checked) readPassage(); else player.stop(); });

  const off = on('live', ({ what }) => {
    if (what === 'state') { drawState(); drawWords(); } else if (what === 'words') drawWords(); else if (what === 'verse') mark();
    if (what === 'ref') { drawRef(true); drawList(); }
    if (what === 'list') drawList();
  });
  drawState(); drawWords(); drawList(); drawRef(false);
  if (!st.on) ear.start({ auto: true });                   // it is ready the moment you open it
  return () => { off(); clearInterval(meter); releaseMusic(); if (player.state().from === 'live') player.stop(); };
}

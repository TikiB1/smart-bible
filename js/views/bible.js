// The Bible reader: any translation, chapter picker, highlights, bookmarks, notes, sharing, AI explanations,
// read-aloud with the verse lit up, and the removed chapters shown where Catholic Bibles have them.
import { S, on, setPref, local } from '../state.js';
import { api } from '../api.js';
import { $, $$, esc, icon, toast, modal, copyText, shareText, buzz, openExternal } from '../ui.js';
import { BOOKS, BOOK_BY_ID, TRANSLATIONS, LICENSED, DISPUTED } from '../books.js';
import { getChapter, chaptersOf, refLabel } from '../bibledata.js';
import * as player from '../player.js';
import { track } from '../dash.js';
import { aiInto } from '../aiui.js';
import { scroller } from '../layout.js';
import { parseRef, refHash } from '../refparser.js';

const COLORS = ['yellow', 'green', 'blue', 'pink', 'purple'];
export { chaptersOf, refLabel };

// Verse numbers in a chapter that the oldest manuscripts lack.
export function disputedFor(book, ch) {
  const out = new Map();
  for (const d of DISPUTED) {
    const m = d.ref.match(/^(\w+) (\d+):(\d+)(?:-(?:(\d+):)?(\d+))?$/);
    if (!m || m[1] !== book) continue;
    const c1 = +m[2], v1 = +m[3], c2 = m[4] ? +m[4] : c1, v2 = m[5] ? +m[5] : v1;
    if (ch < c1 || ch > c2) continue;
    for (let n = ch === c1 ? v1 : 1; n <= (ch === c2 ? v2 : 200); n++) out.set(n, d);
    if (d.ref === 'MRK 9:44' && ch === 9) out.set(46, d);
  }
  return out;
}

// A verse's text with the words of Jesus marked. `red` lists [start, end] places in the text; 1 means the whole verse.
function inked(text, red) {
  if (!red) return esc(text);
  let out = '', at = 0;
  for (const [a, b] of red === 1 ? [[0, text.length]] : red) { out += `${esc(text.slice(at, a))}<span class="jw">${esc(text.slice(a, b))}</span>`; at = b; }
  return out + esc(text.slice(at));
}

// Verses as HTML. Shared with the library's extra books and Live Church.
export function versesHtml(v, { heads, notes, addition, disputed, hl = {}, noted = new Set() } = {}) {
  const ins = new Map((notes || []).map(n => [n.after, n]));
  let out = '';
  for (const [n, text, red] of v) {
    if (heads?.[n]) out += `<span class="heads">${esc(heads[n])}</span>`;
    const cls = ['v', hl[n] ? `hl-${hl[n]}` : '', noted.has(n) ? 'has-note' : '', addition && n >= addition.from ? 'addition' : ''].filter(Boolean).join(' ');
    const mark = addition && n === addition.from ? '<span class="addition-mark">[Greek addition] </span>' : '';
    const dis = disputed?.get(n) ? `<sup class="addition-mark" title="${esc(disputed.get(n).title)}">†</sup>` : '';
    out += `<span class="${cls}" data-n="${n}">${mark}<span class="vn">${n}</span>${inked(text, red)}${dis} </span>`;
    const note = ins.get(n);
    if (note) out += `<span class="insert">${esc(note.text)}${note.canon ? ` <a href="#/canon/${esc(note.canon)}/1">Read it now ›</a>` : ''}</span>`;
  }
  return out;
}

function pickTranslation() {
  const list = TRANSLATIONS.map(t => `<option value="${t.id}" ${t.id === S.prefs.tr ? 'selected' : ''}>${esc(t.short)}</option>`).join('');
  const lic = LICENSED.map(t => `<option value="lic:${t.id}">${esc(t.id)} ↗</option>`).join('');
  return `<select class="tr-pick" aria-label="Translation" title="Translation">${list}<optgroup label="Licensed (opens partner site)">${lic}</optgroup></select>`;
}

export function bookPicker(onPick, { order = S.prefs.order } = {}) {
  const m = modal({
    title: 'Choose a book', wide: true,
    body: `<div class="tabbar"></div><div class="sec-title">Old Testament</div><div class="book-grid ot"></div><div class="sec-title">New Testament</div><div class="book-grid nt"></div><div class="chs hidden"></div>`,
  });
  const fill = (sel, t) => { $(sel, m.body).innerHTML = BOOKS.filter(b => b.t === t).map(b => `<button type="button" class="book-btn" data-b="${b.id}">${esc(b.name)}<small>${chaptersOf(b.id, order)} chapters</small></button>`).join(''); };
  fill('.ot', 'OT'); fill('.nt', 'NT');
  $('.tabbar', m.body).remove();
  m.body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-b]');
    if (b) {
      const id = b.dataset.b, n = chaptersOf(id, order);
      if (n === 1) { m.close(); onPick(id, 1); return; }
      const box = $('.chs', m.body);
      box.classList.remove('hidden');
      box.innerHTML = `<div class="sec-title">${esc(BOOK_BY_ID[id].name)}: choose a chapter</div><div class="ch-grid">${Array.from({ length: n }, (_, i) => `<button type="button" data-c="${i + 1}" data-id="${id}">${i + 1}</button>`).join('')}</div>`;
      box.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    const c = e.target.closest('[data-c]');
    if (c) { m.close(); onPick(c.dataset.id, +c.dataset.c); }
  });
  return m;
}

export default async function bible(el, ctx) {
  let [book, chs] = ctx.params;
  if (!book) {
    location.replace(local.get('lastBible', null)?.hash || '#/bible/GEN/1');
    return;
  }
  book = String(book).toUpperCase();
  if (!BOOK_BY_ID[book] || BOOK_BY_ID[book].t === 'AP') { location.replace('#/library'); return; }
  const order = S.prefs.order;
  const total = chaptersOf(book, order);
  const ch = Math.min(Math.max(1, parseInt(chs, 10) || 1), total);
  const [va, vb] = String(ctx.query.get('v') || '').split('-').map(n => parseInt(n, 10) || 0);
  const tr = ctx.query.get('tr') || S.prefs.tr || 'kjv';
  const key = `${book}.${ch}.`;
  const label = refLabel(book, ch);
  ctx.title(label, TRANSLATIONS.find(t => t.id === tr)?.name || '');

  el.innerHTML = `
    <div class="view-head"><h1>${esc(label)}</h1></div>
    <div class="reader-bar">
      <button type="button" class="btn sm pick">${icon('book')} ${esc(label)}</button>
      ${pickTranslation()}
      <a class="icon-btn" href="#/search" title="Find words in the Bible" aria-label="Find words in the Bible">${icon('search')}</a>
      <span class="spacer"></span>
      <button type="button" class="icon-btn prev" title="Previous chapter" aria-label="Previous chapter">${icon('left')}</button>
      <button type="button" class="icon-btn listen" title="Read it to me" aria-label="Read it to me">${icon('volume')}</button>
      <button type="button" class="icon-btn explain" title="Explain this chapter" aria-label="Explain this chapter">${icon('sparkle')}</button>
      <button type="button" class="icon-btn size" title="Text size and layout" aria-label="Text size and layout">${icon('type')}</button>
      <button type="button" class="icon-btn next" title="Next chapter" aria-label="Next chapter">${icon('right')}</button>
    </div>
    <div class="card"><div class="reader ${S.prefs.readerFont === 'sans' ? 'sans' : ''} ${S.prefs.readerBlocks === false ? '' : 'blocks'}"><div class="loading"><span class="spin"></span>Opening ${esc(label)}…</div></div></div>
    <div class="row between chapter-nav">
      <button type="button" class="btn ghost prev2">${icon('left')} Previous</button>
      <button type="button" class="btn ghost done-read">${icon('check')} I read this chapter</button>
      <button type="button" class="btn ghost next2">Next ${icon('right')}</button>
    </div>
    <div class="verse-tools hidden"></div>`;
  $('.tr-pick', el).value = tr;
  const reader = $('.reader', el);
  const tools = $('.verse-tools', el);
  const sel = new Set();
  let data = null, hl = {}, notes = new Map(), timers = [];
  const spot = { kind: 'bible', id: book, ch, tr };
  const reading = () => { const p = player.state(); return player.sameSpot(p.spot, spot) ? p : null; };

  const go = (b, c, extra = '') => { location.hash = `#/bible/${b}/${c}${extra}`; };
  const step = (d) => {
    if (reading()?.playing) { player.chapter(d); return; }      // keep reading in the next chapter; the page follows
    const all = BOOKS.map(b => b.id);
    let i = all.indexOf(book), c = ch + d;
    if (c < 1) { i = (i - 1 + all.length) % all.length; c = chaptersOf(all[i]); }
    else if (c > total) { i = (i + 1) % all.length; c = 1; }
    go(all[i], c);
  };
  $('.prev', el).onclick = $('.prev2', el).onclick = () => step(-1);
  $('.next', el).onclick = $('.next2', el).onclick = () => step(1);
  $('.pick', el).onclick = () => bookPicker((b, c) => go(b, c));
  $('.tr-pick', el).onchange = (e) => {
    const v = e.target.value;
    if (v.startsWith('lic:')) {
      e.target.value = tr;
      const id = v.slice(4);
      openExternal(`https://www.biblegateway.com/passage/?search=${encodeURIComponent(`${BOOK_BY_ID[book].name} ${ch}`)}&version=${id}`);
      toast(`${id} is copyrighted, so it opens on the publisher's partner site.`, '', 5000);
      return;
    }
    setPref('tr', v);
    location.hash = `#/bible/${book}/${ch}`;
  };
  $('.size', el).onclick = () => textSettings(reader);
  $('.explain', el).onclick = () => explain(sel.size ? selectionRef() : { a: 0, b: 0 });
  $('.done-read', el).onclick = () => { track('read', key.slice(0, -1)); toast('Marked as read. Keep it up!', 'ok'); buzz(40); };

  try {
    data = await getChapter({ tr, book, ch, order });
  } catch (e) {
    reader.innerHTML = `<div class="empty">${icon('wifi')}<h3>This chapter is not available right now</h3><p>${esc(e.message)}</p>${tr !== 'kjv' ? '<button type="button" class="btn gold kjv">Read it in the King James Version</button>' : ''}</div>`;
    $('.kjv', reader)?.addEventListener('click', () => { setPref('tr', 'kjv'); location.hash = `#/bible/${book}/${ch}`; });
    return;
  }

  const disputed = disputedFor(book, ch);
  function paint() {
    const noted = new Set([...notes.keys()]);
    reader.innerHTML = `<div class="ch-head"><h2>${esc(label)}</h2><div class="src">${esc(TRANSLATIONS.find(t => t.id === tr)?.name || tr.toUpperCase())}${data.source ? ` • ${esc(data.source)}` : ''}</div></div>
      ${data.title ? `<p class="ch-title">${esc(data.title)}</p>` : ''}
      ${versesHtml(data.v, { heads: data.heads, notes: data.notes, addition: data.addition, disputed, hl, noted })}
      ${disputed.size ? `<p class="dim" style="font-family:var(--ui)">† ${[...new Set(disputed.values())].map(d => `<b>${esc(d.title)}:</b> ${esc(d.note)}`).join(' ')}</p>` : ''}`;
    for (const n of sel) reader.querySelector(`.v[data-n="${n}"]`)?.classList.add('sel');
    if (va) for (let n = va; n <= (vb || va); n++) reader.querySelector(`.v[data-n="${n}"]`)?.classList.add('target');    // stays marked when highlights and notes arrive
    followReading(false);
  }
  paint();

  // this person's highlights and notes
  Promise.allSettled([api(`/api/highlights?prefix=${encodeURIComponent(key)}`), api(`/api/notes?ref=${encodeURIComponent(key)}`)]).then(([h, n]) => {
    if (h.status === 'fulfilled') hl = Object.fromEntries(h.value.items.map(x => [+x.ref.split('.')[2], x.color]));
    if (n.status === 'fulfilled') notes = new Map(n.value.items.filter(x => x.ref.startsWith(key)).map(x => [+x.ref.split('.')[2], x]));
    if (h.status === 'fulfilled' || n.status === 'fulfilled') paint();
  });

  const here = { hash: `#/bible/${book}/${ch}`, label };
  local.set('lastRead', here);
  local.set('lastBible', here); // "Open Bible" comes back here, even after reading Enoch or another library book
  timers.push(setTimeout(() => track('read', key.slice(0, -1)), 45000));

  // jump to the requested verses
  if (va) {
    requestAnimationFrame(() => reader.querySelector(`.v[data-n="${va}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }));
  }

  // ---------- selecting verses ----------
  reader.addEventListener('click', (e) => {
    const v = e.target.closest('.v');
    if (!v || e.target.closest('a')) return;
    const n = +v.dataset.n;
    if (sel.has(n)) { sel.delete(n); v.classList.remove('sel'); } else { sel.add(n); v.classList.add('sel'); }
    drawTools();
  });

  function selectionRef() {
    const ns = [...sel].sort((x, y) => x - y);
    return { a: ns[0], b: ns[ns.length - 1], ns };
  }
  function selectedText() {
    const { ns } = selectionRef();
    return ns.map(n => data.v.find(x => x[0] === n)?.[1] || '').join(' ');
  }
  function drawTools() {
    if (!sel.size) { tools.classList.add('hidden'); return; }
    const { a, b } = selectionRef();
    tools.classList.remove('hidden');
    tools.innerHTML = `<b style="align-self:center">${esc(refLabel(book, ch, a, b))}</b>
      ${COLORS.map(c => `<button type="button" class="swatch ${c}" data-hl="${c}" title="Highlight ${c}" aria-label="Highlight ${c}"></button>`).join('')}
      <button type="button" class="swatch none" data-hl="" title="Remove highlight" aria-label="Remove highlight"></button>
      <button type="button" class="btn sm" data-t="bookmark">${icon('bookmark')} Bookmark</button>
      <button type="button" class="btn sm" data-t="note">${icon('pen')} Note</button>
      <button type="button" class="btn sm" data-t="copy">${icon('copy')} Copy</button>
      <button type="button" class="btn sm" data-t="share">${icon('share')} Share</button>
      <button type="button" class="btn sm" data-t="explain">${icon('sparkle')} Explain</button>
      <button type="button" class="btn sm" data-t="listen">${icon('volume')} Listen</button>
      <button type="button" class="icon-btn" data-t="clear" title="Clear selection" aria-label="Clear selection">${icon('x')}</button>`;
  }
  tools.addEventListener('click', async (e) => {
    const h = e.target.closest('[data-hl]');
    const t = e.target.closest('[data-t]')?.dataset.t;
    const { a, b, ns } = sel.size ? selectionRef() : {};
    const ref = sel.size ? refLabel(book, ch, a, b) : '';
    if (h) {
      const color = h.dataset.hl;
      for (const n of ns) { if (color) hl[n] = color; else delete hl[n]; }
      paint();
      try { await Promise.all(ns.map(n => api('/api/highlights', { method: 'PUT', body: { ref: `${key}${n}`, color } }))); }
      catch (err) { toast(err.message, 'err'); }
      return;
    }
    if (t === 'clear') { sel.clear(); paint(); drawTools(); return; }
    if (t === 'copy') { copyText(`“${selectedText()}” ${ref} (${tr.toUpperCase()})`); return; }
    if (t === 'share') { shareText({ title: ref, text: `“${selectedText()}”\n— ${ref} (${tr.toUpperCase()})\nShared from Dr. Brinson's Smart Bible` }); return; }
    if (t === 'explain') { explain({ a, b }); return; }
    if (t === 'listen') { player.play(spot, { i: data.v.findIndex(x => x[0] === a), end: b, from: 'reader' }); return; }
    if (t === 'bookmark') {
      try { await api('/api/bookmarks', { method: 'POST', body: { ref: `${key}${a}${b !== a ? '-' + b : ''}`, label: ref, tr } }); toast(`Bookmarked ${ref}.`, 'ok'); buzz(30); }
      catch (err) { toast(err.message, 'err'); }
      return;
    }
    if (t === 'note') editNote(a, ref);
  });

  function editNote(n, ref) {
    const existing = notes.get(n);
    const m = modal({
      title: `Note on ${ref}`,
      body: `<blockquote class="serif" style="margin:0;font-size:1.05em">${esc(selectedText())}</blockquote>
        <textarea rows="6" placeholder="What is God showing you here?">${esc(existing?.body || '')}</textarea>`,
      actions: [
        ...(existing ? [{ label: 'Delete', kind: 'danger', onClick: async () => { await api(`/api/notes/${existing.id}`, { method: 'DELETE' }); notes.delete(n); paint(); } }] : []),
        { label: 'Cancel' },
        { label: 'Save note', kind: 'gold', onClick: async (body) => {
          const text = $('textarea', body).value.trim();
          if (!text) { toast('Write something first.', 'err'); return false; }
          if (existing) { await api(`/api/notes/${existing.id}`, { method: 'PUT', body: { title: ref, body: text } }); existing.body = text; }
          else { const r = await api('/api/notes', { method: 'POST', body: { ref: `${key}${n}`, title: ref, body: text } }); notes.set(n, { id: r.id, ref: `${key}${n}`, body: text }); }
          paint(); toast('Note saved.', 'ok');
        } },
      ],
    });
    import('../speech.js').then(({ wireDictation, speechSupported }) => {
      if (!speechSupported()) return;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'btn sm ghost'; b.innerHTML = `${icon('mic')} Speak your note`;
      $('textarea', m.body).after(b);
      wireDictation($('textarea', m.body), b);
    });
  }

  function explain({ a, b }) {
    const ref = refLabel(book, ch, a, b);
    const text = a ? data.v.filter(x => x[0] >= a && x[0] <= b).map(x => `${x[0]} ${x[1]}`).join('\n') : data.v.map(x => `${x[0]} ${x[1]}`).join('\n');
    const m = modal({ title: `Study ${ref}`, wide: true, body: `<div class="tabbar"></div><div class="out"></div>` });
    const kinds = [['explain', 'Explain'], ['context', 'History & context'], ['application', 'Live it out'], ['crossrefs', 'Cross-references']];
    const out = $('.out', m.body);
    const run = async (i) => {
      const task = kinds[i][0];
      const r = await aiInto(out, task, { ref, text: text.slice(0, 13000), tr: tr.toUpperCase() });
      if (r?.json?.refs) out.innerHTML = `<div class="list">${r.json.refs.map(x => `<a class="item" href="${refToHash(x.ref)}"><span class="grow"><span class="t">${esc(x.ref)}</span><span class="s"> ${esc(x.why)}</span></span>${icon('right')}</a>`).join('')}</div>`;
      if (r) track('study', ref);
    };
    import('../ui.js').then(({ tabs }) => tabs($('.tabbar', m.body), kinds.map(k => k[1]), run));
    m.body.addEventListener('click', (e) => { if (e.target.closest('a.item')) m.close(); });
    run(0);
  }

  // ---------- read aloud: the verse being read lights up, and the page moves on with the reading ----------
  let mine = !!reading();
  function followReading(scroll = true) {
    const p = reading();
    $('.listen', el).classList.toggle('on', !!p?.playing);
    $$('.v.speaking', reader).forEach(x => x.classList.remove('speaking'));
    if (!p?.playing) return;
    const v = reader.querySelector(`.v[data-n="${p.verse}"]`);
    v?.classList.add('speaking');
    if (scroll && S.prefs.ttsFollow) v?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  const offPlayer = on('player', (p) => {
    if (mine && p.active && p.from === 'reader' && p.playing && !player.sameSpot(p.spot, spot)) { location.hash = player.spotHash(p.spot); return; }
    mine = !!reading();
    followReading();
  });
  const listen = () => {
    const p = reading();
    if (p && !p.playing && p.i > 0 && !p.end) player.resume();     // paused in this chapter: go on from there
    else player.play(spot, { from: 'reader' });
  };
  $('.listen', el).onclick = () => { if (reading()?.playing) player.pause(); else listen(); };

  const offVoice = on('voice', ({ cmd, from, to }) => {
    if (cmd === 'read' && from) player.play(spot, { i: Math.max(0, data.v.findIndex(x => x[0] === from)), end: to, from: 'reader' });
    else if (cmd === 'read') listen();
    else if (cmd === 'stop') player.pause();
    else if (cmd === 'next') step(1);
    else if (cmd === 'prev') step(-1);
  });
  const keys = (e) => {
    if (e.target.closest('input,textarea,select,[contenteditable]')) return;
    if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1);
  };
  document.addEventListener('keydown', keys);

  // swipe between chapters on touch screens
  let sx = 0, sy = 0;
  const ts = (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; };
  const te = (e) => { const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy; if (Math.abs(dx) > 90 && Math.abs(dx) > Math.abs(dy) * 2) step(dx < 0 ? 1 : -1); };
  reader.addEventListener('touchstart', ts, { passive: true });
  reader.addEventListener('touchend', te, { passive: true });

  return () => {
    timers.forEach(clearTimeout); offVoice(); offPlayer(); document.removeEventListener('keydown', keys);
    if (reading()?.from === 'reader') player.pause();       // the Audio Bible keeps going while you browse
  };
}

// "John 3:16-18", "1 John 4:8" or "Sirach 2:1" → app link (falls back to the library)
export function refToHash(s) {
  const r = parseRef(String(s || ''));
  return r ? refHash(r) : '#/library';
}

function textSettings(reader) {
  const p = S.prefs;
  const m = modal({
    title: 'Reading settings',
    body: `<label class="field"><span>Text size: <b class="tsv">${p.textSize}</b></span><input type="range" min="14" max="40" step="1" value="${p.textSize}" name="ts"></label>
      <label class="field"><span>Line spacing</span><input type="range" min="1.3" max="2.3" step="0.1" value="${p.lineHeight}" name="lh"></label>
      <label class="switch"><span><b>One verse per line</b><small>Easier to follow while listening</small></span><input type="checkbox" name="blocks" ${p.readerBlocks === false ? '' : 'checked'}></label>
      <label class="switch"><span><b>Plain (sans-serif) letters</b><small>Instead of the classic Bible font</small></span><input type="checkbox" name="sans" ${p.readerFont === 'sans' ? 'checked' : ''}></label>
      <label class="switch"><span><b>Words of Jesus in red</b><small>In the King James Version</small></span><input type="checkbox" name="red" ${p.redLetters === false ? '' : 'checked'}></label>
      <label class="switch"><span><b>Keep reading into the next chapter</b><small>When "Read it to me" finishes a chapter</small></span><input type="checkbox" name="cont" ${p.ttsContinue ? 'checked' : ''}></label>`,
    actions: [{ label: 'Done', kind: 'gold' }],
  });
  m.body.addEventListener('input', (e) => {
    const t = e.target;
    if (t.name === 'ts') { setPref('textSize', +t.value); $('.tsv', m.body).textContent = t.value; }
    if (t.name === 'lh') setPref('lineHeight', +t.value);
    if (t.name === 'blocks') { setPref('readerBlocks', t.checked); reader.classList.toggle('blocks', t.checked); }
    if (t.name === 'sans') { setPref('readerFont', t.checked ? 'sans' : 'serif'); reader.classList.toggle('sans', t.checked); }
    if (t.name === 'red') setPref('redLetters', t.checked);
    if (t.name === 'cont') setPref('ttsContinue', t.checked);
  });
}

export { scroller };

// The whole library in order: the 1611 King James order (Old Testament, Apocrypha, Enoch, New Testament),
// the Catholic order (removed books and chapters back in place) or the 66-book Protestant order;
// plus Enoch, lost books, early Christian writings and the disputed verses, each with its source labeled.
import { S, setPref, local, on } from '../state.js';
import { $, esc, icon, toast, modal, tabs, shareText, copyText } from '../ui.js';
import { BOOKS, BOOK_BY_ID, CANON, CANON_CATS, DISPUTED, TRANSLATIONS, LICENSED } from '../books.js';
import { getCanonChapter, chaptersOf } from '../bibledata.js';
import { aiInto } from '../aiui.js';
import { versesHtml } from './bible.js';
import * as player from '../player.js';
import { track } from '../dash.js';

const OT = BOOKS.filter(b => b.t === 'OT'), NT = BOOKS.filter(b => b.t === 'NT');
const C = (id) => CANON.find(c => c.id === id);
const APOC_1611 = ['1esdras', '2esdras', 'tobit', 'judith', 'esther-add', 'wisdom', 'sirach', 'baruch', 'azariah', 'susanna', 'bel', 'manasseh', '1macc', '2macc'];
const bk = (b) => ({ kind: 'book', id: b.id, name: b.name, ch: chaptersOf(b.id) });
const cn = (id, name) => { const c = C(id); return { kind: 'canon', id, name: name || c.title, ch: c.tr[0]?.chapters || 0, none: !!c.none }; };

export const ORDERS = {
  '1611': { name: 'King James 1611 order', note: 'As printed in 1611: the Old Testament, then the Apocrypha between the Testaments, then the New Testament. 1 Enoch follows the Apocrypha here.' },
  catholic: { name: 'Catholic order (73 books)', note: 'Tobit, Judith, Maccabees, Wisdom, Sirach and Baruch in their places, Esther with 16 chapters and Daniel with 14 (Susanna and Bel restored).' },
  protestant: { name: 'Protestant order (66 books)', note: 'The 39 books of the Old Testament and 27 of the New Testament.' },
};

export function sections(order) {
  if (order === 'catholic') {
    const at = (id) => OT.findIndex(b => b.id === id);
    const ot = [
      ...OT.slice(0, at('NEH') + 1).map(bk), cn('tobit'), cn('judith'), { ...bk(BOOK_BY_ID.EST), ch: 16 }, cn('1macc'), cn('2macc'),
      ...OT.slice(at('JOB'), at('SNG') + 1).map(bk), cn('wisdom'), cn('sirach'),
      ...OT.slice(at('ISA'), at('LAM') + 1).map(bk), cn('baruch'), bk(BOOK_BY_ID.EZK), { ...bk(BOOK_BY_ID.DAN), ch: 14 },
      ...OT.slice(at('HOS')).map(bk),
    ];
    return [{ title: 'Old Testament (46 books)', items: ot }, { title: 'New Testament (27 books)', items: NT.map(bk) }];
  }
  if (order === 'protestant') return [{ title: 'Old Testament (39 books)', items: OT.map(bk) }, { title: 'New Testament (27 books)', items: NT.map(bk) }];
  const rest = CANON.filter(c => !APOC_1611.includes(c.id) && c.id !== 'enoch');
  return [
    { title: 'Old Testament (39 books)', items: OT.map(bk) },
    { title: 'Apocrypha (14 books, as printed in the 1611 King James)', items: APOC_1611.map(id => cn(id)) },
    { title: 'The Book of Enoch', items: [cn('enoch')] },
    { title: 'New Testament (27 books)', items: NT.map(bk) },
    { title: 'Other ancient writings', items: rest.map(c => cn(c.id)) },
  ];
}

const hrefOf = (it) => it.kind === 'book' ? `#/bible/${it.id}/1` : `#/canon/${it.id}/1`;

export default async function library(el, ctx) {
  if (ctx.name === 'canon' && ctx.params[0]) return canonReader(el, ctx);
  ctx.title('Library', 'The whole Bible, the Apocrypha, Enoch and more');
  el.innerHTML = `<div class="view-head"><h1>Library</h1><p>Every book and chapter, in order.</p></div>
    <div class="tabbar main"></div><div class="pane"></div>`;
  const pane = $('.pane', el);
  const names = ['Bible', 'Apocrypha & Enoch', 'Lost books', 'Disputed verses', 'Translations'];
  const start = Math.max(0, names.indexOf(ctx.query.get('tab')));
  const show = (i) => [bibleTab, () => catTab(['apocrypha', 'enoch']), () => catTab(['lost']), disputedTab, translationsTab][i]();
  tabs($('.main', el), names, show, start);
  show(start);

  function bibleTab() {
    const order = S.prefs.order || '1611';
    const spot = local.get('lastRead', null);
    pane.innerHTML = `
      <form class="row nowrap find"><input type="search" enterkeyhint="search" autocomplete="off" maxlength="200" placeholder="Find a word, phrase or verse" aria-label="Find a word, phrase or verse"><button class="btn gold">${icon('search')} Find</button></form>
      ${spot ? `<a class="item" href="${esc(spot.hash)}"><span class="avatar">${icon('bookOpen')}</span><span class="grow"><span class="t">Continue reading</span><span class="s"> ${esc(spot.label)}</span></span>${icon('right')}</a>` : ''}
      <div class="card stack"><div class="row between"><b>Book order</b><select class="order" style="width:auto">${Object.entries(ORDERS).map(([k, o]) => `<option value="${k}" ${k === order ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select></div>
      <p class="dim" style="margin:0">${esc(ORDERS[order].note)}</p></div>
      ${sections(order).map(s => `<div class="sec-title">${esc(s.title)}</div><div class="book-grid">${s.items.map(it => `<a class="book-btn ${it.kind === 'canon' ? 'ap' : ''}" href="${hrefOf(it)}" data-kind="${it.kind}" data-id="${it.id}">${esc(it.name)}<small>${it.none ? 'Study guide' : it.ch ? `${it.ch} chapter${it.ch === 1 ? '' : 's'}` : 'Open'}${it.kind === 'canon' ? ' • Apocrypha/ancient' : ''}</small></a>`).join('')}</div>`).join('')}`;
    $('.find', pane).onsubmit = (e) => { e.preventDefault(); const t = $('.find input', pane).value.trim(); location.hash = t ? `#/search?q=${encodeURIComponent(t)}` : '#/search'; };
    $('.order', pane).onchange = (e) => { setPref('order', e.target.value); bibleTab(); toast(`${ORDERS[e.target.value].name}.`, 'ok'); };
    pane.onclick = (e) => {
      const a = e.target.closest('.book-btn[data-kind="book"]');
      if (!a) return;
      const id = a.dataset.id, n = chaptersOf(id);
      if (n <= 1) return;
      e.preventDefault();
      const m = modal({ title: BOOK_BY_ID[id].name, body: `<div class="ch-grid">${Array.from({ length: n }, (_, i) => `<a class="btn ghost" href="#/bible/${id}/${i + 1}" style="padding:0;min-height:46px">${i + 1}</a>`).join('')}</div>` });
      m.body.addEventListener('click', (ev) => { if (ev.target.closest('a')) m.close(); });
    };
  }

  function catTab(cats) {
    pane.onclick = null;
    pane.innerHTML = cats.map(cat => {
      const c = CANON_CATS.find(x => x.id === cat);
      return `<div class="sec-title">${esc(c.name)}</div><p class="dim" style="margin:-4px 0 6px">${esc(c.blurb)}</p>
        <div class="grid lg">${CANON.filter(x => x.cat === cat).map(x => `<a class="tile" href="#/canon/${x.id}/1"><b>${esc(x.title)}</b><span>${esc(x.about)}</span>
        <span class="row" style="gap:6px"><span class="pill gold">${esc(x.date)}</span>${x.none ? '<span class="pill">Study guide</span>' : x.tr.map(t => `<span class="pill">${esc(t.label)}</span>`).join('')}</span>
        <span class="dim">${esc(x.canon)}</span></a>`).join('')}</div>`;
    }).join('');
  }

  function disputedTab() {
    pane.onclick = null;
    pane.innerHTML = `<div class="notice">These passages are in the King James Version, but the oldest Greek manuscripts do not have them. Many Bibles put them in brackets or footnotes. The app keeps them in the text and marks them with †.</div>
      <div class="list">${DISPUTED.map(d => {
        const m = d.ref.match(/^(\w+) (\d+):(\d+)(?:-(?:(\d+):)?(\d+))?$/);
        const href = m ? `#/bible/${m[1]}/${m[2]}?v=${m[3]}${!m[4] && m[5] ? '-' + m[5] : ''}` : '#/library';
        const label = m ? `${BOOK_BY_ID[m[1]].name} ${d.ref.split(' ')[1]}` : d.ref;
        return `<a class="item" href="${href}"><span class="grow"><span class="t">${esc(d.title)}</span> <span class="pill gold">${esc(label)}</span><div class="s">${esc(d.note)}</div></span>${icon('right')}</a>`;
      }).join('')}</div>`;
  }

  function translationsTab() {
    pane.onclick = null;
    pane.innerHTML = `<div class="sec-title">Included free (public domain)</div>
      <div class="list">${TRANSLATIONS.map(t => `<button type="button" class="item" data-tr="${t.id}"><span class="avatar" style="font-size:12px">${esc(t.short)}</span><span class="grow"><span class="t">${esc(t.name)}</span><div class="s">${esc(t.year)} • ${esc(t.note)} ${t.online ? '' : '<b>Works without internet.</b>'}</div></span>${S.prefs.tr === t.id ? '<span class="pill gold">In use</span>' : ''}</button>`).join('')}</div>
      <div class="sec-title">Copyrighted translations</div>
      <p class="dim">The New King James, NIV, ESV and others belong to their publishers, who do not allow them to be copied into apps without a license. Choosing one of them in the reader opens that passage on the publisher's partner site.</p>
      <div class="list">${LICENSED.map(t => `<div class="item"><span class="avatar" style="font-size:12px">${esc(t.id)}</span><span class="grow"><span class="t">${esc(t.name)}</span><div class="s">${esc(t.owner)}</div></span></div>`).join('')}</div>`;
    pane.onclick = (e) => {
      const b = e.target.closest('[data-tr]');
      if (!b) return;
      setPref('tr', b.dataset.tr);
      toast(`Reading in the ${TRANSLATIONS.find(t => t.id === b.dataset.tr).name}.`, 'ok');
      translationsTab();
    };
  }
}

// ---------- reader for the Apocrypha, Enoch and other writings ----------
async function canonReader(el, ctx) {
  const id = ctx.params[0];
  const entry = C(id);
  if (!entry) { location.replace('#/library?tab=Apocrypha%20%26%20Enoch'); return; }
  const ch = Math.max(1, parseInt(ctx.params[1], 10) || 1);
  const tr = ctx.query.get('tr') || entry.tr[0]?.id || '';
  const [va, vb] = String(ctx.query.get('v') || '').split('-').map(n => parseInt(n, 10) || 0);
  ctx.title(entry.title, entry.date);
  el.innerHTML = `<div class="view-head"><h1>${esc(entry.title)}</h1><p>${esc(entry.date)}</p></div>
    <div class="card stack"><p style="margin:0">${esc(entry.about)}</p><div class="row"><span class="pill gold">${esc(entry.canon)}</span>
    ${entry.tr.length > 1 ? `<select class="trp" style="width:auto">${entry.tr.map(t => `<option value="${t.id}" ${t.id === tr ? 'selected' : ''}>${esc(t.label)}</option>`).join('')}</select>` : entry.tr[0] ? `<span class="pill">${esc(entry.tr[0].label)}</span>` : ''}
    <span class="spacer"></span><button type="button" class="btn sm guide">${icon('sparkle')} Study guide</button></div></div>
    <div class="guide-out"></div>
    <div class="body"></div>`;
  const body = $('.body', el);
  $('.guide', el).onclick = () => aiInto($('.guide-out', el), 'canon', { title: entry.title }).then(r => { if (r) track('study', id); });
  $('.trp', el)?.addEventListener('change', (e) => { location.hash = `#/canon/${id}/1?tr=${e.target.value}`; });

  if (entry.none || !entry.tr.length) {
    body.innerHTML = `<div class="notice">${esc(entry.none || 'There is no public-domain English text of this writing to include.')} Tap “Study guide” for a summary and background.</div>`;
    return;
  }
  body.innerHTML = '<div class="card"><div class="loading"><span class="spin"></span>Opening…</div></div>';
  let c;
  try { c = await getCanonChapter({ id, tr, ch }); }
  catch (e) { body.innerHTML = `<div class="card"><div class="empty">${icon('wifi')}<h3>Not available right now</h3><p>${esc(e.message)}</p></div></div>`; return; }
  const total = c.chapters || 1;
  const v = c.chapter?.v || [];
  body.innerHTML = `
    <div class="reader-bar">${total > 1 ? `<button type="button" class="icon-btn prev" aria-label="Previous chapter" ${ch <= 1 ? 'disabled' : ''}>${icon('left')}</button>
      <select class="chp" style="width:auto" aria-label="Chapter">${Array.from({ length: total }, (_, i) => `<option value="${i + 1}" ${i + 1 === ch ? 'selected' : ''}>${esc(c.toc?.[i] ? `${i + 1}. ${c.toc[i].replace(/^Chapter \d+$/, `Chapter ${i + 1}`)}` : `Chapter ${i + 1}`)}</option>`).join('')}</select>
      <button type="button" class="icon-btn next" aria-label="Next chapter" ${ch >= total ? 'disabled' : ''}>${icon('right')}</button>` : ''}
      <span class="spacer"></span><button type="button" class="icon-btn listen" title="Read it to me" aria-label="Read it to me">${icon('volume')}</button>
      <button type="button" class="icon-btn share" title="Share" aria-label="Share">${icon('share')}</button></div>
    <div class="card"><div class="reader blocks ${S.prefs.readerFont === 'sans' ? 'sans' : ''}">
      <div class="ch-head"><h2>${esc(c.title || entry.title)}${total > 1 ? ` ${ch}` : ''}</h2><div class="src">${esc(c.label || '')}${c.source ? ` • ${esc(c.source)}` : ''}${c.license ? ` • ${esc(c.license)}` : ''}</div></div>
      ${[].concat(c.intro || []).map(p => (typeof p === 'string' ? `<p>${esc(p)}</p>` : `<p class="ch-title"><b>${esc(p.title || '')}</b></p><p>${esc(p.text || '')}</p>`)).join('')}
      ${c.chapter?.title ? `<p class="ch-title">${esc(c.chapter.title)}</p>` : ''}
      ${v.length ? versesHtml(v, { heads: c.chapter.heads, notes: c.chapter.notes }) : `<p class="muted">${esc(c.chapter?.text || 'No text for this chapter.')}</p>`}
    </div></div>`;
  const goCh = (n) => { location.hash = `#/canon/${id}/${n}${tr ? `?tr=${tr}` : ''}`; };
  $('.prev', body)?.addEventListener('click', () => goCh(ch - 1));
  $('.next', body)?.addEventListener('click', () => goCh(ch + 1));
  $('.chp', body)?.addEventListener('change', (e) => goCh(+e.target.value));
  const reader = $('.reader', body);
  if (va) requestAnimationFrame(() => { for (let n = va; n <= (vb || va); n++) reader.querySelector(`.v[data-n="${n}"]`)?.classList.add('target'); reader.querySelector(`.v[data-n="${va}"]`)?.scrollIntoView({ block: 'center' }); });
  reader.addEventListener('click', (e) => {
    const s = e.target.closest('.v'); if (!s) return;
    const n = +s.dataset.n, text = v.find(x => x[0] === n)?.[1] || '';
    copyText(`“${text}” ${entry.title} ${ch}:${n}`);
  });
  // read aloud, with the verse lit up and the page moving on with the reading
  const spot = { kind: 'canon', id, ch, tr };
  const reading = () => { const p = player.state(); return player.sameSpot(p.spot, spot) ? p : null; };
  let mine = !!reading();
  const follow = () => {
    const p = reading();
    $('.listen', body)?.classList.toggle('on', !!p?.playing);
    reader.querySelectorAll('.v.speaking').forEach(x => x.classList.remove('speaking'));
    if (!p?.playing) return;
    const s = reader.querySelector(`.v[data-n="${p.verse}"]`);
    s?.classList.add('speaking');
    if (S.prefs.ttsFollow) s?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  const offPlayer = on('player', (p) => {
    if (mine && p.active && p.from === 'reader' && p.playing && !player.sameSpot(p.spot, spot)) { location.hash = player.spotHash(p.spot); return; }
    mine = !!reading();
    follow();
  });
  const listen = () => { const p = reading(); if (p && !p.playing && p.i > 0 && !p.end) player.resume(); else player.play(spot, { from: 'reader' }); };
  $('.listen', body).onclick = () => { if (reading()?.playing) player.pause(); else listen(); };
  const offVoice = on('voice', ({ cmd }) => {
    if (cmd === 'read') listen();
    else if (cmd === 'stop') player.pause();
    else if (cmd === 'next' || cmd === 'prev') { const d = cmd === 'next' ? 1 : -1; if (reading()?.playing) player.chapter(d); else if (ch + d >= 1 && ch + d <= total) goCh(ch + d); }
  });
  follow();
  $('.share', body).onclick = () => shareText({ title: `${entry.title} ${ch}`, text: `${entry.title} ${ch} (${c.label || ''}) in Dr. Brinson's Smart Bible` });
  local.set('lastRead', { hash: `#/canon/${id}/${ch}${tr ? `?tr=${tr}` : ''}`, label: `${entry.title} ${ch}` });
  const t = setTimeout(() => track('read', `${id}.${ch}`), 45000);
  return () => { clearTimeout(t); offPlayer(); offVoice(); if (reading()?.from === 'reader') player.pause(); };
}

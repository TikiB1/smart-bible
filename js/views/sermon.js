// Preacher toolkit: sermon builder (blocks you can reorder), AI outlines in the Black Baptist preaching
// tradition, cross-references, series collections, presentation mode, and export (print, PDF, picture, email).
import { S, local } from '../state.js';
import { api } from '../api.js';
import { $, $$, esc, icon, toast, confirmBox, fmtDate, shareText, timeAgo, keepScreenOn } from '../ui.js';
import { aiInto } from '../aiui.js';
import { parseRef, refHash } from '../refparser.js';
import { passage } from '../bibledata.js';
import { exportMenu, simpleDoc } from '../print.js';

const TYPES = { heading: 'Point / movement', scripture: 'Scripture', text: 'Notes', illustration: 'Illustration', application: 'Application', quote: 'Quote', invitation: 'Invitation' };
const uid = () => Math.random().toString(36).slice(2, 9);

export default async function sermon(el, ctx) {
  ctx.title('Sermon Builder', 'Prepare, present and share the Word');
  const id = ctx.params[0];
  return id ? editor(el, id === 'new' ? null : +id, ctx) : list(el, ctx);
}

async function list(el, ctx) {
  el.innerHTML = `<div class="view-head"><h1>Sermon Builder</h1><p>Prepare, present and share the Word.</p></div>
    <div class="row"><a class="btn gold" href="#/sermon/new">${icon('plus')} New sermon</a><span class="spacer"></span>
    <select class="col" style="width:auto" aria-label="Series"><option value="">All series</option></select><input type="search" class="q" placeholder="Search" style="width:auto"></div>
    <div class="list items"><div class="loading"><span class="spin"></span></div></div>`;
  let items = [];
  try { items = (await api('/api/sermons')).items; } catch (e) { $('.items', el).innerHTML = `<div class="notice err">${esc(e.message)}</div>`; return; }
  const cols = [...new Set(items.map(s => s.collection).filter(Boolean))].sort();
  $('.col', el).insertAdjacentHTML('beforeend', cols.map(c => `<option>${esc(c)}</option>`).join(''));
  const paint = () => {
    const c = $('.col', el).value, q = $('.q', el).value.trim().toLowerCase();
    const shown = items.filter(s => (!c || s.collection === c) && (!q || s.title.toLowerCase().includes(q)));
    $('.items', el).innerHTML = shown.length ? shown.map(s => `<a class="item" href="#/sermon/${s.id}"><span class="avatar">${icon('note')}</span><span class="grow"><span class="t">${esc(s.title)}</span><div class="s">${s.collection ? `${esc(s.collection)} • ` : ''}Updated ${timeAgo(s.updated)}</div></span>${icon('right')}</a>`).join('')
      : `<div class="empty">${icon('note')}<h3>${items.length ? 'No matches' : 'No sermons yet'}</h3><p>${items.length ? 'Try another search.' : 'Start a new sermon, or have an outline drafted from any passage.'}</p></div>`;
  };
  $('.col', el).onchange = paint; $('.q', el).oninput = paint;
  paint();
}

async function editor(el, id, ctx) {
  let s = { title: '', collection: '', data: { scripture: '', theme: '', bigIdea: '', date: '', blocks: [], notes: '' } };
  if (id) {
    try { s = await api(`/api/sermons/${id}`); s.data = { blocks: [], ...s.data }; } catch (e) { el.innerHTML = `<div class="notice err">${esc(e.message)}</div>`; return; }
  } else {
    const draft = local.get('sermonDraft', null);
    if (draft && Date.now() - draft.at < 7 * 864e5) s = { ...s, ...draft.s };
  }
  const d = s.data;
  let dirty = false;
  ctx.title(s.title || 'New sermon', s.collection || 'Sermon builder');
  el.innerHTML = `<div class="row"><a class="btn sm ghost" href="#/sermon">${icon('left')} All sermons</a><span class="spacer"></span>
      <button type="button" class="btn sm present">${icon('expand')} Present</button><button type="button" class="btn sm exp">${icon('print')} Export</button>
      <button type="button" class="btn sm share">${icon('share')} Share</button><button type="button" class="btn sm gold save">${icon('check')} Save</button></div>
    <div class="card stack">
      <input type="text" class="title" maxlength="160" placeholder="Sermon title" value="${esc(s.title)}" style="font-size:1.4em;font-weight:700">
      <div class="row"><input type="text" class="collection" maxlength="80" placeholder="Series or collection (optional)" value="${esc(s.collection || '')}" style="flex:1 1 180px;width:auto">
      <input type="text" class="scripture" maxlength="80" placeholder="Main scripture, e.g. John 3:16-21" value="${esc(d.scripture)}" style="flex:1 1 180px;width:auto">
      <input type="date" class="date" value="${esc(d.date || '')}" style="width:auto" aria-label="Date to preach"></div>
      <input type="text" class="bigIdea" maxlength="240" placeholder="Big idea in one sentence" value="${esc(d.bigIdea || '')}">
    </div>
    <div class="card stack"><div class="row"><b>Study help</b><span class="spacer"></span>
      <select class="aud" style="width:auto"><option>Sunday congregation</option><option>Youth service</option><option>Bible study</option><option>Funeral / homegoing</option><option>Wedding</option><option>Revival</option></select>
      <select class="len" style="width:auto"><option>20 minutes</option><option selected>30 minutes</option><option>45 minutes</option></select></div>
      <div class="row"><button type="button" class="btn gold outline">${icon('sparkle')} Draft an outline</button><button type="button" class="btn xref">${icon('link')} Cross-references</button><button type="button" class="btn ctx">${icon('globe')} Historical context</button></div>
      <div class="ai-out"></div></div>
    <div class="sec-title">Sermon blocks</div><div class="blocks stack"></div>
    <div class="row">${Object.entries(TYPES).map(([k, v]) => `<button type="button" class="btn sm ghost" data-add="${k}">${icon('plus')} ${v}</button>`).join('')}</div>
    <label class="field"><span>Private notes</span><textarea rows="3" class="notes" placeholder="Reminders, people to thank, announcements…">${esc(d.notes || '')}</textarea></label>
    ${id ? `<button type="button" class="btn danger sm del">${icon('trash')} Delete sermon</button>` : ''}`;

  const blocksEl = $('.blocks', el);
  const collect = () => {
    s.title = $('.title', el).value.trim(); s.collection = $('.collection', el).value.trim();
    d.scripture = $('.scripture', el).value.trim(); d.date = $('.date', el).value; d.bigIdea = $('.bigIdea', el).value.trim(); d.notes = $('.notes', el).value;
    $$('.blk', blocksEl).forEach(b => { const blk = d.blocks.find(x => x.id === b.dataset.id); if (!blk) return; blk.type = $('.ty', b).value; blk.text = $('.tx', b).value; blk.ref = $('.rf', b)?.value.trim() || ''; });
  };
  const paintBlocks = () => {
    blocksEl.innerHTML = d.blocks.length ? d.blocks.map((b, i) => `<div class="card stack blk" data-id="${b.id}"><div class="row">
      <select class="ty" style="width:auto">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${k === b.type ? 'selected' : ''}>${v}</option>`).join('')}</select>
      ${b.type === 'scripture' ? `<input type="text" class="rf" placeholder="Reference, e.g. Romans 8:28" value="${esc(b.ref || '')}" style="flex:1 1 160px;width:auto"><button type="button" class="btn sm ghost" data-act2="fill">${icon('bookOpen')} Fill in verse</button>` : '<span class="spacer"></span>'}
      <button type="button" class="icon-btn" data-act2="up" aria-label="Move up" ${i === 0 ? 'disabled' : ''}>${icon('up')}</button><button type="button" class="icon-btn" data-act2="down" aria-label="Move down" ${i === d.blocks.length - 1 ? 'disabled' : ''}>${icon('down')}</button><button type="button" class="icon-btn" data-act2="rm" aria-label="Remove">${icon('trash')}</button></div>
      <textarea class="tx" rows="${b.type === 'heading' ? 1 : 3}" placeholder="${b.type === 'heading' ? 'Point title' : b.type === 'scripture' ? 'Verse text (tap Fill in verse)' : 'Write here…'}">${esc(b.text || '')}</textarea></div>`).join('')
      : '<p class="dim">No blocks yet. Add points, scriptures and illustrations below, or draft an outline above and tap “Use this outline”.</p>';
  };
  paintBlocks();
  el.addEventListener('input', () => { dirty = true; if (!id) { collect(); local.set('sermonDraft', { at: Date.now(), s: { title: s.title, collection: s.collection, data: d } }); } });
  blocksEl.addEventListener('change', (e) => { if (e.target.classList.contains('ty')) { collect(); paintBlocks(); } });
  blocksEl.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act2]'); if (!b) return;
    collect();
    const row = b.closest('.blk'), i = d.blocks.findIndex(x => x.id === row.dataset.id), a = b.dataset.act2;
    if (a === 'up' && i > 0) [d.blocks[i - 1], d.blocks[i]] = [d.blocks[i], d.blocks[i - 1]];
    if (a === 'down' && i < d.blocks.length - 1) [d.blocks[i + 1], d.blocks[i]] = [d.blocks[i], d.blocks[i + 1]];
    if (a === 'rm') d.blocks.splice(i, 1);
    if (a === 'fill') {
      const r = parseRef(d.blocks[i].ref || '');
      if (!r) { toast('Type a reference like John 3:16 first.', 'err'); return; }
      try { const v = await passage(r, S.prefs.tr); d.blocks[i].ref = r.label; d.blocks[i].text = v.map(([n, t]) => `${n} ${t}`).join(' '); } catch (err) { toast(err.message, 'err'); return; }
    }
    dirty = true; paintBlocks();
  });
  el.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { collect(); d.blocks.push({ id: uid(), type: b.dataset.add, text: '', ref: '' }); dirty = true; paintBlocks(); blocksEl.lastElementChild?.querySelector(b.dataset.add === 'scripture' ? '.rf' : '.tx')?.focus(); });

  // study help
  const out = $('.ai-out', el);
  const mainPassage = async () => {
    const r = parseRef($('.scripture', el).value);
    if (!r) return { ref: '', text: '' };
    try { const v = await passage(r, S.prefs.tr); return { ref: r.label, text: v.map(([n, t]) => `${n} ${t}`).join('\n').slice(0, 12000), tr: S.prefs.tr.toUpperCase() }; } catch { return { ref: r.label, text: '' }; }
  };
  $('.outline', el).onclick = async () => {
    collect();
    if (!d.scripture && !s.title) { toast('Add a title or main scripture first.', 'err'); return; }
    const p = await mainPassage();
    const r = await aiInto(out, 'sermon', { ...p, topic: s.title || d.bigIdea, audience: $('.aud', el).value, length: $('.len', el).value }, { busyText: 'Drafting your outline…' });
    if (r?.text) {
      out.insertAdjacentHTML('beforeend', `<div class="row"><button type="button" class="btn gold use">${icon('check')} Use this outline</button><span class="dim">Turns the outline into blocks you can edit.</span></div>`);
      $('.use', out).onclick = () => { collect(); d.blocks.push(...outlineToBlocks(r.text)); if (!s.title) { const t = r.text.match(/^#+\s*(?:title:?\s*)?(.+)$/im); if (t) $('.title', el).value = t[1].replace(/\*+/g, '').trim(); } dirty = true; paintBlocks(); toast('Outline added below.', 'ok'); };
    }
  };
  $('.xref', el).onclick = async () => {
    const p = await mainPassage();
    if (!p.ref) { toast('Add the main scripture first.', 'err'); return; }
    const r = await aiInto(out, 'crossrefs', p);
    if (r?.json?.refs) {
      out.innerHTML = `<div class="list">${r.json.refs.map((x, i) => `<div class="item"><span class="grow"><a class="t" href="${refHash(parseRef(x.ref))}" target="_blank" rel="noopener">${esc(x.ref)}</a><div class="s">${esc(x.why)}</div></span><button type="button" class="btn sm" data-x="${i}">${icon('plus')} Add</button></div>`).join('')}</div>`;
      out.onclick = async (e) => {
        const b = e.target.closest('[data-x]'); if (!b) return;
        collect();
        const x = r.json.refs[+b.dataset.x], pr = parseRef(x.ref);
        let text = '';
        if (pr) { try { text = (await passage(pr, S.prefs.tr)).map(([n, t]) => `${n} ${t}`).join(' '); } catch { /* keep blank */ } }
        d.blocks.push({ id: uid(), type: 'scripture', ref: pr?.label || x.ref, text });
        b.disabled = true; b.textContent = 'Added'; dirty = true; paintBlocks();
      };
    }
  };
  $('.ctx', el).onclick = async () => { const p = await mainPassage(); if (!p.ref) { toast('Add the main scripture first.', 'err'); return; } aiInto(out, 'context', p); };

  // save, delete, share, export, present
  const save = async () => {
    collect();
    if (!s.title) { toast('Give the sermon a title.', 'err'); $('.title', el).focus(); return false; }
    const body = { title: s.title, collection: s.collection, data: d };
    if (id) await api(`/api/sermons/${id}`, { method: 'PUT', body });
    else { const r = await api('/api/sermons', { method: 'POST', body }); id = r.id; local.del('sermonDraft'); history.replaceState(null, '', `#/sermon/${id}`); }
    dirty = false; toast('Sermon saved.', 'ok');
    return true;
  };
  $('.save', el)?.addEventListener('click', (e) => { const b = e.currentTarget; b.disabled = true; save().catch(err => toast(err.message, 'err')).finally(() => { b.disabled = false; }); });
  $('.del', el)?.addEventListener('click', async () => { if (await confirmBox(`Delete “${s.title}”? This cannot be undone.`, { ok: 'Delete', danger: true })) { await api(`/api/sermons/${id}`, { method: 'DELETE' }); location.hash = '#/sermon'; } });
  $('.exp', el).onclick = () => { collect(); exportMenu({ title: s.title || 'Sermon', name: s.title || 'Sermon', text: sermonText(s), html: simpleDoc(s.title || 'Sermon', sermonHtml(s), { subtitle: [d.scripture, s.collection, d.date && fmtDate(d.date + 'T12:00:00')].filter(Boolean).join(' • ') }) }); };
  $('.share', el).onclick = () => { collect(); shareText({ title: s.title, text: sermonText(s) }); };
  $('.present', el).onclick = () => { collect(); present(s); };
  const keys = (e) => { if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); save().catch(err => toast(err.message, 'err')); } };
  document.addEventListener('keydown', keys);
  const warn = (e) => { if (dirty && id) { e.preventDefault(); e.returnValue = ''; } };
  window.addEventListener('beforeunload', warn);
  return () => { document.removeEventListener('keydown', keys); window.removeEventListener('beforeunload', warn); if (dirty && id) { collect(); toast('You have unsaved changes in that sermon.', 'err', 5000); } };
}

function outlineToBlocks(mdText) {
  const out = [];
  let buf = [];
  const flush = (type = 'text') => { const t = buf.join('\n').trim(); if (t) out.push({ id: uid(), type, text: t.replace(/\*\*/g, ''), ref: '' }); buf = []; };
  for (const line of mdText.split('\n')) {
    const h = line.match(/^#{1,4}\s+(.+)/);
    if (h) {
      flush();
      const t = h[1].replace(/\*+/g, '').trim();
      if (/^title\b/i.test(t)) continue;
      const type = /illustration/i.test(t) ? 'illustration' : /application/i.test(t) ? 'application' : /invitation|celebration|close|conclusion/i.test(t) ? 'invitation' : 'heading';
      out.push({ id: uid(), type: 'heading', text: t, ref: '' });
      if (type !== 'heading') out[out.length - 1].next = type;
      continue;
    }
    buf.push(line);
  }
  flush();
  // a block under an "Illustration" heading becomes an illustration block, and so on
  for (let i = 0; i < out.length - 1; i++) if (out[i].next && out[i + 1].type === 'text') { out[i + 1].type = out[i].next; delete out[i].next; }
  out.forEach(b => delete b.next);
  return out;
}

function sermonText(s) {
  const d = s.data;
  return [s.title, d.scripture && `Text: ${d.scripture}`, d.bigIdea && `Big idea: ${d.bigIdea}`, '', ...d.blocks.map(b => b.type === 'heading' ? `\n${b.text.toUpperCase()}` : b.type === 'scripture' ? `${b.ref}: ${b.text}` : `${TYPES[b.type]}: ${b.text}`)].filter(x => x !== undefined && x !== false).join('\n');
}
function sermonHtml(s) {
  const d = s.data;
  return `${d.bigIdea ? `<p style="font-size:1.15em"><b>Big idea:</b> ${esc(d.bigIdea)}</p>` : ''}${d.blocks.map(b => b.type === 'heading' ? `<h2>${esc(b.text)}</h2>` : b.type === 'scripture' ? `<blockquote><b>${esc(b.ref)}</b> ${esc(b.text)}</blockquote>` : `<p><b>${TYPES[b.type]}:</b> ${esc(b.text).replace(/\n/g, '<br>')}</p>`).join('')}`;
}

// ---------- presentation mode ----------
async function present(s) {
  const d = s.data;
  const slides = [{ kind: 'title' }, ...d.blocks.filter(b => b.text || b.ref).map(b => ({ kind: b.type, b }))];
  let i = 0;
  const ov = document.createElement('div');
  ov.className = 'present-ov';
  document.body.appendChild(ov);
  const draw = () => {
    const sl = slides[i];
    let body;
    if (sl.kind === 'title') body = `<div style="font:400 clamp(44px,8vw,110px)/1.05 var(--script);color:#ffe9a8">${esc(s.title || 'Sermon')}</div>${d.scripture ? `<div style="font:600 clamp(20px,3vw,38px) var(--ui);margin-top:18px">${esc(d.scripture)}</div>` : ''}${d.bigIdea ? `<div style="font:500 clamp(18px,2.4vw,30px)/1.4 var(--serif);margin-top:22px;max-width:28em;opacity:.9">${esc(d.bigIdea)}</div>` : ''}`;
    else if (sl.kind === 'heading') body = `<div style="font:400 clamp(40px,7vw,96px)/1.1 var(--script);color:#ffe9a8">${esc(sl.b.text)}</div>`;
    else if (sl.kind === 'scripture') body = `<div style="font:500 clamp(24px,3.6vw,52px)/1.45 var(--serif);max-width:24em">“${esc(sl.b.text.replace(/^\d+\s/, '').replace(/\s\d+\s/g, ' '))}”</div><div style="font:700 clamp(20px,2.6vw,36px) var(--ui);color:#ffe9a8;margin-top:20px">${esc(sl.b.ref)}</div>`;
    else body = `<div style="font:600 clamp(14px,1.6vw,20px) var(--ui);letter-spacing:2px;text-transform:uppercase;color:#d8c2ff;margin-bottom:12px">${esc(TYPES[sl.kind] || '')}</div><div style="font:500 clamp(22px,3vw,44px)/1.45 var(--serif);max-width:26em;white-space:pre-wrap">${esc(sl.b.text)}</div>`;
    ov.innerHTML = `<div class="slide"><div>${body}</div></div>
      <div class="bar">
        <button type="button" class="icon-btn" data-p="prev" aria-label="Previous">${icon('left')}</button><span>${i + 1} / ${slides.length}</span><button type="button" class="icon-btn" data-p="next" aria-label="Next">${icon('right')}</button>
        <button type="button" class="btn sm ghost" data-p="exit">${icon('x')} Exit</button></div>`;
  };
  const screenOff = keepScreenOn();
  // Exit, Escape, the phone's back button and moving to another page all end the presentation.
  let open = true;
  const close = () => {
    if (!open) return;
    open = false; screenOff();
    document.removeEventListener('keydown', key); window.removeEventListener('hashchange', close);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    ov.remove();
  };
  const go = (n) => { i = Math.max(0, Math.min(slides.length - 1, i + n)); draw(); };
  const key = (e) => { if (e.key === 'Escape') close(); else if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); go(1); } else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); go(-1); } };
  ov.addEventListener('click', (e) => {
    const b = e.target.closest('[data-p]');
    if (!b) { go(1); return; }
    const p = b.dataset.p;
    if (p === 'prev') go(-1); else if (p === 'next') go(1); else if (p === 'exit') close();
  });
  document.addEventListener('keydown', key);
  window.addEventListener('hashchange', close);
  ov.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) close(); });
  ov.requestFullscreen?.().catch(() => {});
  draw();
}


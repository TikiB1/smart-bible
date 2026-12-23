// Spiritual Growth: your journey (streak and week), reading plans, devotionals by mood, bookmarks, notes and highlights.
import { api } from '../api.js';
import { $, esc, icon, toast, tabs, fmtDate, confirmBox, md } from '../ui.js';
import { PLANS, planDays, MOODS } from '../plans.js';
import { BOOK_BY_ID, CANON } from '../books.js';
import { parseRef, refHash, labelOf } from '../refparser.js';
import { passage } from '../bibledata.js';
import { aiInto } from '../aiui.js';
import { track } from '../dash.js';
import { say, hush } from '../talker.js';

const readLabel = (r) => r.canon ? `${CANON.find(c => c.id === r.canon)?.title || r.canon} ${r.ch}` : `${r.book === 'PSA' ? 'Psalm' : BOOK_BY_ID[r.book].name} ${r.ch}`;
const readHash = (r) => r.canon ? `#/canon/${r.canon}/${r.ch}` : `#/bible/${r.book}/${r.ch}`;
function compact(list) {
  // "Genesis 1–3, Exodus 1" instead of one link per chapter
  const out = [];
  for (const r of list) {
    const last = out[out.length - 1];
    if (last && (last.book || last.canon) === (r.book || r.canon) && last.to + 1 === r.ch) last.to = r.ch;
    else out.push({ ...r, to: r.ch });
  }
  return out.map(g => ({ hash: readHash(g), label: g.to > g.ch ? `${readLabel(g)}–${g.to}` : readLabel(g) }));
}

export default async function grow(el, ctx) {
  ctx.title('Spiritual Growth', 'Plans, devotionals and your journey');
  el.innerHTML = `<div class="view-head"><h1>Grow</h1><p>Plans, devotionals and your journey.</p></div><div class="tabbar"></div><div class="pane"></div>`;
  const pane = $('.pane', el);
  const names = ['My journey', 'Reading plans', 'Devotional', 'Bookmarks & notes'];
  const fns = [journey, plans, devotional, saved];
  const start = Math.max(0, names.indexOf(ctx.query.get('tab')));
  tabs($('.tabbar', el), names, (i) => { hush(); fns[i](); }, start);
  fns[start]();
  return () => hush();

  async function journey() {
    pane.innerHTML = '<div class="loading"><span class="spin"></span></div>';
    try {
      const [j, g] = await Promise.all([api('/api/journey'), api('/api/games/me').catch(() => null)]);
      const ring = (pct) => `<svg viewBox="0 0 120 120" width="150" height="150"><circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="12"/><circle cx="60" cy="60" r="50" fill="none" stroke="url(#gr)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${Math.PI * 100}" stroke-dashoffset="${Math.PI * 100 * (1 - pct / 100)}" transform="rotate(-90 60 60)"/><defs><linearGradient id="gr"><stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#d4a030"/></linearGradient></defs><text x="60" y="66" text-anchor="middle" fill="#fff" font-size="24" font-weight="700">${pct}%</text></svg>`;
      const tick = (b, l) => `<div class="row"><span class="pill ${b ? 'ok' : ''}">${b ? '✓' : '○'}</span>${l}</div>`;
      pane.innerHTML = `<div class="grid lg"><div class="card stack" style="align-items:center;text-align:center">${ring(j.weekPercent)}<b>This week</b><span class="dim">${j.weekDays} of 7 days with God's Word</span></div>
        <div class="card stack"><div class="row"><span style="font-size:42px">🔥</span><div><div style="font-size:2em;font-weight:800">${j.streak} day${j.streak === 1 ? '' : 's'}</div><div class="dim">Current streak</div></div></div>
        <div class="row"><span style="font-size:42px">📖</span><div><div style="font-size:2em;font-weight:800">${j.chapters}</div><div class="dim">Chapters and readings completed</div></div></div>
        ${g ? `<div class="row"><span style="font-size:42px">⭐</span><div><div style="font-size:2em;font-weight:800">Level ${g.level}</div><div class="dim">${g.points} points • ${g.badges.filter(b => b.earned).length} badges</div></div></div>` : ''}</div>
        <div class="card stack"><b>Today</b>${tick(j.today.read, 'Read the Bible')}${tick(j.today.pray, 'Prayed or did a devotional')}${tick(j.today.study, 'Studied, listened or memorized')}
        <div class="row"><a class="btn sm gold" href="#/bible">Read</a><a class="btn sm" href="#/journal">Pray</a><a class="btn sm" href="#/study">Study</a></div></div></div>`;
    } catch (e) { pane.innerHTML = `<div class="notice err">${esc(e.message)}</div>`; }
  }

  async function plans() {
    const progress = (await api('/api/plans/progress')).items;
    const doneSet = (id) => new Set(progress.filter(p => p.plan_id === id && p.done).map(p => p.day));
    const open = ctx.query.get('plan');
    if (open && PLANS.some(p => p.id === open)) return planView(open, doneSet(open));
    pane.innerHTML = `<div class="grid lg">${PLANS.map(p => { const d = doneSet(p.id).size; return `<a class="tile" href="#/grow?tab=Reading%20plans&plan=${p.id}">${icon('calendar')}<b>${esc(p.name)}</b><span>${esc(p.blurb)}</span>
      <div class="progress"><i style="width:${Math.round((d / p.days) * 100)}%"></i></div><span class="dim">${d ? `${d} of ${p.days} days done` : `${p.days} days`}</span></a>`; }).join('')}</div>`;
  }

  function planView(id, done) {
    const p = PLANS.find(x => x.id === id), days = planDays(id);
    const next = days.findIndex((_, i) => !done.has(i + 1));
    pane.innerHTML = `<a class="btn sm ghost" href="#/grow?tab=Reading%20plans">${icon('left')} All plans</a>
      <div class="card stack"><h2 style="margin:0">${esc(p.name)}</h2><span class="dim">${esc(p.blurb)}</span><div class="progress"><i style="width:${Math.round((done.size / p.days) * 100)}%"></i></div><span>${done.size} of ${p.days} days done</span></div>
      <div class="list">${days.map((list, i) => `<div class="item ${i === next ? 'next-day' : ''}" data-day="${i + 1}" ${i === next ? 'style="border-color:var(--gold)"' : ''}><label class="check"><input type="checkbox" ${done.has(i + 1) ? 'checked' : ''} aria-label="Day ${i + 1} done"></label>
        <span class="grow"><span class="t">Day ${i + 1}${i === next ? ' <span class="pill gold">Up next</span>' : ''}</span><div class="s">${compact(list).map(g => `<a href="${g.hash}">${esc(g.label)}</a>`).join(', ')}</div></span></div>`).join('')}</div>`;
    pane.querySelector('.next-day')?.scrollIntoView({ block: 'center' });
    pane.onchange = async (e) => {
      const row = e.target.closest('[data-day]'); if (!row) return;
      try { await api('/api/plans/progress', { method: 'PUT', body: { plan: id, day: +row.dataset.day, done: e.target.checked } }); if (e.target.checked) { done.add(+row.dataset.day); toast(`Day ${row.dataset.day} done. Well done!`, 'ok', 1800); } else done.delete(+row.dataset.day); }
      catch (err) { toast(err.message, 'err'); e.target.checked = !e.target.checked; }
    };
  }

  function devotional() {
    pane.onchange = null;
    pane.innerHTML = `<div class="card stack"><b>How are you feeling today?</b><div class="row">${Object.keys(MOODS).map(m => `<button type="button" class="btn sm ghost" data-m="${m}">${m}</button>`).join('')}</div>
      <input type="text" class="note" maxlength="300" placeholder="Anything on your heart? (optional, private)"></div><div class="out"></div>`;
    const out = $('.out', pane);
    pane.onclick = async (e) => {
      const b = e.target.closest('[data-m]'); if (!b) return;
      pane.querySelectorAll('[data-m]').forEach(x => x.classList.toggle('gold', x === b));
      const mood = b.dataset.m;
      out.innerHTML = '<div class="loading"><span class="spin"></span>Finding Scriptures for you…</div>';
      // Scriptures for this mood, straight from the bundled King James text (works offline)
      const parts = [];
      for (const ref of MOODS[mood]) { const r = parseRef(ref); if (!r) continue; try { const v = await passage(r, 'kjv'); parts.push({ r, text: v.map(x => x[1]).join(' ') }); } catch { /* skip */ } }
      out.innerHTML = `<div class="card gold stack"><h2 class="script" style="font-size:42px;margin:0">When you feel ${mood.toLowerCase()}</h2>
        ${parts.map(p => `<blockquote class="serif" style="font-size:1.2em;margin:0">“${esc(p.text)}” <a href="${refHash(p.r)}"><b>${esc(p.r.label)}</b></a></blockquote>`).join('')}
        <div class="row"><button type="button" class="btn sm ghost hear">${icon('volume')} Read them to me</button></div></div><div class="card ai-dev"></div>`;
      $('.hear', out).onclick = () => say(parts.map(p => `${p.r.label}. ${p.text}`).join(' '));
      track('devotional', mood);
      await aiInto($('.ai-dev', out), 'devotional', { mood, note: $('.note', pane).value.trim() }, { busyText: 'Writing today\'s devotional…' });
    };
  }

  async function saved() {
    pane.onclick = null; pane.onchange = null;
    pane.innerHTML = '<div class="loading"><span class="spin"></span></div>';
    try {
      const [b, n, h] = await Promise.all([api('/api/bookmarks'), api('/api/notes'), api('/api/highlights?prefix=')]);
      const hashOf = (ref) => { const [bk, c, v] = String(ref).split('.'); return BOOK_BY_ID[bk] ? `#/bible/${bk}/${c}${v ? `?v=${v}` : ''}` : '#/bible'; };
      const labelOfRef = (ref) => { const [bk, c, v] = String(ref).split('.'); return BOOK_BY_ID[bk] ? labelOf({ book: bk, ch: +c, from: parseInt(v, 10) || 0, to: +(String(v).split('-')[1] || 0) }) : ref; };
      pane.innerHTML = `<div class="sec-title">Bookmarks</div><div class="list bm">${b.items.length ? b.items.map(x => `<div class="item" data-b="${x.id}"><span class="avatar">${icon(x.color === 'audio' ? 'volume' : 'bookmark')}</span><a class="grow" href="${hashOf(x.ref)}"><span class="t">${esc(x.label || labelOfRef(x.ref))}</span><div class="s">${esc((x.tr || '').toUpperCase())} • ${fmtDate(x.created)}</div></a><button type="button" class="icon-btn" aria-label="Delete">${icon('trash')}</button></div>`).join('') : '<p class="dim">No bookmarks yet. Tap a verse in the Bible reader, then Bookmark.</p>'}</div>
        <div class="sec-title">Notes</div><div class="list nt">${n.items.length ? n.items.map(x => `<div class="card stack"><div class="row between"><a href="${hashOf(x.ref)}"><b>${esc(x.title || labelOfRef(x.ref))}</b></a><span class="dim">${fmtDate(x.updated || x.created)}</span></div><div class="serif" style="white-space:pre-wrap">${esc(x.body)}</div></div>`).join('') : '<p class="dim">No notes yet.</p>'}</div>
        <div class="sec-title">Highlights</div><div class="row">${h.items.length ? h.items.slice(0, 200).map(x => `<a class="pill" href="${hashOf(x.ref)}" style="border-left:6px solid var(--hl-${x.color}, gold)">${esc(labelOfRef(x.ref))}</a>`).join('') : '<p class="dim">No highlights yet.</p>'}</div>`;
      $('.bm', pane).onclick = async (e) => { const btn = e.target.closest('button'); if (!btn) return; if (await confirmBox('Remove this bookmark?', { ok: 'Remove', danger: true })) { await api(`/api/bookmarks/${btn.closest('[data-b]').dataset.b}`, { method: 'DELETE' }); saved(); } };
    } catch (e) { pane.innerHTML = `<div class="notice err">${esc(e.message)}</div>`; }
  }
}

export { md };

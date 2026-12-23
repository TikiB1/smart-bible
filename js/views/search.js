// Find words, a phrase or a verse in the Bible, the 1611 Apocrypha and Enoch. Works without internet.
import { local } from '../state.js';
import { $, esc, icon } from '../ui.js';
import { BOOKS } from '../books.js';
import { file } from '../bibledata.js';
import { parseRef, refHash } from '../refparser.js';
import { SCOPES, scopeName, scopeParts, searchBible } from '../biblesearch.js';

const IDEAS = ['love one another', 'fear not', 'peace', 'healed', 'thanks', 'be strong', 'pray', 'joy'];
const PAGE = 60;
let kept = null;      // where the person was in the last results, so that Back returns there

function marked(v) {
  let out = '', at = 0;
  v.marks.forEach(([a, b], k) => {
    out += esc(v.text.slice(at, a));
    if (k === 0 || v.text.slice(at, a).trim()) out += '<mark>';
    out += esc(v.text.slice(a, b));
    if (k === v.marks.length - 1 || v.text.slice(b, v.marks[k + 1][0]).trim()) out += '</mark>';
    at = b;
  });
  return out + esc(v.text.slice(at));
}
const plural = (n) => `${n.toLocaleString('en-US')} verse${n === 1 ? '' : 's'}`;

export default async function search(el, ctx) {
  const key = location.hash;
  const q = (ctx.query.get('q') || '').trim().slice(0, 200), exact = ctx.query.get('exact') === '1';
  const want = ctx.query.get('in') || 'bible', scope = SCOPES[want] || BOOKS.some(b => b.id === want) ? want : 'bible';
  ctx.title('Find in the Bible', 'By word, phrase or verse');
  const option = (v, name) => `<option value="${v}" ${v === scope ? 'selected' : ''}>${esc(name)}</option>`;
  el.innerHTML = `<div class="view-head"><h1>Find in the Bible</h1></div>
    <form class="card stack">
      <div class="row nowrap"><input type="search" class="q" enterkeyhint="search" autocomplete="off" maxlength="200" placeholder="Word, phrase or verse" aria-label="Word, phrase or verse" value="${esc(q)}">
        <button type="button" class="icon-btn mic hidden" title="Say it" aria-label="Say it">${icon('mic')}</button>
        <button class="btn gold">${icon('search')} Find</button></div>
      <div class="row"><select class="scope" style="width:auto;flex:1 1 170px" aria-label="Where to look">${Object.entries(SCOPES).filter(([k, s]) => !s.hidden || k === scope).map(([k, s]) => option(k, s.name)).join('')}
          <optgroup label="One book">${BOOKS.map(b => option(b.id, b.name)).join('')}</optgroup></select>
        <label class="check"><input type="checkbox" class="exact" ${exact ? 'checked' : ''}> Exact words only</label></div>
      <p class="dim" style="margin:0">Looks in the King James Version, without internet. Put words in "quotation marks" to find them side by side.</p>
    </form>
    <div class="found" aria-live="polite"></div>`;
  const input = $('.q', el), found = $('.found', el);
  const open = (words, where = $('.scope', el).value, strict = $('.exact', el).checked) => {
    location.hash = `#/search?q=${encodeURIComponent(words)}${where === 'bible' ? '' : `&in=${where}`}${strict ? '&exact=1' : ''}`;
  };
  const submit = () => { const t = input.value.trim().replace(/[.!?\s]+$/, ''); if (t) { input.blur(); open(t); } else input.focus(); };
  $('form', el).onsubmit = (e) => { e.preventDefault(); submit(); };
  $('.scope', el).onchange = $('.exact', el).onchange = () => { if (input.value.trim()) submit(); };
  input.addEventListener('input', (e) => { if (!e.isTrusted) submit(); });          // spoken words search by themselves
  import('../speech.js').then(({ wireDictation }) => wireDictation(input, $('.mic', el)));

  if (!q) {
    const recent = local.get('finds', []);
    const chips = (list) => `<div class="style-chips">${list.map(w => `<a class="btn sm ghost" href="#/search?q=${encodeURIComponent(w)}">${esc(w)}</a>`).join('')}</div>`;
    found.innerHTML = `${recent.length ? `<div class="sec-title">You looked for</div>${chips(recent)}` : ''}<div class="sec-title">Try one of these</div>${chips(IDEAS.filter(w => !recent.includes(w)))}`;
    if (matchMedia('(hover: hover)').matches) input.focus();
    return;
  }

  found.innerHTML = '<div class="loading"><span class="spin"></span>Looking through the Bible…</div>';
  let alive = true;
  const scroller = document.body.classList.contains('is-mobile') ? document.scrollingElement : el.closest('.scroll');
  let shown = PAGE, only = '';
  if (kept?.key === key) ({ shown, only } = kept);
  const list = await searchBible(q, { scope, exact, load: file });
  if (!alive || location.hash !== key) return;
  if (list.length) local.set('finds', [q, ...local.get('finds', []).filter(x => x !== q)].slice(0, 8));

  const ref = parseRef(q);
  const verse = ref ? `<a class="item" href="${esc(refHash(ref))}"><span class="avatar">${icon('bookOpen')}</span><span class="grow"><span class="t">Open ${esc(ref.label)}</span></span>${icon('right')}</a>` : '';
  const counts = new Map(); for (const v of list) counts.set(v.part.id, (counts.get(v.part.id) || 0) + 1);
  const books = scopeParts(scope).filter(p => counts.has(p.id));
  const item = (v) => `<a class="item" href="${esc(v.href)}"><span class="grow"><span class="t">${esc(v.label)}</span><span class="s">${marked(v)}</span></span></a>`;

  function paint() {
    if (!list.length) {
      const wider = scope === 'bible' ? ['more', 'Look in the Apocrypha and Enoch'] : scope === 'more' ? null : ['bible', 'Look in the whole Bible'];
      found.innerHTML = `${verse}${verse ? '' : `<div class="empty">${icon('search')}<h3>No verse has ${/\s/.test(q) ? 'all of these words' : 'this word'}</h3>
        <p>Try fewer words. The King James Version often uses older words, such as “charity” for love and “Holy Ghost” for Holy Spirit.</p>
        <div class="row" style="justify-content:center">${exact ? '<button type="button" class="btn loose">Look for similar words too</button>' : ''}${wider ? `<button type="button" class="btn ghost wider" data-in="${wider[0]}">${wider[1]}</button>` : ''}</div></div>`}`;
      $('.loose', found)?.addEventListener('click', () => open(q, scope, false));
      $('.wider', found)?.addEventListener('click', (e) => open(q, e.currentTarget.dataset.in, exact));
      return;
    }
    const mine = only ? list.filter(v => v.part.id === only) : list;
    const some = mine.slice(0, shown), split = some.some(v => v.together) && some.some(v => !v.together);
    const near = some.filter(v => v.together), far = some.filter(v => !v.together);
    found.innerHTML = `${verse}
      <p style="margin:0"><b>${plural(mine.length)}</b> in ${esc(only ? books.find(b => b.id === only).name : scope === 'bible' ? 'the Bible' : scope === 'ot' || scope === 'nt' ? `the ${scopeName(scope)}` : scopeName(scope))}</p>
      ${books.length > 1 ? `<div class="tabbar books"><button type="button" class="tab ${only ? '' : 'on'}" data-b="">All</button>${books.map(b => `<button type="button" class="tab ${only === b.id ? 'on' : ''}" data-b="${b.id}">${esc(b.name)} ${counts.get(b.id)}</button>`).join('')}</div>` : ''}
      ${split ? '<div class="sec-title">Side by side</div>' : ''}${near.length ? `<div class="list">${near.map(item).join('')}</div>` : ''}
      ${split ? '<div class="sec-title">Anywhere in the verse</div>' : ''}${far.length ? `<div class="list">${far.map(item).join('')}</div>` : ''}
      ${mine.length > shown ? `<button type="button" class="btn ghost block more">Show more (${plural(mine.length - shown)} left)</button>` : ''}`;
    const bar = $('.books', found), on = $('.books .tab.on', found);
    if (bar && on) bar.scrollLeft = on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2;
    bar?.addEventListener('click', (e) => { const b = e.target.closest('.tab'); if (b) { only = b.dataset.b; shown = PAGE; paint(); } });
    $('.more', found)?.addEventListener('click', () => { shown += PAGE * 2; paint(); });
  }
  paint();
  if (kept?.key === key) { const { y } = kept; requestAnimationFrame(() => requestAnimationFrame(() => scroller?.scrollTo(0, y))); }
  let y = 0;
  const watch = () => { if (location.hash === key) y = scroller.scrollTop; };
  const target = scroller === document.scrollingElement ? window : scroller;
  target?.addEventListener('scroll', watch, { passive: true });
  return () => { alive = false; target?.removeEventListener('scroll', watch); kept = { key, shown, only, y }; };
}

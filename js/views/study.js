// AI Study: ask anything, study a passage (meaning, history, application, cross-references),
// search the Bible by topic, and get memory verses.
import { S } from '../state.js';
import { $, esc, icon, tabs, toast } from '../ui.js';
import { aiInto, ageOptions } from '../aiui.js';
import { passagePicker, passageText } from './pickers.js';
import { refToHash } from './bible.js';
import { track } from '../dash.js';
import { exportMenu, simpleDoc } from '../print.js';
import { md } from '../ui.js';

export default async function study(el, ctx) {
  ctx.title('AI Study Assistant', 'Explanations, history, application and more');
  el.innerHTML = `<div class="view-head"><h1>AI Study</h1><p>Your Bible study assistant.</p></div>
    <div class="tabbar"></div><div class="pane"></div>`;
  const pane = $('.pane', el);
  const names = ['Ask a question', 'Study a passage', 'Search by topic', 'Memory verses'];
  const views = [ask, passage, search, memory];
  tabs($('.tabbar', el), names, (i) => views[i](), 0);
  ask();

  function ask() {
    pane.innerHTML = `<div class="card stack">
      <label class="field"><span>What would you like to know?</span><textarea rows="3" class="q" placeholder="For example: What does it mean to be born again? Who was Melchizedek? How can I forgive someone who hurt me?"></textarea></label>
      <div class="row"><button type="button" class="btn gold go">${icon('sparkle')} Ask</button><button type="button" class="btn ghost mic hidden">${icon('mic')} Speak</button>
      <span class="spacer"></span><button type="button" class="btn sm ghost save hidden">${icon('print')} Print or send</button></div></div>
      <div class="card out hidden"></div>`;
    const q = $('.q', pane), out = $('.out', pane);
    let last = null;
    $('.go', pane).onclick = async () => {
      const question = q.value.trim();
      if (!question) { toast('Type or speak your question first.', 'err'); return; }
      out.classList.remove('hidden');
      last = await aiInto(out, 'ask', { question });
      if (last) { track('study', 'ask'); $('.save', pane).classList.remove('hidden'); }
    };
    $('.save', pane).onclick = () => last && exportMenu({ title: 'Bible Study Answer', name: 'Bible study answer', text: `${q.value}\n\n${last.text}`, html: simpleDoc('Bible Study', `<p><b>${esc(q.value)}</b></p>${md(last.text)}`) });
    import('../speech.js').then(({ wireDictation }) => wireDictation(q, $('.mic', pane)));
  }

  function passage() {
    pane.innerHTML = `<div class="card stack"><div class="pp"></div>
      <div class="row">${[['explain', 'Explain'], ['context', 'History & context'], ['application', 'Live it out'], ['crossrefs', 'Cross-references']].map(([k, l]) => `<button type="button" class="btn ${k === 'explain' ? 'gold' : ''}" data-k="${k}">${l}</button>`).join('')}
      <a class="btn ghost" href="#/visual">${icon('image')} Timeline, people & scenes</a><a class="btn ghost" href="#/sermon/new">${icon('note')} Sermon outline</a></div></div>
      <div class="card out hidden"></div>`;
    const picker = passagePicker($('.pp', pane), {});
    const out = $('.out', pane);
    pane.onclick = async (e) => {
      const b = e.target.closest('[data-k]'); if (!b) return;
      out.classList.remove('hidden');
      out.innerHTML = '<div class="loading"><span class="spin"></span>Reading the passage…</div>';
      let p;
      try { p = await passageText(picker.get(), S.prefs.tr); } catch (err) { out.innerHTML = `<div class="notice err">${esc(err.message)}</div>`; return; }
      const r = await aiInto(out, b.dataset.k, p);
      if (r?.json?.refs) out.innerHTML = `<h3>Cross-references for ${esc(p.ref)}</h3><div class="list">${r.json.refs.map(x => `<a class="item" href="${refToHash(x.ref)}"><span class="grow"><span class="t">${esc(x.ref)}</span><div class="s">${esc(x.why)}</div></span>${icon('right')}</a>`).join('')}</div>`;
      else if (r) out.insertAdjacentHTML('afterbegin', `<h3 class="gold-t">${esc(p.ref)}</h3>`);
      if (r) track('study', p.ref);
    };
  }

  function search() {
    pane.onclick = null;
    pane.innerHTML = `<div class="card stack"><label class="field"><span>Find passages about…</span><input type="search" class="q" placeholder="peace in hard times, forgiveness, God's promises, marriage, healing"></label>
      <div class="row"><button type="button" class="btn gold go">${icon('search')} Search</button></div></div><div class="out"></div>`;
    const q = $('.q', pane), out = $('.out', pane);
    const go = async () => {
      if (!q.value.trim()) return;
      const r = await aiInto(out, 'search', { query: q.value.trim() }, { busyText: 'Searching the Scriptures…' });
      if (r?.json?.results) out.innerHTML = `<div class="list">${r.json.results.map(x => `<a class="item" href="${refToHash(x.ref)}"><span class="avatar">${icon('bookOpen')}</span><span class="grow"><span class="t">${esc(x.ref)}</span><div class="s">${esc(x.why)}</div></span>${icon('right')}</a>`).join('')}</div>`;
    };
    $('.go', pane).onclick = go;
    q.onkeydown = (e) => { if (e.key === 'Enter') go(); };
    q.focus();
  }

  function memory() {
    pane.onclick = null;
    pane.innerHTML = `<div class="card stack"><div class="row"><input type="text" class="topic" placeholder="Theme, e.g. courage, love, prayer" style="flex:1 1 200px;width:auto">
      <select class="age" style="width:auto">${ageOptions('Young Adults (18-25)')}</select><button type="button" class="btn gold go">${icon('star')} Suggest verses</button></div></div><div class="out"></div>`;
    const out = $('.out', pane);
    $('.go', pane).onclick = async () => {
      const r = await aiInto(out, 'memory', { topic: $('.topic', pane).value.trim(), age: $('.age', pane).value });
      if (r?.json?.verses) {
        out.innerHTML = `<div class="grid lg">${r.json.verses.map(v => `<div class="card stack"><b class="gold-t">${esc(v.ref)}</b><p class="serif" style="margin:0;font-size:1.15em">${esc(v.text)}</p><p class="dim" style="margin:0">💡 ${esc(v.tip)}</p>
          <div class="row"><a class="btn sm ghost" href="${refToHash(v.ref)}">Open</a><a class="btn sm" href="#/games?play=scramble&ref=${encodeURIComponent(v.ref)}&text=${encodeURIComponent(v.text)}">${icon('game')} Practice</a></div></div>`).join('')}</div>`;
        track('memorize', 'suggest');
      }
    };
  }
}

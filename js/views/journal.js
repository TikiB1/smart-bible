// Prayer Room and Journal: a quiet guided prayer time (Adoration, Confession, Thanksgiving, Supplication),
// a prayer journal you can speak into, a gratitude list, sermon notes, and answered prayers.
import { api } from '../api.js';
import { $, esc, icon, toast, tabs, fmtDate, confirmBox } from '../ui.js';
import { aiInto } from '../aiui.js';
import { track } from '../dash.js';
import { exportMenu, simpleDoc } from '../print.js';
import * as music from '../music.js';

const STEPS = [
  ['Adoration', 'Praise God for who He is.', 'Psalm 145:3', 'Great is the LORD, and greatly to be praised; and his greatness is unsearchable.'],
  ['Confession', 'Be honest with God about where you fell short.', '1 John 1:9', 'If we confess our sins, he is faithful and just to forgive us our sins, and to cleanse us from all unrighteousness.'],
  ['Thanksgiving', 'Thank Him for what He has done.', '1 Thessalonians 5:18', 'In every thing give thanks: for this is the will of God in Christ Jesus concerning you.'],
  ['Supplication', 'Bring your needs and the needs of others.', 'Philippians 4:6', 'Be careful for nothing; but in every thing by prayer and supplication with thanksgiving let your requests be made known unto God.'],
];
const KINDS = [['prayer', 'Prayers'], ['journal', 'Journal'], ['gratitude', 'Gratitude'], ['sermon-notes', 'Sermon notes']];

export default async function journal(el, ctx) {
  ctx.title('Prayer Room', 'Talk to God anytime');
  el.innerHTML = `<div class="view-head"><h1>Prayer Room</h1><p>Talk to God anytime.</p></div>
    <div class="tabbar"></div><div class="pane"></div>`;
  const pane = $('.pane', el);
  let cleanup = () => {};
  tabs($('.tabbar', el), ['Guided prayer', 'My journal', 'Answered prayers'], (i) => { cleanup(); cleanup = [guided, book, answered][i]() || (() => {}); });
  cleanup = guided() || (() => {});

  function guided() {
    let i = 0, secs = 0, timer = null;
    pane.innerHTML = `<div class="card gold stack" style="text-align:center">
      <div class="row" style="justify-content:center">${STEPS.map((s, k) => `<span class="pill ${k === 0 ? 'gold' : ''}" data-k="${k}">${s[0]}</span>`).join('')}</div>
      <h2 class="script step-name" style="font-size:52px;margin:6px 0 0"></h2><p class="muted step-tip" style="margin:0"></p>
      <blockquote class="serif step-verse" style="font-size:1.25em;margin:8px auto;max-width:36em"></blockquote>
      <textarea rows="4" class="words" placeholder="Write or speak your prayer…"></textarea>
      <div class="row" style="justify-content:center"><button type="button" class="btn ghost back">${icon('left')} Back</button><button type="button" class="btn ghost mic hidden">${icon('mic')} Speak</button>
      <button type="button" class="btn ghost help">${icon('sparkle')} Help me pray</button><button type="button" class="btn gold next">Next ${icon('right')}</button></div>
      <div class="dim">Prayer time: <b class="clock">0:00</b> • <label class="check" style="display:inline-flex"><input type="checkbox" class="soft"> Soft music</label></div>
      <div class="helped" style="text-align:left"></div></div>`;
    const words = $('.words', pane);
    const entries = STEPS.map(() => '');
    const show = () => {
      const s = STEPS[i];
      $('.step-name', pane).textContent = s[0];
      $('.step-tip', pane).textContent = s[1];
      $('.step-verse', pane).innerHTML = `“${esc(s[3])}” <b>— ${esc(s[2])}</b>`;
      pane.querySelectorAll('[data-k]').forEach((p, k) => p.classList.toggle('gold', k === i));
      words.value = entries[i];
      $('.next', pane).innerHTML = i === STEPS.length - 1 ? `${icon('check')} Amen` : `Next ${icon('right')}`;
      $('.helped', pane).innerHTML = '';
    };
    show();
    timer = setInterval(() => { secs++; const c = $('.clock', pane); if (c) c.textContent = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`; }, 1000);
    words.oninput = () => { entries[i] = words.value; };
    $('.back', pane).onclick = () => { if (i > 0) { i--; show(); } };
    $('.next', pane).onclick = async () => {
      entries[i] = words.value;
      if (i < STEPS.length - 1) { i++; show(); return; }
      const text = STEPS.map((s, k) => entries[k].trim() ? `${s[0]}: ${entries[k].trim()}` : '').filter(Boolean).join('\n\n');
      track('pray', 'guided');
      if (text) {
        try { await api('/api/journal', { method: 'POST', body: { kind: 'prayer', title: `Guided prayer, ${fmtDate(Date.now())}`, body: text } }); toast('Amen. Your prayer is saved in your journal.', 'ok'); }
        catch (e) { toast(e.message, 'err'); }
      } else toast('Amen. God hears you.', 'ok');
      i = 0; entries.fill(''); show();
    };
    $('.help', pane).onclick = () => aiInto($('.helped', pane), 'prayer', { topic: `${STEPS[i][0]} (${STEPS[i][1]}) ${words.value}`.slice(0, 790) });
    let releaseMusic = null;
    $('.soft', pane).onchange = (e) => { if (e.target.checked) { music.play(); } else music.pause(); };
    import('../speech.js').then(({ wireDictation }) => wireDictation(words, $('.mic', pane)));
    return () => { clearInterval(timer); releaseMusic?.(); };
  }

  function book() {
    let kind = 'prayer';
    pane.innerHTML = `<div class="card stack"><div class="tabbar kinds"></div>
      <input type="text" class="title" maxlength="160" placeholder="Title (optional)">
      <textarea rows="5" class="body" placeholder="Write or speak…"></textarea>
      <div class="row"><select class="mood" style="width:auto"><option value="">How are you feeling?</option>${['Grateful', 'Joyful', 'Peaceful', 'Hopeful', 'Anxious', 'Sad', 'Tired', 'Struggling', 'Seeking'].map(m => `<option>${m}</option>`).join('')}</select>
      <span class="spacer"></span><button type="button" class="btn ghost mic hidden">${icon('mic')} Speak</button><button type="button" class="btn gold save">${icon('check')} Save</button></div>
      <p class="dim" style="margin:0">Your journal is private. It stays on this device, and in your own Google account when you sign in.</p></div><div class="list entries"></div>`;
    tabs($('.kinds', pane), KINDS.map(k => k[1]), (i) => { kind = KINDS[i][0]; $('.body', pane).placeholder = ['Dear Lord…', 'What is on your heart today?', 'Today I am thankful for…', 'Sermon title, Scripture, key points…'][i]; load(); });
    import('../speech.js').then(({ wireDictation }) => wireDictation($('.body', pane), $('.mic', pane)));
    const list = $('.entries', pane);
    async function load() {
      list.innerHTML = '<div class="loading"><span class="spin"></span></div>';
      try {
        const r = await api(`/api/journal?kind=${kind}`);
        list.innerHTML = r.items.length ? r.items.map(j => `<div class="card stack" data-id="${j.id}"><div class="row between"><b>${esc(j.title || fmtDate(j.created))}</b><span class="dim">${fmtDate(j.created)}${j.mood ? ` • ${esc(j.mood)}` : ''}</span></div>
          <div class="serif" style="white-space:pre-wrap;font-size:1.08em">${esc(j.body)}</div>
          <div class="row">${kind === 'prayer' ? `<button type="button" class="btn sm ${j.answered ? 'gold' : 'ghost'}" data-a="ans">${j.answered ? '🙌 Answered' : 'Mark answered'}</button>` : ''}
          <button type="button" class="btn sm ghost" data-a="print">${icon('print')} Print or send</button><span class="spacer"></span><button type="button" class="icon-btn" data-a="del" aria-label="Delete">${icon('trash')}</button></div></div>`).join('')
          : `<div class="empty">${icon('pen')}<h3>Nothing here yet</h3><p>Your entries will appear here.</p></div>`;
        list._items = r.items;
      } catch (e) { list.innerHTML = `<div class="notice err">${esc(e.message)}</div>`; }
    }
    list.onclick = async (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return;
      const id = +b.closest('[data-id]').dataset.id, j = list._items.find(x => x.id === id);
      if (b.dataset.a === 'ans') { await api(`/api/journal/${id}`, { method: 'PUT', body: { answered: !j.answered } }).catch(err => toast(err.message, 'err')); load(); }
      if (b.dataset.a === 'del' && await confirmBox('Delete this entry? This cannot be undone.', { ok: 'Delete', danger: true })) { await api(`/api/journal/${id}`, { method: 'DELETE' }); load(); }
      if (b.dataset.a === 'print') exportMenu({ title: j.title || 'Journal entry', text: j.body, html: simpleDoc(j.title || 'Journal', `<p style="white-space:pre-wrap">${esc(j.body)}</p>`, { subtitle: fmtDate(j.created) }) });
    };
    $('.save', pane).onclick = async () => {
      const body = $('.body', pane).value.trim();
      if (!body) { toast('Write something first.', 'err'); return; }
      try {
        await api('/api/journal', { method: 'POST', body: { kind, title: $('.title', pane).value.trim(), body, mood: $('.mood', pane).value } });
        $('.body', pane).value = ''; $('.title', pane).value = '';
        toast('Saved.', 'ok'); track('pray', kind); load();
      } catch (e) { toast(e.message, 'err'); }
    };
    load();
  }

  function answered() {
    pane.innerHTML = '<div class="loading"><span class="spin"></span></div>';
    api('/api/journal?kind=prayer').then(r => {
      const a = r.items.filter(j => j.answered);
      pane.innerHTML = `<div class="notice">“The LORD hath heard my supplication; the LORD will receive my prayer.” Psalm 6:9</div>` + (a.length
        ? `<div class="list">${a.map(j => `<div class="card stack"><b>🙌 ${esc(j.title || fmtDate(j.created))}</b><div class="serif" style="white-space:pre-wrap">${esc(j.body)}</div><span class="dim">Prayed ${fmtDate(j.created)} • Answered ${fmtDate(j.updated)}</span></div>`).join('')}</div>`
        : `<div class="empty">${icon('heart')}<h3>No answered prayers marked yet</h3><p>When God answers, mark the prayer in your journal and remember His faithfulness here.</p></div>`);
    }).catch(e => { pane.innerHTML = `<div class="notice err">${esc(e.message)}</div>`; });
  }
  return () => cleanup();
}

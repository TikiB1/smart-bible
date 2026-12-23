// Prayer Wall: the requests you carry to the Lord, your own and other people's. Pray through them one by one, send a
// request to family and friends, and celebrate the answers. The wall is kept on this person's own device.
import { api } from '../api.js';
import { $, esc, icon, toast, tabs, timeAgo, confirmBox, buzz, modal, shareText } from '../ui.js';
import { aiInto } from '../aiui.js';
import { say, hush } from '../talker.js';
import { ttsAvailable } from '../tts.js';

export default async function prayer(el, ctx) {
  ctx.title('Prayer Wall', 'Bear one another’s burdens (Galatians 6:2)');
  el.innerHTML = `<div class="view-head"><h1>Prayer Wall</h1><p>Bear one another’s burdens. Galatians 6:2</p></div>
    <div class="card stack">
      <label class="field"><span>Add a prayer request</span><textarea rows="3" class="body" maxlength="1200" placeholder="What shall we take to the Lord?"></textarea></label>
      <div class="row"><input type="text" class="who" maxlength="80" placeholder="For someone else? Their name" aria-label="Who the request is for" style="flex:1 1 180px;width:auto"><select class="cat" style="width:auto" aria-label="Kind of request"></select></div>
      <div class="row"><button type="button" class="btn ghost mic hidden">${icon('mic')} Speak</button><span class="spacer"></span><button type="button" class="btn addsend">${icon('share')} Add and send</button><button type="button" class="btn gold post">${icon('heart')} Add to my wall</button></div>
    </div>
    <div class="row between"><div class="tabbar" style="flex:1 1 260px"></div><button type="button" class="btn sm gold through hidden">🙏 Pray through my wall</button></div><div class="list wall"></div>`;
  const wall = $('.wall', el);
  const FILTERS = ['', 'mine', 'others', 'answered'];
  let filter = '', items = [], cats = '';
  tabs($('.tabbar', el), ['All', 'Mine', 'For others', 'Answered'], (i) => { filter = FILTERS[i]; load(); });
  import('../speech.js').then(({ wireDictation }) => wireDictation($('.body', el), $('.mic', el)));

  async function load() {
    try {
      const r = await api(`/api/prayers${filter ? `?filter=${filter}` : ''}`);
      if (r.categories.join() !== cats) { cats = r.categories.join(); $('.cat', el).innerHTML = r.categories.map(c => `<option>${c}</option>`).join(''); }
      items = r.items;
      $('.through', el).classList.toggle('hidden', !items.some(p => !p.answered));
      wall.innerHTML = items.length ? items.map(card).join('') : `<div class="empty">${icon('heart')}<h3>${filter === 'answered' ? 'No answered prayers yet' : filter === 'others' ? 'Nobody else on your wall yet' : 'Your wall is empty'}</h3><p>${filter === 'answered' ? 'When God answers, mark the request and it is kept here to remember.' : 'Add a request above, for yourself or for someone you love.'}</p></div>`;
    } catch (e) { wall.innerHTML = `<div class="notice err">${esc(e.message)}</div>`; }
  }
  const prayBtn = (p) => `🙏 ${p.today ? 'Prayed today' : 'I prayed'}${p.praying ? ` <span class="pill" style="margin-left:4px">${p.praying}</span>` : ''}`;
  const card = (p) => `<div class="card prayer-card ${p.answered ? 'answered' : ''}" data-id="${p.id}">
    <div class="row"><span class="avatar">${esc((p.name || '?')[0].toUpperCase())}</span><div class="grow"><b>${esc(p.mine ? 'My request' : p.name)}</b><div class="dim">${timeAgo(p.created)} • ${esc(p.category)}</div></div>
    ${p.answered ? '<span class="pill ok">🙌 Answered</span>' : ''}</div>
    <div class="body">${esc(p.body)}</div>
    <div class="acts">${p.answered ? '' : `<button type="button" class="btn sm ${p.today ? 'gold' : ''}" data-a="pray">${prayBtn(p)}</button><button type="button" class="btn sm ghost" data-a="help">${icon('sparkle')} Help me pray</button>`}
      <button type="button" class="btn sm ghost" data-a="send">${icon('share')} ${p.answered ? 'Share the praise' : 'Ask others to pray'}</button>
      <button type="button" class="btn sm ghost" data-a="answered">${p.answered ? 'Not answered yet' : 'God answered'}</button>
      <button type="button" class="icon-btn" data-a="del" aria-label="Delete">${icon('trash')}</button></div>
    <div class="helped"></div></div>`;

  const words = (p) => (p.answered
    ? `Praise God! He answered this prayer${p.mine ? '' : ` for ${p.name}`}:\n\n${p.body}\n\n“O give thanks unto the LORD; for he is good.” Psalm 107:1`
    : `Please pray with me${p.mine ? '' : ` for ${p.name}`}:\n\n${p.body}\n\n“Bear ye one another's burdens, and so fulfil the law of Christ.” Galatians 6:2`);
  const send = (p) => shareText({ title: p.answered ? 'Answered prayer' : 'Prayer request', text: words(p) });

  wall.onclick = async (e) => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const c = b.closest('[data-id]'), id = c.dataset.id, a = b.dataset.a, p = items.find(x => String(x.id) === id);
    try {
      if (a === 'pray') { const r = await api(`/api/prayers/${id}/pray`, { method: 'POST', body: {} }); p.praying = r.praying; p.today = true; b.classList.add('gold'); b.innerHTML = prayBtn(p); buzz(30); }
      if (a === 'help') aiInto($('.helped', c), 'prayer', { topic: p.body.slice(0, 780) });
      if (a === 'send') send(p);
      if (a === 'answered') { await api(`/api/prayers/${id}/answered`, { method: 'POST', body: {} }); if (!p.answered) toast('Praise God! It is kept under Answered.', 'ok', 4000); load(); }
      if (a === 'del' && await confirmBox('Delete this prayer request?', { ok: 'Delete', danger: true })) { await api(`/api/prayers/${id}`, { method: 'DELETE' }); load(); }
    } catch (err) { toast(err.message, 'err'); }
  };

  async function add(btn, thenSend) {
    const body = $('.body', el).value.trim();
    if (!body) { toast('Write the request first.', 'err'); return; }
    btn.disabled = true;
    try {
      const r = await api('/api/prayers', { method: 'POST', body: { body, category: $('.cat', el).value, who: $('.who', el).value.trim() } });
      $('.body', el).value = ''; $('.who', el).value = '';
      await load();
      if (thenSend) send(items.find(p => p.id === r.id) || { body, mine: true });
      else toast('It is on your wall. The Lord hears you.', 'ok');
    } catch (err) { toast(err.message, 'err'); } finally { btn.disabled = false; }
  }
  $('.post', el).onclick = (e) => add(e.currentTarget, false);
  $('.addsend', el).onclick = (e) => add(e.currentTarget, true);

  // One request at a time, with a quiet screen.
  $('.through', el).onclick = () => {
    const open = items.filter(p => !p.answered);
    let i = 0;
    const m = modal({ title: 'Prayer time', cls: 'pray-time', body: '<div class="pt"></div>', onClose: () => { hush(); load(); } });
    const box = $('.pt', m.body);
    const draw = () => {
      hush();
      if (i >= open.length) { box.innerHTML = '<div class="empty"><h3>Amen</h3><p>“The effectual fervent prayer of a righteous man availeth much.” James 5:16</p></div>'; setTimeout(() => m.close(), 4200); return; }
      const p = open[i];
      box.innerHTML = `<div class="stack" style="text-align:center"><span class="dim">${i + 1} of ${open.length} • ${esc(p.category)}</span><b class="gold-t">${esc(p.mine ? 'My request' : p.name)}</b>
        <div class="serif" style="font-size:1.35em;white-space:pre-wrap">${esc(p.body)}</div>
        <div class="row" style="justify-content:center">${ttsAvailable() ? `<button type="button" class="btn ghost" data-t="hear">${icon('volume')} Read it to me</button>` : ''}<button type="button" class="btn ghost" data-t="skip">Skip</button><button type="button" class="btn gold lg" data-t="amen">Amen</button></div></div>`;
    };
    box.onclick = async (e) => {
      const t = e.target.closest('[data-t]')?.dataset.t; if (!t) return;
      if (t === 'hear') { say(`${open[i].mine ? 'Lord, hear my prayer.' : `Lord, we pray for ${open[i].name}.`} ${open[i].body}`); return; }
      if (t === 'amen') { await api(`/api/prayers/${open[i].id}/pray`, { method: 'POST', body: {} }).catch(() => {}); buzz(30); }
      i++; draw();
    };
    draw();
  };
  load();
  return () => hush();
}

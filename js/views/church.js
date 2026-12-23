// The "Church events" tab of the Event Studio: the church profile, upcoming events, what's new and the latest service videos.
// Add your own events by hand; the auto-updater keeps the rest current from the church's public website, calendar and videos.
import { api } from '../api.js';
import { $, esc, icon, toast, modal, confirmBox, timeAgo, fmtDate, openExternal, tabs, busy } from '../ui.js';
import { loadChurch } from '../dash.js';

const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const KIND_LABEL = { event: 'New event', 'event-changed': 'Event changed', 'event-removed': 'Event removed', detail: 'Church detail updated', 'detail-pending': 'Waiting for your OK', site: 'Church website', video: 'New video' };
const KIND_ICON = { site: 'globe', video: 'video' };

export function emblem(colors = {}, size = 64) {
  const p = colors.primary || '#4b1d7a', a = colors.accent || '#c9a227';
  return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" aria-hidden="true"><circle cx="32" cy="32" r="30" fill="${p}" stroke="${a}" stroke-width="3"/><path d="M32 12v40M20 24h24" stroke="${a}" stroke-width="5" stroke-linecap="round"/><g stroke="${a}" stroke-width="1.6" opacity=".7"><path d="M32 6v4M32 54v4M6 32h4M54 32h4M13 13l3 3M48 48l3 3M51 13l-3 3M16 48l-3 3"/></g></svg>`;
}

export async function churchPane(el, part = '') {
  el.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  let home;
  try { home = await api('/api/church'); } catch (e) { el.innerHTML = `<div class="notice err">${esc(e.message)}</div>`; return; }
  const c = home.church;
  const logo = c.logo ? `<img src="${esc(c.logo)}" alt="" style="width:72px;height:72px;object-fit:contain;border-radius:14px;background:#fff">` : emblem(c.colors, 72);
  const addr = [c.address, c.city, [c.state, c.zip].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  el.innerHTML = `<div class="card gold stack"><div class="row" style="align-items:center">${logo}<div class="grow"><h2 style="margin:0">${esc(c.name)}</h2><div class="gold-t">${esc(c.tagline || '')}</div>${c.pastor ? `<div class="dim">${esc(c.pastor)}</div>` : ''}</div></div>
      <div class="row">${addr ? `<button type="button" class="btn sm ghost" style="white-space:normal;text-align:left" data-ext="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.name}, ${addr}`)}">${icon('map')} ${esc(addr)}</button>` : ''}
      ${c.phone ? `<a class="btn sm ghost" href="tel:${esc(c.phone.replace(/[^\d+]/g, ''))}">${icon('phone')} ${esc(c.phone)}</a>` : ''}${c.website ? `<button type="button" class="btn sm ghost" data-ext="${esc(/^https?:/.test(c.website) ? c.website : 'https://' + c.website)}">${icon('globe')} Website</button>` : ''}</div>
      ${(c.services || []).length ? `<div class="sec-title" style="margin-top:4px">Worship & Bible study</div><div class="list">${c.services.map(s => `<div class="item"><span class="avatar">${icon('clock')}</span><span class="grow"><span class="t">${esc(s.name)}</span><div class="s">${esc(s.day)} ${esc(s.time)}</div></span></div>`).join('')}</div>` : ''}
      ${c.mission ? `<p class="serif" style="margin:0;font-size:1.08em">${esc(c.mission)}</p>` : ''}</div>
    <div class="tabbar parts"></div><div class="part"></div>`;
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-ext]'); if (b) openExternal(b.dataset.ext); });
  const pane = $('.part', el);
  const names = ['Upcoming', "What's new", 'Videos', 'Auto-updater'];
  const fns = [() => upcoming(pane, home), () => whatsNew(pane, home), () => videos(pane, home), () => autoUpdater(pane)];
  const start = Math.max(0, names.indexOf(part));
  tabs($('.parts', el), names, (i) => fns[i](), start);
  fns[start]();
}

function dateBox(starts) {
  const [y, m, d] = String(starts).slice(0, 10).split('-').map(Number);
  return `<div class="datebox"><b>${MON[(m || 1) - 1]}</b><span>${d || ''}</span></div>`;
}

async function upcoming(pane, home) {
  pane.onclick = null;
  pane.innerHTML = `<div class="row"><button type="button" class="btn gold add">${icon('plus')} Add an event</button><span class="dim">Your own events stay when the auto-updater runs.</span></div>
    <div class="list ev"><div class="loading"><span class="spin"></span></div></div>`;
  let items = [];
  try { items = (await api('/api/calendar?limit=80')).items; } catch { items = home.events; }
  $('.ev', pane).innerHTML = items.length ? items.map(e => `<div class="card event-row" data-id="${e.id}">${dateBox(e.starts)}<div><b>${esc(e.title)}</b><div class="dim">${esc(e.when)}${e.location ? ` • ${esc(e.location)}` : ''}</div>${e.detail ? `<div style="margin-top:4px">${esc(e.detail)}</div>` : ''}${e.source && e.source !== 'manual' ? `<div class="dim" style="font-size:.85em">From the church ${e.source === 'ics' ? 'calendar' : 'website'}</div>` : ''}</div>
    <div class="row nowrap">${e.url ? `<button type="button" class="icon-btn" data-ext="${esc(e.url)}" aria-label="More info">${icon('link')}</button>` : ''}<button type="button" class="icon-btn edit" aria-label="Edit">${icon('pen')}</button><button type="button" class="icon-btn del" aria-label="Remove">${icon('trash')}</button></div></div>`).join('')
    : `<div class="empty">${icon('calendar')}<h3>No upcoming events listed</h3><p>Add one above. New events from the church website appear here by themselves.</p></div>`;
  pane.onclick = async (e) => {
    if (e.target.closest('.add')) return eventForm(null, () => upcoming(pane, home));
    const row = e.target.closest('[data-id]'); if (!row) return;
    const ev = items.find(x => String(x.id) === row.dataset.id);
    if (e.target.closest('.edit')) eventForm(ev, () => upcoming(pane, home));
    if (e.target.closest('.del') && await confirmBox(`Remove “${ev.title}” from the calendar?`, { ok: 'Remove', danger: true })) { await api(`/api/calendar/${encodeURIComponent(ev.id)}`, { method: 'DELETE' }).catch(err => toast(err.message, 'err')); upcoming(pane, home); }
  };
}

function eventForm(ev, done) {
  const [date, start] = String(ev?.starts || '').split('T');
  const [endDate, end] = String(ev?.ends || '').split('T');
  modal({
    title: ev ? 'Edit event' : 'Add an event',
    body: `<label class="field"><span>Title</span><input type="text" class="t" maxlength="120" value="${esc(ev?.title || '')}" placeholder="Men's Prayer Breakfast"></label>
      <div class="row"><label class="field" style="flex:1"><span>Date</span><input type="date" class="d" value="${esc(date || '')}"></label><label class="field" style="flex:1"><span>Starts</span><input type="time" class="s" value="${esc(start || '')}"></label><label class="field" style="flex:1"><span>Ends</span><input type="time" class="e" value="${esc(end || '')}"></label></div>
      <label class="field"><span>Last day (for events that run several days)</span><input type="date" class="ed" value="${esc(endDate && endDate !== date ? endDate : '')}"></label>
      <label class="field"><span>Location</span><input type="text" class="l" maxlength="160" value="${esc(ev?.location || '')}" placeholder="Fellowship Hall"></label>
      <label class="field"><span>Details</span><textarea class="x" rows="3" maxlength="1500">${esc(ev?.detail || '')}</textarea></label>`,
    actions: [{ label: 'Cancel' }, { label: ev ? 'Save' : 'Add event', kind: 'gold', onClick: async (b) => {
      const body = { title: $('.t', b).value.trim(), date: $('.d', b).value, start: $('.s', b).value, end: $('.e', b).value, endDate: $('.ed', b).value, location: $('.l', b).value.trim(), detail: $('.x', b).value.trim() };
      if (!body.title || !body.date) { toast('Add a title and a date.', 'err'); return false; }
      if (ev) await api(`/api/calendar/${encodeURIComponent(ev.id)}`, { method: 'PUT', body }); else await api('/api/calendar', { method: 'POST', body });
      toast(ev ? 'Event saved.' : 'Event added.', 'ok');
      done();
    } }],
  });
}

async function whatsNew(pane, home) {
  pane.onclick = null;
  pane.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  try {
    const r = await api('/api/updates');
    pane.innerHTML = `${home.announcements.length ? `<div class="sec-title">Announcements</div><div class="list">${home.announcements.map(a => `<div class="card"><b>${esc(a.title)}</b><div>${esc(a.detail)}</div></div>`).join('')}</div>` : ''}
      <div class="sec-title">Recent changes</div><div class="list">${r.items.length ? r.items.map(u => { const url = /^https?:/.test(u.data?.url || '') ? u.data.url : '', tag = url ? 'button' : 'div'; return `<${tag} ${url ? `type="button" data-ext="${esc(url)}"` : ''} class="item"><span class="avatar">${icon(u.kind.startsWith('event') ? 'calendar' : KIND_ICON[u.kind] || 'church')}</span><span class="grow"><span class="t">${esc(u.title)}</span><div class="s">${esc([KIND_LABEL[u.kind], u.detail].filter(Boolean).join(' • '))}</div></span><span class="dim">${timeAgo(u.at)}</span>${u.at > r.seen ? '<span class="pill gold">New</span>' : ''}</${tag}>`; }).join('') : '<p class="dim">Nothing new in the last few weeks.</p>'}</div>
      ${home.sync?.lastOk ? `<p class="dim">Church details last checked ${timeAgo(home.sync.lastOk)}.</p>` : ''}`;
    if (r.unseen) await api('/api/updates/seen', { method: 'POST', body: {} }).catch(() => {});
  } catch (e) { pane.innerHTML = `<div class="notice err">${esc(e.message)}</div>`; }
}

const channel = (y) => (/^https?:/.test(y) ? y : `https://www.${y.replace(/^www\./, '')}`);

function videos(pane, home) {
  pane.onclick = null;
  const c = home.church;
  pane.innerHTML = home.videos.length ? `<div class="list">${home.videos.map(v => `<button type="button" class="item" data-ext="https://www.youtube.com/watch?v=${esc(v.id)}"><span class="avatar">${icon('video')}</span><span class="grow"><span class="t">${esc(v.title)}</span><div class="s">${v.published ? fmtDate(v.published) : ''} • YouTube</div></span>${icon('right')}</button>`).join('')}</div>`
    : `<div class="empty">${icon('video')}<h3>No videos yet</h3><p>${c.youtube ? 'Recent services appear here after the next update.' : 'The church\'s YouTube channel has not been set.'}</p></div>`;
  if (c.youtube) pane.insertAdjacentHTML('beforeend', `<div class="row" style="margin-top:10px"><button type="button" class="btn" data-ext="${esc(channel(c.youtube))}">${icon('video')} Open the church’s YouTube channel</button></div>`);
}

async function autoUpdater(pane) {
  pane.onclick = null;
  let s;
  try { s = await api('/api/updater'); } catch (e) { pane.innerHTML = `<div class="notice err">${esc(e.message)}</div>`; return; }
  const draw = () => {
    const cf = s.config, st = s.status;
    pane.innerHTML = `<div class="card stack"><div class="row between"><b>Keep church events and details up to date</b><label class="switch" style="margin:0"><span></span><input type="checkbox" class="en" ${cf.enabled ? 'checked' : ''}></label></div>
      <p class="dim" style="margin:0">While the app is open, it looks at the church’s own website, calendar and YouTube channel every few hours. New, changed and cancelled events appear under What’s new. Your own events are never changed, and anything it did can be undone below.</p>
      ${st.can ? `<div class="row"><button type="button" class="btn gold run" ${st.running ? 'disabled' : ''}>${icon('refresh')} ${st.running ? 'Checking…' : 'Check now'}</button><span class="dim">${st.lastRun ? `Last check ${timeAgo(st.lastRun)}` : 'Not checked yet.'}${st.lastSummary ? ` • ${esc(st.lastSummary)}` : ''}</span></div>` : '<div class="notice">A web page may not read another website, so this check runs in the Android app and the Windows program. Your own events work here as usual.</div>'}
      ${st.lastError ? `<div class="notice err">${esc(st.lastError)}</div>` : ''}${(st.notes || []).length ? `<ul class="dim" style="margin:0">${st.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}</div>
      <details class="card stack more"><summary><b>Where it looks</b></summary>
      <label class="field"><span>Church website</span><input type="url" class="ws" value="${esc(cf.website || '')}" placeholder="https://truelightchurchbaptist.org"></label>
      <label class="field"><span>Pages to read (one per line)</span><textarea class="pg" rows="3" placeholder="/events&#10;/about">${esc((cf.pages || []).join('\n'))}</textarea></label>
      <label class="field"><span>Calendar feed (.ics), if the church has one</span><input type="url" class="ics" value="${esc(cf.ics || '')}" placeholder="https://calendar.google.com/calendar/ical/…/basic.ics"></label>
      <label class="field"><span>YouTube channel</span><input type="url" class="yt" value="${esc(cf.youtube || '')}" placeholder="https://www.youtube.com/@TLCBChicago"></label>
      <div class="row"><label class="row" style="gap:8px">Check every <select class="hrs" style="width:auto">${[2, 4, 6, 12, 24, 48].map(h => `<option value="${h}" ${h === cf.everyHours ? 'selected' : ''}>${h} hours</option>`).join('')}</select></label>
      <label class="check"><input type="checkbox" class="aa" ${cf.autoApply ? 'checked' : ''}> Change the address, phone or service times without asking me</label></div>
      ${st.ai ? '' : '<p class="dim" style="margin:0">Events that are only written as sentences on the website need Claude to read them. You can add a Claude key under Settings, This device.</p>'}
      <div class="row"><button type="button" class="btn gold sv">${icon('check')} Save</button></div></details>
      <div class="sec-title">What it changed</div><div class="list">${s.log.length ? s.log.map(u => `<div class="item" data-u="${esc(u.id)}"><span class="grow"><span class="t">${esc(u.title)}</span><div class="s">${esc([KIND_LABEL[u.kind] || u.kind, u.detail, timeAgo(u.at)].filter(Boolean).join(' • '))}</div></span>
        ${u.undone ? '<span class="pill">Undone</span>' : u.kind === 'detail-pending' ? `<button type="button" class="btn sm gold ap">${icon('check')} Apply</button>` : u.kind === 'site' || u.kind === 'video' ? '' : `<button type="button" class="btn sm ghost un">${icon('refresh')} Undo</button>`}</div>`).join('') : '<p class="dim">Nothing yet.</p>'}</div>`;
    $('.en', pane).onchange = async (e) => { try { s = await api('/api/updater', { method: 'PUT', body: { ...cf, enabled: e.target.checked } }); toast(e.target.checked ? 'The auto-updater is on.' : 'The auto-updater is off.', 'ok', 1800); } catch (err) { toast(err.message, 'err'); draw(); } };
  };
  draw();
  pane.onclick = async (e) => {
    const change = (what) => api(`/api/updater/changes/${encodeURIComponent(e.target.closest('[data-u]').dataset.u)}/${what}`, { method: 'POST', body: {} });
    try {
      if (e.target.closest('.sv')) {
        s = await api('/api/updater', { method: 'PUT', body: { enabled: $('.en', pane).checked, website: $('.ws', pane).value.trim(), pages: $('.pg', pane).value, ics: $('.ics', pane).value.trim(), youtube: $('.yt', pane).value.trim(), everyHours: +$('.hrs', pane).value, autoApply: $('.aa', pane).checked } });
        draw(); toast('Saved.', 'ok');
      } else if (e.target.closest('.run')) {
        const r = await busy(e.target.closest('.run'), api('/api/updater/run', { method: 'POST', body: {} }));
        if (!r) return;
        s = r; draw(); toast(s.result?.summary || 'Check finished.', s.result?.ok ? 'ok' : 'err', 6000); loadChurch();
      } else if (e.target.closest('.un')) { s = await change('undo'); draw(); toast('Undone.', 'ok'); loadChurch(); }
      else if (e.target.closest('.ap')) { s = await change('apply'); draw(); toast('Applied.', 'ok'); loadChurch(); }
    } catch (err) { toast(err.message, 'err', 6000); draw(); }
  };
}

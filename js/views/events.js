// Event Studio: prayer breakfast programs, flyers, invitations, table tents, prayer cards, menus, tickets, sign-in
// sheets and certificates. True Light Baptist Church is the usual host; another church can be chosen or added as
// the host of a particular breakfast, which changes only that event's documents. The AI designer makes a fresh design,
// also from an uploaded template (photo, PDF, Word or text). Everything prints, saves as PDF or picture, or goes out by email.
import { local } from '../state.js';
import { api, ai } from '../api.js';
import { $, $$, esc, icon, toast, modal, confirmBox, debounce, timeAgo, tabs, renew, blobToBase64 } from '../ui.js';
import { DOCS, EVENT_TYPES, defaultDetails, fitWording, renderDoc, eventText, detailsForAi, churchForAi, logoOf } from '../templates.js';
import { mountPreview, cleanDesign, printDoc, savePdf, emailDoc, exportMenu } from '../print.js';
import { parseRef } from '../refparser.js';
import { passage } from '../bibledata.js';
import { noteHTML } from '../aiui.js';
import { inflate } from '../handout.js';
import { churchPane } from './church.js';

const DRAFT = 'eventDraft';
const TABS = ['Templates', 'Details', 'AI Designer', 'Saved', 'Church events'];
const AI_DOCS = [['Program', 'letter-landscape'], ['Flyer', 'letter'], ['Invitation', 'card'], ['Table tent', 'table-tent'], ['Prayer guide', 'letter'],
  ['Menu card', 'half-letter'], ['Tickets', 'letter'], ['Poster', 'poster'], ['Bulletin cover', 'letter'], ['Certificate', 'letter-landscape'], ['Name tags', 'letter'], ['Other', 'letter']];
const PAPERS = [['letter', 'Letter, portrait (8.5 × 11 in)'], ['letter-landscape', 'Letter, landscape (11 × 8.5 in)'], ['half-letter', 'Half letter (5.5 × 8.5 in)'],
  ['card', 'Card (5 × 7 in)'], ['poster', 'Poster (11 × 17 in)'], ['table-tent', 'Table tent (letter, folded)']];
const STYLES = ['Royal purple and gold with rays of light', 'Stained glass window', 'African kente and gold', 'Elegant black and gold', 'Soft watercolor florals', 'Warm sunrise colors', 'Clean and modern', 'Classic church bulletin', 'Easter cross', 'Christmas night'];

let churches = [], homeId = 1, ev = null, dirty = false, upload = null;

const fresh = () => ({ id: null, preset: 'program', churchId: homeId, data: { details: defaultDetails(), ai: null } });
const host = () => churches.find(c => c.id === ev.churchId) || churches.find(c => c.id === homeId) || churches[0] || {};
const home = () => churches.find(c => c.id === homeId) || {};
const docOf = (id) => DOCS.find(x => x.id === id) || DOCS[0];

// ---------- choosing the host ----------
// Our church first, the Salem District second, then churches added here, then the district's member churches by area.
const AREAS = [['south', 'South Side churches'], ['west', 'West Side churches'], ['suburbs', 'Suburban churches']];
function hostOptions() {
  const opt = (c) => `<option value="${c.id}" ${c.id === ev.churchId ? 'selected' : ''}>${esc(c.name)}${c.id === homeId ? ' (our church)' : ''}</option>`;
  const group = (label, list) => (list.length ? `<optgroup label="${label}">${list.map(opt).join('')}</optgroup>` : '');
  const others = churches.filter(c => c.id !== homeId);
  return churches.filter(c => c.id === homeId).concat(others.filter(c => c.group === 'association')).map(opt).join('')
    + group('Churches we added', others.filter(c => c.group !== 'association' && !AREAS.some(([g]) => g === c.group)))
    + AREAS.map(([g, label]) => group(label, others.filter(c => c.group === g))).join('')
    + '<option value="add">+ Add another church…</option>';
}
function hostNote() {
  const h = host();
  if (h.id === homeId) return `<small class="dim">${esc(h.name || 'Our church')} is our church and the usual host. When another church hosts a breakfast, choose or add it here. It changes only this event's documents.</small>`;
  const place = !h.address && !ev.data.details.address ? `${esc(h.short || h.name)} has no street address, so fill in <b>Where it will be held</b> below.` : '';
  const check = h.verify ? `<b>Confirm before printing:</b> ${esc(h.verify)}` : '';
  return [place, check].filter(Boolean).map(t => `<div class="notice">${t}</div>`).join('')
    + `<small class="dim">${h.group ? 'These details come from the Salem District\'s website and church listings. Confirm the pastor, address and phone with the church before printing.' : 'This church was added by hand.'} Choosing it changes only this event\'s documents.</small>`;
}
const placeOptions = () => churches.filter(c => c.address).map(c => `<option value="${esc([c.name, c.address, c.city, [c.state, c.zip].filter(Boolean).join(' ')].filter(Boolean).join(', '))}"></option>`).join('');

async function loadChurches() {
  const r = await api('/api/churches');
  churches = r.items; homeId = r.home;
}

export default async function events(el, ctx) {
  ctx.title('Event Studio', 'Prayer breakfast printables');
  el.innerHTML = `<div class="view-head"><h1>Event Studio</h1></div><div class="loading"><span class="spin"></span>Loading…</div>`;
  try { await loadChurches(); } catch (e) { el.innerHTML = `<div class="notice err">${esc(e.message)}</div>`; return; }
  const id = Number(ctx.params[0]) || 0;
  ev = null;
  if (id) {
    try { const r = await api(`/api/events/${id}`); ev = { id: r.id, preset: r.preset || 'program', churchId: r.church_id || homeId, data: r.data || {} }; }
    catch (e) { toast(e.message, 'err'); }
  }
  if (!ev) ev = local.get(DRAFT) || fresh();
  ev.data ||= {}; ev.data.details = { ...defaultDetails(), ...(ev.data.details || {}) };
  if (!churches.some(c => c.id === ev.churchId)) ev.churchId = homeId;
  dirty = false;
  const cleanups = [];
  const ctrl = new AbortController();
  cleanups.push(() => ctrl.abort());

  el.innerHTML = `<div class="view-head"><h1>Event Studio</h1><p>Prayer breakfast programs, flyers, tickets and more, ready to print, save as PDF or email.</p></div>
    <div class="card stack one-event"><div class="row" style="align-items:center"><img class="host-logo hl" alt="">
      <label class="field grow" style="min-width:210px"><span>Hosted by</span><select class="host" aria-describedby="host-note"></select></label>
      <button type="button" class="btn sm ghost addc">${icon('plus')} Add a host church</button><button type="button" class="btn sm ghost editc">${icon('pen')} Edit church</button></div>
      <div class="stack" id="host-note"></div><datalist id="places"></datalist></div>
    <div class="row toolbar-sticky one-event"><div class="grow"><b class="et"></b> <span class="pill dirty hidden">Not saved</span><small class="dim eh"></small></div>
      <button type="button" class="btn sm ghost newb">${icon('plus')} New event</button><button type="button" class="btn sm gold saveb">${icon('check')} Save</button></div>
    <div class="tabbar"></div><div class="pane"></div>`;
  let pane = $('.pane', el);
  let tab = Math.max(0, TABS.indexOf(ctx.query.get('tab')));
  let paneCleanup = () => {};

  const hosts = () => {
    $('.hl', el).src = logoOf(host());
    $('.host', el).innerHTML = hostOptions();
    $('#places', el).innerHTML = placeOptions();
  };
  let noted = null;
  const header = () => {
    const h = host(), note = hostNote();
    if (note !== noted) { noted = note; $('#host-note', el).innerHTML = note; }
    $('.et', el).textContent = ev.data.details.title || 'Untitled event';
    $('.eh', el).textContent = ev.churchId !== homeId ? `Hosted by ${h.name}` : '';
    $('.dirty', el).classList.toggle('hidden', !dirty);
  };
  const saveDraft = debounce(() => local.set(DRAFT, ev), 600);
  const touch = () => { dirty = true; saveDraft(); header(); };
  const show = (i) => {
    tab = i; paneCleanup(); paneCleanup = () => {}; pane = renew(pane);
    $$('.one-event', el).forEach((x) => x.classList.toggle('hidden', i === 4));          // the church's calendar is about no single event
    if (i === 4) { churchPane(pane, ctx.query.get('part') || ''); return; }
    paneCleanup = [templatesPane, detailsPane, aiPane, savedPane][i](pane, { touch, header, reopen, signal: ctrl.signal }) || (() => {});
  };
  const setHost = (id) => { ev.churchId = id; fitWording(ev.data.details, id === homeId); hosts(); touch(); };
  function reopen(i = tab) { hosts(); header(); tabs($('.tabbar', el), TABS, show, i); show(i); }

  const addChurch = () => churchForm(null, async (newId) => { await loadChurches(); if (newId) setHost(newId); reopen(); });
  $('.host', el).onchange = (e) => {
    if (e.target.value === 'add') { hosts(); addChurch(); return; }
    setHost(Number(e.target.value)); show(tab);
  };
  $('.addc', el).onclick = addChurch;
  $('.editc', el).onclick = () => churchForm(host(), async (gone) => { await loadChurches(); if (gone && !churches.some(c => c.id === ev.churchId)) setHost(homeId); touch(); reopen(); });
  $('.newb', el).onclick = async () => {
    if (dirty && !(await confirmBox('Start a new event? Changes to this one that are not saved will be lost.', { ok: 'Start new' }))) return;
    ev = fresh(); dirty = false; local.set(DRAFT, ev); history.replaceState(null, '', '#/events'); reopen(0);
  };
  $('.saveb', el).onclick = async (e) => {
    const b = e.currentTarget; b.disabled = true;
    try { await saveEvent(); toast('Event saved.', 'ok'); header(); } catch (err) { toast(err.message, 'err'); } finally { b.disabled = false; }
  };
  const onKey = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); $('.saveb', el)?.click(); } };
  document.addEventListener('keydown', onKey);
  cleanups.push(() => document.removeEventListener('keydown', onKey));
  reopen(tab);
  return () => { paneCleanup(); cleanups.forEach(f => f()); local.set(DRAFT, ev); };
}

async function saveEvent() {
  const d = ev.data.details;
  const body = { title: (d.title || d.eventType || 'Prayer Breakfast').slice(0, 160), preset: ev.preset, churchId: ev.churchId, data: ev.data };
  if (ev.id) await api(`/api/events/${ev.id}`, { method: 'PUT', body });
  else { const r = await api('/api/events', { method: 'POST', body }); ev.id = r.id; history.replaceState(null, '', `#/events/${r.id}`); }
  dirty = false; local.set(DRAFT, ev);
}

function exportsFor(getHtml, name) {
  const title = () => ev.data.details.title || 'Prayer Breakfast';
  const text = () => eventText(ev.data.details, host());
  return {
    print: () => printDoc(getHtml(), { name: name() }),
    pdf: () => savePdf(getHtml(), { name: name() }),
    email: () => emailDoc({ subject: title(), text: text(), html: getHtml(), filename: name() }),
    more: () => exportMenu({ title: title(), html: getHtml(), text: text(), name: name() }),
  };
}
const exportRow = () => `<div class="row"><button type="button" class="btn sm" data-x="print">${icon('print')} Print</button><button type="button" class="btn sm" data-x="pdf">${icon('download')} Save as PDF</button>
  <button type="button" class="btn sm" data-x="email">${icon('mail')} Email</button><button type="button" class="btn sm ghost" data-x="more">${icon('share')} More ways to share</button></div>`;

// ---------- Templates ----------
function templatesPane(pane, { touch }) {
  const d = ev.data.details;
  pane.innerHTML = `<div class="doc-chips">${DOCS.map(x => `<button type="button" class="btn sm ${x.id === ev.preset ? 'on' : 'ghost'}" data-doc="${x.id}">${icon(x.icon)} ${esc(x.name)}</button>`).join('')}</div>
    <p class="dim desc" style="margin:2px 0"></p>
    <div class="card row" style="align-items:flex-end">
      <label class="field" style="flex:2 1 220px"><span>Title</span><input type="text" data-q="title" maxlength="120" value="${esc(d.title)}"></label>
      <label class="field" style="flex:1 1 150px"><span>Date</span><input type="date" data-q="date" value="${esc(d.date)}"></label>
      <label class="field" style="flex:1 1 120px"><span>Starts</span><input type="time" data-q="time" value="${esc(d.time)}"></label>
      <label class="field" style="flex:2 1 200px"><span>Speaker</span><input type="text" data-q="speaker" maxlength="80" value="${esc(d.speaker)}" placeholder="Name of the guest speaker"></label>
      ${!host().address || d.address ? `<label class="field" style="flex:1 1 100%"><span>Where it will be held</span><input type="text" data-q="address" list="places" maxlength="180" value="${esc(d.address)}" placeholder="Choose a church, or type the place and street address"></label>` : ''}
      <small class="dim" style="flex-basis:100%">Everything else, like the order of service, prayer focus and menu, is on the Details tab. Highlighted [notes] still need filling in; they don't show when printed.</small></div>
    ${exportRow()}<div class="pv"></div>`;
  const pv = mountPreview($('.pv', pane));
  const html = () => renderDoc(ev.preset, ev.data.details, host());
  const name = () => `${ev.data.details.title || 'Prayer Breakfast'} - ${docOf(ev.preset).name}`;
  const draw = () => { $('.desc', pane).textContent = docOf(ev.preset).desc; pv.show(html()); };
  const redraw = debounce(draw, 450);
  draw();
  const x = exportsFor(html, name);
  pane.addEventListener('click', (e) => {
    const c = e.target.closest('[data-doc]');
    if (c) { ev.preset = c.dataset.doc; $$('[data-doc]', pane).forEach(b => { b.classList.toggle('on', b === c); b.classList.toggle('ghost', b !== c); }); touch(); draw(); return; }
    const b = e.target.closest('[data-x]'); if (b) x[b.dataset.x]();
  });
  pane.addEventListener('input', (e) => { const k = e.target.dataset.q; if (!k) return; ev.data.details[k] = e.target.value; touch(); redraw(); });
  return () => pv.destroy();
}

// ---------- Details ----------
function detailsPane(pane, { touch, reopen }) {
  const d = ev.data.details;
  const inp = (k, label, type = 'text', extra = '') => `<label class="field"><span>${label}</span><input type="${type}" data-k="${k}" value="${esc(d[k] ?? '')}" ${extra}></label>`;
  const types = EVENT_TYPES.includes(d.eventType) ? EVENT_TYPES : [d.eventType, ...EVENT_TYPES];
  pane.innerHTML = `<div class="card stack"><div class="sec-title" style="margin:0">The event</div>
      <div class="grid"><label class="field"><span>Kind of event</span><select data-k="eventType">${types.map(t => `<option ${t === d.eventType ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
      ${inp('title', 'Title', 'text', 'maxlength="120"')}${inp('theme', 'Theme', 'text', 'maxlength="120"')}
      ${inp('date', 'Date', 'date')}${inp('time', 'Starts', 'time')}${inp('endTime', 'Ends', 'time')}
      ${inp('venue', 'Room or place', 'text', `maxlength="120" placeholder="${esc(host().venue || 'Fellowship Hall')}"`)}${inp('address', host().address ? 'Address, if not at the host church' : 'Where it will be held', 'text', `maxlength="180" list="places" placeholder="${esc([host().address, host().address && host().city].filter(Boolean).join(', ') || 'Church or place, and street address')}"`)}${inp('presiding', 'Presiding (master or mistress of ceremonies)', 'text', 'maxlength="80"')}</div>
      <div class="row" style="align-items:flex-end"><label class="field" style="flex:1 1 160px"><span>Theme scripture</span><input type="text" data-k="themeRef" value="${esc(d.themeRef)}" placeholder="1 John 1:7"></label>
        <button type="button" class="btn sm ghost look">${icon('book')} Fill in the verse (KJV)</button></div>
      <label class="field"><span>Verse text</span><textarea data-k="themeText" rows="2">${esc(d.themeText)}</textarea></label></div>
    <div class="card stack"><div class="sec-title" style="margin:0">Speaker</div>
      <div class="grid">${inp('speaker', 'Name', 'text', 'maxlength="80"')}${inp('speakerTitle', 'Title (Guest Speaker, Evangelist, Pastor…)', 'text', 'maxlength="60"')}${inp('speakerChurch', 'Speaker\'s church', 'text', 'maxlength="120"')}</div></div>
    <div class="card stack"><div class="sec-title" style="margin:0">Tickets and RSVP</div>
      <div class="grid">${inp('donation', 'Donation or ticket price', 'text', 'maxlength="40" placeholder="$25"')}${inp('rsvp', 'RSVP phone or email', 'text', `maxlength="80" placeholder="${esc(host().phone || '')}"`)}${inp('rsvpBy', 'RSVP by', 'date')}
      ${inp('ticketStart', 'First ticket number', 'number', 'min="1" max="99999"')}${inp('ticketCount', 'How many tickets', 'number', 'min="1" max="400"')}${inp('tables', 'How many tables (for table tents)', 'number', 'min="1" max="60"')}</div></div>
    <div class="card stack"><div class="row between"><div class="sec-title" style="margin:0">Order of service</div><button type="button" class="btn sm ghost addp">${icon('plus')} Add a line</button></div>
      <small class="dim">Leave the right side empty for a heading such as “Breakfast Is Served”. Type <b>Host pastor</b> to use the host church's pastor, or <b>Speaker</b> for the speaker.</small><div class="rows-editor prog"></div></div>
    <div class="card stack"><div class="row between"><div class="sec-title" style="margin:0">Prayer focus</div><button type="button" class="btn sm ghost addf">${icon('plus')} Add a focus</button></div>
      <small class="dim">Each focus gets a prayer card. Change the scripture and the King James text is filled in for you.</small><div class="rows-editor pray"></div></div>
    <div class="card stack"><div class="sec-title" style="margin:0">Breakfast menu</div><label class="field"><span>One item per line</span><textarea class="menu" rows="5">${esc((d.menu || []).join('\n'))}</textarea></label></div>
    <div class="card stack"><div class="sec-title" style="margin:0">Thank-you note and committee</div>
      <label class="field"><span>Thank-you note (back of the program)</span><textarea data-k="note" rows="3" maxlength="600">${esc(d.note)}</textarea></label>
      <label class="field"><span>Prayer breakfast committee (one name per line; the first signs the certificate)</span><textarea data-k="committee" rows="3" maxlength="600">${esc(d.committee)}</textarea></label></div>
    <div class="row"><button type="button" class="btn ghost cal">${icon('calendar')} Add to the church calendar</button><span class="spacer"></span><button type="button" class="btn ghost danger reset">${icon('refresh')} Start over with the original wording</button></div>`;

  const progEl = $('.prog', pane), prayEl = $('.pray', pane);
  const ops = (i, n) => `<span class="ops"><button type="button" class="icon-btn" data-up="${i}" ${i ? '' : 'disabled'} aria-label="Move up">${icon('up')}</button><button type="button" class="icon-btn" data-down="${i}" ${i < n - 1 ? '' : 'disabled'} aria-label="Move down">${icon('down')}</button><button type="button" class="icon-btn" data-rm="${i}" aria-label="Remove">${icon('x')}</button></span>`;
  const drawProg = () => { const p = d.program; progEl.innerHTML = p.map(([a, b], i) => `<div class="r" data-i="${i}"><input type="text" data-c="0" value="${esc(a)}" placeholder="Part of the service" aria-label="Part of the service"><input type="text" data-c="1" value="${esc(b)}" placeholder="Who leads it" aria-label="Who leads it">${ops(i, p.length)}</div>`).join(''); };
  const drawPray = () => { const p = d.prayers; prayEl.innerHTML = p.map((x, i) => `<div class="r three" data-i="${i}"><input type="text" data-f="focus" value="${esc(x.focus)}" placeholder="Pray for…" aria-label="Prayer focus"><input type="text" data-f="ref" value="${esc(x.ref)}" placeholder="Scripture" aria-label="Scripture"><input type="text" data-f="prompt" value="${esc(x.prompt)}" placeholder="What to pray" aria-label="What to pray">${ops(i, p.length)}</div>`).join(''); };
  drawProg(); drawPray();
  const move = (arr, i, j) => { if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; };
  const lookUp = async (ref) => {
    const r = parseRef(ref);
    if (!r || !r.book) return null;
    const v = await passage(r, 'kjv');
    return v.length ? v.map(x => x[1]).join(' ') : null;
  };

  pane.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.k) { d[t.dataset.k] = t.type === 'number' ? Number(t.value) || '' : t.value; touch(); return; }
    if (t.classList.contains('menu')) { d.menu = t.value.split('\n').map(s => s.trim()).filter(Boolean); touch(); return; }
    const row = t.closest('[data-i]'); if (!row) return;
    const i = +row.dataset.i;
    if (row.parentElement === progEl) { d.program[i][+t.dataset.c] = t.value; touch(); }
    else if (row.parentElement === prayEl) { d.prayers[i][t.dataset.f] = t.value; touch(); }
  });
  pane.addEventListener('change', async (e) => {
    const t = e.target;
    if (t.dataset.f === 'ref') {
      const i = +t.closest('[data-i]').dataset.i;
      const text = await lookUp(t.value).catch(() => null);
      if (text) { d.prayers[i].text = text; touch(); toast(`Filled in ${t.value} (KJV).`, 'ok', 1800); }
      else if (t.value.trim()) toast('That scripture was not found in the King James Bible. Check the reference.', 'err');
    }
  });
  pane.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const inProg = b.closest('.prog'), inPray = b.closest('.pray');
    const arr = inProg ? d.program : inPray ? d.prayers : null;
    if (arr && (b.dataset.up || b.dataset.down || b.dataset.rm)) {
      const i = +(b.dataset.up ?? b.dataset.down ?? b.dataset.rm);
      if (b.dataset.rm != null) arr.splice(i, 1); else move(arr, i, b.dataset.up != null ? i - 1 : i + 1);
      touch(); inProg ? drawProg() : drawPray(); return;
    }
    if (b.classList.contains('addp')) { d.program.push(['', '']); touch(); drawProg(); progEl.lastElementChild?.querySelector('input')?.focus(); }
    else if (b.classList.contains('addf')) { d.prayers.push({ focus: '', ref: '', text: '', prompt: '' }); touch(); drawPray(); prayEl.lastElementChild?.querySelector('input')?.focus(); }
    else if (b.classList.contains('look')) {
      const text = await lookUp(d.themeRef).catch(() => null);
      if (!text) { toast('Type a reference like 1 John 1:7 first.', 'err'); return; }
      d.themeText = text; $('[data-k="themeText"]', pane).value = text; touch();
    } else if (b.classList.contains('reset')) {
      if (!(await confirmBox('Put back the original prayer breakfast wording? Your date, time, speaker and other details on this event will be cleared.', { ok: 'Start over', danger: true }))) return;
      ev.data.details = defaultDetails(); touch(); reopen();
    } else if (b.classList.contains('cal')) {
      if (!d.date) { toast('Choose the date first.', 'err'); return; }
      const h = host();
      const where = [d.venue || h.venue, ...(d.address ? [d.address] : [h.id === homeId ? '' : h.name, h.address, h.address && h.city])].filter(Boolean).join(', ').slice(0, 160);
      b.disabled = true;
      try {
        await api('/api/calendar', { method: 'POST', body: { title: d.title || d.eventType, date: d.date, start: d.time, end: d.endTime, location: where, detail: [d.theme && `Theme: ${d.theme}`, d.speaker && `Speaker: ${d.speaker}`, d.donation && `Donation: ${d.donation}`].filter(Boolean).join(' · ') } });
        toast('Added to the calendar, under Church events.', 'ok', 4000);
      } catch (err) { toast(err.message, 'err'); } finally { b.disabled = false; }
    }
  });
}

// ---------- AI Designer ----------
function aiPane(pane, { touch, signal }) {
  const a = ev.data.ai || {};
  pane.innerHTML = `<div class="card stack"><b>Design it with AI</b>
      <p class="dim" style="margin:0">Upload a program, flyer or invitation you already have, or start from nothing. The designer uses the Details tab and the host church's name, colors and logo, and makes a fresh print-ready design you can change by asking.</p>
      <label class="dropzone"><input type="file" accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.docx,.txt,.htm,.html,image/png,image/jpeg,image/webp,image/gif,application/pdf">${icon('upload')} <b>Upload a template</b> (optional)<div class="dim fname">${upload ? `${esc(upload.name)} <button type="button" class="btn sm ghost clr">Remove</button>` : 'A photo, PDF or Word file, up to 10 MB'}</div></label>
      <div class="grid"><label class="field"><span>Event</span><select class="aet">${[...new Set([ev.data.details.eventType, ...EVENT_TYPES, 'Other church event'])].map(t => `<option ${t === (a.eventType || ev.data.details.eventType) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
        <label class="field"><span>Make a</span><select class="adt">${AI_DOCS.map(([n]) => `<option ${n === (a.docType || 'Program') ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
        <label class="field"><span>Paper</span><select class="app">${PAPERS.map(([v, n]) => `<option value="${v}" ${v === (a.paper || 'letter-landscape') ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
      <label class="field"><span>Style</span><input type="text" class="ast" maxlength="300" value="${esc(a.style || STYLES[0])}"></label>
      <div class="style-chips">${STYLES.map(s => `<button type="button" class="btn sm ghost" data-style="${esc(s)}">${esc(s)}</button>`).join('')}</div>
      <label class="field"><span>Anything else? (optional)</span><textarea class="ains" rows="2" maxlength="3000" placeholder="For example: put the order of service on one side and the prayer focus on the other">${esc(a.instructions || '')}</textarea></label>
      <div class="row"><button type="button" class="btn gold go">${icon('sparkle')} ${a.html ? 'Make a new design' : 'Design it'}</button><span class="dim prog"></span></div></div>
    <div class="res ${a.html ? '' : 'hidden'} stack">${exportRow()}<div class="said"></div><div class="pv"></div>
      <div class="card row" style="align-items:flex-end"><label class="field" style="flex:1 1 260px"><span>Change something</span><input type="text" class="rf" maxlength="2000" placeholder="For example: make the title bigger and use a white background"></label>
        <button type="button" class="btn apply">${icon('sparkle')} Apply the change</button></div>
      <small class="dim">Check names, dates and scripture before printing. The designer follows your details, but always proofread.</small></div>`;
  const pv = mountPreview($('.pv', pane));
  const finalHtml = () => cleanDesign(ev.data.ai?.html || '').split('{{LOGO}}').join(logoOf(host()));
  const name = () => `${ev.data.details.title || 'Prayer Breakfast'} - ${ev.data.ai?.docType || 'Design'}`;
  if (a.html) pv.show(finalHtml());
  const x = exportsFor(finalHtml, name);
  const progEl = $('.prog', pane);

  const fileInput = $('.dropzone input', pane), dz = $('.dropzone', pane);
  fileInput.onchange = async () => { const f = fileInput.files[0]; if (f) await takeFile(f); };
  dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('over'); });
  dz.addEventListener('dragleave', () => dz.classList.remove('over'));
  dz.addEventListener('drop', async (e) => { e.preventDefault(); dz.classList.remove('over'); const f = e.dataTransfer.files[0]; if (f) await takeFile(f); });
  async function takeFile(f) {
    $('.fname', pane).textContent = 'Reading the file…';
    try { upload = await readTemplate(f); $('.fname', pane).innerHTML = `${esc(upload.name)} <button type="button" class="btn sm ghost clr">Remove</button>`; }
    catch (e) { upload = null; $('.fname', pane).textContent = e.message; toast(e.message, 'err', 6000); }
  }
  $('.adt', pane).onchange = (e) => { const m = AI_DOCS.find(([n]) => n === e.target.value); if (m) $('.app', pane).value = m[1]; };

  const request = () => ({
    eventType: $('.aet', pane).value, docType: $('.adt', pane).value, paper: $('.app', pane).value,
    style: $('.ast', pane).value.trim(), instructions: $('.ains', pane).value.trim(),
    church: churchForAi(host()), hasLogo: true, details: detailsForAi(ev.data.details, host()),
  });
  async function run(body, btn, label) {
    btn.disabled = true;
    const bar = `<span class="progress" style="display:inline-block;width:160px;vertical-align:middle"><i style="width:3%"></i></span>`;
    progEl.innerHTML = `${bar} ${label}`;
    try {
      const r = await ai('design', body, { signal, onProgress: (n) => { const i = progEl.querySelector('i'); if (i) i.style.width = `${Math.min(96, 3 + n / 220)}%`; } });
      if (!r.html || !/<(html|body|section|div)/i.test(r.html)) throw new Error('The design did not come back complete. Please try again.');
      ev.data.ai = { html: r.html, eventType: body.eventType, docType: body.docType, paper: body.paper, style: body.style, instructions: body.instructions };
      touch();
      $('.res', pane).classList.remove('hidden');
      pv.show(finalHtml());
      $('.said', pane).innerHTML = noteHTML(r.note);
      progEl.textContent = 'Done. Save the event to keep this design.';
      $('.res', pane).scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (e) {
      if (e.message !== 'Cancelled') { progEl.textContent = ''; toast(e.message, 'err', 7000); }
    } finally { btn.disabled = false; }
  }
  pane.addEventListener('click', async (e) => {
    const s = e.target.closest('[data-style]'); if (s) { $('.ast', pane).value = s.dataset.style; return; }
    if (e.target.closest('.clr')) { e.preventDefault(); upload = null; fileInput.value = ''; $('.fname', pane).textContent = 'A photo, PDF or Word file, up to 10 MB'; return; }
    const b = e.target.closest('[data-x]'); if (b) { if (ev.data.ai?.html) x[b.dataset.x](); return; }
    const go = e.target.closest('.go');
    if (go) { const body = request(); if (upload) body.file = { type: upload.type, data: upload.data }; await run(body, go, upload ? `Redesigning ${upload.name}…` : 'Designing…'); return; }
    const ap = e.target.closest('.apply');
    if (ap) {
      const what = $('.rf', pane).value.trim();
      if (!what) { toast('Type what you want changed.', 'err'); return; }
      if (!ev.data.ai?.html) return;
      await run({ ...request(), currentHtml: ev.data.ai.html, refine: what }, ap, 'Making the change…');
      $('.rf', pane).value = '';
    }
  });
  return () => pv.destroy();
}

// Read an uploaded template for the AI: images and PDFs go as they are (large photos are shrunk), Word files and
// text are turned into plain text in the browser.
async function readTemplate(f) {
  const name = f.name || 'template';
  const ext = (name.split('.').pop() || '').toLowerCase();
  if (f.size > 25 * 1024 * 1024) throw new Error('That file is too large. Please use one under 10 MB.');
  if (ext === 'docx' || f.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    const text = await docxText(f);
    return { name, type: 'text/plain', data: await blobToBase64(new Blob([text], { type: 'text/plain' })) };
  }
  if (ext === 'doc') throw new Error('Older Word (.doc) files cannot be read. In Word, choose Save As and pick Word Document (.docx) or PDF.');
  if (['txt', 'htm', 'html'].includes(ext) || /^text\//.test(f.type)) {
    const text = (await f.text()).slice(0, 60000);
    return { name, type: ext.startsWith('htm') ? 'text/html' : 'text/plain', data: await blobToBase64(new Blob([text], { type: 'text/plain' })) };
  }
  if (ext === 'pdf' || f.type === 'application/pdf') {
    if (f.size > 10 * 1024 * 1024) throw new Error('That PDF is over 10 MB. Try a smaller copy or a photo of the page.');
    return { name, type: 'application/pdf', data: await blobToBase64(f) };
  }
  if (/^image\/(png|jpeg|webp|gif)$/.test(f.type) || ['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext)) {
    const type = f.type || `image/${ext === 'jpg' ? 'jpeg' : ext}`;
    if (f.size <= 3.5 * 1024 * 1024 && type !== 'image/gif') return { name, type, data: await blobToBase64(f) };
    const bmp = await createImageBitmap(f);
    const s = Math.min(1, 2200 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.86));
    return { name, type: 'image/jpeg', data: await blobToBase64(blob) };
  }
  throw new Error('That file type is not supported. Upload a photo (PNG or JPG), a PDF, a Word file (.docx) or a text file.');
}

// Pull the text out of a .docx (a zip file) without any library: find word/document.xml and inflate it.
async function docxText(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('This Word file could not be read. Try saving it as a PDF and uploading that.');
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const dec = new TextDecoder();
  for (let n = 0; n < count && p + 46 <= buf.length; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
    const nameLen = dv.getUint16(p + 28, true), extraLen = dv.getUint16(p + 30, true), commentLen = dv.getUint16(p + 32, true), lho = dv.getUint32(p + 42, true);
    const entry = dec.decode(buf.subarray(p + 46, p + 46 + nameLen));
    if (entry === 'word/document.xml') {
      const start = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true);
      const data = buf.subarray(start, start + csize);
      let xml;
      if (method === 0) xml = dec.decode(data);
      else if (method === 8) {
        try { xml = await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); } catch { xml = dec.decode(inflate(data)); }
      } else throw new Error('This Word file uses a format that cannot be read. Save it as a PDF and upload that.');
      const text = xml.replace(/<w:tab\/>/g, '\t').replace(/<w:br[^>]*\/>/g, '\n').replace(/<\/w:p>/g, '\n').replace(/<[^>]+>/g, '')
        .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&').replace(/\n{3,}/g, '\n\n').trim();
      if (!text) throw new Error('That Word file has no text in it. If it is mostly pictures, upload a PDF or photo instead.');
      return text.slice(0, 30000);
    }
    p += 46 + nameLen + extraLen + commentLen;
  }
  throw new Error('No document was found inside that Word file.');
}

// ---------- Saved events ----------
function savedPane(pane, { reopen }) {
  pane.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  const draw = async () => {
    let items;
    try { items = (await api('/api/events')).items; } catch (e) { pane.innerHTML = `<div class="notice err">${esc(e.message)}</div>`; return; }
    const cname = (id) => churches.find(c => c.id === id)?.name || home().name || '';
    pane.innerHTML = items.length ? `<div class="list">${items.map(x => `<div class="item" data-id="${x.id}"><span class="avatar">${icon(docOf(x.preset).icon)}</span>
      <button type="button" class="grow open" style="text-align:left;background:none;border:0;color:inherit;padding:0;cursor:pointer"><span class="t">${esc(x.title)}</span><div class="s">${esc(docOf(x.preset).name)} • hosted by ${esc(cname(x.church_id))} • ${timeAgo(x.updated)}</div></button>
      <button type="button" class="icon-btn del" aria-label="Delete">${icon('trash')}</button></div>`).join('')}</div>`
      : `<div class="empty">${icon('calendar')}<h3>No saved events yet</h3><p>Make a program or flyer, then press Save at the top.</p></div>`;
  };
  pane.onclick = async (e) => {
    const row = e.target.closest('[data-id]'); if (!row) return;
    const id = +row.dataset.id;
    if (e.target.closest('.del')) {
      if (!(await confirmBox('Delete this saved event? Its documents and design will be removed.', { ok: 'Delete', danger: true }))) return;
      try { await api(`/api/events/${id}`, { method: 'DELETE' }); if (ev.id === id) { ev.id = null; dirty = true; } toast('Deleted.', 'ok'); draw(); } catch (err) { toast(err.message, 'err'); }
      return;
    }
    if (e.target.closest('.open')) {
      if (dirty && ev.id !== id && !(await confirmBox('Open this event? Changes to the one you are working on that are not saved will be lost.', { ok: 'Open' }))) return;
      try {
        const r = await api(`/api/events/${id}`);
        ev = { id: r.id, preset: r.preset || 'program', churchId: churches.some(c => c.id === r.church_id) ? r.church_id : homeId, data: r.data || {} };
        ev.data.details = { ...defaultDetails(), ...(ev.data.details || {}) };
        dirty = false; local.set(DRAFT, ev); history.replaceState(null, '', `#/events/${id}`);
        reopen(ev.data.ai?.html && !DOCS.some(x => x.id === ev.preset) ? 2 : 0);
      } catch (err) { toast(err.message, 'err'); }
    }
  };
  draw();
}

// ---------- add or edit a host church ----------
async function readLogo(file) {
  if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('Choose a PNG, JPG or WebP picture of the logo.');
  const bmp = await createImageBitmap(file);
  const s = Math.min(1, 700 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(bmp.width * s)); c.height = Math.max(1, Math.round(bmp.height * s));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  let url = c.toDataURL('image/png');
  if (url.length > 1_400_000) url = c.toDataURL('image/webp', 0.9);
  if (url.length > 1_400_000 || !/^data:image\/(png|webp)/.test(url)) url = c.toDataURL('image/jpeg', 0.88);
  if (url.length > 1_900_000) throw new Error('That logo is too large even after shrinking. Try a smaller picture.');
  return url;
}

function churchForm(church, done) {
  const c = church || { colors: { primary: '#4b1d7a', accent: '#c9a227', ink: '#1d1230' } };
  const isHome = church && church.id === homeId;
  let logo; // undefined = unchanged, '' = removed, data URL = new
  const f = (k, label, extra = '') => `<label class="field"><span>${label}</span><input type="text" name="${k}" value="${esc(c[k] || '')}" ${extra}></label>`;
  const m = modal({
    title: church ? `Edit ${c.name}` : 'Add a host church',
    body: `<p class="dim" style="margin-top:0">${isHome ? 'These details appear on our event documents.' : `For a prayer breakfast or event hosted by another church. ${esc(home().name || 'Our church')} stays the app's church; this only changes the documents of events this church hosts.`}</p>
      <div class="row" style="align-items:center"><img class="host-logo lp" src="${esc(logoOf(c))}" alt="Logo" style="width:72px;height:72px">
        <div class="row"><label class="btn sm ghost">${icon('upload')} Upload logo<input type="file" class="lf" accept="image/png,image/jpeg,image/webp" hidden></label>
        <button type="button" class="btn sm ghost rml">${icon('x')} Remove logo</button></div></div>
      <small class="dim">No logo? A cross emblem in the church's colors is used instead.</small>
      ${c.verify ? `<div class="notice"><b>Confirm:</b> ${esc(c.verify)} Saving these details clears this note.</div>` : ''}
      ${f('name', 'Church name', 'maxlength="160" required')}<div class="grid sm">${f('short', 'Short name', 'maxlength="60" placeholder="True Light"')}${f('pastor', 'Pastor or leader', 'maxlength="160" placeholder="Pastor …"')}${f('leaderTitle', 'Title under the signature', 'maxlength="60" placeholder="Host Pastor"')}</div>
      ${f('tagline', 'Tagline or motto', 'maxlength="160"')}${f('address', 'Street address', 'maxlength="160"')}
      <div class="grid sm">${f('city', 'City', 'maxlength="80"')}${f('state', 'State', 'maxlength="40"')}${f('zip', 'ZIP', 'maxlength="20"')}</div>
      <div class="grid sm">${f('phone', 'Phone', 'maxlength="40"')}${f('email', 'Email', 'maxlength="160"')}${f('website', 'Website', 'maxlength="160"')}</div>
      ${f('venue', 'Room for events', 'maxlength="160" placeholder="Fellowship Hall"')}
      <div class="row"><label class="field"><span>Main color</span><input type="color" name="primary" value="${esc(c.colors?.primary || '#4b1d7a')}"></label><label class="field"><span>Accent color</span><input type="color" name="accent" value="${esc(c.colors?.accent || '#c9a227')}"></label></div>
      ${church ? `<div class="row">${church.edited ? `<button type="button" class="btn sm ghost orig">${icon('refresh')} Put back the original details</button>` : ''}${isHome ? '' : `<button type="button" class="btn sm ghost danger delc">${icon('trash')} Remove this church</button>`}</div>` : ''}`,
    actions: [{ label: 'Cancel' }, { label: church ? 'Save' : 'Add church', kind: 'gold', onClick: async (b) => {
      const v = (k) => b.querySelector(`[name="${k}"]`).value.trim();
      if (!v('name')) { toast('Type the church name.', 'err'); return false; }
      const body = { ...c, ...Object.fromEntries(['name', 'short', 'pastor', 'leaderTitle', 'tagline', 'address', 'city', 'state', 'zip', 'phone', 'email', 'website', 'venue'].map(k => [k, v(k)])),
        colors: { ...(c.colors || {}), primary: v('primary'), accent: v('accent') } };
      delete body.logo; delete body.id; delete body.home; delete body.owner_id;
      if (logo !== undefined) body.logo = logo || null;
      if (church) { await api(`/api/churches/${church.id}`, { method: 'PUT', body }); toast('Church saved.', 'ok'); await done(false); }
      else { const r = await api('/api/churches', { method: 'POST', body }); toast(`${body.name} added. It is now the host of this event.`, 'ok'); await done(r.id); }
    } }],
  });
  const b = m.body;
  b.querySelector('.lf').onchange = async (e) => {
    const file = e.target.files[0]; if (!file) return;
    try { logo = await readLogo(file); b.querySelector('.lp').src = logo; } catch (err) { toast(err.message, 'err'); }
  };
  b.querySelector('.rml').onclick = () => { logo = ''; b.querySelector('.lp').src = logoOf({ ...c, logo: null, colors: { primary: b.querySelector('[name=primary]').value, accent: b.querySelector('[name=accent]').value } }); };
  b.querySelector('.orig')?.addEventListener('click', async () => {
    try { await api(`/api/churches/${church.id}/original`, { method: 'POST', body: {} }); m.close(); toast('The original details are back.', 'ok'); await done(false); } catch (err) { toast(err.message, 'err'); }
  });
  b.querySelector('.delc')?.addEventListener('click', async () => {
    if (!(await confirmBox(`Remove ${c.name} from the host list? Saved events it hosted will switch to ${home().name || 'our church'}.`, { ok: 'Remove', danger: true }))) return;
    try { await api(`/api/churches/${church.id}`, { method: 'DELETE' }); m.close(); toast('Removed.', 'ok'); await done(true); } catch (err) { toast(err.message, 'err'); }
  });
}

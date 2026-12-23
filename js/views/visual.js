// Visual Bible: illustrated storyboard scenes, timelines and character maps for any passage or topic.
import { S } from '../state.js';
import { $, esc, icon, tabs } from '../ui.js';
import { aiInto, noteHTML } from '../aiui.js';
import { passagePicker, passageText } from './pickers.js';
import { refToHash } from './bible.js';
import { track } from '../dash.js';

// Drawings are shown as images, so nothing inside them can run.
const svgImg = (svg) => `<img alt="" style="width:100%;border-radius:14px;display:block;background:#1a0b33" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(String(svg).replace(/<script[\s\S]*?<\/script>/gi, ''))}">`;

export default async function visual(el, ctx) {
  ctx.title('Visual Bible', 'See the story: scenes, timelines and people');
  el.innerHTML = `<div class="view-head"><h1>Visual Bible</h1><p>Scenes, timelines and character maps.</p></div>
    <div class="card stack"><div class="pp"></div>
    <label class="field"><span>Or a topic (optional)</span><input type="text" class="topic" placeholder="e.g. The life of David, Paul's journeys, the Exodus"></label></div>
    <div class="tabbar"></div><div class="out"></div>`;
  const picker = passagePicker($('.pp', el), {});
  const out = $('.out', el);
  const kinds = ['Scenes', 'Timeline', 'Character map'];
  tabs($('.tabbar', el), kinds, (i) => run(i), -1);
  out.innerHTML = `<div class="grid">${kinds.map((k, i) => `<button type="button" class="tile" data-i="${i}">${icon(['image', 'timeline', 'users'][i])}<b>${k}</b><span>${['Three illustrated storyboard scenes of the passage', 'Events in order, with dates and references', 'The people, who they were, and how they are connected'][i]}</span></button>`).join('')}</div>`;
  out.onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) { $$tab(+b.dataset.i); run(+b.dataset.i); } };
  const $$tab = (i) => el.querySelectorAll('.tabbar .tab').forEach((t, k) => t.classList.toggle('on', k === i));

  async function run(i) {
    out.onclick = null;
    let p;
    try { p = await passageText(picker.get(), S.prefs.tr); } catch (e) { out.innerHTML = `<div class="notice err">${esc(e.message)}</div>`; return; }
    const topic = $('.topic', el).value.trim();
    const body = topic ? { topic, ref: '', text: '' } : p;
    const task = ['visual', 'timeline', 'characters'][i];
    const r = await aiInto(out, task, body, { busyText: i === 0 ? 'Painting the scenes…' : 'Building…' });
    if (!r?.json) return;
    track('study', topic || p.ref);
    if (task === 'visual') drawScenes(r.json);
    else if (task === 'timeline') drawTimeline(r.json);
    else drawCharacters(r.json);
    out.insertAdjacentHTML('beforeend', noteHTML(r.note));
  }

  function drawScenes(j) {
    out.innerHTML = `<h2 class="script" style="font-size:40px;margin:0">${esc(j.title)}</h2><div class="grid lg">${(j.scenes || []).map((s, k) => `
      <div class="card stack">${svgImg(s.svg)}<b class="gold-t">${k + 1}. ${esc(s.caption)}</b><p style="margin:0">${esc(s.description)}</p>
      <div class="row"><a class="pill gold" href="${refToHash(s.ref)}">${esc(s.ref)}</a>${(s.palette || []).slice(0, 4).map(c => /^#[0-9a-f]{3,8}$/i.test(c) ? `<span class="swatch" style="background:${c};width:20px;height:20px"></span>` : '').join('')}</div></div>`).join('')}</div>`;
  }

  function drawTimeline(j) {
    out.innerHTML = `<h2 class="script" style="font-size:40px;margin:0">${esc(j.title)}</h2>
      <div class="stack" style="position:relative;padding-left:26px;border-left:3px solid var(--gold);margin-left:10px">${(j.events || []).map(ev => `
      <div class="card" style="position:relative"><span style="position:absolute;left:-38px;top:18px;width:20px;height:20px;border-radius:50%;background:var(--gold-grad);box-shadow:0 0 12px rgba(244,201,93,.6)"></span>
      <div class="row between"><b class="gold-t">${esc(ev.when)}</b><a class="pill" href="${refToHash(ev.ref)}">${esc(ev.ref)}</a></div><h3 style="margin:.2em 0">${esc(ev.title)}</h3><p style="margin:0" class="muted">${esc(ev.detail)}</p></div>`).join('')}</div>`;
  }

  function drawCharacters(j) {
    const people = (j.people || []).slice(0, 14), links = (j.links || []).filter(l => people.some(p => p.id === l.from) && people.some(p => p.id === l.to));
    const W = 900, H = 560, cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - 80;
    const pos = Object.fromEntries(people.map((p, i) => { const a = (i / people.length) * Math.PI * 2 - Math.PI / 2; return [p.id, [cx + Math.cos(a) * R * (people.length > 1 ? 1 : 0), cy + Math.sin(a) * R * (people.length > 1 ? 1 : 0)]]; }));
    const e = (s) => esc(String(s).slice(0, 26));
    const svg = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block" role="img" aria-label="Character map">
      <defs><radialGradient id="g" cx="50%" cy="40%"><stop offset="0" stop-color="#ffe7a3"/><stop offset="1" stop-color="#c98a22"/></radialGradient></defs>
      ${links.map(l => { const [x1, y1] = pos[l.from], [x2, y2] = pos[l.to]; return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="rgba(200,160,255,.55)" stroke-width="2"/><text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 4}" fill="#e6d9ff" font-size="13" text-anchor="middle" font-family="sans-serif">${e(l.label)}</text>`; }).join('')}
      ${people.map(p => { const [x, y] = pos[p.id]; return `<g><circle cx="${x}" cy="${y}" r="34" fill="url(#g)" stroke="#fff3c4" stroke-width="2"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="#2b1500" font-family="sans-serif">${e(p.name.split(' ')[0])}</text><text x="${x}" y="${y + 52}" text-anchor="middle" font-size="12.5" fill="#f3eaff" font-family="sans-serif">${e(p.role)}</text></g>`; }).join('')}
    </svg>`;
    out.innerHTML = `<h2 class="script" style="font-size:40px;margin:0">${esc(j.title)}</h2><div class="card">${svg}</div>
      <div class="grid" style="margin-top:14px">${people.map(p => `<div class="card stack"><b class="gold-t">${esc(p.name)}</b><span class="pill">${esc(p.role)}</span><p style="margin:0">${esc(p.summary)}</p><div class="row">${(p.refs || []).slice(0, 4).map(r => `<a class="pill gold" href="${refToHash(r)}">${esc(r)}</a>`).join('')}</div></div>`).join('')}</div>`;
  }
}

// Printable prayer breakfast documents. They take the host church's name, logo, colours and details, so the
// same event can be hosted by True Light Baptist Church (the default) or any church added as a host.
// Every page is an exact paper size and prints cleanly; anything still missing shows as a [highlighted] note.
import { esc } from './ui.js';

export const EVENT_TYPES = ['Prayer Breakfast', "Men's Prayer Breakfast", "Women's Prayer Breakfast", 'Youth Prayer Breakfast', 'Community Prayer Breakfast',
  "Pastor's Appreciation Breakfast", 'Church Anniversary Breakfast', 'Mother\'s Day Breakfast', 'Father\'s Day Breakfast', 'Fellowship Breakfast'];

const PAPER = { letter: ['8.5in', '11in'], 'letter-landscape': ['11in', '8.5in'] };

// ---------- default content (King James Version text, checked against the bundled KJV) ----------
// True Light's own wording, and neutral wording for when another church hosts. Only text nobody has changed is swapped.
const OUR_WORDS = {
  theme: 'Walking in the True Light',
  note: 'We thank God for every church, ministry and guest who joined us in prayer this morning. May the true Light shine in your home, our church and our city.',
};
const HOST_WORDS = {
  theme: 'Walking in the Light',
  note: 'We thank God for every church, ministry and guest who joined us in prayer this morning. May the light of Christ shine in your home, your church and our city.',
};
export function fitWording(details, ours) {
  const [from, to] = ours ? [HOST_WORDS, OUR_WORDS] : [OUR_WORDS, HOST_WORDS];
  for (const k of Object.keys(to)) if (details[k] === from[k]) details[k] = to[k];
  return details;
}

export function defaultDetails() {
  return {
    eventType: 'Prayer Breakfast',
    title: 'Annual Prayer Breakfast',
    theme: OUR_WORDS.theme,
    themeRef: '1 John 1:7',
    themeText: 'But if we walk in the light, as he is in the light, we have fellowship one with another, and the blood of Jesus Christ his Son cleanseth us from all sin.',
    date: '', time: '09:00', endTime: '11:00', venue: '', address: '',
    speaker: '', speakerTitle: 'Guest Speaker', speakerChurch: '',
    presiding: '', committee: '', donation: '', rsvp: '', rsvpBy: '',
    note: OUR_WORDS.note,
    program: [
      ['Prelude', '[Musician]'],
      ['Call to Prayer', '[Name]'],
      ['Hymn of Praise: “Sweet Hour of Prayer”', 'Congregation'],
      ['Old Testament Reading: 2 Chronicles 7:14', '[Name]'],
      ['New Testament Reading: Philippians 4:6–7', '[Name]'],
      ['Prayer for Our Church', '[Name]'],
      ['Prayer for Our Families', '[Name]'],
      ['Prayer for Our City and Community', '[Name]'],
      ['Prayer for Our Nation and Leaders', '[Name]'],
      ['Prayer for Our Youth', '[Name]'],
      ['Selection', '[Choir or Soloist]'],
      ['Grace', '[Name]'],
      ['Breakfast Is Served', ''],
      ['Occasion', '[Name]'],
      ['Introduction of the Speaker', '[Name]'],
      ['Message', 'Speaker'],
      ['Love Offering', '[Name]'],
      ['Remarks', 'Host pastor'],
      ['Closing Prayer and Benediction', 'Host pastor'],
    ],
    prayers: [
      { focus: 'Our Church', ref: 'Acts 2:42', text: 'And they continued stedfastly in the apostles\' doctrine and fellowship, and in breaking of bread, and in prayers.', prompt: 'Pray for unity, faithful ministry and a hunger for God\'s Word in every member.' },
      { focus: 'Our Families', ref: 'Joshua 24:15', text: 'As for me and my house, we will serve the LORD.', prompt: 'Pray for marriages, parents, grandparents and every home represented here.' },
      { focus: 'Our City', ref: 'Jeremiah 29:7', text: 'And seek the peace of the city whither I have caused you to be carried away captives, and pray unto the LORD for it: for in the peace thereof shall ye have peace.', prompt: 'Pray for peace in Chicago, safety on our streets and hope for our neighbors.' },
      { focus: 'Our Nation and Leaders', ref: '1 Timothy 2:1–2', text: 'I exhort therefore, that, first of all, supplications, prayers, intercessions, and giving of thanks, be made for all men; For kings, and for all that are in authority; that we may lead a quiet and peaceable life in all godliness and honesty.', prompt: 'Pray for wisdom, justice and righteousness in all who lead.' },
      { focus: 'Our Youth', ref: 'Proverbs 22:6', text: 'Train up a child in the way he should go: and when he is old, he will not depart from it.', prompt: 'Pray for our children and young adults: protection, purpose and salvation.' },
      { focus: 'The Sick and Shut-in', ref: 'James 5:16', text: 'Confess your faults one to another, and pray one for another, that ye may be healed. The effectual fervent prayer of a righteous man availeth much.', prompt: 'Pray for healing, comfort and strength for all who are hurting.' },
    ],
    menu: ['Scrambled Eggs', 'Buttered Grits', 'Turkey Sausage', 'Crisp Bacon', 'Fried Whiting', 'Buttermilk Biscuits', 'Fresh Fruit', 'Coffee, Tea and Orange Juice'],
    ticketStart: 1, ticketCount: 40, tables: 12,
  };
}

const VERSES = {
  morning: { ref: 'Psalm 5:3', text: 'My voice shalt thou hear in the morning, O LORD; in the morning will I direct my prayer unto thee, and will look up.' },
  grace: { ref: 'Psalm 145:15–16', text: 'The eyes of all wait upon thee; and thou givest them their meat in due season. Thou openest thine hand, and satisfiest the desire of every living thing.' },
  bless: { ref: 'Numbers 6:24–26', text: 'The LORD bless thee, and keep thee: The LORD make his face shine upon thee, and be gracious unto thee: The LORD lift up his countenance upon thee, and give thee peace.' },
  thanks: { ref: 'Philippians 1:3', text: 'I thank my God upon every remembrance of you.' },
  gathered: { ref: 'Matthew 18:20', text: 'For where two or three are gathered together in my name, there am I in the midst of them.' },
};
export const TEMPLATE_VERSES = VERSES;

// ---------- helpers ----------
const hexOk = (c, d) => (/^#[0-9a-f]{6}$/i.test(c || '') ? c : d);
export function mix(a, b, t) {
  const p = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
// Black or white, whichever is easier to read on this colour.
export function textOn(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.19 ? '#170b26' : '#ffffff';
}
export function colorsOf(church) {
  const c = church?.colors || {};
  return { primary: hexOk(c.primary, '#4b1d7a'), accent: hexOk(c.accent, '#c9a227'), ink: hexOk(c.ink, '#1d1230') };
}

// A church emblem for hosts without a logo: a cross in light, drawn in the church's colours.
export function emblemSrc(church) {
  const { primary: p, accent: a } = colorsOf(church);
  const rays = Array.from({ length: 24 }, (_, i) => {
    const t = (i / 24) * Math.PI * 2, r1 = 34, r2 = i % 2 ? 70 : 80;
    return `<path d="M${(100 + r1 * Math.cos(t)).toFixed(1)} ${(100 + r1 * Math.sin(t)).toFixed(1)}L${(100 + r2 * Math.cos(t)).toFixed(1)} ${(100 + r2 * Math.sin(t)).toFixed(1)}"/>`;
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><radialGradient id="g" cx="50%" cy="42%" r="62%"><stop offset="0" stop-color="${mix(p, '#ffffff', 0.28)}"/><stop offset="1" stop-color="${mix(p, '#000000', 0.35)}"/></radialGradient></defs>`
    + `<circle cx="100" cy="100" r="95" fill="url(#g)" stroke="${a}" stroke-width="7"/><circle cx="100" cy="100" r="84" fill="none" stroke="${a}" stroke-width="1.6" opacity=".75"/>`
    + `<g stroke="${a}" stroke-width="2.4" stroke-linecap="round" opacity=".55">${rays}</g>`
    + `<rect x="91" y="44" width="18" height="114" rx="3" fill="${a}"/><rect x="61" y="76" width="78" height="18" rx="3" fill="${a}"/></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
const SAFE_LOGO = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
export const logoOf = (church) => (SAFE_LOGO.test(church?.logo || '') ? church.logo : emblemSrc(church));

// Escape text, and show anything still in [square brackets] as a highlighted note to fill in.
const fill = (s) => esc(s ?? '').replace(/\[[^\]\n]{1,80}\]/g, (m) => `<span class="ph">${m}</span>`);
const or = (v, label) => (String(v ?? '').trim() ? fill(v) : `<span class="ph">[${label}]</span>`);
function longDate(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return '';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}
function time12(t) {
  const m = String(t || '').match(/^(\d{1,2}):(\d{2})/);
  if (!m) return '';
  const h = +m[1];
  return `${((h + 11) % 12) + 1}:${m[2]} ${h >= 12 ? 'PM' : 'AM'}`;
}
const fitSize = (text, big, small, chars) => { const n = String(text || '').length; return n <= chars ? big : Math.max(small, Math.round(big * chars / n)); };

// Everything a template needs, worked out once from the details and the host church.
export function facts(d, church) {
  const ch = church || {};
  const addr1 = ch.address || '';
  const addr2 = [ch.city, [ch.state, ch.zip].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  const own = addr1 ? [addr1, addr2].filter(Boolean).join(', ') : ''; // a host with only a P.O. Box has no place of its own
  const t1 = time12(d.time), t2 = time12(d.endTime);
  const pastor = ch.pastor || '';
  return {
    church: ch, name: ch.name || 'Host Church', short: ch.short || ch.name || 'Host Church', tagline: ch.tagline || '',
    address: d.address || own, hostAddress: own || ch.mailing || addr2, elsewhere: !!d.address, phone: ch.phone || '', website: ch.website || '', email: ch.email || '',
    pastor, leaderTitle: ch.leaderTitle || '', mission: ch.mission || '', services: Array.isArray(ch.services) ? ch.services : [],
    eventType: d.eventType || 'Prayer Breakfast', title: d.title || d.eventType || 'Prayer Breakfast', theme: d.theme || '',
    verse: { ref: d.themeRef || '', text: d.themeText || '' },
    date: longDate(d.date), time: t1 ? (t2 ? `${t1} – ${t2}` : t1) : '', start: t1,
    venue: d.venue || ch.venue || '', speaker: d.speaker || '', speakerTitle: d.speakerTitle || '', speakerChurch: d.speakerChurch || '',
    presiding: d.presiding || '', committee: d.committee || '', donation: d.donation || '', rsvp: d.rsvp || ch.phone || '', rsvpBy: longDate(d.rsvpBy),
    note: d.note || '', menu: (d.menu || []).map(s => String(s).trim()).filter(Boolean),
    program: (d.program || []).filter(r => r && (r[0] || r[1])).map(([part, who]) => {
      const w = String(who || '').trim();
      return [part || '', /^host pastor$/i.test(w) ? (pastor || '[Host pastor]') : /^speaker$/i.test(w) ? (d.speaker || '[Speaker]') : w];
    }),
    prayers: (d.prayers || []).filter(p => p && p.focus),
  };
}

// ---------- shared drawing ----------
const BASE = `*{box-sizing:border-box}html,body{margin:0;padding:0}
body{background:#ece7f1;color:var(--ink);font-family:'Crimson Pro',Georgia,'Times New Roman',serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{position:relative;overflow:hidden;background:#fff;margin:0 auto 22px;page-break-after:always;break-after:page}
.page:last-child{page-break-after:auto;break-after:auto;margin-bottom:0}
@media screen{body{padding:22px 0}.page{box-shadow:0 4px 20px rgba(30,0,60,.22)}}
@media print{body{background:#fff}.page{margin:0;box-shadow:none}.ph{background:none!important;color:inherit!important;padding:0!important}}
.script{font-family:'Great Vibes','Brush Script MT',cursive;font-weight:400;line-height:1.05}
.lab{font-family:'Barlow Semi Condensed','Arial Narrow',Arial,sans-serif;font-weight:600;text-transform:uppercase;letter-spacing:.16em}
.ph{background:#fff1a8;color:#6b4a00;border-radius:3px;padding:0 2px}
.verse{font-style:italic}.ref{font-family:'Barlow Semi Condensed',Arial,sans-serif;font-weight:600;font-style:normal;letter-spacing:.14em;text-transform:uppercase;color:var(--ad);font-size:.78em;white-space:nowrap}
h1,h2,.script,.theme,.when,.verse,.tx,.foot,.vs{text-wrap:balance}
.logo{display:block;object-fit:contain}
.orn{display:block;margin:0 auto}
.abs{position:absolute}
.cut{position:absolute;border:0 dashed #b9b0c4}
.c{text-align:center}`;

function shell(title, paper, church, css, pages, logo) {
  const [w, h] = PAPER[paper];
  const { primary: p, accent: a, ink } = colorsOf(church);
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(title)}</title><style>
@page{size:${w} ${h};margin:0}
:root{--p:${p};--pd:${mix(p, '#000000', 0.38)};--pl:${mix(p, '#ffffff', 0.9)};--a:${a};--ad:${mix(a, '#000000', 0.32)};--al:${mix(a, '#ffffff', 0.72)};--on:${textOn(a)};--ink:${ink}}
${BASE}
.page{width:${w};height:${h}}
.L{background:url("${logo}") center/contain no-repeat}
${css}</style></head><body>${pages}</body></html>`;
}

const divider = (w = '2.2in') => `<svg class="orn" viewBox="0 0 240 18" style="width:${w};height:calc(${w} * .075)"><path d="M0 9H98M142 9H240" style="stroke:var(--a);stroke-width:1.3"/><path d="M120 1l8 8-8 8-8-8z" style="fill:var(--a)"/><circle cx="104" cy="9" r="2.4" style="fill:var(--a)"/><circle cx="136" cy="9" r="2.4" style="fill:var(--a)"/></svg>`;

function rays(size, { color = 'var(--a)', opacity = 0.35, n = 40 } = {}) {
  const paths = Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, s = Math.PI / n * 0.55;
    const r = i % 2 ? 92 : 100;
    return `M0 0L${(r * Math.cos(t - s)).toFixed(1)} ${(r * Math.sin(t - s)).toFixed(1)}L${(r * Math.cos(t + s)).toFixed(1)} ${(r * Math.sin(t + s)).toFixed(1)}Z`;
  }).join('');
  const id = `rg${Math.round(opacity * 100)}${color.length}`;
  return `<svg viewBox="-100 -100 200 200" style="width:${size};height:${size}"><defs><radialGradient id="${id}"><stop offset=".08" style="stop-color:${color};stop-opacity:${opacity}"/><stop offset="1" style="stop-color:${color};stop-opacity:0"/></radialGradient></defs><path d="${paths}" fill="url(#${id})"/></svg>`;
}

const corner = (rot) => `<svg class="abs" viewBox="0 0 100 100" style="width:.95in;height:.95in;transform:rotate(${rot}deg);${{ 0: 'left:.32in;top:.32in', 90: 'right:.32in;top:.32in', 180: 'right:.32in;bottom:.32in', 270: 'left:.32in;bottom:.32in' }[rot]}"><path d="M4 96V30C4 14 14 4 30 4h66" style="fill:none;stroke:var(--a);stroke-width:3"/><path d="M14 96V36c0-12 10-22 22-22h60" style="fill:none;stroke:var(--a);stroke-width:1.2"/><path d="M30 30c10-14 26-14 36-4M30 30c-14 10-14 26-4 36" style="fill:none;stroke:var(--a);stroke-width:1.6"/><circle cx="30" cy="30" r="4.5" style="fill:var(--a)"/></svg>`;

// The logo is stored once in the page's style sheet, so forty tickets do not carry forty copies of it.
const logoImg = (src, size, extra = '', cls = '') => `<div class="logo L ${cls}" role="img" aria-label="Church logo" style="width:${size};height:${size};${extra}"></div>`;

// ---------- 1. Folded program (two-sided, letter landscape) ----------
function program(f, logo) {
  const n = f.program.length;
  const fs = n <= 13 ? 12.5 : n <= 17 ? 11.5 : n <= 21 ? 10.5 : 9.5;
  const rows = f.program.map(([part, who]) => who
    ? `<li><span class="pt">${fill(part)}</span><span class="dots"></span><span class="who">${fill(who)}</span></li>`
    : `<li class="brk">${divider('.5in')}<span>${fill(part)}</span>${divider('.5in')}</li>`).join('');
  const prayers = f.prayers.slice(0, 7).map(p => `<div class="pf"><div class="lab">${fill(p.focus)} <span class="ref">${fill(p.ref)}</span></div><div class="pp">${fill(p.prompt)}</div></div>`).join('');
  const services = f.services.slice(0, 6).map(s => `<div>${fill(s.day)} ${fill(s.time)} · ${fill(s.name)}</div>`).join('');
  const css = `.sheet{display:grid;grid-template-columns:5.5in 5.5in;height:8.5in}
.pn{position:relative;height:8.5in;padding:.5in .55in;display:flex;flex-direction:column;overflow:hidden}
.pn+.pn{border-left:1px dashed #e4dcea}
.frame{position:absolute;inset:.28in;border:2px solid var(--a);outline:1px solid var(--a);outline-offset:-7px;pointer-events:none}
.cover{background:radial-gradient(circle at 50% 36%,var(--pl),#fff 62%);text-align:center;align-items:center}
.cover .rays{position:absolute;left:50%;top:2.62in;transform:translate(-50%,-50%)}
.cover .host{color:var(--p);font-size:10.5pt;margin-top:.12in}
.cover .pres{font-size:10pt;color:var(--ad);margin-top:.05in}
.cover .logo{position:relative;margin:.28in auto .12in;filter:drop-shadow(0 3px 8px rgba(0,0,0,.18))}
.cover h1{margin:.06in 0 0;color:var(--p)}
.cover .theme{font-size:17pt;font-style:italic;color:var(--pd);margin:.08in 0 .12in}
.cover .vs{font-size:10.5pt;line-height:1.35;max-width:3.9in;margin:.1in auto 0}
.cover .when{margin-top:auto;font-size:11pt;line-height:1.45}
.cover .when b{display:block;color:var(--p);font-size:12.5pt}
.back{text-align:center}
.back h2{margin:.1in 0 .06in;color:var(--p);font-size:34pt}
.back .note{font-size:11.5pt;line-height:1.45;margin:.08in 0 .14in}
.back .vs{font-size:10.5pt;line-height:1.4;margin:0 .1in}
.back .cmte{margin-top:.18in;font-size:10.5pt;white-space:pre-line}
.back .cmte .lab{color:var(--ad);font-size:8.5pt;margin-bottom:3px}
.back .info{margin-top:auto;border-top:2px solid var(--a);padding-top:.14in;font-size:10pt;line-height:1.4}
.back .info .nm{font-size:13pt;color:var(--p);font-weight:600}
.back .info .ms{font-style:italic;margin:.06in 0}
.back .info .svc{font-family:'Barlow Semi Condensed',Arial,sans-serif;font-size:9pt;letter-spacing:.04em;color:#4a3d5c}
.oos h2,.inr h2{font-size:30pt;color:var(--p);text-align:center;margin:0 0 .04in}
.oos .pres{text-align:center;font-size:10pt;margin-bottom:.12in}.oos .pres .lab{color:var(--ad);font-size:8.5pt;display:block}
.oos ul{list-style:none;margin:0;padding:0;font-size:${fs}pt;line-height:1.28}
.oos li{display:flex;align-items:baseline;gap:5px;margin:0 0 ${fs <= 10.5 ? 3 : 5}px}
.oos .pt{flex:none;max-width:62%}.oos .dots{flex:1;border-bottom:1.4px dotted #b3a6c4;transform:translateY(-3px);min-width:.2in}
.oos .who{flex:none;max-width:42%;text-align:right;font-style:italic;color:var(--pd)}
.oos li.brk{justify-content:center;align-items:center;gap:8px;color:var(--p);font-weight:600;font-style:italic;margin:6px 0 8px}
.inr .spk{text-align:center;border:1.5px solid var(--al);background:var(--pl);border-radius:10px;padding:.12in .16in;margin-bottom:.16in}
.inr .spk .lab{font-size:8.5pt;color:var(--ad)}.inr .spk .script{font-size:26pt;color:var(--p);margin:.08in 0 .02in}
.inr .spk .t{font-size:10.5pt}
.inr .pf{margin:0 0 .085in}.inr .pf .lab{font-size:9pt;color:var(--p)}.inr .pf .ref{margin-left:4px}.inr .pp{font-size:10.5pt;line-height:1.3}
.inr .mv{margin-top:auto;text-align:center;font-size:10.5pt;line-height:1.35;border-top:1.5px solid var(--al);padding-top:.1in}`;
  const coverTitle = `<h1 class="script" style="font-size:${fitSize(f.title, 44, 26, 17)}pt">${fill(f.title)}</h1>`;
  const out = `<section class="page sheet">
  <div class="pn back"><div class="frame"></div>
    <h2 class="script">Thank You</h2>
    <div class="note">${fill(f.note)}</div>
    <div class="vs verse">“${fill(VERSES.bless.text)}”<br><span class="ref">${VERSES.bless.ref}</span></div>
    ${f.committee ? `<div class="cmte"><div class="lab">Prayer Breakfast Committee</div>${fill(f.committee)}</div>` : ''}
    <div class="info">${logoImg(logo, '.62in', 'margin:0 auto .06in')}<div class="nm">${fill(f.name)}</div>${f.tagline ? `<div>${fill(f.tagline)}</div>` : ''}
      ${f.pastor ? `<div>${fill([f.pastor, f.leaderTitle].filter(Boolean).join(', '))}</div>` : ''}${f.mission ? `<div class="ms">${fill(f.mission)}</div>` : ''}
      <div>${or(f.hostAddress, 'Church address')}</div><div>${[f.phone, f.website].filter(Boolean).map(fill).join(' · ')}</div>
      ${services ? `<div class="svc">${services}</div>` : ''}</div></div>
  <div class="pn cover"><div class="frame"></div><div class="rays">${rays('5.2in', { opacity: 0.42 })}</div>
    <div class="lab host">${fill(f.name)}</div><div class="lab pres">presents our</div>
    ${logoImg(logo, '1.55in')}
    ${coverTitle}
    ${f.theme ? `<div class="theme">“${fill(f.theme)}”</div>` : ''}${divider('2in')}
    ${f.verse.text ? `<div class="vs verse">${fill(f.verse.text)}<br><span class="ref">${fill(f.verse.ref)}</span></div>` : ''}
    <div class="when"><b>${or(f.date, 'Date')}</b>${or(f.time, 'Time')}${f.venue ? ` · ${fill(f.venue)}` : ''}<br>${or(f.address, 'Address')}</div></div>
</section>
<section class="page sheet">
  <div class="pn oos"><h2 class="script">Order of Service</h2>${f.presiding ? `<div class="pres"><span class="lab">Presiding</span>${fill(f.presiding)}</div>` : '<div style="height:.1in"></div>'}<ul>${rows}</ul></div>
  <div class="pn inr">${f.speaker || f.speakerTitle ? `<div class="spk"><div class="lab">${fill(f.speakerTitle || 'Our Speaker')}</div><div class="script">${or(f.speaker, 'Speaker')}</div>${f.speakerChurch ? `<div class="t">${fill(f.speakerChurch)}</div>` : ''}</div>` : ''}
    <h2 class="script" style="font-size:26pt">Let Us Pray</h2>${divider('1.6in')}<div style="height:.1in"></div>${prayers}
    <div class="mv verse">“${fill(VERSES.morning.text)}”<br><span class="ref">${VERSES.morning.ref}</span></div></div>
</section>`;
  return shell(`${f.title} – Program`, 'letter-landscape', f.church, css, out, logo);
}

// ---------- 2. Flyer (letter) ----------
function flyer(f, logo) {
  const css = `.top{position:absolute;left:0;right:0;top:0;height:5.05in;background:linear-gradient(160deg,var(--p),var(--pd));color:#fff;text-align:center;padding-top:.55in;overflow:hidden}
.top .rays{position:absolute;left:50%;top:2.4in;transform:translate(-50%,-50%)}
.top .lab{color:var(--a);font-size:13pt;position:relative}
.top h1{position:relative;margin:.18in .4in 0;font-size:${fitSize(f.title, 72, 40, 16)}pt;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.3)}
.top .theme{position:relative;font-size:22pt;font-style:italic;color:var(--al);margin-top:.12in}
.seal{position:absolute;left:50%;top:4.15in;transform:translateX(-50%);width:1.75in;height:1.75in;border-radius:50%;background:#fff;padding:.12in;box-shadow:0 4px 16px rgba(0,0,0,.25);border:3px solid var(--a)}
.seal .logo{width:100%;height:100%}
.mid{position:absolute;left:.7in;right:.7in;top:6.12in;text-align:center}
.grid3{display:grid;grid-template-columns:1fr 1fr 1fr;border-top:2px solid var(--a);border-bottom:2px solid var(--a);padding:.14in 0}
.grid3 div+div{border-left:1px solid var(--al)}
.grid3 .lab{font-size:9.5pt;color:var(--ad)}.grid3 b{display:block;font-size:14.5pt;color:var(--p);line-height:1.25;margin-top:2px;padding:0 .08in}
.spk{margin:.22in 0 .1in}.spk .lab{font-size:10pt;color:var(--ad)}.spk .script{font-size:36pt;color:var(--p);margin-top:.1in}.spk .t{font-size:13pt}
.vs{font-size:12.5pt;line-height:1.4;margin:.12in .3in 0}
.tix{display:inline-block;margin-top:.18in;background:var(--a);color:var(--on);border-radius:30px;padding:.07in .3in;font-family:'Barlow Semi Condensed',Arial,sans-serif;font-weight:700;letter-spacing:.08em;font-size:12pt}
.bot{position:absolute;left:0;right:0;bottom:0;height:.72in;background:var(--p);color:#fff;display:flex;align-items:center;justify-content:center;gap:.22in;padding:0 .25in;text-align:center;font-family:'Barlow Semi Condensed',Arial,sans-serif;letter-spacing:.05em;font-size:${fitSize([f.address, f.phone, f.website].join(''), 11, 8, 100)}pt}
.bot b{color:var(--a)}`;
  const tix = [f.donation && `Donation ${fill(f.donation)}`, f.rsvp && `RSVP ${fill(f.rsvp)}${f.rsvpBy ? ` by ${fill(f.rsvpBy)}` : ''}`].filter(Boolean).join(' · ');
  const out = `<section class="page"><div class="top"><div class="rays">${rays('8in', { color: 'var(--a)', opacity: 0.38 })}</div>
    <div class="lab">${fill(f.name)}</div><h1 class="script">${fill(f.title)}</h1>${f.theme ? `<div class="theme">“${fill(f.theme)}”</div>` : ''}</div>
  <div class="seal">${logoImg(logo, '100%')}</div>
  <div class="mid"><div class="grid3"><div><div class="lab">Date</div><b>${or(f.date, 'Date')}</b></div><div><div class="lab">Time</div><b>${or(f.time, 'Time')}</b></div><div><div class="lab">Place</div><b>${or(f.venue, 'Venue')}</b></div></div>
    ${f.speaker ? `<div class="spk"><div class="lab">${fill(f.speakerTitle || 'Guest Speaker')}</div><div class="script">${fill(f.speaker)}</div>${f.speakerChurch ? `<div class="t">${fill(f.speakerChurch)}</div>` : ''}</div>` : `<div class="spk"><div class="lab">Guest Speaker</div><div class="script">${or('', 'Speaker')}</div></div>`}
    ${f.verse.text ? `<div class="vs verse">“${fill(f.verse.text)}” <span class="ref">${fill(f.verse.ref)}</span></div>` : ''}
    ${tix ? `<div class="tix">${tix}</div>` : ''}</div>
  <div class="bot"><span>${or(f.address, 'Address')}</span>${f.phone ? `<b>•</b><span>${fill(f.phone)}</span>` : ''}${f.website ? `<b>•</b><span>${fill(f.website)}</span>` : ''}</div></section>`;
  return shell(`${f.title} – Flyer`, 'letter', f.church, css, out, logo);
}

// ---------- 3. Invitations (two per sheet) ----------
function invitation(f, logo) {
  const verse = f.verse.text && f.verse.text.length <= 330 ? f.verse : null;
  const card = `<div class="inv"><div class="frame"></div><div class="g">${logoImg(logo, '1.1in', 'margin:0 auto')}
    <div class="lab hostn">${fill(f.name)}</div>
    <div class="ci">cordially invites you to our</div>
    <h1 class="script" style="font-size:${fitSize(f.title, 44, 25, 17)}pt">${fill(f.title)}</h1>
    ${f.theme ? `<div class="theme">“${fill(f.theme)}”</div>` : ''}</div>${divider('2in')}
    <div class="when"><b>${or(f.date, 'Date')}</b><div>${or(f.time, 'Time')}</div><div>${or(f.venue, 'Venue')}</div><div class="ad">${or(f.address, 'Address')}</div></div>
    ${f.speaker ? `<div class="spk"><div class="lab">${fill(f.speakerTitle || 'Guest Speaker')}</div><div class="script" style="font-size:${fitSize(f.speaker, 25, 17, 24)}pt">${fill(f.speaker)}</div>${f.speakerChurch ? `<div>${fill(f.speakerChurch)}</div>` : ''}</div>` : ''}
    ${verse ? `<div class="vs verse" style="font-size:${fitSize(verse.text, 12.5, 9.5, 130)}pt">“${fill(verse.text)}” <span class="ref">${fill(verse.ref)}</span></div>` : ''}
    <div class="foot">${f.donation ? `Donation ${fill(f.donation)}<br>` : ''}${f.rsvp ? `Kindly RSVP${f.rsvpBy ? ` by ${fill(f.rsvpBy)}` : ''} · ${fill(f.rsvp)}` : ''}</div></div>`;
  const css = `.two{display:grid;grid-template-columns:5.5in 5.5in;height:8.5in}
.inv{position:relative;padding:.6in .62in .52in;text-align:center;display:flex;flex-direction:column;justify-content:space-between;background:radial-gradient(circle at 50% 18%,var(--pl),#fff 55%)}
.frame{position:absolute;inset:.3in;border:1.5px solid var(--a);border-radius:6px;pointer-events:none}
.frame::after{content:'';position:absolute;inset:6px;border:.75px solid var(--a);border-radius:4px}
.hostn{color:var(--p);font-size:11.5pt;margin-top:.14in}.ci{font-style:italic;font-size:14pt;margin-top:.16in;color:#4a3d5c}
h1{color:var(--p);margin:.12in 0 .06in}.theme{font-style:italic;font-size:15.5pt;color:var(--pd)}
.when{font-size:13.5pt;line-height:1.5}.when b{font-size:15.5pt;color:var(--p)}.when .ad{font-size:11.5pt;line-height:1.35;color:#4a3d5c}
.spk{font-size:12.5pt}.spk .lab{font-size:9pt;color:var(--ad)}.spk .script{color:var(--p);margin-top:.05in}
.vs{line-height:1.4;color:#3b2f4c}
.foot{font-family:'Barlow Semi Condensed',Arial,sans-serif;letter-spacing:.05em;font-size:11.5pt;line-height:1.4;color:var(--pd)}
.cutv{left:5.5in;top:0;bottom:0;border-left-width:1px}`;
  return shell(`${f.title} – Invitations`, 'letter-landscape', f.church, css, `<section class="page two">${card}${card}<div class="cut cutv"></div></section>`, logo);
}

// ---------- 4. Table tents (one per table, fold in the middle) ----------
function tableTents(f, logo, d) {
  const n = Math.min(60, Math.max(1, Number(d.tables) || 1));
  const half = (num) => `<div class="half"><div class="lg">${logoImg(logo, '1.55in')}</div>
    <div class="mid"><div class="lab">${fill(f.name)}</div><div class="script t" style="font-size:${fitSize(f.title, 40, 26, 18)}pt">${fill(f.title)}</div>
    ${f.verse.text ? `<div class="vs verse">${fill(shorten(f.verse.text, 120))} <span class="ref">${fill(f.verse.ref)}</span></div>` : ''}</div>
    <div class="no"><div class="lab">Table</div><b>${num}</b></div></div>`;
  const css = `.tent{display:grid;grid-template-rows:4.25in 4.25in}
.half{display:grid;grid-template-columns:2.2in 1fr 2.1in;align-items:center;padding:0 .45in;position:relative;background:linear-gradient(90deg,var(--pl),#fff 40%,#fff 70%,var(--pl))}
.half:first-child{transform:rotate(180deg)}
.lg{display:flex;justify-content:center}.mid{text-align:center;padding:0 .1in}.mid .lab{color:var(--ad);font-size:10pt}
.t{color:var(--p);margin:.04in 0 .06in}.vs{font-size:11pt;line-height:1.35}
.no{text-align:center;border-left:2px solid var(--a);height:2.4in;display:flex;flex-direction:column;justify-content:center}
.no .lab{font-size:13pt;color:var(--ad)}.no b{font-size:96pt;line-height:1;color:var(--p);font-weight:600}
.fold{left:0;right:0;top:4.25in;border-top-width:1px}`;
  const pages = Array.from({ length: n }, (_, i) => `<section class="page tent">${half(i + 1)}${half(i + 1)}<div class="cut fold"></div></section>`).join('');
  return shell(`${f.title} – Table tents`, 'letter-landscape', f.church, css, pages, logo);
}
const shorten = (s, n) => (s.length <= n ? s : s.slice(0, s.lastIndexOf(' ', n)) + '…');

// ---------- 5. Prayer cards (four per sheet) ----------
function prayerCards(f, logo) {
  const focus = f.prayers.map(p => `<div class="card"><div class="band"><div class="lab">Let us pray for</div><div class="script">${fill(p.focus)}</div></div>
    <div class="body"><div class="vs verse">“${fill(p.text)}”</div><div class="ref">${fill(p.ref)}</div><div class="pp">${fill(p.prompt)}</div></div>
    <div class="ft">${logoImg(logo, '.32in')}<span>${fill(f.short)} · ${fill(f.title)}</span></div></div>`);
  const blank = `<div class="card req"><div class="script rq">My Prayer Request</div>${'<div class="ln"></div>'.repeat(7)}
    <div class="nm">Name (optional) <span></span></div><div class="pv">☐ Please keep my request private</div>
    <div class="ft">${logoImg(logo, '.32in')}<span>Place this card in the prayer basket. We will be praying for you.</span></div></div>`;
  const cards = [...focus];
  do cards.push(blank); while (cards.length % 4);
  const css = `.four{display:grid;grid-template-columns:4.25in 4.25in;grid-template-rows:5.5in 5.5in}
.card{position:relative;margin:.22in;border:1.5px solid var(--al);border-radius:12px;overflow:hidden;display:flex;flex-direction:column;background:#fff}
.band{background:linear-gradient(150deg,var(--p),var(--pd));color:#fff;text-align:center;padding:.16in .1in .12in}
.band .lab{color:var(--a);font-size:9pt}.band .script{font-size:28pt;margin-top:.02in}
.body{padding:.18in .24in 0;text-align:center}.vs{font-size:12pt;line-height:1.4}.ref{margin:.06in 0 .12in}.pp{font-size:12pt;line-height:1.35;border-top:1px solid var(--al);padding-top:.1in}
.ft{margin-top:auto;display:flex;align-items:center;gap:6px;justify-content:center;padding:.1in;font-family:'Barlow Semi Condensed',Arial,sans-serif;font-size:8.5pt;letter-spacing:.05em;color:#5b4f6b;text-align:left}
.req{padding:.2in .26in 0}.rq{font-size:28pt;color:var(--p);text-align:center;margin-bottom:.1in}
.ln{border-bottom:1px solid #cfc6da;height:.36in}.nm{margin-top:.16in;font-size:11pt;display:flex;gap:6px}.nm span{flex:1;border-bottom:1px solid #cfc6da}
.pv{font-size:11pt;margin-top:.1in}.req .ft{padding:.1in 0}
.cv{left:4.25in;top:0;bottom:0;border-left-width:1px}.ch{top:5.5in;left:0;right:0;border-top-width:1px}`;
  const pages = [];
  for (let i = 0; i < cards.length; i += 4) pages.push(`<section class="page four">${cards.slice(i, i + 4).join('')}<div class="cut cv"></div><div class="cut ch"></div></section>`);
  return shell(`${f.title} – Prayer cards`, 'letter', f.church, css, pages.join(''), logo);
}

// ---------- 6. Menu cards (two per sheet) ----------
function menuCards(f, logo) {
  const items = f.menu.length ? f.menu : ['[Menu item]'];
  const twoCol = items.length > 6;
  const card = `<div class="menu"><div class="frame"></div>${logoImg(logo, '.72in', 'margin:0 auto')}
    <div class="lab ev">${fill(f.name)} · ${fill(f.title)}</div><h1 class="script">Breakfast Menu</h1>${divider('1.8in')}
    <ul class="${twoCol ? 'two' : ''}">${items.map(s => `<li>${fill(s)}</li>`).join('')}</ul>
    <div class="gr"><div class="lab">Grace</div><div class="verse">“${fill(VERSES.grace.text)}”</div><div class="ref">${VERSES.grace.ref}</div></div></div>`;
  const css = `.stack{display:grid;grid-template-rows:5.5in 5.5in}
.menu{position:relative;padding:.48in .7in .4in;text-align:center;display:flex;flex-direction:column;background:radial-gradient(circle at 50% 0,var(--pl),#fff 60%)}
.frame{position:absolute;inset:.28in;border:1.5px solid var(--a);border-radius:8px;pointer-events:none}
.ev{font-size:9pt;color:var(--ad);margin-top:.06in}h1{color:var(--p);font-size:38pt;margin:.02in 0 .04in}
ul{list-style:none;padding:0;margin:.12in auto 0;font-size:14pt;line-height:1.55}
ul.two{columns:2;column-gap:.5in;max-width:6in;text-align:center}
li{break-inside:avoid}li::before{content:'◆';color:var(--a);font-size:.55em;margin-right:8px;vertical-align:middle}
.gr{margin-top:auto;font-size:11pt;line-height:1.35}.gr .lab{font-size:8.5pt;color:var(--ad);margin-bottom:2px}
.ch{top:5.5in;left:0;right:0;border-top-width:1px}`;
  return shell(`${f.title} – Menu cards`, 'letter', f.church, css, `<section class="page stack">${card}${card}<div class="cut ch"></div></section>`, logo);
}

// ---------- 7. Tickets (eight per sheet, numbered) ----------
function tickets(f, logo, d) {
  const start = Math.max(1, Number(d.ticketStart) || 1);
  const count = Math.min(400, Math.max(1, Number(d.ticketCount) || 8));
  const pad = (n) => String(n).padStart(Math.max(3, String(start + count - 1).length), '0');
  const one = (n) => `<div class="tk"><div class="stub"><div class="lab">No.</div><b>${pad(n)}</b><div class="sl">Name</div><div class="sl">Phone</div></div>
    <div class="main"><div class="lab hn">${fill(f.name)}</div><div class="script tt" style="font-size:${fitSize(f.title, 24, 15, 18)}pt">${fill(f.title)}</div>
    <div class="dt">${or(f.date, 'Date')}</div><div class="dt">${or(f.start, 'Time')} · ${or(f.venue, 'Venue')}</div><div class="ad">${or(f.address, 'Address')}</div>
    <div class="row"><span class="adm">Admit One</span>${f.donation ? `<span class="don">${fill(f.donation)}</span>` : ''}<span class="no">No. ${pad(n)}</span></div>
    ${logoImg(logo, '.68in', '', 'wm')}</div></div>`;
  const css = `.sheet8{display:grid;grid-template-columns:4in 4in;grid-template-rows:repeat(4,2.625in);padding:.25in;gap:0}
.tk{display:grid;grid-template-columns:1.02in 1fr;border:1px solid #cfc6da;margin:-.5px;position:relative;overflow:hidden}
.stub{border-right:1.5px dashed #a99bbd;padding:.14in .1in;text-align:center;background:var(--pl)}
.stub .lab{font-size:8pt;color:var(--ad)}.stub b{display:block;font-size:17pt;color:var(--p);margin-bottom:.12in}
.sl{font-family:'Barlow Semi Condensed',Arial,sans-serif;font-size:7.5pt;text-align:left;color:#6b5f7a;border-bottom:1px solid #b9aecb;padding-top:.14in;margin-bottom:.04in}
.main{position:relative;padding:.14in .16in .1in;display:flex;flex-direction:column}
.hn{font-size:7.5pt;color:var(--ad)}.tt{color:var(--p);margin:.02in 0 .04in}
.dt{font-size:10.5pt;line-height:1.3;font-weight:600;padding-right:.74in}.ad{font-size:8.5pt;line-height:1.25;color:#5b4f6b;padding-right:.74in}
.row{margin-top:auto;display:flex;align-items:center;gap:6px;font-family:'Barlow Semi Condensed',Arial,sans-serif;font-size:9pt}
.adm{background:var(--p);color:#fff;border-radius:10px;padding:1px 8px;letter-spacing:.08em;font-weight:600;text-transform:uppercase}
.don{border:1px solid var(--a);border-radius:10px;padding:0 7px;color:var(--ad);font-weight:600}.no{margin-left:auto;color:var(--p);font-weight:700}
.wm{position:absolute;right:.14in;top:.66in}`;
  const pages = [];
  for (let i = 0; i < count; i += 8) {
    const nums = Array.from({ length: Math.min(8, count - i) }, (_, k) => start + i + k);
    pages.push(`<section class="page sheet8">${nums.map(one).join('')}</section>`);
  }
  return shell(`${f.title} – Tickets`, 'letter', f.church, css, pages.join(''), logo);
}

// ---------- 8. Sign-in sheet ----------
function signIn(f, logo) {
  const rows = Array.from({ length: 16 }, (_, i) => `<tr><td class="n">${i + 1}</td><td></td><td></td><td></td><td></td><td class="ck">☐</td></tr>`).join('');
  const css = `.pg{padding:.55in .55in .45in;display:flex;flex-direction:column}
.hd{display:flex;align-items:center;gap:.2in;border-bottom:2.5px solid var(--a);padding-bottom:.12in}
.hd h1{margin:0;color:var(--p);font-size:34pt}.hd .lab{font-size:9.5pt;color:var(--ad)}.hd .dt{font-size:11.5pt}
table{width:100%;border-collapse:collapse;margin-top:.18in;font-size:10pt}
th{font-family:'Barlow Semi Condensed',Arial,sans-serif;text-transform:uppercase;letter-spacing:.1em;font-size:8.5pt;color:#fff;background:var(--p);padding:.07in .06in;text-align:left}
td{border-bottom:1px solid #d6cde0;height:.47in}tr:nth-child(even) td{background:var(--pl)}
td.n{width:.32in;text-align:center;color:#8a7d9a;font-size:9pt}td.ck{width:.75in;text-align:center;font-size:13pt;color:#8a7d9a}
.ft{margin-top:auto;text-align:center;font-size:9.5pt;color:#5b4f6b;padding-top:.1in}`;
  const out = `<section class="page"><div class="pg" style="height:11in"><div class="hd">${logoImg(logo, '.95in')}<div style="flex:1"><div class="lab">${fill(f.name)}</div><h1 class="script">${fill(f.title)}</h1><div class="dt">Guest Sign-In · ${or(f.date, 'Date')}</div></div></div>
    <table><thead><tr><th>#</th><th style="width:28%">Name</th><th style="width:17%">Phone</th><th style="width:23%">Email</th><th>Church or ministry</th><th>Pray for me</th></tr></thead><tbody>${rows}</tbody></table>
    <div class="ft">${fill(f.name)} · ${or(f.hostAddress, 'Address')}${f.phone ? ` · ${fill(f.phone)}` : ''}</div></div></section>`;
  return shell(`${f.title} – Sign-in sheet`, 'letter', f.church, css, out, logo);
}

// ---------- 9. Certificate of appreciation for the speaker ----------
function certificate(f, logo) {
  const css = `.cert{padding:0;background:radial-gradient(ellipse at 50% 40%,#fff 55%,var(--pl))}
.b1{position:absolute;inset:.22in;border:10px solid var(--p)}.b2{position:absolute;inset:.42in;border:1.5px solid var(--a)}
.in{position:absolute;inset:.75in 1.05in .6in;text-align:center;display:flex;flex-direction:column;align-items:center}
.in .rays{position:absolute;left:50%;top:.55in;transform:translate(-50%,-50%);z-index:0}
.in .logo{position:relative;z-index:1}
h1{font-size:60pt;color:var(--p);margin:.1in 0 0}
.pt{font-size:13pt;color:var(--ad);margin-top:.1in}
.mid{margin:auto 0;display:flex;flex-direction:column;align-items:center}
.nm{font-size:${fitSize(f.speaker || 'Speaker name', 54, 32, 20)}pt;color:var(--pd);border-bottom:2px solid var(--a);padding:0 .4in .06in;margin-top:.12in;min-width:5.4in}
.tx{font-size:${fitSize(`${f.title}${f.theme}${f.name}`, 17, 13, 90)}pt;line-height:1.5;max-width:7.8in;margin-top:.24in}
.vs{font-size:14pt;margin-top:.2in}
.sig{display:grid;grid-template-columns:1fr auto 1fr;width:100%;align-items:end;gap:.3in}
.sig .ln{border-top:1.5px solid var(--ink);padding-top:.05in;font-size:11pt}.sig .lab{font-size:8.5pt;color:var(--ad)}
.dt{font-size:12pt;white-space:nowrap}`;
  const out = `<section class="page cert"><div class="b1"></div><div class="b2"></div>${corner(0)}${corner(90)}${corner(180)}${corner(270)}
  <div class="in"><div class="rays">${rays('3.2in', { opacity: 0.4 })}</div>${logoImg(logo, '1.05in')}
    <h1 class="script">Certificate of Appreciation</h1><div class="mid"><div class="lab pt">is gratefully presented to</div>
    <div class="script nm">${or(f.speaker, 'Speaker name')}</div>
    <div class="tx">In grateful recognition of the Word you brought to our ${fill(f.title)}${f.theme ? `, “${fill(f.theme)},”` : ''} hosted by ${fill(f.name)}. Thank you for your faithful service to the Kingdom of God.</div>
    <div class="vs verse">“${VERSES.thanks.text}” <span class="ref">${VERSES.thanks.ref}</span></div></div>
    <div class="sig"><div><div class="ln">${or(f.pastor, 'Host pastor')}</div><div class="lab">${fill(f.leaderTitle || 'Host Pastor')}</div></div><div class="dt">${or(f.date, 'Date')}</div><div><div class="ln">${f.committee ? fill(f.committee.split('\n')[0]) : '&nbsp;'}</div><div class="lab">Prayer Breakfast Committee</div></div></div></div></section>`;
  return shell(`${f.title} – Certificate`, 'letter-landscape', f.church, css, out, logo);
}

export const DOCS = [
  { id: 'program', name: 'Program', icon: 'bookOpen', desc: 'Folded program with the order of service. Print both sides (flip on the short edge) and fold in half.', build: program },
  { id: 'flyer', name: 'Flyer', icon: 'image', desc: 'Full-page announcement for bulletin boards, the lobby and social media.', build: flyer },
  { id: 'invitation', name: 'Invitations', icon: 'mail', desc: 'Two invitations per sheet. Cut on the dashed line.', build: invitation },
  { id: 'tabletent', name: 'Table tents', icon: 'layers', desc: 'One numbered tent per table. Fold on the dashed line so it stands up.', build: tableTents },
  { id: 'prayercards', name: 'Prayer cards', icon: 'hand', desc: 'A card for each prayer focus, plus blank prayer request cards. Four per sheet.', build: prayerCards },
  { id: 'menu', name: 'Menu cards', icon: 'note', desc: 'Breakfast menu with a grace from Psalm 145. Two per sheet.', build: menuCards },
  { id: 'tickets', name: 'Tickets', icon: 'star', desc: 'Numbered tickets with tear-off stubs. Eight per sheet.', build: tickets },
  { id: 'signin', name: 'Sign-in sheet', icon: 'pen', desc: 'Guest sign-in with a box for prayer requests.', build: signIn },
  { id: 'certificate', name: 'Speaker certificate', icon: 'trophy', desc: 'Certificate of appreciation for the guest speaker.', build: certificate },
];

export function renderDoc(id, details, church) {
  const doc = DOCS.find(x => x.id === id) || DOCS[0];
  const d = { ...defaultDetails(), ...(details || {}) };
  return doc.build(facts(d, church), logoOf(church), d);
}

// A plain-text version for email bodies and text messages.
export function eventText(details, church) {
  const f = facts({ ...defaultDetails(), ...(details || {}) }, church);
  return [f.title, f.theme && `“${f.theme}”`, [f.date, f.time].filter(Boolean).join(' at '), [f.venue, f.elsewhere ? '' : f.name].filter(Boolean).join(', '), f.address, f.elsewhere && `Hosted by ${f.name}`,
    f.speaker && `${f.speakerTitle || 'Speaker'}: ${f.speaker}${f.speakerChurch ? `, ${f.speakerChurch}` : ''}`,
    f.donation && `Donation: ${f.donation}`, f.rsvp && `RSVP${f.rsvpBy ? ` by ${f.rsvpBy}` : ''}: ${f.rsvp}`,
    f.verse.text && `\n“${f.verse.text}” (${f.verse.ref}, KJV)`].filter(Boolean).join('\n');
}

// Details for the AI designer: everything filled in, with the host pastor and speaker resolved.
export function detailsForAi(details, church) {
  const f = facts({ ...defaultDetails(), ...(details || {}) }, church);
  return {
    title: f.title, eventType: f.eventType, theme: f.theme, themeScripture: f.verse.text ? `${f.verse.text} (${f.verse.ref}, KJV)` : '',
    date: f.date, time: f.time, venue: f.venue, address: f.address, speaker: f.speaker, speakerTitle: f.speakerTitle, speakerChurch: f.speakerChurch,
    presiding: f.presiding, donation: f.donation, rsvp: f.rsvp, rsvpBy: f.rsvpBy, committee: f.committee, note: f.note,
    orderOfService: f.program.map(([part, who]) => (who ? `${part} — ${who}` : part)),
    prayerFocus: f.prayers.map(p => `${p.focus}: ${p.prompt} (${p.ref}: “${p.text}”)`), menu: f.menu,
    ticketStart: Number(details?.ticketStart) || 1, ticketCount: Number(details?.ticketCount) || 40,
  };
}

// The church profile the AI designer may use (no logo bytes; it gets a {{LOGO}} placeholder instead).
export function churchForAi(church) {
  const c = church || {};
  const keep = ['name', 'short', 'tagline', 'address', 'city', 'state', 'zip', 'phone', 'email', 'website', 'mailing', 'pastor', 'leaderTitle', 'founded', 'mission', 'venue', 'colors', 'services', 'themeVerse'];
  return Object.fromEntries(keep.filter(k => c[k]).map(k => [k, c[k]]));
}

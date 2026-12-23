// Church news, kept on this device: the calendar, "What's new", and an updater that reads True Light's public website,
// its calendar feed and its YouTube channel. Everything it finds is logged and can be undone. Events added by hand are
// never overwritten. Events written in ordinary sentences on the website are only read when Claude is set up, and then
// every one of them must be backed by an exact quote from the page.
import { S, emit } from './state.js';
import { records as db, ask, homeChurch } from './store.js';
import { CHURCH_FIELDS, HOME_ID } from './churches.js';
import { SITE } from './site.js';

const HOUR = 3600e3, DAY = 864e5;
const no = (message, status = 400) => Object.assign(new Error(message), { status });
const pad = (n) => String(n).padStart(2, '0');
const clip = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
export const localDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const localTime = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const validDate = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); if (!m) return false; const d = new Date(+m[1], m[2] - 1, +m[3]); return d.getMonth() === m[2] - 1 && d.getDate() === +m[3]; };
const time24 = (s) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(s || '') ? s : '');
const norm = (s) => String(s || '').toLowerCase().replace(/[\u2018\u2019\u201b`]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/[\u2010-\u2015]/g, '-').replace(/\s+/g, ' ').trim();
const digits = (s) => String(s || '').replace(/\D/g, '');
// A short fingerprint, the same on every device, so two copies of the same event join into one.
function hash(s) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', hellip: '…', bull: '•', middot: '·', copy: '©', reg: '®', trade: '™', eacute: 'é', deg: '°' };
export const decode = (s) => String(s ?? '').replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z]{2,8}));/gi, (m, d, x, n) => { const code = d ? +d : x ? parseInt(x, 16) : 0; return code ? (code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '') : NAMED[n?.toLowerCase()] ?? m; });

const DETAIL_FIELDS = CHURCH_FIELDS.filter((f) => !['name', 'history'].includes(f));
const FIELD_LABEL = { short: 'Short name', tagline: 'Tagline', address: 'Address', city: 'City', state: 'State', zip: 'ZIP code', mailing: 'Mailing address', phone: 'Phone', email: 'Email', website: 'Website', facebook: 'Facebook', youtube: 'YouTube', pastor: 'Pastor', pastorShort: 'Pastor (short name)', founded: 'Year founded', mission: 'Mission', services: 'Service times', leaderTitle: 'Leader’s title', venue: 'Usual place for events' };

export function whenText(starts) {
  const [d, t] = String(starts || '').split('T'), [y, m, dd] = d.split('-').map(Number);
  let s = new Date(y, m - 1, dd).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
  if (t) { const [h, mi] = t.split(':').map(Number); s += ` · ${((h + 11) % 12) + 1}:${pad(mi)} ${h < 12 ? 'AM' : 'PM'}`; }
  return s;
}

// ---------- settings ----------
const withScheme = (u, www = false) => (!u ? '' : /^https?:\/\//i.test(u) ? u : `https://${www && !/^www\./i.test(u) ? 'www.' : ''}${u}`);
async function settings() {
  const c = (await homeChurch()) || {};
  return { enabled: true, website: withScheme(c.website), pages: ['/', '/events', '/contact-us', '/pastor', '/about'], ics: '', youtube: withScheme(c.youtube, true), autoApply: true, everyHours: 6, ...(db.get('about', 'updater') || {}) };
}
const keep = (cfg) => db.put('about', { ...cfg, id: 'updater' }, { quiet: true });

// ---------- reading public pages ----------
function privateHost(h) {
  const v4 = /^\d{1,3}(\.\d{1,3}){3}$/.test(h);
  if (h === 'localhost' || /\.(localhost|local|internal|lan)$/.test(h) || (!h.includes('.') && !h.includes(':'))) return true;
  if (v4) { const [a, b] = h.split('.').map(Number); return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224; }
  return h.includes(':') && (/^::1?$/.test(h) || /^f[cd]/i.test(h) || /^fe[89ab]/i.test(h) || /^::ffff:/i.test(h));
}
export function publicUrl(u, name = 'Address') {
  u = String(u || '').trim();
  if (!u) return '';
  let url;
  try { url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(u) ? u.replace(/^webcal:/i, 'https:') : `https://${u}`); } catch { throw no(`${name} is not a valid web address.`); }
  if (!/^https?:$/.test(url.protocol)) throw no(`${name} must start with http:// or https://`);
  if (url.username || url.password) throw no(`${name} must not contain a user name or password.`);
  if (privateHost(url.hostname.replace(/^\[|\]$/g, '').toLowerCase())) throw no(`${name} must be a public website.`);
  url.hash = '';
  return url.href;
}
// The phone and computer programs can read any public page. A web page can only read sites that allow it, or, when the
// app is published with one, through its own relay (see site.js).
export const canRead = () => !!(S.native?.fetchText || SITE.relay);
async function fetchText(address, max = 3_000_000) {
  const url = publicUrl(address);
  if (S.native?.fetchText) {
    const r = await S.native.fetchText({ url });
    if (r.status >= 400 || !r.status) throw new Error(`${new URL(url).hostname} answered ${r.status || 'nothing'}`);
    return { url: r.url || url, text: String(r.text ?? '').slice(0, max) };
  }
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20000);
  try {
    const r = await fetch(SITE.relay ? `${SITE.relay}?url=${encodeURIComponent(url)}` : url, { credentials: 'omit', signal: stop.signal });
    if (!r.ok) throw new Error(`${new URL(url).hostname} answered ${r.status}`);
    return { url, text: (await r.text()).slice(0, max) };
  } finally { clearTimeout(timer); }
}
async function robots(origin) {
  try {
    const { text } = await fetchText(`${origin}/robots.txt`, 200_000), rules = []; let applies = false, inGroup = false;
    for (const raw of text.split(/\r?\n/)) {
      const line = raw.replace(/#.*/, '').trim(), i = line.indexOf(':'); if (i < 0) continue;
      const key = line.slice(0, i).trim().toLowerCase(), val = line.slice(i + 1).trim();
      if (key === 'user-agent') { if (!inGroup) applies = false; inGroup = true; if (val === '*' || /smartbible/i.test(val)) applies = true; continue; }
      inGroup = false;
      if (applies && (key === 'allow' || key === 'disallow') && val) rules.push({ allow: key === 'allow', path: val.replace(/\*.*$/, '').replace(/\$$/, '') });
    }
    return (path) => { let best = null; for (const r of rules) if (path.startsWith(r.path) && (!best || r.path.length > best.len)) best = { allow: r.allow, len: r.path.length }; return !best || best.allow; };
  } catch { return () => true; }
}
export function htmlText(html) {
  const body = String(html).replace(/<(script|style|noscript|svg|template|iframe|head)\b[\s\S]*?<\/\1\s*>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ');
  return decode(body.replace(/<(br|hr)\b[^>]*>/gi, '\n').replace(/<\/(p|div|li|h[1-6]|tr|td|section|article|header|footer|ul|ol|table|blockquote|figure)>/gi, '\n').replace(/<[^>]+>/g, ' '))
    .replace(/[ \t\f\v\u00a0]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
export function discoverFeeds(html, base) {
  const feeds = new Set();
  for (const m of String(html).matchAll(/(?:href|src)\s*=\s*["']([^"']+)["']/gi)) {
    const v = decode(m[1]);
    if (/\.ics(\?|$)/i.test(v) || /^webcal:/i.test(v)) { try { feeds.add(new URL(v.replace(/^webcal:/i, 'https:'), base).href); } catch { /* bad link */ } }
    const g = v.match(/calendar\.google\.com\/calendar\/(?:u\/\d+\/)?embed\?([^"'#]+)/i);
    if (g) for (const [k, val] of new URLSearchParams(g[1])) if (k === 'src' && val && !/holiday@group|#holiday/i.test(val)) feeds.add(`https://calendar.google.com/calendar/ical/${encodeURIComponent(val)}/public/basic.ics`);
  }
  return [...feeds];
}
function splitIso(s) {
  s = String(s || '').trim().replace(/([+-]\d{2})(\d{2})$/, '$1:$2');
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?(Z|[+-]\d{2}:\d{2})?)?$/);
  if (!m) return {};
  if (m[6]) { const d = new Date(s.replace(' ', 'T')); return isNaN(d) ? {} : { date: localDate(d), start: localTime(d) }; }
  return { date: `${m[1]}-${m[2]}-${m[3]}`, start: m[4] ? `${m[4]}:${m[5]}` : '' };
}
export function jsonLdEvents(html) {
  const found = [];
  for (const m of String(html).matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let data; try { data = JSON.parse(m[1].trim()); } catch { continue; }
    const walk = (o) => {
      if (!o || typeof o !== 'object' || found.length > 200) return;
      if (Array.isArray(o)) { o.forEach(walk); return; }
      if ([].concat(o['@type'] || []).some((t) => /Event$/.test(String(t))) && o.startDate) found.push(o);
      if (o['@graph']) walk(o['@graph']);
    };
    walk(data);
  }
  const addr = (a) => (typeof a === 'string' ? a : a ? [a.streetAddress, a.addressLocality].filter(Boolean).join(', ') : '');
  return found.map((e) => {
    const s = splitIso(e.startDate), en = splitIso(e.endDate), loc = typeof e.location === 'string' ? e.location : [e.location?.name, addr(e.location?.address)].filter(Boolean).join(', ');
    return { title: clip(decode(e.name), 120), date: s.date, start: s.start, endDate: en.date && en.date !== s.date ? en.date : '', end: en.start || '', location: clip(loc, 160), detail: clip(htmlText(e.description || ''), 600), url: /^https?:\/\//.test(e.url || '') ? String(e.url).slice(0, 300) : '' };
  }).filter((e) => e.title && e.date);
}

// ---------- calendar feeds (iCal) ----------
const DOW = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
function tzOffset(t, tz) {
  try {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const p = Object.fromEntries(f.formatToParts(new Date(t)).map((x) => [x.type, x.value]));
    return Date.UTC(+p.year, p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - t;
  } catch { return -new Date(t).getTimezoneOffset() * 60e3; }
}
function icsWhen(d) {
  const m = d && String(d.value).match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/);
  if (!m) return null;
  if (d.date || !m[4]) return { allDay: true, at: new Date(+m[1], m[2] - 1, +m[3]) };
  const f = [+m[1], m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)];
  if (m[7]) return { at: new Date(Date.UTC(...f)) };
  if (d.tzid) { const guess = Date.UTC(...f); let t = guess - tzOffset(guess, d.tzid); t = guess - tzOffset(t, d.tzid); return { at: new Date(t) }; }
  return { at: new Date(...f) };          // floating time: the church's own clock
}
function matchesRule(r, start, day) {
  const days = Math.round((new Date(day.getFullYear(), day.getMonth(), day.getDate()) - new Date(start.getFullYear(), start.getMonth(), start.getDate())) / DAY);
  if (days < 0) return false;
  const interval = Math.max(1, +r.INTERVAL || 1), byday = r.BYDAY ? r.BYDAY.split(',') : null;
  if (r.FREQ === 'DAILY') return days % interval === 0 && (!byday || byday.some((x) => DOW[x.slice(-2)] === day.getDay()));
  if (r.FREQ === 'WEEKLY') { const weeks = Math.floor((days + start.getDay()) / 7); return weeks % interval === 0 && (byday ? byday.some((x) => DOW[x.slice(-2)] === day.getDay()) : day.getDay() === start.getDay()); }
  const months = (day.getFullYear() - start.getFullYear()) * 12 + day.getMonth() - start.getMonth(), dim = new Date(day.getFullYear(), day.getMonth() + 1, 0).getDate();
  if (r.FREQ === 'MONTHLY') {
    if (months % interval) return false;
    if (r.BYMONTHDAY) return r.BYMONTHDAY.split(',').map(Number).some((n) => (n > 0 ? day.getDate() === n : day.getDate() === dim + n + 1));
    if (byday) return byday.some((x) => {
      const m = x.match(/^([+-]?\d)?(SU|MO|TU|WE|TH|FR|SA)$/);
      if (!m || DOW[m[2]] !== day.getDay()) return false;
      if (!m[1] && !r.BYSETPOS) return true;
      const k = +(m[1] || r.BYSETPOS);
      return k > 0 ? Math.ceil(day.getDate() / 7) === k : -Math.ceil((dim - day.getDate() + 1) / 7) === k;
    });
    return day.getDate() === start.getDate();
  }
  if (r.FREQ === 'YEARLY') return months % (12 * interval) === 0 && day.getDate() === start.getDate();
  return false;
}
export function icsEvents(text, from, to) {
  const evs = [], out = [], overrides = new Map(); let cur = null;
  for (const line of String(text).replace(/\r?\n[ \t]/g, '').split(/\r?\n/)) {
    if (line === 'BEGIN:VEVENT') { cur = {}; continue; }
    if (line === 'END:VEVENT') { if (cur) evs.push(cur); cur = null; continue; }
    const i = line.indexOf(':'); if (!cur || i < 0) continue;
    const [name, ...params] = line.slice(0, i).split(';'), p = Object.fromEntries(params.map((x) => { const [k, v = ''] = x.split('='); return [k.toUpperCase(), v.replace(/^"|"$/g, '')]; }));
    const key = name.toUpperCase(), value = line.slice(i + 1);
    if (['SUMMARY', 'LOCATION', 'DESCRIPTION', 'URL', 'UID', 'RRULE', 'STATUS'].includes(key)) cur[key] = value.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');
    else if (key === 'DTSTART' || key === 'DTEND' || key === 'RECURRENCE-ID') cur[key] = { value, tzid: p.TZID, date: p.VALUE === 'DATE' };
    else if (key === 'EXDATE') (cur.EXDATE ||= []).push(...value.split(',').map((v) => ({ value: v, tzid: p.TZID, date: p.VALUE === 'DATE' })));
  }
  for (const e of evs) if (e['RECURRENCE-ID'] && e.UID) { const w = icsWhen(e['RECURRENCE-ID']); if (w) { if (!overrides.has(e.UID)) overrides.set(e.UID, new Set()); overrides.get(e.UID).add(localDate(w.at)); } }
  for (const e of evs) {
    if (!e.SUMMARY || /CANCELLED/i.test(e.STATUS || '')) continue;
    const s = icsWhen(e.DTSTART), en = icsWhen(e.DTEND); if (!s) continue;
    const dur = en ? en.at - s.at : 0, base = { title: clip(e.SUMMARY, 120), location: clip(e.LOCATION, 160), detail: clip(e.DESCRIPTION, 600), url: /^https?:\/\//.test(e.URL || '') ? e.URL.slice(0, 300) : '' };
    const add = (at, suffix) => {
      const endAt = dur > 0 ? new Date(at.getTime() + dur - (s.allDay ? DAY : 0)) : null, date = localDate(at);
      if (date < from || date > to) return;
      out.push({ ...base, uid: (e.UID || hash(base.title + date)).slice(0, 160) + suffix, date, start: s.allDay ? '' : localTime(at), endDate: endAt && localDate(endAt) !== date ? localDate(endAt) : '', end: endAt && !s.allDay ? localTime(endAt) : '' });
    };
    const moved = e['RECURRENCE-ID'] && icsWhen(e['RECURRENCE-ID']);
    if (e['RECURRENCE-ID'] || !e.RRULE) { add(s.at, moved ? '@' + localDate(moved.at) : ''); continue; }
    const r = Object.fromEntries(e.RRULE.split(';').map((x) => x.split('='))), until = r.UNTIL ? icsWhen({ value: r.UNTIL, date: !/T/.test(r.UNTIL) })?.at : null;
    const skip = new Set([...(e.EXDATE || []).map((x) => icsWhen(x)).filter(Boolean).map((w) => localDate(w.at)), ...(overrides.get(e.UID) || [])]), count = +r.COUNT || 0, last = new Date(Math.min(new Date(to).getTime() + DAY, Date.now() + 120 * DAY));
    let n = 0, made = 0, day = new Date(s.at.getFullYear(), s.at.getMonth(), s.at.getDate());
    if (!count && day < new Date(Date.now() - 400 * DAY)) day = new Date(Date.now() - 400 * DAY);
    for (let i = 0; i < 6000 && day <= last && made < 80; i++, day = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)) {
      if (!matchesRule(r, s.at, day)) continue;
      const at = new Date(day.getFullYear(), day.getMonth(), day.getDate(), s.at.getHours(), s.at.getMinutes()), key = localDate(at);
      if (until && at > until) break;
      if (count && ++n > count) break;
      if (skip.has(key) || key < from) continue;
      add(at, '@' + key); made++;
    }
  }
  return out;
}

// ---------- YouTube ----------
async function youtubeLatest(cfg) {
  let id = cfg.channelId;
  if (!id) {
    const { text } = await fetchText(cfg.youtube, 4_000_000);
    id = (text.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/channel\/(UC[\w-]{22})"/) || text.match(/"externalId":"(UC[\w-]{22})"/) || text.match(/<meta itemprop="identifier" content="(UC[\w-]{22})"/) || [])[1];
  }
  if (!id) throw new Error('could not find the channel');
  const { text } = await fetchText(`https://www.youtube.com/feeds/videos.xml?channel_id=${id}`, 1_000_000), tag = (s, t) => (s.match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`)) || [])[1] || '';
  const videos = [...text.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].slice(0, 8).map((m) => ({ id: tag(m[1], 'yt:videoId'), title: clip(decode(tag(m[1], 'title')), 160), published: tag(m[1], 'published').slice(0, 25) })).filter((v) => /^[\w-]{11}$/.test(v.id));
  return { channelId: id, videos };
}

// ---------- keeping what was found ----------
const words = (s) => new Set(norm(s).split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !['the', 'and', 'for', 'with'].includes(w)));
function similar(a, b) { const A = words(a), B = words(b); if (!A.size || !B.size) return false; let x = 0; for (const w of A) if (B.has(w)) x++; return x / Math.min(A.size, B.size) >= .6; }
const calendar = () => db.all('calendar');
const setEvent = (row, change) => db.put('calendar', { ...row, ...change }, { quiet: true });
function takeIn(events, source, seen, changes) {
  for (const e of events) {
    const starts = e.date + (e.start ? `T${e.start}` : ''), ends = e.endDate || e.end ? (e.endDate || e.date) + (e.end ? `T${e.end}` : '') : null;
    let id = source[0] + hash(e.uid ? `${source}:${e.uid}` : `${source}:${norm(e.title)}|${e.date}`), row = db.get('calendar', id);
    if (!row && !e.uid) { row = calendar().find((r) => r.source === source && r.status !== 'cancelled' && String(r.starts).slice(0, 10) === e.date && similar(r.title, e.title)); if (row) id = row.id; }
    if (seen.has(id)) continue;
    seen.add(id);
    const where = whenText(starts) + (e.location ? ` · ${e.location}` : ''), fresh = { title: e.title, starts, ends, location: e.location || '', detail: e.detail || '', url: e.url || '' };
    if (!row) { setEvent({ id, source, status: 'active', created: Date.now() }, fresh); changes.push({ kind: 'event', title: e.title, detail: where, data: { id } }); continue; }
    if (row.locked || row.status === 'cancelled') { if (row.missed) setEvent(row, { missed: 0 }); continue; }
    const moved = row.starts !== starts || (row.location || '') !== fresh.location;
    if (moved || row.status !== 'active' || row.title !== e.title || (row.detail || '') !== fresh.detail || (row.ends || null) !== ends) {
      setEvent(row, { ...fresh, status: 'active', missed: 0 });
      if (moved || row.status !== 'active') changes.push({ kind: 'event-changed', title: e.title, detail: `Now ${where}`, data: { id, old: { starts: row.starts, location: row.location, status: row.status } } });
    } else if (row.missed) setEvent(row, { missed: 0 });
  }
}
function markMissing(source, seen, changes, times) {
  for (const r of calendar()) {
    if (r.source !== source || r.status !== 'active' || r.locked || r.starts < localDate() || seen.has(r.id)) continue;
    const missed = (r.missed || 0) + 1;
    if (missed < times) { setEvent(r, { missed }); continue; }
    setEvent(r, { missed, status: 'removed' });
    changes.push({ kind: 'event-removed', title: r.title, detail: `No longer listed by the church (${whenText(r.starts)})`, data: { id: r.id } });
  }
}

// ---------- reading the website's sentences, with Claude ----------
function promptFor(church, pages, from, to) {
  const profile = Object.fromEntries(DETAIL_FIELDS.filter((k) => church[k]).map((k) => [k, church[k]])), today = new Date();
  return `Today is ${today.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} (${localDate(today)}).
The church: ${church.name}, ${[church.address, church.city, church.state].filter(Boolean).join(', ')}.
Current profile: ${JSON.stringify(profile)}
Current weekly services: ${JSON.stringify(church.services || [])}

Website text:
${pages.map((p) => `=== PAGE: ${p.url}\n${p.text.slice(0, 12000)}`).join('\n\n').slice(0, 42000)}

Return:
1. events: every dated event of this church between ${from} and ${to}: title, date (YYYY-MM-DD), start and end (HH:MM, 24-hour, or "" if not stated), location ("" if not stated) and a one-sentence detail. Do not list the regular weekly services as events. When a page gives a month and day without a year, use the next such date only if the page clearly speaks of a coming event; otherwise leave it out.
2. details: only profile fields whose value on the website clearly differs from the current profile, and only for this church. Some pages contain text copied from other churches' websites: ignore anything that names a different church, city or pastor.
3. services: the full list of regular weekly services and Bible studies if the website lists them (day, time such as "9:30 AM", name), otherwise an empty list. servicesEvidence: a short exact quote that shows them, or "".
4. announcements: up to 5 current announcements (title and a one-sentence detail).
For every event, detail and announcement, "evidence" must be a short exact quote of 5 to 25 words copied character for character from the website text above. Leave out anything you are not sure of.`;
}
const evidenced = (evidence, corpus) => { const e = norm(evidence); return e.length >= 8 && corpus.includes(e); };
function valueInEvidence(field, value, evidence) {
  if (field === 'phone' || field === 'zip') return digits(value).length >= 5 && digits(evidence).includes(digits(value));
  const v = norm(value), e = norm(evidence); if (e.includes(v)) return true;
  const w = v.split(/[^a-z0-9@.]+/).filter((x) => x.length > 2); return w.length > 0 && w.every((x) => e.includes(x));
}
const serviceKey = (list) => (list || []).map((s) => `${norm(s.day)}|${(String(s.time).match(/\d{1,2}(:\d{2})?/) || [''])[0]}|${norm(s.name)}`).join(';');
const setChurch = async (change) => { const { logo, home, own, id, ...info } = await homeChurch(); void logo; void home; void own; await ask(`/api/churches/${id || HOME_ID}`, { method: 'PUT', body: { ...info, ...change } }); };
async function takeDetails(church, out, corpus, cfg, changes) {
  const updates = [];
  for (const d of out.details || []) {
    if (!DETAIL_FIELDS.includes(d.field)) continue;
    const value = clip(d.value, d.field === 'mission' ? 900 : 160);
    if (value && norm(value) !== norm(church[d.field]) && evidenced(d.evidence, corpus) && valueInEvidence(d.field, value, d.evidence)) updates.push({ field: d.field, old: church[d.field] ?? '', value });
  }
  const list = (out.services || []).filter((s) => s.day && s.time).slice(0, 12).map((s) => ({ day: clip(s.day, 20), time: clip(s.time, 20), name: clip(s.name, 60) }));
  if (list.length && evidenced(out.servicesEvidence, corpus) && list.every((s) => corpus.includes((s.time.match(/\d{1,2}(:\d{2})?/) || ['#'])[0])) && serviceKey(list) !== serviceKey(church.services)) updates.push({ field: 'services', old: church.services || [], value: list });
  const show = (v) => (Array.isArray(v) ? v.map((s) => `${s.day} ${s.time} ${s.name}`).join('; ') : String(v)).slice(0, 300);
  for (const u of updates) { const label = FIELD_LABEL[u.field] || u.field; changes.push(cfg.autoApply ? { kind: 'detail', title: `${label} updated`, detail: show(u.value), data: u } : { kind: 'detail-pending', title: `${label} change found`, detail: show(u.value), data: u }); }
  if (cfg.autoApply && updates.length) await setChurch(Object.fromEntries(updates.map((u) => [u.field, u.value])));
}

// ---------- one check ----------
let running = null;
export function checkNow({ asked = false } = {}) {
  running ||= (async () => {
    const cfg = await settings(), church = await homeChurch(), started = Date.now(), changes = [], notes = [], pages = [], from = localDate(new Date(started - 7 * DAY)), to = localDate(new Date(started + 400 * DAY));
    if (!canRead()) throw no('A web page is not allowed to read the church website. The phone and computer apps can.');
    let feeds = [];
    try { if (cfg.ics) feeds.push(publicUrl(cfg.ics, 'Calendar feed')); } catch (e) { notes.push(e.message); }
    if (cfg.website) {
      try {
        const site = new URL(publicUrl(cfg.website, 'Website')), allow = await robots(site.origin);
        for (const p of (cfg.pages?.length ? cfg.pages : ['/']).slice(0, 8)) {
          let u; try { u = new URL(p, site); } catch { continue; }
          if (u.origin !== site.origin) continue;
          if (!allow(u.pathname)) { notes.push(`Skipped ${u.pathname}: the website asks automated readers not to read it.`); continue; }
          try { const { text } = await fetchText(u.href); pages.push({ url: u.href, html: text, text: htmlText(text) }); } catch (e) { notes.push(`${u.pathname}: ${e.message}`); }
          await pause(900);
        }
      } catch (e) { notes.push(e.message); }
      if (!pages.length) notes.push('The church website could not be read this time.');
      for (const pg of pages) feeds.push(...discoverFeeds(pg.html, pg.url));
    }
    feeds = [...new Set(feeds)].slice(0, 4);
    const calSeen = new Set(), webSeen = new Set(); let calOk = feeds.length > 0;
    for (const f of feeds) {
      try { const { text } = await fetchText(f, 6_000_000); if (!/BEGIN:VCALENDAR/.test(text)) throw new Error('that link is not a calendar feed'); takeIn(icsEvents(text, from, to), 'calendar', calSeen, changes); }
      catch (e) { calOk = false; notes.push(`Calendar feed: ${e.message}`); }
    }
    if (calOk) markMissing('calendar', calSeen, changes, 1);
    takeIn(pages.flatMap((p) => jsonLdEvents(p.html)).filter((e) => e.date >= from && e.date <= to), 'website', webSeen, changes);

    const corpus = norm(pages.map((p) => p.text).join('\n')), print = pages.length ? hash(corpus) : cfg.print; let read = false, announcements = cfg.announcements || [];
    const { ai, aiWay } = await import('./api.js'), way = pages.length ? await aiWay() : '';
    if (way && (print !== cfg.readPrint || asked)) {
      try {
        const out = (await ai('church_news', { prompt: promptFor(church, pages, from, to) }, { only: 'claude' })).json; read = true;
        takeIn((out.events || []).filter((e) => e.title && validDate(e.date) && e.date >= from && e.date <= to && evidenced(e.evidence, corpus)).map((e) => ({ title: clip(e.title, 120), date: e.date, start: time24(e.start), end: time24(e.end), location: clip(e.location, 160), detail: clip(e.detail, 600) })), 'website', webSeen, changes);
        await takeDetails(church, out, corpus, cfg, changes);
        announcements = (out.announcements || []).filter((a) => a.title && evidenced(a.evidence, corpus)).slice(0, 5).map((a) => ({ title: clip(a.title, 120), detail: clip(a.detail, 400) }));
        markMissing('website', webSeen, changes, 2);
      } catch (e) { notes.push(`Reading the website with Claude: ${e.message}`); }
    } else if (pages.length && !way) {
      if (cfg.print && print !== cfg.print) changes.push({ kind: 'site', title: 'The church website was updated', detail: new URL(pages[0].url).hostname, data: { url: publicUrl(cfg.website) } });
    }
    let channelId = cfg.channelId || null, clips = cfg.videos || [];
    if (cfg.youtube) {
      try {
        const yt = await youtubeLatest(cfg), known = new Set(clips.map((v) => v.id)); channelId = yt.channelId;
        if (known.size) for (const v of yt.videos.filter((x) => !known.has(x.id)).slice(0, 3)) changes.push({ kind: 'video', title: v.title, detail: 'New video on the church’s YouTube channel', data: { url: `https://www.youtube.com/watch?v=${v.id}` } });
        clips = yt.videos;
      } catch (e) { notes.push(`YouTube: ${e.message}`); }
    }
    const at = Date.now(), count = (k) => changes.filter((c) => c.kind === k).length, ok = pages.length > 0 || (feeds.length > 0 && calOk) || (!cfg.website && !feeds.length);
    for (const c of changes) db.put('news', { id: db.newId(), kind: c.kind, title: clip(c.title, 160), detail: clip(c.detail, 400), data: c.data || {}, at }, { quiet: true });
    for (const n of db.all('news').sort((a, b) => b.at - a.at).slice(150)) db.drop('news', n.id);
    for (const e of calendar()) if (e.source !== 'manual' && (e.ends || e.starts).slice(0, 10) < localDate(new Date(at - 90 * DAY))) db.drop('calendar', e.id);
    const parts = [[count('event'), 'new event'], [count('event-changed'), 'changed event'], [count('event-removed'), 'removed event'], [count('detail') + count('detail-pending'), 'church detail'], [count('video'), 'new video']].filter(([n]) => n).map(([n, w]) => `${n} ${w}${n === 1 ? '' : 's'}`);
    const summary = parts.length ? `Found ${parts.join(', ')}.` : 'Everything is up to date.';
    keep({ ...(await settings()), channelId, videos: clips, announcements, print, readPrint: read ? print : cfg.readPrint, lastRun: started, lastOk: ok ? at : cfg.lastOk || null, lastError: ok ? null : notes.join(' '), lastSummary: summary, lastNotes: notes.slice(0, 10) });
    emit('news', { changes: changes.length });
    return { ok, summary, notes, changes: changes.length };
  })().finally(() => { running = null; });
  return running;
}

// Checks shortly after the app opens and then every few hours while it stays open.
let timer = null;
export function startNews() {
  clearInterval(timer);
  const tick = async () => {
    try {
      const cfg = await settings();
      if (!cfg.enabled || !canRead() || navigator.onLine === false || !(cfg.website || cfg.ics || cfg.youtube) || Date.now() - (cfg.lastRun || 0) < (cfg.everyHours || 6) * HOUR) return;
      await checkNow();
    } catch { /* the next check may work */ }
  };
  setTimeout(tick, 25e3); timer = setInterval(tick, 20 * 60e3);
}

// ---------- what the screens ask for ----------
export function upcoming(limit = 60) {
  const today = localDate();
  return calendar().filter((e) => e.status === 'active' && (e.starts >= today || (e.ends && e.ends >= today))).sort((a, b) => a.starts.localeCompare(b.starts)).slice(0, limit).map((e) => ({ ...e, when: whenText(e.starts) }));
}
function eventIn(body, old) {
  const title = clip(body.title, 120), date = String(body.date || ''); if (!title) throw no('Type a title first.'); if (!validDate(date)) throw no('Choose a date.');
  const start = time24(body.start), end = time24(body.end), endDate = validDate(body.endDate) && body.endDate > date ? body.endDate : '';
  return { ...(old || { id: db.newId(), source: 'manual', created: Date.now() }), title, starts: date + (start ? `T${start}` : ''), ends: endDate || end ? (endDate || date) + (end ? `T${end}` : '') : null, location: clip(body.location, 160), detail: String(body.detail || '').trim().slice(0, 1500), status: 'active', locked: 1 };
}
async function updater() {
  const c = await settings(), { aiWay } = await import('./api.js');
  return { config: { enabled: !!c.enabled, website: c.website, pages: c.pages, ics: c.ics, youtube: c.youtube, autoApply: !!c.autoApply, everyHours: c.everyHours }, status: { running: !!running, lastRun: c.lastRun || null, lastOk: c.lastOk || null, lastError: c.lastError || null, lastSummary: c.lastSummary || null, notes: c.lastNotes || [], ai: !!(await aiWay()), can: canRead() }, log: db.all('news').sort((a, b) => b.at - a.at || b.id - a.id).slice(0, 80) };
}
function newSettings(cfg, body) {
  const next = { ...cfg };
  if ('enabled' in body) next.enabled = !!body.enabled;
  if ('autoApply' in body) next.autoApply = !!body.autoApply;
  if ('website' in body) { next.website = publicUrl(body.website, 'Website'); if (next.website !== cfg.website) next.print = next.readPrint = null; }
  if ('ics' in body) next.ics = publicUrl(body.ics, 'Calendar feed');
  if ('youtube' in body) {
    next.youtube = publicUrl(body.youtube, 'YouTube channel');
    if (next.youtube && !/(^|\.)youtube\.com$/i.test(new URL(next.youtube).hostname)) throw no('The YouTube channel must be a youtube.com address.');
    if (next.youtube !== cfg.youtube) { next.channelId = null; next.videos = []; }
  }
  if ('pages' in body) next.pages = (Array.isArray(body.pages) ? body.pages : String(body.pages || '').split(/[\n,]+/)).map((s) => String(s).trim()).filter(Boolean).slice(0, 8).map((p) => { if (!/^https?:/i.test(p)) return ('/' + p.replace(/^\/+/, '')).slice(0, 200); const u = new URL(publicUrl(p, 'Page')); return (u.pathname + u.search).slice(0, 200); });
  if ('everyHours' in body) next.everyHours = Math.min(48, Math.max(2, Math.round(Number(body.everyHours) || 6)));
  return next;
}
async function undo(id) {
  const u = db.get('news', id); if (!u || u.undone) throw no('There is nothing to undo for that change.');
  const d = u.data || {}, row = d.id && db.get('calendar', d.id);
  if (u.kind === 'detail') await setChurch({ [d.field]: d.old });
  else if (row && u.kind === 'event') setEvent(row, { status: 'cancelled', locked: 1 });
  else if (row && u.kind === 'event-changed' && d.old) setEvent(row, { starts: d.old.starts, location: d.old.location || '', status: d.old.status === 'cancelled' ? 'cancelled' : 'active', locked: 1 });
  else if (row && u.kind === 'event-removed') setEvent(row, { status: 'active', locked: 1 });
  db.put('news', { ...u, undone: 1 });
}
async function apply(id) {
  const u = db.get('news', id); if (!u || u.kind !== 'detail-pending' || u.undone) throw no('That change is not waiting for approval.');
  await setChurch({ [u.data.field]: u.data.value });
  db.put('news', { ...u, kind: 'detail', title: u.title.replace(/ change found$/, ' updated'), at: Date.now() });
}

// Answers the requests of the church screens; undefined when a request is not about church news.
export async function answer(path, { method = 'GET', body = {} } = {}) {
  const [p, qs = ''] = path.split('?'), key = `${method} ${p}`, m = p.match(/^\/api\/(calendar|updater\/changes)\/([^/]+?)(?:\/(undo|apply))?$/), id = m && decodeURIComponent(m[2]);
  if (key === 'GET /api/church') { const cfg = await settings(); return { church: await homeChurch(), events: upcoming(12), videos: cfg.videos || [], announcements: cfg.announcements || [], sync: { enabled: !!cfg.enabled, lastOk: cfg.lastOk || null, website: cfg.website || '' } }; }
  if (key === 'GET /api/updates') { const seen = db.get('about', 'newsseen')?.at || 0, items = db.all('news').filter((n) => !n.undone && n.kind !== 'detail-pending' && n.at > Date.now() - 45 * DAY).sort((a, b) => b.at - a.at || b.id - a.id).slice(0, 40); return { items, unseen: items.filter((i) => i.at > seen).length, seen }; }
  if (key === 'POST /api/updates/seen') { db.put('about', { id: 'newsseen', at: Date.now() }, { quiet: true }); return { ok: true }; }
  if (key === 'GET /api/calendar') return { items: upcoming(Math.min(200, +new URLSearchParams(qs).get('limit') || 60)) };
  if (key === 'POST /api/calendar') return { id: db.put('calendar', eventIn(body)).id };
  if (m?.[1] === 'calendar') {
    const row = db.get('calendar', id); if (!row) throw no('That event is not here any more.', 404);
    if (method === 'PUT') { db.put('calendar', eventIn(body, row)); return { id: row.id }; }
    if (method === 'DELETE') { if (row.source === 'manual') db.drop('calendar', row.id); else db.put('calendar', { ...row, status: 'cancelled', locked: 1 }); return { ok: true }; }
  }
  if (key === 'GET /api/updater') return updater();
  if (key === 'PUT /api/updater') { keep(newSettings(await settings(), body)); return updater(); }
  if (key === 'POST /api/updater/run') { const result = await checkNow({ asked: true }); return { ...(await updater()), result }; }
  if (m && method === 'POST') { await (m[3] === 'apply' ? apply(id) : undo(id)); return updater(); }
  return undefined;
}

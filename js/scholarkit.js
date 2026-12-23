// Tools shared by the built-in study library (scholar.js and teacher.js): passages, notes, people, dates and text care.
import { file, getChapter, getCanonChapter } from './bibledata.js';
import { parseRef, parseCode, findRefs, labelOf } from './refparser.js';
import { BOOKS, BOOK_BY_ID } from './books.js';
import { THEMES } from './themes.js';
import { ROLES, PROFILE_OF, SAID } from './people.js';
import { placeText } from './places.js';

export const lib = (name) => file(`study/${name}.json`);
export const quiet = (p, other = null) => p.catch(() => other);
export const sum = (list) => list.reduce((a, b) => a + b, 0);
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const low = (s) => s.charAt(0).toLowerCase() + s.slice(1);
export const uniq = (list, key = (x) => x) => { const seen = new Set(); return list.filter((x) => { const k = key(x); return seen.has(k) ? false : seen.add(k); }); };
export const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [a[i], a[k]] = [a[k], a[i]]; } return a; };
export const pick = (list) => list[Math.floor(Math.random() * list.length)];
// A choice that changes from day to day, but not from minute to minute.
export const today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
export const ofDay = (list) => list[today() % list.length];
export const and = (list) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} and ${list.at(-1)}`);

// ---------- text ----------
const SHORT = { Gen: 'Genesis', Ge: 'Genesis', Exod: 'Exodus', Ex: 'Exodus', Lev: 'Leviticus', Num: 'Numbers', Nu: 'Numbers', Deut: 'Deuteronomy', Josh: 'Joshua', Judg: 'Judges', Judge: 'Judges', Sam: 'Samuel', Kgs: 'Kings', Chr: 'Chronicles', Chron: 'Chronicles', Neh: 'Nehemiah', Esth: 'Esther', Ps: 'Psalm', Pss: 'Psalms', Prov: 'Proverbs', Eccl: 'Ecclesiastes', Eccles: 'Ecclesiastes', Song: 'Song of Solomon', Cant: 'Song of Solomon', Isa: 'Isaiah', Jer: 'Jeremiah', Lam: 'Lamentations', Ezek: 'Ezekiel', Exek: 'Ezekiel', Dan: 'Daniel', Hos: 'Hosea', Obad: 'Obadiah', Jon: 'Jonah', Mic: 'Micah', Nah: 'Nahum', Hab: 'Habakkuk', Zeph: 'Zephaniah', Hag: 'Haggai', Zech: 'Zechariah', Mal: 'Malachi', Matt: 'Matthew', Mat: 'Matthew', Act: 'Acts', Rom: 'Romans', Cor: 'Corinthians', Gal: 'Galatians', Eph: 'Ephesians', Phil: 'Philippians', Phlm: 'Philemon', Philem: 'Philemon', Col: 'Colossians', Thes: 'Thessalonians', Thess: 'Thessalonians', Tim: 'Timothy', Heb: 'Hebrews', Jas: 'James', Pet: 'Peter', Jn: 'John', Rev: 'Revelation', Macc: 'Maccabees' };
const SHORT_RE = new RegExp(`\\b(${Object.keys(SHORT).join('|')})\\.? (?=\\d)`, 'g');
export const spell = (s) => String(s).replace(SHORT_RE, (m, a) => `${SHORT[a]} `).replace(/\bCp\. /g, 'Compare ').replace(/\bcp\. /g, 'compare ');

const STOPS = /(?:\b(?:Gen|Ex|Exod|Lev|Num|Deut|Josh|Judg|Sam|Kgs|Chr|Chron|Neh|Esth|Ps|Pss|Prov|Eccl|Eccles|Cant|Isa|Jer|Lam|Ezek|Dan|Hos|Obad|Mic|Nah|Hab|Zeph|Hag|Zech|Mal|Matt?|Rom|Cor|Gal|Eph|Phil|Col|Thess?|Tim|Tit|Heb|Jas|Pet|Rev|Gr|Lat|[Cc]omp|[Cc]f|[Cc]p|vs?|ver|vers|ch|chs|chap|i\.e|e\.g|viz|St|Dr|Mr|Mrs|c|ca|lit|marg|Nos?|Jos|Ant|Egypt|Syr|Arab|Aram|Chald|Assyr|Pers|sc|etc|Vulg|LXX|al|ft|in|lbs?|oz)|\b[A-Z]|\b[AR]\.V|B\.C|A\.D)\.$/;
export function sentences(text) {
  const s = String(text || '').replace(/\s+/g, ' ').trim(), out = [];
  let from = 0;
  for (const m of s.matchAll(/[.!?]["”’')\]]*\s+(?=[“"‘'(\[]*[A-Z0-9])/g)) {
    const end = m.index + m[0].trimEnd().length;
    if (STOPS.test(s.slice(from, m.index + 1))) continue;
    out.push(s.slice(from, end)); from = m.index + m[0].length;
  }
  if (from < s.length) out.push(s.slice(from));
  // The dictionaries are shortened in places: an unfinished last sentence is left out.
  const last = out.at(-1) || '', open = (last.match(/\(/g) || []).length > (last.match(/\)/g) || []).length;
  if (out.length > 1 && (open || !/[.!?…]["”’')\]]*$/.test(last))) out.pop();
  else if (open) out[out.length - 1] = `${last.slice(0, last.lastIndexOf('(')).trim()}.`;
  return out;
}
// Whole sentences up to about `max` letters.
export function clip(text, max = 260, atLeast = 1) {
  const list = sentences(text); let out = '';
  for (const [i, s] of list.entries()) { if (i >= atLeast && out.length + s.length + 1 > max) break; out += (out ? ' ' : '') + s; }
  if (out.length <= max * 1.7) return out;
  const cut = out.slice(0, max); return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:—-]+$/, '')}…`;
}
export const short = (text, max = 150) => { const s = String(text).replace(/\s+/g, ' ').trim(); if (s.length <= max) return s; const c = s.slice(0, max); return `${c.slice(0, Math.max(c.lastIndexOf(' '), max - 30)).replace(/[,;:—.-]+$/, '')}…`; };
const LITTLE = new Set('a an and are as at be been before but by came can come could did do does down even every for from had has hast hath have he her here him his how i if in into is it its let made make many may me might more much must my no nor not now of off on one or our out over own said saith say shall shalt she should so some such than that the thee their them then there therefore these they thine thing things this those thou through thus thy to too unto up upon us very was we went were what when where which while who whom whose why will wilt with would ye yea yet you your yours about after again against all also am any because being between both each few further most other same until under above below nobody bible verse verses passage scripture scriptures god lord please help want know need feel feeling tell show give get got really like just'.split(' '));
export const keywords = (text) => uniq((String(text).toLowerCase().match(/[a-z’'-]{3,}/g) || []).map((w) => w.replace(/^['’-]+|['’-]+$/g, '').replace(/['’]s$/, '')).filter((w) => w.length > 2 && !LITTLE.has(w)));

// A study note without its pointers to other notes, one thought per entry; the words it explains are set in bold.
export function noteParts(text) {
  return spell(text).replace(/\bchs\.? (?=\d)/g, 'chapters ').replace(/\bch\.? (?=\d)/g, 'chapter ').replace(/\bvv\. ?(?=\d)/g, 'verses ').replace(/\bv\. ?(?=\d)/g, 'verse ').split(' • ').map((p) => p
    .replace(/\s*\((?:see|See) (?:also )?(?:study notes?|the study notes?|profile|“[^”]*”)[^)]*\)/g, '')
    .replace(/(^|[.;,])\s*(?:[Ss]ee|also see) (?:also )?(?:the )?study notes? on [\d:,–\- ]+(?:(?:and|;|also) [\d:,–\- ]+)*\.?/g, '$1')
    .replace(/\s+([.,;])/g, '$1').replace(/([.;,])\1+/g, '$1').replace(/[;,]\s*$/, '.').trim())
    .filter((p) => p.replace(/[^a-z]/gi, '').length > 14 && !/^[^:]{0,80}: (?:See|Compare|see|compare)(?: also)? [\dA-Z][^a-z]*(?:[A-Z][a-z]+ [\d:;, –-]+)*\.?$/.test(p))
    .map((p) => (/[.!?”")]$/.test(p) ? p : `${p}.`).replace(/^([^.:;“”]{2,70}|“[^”]{2,70}”)(?:: )(?=[A-Z“(])/, (m, w) => (/\d$/.test(w) ? m : `**${w}:** `)));
}

// ---------- passages ----------
// "John 3:1–21", "GEN 1:1-31", "Psalm 23" -> { book | canon, ch, from, to, toCh, label }
export function readRef(ref) {
  const code = /^[1-4]?[A-Z]{2,3} \d/.test(ref) && parseCode(ref);
  return code || parseRef(ref);
}
export const codeOf = (r) => `${r.book} ${r.ch}${r.from ? `:${r.from}${r.to && r.to !== r.from ? `-${r.toCh ? `${r.toCh}:` : ''}${r.to}` : ''}` : ''}`;
export const labelFor = (code) => { const r = readRef(code); return r ? r.label : code; };
export const spot = (book, ch, from, to) => labelOf({ book, ch, from, to: to && to !== from ? to : 0 });

export async function versesOf(r, tr = 'kjv') {
  if (r.canon) { const c = await getCanonChapter({ id: r.canon, ch: r.ch || 1 }); return c.chapter.v.filter(([n]) => !r.from || (n >= r.from && n <= (r.to || r.from))).map(([n, t]) => ({ ch: r.ch || 1, n, t })); }
  const out = [], last = r.toCh || r.ch;
  for (let ch = r.ch; ch <= last; ch++) {
    const c = await getChapter({ tr, book: r.book, ch }).catch((e) => { if (tr === 'kjv') throw e; return getChapter({ tr: 'kjv', book: r.book, ch }); });
    const a = ch === r.ch ? r.from || 0 : 0, b = ch === last && r.from ? r.to || (r.toCh ? 999 : r.from) : 999;
    for (const [n, t, red] of c.v) if (n >= a && n <= b) out.push({ ch, n, t, red });
  }
  return out;
}
export const textOf = async (r, tr) => (await versesOf(typeof r === 'string' ? readRef(r) : r, tr)).map((v) => v.t).join(' ');

// The named parts of a passage, from the headings of the Berean Standard Bible.
export async function partsOf(r) {
  const out = [], last = r.toCh || r.ch, book = await file(`bsb/${r.book}.json`);
  for (let ch = r.ch; ch <= last; ch++) {
    const c = book.chapters.find((x) => x.n === ch); if (!c) continue;
    const heads = Object.entries(c.heads || {}).map(([n, t]) => [+n, t]).sort((a, b) => a[0] - b[0]), end = c.v.at(-1)[0];
    if (!heads.length || heads[0][0] > 1) heads.unshift([1, '']);
    const a = ch === r.ch ? r.from || 1 : 1, b = ch === last && r.from ? r.to || (r.toCh ? end : r.from) : end;
    heads.forEach(([n, title], i) => {
      const to = (heads[i + 1]?.[0] || end + 1) - 1, x = Math.max(n, a), y = Math.min(to, b);
      if (x <= y) out.push({ ch, from: x, to: y, title: title.replace(/\s*\n\s*/g, ' '), whole: x === n && y === to });
    });
  }
  // the first verses of a chapter often go on with the last heading of the chapter before
  if (out[0] && !out[0].title) { let c = null; for (let k = r.ch - 1; k > 0 && !c; k--) { const h = Object.values(book.chapters.find((x) => x.n === k)?.heads || {}); if (h.length) c = h.at(-1); } out[0].title = c ? `${c} (continued)` : ''; }
  return out;
}

const within = (r, ch, a, b = a) => ch >= r.ch && ch <= (r.toCh || r.ch) && (!r.from || ((ch > r.ch || b >= r.from) && (ch < (r.toCh || r.ch) || a <= (r.to || (r.toCh ? 999 : r.from)))));
// Notes, Matthew Henry's paragraphs, people, places and cross references that belong to a passage.
export async function notesFor(r) {
  const f = await quiet(lib(`notes/${r.book}`)); if (!f) return [];
  const out = [];
  for (let ch = r.ch; ch <= (r.toCh || r.ch); ch++) for (const [a, b, t] of f.c[ch] || []) if (within(r, ch, a || 1, a ? b : 1)) out.push({ ch, a, b, parts: noteParts(t) });
  return out.filter((n) => n.parts.length);
}
export async function henryFor(r) {
  const f = await quiet(lib(`henry/${r.book}`)); if (!f) return { outline: [], paras: [] };
  const outline = [], paras = [];
  for (let ch = r.ch; ch <= (r.toCh || r.ch); ch++) {
    for (const [t, a, b] of f.c[ch]?.o || []) if (within(r, ch, a, b)) outline.push({ ch, from: a, to: b, title: t.replace(/ +/g, ' ').trim() });
    for (const [a, b, t] of f.c[ch]?.p || []) if (within(r, ch, a, b)) paras.push({ ch, from: a, to: b, text: spell(t).replace(/([.!?;:]),(?=\s+[A-Z“])/g, '$1') });
  }
  return { outline, paras };
}
// Many names stand for a person in Genesis and for a nation, tribe or land later on ("Moab", "Judah", "Israel").
const LANDS = new Set('2103 914 2075 197 349 962 2100 1052 744 1882 2883 2012 2875 1328 1510 2485 1317 1769 1475'.split(' '));
const TRIBES = new Set('1751 1206 1928 463 1820 973 1262 2429 2741 645 3002 2149 337 1710 682'.split(' '));
const THEMSELVES = new Set('EXO 1,MAT 1,LUK 3,ACT 7,HEB 11,HEB 12,HEB 7,ROM 9,JHN 4,HOS 12,MAL 1,JOS 24,PSA 105,RUT 4'.split(','));
const IDOLS = new Set('573 341 579 931 969 1008 2084 2104'.split(' '));      // Baal, Ashtoreth, Dagon ...
const isPerson = (id, book, ch) => !IDOLS.has(id) && (LANDS.has(id) ? (book === 'GEN' && ch < 37) || (book === '1CH' && ch < 9) : !TRIBES.has(id) || book === 'GEN' || (book === '1CH' && ch < 9) || THEMSELVES.has(`${book} ${ch}`));
export async function peopleIn(r) {
  const f = await quiet(lib(`who/${r.book}`)); if (!f) return { people: [], places: [], at: new Map(), year: null };
  const n = new Map(), l = new Map(), at = new Map();
  for (const [key, ids] of Object.entries(f.p || {})) { const [ch, v] = key.split(':').map(Number); if (!within(r, ch, v)) continue; const here = ids.split(',').filter((id) => isPerson(id, r.book, ch)); if (here.length) at.set(key, here); for (const id of here) n.set(id, (n.get(id) || 0) + 1); }
  for (const [key, ids] of Object.entries(f.l || {})) { const [ch, v] = key.split(':').map(Number); if (within(r, ch, v)) for (const id of ids.split(',')) l.set(id, (l.get(id) || 0) + 1); }
  const sorted = (m) => [...m].sort((a, b) => b[1] - a[1]).map(([id, times]) => ({ id, times }));
  return { people: sorted(n), places: sorted(l), at, year: f.y?.[r.ch] ?? null };
}
// The closest related passages. `nt` prefers the New Testament, for Old Testament readings.
export async function crossRefs(r, max = 8, { nt = false } = {}) {
  const f = await quiet(lib(`refs/${r.book}`)); if (!f) return [];
  const score = new Map();
  for (const [key, list] of Object.entries(f)) {
    const [ch, v] = key.split(':').map(Number); if (!within(r, ch, v)) continue;
    list.split(';').forEach((entry, i) => {
      const [code, votes] = entry.split('~'), n = +votes || 0, t = parseCode(code); if (!t || (t.book === r.book && within(r, t.ch, t.from, t.to || t.from))) return;
      const isNT = BOOK_BY_ID[t.book].t === 'NT', other = isNT !== (BOOK_BY_ID[r.book].t === 'NT');
      const s = n + 1 / (i + 1.6) + (other ? .5 : 0) + (nt && isNT ? 2.2 : 0), old = score.get(code);
      if (old) { old.s = Math.max(old.s, s) + .7; old.n = Math.max(old.n, n); } else score.set(code, { code, r: t, s, n, from: { ch, v } });
    });
  }
  // thin links are left out; a passage with few strong ones shows fewer
  const best = [...score.values()].sort((a, b) => b.s - a.s), out = [];
  for (const x of best) {
    if (out.length >= max || (x.n < 3 && out.length > 1)) break;
    if (out.some((o) => o.r.book === x.r.book && o.r.ch === x.r.ch && (o.r.to || o.r.from) >= x.r.from - 1 && o.r.from <= (x.r.to || x.r.from) + 1)) continue;
    if (out.filter((o) => o.r.book === x.r.book).length > 2) continue;
    out.push(x);
  }
  return Promise.all(out.map(async (x) => ({ ref: x.r.label, r: x.r, for: x.from, text: await quiet(textOf(x.r), '') })));
}

// ---------- people and places ----------
const MEANING = /^(?:The|A|An|One of|Son of [A-Z]|Daughter of [A-Z]|King of|Queen of|Wife of|Brother of|Mother of|Sister of|Called|Used|In |On |At |Originally|Probably|Perhaps|His|Her|Is |It |This|Supposed|Apparently|Chief|Governor|Ruler|Captain|Prince|Priest|Prophet|High|Father of (?!peace|light|a |the |many|multitude|gift|my|his|help)|Father-in-law|Grand|First|Second|Third|Eldest|Jacob|David|Abraham|Heb|Gr|Lat|Written|Mentioned|Two|Three|Four|Several|Son\b.{0,4}$|Head|Name|Another|Same|See|\d|Rebekah|[“"'(=])/;
function splitMeaning(a) {
  const m = a.match(/^([^,.;()]{2,46}?)(?:!?[,.;]| \()/);
  if (!m || MEANING.test(a) || m[1].split(' ').length > 7 || /\b(?:was|were|is|succeeded|reigned|foregoing|same|name|son|apostle)\b|[A-Z]{3}/i.test(m[1]) && !/^(?:son|daughter) of (?:my |the )?[a-z]/i.test(m[1]) || /[A-Z]{3}/.test(m[1])) return { meaning: '', rest: a };
  let rest = a.slice(m[1].length).replace(/^!?[,.;]?\s*/, '');
  if (/^\(/.test(a.slice(m[1].length).trim())) rest = rest.replace(/^\([^)]*\)[,.;]?\s*/, '');
  // a second meaning after "or" or ";"
  rest = rest.replace(/^(?:or )?[a-z][^,.;]{2,40}[,.;] (?=(?:the|a|an|son|daughter|wife|king|one|[A-Z]))/, (x) => (/^(?:the|a|an|son|daughter|wife|king|one|king|priest|was|is) /.test(x) ? x : ''));
  return { meaning: low(m[1].trim()), rest };
}
const tidy = (s) => spell(String(s).replace(/\s*\((?:[^()]*\b(?:Heb|Gr|Lat|Egypt|Syr|Arab|Chald|marg|R\.V|A\.V|LXX|Assyr|Pers)\b\.?[^()]*)\)/g, '').replace(/\s*\(q\.v\.\)/g, '').replace(/\s+([,.;])/g, '$1').replace(/^[,.;\s]+/, ''));
export const nameOf = (id, people) => ROLES[id]?.[0] || String(people[id]?.n || '').replace(/\s*\(.*\)$/, '');

let profiles = null;
async function profileFor(id, people) {
  profiles ||= new Map((await quiet(lib('profiles'), [])).map((p) => [p.name, p]));
  const name = PROFILE_OF[id] ?? nameOf(id, people), p = profiles.get(name);
  if (!p) return null;
  if (!PROFILE_OF[id]) { const rival = Object.entries(people).some(([k, x]) => k !== id && x.k > people[id].k && x.n.replace(/\s*\(.*\)$/, '') === name); if (rival || people[id].k < 3) return null; }
  return p;
}
export function roleOf(id, people) {
  if (ROLES[id]) return ROLES[id][1];
  const p = people[id]; if (!p) return '';
  const kin = (x) => nameOf(String(x), people), a = p.a || '', kind = a.match(/\b(high priest|king of [A-Z][a-z]+|priest|prophetess|prophet|Levite|captain|governor|judge|scribe|false god|goddess|deity)\b/);
  if (kind && kind.index < 90) return cap(kind[1]).slice(0, 26);
  if (p.f) return `${p.g === 'f' ? 'Daughter' : 'Son'} of ${kin(p.f)}`;
  if (p.w?.length) return `${p.g === 'f' ? 'Wife' : 'Husband'} of ${kin(p.w[0])}`;
  if (p.c?.length) return `${p.g === 'f' ? 'Mother' : 'Father'} of ${kin(p.c[0])}`;
  return `Named in ${BOOK_BY_ID[p.r?.split(' ')[0]]?.name || 'the Bible'}`;
}
// { id, name, role, meaning, text, ref } for one person; text is one to three sentences.
export async function person(id, people, max = 260) {
  const p = people[id], name = nameOf(id, people), ref = p?.r ? labelFor(p.r) : '';
  const prof = await profileFor(id, people), { meaning, rest } = splitMeaning(p?.a || '');
  if (SAID[id]) return { id, name, role: roleOf(id, people), meaning, text: SAID[id], ref, profile: prof };
  let text = '';
  if (prof && !/^Women Named|Martha, Mary/.test(prof.name)) text = clip(sentences(spell(prof.text)).filter((s, i) => i > 3 || !/^(?:“|\. \. \.)/.test(s)).join(' '), max);
  else if (rest) { text = clip(tidy(rest), max); if (/^(?:the|a|an|son|daughter|wife|king|one|queen|priest)\b/.test(text)) text = `${name} was ${text}`; else if (/^(?:The|A|An|One|Son|Daughter|Wife|King|Queen|Priest)\b (?!name|Pharaoh)/.test(text) && !/^[^.,]{0,60}\b(?:was|is|were|had|has|did|reigned|came)\b/.test(text)) text = `${name} was ${low(text)}`; }
  if (!text) text = `${roleOf(id, people)}.${ref ? ` First named in ${ref}.` : ''}`;
  if (/^.{0,40}\bwas (?:was|is|were)\b/.test(text)) text = text.replace(/\bwas (was|is|were)\b/, '$1');
  return { id, name, role: roleOf(id, people), meaning, text: cap(text), ref, profile: prof };
}
const PLACE_KIND = { City: 'city', Region: 'region', Settlement: 'town' };
export async function place(id, places, max = 220) {
  const p = places[id]; if (!p) return null;
  const { meaning, rest } = splitMeaning(p.a || ''), text = placeText(p.n.replace(/\s*\(.*\)$/, '')) || clip(tidy(rest || ''), max);
  return { id, name: p.n.replace(/\s*\(.*\)$/, ''), kind: PLACE_KIND[p.t] || '', meaning, text: text ? cap(text) : '', at: p.at };
}
// Finds people named in free text: "the life of David", "who was Ruth's husband".
let index = null;
export async function peopleNamed(text) {
  const people = await quiet(lib('people'), {});
  if (!index) {
    index = new Map();
    const add = (name, id) => { const k = name.toLowerCase(); const old = index.get(k); if (!old || (people[id]?.k || 0) > (people[old]?.k || 0)) index.set(k, id); };
    for (const [id, p] of Object.entries(people)) if (p.n.length > 2) add(p.n.replace(/\s*\(.*\)$/, ''), id);
    for (const [id, [n]] of Object.entries(ROLES)) index.set(n.toLowerCase().replace(/^the /, ''), index.has(n.toLowerCase()) && (people[index.get(n.toLowerCase())]?.k || 0) > (people[id]?.k || 0) ? index.get(n.toLowerCase()) : id);
    for (const [n, id] of Object.entries({ jesus: '905', christ: '905', messiah: '905', israel: '682', saul: '2478', 'saul of tarsus': '2479', timothy: '2863', simon: '2745', 'simon peter': '2745', cephas: '2745', abram: '58', sarai: '2473', elizabeth: '1152', zechariah: '3016', melchizedek: '1991', 'virgin mary': '1938', 'mother mary': '1938', 'mary magdalene': '1943', 'mary of bethany': '1939', 'joseph of arimathea': '1716', 'john mark': '1679', mark: '1679', 'king herod': '1504', herod: '1504', devil: '2476', lucifer: '2476', 'holy ghost': '7400', pharaoh: '2331', xerxes: '117', hadassah: '1343', belteshazzar: '975', noah: '2210', philip: '2347', 'pontius pilate': '2365', festus: '2367', tabitha: '2810', immanuel: '905', emmanuel: '905', gideon: '1314', eve: '1231', lydia: '' })) { if (id) index.set(n, id); else index.delete(n); }
    for (const n of ['the', 'on', 'so', 'ram', 'dan', 'gad', 'ham', 'hope', 'love', 'grace', 'peace', 'will', 'may', 'job', 'mark', 'ai', 'og', 'er', 'nun', 'ner', 'joy', 'faith', 'moab', 'canaan', 'midian', 'israel', 'judah', 'ephraim', 'god', 'acts', 'rose', 'dove', 'baal', 'sheba', 'salt', 'ark', 'ate', 'sin', 'moon', 'power', 'purpose', 'patience', 'prayer']) if (!['job', 'mark', 'judah', 'god'].includes(n)) index.delete(n);
  }
  const words = String(text).toLowerCase().replace(/['’]s\b/g, '').match(/[a-z-]+/g) || [], out = [];
  for (let i = 0; i < words.length; i++) for (let n = 3; n > 0; n--) {
    const id = index.get(words.slice(i, i + n).join(' '));
    if (!id) continue;
    if (n === 1 && ['job', 'mark', 'god'].includes(words[i]) && !new RegExp(`(?:^|[^.] )${cap(words[i])}\\b`).test(text)) continue;
    out.push(id); i += n - 1; break;
  }
  return { ids: uniq(out), people };
}

// ---------- dates ----------
export const yearLabel = (y) => (y == null ? '' : y > 0 ? `AD ${y}` : `${1 - y} BC`);
let happenings = null;
export async function eventsAll() { return (happenings ||= await quiet(lib('events'), [])).map((e, i) => ({ ...e, i, ref: parseCode(e.r) })); }
export async function yearAt(book, ch, from = 0, to = 0) {
  const hit = (await eventsAll()).find((e) => e.ref?.book === book && e.ref.ch === ch && (!from || !e.ref.from || (e.ref.from <= (to || from) && (e.ref.to || e.ref.from) >= from)));
  if (hit) return hit.y;
  const f = await quiet(lib(`who/${book}`)); return f?.y?.[ch] ?? null;
}

// ---------- themes ----------
// The themes a text speaks about, strongest first.
export function themesIn(text, r = null) {
  const out = [];
  for (const t of THEMES) {
    let s = 0;
    if (r?.book) for (const c of t.verses) { const v = parseCode(c); if (v.book === r.book && within(r, v.ch, v.from, v.to || v.from)) s += 6; }
    const hits = (String(text).match(new RegExp(t.match.source, 'gi')) || []).length;
    s += Math.min(8, hits * 1.5);
    if (s > 0) out.push({ t, s, hits });
  }
  return out.sort((a, b) => b.s - a.s);
}
// How often readers reach for a verse: the votes behind its cross references tell. John 3:16 has 644, Ruth 1:1 has 4.
export async function fameIn(book) { const refs = await quiet(lib(`refs/${book}`), {}) || {}; return (v) => [...String(refs[`${v.ch}:${v.n}`] || '').matchAll(/~(\d)/g)].reduce((n, m) => n + (+m[1]) ** 2, 0); }
// The theme that fits a passage. Common words such as "god" or "lord" never decide, so weak matches fall back to faith.
export function themeFor(text, r) { const l = themesIn(text, r); return l.length && l[0].s >= 1.5 ? l[0].t : THEMES[0]; }
export { findRefs, labelOf, parseCode, parseRef, BOOKS, BOOK_BY_ID, THEMES };

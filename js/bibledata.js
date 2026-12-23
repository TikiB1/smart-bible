// The Bible text. Nine whole translations, the 1611 Apocrypha, Enoch and the other ancient writings ship inside the
// app, so reading works without a connection. Three more translations are read from bible-api.com and then kept.
import { ALL_BOOKS, BOOK_BY_ID, CANON, PSALM151_BRENTON, TRANSLATIONS } from './books.js';
import { S } from './state.js';

export const bookLabel = (id, ch) => (id === 'PSA' && ch ? 'Psalm' : BOOK_BY_ID[id]?.name || id);
export const chaptersOf = (id, order = S.prefs.order) => order === 'catholic' && id === 'EST' ? 16 : order === 'catholic' && id === 'DAN' ? 14 : BOOK_BY_ID[id]?.ch || 1;
export function refLabel(book, ch, a, b) {
  return `${bookLabel(book, ch)} ${ch}${a ? `:${a}${b && b !== a ? `–${b}` : ''}` : ''}`;
}

const TEXTS = 4;                     // raise this when the texts in public/data change, so no browser keeps an older copy
const files = new Map();
export function file(path) {
  if (!files.has(path)) files.set(path, fetch(`data/${path}?v=${TEXTS}`, { cache: 'force-cache' }).then(r => { if (!r.ok) throw new Error('missing'); return r.json(); }).catch(e => { files.delete(path); throw e; }));
  return files.get(path);
}

const KJVA = { tobit: 'TOB', judith: 'JDT', 'esther-add': 'ESG', wisdom: 'WIS', sirach: 'SIR', baruch: 'BAR', azariah: 'S3Y', susanna: 'SUS', bel: 'BEL', '1macc': '1MA', '2macc': '2MA', '1esdras': '1ES', '2esdras': '2ES', manasseh: 'MAN' };
const KJVA_BOOK = { TOB: 'TOB', JDT: 'JDT', WIS: 'WIS', SIR: 'SIR', BAR: 'BAR', '1MA': '1MA', '2MA': '2MA' };

const NOTES = {
  DAN3: { after: 23, text: 'Greek and Catholic Bibles add the Prayer of Azariah and the Song of the Three Young Men here (68 verses). The 1611 King James prints them in the Apocrypha.', canon: 'azariah' },
  EST10: { after: 3, text: 'Greek and Catholic Bibles continue Esther with more verses and six more chapters (the Additions to Esther). The 1611 King James prints them in the Apocrypha.', canon: 'esther-add' },
  DAN12: { after: 13, text: 'Greek and Catholic Bibles continue Daniel with Susanna (chapter 13) and Bel and the Dragon (chapter 14). The 1611 King James prints them in the Apocrypha.', canon: 'susanna' },
};

const HERE = 'Included in the app';
const inOrder = (book, catholic) => (catholic && book === 'EST' ? 16 : catholic && book === 'DAN' ? 14 : BOOK_BY_ID[book].ch);

// A Bible chapter in one of the translations. In the Catholic order Esther and Daniel are longer: the Douay-Rheims
// has those chapters itself, the King James takes them from the 1611 Apocrypha.
export async function getChapter({ tr = 'kjv', book, ch, order = '' }) {
  const b = BOOK_BY_ID[book], t = TRANSLATIONS.find((x) => x.id === tr);
  if (!b) throw new Error('Unknown book');
  if (!t) throw new Error('Unknown translation');
  const catholic = order === 'catholic';
  const meta = { book, name: b.name, tr, ch, chapters: inOrder(book, catholic) };
  if (b.t === 'AP' && tr !== 'dra') {
    if (tr === 'kjv' && KJVA_BOOK[book]) { const f = await file(`apocrypha/${KJVA_BOOK[book]}.json`); const c = f.chapters[ch - 1]; if (c) return { ...meta, title: c.title, v: c.v, source: '1611 Apocrypha, included in the app' }; }
    if (tr === 'web') { const c = (await file(`web/${book}.json`)).chapters.find((x) => x.n === ch); if (c) return { ...meta, v: c.v, source: HERE }; }
    throw new Error(`${b.name} is in the King James (1611 Apocrypha), the World English Bible and the Douay-Rheims. Please choose one of those.`);
  }
  if (tr === 'kjv' && catholic && book === 'EST' && ch >= 10) {
    const add = (await file('apocrypha/ESG.json')).chapters.find((c) => c.n === ch);
    if (ch > 10) return { ...meta, v: add.v, title: 'From the Greek additions to Esther (KJV 1611 Apocrypha)', addition: { from: 1 }, source: '1611 Apocrypha, included in the app' };
    const k = (await file('kjv/EST.json')).chapters.find((c) => c.n === 10);
    return { ...meta, v: [...k.v, ...add.v], title: 'Verses 4–13 are from the Greek additions (KJV 1611 Apocrypha)', addition: { from: 4 }, source: 'with the 1611 Apocrypha, included in the app' };
  }
  if (tr === 'kjv' && catholic && book === 'DAN' && ch >= 13) {
    const f = await file(`apocrypha/${ch === 13 ? 'SUS' : 'BEL'}.json`);
    return { ...meta, v: f.chapters[0].v, title: ch === 13 ? 'The History of Susanna (KJV 1611 Apocrypha)' : 'Bel and the Dragon (KJV 1611 Apocrypha)', addition: { from: 1 }, source: '1611 Apocrypha, included in the app' };
  }
  const note = tr === 'dra' ? null : book === 'DAN' && ch === 3 ? NOTES.DAN3 : !catholic && book === 'EST' && ch === 10 ? NOTES.EST10 : !catholic && book === 'DAN' && ch === 12 ? NOTES.DAN12 : null;
  if (t.online) return { ...meta, v: await fromInternet(tr, book, ch), notes: note ? [note] : undefined, source: 'bible-api.com' };
  const c = (await file(`${tr}/${book}.json`)).chapters.find((x) => x.n === ch);
  if (!c) throw new Error('That chapter is not in this translation.');
  return { ...meta, title: c.title, heads: c.heads, v: c.v, notes: note ? [note] : undefined, source: HERE };
}

// Chapters of the online translations are kept in the browser's own cache after the first reading.
async function fromInternet(tr, book, ch) {
  const url = `https://bible-api.com/data/${tr}/${book}/${ch}`;
  const shelf = globalThis.caches ? await caches.open('bible-online').catch(() => null) : null;
  let res = await shelf?.match(url).catch(() => null);
  if (!res) {
    try { res = await fetch(url, { signal: AbortSignal.timeout?.(20000) }); }
    catch { throw new Error('This translation is read from the internet, and there is no connection right now. The nine others are inside the app.'); }
    if (res.status === 429) throw new Error('The online Bible is busy. Please try again in half a minute.');
    if (!res.ok) throw new Error('That chapter is not available in this translation yet.');
    shelf?.put(url, res.clone()).catch(() => {});
  }
  const v = ((await res.json()).verses || []).map((x) => [x.verse, String(x.text).replace(/\s+/g, ' ').trim()]);
  if (!v.length) throw new Error('That chapter is not available in this translation yet.');
  return v;
}

// A chapter from the Apocrypha, Enoch or another ancient writing.
export async function getCanonChapter({ id, tr = '', ch = 1 }) {
  const entry = CANON.find((c) => c.id === id);
  if (!entry) throw new Error('Unknown book');
  const t = entry.tr.find((x) => x.id === tr) || entry.tr[0];
  if (!t) throw new Error(entry.none);
  const { src } = t, base = { id, title: entry.title, tr: t.id, label: t.label, license: 'Public Domain', ch, chapters: t.chapters, source: HERE };
  const past = () => { throw new Error(`${entry.title} has ${t.chapters} chapter${t.chapters === 1 ? '' : 's'}.`); };
  if (ch < 1 || ch > t.chapters) past();
  if (src.type === 'psalm151') return { ...base, chapter: { n: 1, v: PSALM151_BRENTON.map((x, i) => [i, x]) } };
  if (src.type === 'enoch') { const c = (await file('enoch/1EN.json')).chapters.find((x) => x.n === ch); return c?.v.length ? { ...base, chapter: c } : past(); }
  if (src.type === 'bible') {
    const real = (src.ch || 1) + ch - 1, c = (await file(`${src.tr}/${src.book}.json`)).chapters.find((x) => x.n === real);
    if (!c) past();
    const v = src.v && ch === 1 ? c.v.filter(([n]) => n >= src.v[0] && n <= src.v[1]) : c.v;
    return { ...base, chapter: { n: ch, title: src.ch ? `${BOOK_BY_ID[src.book]?.name || 'Daniel'} ${real}` : undefined, v } };
  }
  const f = await file(src.type === 'kjva' ? `apocrypha/${src.file}.json` : `ancient/${id}.json`);
  const c = f.chapters[ch - 1];
  if (!c) past();
  // Part numbers follow the 1611 book (Esther 10–16), titles name the parts of the longer writings.
  const chapter = c.n !== ch ? { ...c, n: ch, title: c.title || `${f.name.split(' (')[0]} ${c.n}` } : c;
  return { ...base, chapters: f.chapters.length, chapter, intro: ch === 1 ? f.intro : undefined, toc: f.chapters.some((x) => x.title) ? f.chapters.map((x, i) => x.title || `Chapter ${i + 1}`) : undefined };
}

const DAILY = ['PRO 3:5-6', 'JHN 3:16', 'PHP 4:13', 'JER 29:11', 'ISA 40:31', 'PSA 23:1', 'ROM 8:28', 'JOS 1:9', 'PSA 46:1', 'MAT 11:28', 'JHN 1:9', 'MAT 5:16',
  'PSA 27:1', '2CO 5:17', 'GAL 2:20', 'HEB 11:1', 'ROM 12:2', 'PHP 4:6-7', 'ISA 41:10', 'PSA 119:105', 'JHN 8:12', 'LAM 3:22-23', 'MIC 6:8', 'EPH 2:8-9',
  '1JN 1:7', 'PSA 37:4', 'PRO 16:3', 'ISA 60:1', 'MAT 6:33', 'JAS 1:5', 'ROM 15:13', '2TI 1:7', 'PSA 91:1-2', 'NAM 1:7', 'COL 3:23', '1PE 5:7', 'ZEP 3:17'];

export async function localDailyVerse(date = new Date()) {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 864e5);
  const ref = DAILY[day % DAILY.length];
  const [book, cv] = ref.split(' ');
  const [c, vs] = cv.split(':');
  const [a, b] = vs.split('-').map(Number);
  const f = await file(`kjv/${book}.json`);
  const chap = f.chapters.find(x => x.n === +c);
  const verses = chap.v.filter(([n]) => n >= a && n <= (b || a));
  return { ref, book, ch: +c, from: a, to: b || a, label: `${BOOK_BY_ID[book].name === 'Psalms' ? 'Psalm' : BOOK_BY_ID[book].name} ${c}:${vs}`, text: verses.map(x => x[1]).join(' '), tr: 'KJV' };
}

// Text of a passage (for sharing, AI study and Live Church). Returns [[n, text], ...].
export async function passage(r, tr = 'kjv') {
  if (r.canon) {
    const c = await getCanonChapter({ id: r.canon, ch: r.ch || 1 });
    const v = c.chapter.v;
    return r.from ? v.filter(([n]) => n >= r.from && n <= (r.to || r.from)) : v;
  }
  const c = await getChapter({ tr, book: r.book, ch: r.ch || 1, order: S.prefs.order });
  return r.from ? c.v.filter(([n]) => n >= r.from && n <= (r.to || r.from)) : c.v;
}

export const KJVA_FILES = KJVA;
export const EVERY_BOOK = ALL_BOOKS;

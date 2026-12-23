// Finds verses by their words, in the texts that ship inside the app (King James Version, 1611 Apocrypha, 1 Enoch),
// so it works without internet. It forgives old and modern forms: "loves" finds "loveth", "love your neighbor" finds
// "love thy neighbour", "bethel" finds "Beth-el",
// "Judea" finds "Judaea", and "Noah" or "Holy Spirit" also finds the King James words "Noe" and "Holy Ghost". Words in "quotation marks" must stand side by side, exactly as typed.
import { BOOKS, CANON } from './books.js';

const plain = (s) => s.toLowerCase().replace(/[’‘`]/g, "'").replace(/æ|ae/g, 'e').replace(/[-–]/g, '')
  .replace(/\b([a-z]{2,})our(s|ed|ing|able|eth|est|er|ers|less|ite)?\b/g, '$1or$2').replace(/\bshew/g, 'show');
const WORD = /[\p{L}\p{M}'’‘]+(?:[-–][\p{L}\p{M}'’‘]+)*/gu;
const wordsOf = (s) => (s.match(WORD) || []).map(w => plain(w).replace(/^'+|'+$/g, '')).filter(Boolean);

const OLD = { you: ['thee', 'thou', 'ye'], your: ['thy', 'thine'], yours: ['thine'], has: ['hath'], have: ['hast'], had: ['hadst'], does: ['doth', 'doeth'], did: ['didst'], says: ['saith'],
  goes: ['goeth'], are: ['art'], was: ['wast'], were: ['wert', 'wast'], will: ['wilt'], shall: ['shalt'], can: ['canst'], spoke: ['spake'], yes: ['yea', 'verily'], truly: ['verily'], before: ['ere'],
  spirit: ['ghost'], noah: ['noe'], elijah: ['elias'], elisha: ['eliseus'], isaiah: ['esaias'], jeremiah: ['jeremias', 'jeremy'], hosea: ['osee'], jonah: ['jonas', 'jona'], judah: ['juda'], zion: ['sion'],
  messiah: ['messias'], hagar: ['agar'], rahab: ['rachab'], korah: ['core'], canaan: ['chanaan'], midian: ['madian'], sodom: ['sodoma'], joppe: ['joppa'], joppa: ['joppe'] };

function stem(w) {
  w = w.replace(/'s$/, '');
  if (w.length < 4) return w;
  const cut = w.match(/(eth|est|ing|ed|es|s)$/)?.[1];
  if (cut) {
    const end = cut === 'es' && w.endsWith('ees') ? 1 : cut.length;
    if (w.length - end >= 3) w = w.slice(0, -end);
  }
  return w.length > 3 && /[^e]e$/.test(w) ? w.slice(0, -1) : w;
}

// Returns a function that looks at one verse: null, or the places to highlight and whether the words stand side by side.
export function finder(query, { exact = false } = {}) {
  const phrases = [];
  const rest = String(query).replace(/["“”]([^"“”]+)["“”]/g, (_, p) => { const w = wordsOf(p); if (w.length) phrases.push(w); return ' '; });
  const words = [...new Set(wordsOf(rest))], inARow = wordsOf(rest);
  if (!phrases.length && !words.length) return null;
  const stems = new Map(words.map(w => [w, stem(w)]));
  const same = (t, w) => t === w || t.replace(/'s$/, '') === w || (!exact && ((w.length > 3 && t.startsWith(w)) || stem(t) === (stems.get(w) ?? stem(w)) || !!OLD[w]?.includes(t)));
  const clues = [...phrases.flat().map(w => [w]), ...words.map(w => (exact ? [w] : [stems.get(w), ...(OLD[w] || [])]))];
  const run = (tokens, list, eq) => { const at = []; for (let i = 0; i + list.length <= tokens.length; i++) if (list.every((w, k) => eq(tokens[i + k].w, w))) at.push(i); return at; };
  return (text, ready = plain(text)) => {
    for (const any of clues) if (!any.some(c => ready.includes(c))) return null;
    const tokens = [...text.matchAll(WORD)].map(m => ({ w: plain(m[0]).replace(/^'+|'+$/g, ''), a: m.index, b: m.index + m[0].length }));
    const hit = new Set();
    for (const p of phrases) {
      const at = run(tokens, p, (t, w) => t === w);
      if (!at.length) return null;
      for (const i of at) p.forEach((_, k) => hit.add(i + k));
    }
    const row = inARow.length > 1 ? run(tokens, inARow, same) : [];
    for (const i of row) inARow.forEach((_, k) => hit.add(i + k));      // side by side: mark only those words, not every "thy" in the verse
    if (!row.length) for (const w of words) {
      let any = false;
      tokens.forEach((t, i) => { if (same(t.w, w)) { any = true; hit.add(i); } });
      if (!any) return null;
    }
    return { marks: [...hit].sort((x, y) => x - y).map(i => [tokens[i].a, tokens[i].b]), together: inARow.length < 2 || row.length > 0 };
  };
}

// The parts of the library that can be searched. Each part names its file, its title and how to open a verse in it.
const APOCRYPHA = CANON.filter(c => c.tr?.[0]?.id === 'kjva' && c.tr[0].src?.file);
const bible = (list) => list.map(b => ({ id: b.id, name: b.name, file: `kjv/${b.id}.json`, href: (n) => `#/bible/${b.id}/${n}` }));
export const SCOPES = {
  bible: { name: 'Whole Bible', parts: () => bible(BOOKS) },
  ot: { name: 'Old Testament', parts: () => bible(BOOKS.filter(b => b.t === 'OT')) },
  nt: { name: 'New Testament', parts: () => bible(BOOKS.filter(b => b.t === 'NT')) },
  ap: { name: 'Apocrypha (1611)', parts: () => APOCRYPHA.map(c => ({ id: c.id, name: c.title, file: `apocrypha/${c.tr[0].src.file}.json`, href: (n, i) => `#/canon/${c.id}/${i + 1}?tr=kjva`, sep: '&' })) },
  en: { name: 'Book of Enoch', parts: () => [{ id: 'enoch', name: '1 Enoch', file: 'enoch/1EN.json', href: (n) => `#/canon/enoch/${n}?tr=charles`, sep: '&' }] },
  more: { name: 'Apocrypha and Enoch', parts: () => [...SCOPES.ap.parts(), ...SCOPES.en.parts()], hidden: true },
};
export const scopeParts = (scope) => SCOPES[scope]?.parts() || bible(BOOKS.filter(b => b.id === scope));
export const scopeName = (scope) => SCOPES[scope]?.name || BOOKS.find(b => b.id === scope)?.name || SCOPES.bible.name;

const ready = new Map();     // file -> its verses, prepared for searching
async function verses(part, load) {
  if (!ready.has(part.file)) {
    const book = await load(part.file);
    ready.set(part.file, book.chapters.flatMap((c, i) => c.v.map(([n, text]) => ({ part, c: c.n, i, n, text, ready: plain(text) }))));
  }
  return ready.get(part.file);
}

// Every matching verse in Bible order; verses with the words side by side come first.
export async function searchBible(query, { scope = 'bible', exact = false, load }) {
  const find = finder(query, { exact });
  if (!find) return [];
  const books = await Promise.all(scopeParts(scope).map(p => verses(p, load)));
  const near = [], far = [];
  for (const list of books) for (const v of list) {
    const m = find(v.text, v.ready);
    if (m) (m.together ? near : far).push({ ...v, marks: m.marks, together: m.together, label: `${v.part.id === 'PSA' ? 'Psalm' : v.part.name} ${v.c}:${v.n}`, href: `${v.part.href(v.c, v.i)}${v.part.sep || '?'}v=${v.n}` });
  }
  return [...near, ...far];
}

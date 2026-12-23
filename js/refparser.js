// Finds Bible references in typed or spoken text: "John 3:16", "turn to John chapter 3 verse 16",
// "open your Bibles to Psalm twenty three", "first Corinthians thirteen", "the book of Enoch chapter one".
import { ALL_BOOKS, BOOK_BY_ID, CANON } from './books.js';
import { VERSES } from './versecounts.js';

const UNITS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const UNIT_ORD = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9 };
const TENS = { twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
const ORD = { first: 1, '1st': 1, second: 2, '2nd': 2, third: 3, '3rd': 3, fourth: 4, '4th': 4 };
const ORD_NUM = { fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, eleventh: 11, twelfth: 12, thirteenth: 13, fourteenth: 14, fifteenth: 15, sixteenth: 16, seventeenth: 17, eighteenth: 18, nineteenth: 19, twentieth: 20, thirtieth: 30 };

// Books with a single chapter, where people give only the verse.
const ONE_CHAPTER = /\b(obadiah|philemon|2 john|3 john|jude|susanna|bel and the dragon|prayer of azariah|prayer of manasseh|psalm 151),? (?:verse|verses|vs|v) (\d{1,3})\b/g;

// Books whose names start with a number in the Bible ("1 John") so a spoken "first John" can be recognised.
const NUMBERED = new Set(['samuel', 'kings', 'chronicles', 'corinthians', 'thessalonians', 'timothy', 'peter', 'john', 'maccabees', 'esdras', 'enoch', 'clement']);

// Turn runs of number words into digits: "one hundred and nineteen" -> "119", "twenty three" -> "23".
export function wordsToDigits(text) {
  const toks = text.split(/\s+/);
  const out = [];
  let i = 0;
  while (i < toks.length) {
    const w = toks[i];
    if (w in ORD_NUM) { out.push(String(ORD_NUM[w])); i++; continue; }
    if (!(w in UNITS) && !(w in TENS) && w !== 'hundred') { out.push(w); i++; continue; }
    let value = 0, last = null, j = i;
    while (j < toks.length) {
      const t = toks[j];
      if (t in TENS) {
        if (last === 'tens' || last === 'unit' || last === 'teen') break;
        value += TENS[t]; last = 'tens'; j++;
      } else if (t in UNITS) {
        const u = UNITS[t];
        if (last === 'unit' || last === 'teen' || (last === 'tens' && u >= 10)) break;
        value += u; last = u >= 10 ? 'teen' : 'unit'; j++;
      } else if (last === 'tens' && t in UNIT_ORD) {      // "twenty third"
        value += UNIT_ORD[t]; last = 'unit'; j++; break;
      } else if (t === 'hundred') {
        if (last === 'hundred' || value >= 100) break;
        value = (value || 1) * 100; last = 'hundred'; j++;
      } else if (t === 'and' && last === 'hundred' && j + 1 < toks.length && (toks[j + 1] in UNITS || toks[j + 1] in TENS)) {
        j++;
      } else break;
    }
    if (j === i) { out.push(w); i++; continue; }
    out.push(String(value));
    i = j;
  }
  return out.join(' ');
}

export function normalize(text) {
  let s = ' ' + String(text || '').toLowerCase()
    .replace(/[’‘]/g, "'").replace(/[–—]/g, '-').replace(/([a-z])-(?=[a-z])/g, '$1 ')
    .replace(/(\d)\s*:\s*(\d)/g, '$1:$2')
    .replace(/[^a-z0-9:'\- ]+/g, ' ')
    .replace(/\s+/g, ' ') + ' ';
  s = wordsToDigits(s.trim()).replace(/\b1 (?:oh|o) (\d)\b/g, '10$1');      // "one oh three" is 103
  // "first John" -> "1 john", but only before a numbered book name
  s = s.replace(/\b(first|1st|second|2nd|third|3rd|fourth|4th|ii|iii)\s+(?=(samuel|kings|chronicles|corinthians|thessalonians|timothy|peter|john|maccabees|esdras|enoch|clement)\b)/g,
    (m, w) => `${ORD[w] || { ii: 2, iii: 3 }[w] || w} `);
  // "the 23rd psalm" / "the twenty third psalm"
  s = s.replace(/\b(?:the )?(\d{1,3})(?:st|nd|rd|th)? psalm\b/g, 'psalm $1');
  // "Psalm one nineteen" is Psalm 119, and "Psalm one oh three" is 103 (Psalm 1 itself has only six verses)
  s = s.replace(/\b(psalms?(?: chapter| number)?) 1 ([1-4]\d|50)\b/g, '$1 1$2');
  // Windows writes "some 100 verse 1" for "Psalm one hundred, verse one"
  s = s.replace(/\bsome (\d{1,3}) (?=(?:verse|verses|vs|ver) \d)/g, 'psalm $1 ');
  // books with one chapter: "Jude verse five"
  s = s.replace(ONE_CHAPTER, '$1 1:$2');
  // What speech recognition often writes for "chapter two, verse one": "chapter to verse 1", "chapter 2 versus 1", "chapter 2 1st 1"
  s = s.replace(/\bchapter (to|for) (?=vers)/g, (m, w) => `chapter ${w === 'to' ? 2 : 4} `)
    .replace(/\b(chapter \d{1,3}) (?:in |and |starting (?:at|with|from) |beginning (?:at|with|from) )?(?:ver|vers|versus|burst|adverse|first|1st|dress|dresses) (?=\d)/g, '$1 verse ');
  return ' ' + s.replace(/\s+/g, ' ').trim() + ' ';
}

// name pattern -> { book } or { canon }
const PATTERNS = [];
function add(pat, target) { PATTERNS.push([pat.toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ').trim(), target]); }
for (const b of ALL_BOOKS) {
  add(b.name, { book: b.id });
  for (const a of b.aliases) if (a.length > 2 || /\d/.test(a)) add(a, { book: b.id });
  const m = b.name.match(/^(\d) (.+)$/);
  if (m && NUMBERED.has(m[2].toLowerCase())) add(`${m[1]}${m[2]}`, { book: b.id });
}
[
  ['psalm', 'PSA'], ['psalms', 'PSA'], ['the psalms', 'PSA'], ['song of songs', 'SNG'], ['songs of solomon', 'SNG'], ['the song of solomon', 'SNG'],
  ['revelation', 'REV'], ['revelations', 'REV'], ['the revelation', 'REV'], ['the book of revelation', 'REV'], ['acts of the apostles', 'ACT'], ['the acts', 'ACT'],
  ['gospel of matthew', 'MAT'], ['gospel of mark', 'MRK'], ['gospel of luke', 'LUK'], ['gospel of john', 'JHN'], ['saint john', 'JHN'], ['saint matthew', 'MAT'],
  ['ecclesiastes', 'ECC'], ['lamentation', 'LAM'], ['philippians', 'PHP'], ['phillipians', 'PHP'], ['philemon', 'PHM'], ['hebrew', 'HEB'],
].forEach(([p, id]) => add(p, { book: id }));
const CANON_NAMES = {
  enoch: ['enoch', 'book of enoch', '1 enoch', 'the book of enoch', 'ethiopian enoch'], '2enoch': ['2 enoch', 'secrets of enoch', 'slavonic enoch'],
  jubilees: ['jubilees', 'book of jubilees'], jasher: ['jasher', 'book of jasher', 'jashar'], tobit: ['tobit', 'tobias'], judith: ['judith'],
  wisdom: ['wisdom of solomon', 'book of wisdom', 'wisdom'], sirach: ['sirach', 'ecclesiasticus', 'ben sira', 'wisdom of sirach'], baruch: ['baruch'],
  '1macc': ['1 maccabees', '1maccabees', '1 macc'], '2macc': ['2 maccabees', '2maccabees', '2 macc'], '3macc': ['3 maccabees', '3maccabees', '3 macc'], '4macc': ['4 maccabees', '4maccabees', '4 macc'], '1esdras': ['1 esdras'], '2esdras': ['2 esdras'],
  manasseh: ['prayer of manasseh', 'prayer of manasses', 'manasseh'], susanna: ['susanna', 'history of susanna'], bel: ['bel and the dragon'],
  azariah: ['prayer of azariah', 'song of the three', 'song of the three children'], 'esther-add': ['additions to esther', 'rest of esther'],
  psalm151: ['psalm 151'], didache: ['didache'], barnabas: ['epistle of barnabas', 'barnabas'], hermas: ['shepherd of hermas', 'hermas'], '1clement': ['1 clement', 'first clement'],
  gpeter: ['gospel of peter'], nicodemus: ['gospel of nicodemus', 'acts of pilate'], protev: ['protevangelium of james', 'protoevangelium of james', 'infancy gospel of james'], infancy: ['infancy gospel of thomas', 'infancy gospel'], aristeas: ['letter of aristeas'], ahikar: ['story of ahikar', 'ahikar'],
  'pss-sol': ['psalms of solomon', 'psalm of solomon'], 'odes-sol': ['odes of solomon', 'ode of solomon'], adameve: ['book of adam and eve', 'first book of adam and eve'], twelve: ['testaments of the twelve patriarchs'],
};
for (const [id, names] of Object.entries(CANON_NAMES)) if (CANON.some(c => c.id === id)) for (const n of names) add(n, { canon: id });
PATTERNS.sort((a, b) => b[0].length - a[0].length);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const NAME_RE = PATTERNS.map(p => esc(p[0])).join('|');
const LOOKUP = new Map(PATTERNS.map(p => [p[0], p[1]]));
const REF_RE = new RegExp(`(?:^|\\s)(?:the book of |the gospel of |book of )?(${NAME_RE})\\s+(?:chapter |chapters |number )?(\\d{1,4})(?:(?::|\\s+(?:in |and |starting (?:at|with|from) |beginning (?:at|with|from) )?(?:verse|verses|versus|vs|v|ver)\\s+|\\s+(?=\\d))(\\d{1,3})(?:\\s*(?:-|to|through|thru|until|and)\\s*(?:verse\\s+)?(\\d{1,3}))?)?(?=\\s|$)`, 'g');
const TRIGGER_RE = /\b(turn|turning|open|opening|go|look|looking|read|reading|find|flip|join me|let's|lets|our text|our scripture|scripture reading|the text|text is|found in|recorded in|written in|it says in|says in|in the book of)\b/;

function canonTitle(id) { return CANON.find(c => c.id === id)?.title.replace(/\s*\(.*\)$/, '') || id; }

export function labelOf(r) {
  const name = r.canon ? canonTitle(r.canon) : r.book === 'PSA' ? 'Psalm' : (BOOK_BY_ID[r.book]?.name || r.book);
  const one = r.canon && ['azariah', 'susanna', 'bel', 'manasseh', 'psalm151'].includes(r.canon);
  const chap = one && r.ch === 1 ? '' : ` ${r.ch}`;
  if (!r.from) return `${name}${chap}`;
  return `${name}${chap}${chap ? ':' : ' '}${r.from}${r.to && r.to !== r.from ? '–' + r.to : ''}`;
}

const chaptersIn = (t) => (t.book ? (t.book === 'EST' ? 16 : t.book === 'DAN' ? 14 : BOOK_BY_ID[t.book].ch) : CANON.find((c) => c.id === t.canon)?.tr?.[0]?.chapters || 200);
// Phones often write "Romans 828" or "Jeremiah 2911" for a chapter and a verse said without a pause.
function runTogether(t, n) {
  const s = String(n);
  if (n <= chaptersIn(t) || s.length < 2) return null;
  for (const cut of s.length === 4 ? [2] : [1, 2]) {
    const ch = +s.slice(0, cut), v = +s.slice(cut);
    if (v && s[cut] !== '0' && ch <= chaptersIn(t) && v <= (VERSES[t.book]?.[ch - 1] || 176)) return [ch, v];
  }
  return null;
}

function valid(t, ch, from, to) {
  if (t.book) {
    const b = BOOK_BY_ID[t.book];
    const max = t.book === 'EST' ? 16 : t.book === 'DAN' ? 14 : b.ch;
    if (ch < 1 || ch > max) return false;
  } else {
    const c = CANON.find(x => x.id === t.canon);
    const n = c?.tr?.[0]?.chapters;
    if (n && (ch < 1 || ch > n)) return false;
  }
  if (from && (from < 1 || from > 180)) return false;
  if (to && to < from) return false;
  return true;
}

// All references in a piece of text, in order. Each has {book|canon, ch, from, to, label, index, strong}.
export function findRefs(text) {
  const s = normalize(text);
  const out = [];
  REF_RE.lastIndex = 0;
  let m;
  while ((m = REF_RE.exec(s))) {
    const target = LOOKUP.get(m[1]);
    if (!target) continue;
    let ch = +m[2], from = m[3] ? +m[3] : 0, to = m[4] ? +m[4] : 0;
    // one-chapter books: "Jude 5" means verse 5
    if (target.book && BOOK_BY_ID[target.book].ch === 1 && !from && ch > 1) { from = ch; ch = 1; }
    if (target.canon && ['azariah', 'susanna', 'bel', 'manasseh', 'psalm151'].includes(target.canon) && !from && ch > 1) { from = ch; ch = 1; }
    if (!from || (m[4] === undefined && !/:|vers|\bvs?\b/.test(m[0]))) {
      const two = runTogether(target, ch);
      if (two) {
        if (!from) from = +(s.slice(REF_RE.lastIndex).match(/^ (?:and|to|through|thru|until|-) (?:verse )?(\d{1,3})(?= |$)/)?.[1] || 0);      // "Proverbs 35 and 6"
        to = from > two[1] ? from : 0;
        [ch, from] = two;
      }
    }
    if (!valid(target, ch, from, to)) continue;
    const before = s.slice(Math.max(0, m.index - 60), m.index);
    const strong = !!from || /:|chapter|verse/.test(m[0]) || TRIGGER_RE.test(before) || /\b(psalm|psalms|genesis|exodus|leviticus|deuteronomy|matthew|romans|corinthians|galatians|ephesians|revelation|isaiah|jeremiah|proverbs|hebrews)\b/.test(m[1]);
    const r = { ...target, ch, from, to: to || 0, index: m.index, strong };
    r.label = labelOf(r);
    out.push(r);
  }
  return out;
}

// The best single reference in typed text (search boxes) or a spoken command.
export function parseRef(text) {
  const refs = findRefs(text);
  if (refs.length) return refs[0];
  // book name alone: "Genesis", "open Psalms"
  const s = normalize(text).trim();
  for (const [pat, target] of PATTERNS) {
    if (s === pat || s.endsWith(' ' + pat) || s.startsWith(pat + ' ')) { const r = { ...target, ch: 1, from: 0, to: 0, strong: false }; r.label = labelOf(r); return r; }
  }
  return null;
}

export function refHash(r) {
  if (!r) return '#/bible';
  if (r.canon) return `#/canon/${encodeURIComponent(r.canon)}/${r.ch || 1}${r.from ? `?v=${r.from}${r.to ? '-' + r.to : ''}` : ''}`;
  return `#/bible/${r.book}/${r.ch || 1}${r.from ? `?v=${r.from}${r.to ? '-' + r.to : ''}` : ''}`;
}

// "MRK 16:9-20" style used in the data files
export function parseCode(code) {
  const m = String(code || '').match(/^([1-4]?[A-Z]{2,3})\s+(\d+)(?::(\d+)(?:-(?:(\d+):)?(\d+))?)?$/);
  if (!m || !BOOK_BY_ID[m[1]]) return null;
  const r = { book: m[1], ch: +m[2], from: m[3] ? +m[3] : 0, to: m[5] ? +m[5] : 0, toCh: m[4] ? +m[4] : 0 };
  r.label = labelOf(r) + (r.toCh ? `–${r.toCh}:${r.to}` : '');
  return r;
}

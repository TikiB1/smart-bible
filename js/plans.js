// Reading plans, built from the book list so every chapter is covered in order.
import { BOOKS, CANON } from './books.js';

const ch = (book, n) => ({ book, ch: n });
const cn = (canon, n) => ({ canon, ch: n });
const chaptersOf = (ids) => ids.flatMap(id => Array.from({ length: BOOKS.find(b => b.id === id).ch }, (_, i) => ch(id, i + 1)));
const canonChapters = (ids) => ids.flatMap(id => { const c = CANON.find(x => x.id === id); return Array.from({ length: c?.tr?.[0]?.chapters || 0 }, (_, i) => cn(id, i + 1)); });
function spread(list, days) {
  const out = [];
  for (let d = 0; d < days; d++) out.push(list.slice(Math.round((d * list.length) / days), Math.round(((d + 1) * list.length) / days)));
  return out;
}

const OT = BOOKS.filter(b => b.t === 'OT').map(b => b.id), NT = BOOKS.filter(b => b.t === 'NT').map(b => b.id);
const APOC = ['1esdras', '2esdras', 'tobit', 'judith', 'esther-add', 'wisdom', 'sirach', 'baruch', 'azariah', 'susanna', 'bel', 'manasseh', '1macc', '2macc'];

export const PLANS = [
  { id: 'foundations', name: 'Foundations of Faith', days: 7, blurb: 'Seven great chapters: creation, the commandments, the Shepherd, the suffering Servant, new birth, life in the Spirit and the new creation.',
    build: () => [[ch('GEN', 1)], [ch('EXO', 20)], [ch('PSA', 23)], [ch('ISA', 53)], [ch('JHN', 3)], [ch('ROM', 8)], [ch('REV', 21)]] },
  { id: 'gospels30', name: 'The Gospels in 30 Days', days: 30, blurb: 'Matthew, Mark, Luke and John: the life of Jesus in a month.', build: () => spread(chaptersOf(['MAT', 'MRK', 'LUK', 'JHN']), 30) },
  { id: 'psaprov31', name: 'Psalms & Proverbs in a Month', days: 31, blurb: 'Five psalms and one chapter of Proverbs a day.',
    build: () => Array.from({ length: 31 }, (_, d) => [...(d < 30 ? [1, 31, 61, 91, 121].map(n => ch('PSA', n + d)) : []), ch('PRO', d + 1)]) },
  { id: 'nt90', name: 'New Testament in 90 Days', days: 90, blurb: 'All 27 books, about three chapters a day.', build: () => spread(chaptersOf(NT), 90) },
  { id: 'year', name: 'The Bible in a Year', days: 365, blurb: 'Genesis to Revelation, all 1,189 chapters, in order.', build: () => spread(chaptersOf([...OT, ...NT]), 365) },
  { id: 'apoc30', name: 'The Apocrypha in 30 Days', days: 30, blurb: 'The 14 books printed between the Testaments in the 1611 King James Bible.', build: () => spread(canonChapters(APOC), 30) },
  { id: 'enoch30', name: 'The Book of Enoch in 30 Days', days: 30, blurb: 'All 108 chapters of 1 Enoch (R. H. Charles translation).', build: () => spread(canonChapters(['enoch']), 30) },
];
const cache = new Map();
export function planDays(id) {
  if (!cache.has(id)) cache.set(id, PLANS.find(p => p.id === id).build());
  return cache.get(id);
}

// Devotional moods, each with passages the app reads from the bundled King James text.
export const MOODS = {
  Anxious: ['Philippians 4:6-7', '1 Peter 5:7', 'Matthew 6:33-34'],
  Sad: ['Psalm 34:18', 'Psalm 30:5', 'Isaiah 41:10'],
  Lonely: ['Deuteronomy 31:6', 'Psalm 27:10', 'Matthew 28:20'],
  Afraid: ['Isaiah 41:10', 'Psalm 56:3', '2 Timothy 1:7'],
  Tired: ['Matthew 11:28-30', 'Isaiah 40:31', 'Galatians 6:9'],
  Grieving: ['John 11:25-26', 'Revelation 21:4', '2 Corinthians 1:3-4'],
  Angry: ['Ephesians 4:26', 'James 1:19-20', 'Proverbs 15:1'],
  Confused: ['Proverbs 3:5-6', 'James 1:5', 'Psalm 32:8'],
  Tempted: ['1 Corinthians 10:13', 'James 4:7', 'Hebrews 4:15-16'],
  Grateful: ['Psalm 100:4-5', '1 Thessalonians 5:18', 'Psalm 103:1-2'],
  Joyful: ['Psalm 16:11', 'Philippians 4:4', 'Nehemiah 8:10'],
  Hopeful: ['Jeremiah 29:11', 'Romans 15:13', 'Lamentations 3:22-23'],
};

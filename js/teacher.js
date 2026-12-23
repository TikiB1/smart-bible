// Teaching tools of the built-in study library: memory verses, quizzes, lesson plans, worksheets, stories and word
// searches, made on the device from the lessons, stories and study texts inside the app.
import { lib, quiet, cap, low, uniq, shuffle, pick, and, clip, short, keywords, labelFor, versesOf, textOf, notesFor, peopleIn, nameOf, person, themesIn, themeFor, parseCode, parseRef, labelOf, BOOKS, BOOK_BY_ID, THEMES, fameIn } from './scholarkit.js';
import { topicOf, findStory, chaptersFor, strongVerse, prayerWords, bestNotes, sectionsOf } from './scholar.js';
import { UNITS, COURSES, UNIT_THEME, unitById } from './lessons.js';
import { STORIES, TRIVIA, WORD_THEMES } from './gamedata.js';
import { ROLES, SAID } from './people.js';
import { oldWordsIn, OLD_WORDS, customsIn } from './words.js';
import { TIMELINES } from './times.js';
import { placeOf, castOf } from './art.js';

const AGES = ['Preschool (3-5)', 'Early Elementary (6-8)', 'Upper Elementary (9-11)', 'Middle School (11-14)', 'High School (14-18)', 'Young Adults (18-25)'];
const level = (age) => { const i = AGES.indexOf(age); return i < 0 ? 2 : i; };
const ageName = (age) => (AGES.includes(age) ? age : age || AGES[2]);
const spin = (list, i) => list[((i % list.length) + list.length) % list.length];
const join = (...parts) => parts.flat().filter(Boolean).join('\n\n');
const GAP = '…………………';

// What a topic stands for: { title, sections, theme, id, unit }. Sections are whole passages with a title.
async function ground(topic) {
  const text = String(topic || '').trim(); if (!text) return null;
  const book = BOOKS.find((b) => new RegExp(`\\b${b.name}\\b`, 'i').test(text)), only = book && !/\d/.test(text.replace(book.name, '')) && !TIMELINES.some((t) => t.match.test(text));
  if (only && (/\bbook of|gospel of|letter|epistle/i.test(text) || text.toLowerCase() === book.name.toLowerCase())) return { title: `The Book of ${book.name}`, book, sections: ((await quiet(lib('heads'), {}))[book.id] || []).map(([ch, from, to, title]) => ({ book: book.id, ch, from, to, title })) };
  const t = await topicOf({ topic: text }).catch(() => null); if (!t) return null;
  const words = keywords(text), unit = UNITS.map((u) => ({ u, s: words.filter((w) => u.tags.split(' ').some((x) => x === w || (w.length > 4 && x.startsWith(w.slice(0, 5)))) || u.title.toLowerCase().includes(w)).length })).filter((x) => x.s).sort((a, b) => b.s - a.s).map((x) => x.u);
  const inside = (secs) => unit.filter((u) => secs.some((s) => overlaps(parseCode(u.ref), s)));
  if (t.tl) { const secs = t.tl.list.map((e) => ({ ...e.r, title: e.title })); return { title: t.title, sections: secs, units: inside(secs), tl: t.tl }; }
  if (t.id) { const secs = await chaptersFor(t.id, 9); return { title: t.title, sections: secs, units: inside(secs), id: t.id }; }
  if (t.r) { const secs = t.r.from ? [] : await sectionsOf(t.r); return { title: t.r.from ? t.title : t.r.label, sections: secs.length ? secs.map((s) => ({ book: t.r.book, ...s })) : [{ ...t.r, title: t.title }], units: unit.filter((u) => overlaps(parseCode(u.ref), t.r)), passage: t.r }; }
  const sections = []; for (const c of t.th.verses) { const r = parseCode(c), s = (await sectionsOf(r))[0], loose = ['PRO', 'ECC', 'PSA', 'JOB'].includes(r.book) || !s; sections.push({ ...r, title: loose ? cap(short((await quiet(textOf(r), r.label)).split(/[;:.]/)[0], 46)) : s.title }); }
  const ids = (t.life || [t.th]).map((x) => x.id), own = UNITS.filter((u) => ids.includes(UNIT_THEME[u.id])).sort((a, b) => ids.indexOf(UNIT_THEME[a.id]) - ids.indexOf(UNIT_THEME[b.id]));
  return { title: t.title, sections, theme: t.th, life: t.life, units: uniq([...own.filter((u) => UNIT_THEME[u.id] === t.th.id), ...unit, ...own]) };
}
// The one passage a topic is about: a passage that is named, a ready lesson, a story, or the best part of a life.
async function choose(topic) {
  const g = await ground(topic); if (g?.passage?.from) return { g, r: g.sections[0], unit: g.units?.[0] };
  const words = keywords(topic), fitsUnit = UNITS.map((u) => ({ u, n: words.filter((w) => `${u.title} ${u.tags}`.toLowerCase().split(/[^a-z]+/).some((x) => x === w || (w.length > 4 && x.startsWith(w.slice(0, w.length - 1))))).length })).filter((x) => words.length && x.n / words.length > .6).sort((a, b) => b.n - a.n)[0];
  if (fitsUnit && (!(g?.tl || g?.id) || g.units.includes(fitsUnit.u) || fitsUnit.u.title.toLowerCase().includes(words[0]))) return { g, r: { ...parseCode(fitsUnit.u.ref), title: fitsUnit.u.title }, unit: fitsUnit.u };
  if (g?.passage) return { g, r: [...g.sections].sort((x, y) => fit(y) - fit(x))[0], unit: g.units?.[0] };
  const story = (await findStory(topic))[0]; if (story && story.n > 1) return { g, r: { book: story.book, ch: story.ch, from: story.from, to: story.to, title: story.title } };
  const list = g?.sections || []; if (!list.length) return { g };
  const score = (s) => words.filter((w) => s.title.toLowerCase().includes(w.slice(0, 5))).length * 6 + fit(s); return { g, r: [...list].sort((x, y) => score(y) - score(x))[0], unit: g.theme ? null : g.units?.[0] };
}
const fit = (s) => { const n = (s.to || 1) - (s.from || 1) + 1; return n > 34 ? 8 : n < 5 ? n / 4 : 12 + Math.min(n, 20) / 10; };
const overlaps = (a, b) => a && b && a.book === b.book && a.ch <= (b.toCh || b.ch) && (a.toCh || a.ch) >= b.ch && (!a.from || !b.from || a.ch !== b.ch || ((a.to || a.from) >= b.from && a.from <= (b.to || b.from)));

// ---------- memory verses ----------
const LITTLE = ['PSA 56:3', 'GEN 1:1', 'PSA 23:1', 'PSA 118:24', 'PHP 4:13', '1TH 5:16', 'EPH 6:1', 'PSA 136:1', 'JHN 11:35', 'PSA 119:105', 'EPH 4:32', 'PRO 3:5', 'PSA 150:6', 'MAT 5:16', 'COL 3:20'];
const TIPS = [
  ['Say it with motions: point up for God, to your heart for you, and open your arms for everyone.', 'Clap once for every word. Then whisper it, and then say it as loud as a lion.', 'Sing it to a tune your child already knows, like “Twinkle, Twinkle.”', 'Draw a picture for each big word and tape the pictures to the wall in order.', 'March around the room and say one word with each step.', 'Say it at every meal today. By supper it will be yours.'],
  ['Write each word on a card, mix the cards up and race to put them in order.', 'Toss a ball: whoever catches it says the next word.', 'Write it on a board and wipe away one word each time you say it.', 'Say it in different voices: a robot, a giant, a mouse, a preacher.', 'Hide it in your shoe or your lunch box and read it every time you find it.', 'Teach it to somebody younger. Teaching is the best way to learn.'],
  ['Make it your lock screen this week.', 'Say it out loud on the way to school or work, once in each direction.', 'Write it out by hand every day for a week, each day from memory a little more.', 'Text it to a friend and ask for one back.', 'Pray it: turn every line into a sentence to God.', 'Tie it to a moment: say it whenever you wash your hands or open a door.'],
];
async function memory(b) {
  const lvl = level(b.age), g = await ground(b.topic), max = [85, 115, 160, 210, 300, 420][lvl], codes = [];
  const themes = themesIn(b.topic || '').map((x) => x.t);
  if (g?.theme || (themes.length && !g?.tl && !g?.passage && !g?.id)) for (const t of uniq([g?.theme, ...themes.slice(0, 2)].filter(Boolean))) codes.push(...t.verses);
  for (const u of g?.units || []) codes.push(u.memory);
  const found = []; if (g && !g.theme) for (const s of g.sections.slice(0, 16)) { const v = await quiet(versesOf(s), []); if (v.length) { const fine = v.filter((x) => x.t.length <= max && x.t.length > 25), best = strongVerse(fine.length ? fine : v, themeFor(v.map((x) => x.t).join(' ')), { book: s.book, fame: await fameIn(s.book) }); found.push({ code: `${s.book} ${best.ch}:${best.n}`, n: (await fameIn(s.book))(best) }); } }
  codes.push(...found.filter((x) => x.n >= 40).sort((x, y) => y.n - x.n).map((x) => x.code), ...found.filter((x) => x.n < 40).map((x) => x.code));
  if (!codes.length) codes.push(...THEMES.find((t) => t.id === 'faith').verses);
  const out = [], add = async (code, limit) => {
    const r = parseCode(code); if (!r || out.length >= 5 || out.some((x) => overlaps(x.r, r) || (x.r.book === r.book && x.r.ch === r.ch && Math.abs(x.r.from - r.from) < 3))) return;
    const v = await quiet(versesOf(r), []); if (!v.length) return;
    const whole = v.map((x) => x.t).join(' '), one = v.find((x) => x.t.length <= limit && x.t.length > 14), use = whole.length <= limit ? { text: whole, r } : one ? { text: one.t, r: { ...r, from: one.n, to: 0, ch: one.ch, label: labelOf({ book: r.book, ch: one.ch, from: one.n, to: 0 }) } } : null;
    if (use) out.push(use);
  };
  for (const c of uniq(codes)) await add(c, max);
  if (lvl < 2) for (const c of shuffle(LITTLE)) await add(c, max);
  for (const c of uniq(codes)) await add(c, max * 1.6);
  const tips = TIPS[lvl < 2 ? 0 : lvl < 4 ? 1 : 2], at = Math.floor(Math.random() * tips.length);
  return { json: { verses: out.map((x, i) => { const letters = (x.text.match(/[A-Za-z’']+/g) || []).map((w) => w[0]).join(' '); return { ref: x.r.label, text: x.text, tip: i % 3 === 2 && lvl > 1 && letters.length < 90 ? `Practice with the first letters only: ${letters}` : spin(tips, at + i) }; }) } };
}

// ---------- questions ----------
const KINDS_OF_WORDS = ['faith hope love peace joy grace mercy truth wisdom patience', 'sheep lamb lion bread water wine oil fish honey', 'king priest prophet servant shepherd soldier master', 'heart hand eyes mouth feet soul mind spirit face', 'mountain river sea wilderness garden city house field road', 'father mother son daughter brother wife child', 'gold silver stone wood fire iron', 'heaven earth world land', 'saved healed blessed forgiven believed followed loved', 'strength courage light rock shield glory word law covenant promise', 'sin death fear darkness evil anger', 'three seven ten twelve forty hundred thousand', 'pray sing trust serve follow obey believe rejoice', 'morning evening night day', 'sword staff harp crown throne'].map((l) => l.split(' '));
function options(right, others) { const rest = uniq(shuffle(others.filter((x) => x && x.toLowerCase() !== right.toLowerCase())), (x) => x.toLowerCase()).slice(0, 3); if (rest.length < 3) return null; const choices = shuffle([right, ...rest]); return { choices, answer: choices.indexOf(right) }; }
const wordRe = (w) => new RegExp(`\\b${w}\\b`, 'i');

function missingWord(v, book) {
  const kinds = shuffle(KINDS_OF_WORDS.flatMap((k) => k.filter((w) => wordRe(w).test(v.t)).map((w) => [w, k]))); if (!kinds.length || v.t.length > 230 || v.t.length < 40) return null;
  const [w, kind] = kinds[0], o = options(w, kind.filter((x) => !wordRe(x).test(v.t))); if (!o) return null;
  const ref = labelOf({ book, ch: v.ch, from: v.n, to: 0 });
  return { kind: 'word', q: `Fill in the missing word: “${v.t.replace(wordRe(w), '_____')}” (${ref})`, ...o, explain: `“${v.t}”`, ref };
}
async function whoIsMissing(s, people, pool) {
  const here = await peopleIn(s), verses = shuffle(await quiet(versesOf(s, 'bsb'), []));
  for (const v of verses) {
    const ids = here.at.get(`${v.ch}:${v.n}`) || [], names = ids.map((id) => nameOf(id, people)).filter((n) => /^[A-Z][a-z]+$/.test(n) && (v.t.match(new RegExp(`\\b${n}\\b`, 'g')) || []).length === 1);
    if (!names.length || v.t.length > 210 || v.t.length < 45 || /“[^”]*$|^[^“]*”/.test(v.t)) continue;
    const n = pick(names), o = options(n, pool.filter((x) => /^[A-Z][a-z]+$/.test(x) && !v.t.includes(x))); if (!o) continue;
    const ref = labelOf({ book: s.book, ch: v.ch, from: v.n, to: 0 });
    return { kind: 'who', q: `Whose name is missing? “${v.t.replace(new RegExp(`\\b${n}\\b`), '_____').replace(/^“|”$/g, '').replace(/“/g, '‘').replace(/”/g, '’')}” (${ref})`, ...o, explain: `It is ${n}${s.title ? `, in “${s.title}”` : ''}.`, ref };
  }
  return null;
}
function whoIsIt(id, others, people) {
  const [name, role] = ROLES[id] || []; if (!name || !role || role.includes(name) || ['1324', '7400', '904', '989'].includes(String(id)) || (id === '905' && others.includes('905') && Math.random() < .5)) return null;
  const o = options(name, others.map((x) => ROLES[x]?.[0]).filter((n) => n && !role.includes(n))); if (!o) return null;
  const text = SAID[id] || '', ref = text.match(/\(([^)]+)\)/)?.[1]?.split(';')[0] || (people?.[id]?.r ? labelFor(people[id].r) : '');
  return { kind: 'role', q: `Who is this: “${role}”?`, ...o, explain: text ? short(text.replace(/\s*\([^)]*\)/g, ''), 170) : `${name}: ${low(role)}.`, ref };
}
function whereIsIt(s, easy) {
  if (!s.title || /continued/.test(s.title)) return null;
  const right = BOOK_BY_ID[s.book], near = BOOKS.filter((x) => x.t === right.t && x.id !== right.id && !(['MAT', 'MRK', 'LUK', 'JHN'].includes(x.id) && ['MAT', 'MRK', 'LUK', 'JHN'].includes(right.id))), i = BOOKS.indexOf(right);
  const o = options(right.name, (easy ? near : near.sort((a, b) => Math.abs(BOOKS.indexOf(a) - i) - Math.abs(BOOKS.indexOf(b) - i)).slice(0, 7)).map((x) => x.name)); if (!o) return null;
  const ref = labelOf(s); return { kind: 'where', q: `In which book of the Bible do you find “${s.title.replace(/[“”]/g, '')}”?`, ...o, explain: `You can read it in ${ref}.`, ref };
}
function whatCameFirst(list) {
  if (list.length < 5) return null; const at = shuffle(list.map((_, i) => i)).slice(0, 4).sort((a, b) => a - b), four = at.map((i) => list[i]), names = four.map((e) => e.title.replace(/[“”]/g, ''));
  if (new Set(names).size < 4) return null; const choices = shuffle(names);
  return { kind: 'order', q: 'Which of these happened first?', choices, answer: choices.indexOf(names[0]), explain: `First “${names[0]}”, then “${names[1]}”, then “${names[2]}”, and then “${names[3]}”.`, ref: labelOf(four[0]) };
}
function oldWord(text, ref) {
  const w = oldWordsIn(text, 6).filter((x) => x.meaning.length < 70); if (!w.length) return null; const x = pick(w), o = options(cap(x.meaning), shuffle(OLD_WORDS).map(([, , m]) => cap(m)).filter((m) => m.length < 70).slice(0, 12)); if (!o) return null;
  return { kind: 'old', q: `In the King James Bible, what does “${x.word}” mean?`, ...o, explain: `You will find it in ${ref}.`, ref };
}
const fits = (q, g, topic) => { const r = parseRef(q.ref), words = keywords(topic).filter((w) => w.length > 3), text = `${q.q} ${q.explain}`.toLowerCase(); return g.sections.some((s) => overlaps(r, s)) || words.some((w) => text.includes(w.slice(0, Math.max(4, w.length - 1)))) || (g.title && ROLES[g.id]?.[0] && text.includes(ROLES[g.id][0].toLowerCase())); };

async function questions(topic, lvl, count) {
  const g = await ground(topic), people = await quiet(lib('people'), {}), all = [], add = (q) => { if (q && !all.some((x) => x.q === q.q)) all.push(q); };
  const ready = shuffle(TRIVIA.filter((q) => !g || fits(q, g, topic)).map((q) => { const c = shuffle(q.choices); return { kind: 'ready', q: q.q, choices: c, answer: c.indexOf(q.choices[q.answer]), explain: q.explain, ref: q.ref }; }));
  const stars = Object.keys(ROLES).filter((id) => !['1324', '7400', '2476', '904', '989'].includes(id));
  if (g) {
    const secs = shuffle(g.sections).slice(0, 9), named = new Map(); for (const s of g.sections.slice(0, 14)) for (const x of (await peopleIn(s)).people) named.set(x.id, (named.get(x.id) || 0) + x.times);
    const ids = [...named].sort((a, b) => b[1] - a[1]).map(([id]) => id), pool = uniq([...ids.map((id) => nameOf(id, people)), ...shuffle(stars).slice(0, 14).map((id) => ROLES[id][0])]);
    const rounds = Math.max(1, Math.ceil(count / secs.length / 2)); for (let i = 1; i < rounds; i++) for (const s of secs) { add(await whoIsMissing(s, people, pool)); if (lvl > 0) for (const x of shuffle(await quiet(versesOf(s), [])).slice(0, 9)) { const q = missingWord(x, s.book); if (q && !all.some((y) => y.ref === q.ref)) { add(q); break; } } }
    for (const s of secs) { add(await whoIsMissing(s, people, pool)); if (lvl > 1) { const v = shuffle(await quiet(versesOf(s), [])).slice(0, 12); for (const x of v) { const q = missingWord(x, s.book); if (q) { add(q); break; } } } if (lvl > 1 && !g.book) add(whereIsIt(s, lvl < 4)); if (lvl > 2) add(oldWord((await quiet(versesOf(s), [])).map((x) => x.t).join(' '), labelOf(s))); }
    for (const id of shuffle(ids.slice(0, 12))) add(whoIsIt(id, uniq([...ids, ...shuffle(stars).slice(0, 12)]), people));
    if (g.tl) for (let i = 0; i < 2; i++) add(whatCameFirst(g.sections));
  } else {
    for (const id of shuffle(stars).slice(0, count + 4)) add(whoIsIt(id, stars, people));
    const tl = pick(TIMELINES.filter((t) => ['jesus', 'moses', 'david', 'joseph', 'paul', 'abraham', 'creation', 'christmas'].includes(t.id))); if (lvl > 1) add(whatCameFirst(tl.list.map((e) => ({ ...e.r, title: e.title }))));
  }
  // take turns between the kinds, ready questions first
  const by = new Map([['ready', ready]]); for (const q of shuffle(all)) by.set(q.kind, [...(by.get(q.kind) || []), q]);
  const order = lvl < 2 ? ['ready', 'role', 'ready', 'who'] : ['ready', 'word', 'who', 'role', 'order', 'where', 'old'], out = [];
  for (let i = 0, idle = 0; out.length < count && idle < order.length * 2; i++) { const q = by.get(order[i % order.length])?.shift(); if (q) { out.push(q); idle = 0; } else idle++; }
  if (out.length < count) for (const q of shuffle(TRIVIA)) { if (out.length >= count) break; if (!out.some((x) => x.q === q.q)) { const c = shuffle(q.choices); out.push({ q: q.q, choices: c, answer: c.indexOf(q.choices[q.answer]), explain: q.explain, ref: q.ref }); } }
  return { title: g ? g.title : 'Bible Trivia', questions: out.map(({ q, choices, answer, explain, ref }) => ({ q, choices, answer, explain, ref })) };
}

// ---------- lesson plans ----------
const ACTS = [
  ['Act the story out with simple costumes.', 'Color a picture of the story and tell it to a friend.', 'Build part of the story with blocks or play dough.', 'Sing a song about it and add motions.', 'Play “Freeze”: everyone stops when the teacher says the name of somebody in the story.', 'Hide paper hearts with one word of the memory verse on each, and find them in order.', 'Pass a soft toy around. Whoever holds it tells one thing God did.', 'Make a card for somebody who needs to hear this story.'],
  ['Read it like a play, with one reader for each voice.', 'Race in teams to put eight events of the story in order.', 'Draw it as a comic with four panels.', 'Make a news report: “We are live from the scene…”', 'Write a text conversation between two people in the story.', 'Play “Two truths and a lie” with facts from the passage.', 'Look up two cross references and tell the group how they fit.', 'Make a poster of the memory verse for the room.'],
  ['Read the passage twice in silence and mark what stands out.', 'In groups of three, one asks, one answers and one takes notes; then change places.', 'Write a prayer, a poem or eight bars from this passage.', 'Debate: what would you have done, and why?', 'Compare two translations and talk about the differences.', 'Plan one act of service that fits this lesson, and do it this week.', 'Interview an older member of the church about this subject.', 'Keep a journal this week: one line a day on where you saw this lesson.'],
];
const TALK = [['What did God do in this story?', 'Who would you like to be in this story?', 'What can we thank God for today?'], ['What surprised you in this passage?', 'What does it show us about God?', 'What is one thing you will do differently this week?'], ['What does this passage say about God, and what does it say about us?', 'Where does this meet your real life right now?', 'What would it cost you to live this out?']];
const band = (lvl) => (lvl < 2 ? 0 : lvl < 4 ? 1 : 2);
const actsOf = (u, lvl) => (lvl < 2 ? [u.act[0], u.act[1]] : lvl < 4 ? [u.act[2], u.act[1]] : [u.act[3], u.act[2]]);
const EASY = { creation: 'GEN 1:1', fall: '1JN 1:9', noah: 'GEN 6:22', isaac: 'JHN 1:29', moses1: 'EXO 3:12', daniel: '1TH 5:17', furnace: 'PSA 56:3', psalm23: 'PSA 23:1', christmas: 'LUK 2:11', lordsprayer: 'MAT 6:9', samaritan: 'LEV 19:18', lostson: 'LUK 15:24', cross: 'ROM 5:8', armor: 'EPH 6:10', fruit: 'GAL 5:22', paul: 'ACT 16:31' };
const learnable = (u, lvl) => labelFor(lvl < 2 && EASY[u.id] ? EASY[u.id] : u.memory);
const weekOfUnit = (u, lvl, i) => ({ theme: UNIT_THEME[u.id], title: u.title, scripture: labelFor(u.ref), bigIdea: u.big, memoryVerse: learnable(u, lvl), activities: [...actsOf(u, lvl), spin(ACTS[band(lvl)], i)], discussion: lvl < 2 ? [u.ask[0], ...TALK[0].slice(0, 2)] : [...u.ask, spin(TALK[band(lvl)], i)] });
// A verse of the theme that can be learned at this age.
const shortest = (th, max) => { const one = th.verses.map(parseCode).filter((r) => !r.to || r.to === r.from); return max < 150 && one.length ? one[0] : parseCode(th.verses[0]); };
async function weekOfSection(s, lvl, i) {
  const v = await quiet(versesOf(s), []), text = v.map((x) => x.t).join(' '), th = themeFor(`${s.title}. ${s.title}. ${s.title}. ${text.replace(/\b(?:servants?|masters?)\b/gi, '')}`, s), fame = await fameIn(s.book), max = [100, 130, 190, 230, 260, 300][lvl], fine = v.filter((x) => x.t.length <= max && x.t.length > 20);
  const best = fine.length ? strongVerse(fine, th, { book: s.book, fame }) : null, own = best && (fame(best) >= 40 || overlaps(s, parseCode(th.verses[0])) || !th.verses.length) ? { book: s.book, ch: best.ch, from: best.n, to: 0 } : null, key = own || shortest(th, max);
  return { theme: th.id, title: s.title.replace(/[“”]/g, ''), scripture: labelOf(s), bigIdea: th.big, memoryVerse: labelOf(key), activities: [spin(ACTS[band(lvl)], i * 2), spin(ACTS[band(lvl)], i * 2 + 1), lvl < 2 ? th.kids?.[1] || th.do[0] : th.do[i % 3]], discussion: [...(lvl < 2 ? TALK[0] : [...th.ask.slice(0, 2), ...TALK[band(lvl)].slice(0, 2)])] };
}
async function syllabus(b) {
  const lvl = level(b.age), weeks = Math.min(16, Math.max(2, +b.weeks || 8)), topic = String(b.topic || '').trim(), g = await ground(topic); if (g && lvl < 3) g.sections = await gentle(g.sections);
  const course = COURSES.find((c) => c.match.test(topic || 'Foundations of Faith')), known = course ? course.units.map((id) => unitById[id]) : [];
  let title = topic ? (course && !g?.tl && !g?.book ? course.name : g?.title) || cap(topic) : 'Foundations of Faith', plan = [];
  if (g?.book) {      // a whole book: every week a share of its chapters, named after a main part
    const n = Math.min(weeks, g.book.ch * 2, g.sections.length), size = g.sections.length / n;
    for (let i = 0; i < n; i++) { const part = g.sections.slice(Math.round(i * size), Math.round((i + 1) * size)), a = part[0], z = part.at(-1), main = [...part].sort((x, y) => (y.to - y.from) - (x.to - x.from))[0], w = await weekOfSection(main, lvl, i); plan.push({ ...w, scripture: a.ch === z.ch ? labelOf({ ...a, to: z.to }) : `${g.book.name} ${a.ch}:${a.from}–${z.ch}:${z.to}` }); }
  } else if (known.length >= weeks || (known.length > 4 && !g?.tl)) plan = known.slice(0, weeks).map((u, i) => weekOfUnit(u, lvl, i));
  else if (g) {
    const used = [];
    if (!g.tl) for (const u of g.units || []) if (used.length < weeks) { used.push(parseCode(u.ref)); plan.push(weekOfUnit(u, lvl, plan.length)); }
    const rest = g.sections.filter((s) => !used.some((u) => overlaps(u, s))), step = Math.max(1, rest.length / Math.max(1, weeks - plan.length));
    for (let i = 0; plan.length < weeks && Math.floor(i * step) < rest.length; i++) {
      const s = rest[Math.floor(i * step)], u = g.tl && (g.units || []).find((x) => overlaps(parseCode(x.ref), s) && !used.includes(x.id)); if (u) used.push(u.id);
      plan.push(u ? { ...weekOfUnit(u, lvl, i), title: s.title.replace(/[“”]/g, '') } : await weekOfSection(s, lvl, i));
    }
  }
  if (!plan.length) { const words = keywords(topic); plan = UNITS.map((u) => ({ u, s: words.filter((w) => u.tags.includes(w)).length })).sort((x, y) => y.s - x.s).slice(0, weeks).map(({ u }, i) => weekOfUnit(u, lvl, i)); }
  // the same subject, other passages; the last week looks back
  const more = uniq([...(g?.units || []), ...shuffle(UNITS)]).filter((u) => !plan.some((w) => w.scripture === labelFor(u.ref))), theme = g?.life ? null : themesIn(topic)[0]?.t; if (theme) more.sort((x, y) => Number(new RegExp(theme.match.source, 'i').test(y.tags)) - Number(new RegExp(theme.match.source, 'i').test(x.tags)));
  while (plan.length < weeks - 1 && more.length) plan.push(weekOfUnit(more.shift(), lvl, plan.length));
  if (plan.length < weeks || (weeks > 5 && plan.length === weeks && !course)) {
    if (plan.length === weeks) plan.pop();
    plan.push({ title: 'Look Back and Celebrate', scripture: 'Psalm 103:1–5', bigIdea: 'We remember what God has done, and we thank Him together.', memoryVerse: 'Psalm 103:2', activities: ['Play a quiz with questions from every week. The app can make one from this topic.', 'Let everyone say a favorite memory verse from the course.', lvl < 2 ? 'Make a picture book with one page for each week.' : 'Write a note to God about one thing that changed in you.', 'Share food, and invite the families.'], discussion: ['Which week will you remember a year from now?', 'What did you learn about God that you did not know before?', 'What is your next step?'] });
  }
  const said = new Set(); for (const w of plan) { if (said.has(w.memoryVerse)) { const next = THEMES.find((t) => t.id === w.theme)?.verses.map((c) => parseCode(c).label).find((x) => !said.has(x)); if (next) w.memoryVerse = next; } said.add(w.memoryVerse); }
  return { json: { title: `${title} (${plan.length} weeks)`, ageGroup: ageName(b.age), overview: `${plan.length} weeks: ${and([...plan.slice(0, 3).map((w) => w.title), ...(plan.length > 3 ? ['more'] : [])])}. Every week has a Scripture to read together, one big idea, a verse to learn, activities for this age and questions to talk over. Change anything to fit your class.`, weeks: plan.map(({ theme: _, ...w }, i) => ({ week: i + 1, ...w })) } };
}

async function lessonOf(topic, lvl) {
  const { g, r, unit: u } = await choose(topic);
  if (u && !g?.book) return { g, w: weekOfUnit(u, lvl, 0), r: parseCode(u.ref) };
  if (r) return { g, w: await weekOfSection(r, lvl, 0), r };
  const th = themesIn(topic)[0]?.t || THEMES[0], unit = UNITS.find((x) => new RegExp(th.match.source, 'i').test(x.tags)) || UNITS[0]; return { g, w: weekOfUnit(unit, lvl, 0), r: parseCode(unit.ref) };
}
// Passages that are hard for children under eleven are left out of their lessons.
async function gentle(sections) { const out = []; for (const s of sections) if (!(await quiet(versesOf(s, 'bsb'), [])).some((v) => HARD.test(v.t))) out.push(s); return out.length ? out : sections; }
const HELLO = [['What was the best thing that happened to you this week?', 'What made you smile today?', 'Who did you play with this week?', 'What is your favorite thing God made?'], ['What was the best and the hardest part of your week?', 'If you could ask God one question today, what would it be?', 'Who was kind to you this week, and what did they do?', 'What is one thing you are looking forward to?'], ['Where did you see God at work this week?', 'What took up most of your thoughts this week?', 'What is one thing we can pray about for you tonight?', 'What have you learned the hard way lately?']];
async function weekly(b) {
  const lvl = level(b.age), topic = String(b.topic || '').trim(), { w, r } = await lessonOf(topic, lvl), k = band(lvl), th = THEMES.find((t) => t.id === w.theme) || themeFor(`${topic} ${w.title} ${w.bigIdea}`);
  const text = (await quiet(versesOf(r, 'bsb'), [])).map((v) => v.t).join(' '), notes = bestNotes(await notesFor(r), { max: 4, limit: 150 }), times = [[5, 10, 10, 10, 5, 5], [5, 10, 15, 15, 10, 5], [5, 5, 20, 10, 15, 5]][k], verse = await quiet(textOf(w.memoryVerse.length ? parseRef(w.memoryVerse) : r), ''), customs = customsIn((await quiet(versesOf(r), [])).map((v) => v.t).join(' '), 3);
  const things = ['Bibles, or phones with this app', lvl < 2 ? 'crayons and paper' : 'pens and paper', 'the memory verse written large', ...(/ball|toss/i.test(w.activities.join(' ')) ? ['a soft ball'] : []), ...(/costume|act (?:it|the)/i.test(w.activities.join(' ')) ? ['scarves or towels for costumes'] : []), ...(/craft|make a|build/i.test(w.activities.join(' ')) ? ['paper, scissors and glue'] : [])];
  return { text: join(`# ${w.title}`,
    `**For:** ${ageName(b.age)}  \n**Read:** ${w.scripture}  \n**Big idea:** ${w.bigIdea}  \n**Memory verse:** ${w.memoryVerse}, “${verse}”`,
    `## Get ready\n${things.map((x) => `- ${cap(x)}`).join('\n')}\n- Read ${w.scripture} twice yourself, and pray for each student by name.`,
    `## Welcome (${times[0]} minutes)\nGreet everybody by name. Then ask: “${spin(HELLO[k], w.title.length)}”`,
    `## Warm up (${times[1]} minutes)\n${w.activities[1]}\n\n*Lead in:* ${th.hook}`,
    `## Open the Word (${times[2]} minutes)\n${lvl < 2 ? 'Tell the story in your own words and show a picture. This is how it begins:' : 'Read the passage aloud, taking turns. In today’s English it begins:'}\n\n> ${clip(text, 420)}`,
    notes.length ? `**Good to know:**\n${notes.map((x) => `- ${clip(x.t, 230)}`).join('\n')}` : '', customs.length ? `**Words to explain:**\n${customs.map((x) => `- **${x.word}:** ${x.meaning}`).join('\n')}` : '',
    `## Do it (${times[3]} minutes)\n${w.activities[0]}`,
    `## Talk about it (${times[4]} minutes)\n${w.discussion.map((q, i) => `${i + 1}. ${q}`).join('\n')}`,
    `## Learn and pray (${times[5]} minutes)\nSay the memory verse together three times: whisper it, say it, shout it. Then pray:\n\n*${lvl < 2 ? `Dear God, thank You for this story. Help us to remember: ${low(w.bigIdea)} In Jesus’ name, Amen.` : prayerWords(th)}*`,
    `## Send it home\n- Ask your family: “${w.discussion.at(-1)}”\n- This week: ${low(th.do[0])}\n- Practice ${w.memoryVerse} until next time.`) };
}

async function worksheet(b) {
  const lvl = level(b.age), topic = String(b.topic || '').trim(), { g, w, r } = await lessonOf(topic, lvl), people = await quiet(lib('people'), {});
  const verses = await quiet(versesOf(r, 'bsb'), []), text = verses.map((v) => v.t).join(' '), blanks = [], used = new Set();
  for (const v of shuffle(verses)) {
    if (blanks.length >= (lvl < 2 ? 3 : 5) || v.t.length > (lvl < 2 ? 130 : 200) || v.t.length < 30) continue;
    const pool = [...KINDS_OF_WORDS.flat(), ...(await peopleIn({ ...r, ch: v.ch, from: v.n, to: v.n, toCh: 0 })).people.map((x) => nameOf(x.id, people))].filter((x) => new RegExp(`\\b${x}\\b`).test(v.t) && !used.has(x)); if (!pool.length) continue;
    const word = pick(pool); used.add(word); const open = (v.t.match(/“/g) || []).length - (v.t.match(/”/g) || []).length, t = open > 0 ? `${v.t}”` : open < 0 ? `“${v.t}` : v.t; blanks.push({ word, n: v.ch * 1000 + v.n, t: `${t.replace(new RegExp(`\\b${word}\\b`), GAP)} (${v.ch}:${v.n})` });
  }
  blanks.sort((x, y) => x.n - y.n);
  const here = (await peopleIn(r)).people.map((x) => x.id), near = uniq([...here, ...(g?.id ? [g.id] : []), ...(await peopleIn({ book: r.book, ch: r.ch })).people.map((x) => x.id)]).filter((id) => ROLES[id] && !['1324', '7400'].includes(id) && !ROLES[id][1].includes(ROLES[id][0])).slice(0, lvl < 2 ? 3 : 5);
  const match = shuffle(near), secs = g?.tl ? g.sections.slice(0, 40) : (await quiet(lib('heads'), {}))[r.book]?.filter((h) => Math.abs(h[0] - r.ch) < 3).map(([ch, from, to, title]) => ({ title, ch, from })) || [];
  const order = secs.length > 3 ? shuffle(secs.map((s, i) => ({ s, i }))).slice(0, 4) : [], right = [...order].sort((x, y) => x.i - y.i), verse = await quiet(textOf(parseRef(w.memoryVerse)), ''), letters = 'ABCDE';
  const line = `${GAP}${GAP}${GAP}${GAP}`;
  return { text: join(`# ${w.title}`, `**Name:** ${GAP}${GAP}   **Date:** ${GAP}`, `**Read:** ${w.scripture}`, `> ${clip(text, lvl < 2 ? 260 : 420)}`,
    blanks.length ? `## Fill in the blanks\n**Words to use:** ${shuffle(blanks.map((x) => x.word)).join(' · ')}\n\n${blanks.map((x, i) => `${i + 1}. ${x.t}`).join('\n')}` : '',
    match.length > 2 ? `## Who is who?\nWrite the right letter next to each name.\n\n${near.map((id, i) => `**${letters[i]}.** ${ROLES[id][1]}`).join('   ')}\n\n${match.map((id, i) => `${i + 1}. ${GAP} ${ROLES[id][0]}`).join('\n')}` : '',
    order.length && lvl > 1 ? `## What came first?\nNumber these from 1 to 4.\n\n${order.map(({ s }) => `- ${GAP} ${s.title.replace(/[“”]/g, '')}`).join('\n')}` : '',
    `## Think about it\n${(lvl < 2 ? w.discussion.slice(0, 1) : w.discussion.slice(0, 2)).map((q) => `**${q}**\n\n${line}\n\n${line}`).join('\n\n')}`,
    `## ${lvl < 4 ? 'Draw it' : 'Make it yours'}\n${lvl < 4 ? 'Draw your favorite part of the story here.' : 'Write a prayer, a poem or a picture of what this passage says to you.'}\n\n> \u00a0\n> \u00a0\n> \u00a0\n> \u00a0\n> \u00a0\n> \u00a0`,
    `## Memory verse\n${lvl < 2 ? 'Say it, then trace it with your finger:' : 'Copy it, and learn it by heart:'}\n\n**“${verse}”** (${w.memoryVerse})\n\n${line}\n\n${line}`,
    `---\n**For the teacher.** ${blanks.length ? `Blanks: ${blanks.map((x, i) => `${i + 1} ${x.word}`).join(', ')}. ` : ''}${match.length > 2 ? `Who is who: ${match.map((id, i) => `${i + 1} ${letters[near.indexOf(id)]}`).join(', ')}. ` : ''}${order.length && lvl > 1 ? `In order: ${right.map(({ s }) => s.title.replace(/[“”]/g, '')).join('; ')}.` : ''}`) };
}

// ---------- animated stories ----------
const VERB = 'said|replied|answered|asked|told|called(?: out)?|declared|cried(?: out)?|shouted|exclaimed|commanded|ordered|prayed|continued|announced|proclaimed|instructed|warned|inquired|insisted|demanded|confessed|responded|urged|begged|pleaded|spoke';
const NOT_NAMES = /^(?:Then|But|So|And|Now|When|After|He|She|They|It|I|You|We|Yet|For|Behold|Again|Suddenly|Immediately|Finally|Meanwhile|Others?|Some|One|Once|Therefore|However|While|As|At|In|On|If|The|This|That|These|Those|His|Her|Their|Truly|Amen)$/;
const FOLK = /(?:king|queen|angel|centurion|foreman|servants?|woman|women|man|men|boy|girl|child|prophet|priests?|widow|sailors|captain|crowds?|people|soldiers|guards?|disciples|shepherds|jailer|pharisees|scribes|elders|donkey|serpent|devil|leper|lepers|samaritan|father|mother|son|sons|brothers?|sisters?|daughters?|servant girl|commander|officers?|magi|israelites|spies|messengers?|master|owner|steward|neighbors)$/i;
// Who speaks a quotation. Only a sure answer counts: a name right before "said", or right after the quotation.
// Anything else ("he said") is left to the narrator, so that no words of Scripture end up in the wrong mouth.
function speakerOf(before, after, gospel, old, end) {
  const lead = leadOf(before, gospel, old); if (lead) return lead;
  if (/[.’]$/.test(end)) return null;
  const tail = after.match(new RegExp('^\\s*(?:([Tt]he LORD|[A-Z][a-z]+(?: [A-Z][a-z]+)?|[Tt]he [a-z]+(?: [a-z]+)?) (?:' + VERB + ')|(?:' + VERB + ') ([Tt]he LORD|[A-Z][a-z]+|[Tt]he [a-z]+))(?: to)?(?: (?:him|her|them|Him|me|[A-Z][a-z]+))?([.,])'));
  if (tail && /[?!]$/.test(end) && tail[3] !== '.') return null;
  if (tail) { const n = (tail[1] || tail[2]).trim(); if (/LORD/.test(n)) return { who: 'God', cut: tail[0].length }; if (/^[Tt]he /.test(n)) { if (FOLK.test(n)) return { who: cap(n.slice(4)), cut: tail[0].length }; } else if (!NOT_NAMES.test(n.split(' ')[0])) return { who: nameFor(n, gospel, old), cut: tail[0].length }; }
  return null;
}
const nameFor = (n, gospel, old) => (/^(?:the )?LORD$|^God$|^Lord GOD$/i.test(n) && !/^Lord$/.test(n) ? 'God' : n === 'Lord' ? (gospel ? 'Jesus' : old ? 'God' : null) : n);
function leadOf(before, gospel, old) {
  const lead = before.match(/[^.!?”]*$/)[0], m = [...lead.matchAll(new RegExp('\\b(?:' + VERB + ')\\b', 'g'))].at(-1); if (!m || !/[,:]\s*$/.test(lead)) return null;
  const pre = lead.slice(0, m.index).trimEnd().replace(/ (?:then|also|again|still|finally|immediately|at once|suddenly)$/, '');
  const hit = pre.match(/^(.*?)((?:the LORD|The LORD|[A-Z][A-Za-z]+(?: [A-Z][a-z]+)?|\b(?:[Tt]he|[Aa]n?|[Oo]ne|[Hh]is|[Hh]er) [a-z]+(?: [a-z]+)?))(?: [a-z]+(?: [a-z]+){0,6} and)?$/); if (!hit) return null;
  let [, start, n] = hit; if (/^(?:Then|But|So|And|Now) [A-Z]/.test(n)) { start += n.split(' ')[0] + ' '; n = n.split(' ').slice(1).join(' '); }
  if (/\b(?:angel|Angel) of $/.test(start) && /LORD|God/.test(n)) return { who: 'Angel', cut: 0 };
  if (/\b(?:of|to|from|with|by|before|unto|for|against|and|or)\s$/.test(start) || /’s?\s$/.test(start)) return null;
  if (/LORD/.test(n)) return { who: 'God', cut: 0 };
  if (n === 'He') return start && /[a-z,;]\s*$/.test(start) && (gospel || old) ? { who: gospel ? 'Jesus' : 'God', cut: 0 } : null;
  if (/^(?:the|an?|one|his|her) /i.test(n)) return FOLK.test(n) && !/^(?:his|her) /i.test(n) ? { who: cap(n.replace(/^\w+ /, '')), cut: 0 } : null;
  return NOT_NAMES.test(n.split(' ')[0]) ? null : { who: nameFor(n, gospel, old), cut: 0 };
}
// The text as beats, in the order of the Bible: { t } is told, { who, t } is spoken by somebody on the stage.
function beatsOf(text, book) {
  const gospel = ['MAT', 'MRK', 'LUK', 'JHN'].includes(book), old = BOOK_BY_ID[book].t === 'OT', out = []; let at = 0;
  const tell = (t) => { t = t.trim(); if (/[A-Za-z]/.test(t)) { const last = out.at(-1); if (last && !last.who) last.t += (/^[.,;!?”]/.test(t) ? '' : ' ') + t; else out.push({ t: t.replace(/^[.,;]\s*/, '') }); } };
  for (const m of text.matchAll(/“([^“”]+)”/g)) {
    if (m.index < at) continue;
    const said = speakerOf(text.slice(at, m.index) || '', text.slice(m.index + m[0].length, m.index + m[0].length + 90), gospel, old, m[1].trim()), last = out.at(-1), rest = text.slice(m.index + m[0].length), tag = rest.match(new RegExp('^\\s*(?:(?:[Tt]he )?[A-Za-z]+ )?(?:' + VERB + ')\\b[^.,“”]*([.,]?)')), tagged = !!tag && (/,$/.test(m[1]) || (/[?!]$/.test(m[1]) && tag[1] !== ','));
    const between = text.slice(at, m.index).trim();
    if (!said?.who) { if (last?.who && !between && last.open && !tagged) { last.t += ' ' + m[1]; last.open = false; } else tell(text.slice(at, m.index) + m[0]); at = m.index + m[0].length; continue; }
    tell(between.replace(/,$/, ':'));
    const after = m.index + m[0].length + said.cut, tail = text.slice(m.index + m[0].length, after); out.push({ who: said.who, t: said.cut && /,$/.test(tail) ? m[1] : m[1].replace(/,$/, '.'), open: !!said.cut }); at = after;
  }
  tell(text.slice(at)); return out.map(({ who, t }) => (who ? { who, t } : { t }));
}
const ALSO = { Paul: 'Saul', Peter: 'Simon', Abraham: 'Abram', Sarah: 'Sarai', Elisabeth: 'Elizabeth', Elias: 'Elijah', Jacob: 'Israel', Phebe: 'Phoebe' };
const HARD = /\b(?:prostitut\w*|harlots?|concubines?|rap(?:ed|ist)|adulter\w*|naked\w*|circumcis\w*|foreskins?|slept with|lay with|lie with|sexual\w*|dismember\w*|intestines|disembowel\w*|behead\w*|incest|sodom\w*|virginity|menstrua\w*|emission)\b/i;
const moralOf = (r, text) => { const u = UNITS.find((x) => overlaps(parseCode(x.ref), r)); if (u) return u.big; const t = themesIn(r.title + ' ' + text, r)[0]; return t && t.s >= 7 ? t.t.big : 'What does this story show us about God? What does it show us about ourselves?'; };
async function story(b) {
  const topic = String(b.topic || '').trim(), lvl = level(b.age), { r: spot, g } = await choose(topic), words = keywords(topic);
  if (!spot) throw new Error('That story was not found. Try a Bible story or passage, such as “Ruth” or “Luke 19:1-10”.');
  const own = STORIES.map((s) => ({ s, n: words.filter((w) => (s.title + ' ' + s.id).toLowerCase().includes(w)).length + (overlaps(parseRef(s.ref), spot) ? 2 : 0) })).filter((x) => x.n > 1).sort((x, y) => y.n - x.n)[0]; if (own) return { json: structuredClone(own.s) };
  let verses = await versesOf(spot, 'bsb'), size = 0; const keep = verses.findIndex((v) => (size += v.t.length) > 2900); if (keep > 4) verses = verses.slice(0, keep);
  if (lvl < 3 && verses.some((v) => HARD.test(v.t))) throw new Error('That passage has things in it that are hard for young children. Choose an older age group, or another story.');
  const first = verses[0], end = verses.at(-1), r = { ...spot, ch: first.ch, from: first.n, to: end.ch === first.ch ? end.n : 0, toCh: end.ch === first.ch ? 0 : end.ch }; r.label = end.ch === first.ch ? labelOf(r) : labelOf(spot);
  const here = await peopleIn(spot), people = await quiet(lib('people'), {}), whole = verses.map((v) => v.t).join(' '), home = placeOf(whole), gospel = ['MAT', 'MRK', 'LUK', 'JHN'].includes(spot.book), scenes = []; let part = [], long = 0;
  const flush = () => {
    if (!part.length) return; const text = part.map((v) => v.t).join(' '), beats = beatsOf(text, spot.book), told = beats.filter((x) => !x.who).map((x) => x.t).join(' ').replace(/“[^”]*”?/g, ' ');
    const on = here.people.map((x) => x.id).filter((id) => id !== '1324' && id !== '7400' && (id !== '905' || gospel)).map((id) => { const n = nameOf(id, people); return ALSO[n] && !new RegExp('\\b' + n + '\\b').test(told) ? ALSO[n] : n; }).filter((n) => { const k = told.search(new RegExp('\\b' + n.slice(0, Math.max(4, n.length - 2)))); return k >= 0 && !/\b(?:of|from|like|son|sons|father|brother|wife|that)\s$/.test(told.slice(0, k)); });
    const names = uniq([...beats.filter((x) => x.who).map((x) => x.who), ...on]).slice(0, 4), place = placeOf(text), sure = place !== 'field' && placeOf(text + ' ' + text, [home]) === place;
    scenes.push({ setting: labelOf({ book: spot.book, ch: part[0].ch, from: part[0].n, to: part.at(-1).ch === part[0].ch && part.at(-1).n !== part[0].n ? part.at(-1).n : 0 }), background: sure ? place : scenes.at(-1)?.background || home, characters: uniq([...names, ...castOf(told, [], 3).filter((x) => !/^(?:Man|Woman|Child)$/.test(x) || !names.length)]).slice(0, 5), narration: beats.filter((x) => !x.who).map((x) => x.t).join(' '), lines: beats.filter((x) => x.who).map((x) => ({ who: x.who, text: x.t })), beats }); part = []; long = 0;
  };
  let open = 0;
  for (const v of verses) { part.push(v); long += v.t.length; open += (v.t.match(/“/g) || []).length - (v.t.match(/”/g) || []).length; if (open < 0) open = 0; if (long > 300 && !open && /[.!?”’]$/.test(v.t)) flush(); }
  flush();
  const title = (spot.title || g?.title || r.label).replace(/[“”]/g, '');
  return { json: { title, ref: r.label, moral: moralOf({ ...r, title }, whole.replace(/\b(?:servants?|masters?)\b/gi, '')), scenes } };
}

async function wordsearch(b) {
  const topic = String(b.topic || '').trim(), ready = WORD_THEMES.find((t) => topic && (t.name.toLowerCase().includes(topic.toLowerCase()) || topic.toLowerCase().includes(t.id))); if (ready) return { json: { title: ready.name, words: ready.words, clue: `Read ${ready.ref} and look for these words.` } };
  const g = await ground(topic || 'the life of Jesus'), people = await quiet(lib('people'), {}), words = [], secs = g.sections.slice(0, 8);
  for (const s of secs) for (const x of (await peopleIn(s)).people) words.push(nameOf(x.id, people)); const text = (await Promise.all(secs.map((s) => quiet(textOf(s), '')))).join(' ');
  for (const w of KINDS_OF_WORDS.flat()) if (wordRe(w).test(text)) words.push(w);
  const list = uniq(words.map((w) => w.toUpperCase()).filter((w) => /^[A-Z]{3,10}$/.test(w))); return { json: { title: g.title, words: [...list.slice(0, 5), ...shuffle(list.slice(5))].slice(0, 12), clue: `Read ${labelOf(secs[0])} and look for these words.` } };
}

export async function teach(task, b = {}) {
  if (task === 'memory') return memory(b);
  if (task === 'quiz') { const n = Math.min(15, Math.max(3, +b.count || 8)), q = await questions(b.topic || b.ref || '', level(b.age), n); return { json: { ...q, title: b.topic ? `${q.title}: Quiz` : q.title } }; }
  if (task === 'trivia') return { json: await questions(b.topic, level(b.age), 10) };
  if (task === 'syllabus') return syllabus(b);
  if (task === 'weekly') return weekly(b);
  if (task === 'worksheet') return worksheet(b);
  if (task === 'story') return story(b);
  if (task === 'wordsearch') return wordsearch(b);
  throw new Error('Unknown teaching tool');
}
export { ground, AGES };

// The study library built into the app. It answers every study question on the device itself, without an account and
// without internet, from works that may be shared freely: the Tyndale Open Study Notes, Matthew Henry's Concise Commentary,
// Easton's Bible Dictionary, Nave's Topical Bible, OpenBible.info's cross references and the Theographic people and places.
// teacher.js (youth and children) and designer.js (event programs) are loaded only when they are needed.
import { lib, quiet, sum, cap, low, uniq, today, and, spell, sentences, clip, short, keywords, readRef, codeOf, labelFor, versesOf, textOf, partsOf, notesFor, henryFor, peopleIn, crossRefs,
  nameOf, person, place, peopleNamed, themesIn, themeFor, findRefs, labelOf, parseCode, BOOKS, BOOK_BY_ID, THEMES, fameIn } from './scholarkit.js';
import { lifeThemes } from './themes.js';
import { famous } from './famous.js';
import { ANSWERS } from './answers.js';
import { factFor } from './facts.js';
import { DEVOTIONS } from './devotions.js';
import { GUIDES } from './guides.js';
import { CANON } from './books.js';
import { BONDS, VOICE, ROLES } from './people.js';
import { customsIn, oldWordsIn, CUSTOMS, OLD_WORDS } from './words.js';
import { TIMELINES, timelineFor, whenAt, yearOf, DATE_NOTE } from './times.js';
import { searchBible } from './biblesearch.js';
import { file } from './bibledata.js';
import { placesNamed } from './places.js';
import { paint, castOf } from './art.js';

const NOTES = 'the Tyndale Open Study Notes', HENRY = 'Matthew Henry’s Concise Commentary', EASTON = 'Easton’s Bible Dictionary', NAVE = 'Nave’s Topical Bible';
const credit = (...names) => { const n = names.filter(Boolean); return n.length ? `\n\n---\n*From the study library inside this app: ${and(uniq(n))}.*` : ''; };
const quote = (text, ref) => `> “${String(text).replace(/^[“"]|[”"]$/g, '')}” (${ref})`;
const nice = (r) => r.label || labelOf(r);
const isOT = (r) => r.book && BOOK_BY_ID[r.book]?.t === 'OT';
const words = (s) => String(s).split(/\s+/).length;
const join = (...parts) => parts.flat().filter(Boolean).join('\n\n');

// Esther 11 and Daniel 13 (Catholic order) are kept with the Apocrypha.
function place66(r) {
  if (r?.book === 'EST' && r.ch > 10) return { ...r, canon: 'esther-add', book: undefined, ch: r.ch - 9 };
  if (r?.book === 'DAN' && r.ch > 12) return { ...r, canon: r.ch === 13 ? 'susanna' : 'bel', book: undefined, ch: 1 };
  return r;
}
async function passageOf(b) {
  const r = place66(b.ref ? readRef(b.ref) : null);
  if (!r) throw new Error('Choose a passage first.');
  const verses = await versesOf(r, 'kjv');
  if (!verses.length) throw new Error('That passage could not be found. Please check the chapter and verses.');
  return { r, verses, text: verses.map((v) => v.t).join(' '), label: b.ref && r.canon ? b.ref : nice(r) };
}
const verseMark = (r, n) => (r.toCh && r.toCh !== r.ch ? `${n.ch}:` : '') + (n.b && n.b !== n.a && n.b < 200 ? `${n.a}–${n.b}` : n.a || 'whole psalm');

// Whole sections (with their real first and last verse) that a passage touches.
async function sectionsOf(r) {
  const heads = (await quiet(lib('heads'), {}))[r.book] || [], a = r.from || 1, b = r.to || r.from || 999, last = r.toCh || r.ch;
  return heads.filter(([ch, x, y]) => ch >= r.ch && ch <= last && (ch > r.ch || y >= a) && (ch < last || (r.toCh ? x <= (r.to || 999) : x <= b)))
    .map(([ch, from, to, title]) => ({ ch, from, to, title, label: labelOf({ book: r.book, ch, from, to }) }));
}

// The notes that help most, in the order of the passage.
function bestNotes(notes, { max = 8, limit = 260 } = {}) {
  const all = notes.flatMap((n, i) => n.parts.map((t, k) => ({ n, i, k, t: clip(t, 330), wide: n.b - n.a > 3 })));
  const ranked = all.filter((x) => words(x.t) > 5).map((x) => ({ ...x, s: 4 - x.k * 1.2 + (x.wide ? .8 : 0) + (/\b(?:Jesus|Christ|Messiah|fulfill|promise|faith|covenant|gospel|Good News)/.test(x.t) ? .7 : 0) + (/^\*\*/.test(x.t) ? .4 : 0) - (words(x.t) < 9 ? 1.2 : 0) - (/^(?:These psalms|This (?:group|section|collection) of|The (?:next|following) psalms)/.test(x.t) ? 4 : 0) }));
  // spread over the passage: a note loses a little for each one already taken close by
  const out = []; let used = 0;
  while (out.length < max && ranked.length) {
    ranked.sort((x, y) => (y.s - sum(out.map((o) => (Math.abs(o.i - y.i) < 2 ? .7 : 0)))) - (x.s - sum(out.map((o) => (Math.abs(o.i - x.i) < 2 ? .7 : 0)))));
    const x = ranked.shift(); if (used + words(x.t) > limit && out.length > 2) continue;
    out.push(x); used += words(x.t);
  }
  return out.sort((x, y) => x.i - y.i || x.k - y.k);
}

// The sentences of Matthew Henry that speak to these words most directly.
function henryOn(paras, text, max = 520) {
  if (!paras.length) return '';
  const want = new Set(keywords(text).map((w) => w.slice(0, 6)));
  const best = paras.map((p) => {
    const list = sentences(p.text); let top = { s: -1, from: 0, to: 0 };
    for (let i = 0; i < list.length; i++) for (let k = i, len = 0; k < list.length; k++) {
      len += list[k].length + 1; if (len > max && k > i) break;
      const said = list.slice(i, k + 1).join(' '), hits = uniq(keywords(said).map((w) => w.slice(0, 6))).filter((w) => want.has(w)).length;
      const s = hits + (len > max * .55 ? 1.2 : 0) + (/\b(?:let us|we |our |Christ|God)\b/.test(said) ? .8 : 0) - (/^(?:But|And|This|These|They|He|She|It|His|Such|Yet|Thus|For) /.test(list[i]) && i ? .9 : 0);
      if (s > top.s) top = { s, from: i, to: k };
    }
    return { s: top.s, text: list.slice(top.from, top.to + 1).join(' ') };
  }).sort((a, b) => b.s - a.s)[0];
  return best.text.length > max * 1.5 ? clip(best.text, max) : best.text;
}

// "Purpose", "Author", "Date" and "Setting" of a book, from the study notes.
async function bookFacts(book) {
  const f = await quiet(lib(`notes/${book}`)), out = { title: '', intro: '' }; if (!f) return out;
  const blocks = String(f.sum || '').split('\n\n'); out.title = blocks[0] || '';
  for (let i = 1; i < blocks.length - 1; i++) if (/^(Purpose|Author|Date|Setting)s?$/.test(blocks[i])) out[blocks[i].toLowerCase().replace(/s$/, '')] = spell(blocks[i + 1]);
  const paras = String(f.intro || '').split('\n\n'), at = paras.findIndex((p) => /^(?:Setting|Historical Situation|Occasion|Date and Occasion)/.test(p) && p.length < 50);
  out.lead = spell(paras.find((p) => p.length > 60) || ''); out.setting2 = at >= 0 ? spell(paras[at + 1] || '') : '';
  const who = paras.findIndex((p) => /^Author/.test(p) && p.length < 50); out.author2 = who >= 0 ? spell(paras[who + 1] || '') : '';
  return out;
}
const TODAY_WORDS = async (r) => { const v = await quiet(versesOf(r, 'bsb'), []); return v.map((x) => x.t).join(' '); };

// ---------- one passage ----------
async function explain(b) {
  const p = await passageOf(b), { r } = p;
  if (r.canon) return { text: writing(r, p.label) };
  const [secs, notes, henry, refs, people] = await Promise.all([sectionsOf(r), notesFor(r), henryFor(r), crossRefs(r, 4, { nt: isOT(r) }), quiet(lib('people'), {})]);
  const who = await peopleIn(r), one = secs[0], little = p.verses.length <= 4;
  const names = who.people.filter((x) => !['1324', '7400'].includes(x.id)).slice(0, 5).map((x) => nameOf(x.id, people));
  const happens = [];
  if (secs.length === 1) {
    const outline = henry.outline.filter((o) => o.title && !/^Chapter/i.test(o.title)).slice(0, 3).map((o) => o.title.replace(/\.$/, ''));
    happens.push(`${little ? (p.verses.length > 1 ? 'These verses are' : 'This verse is') + ' part of' : 'This is'} **${one.title}** (${one.label})${outline.length === 1 && outline[0].toLowerCase() !== one.title.toLowerCase() ? `. Matthew Henry calls it: *${outline[0]}*` : ''}.`);
  } else if (secs.length > 1) happens.push(`${nice(r)} has ${secs.length} parts:\n${secs.slice(0, 9).map((s) => `- **${s.from}–${s.to}** ${s.title}`).join('\n')}`);
  if (little) { const now = await TODAY_WORDS(r); if (now) happens.push(`**In today’s English** (Berean Standard Bible): “${now.replace(/^[“"]|[”"]$/g, '')}”`); }
  else if (names.length > 1) happens.push(`**People here:** ${and(names)}.`);
  const near = bestNotes(notes, little ? { max: 5, limit: 230 } : { max: secs.length > 2 ? 9 : 7, limit: 290 });
  const old = oldWordsIn(p.text, 5), customs = customsIn(p.text, little ? 2 : 3);
  const said = henryOn(henry.paras, p.text, little ? 420 : 560), first = themesIn(p.text, r)[0], sure = first && (first.s >= 6 || (first.hits > 2 && p.verses.length < 15));
  const asks = sure ? first.t.ask.filter((q) => !/\d/.test(q)).slice(0, 2) : [];
  const text = join(
    `### What is happening`, happens,
    near.length ? `### A closer look\n${near.map((x) => `- **${verseMark(r, x.n)}** ${x.t}`).join('\n')}` : '',
    old.length || customs.length ? `### Words to know\n${[...old.map((w) => `- **${w.word}:** ${w.meaning}`), ...customs.map((w) => `- **${w.word}:** ${w.meaning}`)].join('\n')}` : '',
    said ? `### Matthew Henry on this passage\n> ${said}` : '',
    refs.length ? `### ${isOT(r) && refs.every((x) => !isOT(x.r)) ? 'Where the New Testament picks it up' : 'It connects with'}\n${refs.slice(0, 4).map((x) => `- **${x.ref}** ${short(x.text, 170)}`).join('\n')}` : '',
    `### Think about it\n${uniq([...asks, 'What does this passage show you about God?', 'What is one thing you can do this week because of it?']).slice(0, 2).map((q) => `- ${q}`).join('\n')}`);
  return { text: text + credit(near.length && NOTES, said && HENRY) };
}

async function context(b) {
  const p = await passageOf(b), { r } = p;
  if (r.canon) return { text: writing(r, p.label) };
  const [facts, who, people, places, notes, dict] = await Promise.all([bookFacts(r.book), peopleIn(r), quiet(lib('people'), {}), quiet(lib('places'), {}), notesFor(r), quiet(lib('dictionary'), {})]);
  const name = BOOK_BY_ID[r.book].name, when = r.book === 'PSA' ? '' : whenAt(r.book, r.ch, r.from || 1), letter = /^(?:ROM|[12]CO|GAL|EPH|PHP|COL|[12]TH|[12]TI|TIT|PHM|HEB|JAS|[12]PE|[123]JN|JUD)$/.test(r.book);
  const ids = who.people.filter((x) => !['1324', '905', '7400'].includes(x.id)).slice(0, 5), folk = await Promise.all(ids.map((x) => person(x.id, people, 210)));
  const spots = (await Promise.all(who.places.slice(0, 4).map((x) => place(x.id, places, 190)))).filter((x) => x?.text && x.text.length > 30).slice(0, 3);
  const history = notes.flatMap((n) => n.parts.map((t) => ({ n, t }))).filter((x) => /\b(?:ancient|custom|culture|cultural|Roman|Greek|century|archaeolog|in those days|first-century|Near East|traditional|typically|Jewish (?:law|teachers|leaders|custom|tradition|people)|rabbi|empire|province|soldiers|wealthy|miles|kilometers|village|city of|coins?|worth)\b/i.test(x.t) && words(x.t) > 9)
    .sort((x, y) => (y.t.match(/\b(?:ancient|custom|cultur|Roman|century|Near East)/gi) || []).length - (x.t.match(/\b(?:ancient|custom|cultur|Roman|century|Near East)/gi) || []).length).slice(0, 5).sort((x, y) => x.n.ch - y.n.ch || x.n.a - y.n.a);
  const customs = customsIn(p.text, 5), extra = customs.length ? [] : easton(p.text, dict).slice(0, 2);
  const text = join(
    `### The book of ${name}`,
    [facts.purpose && `**Why it was written:** ${facts.purpose.replace(/\.$/, '')}.`, facts.author && `**Author:** ${facts.author.replace(/\.$/, '')}.`, facts.date && `**Date of the book:** ${facts.date.replace(/\.$/, '')}.`, facts.setting && `**Setting:** ${facts.setting.replace(/\.$/, '')}.`].filter(Boolean).join('\n\n'),
    facts.setting2 ? `### What was going on\n${clip(facts.setting2, 460)}` : facts.lead ? `### What was going on\n${clip(facts.lead, 420)}` : '',
    when && !letter ? `**When this took place:** ${when}.` : '',
    history.length ? `### Background to the verses\n${history.map((x) => `- **${verseMark(r, x.n)}** ${clip(x.t, 300)}`).join('\n')}` : '',
    folk.length ? `### People\n${folk.map((x) => `- **${x.name}** (${low(x.role)}): ${clip(x.text, 220)}`).join('\n')}` : '',
    spots.length ? `### Places\n${spots.map((x) => `- **${x.name}:** ${x.text}`).join('\n')}` : '',
    customs.length || extra.length ? `### Customs and words\n${[...customs, ...extra].map((x) => `- **${x.word}:** ${x.meaning}`).join('\n')}` : '',
    /unknown|debated|uncertain|disagree|some scholars|traditional/i.test(`${facts.author} ${facts.date} ${facts.author2}`) && facts.author2 ? `### Where scholars differ\n${clip(facts.author2, 420)}` : '');
  return { text: text + credit(NOTES, folk.length || extra.length ? EASTON : '') };
}
// Dictionary entries for words that stand in a text.
function easton(text, dict) {
  return uniq((text.match(/\b[a-z]{5,}\b/g) || [])).map((w) => { const k = cap(w), e = dict[k] || dict[k.replace(/s$/, '')]; return e && e.length > 80 && !/^See/.test(e) ? { word: dict[k] ? k : k.replace(/s$/, ''), meaning: clip(spell(e), 200), n: e.length } : null; }).filter(Boolean).sort((a, b) => b.n - a.n);
}

const MUST = /\b(?:let us|we (?:must|should|ought|need|may)|believers? (?:must|should|ought)|learn|may we|let (?:all|every|none|no one|the)|those who|it is good|our duty)\b/i;
async function application(b) {
  const p = await passageOf(b), { r } = p, th = themeFor(p.text, r), second = themesIn(p.text, r).find((x) => x.t !== th)?.t;
  if (r.canon) return { text: writing(r, p.label) };
  const henry = await henryFor(r), counsel = henry.paras.flatMap((x) => sentences(x.text)).filter((s) => MUST.test(s) && words(s) > 7 && words(s) < 48);
  const near = counsel.map((s) => ({ s, k: keywords(s).filter((w) => p.text.toLowerCase().includes(w.slice(0, 5))).length })).sort((x, y) => y.k - x.k).slice(0, 2).map((x) => x.s);
  const key = strongVerse(p.verses, th, { book: r.book, fame: await fameIn(r.book) }), steps = [...th.do, ...(second ? [second.do[0]] : []), `Learn one verse of this passage by heart: ${labelOf({ ...r, ch: key.ch, from: key.n, to: 0, toCh: 0 })}.`].slice(0, 5);
  const asks = [...th.ask, 'Who could walk this out with you, and ask you how it went?', 'What would change at home if you lived this verse?'];
  return { text: join(
    `### The heart of it\n${th.big}`, quote(short(key.t, 260), labelOf({ ...r, ch: key.ch, from: key.n, to: 0, toCh: 0 })),
    near.length ? `### Wise counsel\n${near.map((s) => `> ${s}`).join('\n>\n')}` : '',
    `### Live it out this week\n${steps.map((s, i) => `${i + 1}. **${s}**\n   *Ask yourself:* ${asks[i]}`).join('\n')}`,
    `### Closing prayer\n${prayerWords(th)}`) + credit(near.length && HENRY) };
}
const prayerWords = (th, more = '') => `Heavenly Father, ${/^(?:I|You|God|Lord|Holy|Jesus|Thank|Thy)\b/.test(th.pray) ? th.pray : low(th.pray)}${more ? ` ${more}` : ''} In the name of Jesus, Amen.`.replace(/Heavenly Father, Holy Spirit, You/, 'Holy Spirit, You').replace(/ In the name of Jesus, Amen\.$/, / Amen\.$/.test(th.pray) ? '' : ' In the name of Jesus, Amen.');
// The verse that carries a passage: one of the theme's own verses, else one with many of its words.
function strongVerse(verses, th, { book = '', fame = () => 0 } = {}) {
  const own = book && verses.find((v) => th.verses.some((c) => { const x = parseCode(c); return x.book === book && x.ch === v.ch && v.n >= x.from && v.n <= (x.to || x.from); }) && new RegExp(th.match.source, 'i').test(v.t));
  if (own) return own;
  return [...verses].map((v) => ({ ...v, s: Math.min(3, (v.t.match(new RegExp(th.match.source, 'gi')) || []).length) * 2 + Math.min(16, fame(v) / 20) + (/\b(?:God|LORD|Lord|Jesus|Christ|love|believe|shall|faith|grace)\b/.test(v.t) ? 1 : 0) + (v.t.length > 60 && v.t.length < 230 ? 1.2 : 0) - (/\bbegat\b|\bsons? of\b.*\bsons? of\b/.test(v.t) ? 3 : 0) })).sort((a, b) => b.s - a.s)[0];
}

async function crossrefs(b) {
  const p = await passageOf(b);
  if (p.r.canon) {
    const refs = uniq(findRefs(`${GUIDES[p.r.canon]?.bible || ''} ${GUIDES[p.r.canon]?.what || ''}`).filter((x) => x.book), (x) => x.label);
    return { json: { refs: (await Promise.all(refs.slice(0, 8).map(async (x) => ({ ref: x.label, why: short(await quiet(textOf(x), ''), 170) })))).filter((x) => x.why) } };
  }
  const refs = await crossRefs(p.r, 10);
  if (!refs.length) { const th = themeFor(p.text, p.r); return { json: { refs: await Promise.all(th.verses.slice(0, 6).map(async (c) => ({ ref: labelFor(c), why: short(await textOf(c), 170) }))) } }; }
  return { json: { refs: refs.map((x) => ({ ref: x.ref, why: short(x.text, 190) })) } };
}

// Enoch, the Apocrypha and the other ancient writings: a short guide instead of a commentary.
function writing(r, label) {
  const g = GUIDES[r.canon], c = CANON.find((x) => x.id === r.canon); if (!g) return `**${label}** is not part of the 66 books. Read it as background, and test it by the Scriptures.`;
  const here = g.inside.find((line) => { const m = line.match(/chapters? (\d+)(?:\D+(\d+))?/i); return m && r.ch >= +m[1] && r.ch <= +(m[2] || m[1]); });
  return join(`### ${label}`, here ? `You are in this part of the book: **${here}**.` : '', `### What it is\n${g.what}`, `### What is inside\n${g.inside.map((x) => `- ${x}`).join('\n')}`, `### How it touches the Bible\n${g.bible}`, `### Read with care\n${g.care}`, c?.title ? `*${c.title} is not one of the 66 books of the Protestant Bible.*` : '');
}
async function canon(b) {
  const want = String(b.title || '').toLowerCase(), c = CANON.find((x) => x.title.toLowerCase() === want) || CANON.find((x) => want && x.title.toLowerCase().includes(want)), g = GUIDES[c?.id];
  if (!g) throw new Error('There is no guide for that writing.');
  return { text: join(`# ${c.title}`, `### What it is\n${g.what}`, `### What is inside\n${g.inside.map((x) => `- ${x}`).join('\n')}`, `### How it touches the Bible\n${g.bible}`, `### Read with care\n${g.care}`, `### Where to start\n${g.start.replace(/\.?$/, '.')}`) };
}

// ---------- sermon outlines ----------
const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
const CLOSE = {
  funeral: ['He got up, and because He lives we shall live also. Weeping may endure for a night, but joy cometh in the morning. There is a city where there is no more death, neither sorrow, nor crying, and one of these mornings we shall see Him as He is.', 'REV 21:4'],
  wedding: ['Many waters cannot quench love. What God joins, God is able to keep. Long after the flowers have faded and the music has stopped, His mercy will still be new every morning in this house.', 'SNG 8:7'],
  youth: ['The same God who stood by David in the valley, by Daniel in the den and by Esther in the palace is standing by you in the hallway on Monday morning. You are not too young. He is not too far. Get up and go with Him!', '1TI 4:12'],
  revival: ['He can do it again! The fire that fell on Carmel has not gone out. The Spirit that filled the upper room has not run dry. If you want Him, call Him. If you have wandered, come home. The Father is already running down the road.', '2CH 7:14'],
  sunday: ['They hung Him high and they stretched Him wide. He dropped His head and died. They laid Him in a borrowed tomb, and it was only borrowed, because early, early Sunday morning, He got up with all power in His hands. And because He got up, I can get up!', 'MAT 28:18'],
};
// The short phrases of a verse, as preachers have always used them for points.
function phrases(text) {
  const out = []; let now = '';
  for (const bit of String(text).replace(/\s+/g, ' ').split(/(?<x>[,;:.!?])\s+/).filter((x) => x)) { if (/^[,;:.!?]$/.test(bit)) { if (words(now) >= 4) { out.push(now); now = ''; } else now += bit === '.' || bit === ';' || bit === ':' ? ',' : bit; } else now = now ? `${now} ${bit}` : bit; }
  if (now) { if (words(now) >= 3) out.push(now); else if (out.length) out[out.length - 1] += `, ${now}`; }
  return out.map((x) => x.replace(/^[“"‘']|[”"’'.,;:!?]+$/g, '').replace(/^(?:And|For|But|Then|Now|So) (?=[a-z])/, '').trim()).filter(Boolean);
}
const lead = (text) => { const list = phrases(text).filter((x) => words(x) >= 3 && words(x) <= 13); return list.find((x) => /\b(?:God|LORD|Lord|Jesus|Christ|love|fear not|believe|I am|shall|faith)\b/.test(x)) || list[0] || short(text, 70); };

// Two to four movements: the parts of the passage, or the phrases of a short text.
async function movements(r, verses, n) {
  const outline = (await henryFor(r)).outline.filter((o) => o.title), secs = await partsOf(r);
  if (verses.length <= 3) {
    const list = verses.flatMap((v) => phrases(v.t).map((t) => ({ title: `“${cap(t)}”`, verses: [v] }))).filter((x) => words(x.title) > 2);
    while (list.length > n) { const k = list.reduce((m, x, i) => (i < list.length - 1 && words(x.title) + words(list[i + 1].title) < words(list[m].title) + words(list[m + 1].title) ? i : m), 0); list.splice(k, 2, { title: `${list[k].title.replace(/”$/, '')}, ${low(list[k + 1].title.replace(/^“/, ''))}`, verses: uniq([...list[k].verses, ...list[k + 1].verses]) }); }
    if (list.length > 1) return list;
  }
  const cut = secs.length >= 2 && secs.length <= n + 1 ? secs.map((s) => ({ title: s.title.replace(/ \(continued\)$/, ''), ch: s.ch, from: s.from, to: s.to })) : outline.length >= 2 ? outline.map((o) => ({ title: o.title.replace(/\.$/, ''), ch: o.ch, from: o.from, to: o.to })) : null;
  let list = cut?.map((c) => ({ title: c.title, verses: verses.filter((v) => v.ch === c.ch && v.n >= c.from && v.n <= c.to) })).filter((c) => c.verses.length);
  if (!list || list.length < 2) {      // one scene: beginning, middle and end, each named by its own words
    const k = Math.min(n, 3, Math.floor(verses.length / 2) || 1), size = verses.length / k, fame = await fameIn(r.book);
    list = Array.from({ length: k }, (_, i) => verses.slice(Math.round(i * size), Math.round((i + 1) * size))).map((v) => ({ title: `“${cap(lead(strongVerse(v, themeFor(v.map((x) => x.t).join(' ')), { book: r.book, fame }).t))}”`, verses: v }));
  }
  while (list.length > n) { const k = list.reduce((m, x, i) => (i < list.length - 1 && x.verses.length + list[i + 1].verses.length < list[m].verses.length + list[m + 1].verses.length ? i : m), 0); list.splice(k, 2, { title: `${list[k].title}; ${low(list[k + 1].title)}`, verses: [...list[k].verses, ...list[k + 1].verses] }); }
  return list;
}
const spanOf = (r, v) => labelOf({ book: r.book, ch: v[0].ch, from: v[0].n, to: v.at(-1).ch === v[0].ch && v.at(-1).n !== v[0].n ? v.at(-1).n : 0 });

async function sermon(b) {
  let passage = b;
  if (!b.ref) { const t = themesIn(b.topic || '')[0]?.t || THEMES[0]; passage = { ref: labelFor(t.verses[0]) }; }
  const p = await passageOf(passage), { r } = p;
  if (r.canon) return { text: join('**Preach from the Scriptures.** This writing is not one of the 66 books, so use it only as background. Here is a guide to it.', writing(r, p.label)) };
  const kind = /funeral|homegoing/i.test(b.audience) ? 'funeral' : /wedding/i.test(b.audience) ? 'wedding' : /youth/i.test(b.audience) ? 'youth' : /revival/i.test(b.audience) ? 'revival' : 'sunday', study = /bible study/i.test(b.audience);
  const own = themesIn(`${b.topic || ''} ${b.topic || ''}`)[0]?.t, th = own || (kind === 'funeral' ? THEMES.find((t) => t.id === (/\b(?:risen|resurrection|heaven|live)\b/.test(p.text) ? 'resurrection' : 'comfort')) : null) || themeFor(p.text, r);
  const n = /45/.test(b.length) ? 4 : 3, moves = await movements(r, p.verses, n), notes = await notesFor(r), henry = await henryFor(r), refs = await crossRefs(r, 9), secs = await sectionsOf(r), facts = await bookFacts(r.book);
  const title = b.topic && words(b.topic) <= 12 ? b.topic.trim() : th.say.replace(/\.$/, '');
  const fame = await fameIn(r.book), key = strongVerse(p.verses, th, { book: r.book, fame }), keyRef = labelOf({ ...r, ch: key.ch, from: key.n, to: 0, toCh: 0 });
  const other = themesIn(p.text, r).filter((x) => x.s >= 6 || x.hits > 3).map((x) => x.t).filter((t) => t !== th), when = whenAt(r.book, r.ch, r.from || 1), usedNotes = new Set(), points = [];
  for (const [i, m] of moves.entries()) {
    const inside = notes.filter((x) => m.verses.some((v) => v.ch === x.ch && v.n >= (x.a || 1) && v.n <= (x.b || x.a || 1)) && !usedNotes.has(x)), pickd = bestNotes(inside, { max: study ? 4 : 2, limit: study ? 150 : 90 }); pickd.forEach((x) => usedNotes.add(x.n));
    const v = strongVerse(m.verses, th, { book: r.book, fame }), t = i ? other[i - 1] || th : th, support = refs.filter((x) => m.verses.some((q) => q.ch === x.for.ch && q.n === x.for.v)).concat(refs).find((x) => !points.some((q) => q.includes(x.ref)));
    const counsel = henry.paras.filter((x) => m.verses.some((q) => q.ch === x.ch && q.n >= x.from && q.n <= x.to)).flatMap((x) => sentences(x.text)).find((s) => MUST.test(s) && words(s) < 40 && !points.some((q) => q.includes(s)));
    points.push(join(`## ${ROMAN[i]}. ${m.title} (${spanOf(r, m.verses).replace(/^.* (?=\d+(?::|$))/, '')})`,
      `**Read:** ${quote(short(v.t, 240), labelOf({ ...r, ch: v.ch, from: v.n, to: 0, toCh: 0 })).slice(2)}`,
      pickd.length ? `**Make it plain:**\n${pickd.map((x) => `- ${x.t}`).join('\n')}` : '',
      support ? `**Scripture says amen:** ${support.ref}, “${short(support.text, 170)}”` : '',
      `**Picture it:** ${(i < th.pic.length ? th.pic : t.pic)[i % 3]}`,
      counsel ? `**An old voice:** “${counsel}” (Matthew Henry)` : '',
      `**Bring it home:** ${(i ? t : th).do[i % 3]}`));
  }
  const [shout, shoutRef] = CLOSE[kind], people = await quiet(lib('people'), {}), folk = (await peopleIn(r)).people.filter((x) => !['1324', '7400'].includes(x.id)).slice(0, 4).map((x) => nameOf(x.id, people));
  const text = join(`# ${title}`,
    `**Text:** ${nice(r)}  \n**For:** ${b.audience || 'Sunday congregation'}, about ${b.length || '30 minutes'}  \n**Big idea:** ${th.big}`,
    quote(short(key.t, 320), keyRef),
    `## Introduction`, `**Open with:** ${th.hook}`,
    `**Set the scene:** ${secs[0] ? `${secs.length > 1 ? 'Our text runs through' : 'Our text is'} *${and(secs.slice(0, 3).map((s) => s.title))}*` : `Our text is ${nice(r)}`}${folk.length > 1 ? `, with ${and(folk)}` : ''}${when && !/date uncertain|Songs/.test(when) ? ` (${when})` : ''}.${facts.purpose ? ` The purpose of ${BOOK_BY_ID[r.book].name}: ${low(facts.purpose).replace(/\.$/, '')}.` : ''}`,
    `**Call and response:** “${th.say.replace(/\.$/, '')}!”`,
    points,
    study ? `## Talk it over\n${[...th.ask, 'What verse in this passage would you like to understand better?'].map((q, i) => `${i + 1}. ${q}`).join('\n')}` : '',
    `## Celebration`, shout, quote(short(await textOf(shoutRef), 260), labelFor(shoutRef)),
    kind === 'wedding' ? `## Charge to the couple\nLove each other in front of us today, and love each other when nobody is looking. Pray together before you sleep, forgive before the sun goes down (Ephesians 4:26), and keep Christ at the center of your home.` :
      `## Invitation\nThe doors of the church are open. ${quote(short(await textOf('ROM 10:9'), 260), 'Romans 10:9').slice(2)} If you have never trusted Him, come. If you need a church home, come. If you just need prayer, come. He will not turn you away (John 6:37).`,
    `## More Scriptures to use\n${refs.slice(0, 7).map((x) => `- **${x.ref}** ${short(x.text, 120)}`).join('\n')}`);
  return { text: text + credit(NOTES, HENRY) };
}

// ---------- prayer, devotion and comfort ----------
const HURT = ANSWERS.filter((a) => /too heavy|hurting you/.test(a.title));
const crisis = (text) => HURT.find((a) => a.match.every((re) => re.test(text || '')));

async function devotional(b) {
  const list = DEVOTIONS[b.mood] || DEVOTIONS.Hopeful, d = list[today() % list.length], help = crisis(`${b.note || ''}`), th = b.note ? themesIn(b.note)[0]?.t : null;
  const verse = await textOf(d.ref), more = th && !d.ref.startsWith(th.verses[0].slice(0, 6)) ? `### For what you shared\n${th.big}\n\n${quote(short(await textOf(th.verses[today() % Math.min(4, th.verses.length)]), 240), labelFor(th.verses[today() % Math.min(4, th.verses.length)]))}` : '';
  return { text: join(help ? help.text : '', help ? '---' : '', `# ${d.title}`, quote(verse, labelFor(d.ref)), d.text, more, `### Prayer\n${d.pray}`, `### One small step for today\n${d.step}`) };
}

const KIN = 'mother|mom|mama|father|dad|daddy|parents|son|sons|daughter|daughters|child|children|kids|baby|husband|wife|brother|sister|grandmother|grandma|grandfather|grandpa|grandson|granddaughter|grandchildren|grandbaby|aunt|uncle|cousin|niece|nephew|friend|friends|neighbor|neighbors|family|pastor|church|coworker|boss|teacher|boyfriend|girlfriend|fiance|fiancé|partner|in-laws|classmates?|co-workers?|roommate';
const HEADS = { adoration: 'worship', praise: 'worship', confession: 'repentance', confess: 'repentance', thanksgiving: 'thanks', supplication: 'prayer', petition: 'prayer', intercession: 'prayer', surrender: 'obedience', listen: 'presence' };
async function prayer(b) {
  const said = String(b.topic || '').trim(); if (!said) throw new Error('Tell me what you would like to pray about.');
  const help = crisis(said), step = said.match(/^([A-Z][a-z]+)\s*\(([^)]*)\)\s*/), own = step ? said.slice(step[0].length).trim() : said;
  const found = themesIn(own || said).map((x) => x.t), first = step && HEADS[step[1].toLowerCase()] ? THEMES.find((t) => t.id === HEADS[step[1].toLowerCase()]) : null;
  const th = first || found[0] || THEMES.find((t) => t.id === 'prayer'), second = found.find((t) => t !== th);
  const who = own.match(new RegExp(`\\bmy ((?:\\w+ )?(?:${KIN}))\\b(?:,? ([A-Z][a-z]+))?`, 'i')) || own.match(new RegExp(`\\b(?:for|our) ((?:\\w+ )?(?:${KIN}))\\b`, 'i')), called = who?.[2] && !/^(?:Who|That|Is|Has|Was|And|To|God|Lord)$/.test(who[2]) ? ` ${who[2]}` : '';
  const lift = who ? `I lift up ${/^\s*(?:for|our)/i.test(who[0]) && !/my/i.test(who[0]) ? 'our' : 'my'} ${who[1].toLowerCase()}${called} to You. You know them by name, and You love them more than I do. Be near them today, and give them what they need.` : '';
  const parts = sentences(th.pray), also = second ? sentences(second.pray).slice(0, 3).join(' ') : '', body = second ? parts.slice(0, Math.max(3, parts.length - 2)).join(' ') : parts.join(' ');
  const ref = th.verses[today() % Math.min(5, th.verses.length)], ref2 = second?.verses[0];
  const open = /^Holy Spirit/.test(body) ? '' : 'Heavenly Father, ', start = open && !/^(?:I|You|God|Lord|Holy|Jesus|Thank|Thy|Christ)\b/.test(body) ? low(body) : body;
  return { text: join(help ? help.text : '', help ? '---' : '', `${open}${start}`, lift, also, 'I trust You with the answer and with the timing. Not my will, but Thine, be done. In the name of Jesus, Amen.',
    '### Pray these words back to God', quote(await textOf(ref), labelFor(ref)), ref2 ? quote(await textOf(ref2), labelFor(ref2)) : '') };
}

// ---------- questions ----------
const stemOf = (w) => w.toLowerCase().replace(/['’]s$/, '').replace(/(?:ies)$/, 'y').replace(/(?:ing|ed|es|s|eth)$/, '').slice(0, 9);
let sectionList = null;
// Finds the story a question is about: "why did Jesus wash the disciples' feet" -> John 13:1–17.
async function findStory(text, min = 2) {
  if (!sectionList) {
    const heads = await quiet(lib('heads'), {}), seen = new Map(); sectionList = [];
    for (const [book, list] of Object.entries(heads)) for (const [ch, from, to, title] of list) { const w = uniq((title.match(/[A-Za-z’'-]{3,}/g) || []).filter((x) => !/^(?:the|and|for|from|with|his|her|its|who|that|into|are|you|your|them|their|of)$/i.test(x)).map(stemOf)); w.forEach((x) => seen.set(x, (seen.get(x) || 0) + 1)); sectionList.push({ book, ch, from, to, title, w }); }
    for (const s of sectionList) s.weight = s.w.map((x) => Math.log(sectionList.length / (seen.get(x) || 1)));
  }
  const same = { wash: ['cleans'], feed: ['fed'], fed: ['feed'], water: ['sea'], whale: ['fish'], lost: ['prodigal'], money: ['silver', 'riche'], kill: ['murder', 'death', 'kill', 'martyr', 'behead'], die: ['death'], died: ['death'], born: ['birth'], heal: ['heal'], calm: ['calm'], storm: ['storm'], marry: ['wedd', 'wife'], wine: ['wedd', 'cana'], rais: ['resurrect', 'rais'], rose: ['resurrect'], temptation: ['tempt'], sell: ['sold'], sold: ['sell'], run: ['flee', 'flight', 'escap'], ran: ['flee', 'flight'], escape: ['flee', 'flight'], cross: ['crucifix'], eat: ['fruit', 'food'], fight: ['battle', 'defeat', 'war'], cry: ['weep', 'mourn'], wept: ['weep'], angry: ['anger'], mad: ['anger'], fire: ['furnace', 'fiery'], prison: ['imprison', 'jail'], jail: ['imprison', 'prison'], leprosy: ['leper'], blind: ['blind'], build: ['built', 'build'], built: ['build'], wall: ['wall'], sick: ['heal'], baby: ['birth'], salt: ['pillar'], pillar: ['sodom'] };
  const ask = uniq((String(text).match(/[A-Za-z’'-]{3,}/g) || []).map(stemOf).filter((w) => !/^(?:the|and|for|was|were|did|does|do|why|how|what|when|where|who|which|bible|story|about|tell|mean|happen|with|from|say|said|god|his|her|him|she|they|their|that|this|have|has|had|get|got|got|a|in|of|to)$/.test(w)));
  const wide = new Set([...ask, ...ask.flatMap((w) => same[w] || [])]);
  const hits = sectionList.map((s) => { const got = s.w.map((w, i) => ([...wide].some((a) => a === w || (a.length > 4 && w.startsWith(a)) || (w.length > 4 && a.startsWith(w))) ? s.weight[i] : 0)); const n = got.filter(Boolean).length; return { ...s, n, rare: got.some((g) => g > 6.6), s: sum(got) * (0.5 + n / Math.max(1, s.w.length) / 2) }; }).filter((s) => s.n >= min || s.rare || (s.n === s.w.length && s.n > 0 && s.s > 5));
  hits.sort((a, b) => b.s - a.s || BOOKS.findIndex((x) => x.id === a.book) - BOOKS.findIndex((x) => x.id === b.book));
  const f = famous(text); if (!f) return hits;      // the story people call by this name comes first
  return [{ book: f.book, ch: f.ch, from: f.from, to: f.to, title: f.title, n: 9, rare: true, known: true, s: (hits[0]?.s || 0) + 20 }, ...hits.filter((h) => h.book !== f.book || h.ch !== f.ch || h.from !== f.from)];
}

async function aboutPerson(id, people) {
  const x = await person(id, people, 420), p = people[id], tl = TIMELINES.find((t) => t.match.test(`the life of ${x.name}`)), more = x.profile ? x.profile.text.split('\n\n').slice(0, 9) : [];
  const life = more.length ? spell(more.filter((t) => !/^“/.test(t)).slice(0, 5).join('\n\n')) : '';
  const kin = [p?.f && `father: ${nameOf(p.f, people)}`, p?.m && `mother: ${nameOf(p.m, people)}`, p?.w?.length && `married to: ${and(p.w.slice(0, 4).map((k) => nameOf(k, people)))}`, p?.c?.length && `children: ${and(p.c.slice(0, 8).map((k) => nameOf(k, people)))}`].filter(Boolean);
  const events = tl ? tl.list.slice(0, 12).map((e) => `- **${e.title}** (${e.r.label})`) : [], bonds = BONDS.filter(([a, b]) => String(a) === id || String(b) === id).slice(0, 5).map(([a, b]) => nameOf(String(a) === id ? b : a, people));
  return join(`### ${x.name}: ${low(x.role)}`, x.text, x.meaning ? `The name means “${x.meaning}”.` : '', kin.length ? `**Family:** ${kin.join('; ')}.` : '',
    events.length ? `### The story, step by step\n${events.join('\n')}` : life ? `### More about ${x.name}\n${clip(life, 900)}` : '',
    bonds.length ? `**See also:** ${and(uniq(bonds))}.` : '', x.ref ? `First named in ${x.ref}.` : '') + credit(x.profile && NOTES, !x.profile && EASTON);
}

async function aboutBook(b) {
  const f = await bookFacts(b.id), g = await quiet(lib('heads'), {}), parts = (g[b.id] || []).slice(0, 6), dot = (s) => s.replace(/\.?$/, '.');
  return join(`### The book of ${b.name}`, [f.author && `**Who wrote it:** ${dot(f.author)}`, f.date && `**When:** ${dot(f.date)}`, f.purpose && `**Why:** ${dot(f.purpose)}`, f.setting && `**Setting:** ${dot(f.setting)}`].filter(Boolean).join('\n\n'),
    f.lead ? `### In short\n${clip(f.lead, 520)}` : '', f.author2 ? `### More about the writer\n${clip(f.author2, 420)}` : '', parts.length ? `### It opens with\n${parts.map(([ch, from, to, title]) => `- **${title}** (${labelOf({ book: b.id, ch, from, to })})`).join('\n')}` : '') + credit(NOTES);
}

async function aboutTheme(th, said) {
  const verses = await Promise.all(th.verses.slice(0, 5).map(async (c) => quote(short(await textOf(c), 260), labelFor(c))));
  return join(`### ${th.name}`, th.big, verses.join('\n>\n'), `### Living it\n${th.do.map((x) => `- ${x}`).join('\n')}`, `### Questions to think about\n${th.ask.slice(0, 2).map((x) => `- ${x}`).join('\n')}`, `### A prayer\n${prayerWords(th)}`);
}

// Nave's topics that a question names, with their references.
const NOT_TOPIC = /^(?:god|jesus|bible|man|men|people|life|time|day|way|things?|name|names|use|uses|general|children|will|own|good|new|old|great|world)$/i;
async function topicsIn(text, max = 2) {
  const topics = await quiet(lib('topics'), {}), w = (String(text).toUpperCase().match(/[A-Z’'-]{3,}/g) || []).map((x) => x.replace(/['’]S?$/, '')), out = [];
  for (let i = 0; i < w.length; i++) for (let n = 3; n > 0; n--) {
    const s = w.slice(i, i + n).join(' '); if (w.slice(i, i + n).length < n || (n === 1 && (NOT_TOPIC.test(s) || !keywords(s.toLowerCase()).length))) continue;
    const k = [s, s.replace(/IES$/, 'Y'), s.replace(/S$/, ''), `${s}S`, s.replace(/ING$/, ''), s.replace(/ING$/, 'E')].find((x) => topics[x] && /\|/.test(topics[x]));
    if (k) { out.push({ name: k, lines: topics[k].split('\n').filter((l) => l.includes('|')).map((l) => { const [head, refs] = l.split('|'); return { head, refs }; }) }); i += n - 1; break; }
  }
  return uniq(out, (x) => x.name).slice(0, max);
}
// "GEN 4:5-8; 19:3; ROM 5:8" -> codes, each with its book; long lists are thinned out evenly.
export function naveRefs(refs, max = 6) {
  let book = ''; const out = [];
  for (const bit of String(refs).split(';')) { const m = bit.trim().match(/^(?:with )?([1-4]?[A-Z]{2,3} )?(\d+)(?::([\d,-]+))?/); if (!m) continue; if (m[1]) book = m[1].trim(); if (!book || !m[3]) continue; for (const v of m[3].split(',').slice(0, 2)) { const c = `${book} ${m[2]}:${v}`; if (parseCode(c)) out.push(c); } }
  const list = uniq(out); return list.length <= max ? list : Array.from({ length: max }, (_, i) => list[Math.floor((i * list.length) / max)]);
}
async function aboutTopic(t) {
  const heads = t.lines.filter((l) => l.head && !/UNCLASSIFIED|MISCELLAN|INSTANCES|General scriptures/i.test(l.head)).slice(0, 8), main = t.lines.find((l) => /General scriptures|UNCLASSIFIED/i.test(l.head)) || t.lines[0];
  const verses = (await Promise.all(naveRefs(main.refs, 5).map(async (c) => { const x = await quiet(textOf(c), ''); return x && quote(short(x, 220), labelFor(c)); }))).filter(Boolean);
  return join(`### ${cap(t.name.toLowerCase())} in the Bible`, verses.join('\n>\n'), heads.length ? `### More to look up\n${heads.map((l) => `- ${cap(l.head)}: ${naveRefs(l.refs, 3).map(labelFor).join('; ')}`).filter((l) => /\d/.test(l)).join('\n')}` : '') + credit(NAVE);
}

const define = (q) => q.match(/^(?:please )?(?:what (?:is|are|was|were|does)|define|explain|meaning of|what'?s)\s+(?:the (?:meaning of |word )?|an? )?["“']?([a-z' -]+?)["”']?(?:\s+mean)?(?:\s+in the bible)?\s*\??$/i)?.[1]?.trim();
async function ask(b) {
  const q = String(b.question || '').trim(); if (!q) throw new Error('Type or speak your question first.');
  const help = crisis(q); if (help) return { text: join(help.text, help.refs?.length ? (await Promise.all(help.refs.slice(0, 3).map(async (c) => quote(short(await textOf(c), 240), labelFor(c))))).join('\n>\n') : '') };
  const refs = findRefs(q).filter((r) => r.strong), asked = new Set((q.toLowerCase().match(/[a-z]{3,}/g) || []).map(stemOf)), shared = (a) => (a.title.toLowerCase().match(/[a-z]{3,}/g) || []).filter((w) => !/^(?:what|does|the|bible|say|about|who|was|how|why|are|and|for|our|can|should)$/.test(w) && asked.has(stemOf(w))).length + a.match.length / 4;
  // (at a tie, the later and narrower subject)
  const ready = ANSWERS.filter((a) => a.match.every((re) => re.test(q))).sort((a, b) => Math.floor(shared(b)) - Math.floor(shared(a)) || ANSWERS.indexOf(b) - ANSWERS.indexOf(a));
  const { ids: all, people } = await peopleNamed(q), whom = /^\s*(?:who|tell me about|what do (?:we|you) know about)\b/i.test(q), ids = all.filter((id) => whom || !['1324', '905', '7400'].includes(id)), dict = await quiet(lib('dictionary'), {}), term = define(q), places = await quiet(lib('places'), {});
  const give = async (a) => ({ text: join(`### ${a.title}`, a.text, a.refs?.length && !/^>|\n>/.test(a.text) ? `### Read it for yourself\n${(await Promise.all(a.refs.slice(0, 4).map(async (c) => `- **${labelFor(c)}** ${short(await textOf(c), 170)}`))).join('\n')}` : '') });
  // 1. a passage is named
  if (refs.length) { const r = place66(refs[0]); return { text: join(`### ${refs[0].label}`, quote(short(await textOf(r), 420), refs[0].label), (await explain({ ref: refs[0].label })).text) }; }
  // 2. a short fact, then who wrote a book
  const fact = factFor(q); if (fact) return give({ title: fact.title, text: fact.text, refs: uniq(findRefs(fact.text).filter((r) => r.book && r.from), (r) => r.label).slice(0, /\n(?:- |\d\. )/.test(fact.text) ? 0 : 3).map((r) => codeOf(r)) });
  const book = /\b(?:who wrote|who is the (?:author|writer)|author of|writer of|when was|why was|what is)\b/i.test(q) && BOOKS.find((x) => new RegExp(`\\b${x.name.replace(/s$/, 's?')}\\b`, 'i').test(q) && (/\bbook\b|wrote|author|writer|written|letter|epistle|gospel of|about\s*\??$/i.test(q)));
  if (book) return { text: await aboutBook(book) };
  // "who is ..." for one person
  const who = /^\s*(?:who|tell me about|what do (?:we|you) know about|whose)\b/i.test(q) || /\b(?:life|story) of\b/i.test(q);
  if (who && ids.length === 1 && !ready.some((a) => /^Who /.test(a.title))) return { text: await aboutPerson(ids[0], people) };
  // 3. a story: "why did ...", "how many ...", "what happened when ..."
  // the people a question names must be in the story
  const tales = (await findStory(q)).slice(0, 16), named = all.filter((id) => id !== '1324');
  if (named.length) for (const s of tales) s.s *= (await peopleIn(s)).people.some((x) => named.includes(x.id)) ? 1.5 : .4;
  const story = tales.sort((a, b) => b.s - a.s)[0], tells = /\b(?:why did|why was|why were|how did|how many|how long|what happened|when did|who (?:did|was|were|killed|betrayed|baptized|built|wrote|led|raised)|where did|what did|story|happened)\b/i.test(q);
  if (story && (story.n >= 2 || (tells && story.rare)) && (tells || story.s > 9) && (!ready.length || (tells && shared(ready[0]) < 1))) return { text: join(`### ${story.title}`, await tellStory(story), (await explain({ ref: labelOf(story) })).text.replace(/^### What is happening[\s\S]*?(?=\n### )/, '')) };
  // 4. a ready answer
  if (ready.length) return give(ready[0]);
  // 5. "where is ...", "what is ...", "what does ... mean"
  if (/^\s*where\b/i.test(q)) {
    const known = placesNamed(q)[0];
    if (known) { const found = await quiet(searchBible(known.name.replace(/^Mount (?!of)/i, ''), { load: file }), []); return { text: join(`### ${known.name}`, known.text, found.length ? `### In the Bible\n${found.slice(0, 5).map((v) => `- **${v.label}** ${short(v.text, 170)}`).join('\n')}` : '') }; }
    const hit = Object.entries(places).filter(([, p]) => new RegExp(`\\b${p.n.replace(/\s*\(.*\)$/, '').replace(/[^\w ’'-]/g, '')}\\b`, 'i').test(q)).sort((x, y) => (y[1].a?.length || 0) - (x[1].a?.length || 0))[0]; const x = hit && (await place(hit[0], places, 700)); if (x?.text) return { text: join(`### ${x.name}`, x.meaning ? `The name means “${x.meaning}”.` : '', x.text, x.at ? `*On the map: about ${Math.abs(x.at[0]).toFixed(1)}° ${x.at[0] < 0 ? 'south' : 'north'}, ${Math.abs(x.at[1]).toFixed(1)}° ${x.at[1] < 0 ? 'west' : 'east'}.*` : '') + credit(EASTON) }; }
  if (term) {
    const known = CUSTOMS.find(([re]) => re.test(term)) || OLD_WORDS.find(([re]) => re.test(term)), th = THEMES.find((t) => t.name.toLowerCase() === term.toLowerCase() || t.id === term.toLowerCase());
    const e = dict[cap(term.toLowerCase())] || dict[cap(term.toLowerCase().replace(/s$/, ''))] || dict[`${cap(term.toLowerCase())}s`] || dict[term.split(' ').map((w) => cap(w.toLowerCase())).join(' ')];
    if (th) return { text: await aboutTheme(th) };
    if (known || e) { const found = await quiet(searchBible(term, { load: file }), []); return { text: join(`### ${cap(term)}`, known ? `**${cap(term)}:** ${known[2]}` : '', e && !/^See /.test(e) ? clip(spell(e), known ? 420 : 800) : '', found.length ? `### In the Bible\n${found.slice(0, 4).map((v) => `- **${v.label}** ${short(v.text, 170)}`).join('\n')}` : '') + credit(e && EASTON) }; }
  }
  if (ids.length === 1 && keywords(q).length <= 3) return { text: await aboutPerson(ids[0], people) };
  // 6. themes and topics
  const th = themesIn(q.replace(/\b(?:what|does|do|the|bible|scriptures?|verses?|passages?|say|says|word|about|god|lord)\b/gi, ' '))[0] || (all.includes('905') && !keywords(q).filter((w) => w !== 'jesus').length ? null : undefined); if (th) return { text: await aboutTheme(th.t, q) };
  const topic = (await topicsIn(q, 1))[0]; if (topic) return { text: await aboutTopic(topic) };
  if (story) return { text: join(`### ${story.title}`, await tellStory(story), (await explain({ ref: labelOf(story) })).text) };
  if (ids.length) return { text: await aboutPerson(ids[0], people) };
  // 7. verses with these words, said honestly
  const key = keywords(q), found = key.length ? await wordsFound(key) : [];
  return { text: join('### Here is where to look', found.length ? `I do not have a ready answer for that question, but these verses speak with the same words:\n\n${found.slice(0, 6).map((v) => `- **${v.label}** ${short(v.text, 190)}`).join('\n')}` : 'I do not have a ready answer for that question.', 'Try naming a passage (“What does John 15:5 mean?”), a person (“Who was Barnabas?”) or a subject (“forgiveness”, “worry”, “baptism”). For the hard questions of life, talk with your pastor too. That is what pastors are for.') };
}
async function wordsFound(key) { for (let n = Math.min(4, key.length); n > 0; n--) { const v = await quiet(searchBible(key.slice(0, n).join(' '), { load: file }), []); if (v.length) return v; } return []; }
// A Bible story in short: its first and strongest sentences, in today's English.
async function tellStory(s) {
  const v = await quiet(versesOf({ book: s.book, ch: s.ch, from: s.from, to: s.to }, 'bsb'), []), text = v.map((x) => x.t).join(' ');
  return v.length ? `${quote(clip(text, 520), `${labelOf(s)}, Berean Standard Bible`)}` : '';
}

async function search(b) {
  const q = String(b.query || '').trim(); if (!q) throw new Error('Type what you are looking for.');
  const out = [], add = async (code, why) => { const ref = typeof code === 'string' ? labelFor(code) : code.label; if (out.length < 10 && !out.some((x) => x.ref === ref)) out.push({ ref, why: why || short(await quiet(textOf(code), ''), 190) }); };
  const named = findRefs(q).filter((x) => x.strong && x.book); for (const r of named) await add(r);
  if (named.length) { for (const x of await crossRefs(named[0], 9)) await add(x.r); return { json: { results: out.filter((x) => x.why) } }; }
  const tl = timelineFor(q), { ids } = await peopleNamed(q), tales = await findStory(q);
  for (const s of tales.filter((x) => x.n > 1).slice(0, 2)) await add({ ...s, label: labelOf(s) }, s.title);
  if (tl && (ids.length || /story|life|journey|miracle|parable|timeline|disciple|apostle|\bof\b/i.test(q))) for (const e of tl.list.slice(0, 9)) await add(e.r, e.title);
  else if (ids.length && !['1324', '905', '7400'].includes(ids[0])) for (const s of await chaptersFor(ids[0], 8)) await add({ ...s, label: labelOf(s) }, s.title);
  const th = themesIn(q).slice(0, 2); for (const [i, x] of th.entries()) for (const c of x.t.verses.slice(0, i ? 3 : th.length > 1 ? 5 : 8)) await add(c);
  for (const s of tales.slice(0, 3)) await add({ ...s, label: labelOf(s) }, s.title);
  if (out.length < 8) for (const t of await topicsIn(q, 1)) for (const l of t.lines.slice(0, 3)) for (const c of naveRefs(l.refs, 4)) await add(c);
  if (out.length < 8) for (const v of (await wordsFound(keywords(q))).slice(0, 8)) await add({ label: v.label }, short(v.text, 190));
  if (!out.length) throw new Error('No passages were found. Try one or two plain words, such as “hope” or “healing”.');
  return { json: { results: out.filter((x) => x.why) } };
}

// ---------- timeline, people and pictures ----------
const LETTERS = new Set(['PRO', 'ECC', 'SNG', 'LAM']);
async function topicOf(b) {
  const topic = String(b.topic || '').trim(); if (!topic) return null;
  const r = findRefs(topic).find((x) => x.strong && x.book); if (r) return { r, title: r.label };
  const known = famous(topic); if (known) return { r: { book: known.book, ch: known.ch, from: known.from, to: known.to, label: labelOf(known) }, title: known.title };
  const tl = timelineFor(topic); if (tl) return { tl, title: tl.title };
  const life = lifeThemes(topic); if (life.length) return { th: life[0], life, title: cap(topic) };
  const { ids, people } = await peopleNamed(topic); if (ids.length) return { id: ids[0], people, title: nameOf(ids[0], people) };
  const near = themesIn(topic)[0]?.t; if (near && keywords(topic).length < 2) return { th: near, title: near.name };
  const story = (await findStory(topic))[0]; if (story) return { r: { book: story.book, ch: story.ch, from: story.from, to: story.to, label: labelOf(story) }, title: story.title };
  const th = themesIn(topic)[0]?.t; if (th) return { th, title: th.name };
  const v = (await wordsFound(keywords(topic)))[0]; if (v) return { r: { book: v.part.id, ch: v.c, from: 0, to: 0, label: `${v.part.name} ${v.c}` }, title: cap(topic) };
  throw new Error('That topic was not found. Try a Bible person, story or passage, such as “The life of David” or “Luke 15”.');
}
// The sections where a person is named most, in Bible order.
async function chaptersFor(id, max = 11) {
  const heads = await quiet(lib('heads'), {}), list = [];
  for (const [book, secs] of Object.entries(heads)) {
    const who = (await quiet(lib(`who/${book}`)))?.p; if (!who) continue;
    const at = Object.entries(who).filter(([, ids]) => `,${ids},`.includes(`,${id},`)).map(([k]) => k.split(':').map(Number)); if (!at.length) continue;
    for (const [ch, from, to, title] of secs) { const n = at.filter(([c, v]) => c === ch && v >= from && v <= to).length; if (n) list.push({ book, ch, from, to, title, n: n + (title.includes(ROLES[id]?.[0] || '~') ? 3 : 0) }); }
  }
  return list.sort((x, y) => y.n - x.n).slice(0, max).sort((x, y) => BOOKS.findIndex((k) => k.id === x.book) - BOOKS.findIndex((k) => k.id === y.book) || x.ch - y.ch || x.from - y.from);
}
const eventOf = async (r, title) => { const text = (await quiet(versesOf(r, 'bsb'), [])).map((v) => v.t).join(' '); return { when: whenAt(r.book, r.ch, r.from || 1), title, detail: clip(text, 170), ref: labelOf(r) }; };

async function timeline(b) {
  let t = await topicOf(b), r = t?.r || (t ? null : place66(readRef(b.ref))), title = t?.title;
  if (!t && !r) throw new Error('Choose a passage or type a topic.');
  if (r?.canon) throw new Error('Timelines are made from the 66 books. Choose one of those, or type a topic such as “The life of Moses”.');
  if (r && !t) {      // letters and songs: the life of the one who speaks in them
    const id = VOICE[r.book], story = !id || ['ISA', 'JER', 'DAN', 'EZK', 'HOS', 'JON', 'DEU', 'LEV'].includes(r.book);
    if (!story || LETTERS.has(r.book)) { const people = await quiet(lib('people'), {}), name = nameOf(String(id), people), tl = timelineFor(`the life of ${name}`); t = tl ? { tl } : { id: String(id), people }; title = `${name} and ${nice(r)}`; r = null; }
  }
  let events;
  if (t?.tl) events = await Promise.all(t.tl.list.map((e) => eventOf(e.r, e.title)));
  else if (t?.id) events = await Promise.all((await chaptersFor(t.id)).map((s) => eventOf(s, s.title)));
  else if (t?.th) events = (await Promise.all(t.th.verses.map(async (c) => eventOf(parseCode(c), short(await textOf(c), 60))))).sort((x, y) => yearOf(x.when) - yearOf(y.when));
  else {
    const heads = (await quiet(lib('heads'), {}))[r.book] || [], mine = await sectionsOf(r), i = heads.findIndex((h) => h[0] === mine[0]?.ch && h[1] === mine[0]?.from);
    let a = i, z = i + mine.length; while (z - a < 7 && (a > 0 || z < heads.length)) { if (a > 0) a--; if (z - a < 7 && z < heads.length) z++; }
    if (z - a > 12) z = a + 12;
    events = await Promise.all(heads.slice(a, z).map(([ch, from, to, name]) => eventOf({ book: r.book, ch, from, to }, name)));
    title ||= `${nice(r)} and what surrounds it`;
  }
  if (!events.length) throw new Error('There is not enough here for a timeline. Try a story or a person.');
  return { json: { title, events: events.filter((e) => e.title), note: DATE_NOTE } };
}

const DULL = new Set(['1324', '7400']);
async function characters(b) {
  const t = await topicOf(b), people = await quiet(lib('people'), {}); let ids = [], title = t?.title, at = null, r = t?.r;
  if (!t) { r = place66(readRef(b.ref)); if (!r || r.canon) throw new Error('Character maps are made from the 66 books. Choose one of those, or type a topic such as “The life of Moses”.'); title = `People in ${nice(r)}`; }
  if (r) {
    let who = await peopleIn(r); if (who.people.length < 3) { const whole = await peopleIn({ book: r.book, ch: r.ch }); if (whole.people.length > who.people.length) { who = whole; title = t ? title : `People in ${labelOf({ book: r.book, ch: r.ch })}`; } }
    ids = who.people.map((x) => x.id); at = who.at;
  } else if (t.tl) { const seen = new Map(); for (const e of t.tl.list) for (const x of (await peopleIn(e.r)).people) seen.set(x.id, (seen.get(x.id) || 0) + 2 + Math.min(4, x.times)); ids = [...seen].sort((x, y) => y[1] - x[1]).map(([id]) => id); }
  else if (t.id) {
    const p = people[t.id] || {}, kin = [p.f, p.m, ...(p.w || []), ...(p.s || []).slice(0, 4), ...(p.c || []).slice(0, 6)].filter(Boolean).map(String), bonds = BONDS.filter(([x, y]) => String(x) === t.id || String(y) === t.id).map(([x, y]) => String(String(x) === t.id ? y : x));
    ids = [t.id, ...bonds, ...kin]; if (ids.length < 5) { const seen = new Map(); for (const s of (await chaptersFor(t.id, 5)).filter((x) => !/Genealog|Descendants|Faith of Many|Final Greetings/.test(x.title))) for (const x of (await peopleIn(s)).people) seen.set(x.id, (seen.get(x.id) || 0) + x.times); ids.push(...[...seen].sort((x, y) => y[1] - x[1]).map(([id]) => id)); }
  } else { const seen = new Map(); for (const c of t.th.verses) for (const x of (await peopleIn({ ...parseCode(c), from: 0, to: 0 })).people) seen.set(x.id, (seen.get(x.id) || 0) + x.times); ids = [...seen].sort((x, y) => y[1] - x[1]).map(([id]) => id); }
  if (!ids.length && r && VOICE[r.book]) ids = [String(VOICE[r.book])];
  if (ids.length < 3 && r && VOICE[r.book]) { const v = String(VOICE[r.book]); ids = uniq([...ids, v, ...BONDS.filter(([x, y]) => String(x) === v || String(y) === v).slice(0, 5).map(([x, y]) => String(String(x) === v ? y : x))]); title = t ? title : `${nice(r)}: who is speaking, and to whom`; }
  ids = uniq(ids.map(String)).filter((id) => people[id] || ROLES[id]); if (ids.length > 5) ids = ids.filter((id) => !DULL.has(id) || ids.indexOf(id) < 2);
  // the story's own people first, then those we know something about
  ids = ids.slice(0, 22).map((id, i) => ({ id, s: i - (ROLES[id] ? 5 : 0) })).sort((x, y) => x.s - y.s).slice(0, 10).map((x) => x.id);
  if (!ids.length) throw new Error('No people are named here. Try a story, such as Ruth 1, or type a name.');
  const list = await Promise.all(ids.map((id) => person(id, people, 230))), links = [], linked = new Set(), link = (x, y, label) => { const k = [x, y].sort().join(); if (x === y || !ids.includes(x) || !ids.includes(y) || linked.has(k)) return; linked.add(k); links.push({ from: `p${x}`, to: `p${y}`, label }); };
  for (const [x, y, label] of BONDS) link(String(x), String(y), label);
  for (const id of ids) { const p = people[id]; if (!p) continue; const child = p.g === 'f' ? 'daughter' : 'son'; if (p.f) link(String(p.f), id, `father and ${child}`); if (p.m) link(String(p.m), id, `mother and ${child}`); for (const w of p.w || []) link(id, String(w), 'married'); for (const s of p.s || []) link(id, String(s), p.g === 'f' || people[s]?.g === 'f' ? 'brother and sister' : 'brothers'); }
  if (at) for (const [key, both] of at) { const here = both.filter((x) => ids.includes(x)); for (let i = 0; i < here.length; i++) for (let k = i + 1; k < here.length; k++) if (links.length < 16 && !DULL.has(here[i]) && !DULL.has(here[k])) link(here[i], here[k], `together in ${key}`); }
  const alone = list.findIndex((x) => x.id === '1324'); if (list.length > 4 && alone >= 0 && !links.some((l) => l.from === 'p1324' || l.to === 'p1324')) list.splice(alone, 1);
  const mentions = async (id) => { if (!r) return []; const f = [...(at || new Map())].filter(([, both]) => both.includes(id)).slice(0, 2).map(([k]) => labelOf({ book: r.book, ch: +k.split(':')[0], from: +k.split(':')[1], to: 0 })); return f; };
  return { json: { title, people: await Promise.all(list.map(async (x) => ({ id: `p${x.id}`, name: x.name, role: x.role.slice(0, 28), summary: x.text, refs: uniq([...(await mentions(x.id)), ...findRefs(x.text).filter((q) => q.book).map((q) => q.label), x.ref].filter(Boolean)).slice(0, 3) }))), links } };
}

async function visual(b) {
  const t = await topicOf(b), people = await quiet(lib('people'), {}); let scenes = [], title = t?.title, r = t?.r;
  if (!t) { r = place66(readRef(b.ref)); if (!r) throw new Error('Choose a passage or type a topic.'); title = nice(r); }
  if (r) {
    const verses = await versesOf(r, r.canon ? undefined : 'bsb'), secs = r.canon ? [] : await partsOf(r);
    let cut = secs.length >= 3 ? [0, Math.floor((secs.length - 1) / 2), secs.length - 1].map((i) => ({ ...secs[i], v: verses.filter((v) => v.ch === secs[i].ch && v.n >= secs[i].from && v.n <= secs[i].to) })) : null;
    if (!cut) { const n = Math.min(3, verses.length), size = verses.length / n; cut = Array.from({ length: n }, (_, i) => verses.slice(Math.round(i * size), Math.round((i + 1) * size))).map((v) => ({ v, title: '' })); }
    scenes = cut.filter((c) => c.v.length).map((c) => ({ title: c.title.replace(/ \(continued\)$/, ''), r: { ...r, toCh: 0, ch: c.v[0].ch, from: c.v[0].n, to: c.v.at(-1).n === c.v[0].n ? 0 : c.v.at(-1).n }, text: c.v.map((v) => v.t).join(' ') }));
  } else {
    const list = t.tl ? t.tl.list.map((e) => ({ r: e.r, title: e.title })) : t.id ? (await chaptersFor(t.id, 6)).map((s) => ({ r: s, title: s.title })) : t.th.verses.slice(0, 3).map((c) => ({ r: parseCode(c), title: '' }));
    const three = list.length <= 3 ? list : uniq([list[list.length > 4 ? today() % 2 : 0], list[Math.floor((list.length - 1) / 2)], list.at(list.length > 5 ? -1 - (today() % 2) : -1)]);
    scenes = await Promise.all(three.map(async (s) => ({ ...s, text: (await versesOf(s.r, 'bsb')).map((v) => v.t).join(' ') })));
  }
  const out = [];
  for (const [i, s] of scenes.entries()) {
    const here = s.r.book ? await peopleIn(s.r) : { people: [] }, names = here.people.filter((x) => !DULL.has(x.id)).slice(0, 4).map((x) => nameOf(x.id, people));
    const label = labelOf(s.r), art = paint({ text: s.text, people: castOf(s.text, names), seed: `${label}${i}` }), first = sentences(s.text)[0] || s.text;
    const line = short(first.replace(/^[“"]/, ''), 64), open = (line.match(/“/g) || []).length > (line.match(/”/g) || []).length;
    out.push({ caption: s.title || cap(open ? `${line}”` : line.replace(/^([^“]*)”/, '$1')), ref: label, description: clip(s.text, 260), palette: art.palette, svg: art.svg });
  }
  return { json: { title, scenes: out } };
}

// ---------- the door ----------
const HERE = { explain, context, application, crossrefs, sermon, devotional, prayer, ask, search, canon, timeline, characters, visual };
const TEACH = new Set(['memory', 'quiz', 'trivia', 'syllabus', 'weekly', 'worksheet', 'story', 'wordsearch']);
export async function answer(task, body = {}) {
  if (HERE[task]) return HERE[task](body);
  if (TEACH.has(task)) return (await import('./teacher.js')).teach(task, body);
  if (task === 'design') return (await import('./designer.js')).design(body);
  throw new Error('Unknown study feature');
}
export { findStory, chaptersFor, topicOf, topicsIn, strongVerse, prayerWords, bestNotes, movements, phrases, sectionsOf };

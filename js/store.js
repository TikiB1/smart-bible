// Everything a person saves in Smart Bible: bookmarks, notes, highlights, the prayer journal, reading plans, game points,
// sermons, classes, events. It all lives on their own device, so every feature works without a connection and without
// signing in. When they sign in with Google, google.js keeps a copy in their own Google account (see snapshot and merge).
//
// Each saved thing is a record: { id, ...its fields, u: when it last changed, x: 1 when it was deleted }. Two copies are
// joined record by record, and the newest change wins, so a phone and a computer can both be used.
import { S, emit } from './state.js';
import { TRUE_LIGHT, DIRECTORY, HOME_ID, SEALS, cleanChurch } from './churches.js';

export const NOBODY = 'me';              // the records of someone who has not signed in
const KEEP_DELETED = 400 * 864e5;        // how long a deletion is remembered, so an old copy cannot bring the thing back
const data = new Map();                  // collection -> Map(id -> record)
let who = NOBODY, disk = null, tabs = null;

// ---------- where the records are kept ----------
function browserDisk() {
  let db = null, waiting = new Map(), timer = 0, told = false;
  const open = () => new Promise((done, fail) => {
    const q = indexedDB.open('smart-bible', 1);
    q.onupgradeneeded = () => q.result.createObjectStore('records');
    q.onsuccess = () => { q.result.onversionchange = () => q.result.close(); done(q.result); };
    q.onerror = () => fail(q.error);
  });
  const all = (person) => IDBKeyRange.bound([person], [person, []]);
  const act = (mode, fn) => new Promise((done, fail) => {
    const t = db.transaction('records', mode), out = fn(t.objectStore('records'));
    t.oncomplete = () => done(out?.result); t.onerror = t.onabort = () => fail(t.error);
  });
  const flush = async () => {
    clearTimeout(timer); timer = 0;
    if (!waiting.size) return;
    const now = waiting; waiting = new Map();
    try { await act('readwrite', (s) => { for (const [key, rec] of now) s.put(rec, key.split('\u0000')); }); }
    catch (e) {
      console.warn('Not saved', e);
      for (const [k, v] of now) if (!waiting.has(k)) waiting.set(k, v);
      if (!told) { told = true; emit('toast', { msg: 'This device could not save your last change. It may be out of space.', kind: 'err', ms: 8000 }); }
    }
  };
  return {
    async load(person) { db ||= await open(); const [recs, keys] = await Promise.all([act('readonly', (s) => s.getAll(all(person))), act('readonly', (s) => s.getAllKeys(all(person)))]); return keys.map((k, i) => [k[1], recs[i]]); },
    save(person, col, rec) { waiting.set([person, col, String(rec.id)].join('\u0000'), rec); if (!timer) timer = setTimeout(flush, 120); },
    async clear(person) { await flush(); await act('readwrite', (s) => s.delete(all(person))); },
    flush,
  };
}
export function memoryDisk() {           // for tests, and for browsers that do not allow saving
  const kept = new Map();
  return {
    load: async (person) => [...(kept.get(person) || new Map()).values()],
    save(person, col, rec) { if (!kept.has(person)) kept.set(person, new Map()); kept.get(person).set(`${col}/${rec.id}`, [col, structuredClone(rec)]); },
    clear: async (person) => { kept.delete(person); },
    flush: async () => {},
  };
}

export async function openStore(person = NOBODY, on = null) {
  if (on) disk = on;
  data.clear(); who = person;
  if (!disk) disk = browserDisk();
  let rows = [];
  try { rows = await disk.load(person); }
  catch (e) { console.warn('Saving is not possible in this browser', e); disk = memoryDisk(); S.unsaved = true; }
  const old = Date.now() - KEEP_DELETED;
  for (const [col, rec] of rows) if (!(rec.x && rec.u < old)) table(col).set(String(rec.id), rec);
  if (typeof BroadcastChannel !== 'undefined' && !tabs && typeof document !== 'undefined') {
    tabs = new BroadcastChannel('smart-bible');       // the app open in two tabs
    tabs.onmessage = ({ data: m }) => { if (m.who === who) { table(m.col).set(String(m.rec.id), m.rec); emit('store', { col: m.col, far: true }); } };
  }
  S.user = person0();
}
export const person = () => who;
export const flush = () => disk?.flush();
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });

function table(col) { if (!data.has(col)) data.set(col, new Map()); return data.get(col); }
const all = (col) => [...table(col).values()].filter((r) => !r.x);
const get = (col, id) => { const r = table(col).get(String(id)); return r && !r.x ? r : null; };
function put(col, rec, { quiet = false } = {}) {
  const was = table(col).get(String(rec.id));
  rec.u = Math.max(Date.now(), (was?.u || 0) + 1);    // later than what it replaces, even when a clock is wrong
  table(col).set(String(rec.id), rec);
  disk.save(who, col, rec);
  tabs?.postMessage({ who, col, rec });
  if (!quiet) emit('store', { col });
  return rec;
}
const drop = (col, id) => { if (get(col, id)) put(col, { id: get(col, id).id, x: 1 }); return { ok: true }; };
let lastId = 0;
const newId = () => { lastId = Math.max(lastId + 1, Date.now() * 1000 + Math.floor(Math.random() * 1000)); return lastId; };     // different on every device
export const records = { all, get, put, drop, newId };

// ---------- joining two copies ----------
export function snapshot() {
  const out = {};
  for (const [col, rows] of data) if (rows.size) out[col] = [...rows.values()];
  return { app: 'smart-bible', v: 1, at: Date.now(), records: out };
}
export function merge(copy) {
  if (copy?.app !== 'smart-bible' || typeof copy.records !== 'object' || !copy.records) throw new Error('That is not a Smart Bible copy.');
  let taken = 0, ahead = false;
  for (const [col, rows] of Object.entries(copy.records)) {
    if (!Array.isArray(rows) || !/^[a-z]{2,20}$/.test(col)) continue;
    for (const r of rows) {
      if (!r || typeof r !== 'object' || r.id == null || !Number.isFinite(r.u)) continue;
      const mine = table(col).get(String(r.id));
      if (mine && mine.u >= r.u) { if (mine.u > r.u) ahead = true; continue; }
      table(col).set(String(r.id), r); disk.save(who, col, r); taken++;
    }
  }
  if (!ahead) for (const [col, rows] of data) { const rows0 = copy.records[col], theirs = new Set((Array.isArray(rows0) ? rows0 : []).map((r) => String(r?.id))); for (const id of rows.keys()) if (!theirs.has(id)) { ahead = true; break; } }
  if (taken) { S.user = person0(); emit('store', { col: '*', far: true }); emit('user', S.user); }
  return { taken, ahead };             // ahead: this device has changes the copy does not
}
export const isEmpty = () => ![...data].some(([col, rows]) => col !== 'about' && [...rows.values()].some((r) => !r.x));

// Someone signs in: what they did before that comes along. Someone signs out: the next person starts fresh.
export async function changePerson(to, { bring = false, forget = false } = {}) {
  if (to === who) return;
  const carry = bring ? snapshot() : null, from = who;
  await disk.flush();
  await openStore(to);
  if (carry) merge(carry);
  if (forget || bring) await disk.clear(from);
  await disk.flush();
  S.user = person0();
  emit('user', S.user); emit('store', { col: '*', far: true });
}

// ---------- the person ----------
export const ROLES = { member: 'Member', preacher: 'Preacher', youth: 'Youth Pastor' };
function person0() {
  const p = get('about', 'profile') || {}, g = get('about', 'google') || {};
  const role = ROLES[p.role] ? p.role : 'member';
  return { id: 'me', name: p.name || g.name || 'Friend', named: !!(p.name || g.name), email: g.email || '', photo: g.photo || '', role, roleLabel: ROLES[role], prefs: get('about', 'prefs')?.list || {} };
}

// ---------- checking what is typed ----------
const no = (message, status = 400) => Object.assign(new Error(message), { status });
const str = (v, max, { required = false, name = 'This' } = {}) => {
  const s = String(v ?? '').trim();
  if (required && !s) throw no(`${name} cannot be empty.`);
  if (s.length > max) throw no(`${name} is too long (limit ${max.toLocaleString()} characters).`);
  return s;
};
const found = (r) => { if (!r) throw no('That is not here any more.', 404); return r; };
const newest = (a, b) => (b.created || 0) - (a.created || 0);
const dayOf = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const routes = [];
const on = (method, path, fn) => { const keys = []; routes.push({ method, keys, re: new RegExp(`^${path.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; })}$`), fn }); };

// The screens ask for their data by path ("/api/bookmarks"). Nothing leaves the device.
export async function ask(path, { method = 'GET', body = {} } = {}) {
  const [p, qs = ''] = path.split('?');
  for (const r of routes) {
    const m = r.method === method && r.re.exec(p);
    if (!m) continue;
    const out = await r.fn({ ...Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])), q: new URLSearchParams(qs), body: body ?? {} });
    return out === undefined ? null : structuredClone(out);
  }
  return undefined;                      // not something the store knows
}

on('GET', '/api/me', () => ({ user: person0() }));
on('PUT', '/api/me', ({ body }) => {
  if (body.name != null || body.role != null) {
    const p = { ...(get('about', 'profile') || { id: 'profile' }) };
    if (body.name != null) p.name = str(body.name, 80);
    if (ROLES[body.role]) p.role = body.role;
    put('about', p);
  }
  if (body.prefs && typeof body.prefs === 'object') put('about', { id: 'prefs', list: { ...(get('about', 'prefs')?.list || {}), ...body.prefs } });
  S.user = person0();
  if (body.name != null || body.role != null) emit('user', S.user);
  return { user: S.user };
});

// ---------- Bible study ----------
on('GET', '/api/bookmarks', () => ({ items: all('bookmarks').sort(newest) }));
on('POST', '/api/bookmarks', ({ body }) => ({ id: put('bookmarks', { id: newId(), ref: str(body.ref, 60, { required: true, name: 'Reference' }), label: str(body.label, 120), tr: str(body.tr, 12), color: str(body.color, 20), created: Date.now() }).id }));
on('DELETE', '/api/bookmarks/:id', ({ id }) => drop('bookmarks', id));

on('GET', '/api/notes', ({ q }) => ({ items: all('notes').filter((n) => !q.get('ref') || String(n.ref).startsWith(q.get('ref'))).sort((a, b) => b.updated - a.updated) }));
on('POST', '/api/notes', ({ body }) => ({ id: put('notes', { id: newId(), ref: str(body.ref, 60), title: str(body.title, 160), body: str(body.body, 20000, { required: true, name: 'The note' }), created: Date.now(), updated: Date.now() }).id }));
on('PUT', '/api/notes/:id', ({ id, body }) => { put('notes', { ...found(get('notes', id)), title: str(body.title, 160), body: str(body.body, 20000, { required: true, name: 'The note' }), updated: Date.now() }); return { ok: true }; });
on('DELETE', '/api/notes/:id', ({ id }) => drop('notes', id));

on('GET', '/api/highlights', ({ q }) => ({ items: all('highlights').filter((h) => h.id.startsWith(q.get('prefix') || '')).map((h) => ({ ref: h.id, color: h.color })) }));
on('PUT', '/api/highlights', ({ body }) => {
  const ref = str(body.ref, 60, { required: true, name: 'Reference' });
  if (body.color) put('highlights', { id: ref, color: str(body.color, 20) }); else drop('highlights', ref);
  return { ok: true };
});

// ---------- prayer journal ----------
const JOURNAL = ['prayer', 'journal', 'gratitude', 'sermon-notes'];
on('GET', '/api/journal', ({ q }) => ({ items: all('journal').filter((j) => !q.get('kind') || j.kind === q.get('kind')).sort(newest) }));
on('POST', '/api/journal', ({ body }) => {
  const kind = JOURNAL.includes(body.kind) ? body.kind : 'prayer';
  const r = put('journal', { id: newId(), kind, title: str(body.title, 160), body: str(body.body, 60000, { required: true, name: 'The entry' }), mood: str(body.mood, 30), answered: 0, created: Date.now(), updated: Date.now() });
  if (kind !== 'sermon-notes') did('pray', `journal:${r.id}`);
  return { id: r.id };
});
on('PUT', '/api/journal/:id', ({ id, body }) => {
  const j = { ...found(get('journal', id)), updated: Date.now() };
  if (body.title != null) j.title = str(body.title, 160);
  if (body.body != null) j.body = str(body.body, 60000, { required: true, name: 'The entry' });
  if (body.mood != null) j.mood = str(body.mood, 30);
  if (body.answered != null) j.answered = body.answered ? 1 : 0;
  put('journal', j);
  return { ok: true };
});
on('DELETE', '/api/journal/:id', ({ id }) => drop('journal', id));

// ---------- reading plans and the spiritual journey ----------
const KINDS = ['read', 'pray', 'study', 'listen', 'memorize', 'game', 'devotional', 'live'];
function did(kind, ref = '') {           // once a day for each thing
  const id = `${dayOf()}|${kind}|${ref}`;
  if (!get('activity', id)) put('activity', { id, kind, ref, day: dayOf(), created: Date.now() }, { quiet: true });
}
on('GET', '/api/plans/progress', () => ({ items: all('plans').map((p) => ({ plan_id: p.plan, day: p.day, done: p.done })) }));
on('PUT', '/api/plans/progress', ({ body }) => {
  const plan = str(body.plan, 40, { required: true, name: 'Plan' }), day = Math.round(+body.day);
  if (!(day >= 1 && day <= 400)) throw no('That day is not in the plan.');
  put('plans', { id: `${plan}|${day}`, plan, day, done: body.done ? 1 : 0 });
  if (body.done) did('read', `${plan}:${day}`);
  return { ok: true };
});
// What is waiting today: started plans, lessons handed to this person, and prayers not yet prayed today.
on('GET', '/api/today', () => {
  const acts = all('activity').filter((a) => a.day === dayOf()), plans = {};
  for (const p of all('plans')) if (p.done) (plans[p.plan] ||= []).push(p.day);
  return {
    plans: Object.entries(plans).map(([id, days]) => ({ id, days, today: acts.some((a) => a.kind === 'read' && String(a.ref).startsWith(id + ':')) })),
    lessons: all('lessons').filter((l) => l.from && !work(l.id, 'me')).sort((a, b) => (a.due || 9e15) - (b.due || 9e15)).map((l) => ({ id: l.id, title: l.title, due: l.due, teacher: l.from.teacher })),
    prayers: all('prayers').filter((p) => !p.answered && !(p.last && dayOf(new Date(p.last)) === dayOf())).length,
  };
});
on('POST', '/api/activity', ({ body }) => { did(KINDS.includes(body.kind) ? body.kind : 'read', str(body.ref, 60)); awards(); return { ok: true }; });
on('GET', '/api/journey', () => {
  const acts = all('activity'), days = new Set(acts.map((a) => a.day));
  let streak = 0;
  for (let i = 0, d = new Date(); i < 4000; i++, d.setDate(d.getDate() - 1)) { if (days.has(dayOf(d))) streak++; else if (i > 0) break; }
  const from = new Date(); from.setDate(from.getDate() - 6);
  const weekDays = [...days].filter((d) => d >= dayOf(from) && d <= dayOf()).length;
  const today = new Set(acts.filter((a) => a.day === dayOf()).map((a) => a.kind)), has = (...k) => k.some((x) => today.has(x));
  return { streak, weekDays, weekPercent: Math.round((weekDays / 7) * 100), chapters: acts.filter((a) => a.kind === 'read').length, today: { read: has('read'), pray: has('pray', 'devotional'), study: has('study', 'listen', 'memorize', 'live') } };
});

// ---------- prayer wall: my requests, and people I am praying for ----------
const PRAYERS = ['Healing', 'Family', 'Guidance', 'Thanksgiving', 'Salvation', 'Provision', 'Grief', 'Church', 'Other'];
on('GET', '/api/prayers', ({ q }) => {
  const f = q.get('filter');
  return { categories: PRAYERS, items: all('prayers').filter((p) => (f === 'answered' ? p.answered : f === 'mine' ? !p.who : f === 'others' ? p.who : true)).sort(newest).map((p) => ({ ...p, name: p.who || S.user.name, mine: !p.who, praying: p.prayed || 0, today: p.last ? dayOf(new Date(p.last)) === dayOf() : false })) };
});
on('POST', '/api/prayers', ({ body }) => ({ id: put('prayers', { id: newId(), body: str(body.body, 1200, { required: true, name: 'The prayer request' }), category: PRAYERS.includes(body.category) ? body.category : 'Other', who: str(body.who, 80), answered: 0, prayed: 0, created: Date.now() }).id }));
on('PUT', '/api/prayers/:id', ({ id, body }) => { put('prayers', { ...found(get('prayers', id)), body: str(body.body, 1200, { required: true, name: 'The prayer request' }) }); return { ok: true }; });
on('POST', '/api/prayers/:id/pray', ({ id }) => {
  const p = { ...found(get('prayers', id)) };
  p.prayed = (p.prayed || 0) + 1; p.last = Date.now();
  put('prayers', p, { quiet: true }); did('pray', `wall:${id}`); awards();
  return { praying: p.prayed };
});
on('POST', '/api/prayers/:id/answered', ({ id }) => { const p = found(get('prayers', id)); put('prayers', { ...p, answered: p.answered ? 0 : Date.now() }); return { ok: true }; });
on('DELETE', '/api/prayers/:id', ({ id }) => drop('prayers', id));

// ---------- sermons ----------
const sermon = (body) => {
  if (JSON.stringify(body.data || {}).length > 400000) throw no('This sermon is too large to save.');
  return { title: str(body.title, 160, { required: true, name: 'The title' }), collection: str(body.collection, 80), data: body.data || {}, updated: Date.now() };
};
on('GET', '/api/sermons', () => ({ items: all('sermons').sort((a, b) => b.updated - a.updated).map(({ data: _, ...s }) => s) }));
on('GET', '/api/sermons/:id', ({ id }) => ({ ...found(get('sermons', id)), mine: true }));
on('POST', '/api/sermons', ({ body }) => ({ id: put('sermons', { id: newId(), created: Date.now(), ...sermon(body) }).id }));
on('PUT', '/api/sermons/:id', ({ id, body }) => { put('sermons', { ...found(get('sermons', id)), ...sermon(body) }); return { ok: true }; });
on('DELETE', '/api/sermons/:id', ({ id }) => drop('sermons', id));

// ---------- youth classes. A lesson travels to a student as a code or a message (see handout.js), and the work comes back the same way. ----------
const LESSONS = ['syllabus', 'weekly', 'quiz', 'worksheet', 'memory', 'story', 'assignment'];
const lessonsOf = (cls) => all('lessons').filter((l) => String(l.class_id) === String(cls) && !l.from).sort(newest);
const work = (lesson, by) => get('work', `${lesson}|${by}`);
const brief = ({ data: _, ...l }) => l;
on('GET', '/api/classes', () => ({ owned: all('classes').sort(newest).map((c) => ({ ...c, students: (c.students || []).length })) }));
on('POST', '/api/classes', ({ body }) => ({ id: put('classes', { id: newId(), name: str(body.name, 80, { required: true, name: 'The class name' }), age_group: str(body.age_group, 40) || 'All ages', students: [], created: Date.now() }).id }));
on('PUT', '/api/classes/:id', ({ id, body }) => { const c = found(get('classes', id)); put('classes', { ...c, name: str(body.name ?? c.name, 80, { required: true, name: 'The class name' }), age_group: str(body.age_group ?? c.age_group, 40) }); return { ok: true }; });
on('DELETE', '/api/classes/:id', ({ id }) => { for (const l of lessonsOf(id)) put('lessons', { ...l, class_id: null }); return drop('classes', id); });
on('POST', '/api/classes/:id/students', ({ id, body }) => {
  const c = found(get('classes', id)), names = [].concat(body.names ?? body.name ?? []).map((n) => str(n, 80)).filter(Boolean);
  if (!names.length) throw no('Type a name first.');
  const students = [...(c.students || [])];
  for (const n of names) if (!students.some((s) => s.name.toLowerCase() === n.toLowerCase())) students.push({ id: newId(), name: n });
  put('classes', { ...c, students: students.sort((a, b) => a.name.localeCompare(b.name)) });
  return { ok: true };
});
on('DELETE', '/api/classes/:id/students/:student', ({ id, student }) => { const c = found(get('classes', id)); put('classes', { ...c, students: c.students.filter((s) => String(s.id) !== student) }); return { ok: true }; });
on('GET', '/api/classes/:id', ({ id }) => {
  const c = found(get('classes', id)), lessons = lessonsOf(id);
  const done = lessons.flatMap((l) => (c.students || []).map((s) => work(l.id, s.id)).filter(Boolean)).map((w) => ({ lesson_id: w.lesson, user_id: w.by, score: w.score, total: w.total, created: w.created }));
  return { class: c, lessons: lessons.map(brief), submissions: done, teacher: true, students: (c.students || []).map((s) => ({ ...s, points: done.filter((w) => w.user_id === s.id).reduce((n, w) => n + (w.score || 0) * 10, 0) })) };
});
on('GET', '/api/lessons', () => ({ items: all('lessons').filter((l) => !l.from).sort(newest).map(brief) }));
on('POST', '/api/lessons', ({ body }) => {
  if (JSON.stringify(body.data || {}).length > 300000) throw no('This lesson is too large to save.');
  return { id: put('lessons', { id: newId(), class_id: body.classId ? found(get('classes', body.classId)).id : null, kind: LESSONS.includes(body.kind) ? body.kind : 'assignment', title: str(body.title, 160, { required: true, name: 'The title' }), data: body.data || {}, due: +body.due || null, assigned: body.assigned ? 1 : 0, created: Date.now() }).id };
});
on('PUT', '/api/lessons/:id', ({ id, body }) => {
  const l = { ...found(get('lessons', id)) };
  if (body.classId !== undefined) l.class_id = body.classId ? found(get('classes', body.classId)).id : null;
  if (body.assigned != null) l.assigned = body.assigned ? 1 : 0;
  if (body.due !== undefined) l.due = +body.due || null;
  put('lessons', l);
  return { ok: true };
});
on('DELETE', '/api/lessons/:id', ({ id }) => { for (const w of all('work')) if (String(w.lesson) === id) drop('work', w.id); return drop('lessons', id); });
on('GET', '/api/lessons/:id', ({ id }) => {
  const l = found(get('lessons', id)), mine = work(l.id, 'me'), out = structuredClone(l);
  // A student sees the answers only after turning the quiz in.
  if (l.from && l.kind === 'quiz' && !mine) out.data.questions = (out.data.questions || []).map(({ answer, explain, ...x }) => x);
  return { ...out, teacher: !l.from, submission: mine ? { data: mine.data, score: mine.score, total: mine.total, created: mine.created } : null };
});
const marks = (l, answers) => (l.kind === 'quiz' && Array.isArray(l.data.questions) ? { total: l.data.questions.length, score: l.data.questions.reduce((n, x, i) => n + (answers[i] === x.answer ? 1 : 0), 0) } : { score: null, total: null });
on('POST', '/api/lessons/:id/submit', ({ id, body }) => {
  const l = found(get('lessons', id));
  if (work(l.id, 'me')) throw no('You already turned this in.');
  const answers = (Array.isArray(body.answers) ? body.answers : []).slice(0, 50).map((a) => (a == null ? null : +a)), m = marks(l, answers);
  put('work', { id: `${l.id}|me`, lesson: l.id, by: 'me', data: { answers, text: str(body.text, 10000) }, ...m, created: Date.now() });
  did('study', `lesson:${l.id}`); awards();
  return m;
});
// A lesson that arrived from a teacher, and a student's work that arrived from a student.
on('POST', '/api/lessons/receive', ({ body: l }) => {
  if (!l?.id || !LESSONS.includes(l.kind) || !l.title || typeof l.data !== 'object') throw no('That is not a Smart Bible lesson.');
  if (get('lessons', l.id) && !get('lessons', l.id).from) return { id: l.id, own: true };
  return { id: put('lessons', { id: l.id, kind: l.kind, title: str(l.title, 160), data: l.data, due: +l.due || null, assigned: 1, class_id: null, from: { teacher: str(l.teacher, 80), cls: str(l.cls, 80) }, created: Date.now() }).id };
});
on('POST', '/api/work/receive', ({ body: w }) => {
  const l = get('lessons', w?.lesson);
  if (!l || l.from) throw no('This work belongs to a lesson that is not on this device.');
  const c = found(get('classes', l.class_id)), name = str(w.name, 80, { required: true, name: 'The student’s name' });
  let s = (c.students || []).find((x) => x.name.toLowerCase() === name.toLowerCase());
  if (!s) { s = { id: newId(), name }; put('classes', { ...c, students: [...(c.students || []), s].sort((a, b) => a.name.localeCompare(b.name)) }); }
  const answers = (Array.isArray(w.answers) ? w.answers : []).slice(0, 50).map((a) => (a == null ? null : +a)), m = marks(l, answers);
  put('work', { id: `${l.id}|${s.id}`, lesson: l.id, by: s.id, data: { answers, text: String(w.text || '').slice(0, 10000) }, ...m, created: +w.at || Date.now() });
  return { student: name, title: l.title, class_id: c.id, ...m };
});
on('GET', '/api/work/:lesson/:student', ({ lesson, student }) => found(work(lesson, student)));
on('PUT', '/api/work/:lesson/:student', ({ lesson, student, body }) => {       // the teacher ticks it off by hand
  const l = found(get('lessons', lesson)), id = `${l.id}|${student}`;
  if (body.done) { if (!get('work', id)) put('work', { id, lesson: l.id, by: +student, data: { answers: [], text: '' }, score: null, total: null, created: Date.now() }); } else drop('work', id);
  return { ok: true };
});
on('GET', '/api/my/assignments', () => ({ items: all('lessons').filter((l) => l.from).sort(newest).map((l) => ({ id: l.id, kind: l.kind, title: l.title, due: l.due, class_name: l.from.cls || l.from.teacher || 'From your teacher', score: work(l.id, 'me')?.score ?? null, done: work(l.id, 'me') ? 1 : 0 })) }));

// ---------- games: points, levels and badges, for each player on this device ----------
const LEVELS = [0, 100, 250, 500, 900, 1500, 2300, 3300, 4600, 6200, 8000];
const levelOf = (p) => { let l = 1; LEVELS.forEach((n, i) => { if (p >= n) l = i + 1; }); return { level: l, next: LEVELS[l] ?? null, prev: LEVELS[l - 1] }; };
const BADGES = {
  'first-steps': { name: 'First Steps', desc: 'Played your first Bible game', icon: '👣' },
  'trivia-star': { name: 'Trivia Star', desc: 'Scored 90% or more in trivia', icon: '⭐' },
  'puzzle-pro': { name: 'Puzzle Pro', desc: 'Finished a word search', icon: '🧩' },
  'memory-master': { name: 'Memory Master', desc: 'Completed a verse memory game', icon: '🧠' },
  'match-maker': { name: 'Match Maker', desc: 'Finished a matching game', icon: '🃏' },
  explorer: { name: 'Bible Explorer', desc: 'Read 10 chapters', icon: '🧭' },
  'faithful-7': { name: 'Faithful Week', desc: 'Used the app 7 days in a row', icon: '🔥' },
  'prayer-warrior': { name: 'Prayer Warrior', desc: 'Prayed 10 times', icon: '🙏' },
  'level-5': { name: 'Rising Light', desc: 'Reached level 5', icon: '🌟' },
};
const GAMES = ['trivia', 'wordsearch', 'matching', 'memory', 'scramble', 'story'];
const player = () => (get('players', S.prefs.player) ? S.prefs.player : 'me');
const pointsOf = (p) => all('scores').reduce((n, s) => n + ((s.by || 'me') === p ? s.score : 0), 0) + (p === 'me' ? all('work').reduce((n, w) => n + (w.by === 'me' ? (w.score || 0) * 10 : 0), 0) : 0);
const award = (p, badge) => { const id = `${p}|${badge}`; if (!get('badges', id)) put('badges', { id, by: p, badge, created: Date.now() }, { quiet: true }); };
function awards() {                      // badges for reading and praying belong to the person whose app this is
  const acts = all('activity'), days = [...new Set(acts.map((a) => a.day))].sort().slice(-7);
  if (acts.filter((a) => a.kind === 'read').length >= 10) award('me', 'explorer');
  if (acts.filter((a) => a.kind === 'pray').length >= 10) award('me', 'prayer-warrior');
  if (days.length === 7 && Math.round((new Date(`${days[6]}T12:00`) - new Date(`${days[0]}T12:00`)) / 864e5) === 6) award('me', 'faithful-7');
}
function gameCard(p) {
  const points = pointsOf(p), mine = all('badges').filter((b) => b.by === p);
  return { player: p, name: p === 'me' ? S.user.name : get('players', p).name, points, ...levelOf(points), badges: Object.entries(BADGES).filter(([id]) => p === 'me' || !['explorer', 'faithful-7', 'prayer-warrior'].includes(id)).map(([id, b]) => ({ id, ...b, earned: mine.find((m) => m.badge === id)?.created || null })) };
}
on('GET', '/api/games/me', () => gameCard(player()));
on('POST', '/api/games/score', ({ body }) => {
  if (!GAMES.includes(body.game)) throw no('That game is not known.');
  const p = player(), score = Math.max(0, Math.min(100, Math.round(+body.score || 0)));
  put('scores', { id: newId(), by: p, game: body.game, score, created: Date.now() }, { quiet: true });
  did('game', body.game); awards();
  award(p, 'first-steps');
  if (body.game === 'trivia' && score >= 90) award(p, 'trivia-star');
  if (body.game === 'wordsearch') award(p, 'puzzle-pro');
  if (body.game === 'memory' || body.game === 'scramble') award(p, 'memory-master');
  if (body.game === 'matching') award(p, 'match-maker');
  if (levelOf(pointsOf(p)).level >= 5) award(p, 'level-5');
  return gameCard(p);
});
on('GET', '/api/games/players', () => ({ now: player(), items: [{ id: 'me', name: S.user.name }, ...all('players').sort((a, b) => a.name.localeCompare(b.name))].map((p) => ({ id: p.id, name: p.name, points: pointsOf(p.id), ...levelOf(pointsOf(p.id)) })) }));
on('POST', '/api/games/players', ({ body }) => ({ id: put('players', { id: `p${newId()}`, name: str(body.name, 40, { required: true, name: 'The name' }), created: Date.now() }).id }));
on('DELETE', '/api/games/players/:id', ({ id }) => { for (const col of ['scores', 'badges']) for (const r of all(col)) if (r.by === id) drop(col, r.id); return drop('players', id); });

// ---------- churches: True Light first, then the Salem District list, then any the person adds ----------
const pictures = new Map();
async function seal(key) {               // as data, so it also shows in printed and emailed documents
  if (!SEALS[key]) return null;
  if (!pictures.has(key)) pictures.set(key, (async () => {
    try {
      const blob = await (await fetch(SEALS[key])).blob();
      return await new Promise((done, fail) => { const r = new FileReader(); r.onload = () => done(r.result); r.onerror = fail; r.readAsDataURL(blob); });
    } catch { pictures.delete(key); return null; }
  })());
  return pictures.get(key);
}
const BUILT_IN = new Map([[HOME_ID, { id: HOME_ID, dir: 'true-light', ...TRUE_LIGHT }], ...DIRECTORY.map((c) => [c.id, c])]);
async function churchOut(id) {
  const base = BUILT_IN.get(+id), mine = get('churches', id);
  if (!base && !mine) return null;
  if (table('churches').get(String(id))?.x) return null;                       // taken off the list
  const logo = mine && 'logo' in mine ? mine.logo : null;
  return { ...(base || {}), ...(mine?.info || {}), ...(mine?.info && base ? { verify: undefined } : {}), id: +id, home: +id === HOME_ID, own: !base, edited: !!(base && mine && (mine.info || mine.logo || mine.noLogo)), logo: logo || (mine?.noLogo ? null : await seal(base?.dir)) };
}
export const homeChurch = () => churchOut(HOME_ID);
const LOGO = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
function churchIn(id, body) {
  const old = get('churches', id), rec = { id, info: cleanChurch(body), created: old?.created || Date.now() };
  if (body.logo === undefined) { if (old && 'logo' in old) rec.logo = old.logo; if (old?.noLogo) rec.noLogo = 1; }
  else if (!body.logo) rec.noLogo = 1;
  else { if (body.logo.length > 2_000_000 || !LOGO.test(body.logo)) throw no('The logo must be a PNG, JPG or WebP picture under about 1.5 MB.'); rec.logo = body.logo; }
  return put('churches', rec).id;
}
on('GET', '/api/churches', async () => {
  const ids = [...new Set([...BUILT_IN.keys(), ...all('churches').map((c) => +c.id)])];
  const items = (await Promise.all(ids.map(churchOut))).filter(Boolean);
  return { home: HOME_ID, items: items.sort((a, b) => (b.home - a.home) || a.name.localeCompare(b.name)) };
});
on('POST', '/api/churches', ({ body }) => ({ id: churchIn(newId(), body) }));
on('PUT', '/api/churches/:id', async ({ id, body }) => { found(await churchOut(id)); churchIn(+id, body); return { ok: true }; });
on('DELETE', '/api/churches/:id', async ({ id }) => {
  found(await churchOut(id));
  if (+id === HOME_ID) throw no('True Light Baptist Church is the app’s home church and cannot be removed. You can edit its details instead.');
  put('churches', { id: +id, x: 1 });
  for (const e of all('events')) if (+e.church_id === +id) put('events', { ...e, church_id: HOME_ID });
  return { ok: true };
});
on('POST', '/api/churches/:id/original', ({ id }) => { if (!BUILT_IN.has(+id)) throw no('This church was added by hand.'); table('churches').get(String(id)) && put('churches', { id: +id, info: null }); return { ok: true }; });

// ---------- event documents (prayer breakfast programs, flyers, tickets) ----------
const eventIn = async (body) => {
  if (JSON.stringify(body.data || {}).length > 6_000_000) throw no('This event has too many or too large pictures to save.');
  if (body.churchId) found(await churchOut(body.churchId));
  return { church_id: +body.churchId || HOME_ID, preset: str(body.preset, 40), title: str(body.title, 160, { required: true, name: 'The title' }), data: body.data || {}, updated: Date.now() };
};
on('GET', '/api/events', () => ({ items: all('events').sort((a, b) => b.updated - a.updated).map(brief) }));
on('GET', '/api/events/:id', ({ id }) => found(get('events', id)));
on('POST', '/api/events', async ({ body }) => ({ id: put('events', { id: newId(), created: Date.now(), ...(await eventIn(body)) }).id }));
on('PUT', '/api/events/:id', async ({ id, body }) => { put('events', { ...found(get('events', id)), ...(await eventIn(body)) }); return { ok: true }; });
on('DELETE', '/api/events/:id', ({ id }) => drop('events', id));

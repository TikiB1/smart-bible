// Youth Pastor area. Teaching: classes, a lesson builder (syllabus by age, weekly plans, quizzes, worksheets, memory
// verses, assignments), the animated Story Theater and progress for every student. Learning: lessons that arrive from a
// teacher, quizzes, and turning work in. Lessons and finished work travel from device to device (see handout.js).
import { S } from '../state.js';
import { api } from '../api.js';
import { $, $$, esc, icon, toast, modal, tabs, renew, confirmBox, fmtDate, md, copyText, shareText, saveBlob } from '../ui.js';
import { aiInto, ageOptions, linkRefs } from '../aiui.js';
import { mountTheater, beatsIn } from '../theater.js';
import { STORIES } from '../gamedata.js';
import { refToHash } from './bible.js';
import { exportMenu, simpleDoc } from '../print.js';
import { lessonCode, workCode, unpack, linkFor, FITS_QR } from '../handout.js';
import { qrSvg, scanQR } from '../qr.js';

const KINDS = { syllabus: 'Syllabus', weekly: 'Weekly plan', quiz: 'Quiz', worksheet: 'Worksheet', memory: 'Memory verses', story: 'Story Theater', assignment: 'Assignment' };
const KIND_ICON = { syllabus: 'calendar', weekly: 'note', quiz: 'star', worksheet: 'pen', memory: 'bookmark', story: 'video', assignment: 'check' };

export default async function youth(el, ctx) {
  ctx.title('Youth Pastor', 'Classes, lessons and Bible fun');
  const classId = +ctx.query.get('class') || 0, lessonId = +ctx.query.get('lesson') || 0;
  let destroy = () => {}, turn = 0;
  el.innerHTML = `<div class="view-head"><h1>Youth Pastor</h1><p>Teach, learn and grow together.</p></div><div class="tabbar"></div><div class="pane"></div>`;
  let pane = $('.pane', el);
  // Each tab may load data first (async) and hand back a cleanup function when it is ready.
  const run = (fn) => {
    const me = ++turn;
    try { destroy(); } catch { /* already gone */ }
    destroy = () => {};
    pane = renew(pane);
    Promise.resolve().then(fn).then((done) => { if (typeof done !== 'function') return; if (me === turn) destroy = done; else done(); }).catch((e) => { console.error(e); if (me === turn) pane.innerHTML = `<div class="notice err">${esc(e.message)}</div>`; });
  };

  if (lessonId) { $('.tabbar', el).remove(); run(() => openLesson(pane, lessonId)); return () => { turn++; destroy(); }; }
  if (classId) { $('.tabbar', el).remove(); run(() => classDetail(pane, classId)); return () => { turn++; destroy(); }; }

  // A youth pastor finds the teaching side first, everyone else the lessons that were given to them.
  const teach = [['Classes', () => classes(pane)], ['Lesson builder', () => builder(pane)], ['Story Theater', () => storyStudio(pane)], ['Saved lessons', () => savedLessons(pane)]];
  const learn = ['My lessons', () => myLessons(pane)];
  const all = S.user.role === 'member' ? [learn, teach[2], teach[1], teach[0], teach[3]] : [...teach, learn];
  const names = all.map(t => t[0]);
  const code = ctx.query.get('get');
  const start = Math.max(0, names.indexOf(code ? 'My lessons' : ctx.query.get('tab')));
  tabs($('.tabbar', el), names, (i) => run(all[i][1]), start);
  if (code) await receive(code).catch((e) => toast(e.message, 'err', 6000));
  run(all[start][1]);
  return () => { turn++; destroy(); };
}

// A lesson or finished work arrived: put it where it belongs.
async function receive(text) {
  const got = await unpack(text);
  if (got.type === 'W') {
    const r = await api('/api/work/receive', { method: 'POST', body: got });
    toast(`${r.student}’s work on “${r.title}” is in${r.total ? `: ${r.score} of ${r.total}` : ''}.`, 'ok', 6000);
    return { hash: `#/youth?class=${r.class_id}` };
  }
  const r = await api('/api/lessons/receive', { method: 'POST', body: got });
  toast(r.own ? 'You made this lesson yourself, so it is already here.' : `“${got.title}” is in My lessons.`, 'ok', 5000);
  return { hash: `#/youth?lesson=${r.id}` };
}
// Paste, scan or open: one box for every way a lesson or finished work can arrive.
function receiveBox(box, { title, hint, done }) {
  box.innerHTML = `<div class="card stack"><b>${esc(title)}</b><span class="dim">${esc(hint)}</span>
    <div class="row"><textarea rows="2" class="paste" placeholder="Paste the whole message here" aria-label="Paste the message" style="flex:1 1 220px"></textarea><button type="button" class="btn gold add">${icon('plus')} Add</button></div>
    <div class="row"><button type="button" class="btn sm ghost scan">${icon('qr')} Scan a code</button><label class="btn sm ghost" style="cursor:pointer">${icon('upload')} Open a file<input type="file" class="file" accept=".txt,.smartbible,text/plain" hidden></label></div>
    <video playsinline muted class="hidden" style="width:100%;border-radius:16px;background:#000"></video></div>`;
  const take = async (text) => { if (!String(text || '').trim()) { toast('Paste the message first.', 'err'); return; } try { done(await receive(text)); } catch (e) { toast(e.message, 'err', 7000); } };
  $('.add', box).onclick = () => take($('.paste', box).value);
  $('.scan', box).onclick = async (e) => { const code = await scanQR($('video', box), e.currentTarget); if (code) take(code); };
  $('.file', box).onchange = async (e) => { const file = e.target.files[0]; if (file) take(await file.text()); e.target.value = ''; };
}

// ================= teaching =================
async function classes(pane) {
  pane.innerHTML = `<div class="card stack"><b>Create a class</b><div class="row"><input type="text" class="nm" maxlength="80" placeholder="Class name, e.g. Wednesday Youth" style="flex:2 1 200px;width:auto">
    <select class="ag" style="width:auto" aria-label="Age group">${ageOptions('Middle School (11-14)')}<option>All ages</option></select><button type="button" class="btn gold mk">${icon('plus')} Create</button></div>
    <p class="dim" style="margin:0">Keep a list of your students, hand out lessons to their phones or on paper, and see how everyone is doing.</p></div><div class="list cls"></div>`;
  const list = $('.cls', pane);
  const load = async () => {
    const r = await api('/api/classes');
    list.innerHTML = r.owned.length ? r.owned.map(c => `<a class="item" href="#/youth?class=${c.id}"><span class="avatar">${icon('users')}</span><span class="grow"><span class="t">${esc(c.name)}</span><div class="s">${esc(c.age_group)} • ${c.students} student${c.students === 1 ? '' : 's'}</div></span>${icon('right')}</a>`).join('')
      : `<div class="empty">${icon('users')}<h3>No classes yet</h3><p>Create your first class above.</p></div>`;
  };
  $('.mk', pane).onclick = async () => {
    const name = $('.nm', pane).value.trim();
    if (!name) { toast('Give the class a name.', 'err'); return; }
    try { const r = await api('/api/classes', { method: 'POST', body: { name, age_group: $('.ag', pane).value } }); location.hash = `#/youth?class=${r.id}`; }
    catch (e) { toast(e.message, 'err'); }
  };
  await load();
}

async function classDetail(pane, id) {
  const r = await api(`/api/classes/${id}`), c = r.class;
  const subOf = (l, u) => r.submissions.find(x => x.lesson_id === l && x.user_id === u);
  const given = r.lessons.filter(l => l.assigned);
  pane.innerHTML = `<a class="btn sm ghost" href="#/youth?tab=Classes">${icon('left')} All classes</a>
    <div class="card stack"><div class="row between"><h2 style="margin:0">${esc(c.name)}</h2><span class="pill">${esc(c.age_group)}</span></div>
      <div class="row"><a class="btn sm" href="#/youth?tab=Lesson%20builder">${icon('sparkle')} New lesson</a><span class="spacer"></span><button type="button" class="btn sm danger del">${icon('trash')} Delete class</button></div></div>
    <div class="sec-title">Lessons</div>
    <div class="list lessons">${r.lessons.length ? r.lessons.map(l => `<div class="item" data-l="${l.id}"><span class="avatar">${icon(KIND_ICON[l.kind] || 'note')}</span><span class="grow"><a class="t" href="#/youth?lesson=${l.id}">${esc(l.title)}</a><div class="s">${KINDS[l.kind] || l.kind}${l.due ? ` • due ${fmtDate(l.due)}` : ''} • ${r.submissions.filter(x => x.lesson_id === l.id).length} of ${r.students.length} done</div></span>
      <button type="button" class="btn sm gold hand">${icon('share')} Hand out</button><label class="check"><input type="checkbox" class="asg" ${l.assigned ? 'checked' : ''}> In progress table</label><input type="date" class="due" value="${l.due ? new Date(l.due).toISOString().slice(0, 10) : ''}" style="width:auto" aria-label="Due date"></div>`).join('') : '<p class="dim">No lessons in this class yet. Make one in the Lesson builder and save it to this class.</p>'}</div>
    <div class="sec-title">Students and progress</div>
    <div class="card stack"><div class="row"><textarea rows="1" class="names" placeholder="Add students, e.g. Naomi, David, Ruth" aria-label="Student names" style="flex:1 1 220px"></textarea><button type="button" class="btn gold addst">${icon('plus')} Add</button></div>
    ${r.students.length ? `<div style="overflow:auto"><table class="progress-table"><thead><tr><th>Student</th><th>Points</th>${given.map(l => `<th title="${esc(l.title)}">${esc(l.title.slice(0, 18))}</th>`).join('')}<th></th></tr></thead>
      <tbody>${r.students.map(u => `<tr data-u="${u.id}"><td>${esc(u.name)}</td><td>${u.points}</td>${given.map(l => { const x = subOf(l.id, u.id); return `<td><button type="button" class="cell" data-c="${l.id}" aria-label="${esc(u.name)}, ${esc(l.title)}: ${x ? 'done' : 'not done yet'}">${x ? (x.total ? `<b class="gold-t">${x.score}/${x.total}</b>` : '✓') : '○'}</button></td>`; }).join('')}<td><button type="button" class="icon-btn gone" aria-label="Remove ${esc(u.name)}">${icon('x')}</button></td></tr>`).join('')}</tbody></table></div>
      <small class="dim">Tap a circle to tick a lesson off yourself. Work that students send you fills in by itself.</small>` : '<p class="dim" style="margin:0">Add the names of your students to follow their progress.</p>'}</div>
    <div class="work-in"></div>`;
  const again = () => classDetail(pane, id).catch((e) => toast(e.message, 'err'));
  receiveBox($('.work-in', pane), { title: 'Work that came back', hint: 'A student sent you a message or shows you a code? Add it here and the table is filled in.', done: again });
  pane.onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    try {
      if (b.classList.contains('del')) { if (await confirmBox(`Delete the class "${c.name}"? Its lessons stay under Saved lessons.`, { ok: 'Delete', danger: true })) { await api(`/api/classes/${id}`, { method: 'DELETE' }); location.hash = '#/youth?tab=Classes'; } }
      else if (b.classList.contains('addst')) { const names = $('.names', pane).value.split(/[,;\n]+/).map(x => x.trim()).filter(Boolean); await api(`/api/classes/${id}/students`, { method: 'POST', body: { names } }); again(); }
      else if (b.classList.contains('hand')) handOut(await api(`/api/lessons/${b.closest('[data-l]').dataset.l}`), c.name, async (l) => { if (!l.assigned) { await api(`/api/lessons/${l.id}`, { method: 'PUT', body: { assigned: true } }); again(); } });
      else if (b.classList.contains('gone')) { const u = r.students.find(x => String(x.id) === b.closest('[data-u]').dataset.u); if (await confirmBox(`Take ${u.name} off the list?`, { ok: 'Take off', danger: true })) { await api(`/api/classes/${id}/students/${u.id}`, { method: 'DELETE' }); again(); } }
      else if (b.classList.contains('cell')) cell(+b.dataset.c, r.students.find(x => String(x.id) === b.closest('[data-u]').dataset.u), again);
    } catch (err) { toast(err.message, 'err'); }
  };
  pane.onchange = async (e) => {
    const row = e.target.closest('[data-l]'); if (!row) return;
    const body = e.target.classList.contains('asg') ? { assigned: e.target.checked } : { due: e.target.value ? new Date(e.target.value + 'T23:59:00').getTime() : null };
    try { await api(`/api/lessons/${row.dataset.l}`, { method: 'PUT', body }); again(); } catch (err) { toast(err.message, 'err'); }
  };
}

// One student and one lesson: look at the work, or tick it off by hand.
async function cell(lesson, student, again) {
  const l = await api(`/api/lessons/${lesson}`);
  let w = null;
  try { w = await api(`/api/work/${lesson}/${student.id}`); } catch { /* not turned in */ }
  if (!w) { await api(`/api/work/${lesson}/${student.id}`, { method: 'PUT', body: { done: true } }); toast(`${student.name}: done.`, 'ok', 1500); again(); return; }
  const a = w.data?.answers || [], quiz = l.kind === 'quiz' && a.length;
  modal({
    title: `${student.name}: ${l.title}`, wide: true,
    body: `<p class="dim">Turned in ${fmtDate(w.created)}${w.total ? ` • ${w.score} of ${w.total}` : ''}</p>${quiz ? `<ol>${l.data.questions.map((q, i) => `<li style="margin-bottom:8px"><b>${esc(q.q)}</b><br>${a[i] == null ? '<span class="dim">No answer</span>' : `${a[i] === q.answer ? '✓' : '✗'} ${esc(q.choices[a[i]] || '')}`}${a[i] === q.answer ? '' : ` <span class="dim">(right: ${esc(q.choices[q.answer])})</span>`}</li>`).join('')}</ol>` : w.data?.text ? `<div class="serif" style="white-space:pre-wrap">${esc(w.data.text)}</div>` : '<p>Ticked off by the teacher.</p>'}`,
    actions: [{ label: 'Take back', kind: 'danger', onClick: async () => { await api(`/api/work/${lesson}/${student.id}`, { method: 'PUT', body: { done: false } }); again(); } }, { label: 'Close', kind: 'gold' }],
  });
}

// Hand a lesson to the students: a message, a code to scan, a file, or paper.
async function handOut(l, cls, onSent = () => {}) {
  const code = await lessonCode(l, cls), link = linkFor(code), small = code.length <= FITS_QR;
  const about = `${KINDS[l.kind]}: ${l.title}${l.due ? ` (due ${fmtDate(l.due)})` : ''}`;
  const message = `${about}${S.user.named ? `\nFrom ${S.user.name}` : ''}\n\n${link ? `Open it here: ${link}\n\nOr copy` : 'Copy'} this whole message, open Dr. Brinson's Smart Bible, go to Youth, My lessons, and paste it there.\n\n${code}`;
  const m = modal({
    title: 'Hand out the lesson', wide: true,
    body: `<div class="row" style="align-items:flex-start">${small ? `<div class="stack" style="flex:0 0 auto;text-align:center"><div class="qr-box">${qrSvg(link && link.length <= FITS_QR ? link : code, 'Lesson code')}</div><small class="dim" style="max-width:230px">Students open Youth, My lessons, and tap Scan a code.</small></div>` : ''}
      <div class="list" style="flex:1 1 260px"><button type="button" class="item" data-h="send"><span class="avatar">${icon('share')}</span><span class="grow"><span class="t">Send to students</span><div class="s">Text message, email or another app</div></span></button>
      <button type="button" class="item" data-h="copy"><span class="avatar">${icon('copy')}</span><span class="grow"><span class="t">Copy the message</span><div class="s">Paste it into a group chat</div></span></button>
      <button type="button" class="item" data-h="file"><span class="avatar">${icon('download')}</span><span class="grow"><span class="t">Save as a file</span><div class="s">To attach to an email</div></span></button>
      <button type="button" class="item" data-h="print"><span class="avatar">${icon('print')}</span><span class="grow"><span class="t">Print for students</span><div class="s">${l.kind === 'quiz' ? 'Without the answers' : 'On paper, or as a PDF'}</div></span></button>
      ${l.kind === 'quiz' ? `<button type="button" class="item" data-h="key"><span class="avatar">${icon('check')}</span><span class="grow"><span class="t">Print the answer key</span><div class="s">For the teacher</div></span></button>` : ''}</div></div>`,
  });
  m.body.addEventListener('click', async (e) => {
    const h = e.target.closest('[data-h]')?.dataset.h; if (!h) return;
    if (h === 'send') await shareText({ title: about, text: message });
    else if (h === 'copy') await copyText(message);
    else if (h === 'file') await saveBlob(`${l.title.replace(/[^\w ()-]+/g, '').trim() || 'Lesson'}.smartbible`, new Blob([message], { type: 'text/plain' }));
    else { m.close(); printLesson(l, h === 'key'); }
    onSent(l);
  });
}
const printLesson = (l, teacher) => exportMenu({ title: l.title, name: l.title, text: lessonText(l.kind, l.data, teacher), html: simpleDoc(l.title, renderLesson(l.kind, l.data, { teacher, print: true }), { subtitle: `${KINDS[l.kind]}${teacher && l.kind === 'quiz' ? ', answer key' : ''}` }) });

function builder(pane) {
  pane.innerHTML = `<div class="card stack">
    <div class="row"><label class="field" style="flex:1 1 160px"><span>Make a</span><select class="kind">${['syllabus', 'weekly', 'quiz', 'worksheet', 'memory', 'assignment'].map(k => `<option value="${k}">${KINDS[k]}</option>`).join('')}</select></label>
    <label class="field" style="flex:1 1 180px"><span>Age group</span><select class="age">${ageOptions('Middle School (11-14)')}</select></label>
    <label class="field wk" style="flex:0 1 110px"><span>Weeks</span><input type="number" class="weeks" min="2" max="16" value="8"></label>
    <label class="field cnt hidden" style="flex:0 1 110px"><span>Questions</span><input type="number" class="count" min="3" max="15" value="8"></label></div>
    <label class="field"><span class="tl">Topic or passage</span><input type="text" class="topic" maxlength="300" placeholder="e.g. The life of Joseph, Psalm 23, Courage, The Fruit of the Spirit"></label>
    <label class="field ins hidden"><span>Instructions for students</span><textarea rows="4" class="instr" placeholder="Read Luke 15 and write about a time you felt lost and found."></textarea></label>
    <div class="row"><button type="button" class="btn gold go">${icon('sparkle')} Create</button><span class="spacer"></span>
    <button type="button" class="btn ghost save hidden">${icon('check')} Save</button><button type="button" class="btn ghost exp hidden">${icon('print')} Print</button></div></div>
    <div class="card out hidden"></div>`;
  const kindSel = $('.kind', pane), out = $('.out', pane);
  let result = null;
  const sync = () => {
    const k = kindSel.value;
    $('.wk', pane).classList.toggle('hidden', k !== 'syllabus');
    $('.cnt', pane).classList.toggle('hidden', k !== 'quiz');
    $('.ins', pane).classList.toggle('hidden', k !== 'assignment');
    $('.tl', pane).textContent = k === 'assignment' ? 'Title' : 'Topic or passage';
    $('.go', pane).innerHTML = k === 'assignment' ? `${icon('check')} Preview` : `${icon('sparkle')} Create`;
  };
  kindSel.onchange = sync; sync();
  $('.go', pane).onclick = async () => {
    const kind = kindSel.value, topic = $('.topic', pane).value.trim(), age = $('.age', pane).value;
    out.classList.remove('hidden'); result = null;
    if (kind === 'assignment') {
      const instructions = $('.instr', pane).value.trim();
      if (!topic || !instructions) { toast('Add a title and instructions.', 'err'); return; }
      result = { kind, title: topic, data: { instructions } };
    } else {
      if (!topic && kind !== 'syllabus') { toast('Enter a topic or passage first.', 'err'); return; }
      const body = { topic, age, weeks: +$('.weeks', pane).value, count: +$('.count', pane).value };
      const r = await aiInto(out, kind, body, { busyText: `Creating your ${KINDS[kind].toLowerCase()}…` });
      if (!r) return;
      const data = r.json || { text: r.text };
      result = { kind, title: data.title || `${KINDS[kind]}: ${topic || 'Foundations of Faith'}`, data };
    }
    out.innerHTML = `<h2 style="margin-top:0">${esc(result.title)}</h2>${renderLesson(result.kind, result.data, { teacher: true })}`;
    linkRefs(out);
    $('.save', pane).classList.remove('hidden'); $('.exp', pane).classList.remove('hidden');
  };
  $('.save', pane).onclick = () => result && saveLessonDialog(result);
  $('.exp', pane).onclick = () => result && printLesson(result, true);
}

async function saveLessonDialog(lesson) {
  const list = (await api('/api/classes')).owned;
  modal({
    title: 'Save the lesson',
    body: `<label class="field"><span>Title</span><input type="text" class="t" maxlength="160" value="${esc(lesson.title)}"></label>
      <label class="field"><span>Class</span><select class="c"><option value="">No class yet</option>${list.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></label>
      <label class="field"><span>Due date (optional)</span><input type="date" class="d"></label>`,
    actions: [{ label: 'Cancel' }, ...[['Save', '', false], ['Save and hand out', 'gold', true]].map(([label, kind, hand]) => ({ label, kind, onClick: async (b) => {
      const classId = $('.c', b).value ? +$('.c', b).value : null, due = $('.d', b).value ? new Date($('.d', b).value + 'T23:59:00').getTime() : null;
      const r = await api('/api/lessons', { method: 'POST', body: { classId, kind: lesson.kind, title: $('.t', b).value.trim() || lesson.title, data: lesson.data, due, assigned: !!classId } });
      toast('Saved.', 'ok', 1500);
      if (hand) handOut(await api(`/api/lessons/${r.id}`), list.find(c => c.id === classId)?.name || '');
      return r;
    } }))],
  });
}

function storyStudio(pane) {
  let player = null, current = null;
  pane.innerHTML = `<div class="card stack"><b>Make an animated Bible story</b>
    <div class="row"><input type="text" class="topic" maxlength="300" placeholder="e.g. Daniel in the lions' den, Zacchaeus, Jesus calms the storm" style="flex:2 1 220px;width:auto"><select class="age" style="width:auto">${ageOptions('Early Elementary (6-8)')}</select>
    <button type="button" class="btn gold go">${icon('sparkle')} Create story</button></div>
    <div class="row"><span class="dim">Ready-made:</span>${STORIES.map(s => `<button type="button" class="btn sm ghost" data-s="${s.id}">${esc(s.title)}</button>`).join('')}</div></div>
    <div class="out"></div><div class="row acts hidden" style="margin:12px 0"><button type="button" class="btn ghost save">${icon('check')} Save or hand out this story</button></div><div class="player"></div>`;
  const out = $('.out', pane), box = $('.player', pane);
  // The player is below a long list, so bring it into view. A ready-made story starts at once.
  const show = (story, autoplay = false) => {
    player?.destroy(); current = story; out.innerHTML = '';
    player = mountTheater(box, story, { autoplay });
    $('.acts', pane).classList.remove('hidden');
    box.scrollIntoView({ behavior: S.prefs.reduceMotion ? 'auto' : 'smooth', block: 'center' });
  };
  pane.addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b) show(STORIES.find(s => s.id === b.dataset.s), true); });
  $('.go', pane).onclick = async () => {
    const topic = $('.topic', pane).value.trim();
    if (!topic) { toast('Which Bible story?', 'err'); return; }
    player?.destroy(); box.innerHTML = '';
    const r = await aiInto(out, 'story', { topic, age: $('.age', pane).value }, { busyText: 'Writing the story and staging the scenes…' });
    if (r?.json?.scenes?.length) show(r.json);
  };
  $('.save', pane).onclick = () => current && saveLessonDialog({ kind: 'story', title: current.title, data: current });
  return () => player?.destroy();
}

async function savedLessons(pane) {
  const [r, cl] = await Promise.all([api('/api/lessons'), api('/api/classes')]);
  const cname = (id) => cl.owned.find(c => c.id === id)?.name;
  pane.innerHTML = r.items.length ? `<div class="list">${r.items.map(l => `<div class="item" data-l="${l.id}"><span class="avatar">${icon(KIND_ICON[l.kind] || 'note')}</span><span class="grow"><a class="t" href="#/youth?lesson=${l.id}">${esc(l.title)}</a><div class="s">${KINDS[l.kind] || l.kind} • ${l.class_id ? esc(cname(l.class_id) || 'Class') : 'Not in a class'} • ${fmtDate(l.created)}</div></span>
    <button type="button" class="btn sm hand">${icon('share')} Hand out</button><select class="mv" style="width:auto" aria-label="Class"><option value="">No class</option>${cl.owned.map(c => `<option value="${c.id}" ${c.id === l.class_id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select><button type="button" class="icon-btn del" aria-label="Delete">${icon('trash')}</button></div>`).join('')}</div>`
    : `<div class="empty">${icon('note')}<h3>No saved lessons yet</h3><p>Lessons you make and save are kept here.</p></div>`;
  pane.onchange = async (e) => { const row = e.target.closest('[data-l]'); if (!row || !e.target.classList.contains('mv')) return; await api(`/api/lessons/${row.dataset.l}`, { method: 'PUT', body: { classId: e.target.value ? +e.target.value : null, assigned: !!e.target.value } }).then(() => toast('Moved.', 'ok', 1500)).catch(err => toast(err.message, 'err')); };
  pane.onclick = async (e) => {
    const id = e.target.closest('[data-l]')?.dataset.l; if (!id) return;
    if (e.target.closest('.hand')) { const l = await api(`/api/lessons/${id}`); handOut(l, cname(l.class_id) || ''); }
    if (e.target.closest('.del') && await confirmBox('Delete this lesson and any work turned in for it?', { ok: 'Delete', danger: true })) { await api(`/api/lessons/${id}`, { method: 'DELETE' }); savedLessons(pane); }
  };
}

// ================= learning =================
async function myLessons(pane) {
  const r = await api('/api/my/assignments');
  pane.innerHTML = `<div class="in"></div>${r.items.length ? `<div class="list">${r.items.map(a => `<div class="item" data-l="${a.id}"><span class="avatar">${icon(KIND_ICON[a.kind] || 'note')}</span><a class="grow" href="#/youth?lesson=${a.id}" style="color:inherit;text-decoration:none"><span class="t">${esc(a.title)}</span><div class="s">${esc(a.class_name)} • ${KINDS[a.kind] || a.kind}${a.due ? ` • due ${fmtDate(a.due)}` : ''}</div></a>${a.done ? `<span class="pill ok">Done${a.score != null ? ` • ${a.score}` : ''}</span>` : (a.due && a.due < Date.now() ? '<span class="pill err">Late</span>' : '<span class="pill gold">To do</span>')}<button type="button" class="icon-btn del" aria-label="Remove">${icon('trash')}</button></div>`).join('')}</div>`
    : `<div class="empty">${icon('check')}<h3>No lessons yet</h3><p>When your teacher sends you a lesson, add it here. The Story Theater and the games are always open.</p></div>`}`;
  receiveBox($('.in', pane), { title: 'Add a lesson from your teacher', hint: 'Copy the whole message your teacher sent and paste it here, or scan the code on their screen.', done: ({ hash }) => { location.hash = hash; } });
  pane.onclick = async (e) => { const b = e.target.closest('.del'); if (b && await confirmBox('Remove this lesson and your answers?', { ok: 'Remove', danger: true })) { await api(`/api/lessons/${b.closest('[data-l]').dataset.l}`, { method: 'DELETE' }); myLessons(pane); } };
}

async function openLesson(pane, id) {
  const l = await api(`/api/lessons/${id}`);
  let player = null;
  pane.innerHTML = `<a class="btn sm ghost" href="${l.class_id ? `#/youth?class=${l.class_id}` : `#/youth?tab=${l.teacher ? 'Saved%20lessons' : 'My%20lessons'}`}">${icon('left')} Back</a>
    <div class="card stack"><div class="row between"><h2 style="margin:0">${esc(l.title)}</h2><span class="pill gold">${KINDS[l.kind] || l.kind}</span></div>${l.from?.teacher ? `<span class="dim">From ${esc(l.from.teacher)}</span>` : ''}${l.due ? `<span class="dim">Due ${fmtDate(l.due)}</span>` : ''}
    ${l.teacher ? `<div class="row"><button type="button" class="btn sm gold hand">${icon('share')} Hand out</button><button type="button" class="btn sm ghost exp">${icon('print')} Print</button></div>` : ''}</div>
    <div class="body"></div><div class="fin"></div>`;
  const body = $('.body', pane), fin = $('.fin', pane);
  $('.exp', pane)?.addEventListener('click', () => printLesson(l, true));
  $('.hand', pane)?.addEventListener('click', async () => { const c = l.class_id ? (await api('/api/classes')).owned.find(x => x.id === l.class_id) : null; handOut(l, c?.name || ''); });
  const finished = () => openLesson(pane, id);

  if (l.kind === 'story' && l.data?.scenes) {
    body.innerHTML = '<div class="card th"></div>';
    player = mountTheater($('.th', body), l.data, { onDone: () => { if (!l.teacher && !l.submission && !fin.innerHTML) submitBox(fin, l, { label: 'I watched the story', text: false, done: finished }); } });
  } else if (l.kind === 'quiz' && l.data?.questions) quizLesson(body, l, finished);
  else {
    body.innerHTML = `<div class="card">${renderLesson(l.kind, l.data, { teacher: l.teacher })}</div>`;
    linkRefs(body);
    if (!l.teacher && !l.submission) submitBox(fin, l, { label: 'I am finished', text: l.kind !== 'syllabus', done: finished });
  }
  if (!l.teacher && l.submission) turnedIn(fin, l);
  return () => player?.destroy();
}

// Finished: the student sends the work back to the teacher.
async function turnedIn(box, l) {
  const w = l.submission;
  box.innerHTML = `<div class="card gold stack"><b>✓ Finished ${fmtDate(w.created)}${w.total ? `: ${w.score} of ${w.total}` : ''}</b>${w.data?.text ? `<div class="serif" style="white-space:pre-wrap">${esc(w.data.text)}</div>` : ''}
    <div class="row">${S.user.named ? '' : '<input type="text" class="nm" maxlength="80" placeholder="Your name" aria-label="Your name" style="flex:1 1 160px;width:auto">'}<button type="button" class="btn gold send">${icon('share')} Send it to your teacher</button><button type="button" class="btn show">${icon('qr')} Show a code to scan</button></div><div class="qr"></div></div>`;
  const code = async () => {
    const nm = $('.nm', box)?.value.trim();
    if (!S.user.named && !nm) { toast('Type your name first, so your teacher knows whose work it is.', 'err'); return null; }
    if (nm) await api('/api/me', { method: 'PUT', body: { name: nm } });
    return workCode(l, { answers: w.data?.answers, text: w.data?.text, at: w.created });
  };
  $('.send', box).onclick = async () => {
    const c = await code(); if (!c) return;
    shareText({ title: l.title, text: `${S.user.name} finished “${l.title}”${w.total ? `: ${w.score} of ${w.total}` : ''}.\n${w.data?.text ? `\n${w.data.text}\n` : ''}\nTo add it to your class list, copy this whole message and paste it under Work that came back.\n\n${c}` });
  };
  $('.show', box).onclick = async () => {
    const c = await code(); if (!c) return;
    if (c.length > FITS_QR) { toast('This answer is too long for a code. Send it as a message instead.', 'err', 5000); return; }
    $('.qr', box).innerHTML = `<div class="qr-box">${qrSvg(c, 'Finished work')}</div><small class="dim">Your teacher opens the class and taps Scan a code.</small>`;
  };
}

function submitBox(box, l, { label, text, done }) {
  box.innerHTML = `<div class="card stack">${text ? '<label class="field"><span>Your answer</span><textarea rows="6" class="ans" maxlength="10000" placeholder="Write your answers here…"></textarea></label>' : ''}
    <button type="button" class="btn gold sub">${icon('check')} ${esc(label)}</button></div>`;
  $('.sub', box).onclick = async (e) => {
    const t = $('.ans', box)?.value.trim() || '', b = e.currentTarget;
    if (text && !t) { toast('Write your answer first.', 'err'); return; }
    b.disabled = true;
    try { await api(`/api/lessons/${l.id}/submit`, { method: 'POST', body: { text: t } }); toast('Great job!', 'ok'); done(); }
    catch (err) { toast(err.message, 'err'); b.disabled = false; }
  };
}

function quizLesson(body, l, finished) {
  const qs = l.data.questions, done = l.submission, seen = done || l.teacher;
  const answers = done?.data?.answers || [];
  body.innerHTML = `<div class="stack">${qs.map((q, i) => `<div class="card stack" data-q="${i}"><div class="quiz-q">${i + 1}. ${esc(q.q)}</div><div class="opts">${q.choices.map((c, k) => `<button type="button" class="opt ${seen ? (k === q.answer ? 'right' : answers[i] === k ? 'wrong' : '') : ''}" data-k="${k}" ${seen ? 'disabled' : ''}>${esc(c)}</button>`).join('')}</div>${seen && q.explain ? `<p class="dim" style="margin:0">${esc(q.explain)} ${q.ref ? `<a href="${refToHash(q.ref)}">${esc(q.ref)}</a>` : ''}</p>` : ''}</div>`).join('')}
    ${seen ? '' : `<button type="button" class="btn gold lg sub">${icon('check')} Turn in my answers</button>`}</div>`;
  if (seen) return;
  const picks = [];
  body.onclick = async (e) => {
    const b = e.target.closest('.opt');
    if (b && !b.disabled) {
      const qi = +b.closest('[data-q]').dataset.q;
      picks[qi] = +b.dataset.k;
      $$(`[data-q="${qi}"] .opt`, body).forEach(x => x.classList.toggle('pick', x === b));
      return;
    }
    if (e.target.closest('.sub')) {
      if (picks.filter(x => x != null).length < qs.length && !(await confirmBox('Some questions have no answer. Turn in anyway?', { ok: 'Turn in' }))) return;
      try { const r = await api(`/api/lessons/${l.id}/submit`, { method: 'POST', body: { answers: qs.map((_, i) => picks[i] ?? null) } }); toast(`You got ${r.score} of ${r.total}!`, 'ok', 6000); finished(); }
      catch (err) { toast(err.message, 'err'); }
    }
  };
}

// ================= shared rendering =================
export function renderLesson(kind, data, { teacher = false, print = false } = {}) {
  data = data || {};
  if (kind === 'syllabus' && data.weeks) {
    return `${data.overview ? `<p>${esc(data.overview)}</p>` : ''}${data.ageGroup ? `<p class="dim">${esc(data.ageGroup)}</p>` : ''}
      ${data.weeks.map(w => `<div class="${print ? '' : 'card '}stack" style="margin:10px 0"><h3 style="margin:0">Week ${w.week}: ${esc(w.title)}</h3>
      <div><b>Scripture:</b> ${esc(w.scripture)} • <b>Memory verse:</b> ${esc(w.memoryVerse)}</div><div><b>Big idea:</b> ${esc(w.bigIdea)}</div>
      <div><b>Activities</b><ul>${(w.activities || []).map(a => `<li>${esc(a)}</li>`).join('')}</ul></div><div><b>Discussion</b><ol>${(w.discussion || []).map(a => `<li>${esc(a)}</li>`).join('')}</ol></div></div>`).join('')}`;
  }
  if (kind === 'quiz' && data.questions) {
    return `<ol>${data.questions.map(q => `<li style="margin-bottom:10px"><b>${esc(q.q)}</b><ol type="A">${q.choices.map((c, k) => `<li>${esc(c)}${teacher && k === q.answer ? ' ✓' : ''}</li>`).join('')}</ol>${teacher && q.explain ? `<div class="dim">${esc(q.explain)} (${esc(q.ref || '')})</div>` : ''}</li>`).join('')}</ol>`;
  }
  if (kind === 'memory' && data.verses) {
    return data.verses.map(v => `<div style="margin:10px 0"><b>${esc(v.ref)}</b><blockquote class="serif" style="margin:4px 0">${esc(v.text)}</blockquote><div class="dim">💡 ${esc(v.tip)}</div>${print ? '' : `<a class="btn sm" href="#/games?play=scramble&ref=${encodeURIComponent(v.ref)}&text=${encodeURIComponent(v.text)}">${icon('game')} Practice</a>`}</div>`).join('');
  }
  if (kind === 'story' && data.scenes) return `<p><b>${esc(data.ref || '')}</b></p>${data.scenes.map((s, i) => `<p><b>Scene ${i + 1}: ${esc(s.setting)}</b></p>${beatsIn(s).filter(b => b.t).map(b => (b.who ? `<p><i>${esc(b.who)}:</i> “${esc(b.t)}”</p>` : `<p>${esc(b.t)}</p>`)).join('')}`).join('')}${data.moral ? `<p><b>Remember:</b> ${esc(data.moral)}</p>` : ''}`;
  if (kind === 'assignment') return `<div style="white-space:pre-wrap;font-size:1.05em">${esc(data.instructions || '')}</div>`;
  return `<div class="md">${md(data.text || '')}</div>`;
}

function lessonText(kind, data, teacher = false) {
  data = data || {};
  if (kind === 'syllabus' && data.weeks) return data.weeks.map(w => `Week ${w.week}: ${w.title}\nScripture: ${w.scripture}\nMemory verse: ${w.memoryVerse}\nBig idea: ${w.bigIdea}`).join('\n\n');
  if (kind === 'quiz' && data.questions) return data.questions.map((q, i) => `${i + 1}. ${q.q}\n${q.choices.map((c, k) => `   ${'ABCDEF'[k]}. ${c}`).join('\n')}${teacher ? `\n   Answer: ${'ABCDEF'[q.answer]}` : ''}`).join('\n\n');
  if (kind === 'memory' && data.verses) return data.verses.map(v => `${v.ref}\n${v.text}`).join('\n\n');
  if (kind === 'story' && data.scenes) return `${data.title}\n\n${data.scenes.map(s => beatsIn(s).filter(b => b.t).map(b => (b.who ? `${b.who}: “${b.t}”` : b.t)).join('\n')).join('\n\n')}`;
  if (kind === 'assignment') return data.instructions || '';
  return data.text || '';
}

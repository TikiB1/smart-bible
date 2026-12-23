// Kids Game Center: Bible trivia, word search, memory match, matching, verse scramble and Story Theater,
// with points, levels and badges. Several children can play on one device, each with their own points.
import { S, setPref } from '../state.js';
import { api, ai } from '../api.js';
import { $, $$, esc, icon, toast, modal, buzz, ask, confirmBox } from '../ui.js';
import { TRIVIA, WORD_THEMES, MATCH_SETS, SCRAMBLE, STORIES } from '../gamedata.js';
import { ageOptions } from '../aiui.js';
import { mountTheater } from '../theater.js';
import { refToHash } from './bible.js';

const GAMES = [
  ['trivia', 'Bible Trivia', 'star', 'Answer questions and learn as you go'],
  ['wordsearch', 'Word Search', 'search', 'Find the hidden Bible words'],
  ['memory', 'Memory Match', 'layers', 'Flip cards to find the pairs'],
  ['matching', 'Matching', 'link', 'Connect each hero to what they did'],
  ['scramble', 'Verse Scramble', 'shuffle', 'Put the verse back in order'],
  ['story', 'Story Theater', 'video', 'Watch Bible stories come alive'],
];
const shuffle = (a) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
const rand = (n) => Math.floor(Math.random() * n);

export default async function games(el, ctx) {
  const play = ctx.query.get('play');
  ctx.title('Kids Game Center', 'Learn the Bible through play');
  el.innerHTML = `<div class="view-head"><h1>Kids Game Center</h1><p>Learn the Bible through play.</p></div>
    <div class="card game-head"><span class="lvl">Level <b class="lv">1</b></span><div class="progress" title="Points to the next level"><i style="width:0%"></i></div>
    <span class="pill gold pts">0 points</span><button type="button" class="btn sm ghost who-btn" title="Change who is playing">${icon('user')} <span class="pn">Me</span></button><button type="button" class="btn sm ghost badges-btn">${icon('trophy')} Badges</button></div>
    <div class="stage-area"></div>`;
  const area = $('.stage-area', el);
  let me = null, cleanup = () => {};
  const paintMe = () => {
    if (!me) return;
    $('.lv', el).textContent = me.level;
    $('.pn', el).textContent = me.name;
    $('.pts', el).textContent = `${me.points} points`;
    const pct = me.next ? Math.round(((me.points - me.prev) / (me.next - me.prev)) * 100) : 100;
    $('.progress i', el).style.width = `${Math.max(2, Math.min(100, pct))}%`;
  };
  const loadMe = () => api('/api/games/me').then(r => { me = r; paintMe(); }).catch(() => {});
  loadMe();
  $('.badges-btn', el).onclick = showBadges;
  $('.who-btn', el).onclick = players;

  // Who is playing? A phone is often shared by brothers and sisters.
  async function players() {
    const r = await api('/api/games/players');
    const m = modal({ title: 'Who is playing?', body: `<div class="list">${r.items.map(p => `<div class="item" data-id="${esc(p.id)}"><span class="avatar">${esc((p.name || '?')[0].toUpperCase())}</span><button type="button" class="grow pick" style="text-align:left;background:none;border:0;color:inherit;padding:0;cursor:pointer"><span class="t">${esc(p.name)}${p.id === r.now ? ' <span class="pill gold">Playing</span>' : ''}</span><div class="s">Level ${p.level} • ${p.points} points</div></button>${p.id === 'me' ? '' : `<button type="button" class="icon-btn del" aria-label="Remove ${esc(p.name)}">${icon('trash')}</button>`}</div>`).join('')}</div>`,
      actions: [{ label: 'Add a player', html: `${icon('plus')} Add a player`, kind: 'gold', onClick: async () => {
        const name = await ask('Add a player', { label: 'Name', placeholder: 'First name', ok: 'Add' });
        if (!name) return;
        const n = await api('/api/games/players', { method: 'POST', body: { name } });
        pick(n.id);
      } }] });
    const pick = (id) => { setPref('player', id); loadMe(); if (!play) home(); toast('Have fun!', 'ok', 1500); };
    m.body.addEventListener('click', async (e) => {
      const id = e.target.closest('[data-id]')?.dataset.id; if (!id) return;
      if (e.target.closest('.del')) {
        const name = r.items.find(p => String(p.id) === id)?.name;
        if (!(await confirmBox(`Remove ${name} with all points and badges?`, { ok: 'Remove', danger: true }))) return;
        await api(`/api/games/players/${id}`, { method: 'DELETE' });
        m.close();
        if (String(r.now) === id) pick('me'); else if (!play) home();
      } else if (e.target.closest('.pick')) { m.close(); pick(id); }
    });
  }
  const boardRows = (items) => items.filter(u => u.points).sort((a, b) => b.points - a.points).map((u, i) => `<div class="item"><span class="avatar">${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span><span class="grow"><span class="t">${esc(u.name)}</span><div class="s">Level ${u.level}</div></span><b>${u.points}</b></div>`).join('') || '<p class="dim">Be the first on the board!</p>';

  async function finish(game, score, extra = '') {
    score = Math.max(0, Math.min(100, Math.round(score)));
    confetti();
    buzz([40, 60, 40]);
    let msg = `<p style="font-size:1.3em;margin:0">You scored <b class="gold-t">${score}</b>!</p>${extra}`;
    const before = new Set((me?.badges || []).filter(b => b.earned).map(b => b.id));
    try {
      const r = await api('/api/games/score', { method: 'POST', body: { game, score } });
      const fresh = r.badges.filter(b => b.earned && !before.has(b.id));
      const leveled = me && r.level > me.level;
      me = r; paintMe();
      msg += `<p>+${score} points • Level ${r.level}${leveled ? ' 🎉 <b>Level up!</b>' : ''}</p>`;
      if (fresh.length) msg += `<div class="badges">${fresh.map(b => `<div class="badge-item got"><div class="medal">${b.icon}</div><b>${esc(b.name)}</b><div class="dim">${esc(b.desc)}</div></div>`).join('')}</div>`;
    } catch (e) { msg += `<p class="dim">${esc(e.message)}</p>`; }
    modal({ title: 'Well done!', body: msg, actions: [{ label: 'Game Center', onClick: () => { location.hash = '#/games'; } }, { label: 'Play again', kind: 'gold', onClick: () => { location.hash = `#/games?play=${game}&r=${Date.now()}`; } }] });
  }

  async function showBadges() {
    const [mine, board] = await Promise.all([api('/api/games/me'), api('/api/games/players')]);
    modal({ title: `Badges for ${mine.name}`, wide: true, body: `<div class="badges">${mine.badges.map(b => `<div class="badge-item ${b.earned ? 'got' : ''}"><div class="medal">${b.icon}</div><b>${esc(b.name)}</b><div class="dim">${esc(b.desc)}</div></div>`).join('')}</div>
      <div class="sec-title">Top players</div><div class="list">${boardRows(board.items)}</div>` });
  }

  // ---------- home ----------
  function home() {
    area.innerHTML = `<div class="grid">${GAMES.map(([id, name, ic, desc]) => `<a class="tile" href="#/games?play=${id}">${icon(ic)}<b>${name}</b><span>${desc}</span></a>`).join('')}</div>
      <div class="sec-title">Top players</div><div class="list board"></div>`;
    api('/api/games/players').then(r => { const b = $('.board', area); if (b) b.innerHTML = boardRows(r.items); }).catch(() => {});
  }

  // ---------- trivia ----------
  function trivia() {
    area.innerHTML = `<div class="card stack"><h2 class="script" style="font-size:40px;margin:0">Bible Trivia</h2>
      <div class="row"><select class="set" style="width:auto"><option value="all">Whole Bible</option><option value="ot">Old Testament</option><option value="nt">New Testament</option></select>
      <span class="dim">or</span><input type="text" class="topic" placeholder="Any topic, e.g. Moses or the Red Sea" style="flex:1 1 180px;width:auto"><select class="age" style="width:auto">${ageOptions()}</select></div>
      <button type="button" class="btn gold lg go">${icon('play')} Start</button></div>`;
    $('.go', area).onclick = async (e) => {
      const topic = $('.topic', area).value.trim();
      let qs;
      if (topic) {
        e.currentTarget.disabled = true; e.currentTarget.innerHTML = '<span class="spin"></span> Writing questions…';
        try { const r = await ai('trivia', { topic, age: $('.age', area).value }); qs = r.json?.questions; } catch (err) { toast(`${err.message} Here is a quiz from the whole Bible.`, 'err', 6000); }
      }
      if (!qs?.length) { const set = $('.set', area).value; qs = shuffle(TRIVIA.filter(q => set === 'all' || q.t === set || q.t === 'all')).slice(0, 10); }
      runQuiz(qs, 'trivia', topic || 'Bible Trivia');
    };
  }

  function runQuiz(qs, game, title) {
    let i = 0, right = 0;
    const next = () => {
      if (i >= qs.length) { finish(game, (right / qs.length) * 100, `<p>${right} of ${qs.length} right.</p>`); return; }
      const q = qs[i];
      const order = shuffle(q.choices.map((c, k) => k));
      area.innerHTML = `<div class="card stack"><div class="row between"><b class="gold-t">${esc(title)}</b><span class="pill">Question ${i + 1} of ${qs.length}</span></div>
        <div class="progress"><i style="width:${(i / qs.length) * 100}%"></i></div>
        <div class="quiz-q">${esc(q.q)}</div><div class="opts">${order.map(k => `<button type="button" class="opt" data-k="${k}">${esc(q.choices[k])}</button>`).join('')}</div>
        <div class="fb"></div></div>`;
      $('.opts', area).onclick = (e) => {
        const b = e.target.closest('.opt'); if (!b) return;
        const k = +b.dataset.k, ok = k === q.answer;
        $$('.opt', area).forEach(x => { x.disabled = true; if (+x.dataset.k === q.answer) x.classList.add('right'); });
        if (ok) { right++; buzz(30); } else { b.classList.add('wrong'); buzz([60, 40, 60]); }
        $('.fb', area).innerHTML = `<div class="notice ${ok ? '' : 'err'}"><b>${ok ? 'Correct! 🎉' : 'Not quite.'}</b> ${esc(q.explain || '')} ${q.ref ? `<a href="${refToHash(q.ref)}" target="_self">${esc(q.ref)}</a>` : ''}</div>
          <button type="button" class="btn gold nx">${i === qs.length - 1 ? 'See my score' : 'Next question'} ${icon('right')}</button>`;
        $('.nx', area).onclick = () => { i++; next(); };
        $('.nx', area).focus();
      };
    };
    next();
  }

  // ---------- word search ----------
  function wordsearch() {
    const theme = WORD_THEMES.find(t => t.id === ctx.query.get('theme')) || WORD_THEMES[rand(WORD_THEMES.length)];
    const words = theme.words.filter(w => w.length <= 12);
    const size = Math.max(10, Math.min(13, Math.max(...words.map(w => w.length)) + 1));
    const dirs = [[0, 1], [1, 0], [1, 1], [-1, 1]];
    const made = makeGrid(words, size, dirs);
    if (!made) { area.innerHTML = '<div class="notice err">Could not build the puzzle. Try again.</div>'; return; }
    const { g, placed } = made;
    const found = new Set();
    const t0 = Date.now();
    area.innerHTML = `<div class="card stack"><div class="row between"><h2 class="script" style="font-size:40px;margin:0">${esc(theme.name)}</h2>
      <select class="th" style="width:auto">${WORD_THEMES.map(t => `<option value="${t.id}" ${t.id === theme.id ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select></div>
      <p class="dim" style="margin:0">Drag across a word, or tap its first and last letters. ${esc(theme.ref)}</p>
      <div class="words">${placed.map(p => `<span class="pill" data-w="${p.w}">${p.w}</span>`).join('')}</div>
      <div class="ws-grid" style="grid-template-columns:repeat(${size},1fr)">${g.map((row, r) => row.map((ch, c) => `<span data-r="${r}" data-c="${c}">${ch}</span>`).join('')).join('')}</div></div>`;
    $('.th', area).onchange = (e) => { location.hash = `#/games?play=wordsearch&theme=${e.target.value}`; };
    const grid = $('.ws-grid', area);
    const cell = (r, c) => grid.querySelector(`span[data-r="${r}"][data-c="${c}"]`);
    let start = null, anchor = null, path = [];
    const lineCells = (a, b) => {
      const dr = Math.sign(b.r - a.r), dc = Math.sign(b.c - a.c), n = Math.max(Math.abs(b.r - a.r), Math.abs(b.c - a.c));
      if (!(a.r === b.r || a.c === b.c || Math.abs(b.r - a.r) === Math.abs(b.c - a.c))) return null;
      return Array.from({ length: n + 1 }, (_, i) => ({ r: a.r + dr * i, c: a.c + dc * i }));
    };
    const at = (e) => { const s = document.elementFromPoint(e.clientX, e.clientY)?.closest('.ws-grid span'); return s ? { r: +s.dataset.r, c: +s.dataset.c } : null; };
    const paint = (cells) => { $$('.sel', grid).forEach(s => s.classList.remove('sel')); (cells || []).forEach(p => cell(p.r, p.c).classList.add('sel')); };
    const check = (cells) => {
      if (!cells || cells.length < 2) return false;
      const s = cells.map(p => g[p.r][p.c]).join(''), rev = [...s].reverse().join('');
      const w = words.find(x => !found.has(x) && (x === s || x === rev));
      if (!w) return false;
      found.add(w);
      cells.forEach(p => cell(p.r, p.c).classList.add('found'));
      $(`.pill[data-w="${w}"]`, area).classList.add('found');
      buzz(30);
      if (found.size === words.length) setTimeout(() => finish('wordsearch', Math.max(60, 100 - Math.floor((Date.now() - t0) / 20000)), `<p>You found all ${words.length} words!</p>`), 400);
      return true;
    };
    grid.addEventListener('pointerdown', (e) => { const p = at(e); if (!p) return; start = p; path = [p]; grid.setPointerCapture(e.pointerId); paint(path); });
    grid.addEventListener('pointermove', (e) => { if (!start) return; const p = at(e); if (!p) return; const cells = lineCells(start, p); if (cells) { path = cells; paint(path); } });
    grid.addEventListener('pointerup', (e) => {
      if (!start) return;
      const tap = path.length === 1;
      start = null;
      if (tap) {
        const p = path[0];
        if (anchor) { const cells = lineCells(anchor, p); cell(anchor.r, anchor.c).classList.remove('anchor'); anchor = null; if (!check(cells)) { grid.classList.add('shake'); setTimeout(() => grid.classList.remove('shake'), 400); } paint([]); }
        else { anchor = p; cell(p.r, p.c).classList.add('anchor'); paint([]); }
        return;
      }
      if (anchor) { cell(anchor.r, anchor.c).classList.remove('anchor'); anchor = null; }
      if (!check(path)) { grid.classList.add('shake'); setTimeout(() => grid.classList.remove('shake'), 400); }
      paint([]);
    });
  }

  // ---------- memory match ----------
  function memory() {
    const set = MATCH_SETS.find(s => s.id === ctx.query.get('set')) || MATCH_SETS[0];
    const pairs = shuffle(set.pairs).slice(0, set.id === 'verses' ? 6 : 8);
    const cards = shuffle(pairs.flatMap((p, i) => [{ i, text: p[0] }, { i, text: p[1] }]));
    let open = [], moves = 0, done = 0, lock = false;
    area.innerHTML = `<div class="card stack"><div class="row between"><h2 class="script" style="font-size:40px;margin:0">Memory Match</h2>
      <select class="st" style="width:auto">${MATCH_SETS.map(s => `<option value="${s.id}" ${s.id === set.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>
      <p class="dim" style="margin:0">Flip two cards. Find each person (or verse) and its match. Moves: <b class="mv">0</b></p>
      <div class="mem-grid">${cards.map((c, k) => `<button type="button" class="mem-card" data-k="${k}" aria-label="Card ${k + 1}"><span class="face2 back">✝</span><span class="face2 front">${esc(c.text)}</span></button>`).join('')}</div></div>`;
    $('.st', area).onchange = (e) => { location.hash = `#/games?play=memory&set=${e.target.value}`; };
    $('.mem-grid', area).onclick = (e) => {
      const b = e.target.closest('.mem-card'); if (!b || lock || b.classList.contains('flip')) return;
      b.classList.add('flip');
      open.push(b);
      if (open.length < 2) return;
      moves++; $('.mv', area).textContent = moves;
      const [a, c] = open; open = [];
      if (cards[a.dataset.k].i === cards[c.dataset.k].i) {
        a.classList.add('done'); c.classList.add('done'); done++; buzz(30);
        if (done === pairs.length) setTimeout(() => finish('memory', Math.max(40, 100 - (moves - pairs.length) * 5), `<p>${moves} moves.</p>`), 500);
      } else { lock = true; setTimeout(() => { a.classList.remove('flip'); c.classList.remove('flip'); lock = false; }, 950); }
    };
  }

  // ---------- matching ----------
  function matching() {
    const set = MATCH_SETS.find(s => s.id === ctx.query.get('set')) || MATCH_SETS[0];
    const pairs = shuffle(set.pairs).slice(0, 6);
    const right = shuffle(pairs.map((p, i) => ({ i, text: p[1] })));
    let pick = null, mistakes = 0, done = 0;
    area.innerHTML = `<div class="card stack"><div class="row between"><h2 class="script" style="font-size:40px;margin:0">Matching</h2>
      <select class="st" style="width:auto">${MATCH_SETS.map(s => `<option value="${s.id}" ${s.id === set.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select></div>
      <p class="dim" style="margin:0">Tap one on the left, then its match on the right.</p>
      <div class="match-cols"><div class="stack L">${pairs.map((p, i) => `<button type="button" class="opt" data-i="${i}">${esc(p[0])}</button>`).join('')}</div>
      <div class="stack R">${right.map(r => `<button type="button" class="opt" data-i="${r.i}">${esc(r.text)}</button>`).join('')}</div></div></div>`;
    $('.st', area).onchange = (e) => { location.hash = `#/games?play=matching&set=${e.target.value}`; };
    $('.L', area).onclick = (e) => { const b = e.target.closest('.opt'); if (!b || b.disabled) return; $$('.L .opt', area).forEach(x => x.classList.remove('pick')); b.classList.add('pick'); pick = b; };
    $('.R', area).onclick = (e) => {
      const b = e.target.closest('.opt'); if (!b || b.disabled) return;
      if (!pick) { toast('First tap a name on the left.'); return; }
      if (pick.dataset.i === b.dataset.i) {
        [pick, b].forEach(x => { x.classList.remove('pick'); x.classList.add('right'); x.disabled = true; });
        pick = null; done++; buzz(30);
        if (done === pairs.length) setTimeout(() => finish('matching', Math.max(40, 100 - mistakes * 10), `<p>${mistakes} mistake${mistakes === 1 ? '' : 's'}.</p>`), 400);
      } else { mistakes++; b.classList.add('wrong'); buzz([60, 40, 60]); setTimeout(() => b.classList.remove('wrong'), 600); }
    };
  }

  // ---------- verse scramble ----------
  function scramble() {
    const custom = ctx.query.get('text') ? { ref: ctx.query.get('ref') || '', text: ctx.query.get('text').slice(0, 400) } : null;
    const lvl = +(ctx.query.get('lvl') || 1);
    const pool = SCRAMBLE.filter(v => v.lvl <= lvl + 1);
    const v = custom || pool[rand(pool.length)];
    const words = v.text.split(/\s+/);
    const size = words.length > 16 ? 3 : words.length > 10 ? 2 : 1;
    const chunks = []; for (let i = 0; i < words.length; i += size) chunks.push(words.slice(i, i + size).join(' '));
    const order = shuffle(chunks.map((c, i) => i));
    let at = 0, mistakes = 0;
    area.innerHTML = `<div class="card stack" style="text-align:center"><div class="row between"><h2 class="script" style="font-size:40px;margin:0">Verse Scramble</h2>
      <select class="lv2" style="width:auto">${[['1', 'Easy'], ['2', 'Medium'], ['3', 'Hard']].map(([k, l]) => `<option value="${k}" ${+k === lvl ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <b class="gold-t" style="font-size:1.2em">${esc(v.ref)}</b><p class="dim" style="margin:0">Tap the pieces in the right order.</p>
      <div class="answer-line"></div><div class="tiles">${order.map(i => `<button type="button" data-i="${i}">${esc(chunks[i])}</button>`).join('')}</div>
      <div class="row" style="justify-content:center"><button type="button" class="btn sm ghost hint">${icon('eye')} Hint</button><button type="button" class="btn sm ghost hear">${icon('volume')} Hear it</button></div></div>`;
    $('.lv2', area).onchange = (e) => { location.hash = `#/games?play=scramble&lvl=${e.target.value}`; };
    const line = $('.answer-line', area);
    const place = (b) => {
      b.classList.add('used'); b.disabled = true;
      line.insertAdjacentHTML('beforeend', `<span class="pill gold" style="font-size:1.1em">${esc(chunks[at])}</span>`);
      at++;
      if (at === chunks.length) setTimeout(() => finish('scramble', Math.max(40, 100 - mistakes * 8), `<blockquote class="serif" style="font-size:1.15em">“${esc(v.text)}” <b>${esc(v.ref)}</b></blockquote>`), 400);
    };
    $('.tiles', area).onclick = (e) => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      if (+b.dataset.i === at) { place(b); buzz(20); }
      else { mistakes++; b.classList.add('shake'); buzz([60, 40, 60]); setTimeout(() => b.classList.remove('shake'), 400); }
    };
    $('.hint', area).onclick = () => { const b = $(`.tiles button[data-i="${at}"]`, area); if (!b) return; mistakes++; b.classList.add('shake'); b.focus(); setTimeout(() => b.classList.remove('shake'), 500); };
    $('.hear', area).onclick = () => import('../talker.js').then(({ say }) => say(`${v.ref}. ${v.text}`));
  }

  // ---------- story theater ----------
  function story() {
    const id = ctx.query.get('story');
    const s = STORIES.find(x => x.id === id);
    if (!s) {
      area.innerHTML = `<div class="card stack"><h2 class="script" style="font-size:40px;margin:0">Story Theater</h2><p class="dim" style="margin:0">Pick a story to watch. Leaders can make new animated stories in the Youth Pastor area.</p>
        <div class="grid">${STORIES.map(x => `<a class="tile" href="#/games?play=story&story=${x.id}">${icon('video')}<b>${esc(x.title)}</b><span>${esc(x.ref)}</span></a>`).join('')}</div></div>`;
      return;
    }
    area.innerHTML = '<div class="card th"></div><div class="quiz"></div>';
    const player = mountTheater($('.th', area), s, {
      onDone: () => {
        const q = $('.quiz', area);
        q.innerHTML = `<div class="card stack" style="text-align:center"><b class="gold-t">${esc(s.moral)}</b><button type="button" class="btn gold">${icon('star')} Take the story quiz</button></div>`;
        q.querySelector('button').onclick = () => { player.destroy(); runQuiz(s.quiz.map(x => ({ ...x, explain: '', ref: s.ref })), 'story', s.title); };
      },
    });
    cleanup = () => player.destroy();
  }

  const views = { trivia, wordsearch, memory, matching, scramble, story };
  (views[play] || home)();
  return () => { cleanup(); import('../tts.js').then(({ stopSpeaking }) => stopSpeaking()); };
}

function makeGrid(words, size, dirs) {
  for (let attempt = 0; attempt < 60; attempt++) {
    const g = Array.from({ length: size }, () => Array(size).fill(''));
    const placed = [];
    let ok = true;
    for (const w of [...words].sort((a, b) => b.length - a.length)) {
      let done = false;
      for (let t = 0; t < 300 && !done; t++) {
        const [dr, dc] = dirs[rand(dirs.length)];
        const r0 = rand(size), c0 = rand(size), r1 = r0 + dr * (w.length - 1), c1 = c0 + dc * (w.length - 1);
        if (r1 < 0 || r1 >= size || c1 < 0 || c1 >= size) continue;
        let fits = true;
        for (let i = 0; i < w.length; i++) { const ch = g[r0 + dr * i][c0 + dc * i]; if (ch && ch !== w[i]) { fits = false; break; } }
        if (!fits) continue;
        for (let i = 0; i < w.length; i++) g[r0 + dr * i][c0 + dc * i] = w[i];
        placed.push({ w, r0, c0, dr, dc }); done = true;
      }
      if (!done) { ok = false; break; }
    }
    if (!ok) continue;
    const A = 'ABCDEFGHIJKLMNOPRSTUVWY';
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (!g[r][c]) g[r][c] = A[rand(A.length)];
    return { g, placed: placed.sort((a, b) => words.indexOf(a.w) - words.indexOf(b.w)) };
  }
  return null;
}

function confetti() {
  if (S.prefs.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas');
  c.className = 'confetti'; c.width = innerWidth; c.height = innerHeight;
  document.body.appendChild(c);
  const x = c.getContext('2d');
  const colors = ['#f4c95d', '#ffe9a8', '#b57bff', '#7d3cff', '#5ddc94', '#ff7aa8'];
  const bits = Array.from({ length: 140 }, () => ({ x: innerWidth / 2 + (Math.random() - 0.5) * 200, y: innerHeight / 3, vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 14 - 4, s: 4 + Math.random() * 6, r: Math.random() * 6, col: colors[rand(colors.length)] }));
  const t0 = performance.now();
  const step = (t) => {
    x.clearRect(0, 0, c.width, c.height);
    for (const b of bits) { b.vy += 0.35; b.x += b.vx; b.y += b.vy; b.r += 0.2; x.save(); x.translate(b.x, b.y); x.rotate(b.r); x.fillStyle = b.col; x.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2); x.restore(); }
    if (t - t0 < 2600) requestAnimationFrame(step); else c.remove();
  };
  requestAnimationFrame(step);
}

// The two app frames: the full design scaled to the window on computers and landscape tablets ("stage"),
// and a stacked phone layout. Both share navigation, the bell, the music button and the dashboard cards.
import { S, on, emit, phoneApp } from './state.js';
import { $, $$, esc, icon, h, renew } from './ui.js';
import { D, waiting } from './dash.js';
import * as music from './music.js';
import * as ear from './ear.js';

export const SIDE = [
  ['home', 'Home', 212], ['library', 'Library', 276], ['study', 'Study', 335], ['audio', 'Audio', 392], ['visual', 'Visual', 446],
  ['prayer', 'Prayer Wall', 497], ['meditation', 'Meditation', 548], ['journal', 'Journal', 594], ['games', 'Games', 638],
  ['youth', 'Youth', 683], ['sermon', 'Sermon', 728], ['settings', 'Settings', 774],
];
export const NAV = [['home', 'Home', 290, 'home'], ['bible', 'Bible', 444, 'bookOpen'], ['study', 'Study', 593, 'sparkle'], ['grow', 'Grow', 739, 'leaf'], ['serve', 'Serve', 886, 'hand'], ['share', 'Share', 1042, 'share']];
export const PAGES = {
  home: '#/home', library: '#/library', study: '#/study', audio: '#/audio', visual: '#/visual', prayer: '#/prayer', meditation: '#/meditation',
  journal: '#/journal', games: '#/games', youth: '#/youth', sermon: '#/sermon', settings: '#/settings', bible: '#/bible', grow: '#/grow', serve: '#/serve', share: '#/share',
};
// Every destination, for the phone menu and voice commands.
export const DESTINATIONS = [
  ['bible', 'Holy Bible', 'bookOpen', '#/bible'], ['library', 'Library', 'book', '#/library'], ['study', 'AI Study', 'sparkle', '#/study'], ['audio', 'Audio Bible', 'volume', '#/audio'],
  ['visual', 'Visual Study', 'image', '#/visual'], ['live', 'Live Church', 'live', '#/live'], ['prayer', 'Prayer Wall', 'heart', '#/prayer'], ['journal', 'Prayer Room & Journal', 'pen', '#/journal'],
  ['meditation', 'Meditation Room', 'leaf', '#/meditation'], ['grow', 'Reading Plans & Devotionals', 'calendar', '#/grow'], ['games', 'Kids Game Center', 'game', '#/games'],
  ['youth', 'Youth Pastor Center', 'users', '#/youth'], ['sermon', 'Sermon Builder', 'note', '#/sermon'],
  ['events', 'Event Studio (Prayer Breakfast)', 'print', '#/events'], ['serve', 'Serve', 'hand', '#/serve'], ['share', 'Share', 'share', '#/share'], ['settings', 'Settings', 'gear', '#/settings'],
];

export let mode = null;                   // 'stage' | 'mobile'
let root, stage, panel, phead, viewEl, scale = 1, offX = 0, offY = 0, bgSize = 0;

let probe = null;
function edges() {
  if (!probe) {
    probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
    document.body.append(probe);
  }
  const c = getComputedStyle(probe), n = (v) => parseFloat(v) || 0;
  return { t: n(c.paddingTop), r: n(c.paddingRight), b: n(c.paddingBottom), l: n(c.paddingLeft) };
}

export function wantStage() {
  const e = edges(), w = innerWidth - e.l - e.r, hgt = innerHeight - e.t - e.b;
  return w >= 1000 && hgt >= 560 && w / hgt >= 1.22;
}

// ---------- shared pieces ----------
function chipHTML() {
  const u = S.user;
  return `<small>${u?.named ? 'Welcome back,' : 'Welcome,'}</small><b>${esc((u?.name || 'Friend').split(' ')[0])}</b><i>${esc(u?.roleLabel || 'Member')}</i>`;
}

const fmtDay = () => new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

export function verseFit(text) {
  const n = (text || '').length;
  return n < 70 ? 21 : n < 110 ? 19 : n < 160 ? 17 : n < 220 ? 15 : n < 300 ? 13.5 : 12;
}

// ---------- stage (computer / landscape tablet) ----------
function hs(cls, x, y, w, hh, label, href, extra = '') {
  return `<a class="hs ${cls}" style="left:${x}px;top:${y}px;width:${w}px;height:${hh}px" ${href ? `href="${href}"` : 'href="#" role="button"'} aria-label="${esc(label)}" title="${esc(label)}" ${extra}></a>`;
}

function buildStage() {
  root.innerHTML = `
  <div class="stage-wrap">
    <div class="ambient"></div>
    <div class="stage" id="stage">
      <div class="stage-bg"></div>
      <div class="home-off hidden"><img src="img/icons/home.webp" alt=""><span>Home</span></div>
      <div class="nav-home-off hidden">${icon('home')}<span>Home</span></div>
      <div class="side-hl hidden"></div>
      <div class="nav-hl hidden"></div>
      <div class="ov chip-text" style="--x:1412;--y:19;--w:116;--h:64"></div>
      <div class="bell-badge hidden"></div>
      <button type="button" class="music-btn" aria-label="Music">${icon('music')}</button>
      <div class="ov dv-date" style="--x:1397;--y:126;--w:220;--h:30;--fs:17"></div>
      <div class="ov dv-text click" style="--x:1326;--y:208;--w:316;--h:104" title="Tap to hear her read it"></div>
      <div class="ov dv-ref" style="--x:1326;--y:314;--w:316;--h:32;--fs:19"></div>
      <div class="ov lv-status" style="--x:1593;--y:445;--w:60;--h:25;--fs:12.5"><i></i><span>Ready</span></div>
      <div class="ov lv-text" style="--x:1416;--y:496;--w:228;--h:58;--fs:16"></div>
      <canvas class="ov lv-wave hidden" style="--x:1366;--y:556;--w:286;--h:40" width="572" height="80"></canvas>
      <div class="ov jr-ring" style="--x:1378;--y:640;--w:88;--h:88"></div>
      <div class="ov jr-labels" style="--x:1521;--y:648;--w:134;--h:80;--fs:15"><span>Read today</span><span>Prayed</span><span>Studied</span></div>
      <div class="ov jr-off hidden" data-k="read" style="--x:1492;--y:651;--w:23;--h:23"></div>
      <div class="ov jr-off hidden" data-k="pray" style="--x:1492;--y:677;--w:23;--h:23"></div>
      <div class="ov jr-off hidden" data-k="study" style="--x:1492;--y:702;--w:23;--h:23"></div>
      <div class="face-layer" style="position:absolute;inset:0;pointer-events:none"></div>
      ${SIDE.map(([k, label, y]) => hs('side', 13, y - 25, 210, 50, label, PAGES[k], `data-side="${k}"`)).join('')}
      ${NAV.map(([k, label, x]) => hs('navt', x - 72, 847, 144, 80, label, PAGES[k], `data-nav="${k}"`)).join('')}
      ${hs('', 0, 0, 520, 150, 'Home', '#/home')}
      ${hs('', 1342, 12, 190, 76, 'Your profile and settings', '#/settings')}
      ${hs('round', 1540, 22, 56, 56, 'What is waiting today', '', 'data-act="bell"')}
      ${hs('round', 1604, 22, 56, 56, 'Settings', '#/settings')}
      ${hs('home-only', 620, 80, 300, 350, 'Hear her welcome prayer', '', 'data-act="welcome"')}
      ${hs('home-only', 300, 215, 200, 150, 'Hear Hebrews 4:12', '', 'data-act="hero"')}
      ${hs('home-only', 255, 432, 165, 254, 'Explore the Bible', '#/library')}
      ${hs('home-only', 440, 432, 165, 254, 'AI Study Assistant', '#/study')}
      ${hs('home-only', 625, 432, 165, 254, 'Listen to the Bible', '#/audio')}
      ${hs('home-only', 808, 432, 165, 254, 'Visual Interpretation', '#/visual')}
      ${hs('home-only', 990, 432, 165, 254, 'Reading Plans', '#/grow')}
      ${hs('home-only', 1172, 432, 168, 254, 'Bible Games for Kids', '#/games')}
      ${hs('home-only', 255, 704, 235, 116, 'Youth Pastor Center', '#/youth')}
      ${hs('home-only', 507, 704, 238, 116, 'Sermon Builder', '#/sermon')}
      ${hs('home-only', 760, 704, 228, 116, 'Prayer Room', '#/journal')}
      ${hs('home-only', 1004, 704, 224, 116, 'Meditation Room', '#/meditation')}
      ${hs('', 1240, 732, 420, 92, 'The Book of Enoch and other ancient writings', '#/canon/enoch/1')}
      ${hs('', 1378, 356, 198, 40, 'Read the full chapter', '', 'data-act="dv-chapter"')}
      ${hs('', 1358, 432, 302, 168, 'Live Church', '#/live')}
      ${hs('', 1358, 604, 302, 116, 'Your spiritual journey', '#/grow')}
    </div>
    <header class="phead hidden"><h1></h1><div class="sub"></div><div class="acts"></div></header>
    <section class="panel hidden"><div class="scroll"><div class="view"></div></div></section>
  </div>`;
  stage = $('#stage', root);
  panel = $('.panel', root);
  phead = $('.phead', root);
  viewEl = $('.view', panel);
  // the date and verse overlays are clickable; the hotspot links route through the hash
  stage.addEventListener('click', (e) => {
    const a = e.target.closest('[data-act]');
    if (a) { e.preventDefault(); emit('act', a.dataset.act); return; }
    if (e.target.closest('.dv-text')) emit('act', 'dv-read');
  });
  $('.music-btn', stage).onclick = () => music.toggle();
  fit();
}

function fit() {
  if (mode !== 'stage') return;
  const e = edges(), vw = innerWidth - e.l - e.r, vh = innerHeight - e.t - e.b;
  scale = Math.min(vw / 1672, vh / 941);
  offX = Math.round(e.l + (vw - 1672 * scale) / 2);
  offY = Math.round(e.t + (vh - 941 * scale) / 2);
  stage.style.transform = `translate(${offX}px, ${offY}px) scale(${scale})`;
  const need = 1672 * scale * (devicePixelRatio || 1);
  const size = need > (phoneApp() ? 1750 : 2900) ? 4032 : need > 1750 ? 2688 : 1600;
  if (size > bgSize) {
    bgSize = size;
    const url = `img/stage-${size}.webp`;
    const img = new Image();
    img.onload = () => { $('.stage-bg', stage).style.backgroundImage = `url(${url})`; };
    img.src = url;
    if (!$('.stage-bg', stage).style.backgroundImage) $('.stage-bg', stage).style.backgroundImage = 'url(img/stage-1600.webp)';
    $('.ambient', root).style.backgroundImage = 'url(img/stage-1600.webp)';
  }
  const place = (el, x, y, w, hh) => Object.assign(el.style, { left: `${offX + x * scale}px`, top: `${offY + y * scale}px`, width: `${w * scale}px`, height: `${hh * scale}px` });
  place(phead, 548, 10, 748, 154);
  place(panel, 248, 174, 1048, 660);
  root.style.setProperty('--s', scale.toFixed(4));
}

function setStageActive(route) {
  const side = route.side, nav = route.nav;
  const isHome = route.name === 'home';
  $('.home-off', stage).classList.toggle('hidden', isHome);
  $('.nav-home-off', stage).classList.toggle('hidden', isHome);
  const sideItem = SIDE.find(s => s[0] === side);
  const shl = $('.side-hl', stage);
  shl.classList.toggle('hidden', isHome || !sideItem);
  if (sideItem && !isHome) shl.style.top = `${sideItem[2] - 26}px`;
  const navItem = NAV.find(n => n[0] === nav);
  const nhl = $('.nav-hl', stage);
  nhl.classList.toggle('hidden', isHome || !navItem);
  if (navItem && !isHome) nhl.style.left = `${navItem[2] - 75}px`;
  $$('.hs', stage).forEach(a => a.classList.toggle('active', a.dataset.side === side || a.dataset.nav === nav));
  $$('.home-only', stage).forEach(a => { a.style.display = isHome ? '' : 'none'; });
  phead.classList.toggle('hidden', isHome);
  panel.classList.toggle('hidden', isHome);
}

// ---------- phone layout ----------
function buildMobile() {
  root.innerHTML = `
  <div class="m-app">
    <header class="m-top">
      <a href="#/home" aria-label="Home"><img class="logo" src="img/logo.webp" alt="Dr. Brinson's Smart Bible"></a>
      <div class="grow"><div class="ttl"></div></div>
      <button type="button" class="icon-btn m-music" aria-label="Music">${icon('music')}</button>
      <button type="button" class="icon-btn m-bell" aria-label="What is waiting today">${icon('bell')}<span class="badge hidden"></span></button>
      <button type="button" class="icon-btn m-menu" aria-label="Menu">${icon('menu')}</button>
    </header>
    <main class="m-main"><div class="view"></div></main>
    <nav class="m-nav" aria-label="Main">${NAV.map(([k, label, , ic]) => `<a href="${PAGES[k]}" data-nav="${k}">${icon(ic)}<span>${label}</span></a>`).join('')}</nav>
  </div>`;
  viewEl = $('.view', root);
  $('.m-music', root).onclick = () => music.toggle();
  $('.m-bell', root).onclick = () => emit('act', 'bell');
  $('.m-menu', root).onclick = () => emit('act', 'menu');
}

function setMobileActive(route) {
  $$('.m-nav a', root).forEach(a => a.classList.toggle('on', a.dataset.nav === route.nav));
  $('.m-top .logo', root).style.display = route.name === 'home' ? '' : 'none';
  $('.m-top .ttl', root).style.display = route.name === 'home' ? 'none' : '';
}

// ---------- public ----------
export function mountLayout(el) {
  root = el;
  mode = wantStage() ? 'stage' : 'mobile';
  document.body.classList.toggle('is-stage', mode === 'stage');
  document.body.classList.toggle('is-mobile', mode === 'mobile');
  if (mode === 'stage') buildStage(); else buildMobile();
  refreshChrome();
}

export const stageBox = () => (mode === 'stage' ? { scale, x: offX, y: offY } : null);

export function layoutChanged() {
  const want = wantStage() ? 'stage' : 'mobile';
  if (want !== mode) return true;
  fit();
  return false;
}

// Every page starts in a fresh box, so button handlers of the last page never stay behind.
export function newView() { viewEl = renew(viewEl); return viewEl; }
export function stageEl() { return stage; }
export const stageScale = () => scale;

export function setActive(route) {
  if (mode === 'stage') setStageActive(route); else setMobileActive(route);
}

export function setTitle(title, sub = '') {
  if (mode === 'stage') {
    $('h1', phead).textContent = title;
    $('.sub', phead).textContent = sub;
  } else {
    $('.m-top .ttl', root).textContent = title;
  }
  document.title = title && title !== 'Home' ? `${title} • Dr. Brinson's Smart Bible` : "Dr. Brinson's Smart Bible";
}

export function setActions(nodes) {
  const box = mode === 'stage' ? $('.acts', phead) : null;
  if (!box) return null;
  box.innerHTML = '';
  if (typeof nodes === 'string') box.innerHTML = nodes; else if (nodes) box.append(...[].concat(nodes));
  return box;
}

export function scrollTop() {
  if (mode === 'stage') $('.scroll', panel).scrollTop = 0; else window.scrollTo(0, 0);
}
export function scroller() { return mode === 'stage' ? $('.scroll', panel) : document.scrollingElement; }

// Update the always-visible pieces: profile chip, bell badge, music button, daily verse, live and journey cards.
export function refreshChrome() {
  if (!root) return;
  const unseen = waiting();
  const ms = music.state();
  if (mode === 'stage') {
    $('.chip-text', stage).innerHTML = chipHTML();
    const b = $('.bell-badge', stage);
    b.textContent = unseen > 9 ? '9+' : String(unseen);
    b.classList.toggle('hidden', !unseen);
    const mb = $('.music-btn', stage);
    mb.classList.toggle('on', ms.playing);
    mb.classList.toggle('off', !ms.playing);
    mb.title = ms.playing ? `Playing "${ms.track?.title}". Tap to pause.` : ms.blocked && ms.want ? `Music paused: ${ms.blocked}. Tap to play anyway.` : 'Play gospel music';
    paintDash(stage);
  } else {
    const badge = $('.m-bell .badge', root);
    badge.textContent = unseen > 9 ? '9+' : String(unseen);
    badge.classList.toggle('hidden', !unseen);
    const mb = $('.m-music', root);
    mb.classList.toggle('on', ms.playing);
    mb.title = ms.playing ? `Playing "${ms.track?.title}"` : 'Play gospel music';
  }
}

// Fill the daily verse / live / journey overlays inside a container that uses design units.
export function paintDash(box) {
  const d = D.daily;
  const date = $('.dv-date', box);
  if (date) date.textContent = fmtDay();
  const text = $('.dv-text', box);
  if (text) {
    text.textContent = d ? `“${d.text}”` : 'Loading today’s verse…';
    text.style.setProperty('--fs', String(verseFit(d?.text)));
  }
  const ref = $('.dv-ref', box);
  if (ref) ref.textContent = d ? `${d.label} (${d.tr || 'KJV'})` : '';
  const live = ear.live();
  const st = $('.lv-status', box);
  if (st) {
    const svc = !live.on && D.service;
    st.className = `ov lv-status ${live.on ? 'live' : svc ? 'service' : 'ready'}`;
    $('span', st).textContent = live.on ? 'Live' : svc ? 'Today' : 'Ready';
  }
  const lt = $('.lv-text', box);
  if (lt) lt.innerHTML = live.on ? `<b>${esc(live.current?.label || 'Listening to the preacher')}</b><span>${live.current ? 'Listening • tap to follow along' : 'Tap to follow along'}</span>`
    : D.service ? `<b>${esc(D.service.name)}</b><span>${esc(D.service.day)} ${esc(D.service.time)} • Tap to listen</span>`
      : '<b>Ready to listen</b><span>Tap to follow the preacher</span>';
  const wave = $('.lv-wave', box);
  if (wave) { wave.classList.toggle('hidden', !live.on); if (live.on) startWave(wave); else stopWave(); }
  const j = D.journey;
  const ring = $('.jr-ring', box);
  if (ring) {
    const pct = j ? j.weekPercent : 0;
    const r = 36, c = 2 * Math.PI * r;
    ring.innerHTML = `<svg viewBox="0 0 88 88" aria-label="This week ${pct} percent"><defs><linearGradient id="jrg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe7a6"/><stop offset="1" stop-color="#d79a2b"/></linearGradient></defs>
      <circle cx="44" cy="44" r="${r}" fill="#0a0322" stroke="rgba(190,150,255,.25)" stroke-width="7"/>
      <circle cx="44" cy="44" r="${r}" fill="none" stroke="url(#jrg)" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(c * pct / 100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 44 44)"/>
      <text x="44" y="${j ? 47 : 49}" text-anchor="middle" font-size="${j ? 21 : 13}">${j ? pct + '%' : '—'}</text>${j ? `<text x="44" y="62" text-anchor="middle" font-size="9" fill="#cdbbec" style="font-weight:500">${j.streak} day${j.streak === 1 ? '' : 's'}</text>` : ''}</svg>`;
  }
  const labels = $('.jr-labels', box);
  if (labels && j) {
    const sp = $$('span', labels);
    sp[0].textContent = j.today.read ? 'Read today' : 'Read the Bible';
    sp[1].textContent = j.today.pray ? 'Prayed' : 'Pray today';
    sp[2].textContent = j.today.study ? 'Studied' : 'Study or listen';
  }
  $$('.jr-off', box).forEach(o => o.classList.toggle('hidden', !!(j && j.today[o.dataset.k])));
}

let waveRaf = 0, waveEl = null;
function startWave(canvas) {
  if (waveEl === canvas && waveRaf) return;
  stopWave();
  waveEl = canvas;
  const ctx = canvas.getContext('2d');
  const draw = (t) => {
    if (!canvas.isConnected) { stopWave(); return; }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const n = 46, w = canvas.width / n;
    for (let i = 0; i < n; i++) {
      const env = Math.sin((i / n) * Math.PI);
      const v = env * (0.35 + 0.65 * Math.abs(Math.sin(t / 260 + i * 0.7) * Math.cos(t / 410 + i * 1.3)));
      const hh = Math.max(4, v * canvas.height * 0.9);
      const g = ctx.createLinearGradient(0, 0, canvas.width, 0);
      g.addColorStop(0, '#5b6bff'); g.addColorStop(1, '#ff5bd8');
      ctx.fillStyle = g;
      ctx.fillRect(i * w + w * 0.3, (canvas.height - hh) / 2, w * 0.4, hh);
    }
    waveRaf = requestAnimationFrame(draw);
  };
  waveRaf = requestAnimationFrame(draw);
}
function stopWave() { cancelAnimationFrame(waveRaf); waveRaf = 0; waveEl = null; }

window.addEventListener('resize', () => { if (mode === 'stage') fit(); });
on('dash', refreshChrome);
on('music', refreshChrome);
on('live', ({ what }) => { if (what === 'state' || what === 'ref') refreshChrome(); });
on('user', refreshChrome);

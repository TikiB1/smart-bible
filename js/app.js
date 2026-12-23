// Dr. Brinson's Smart Bible: start-up, routing and app-wide behaviour. The whole app runs on the person's own device.
import { S, on, emit, setPref, setAway, local } from './state.js';
import { api } from './api.js';
import { openStore, merge, NOBODY } from './store.js';
import * as google from './google.js';
import { startNews } from './news.js';
import { startOffline } from './offline.js';
import { $, $$, esc, icon, toast, modal, buzz, spinner, fmtDate } from './ui.js';
import { initNative, platformName } from './native.js';
import { mountLayout, layoutChanged, newView, setActive, setTitle, setActions, scrollTop, DESTINATIONS, refreshChrome } from './layout.js';
import { startDash, loadToday, D } from './dash.js';
import { initEar } from './ear.js';
import * as music from './music.js';
import { setAmbient, speechSupported } from './speech.js';
import { handleCommand, isReadingCommand, readSoon, COMMAND_PHRASES } from './commands.js';
import { runIntro, playWelcome, stopWelcome, welcomePlaying } from './welcome.js';
import { say, hush } from './talker.js';
import { isSpeaking } from './tts.js';
import { initPlayer } from './player.js';
import { mountMini } from './mini.js';
import { press } from './nowplaying.js';
import { placeName } from './soundout.js';
import { passage } from './bibledata.js';
import { parseRef, findRefs, refHash } from './refparser.js';

const ROUTES = {
  home: { view: () => import('./home.js'), title: 'Home', side: 'home', nav: 'home' },
  bible: { view: () => import('./views/bible.js'), title: 'Holy Bible', side: 'library', nav: 'bible' },
  library: { view: () => import('./views/library.js'), title: 'Library', side: 'library', nav: 'bible' },
  canon: { view: () => import('./views/library.js'), title: 'Library', side: 'library', nav: 'bible' },
  search: { view: () => import('./views/search.js'), title: 'Find in the Bible', side: 'library', nav: 'bible' },
  study: { view: () => import('./views/study.js'), title: 'AI Study', side: 'study', nav: 'study' },
  audio: { view: () => import('./views/audio.js'), title: 'Audio Bible', side: 'audio', nav: 'study' },
  visual: { view: () => import('./views/visual.js'), title: 'Visual Study', side: 'visual', nav: 'study' },
  prayer: { view: () => import('./views/prayer.js'), title: 'Prayer Wall', side: 'prayer', nav: 'serve' },
  meditation: { view: () => import('./views/meditation.js'), title: 'Meditation Room', side: 'meditation', nav: 'grow' },
  journal: { view: () => import('./views/journal.js'), title: 'Prayer Room', side: 'journal', nav: 'grow' },
  games: { view: () => import('./views/games.js'), title: 'Game Center', side: 'games', nav: 'grow' },
  youth: { view: () => import('./views/youth.js'), title: 'Youth Center', side: 'youth', nav: 'serve' },
  sermon: { view: () => import('./views/sermon.js'), title: 'Sermon Builder', side: 'sermon', nav: 'serve' },
  settings: { view: () => import('./views/settings.js'), title: 'Settings', side: 'settings', nav: '' },
  grow: { view: () => import('./views/grow.js'), title: 'Grow', side: '', nav: 'grow' },
  serve: { view: () => import('./views/serve.js'), title: 'Serve', side: '', nav: 'serve' },
  share: { view: () => import('./views/share.js'), title: 'Share', side: '', nav: 'share' },
  live: { view: () => import('./views/live.js'), title: 'Live Church', side: '', nav: 'serve' },
  church: { view: async () => ({ default: () => { location.replace('#/events?tab=Church%20events'); } }), title: 'Church events', side: '', nav: 'serve' },
  events: { view: () => import('./views/events.js'), title: 'Event Studio', side: '', nav: 'serve' },
};

function parseHash() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, qs = ''] = raw.split('?');
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  return { name: parts[0] || 'home', params: parts.slice(1), query: new URLSearchParams(qs) };
}

let cleanup = null, seq = 0;
const trail = [];                        // pages visited, for the phone's back button
async function route() {
  const { name, params, query } = parseHash();
  const r = ROUTES[name];
  if (!r) { location.replace('#/home'); return; }
  const my = ++seq;
  try { cleanup?.(); } catch (e) { console.warn(e); }
  cleanup = null;
  S.route = { name, params, query, ...r };
  if (trail.at(-1) !== location.hash) { trail.push(location.hash); if (trail.length > 60) trail.shift(); }
  emit('route', S.route);
  setActive(S.route);
  setTitle(r.title);
  setActions(null);
  const el = newView();
  el.className = 'view';
  el.innerHTML = name === 'home' ? '' : spinner();
  scrollTop();
  try {
    const mod = await r.view();
    if (my !== seq) return;
    el.innerHTML = '';
    el.classList.add('rise');
    const ctx = { name, params, query, title: setTitle, actions: setActions, route: S.route };
    const c = await mod.default(el, ctx);
    if (my !== seq) { if (typeof c === 'function') c(); return; }
    cleanup = typeof c === 'function' ? c : null;
  } catch (e) {
    console.error(e);
    if (my !== seq) return;
    el.innerHTML = `<div class="empty">${icon('x')}<h3>This page could not open</h3><p>${esc(e?.message || 'Something went wrong.')}</p><button class="btn gold" type="button" data-act="reload">Reload</button></div>`;
  }
}

// ---------- app-wide actions (hotspots, buttons with data-act) ----------
async function act(name) {
  if (name === 'welcome') {
    if (welcomePlaying()) { stopWelcome(); return; }
    if (S.route.name !== 'home') location.hash = '#/home';
    hush();
    music.unlock(false);
    playWelcome();
    return;
  }
  if (name === 'hero' || name === 'dv-read') {
    if (welcomePlaying()) stopWelcome();
    if (isSpeaking()) { hush(); return; }
    let text, label;
    if (name === 'hero') { const v = await passage({ book: 'HEB', ch: 4, from: 12 }); text = v.map(x => x[1]).join(' '); label = 'Hebrews 4:12'; }
    else { if (!D.daily) return; text = D.daily.text; label = D.daily.label.replace(/:/, ', verse ').replace(/-/, ' through '); }
    say(`${label}. ${text}`);
    return;
  }
  if (name === 'dv-chapter') { const d = D.daily; if (d) location.hash = `#/bible/${d.book}/${d.ch}?v=${d.from}${d.to && d.to !== d.from ? '-' + d.to : ''}`; return; }
  if (name === 'bell') return openToday();
  if (name === 'menu') return openMenu();
  if (name === 'signin') return signIn();
  if (name === 'reload') location.reload();
}

async function openToday() {
  await loadToday();
  const { plans, lessons, prayers } = D.today, t = D.journey?.today || {}, v = D.daily;
  const row = (href, ic, title, sub, done) => `<a class="item" href="${href}"><span class="avatar">${icon(ic)}</span><span class="grow"><span class="t">${title}</span>${sub ? `<div class="s">${sub}</div>` : ''}</span>${done === undefined ? icon('right') : `<span class="pill ${done ? 'ok' : ''}">${done ? '✓ Done' : 'To do'}</span>`}</a>`;
  const m = modal({
    title: new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }),
    body: `<div class="list">${[
      v && row(`#/bible/${v.book}/${v.ch}?v=${v.from}${v.to && v.to !== v.from ? `-${v.to}` : ''}`, 'bookOpen', 'Verse of the day', esc(v.label)),
      ...plans.map((p) => row(`#/grow?tab=Reading%20plans&plan=${encodeURIComponent(p.id)}`, 'calendar', esc(p.name), `Day ${p.day} of ${p.of}`, p.done)),
      ...lessons.slice(0, 5).map((l) => row(`#/youth?lesson=${encodeURIComponent(l.id)}`, 'note', esc(l.title), [l.teacher && `From ${esc(l.teacher)}`, l.due && `due ${fmtDate(l.due)}`].filter(Boolean).join(', ') || 'Lesson', false)),
      prayers && row('#/prayer', 'heart', 'Your prayer wall', `${prayers} ${prayers === 1 ? 'request' : 'requests'} to pray for today`),
      row('#/bible', 'book', 'Read the Bible', '', !!t.read), row('#/journal', 'heart', 'Pray', '', !!t.pray), row('#/study', 'sparkle', 'Study or listen', '', !!t.study),
    ].filter(Boolean).join('')}</div>`,
  });
  m.body.addEventListener('click', (e) => { if (e.target.closest('a')) m.close(); });
}

function openMenu() {
  const u = S.user;
  const m = modal({
    title: 'Menu', wide: true,
    body: `<div class="row"><span class="avatar">${esc((u.name || 'F')[0].toUpperCase())}</span><div class="grow"><b>${esc(u.name)}</b><div class="dim">${esc(u.roleLabel)}${u.email ? ` • ${esc(u.email)}` : ''}</div></div>
      ${u.email || google.cannot() ? '' : '<button type="button" class="btn sm gold" data-in>Sign in with Google</button>'}</div>
      <div class="grid sm">${DESTINATIONS.map(([, label, ic, href]) => `<a class="tile" href="${href}">${icon(ic)}<b>${esc(label)}</b></a>`).join('')}</div>`,
  });
  m.body.querySelector('[data-in]')?.addEventListener('click', () => { m.close(); signIn(); });
}

async function signIn() {
  try {
    if (!(await google.signIn())) return;
    const g = google.status();
    toast(g.last ? 'Signed in. Your progress is saved in your Google account.' : `Signed in as ${g.email}.`, 'ok', 5000);
    route();
  } catch (e) { toast(e.message, 'err', 7000); }
}

// ---------- hands-free voice ----------
function setupVoice() {
  let listening = false, micAt = 0, quietByMic = false, offered = '';
  const update = () => {
    const listenForChurch = S.prefs.musicAutoOff && S.prefs.musicListen && !local.get('micQuietsMusic', false) && music.state().playing;
    const want = !!(S.prefs.handsFree || listenForChurch) && speechSupported();
    if (want === listening) return;
    listening = want;
    if (!want && quietByMic) { quietByMic = false; setTimeout(() => music.play(), 1500); }   // the phone has given the sound back
    setAmbient(want ? {
      phrases: COMMAND_PHRASES,
      onFinal: (t) => {
        if (welcomePlaying()) return;
        if (isSpeaking() && !isReadingCommand(t)) return;        // don't react to our own voice
        if (S.prefs.handsFree && handleCommand(t)) return;
        music.serviceCue(t);
        // Somebody mentioned a passage: offer to open it.
        const r = S.prefs.handsFree && findRefs(t).filter(x => x.strong && x.from).at(-1);
        if (r && r.label !== offered) { offered = r.label; setTimeout(() => { offered = ''; }, 60000); toast(`Heard ${r.label}`, '', 9000, { label: 'Open', onClick: () => { location.hash = refHash(r); } }); }
      },
      onError: (m) => toast(m, 'err', 6000),
    } : null);
  };
  let last = '';
  on('pref', ({ key, value }) => { if (key === 'musicListen' && value) local.del('micQuietsMusic'); if (['handsFree', 'musicListen', 'musicAutoOff'].includes(key)) update(); });
  on('mic', ({ state, mode }) => { if (mode === 'commands' && state === 'listening') micAt = Date.now(); });
  on('music', (st) => {
    // Some phones silence every other sound while they listen. Notice it, or the music and the microphone would keep switching each other off.
    if (st.interrupted && !quietByMic && listening && S.native && S.native.kind !== 'desktop' && Date.now() - micAt < 2500) {
      quietByMic = true;
      local.set('micQuietsMusic', true);
      toast(S.prefs.handsFree ? 'This phone silences the music while it listens for voice commands. To hear the music, turn off hands-free listening in Settings.'
        : 'This phone silences the music while it listens, so it cannot listen for church at the same time. The music still turns off by itself at service times and in Live Church.', '', 9000);
    }
    const k = `${st.playing}${st.interrupted}`;
    if (k !== last) { last = k; update(); }
  });
  update();
  if (S.native?.wakeWord) S.native.wakeWord({ on: !!S.prefs.handsFree }).catch?.(() => {});
  on('pref', ({ key }) => { if (key === 'handsFree' && S.native?.wakeWord) S.native.wakeWord({ on: !!S.prefs.handsFree }).catch?.(() => {}); });
  S.native?.on?.('command', (e) => { if (e?.text) handleCommand(e.text); });
}

// Links into the app: Android app shortcut "Open Bible", Google Assistant, smartbible:// links.
function handleDeepLink(url) {
  if (!url) return;
  try {
    const u = new URL(url);
    const what = (u.host + u.pathname).replace(/^\/+|\/+$/g, '').toLowerCase();
    const words = u.searchParams.get('q'), ref = u.searchParams.get('ref') || words;
    const feature = u.searchParams.get('feature') || u.searchParams.get('name');
    if (u.searchParams.get('play')) readSoon();
    if (ref) { const r = parseRef(ref); if (r) { location.hash = refHash(r); return; } }
    if (words?.trim()) { location.hash = `#/search?q=${encodeURIComponent(words.trim().slice(0, 200))}`; return; }
    if (feature) { if (handleCommand(`open ${feature}`)) return; }
    if (/^(open\/)?bible/.test(what)) { location.hash = local.get('lastBible', null)?.hash || '#/bible'; return; }
    if (/^(open\/)?(\w+)/.test(what)) { const name = what.replace(/^open\//, '').split('/')[0]; if (ROUTES[name]) location.hash = `#/${name}`; }
  } catch { /* not a URL */ }
}

function applyPrefs() {
  const p = S.prefs;
  document.documentElement.style.setProperty('--ts', p.textSize);
  document.documentElement.style.setProperty('--lh', p.lineHeight);
  document.documentElement.style.setProperty('--cs', p.captionSize);
  document.body.classList.toggle('reduce-motion', !!p.reduceMotion);
  document.body.classList.toggle('plain-ink', p.redLetters === false);
}

// ---------- the phone app: headphone buttons, headphones coming and going, back button ----------
function setupPhone() {
  const n = S.native;
  if (!n || n.kind === 'desktop') return;
  n.on('mediaButton', (e) => press(e.action));
  n.on('appState', (e) => setAway(!e.active));
  n.on('audioOutput', (e) => {
    const headset = (p) => p?.kind === 'bluetooth' || p?.kind === 'wired';
    if (headset(e) && e.name !== e.before?.name) toast(`Playing on ${placeName(e)}`, 'ok', 3000);
  });
}
function goBack() {
  const slides = $('.present-ov [data-p="exit"]');
  if (slides) { slides.click(); return; }
  const box = $$('.modal-wrap').at(-1);
  if (box) { box.querySelector('.close')?.click(); return; }
  const intro = $('.intro:not(.out) .skip');
  if (intro) { intro.click(); return; }
  if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); return; }
  if ($('.auth')) {
    if ($('.auth form')) emit('first-back'); else S.native.minimize?.().catch(() => {});
    return;
  }
  if (!started || S.route.name === 'home') { S.native.minimize?.().catch(() => {}); return; }
  trail.pop();
  location.hash = trail.pop() || '#/home';
}

// ---------- start ----------
let started = false;
async function startApp() {
  if (started) return;
  // Opened by "Open Bible", a home screen shortcut or a link: go straight there, without the intro.
  if (S.native?.launchUrl) {
    const r = await Promise.race([S.native.launchUrl().catch(() => null), new Promise(res => setTimeout(res, 1500))]);
    if (r?.url) handleDeepLink(r.url);
  }
  mountLayout($('#app'));
  started = true;
  music.init();
  initPlayer();
  mountMini();
  startDash();
  setupVoice();
  setupPhone();
  startNews();
  startOffline();
  google.startSaving();
  window.addEventListener('hashchange', route);
  let rt = 0;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (layoutChanged()) { mountLayout($('#app')); route(); } }, 180); });
  S.native?.on?.('deepLink', (e) => handleDeepLink(e?.url));
  route();
  initEar();
  const deep = location.hash && !/^#\/?(home)?$/.test(location.hash);
  const introMode = S.prefs.introMode || 'first';
  if (deep || introMode === 'never') { music.unlock(true); return; }
  const withPrayer = introMode === 'always' || !S.prefs.introSeen;
  if (S.route.name !== 'home') location.hash = '#/home';
  runIntro({ withPrayer });
}

// Personal settings go with the person to every device. Device settings (text size, volume, microphone, voice) stay on each device.
const PERSON_PREFS = ['tr', 'order', 'readerFont', 'lineHeight', 'redLetters', 'ttsRate', 'ttsPitch', 'ttsFollow', 'ttsContinue', 'music', 'musicTrack', 'musicShuffle',
  'musicAutoOff', 'musicServiceTimes', 'serviceTimes', 'voiceReplies', 'vibrate', 'captionLight', 'reduceMotion', 'introVoice', 'introMode'];
function followPerson() {
  let adopting = false, queue = {}, timer = 0;
  const adopt = (u) => {
    if (!u?.prefs) return;
    adopting = true;
    try { for (const k of PERSON_PREFS) if (u.prefs[k] !== undefined && u.prefs[k] !== S.prefs[k]) setPref(k, u.prefs[k]); } finally { adopting = false; }
  };
  on('user', adopt);
  on('pref', ({ key, value }) => {
    if (adopting || !PERSON_PREFS.includes(key)) return;
    queue[key] = value; clearTimeout(timer);
    timer = setTimeout(() => { const prefs = queue; queue = {}; api('/api/me', { method: 'PUT', body: { prefs } }).catch((e) => console.warn(e)); }, 1200);
  });
  adopt(S.user);
}

async function boot() {
  S.native = initNative();
  S.platform = platformName(S.native);
  S.native?.on?.('backButton', goBack);
  document.body.classList.add(`plat-${S.platform}`);
  applyPrefs();
  on('pref', applyPrefs);
  on('toast', ({ msg, kind, ms }) => toast(msg, kind, ms));
  on('buzz', (ms) => buzz(ms));
  on('act', act);
  on('user', () => { if (started) refreshChrome(); });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-act]');
    if (a && !a.closest('#stage')) { e.preventDefault(); act(a.dataset.act); }
  });
  // The app was installed again: what Android kept comes back.
  const back = !local.get('begun') && !local.get('person') && await google.kept();
  await openStore(back?.person || local.get('person') || NOBODY);
  if (back) {
    try { merge(back.copy); if (back.person !== NOBODY) local.set('person', back.person); } catch (e) { console.warn(e); }
    if (S.user.named) { local.set('begun', true); setTimeout(() => toast(`Welcome back, ${S.user.name.split(' ')[0]}. Your notes and progress are here again.`, 'ok', 6000), 2500); }
  }
  let signedIn = false;
  try { signedIn = await google.returned(); } catch (e) { toast(e.message, 'err', 7000); }     // a web page coming back from Google
  followPerson();
  if (!local.get('begun')) {
    const { firstScreen } = await import('./views/first.js');
    await firstScreen($('#app'));
    local.set('begun', true);
  } else if (signedIn) setTimeout(() => toast('Signed in with Google.', 'ok'), 1500);
  startApp();
}

boot().catch((e) => {
  console.error(e);
  $('#app').innerHTML = `<div class="empty" style="padding-top:20vh">${icon('x')}<h3>Smart Bible could not start</h3><p>${esc(e?.message || '')}</p><button class="btn gold" type="button" id="boot-retry">Try again</button></div>`;
  $('#boot-retry').onclick = () => location.reload();
});

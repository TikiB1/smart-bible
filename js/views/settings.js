// Settings: name, role and saving with Google, reading and read-aloud, Live Church, the gospel music and when it turns
// itself off, hands-free voice commands ("Open Bible"), this device, and about the app.
import { S, on, setPref, local } from '../state.js';
import { api, aiWay, claudeKey, setClaudeKey } from '../api.js';
import { $, esc, icon, toast, confirmBox, busy, timeAgo, tabs, openExternal, saveBlob } from '../ui.js';
import { TRANSLATIONS, LICENSED } from '../books.js';
import { ORDERS } from './library.js';
import { listVoices, speak, stopSpeaking, ttsAvailable } from '../tts.js';
import { speechSupported, speechBlockedReason, speechPrivacy } from '../speech.js';
import * as music from '../music.js';
import * as google from '../google.js';
import { SITE } from '../site.js';
import { ROLES, rolePick, googleButton } from './first.js';
import { COMMAND_PHRASES } from '../commands.js';
import { runIntro, prayerVoices } from '../welcome.js';
import { mountSoundCard } from '../soundout.js';
import { kept, keepAll } from '../offline.js';

const sw = (key, title, desc = '') => `<label class="switch"><span><b>${title}</b>${desc ? `<small>${desc}</small>` : ''}</span><input type="checkbox" data-pref="${key}" ${S.prefs[key] ? 'checked' : ''}></label>`;
const range = (key, label, min, max, step, fmt = (v) => v) => `<label class="field"><span>${label}: <b class="rv" data-for="${key}">${fmt(S.prefs[key])}</b></span><input type="range" data-pref="${key}" data-num="1" min="${min}" max="${max}" step="${step}" value="${S.prefs[key]}"></label>`;
const FMT = { textSize: (v) => `${v}px`, lineHeight: (v) => Number(v).toFixed(1), ttsRate: (v) => `${Number(v).toFixed(2)}×`, ttsPitch: (v) => Number(v).toFixed(2), musicVolume: (v) => `${Math.round(v * 100)}%`, captionSize: (v) => `${v}px` };

export default async function settings(el, ctx) {
  ctx.title('Settings', 'Make the app yours');
  const names = ['Profile', 'Reading & voice', 'Live Church', 'Music', 'Hands-free', 'This device', 'About'];
  el.innerHTML = `<div class="view-head"><h1>Settings</h1></div><div class="tabbar"></div><div class="pane"></div>`;
  const pane = $('.pane', el);
  let cleanup = () => {};
  const fns = [profile, reading, liveChurch, musicPane, handsFree, device, about];
  const show = (i) => { cleanup(); cleanup = () => {}; pane.innerHTML = ''; pane.onclick = null; pane.oninput = null; pane.onchange = null; cleanup = fns[i](pane) || (() => {}); };
  const start = Math.max(0, names.indexOf(ctx.query.get('tab')));
  tabs($('.tabbar', el), names, show, start);
  show(start);

  // Every switch and slider with data-pref saves itself.
  const onInput = (e) => {
    const t = e.target, k = t.dataset?.pref;
    if (!k) return;
    const v = t.type === 'checkbox' ? t.checked : t.dataset.num ? Number(t.value) : t.value;
    setPref(k, v);
    const out = el.querySelector(`.rv[data-for="${k}"]`);
    if (out) out.textContent = (FMT[k] || ((x) => x))(v);
  };
  // Capture phase: the setting is stored before each tab's own handlers redraw with it.
  el.addEventListener('input', onInput, true);
  el.addEventListener('change', onInput, true);
  return () => cleanup();
}

// ---------- Profile ----------
function profile(pane) {
  const place = S.native?.kind === 'desktop' ? 'computer' : S.native ? 'phone' : 'device';
  pane.innerHTML = `<div class="card stack"><div class="row" style="align-items:center"><span class="avatar pic" style="width:56px;height:56px;font-size:24px"></span>
      <div class="grow"><b class="who" style="font-size:1.15em"></b><div class="dim mail"></div></div></div>
      <label class="field"><span>Your name</span><div class="row"><input type="text" class="nm" maxlength="80" autocomplete="name" value="${esc(S.user.named ? S.user.name : '')}" placeholder="First name is fine" style="flex:1 1 200px;width:auto"><button type="button" class="btn svn">Save name</button></div></label>
      <div class="field"><span>I am a…</span>${rolePick(S.user.role)}<small class="dim">This only decides what comes first on your screens. Everything is open to everyone.</small></div></div>
    <div class="card gold stack ggl"></div>
    <div class="card stack"><b>A copy you keep yourself</b><div class="dim">Your notes, bookmarks, prayers, sermons and progress in one file, to put on a new ${place} or in a safe place.</div>
      <div class="row"><button type="button" class="btn sm sc">${icon('download')} Save a copy</button><label class="btn sm ghost" style="cursor:pointer">${icon('upload')} Bring in a copy<input type="file" class="bc" accept=".json,application/json" hidden></label></div></div>`;
  const paint = () => {
    const u = S.user, g = google.status(), off = google.cannot();
    $('.pic', pane).innerHTML = u.photo ? `<img src="${esc(u.photo)}" alt="" referrerpolicy="no-referrer" style="width:100%;height:100%;border-radius:50%">` : esc((u.named ? u.name : '?')[0].toUpperCase());
    $('.pic img', pane)?.addEventListener('error', (e) => { e.target.replaceWith((u.named ? u.name : '?')[0].toUpperCase()); });
    $('.who', pane).textContent = u.named ? u.name : 'Your profile';
    $('.mail', pane).textContent = u.email || `Saved on this ${place}`;
    $('.ggl', pane).innerHTML = g.signedIn ? `<b>Saving with Google</b><div>${icon('check')} Signed in as ${esc(g.email)}</div>
        <div class="dim">${g.busy ? '<span class="spin"></span> Saving…' : g.last ? `Last saved to your Google account ${esc(timeAgo(g.last))}.` : `Saved on this ${place}.`}</div>
        ${g.problem && !g.busy ? `<div class="notice">${esc(g.code === 'unregistered' ? `Your progress is safe on this ${place}${S.native?.kind === 'android' ? ' and, when that is turned on, in the phone’s own Google backup' : ''}. Saving a copy to Google Drive starts by itself as soon as it is switched on for this app.` : g.problem)}</div>` : ''}
        <div class="row"><button type="button" class="btn sm sy" ${g.busy ? 'disabled' : ''}>${icon('refresh')} ${g.code === 'ask' ? 'Allow saving' : 'Save now'}</button><button type="button" class="btn sm ghost out">${icon('logout')} Sign out</button></div>`
      : `<b>Save with your Google account</b><div class="dim">Signing in does one thing: it keeps a copy of your notes and progress in your own Google account, so they come back on a new phone. Every feature works without it.</div>
        ${off ? `<div class="notice">${esc(off)}</div>` : googleButton('Sign in with Google', 'sm')}`;
  };
  paint();
  pane.onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('svn')) {
      const name = $('.nm', pane).value.trim();
      if (!name) { toast('Type your name.', 'err'); return; }
      if (await busy(b, api('/api/me', { method: 'PUT', body: { name } }))) toast('Name saved.', 'ok');
    } else if ('google' in b.dataset) { if (await busy(b, google.signIn())) { toast('You are signed in.', 'ok'); $('.nm', pane).value = S.user.named ? S.user.name : ''; } paint(); }
    else if (b.classList.contains('sy')) { await google.sync({ ask: true }).then(() => toast('Saved.', 'ok', 1800)).catch(() => {}); paint(); }
    else if (b.classList.contains('out')) {
      if (await confirmBox(`Sign out? Your notes and progress stay on this ${place}, and you see them again when you sign in with the same Google account.`, { ok: 'Sign out' })) { await busy(b, google.signOut()); $('.nm', pane).value = ''; paint(); }
    } else if (b.classList.contains('sc')) await busy(b, saveBlob('Smart Bible copy.json', new Blob([google.copyText()], { type: 'application/json' })));
  };
  pane.onchange = async (e) => {
    if (e.target.name === 'role') { await api('/api/me', { method: 'PUT', body: { role: e.target.value } }).catch((err) => toast(err.message, 'err')); toast(`${ROLES.find(([v]) => v === e.target.value)[1]}: your screens are arranged for that.`, 'ok', 2500); }
    if (e.target.classList.contains('bc')) {
      const file = e.target.files[0]; e.target.value = '';
      if (!file) return;
      try { const n = await google.bringIn(await file.text()); toast(n ? `${n} ${n === 1 ? 'thing was' : 'things were'} brought in.` : 'Everything in that copy is already here.', 'ok', 4000); paint(); }
      catch (err) { toast(err.message, 'err', 6000); }
    }
  };
  const offs = [on('google', paint), on('user', paint)];
  return () => offs.forEach((f) => f());
}

// ---------- Reading & voice ----------
function reading(pane) {
  const p = S.prefs;
  pane.innerHTML = `<div class="card stack"><b>Bible</b>
      <label class="field"><span>Translation</span><select data-pref="tr">${TRANSLATIONS.map(t => `<option value="${t.id}" ${t.id === p.tr ? 'selected' : ''}>${esc(t.name)} (${esc(t.short)})</option>`).join('')}</select>
        <small>NKJV, NIV, ESV and other modern translations are copyrighted, so they open on the publisher's website from the reader instead of being built in.</small></label>
      <label class="field"><span>Order of the books</span><select data-pref="order">${Object.entries(ORDERS).map(([k, o]) => `<option value="${k}" ${k === p.order ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select><small class="ordnote">${esc(ORDERS[p.order]?.note || '')}</small></label>
      ${range('textSize', 'Text size', 14, 40, 1, FMT.textSize)}${range('lineHeight', 'Line spacing', 1.3, 2.3, 0.1, FMT.lineHeight)}
      <label class="field"><span>Reading font</span><select data-pref="readerFont"><option value="serif" ${p.readerFont === 'serif' ? 'selected' : ''}>Classic (serif)</option><option value="sans" ${p.readerFont === 'sans' ? 'selected' : ''}>Clean (sans serif)</option></select></label>
      ${sw('redLetters', 'Words of Jesus in red', 'In the King James Version')}
      <div class="serif sample" style="border:1px solid var(--line-soft);border-radius:12px;padding:12px 14px">The LORD is my shepherd; I shall not want. He maketh me to lie down in green pastures: he leadeth me beside the still waters. <span class="dim">Psalm 23:1–2</span></div></div>
    <div class="card stack"><b>Read aloud</b>
      ${ttsAvailable() ? `<label class="field"><span>Voice</span><select data-pref="ttsVoice" class="vs"><option value="">Device default</option></select></label>
      ${range('ttsRate', 'Speed', 0.6, 1.6, 0.05, FMT.ttsRate)}${range('ttsPitch', 'Pitch', 0.7, 1.3, 0.05, FMT.ttsPitch)}
      <div class="row"><button type="button" class="btn sm tst">${icon('volume')} Hear a sample</button><button type="button" class="btn sm ghost stp">${icon('stop')} Stop</button></div>
      ${sw('ttsFollow', 'Highlight each verse as it is read')}${sw('ttsContinue', 'Keep going to the next chapter')}` : '<div class="notice">This device has no built-in voice. Read aloud works in the Android app, the Windows program and most browsers.</div>'}</div>
    <div class="sound"></div>`;
  const sample = $('.sample', pane);
  const paint = () => { sample.style.fontSize = `${S.prefs.textSize}px`; sample.style.lineHeight = S.prefs.lineHeight; sample.style.fontFamily = S.prefs.readerFont === 'sans' ? 'var(--ui)' : 'var(--serif)'; $('.ordnote', pane).textContent = ORDERS[S.prefs.order]?.note || ''; };
  paint();
  pane.oninput = paint; pane.onchange = paint;
  if (ttsAvailable()) listVoices().then(vs => {
    const sel = $('.vs', pane); if (!sel) return;
    const en = vs.filter(v => /^en/i.test(v.lang)), other = vs.filter(v => !/^en/i.test(v.lang));
    sel.innerHTML = '<option value="">Device default</option>' + [...en, ...other].map(v => `<option value="${esc(v.id)}" ${v.id === S.prefs.ttsVoice ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('');
  }).catch(() => {});
  pane.onclick = (e) => {
    if (e.target.closest('.tst')) speak('The LORD is my shepherd; I shall not want. He maketh me to lie down in green pastures: he leadeth me beside the still waters.');
    if (e.target.closest('.stp')) stopSpeaking();
  };
  const stopCard = mountSoundCard($('.sound', pane));
  let sampled = false;
  $('.tst', pane)?.addEventListener('click', () => { sampled = true; });
  return () => { stopCard(); if (sampled) stopSpeaking(); };
}

// ---------- Live Church ----------
function liveChurch(pane) {
  const why = speechSupported() ? speechBlockedReason() : 'This device or browser cannot turn speech into words. You can still type each passage on the Live Church page.';
  pane.innerHTML = `<div class="card stack"><b>Listening to the preacher</b>
      ${why ? `<div class="notice">${esc(why)}</div>` : ''}
      ${sw('liveAuto', 'Start by itself at service times', 'It starts while the app is open, once you have allowed the microphone.')}
      ${ttsAvailable() ? sw('liveRead', 'Read each passage to me', 'Into your headphones only, never out loud') : ''}
      ${sw('vibrate', 'Vibrate when a new passage opens', 'Phones only')}
      <small class="dim">${esc(speechPrivacy())}</small>
      <div class="row"><a class="btn gold" href="#/live">${icon('live')} Open Live Church</a>${S.native?.appSettings ? `<button type="button" class="btn sm ghost perm">${icon('gear')} Microphone permission</button>` : ''}</div></div>
    <div class="card stack"><b>Service times</b><small class="dim">Live Church starts and the music goes quiet at these times.</small><div class="list times"></div>
      <div class="row"><button type="button" class="btn sm addt">${icon('plus')} Add a time</button><button type="button" class="btn sm ghost usual">${icon('refresh')} Put back the usual times</button></div></div>
    <div class="card stack"><b>Captions</b>${range('captionSize', 'Caption size', 20, 64, 1, FMT.captionSize)}${sw('captionLight', 'Black text on white', 'Easier to read in a bright sanctuary')}
      <div class="captions sample"></div></div>`;
  const paint = () => { const c = $('.sample', pane); c.classList.toggle('light', !!S.prefs.captionLight); c.style.setProperty('--cs', S.prefs.captionSize); c.innerHTML = '<span>Turn with me to John chapter 3, verse 16.</span>'; };
  paint();
  // A person's own list of services. Until they change it, the usual times are used.
  const list = $('.times', pane);
  const drawTimes = () => {
    const own = music.serviceTimes();
    list.innerHTML = own.length ? own.map((s, i) => `<div class="item" data-i="${i}" style="flex-wrap:wrap"><select data-t="day" aria-label="Day" style="flex:1 1 120px;width:auto">${WEEK.map((d) => `<option ${d === s.day ? 'selected' : ''}>${d}</option>`).join('')}</select>
      <input type="time" data-t="time" aria-label="Time" value="${clock24(s.time)}" style="flex:0 1 130px;width:auto"><input type="text" data-t="name" aria-label="Name" maxlength="60" value="${esc(s.name)}" placeholder="Worship service" style="flex:2 1 160px;width:auto"><button type="button" class="icon-btn" data-off aria-label="Remove">${icon('trash')}</button></div>`).join('') : '<p class="dim" style="margin:0">No service times are set.</p>';
    $('.usual', pane).classList.toggle('hidden', !Array.isArray(S.prefs.serviceTimes));
  };
  const change = (f) => { const own = music.serviceTimes().map((s) => ({ day: s.day, time: s.time, name: s.name })); f(own); setPref('serviceTimes', own); };
  drawTimes();
  pane.oninput = paint;
  pane.onchange = (e) => {
    paint();
    const row = e.target.closest('[data-i]'), k = e.target.dataset.t; if (!row || !k) return;
    if (k === 'time' && !e.target.value) { drawTimes(); return; }
    change((own) => { own[+row.dataset.i][k] = k === 'time' ? clock12(e.target.value) : e.target.value.trim() || 'Worship service'; });
    $('.usual', pane).classList.remove('hidden');
  };
  pane.onclick = (e) => {
    if (e.target.closest('.addt')) { change((own) => own.push({ day: 'Sunday', time: '11:00 AM', name: 'Worship service' })); drawTimes(); }
    else if (e.target.closest('.usual')) { setPref('serviceTimes', null); drawTimes(); }
    else if (e.target.closest('[data-off]')) { const i = +e.target.closest('[data-i]').dataset.i; change((own) => own.splice(i, 1)); drawTimes(); }
  };
  const off = on('church', () => { if (!list.contains(document.activeElement)) drawTimes(); });
  permission(pane);
  return off;
}
const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const clock24 = (t) => { const m = String(t || '').match(/(\d{1,2})(?::(\d{2}))?\s*([ap])?/i); if (!m) return ''; const h = m[3] ? (+m[1] % 12) + (m[3].toLowerCase() === 'p' ? 12 : 0) : +m[1]; return `${String(h).padStart(2, '0')}:${m[2] || '00'}`; };
const clock12 = (t) => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
function permission(pane) { const perm = $('.perm', pane); if (perm) perm.onclick = () => S.native.appSettings().catch(() => toast('Open this app in your phone’s settings to change its permissions.', 'err')); }

// ---------- Music ----------
function musicPane(pane) {
  const svc = music.serviceTimes().map(s => `${esc(s.day)} ${esc(s.time)}`).join(', ');
  const st0 = music.state();
  pane.innerHTML = `<div class="card stack"><div class="row between"><b>Gospel music</b><span class="pill now"></span></div>
      ${sw('music', 'Play background music', 'An uplifting Southern gospel choir with organ, tambourine and hand claps, made for this app')}
      <div class="row"><button type="button" class="btn sm pl">${icon('play')} Play</button><button type="button" class="btn sm ghost pa">${icon('pause')} Pause</button><button type="button" class="btn sm ghost nx">${icon('next')} Next song</button></div>
      <label class="field"><span>Songs</span><select data-pref="musicTrack"><option value="all" ${S.prefs.musicTrack === 'all' ? 'selected' : ''}>All songs</option>${st0.tracks.map(t => `<option value="${esc(t.id)}" ${S.prefs.musicTrack === t.id ? 'selected' : ''}>${esc(t.title)}</option>`).join('')}</select></label>
      ${music.loudnessFixed ? '<p class="dim" style="margin:0">To make it louder or softer, use the buttons on the side of your iPhone or iPad.</p>' : range('musicVolume', 'Volume', 0, 1, 0.01, FMT.musicVolume)}${sw('musicShuffle', 'Shuffle')}${sw('musicBackground', 'Keep playing when the app is in the background')}</div>
    <div class="card stack"><b>Turn the music off when church is in session</b>
      ${sw('musicAutoOff', 'Turn off automatically', 'The music always stops while Live Church is on.')}
      <div class="auto stack" style="padding-left:6px">
        ${sw('musicServiceTimes', 'During service times', svc ? `${svc}. You can change these under Live Church.` : 'Add the times under Live Church.')}
        ${sw('musicListen', 'Listen for the service starting', 'While the music plays, the microphone listens for words like “Let us pray”, “Good morning, church” or “Open your Bibles” and turns the music off. ' + speechPrivacy())}
        ${sw('musicResumeAfter', 'Start the music again after the service')}
      </div>
      <div class="row"><button type="button" class="btn sm ghost qn">${icon('mute')} Quiet for 2 hours now</button><button type="button" class="btn sm ghost eq">${icon('music')} End the quiet time</button></div>
      <small class="dim">You can also say “stop music” or “play music” when hands-free listening is on.</small></div>`;
  const paint = () => {
    const st = music.state();
    $('.now', pane).textContent = !S.prefs.music ? 'Off' : st.quiet ? `Quiet: ${st.quietReason || 'church in session'}` : st.playing ? `Playing: ${st.track?.title || ''}` : 'Paused';
    $('.auto', pane).style.opacity = S.prefs.musicAutoOff ? 1 : 0.5;
    const listenSw = pane.querySelector('[data-pref="musicListen"]');
    const no = !S.prefs.musicListen ? '' : !speechSupported() ? 'This device cannot listen for speech here. Service times still work.'
      : local.get('micQuietsMusic', false) ? 'This phone silences the music while it listens, so it uses the service times and Live Church instead.' : '';
    if (listenSw && no) listenSw.closest('.switch').querySelector('small').textContent = no;
  };
  paint();
  const timer = setInterval(paint, 1500);
  pane.onchange = paint;
  pane.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('pl')) { if (!S.prefs.music) { setPref('music', true); pane.querySelector('[data-pref="music"]').checked = true; } music.unlock(true); music.endQuiet(); music.play(); }
    else if (b.classList.contains('pa')) music.pause();
    else if (b.classList.contains('nx')) music.next();
    else if (b.classList.contains('qn')) { music.quiet(2 * 3600e3, 'Quiet time'); toast('The music will stay off for 2 hours.', 'ok'); }
    else if (b.classList.contains('eq')) { music.endQuiet(); toast('Quiet time ended.', 'ok'); }
    setTimeout(paint, 300);
  };
  return () => clearInterval(timer);
}

// ---------- Hands-free ----------
function handsFree(pane) {
  const k = S.native?.kind;
  const why = speechSupported() ? speechBlockedReason() : 'This device or browser does not offer speech recognition.';
  const howOpen = k === 'android'
    ? 'Say “Hey Google, open Bible”, or press and hold the Smart Bible icon for Open Bible, Listen, Live Church and Prayer Wall. Inside the app, just say “Open Bible”.'
    : k === 'ios' ? 'Say “Hey Siri, open Smart Bible”. Inside the app, say “Open Bible”.'
    : k === 'desktop' ? 'While the desktop app is running (even minimized to the tray), say “Open Bible” and it opens to where you left off.'
    : 'While this page is open, say “Open Bible”.';
  pane.innerHTML = `<div class="card stack"><b>Voice commands</b>
      ${why ? `<div class="notice">${esc(why)}</div>` : ''}
      ${sw('handsFree', 'Listen for voice commands', 'Say “Open Bible”, “Read it to me”, “Next chapter”, “Stop music” and more.')}
      ${sw('voiceReplies', 'Answer out loud')}
      <div class="notice">${icon('mic')} ${esc(howOpen)}</div>
      <small class="dim">It listens only while the app is open${k === 'desktop' ? ' or in the tray' : ''}. ${esc(speechPrivacy())} Phones do not allow apps to listen in the background, so on a phone use the shortcut or your phone's assistant to open the app.</small>
      ${S.native?.bibleIcon ? `<label class="switch"><span><b>“Bible” icon</b><small>A second icon named Bible, so your phone's assistant can find this app when you say “open Bible”. If another app on this phone is also named Bible, the assistant may open that one or ask which you want.</small></span><input type="checkbox" class="bicon"></label>` : ''}
      ${S.native?.appSettings ? `<div class="row"><button type="button" class="btn sm ghost perm">${icon('gear')} Microphone permission</button></div>` : ''}</div>
    <div class="card stack"><b>Things you can say</b><div class="style-chips">${COMMAND_PHRASES.map(c => `<span class="pill">“${esc(c)}”</span>`).join('')}</div>
      <small class="dim">You can also say a passage, like “John 3:16” or “Psalm twenty-three”, to open it, or “Read Psalm 23” to hear it.</small></div>`;
  const bicon = $('.bicon', pane);
  if (bicon) {
    S.native.bibleIcon().then((r) => { bicon.checked = !!r?.on; }).catch(() => {});
    bicon.onchange = async () => {
      try { await S.native.bibleIcon({ on: bicon.checked }); toast(bicon.checked ? 'The Bible icon is on your phone. It can take a moment to show.' : 'The Bible icon is removed.', 'ok'); }
      catch (e) { toast(e?.message || 'That could not be changed on this phone.', 'err'); bicon.checked = !bicon.checked; }
    };
  }
  permission(pane);
}

// ---------- This device ----------
function device(pane) {
  const k = S.native?.kind;
  pane.innerHTML = `<div class="card stack"><b>Look and feel</b>${sw('reduceMotion', 'Reduce motion', 'Turns off animations and the moving light effects')}</div>
    <div class="card stack"><b>Welcome intro</b>
      <label class="field"><span>Opening prayer voice</span><select data-pref="introVoice"><option value="henrietta" ${S.prefs.introVoice === 'henrietta' ? 'selected' : ''}>Henrietta</option><option value="original" ${S.prefs.introVoice === 'original' ? 'selected' : ''}>The original recording</option></select></label>
      ${(() => { const m = S.prefs.introMode || 'first'; return `<label class="field"><span>When the app opens</span><select data-pref="introMode"><option value="first" ${m === 'first' ? 'selected' : ''}>Golden logo, with the prayer only the first time</option><option value="always" ${m === 'always' ? 'selected' : ''}>Golden logo and the prayer every time</option><option value="never" ${m === 'never' ? 'selected' : ''}>Skip the intro</option></select></label>`; })()}
      <div class="row"><button type="button" class="btn sm again">${icon('play')} Play the intro again</button></div></div>
    ${S.native?.startup ? '<div class="card stack"><b>This computer</b><label class="switch"><span><b>Start Smart Bible when Windows starts</b><small>It opens quietly next to the clock, so you can just say “Open Bible”</small></span><input type="checkbox" class="lal"></label></div>' : ''}
    <div class="card stack away hidden"></div>
    <div class="card stack claude"></div>`;
  // The web app only: the other apps have every file inside.
  const away = $('.away', pane), stopKeeping = new AbortController();
  const drawAway = () => kept().then((s) => {
    if (!s || !away.isConnected) return;
    away.classList.remove('hidden');
    away.innerHTML = `<b>Without the internet</b>${s.missing.length ? `<div>The app and the King James Bible open without the internet. ${s.kept ? 'So does everything you have opened before.' : ''} You can keep the other Bibles, the study library and the pictures here too (${Math.max(1, Math.round(s.size / 1048576))} MB).</div><div class="row"><button type="button" class="btn sm gold keep">${icon('download')} Keep everything here</button></div>` : `<div>${icon('check')} Everything is kept here and opens without the internet.</div>`}`;
  }).catch(() => {});
  drawAway();
  prayerVoices().then((v) => { if (!v.includes('original')) $('[data-pref="introVoice"]', pane)?.closest('label').remove(); }).catch(() => {});
  const start = $('.lal', pane);
  if (start) {
    S.native.startup({}).then((r) => { start.checked = !!r?.on; }).catch(() => {});
    start.onchange = async () => { if (await busy(null, S.native.startup({ on: start.checked })) === false) start.checked = !start.checked; };
  }
  const box = $('.claude', pane);
  const draw = async () => {
    const way = await aiWay(), key = way === 'key' ? await claudeKey() : '';
    box.innerHTML = `<b>Claude (optional)</b>
      <div class="dim">The study helps, lessons, quizzes and designs work without it, from the library inside the app. With your own access to Claude, answers are written fresh for every question, and the designer can read a photo or PDF you upload.</div>
      ${way ? `<div>${icon('check')} ${way === 'key' ? `Your key is saved (it ends in ${esc(key.slice(-4))}).` : 'This computer is signed in to Claude.'}</div>` : ''}
      <div class="row"><input type="password" class="ak" placeholder="sk-ant-…" autocomplete="off" aria-label="Claude API key" style="flex:1 1 220px;width:auto"><button type="button" class="btn sm gold sk">Save key</button>${way === 'key' ? '<button type="button" class="btn sm ghost danger ck">Remove the key</button>' : ''}</div>
      <small class="dim">${k === 'desktop' ? 'On this computer you can also run <code>ant auth login</code> in a terminal and sign in, instead of using a key. ' : ''}Keys come from the Claude Console (platform.claude.com), which is separate from claude.ai and charges for what is used. ${k ? `The key is stored encrypted on this ${k === 'desktop' ? 'computer' : 'phone'} and is not part of your saved progress.` : 'The key stays in this browser. Do not save one on a computer that other people use.'}</small>`;
  };
  draw();
  pane.onclick = async (e) => {
    if (e.target.closest('.again')) await runIntro({ withPrayer: true });
    const keep = e.target.closest('.keep');
    if (keep) {
      keep.disabled = true;
      try { await keepAll((part) => { keep.textContent = `Keeping… ${Math.round(part * 100)}%`; }, stopKeeping.signal); if (!stopKeeping.signal.aborted) toast('Everything is kept on this device.', 'ok'); } catch (err) { if (!stopKeeping.signal.aborted) toast(err.message, 'err', 7000); }
      drawAway();
    }
    const sk = e.target.closest('.sk');
    if (sk) {
      const v = $('.ak', box).value.trim();
      if (!v) { toast('Paste your key first.', 'err'); return; }
      if (await busy(sk, setClaudeKey(v).then(() => true))) { toast('The key is saved.', 'ok'); draw(); }
    }
    if (e.target.closest('.ck') && await confirmBox('Remove the key from this device?', { ok: 'Remove', danger: true })) { await setClaudeKey('').catch((err) => toast(err.message, 'err')); draw(); }
  };
  return () => stopKeeping.abort();
}

// ---------- About ----------
function about(pane) {
  const k = S.native?.kind, link = (url, text) => `<a href="${url}" data-ext="${url}">${text}</a>`;
  const by = link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0'), sa = link('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0');
  pane.innerHTML = `<div class="card gold stack"><div class="row" style="align-items:center"><img src="img/icon-192.png" alt="" width="64" height="64" style="border-radius:14px"><div class="grow"><b style="font-size:1.15em">Dr. Brinson's Smart Bible</b><div class="dim">Version ${esc(SITE.version)} • ${k === 'desktop' ? 'Windows' : k === 'android' ? 'Android' : k === 'ios' ? 'iPhone' : 'web'}</div></div></div>
      <a class="btn sm" href="#/share" style="justify-self:start">${icon('share')} Share the app</a></div>
    <div class="card stack"><b>Your privacy</b><div>Everything you write stays on this device. When you sign in with Google, a copy goes to a private folder in your own Google Drive that only this app can open. Nobody else receives your notes, prayers, journal or progress.</div><div class="dim">${esc(speechPrivacy())}</div></div>
    <div class="card stack"><b>Scripture</b><div>${TRANSLATIONS.map((t) => esc(t.name)).join(', ')}, with the Apocrypha, the Book of Enoch and other ancient writings. All of these texts are in the public domain.</div><div class="dim">${LICENSED.map((t) => esc(t.id)).join(', ')} are copyrighted, so they open on the publisher’s own website.</div></div>
    <div class="card stack"><b>Study library</b><div class="dim">
      Tyndale Open Study Notes, © Tyndale House Publishers, ${sa}, shortened and rearranged for this app (${link('https://tyndaleopenresources.com/', 'source')}).<br>
      Cross references from OpenBible.info, ${by} (${link('https://www.openbible.info/labs/cross-references/', 'source')}).<br>
      People, places and times from the Theographic Bible Metadata project, ${sa}, rearranged for this app (${link('https://github.com/robertrouse/theographic-bible-metadata', 'source')}).<br>
      Matthew Henry’s Concise Commentary, Nave’s Topical Bible, Easton’s Bible Dictionary and Spurgeon’s Morning and Evening are in the public domain.</div>
      <div class="dim">Notes and helps are a guide. Test them by the Scriptures, and bring your questions to your pastor.</div></div>
    <div class="card stack"><b>Music, voice and lettering</b><div class="dim">The gospel choir songs and Henrietta’s welcome were made for this app with ElevenLabs. The words of the songs are from Psalms 30, 100 and 118 (King James Bible). Lettering: Great Vibes, Crimson Pro and Barlow Semi Condensed (SIL Open Font License).</div></div>`;
  pane.onclick = (e) => { const a = e.target.closest('[data-ext]'); if (a) { e.preventDefault(); openExternal(a.dataset.ext); } };
}

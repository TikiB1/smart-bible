// Meditation Room: breathe with a Scripture, a timer, gentle music, and Lectio Divina (read, reflect, respond, rest).
import { $, esc, icon, toast, tabs } from '../ui.js';
import { say, hush } from '../talker.js';
import { speak, stopSpeaking } from '../tts.js';
import { track } from '../dash.js';
import * as music from '../music.js';

const VERSES = [
  ['Psalm 46:10', 'Be still, and know that I am God.'],
  ['Isaiah 26:3', 'Thou wilt keep him in perfect peace, whose mind is stayed on thee: because he trusteth in thee.'],
  ['Matthew 11:28', 'Come unto me, all ye that labour and are heavy laden, and I will give you rest.'],
  ['John 14:27', 'Peace I leave with you, my peace I give unto you: not as the world giveth, give I unto you. Let not your heart be troubled, neither let it be afraid.'],
  ['Psalm 23:1-2', 'The LORD is my shepherd; I shall not want. He maketh me to lie down in green pastures: he leadeth me beside the still waters.'],
  ['Philippians 4:7', 'And the peace of God, which passeth all understanding, shall keep your hearts and minds through Christ Jesus.'],
  ['Lamentations 3:22-23', 'It is of the LORD’s mercies that we are not consumed, because his compassions fail not. They are new every morning: great is thy faithfulness.'],
  ['Psalm 121:1-2', 'I will lift up mine eyes unto the hills, from whence cometh my help. My help cometh from the LORD, which made heaven and earth.'],
];
const PHASES = [['Breathe in', 4000, 'in'], ['Hold', 4000, 'hold'], ['Breathe out', 6000, '']];

export default async function meditation(el, ctx) {
  ctx.title('Meditation Room', 'Find peace in His presence');
  el.innerHTML = `<div class="view-head"><h1>Meditation Room</h1><p>Find peace in His presence.</p></div>
    <div class="tabbar"></div><div class="pane"></div>`;
  const pane = $('.pane', el);
  let stop = () => {};
  tabs($('.tabbar', el), ['Breathe with Scripture', 'Lectio Divina'], (i) => { stop(); stop = [breathe, lectio][i](); });
  stop = breathe();

  function breathe() {
    let running = false, timers = [], endAt = 0, vi = Math.floor(Math.random() * VERSES.length);
    pane.innerHTML = `<div class="card gold stack" style="text-align:center">
      <div class="breathe"><span class="phase">Tap Begin</span></div>
      <p class="serif verse" style="font-size:1.4em;margin:0 auto;max-width:30em"></p><b class="gold-t ref"></b>
      <div class="row" style="justify-content:center"><select class="mins" style="width:auto">${[3, 5, 10, 15, 20].map(m => `<option value="${m}" ${m === 5 ? 'selected' : ''}>${m} minutes</option>`).join('')}</select>
      <button type="button" class="btn ghost other">${icon('refresh')} Another verse</button><button type="button" class="btn gold go">${icon('play')} Begin</button></div>
      <div class="row" style="justify-content:center"><label class="check"><input type="checkbox" class="spoken" checked> Speak the verse softly</label><label class="check"><input type="checkbox" class="mus"> Gentle music</label></div>
      <div class="dim left"></div></div>`;
    const ball = $('.breathe', pane), phase = $('.phase', pane);
    const showVerse = () => { $('.verse', pane).textContent = `“${VERSES[vi][1]}”`; $('.ref', pane).textContent = VERSES[vi][0]; };
    showVerse();
    $('.other', pane).onclick = () => { vi = (vi + 1) % VERSES.length; showVerse(); };
    const cycle = (k = 0) => {
      if (!running) return;
      if (Date.now() > endAt) { finish(); return; }
      const [label, ms, cls] = PHASES[k % 3];
      phase.textContent = label;
      ball.className = `breathe ${cls}`;
      ball.style.transitionDuration = `${ms}ms`;
      const left = Math.max(0, endAt - Date.now());
      $('.left', pane).textContent = `${Math.floor(left / 60000)}:${String(Math.floor(left / 1000) % 60).padStart(2, '0')} left`;
      timers.push(setTimeout(() => cycle(k + 1), ms));
      if (k % 9 === 0 && $('.spoken', pane).checked) speak(VERSES[vi][1], { rate: 0.85 });
    };
    const finish = () => {
      running = false; timers.forEach(clearTimeout); timers = [];
      ball.className = 'breathe'; phase.textContent = 'Amen';
      $('.go', pane).innerHTML = `${icon('play')} Begin`;
      $('.left', pane).textContent = 'Well done. Carry His peace with you today.';
      track('devotional', 'meditation');
      if ($('.mus', pane).checked) music.pause();
    };
    $('.go', pane).onclick = () => {
      if (running) { finish(); stopSpeaking(); return; }
      running = true; endAt = Date.now() + +$('.mins', pane).value * 60000;
      $('.go', pane).innerHTML = `${icon('stop')} End`;
      if ($('.mus', pane).checked) music.play();
      cycle(0);
    };
    return () => { running = false; timers.forEach(clearTimeout); stopSpeaking(); };
  }

  function lectio() {
    const v = VERSES[Math.floor(Math.random() * VERSES.length)];
    const steps = [
      ['Read (Lectio)', 'Read the passage slowly, twice. Notice a word or phrase that stands out.'],
      ['Reflect (Meditatio)', 'Think about that word. Why does it speak to you today?'],
      ['Respond (Oratio)', 'Talk to God about what you noticed. Thank Him, ask Him, give Him your heart.'],
      ['Rest (Contemplatio)', 'Sit quietly in God’s presence for a minute. Just be with Him.'],
    ];
    let i = 0;
    pane.innerHTML = `<div class="card gold stack" style="text-align:center">
      <blockquote class="serif" style="font-size:1.4em;margin:0 auto;max-width:30em">“${esc(v[1])}”<br><b>— ${esc(v[0])}</b></blockquote>
      <h2 class="script st" style="font-size:44px;margin:0"></h2><p class="muted sd" style="margin:0"></p>
      <div class="row" style="justify-content:center"><button type="button" class="btn ghost listen">${icon('volume')} Hear it</button><button type="button" class="btn gold next">Next ${icon('right')}</button></div></div>`;
    const show = () => { $('.st', pane).textContent = steps[i][0]; $('.sd', pane).textContent = steps[i][1]; $('.next', pane).innerHTML = i === steps.length - 1 ? `${icon('check')} Amen` : `Next ${icon('right')}`; };
    show();
    $('.listen', pane).onclick = () => say(`${v[0]}. ${v[1]}`, { rate: 0.85 });
    $('.next', pane).onclick = () => { if (i < steps.length - 1) { i++; show(); } else { track('devotional', 'lectio'); toast('Amen. Go in peace.', 'ok'); i = 0; show(); } };
    return () => hush();
  }
  return () => stop();
}

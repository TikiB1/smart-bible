// Home. On computers the home screen IS the design (the stage). On phones the same artwork is cut into
// stacked cards, with the live daily verse, live church status and journey painted on top.
import { on, phoneApp } from './state.js';
import { $, esc, icon } from './ui.js';
import { mode, paintDash } from './layout.js';
import { mountFace } from './talker.js';

const crop = (x, y, w, hh, inner = '', attrs = '') => `<div class="crop" style="--cx:${x};--cy:${y};--cw:${w};--ch:${hh}" ${attrs}>${inner}</div>`;
const link = (x, y, w, hh, href, label, inner = '') => `<a class="crop" href="${href}" aria-label="${esc(label)}" style="--cx:${x};--cy:${y};--cw:${w};--ch:${hh}">${inner}</a>`;
// overlay positioned in design units relative to the crop's corner
const ov = (cls, x, y, w, hh, cx, cy, fs = 16, inner = '', extra = '') => `<div class="ov ${cls}" style="--x:${x - cx};--y:${y - cy};--w:${w};--h:${hh};--fs:${fs}" ${extra}>${inner}</div>`;

export default async function home(el, ctx) {
  ctx.title('Home');
  if (mode === 'stage') { el.innerHTML = ''; return; }
  const sheet = phoneApp() || (devicePixelRatio || 1) >= 2 ? 'img/stage-4032.webp' : 'img/stage-2688.webp';
  el.innerHTML = `
  <div class="m-home">
    <div class="hero">${crop(205, 0, 805, 440, `
      <i class="shade"></i>
      <button type="button" class="m-hit" data-act="hero" aria-label="Hear Hebrews 4:12" style="position:absolute;left:10.6%;top:47%;width:26.8%;height:40%;background:none;border:0"></button>
      <button type="button" class="m-hit" data-act="welcome" aria-label="Hear her welcome prayer" style="position:absolute;left:48.1%;top:15%;width:35.8%;height:85%;background:none;border:0"></button>
      <div class="face-layer" style="position:absolute;inset:0;pointer-events:none"></div>`, 'id="m-hero"')}</div>
    <div class="caption-slot"></div>
    ${crop(852, 0, 462, 96, '', 'role="img" aria-label="Read, Learn, Grow, Serve. In His Word, We Find Our Strength."')}
    <div class="side">
      ${crop(1306, 112, 354, 301, `
        ${ov('dv-date', 1397, 126, 220, 30, 1306, 112, 17)}
        ${ov('dv-text click', 1326, 208, 316, 104, 1306, 112, 18, '', 'data-act="dv-read" role="button" title="Tap to hear her read it"')}
        ${ov('dv-ref', 1326, 314, 316, 32, 1306, 112, 19)}
        <button type="button" data-act="dv-chapter" aria-label="Read the full chapter" style="position:absolute;left:${(1378 - 1306) / 354 * 100}%;top:${(356 - 112) / 301 * 100}%;width:${198 / 354 * 100}%;height:${40 / 301 * 100}%;background:none;border:0;border-radius:20px"></button>`)}
      <div class="stack">
        ${link(1358, 432, 302, 168, '#/live', 'Live Church', `
          ${ov('lv-status', 1593, 445, 60, 25, 1358, 432, 12.5, '<i></i><span>Ready</span>')}
          ${ov('lv-text', 1416, 496, 228, 58, 1358, 432, 16)}
          <canvas class="ov lv-wave hidden" style="--x:${1366 - 1358};--y:${556 - 432};--w:286;--h:40" width="572" height="80"></canvas>`)}
        ${link(1358, 604, 302, 118, '#/grow', 'Your spiritual journey', `
          ${ov('jr-ring', 1378, 640, 88, 88, 1358, 604)}
          ${ov('jr-labels', 1521, 648, 134, 80, 1358, 604, 15, '<span>Read today</span><span>Prayed</span><span>Studied</span>')}
          ${['read', 'pray', 'study'].map((k, i) => ov('jr-off hidden', 1492, 651 + i * 25.5, 23, 23, 1358, 604, 16, '', `data-k="${k}"`)).join('')}`)}
      </div>
    </div>
    <div class="feat">
      ${link(255, 432, 165, 254, '#/library', 'Explore the Bible')}
      ${link(440, 432, 165, 254, '#/study', 'AI Study Assistant')}
      ${link(625, 432, 165, 254, '#/audio', 'Listen to the Bible')}
      ${link(808, 432, 165, 254, '#/visual', 'Visual Interpretation')}
      ${link(990, 432, 165, 254, '#/grow', 'Reading Plans')}
      ${link(1172, 432, 168, 254, '#/games', 'Bible Games for Kids')}
    </div>
    <div class="feat2">
      ${link(255, 704, 235, 116, '#/youth', 'Youth Pastor Center')}
      ${link(507, 704, 238, 116, '#/sermon', 'Sermon Builder')}
      ${link(760, 704, 228, 116, '#/journal', 'Prayer Room')}
      ${link(1004, 704, 224, 116, '#/meditation', 'Meditation Room')}
    </div>
    ${link(1240, 722, 420, 100, '#/canon/enoch/1', 'The Book of Enoch and other ancient writings')}
    <div class="grid sm">
      <a class="tile" href="#/search">${icon('search')}<b>Find a verse</b><span>Any word or phrase in the Bible</span></a>
      <a class="tile" href="#/prayer">${icon('heart')}<b>Prayer Wall</b><span>Pray for one another</span></a>
      <a class="tile" href="#/events">${icon('print')}<b>Event Studio</b><span>Prayer breakfast programs</span></a>
      <a class="tile" href="#/share">${icon('share')}<b>Share</b><span>Send the app to family and friends</span></a>
    </div>
  </div>`;
  el.querySelectorAll('.crop').forEach(c => { c.style.backgroundImage = `url(${sheet})`; });
  const hero = $('#m-hero', el);
  const face = mountFace($('.face-layer', hero), 205, 0);
  paintDash(el);
  const offs = [on('dash', () => paintDash(el)), on('live', ({ what }) => { if (what === 'state' || what === 'ref') paintDash(el); })];
  return () => { offs.forEach(f => f()); face.destroy(); };
}

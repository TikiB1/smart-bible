// A small bar at the bottom that keeps what is still going on within reach while you look at other pages: the Audio Bible
// that is reading (pause, next chapter, stop), or Live Church listening to the preacher (the last passage, stop).
import { S, on } from './state.js';
import { esc, icon } from './ui.js';
import * as player from './player.js';
import * as ear from './ear.js';

export function mountMini() {
  const el = document.createElement('div');
  el.className = 'mini hidden';
  el.setAttribute('role', 'region');
  document.body.append(el);
  let keep = false, drawn = '';           // the reading bar stays while paused, so the same button can carry on
  const draw = (html, label) => { if (html === drawn) return; drawn = html; el.innerHTML = html; el.setAttribute('aria-label', label); };
  const paint = () => {
    const p = player.state(), e = ear.live();
    const here = p.active && (S.route.name === 'audio' || location.hash.split('?')[0] === player.spotHash(p.spot).split('?')[0]);
    if (!p.active || here) keep = false; else if (p.playing) keep = true;
    const listening = !keep && e.on && S.route.name !== 'live';
    el.classList.toggle('hidden', !keep && !listening);
    el.classList.toggle('ear', listening);
    if (keep) {
      draw(`<button type="button" class="icon-btn on" data-m="toggle" aria-label="${p.playing ? 'Pause' : 'Play'}">${icon(p.playing ? 'pause' : 'play')}</button>
        <a href="${p.from === 'live' ? '#/live' : '#/audio'}"><b>${esc(p.label)}${p.verse ? `:${p.verse}` : ''}</b><small>${p.playing ? 'Reading aloud' : 'Paused'}</small></a>
        <button type="button" class="icon-btn" data-m="next" aria-label="Next chapter">${icon('next')}</button>
        <button type="button" class="icon-btn" data-m="stop" aria-label="Stop reading">${icon('x')}</button>`, 'Now reading');
    } else if (listening) {
      draw(`<span class="icon-btn on live-dot" aria-hidden="true">${icon('mic')}</span>
        <a href="#/live"><b>${esc(e.current?.label || 'Live Church')}</b><small>${e.hearing ? 'Listening to the preacher' : 'Starting to listen…'}</small></a>
        <button type="button" class="icon-btn" data-m="deaf" aria-label="Stop listening">${icon('x')}</button>`, 'Live Church is listening');
    }
  };
  el.onclick = (e) => {
    const m = e.target.closest('[data-m]')?.dataset.m;
    if (m === 'toggle') { if (player.state().playing) player.pause(); else player.resume(); }
    else if (m === 'next') player.chapter(1);
    else if (m === 'stop') player.stop();
    else if (m === 'deaf') ear.stop();
  };
  on('player', paint);
  on('route', paint);
  on('live', ({ what }) => { if (what !== 'words') paint(); });
}

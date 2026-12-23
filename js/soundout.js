// Where the sound plays: Bluetooth headphones, a speaker, a cable or the device itself.
// Phones and computers send sound to whatever is connected; this shows it and opens the right place to change it.
import { S } from './state.js';
import { esc, icon, toast, modal } from './ui.js';

const NAMES = { bluetooth: 'Bluetooth headphones or speaker', wired: 'Headphones', tv: 'TV or display', phone: 'This phone’s speaker' };
export const placeName = (p) => p?.name || NAMES[p?.kind] || 'This device';
const PIC = { bluetooth: 'headphones', wired: 'headphones', tv: 'video', phone: 'volume' };

const HELP = {
  desktop: 'Everything plays through the headphones or speaker Windows is using. Turn your Bluetooth headphones on, connect them, then pick them here.',
  web: 'Connect your Bluetooth headphones or speaker to this device and the Bible plays through them. The buttons on your headphones work too: play, pause, next and previous chapter.',
  phone: 'Headphones and Bluetooth speakers play the Bible as soon as they connect, even with the screen off. Their buttons work too: play, pause, next and previous chapter.',
};

// Draws the "Playing on" card inside el. Returns a function that stops keeping it up to date.
export function mountSoundCard(el) {
  const n = S.native, phone = n && n.kind !== 'desktop';
  el.classList.add('card', 'row', 'sound-card');
  el.innerHTML = `<span class="avatar">${icon('headphones')}</span>
    <div class="grow"><b class="where">Headphones and speakers</b><div class="dim">${phone ? HELP.phone : n ? HELP.desktop : HELP.web}</div></div>
    <div class="row">${n?.chooseOutput ? `<button type="button" class="btn sm" data-s="choose">${icon('volume')} Choose headphones or speaker</button>` : ''}
      ${n?.bluetoothSettings && n.kind !== 'ios' ? `<button type="button" class="btn sm ghost" data-s="bt">${icon('bluetooth')} Bluetooth settings</button>` : ''}
      ${n ? '' : `<button type="button" class="btn sm ghost" data-s="how">How to connect</button>`}</div>`;
  const show = (p) => {
    if (!p?.kind || !el.isConnected) return;
    el.querySelector('.where').textContent = `Playing on: ${placeName(p)}`;
    el.querySelector('.avatar').innerHTML = icon(PIC[p.kind] || 'volume');
    el.classList.toggle('on', p.kind === 'bluetooth' || p.kind === 'wired');
  };
  el.onclick = async (e) => {
    const b = e.target.closest('[data-s]');
    if (!b) return;
    const bluetooth = () => n.bluetoothSettings().catch(() => toast('Open Bluetooth in this device’s settings.', 'err'));
    if (b.dataset.s === 'bt') bluetooth();
    else if (b.dataset.s === 'how') howTo();
    else {
      const r = await n.chooseOutput().catch(() => null);
      if (!r?.shown) { if (n.bluetoothSettings && n.kind !== 'ios') bluetooth(); else toast('Pick your headphones in this device’s sound settings.'); }
    }
  };
  if (!n?.audioOutput) return () => {};
  n.audioOutput().then(show).catch(() => {});
  return n.on('audioOutput', show);
}

function howTo() {
  modal({
    title: 'Connect headphones or a speaker',
    body: `<div class="list">${[
      ['Android phone', 'Swipe down from the top, press and hold Bluetooth, then tap your headphones or speaker.'],
      ['iPhone or iPad', 'Settings → Bluetooth, then tap your headphones or speaker. To switch while listening, open Control Center and press the sound picture.'],
      ['Windows computer', 'Settings → Bluetooth & devices → Add device. To switch, click the speaker at the bottom right of the screen.'],
      ['Mac', 'System Settings → Bluetooth, then connect. To switch, use Sound in the menu bar.'],
    ].map(([t, s]) => `<div class="item"><span class="grow"><span class="t">${esc(t)}</span><div class="s">${esc(s)}</div></span></div>`).join('')}</div>
      <p class="dim">Then press play. The Bible, the welcome prayer and the music all play there.</p>`,
    actions: [{ label: 'Done', kind: 'gold' }],
  });
}

// The page people land on when they open the link they were sent: how to put the app on the phone or computer they hold.
import { SITE } from './site.js';
import { isIPhone, isAndroid, insideAnotherApp, installed, canInstall, onInstall, install, iPhoneSteps, androidSteps, apkAddress, windowsAddress, getAddress } from './install.js';
import qrcode from './vendor/qrcode.mjs';

const box = document.getElementById('get'), APP = './#/home';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const open = (text = 'Open the app here', cls = '') => `<a class="btn ${cls}" href="${APP}">${text}</a>`;
const card = (title, inner) => `<section class="card"><h1>${title}</h1>${inner}</section>`;
const qr = (text) => { const q = qrcode(0, 'M'); q.addData(text); q.make(); return `<div class="qr-box">${q.createSvgTag({ cellSize: 6, margin: 2, scalable: true, alt: 'Code with this link' })}</div>`; };

let apk = false;                       // whether the Android app file can be downloaded from here
async function hasApk() {
  const url = apkAddress(); if (!url) return false;
  if (new URL(url, location.href).origin !== location.origin) return true;      // published at another address on purpose
  try { const r = await fetch(url, { method: 'HEAD' }); return r.ok && !/html/.test(r.headers.get('content-type') || ''); } catch { return false; }
}

const views = {
  iPhone() {
    if (SITE.iphone) return card('On this iPhone', `<div class="btns"><a class="btn gold" href="${esc(SITE.iphone)}">Get the iPhone app</a>${open()}</div>`);
    if (insideAnotherApp) return card('Open this page in Safari', `<p>This page is open inside another app, and only Safari can put Smart Bible on the Home Screen.</p>
      <p>Tap the menu in the corner (three dots, or the Safari compass) and choose <b>Open in Safari</b> or <b>Open in browser</b>. Or copy the link and paste it in Safari.</p><div class="btns"><button type="button" class="btn gold" data-copy>Copy the link</button></div>`);
    return card('Put it on this iPhone', `${iPhoneSteps({ here: true })}<div class="btns">${open('Just open it in Safari')}</div>`);
  },
  Android() {
    const browser = canInstall() ? '<button type="button" class="btn" data-install>Add it from the browser</button>' : open();
    if (!apk) return card('On this phone', `<p>Open the app, or add it to your screen: in the browser menu, choose “Add to Home screen”.</p><div class="btns">${canInstall() ? '<button type="button" class="btn gold" data-install>Install the app</button>' : ''}${open('Open the app here', canInstall() ? '' : 'gold')}</div>`);
    return card('On this phone', `<div class="btns"><a class="btn gold" href="${esc(apkAddress())}" download="SmartBible.apk">Get the Android app</a>${browser}</div>
      ${insideAnotherApp ? '<p class="dim">If the download does not start, open this page in Chrome: tap the menu in the corner and choose “Open in browser”.</p>' : ''}${androidSteps()}`);
  },
  computer() {
    const win = windowsAddress(), link = getAddress();
    return card('On this computer', `<div class="btns">${canInstall() ? '<button type="button" class="btn gold" data-install>Install the app</button>' : ''}${win ? `<a class="btn ${canInstall() ? '' : 'gold'}" href="${esc(win)}">Get the Windows program</a>` : ''}${open('Open the app here', canInstall() || win ? '' : 'gold')}</div>`)
      + (link ? card('On your phone', `<div class="with-code">${qr(link)}<div><p>Point the phone’s camera at this code, or open this address on the phone:</p><p><b>${esc(link.replace(/^https:\/\//, ''))}</b></p></div></div>`) : '');
  },
};
const draw = () => { box.innerHTML = views[isIPhone ? 'iPhone' : isAndroid ? 'Android' : 'computer'](); };

box.addEventListener('click', async (e) => {
  if (e.target.closest('[data-install]')) { await install(); return; }
  const c = e.target.closest('[data-copy]'); if (!c) return;
  try { await navigator.clipboard.writeText(location.href); c.textContent = 'Copied. Now open Safari and paste it'; } catch { prompt('Copy this link, then paste it in Safari', location.href); }
});

if (installed()) location.replace(APP);           // the icon on the Home Screen was made from this page
else { draw(); onInstall(draw); if (isAndroid) hasApk().then((yes) => { apk = yes; if (yes) draw(); }); }

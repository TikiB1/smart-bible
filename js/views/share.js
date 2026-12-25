// Share: the app itself (iPhone, Android, computer) and today's verse.
import { S } from '../state.js';
import { $, esc, icon, shareText, copyText, openExternal, tabs, toast, busy, modal } from '../ui.js';
import { D, loadDaily } from '../dash.js';
import { SITE, publicHome } from '../site.js';
import { qrSvg } from '../qr.js';
import { exportMenu, simpleDoc } from '../print.js';
import { isIPhone, isAndroid, installed, canInstall, install, onInstall, iPhoneSteps, androidSteps, androidWebSteps, apkAddress, getAddress, windowsAddress, insideAnotherApp } from '../install.js';

const APP = "Dr. Brinson's Smart Bible";

export default async function share(el, ctx) {
  ctx.title('Share', 'Spread the Word');
  if (!D.daily) await loadDaily();
  const v = D.daily || {}, link = SITE.iphone || getAddress(), home = publicHome();
  const web = !S.native && !installed(), both = !!(link && S.native?.shareApp && S.native.kind === 'android');
  el.innerHTML = `<div class="view-head"><h1>Share</h1><p>Send the app or today’s verse.</p></div>
    ${web ? '<div class="card gold stack here"></div>' : ''}
    <div class="card stack"><h2 class="script" style="font-size:38px;margin:0">Share the app</h2>
      ${both ? `<div class="two-ways"><button type="button" class="btn gold lg send">${icon('share')} Send to an iPhone</button><button type="button" class="btn gold lg app">${icon('share')} Send to an Android phone</button></div>
        <p class="dim" style="margin:0">iPhones get a link. Android phones get the app file, even without the internet.</p>` : ''}
      <div class="tabbar"></div><div class="pane stack"></div></div>
    ${v.text ? `<div class="card gold stack"><div class="dim">Today’s verse</div><div class="serif" style="font-size:1.25em">“${esc(v.text)}”</div><b class="gold-t">${esc(v.label)}</b>
      <div class="row"><button type="button" class="btn gold sv">${icon('share')} Share this verse</button><button type="button" class="btn ghost cv">${icon('copy')} Copy</button></div></div>` : ''}`;

  // ---- this phone, when the app is open as a web page ----
  const here = $('.here', el);
  function drawHere() {
    if (!here) return;
    if (installed()) { here.remove(); return; }
    here.innerHTML = isIPhone
      ? insideAnotherApp ? '<h2 class="script" style="font-size:34px;margin:0">Put it on this iPhone</h2><p>Open this page in Safari first: tap the menu in the corner and choose “Open in Safari” or “Open in browser”.</p>'
        : `<h2 class="script" style="font-size:34px;margin:0">Put it on this iPhone</h2>${iPhoneSteps({ here: true })}`
      : canInstall() ? `<h2 class="script" style="font-size:34px;margin:0">Install the app</h2><p>It gets its own icon and opens like any other app.</p><div class="row"><button type="button" class="btn gold lg inst">${icon('download')} Install</button></div>`
        : '<p style="margin:0">You are using Smart Bible in a browser. To keep it on your screen, open the browser menu and choose “Install app” or “Add to Home screen”.</p>';
  }
  drawHere();
  const off = onInstall(drawHere);

  // ---- other people's phones ----
  const pane = $('.pane', el);
  const codeBox = (address, note) => `<div class="row" style="align-items:center;gap:18px"><button type="button" class="qr-box big" aria-label="Show the code large">${qrSvg(address, 'Code with the link to the app')}</button>
    <div class="grow stack" style="flex:1 1 240px"><div>${note}</div><code style="overflow-wrap:anywhere">${esc(address.replace(/^https:\/\//, '')).replace(/\//g, '/<wbr>')}</code>
    <div class="row"><button type="button" class="btn gold send">${icon('share')} Send the link</button><button type="button" class="btn ghost copy">${icon('copy')} Copy</button><button type="button" class="btn ghost paper">${icon('print')} Print a handout</button></div></div></div>`;
  const draw = {
    iPhone() {
      pane.innerHTML = link ? `${codeBox(link, 'Send this link, or let them scan the code with the iPhone’s camera.')}<b>Then, on their iPhone</b>${SITE.iphone ? '<p style="margin:0">Tap “Install”.</p>' : iPhoneSteps()}`
        : `<div class="notice">An iPhone can only install an app from a web address or from the App Store. Smart Bible does not have its web address yet. As soon as it is published, the link and a code to scan appear right here.</div><b>This is how it will work on their iPhone</b>${iPhoneSteps()}`;
    },
    Android() {
      const send = !!S.native?.shareApp && !both;
      pane.innerHTML = `${send ? `<div class="row"><button type="button" class="btn gold lg app">${icon('share')} ${S.native.kind === 'desktop' ? 'Get the Android app file' : 'Send the app itself'}</button><span class="dim" style="flex:1 1 220px">${S.native.kind === 'desktop' ? 'Then send the file by WhatsApp or Google Drive, or copy it to a USB stick.' : 'Choose Quick Share, Bluetooth, WhatsApp or Google Drive. Gmail does not deliver app files.'}</span></div>` : ''}
        ${home && (apkAddress() || !S.native?.shareApp) ? codeBox(getAddress(), send || both ? 'Or send this link. It works from anywhere.' : 'Send this link, or let them scan the code.') : send || both ? '' : '<div class="notice">Open Smart Bible in the Android app to send the app file from there.</div>'}<b>Then, on their phone</b>${apkAddress() || S.native?.shareApp ? androidSteps() : androidWebSteps()}`;
    },
    Computer() {
      const win = windowsAddress();
      pane.innerHTML = home ? codeBox(getAddress(), win ? 'The link offers the Windows program, or they can use the app right in the browser.' : 'On a computer the link opens the whole app in the browser. In Chrome or Edge it can also be installed.')
        : '<div class="notice">Share the Windows program by sending the file SmartBible-Setup.exe with Google Drive, OneDrive or a USB stick. It is too large for email. On the other computer, open the file. If Windows shows a blue notice, choose “More info”, then “Run anyway”.</div>';
    },
  };
  const names = Object.keys(draw), start = isAndroid && S.native && !both ? 1 : 0;
  tabs($('.tabbar', el), names, (i) => draw[names[i]](), start);
  draw[names[start]]();

  const message = `${APP}: the whole Bible with audio, Live Church, a prayer wall and games for the kids. It is free.`;
  el.onclick = async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const verse = `“${v.text}” ${v.label} (KJV)\n\nShared from ${APP}`;
    if (b.classList.contains('sv')) shareText({ title: v.label, text: verse });
    else if (b.classList.contains('cv')) copyText(verse);
    else if (b.classList.contains('send')) shareText({ title: APP, text: message, url: link || getAddress() });
    else if (b.classList.contains('copy')) copyText(link || getAddress());
    else if (b.classList.contains('big')) modal({ title: 'Scan with the phone’s camera', cls: 'scan-me', body: `<div style="background:#fff;border-radius:18px;padding:10px;max-width:min(72vh,480px);margin:auto;width:100%">${qrSvg(link || getAddress(), 'Code with the link to the app')}</div>` });
    else if (b.classList.contains('paper')) handout(link || getAddress());
    else if (b.classList.contains('app')) { const r = await busy(b, S.native.shareApp()); if (r?.path) toast(`Saved ${r.path}`, 'ok', 6000); }
    else if (b.classList.contains('inst')) { if (await install()) toast('Installing…', 'ok'); }
    else if (b.dataset.ext) openExternal(b.dataset.ext);
  };
  return off;
}

// A page to print and hand out: the code, and what to do on each kind of phone.
function handout(address) {
  const steps = (t, items) => `<div style="flex:1"><h3 style="margin-top:0">${t}</h3><ol style="margin:0;padding-left:1.2em">${items.map((x) => `<li style="margin-bottom:.35em">${x}</li>`).join('')}</ol></div>`;
  const body = `<p style="text-align:center;font-size:1.15em;margin:.2em 0 1em">The whole Bible with audio, Live Church, a prayer wall and games for the kids. Free on your phone.</p>
    <div style="width:3.1in;height:3.1in;margin:0 auto .15in">${qrSvg(address, 'Code with the link to the app').replace('<svg', '<svg style="width:100%;height:100%"')}</div>
    <p style="text-align:center;margin:0 0 1.2em">Point your phone’s camera at the code, or type<br><b>${esc(address.replace(/^https:\/\//, ''))}</b></p>
    <div style="display:flex;gap:.4in">${steps('iPhone', ['Open the link in <b>Safari</b>.', 'Tap <b>Share</b> (a square with an arrow). On newer iPhones, tap the three dots first.', 'Tap <b>Add to Home Screen</b>.', 'Tap <b>Add</b>.'])}${steps('Android', !apkAddress() ? ['Open the link in <b>Chrome</b>.', 'Tap the <b>three dots</b> in the corner.', 'Tap <b>Add to Home screen</b> or <b>Install app</b>.', 'Tap <b>Install</b>.'] : ['Open the link and tap <b>Get the Android app</b>.', 'Open the file <b>SmartBible.apk</b>.', 'If the phone asks, turn on <b>Allow from this source</b>.', 'Tap <b>Install</b>.'])}</div>`;
  exportMenu({ title: `Get ${APP}`, name: 'Get Smart Bible', text: `Get ${APP}: ${address}`, html: simpleDoc(APP, body, { subtitle: 'Get the app' }) });
}

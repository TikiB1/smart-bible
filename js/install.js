// How to put the app on a phone or computer, in plain steps with small drawings. Used by the Share page of the app and by
// the page people land on when they open the link (get.html).
import { SITE, publicHome } from './site.js';

const UA = navigator.userAgent;
export const isIPhone = /iPhone|iPad|iPod/.test(UA) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isAndroid = /Android/.test(UA);
// Pages opened inside Facebook, Messenger, Instagram and the like cannot be added to the Home Screen.
export const insideAnotherApp = /FBAN|FBAV|FB_IAB|Instagram|Snapchat|Pinterest|TikTok|musical_ly|Twitter|LinkedInApp|GSA\/|Line\//i.test(UA) || (isIPhone && !/Safari\//.test(UA));
export const installed = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || navigator.standalone === true;
const newSafari = +(UA.match(/Version\/(\d+)/)?.[1] || 0) >= 26;

// Chrome and Edge offer the install window through this event; it is kept until the person taps our button.
let offer = null;
const waiting = new Set();
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); offer = e; waiting.forEach((f) => f(true)); });
addEventListener('appinstalled', () => { offer = null; waiting.forEach((f) => f(false)); });
export const canInstall = () => !!offer;
export const onInstall = (f) => { waiting.add(f); return () => waiting.delete(f); };
export async function install() { if (!offer) return false; offer.prompt(); const r = await offer.userChoice; offer = null; waiting.forEach((f) => f(false)); return r.outcome === 'accepted'; }

// ---------- the drawings ----------
const pic = (inner, label) => `<svg viewBox="0 0 200 120" role="img" aria-label="${label}"><rect width="200" height="120" rx="14" fill="#f2f2f7"/>${inner}</svg>`;
const share = (x, y, s = 1, c = '#0a7aff') => `<g transform="translate(${x} ${y}) scale(${s})" fill="none" stroke="${c}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M-5 -3h-4v15h18v-15h-4"/><path d="M0 5v-17M-5 -7l5 -5 5 5"/></g>`;
const row = (y, t, on) => `<rect x="18" y="${y}" width="164" height="26" rx="8" fill="${on ? '#fff' : '#e7e7ee'}" ${on ? 'stroke="#c9a227" stroke-width="2.5"' : ''}/><text x="30" y="${y + 17.5}" font-family="system-ui,sans-serif" font-size="12" font-weight="${on ? 700 : 400}" fill="${on ? '#1d1230' : '#8a8a92'}">${t}</text>`;
const ring = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#c9a227" stroke-width="3"/>`;
const PICS = {
  safari: pic('<circle cx="100" cy="44" r="27" fill="#1f8cff"/><circle cx="100" cy="44" r="23" fill="none" stroke="#fff" stroke-width="1.5" stroke-dasharray="1.5 4"/><path d="M112 30 96 40l8 8z" fill="#ff3b30"/><path d="M88 58l8-18 8 8z" fill="#fff"/><rect x="24" y="84" width="152" height="24" rx="12" fill="#fff" stroke="#d1d1d6"/><text x="100" y="100" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" fill="#1d1230">the link you were sent</text>', 'Safari with the link'),
  share: pic(`<rect x="14" y="70" width="172" height="36" rx="18" fill="#fff" stroke="#d1d1d6"/><g fill="none" stroke="#9b9ba3" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M38 82l-6 6 6 6M62 82l6 6-6 6"/></g>${share(100, 87, 1.05)}${ring(100, 87, 20)}<g fill="#9b9ba3"><rect x="130" y="81" width="13" height="14" rx="2"/><rect x="158" y="81" width="13" height="14" rx="2"/></g><text x="100" y="38" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#1d1230">Share</text><path d="M100 46v14m-5-5 5 5 5-5" fill="none" stroke="#c9a227" stroke-width="2.5"/>`, 'The Share button at the bottom of Safari'),
  shareNew: pic(`<rect x="14" y="16" width="126" height="30" rx="15" fill="#fff" stroke="#d1d1d6"/><text x="77" y="35" text-anchor="middle" font-family="system-ui,sans-serif" font-size="11" fill="#1d1230">web address</text><rect x="148" y="16" width="38" height="30" rx="15" fill="#fff" stroke="#d1d1d6"/><g fill="#0a7aff"><circle cx="158" cy="31" r="2.6"/><circle cx="167" cy="31" r="2.6"/><circle cx="176" cy="31" r="2.6"/></g><rect x="145" y="13" width="44" height="36" rx="18" fill="none" stroke="#c9a227" stroke-width="3"/><path d="M167 52v12m-5-5 5 5 5-5" fill="none" stroke="#c9a227" stroke-width="2.5"/><rect x="60" y="70" width="126" height="34" rx="12" fill="#fff" stroke="#c9a227" stroke-width="2.5"/>${share(80, 87, 0.85)}<text x="98" y="91" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#1d1230">Share</text>`, 'The three dots beside the address, then Share'),
  add: pic(`${row(12, 'Add Bookmark')}${row(46, 'Add to Home Screen', true)}<g transform="translate(166 59)" fill="none" stroke="#1d1230" stroke-width="1.8" stroke-linecap="round"><rect x="-7" y="-7" width="14" height="14" rx="3"/><path d="M0 -3.5v7M-3.5 0h7"/></g>${row(80, 'Find on Page')}`, 'Add to Home Screen in the list'),
  done: pic('<image href="img/icon-192.png" x="66" y="16" width="68" height="68"/><text x="100" y="104" text-anchor="middle" font-family="system-ui,sans-serif" font-size="13" font-weight="600" fill="#1d1230">Smart Bible</text>', 'The Smart Bible icon on the Home Screen'),
  file: pic('<path d="M78 14h30l18 18v52H78z" fill="#fff" stroke="#8a8a92" stroke-width="2"/><path d="M108 14v18h18" fill="none" stroke="#8a8a92" stroke-width="2"/><path d="M102 40v24m-9-9 9 9 9-9" fill="none" stroke="#4b1d7a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><text x="102" y="78" text-anchor="middle" font-family="system-ui,sans-serif" font-size="9" font-weight="700" fill="#4b1d7a">SmartBible</text><text x="100" y="106" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" fill="#1d1230">Open the file</text>', 'The app file'),
  allow: pic('<rect x="22" y="16" width="156" height="88" rx="14" fill="#fff" stroke="#d1d1d6"/><text x="36" y="42" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="#1d1230">Allow from</text><text x="36" y="58" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="#1d1230">this source</text><rect x="126" y="36" width="38" height="22" rx="11" fill="#4b1d7a"/><circle cx="153" cy="47" r="8" fill="#fff"/><rect x="121" y="31" width="48" height="32" rx="16" fill="none" stroke="#c9a227" stroke-width="3"/><text x="36" y="86" font-family="system-ui,sans-serif" font-size="11" fill="#8a8a92">Then go back</text>', 'Allow from this source, switched on'),
  put: pic('<rect x="22" y="16" width="156" height="88" rx="14" fill="#fff" stroke="#d1d1d6"/><image href="img/icon-192.png" x="34" y="28" width="30" height="30"/><text x="72" y="47" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="#1d1230">Smart Bible</text><rect x="112" y="70" width="54" height="24" rx="12" fill="#4b1d7a" stroke="#c9a227" stroke-width="2.5"/><text x="139" y="86" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="700" fill="#fff">Install</text>', 'The Install button'),
};

const list = (steps) => `<ol class="steps">${steps.map(([p, t, s]) => `<li>${PICS[p]}<div><b>${t}</b>${s ? `<span>${s}</span>` : ''}</div></li>`).join('')}</ol>`;

// here: the steps are for the phone that shows them, so only its own version of Safari is explained.
export function iPhoneSteps({ here = false } = {}) {
  const old = ['share', 'Tap the Share button', 'The square with an arrow, at the bottom of Safari.'], fresh = ['shareNew', 'Tap the three dots, then Share', here ? 'They are beside the web address.' : 'On newer iPhones the Share button is under the three dots beside the address.'];
  return list([
    ...(here ? [] : [['safari', 'Open the link in Safari', 'Tap the link you were sent, or point the camera at the code.']]),
    ...(here ? [newSafari ? fresh : old] : [old, fresh]),
    ['add', 'Tap “Add to Home Screen”', 'Move the list up a little if you do not see it.'],
    ['done', 'Tap “Add”', 'Leave “Open as Web App” on. Smart Bible is now on the Home Screen, like any other app.'],
  ]);
}
export const androidSteps = () => list([
  ['file', 'Open the file SmartBible.apk', 'It is in the message, or in Downloads.'],
  ['allow', 'Let your phone install it', 'If the phone asks, turn on “Allow from this source” and go back. If Play Protect asks, choose “Install anyway”.'],
  ['put', 'Tap “Install”', 'When it is finished, tap “Open”.'],
]);

// Without the app file: the web version can stay on an Android phone's screen too.
export const androidWebSteps = () => list([
  ['add', 'Open the link, then the browser menu', 'Tap the three dots in the corner and choose “Add to Home screen” or “Install app”.'],
  ['done', 'Tap “Install” or “Add”', 'Smart Bible is now on the Home Screen, like any other app.'],
]);

export const apkAddress = () => SITE.apk || '';
export const windowsAddress = () => SITE.windows || '';
export const getAddress = () => (publicHome() ? `${publicHome()}/get.html` : '');

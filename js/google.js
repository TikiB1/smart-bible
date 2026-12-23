// Google sign-in. It is used for one thing: keeping a copy of a person's bookmarks, notes and progress in their own Google
// account, so nothing is lost with a new phone. The copy goes into the app's private folder in their Google Drive, where
// nobody else can read it. Every feature of the app works without signing in.
//
// How each version signs in:
//   Android   the phone's own list of Google accounts, then Google's own question (Google knows the app by its signature)
//   Windows   the normal web browser, which hands the answer back to the app
//   iPhone    Google's page in Safari, which hands the answer back to the app
//   web page  the page goes to Google and comes back
import { S, emit, on, local, appHidden } from './state.js';
import { snapshot, merge, changePerson, person, records, NOBODY } from './store.js';
import { SITE, publicHome } from './site.js';

const SCOPES = ['openid', 'https://www.googleapis.com/auth/userinfo.email', 'https://www.googleapis.com/auth/userinfo.profile', 'https://www.googleapis.com/auth/drive.appdata'];
const FILE = 'smart-bible.json';
const DRIVE = 'https://www.googleapis.com/drive/v3/files', UPLOAD = 'https://www.googleapis.com/upload/drive/v3/files';
const st = { busy: false, problem: '', code: '', tried: 0 };
let tok = { value: '', until: 0 };

const kind = () => S.native?.kind || 'web';
const idFor = () => (kind() === 'desktop' ? SITE.google.desktop : kind() === 'ios' ? SITE.google.iphone : kind() === 'web' ? SITE.google.web : '');
const told = () => { emit('google', status()); };
const fail = (message, code) => Object.assign(new Error(message), { code });

// Why signing in is not possible in this copy of the app ('' when it is).
export function cannot() {
  if (kind() === 'android') return S.native.googleAccount ? '' : 'Install the newest version of Smart Bible to sign in with Google.';
  if (!idFor() || (kind() === 'web' && !publicHome())) return 'Google sign-in is not switched on in this version of the app yet. Everything you do is saved on this device.';
  return '';
}

export const status = () => ({ signedIn: !!S.user?.email, email: S.user?.email || '', last: local.get('savedToGoogle', 0), ...st });

// ---------- signing in ----------
async function become({ email, name = '', photo = '' }) {
  const to = `g:${String(email).toLowerCase()}`;
  await changePerson(to, { bring: person() === NOBODY });        // what they did before signing in comes along
  const had = records.get('about', 'google') || {};
  records.put('about', { id: 'google', email, name: name || had.name || '', photo: photo || had.photo || '' });
  local.set('person', to);
  await renewUser();
}
async function renewUser() { const { ask } = await import('./store.js'); await ask('/api/me', { method: 'PUT', body: {} }); emit('user', S.user); told(); }

export async function signIn() {
  const why = cannot();
  if (why) throw fail(why, 'off');
  tok = { value: '', until: 0 }; st.problem = st.code = '';
  if (kind() === 'web') return goToGoogle();
  if (kind() === 'android') {
    const { email } = (await S.native.googleAccount()) || {};
    if (!email) return null;                                      // they closed the list
    await become({ email });
  } else {
    const r = await S.native.googleSignIn({ clientId: idFor(), scopes: SCOPES });
    if (!r?.token) return null;
    tok = { value: r.token, until: r.until || Date.now() + 50 * 60e3 };
    await become(await whoIs());
  }
  local.del('googleWait');
  await sync({ ask: true }).catch(() => {});                       // the screen shows what became of it
  return S.user;
}

export async function signOut() {
  try { if (S.user?.email && !st.code) await sync(); } catch { /* it stays on this device */ }
  try { await S.native?.googleForget?.({ token: tok.value }); } catch { /* nothing to forget */ }
  tok = { value: '', until: 0 }; st.problem = st.code = '';
  local.del('person'); local.del('savedToGoogle'); local.del('googleWait'); local.del('gtoken');
  await changePerson(NOBODY);
  await renewUser();
}

async function whoIs() {
  const r = await google('https://www.googleapis.com/oauth2/v3/userinfo');
  if (!r?.email) throw fail('Google did not say which account this is. Please try again.', 'who');
  return { email: r.email, name: r.name || '', photo: r.picture || '' };
}

// The web page leaves for Google and comes back with the answer behind the #.
function goToGoogle() {
  const mark = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
  local.set('gstate', { mark, at: Date.now(), back: location.hash });
  location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({ client_id: SITE.google.web, redirect_uri: `${publicHome()}/`, response_type: 'token', scope: SCOPES.join(' '), state: mark, include_granted_scopes: 'true', prompt: 'select_account' })}`);
  return new Promise(() => {});
}
export async function returned() {
  if (!/(^#|&)(access_token|error)=/.test(location.hash)) return false;
  const p = new URLSearchParams(location.hash.slice(1)), want = local.get('gstate', null);
  local.del('gstate');
  history.replaceState(null, '', `${location.pathname}${want?.back || ''}`);
  if (!want || p.get('state') !== want.mark || Date.now() - want.at > 15 * 60e3 || !p.get('access_token')) return false;
  tok = { value: p.get('access_token'), until: Date.now() + (Number(p.get('expires_in')) || 3600) * 1000 };
  local.set('gtoken', tok);
  await become(await whoIs());
  sync().catch(() => {});
  return true;
}

// ---------- talking to Google ----------
async function token(ask) {
  if (kind() === 'web' && !tok.value) tok = local.get('gtoken', tok) || tok;
  if (tok.value && tok.until > Date.now() + 60e3) return tok.value;
  if (kind() === 'web') throw fail('Sign in with Google again to keep saving there.', 'ask');
  let r;
  try { r = await S.native.googleToken({ email: S.user.email, ask, clientId: idFor(), scopes: SCOPES }); }
  catch (e) { throw fail(e?.message || 'Google did not answer.', e?.code || 'google'); }
  if (!r?.token) throw fail('Google did not answer.', 'google');
  tok = { value: r.token, until: r.until || Date.now() + 45 * 60e3 };
  return tok.value;
}

async function google(url, { method = 'GET', json, ask = false, again = true } = {}) {
  const t = await token(ask);
  let r;
  try { r = await fetch(url, { method, headers: { Authorization: `Bearer ${t}`, ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}) }, ...(json !== undefined ? { body: typeof json === 'string' ? json : JSON.stringify(json) } : {}) }); }
  catch { throw fail('There is no internet connection right now.', 'offline'); }
  if (r.status === 401 && again) {                                 // an old key: ask for a new one, once
    try { await S.native?.googleForget?.({ token: t, only: true }); } catch { /* go on */ }
    tok = { value: '', until: 0 }; local.del('gtoken');
    return google(url, { method, json, ask, again: false });
  }
  if (r.status === 403) {
    const why = await r.text().catch(() => '');
    if (/insufficient|scope/i.test(why)) throw fail('Google did not allow saving yet. Sign in again and allow Smart Bible to keep its own data in your Google Drive.', 'ask');
    if (/accessNotConfigured|has not been used|disabled/i.test(why)) throw fail('Saving to Google is not switched on for this app yet.', 'unregistered');
    if (/quota|storage/i.test(why)) throw fail('Your Google account has no space left.', 'full');
  }
  if (!r.ok) throw fail(`Google is not answering properly (${r.status}).`, 'google');
  if (r.status === 204) return null;
  const text = await r.text();
  try { return text ? JSON.parse(text) : null; } catch { return null; }
}

// Join this device's records with the copy in the person's Google account, newest change first.
let running = null;
export function sync({ ask = false } = {}) { return (running ||= joinCopies(ask).finally(() => { running = null; })); }
async function joinCopies(ask) {
  if (!S.user?.email) return false;
  st.busy = true; st.tried = Date.now(); told();
  try {
    if (kind() === 'android' && !S.user.named) { try { const w = await whoIs2(ask); if (w.name) await become({ email: S.user.email, name: w.name, photo: w.photo }); } catch (e) { if (e.code !== 'who') throw e; } }
    const list = await google(`${DRIVE}?${new URLSearchParams({ spaces: 'appDataFolder', q: `name = '${FILE}'`, fields: 'files(id,modifiedTime)', orderBy: 'modifiedTime desc', pageSize: '10' })}`, { ask });
    const files = list?.files || [];
    let ahead = !files.length;
    for (const f of files) { const copy = await google(`${DRIVE}/${encodeURIComponent(f.id)}?alt=media`); if (copy) { try { ahead = merge(copy).ahead || ahead; } catch { ahead = true; } } else ahead = true; }
    if (ahead || files.length > 1) {
      const id = files[0]?.id || (await google(DRIVE, { method: 'POST', json: { name: FILE, parents: ['appDataFolder'], mimeType: 'application/json' } })).id;
      await google(`${UPLOAD}/${encodeURIComponent(id)}?uploadType=media`, { method: 'PATCH', json: JSON.stringify(snapshot()) });
      for (const f of files.slice(1)) await google(`${DRIVE}/${encodeURIComponent(f.id)}`, { method: 'DELETE' });      // two devices made their first copy at the same moment
    }
    local.set('savedToGoogle', Date.now());
    st.problem = st.code = '';
    return true;
  } catch (e) {
    st.problem = e.message; st.code = e.code || 'google';
    if (st.code === 'google' && kind() === 'android' && !local.get('savedToGoogle')) st.code = 'unregistered';      // how Google answers an app it does not know yet
    if (st.code === 'unregistered') local.set('googleWait', Date.now() + (e.code === 'unregistered' ? 12 : 1) * 3600e3);
    throw e;
  } finally { st.busy = false; told(); }
}
async function whoIs2(ask) { await token(ask); return whoIs(); }

// ---------- by itself ----------
const wanted = () => S.user?.email && Date.now() > local.get('googleWait', 0);
const quietly = () => { if (wanted()) sync().catch(() => {}); };
let later = 0, keepTimer = 0, begun = false;

// Android's own backup (part of the phone's Google backup) looks after this one file, so progress returns when the app is
// installed again, even for someone who never signed in.
function keepNow() {
  clearTimeout(keepTimer); keepTimer = 0;
  S.native?.keepProgress?.({ text: JSON.stringify({ person: person(), copy: snapshot() }) }).catch(() => {});
}
export async function kept() {
  try { const r = await S.native?.keptProgress?.(); const k = r?.text ? JSON.parse(r.text) : null; return k?.copy?.records ? k : null; } catch { return null; }
}

export function startSaving() {
  if (begun) return;
  begun = true;
  on('store', ({ far }) => {
    if (S.native?.keepProgress && !keepTimer) keepTimer = setTimeout(keepNow, 5000);
    if (far) return;
    clearTimeout(later); later = setTimeout(quietly, 20e3);
  });
  on('away', (gone) => {
    if (gone) { if (keepTimer) keepNow(); if (later) { clearTimeout(later); later = 0; quietly(); } }
    else if (Date.now() - st.tried > 10 * 60e3) quietly();
  });
  window.addEventListener('online', () => { if (st.code === 'offline') quietly(); });
  setInterval(() => { if (!appHidden() && Date.now() - st.tried > 30 * 60e3) quietly(); }, 5 * 60e3);
  setTimeout(quietly, 3000);
}

// ---------- a copy as a file ----------
export const copyText = () => JSON.stringify(snapshot());
export async function bringIn(text) {
  let copy;
  try { copy = JSON.parse(text); } catch { throw new Error('That file is not a Smart Bible copy.'); }
  return merge(copy).taken;
}

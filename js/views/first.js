// The first screen, shown once: sign in with Google (so progress is kept) or simply begin, then a name and what the person
// does. Nothing is locked either way.
import { S, on } from '../state.js';
import { api } from '../api.js';
import { $, esc, icon, toast, busy } from '../ui.js';
import * as google from '../google.js';

export const ROLES = [['member', 'Member', 'user', 'Read, pray and follow along'], ['preacher', 'Preacher', 'note', 'Sermons, events and study helps first'], ['youth', 'Youth Pastor', 'users', 'Classes, lessons and stories first']];
export const rolePick = (now) => `<div class="role-pick">${ROLES.map(([v, label, ic]) => `<label>${icon(ic)}<input type="radio" name="role" value="${v}" ${v === now ? 'checked' : ''}>${label}</label>`).join('')}</div>`;

// Google's own button: white, with its four-color G.
export const googleButton = (text = 'Continue with Google', cls = '') => `<button type="button" class="gbtn ${cls}" data-google><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg><span>${esc(text)}</span></button>`;

export function firstScreen(el) {
  return new Promise((resolve) => {
    let step = 1;
    const off = on('first-back', () => { if (step === 2) one(); });           // the phone's back button
    const frame = (inner) => {
      el.innerHTML = `<div class="auth"><div class="bgart" style="background-image:url(img/stage-1600.webp)"></div><div class="box rise">
        <img class="brand" src="img/logo.webp" alt="Dr. Brinson's Smart Bible">${inner}</div></div>`;
      return $('.box', el);
    };

    function one() {
      step = 1;
      const off = google.cannot();
      const box = frame(`
        <h2 class="script" style="font-size:42px;margin:0">Welcome</h2>
        <p class="muted" style="margin:0">Read, listen, study and pray. Every feature is open to you.</p>
        ${off ? `<button type="button" class="btn gold lg block" data-go>Begin</button><p class="dim" style="margin:0">Your bookmarks, notes and progress are saved on this ${S.native?.kind === 'desktop' ? 'computer' : 'device'}.</p>`
    : `${googleButton()}<p class="dim" style="margin:0">Sign in so your bookmarks, notes and progress are kept with your Google account.</p>
        <div class="divider"></div><button type="button" class="btn ghost block" data-go>Begin without signing in</button>`}`);
      $('[data-go]', box).onclick = () => two();
      const g = $('[data-google]', box);
      if (g) g.onclick = async () => { if (await busy(g, google.signIn())) two(); };
    }

    function two() {
      step = 2;
      const u = S.user;
      const box = frame(`
        <h2 class="script" style="font-size:40px;margin:0">${u.named ? `God bless you, ${esc(u.name.split(' ')[0])}` : 'What should we call you?'}</h2>
        ${u.email ? `<p class="muted" style="margin:0">${icon('check')} Signed in as ${esc(u.email)}</p>` : ''}
        <form class="stack" autocomplete="on">
          <label class="field"><span>Your name</span><input type="text" name="name" autocomplete="name" maxlength="80" value="${esc(u.named ? u.name : '')}" placeholder="First name is fine"></label>
          <div class="field"><span>I am a…</span>${rolePick(u.role)}<small class="dim">This only decides what comes first on your screens. Everything stays open to you, and you can change it in Settings.</small></div>
          <button class="btn gold lg block" type="submit">Open my Bible</button>
        </form>`);
      const form = $('form', box);
      form.onsubmit = async (e) => {
        e.preventDefault();
        const body = { role: form.role.value };
        if (form.name.value.trim()) body.name = form.name.value.trim();
        if (!(await busy($('button[type=submit]', form), api('/api/me', { method: 'PUT', body })))) return;
        off(); resolve();
      };
      if (!u.named && !S.native) setTimeout(() => form.name.focus(), 60);
    }

    if (S.user.email) two(); else one();
    if (S.unsaved) toast('This browser does not allow saving, so your notes and progress will be gone when you close it.', 'err', 9000);
  });
}

// Every screen asks for its data here. Nothing goes to a church computer: records come from this device (store.js, news.js),
// and study, teaching and design features are answered by the library inside the app, or by Claude for people who have
// set up their own Claude access.
import { S, emit } from './state.js';
import { ask } from './store.js';

export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const cancelled = () => new ApiError(0, 'Cancelled');

export async function api(path, { method = 'GET', body, signal } = {}) {
  if (signal?.aborted) throw cancelled();
  try {
    let r = await ask(path, { method, body });
    if (r === undefined) r = await (await import('./news.js')).answer(path, { method, body: body ?? {} });
    if (r === undefined) throw new ApiError(404, 'That is not part of this app.');
    return r;
  } catch (e) { throw e instanceof ApiError ? e : new ApiError(e.status || 500, e.message || 'Something went wrong. Please try again.'); }
}
export const get = (p, o) => api(p, o);
export const post = (p, body = {}, o) => api(p, { ...o, method: 'POST', body });
export const put = (p, body = {}, o) => api(p, { ...o, method: 'PUT', body });
export const del = (p, o) => api(p, { ...o, method: 'DELETE' });

// ---------- Claude, for people who set it up ----------
// A key is kept in the phone's or computer's own secure storage. In a plain web browser it stays in that browser.
const KEY = 'claude-key';
export async function claudeKey() {
  if (S.native?.secret) { try { return (await S.native.secret({ name: KEY }))?.value || ''; } catch { return ''; } }
  try { return localStorage.getItem('sb.' + KEY) || ''; } catch { return ''; }
}
export async function setClaudeKey(value) {
  value = String(value || '').trim();
  if (value && !/^sk-ant-[\w-]{20,}$/.test(value)) throw new ApiError(400, 'That does not look like a Claude API key. It starts with sk-ant-.');
  if (S.native?.keepSecret) await S.native.keepSecret({ name: KEY, value });
  else if (value) localStorage.setItem('sb.' + KEY, value); else localStorage.removeItem('sb.' + KEY);
  way = null; client = null; emit('claude');
}
let way = null, client = null;
// 'key' = this person's key; 'computer' = the computer program is signed in to Claude; '' = the library inside the app.
export async function aiWay() {
  if (way !== null) return way;
  if (await claudeKey()) return (way = 'key');
  if (S.native?.kind === 'desktop') { try { const r = await fetch('/api/ai/status', { cache: 'no-store' }); if (r.ok && (await r.json()).configured) return (way = 'computer'); } catch { /* the library answers */ } }
  return (way = '');
}
async function withKey(task, body, opts) {
  const { runTask } = await import('./aitasks.js');
  if (!client) { const { default: Anthropic } = await import('./vendor/claude.js'); client = new Anthropic({ apiKey: await claudeKey(), dangerouslyAllowBrowser: true, maxRetries: 1 }); }
  return runTask(client, task, body, opts);
}
async function byComputer(task, body, { onText, onProgress, signal } = {}) {
  const res = await fetch(`/api/ai/${task}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });
  if (!res.ok || !res.body) throw Object.assign(new Error((await res.json().catch(() => null))?.error || 'Claude could not answer that'), { status: res.status });
  const reader = res.body.getReader(), dec = new TextDecoder(); let buf = '', text = '', result = null;
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    buf += dec.decode(value, { stream: true });
    for (let i; (i = buf.indexOf('\n\n')) >= 0; buf = buf.slice(i + 2)) {
      const line = buf.slice(0, i); if (!line.startsWith('data:')) continue;
      const e = JSON.parse(line.slice(5));
      if (e.t) { text += e.t; onText?.(text, e.t); } else if (e.p) onProgress?.(e.p); else if (e.error) throw Object.assign(new Error(e.error), { status: e.status }); else if (e.done) result = e;
    }
  }
  if (!result) throw new Error('interrupted');
  return { text, json: result.json, html: result.html, truncated: result.truncated };
}

// Runs one study, teaching or design feature → { text, json, html, note, by }. When Claude cannot answer, the library does.
export async function ai(task, body = {}, { onText, onProgress, signal, only } = {}) {
  if (signal?.aborted) throw cancelled();
  const how = await aiWay(); let why = '';
  if (how) {
    try { return { ...(await (how === 'key' ? withKey : byComputer)(task, body, { onText, onProgress, signal })), by: 'claude' }; }
    catch (e) {
      if (signal?.aborted || e.name === 'AbortError' || e.name === 'APIUserAbortError') throw cancelled();
      why = (await import('./aitasks.js')).explain(e); if (e.status === 400 && !/^\d/.test(e.message)) throw new ApiError(400, e.message);
    }
  }
  if (only) throw new ApiError(503, why || 'Claude is not set up');
  try {
    const r = await (await import('./scholar.js')).answer(task, body);
    if (signal?.aborted) throw cancelled();
    if (r.text) onText?.(r.text, r.text);
    return { text: '', ...r, note: r.note || (why ? `This answer comes from the library inside the app, because ${why}.` : ''), by: 'library' };
  } catch (e) { throw e instanceof ApiError ? e : new ApiError(e.status || 400, e.message); }
}

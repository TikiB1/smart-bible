// Small UI toolkit: escaping, templates, icons, toasts, dialogs, Markdown and file helpers.
import { S, APPLE } from './state.js';

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
// Swaps an element for an empty copy of itself, which leaves behind every handler added to the old one.
export const renew = (el) => { const n = el.cloneNode(false); el.replaceWith(n); return n; };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const raw = (s) => ({ __raw: String(s ?? '') });
const val = (v) => v == null || v === false ? '' : Array.isArray(v) ? v.map(val).join('') : (typeof v === 'object' && v.__raw != null) ? v.__raw : esc(v);
export function html(strings, ...vals) { let out = ''; strings.forEach((s, i) => { out += s + (i < vals.length ? val(vals[i]) : ''); }); return out; }

export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'html') el.innerHTML = v;
    else if (k === 'class') el.className = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  return el;
}

const P = {
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  book: 'M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 5v16M8 7h7',
  bookOpen: 'M2 5h7a3 3 0 013 3v13a2 2 0 00-2-2H2zM22 5h-7a3 3 0 00-3 3v13a2 2 0 012-2h8z',
  play: 'M7 4l13 8-13 8z', pause: 'M6 4h4v16H6zM14 4h4v16h-4z', stop: 'M6 6h12v12H6z',
  prev: 'M19 5L9 12l10 7zM5 5h2v14H5z', next: 'M5 5l10 7-10 7zM17 5h2v14h-2z',
  mic: 'M12 3a3 3 0 013 3v6a3 3 0 01-6 0V6a3 3 0 013-3zM5 11a7 7 0 0014 0M12 18v3',
  micOff: 'M3 3l18 18M9 9v3a3 3 0 005 2.2M15 9.3V6a3 3 0 00-5.7-1.3M5 11a7 7 0 0011.4 5.4M19 11a7 7 0 01-.6 2.8M12 18v3',
  music: 'M9 18V5l11-2v13M9 18a3 3 0 11-6 0 3 3 0 016 0zM20 16a3 3 0 11-6 0 3 3 0 016 0z',
  bell: 'M6 8a6 6 0 0112 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 004 0',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z',
  gear: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z',
  share: 'M4 12v8h16v-8M12 3v12M7 8l5-5 5 5', print: 'M6 9V3h12v6M6 18H4v-7h16v7h-2M6 14h12v7H6z', mail: 'M3 5h18v14H3zM3 6l9 7 9-7',
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', check: 'M5 12l5 5L20 7', x: 'M6 6l12 12M18 6L6 18',
  left: 'M15 18l-6-6 6-6', right: 'M9 6l6 6-6 6', down: 'M6 9l6 6 6-6', up: 'M18 15l-6-6-6 6',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM21 21l-5-5',
  heart: 'M12 21s-8-5.5-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 10c0 5.5-8 11-8 11z',
  bookmark: 'M6 3h12v18l-6-4-6 4z', note: 'M4 4h16v12l-4 4H4zM16 20v-4h4M8 9h8M8 13h5',
  pen: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4', copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  headphones: 'M4 19v-6a8 8 0 0116 0v6M4 14h2a2 2 0 012 2v3a2 2 0 01-2 2H4zM20 14h-2a2 2 0 00-2 2v3a2 2 0 002 2h2z', bluetooth: 'M7 7l10 10-5 4V3l5 4L7 17',
  volume: 'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 010 6M19 6a8 8 0 010 12', mute: 'M4 9h4l5-4v14l-5-4H4zM17 9l5 6M22 9l-5 6',
  live: 'M12 13a1 1 0 100-2 1 1 0 000 2zM8.5 15.5a5 5 0 010-7M15.5 8.5a5 5 0 010 7M5.6 18.4a9 9 0 010-12.8M18.4 5.6a9 9 0 010 12.8',
  calendar: 'M4 5h16v16H4zM4 10h16M9 3v4M15 3v4', refresh: 'M20 11a8 8 0 10-2.3 5.7M20 5v6h-6',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14', download: 'M12 3v12M7 10l5 5 5-5M4 21h16', upload: 'M12 21V9M7 14l5-5 5 5M4 3h16',
  sparkle: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 15l1 3 3 1-3 1-1 3-1-3-3-1 3-1z',
  cross: 'M10 2h4v6h6v4h-6v10h-4V12H4V8h6z',
  users: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M16 3.5a4 4 0 010 7.5M22 21a7 7 0 00-4-6.3',
  star: 'M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.3L12 17.5 6.4 20.4l1.1-6.3L3 9.7l6.2-.9z',
  trophy: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 01-10 0zM7 6H4a3 3 0 003 4M17 6h3a3 3 0 01-3 4',
  clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 3', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 018 0v4', wifi: 'M2 9a15 15 0 0120 0M5 12.5a10 10 0 0114 0M8.5 16a5 5 0 017 0M12 20h.01',
  qr: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM18 18h3v3h-3zM14 20h2M20 14v2',
  globe: 'M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3a14 14 0 010 18M12 3a14 14 0 000 18',
  menu: 'M4 6h16M4 12h16M4 18h16', dots: 'M5 12h.01M12 12h.01M19 12h.01',
  image: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15 9h.01', map: 'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14',
  timeline: 'M4 12h16M7 8v8M12 6v12M17 9v6',
  game: 'M6 10h4M8 8v4M15 11h.01M18 9h.01M7 6h10a5 5 0 015 5v2a4 4 0 01-7 2.5L13 14h-2l-2 1.5A4 4 0 012 13v-2a5 5 0 015-5z',
  leaf: 'M5 21c0-9 5-15 15-16-1 10-7 15-16 15M9 15l5-5', wave: 'M2 12h2l2-6 3 12 3-9 2 6 2-3h6',
  sun: 'M12 17a5 5 0 100-10 5 5 0 000 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  moon: 'M21 13A9 9 0 1111 3a7 7 0 0010 10z', link: 'M10 14a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1M14 10a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1',
  expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', logout: 'M15 4h4v16h-4M10 16l-4-4 4-4M6 12h10',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  hand: 'M8 13V5a1.5 1.5 0 013 0v6M11 11V3.5a1.5 1.5 0 013 0V11M14 11V5a1.5 1.5 0 013 0v8a7 7 0 01-7 7h-1a6 6 0 01-5-3l-2.5-4.5a1.5 1.5 0 012.6-1.5L8 13',
  type: 'M4 7V4h16v3M9 20h6M12 4v16', layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5', shuffle: 'M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5',
  repeat: 'M17 1l4 4-4 4M3 11V9a4 4 0 014-4h14M7 23l-4-4 4-4M21 13v2a4 4 0 01-4 4H3',
  video: 'M3 6h12v12H3zM15 10l6-4v12l-6-4z', fire: 'M12 22a7 7 0 007-7c0-5-7-13-7-13S5 10 5 15a7 7 0 007 7zM12 22a3 3 0 003-3c0-2-3-5-3-5s-3 3-3 5a3 3 0 003 3z',
};
const FILLED = new Set(['play', 'pause', 'stop', 'prev', 'next']);
// True Light's own seal stands for the church in the Event Studio.
export const seal = (cls = '') => `<img class="ic seal${cls ? ' ' + cls : ''}" src="img/churches/true-light.webp" alt="">`;
export function icon(name, cls = '') { return name === 'church' ? seal(cls) : `<svg class="ic${FILLED.has(name) ? ' f' : ''}${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[name] || P.dots}"/></svg>`; }

export function toast(msg, kind = '', ms = 3800, { label = '', onClick } = {}) {
  const box = document.getElementById('toasts');
  if (!box) return;
  const t = document.createElement('div');
  t.className = `toast ${kind}`;
  t.textContent = msg;
  const close = () => { t.classList.remove('in'); setTimeout(() => t.remove(), 350); };
  if (label) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm gold'; b.textContent = label; b.onclick = () => { close(); onClick?.(); }; t.classList.add('act'); t.append(b); }
  box.append(t);
  requestAnimationFrame(() => t.classList.add('in'));
  setTimeout(close, ms);
}

export async function busy(btn, p) {
  if (!(p instanceof Promise)) return p;
  if (btn) { btn.disabled = true; btn.classList.add('busy'); }
  try { return await p; }
  catch (e) { if (e?.message !== 'Cancelled') toast(e?.message || 'Something went wrong.', 'err', 6000); return false; }
  finally { if (btn) { btn.disabled = false; btn.classList.remove('busy'); } }
}

export function modal({ title = '', body = '', actions = [], wide = false, cls = '', onClose } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'modal-wrap';
  wrap.innerHTML = `<div class="modal ${wide ? 'wide' : ''} ${cls}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><header><h2>${esc(title)}</h2><button type="button" class="icon-btn close" aria-label="Close">${icon('x')}</button></header><div class="modal-body"></div><footer></footer></div>`;
  const bodyEl = wrap.querySelector('.modal-body');
  if (typeof body === 'string') bodyEl.innerHTML = body; else if (body) bodyEl.append(body);
  const foot = wrap.querySelector('footer');
  let closed = false;
  const key = (e) => { if (e.key === 'Escape') close(); };
  function close(v) {
    if (closed) return; closed = true;
    wrap.classList.remove('in');
    setTimeout(() => wrap.remove(), 220);
    document.removeEventListener('keydown', key);
    onClose?.(v);
  }
  for (const a of actions) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `btn ${a.kind || ''}`;
    b.innerHTML = a.html || esc(a.label);
    b.onclick = async () => {
      if (a.onClick) { const r = await busy(b, Promise.resolve().then(() => a.onClick(bodyEl, b))); if (r === false) return; }
      if (a.close !== false) close(a.value);
    };
    foot.append(b);
  }
  if (!actions.length) foot.remove();
  wrap.querySelector('.close').onclick = () => close();
  wrap.addEventListener('mousedown', (e) => { if (e.target === wrap) close(); });
  wrap.addEventListener('click', (e) => { if (e.target.closest('a[href^="#/"]')) close(); });      // a link to another page of the app
  document.addEventListener('keydown', key);
  document.body.append(wrap);
  requestAnimationFrame(() => wrap.classList.add('in'));
  setTimeout(() => (wrap.querySelector('[autofocus]') || bodyEl.querySelector('input,textarea,select'))?.focus(), 60);
  return { el: wrap, body: bodyEl, close };
}

export function confirmBox(text, { ok = 'OK', danger = false, title = 'Please confirm' } = {}) {
  return new Promise(res => {
    modal({ title, body: `<p>${esc(text)}</p>`, actions: [{ label: 'Cancel', value: false }, { label: ok, kind: danger ? 'danger' : 'gold', value: true }], onClose: (v) => res(!!v) });
  });
}

export function ask(title, { label = '', value = '', placeholder = '', multiline = false, ok = 'Save' } = {}) {
  return new Promise(res => {
    const field = multiline ? `<textarea rows="5" placeholder="${esc(placeholder)}">${esc(value)}</textarea>` : `<input type="text" value="${esc(value)}" placeholder="${esc(placeholder)}">`;
    let out = null;
    modal({
      title, body: `<label class="field"><span>${esc(label)}</span>${field}</label>`,
      actions: [{ label: 'Cancel' }, { label: ok, kind: 'gold', onClick: (b) => { out = b.querySelector('input,textarea').value.trim(); } }],
      onClose: () => res(out),
    });
  });
}

// Safe Markdown: the text is escaped first, then a small set of formatting rules is applied.
export function md(src) {
  const lines = esc(String(src || '')).replace(/\r/g, '').split('\n');
  let out = '', list = null, para = [];
  const inline = (s) => s
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, '$1<em>$2</em>')
    .replace(/(^|\W)_([^_\n]+)_(?!\w)/g, '$1<em>$2</em>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  const flushP = () => { if (para.length) { out += `<p>${inline(para.join(' '))}</p>`; para = []; } };
  const flushL = () => { if (list) { out += `</${list}>`; list = null; } };
  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    let m;
    if (!line.trim()) { flushP(); flushL(); continue; }
    if ((m = line.match(/^(#{1,4})\s+(.*)$/))) { flushP(); flushL(); const n = Math.min(5, m[1].length + 1); out += `<h${n}>${inline(m[2])}</h${n}>`; continue; }
    if ((m = line.match(/^\s*[-*•]\s+(.*)$/))) { flushP(); if (list !== 'ul') { flushL(); out += '<ul>'; list = 'ul'; } out += `<li>${inline(m[1])}</li>`; continue; }
    if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) { flushP(); if (list !== 'ol') { flushL(); out += '<ol>'; list = 'ol'; } out += `<li>${inline(m[1])}</li>`; continue; }
    if ((m = line.match(/^&gt;\s?(.*)$/))) { flushP(); flushL(); out += `<blockquote>${inline(m[1])}</blockquote>`; continue; }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) { flushP(); flushL(); out += '<hr>'; continue; }
    flushL(); para.push(line.trim());
  }
  flushP(); flushL();
  return out;
}

export const spinner = (text = 'Loading…') => `<div class="loading"><span class="spin"></span><span>${esc(text)}</span></div>`;
export const empty = (ic, title, text = '', action = '') => `<div class="empty">${icon(ic)}<h3>${esc(title)}</h3>${text ? `<p>${esc(text)}</p>` : ''}${action}</div>`;
export const fmtDate = (t, o = { month: 'short', day: 'numeric', year: 'numeric' }) => new Date(t).toLocaleDateString('en-US', o);
export const fmtTime = (t) => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
export function timeAgo(t) {
  const s = (Date.now() - t) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} hr ago`;
  if (s < 7 * 86400) { const d = Math.floor(s / 86400); return `${d} day${d > 1 ? 's' : ''} ago`; }
  return fmtDate(t);
}
export function debounce(fn, ms = 300) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
export const sleep = (ms) => new Promise(r => setTimeout(r, ms));

export function blobToBase64(blob) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(blob); });
}
export async function saveBlob(name, blob) {
  if (S.native?.saveFile) {
    try {
      const r = await S.native.saveFile({ name, mime: blob.type || 'application/octet-stream', data: await blobToBase64(blob) });
      toast(r?.path ? `Saved to ${r.path}` : 'Saved.');
      return r;
    } catch (e) { if (e?.message !== 'cancelled') toast(e?.message || 'The file could not be saved.', 'err'); return null; }
  }
  // On an iPhone the way to Files, a printer or a message is its share list. A download from the Home Screen icon goes nowhere.
  if (APPLE) {
    const file = new File([blob], name, { type: (blob.type || 'application/octet-stream').split(';')[0] });
    if (canShareFiles([file])) return (await shareFiles([file], { title: name, ready: 'Your file is ready.', label: 'Save' })) ? { path: '' } : null;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
export async function shareText({ title = '', text = '', url = '' }) {
  if (S.native?.share) { try { await S.native.share({ title, text, url }); return true; } catch { /* fall through */ } }
  if (navigator.share) {
    try { await navigator.share({ title, text, url: url || undefined }); return true; }
    catch (e) { if (e?.name === 'AbortError') return false; }
  }
  try { await navigator.clipboard.writeText([text, url].filter(Boolean).join('\n')); toast('Copied. You can paste it into a message or post.'); return true; }
  catch { toast('Sharing is not available on this device.', 'err'); return false; }
}
// Files (a PDF, a picture) to an email, a text message or another app.
export function canShareFiles(files) {
  if (S.native) return !!S.native.shareFile;
  try { return !!navigator.canShare?.({ files: files || [new File(['x'], 'x.pdf', { type: 'application/pdf' })] }); } catch { return false; }
}
export async function shareFiles(files, { title = '', text = '', ready = 'Your pages are ready.', label = 'Send' } = {}) {
  try {
    if (S.native?.shareFile) await S.native.shareFile({ title, text, files: await Promise.all(files.map(async (f) => ({ name: f.name, mime: f.type, data: await blobToBase64(f) }))) });
    else await navigator.share({ files, title, text: text || undefined });
    return true;
  } catch (e) {
    if (e?.name === 'AbortError') return false;
    // Some browsers forget the tap while the pages were being made: ask for one more.
    if (e?.name === 'NotAllowedError') { toast(ready, 'ok', 15000, { label, onClick: () => navigator.share({ files, title, text: text || undefined }).catch(() => {}) }); return true; }
    toast(e?.message || 'Sharing is not available on this device.', 'err');
    return false;
  }
}
export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast('Copied.'); } catch { toast('Copy is not available here.', 'err'); }
}
export function buzz(ms = 60) {
  if (!S.prefs.vibrate) return;
  if (S.native?.vibrate) S.native.vibrate({ pattern: [].concat(ms) }).catch(() => {});
  else navigator.vibrate?.(ms);
}
// Keep the screen on while someone follows along (Live Church, Story Theater). Returns a function that lets it turn off again.
const awake = new Set();
let lock = null;
async function setAwake() {
  const want = awake.size > 0;
  if (S.native?.keepAwake) { S.native.keepAwake({ on: want }).catch(() => {}); return; }
  if (!navigator.wakeLock) return;
  if (!want) { lock?.release().catch(() => {}); lock = null; return; }
  try { if (!lock || lock.released) lock = await navigator.wakeLock.request('screen'); if (!awake.size) setAwake(); } catch { /* battery saver, or the page is hidden */ }
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && awake.size && !S.native) setAwake(); });
export function keepScreenOn() {
  const key = {};
  awake.add(key); setAwake();
  return () => { if (awake.delete(key)) setAwake(); };
}
export function openExternal(url) {
  if (!/^https?:\/\//i.test(url)) return;
  if (S.native?.openUrl) S.native.openUrl({ url }).catch(() => window.open(url, '_blank', 'noopener'));
  else window.open(url, '_blank', 'noopener,noreferrer');
}
// Opens a new message in this person's own email program.
export function writeEmail({ to = '', subject = '', text = '' }) {
  const url = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
  if (S.native?.openUrl) S.native.openUrl({ url }).catch(() => toast('No email program was found on this device.', 'err')); else location.href = url;
}
export function tabs(el, names, onPick, active = 0) {
  el.innerHTML = names.map((n, i) => `<button type="button" role="tab" class="tab ${i === active ? 'on' : ''}" data-i="${i}">${esc(n)}</button>`).join('');
  el.setAttribute('role', 'tablist');
  const show = (b) => { if (b && el.scrollWidth > el.clientWidth) el.scrollTo({ left: b.offsetLeft - (el.clientWidth - b.offsetWidth) / 2, behavior: S.prefs.reduceMotion ? 'auto' : 'smooth' }); };
  requestAnimationFrame(() => show($('.tab.on', el)));
  el.onclick = (e) => {
    const b = e.target.closest('.tab'); if (!b) return;
    $$('.tab', el).forEach(x => x.classList.toggle('on', x === b));
    show(b);
    onPick(+b.dataset.i, b);
  };
}

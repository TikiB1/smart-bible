// Printing, PDF and email for anything the app makes: programs, worksheets, sermons, devotionals.
// Each document prints on its own, so the rest of the app never shows up on paper.
import { S, APPLE } from './state.js';
import { toast, modal, esc, icon, saveBlob, shareText, shareFiles, canShareFiles, writeEmail, openExternal, blobToBase64 } from './ui.js';

export const FONT_CSS = `
@font-face{font-family:'Great Vibes';src:url(fonts/great-vibes-latin-400-normal.woff2) format('woff2');font-weight:400}
@font-face{font-family:'Crimson Pro';src:url(fonts/crimson-pro-latin-400-normal.woff2) format('woff2');font-weight:400}
@font-face{font-family:'Crimson Pro';src:url(fonts/crimson-pro-latin-600-normal.woff2) format('woff2');font-weight:600}
@font-face{font-family:'Crimson Pro';src:url(fonts/crimson-pro-latin-400-italic.woff2) format('woff2');font-weight:400;font-style:italic}
@font-face{font-family:'Crimson Pro';src:url(fonts/crimson-pro-latin-600-italic.woff2) format('woff2');font-weight:600;font-style:italic}
@font-face{font-family:'Barlow Semi Condensed';src:url(fonts/barlow-semi-condensed-latin-400-normal.woff2) format('woff2');font-weight:400}
@font-face{font-family:'Barlow Semi Condensed';src:url(fonts/barlow-semi-condensed-latin-600-normal.woff2) format('woff2');font-weight:600}
@font-face{font-family:'Barlow Semi Condensed';src:url(fonts/barlow-semi-condensed-latin-700-normal.woff2) format('woff2');font-weight:700}`;

// Wrap simple content (markdown already turned into HTML) as a clean printable page.
export function simpleDoc(title, bodyHtml, { subtitle = '' } = {}) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${FONT_CSS}
@page{size:8.5in 11in;margin:.6in}
body{font:12.5pt/1.5 'Crimson Pro',Georgia,serif;color:#1d1230;margin:0}
header{text-align:center;border-bottom:2px solid #c9a227;padding-bottom:10px;margin-bottom:16px}
header h1{font:400 34pt/1.1 'Great Vibes',cursive;color:#4b1d7a;margin:0}
header p{font:600 10pt 'Barlow Semi Condensed',sans-serif;letter-spacing:1.5px;text-transform:uppercase;color:#7a5a12;margin:4px 0 0}
h2,h3,h4{font-family:'Barlow Semi Condensed',sans-serif;color:#4b1d7a;margin:1em 0 .3em}
blockquote{border-left:3px solid #c9a227;margin:.6em 0;padding:.2em 1em;font-style:italic}
footer{margin-top:24px;border-top:1px solid #ddd;padding-top:8px;text-align:center;font:10pt 'Barlow Semi Condensed',sans-serif;color:#666}
.v{margin:0 0 .3em}.vn{font:700 8pt 'Barlow Semi Condensed';color:#7a5a12;vertical-align:super;margin-right:3px}
table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:6px;text-align:left}
</style></head><body><header><h1>${esc(title)}</h1>${subtitle ? `<p>${esc(subtitle)}</p>` : ''}</header>${bodyHtml}
<footer>Dr. Brinson's Smart Bible</footer></body></html>`;
}

// Make sure our fonts are available inside a designed document.
export function withFonts(html) {
  html = String(html || '');
  if (!/<head[\s>]/i.test(html)) html = `<!DOCTYPE html><html><head></head><body>${html}</body></html>`;
  if (!/<meta[^>]+charset/i.test(html)) html = html.replace(/<head([^>]*)>/i, '<head$1><meta charset="utf-8">');
  if (/@font-face\s*\{[^}]*Great Vibes/i.test(html)) return html;
  return html.replace(/<head([^>]*)>/i, `<head$1><style>${FONT_CSS}</style>`);
}

// For files that leave the app (saved web pages, email attachments): put the fonts inside the file itself.
const fontCache = new Map();
function fontData(url) {
  if (!fontCache.has(url)) {
    fontCache.set(url, fetch(url).then(r => (r.ok ? r.blob() : null)).then(b => (b ? blobToBase64(b) : null))
      .then(b => (b ? `data:font/woff2;base64,${b}` : null)).catch(() => null));
  }
  return fontCache.get(url);
}
export async function embedFonts(html) {
  html = withFonts(html);
  const used = [...new Set([...html.matchAll(/url\((fonts\/[\w.-]+\.woff2)\)/g)].map(m => m[1]))];
  for (const u of used) {
    const data = await fontData(new URL(u, location.href).href);
    if (data) html = html.split(`url(${u})`).join(`url(${data})`);
  }
  return html;
}

// Designs can come from Claude or from an uploaded page, and saved events can be edited by hand: keep only what is safe.
export function cleanDesign(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script\s*>/gi, '').replace(/<script[^>]*>/gi, '')
    .replace(/<(iframe|object|embed|frame|frameset|applet|base|link|form|input|button|textarea|select)\b[^>]*>/gi, '')
    .replace(/<\/(iframe|object|embed|frame|frameset|applet|form|button|textarea|select)\s*>/gi, '')
    .replace(/<meta\b(?![^>]*charset)[^>]*>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject\s*>/gi, '')
    .replace(/\s(on[a-z]+)\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src|xlink:href|action|formaction)\s*=\s*("|')\s*(?!data:image\/|#|\{\{LOGO\}\})[^"']*\2/gi, '$1=$2#$2')
    .replace(/@import[^;]*;/gi, '')
    .replace(/url\((?!\s*['"]?\s*(?:data:(?:image|font)\/|#|\{\{LOGO\}\}))[^)]*\)/gi, 'none');
}

// A live, scaled preview of a printable document. The frame cannot run scripts.
export function mountPreview(el) {
  el.classList.add('doc-preview');
  const f = document.createElement('iframe');
  f.setAttribute('sandbox', 'allow-same-origin');
  f.setAttribute('title', 'Document preview');
  f.setAttribute('tabindex', '-1');
  el.append(f);
  const fit = () => {
    const d = f.contentDocument;
    if (!d?.body) return;
    const w = Math.max(400, ...[...d.querySelectorAll('.page, section, body > *')].slice(0, 40).map(p => p.offsetWidth)) + 44;
    const s = Math.min(1, (el.clientWidth || w) / w);
    f.style.width = `${w}px`;
    const h = d.documentElement.scrollHeight;
    f.style.height = `${h}px`;
    f.style.transform = `scale(${s})`;
    el.style.height = `${Math.ceil(h * s)}px`;
  };
  f.addEventListener('load', async () => { fit(); try { await f.contentDocument?.fonts?.ready; } catch { /* no font API */ } fit(); setTimeout(fit, 400); });
  const ro = new ResizeObserver(() => fit());
  ro.observe(el);
  return { show(html) { f.srcdoc = withFonts(html); }, destroy() { ro.disconnect(); f.remove(); }, frame: f };
}

function frameFor(html) {
  const f = document.createElement('iframe');
  f.setAttribute('aria-hidden', 'true');
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:8.5in;height:11in;border:0;opacity:0;pointer-events:none;z-index:-1';
  f.srcdoc = withFonts(html);
  document.body.append(f);
  return new Promise((resolve) => {
    f.onload = async () => {
      try { await f.contentDocument.fonts?.ready; } catch { /* no font API */ }
      await Promise.all([...f.contentDocument.images].map(img => img.complete ? null : new Promise(r => { img.onload = img.onerror = r; })));
      resolve(f);
    };
  });
}

export async function printDoc(html, { name = 'Smart Bible' } = {}) {
  html = withFonts(html);
  if (S.native?.print) {
    try { await S.native.print({ html: await embedFonts(html), name }); return; }
    catch (e) { toast(e?.message || 'Printing is not available on this device.', 'err'); return; }
  }
  // Safari on an iPhone would print the screen of the app, not the document. The finished pages go to the share list, which has "Print".
  if (APPLE) {
    const pdf = await making(html, 'pdf'), file = pdf && new File([pdf], fileName(name, 'pdf'), { type: 'application/pdf' });
    if (file && canShareFiles([file])) { toast('Choose “Print” in the list.', 'ok', 6000); await shareFiles([file], { title: name, label: 'Print' }); return; }
  }
  const f = await frameFor(html);
  try { f.contentWindow.focus(); f.contentWindow.print(); }
  finally { setTimeout(() => f.remove(), 60000); }
}

const fileName = (name, ext) => `${String(name).replace(/[^\w ()-]+/g, '').trim() || 'document'}.${ext}`;

export async function savePdf(html, { name = 'Smart Bible' } = {}) {
  html = withFonts(html);
  if (S.native?.savePdf) {                                             // the Windows program makes the PDF itself
    try { const r = await S.native.savePdf({ html: await embedFonts(html), name: fileName(name, 'pdf') }); if (r?.path) toast(`Saved ${r.path}`, 'ok', 5000); return r?.path || null; }
    catch (e) { if (e?.message !== 'cancelled') toast(e?.message || 'Could not save the PDF.', 'err'); return null; }
  }
  const file = await making(html, 'pdf');
  if (file) return saveBlob(fileName(name, 'pdf'), file);
  toast('In the print window, choose “Save as PDF” as the printer.', 'ok', 6000);
  await printDoc(html, { name });
  return null;
}

// The document as a PDF (or as pictures, one for each page), made on this device. Null when this browser cannot do it.
async function making(html, kind) {
  toast('Getting your pages ready…', 'ok', 2500);
  try {
    const { pdfOf, pictures } = await import('./paper.js');
    return kind === 'pdf' ? await pdfOf(html, { scale: 2.5 }) : (await pictures(html)).map((p) => p.blob);
  } catch (e) { console.warn(e); return null; }
}

// Hand the finished pages to an email, a text message or another app.
export async function sendDoc(html, { name = 'Smart Bible', title = name, text = '', as = 'pdf' } = {}) {
  const made = await making(html, as);
  if (!made) { toast('This device cannot make the file. Use Print and choose “Save as PDF” instead.', 'err', 6000); return false; }
  const files = as === 'pdf' ? [new File([made], fileName(name, 'pdf'), { type: 'application/pdf' })] : made.map((b, i) => new File([b], fileName(made.length > 1 ? `${name} ${i + 1}` : name, 'jpg'), { type: 'image/jpeg' }));
  if (canShareFiles(files)) return shareFiles(files, { title, text });
  for (const f of files) await saveBlob(f.name, f);
  return false;
}

export async function saveHtml(html, { name = 'Smart Bible' } = {}) {
  await saveBlob(fileName(name, 'html'), new Blob([await embedFonts(html)], { type: 'text/html;charset=utf-8' }));
}

// Email goes out from this person's own email program, with the printable pages attached where the device can do that.
export async function emailDoc({ subject, text = '', html = '', filename = 'handout' }) {
  const attach = !!html && canShareFiles();
  const m = modal({
    title: 'Email',
    body: `<label class="field"><span>Subject</span><input type="text" name="subject" maxlength="200" value="${esc(subject)}"></label>
      <label class="field"><span>Message</span><textarea name="msg" rows="6">${esc(text.slice(0, 1800))}</textarea></label>
      ${html ? `<p class="dim">${attach ? 'With the PDF: your device asks which app to use. Pick your email app, then choose who gets it.' : 'To send the printable pages too, tap “Save the PDF first” and add that file to the message.'}</p>` : ''}`,
    actions: [
      { label: attach ? 'Without the PDF' : 'Open my email', kind: attach ? '' : 'gold', onClick: (b) => { writeEmail({ subject: b.querySelector('[name=subject]').value, text: b.querySelector('[name=msg]').value }); } },
      ...(html ? [attach
        ? { label: 'Send with the PDF', html: `${icon('mail')} Send with the PDF`, kind: 'gold', onClick: (b) => { sendDoc(html, { name: filename, title: b.querySelector('[name=subject]').value, text: b.querySelector('[name=msg]').value }); } }
        : { label: 'Save the PDF first', close: false, onClick: () => { savePdf(html, { name: filename }); } }] : []),
    ],
  });
  return m;
}

// One menu for every export, used by sermons, lessons, devotionals and the Event Studio.
export function exportMenu({ title, html, text, name = title }) {
  const files = canShareFiles();
  const item = (x, ic, t, s) => `<button type="button" class="item" data-x="${x}"><span class="avatar">${icon(ic)}</span><span class="grow"><span class="t">${t}</span><div class="s">${s}</div></span></button>`;
  const m = modal({
    title: 'Print, save or send',
    body: `<div class="list">${item('print', 'print', 'Print', 'Copies to hand out')}${item('pdf', 'download', 'Save as PDF', 'For your files or a print shop')}${item('email', 'mail', 'Email', files ? 'With the PDF attached' : 'From your own email')}
      ${files ? item('picture', 'image', 'Send as a picture', 'For text messages, group chats and Facebook') : item('picture', 'image', 'Save as a picture', 'For text messages, group chats and Facebook')}${item('share', 'share', 'Send the words only', 'Text message or another app')}${item('html', 'globe', 'Save as a web page', 'Opens in any browser and keeps the design')}</div>`,
  });
  m.body.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-x]');
    if (!b) return;
    m.close();
    const x = b.dataset.x;
    if (x === 'print') printDoc(html, { name });
    else if (x === 'pdf') savePdf(html, { name });
    else if (x === 'email') emailDoc({ subject: title, text, html, filename: name });
    else if (x === 'picture') sendDoc(html, { name, title, text: '', as: 'picture' });
    else if (x === 'html') saveHtml(html, { name });
    else if (x === 'share') shareText({ title, text });
  });
}

export { openExternal };

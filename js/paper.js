// Turns a printable document into pictures, one for each page, and pictures into a PDF file, right on this device.
// Used to send a flyer by text message, or a program as an email attachment, without a print window or a server.
import { embedFonts } from './print.js';

const SAFARI = /AppleWebKit/.test(navigator.userAgent) && !/Chrom|Android|Edg/.test(navigator.userAgent);

const IN = 96;                                                       // CSS pixels in an inch
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Paper size and margin as the document itself asks for them.
function paperOf(html) {
  const rule = html.match(/@page\s*\{([^}]*)\}/)?.[1] || '';
  const size = rule.match(/size:\s*([\d.]+)in\s+([\d.]+)in/), margin = rule.match(/margin:\s*([\d.]+)in/);
  return { w: size ? +size[1] : 8.5, h: size ? +size[2] : 11, m: margin ? +margin[1] : 0 };
}

async function open(html, width) {
  const f = document.createElement('iframe');
  f.setAttribute('aria-hidden', 'true'); f.setAttribute('sandbox', 'allow-same-origin');
  f.style.cssText = `position:fixed;left:0;top:0;width:${width}px;height:1200px;border:0;opacity:0;pointer-events:none;z-index:-1`;
  f.srcdoc = html;
  document.body.append(f);
  await new Promise((r) => { f.onload = r; });
  try { await f.contentDocument.fonts?.ready; } catch { /* no font list here */ }
  await wait(60);
  return f;
}

// Where to end each page of a running document: between lines and items, never right under a heading.
function breaks(doc, room) {
  const top0 = doc.body.getBoundingClientRect().top, end = Math.ceil(doc.body.scrollHeight);
  const bits = [...doc.body.querySelectorAll('header,h1,h2,h3,h4,p,li,blockquote,tr,footer,img,svg,hr,div')]
    .filter((x) => !x.querySelector('h1,h2,h3,h4,p,li,blockquote,tr,div,hr')).map((x) => { const r = x.getBoundingClientRect(); return { a: r.top - top0, b: r.bottom - top0, head: /^H\d$/.test(x.tagName) }; }).filter((x) => x.b > x.a).sort((x, y) => x.a - y.a);
  const at = [0];
  while (end - at[at.length - 1] > room + 1) {
    const from = at[at.length - 1], limit = from + room;
    const cut = bits.find((x) => x.a < limit && x.b > limit && x.a > from + room * 0.3);
    let y = cut ? cut.a : limit;
    const above = bits.filter((x) => x.b <= y + 1 && x.a > from + room * 0.3).pop();
    if (above?.head) y = above.a;
    at.push(Math.floor(y));
  }
  return [...at, end];
}

// Resolves with [{ blob, w, h }] (inches), one JPEG picture for each page.
export async function pictures(html, { scale = 2.2, onPage } = {}) {
  html = await embedFonts(html);
  const { w, h, m } = paperOf(html), W = Math.round(w * IN), H = Math.round(h * IN), M = Math.round(m * IN);
  const f = await open(html, W - 2 * M), doc = f.contentDocument, out = [];
  try {
    const css = [...doc.querySelectorAll('style')].map((s) => s.textContent).join('\n').replace(/@page\s*\{[^}]*\}/g, '');
    const extra = 'body{margin:0!important;padding:0!important;background:none!important}.page{margin:0!important;box-shadow:none!important}.ph{background:none!important;color:inherit!important;padding:0!important}';
    const style = `<style>${`${css}\n${extra}`.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</style>`;
    const xml = (n) => new XMLSerializer().serializeToString(n);
    const sheets = [...doc.querySelectorAll('.page')], views = [];
    if (sheets.length) for (const s of sheets) views.push(`<foreignObject width="${W}" height="${H}"><body xmlns="http://www.w3.org/1999/xhtml">${xml(s)}</body></foreignObject>`);
    else {
      const cuts = breaks(doc, H - 2 * M), body = xml(doc.body), long = cuts[cuts.length - 1] + 40;
      for (let i = 0; i + 1 < cuts.length; i++) views.push(`<svg x="${M}" y="${M}" width="${W - 2 * M}" height="${cuts[i + 1] - cuts[i]}" overflow="hidden"><foreignObject y="${-cuts[i]}" width="${W - 2 * M}" height="${long}">${body}</foreignObject></svg>`);
    }
    for (let i = 0; i < views.length; i++) {
      onPage?.(i + 1, views.length);
      const img = new Image();
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${style}${views[i]}</svg>`)}`;
      await new Promise((r, no) => { img.onload = r; img.onerror = () => no(new Error('This page could not be turned into a picture.')); });
      await wait(120);                                                // lets the fonts inside the picture settle
      const c = document.createElement('canvas'); c.width = Math.round(W * scale); c.height = Math.round(H * scale);
      const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
      if (SAFARI) { g.drawImage(img, 0, 0, c.width, c.height); await wait(500); g.fillRect(0, 0, c.width, c.height); }      // it opens the letters and pictures inside only when it draws them
      g.drawImage(img, 0, 0, c.width, c.height);
      const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.9));
      if (!blob) throw new Error('This page could not be turned into a picture.');
      out.push({ blob, w, h, px: c.width, py: c.height });
      c.width = c.height = 0;
    }
  } finally { f.remove(); }
  return out;
}

// A PDF with one picture on each page.
export async function pdfFrom(pages) {
  const enc = new TextEncoder(), parts = [], at = [];
  let size = 0;
  const put = (x) => { const u = typeof x === 'string' ? enc.encode(x) : x; parts.push(u); size += u.length; };
  const obj = (n, head, data) => { at[n] = size; put(`${n} 0 obj\n${head}\n`); if (data) { put('stream\n'); put(data); put('\nendstream\n'); } put('endobj\n'); };
  put(new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52, 10, 37, 226, 227, 207, 211, 10]));        // %PDF-1.4 and four high bytes
  const kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Count ${pages.length} /Kids [${kids}] >>`);
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i], n = 3 + i * 3, w = +(p.w * 72).toFixed(2), h = +(p.h * 72).toFixed(2);
    const jpg = new Uint8Array(await p.blob.arrayBuffer()), draw = enc.encode(`q ${w} 0 0 ${h} 0 0 cm /P Do Q`);
    obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /P ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`);
    obj(n + 1, `<< /Length ${draw.length} >>`, draw);
    obj(n + 2, `<< /Type /XObject /Subtype /Image /Width ${p.px} /Height ${p.py} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>`, jpg);
  }
  const start = size, count = 3 + pages.length * 3;
  put(`xref\n0 ${count}\n0000000000 65535 f \n${Array.from({ length: count - 1 }, (_, i) => `${String(at[i + 1]).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
export const pdfOf = async (html, opts) => pdfFrom(await pictures(html, opts));

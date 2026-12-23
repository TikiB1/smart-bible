// Shared pieces for the study helper: show an answer in a box, say where it came from, and make its Bible references open.
import { ai } from './api.js';
import { md, esc, spinner, icon } from './ui.js';
import { ALL_BOOKS } from './books.js';
import { parseRef, refHash } from './refparser.js';

export const AGES = ['Preschool (3-5)', 'Early Elementary (6-8)', 'Upper Elementary (9-11)', 'Middle School (11-14)', 'High School (14-18)', 'Young Adults (18-25)'];
export const ageOptions = (sel = AGES[2]) => AGES.map(a => `<option ${a === sel ? 'selected' : ''}>${esc(a)}</option>`).join('');

const NAMES = [...new Set([...ALL_BOOKS.map(b => b.name), 'Psalm', 'Psalms', 'Song of Songs'])].sort((a, b) => b.length - a.length).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s'));
const REF = new RegExp(`\\b(?:${NAMES.join('|')})\\s\\d{1,3}(?::\\d{1,3}(?:\\s?[-–]\\s?\\d{1,3}(?::\\d{1,3})?)?)?(?![\\d:])`, 'g');

// "John 3:16" inside an answer becomes a link that opens the passage.
export function linkRefs(el) {
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest('a, button, code, textarea') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  const nodes = [];
  while (walk.nextNode()) nodes.push(walk.currentNode);
  for (const n of nodes) {
    const text = n.nodeValue, bits = [];
    let at = 0, m;
    REF.lastIndex = 0;
    while ((m = REF.exec(text))) {
      const r = parseRef(m[0]);
      if (!r?.book) continue;
      const a = document.createElement('a');
      a.className = 'ref'; a.href = refHash(r); a.textContent = m[0];
      bits.push(text.slice(at, m.index), a);
      at = m.index + m[0].length;
    }
    if (bits.length) n.replaceWith(...bits, text.slice(at));
  }
}

export const noteHTML = (note) => (note ? `<p class="dim ai-note">${icon('book')} ${esc(note)}</p>` : '');

// Puts a text answer into `el` as formatted text. Structured answers (json/html) are returned for the caller to draw.
export async function aiInto(el, task, body, { signal, busyText = 'Studying…' } = {}) {
  el.innerHTML = spinner(busyText);
  try {
    const r = await ai(task, body, {
      signal,
      onText: (all) => { el.innerHTML = `<div class="md typing">${md(all)}</div>`; },
      onProgress: (n) => { el.innerHTML = spinner(`${busyText} ${n > 1000 ? `(${(n / 1000).toFixed(1)}k)` : ''}`); },
    });
    if (r.text) {
      el.innerHTML = `<div class="md">${md(r.text)}</div>${r.truncated ? '<p class="dim">The answer was cut short.</p>' : ''}${noteHTML(r.note)}`;
      linkRefs(el);
    } else el.innerHTML = '';
    return r;
  } catch (e) {
    if (e.message === 'Cancelled') { el.innerHTML = ''; return null; }
    el.innerHTML = `<div class="notice err">${esc(e.message)}</div>`;
    return null;
  }
}

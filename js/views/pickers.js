// A small passage chooser (book, chapter, verses) shared by AI Study, Visual Bible and Audio Bible.
import { S, local } from '../state.js';
import { $, esc } from '../ui.js';
import { BOOKS, BOOK_BY_ID } from '../books.js';
import { getChapter } from '../bibledata.js';
import { refLabel } from './bible.js';

export function passagePicker(el, { book, ch, verses = '', withVerses = true, onChange } = {}) {
  const last = local.get('lastBible', null);
  const m = last?.hash?.match(/#\/bible\/(\w+)\/(\d+)/);
  book = book || m?.[1] || 'JHN';
  ch = ch || +(m?.[2] || 1);
  el.innerHTML = `<div class="row">
    <select class="pp-book" style="width:auto;flex:1 1 160px" aria-label="Book">${BOOKS.map(b => `<option value="${b.id}" ${b.id === book ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select>
    <select class="pp-ch" style="width:auto" aria-label="Chapter"></select>
    ${withVerses ? `<input class="pp-v" type="text" inputmode="numeric" placeholder="Verses (optional), e.g. 16-18" value="${esc(verses)}" style="width:auto;flex:1 1 150px" aria-label="Verses">` : ''}
  </div>`;
  const bSel = $('.pp-book', el), cSel = $('.pp-ch', el), vIn = $('.pp-v', el);
  const fillCh = (keep) => {
    const n = BOOK_BY_ID[bSel.value].ch;
    cSel.innerHTML = Array.from({ length: n }, (_, i) => `<option value="${i + 1}">${i + 1}</option>`).join('');
    cSel.value = String(Math.min(keep || 1, n));
  };
  fillCh(ch);
  bSel.onchange = () => { fillCh(1); onChange?.(get()); };
  cSel.onchange = () => onChange?.(get());
  vIn?.addEventListener('change', () => onChange?.(get()));
  function get() {
    const [a, b] = String(vIn?.value || '').split(/[-–]/).map(x => parseInt(x, 10) || 0);
    return { book: bSel.value, ch: +cSel.value, a, b: b || a };
  }
  return { get, set(p) { bSel.value = p.book; fillCh(p.ch); if (vIn) vIn.value = p.a ? `${p.a}${p.b && p.b !== p.a ? '-' + p.b : ''}` : ''; } };
}

// The words of a passage, with its label, ready to send to the AI.
export async function passageText({ book, ch, a = 0, b = 0 }, tr = 'kjv') {
  const c = await getChapter({ tr, book, ch, order: S.prefs.order });
  const v = a ? c.v.filter(([n]) => n >= a && n <= (b || a)) : c.v;
  return { ref: refLabel(book, ch, a, b), text: v.map(([n, t]) => `${n} ${t}`).join('\n').slice(0, 13000), verses: v, tr: tr.toUpperCase() };
}

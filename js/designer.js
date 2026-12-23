// The built-in designer of Event Studio. It turns the event's details into a finished, print-ready document in many
// looks: it reads the style that was typed (colours, "sunrise", "stained glass", "modern" ...), takes colours from an
// uploaded picture and the order of service from an uploaded text, and it can change a design when asked.
import { esc } from './ui.js';
import { mix, textOn, TEMPLATE_VERSES as V } from './templates.js';

const SIZE = { letter: [8.5, 11], 'letter-landscape': [11, 8.5], 'half-letter': [5.5, 8.5], card: [5, 7], poster: [11, 17], 'table-tent': [8.5, 11] };
const COLORS = { 'rose gold': '#b76e79', 'royal blue': '#1d3fae', 'sky blue': '#4d9fd6', purple: '#4b1d7a', violet: '#5a2a92', lavender: '#8f79bf', lilac: '#a98bc9', plum: '#5a2150', gold: '#c9a227', golden: '#c9a227', black: '#17131c', charcoal: '#33333b', white: '#ffffff', cream: '#fbf5e6', ivory: '#fbf7ec', navy: '#14264f', blue: '#1f4e9c', teal: '#12717a', turquoise: '#17858c', green: '#1f6b43', emerald: '#0f7a52', sage: '#6f8f6e', olive: '#66702c', red: '#a31c2e', burgundy: '#6d1532', maroon: '#6d1532', wine: '#6d1532', crimson: '#a31c2e', pink: '#c85a86', rose: '#c2557a', peach: '#e79a74', orange: '#d9722a', coral: '#dd6a52', yellow: '#dfb326', silver: '#8f98a3', gray: '#5b6270', grey: '#5b6270', brown: '#6b4426', tan: '#b8946a', bronze: '#a9713a', copper: '#b4653a' };
const METAL = new Set(['gold', 'golden', 'silver', 'bronze', 'copper', 'rose gold', 'yellow', 'tan', 'peach']), PAPERS = new Set(['white', 'cream', 'ivory']);
const LOOKS = [
  { id: 'glass', match: /stained|glass|mosaic/i, p: '#2b2a7a', a: '#e0a526' },
  { id: 'kente', match: /kente|african|africa\b|heritage|black history|juneteenth/i, p: '#1d5b36', a: '#e0a21b' },
  { id: 'winter', match: /christmas|winter|snow|advent|holiday|new year/i, p: '#12305a', a: '#d9b65a' },
  { id: 'cross', match: /easter|resurrection|good friday|\bcross\b|calvary/i, p: '#5a2a7a', a: '#efb54a' },
  { id: 'floral', match: /flor|flower|watercolou?r|garden|spring|mother|women|butterfl|rose garden/i, p: '#7a3e6d', a: '#c58a3a' },
  { id: 'sunrise', match: /sunrise|sunset|warm|morning|dawn|autumn|harvest|summer/i, p: '#8c2f4b', a: '#f0a63a' },
  { id: 'gold', match: /black|elegant|luxur|formal|deco|gala|banquet/i, p: '#17131c', a: '#cda434', dark: true },
  { id: 'modern', match: /modern|clean|minimal|bold|youth|simple|fresh|contemporary/i, p: null, a: null, sans: true },
  { id: 'classic', match: /classic|traditional|bulletin|vintage|old.?fashioned|engrav/i, p: null, a: null },
  { id: 'rays', match: /ray|light|royal|glor|heaven/i, p: null, a: null },
];
const f1 = (n) => +n.toFixed(2);
const rnd = (seed) => { let s = (seed * 9301 + 49297) >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); };
const fill = (s) => esc(s ?? '').replace(/\[[^\]\n]{1,80}\]/g, (m) => `<span class="ph">${m}</span>`);
const or = (v, label) => (String(v ?? '').trim() ? fill(v) : `<span class="ph">[${label}]</span>`);
// The biggest size at which words fit a width, both in hundredths of the paper's width. A title may take two lines.
const wide = (t, sans) => [...t].reduce((n, c) => n + (/[A-Z]/.test(c) ? (sans ? .54 : .8) : /[a-z0-9]/.test(c) ? (sans ? .45 : .36) : .24), 0);
function sizeFor(text, max, width, { sans = false, lines = 1, min = 2.4 } = {}) {
  const t = String(text || '').trim() || 'x', all = wide(t, sans), word = Math.max(...t.split(/\s+/).map((w) => wide(w, sans)));
  return f1(Math.max(min, Math.min(max, Math.max(width / all, lines > 1 && /\s/.test(t) ? lines * width * .86 / all : 0), width / word)));
}

// ---------- pictures (drawn, so they print sharp at any size) ----------
const svg = (H, body, defs = '') => `<svg class="art" viewBox="0 0 100 ${f1(H)}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>${defs}</defs>${body}</svg>`;
const grad = (id, stops, dir = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${id}" ${dir}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`;
const glow = (id, c, a = 1, edge = 0) => `<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${a}"/><stop offset="1" stop-color="${c}" stop-opacity="${edge}"/></radialGradient>`;
const rays = (x, y, r, n, c, a, w = .5) => `<g fill="${c}" fill-opacity="${a}">${Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, s = Math.PI / n * w, q = i % 2 ? r * .86 : r; return `<path d="M${x} ${y}L${f1(x + q * Math.cos(t - s))} ${f1(y + q * Math.sin(t - s))}L${f1(x + q * Math.cos(t + s))} ${f1(y + q * Math.sin(t + s))}Z"/>`; }).join('')}</g>`;
const hills = (H, base, layers, c1, c2, r) => layers.map((h, i) => { const y = base + h, a = r() * 7 - 3.5, b = r() * 7 - 3.5; return `<path d="M0 ${f1(y + a)}C22 ${f1(y - 7 + b)} 38 ${f1(y + 6 - a)} 56 ${f1(y - 2)}S86 ${f1(y - 6 + a)} 100 ${f1(y + b)}V${H}H0Z" fill="${mix(c1, c2, layers.length > 1 ? i / (layers.length - 1) : 1)}"/>`; }).join('');
const cross = (x, y, h, c) => `<path d="M${f1(x - h * .055)} ${f1(y - h)}h${f1(h * .11)}v${f1(h * .27)}h${f1(h * .24)}v${f1(h * .11)}h${f1(-h * .24)}V${f1(y)}h${f1(-h * .11)}V${f1(y - h * .62)}h${f1(-h * .24)}v${f1(-h * .11)}h${f1(h * .24)}Z" fill="${c}"/>`;
const flower = (x, y, r, c, core, turn, n = 6) => `<g transform="translate(${f1(x)} ${f1(y)}) rotate(${turn})">${[1.18, .84].map((k, j) => Array.from({ length: n }, (_, i) => `<ellipse cx="0" cy="${f1(-r * .56 * k)}" rx="${f1(r * .34 * k)}" ry="${f1(r * .56 * k)}" fill="${j ? mix(c, '#ffffff', .22) : c}" fill-opacity="${j ? .62 : .42}" transform="rotate(${f1((360 / n) * i + j * 30)})"/>`).join('')).join('')}<circle r="${f1(r * .2)}" fill="${core}"/><circle r="${f1(r * .1)}" fill="${mix(core, '#000000', .35)}" fill-opacity=".5"/></g>`;
const leaf = (x, y, l, turn, c) => `<path transform="translate(${f1(x)} ${f1(y)}) rotate(${turn})" d="M0 0C${f1(l * .28)} ${f1(-l * .3)} ${f1(l * .72)} ${f1(-l * .3)} ${l} 0C${f1(l * .72)} ${f1(l * .16)} ${f1(l * .28)} ${f1(l * .16)} 0 0Z" fill="${c}" fill-opacity=".55"/>`;

// Each picture is 100 wide and H high. `high` keeps what matters in the upper half, because words go below it.
const ART = {
  rays({ p, a, high }, H, r) {
    const y = f1(H * (high ? .3 : .36));
    return svg(H, `<rect width="100" height="${H}" fill="url(#g0)"/>${rays(50, y, 120, 44, a, .17)}<circle cx="50" cy="${y}" r="46" fill="url(#g1)"/>${Array.from({ length: 26 }, () => `<circle cx="${f1(r() * 100)}" cy="${f1(r() * H)}" r="${f1(.12 + r() * .34)}" fill="${mix(a, '#ffffff', .5)}" fill-opacity="${f1(.25 + r() * .5)}"/>`).join('')}`,
      grad('g0', [[0, mix(p, '#000000', .3)], [.45, p], [1, mix(p, '#000000', .45)]]) + glow('g1', mix(a, '#ffffff', .45), .62));
  },
  gold({ p, a }, H) {
    return svg(H, `<rect width="100" height="${H}" fill="url(#g0)"/><g fill="none" stroke="${a}" stroke-opacity=".34" stroke-width=".22">${Array.from({ length: 33 }, (_, i) => { const t = Math.PI * (i / 32); return `<path d="M50 ${H}L${f1(50 + 160 * Math.cos(t))} ${f1(H - 160 * Math.sin(t))}"/>`; }).join('')}${Array.from({ length: 9 }, (_, i) => `<circle cx="50" cy="${H}" r="${12 + i * 13}" stroke-width="${i % 3 ? .2 : .55}"/>`).join('')}${Array.from({ length: 9 }, (_, i) => `<circle cx="50" cy="0" r="${8 + i * 9}" stroke-opacity=".16"/>`).join('')}</g>`,
      grad('g0', [[0, mix(p, '#000000', .35)], [.5, mix(p, '#ffffff', .07)], [1, mix(p, '#000000', .45)]]));
  },
  sunrise({ p, a, high }, H, r) {
    const y = H * (high ? .4 : .56);
    return svg(H, `<rect width="100" height="${H}" fill="url(#g0)"/>${rays(50, f1(y), 110, 34, mix(a, '#ffffff', .5), .2)}<circle cx="50" cy="${f1(y)}" r="44" fill="url(#g1)"/><circle cx="50" cy="${f1(y)}" r="${f1(Math.min(12.5, H * .16))}" fill="${mix(a, '#ffffff', .62)}"/>${hills(H, y + 2, [2, H * .1, H * .2, H * .31], mix(p, a, .42), mix(p, '#000000', .42), r)}`,
      grad('g0', [[0, mix(p, '#1a1040', .4)], [.3, p], [high ? .42 : .56, mix(p, a, .7)], [.7, mix(a, '#ffffff', .35)], [1, a]]) + glow('g1', mix(a, '#ffffff', .55), .85));
  },
  cross(c, H, r) {
    const y = H * (c.high ? .5 : .66), big = Math.min(H * .34, 46), small = big * .62, far = Math.max(17, small * .72);
    return ART.sunrise(c, H, r).replace('</svg>', `${cross(50 - far, y + H * .01, small, mix(c.p, '#000000', .45))}${cross(50 + far, y + H * .02, small, mix(c.p, '#000000', .45))}${cross(50, y, big, mix(c.p, '#000000', .55))}</svg>`);
  },
  winter({ p, a }, H, r) {
    const pine = (x, y, h, c) => `<path d="M${f1(x)} ${f1(y - h)}l${f1(h * .2)} ${f1(h * .36)}h${f1(-h * .08)}l${f1(h * .17)} ${f1(h * .3)}h${f1(-h * .09)}l${f1(h * .17)} ${f1(h * .34)}h${f1(-h * .74)}l${f1(h * .17)} ${f1(-h * .34)}h${f1(-h * .09)}l${f1(h * .17)} ${f1(-h * .3)}h${f1(-h * .08)}Z" fill="${c}"/>`, s = Math.min(1, H / 60);
    return svg(H, `<rect width="100" height="${H}" fill="url(#g0)"/>${Array.from({ length: 90 }, () => `<circle cx="${f1(r() * 100)}" cy="${f1(r() * H)}" r="${f1(.12 + r() * .42)}" fill="#ffffff" fill-opacity="${f1(.3 + r() * .6)}"/>`).join('')}<circle cx="50" cy="${f1(H * .24)}" r="24" fill="url(#g1)"/><g transform="translate(50 ${f1(H * .24)}) scale(${f1(s)})"><path d="M0-17l1.1 15.4 11 1.6-11 1.6L0 34l-1.1-32.4-11-1.6 11-1.6Z" fill="${mix(a, '#ffffff', .6)}"/></g>${hills(H, H * .8, [0, H * .09], '#dfe9f5', '#ffffff', r)}${[8, 17, 27, 76, 86, 95].map((x, i) => pine(x, H * (.84 + (i % 3) * .035), (15 + (i % 3) * 5) * s, mix(p, '#0b2a1c', .55))).join('')}`,
      grad('g0', [[0, mix(p, '#000000', .45)], [.6, p], [1, mix(p, '#ffffff', .45)]]) + glow('g1', mix(a, '#ffffff', .6), .7));
  },
  floral({ p, a, paper }, H, r) {
    const tone = [p, mix(p, '#e58aa5', .55), mix(a, '#f0b58c', .5), mix(p, '#8a7bd0', .5)], green = '#6f8f6e', z = Math.min(1, H / 80);
    const bunch = (cx, cy, sx, sy) => { let s = ''; for (let i = 0; i < 11; i++) s += leaf(cx + sx * r() * 26 * z, cy + sy * r() * 26 * z, (7 + r() * 9) * z, f1(r() * 360), i % 2 ? green : mix(green, '#ffffff', .25)); for (let i = 0; i < 8; i++) s += flower(cx + sx * r() * 23 * z, cy + sy * r() * 24 * z, (4.4 + r() * 6) * z, tone[i % 4], mix(a, '#ffffff', .2), f1(r() * 60), 5 + (i % 3)); return s; };
    return svg(H, `<rect width="100" height="${H}" fill="${paper === '#ffffff' ? '#fffdfb' : paper}"/>${[[14, .1], [88, .16], [10, .88], [90, .9], [50, .5]].map(([x, y], i) => `<circle cx="${x}" cy="${f1(H * y)}" r="${34 + i * 3}" fill="url(#w${i % 3})"/>`).join('')}${bunch(0, 0, 1, 1)}${bunch(100, 0, -1, 1)}${bunch(0, H, 1, -1)}${bunch(100, H, -1, -1)}`,
      glow('w0', mix(p, '#ffffff', .45), .34) + glow('w1', mix(a, '#ffffff', .4), .3) + glow('w2', '#cfe0cd', .5));
  },
  modern({ p, a, high }, H, r) {
    const k = high ? Math.floor(r() * 2) * 2 : Math.floor(r() * 3), low = f1(H * .62);
    return svg(H, `<rect width="100" height="${H}" fill="${p}"/>${k === 0 ? `<circle cx="86" cy="${f1(H * .12)}" r="38" fill="${mix(p, '#ffffff', .14)}"/><circle cx="8" cy="${f1(H * .9)}" r="30" fill="${a}"/><circle cx="24" cy="${f1(H * .98)}" r="22" fill="${mix(p, '#000000', .28)}"/>`
      : k === 1 ? `<path d="M0 ${low}L100 ${f1(H * .36)}V${H}H0Z" fill="${mix(p, '#000000', .24)}"/><path d="M0 ${f1(H * .78)}L100 ${f1(H * .5)}v${f1(H * .06)}L0 ${f1(H * .86)}Z" fill="${a}"/>`
        : `<g fill="${mix(p, '#ffffff', .12)}">${Array.from({ length: 7 }, (_, i) => `<rect x="${i * 15 - 2}" y="${f1(H * (.1 + ((i * 37) % 50) / 100))}" width="9" height="${H}" rx="4.5"/>`).join('')}</g>${high ? '' : `<rect x="58" y="${f1(H * .3)}" width="9" height="${H}" rx="4.5" fill="${a}"/>`}`}${cross(82, f1(Math.min(H * .34, 40)), Math.min(H * .24, 30), mix(a, '#ffffff', .12))}`);
  },
  glass({ p, a }, H, r) {
    const nx = 9, ny = Math.max(3, Math.round(nx * H / 100)), pts = Array.from({ length: ny + 1 }, (_, j) => Array.from({ length: nx + 1 }, (_x, i) => [f1((i + (i % nx ? r() * .6 - .3 : 0)) * 100 / nx), f1((j + (j % ny ? r() * .6 - .3 : 0)) * H / ny)]));
    const pal = [p, mix(p, '#ffffff', .22), a, mix(a, '#ffffff', .35), '#a3213a', '#1f7a6b', mix(p, '#000000', .25), '#2f63b4'], mid = nx / 2 - .5, arm = Math.round(ny * .3); let s = '';
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const [A, B, C, D] = [pts[j][i], pts[j][i + 1], pts[j + 1][i + 1], pts[j + 1][i]], on = ny > 5 && ((Math.abs(i - mid) < 1 && j > 0 && j < ny - 1) || (Math.abs(j - arm) < 1 && Math.abs(i - mid) < 3));
      for (const t of [[A, B, C], [A, C, D]]) s += `<path d="M${t.map((q) => q.join(' ')).join('L')}Z" fill="${on ? mix('#fff1c2', a, r() * .4) : pal[Math.floor(r() * pal.length)]}"/>`;
    }
    return svg(H, `<g stroke="#1a1420" stroke-width=".7" stroke-linejoin="round">${s}</g><rect width="100" height="${H}" fill="url(#g1)"/>`, '<radialGradient id="g1" cx=".5" cy=".34" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".32"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></radialGradient>');
  },
  kente({ p, a }, H) {
    const pal = [p, a, '#a3202c', '#17131c', mix(a, '#ffffff', .3)], w = 100 / 6; let s = '';
    for (let i = 0; i < 6; i++) for (let y = 0, k = i % 2; y < H; y += 9, k++) {
      const x = i * w, c = pal[(k + i) % 5], d = pal[(k + i + 2) % 5], e = pal[(k + i + 1) % 5];
      s += k % 2 ? `<rect x="${f1(x)}" y="${y}" width="${f1(w)}" height="9" fill="${c}"/>${[0, 1, 2, 3].map((q) => `<rect x="${f1(x + q * w / 4)}" y="${y}" width="${f1(w / 8)}" height="9" fill="${d}"/>`).join('')}`
        : `<rect x="${f1(x)}" y="${y}" width="${f1(w)}" height="9" fill="${c}"/><rect x="${f1(x)}" y="${y + 1.2}" width="${f1(w)}" height="1.5" fill="${d}"/><rect x="${f1(x)}" y="${y + 6.3}" width="${f1(w)}" height="1.5" fill="${d}"/><path d="M${f1(x + w / 2)} ${y + 2.9}l2.6 1.6-2.6 1.6-2.6-1.6Z" fill="${e}"/>`;
    }
    return svg(H, `${s}<g stroke="#000" stroke-opacity=".22" stroke-width=".3">${Array.from({ length: 7 }, (_, i) => `<path d="M${f1(i * w)} 0V${H}"/>`).join('')}</g><rect width="100" height="${H}" fill="#000" fill-opacity=".08"/>`);
  },
  classic({ a, paper, line, bg }, H) {
    if (bg) return svg(H, `<rect width="100" height="${H}" fill="${paper}"/>${rays(50, f1(H / 2), 66 + H / 2, 48, a, .16)}`);
    const z = Math.min(1, H * .93 / 74), y = f1(H * .97);
    return svg(H, `<rect width="100" height="${H}" fill="${paper}"/>${rays(50, f1(y - 38 * z), 66, 40, a, .1)}<path d="M2 ${y}h96" stroke="${line}" stroke-width=".4"/><g transform="translate(${f1(50 - 50 * z)} ${f1(y - 74 * z)}) scale(${f1(z)})" fill="none" stroke="${line}" stroke-width=".55" stroke-linejoin="round" stroke-linecap="round"><path d="M50 8v9M46.6 11h6.8M50 17l-7 17h14ZM43 34h14v13H43ZM50 37.5a3 3 0 0 1 3 3V47h-6v-6.5a3 3 0 0 1 3-3ZM50 42L22 58v16h56V58ZM46 74V64a4 4 0 0 1 8 0v10M50 60v14M27 74v-9a2.4 2.4 0 0 1 4.8 0v9M36 74V62.6a2.4 2.4 0 0 1 4.8 0V74M59.2 74V62.6a2.4 2.4 0 0 1 4.8 0V74M68.2 74v-9a2.4 2.4 0 0 1 4.8 0v9"/><path d="M12 74v-8M12 66c-7-1-7-9-2-10 0-6 8-6 8 0 5 2 3 9-6 10ZM88 74v-8M88 66c-7-1-7-9-2-10 0-6 8-6 8 0 5 2 3 9-6 10Z" stroke-width=".45"/></g>`);
  },
};

// ---------- what was asked for ----------
function readColors(text) {
  let t = String(text || '').toLowerCase(); const found = [];
  for (const [name, hex] of Object.entries(COLORS)) { const m = t.match(new RegExp(`\\b${name}\\b`)); if (m) { found.push({ name, hex, at: m.index }); t = t.replace(new RegExp(`\\b${name}\\b`, 'g'), ' '.repeat(name.length)); } }
  found.sort((a, b) => a.at - b.at);
  const ink = found.filter((c) => !PAPERS.has(c.name)), a = ink.find((c) => METAL.has(c.name)), p = ink.find((c) => c !== a), out = {};
  if (p) out.p = p.hex;
  if (a) out.a = a.hex; else if (ink[1]) out.a = ink[1].hex;
  return out;
}
function plan(b) {
  const said = `${b.style || ''} ${b.instructions || ''}`, look = LOOKS.find((l) => l.match.test(b.style || '')) || LOOKS.find((l) => l.match.test(said)) || LOOKS.at(-1), own = b.church?.colors || {}, typed = readColors(b.style);
  return { look: look.id, p: typed.p || look.p || own.primary || '#4b1d7a', a: typed.a || look.a || own.accent || '#c9a227', seed: Math.floor(Math.random() * 9000), layout: Math.floor(Math.random() * 4), big: 1, text: 1, hide: [], swap: [], extra: [], light: false, dark: !!look.dark };
}
const PARTS = [['border', /border|frame|outline/], ['logo', /logo|seal|emblem/], ['verse', /scripture|verse|bible text/], ['theme', /\btheme\b/], ['speaker', /speaker/], ['menu', /\bmenu\b|food/], ['prayers', /prayer focus|prayers|prayer list/], ['art', /picture|\bart\b|image|background|rays|flowers?|pattern|drawing/], ['price', /donation|price|cost|rsvp/], ['note', /thank.?you|note\b/], ['web', /website|web address|phone/], ['pastor', /pastor/], ['services', /service times?|sunday service/], ['host', /church name|host/]];
// Understands everyday requests: "bigger title", "white background", "green and gold", "remove the border",
// change "A" to "B", add "text", "another layout".
export function change(k, words) {
  const out = structuredClone(k), did = []; let rest = String(words || '');
  for (const m of rest.matchAll(/(?:change|replace|swap|correct)\s+[“"']([^”"']+)[”"']\s+(?:to|with|for|into|by)\s+[“"']([^”"']+)[”"']/gi)) { out.swap.push([m[1], m[2]]); did.push('words'); rest = rest.replace(m[0], ''); }
  for (const m of rest.matchAll(/(?:add|write|put|include)\s+(?:the (?:words?|line|text) )?[“"']([^”"']+)[”"']/gi)) { out.extra.push(m[1]); did.push('line'); rest = rest.replace(m[0], ''); }
  const r = rest.toLowerCase(), more = /\bmuch|a lot|way\b/.test(r) ? 1.32 : 1.16;
  if (/\btitle|heading|name of the event/.test(r) && /big|larg|huge/.test(r)) { out.big *= more; did.push('title'); }
  else if (/\btitle|heading/.test(r) && /small/.test(r)) { out.big /= more; did.push('title'); }
  else if (/big|larg/.test(r) && /text|words|letters|font|everything|print|read/.test(r)) { out.text *= more > 1.2 ? 1.16 : 1.08; did.push('text'); }
  else if (/small/.test(r) && /text|words|letters|font|everything/.test(r)) { out.text /= 1.08; did.push('text'); }
  if (/(?:white|light|plain|bright|cream|clear) (?:back|paper)|lighter|(?:back\w*) (?:to be |to |in )?white|save ink|less ink/.test(r)) { out.light = true; out.dark = false; did.push('paper'); }
  if (/(?:dark|black) back|darker|(?:back\w*) (?:to |in )?(?:black|dark)/.test(r)) { out.dark = true; out.light = false; did.push('paper'); }
  const off = r.match(/(?:remove|hide|take (?:off|out|away)|delete|without|no|drop|leave out|get rid of)\s+(.+)/), on = r.match(/(?:show|bring back|put back|restore)\s+(.+)/);
  for (const [id, re] of PARTS) { if (off && re.test(off[1])) { out.hide = [...new Set([...out.hide, id])]; did.push(id); } if (on && re.test(on[1])) { out.hide = out.hide.filter((x) => x !== id); did.push(id); } }
  if (/(?:another|different|new|other|change the) (?:layout|look|arrangement|design|version|style)|move (?:things|it) around|mix it up|try again|surprise/.test(r)) { out.layout = (out.layout + 1) % 4; out.seed += 17; did.push('layout'); }
  // Colours: "green and gold" sets both; "change the gold to silver" replaces the one that is named.
  const plain = r.replace(/(?:white|light|plain|cream|dark|black) (?:back\w*|paper)/g, ''), pair = plain.match(/(?:from|change|make|turn|swap|replace)\s+(?:the |all the |all )?(.+?)\s+(?:to|into|for|with)\s+(.+)/) || plain.match(/(?:make|turn)\s+the\s+(\w+(?: blue| gold)?)\s+(.+)/), was = pair && readColors(pair[1]), to = pair && readColors(pair[2]), hex = to && (to.p || to.a);
  if (hex && (was.p || was.a)) { if (was.a && (was.a === out.a || !was.p)) out.a = hex; else out.p = hex; did.push('color'); }
  else { const c = readColors(plain); if (c.p || c.a) { Object.assign(out, c); did.push('color'); } }
  const look = LOOKS.find((l) => l.match.test(plain.replace(/\b(?:black|simple|light|cross|bold|clean)\b/g, '')));
  if (look && look.id !== out.look && !(off && /ray|flower/.test(off[1]))) { out.look = look.id; if (!did.includes('color') && look.p) { out.p = look.p; out.a = look.a; } out.dark = !!look.dark && !out.light; did.push('look'); }
  if (!did.length) throw new Error('That change was not understood. Try “bigger title”, “white background”, “green and gold”, “remove the border”, “another layout”, or: change “Annual” to “Second Annual”.');
  return out;
}

// The order of service in an uploaded text: lines such as "Call to Prayer ........ Deacon Hill".
export function readProgram(text) {
  const rows = []; let title = '';
  for (const raw of String(text || '').split(/\r?\n/)) {
    const l = raw.replace(/<[^>]+>/g, ' ').replace(/\u00a0/g, ' ').trim(); if (!l || l.length > 130) continue;
    const m = l.match(/^(.{3,64}?)\s*(?:\.{2,}|…+|_{2,}|\t+|\s{3,}|\s[—–-]\s)\s*(.{2,64})$/);
    if (m && !/^\d{1,2}[:/]/.test(m[1]) && !/https?:|www\.|@/.test(l)) rows.push(`${m[1].replace(/[.…_\s]+$/, '')} — ${m[2].replace(/^[.…_\s]+/, '')}`);
    else if (!title && !rows.length && /breakfast|service|program|anniversary|banquet|celebration|revival|concert/i.test(l) && l.length < 70) title = l;
  }
  return { rows: rows.length > 3 ? rows : [], title };
}
// Two colours that carry a picture. Runs in the page only.
async function colorsIn(file) {
  try {
    const bytes = Uint8Array.from(atob(file.data), (c) => c.charCodeAt(0)), bmp = await createImageBitmap(new Blob([bytes], { type: file.type })), c = document.createElement('canvas'); c.width = 60; c.height = Math.max(8, Math.round(60 * bmp.height / bmp.width));
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height).data, bins = new Map();
    for (let i = 0; i < d.length; i += 4) {
      const [r, gr, b] = [d[i], d[i + 1], d[i + 2]], hi = Math.max(r, gr, b), lo = Math.min(r, gr, b), sat = hi ? (hi - lo) / hi : 0; if (sat < .22 || hi < 40) continue;
      const h = Math.round((hi === r ? ((gr - b) / (hi - lo) + 6) % 6 : hi === gr ? (b - r) / (hi - lo) + 2 : (r - gr) / (hi - lo) + 4) * 4), e = bins.get(h) || { n: 0, r: 0, g: 0, b: 0, h }, w = .4 + sat; e.n += w; e.r += r * w; e.g += gr * w; e.b += b * w; bins.set(h, e);
    }
    const list = [...bins.values()].sort((x, y) => y.n - x.n); if (!list.length) return null;
    const hex = (e) => '#' + [e.r, e.g, e.b].map((v) => Math.round(v / e.n).toString(16).padStart(2, '0')).join(''), first = list[0], second = list.find((e) => { const q = Math.abs(e.h - first.h); return Math.min(q, 24 - q) > 3 && e.n > first.n * .05; });
    const dim = (h) => (textOn(h) === '#ffffff' ? h : mix(h, '#000000', .45)); return { p: dim(hex(first)), a: second ? hex(second) : mix(hex(first), '#ffffff', .4) };
  } catch { return null; }
}

// ---------- the page ----------
function facts(b, k, rows) {
  const d = b.details || {}, c = b.church || {}, scripture = String(d.themeScripture || '').match(/^(.*)\s\(([^()]+?)(?:, KJV)?\)$/s);
  const f = { name: c.name || 'Host Church', title: d.title || d.eventType || b.eventType || 'Prayer Breakfast', event: b.eventType || d.eventType || 'Prayer Breakfast', theme: d.theme || '', verse: { text: scripture?.[1] || '', ref: scripture?.[2] || '' }, date: d.date || '', time: d.time || '', venue: d.venue || '', address: d.address || '', speaker: d.speaker || '', speakerTitle: d.speakerTitle || 'Guest Speaker', speakerChurch: d.speakerChurch || '', presiding: d.presiding || '', donation: d.donation || '', rsvp: d.rsvp || '', rsvpBy: d.rsvpBy || '', note: d.note || '', committee: d.committee || '', menu: d.menu || [], pastor: c.pastor || '', leaderTitle: c.leaderTitle || '', services: c.services || [], phone: c.phone || '', website: c.website || '',
    program: (rows.length ? rows : d.orderOfService || []).map((l) => { const i = l.indexOf(' — '); return i < 0 ? [l, ''] : [l.slice(0, i), l.slice(i + 3)]; }),
    prayers: (d.prayerFocus || []).map((l) => { const m = l.match(/^(.*?): (.*) \(([^()]*?): “(.*)”\)$/s); return m ? { focus: m[1], prompt: m[2], ref: m[3], text: m[4] } : { focus: l, prompt: '', ref: '', text: '' }; }), extra: k.extra };
  const swap = (v) => (typeof v === 'string' ? k.swap.reduce((s, [x, y]) => s.split(x).join(y), v) : Array.isArray(v) ? v.map(swap) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([q, w]) => [q, swap(w)])) : v);
  return k.swap.length ? swap(f) : f;
}

// --u is one hundredth of the box's width, --t the text size that was asked for, --f the size that was found to fit.
const CSS = `*{box-sizing:border-box}html,body{margin:0;padding:0}body{background:#ece7f1;color:var(--ink);font-family:'Crimson Pro',Georgia,serif;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{position:relative;overflow:hidden;background:var(--paper);margin:0 auto 22px;page-break-after:always;break-after:page}.page:last-child{page-break-after:auto;break-after:auto;margin-bottom:0}
@media screen{body{padding:22px 0}.page{box-shadow:0 4px 20px rgba(30,0,60,.22)}}@media print{body{background:#fff}.page{margin:0;box-shadow:none}.ph{background:none!important;color:inherit!important;padding:0!important}}
.ph{background:#fff1a8;color:#6b4a00;border-radius:3px;padding:0 2px}.box{position:relative;overflow:hidden}.box,.col{font-size:calc(var(--u)*2.45*var(--t)*var(--f,1));line-height:1.34}
.art{display:block;position:absolute;left:0;top:0;width:100%;height:100%}.script{font-family:'Great Vibes',cursive;font-weight:400;line-height:1.08;padding-top:.1em}.one{white-space:nowrap;width:max-content}.sans{font-family:'Barlow Semi Condensed','Arial Narrow',Arial,sans-serif}.bold{font-weight:700;line-height:1.04;letter-spacing:-.01em}.lab{font-family:'Barlow Semi Condensed','Arial Narrow',Arial,sans-serif;font-weight:600;text-transform:uppercase;letter-spacing:.17em;font-size:.78em}
.col{display:flex;flex-direction:column;justify-content:space-between;gap:calc(var(--u)*1.1*var(--f,1))}.col>*{flex-shrink:0}.mid,.stack{align-items:center;text-align:center}.stack{display:flex;flex-direction:column;gap:calc(var(--u)*.9*var(--f,1))}
h1,h2,.theme,.vs,.when{text-wrap:balance;margin:0}.vs{font-style:italic}.ref{font-family:'Barlow Semi Condensed',Arial,sans-serif;font-style:normal;font-weight:600;letter-spacing:.12em;text-transform:uppercase;font-size:.76em;white-space:nowrap;color:var(--ad)}
.L{background:url("{{LOGO}}") center/contain no-repeat;flex:none}.seal{background:#fff;border-radius:50%}.rule{display:block;height:calc(var(--u)*2*var(--f,1));margin:calc(var(--u)*.5) auto}
.edge{position:absolute;inset:0;pointer-events:none}.edge i{position:absolute;border:calc(var(--u)*.28) solid var(--a)}.edge i+i{border-width:calc(var(--u)*.1)}
.on{color:#fff}.on .ref,.on .lab{color:var(--al)}.on .ph{color:#6b4a00}.when b{display:block;font-size:1.26em;color:var(--p)}
.cta{display:inline-block;background:var(--a);color:var(--on);border-radius:9em;padding:.28em 1.4em;font-family:'Barlow Semi Condensed',Arial,sans-serif;font-weight:700;letter-spacing:.06em}.rs{font-family:'Barlow Semi Condensed',Arial,sans-serif;font-size:.9em;letter-spacing:.03em}
ul.oos,.prs,.mn{list-style:none;margin:0;padding:0;width:100%;flex:1 0 auto!important;display:flex;flex-direction:column;justify-content:space-evenly}.oos li{display:flex;align-items:baseline;gap:.4em;margin:.13em 0}.oos .d{flex:1;border-bottom:1.3px dotted var(--ad);opacity:.55;min-width:1em;transform:translateY(-.22em)}.oos .w{text-align:right;font-style:italic;max-width:50%}.oos .m{justify-content:center;color:var(--p);font-weight:600;font-style:italic;font-size:1.08em}
.pf{margin:.2em 0}.pf .lab{color:var(--p)}.mn{font-size:1.28em;text-align:center}.thumb{background:url("{{ART}}") center/cover no-repeat}`;

function build(b, k, rows) {
  const type = b.docType || 'Program', paper = SIZE[b.paper] ? b.paper : 'letter', [W, Hh] = SIZE[paper], f = facts(b, k, rows), no = (x) => k.hide.includes(x), sans = LOOKS.find((l) => l.id === k.look)?.sans;
  const dark = k.dark && !k.light, sheet = dark ? mix(k.p, '#000000', .25) : '#ffffff', ink = dark ? '#f6f1e4' : mix(k.p, '#000000', .62), pText = dark ? mix(k.a, '#ffffff', .25) : (textOn(k.p) === '#ffffff' ? k.p : mix(k.p, '#000000', .5)), ad = dark ? mix(k.a, '#ffffff', .2) : mix(k.a, '#000000', .36);
  const shut = k.light || no('art'), pale = ['floral', 'classic'].includes(k.look) && !dark, veil = dark ? 'rgba(12,10,16,.85)' : 'rgba(255,255,255,.95)';
  const art = (w, h, n = 0, how = '') => ART[k.look]({ p: k.p, a: k.a, paper: sheet, line: pText, high: how === 'high', bg: how === 'bg' }, f1(100 * h / w), rnd(k.seed + n)).replace(/(id="|url\(#)([gw]\d)/g, (_, x, y) => `${x}${y}n${n}x${Math.round(w * 10)}`);
  const U = (n) => `calc(var(--u)*${n})`, Z = (n) => `calc(var(--u)*${n}*var(--f,1))`, face = sans ? 'sans bold' : 'script', at = (l, t, r, bt) => `position:absolute;left:${U(l)};top:${U(t)};right:${U(r)};bottom:${U(bt)};`;
  const logo = (n) => (no('logo') ? '' : `<div class="L" role="img" aria-label="Church logo" style="width:${Z(n)};height:${Z(n)}"></div>`), seal = (n, place) => (no('logo') ? '' : `<div class="seal" style="position:absolute;${place}"><div class="L" role="img" aria-label="Church logo" style="width:${U(n)};height:${U(n)}"></div></div>`);
  const rule = (n = 34) => (sans ? `<span class="rule" style="width:${U(f1(n * .3))};height:${U(.7)};background:var(--a);border-radius:9em"></span>` : `<svg class="rule" style="width:${U(n)}" viewBox="0 0 240 18"><path d="M0 9H98M142 9H240" stroke="var(--a)" stroke-width="1.5"/><path d="M120 1l8 8-8 8-8-8z" fill="var(--a)"/><circle cx="104" cy="9" r="2.4" fill="var(--a)"/><circle cx="136" cy="9" r="2.4" fill="var(--a)"/></svg>`);
  const edge = (i = 3) => (no('border') || sans ? '' : `<div class="edge"><i style="inset:${U(i)}"></i><i style="inset:${U(i + 1.3)}"></i></div>`), box = (w, h, inner, extra = '') => `<div class="box" style="--u:${(w / 100).toFixed(4)}in;width:${w}in;height:${h}in;${extra}">${inner}</div>`;
  // A column of words that is measured in the page and made smaller, or a little larger, until it fills its place.
  const col = (inner, style = '', { grow = 1.12, cls = 'mid' } = {}) => `<div class="col ${cls}" data-fit="${grow}" style="--f:1;${style}">${inner}</div>`;
  const head = (t, max = 15, width = 80, lines = 2) => `<h1 class="${face}" style="font-size:${Z(f1(sizeFor(t, sans ? max * .74 : max, width, { sans, lines, min: 4 }) * k.big))}">${fill(t)}</h1>`, h2 = (t, max = 9, width = 80) => `<h2 class="${face}" style="font-size:${Z(sizeFor(t, sans ? max * .68 : max, width, { sans }))};color:var(--p)">${fill(t)}</h2>`;
  const verse = (n = 330) => (no('verse') || !f.verse.text || f.verse.text.length > n ? '' : `<div class="vs">“${fill(f.verse.text)}” <span class="ref">${fill(f.verse.ref)}</span></div>`), theme = (n = 4.3, width = 76) => (f.theme && !no('theme') ? `<div class="theme" style="font-size:${Z(sizeFor(f.theme, n, width, { sans: true, lines: 2 }))};font-style:italic">“${fill(f.theme)}”</div>` : '');
  const when = () => `<div class="when"><b>${or(f.date, 'Date')}</b>${or(f.time, 'Time')}${f.venue ? ` · ${fill(f.venue)}` : ''}<br>${or(f.address, 'Address')}</div>`;
  const speaker = (n = 7.4, width = 78, mid = true) => (f.speaker && !no('speaker') ? `<div><div class="lab" style="color:var(--ad)">${fill(f.speakerTitle)}</div><div class="${face} one" style="font-size:${Z(sizeFor(f.speaker, sans ? n * .66 : n, width, { sans }))};color:var(--p);margin:.1em ${mid ? 'auto' : '0'} 0">${fill(f.speaker)}</div>${f.speakerChurch ? `<div>${fill(f.speakerChurch)}</div>` : ''}</div>` : '');
  const by = f.rsvpBy.replace(/^\w+day, /, '').replace(/, \d{4}$/, ''), rsvp = f.rsvp ? `<div class="rs">Kindly RSVP${by ? ` by ${fill(by)}` : ''}: <b>${fill(f.rsvp)}</b></div>` : '', price = (mid) => (no('price') || !(f.donation || rsvp) ? '' : `<div class="${mid ? 'stack' : ''}" style="gap:.35em">${f.donation ? `<span class="cta"${mid ? '' : ' style="margin-bottom:.35em"'}>Donation ${fill(f.donation)}</span>` : ''}${rsvp}</div>`);
  const extra = () => f.extra.map((t) => `<div style="font-weight:600">${fill(t)}</div>`).join(''), web = () => (no('web') ? '' : [f.phone, f.website].filter(Boolean).map(fill).join(' · ')), host = () => (no('host') ? '' : `<div class="lab" style="font-size:.92em">${fill(f.name)}</div>`);

  // The front: the same words arranged in different ways around the picture.
  function front(w, h, { invite = false } = {}) {
    const tall = h / w, hi = tall > 1.2 ? 1 : .8, hU = 100 * tall, says = invite ? '<div style="font-style:italic">cordially invites you to</div>' : '', rest = (mid = true) => [speaker(7.4, mid ? 72 : 56, mid), verse(tall > 1.35 ? 330 : 220), price(mid), extra()].filter(Boolean).join('');
    const top = `<div class="stack">${logo(20 * hi)}${host()}${says}</div>`, named = (wd) => `<div class="stack" style="color:var(--p)">${head(f.title, 16 * hi, wd)}${theme(4.3, wd)}${rule(30)}</div>`;
    if (shut) return box(w, h, edge() + col(top + named(78) + when() + rest(), at(9, 8.5, 9, 8.5)));
    if (k.look === 'classic') { const foot = f1(hU * .22); return box(w, h, `<div style="${at(5, f1(hU - foot - 5), 5, 5)}overflow:hidden">${art(w * .9, w * foot / 100)}</div>${edge()}${col(top + named(80) + when() + rest(), at(9, 7.5, 9, f1(foot + 6.5)))}`); }
    if (k.layout === 1 && k.look !== 'floral') {
      const band = f1(hU * (tall > 1.2 ? .46 : .5)), r = no('logo') ? 0 : 9.5 * hi;
      return box(w, h, `<div style="${at(0, 0, 0, f1(hU - band))}overflow:hidden">${art(w, w * band / 100, 0, 'high')}<div style="${at(0, 0, 0, 0)}background:linear-gradient(0deg,rgba(0,0,0,.66),rgba(0,0,0,.2) 62%,rgba(0,0,0,.3))"></div></div>${col(`${host()}${says}${head(f.title, 16 * hi, 88)}${theme(4.3, 84)}`, `${at(5, f1(band * .16), 5, f1(hU - band + r + 1.5))}justify-content:flex-end;text-shadow:0 1px 9px rgba(0,0,0,.6);`, { grow: 1, cls: 'mid on' })}${seal(17 * hi, `left:50%;top:${U(band)};transform:translate(-50%,-50%);padding:${U(1.2)};border:${U(.4)} solid var(--a)`)}${col(when() + rest(), `${at(8, f1(band + r + 3.5), 8, 5.5)}justify-content:space-evenly;`, { grow: 1.2 })}`);
    }
    if (k.layout === 2) return box(w, h, `<div style="${at(0, 0, 70, 0)}overflow:hidden">${art(w * .3, h)}</div><div style="${at(30, 0, 69.3, 0)}background:var(--a)"></div>${col(`<div style="display:flex;align-items:center;gap:${U(2.2)}">${logo(15)}<div>${host()}${says || '<div class="lab" style="color:var(--ad);font-size:.7em">presents</div>'}</div></div><div style="color:var(--p)">${head(f.title, 14, 57)}<div style="height:${U(1.6)}"></div>${theme(4.1, 57)}</div>${when()}${rest(false)}`, at(35.5, 7, 6, 7), { cls: '' })}`);
    const arch = k.layout === 3, m = ['floral', 'glass', 'kente'].includes(k.look) ? 10 : 7.5, wd = f1(100 - 2 * m - 12), round = arch ? `${U(44)} ${U(44)} ${U(2)} ${U(2)}` : U(1.6);
    return box(w, h, `${art(w, h)}<div style="${at(m, m, m, m)}background:${veil};border:${U(.3)} solid var(--a);border-radius:${round}"></div>${no('border') ? '' : `<div style="${at(m + 1.2, m + 1.2, m + 1.2, m + 1.2)}border:${U(.1)} solid var(--a);border-radius:${round}"></div>`}${col(`<div class="stack">${logo((arch ? 17 : 19) * hi)}<div style="max-width:${U(arch ? 48 : wd)}">${host()}${says}</div></div>${named(wd)}${when()}${rest()}`, at(m + 6, m + (arch ? 6 : 4.6), m + 6, m + 4.6))}`);
  }
  const oos = () => `<ul class="oos">${f.program.map(([a, w]) => (w ? `<li><span>${fill(a)}</span><span class="d"></span><span class="w">${fill(w)}</span></li>` : `<li class="m">${fill(a)}</li>`)).join('')}</ul>`;
  const pray = (n, long) => `<div class="prs">${f.prayers.slice(0, n).map((x) => `<div class="pf"><span class="lab">${fill(x.focus)}</span> <span class="ref">${fill(x.ref)}</span>${long && x.text ? `<div class="vs" style="font-size:.94em">“${fill(x.text)}”</div>` : ''}<div>${fill(x.prompt)}</div></div>`).join('')}</div>`;
  const sheetOf = (w, h, inner) => box(w, h, `${shut ? '' : `<div style="position:absolute;left:0;top:0;right:0;height:${U(5)};overflow:hidden">${art(w, w * .05, 3, 'bg')}</div>`}${col(inner, at(8, shut ? 6 : 8.5, 8, 6.5), { grow: 1.3, cls: '' })}`);
  const service = (w, h) => sheetOf(w, h, `<div class="stack">${h2('Order of Service', 9.6)}${f.presiding ? `<div><span class="lab" style="color:var(--ad)">Presiding</span> ${fill(f.presiding)}</div>` : ''}${rule(26)}</div>${oos()}`);
  const inside = (w, h) => sheetOf(w, h, `${f.speaker && !no('speaker') ? `<div class="stack" style="border:1.4px solid var(--a);border-radius:${U(1.6)};padding:${U(2)}">${speaker(7.6, 60)}</div>` : ''}${no('prayers') || !f.prayers.length ? '' : `<div class="stack">${h2('Let Us Pray', 9)}${rule(24)}</div>${pray(7)}`}<div class="stack"><div class="vs">“${V.morning.text}” <span class="ref">${V.morning.ref}</span></div></div>`);
  const back = (w, h) => box(w, h, edge() + col(`<div class="stack">${no('note') ? '' : `${h2('Thank You', 11)}<div>${fill(f.note)}</div>${rule(26)}`}<div class="vs">“${V.bless.text}” <span class="ref">${V.bless.ref}</span></div></div>${f.committee ? `<div><div class="lab" style="color:var(--ad)">Committee</div><div style="white-space:pre-line">${fill(f.committee)}</div></div>` : ''}<div class="stack" style="gap:.3em">${logo(14)}<div style="font-size:1.24em;font-weight:600;color:var(--p)">${fill(f.name)}</div>${f.pastor && !no('pastor') ? `<div>${fill([f.pastor, f.leaderTitle].filter(Boolean).join(', '))}</div>` : ''}<div>${fill(f.address)}</div><div>${web()}</div>${no('services') || !f.services.length ? '' : `<div class="sans" style="font-size:.86em">${f.services.slice(0, 5).map((s) => `${fill(s.day)} ${fill(s.time)} · ${fill(s.name)}`).join('<br>')}</div>`}</div>`, at(9, 9, 9, 9), { grow: 1.25 }));
  const page = (inner) => `<section class="page">${inner}</section>`, two = (a, c) => page(`<div style="display:flex">${a}${c}</div>`), grid = (cells, w) => page(`<div style="display:grid;grid-template-columns:repeat(2,${w}in);justify-content:center;align-content:center;height:100%;gap:.12in">${cells.join('')}</div>`);
  const plate = (w, h, d, inner, grow) => box(w, h, `${shut ? edge(2) : art(w, h, 0, 'bg')}${shut ? '' : `<div style="${at(d, d * .75, d, d * .75)}background:${veil};border:${U(.25)} solid var(--a);border-radius:${U(1.4)}"></div>`}${col(inner, at(d + 4, d * .75 + 3, d + 4, d * .75 + 3), { grow })}`);

  let pages, thumb = '';
  if (type === 'Program') pages = paper === 'letter-landscape' ? [two(back(5.5, 8.5), front(5.5, 8.5)), two(service(5.5, 8.5), inside(5.5, 8.5))] : [front, service, inside, back].map((x) => page(x(W, Hh)));
  else if (type === 'Invitation') pages = [page(front(W, Hh, { invite: true }))];
  else if (type === 'Table tent') {
    const side = () => plate(W, Hh / 2, shut ? 5 : 12, `${logo(12)}<div class="stack" style="color:var(--p)">${head(f.title, 8.6, 64, 1)}${theme(3.2, 62)}</div><div class="vs" style="font-size:.86em">“${V.grace.text}” <span class="ref">${V.grace.ref}</span></div>`, 1.1);
    pages = [page(`<div style="transform:rotate(180deg)">${side()}</div>${side()}<div style="position:absolute;left:0;right:0;top:50%;border-top:1px dashed #b9b0c4"></div>`)];
  } else if (type === 'Prayer guide') {
    const bh = 21, hU = f1(100 * Hh / W), plain = shut || pale;
    pages = [page(box(W, Hh, `${shut ? edge() : `<div style="${at(0, 0, 0, f1(hU - bh))}overflow:hidden">${art(W, W * bh / 100, 3, 'bg')}<div style="${at(0, 0, 0, 0)}background:${pale ? 'rgba(255,255,255,.72)' : 'rgba(0,0,0,.42)'}"></div></div>`}${col(host() + head('A Guide for Prayer', 10, 84, 1), `${at(8, shut ? 7 : 2, 8, f1(hU - bh + (shut ? -4 : 2)))}justify-content:center;${plain ? 'color:var(--p)' : 'text-shadow:0 1px 8px rgba(0,0,0,.6)'};`, { grow: 1, cls: plain ? 'mid' : 'mid on' })}${col(`${pray(7, true)}<div class="stack">${rule(26)}<div>${[f.title, f.date].filter(Boolean).map(fill).join(' · ')}</div></div>`, at(9, shut ? 27 : 24, 9, 7), { cls: '', grow: 1.25 })}`))];
  } else if (type === 'Menu card') pages = [page(plate(W, Hh, shut ? 5 : 9, `<div class="stack">${logo(17)}${host()}${h2(/breakfast/i.test(f.event) ? 'Breakfast Menu' : 'Menu', 11, 70)}${rule(28)}</div><ul class="mn">${f.menu.map((x) => `<li>${fill(x)}</li>`).join('') || '<li><span class="ph">[Menu]</span></li>'}</ul><div class="vs">“${V.grace.text}” <span class="ref">${V.grace.ref}</span></div>`, 1.25))];
  else if (type === 'Tickets') {
    const from = Math.max(1, +b.details?.ticketStart || 1), many = Math.min(400, Math.max(8, +b.details?.ticketCount || 24)); thumb = art(1.05, 2.5, 0, 'bg');
    const ticket = (n) => box(4, 2.5, `<div class="${shut ? '' : 'thumb'}" style="${at(0, 0, 73.75, 0)}background-color:var(--pp)"></div>${seal(19, `left:${U(13.1)};top:50%;transform:translate(-50%,-50%);padding:${U(1)}`)}${col(`<div class="lab" style="font-size:.8em">${fill(f.name)}</div><h1 class="${face}" style="font-size:${Z(sizeFor(f.title, sans ? 7 : 10, 64, { sans, lines: 2 }))};color:var(--p)">${fill(f.title)}</h1><div><b>${or(f.date, 'Date')}</b><br>${or(f.time, 'Time')}${f.venue ? ` · ${fill(f.venue)}` : ''}</div><div class="sans" style="font-size:.9em">${[f.donation && `Donation ${fill(f.donation)}`, `No. ${String(n).padStart(3, '0')}`].filter(Boolean).join(' · ')}</div>`, `${at(29, 4, 3, 4)}--t:1.62;justify-content:space-evenly;`, { grow: 1.1 })}`, 'border:1px dashed #b9b0c4;border-radius:6px;');
    pages = Array.from({ length: Math.ceil(many / 8) }, (_, q) => grid(Array.from({ length: 8 }, (_x, i) => ticket(from + q * 8 + i)), 4));
  } else if (type === 'Name tags') {
    thumb = art(3.75, .68, 0, 'bg');
    const tag = () => box(3.75, 2.45, `<div class="${shut ? '' : 'thumb'}" style="${at(0, 0, 0, 47.2)}background-color:var(--pp)"></div>${seal(19, `left:${U(3)};top:${U(8)};padding:${U(1)}`)}<div style="${at(27, 19.5, 3, 30)}font-size:${U(3.7)};line-height:1.2"><div class="lab" style="color:var(--ad);font-size:.8em">${fill(f.name)}</div><b style="color:var(--p)">${fill(f.title)}</b></div><div class="stack" style="${at(6, 36, 6, 3.5)}justify-content:flex-end;gap:0"><div style="width:100%;border-bottom:1.4px solid var(--p)"></div><div class="lab" style="font-size:${U(2.7)};margin-top:3px">My name is</div></div>`, 'border:1px dashed #b9b0c4;border-radius:8px;');
    pages = [grid(Array.from({ length: 8 }, tag), 3.75)];
  } else if (type === 'Certificate') pages = [page(box(W, Hh, `${shut ? '' : art(W, Hh, 0, 'bg')}<div style="${at(4.5, 4.5, 4.5, 4.5)}background:${dark ? 'rgba(12,10,16,.9)' : 'rgba(255,255,255,.965)'};border:${U(.3)} solid var(--a)"></div>${no('border') ? '' : `<div style="${at(5.6, 5.6, 5.6, 5.6)}border:${U(.1)} solid var(--a)"></div>`}${col(`<div class="stack">${logo(12.5)}${host()}</div>${h2('Certificate of Appreciation', 8.4)}<div style="font-style:italic">is gratefully presented to</div><div class="script" style="font-size:${Z(sizeFor(f.speaker, 8, 60))};color:var(--p);border-bottom:1.4px solid var(--a);min-width:56%;padding:0 1em">${or(f.speaker, 'Name')}</div><div style="max-width:80%">for faithful service at our ${fill(f.title)}${f.theme && !no('theme') ? `, “${fill(f.theme)}”` : ''}${f.date ? `, on ${fill(f.date)}` : ''}</div><div class="vs" style="max-width:80%">“${V.thanks.text}” <span class="ref">${V.thanks.ref}</span></div><div style="display:flex;justify-content:space-between;width:86%">${[[f.pastor, f.leaderTitle || 'Pastor'], ['', 'Committee']].map(([n, l]) => `<div style="width:38%"><div style="border-bottom:1.2px solid var(--ink);min-height:1.5em">${fill(n)}</div><span class="lab" style="font-size:.66em">${fill(l)}</span></div>`).join('')}</div>`, `${at(9, 7.5, 9, 7.5)}--t:.82;`, { grow: 1.1 })}`))];
  else if (type === 'Bulletin cover') { f.verse = f.verse.text ? f.verse : { text: V.gathered.text, ref: V.gathered.ref }; f.speaker = ''; f.donation = ''; f.rsvp = ''; if (f.pastor && !no('pastor')) f.extra = [...f.extra, [f.pastor, f.leaderTitle].filter(Boolean).join(', ')]; pages = [page(front(W, Hh))]; }
  else pages = [page(front(W, Hh))];

  const vars = `--p:${pText};--pp:${k.p};--a:${k.a};--al:${mix(k.a, '#ffffff', .55)};--ad:${ad};--on:${textOn(k.a)};--ink:${ink};--paper:${sheet};--t:${f1(k.text)}`, css = CSS.replace('url("{{ART}}")', () => (thumb ? `url("data:image/svg+xml,${encodeURIComponent(thumb.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '))}")` : 'none'));
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc(f.title)} – ${esc(type)}</title><style>@page{size:${W}in ${Hh}in;margin:0}:root{${vars}}${css}.page{width:${W}in;height:${Hh}in}</style></head><body data-design="${esc(JSON.stringify(k))}">${pages.join('')}</body></html>`;
}

// Every column is measured with the real fonts, in a hidden frame, and its words are sized until they fit. In the page only.
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
export async function fitted(html) {
  if (typeof HTMLIFrameElement === 'undefined' || !document.body) return html;
  const { withFonts } = await import('./print.js'), f = document.createElement('iframe'), sizes = [];
  f.setAttribute('sandbox', 'allow-same-origin'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;left:-3000px;top:0;width:1700px;height:1200px;border:0;visibility:hidden';
  const ready = new Promise((r) => { f.onload = r; });
  f.srcdoc = withFonts(html.replace(/url\("\{\{LOGO\}\}"\)/g, 'none')); document.body.append(f);
  try {
    await Promise.race([ready, pause(5000)]);
    const d = f.contentDocument, w = f.contentWindow; await Promise.race([d.fonts?.ready, pause(4000)]);
    const over = (el, k) => {
      const b = el.getBoundingClientRect();
      for (const x of el.querySelectorAll('*')) { if (x.ownerSVGElement) continue; const r = x.getBoundingClientRect(); if ((r.width || r.height) && (r.bottom > b.bottom + 1.5 || r.top < b.top - 1.5 || r.right > b.right + 1.5 || r.left < b.left - 1.5)) return true; }
      return k > .84 && [...el.querySelectorAll('.oos li')].some((li) => li.offsetHeight > parseFloat(w.getComputedStyle(li).fontSize) * 2.1);
    };
    const seen = new Map();
    for (const el of d.querySelectorAll('[data-fit]')) {
      const grow = +el.dataset.fit || 1, key = `${el.offsetWidth}x${el.offsetHeight}${el.textContent.replace(/No\. \d+/, '')}`; let k = seen.get(key);
      if (!k) { k = grow; el.style.setProperty('--f', k); while (k > .46 && over(el, k)) { k = +(k - .03).toFixed(2); el.style.setProperty('--f', k); } if (k < grow) k = +(k - .02).toFixed(2); seen.set(key, k); }
      sizes.push(k);
    }
  } catch { return html; } finally { f.remove(); }
  let i = 0; return html.replace(/(data-fit="[\d.]+" style=")--f:1;/g, (m, a) => `${a}--f:${sizes[i++] || 1};`);
}

// → { html, note }. `refine` with `currentHtml` changes a design this designer made earlier.
export async function design(b = {}) {
  let k = null, rows = [], note = '';
  if (b.refine) {
    const m = String(b.currentHtml || '').match(/<body data-design="([^"]+)"/);
    if (m) { try { k = JSON.parse(m[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')); } catch { /* made by another designer */ } }
    k = change(k || plan(b), b.refine); rows = k.rows || [];
  } else {
    k = plan(b);
    if (b.file?.data) {
      const type = String(b.file.type || '');
      if (type.startsWith('image/')) { const c = await colorsIn(b.file); if (c && !readColors(b.style).p) Object.assign(k, c); note = c ? 'The colors come from your picture. The words come from the Details tab.' : 'The words come from the Details tab.'; }
      else if (type.startsWith('text/')) { const read = readProgram(new TextDecoder().decode(Uint8Array.from(atob(b.file.data), (c) => c.charCodeAt(0)))); rows = read.rows; k.rows = rows; note = rows.length ? `The order of service comes from your file (${rows.length} lines). Dates and names come from the Details tab.` : 'No order of service was found in that file, so the words come from the Details tab.'; }
      else note = 'The words inside a PDF cannot be read here, so they come from the Details tab.';
    }
  }
  return { html: await fitted(build(b, k, rows)), note };
}
export { LOOKS, ART };

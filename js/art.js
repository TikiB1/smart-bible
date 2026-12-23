// Paints a simple picture of a Bible scene from its words: the place, the time of day, the people and animals.
// The result is one self-contained SVG (800 x 450), so it can be shown, printed and shared without a connection.
import { figure } from './theater.js';

// sky top, sky middle, horizon, ground, and the four colours shown beside the picture
const PLACES = {
  desert: ['#f7b267', '#fbd38d', '#ffe8b8', '#d99a52', ['#f7b267', '#ffe8b8', '#d99a52', '#8a5a2b']],
  sea: ['#4aa3df', '#9fdcff', '#e6f7ff', '#1f6fb5', ['#4aa3df', '#e6f7ff', '#1f6fb5', '#0f4f8f']],
  boat: ['#5aa9e6', '#b9e2ff', '#fff0c9', '#1f6fb5', ['#5aa9e6', '#fff0c9', '#1f6fb5', '#7b4a2a']],
  storm: ['#141c28', '#2c3a4e', '#56708c', '#1b2a3a', ['#141c28', '#56708c', '#1b2a3a', '#ffe873']],
  river: ['#8fd3f4', '#d8f3ff', '#fdf6d8', '#7fb069', ['#8fd3f4', '#fdf6d8', '#7fb069', '#3f8fbf']],
  mountain: ['#7ea6e0', '#bcd6ff', '#ffe9c2', '#6f8f5a', ['#7ea6e0', '#ffe9c2', '#6f8f5a', '#4f6b45']],
  garden: ['#8fd3f4', '#dff6dd', '#fff7d6', '#4caf50', ['#8fd3f4', '#fff7d6', '#4caf50', '#2e7d32']],
  field: ['#9bd4f5', '#e4f6ff', '#fff0b8', '#a9c965', ['#9bd4f5', '#fff0b8', '#a9c965', '#6e9c3a']],
  city: ['#f0a868', '#ffd79a', '#fff0d0', '#c79a63', ['#f0a868', '#fff0d0', '#c79a63', '#7a5534']],
  temple: ['#e8b45f', '#ffe3a6', '#fff7e0', '#c89e62', ['#e8b45f', '#fff7e0', '#c89e62', '#7a5a2e']],
  palace: ['#3c1563', '#7a3bb0', '#d9a94a', '#8a5f1f', ['#3c1563', '#7a3bb0', '#d9a94a', '#8a5f1f']],
  night: ['#070b2a', '#18265a', '#4a3a86', '#1c1c46', ['#070b2a', '#18265a', '#4a3a86', '#fff4c2']],
  cave: ['#120c08', '#3a2b20', '#6b523d', '#241a12', ['#120c08', '#3a2b20', '#6b523d', '#ffcf7a']],
  sky: ['#4f9fe8', '#a9dcff', '#fff6dc', '#dff1ff', ['#4f9fe8', '#a9dcff', '#fff6dc', '#f4c95d']],
};
const WORDS = [
  ['storm', /\b(?:tempest|storm|whirlwind|billows)/gi, 3], ['boat', /\b(?:ships?|boats?|fishing|nets?)\b/gi, 3], ['cave', /\b(?:caves?|tombs?|sepulchres?|dungeon|prison|den of|pit)\b/gi, 2.4],
  ['temple', /\b(?:temple|sanctuary|altar|tabernacle|priests?|synagogue|offering|incense|worship)/gi, 1.6], ['palace', /\b(?:palace|throne|pharaoh|kings?|queen|court|banquet)\b/gi, 1.1],
  ['mountain', /\b(?:mount|mountains?|hills?|sinai|zion|calvary|golgotha|crucif\w*|cross)\b/gi, 1.7], ['garden', /\b(?:garden|eden|vineyard|vines?|fig tree|trees?|gethsemane|fruit)\b/gi, 1.4],
  ['river', /\b(?:rivers?|brook|jordan|wells?|fountain|baptiz\w*|pool)\b/gi, 1.8], ['sea', /\b(?:sea|waters|waves|deep)\b/gi, 1.3], ['night', /\b(?:night|darkness|stars?|moon|dream\w*|midnight|candle|lamps?)\b/gi, 1.5],
  ['desert', /\b(?:wilderness|desert|egypt|journey\w*|camels?|sand)\b/gi, 1.5], ['field', /\b(?:fields?|harvest|sheep|shepherds?|flocks?|grass|sow\w*|seeds?|pastures?|wheat|corn|barley)\b/gi, 1.5],
  ['city', /\b(?:city|cities|gates?|streets?|houses?|jerusalem|bethlehem|nazareth|capernaum|walls?|market|town|village)\b/gi, 1], ['sky', /\b(?:heavens?|clouds?|angels?|glory|risen|ascend\w*|spirit)\b/gi, .7],
];
export function placeOf(text, not = []) {
  let best = 'field', top = 0;
  for (const [place, re, weight] of WORDS) { const n = Math.min(4, (text.match(re) || []).length) * weight * (not.includes(place) ? .45 : 1); if (n > top) { top = n; best = place; } }
  return best;
}
const BEASTS = [['Sheep', /\b(?:sheep|lambs?|flocks?)\b/i], ['Lion', /\blions?\b/i], ['Donkey', /\b(?:ass|asses|colt|donkeys?)\b/i], ['Camel', /\bcamels?\b/i], ['Fish', /\bfish(?:es)?\b/i], ['Great Fish', /\bgreat fish\b/i], ['Dove', /\bdoves?\b/i], ['Raven', /\bravens?\b/i], ['Serpent', /\b(?:serpents?|snake)\b/i], ['Ox', /\b(?:ox|oxen|cattle|calf)\b/i], ['Goat', /\bgoats?\b/i], ['Eagle', /\beagles?\b/i], ['Horse', /\b(?:horses?|chariots?)\b/i], ['Bear', /\bbears?\b/i]];
const FOLK = [['Angel', /\bangels?\b/i], ['Shepherd', /\bshepherds?\b/i], ['Soldier', /\b(?:soldiers?|centurion|captain)\b/i], ['Child', /\b(?:child|children|lad|babe)\b/i], ['Woman', /\b(?:woman|women|daughter|widow|mother)\b/i], ['Disciple', /\bdisciples?\b/i], ['Priest', /\bpriests?\b/i], ['King', /\bking\b/i], ['Man', /\b(?:man|men|people|multitude|servants?)\b/i]];
export function castOf(text, people = [], max = 4) {
  const out = [];
  for (const n of people) if (out.length < max && !out.includes(n)) out.push(n);
  for (const [n, re] of BEASTS) if (out.length < max && re.test(text)) { out.push(n); break; }
  for (const [n, re] of FOLK) if (out.length < max - (people.length ? 1 : 0) && re.test(text)) out.push(n);
  return out;
}

// A steady "random" number for each picture, so the same passage always looks the same.
function dice(seed) { let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h ^= h >>> 13; return (h >>> 0) / 4294967296; }; }
const palm = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-3 0 Q4 -40 0 -78 L6 -78 Q10 -40 5 0Z" fill="#7a5330"/><g fill="#3f7d3a"><path d="M3 -78 Q-22 -98 -46 -74 Q-20 -84 3 -76Z"/><path d="M3 -78 Q30 -98 52 -72 Q26 -84 3 -76Z"/><path d="M3 -79 Q-10 -112 -34 -112 Q-10 -100 2 -76Z"/><path d="M3 -79 Q18 -112 42 -108 Q16 -98 4 -76Z"/><path d="M3 -79 Q-24 -80 -36 -54 Q-16 -72 3 -75Z"/><path d="M3 -79 Q28 -80 38 -54 Q18 -72 3 -75Z"/></g></g>`;
const tree = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-6 0 Q-2 -26 -4 -48 L6 -48 Q5 -24 9 0Z" fill="#6d4c2c"/><circle cx="-18" cy="-60" r="24" fill="#3f8b45"/><circle cx="18" cy="-62" r="26" fill="#3a8040"/><circle cx="0" cy="-82" r="26" fill="#4a9a50"/></g>`;
const house = (x, y, w, h, c) => `<g><rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${c}"/><rect x="${x - 3}" y="${y - h - 6}" width="${w + 6}" height="8" fill="${c}" stroke="rgba(0,0,0,.12)"/><rect x="${x + w * .38}" y="${y - h * .42}" width="${w * .24}" height="${h * .42}" rx="4" fill="#5b3b22"/><rect x="${x + w * .14}" y="${y - h * .78}" width="${w * .15}" height="${h * .16}" rx="2" fill="#6b4a2c"/><rect x="${x + w * .7}" y="${y - h * .78}" width="${w * .15}" height="${h * .16}" rx="2" fill="#6b4a2c"/></g>`;
const cross = (x, y, s, c = '#4a2f1b') => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><rect x="-5" y="-110" width="10" height="110"/><rect x="-34" y="-86" width="68" height="10"/></g>`;
const wave = (y, c, o, k) => `<path d="M-20 ${y} ${Array.from({ length: 11 }, (_, i) => `q${k} ${i % 2 ? 9 : -9} ${k * 2} 0`).join(' ')} V450 H-20Z" fill="${c}" opacity="${o}"/>`;

const EXTRAS = [
  [/\b(?:crucif\w*|calvary|golgotha|the cross|his cross)\b/i, (p) => (p === 'mountain' ? cross(400, 250, 1.05) + cross(300, 268, .72) + cross(500, 268, .72) : '')],
  [/\b(?:bow in the cloud|rainbow)\b/i, () => ['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#9775fa'].map((c, i) => `<path d="M${90 + i * 9} 330 A${310 - i * 9} ${270 - i * 9} 0 0 1 ${710 - i * 9} 330" fill="none" stroke="${c}" stroke-width="9" opacity=".55"/>`).join('')],
  [/\b(?:tents?|tabernacles?|encamp\w*)\b/i, (p) => (['desert', 'field', 'mountain', 'night'].includes(p) ? '<g><path d="M96 332 L156 246 L216 332Z" fill="#b5793f"/><path d="M156 246 L170 332 L142 332Z" fill="#5a3519"/><path d="M604 334 L652 268 L700 334Z" fill="#a56a35"/><path d="M652 268 L663 334 L641 334Z" fill="#4d2d15"/></g>' : '')],
  [/\b(?:fire|flame|burn\w*|burning)\b/i, (p) => (['sea', 'boat', 'storm'].includes(p) ? '' : '<g transform="translate(400 338)"><circle r="70" cy="-26" fill="#ffb347" opacity=".22"/><path d="M0 0 Q-34 -22 -14 -56 Q-10 -38 0 -44 Q-6 -78 16 -92 Q12 -66 26 -50 Q38 -20 0 0Z" fill="#ff8c32"/><path d="M2 -2 Q-14 -16 -4 -36 Q2 -28 8 -40 Q22 -16 2 -2Z" fill="#ffe27a"/></g>')],
  [/\b(?:star in the east|his star|the star)\b/i, () => '<g transform="translate(560 96)"><circle r="54" fill="#fff4c2" opacity=".25"/><path d="M0 -44 L7 -7 L44 0 L7 7 L0 64 L-7 7 L-44 0 L-7 -7Z" fill="#fff8d6"/></g>'],
  [/\b(?:sepulchre|tomb)\b/i, (p) => (['garden', 'mountain', 'field', 'desert'].includes(p) ? '<g><path d="M520 344 Q520 228 624 222 Q734 226 740 344Z" fill="#8d7a66"/><path d="M584 344 V300 Q588 266 622 264 Q656 266 660 300 V344Z" fill="#241a12"/><circle cx="694" cy="308" r="36" fill="#a8947d" stroke="#6b5a49" stroke-width="3"/></g>' : '')],
  [/\b(?:well|wells)\b/i, (p) => (['desert', 'field', 'river', 'city'].includes(p) ? '<g transform="translate(400 344)"><ellipse rx="52" ry="14" fill="#8a7660"/><path d="M-52 0 V-30 A52 14 0 0 0 52 -30 V0 A52 14 0 0 1 -52 0Z" fill="#a08a70"/><ellipse cy="-30" rx="52" ry="14" fill="#c2ab8c"/><ellipse cy="-30" rx="40" ry="10" fill="#24506e"/></g>' : '')],
  [/\b(?:candle|lamps?|the light of)\b/i, (p) => (['night', 'cave', 'palace'].includes(p) ? '<g transform="translate(400 336)"><circle cy="-52" r="66" fill="#ffd36b" opacity=".28"/><path d="M-34 0 Q-38 -22 0 -24 Q40 -26 52 -36 Q40 -4 14 0Z" fill="#b5793f"/><path d="M50 -40 Q42 -54 52 -66 Q60 -52 54 -40Z" fill="#ffcf5a"/></g>' : '')],
];

export function paint({ text = '', people = [], place, seed = '' } = {}) {
  const p = PLACES[place] ? place : placeOf(text), [top, mid, low, ground, palette] = PLACES[p], roll = dice(seed + p);
  const dark = ['night', 'storm', 'cave', 'palace'].includes(p), wet = ['sea', 'boat', 'storm'].includes(p), s = [];
  s.push(`<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset=".55" stop-color="${mid}"/><stop offset="1" stop-color="${low}"/></linearGradient><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${ground}"/><stop offset="1" stop-color="${palette[3] === '#fff4c2' || palette[3] === '#ffe873' || palette[3] === '#ffcf7a' || palette[3] === '#f4c95d' ? ground : palette[3]}"/></linearGradient><radialGradient id="l"><stop offset="0" stop-color="#fff8dc"/><stop offset=".35" stop-color="#ffe9a8" stop-opacity=".75"/><stop offset="1" stop-color="#ffe9a8" stop-opacity="0"/></radialGradient></defs><rect width="800" height="450" fill="url(#s)"/>`);
  if (p === 'night' || p === 'palace') for (let i = 0; i < 46; i++) s.push(`<circle cx="${Math.round(roll() * 800)}" cy="${Math.round(roll() * 210)}" r="${(0.7 + roll() * 1.7).toFixed(1)}" fill="#fff" opacity="${(0.45 + roll() * .5).toFixed(2)}"/>`);
  const lx = 150 + Math.round(roll() * 500);
  if (p === 'night') s.push(`<circle cx="${lx}" cy="92" r="80" fill="url(#l)" opacity=".7"/><path d="M${lx - 6} 58 a34 34 0 1 0 30 50 a28 28 0 1 1 -30 -50z" fill="#fff4c2"/>`);
  else if (!dark) { s.push(`<circle cx="${lx}" cy="104" r="190" fill="url(#l)"/><circle cx="${lx}" cy="104" r="34" fill="#fffbe8"/>`); for (let i = 0; i < 3; i++) { const x = Math.round(roll() * 700), y = 40 + Math.round(roll() * 80); s.push(`<g fill="#fff" opacity=".7"><ellipse cx="${x}" cy="${y}" rx="52" ry="13"/><ellipse cx="${x + 26}" cy="${y - 9}" rx="32" ry="13"/></g>`); } }
  if (p === 'sky') s.push(`<g stroke="#fff6cf" stroke-width="16" opacity=".35">${Array.from({ length: 9 }, (_, i) => `<path d="M${lx} 104 L${i * 100} 450"/>`).join('')}</g>`);
  if (p === 'storm') s.push('<g fill="#3b4a5e"><ellipse cx="180" cy="46" rx="190" ry="44"/><ellipse cx="520" cy="34" rx="230" ry="46"/><ellipse cx="740" cy="62" rx="130" ry="36"/></g><path d="M430 70 L388 150 L418 150 L372 240 L470 132 L434 132 L472 70Z" fill="#ffe873"/>');
  if (['mountain', 'desert', 'city', 'field', 'river', 'garden', 'temple'].includes(p)) s.push(`<path d="M0 ${280 + Math.round(roll() * 20)} Q110 ${190 + Math.round(roll() * 40)} 230 270 T470 250 T690 262 T800 240 V450 H0Z" fill="${p === 'desert' || p === 'city' || p === 'temple' ? '#cf9a5f' : '#7f9f8a'}" opacity=".5"/>`);
  if (p === 'mountain') s.push('<path d="M120 340 L300 128 L382 230 L470 90 L690 340Z" fill="#6a7d72"/><path d="M470 90 L430 146 L458 138 L478 158 L502 134Z M300 128 L270 164 L296 158 L318 168Z" fill="#f4f7f5" opacity=".9"/>');
  if (p === 'palace' || p === 'temple') { const c = p === 'temple' ? '#efd9ac' : '#c99a4a'; s.push(`<g fill="${c}"><path d="M120 128 L400 34 L680 128Z"/><rect x="120" y="128" width="560" height="20"/>${[140, 232, 324, 440, 532, 624].map((x) => `<rect x="${x}" y="148" width="36" height="196"/><rect x="${x - 6}" y="148" width="48" height="10"/><rect x="${x - 6}" y="334" width="48" height="10"/>`).join('')}</g><rect x="372" y="196" width="56" height="148" rx="26" fill="${p === 'temple' ? '#8a6a3b' : '#5a2a86'}"/>`); }
  if (p === 'cave') s.push('<ellipse cx="400" cy="250" rx="330" ry="190" fill="url(#l)" opacity=".42"/><path d="M0 0 H800 V200 Q720 60 560 70 Q400 20 240 74 Q80 60 0 210Z" fill="#0f0a07"/>');
  if (!wet) s.push(`<path d="M0 336 Q200 ${316 + Math.round(roll() * 14)} 400 332 T800 324 V450 H0Z" fill="url(#g)"/>`);
  if (p === 'city') { const tones = ['#e6c79c', '#d9b382', '#cfa672', '#e9d2ab']; for (let i = 0, x = 20; x < 760; i++) { const w = 58 + Math.round(roll() * 40), h = 60 + Math.round(roll() * 74); if (x < 250 || x > 520) s.push(house(x, 340, w, h, tones[i % 4])); x += w + 8; } s.push('<path d="M300 340 V232 Q400 170 500 232 V340Z" fill="#dcb88a"/><path d="M356 340 V270 Q400 236 444 270 V340Z" fill="#6b4727"/>'); }
  if (p === 'river') s.push('<path d="M330 330 Q300 372 380 398 T300 450 H640 Q600 402 520 384 T470 328Z" fill="#4aa8d8"/><path d="M372 352 q30 8 60 0 M392 400 q40 10 90 0" stroke="#d6f0fb" stroke-width="4" fill="none" opacity=".8"/>');
  if (p === 'garden' || p === 'field' || p === 'river') s.push(tree(92, 344, 1.05), tree(724, 346, 1.2), p === 'garden' ? tree(196, 338, .75) + tree(620, 338, .8) : '');
  if (p === 'desert' || p === 'river') s.push(palm(p === 'desert' ? 120 : 210, 346, 1.15), p === 'desert' ? palm(706, 350, 1.35) : '');
  if (p === 'field') for (let i = 0; i < 26; i++) s.push(`<path d="M${20 + i * 31} ${430 - Math.round(roll() * 40)} q2 -22 6 -30" stroke="#e2c044" stroke-width="3" fill="none"/>`);
  if (wet) { const c = p === 'storm' ? ['#26374a', '#1b2a3a', '#101b28'] : ['#3f8fd0', '#2a74b8', '#1a5a9a'], k = p === 'storm' ? 40 : 38; s.push(wave(300, c[0], 1, k)); if (p !== 'sea') s.push(`<g transform="translate(400 330) rotate(${p === 'storm' ? -9 : 0})"><path d="M-150 -26 L150 -26 L112 34 L-112 34Z" fill="#7b4a2a"/><path d="M-150 -26 L150 -26 L146 -16 L-146 -16Z" fill="#a8703f"/><rect x="-4" y="-190" width="8" height="166" fill="#5d3a1f"/><path d="M8 -186 Q92 -120 92 -44 L8 -44Z" fill="#f3ead7"/><path d="M-8 -170 Q-66 -110 -70 -52 L-8 -52Z" fill="#e3d6bb"/></g>`); s.push(wave(352, c[1], .85, k), p === 'sea' ? '<path d="M0 404 Q220 372 430 396 T800 386 V450 H0Z" fill="#e8cf9a"/><path d="M0 404 Q220 372 430 396 T800 386" stroke="#fff" stroke-width="5" fill="none" opacity=".65"/>' : wave(398, c[2], .9, k)); }
  const drawn = [];
  for (const [re, draw] of EXTRAS) if (re.test(text) && drawn.length < 2) { const d = draw(p); if (d) drawn.push(d); }
  s.push(...drawn);
  // the people
  const cast = people.slice(0, 5), holy = cast.some((n) => /^(god|the lord|lord)$/i.test(n));
  if (holy && !dark) s.push(`<circle cx="400" cy="150" r="170" fill="url(#l)" opacity=".8"/>`);
  const onBoat = p === 'boat' || p === 'storm', gap = Math.min(onBoat ? 74 : 132, 560 / Math.max(1, cast.length)), H = onBoat ? 118 : 150;
  cast.forEach((name, i) => {
    const x = 400 + (i - (cast.length - 1) / 2) * gap, y = onBoat ? 196 : p === 'sea' ? 278 : 250 + (i % 2) * 12, f = figure(name);
    if (/^<svg/.test(f)) s.push(`${onBoat ? '' : `<ellipse cx="${x}" cy="${y + H - 2}" rx="38" ry="7" fill="#000" opacity=".18"/>`}${f.replace(/^<svg class="fig"/, `<svg x="${x - H * .375}" y="${y}" width="${H * .75}" height="${H}"`)}`);
    else s.push(`<text x="${x}" y="${y + H - 14}" font-size="${/great fish/i.test(name) ? 120 : 76}" text-anchor="middle">${f.replace(/<[^>]+>/g, '')}</text>`);
  });
  if (onBoat) s.push(wave(388, p === 'storm' ? '#101b28' : '#1a5a9a', .9, 40));
  s.push('<rect x="3" y="3" width="794" height="444" rx="14" fill="none" stroke="#f4c95d" stroke-width="4" opacity=".7"/>');
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">${s.join('')}</svg>`, palette, place: p };
}

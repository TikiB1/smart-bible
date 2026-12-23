// How a lesson gets from a teacher's device to a student's, and the finished work back again, without any computer in
// between: as a code inside a message or email, as a file, or as a QR code held up to the other person's camera.
// A code looks like  SBL1.<the lesson, packed>.<check>~  (L: a lesson, W: work that was turned in).
import { S } from './state.js';
import { publicHome } from './site.js';

const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const unb64 = (t) => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')), u8 = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u8[i] = s.charCodeAt(i); return u8; };
const check = (t) => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193); return (h >>> 0).toString(16).padStart(8, '0'); };
const through = async (u8, stream) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(stream)).arrayBuffer());

export async function pack(type, thing) {
  let u8 = new TextEncoder().encode(JSON.stringify(thing)), how = 'p';                                        // p: plain, z: made smaller
  if (typeof CompressionStream !== 'undefined') { try { const small = await through(u8, new CompressionStream('deflate-raw')); if (small.length < u8.length) { u8 = small; how = 'z'; } } catch { /* an older browser: plain is fine */ } }
  const data = how + b64(u8);
  return `SB${type}1.${data}.${check(data)}~`;
}

// Finds the code anywhere in a pasted message, a link or a file. Resolves with { type: 'L' | 'W', ...what was packed }.
export async function unpack(text) {
  const t = String(text || '').replace(/%7E/gi, '~');
  const m = t.match(/SB([LW])1\.([\s\S]+?)\.([0-9a-f]{8})~/);
  if (!m) throw new Error(/SB[LW]1\./.test(t) ? 'Part of the code is missing. Copy the whole message and try again.' : 'There is no Smart Bible lesson in that text.');
  const data = m[2].replace(/[^A-Za-z0-9_-]/g, '');
  if (check(data) !== m[3]) throw new Error('Part of the code is missing or changed. Copy the whole message and try again.');
  let u8 = unb64(data.slice(1));
  if (data[0] === 'z') { if (typeof DecompressionStream !== 'undefined') { try { u8 = await through(u8, new DecompressionStream('deflate-raw')); } catch { u8 = inflate(u8); } } else u8 = inflate(u8); }
  return { type: m[1], ...JSON.parse(new TextDecoder().decode(u8)) };
}

// A small unpacker for phones whose browser does not bring one (iPhones before iOS 16.4).
export function inflate(src) {
  let pos = 0, bit = 0, hold = 0;
  const out = [];
  const bits = (n) => { while (bit < n) { hold |= src[pos++] << bit; bit += 8; } const v = hold & ((1 << n) - 1); hold >>>= n; bit -= n; return v; };
  const tree = (lengths) => {
    const count = new Array(16).fill(0), next = [], map = new Map();
    for (const l of lengths) count[l]++;
    count[0] = 0;
    for (let i = 1, code = 0; i < 16; i++) { code = (code + count[i - 1]) << 1; next[i] = code; }
    lengths.forEach((l, i) => { if (l) map.set((l << 16) | next[l]++, i); });
    return () => { let code = 0, l = 0; for (;;) { code = (code << 1) | bits(1); l++; const v = map.get((l << 16) | code); if (v !== undefined) return v; if (l > 15) throw new Error('The code is damaged.'); } };
  };
  const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  for (let last = 0; !last;) {
    last = bits(1);
    const kind = bits(2);
    if (kind === 0) { hold = 0; bit = 0; const n = src[pos] | (src[pos + 1] << 8); pos += 4; for (let i = 0; i < n; i++) out.push(src[pos++]); continue; }
    let lit, dist;
    if (kind === 1) { lit = tree([...new Array(144).fill(8), ...new Array(112).fill(9), ...new Array(24).fill(7), ...new Array(8).fill(8)]); dist = tree(new Array(30).fill(5)); }
    else if (kind === 2) {
      const a = bits(5) + 257, b = bits(5) + 1, c = bits(4) + 4, cl = new Array(19).fill(0), all = [];
      for (let i = 0; i < c; i++) cl[[16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15][i]] = bits(3);
      const read = tree(cl);
      while (all.length < a + b) { const v = read(); if (v < 16) all.push(v); else { const [n, x] = v === 16 ? [3 + bits(2), all[all.length - 1]] : v === 17 ? [3 + bits(3), 0] : [11 + bits(7), 0]; for (let i = 0; i < n; i++) all.push(x); } }
      lit = tree(all.slice(0, a)); dist = tree(all.slice(a));
    } else throw new Error('The code is damaged.');
    for (;;) {
      const v = lit();
      if (v === 256) break;
      if (v < 256) { out.push(v); continue; }
      const len = LB[v - 257] + bits(LX[v - 257]), d = dist(), back = DB[d] + bits(DX[d]);
      for (let i = 0; i < len; i++) out.push(out[out.length - back]);
      if (pos > src.length + 8) throw new Error('The code is damaged.');
    }
  }
  return new Uint8Array(out);
}

export const lessonCode = (l, cls = '') => pack('L', { id: l.id, kind: l.kind, title: l.title, data: l.data, due: l.due || null, teacher: S.user.named ? S.user.name : '', cls });
export const workCode = (l, { answers = [], text = '', at = Date.now() }) => pack('W', { lesson: l.id, name: S.user.name, answers, text, at });

export const FITS_QR = 1400;                                       // a longer code makes a QR picture too fine for a phone camera
export const linkFor = (code) => { const home = publicHome(); return home && code.length < 6000 ? `${home}/#/youth?get=${code}` : ''; };

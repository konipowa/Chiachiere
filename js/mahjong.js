// 🀄 Mahjong — il solitario delle tessere: togli le coppie uguali finché il tavolo è vuoto.
// Una tessera è libera se non ha niente sopra e ha libero almeno il lato destro o sinistro.
// Ogni partita è costruita al contrario (togliendo coppie libere) quindi si può SEMPRE finire.
// Fiori e stagioni si accoppiano tra loro anche se il disegno è diverso.

import { TAPPE, tappaDi, dorsoCol } from './mahjong-viaggio.js?v=236';

// ───────── disposizioni (strati dal basso; ogni strato: righe, spostamento in tessere) ─────────
const LAYOUTS = [
  { name: 'Il Molo', layers: [
    { o: [0, 0], r: ['XXXXXX', 'XXXXXX', 'XXXXXX', 'XXXXXX', 'XXXXXX'] },
    { o: [1, 1], r: ['XXXX', 'XXXX', 'XXXX'] },
    { o: [2, 1.5], r: ['XX', 'XX'] },
  ] },
  { name: 'Il Fiore', layers: [
    { o: [0, 0], r: ['..XXXX..', '.XXXXXX.', 'XXXXXXXX', 'XXXXXXXX', 'XXXXXXXX', '.XXXXXX.', '..XXXX..'] },
    { o: [1, 1], r: ['.XXXX.', 'XXXXXX', 'XXXXXX', 'XXXXXX', '.XXXX.'] },
    { o: [2, 2], r: ['XXXX', 'XXXX', 'XXXX'] },
    { o: [2.5, 2.5], r: ['XXX', 'XXX'] },
  ] },
  { name: 'Il Faro', layers: [
    { o: [0, 0], r: ['.XXXX.', 'XXXXXX', 'XXXXXX', 'XXXXXX', 'XXXXXX', 'XXXXXX', 'XXXXXX', '.XXXX.'] },
    { o: [1, 1], r: ['XXXX', 'XXXX', 'XXXX', 'XXXX', 'XXXX', 'XXXX'] },
    { o: [1.5, 2], r: ['XXX', 'XXX', 'XXX', 'XXX'] },
    { o: [2, 3], r: ['XX', 'XX'] },
    { o: [2.5, 3.5], r: ['X'] }, { o: [2.5, 3.5], r: ['X'] },
  ] },
  { name: 'La Barcolana', layers: [
    { o: [0, 0], r: ['XXXXXXXX', 'XXXXXXXX', '.XXXXXX.', 'XXXXXXXX', 'XXXXXXXX', '.XXXXXX.', 'XXXXXXXX', 'XXXXXXXX'] },
    { o: [1, 0.5], r: ['XXXXXX', '.XXXX.', 'XXXXXX', 'XXXXXX', '.XXXX.', 'XXXXXX'] },
    { o: [2, 1.5], r: ['XXXX', 'XXXX', 'XXXX', 'XXXX'] },
    { o: [3, 2.5], r: ['XX', 'XX'] },
  ] },
];
function positions(L) {
  const out = []; L.layers.forEach((ly, z) => ly.r.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === 'X') out.push({ x: x + ly.o[0], y: y + ly.o[1], z }); })));
  if (out.length % 2) out.pop(); return out;
}

// ───────── tessere ─────────
const NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
const KINDS = [
  ...Array.from({ length: 9 }, (_, i) => ({ k: 'c' + (i + 1), m: 'c' + (i + 1) })), // cerchi
  ...Array.from({ length: 9 }, (_, i) => ({ k: 'b' + (i + 1), m: 'b' + (i + 1) })), // bambù
  ...Array.from({ length: 9 }, (_, i) => ({ k: 'n' + (i + 1), m: 'n' + (i + 1) })), // caratteri
  ...['東', '南', '西', '北'].map((w) => ({ k: 'w' + w, m: 'w' + w })),
  { k: 'dr', m: 'dr' }, { k: 'dg', m: 'dg' }, { k: 'dw', m: 'dw' },
  { k: 'f1', m: 'fiore' }, { k: 'f2', m: 'fiore' }, { k: 'f3', m: 'fiore' }, { k: 'f4', m: 'fiore' },
  { k: 's1', m: 'stagione' }, { k: 's2', m: 'stagione' }, { k: 's3', m: 'stagione' }, { k: 's4', m: 'stagione' },
];
const DOT = { 1: [[15, 20]], 2: [[15, 10], [15, 30]], 3: [[7, 8], [15, 20], [23, 32]], 4: [[8, 10], [22, 10], [8, 30], [22, 30]], 5: [[8, 9], [22, 9], [15, 20], [8, 31], [22, 31]],
  6: [[9, 7], [21, 7], [9, 20], [21, 20], [9, 33], [21, 33]], 7: [[6, 6], [15, 10], [24, 14], [9, 24], [21, 24], [9, 34], [21, 34]], 8: [[9, 6], [21, 6], [9, 15], [21, 15], [9, 25], [21, 25], [9, 34], [21, 34]],
  9: [[6, 7], [15, 7], [24, 7], [6, 20], [15, 20], [24, 20], [6, 33], [15, 33], [24, 33]] };
function face(k) {
  const t = k[0], n = +k.slice(1);
  if (t === 'c') { const r = n === 1 ? 9 : n <= 4 ? 5.2 : 4.2, cols = ['#2a7a4b', '#c0392b', '#1f5a9a'];
    return DOT[n].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${cols[(i + n) % 3]}" stroke-width="${n === 1 ? 2.2 : 1.6}"/><circle cx="${x}" cy="${y}" r="${r * 0.42}" fill="${cols[(i + n + 1) % 3]}"/>`).join(''); }
  if (t === 'b') { if (n === 1) return '<text x="15" y="28" font-size="22" text-anchor="middle">🦚</text>';
    const pos = { 2: [[15, 10], [15, 30]], 3: [[15, 10], [9, 30], [21, 30]], 4: [[9, 10], [21, 10], [9, 30], [21, 30]], 5: [[8, 10], [22, 10], [15, 20], [8, 30], [22, 30]], 6: [[7, 10], [15, 10], [23, 10], [7, 30], [15, 30], [23, 30]],
      7: [[15, 6], [7, 20], [15, 20], [23, 20], [7, 33], [15, 33], [23, 33]], 8: [[6, 10], [12, 10], [18, 10], [24, 10], [6, 30], [12, 30], [18, 30], [24, 30]], 9: [[7, 7], [15, 7], [23, 7], [7, 20], [15, 20], [23, 20], [7, 33], [15, 33], [23, 33]] }[n];
    const h = n >= 7 ? 10 : 15;
    return pos.map(([x, y], i) => `<rect x="${x - 2}" y="${y - h / 2}" width="4" height="${h}" rx="2" fill="${(n === 7 && i === 0) || (n === 9 && i % 3 === 1) ? '#c0392b' : '#2a8a4b'}"/><rect x="${x - 2.6}" y="${y - 0.8}" width="5.2" height="1.6" rx=".8" fill="#1d6b38"/>`).join(''); }
  if (t === 'n') return `<text x="15" y="17" font-size="15" font-weight="900" text-anchor="middle" fill="#1d2a4a" font-family="serif">${NUM[n - 1]}</text><text x="15" y="36" font-size="15" font-weight="900" text-anchor="middle" fill="#c0392b" font-family="serif">萬</text>`;
  if (t === 'w') return `<text x="15" y="28" font-size="22" font-weight="900" text-anchor="middle" fill="#1d2a4a" font-family="serif">${k.slice(1)}</text>`;
  if (k === 'dr') return '<text x="15" y="29" font-size="24" font-weight="900" text-anchor="middle" fill="#c0392b" font-family="serif">中</text>';
  if (k === 'dg') return '<text x="15" y="29" font-size="22" font-weight="900" text-anchor="middle" fill="#1e8a4a" font-family="serif">發</text>';
  if (k === 'dw') return '<rect x="6" y="6" width="18" height="28" rx="3" fill="none" stroke="#2f6fd8" stroke-width="2.4"/><rect x="9.5" y="9.5" width="11" height="21" rx="2" fill="none" stroke="#2f6fd8" stroke-width="1"/>';
  const em = { f1: '🌸', f2: '🌻', f3: '🌷', f4: '🪷', s1: '🌱', s2: '☀️', s3: '🍂', s4: '❄️' }[k];
  return `<text x="15" y="29" font-size="21" text-anchor="middle">${em}</text>`;
}

// ───────── geometria: libera / bloccata ─────────
const over = (a, b) => Math.abs(a.x - b.x) < 0.99 && Math.abs(a.y - b.y) < 0.99;
function isFree(t, live) {
  for (const o of live) {
    if (o === t) continue;
    if (o.z === t.z + 1 && over(o, t)) return false;
    if (o.z > t.z + 1 && over(o, t)) return false;
  }
  let L = false, R = false;
  for (const o of live) { if (o === t || o.z !== t.z || Math.abs(o.y - t.y) >= 0.99) continue; if (Math.abs(o.x - (t.x - 1)) < 0.01 || (o.x < t.x && o.x > t.x - 1.01)) L = true; if (Math.abs(o.x - (t.x + 1)) < 0.01 || (o.x > t.x && o.x < t.x + 1.01)) R = true; }
  return !(L && R);
}
// distribuisce le coppie in modo che la partita sia sempre risolvibile
// vicino (0..1): quanto spesso le due tessere di una coppia stanno vicine (più vicine = più facile)
function deal(pos, pairs, R, vicino = null) {
  for (let tries = 0; tries < 80; tries++) {
    const live = pos.map((p) => ({ ...p })), order = [];
    let ok = true;
    while (live.length) {
      const free = live.filter((t) => isFree(t, live)); if (free.length < 2) { ok = false; break; }
      // preferisco togliere dall'alto, così le tessere sotto restano varie
      free.sort((a, b) => b.z - a.z + (R() - 0.5) * 1.6);
      const a = free[0], rest = free.slice(1);
      let b;
      if (vicino == null) b = rest[Math.floor(R() * Math.min(rest.length, 4))];
      else if (R() < vicino) b = rest.reduce((m, t) => (Math.hypot(t.x - a.x, t.y - a.y) + Math.abs(t.z - a.z) < Math.hypot(m.x - a.x, m.y - a.y) + Math.abs(m.z - a.z) ? t : m));
      else b = rest[Math.floor(R() * rest.length)];
      order.push([a, b]); live.splice(live.indexOf(a), 1); live.splice(live.indexOf(b), 1);
    }
    if (!ok) continue;
    const ps = shuffle(pairs, R), out = [];
    order.forEach(([a, b], i) => { out.push({ ...a, k: ps[i][0].k, m: ps[i][0].m }, { ...b, k: ps[i][1].k, m: ps[i][1].m }); });
    return out;
  }
  return null;
}
function makePairs(n, R, quanti = 99) {
  const pairs = [], kinds = shuffle(KINDS.filter((x) => x.m !== 'fiore' && x.m !== 'stagione'), R).slice(0, quanti);
  let i = 0;
  if (n >= 30 && quanti >= 20) { pairs.push([KINDS[34], KINDS[35]], [KINDS[36], KINDS[37]], [KINDS[38], KINDS[39]], [KINDS[40], KINDS[41]]); }
  while (pairs.length < n) { const k = kinds[i++ % kinds.length]; pairs.push([k, k]); }
  return pairs.slice(0, n);
}
function rng(seed) { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h += 0x6d2b79f5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function shuffle(a, R) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// ───────── livelli progressivi (dal 29 in poi) ─────────
// I livelli 1-28 restano com'erano (qualcuno è già arrivato al 28). Dal 29 la difficoltà sale piano:
// più tessere, più strati, più tipi diversi e coppie più lontane; ogni 5 livelli uno «rilassante»,
// ogni 10 una «sfida». Ogni livello è costruito al contrario, quindi si può sempre finire.
const ULTIMO_VECCHIO = 28;
const FORME = [
  ['Piazza Unità', () => true],
  ['Il Rombo del Carso', (x, y, W, H) => Math.abs(x - (W - 1) / 2) / (W / 2) + Math.abs(y - (H - 1) / 2) / (H / 2) <= 1.08],
  ['La Croce di San Giusto', (x, y, W, H) => Math.abs(x - (W - 1) / 2) < W / 5 + 0.6 || Math.abs(y - (H - 1) / 2) < H / 5 + 0.6],
  ['Il Porto', (x, y, W, H) => !(x > 1 && x < W - 2 && y > 1 && y < H - 2) || (y === Math.floor(H / 2))],
  ['Le Onde di Barcola', (x, y, W, H) => !((y % 2 === 1) && (x === 0 || x === W - 1)) && !((y % 3 === 2) && x === Math.floor(W / 2))],
  ['Miramare', (x, y, W, H) => { const cx = (W - 1) / 2, cy = (H - 1) / 2; return ((x - cx) / (W / 2)) ** 2 + ((y - cy) / (H / 2)) ** 2 <= 1.12; }],
  ['Le Due Isole', (x, y, W) => x !== Math.floor(W / 2) && !(W % 2 === 0 && x === W / 2 - 1)],
  ['La Bora', (x, y, W, H) => x >= Math.floor((y / H) * (W / 3))],
  ['Il Molo Audace', (x, y, W, H) => y < 2 || Math.abs(x - (W - 1) / 2) < 1.6],
  ['Opicina', (x, y, W, H) => y >= H - 2 || x % 3 !== 1 || y < 2],
];
function sopra(celle) { // strato superiore a mattoncino: una tessera ogni 4 sotto, spostata di mezza
  const s = new Set(celle.map(([x, y]) => x + ',' + y)), out = [];
  for (const [x, y] of celle) if (s.has(x + 1 + ',' + y) && s.has(x + ',' + (y + 1)) && s.has(x + 1 + ',' + (y + 1))) out.push([x + 0.5, y + 0.5]);
  return out;
}
function sopraDritto(celle) { // strato superiore dritto: le tessere che hanno tutti e 4 i vicini
  const s = new Set(celle.map(([x, y]) => x + ',' + y));
  return celle.filter(([x, y]) => s.has(x - 1 + ',' + y) && s.has(x + 1 + ',' + y) && s.has(x + ',' + (y - 1)) && s.has(x + ',' + (y + 1)));
}
function costruisci(W, H, strati, forma, mattone) {
  let base = []; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (forma(x, y, W, H)) base.push([x, y]);
  const pos = base.map(([x, y]) => ({ x, y, z: 0 })); let cur = base;
  for (let z = 1; z < strati && cur.length; z++) { cur = (mattone && z % 2 === 1 ? sopra : sopraDritto)(cur); cur.forEach(([x, y]) => pos.push({ x, y, z })); }
  if (pos.length % 2) { const top = pos.reduce((m, p, i) => (p.z >= pos[m].z ? i : m), 0); pos.splice(top, 1); }
  return pos;
}
export function parametri(L) {
  const d = L - ULTIMO_VECCHIO, relax = d % 5 === 0 && d % 10 !== 0, sfida = d % 10 === 0;
  // si parte più o meno dalla media dei livelli di prima (circa 80 tessere, 3 strati) e si sale piano
  let tess = Math.min(128, 76 + d * 1.1), strati = Math.min(5, 3 + Math.floor(d / 18));
  if (relax) { tess *= 0.72; strati = Math.max(2, strati - 1); }
  if (sfida) { tess = Math.min(136, tess * 1.1); strati = Math.min(5, strati + 1); }
  return { d, relax, sfida, tess: Math.round(tess), strati, tipi: Math.min(34, 22 + Math.floor(d / 3)), vicino: Math.max(0.15, (relax ? 0.8 : 0.6) - d * 0.006) };
}
function livelloNuovo(L) {
  const P = parametri(L), R = rng('tesserato2-' + L);
  // piccoli buchi simmetrici diversi per ogni livello, così nessun tavolo è uguale a un altro
  const seme = Math.floor(R() * 1e9), buco = (x, y, W) => { const mx = Math.min(x, W - 1 - x); let h = (seme ^ Math.imul(mx + 7, 73856093) ^ Math.imul(y + 3, 19349663)) >>> 0; h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; return (h % 1000) / 1000 < 0.07; };
  const ordine = shuffle(FORME.map((_, i) => i), R), tolleranza = Math.max(6, P.tess * 0.07);
  let scelta = null;
  for (const fi of ordine) {
    const [nome, f] = FORME[fi], forma = (x, y, W, H) => f(x, y, W, H) && !buco(x, y, W);
    let best = null;
    for (let W = 4; W <= 10; W++) for (let H = 4; H <= 10; H++) for (const m of [true, false]) for (const st of [P.strati, P.strati + 1, P.strati + 2]) {
      if (st > 6) continue;
      const pos = costruisci(W, H, st, forma, m), err = Math.abs(pos.length - P.tess) * 2 + Math.abs(W - H * 0.85) * 1.5 + (st - P.strati) * 3;
      if (pos.length >= 24 && (!best || err < best.err)) best = { pos, err, nome };
    }
    if (best && Math.abs(best.pos.length - P.tess) <= tolleranza) { scelta = best; break; }
    if (best && (!scelta || Math.abs(best.pos.length - P.tess) < Math.abs(scelta.pos.length - P.tess))) scelta = best;
  }
  return { lay: { name: scelta.nome + (P.sfida ? ' · 🔥 Sfida' : P.relax ? ' · 😌 Relax' : '') }, pos: scelta.pos, P, R };
}
// ───────── 🧳 il Viaggio: livelli 1-100 a forma della tappa ─────────
// Dentro ogni tappa: il 5° è «rilassante», il 10° è il finale (più strati, coppie più lontane).
function livelloTappa(L) {
  const { t, k } = tappaDi(L), T = TAPPE[t - 1], R = rng('viaggio-' + L), finale = k === 10, relax = k === 5;
  let strati = 2 + Math.floor((t - 1) / 3) + (k >= 7 ? 1 : 0); if (relax) strati = Math.max(2, strati - 1); if (finale) strati++;
  const base = []; T.forma.forEach((riga, y) => [...riga].forEach((c, x) => { if (c === 'X') base.push([x, y]); }));
  // qualche buco diverso per ogni livello, così i 10 tavoli della tappa non sono uguali (mai nel primo e nel finale)
  const buchi = k === 1 || finale ? 0 : 0.04 + (k % 3) * 0.02;
  const celle = base.filter(() => R() >= buchi);
  const P = { tipi: Math.min(34, 14 + Math.floor(L / 3) + (finale ? 4 : 0)), vicino: Math.max(0.15, 0.8 - L * 0.006 - (finale ? 0.12 : relax ? -0.1 : 0)) };
  // gli strati sopra: a turno tengo le tessere che hanno vicini a destra e sinistra, poi sopra e sotto (così anche le forme sottili salgono)
  const erodi = (cur, z) => { const st = new Set(cur.map(([x, y]) => x + ',' + y)); return cur.filter(([x, y]) => (z % 2 ? st.has(x - 1 + ',' + y) && st.has(x + 1 + ',' + y) : st.has(x + ',' + (y - 1)) && st.has(x + ',' + (y + 1)))); };
  const tetto = 56 + 8 * (t - 1) + (finale ? 14 : relax ? -12 : 0); // più o meno quante tessere al massimo
  const pos = (m, st) => { const out = celle.map(([x, y]) => ({ x, y, z: 0 })); let cur = celle; for (let z = 1; z < st && cur.length && out.length < tetto; z++) { cur = m && z === st - 1 && cur.length > 8 ? sopra(cur) : erodi(cur, z); cur.forEach(([x, y]) => out.push({ x, y, z })); } if (out.length % 2) { const top = out.reduce((mm, p, i) => (p.z >= out[mm].z ? i : mm), 0); out.splice(top, 1); } return out; };
  return { lay: { name: `${T.ico} ${T.nome} · ${finale ? '🔥 finale di tappa' : relax ? `${k}/10 · 😌 relax` : `${k}/10`}`, tappa: t, k, finale }, pos: pos(k % 2 === 0, strati), P, R };
}
export function preparaLivello(L) {
  if (tappaDi(L)) {
    const { lay, pos, P, R } = livelloTappa(L);
    let t = deal(pos, makePairs(pos.length / 2, R, P.tipi), R, P.vicino);
    for (let k = 0; !t && k < 6; k++) { const R2 = rng('viaggio-' + L + '-' + k); t = deal(pos, makePairs(pos.length / 2, R2, P.tipi), R2, P.vicino); }
    return { lay, tiles: t };
  }
  if (L <= ULTIMO_VECCHIO) { const lay = LAYOUTS[(L - 1) % LAYOUTS.length], R = rng('mahjong-' + L), pos = positions(lay); return { lay, tiles: deal(pos, makePairs(pos.length / 2, R), R) }; }
  const { lay, pos, P, R } = livelloNuovo(L);
  let t = deal(pos, makePairs(pos.length / 2, R, P.tipi), R, P.vicino);
  for (let k = 0; !t && k < 5; k++) { const R2 = rng('tesserato2-' + L + '-' + k); t = deal(pos, makePairs(pos.length / 2, R2, P.tipi), R2, P.vicino); }
  return { lay, tiles: t };
}
export { deal, isFree, makePairs, positions, LAYOUTS };

const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// ───────── il gioco ─────────
export function startMahjong({ level, onWin, onClose, skin = null, dorso = 'classico' }) {
  const SAVE = 'mahjong-partita', root = document.createElement('div'); root.className = 'mj-root';
  document.body.append(root); document.body.style.overflow = 'hidden';
  root.style.setProperty('--mj-dorso', dorsoCol(dorso));
  let L, lay, tiles, sel = null, hist, secs, timer, shuffles, hints, won = false, combo = 0, lastMatch = 0, scale = 1;
  const TW = 44, TH = 58, DZ = 5; // misure di una tessera e spessore di uno strato
  let PC = null; // skin «Porcellana e Sakura»

  function setup(lvl, fresh) {
    L = lvl; const PL = preparaLivello(L); lay = PL.lay;
    root.style.background = !PC && lay.tappa ? TAPPE[lay.tappa - 1].bg : ''; // 🧳 lo sfondo della tappa
    let sv = null; try { sv = JSON.parse(localStorage.getItem(SAVE)); } catch {}
    if (!fresh && sv && sv.L === L && sv.tiles) { tiles = sv.tiles; secs = sv.secs; shuffles = sv.shuffles; hints = sv.hints; }
    else { tiles = PL.tiles.map((t, i) => ({ ...t, id: i, gone: false })); secs = 0; shuffles = 3; hints = 0; }
    hist = []; sel = null; won = false; build(); save();
    clearInterval(timer); timer = setInterval(() => { if (!won && !document.hidden) { secs++; const e = root.querySelector('.mj-time'); if (e) e.textContent = '⏱ ' + fmt(secs); if (secs % 5 === 0) save(); } }, 1000);
  }
  const save = () => { try { localStorage.setItem(SAVE, JSON.stringify({ L, tiles, secs, shuffles, hints })); } catch {} };
  const live = () => tiles.filter((t) => !t.gone);
  const match = (a, b) => a !== b && a.m === b.m;

  function build() {
    root.innerHTML = `<div class="mj-hud"><button class="mj-b mj-x">✕</button><div class="mj-title"><b>${PC ? '🏺 Porcellana' : lay.tappa ? `🧳 Tappa ${lay.tappa}` : 'Tesserato'}</b><small>Livello ${L} · ${lay.name}</small></div><div class="mj-time">⏱ ${fmt(secs)}</div></div>
      <div class="mj-prog"><i></i><span></span></div><div class="mj-wrap"><div class="mj-board"></div></div><div class="mj-combo"></div>
      <div class="mj-tools"><button class="mj-tool mj-undo">↩️ Annulla</button><button class="mj-tool mj-hint">💡 Aiuto</button><button class="mj-tool mj-shuf">🔀 Mescola <em></em></button></div>`;
    root.querySelector('.mj-x').onclick = close; root.querySelector('.mj-undo').onclick = undo; root.querySelector('.mj-hint').onclick = hint; root.querySelector('.mj-shuf').onclick = () => reshuffle(false);
    const board = root.querySelector('.mj-board');
    const minX = Math.min(...tiles.map((t) => t.x)), minY = Math.min(...tiles.map((t) => t.y)), maxX = Math.max(...tiles.map((t) => t.x)), maxY = Math.max(...tiles.map((t) => t.y)), maxZ = Math.max(...tiles.map((t) => t.z));
    const bw = (maxX - minX + 1) * TW + maxZ * DZ + 8, bh = (maxY - minY + 1) * TH + maxZ * DZ + 10;
    board.style.width = bw + 'px'; board.style.height = bh + 'px';
    tiles.forEach((t) => {
      const e = document.createElement('div'); e.className = 'mj-t'; e.dataset.id = t.id;
      e.style.left = (t.x - minX) * TW + (maxZ - t.z) * DZ + 'px'; e.style.top = (t.y - minY) * TH + (maxZ - t.z) * DZ + 'px';
      e.style.zIndex = t.z * 1000 + Math.round(t.y * 10) * 10 + Math.round(t.x * 2);
      e.innerHTML = `<svg viewBox="0 0 30 40">${face(t.k)}</svg>`;
      e.onclick = () => tap(t); t.el = e; board.append(e);
    });
    fit(); paint(); PC?.monta();
    addEventListener('resize', fit);
  }
  function fit() {
    const wrap = root.querySelector('.mj-wrap'), board = root.querySelector('.mj-board'); if (!wrap || !board) return;
    scale = Math.min(wrap.clientWidth / board.offsetWidth, wrap.clientHeight / board.offsetHeight, 1.6);
    board.style.transform = `translate(-50%, -50%) scale(${scale})`;
  }
  function paint() {
    const lv = live();
    tiles.forEach((t) => { if (!t.el) return; t.el.classList.toggle('gone', t.gone); if (t.gone) return; t.el.classList.toggle('blocked', !isFree(t, lv)); t.el.classList.toggle('sel', sel === t); });
    const done = tiles.length - lv.length; root.querySelector('.mj-prog i').style.width = (done / tiles.length) * 100 + '%';
    root.querySelector('.mj-prog span').textContent = `${lv.length} tessere · ${movesLeft()} coppie libere`;
    root.querySelector('.mj-shuf em').textContent = shuffles; root.querySelector('.mj-shuf').disabled = !shuffles; root.querySelector('.mj-undo').disabled = !hist.length;
  }
  function freePairs() { const lv = live(), fr = lv.filter((t) => isFree(t, lv)), out = []; for (let i = 0; i < fr.length; i++) for (let j = i + 1; j < fr.length; j++) if (match(fr[i], fr[j])) out.push([fr[i], fr[j]]); return out; }
  const movesLeft = () => freePairs().length;
  function tap(t) {
    if (won || t.gone) return;
    if (!isFree(t, live())) { t.el.classList.remove('nope'); void t.el.offsetWidth; t.el.classList.add('nope'); navigator.vibrate?.([10, 30, 10]); PC?.tok(); return; }
    if (!sel) { sel = t; navigator.vibrate?.(6); PC?.tink(); paint(); return; }
    if (sel === t) { sel = null; paint(); return; }
    if (!match(sel, t)) { sel = t; navigator.vibrate?.(6); PC?.tink(); paint(); return; }
    const a = sel, b = t; sel = null; hist.push([a.id, b.id]); a.gone = b.gone = true;
    if (PC) PC.frantuma(a.el, b.el); else { flyAway(a, b); navigator.vibrate?.(14); }
    const now = Date.now(); combo = now - lastMatch < 3500 ? combo + 1 : 1; lastMatch = now;
    if (combo >= 3) { const c = root.querySelector('.mj-combo'); c.textContent = `🔥 Combo ×${combo}`; c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); }
    setTimeout(() => { paint(); save(); after(); }, 30);
  }
  function flyAway(a, b) {
    const ra = a.el.getBoundingClientRect(), rb = b.el.getBoundingClientRect(), mx = (ra.left + rb.left) / 2 + ra.width / 2, my = (ra.top + rb.top) / 2 + ra.height / 2;
    [[a, ra], [b, rb]].forEach(([t, r]) => {
      const g = t.el.cloneNode(true); g.className = 'mj-t mj-ghost'; g.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:9000;margin:0;transform:none`;
      document.body.append(g);
      g.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${mx - r.left - r.width / 2}px,${my - r.top - r.height / 2 - 30}px) scale(1.15) rotate(${t === a ? -8 : 8}deg)`, opacity: 1, offset: 0.6 }, { transform: `translate(${mx - r.left - r.width / 2}px,${my - r.top - r.height / 2 - 40}px) scale(.2)`, opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.3,.8,.4,1)' }).onfinish = () => g.remove();
    });
    setTimeout(() => { for (let i = 0; i < 10; i++) { const s = document.createElement('span'); s.className = 'bo-fly'; s.textContent = ['✨', '⭐', '✦'][i % 3]; s.style.left = mx + 'px'; s.style.top = my - 40 + 'px'; s.style.zIndex = 9001; s.style.setProperty('--dx', (Math.random() - 0.5) * 140 + 'px'); s.style.setProperty('--dy', -30 - Math.random() * 100 + 'px'); document.body.append(s); setTimeout(() => s.remove(), 1200); } }, 320);
  }
  function after() {
    if (!live().length) return win();
    if (!movesLeft()) {
      const p = document.createElement('div'); p.className = 'mj-over';
      p.innerHTML = `<div class="mj-card"><div style="font-size:48px">🤔</div><h2>Nessuna coppia libera</h2><p>${shuffles ? 'Mescola le tessere rimaste: la partita resta sempre risolvibile.' : 'Hai finito i mescolamenti: torna indietro con Annulla o ricomincia il livello.'}</p>${shuffles ? '<button class="btn block mj-go">🔀 Mescola</button>' : ''}<button class="btn plain block mj-back">↩️ Annulla l\'ultima</button><button class="btn plain block mj-re">🔄 Ricomincia</button></div>`;
      root.append(p);
      p.querySelector('.mj-go')?.addEventListener('click', () => { p.remove(); reshuffle(true); });
      p.querySelector('.mj-back').onclick = () => { p.remove(); undo(); };
      p.querySelector('.mj-re').onclick = () => { p.remove(); localStorage.removeItem(SAVE); setup(L, true); };
    }
  }
  function reshuffle(auto) {
    if (!shuffles || won) return; const lv = live(); if (lv.length < 2) return;
    const R = Math.random, byM = {}; lv.forEach((t) => (byM[t.m] = byM[t.m] || []).push(t));
    const pairs = []; Object.values(byM).forEach((g) => { for (let i = 0; i + 1 < g.length; i += 2) pairs.push([{ k: g[i].k, m: g[i].m }, { k: g[i + 1].k, m: g[i + 1].m }]); });
    const d = deal(lv.map((t) => ({ x: t.x, y: t.y, z: t.z, id: t.id })), pairs, R); if (!d) return;
    d.forEach((n) => { const t = tiles.find((x) => x.id === n.id); t.k = n.k; t.m = n.m; t.el.innerHTML = `<svg viewBox="0 0 30 40">${face(t.k)}</svg>`; t.el.classList.remove('shuf'); void t.el.offsetWidth; t.el.classList.add('shuf'); });
    shuffles--; hist = []; sel = null; paint(); save(); navigator.vibrate?.([10, 20, 10, 20, 10]);
  }
  function undo() {
    if (!hist.length || won) return; const [a, b] = hist.pop(); [a, b].forEach((id) => { const t = tiles.find((x) => x.id === id); t.gone = false; t.el.classList.remove('back'); void t.el.offsetWidth; t.el.classList.add('back'); });
    sel = null; paint(); save();
  }
  function hint() {
    if (won) return; const fp = freePairs(); if (!fp.length) return after();
    hints++; const [a, b] = fp[Math.floor(Math.random() * fp.length)];
    [a, b].forEach((t) => { t.el.classList.remove('hint'); void t.el.offsetWidth; t.el.classList.add('hint'); }); save();
  }
  function win() {
    won = true; clearInterval(timer); localStorage.removeItem(SAVE); navigator.vibrate?.([30, 50, 30, 50, 80]); PC?.vittoria();
    for (let k = 0; k < 40; k++) { const s = document.createElement('span'); s.className = 'bo-fly'; s.textContent = ['🎉', '🀄', '✨', '🌸', '🎊'][k % 5]; s.style.left = innerWidth / 2 + 'px'; s.style.top = innerHeight * 0.5 + 'px'; s.style.zIndex = 9001; s.style.setProperty('--dx', (Math.random() - 0.5) * 380 + 'px'); s.style.setProperty('--dy', -80 - Math.random() * 320 + 'px'); s.style.animationDelay = k * 22 + 'ms'; document.body.append(s); setTimeout(() => s.remove(), 1800); }
    const stars = hints === 0 && shuffles === 3 ? 3 : hints <= 2 ? 2 : 1;
    onWin?.(L, secs);
    setTimeout(() => {
      const p = document.createElement('div'); p.className = 'mj-over';
      p.innerHTML = `<div class="mj-card"><div class="mj-stars">${'⭐'.repeat(stars)}${'☆'.repeat(3 - stars)}</div><h2>${PC ? 'Che eleganza! 🌸' : 'Tavolo pulito!'}</h2><p>Livello ${L} · ${lay.name}<br>finito in ${fmt(secs)}${hints ? ` con ${hints} aiut${hints === 1 ? 'o' : 'i'}` : ' senza aiuti'}</p>${lay.finale ? `<div class="mj-timbro"><span>${TAPPE[lay.tappa - 1].ico}</span><small>${TAPPE[lay.tappa - 1].nome.toUpperCase()}</small></div><p><b>Tappa completata!</b> Il timbro e il premio ti aspettano sulla mappa.</p><button class="btn block mj-out">🗺️ Ritira il timbro</button>` : `<button class="btn block mj-next">▶ Livello ${L + 1}</button><button class="btn plain block mj-out">🗺️ Mappa</button>`}</div>`;
      root.append(p); if (p.querySelector('.mj-next')) p.querySelector('.mj-next').onclick = () => { p.remove(); setup(L + 1, true); }; p.querySelector('.mj-out').onclick = close;
    }, 900);
  }
  function close() { PC?.chiudi(); clearInterval(timer); if (!won) save(); removeEventListener('resize', fit); root.remove(); document.body.style.overflow = ''; onClose?.(); }
  if (skin === 'porcellana') import('./mahjong-porcellana.js?v=236').then((m) => { PC = m.creaPorcellana(root); setup(level); }, () => setup(level)); else setup(level);
  window.__mj = { get tiles() { return tiles; }, freePairs, tap: (t) => tap(t) }; // per i test automatici
}

// 🧩 CarCarso — il gioco delle tessere alla triestina (meccanica alla Carcassonne, regole della 3ª edizione).
// Borghi con l'alabarda al posto delle città con lo stemma, strade del Carso, osmize al posto dei monasteri,
// vigneti e landa al posto dei campi. Gli omini sono i "muli".
// Lo stato salva solo tessere, muli, punti e sacchetto: strade, borghi e campi collegati si ricalcolano ogni volta.

const COLS = ['#e74c3c', '#3a7bd5', '#f2c94c', '#27ae60', '#a55ee0'];
const NOMICOL = ['rosso', 'blu', 'giallo', 'verde', 'viola'];
const MULI = 7;
const clone = (s) => JSON.parse(JSON.stringify(s));

/* ─────────── le 24 tessere (orientate a nord) ───────────
   Lati divisi in 3 posti, in senso orario: N 0-1-2, E 3-4-5, S 6-7-8, O 9-10-11 (1, 4, 7, 10 sono i centri).
   Ogni elemento: [tipo, posti, segnaposto x,y, extra]. c = borgo, r = strada, f = campo, m = osmiza.
   Per i campi l'extra è la lista dei borghi (indici) che toccano; per i borghi è l'alabarda (true). */
const T = {
  A: { n: 2, f: [['m', [], 50, 42], ['r', [7], 50, 84], ['f', [0, 1, 2, 3, 4, 5, 6, 8, 9, 10, 11], 16, 16, []]], forma: 'osmiza', strade: [['S', 'm']] },
  B: { n: 4, f: [['m', [], 50, 48], ['f', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], 16, 16, []]], forma: 'osmiza' },
  C: { n: 1, f: [['c', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], 50, 50, true]], borgo: 'tutto' },
  D: { n: 4, f: [['c', [0, 1, 2], 50, 13], ['r', [4, 10], 28, 54], ['f', [3, 11], 74, 36, [0]], ['f', [5, 6, 7, 8, 9], 50, 80, []]], borgo: 'N', strade: [['E', 'O']] },
  E: { n: 5, f: [['c', [0, 1, 2], 50, 13], ['f', [3, 4, 5, 6, 7, 8, 9, 10, 11], 50, 64, [0]]], borgo: 'N' },
  F: { n: 2, f: [['c', [3, 4, 5, 9, 10, 11], 50, 50, true], ['f', [0, 1, 2], 50, 8, [0]], ['f', [6, 7, 8], 50, 92, [0]]], borgo: 'EO' },
  G: { n: 1, f: [['c', [3, 4, 5, 9, 10, 11], 50, 50], ['f', [0, 1, 2], 50, 8, [0]], ['f', [6, 7, 8], 50, 92, [0]]], borgo: 'EO' },
  H: { n: 3, f: [['c', [3, 4, 5], 87, 50], ['c', [9, 10, 11], 13, 50], ['f', [0, 1, 2, 6, 7, 8], 50, 50, [0, 1]]], borgo: 'E+O' },
  I: { n: 2, f: [['c', [0, 1, 2], 50, 13], ['c', [9, 10, 11], 13, 50], ['f', [3, 4, 5, 6, 7, 8], 64, 64, [0, 1]]], borgo: 'N+O' },
  J: { n: 3, f: [['c', [0, 1, 2], 50, 13], ['r', [4, 7], 62, 62], ['f', [5, 6], 87, 87, []], ['f', [8, 9, 10, 11, 3], 28, 56, [0]]], borgo: 'N', strade: [['E', 'S']] },
  K: { n: 3, f: [['c', [0, 1, 2], 50, 13], ['r', [10, 7], 38, 62], ['f', [8, 9], 13, 87, []], ['f', [3, 4, 5, 6, 11], 72, 56, [0]]], borgo: 'N', strade: [['O', 'S']] },
  L: { n: 3, f: [['c', [0, 1, 2], 50, 13], ['r', [4], 82, 54], ['r', [7], 54, 82], ['r', [10], 18, 54], ['f', [3, 11], 28, 36, [0]], ['f', [5, 6], 84, 84, []], ['f', [8, 9], 16, 84, []]], borgo: 'N', strade: [['E', 'x'], ['S', 'x'], ['O', 'x']] },
  M: { n: 2, f: [['c', [0, 1, 2, 9, 10, 11], 24, 24, true], ['f', [3, 4, 5, 6, 7, 8], 72, 72, [0]]], borgo: 'NO' },
  N: { n: 3, f: [['c', [0, 1, 2, 9, 10, 11], 24, 24], ['f', [3, 4, 5, 6, 7, 8], 72, 72, [0]]], borgo: 'NO' },
  O: { n: 2, f: [['c', [0, 1, 2, 9, 10, 11], 22, 22, true], ['r', [4, 7], 67, 67], ['f', [5, 6], 89, 89, []], ['f', [3, 8], 84, 30, [0]]], borgo: 'NO', strade: [['E', 'S', 60]] },
  P: { n: 3, f: [['c', [0, 1, 2, 9, 10, 11], 22, 22], ['r', [4, 7], 67, 67], ['f', [5, 6], 89, 89, []], ['f', [3, 8], 84, 30, [0]]], borgo: 'NO', strade: [['E', 'S', 60]] },
  Q: { n: 1, f: [['c', [0, 1, 2, 3, 4, 5, 9, 10, 11], 50, 34, true], ['f', [6, 7, 8], 50, 90, [0]]], borgo: 'NEO' },
  R: { n: 3, f: [['c', [0, 1, 2, 3, 4, 5, 9, 10, 11], 50, 34], ['f', [6, 7, 8], 50, 90, [0]]], borgo: 'NEO' },
  S: { n: 2, f: [['c', [0, 1, 2, 3, 4, 5, 9, 10, 11], 50, 34, true], ['r', [7], 50, 88], ['f', [6], 80, 92, [0]], ['f', [8], 20, 92, [0]]], borgo: 'NEO', strade: [['S', 'c']] },
  T: { n: 1, f: [['c', [0, 1, 2, 3, 4, 5, 9, 10, 11], 50, 34], ['r', [7], 50, 88], ['f', [6], 80, 92, [0]], ['f', [8], 20, 92, [0]]], borgo: 'NEO', strade: [['S', 'c']] },
  U: { n: 8, f: [['r', [1, 7], 54, 30], ['f', [8, 9, 10, 11, 0], 22, 60, []], ['f', [2, 3, 4, 5, 6], 78, 40, []]], strade: [['N', 'S']] },
  V: { n: 9, f: [['r', [10, 7], 38, 62], ['f', [8, 9], 13, 87, []], ['f', [11, 0, 1, 2, 3, 4, 5, 6], 66, 34, []]], strade: [['O', 'S']] },
  W: { n: 4, f: [['r', [10], 18, 54], ['r', [4], 82, 54], ['r', [7], 54, 82], ['f', [11, 0, 1, 2, 3], 50, 24, []], ['f', [5, 6], 84, 84, []], ['f', [8, 9], 16, 84, []]], strade: [['O', 'x'], ['E', 'x'], ['S', 'x']] },
  X: { n: 1, f: [['r', [1], 54, 18], ['r', [4], 82, 54], ['r', [7], 46, 82], ['r', [10], 18, 46], ['f', [11, 0], 16, 16, []], ['f', [2, 3], 84, 16, []], ['f', [5, 6], 84, 84, []], ['f', [8, 9], 16, 84, []]], strade: [['N', 'x'], ['E', 'x'], ['S', 'x'], ['O', 'x']] },
};
const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // N E S O
const rotSlot = (s, r) => (s + 3 * r) % 12;
const oppSlot = (s) => { const e = Math.floor(s / 3), k = s % 3; return ((e + 2) % 4) * 3 + (2 - k); };
// tipo del lato e (0..3) di una tessera ruotata: c, r o f
function lato(tipo, rot, e) {
  const centro = e * 3 + 1;
  for (const [k, sl] of T[tipo].f) if (k !== 'm' && sl.some((s) => rotSlot(s, rot) === centro)) return k;
  return 'f';
}
const key = (x, y) => x + ',' + y;
const parse = (k) => k.split(',').map(Number);
// coordinate del segnaposto ruotato (100×100)
function rotPt(x, y, r) { for (let i = 0; i < r; i++) [x, y] = [100 - y, x]; return [x, y]; }

/* ─────────── analisi: collega strade, borghi e campi su tutto il tavolo ─────────── */
function analizza(board) {
  const par = new Map(), node = new Map(), info = new Map();
  const find = (a) => { while (par.get(a) !== a) { par.set(a, par.get(par.get(a))); a = par.get(a); } return a; };
  const union = (a, b) => { a = find(a); b = find(b); if (a !== b) par.set(a, b); };
  for (const [k, [tipo, rot]] of Object.entries(board)) {
    T[tipo].f.forEach(([kind, sl], j) => { const id = k + '#' + j; par.set(id, id); info.set(id, { kind, k, j }); for (const s of sl) node.set(k + '@' + rotSlot(s, rot), id); });
  }
  for (const [k, [tipo, rot]] of Object.entries(board)) {
    const [x, y] = parse(k);
    for (let e = 0; e < 4; e++) {
      const nk = key(x + DIR[e][0], y + DIR[e][1]); if (!board[nk]) continue;
      for (let q = 0; q < 3; q++) { const s = e * 3 + q, a = node.get(k + '@' + s), b = node.get(nk + '@' + oppSlot(s)); if (a && b) union(a, b); }
    }
  }
  const G = new Map();
  for (const [id, inf] of info) {
    const r = find(id); if (!G.has(r)) G.set(r, { kind: inf.kind, tiles: new Set(), shields: 0, open: 0, cities: new Set(), parts: [] });
    const g = G.get(r), [tipo, rot] = board[inf.k], [x, y] = parse(inf.k), def = T[tipo].f[inf.j];
    g.tiles.add(inf.k); g.parts.push(id);
    if (inf.kind === 'c' && def[4] === true) g.shields++;
    if (inf.kind === 'c' || inf.kind === 'r') for (const s of def[1]) { if (s % 3 !== 1) continue; const e = Math.floor(rotSlot(s, rot) / 3); if (!board[key(x + DIR[e][0], y + DIR[e][1])]) g.open++; }
    if (inf.kind === 'm') { let n = 0; for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if ((dx || dy) && board[key(x + dx, y + dy)]) n++; g.vicini = n; g.open = 8 - n; }
  }
  // campi: quali borghi toccano
  for (const [id, inf] of info) if (inf.kind === 'f') { const def = T[board[inf.k][0]].f[inf.j]; for (const ci of def[4] || []) G.get(find(id)).cities.add(find(inf.k + '#' + ci)); }
  return { find, G, root: (k, j) => find(k + '#' + j) };
}
// i muli che stanno su ogni gruppo
function muliPer(st, A) { const m = new Map(); for (const mu of st.muli) { const r = A.root(key(mu.x, mu.y), mu.j); if (!m.has(r)) m.set(r, []); m.get(r).push(mu); } return m; }
function valore(g, finale, A) {
  if (g.kind === 'r') return g.tiles.size;
  if (g.kind === 'c') return (g.open === 0 ? 2 : finale ? 1 : 2) * (g.tiles.size + g.shields);
  if (g.kind === 'm') return 1 + g.vicini;
  if (g.kind === 'f') { let n = 0; for (const c of g.cities) if (A.G.get(c)?.open === 0) n++; return 3 * n; }
  return 0;
}
// assegna i punti di un gruppo a chi ha più muli; restituisce [[giocatore, punti]]
const ICO = { c: '🏰', r: '👣', m: '🍷', f: '🍇' }, NOMEG = { c: 'Borgo', r: 'Strada', m: 'Osmiza', f: 'Vigneto' };
function segna(st, q, kind, v) { st.punti[q] += v; if (!st.dett) st.dett = st.punti.map(() => ({ c: 0, r: 0, m: 0, f: 0 })); st.dett[q][kind] = (st.dett[q][kind] || 0) + v; }
// spiegazione chiara di un gruppo: cosa è, quanto vale adesso
function spiega(g, A) {
  if (g.kind === 'r') return { su: `${g.tiles.size} tessere`.replace(/^1 tessere/, '1 tessera'), ora: g.tiles.size, fine: g.tiles.size, chiuso: g.open === 0 };
  if (g.kind === 'c') { const b = g.tiles.size + g.shields; return { su: `${g.tiles.size} tesser${g.tiles.size === 1 ? 'a' : 'e'}${g.shields ? ` + ${g.shields} stemm${g.shields > 1 ? 'i' : 'a'}` : ''}`, ora: 2 * b, fine: b, chiuso: g.open === 0 }; }
  if (g.kind === 'm') return { su: `${g.vicini}/8 tessere attorno`, ora: 9, fine: 1 + g.vicini, chiuso: g.vicini === 8 };
  let n = 0; for (const c of g.cities) if (A.G.get(c)?.open === 0) n++;
  return { su: `${n} borgh${n === 1 ? 'o chiuso' : 'i chiusi'} vicino`, ora: 3 * n, fine: 3 * n, campo: true };
}
function assegna(st, muli, pts) {
  const conta = new Array(st.punti.length).fill(0); muli.forEach((m) => conta[m.p]++);
  const max = Math.max(...conta); if (!max || !pts) return [];
  return conta.map((c, p) => (c === max ? [p, pts] : null)).filter(Boolean);
}

/* ─────────── regole: dove si può mettere una tessera ─────────── */
function posti(board, tipo) {
  const out = [], cand = new Set();
  for (const k of Object.keys(board)) { const [x, y] = parse(k); DIR.forEach(([dx, dy]) => { const nk = key(x + dx, y + dy); if (!board[nk]) cand.add(nk); }); }
  for (const k of cand) {
    const [x, y] = parse(k), rots = [];
    for (let r = 0; r < 4; r++) {
      let ok = true;
      for (let e = 0; e < 4 && ok; e++) { const n = board[key(x + DIR[e][0], y + DIR[e][1])]; if (n && lato(tipo, r, e) !== lato(n[0], n[1], (e + 2) % 4)) ok = false; }
      if (ok) rots.push(r);
    }
    if (rots.length) out.push({ k, x, y, rots });
  }
  return out;
}
// pesca la prossima tessera che si può mettere da qualche parte (le altre si scartano, come da regolamento)
function pesca(st) { while (st.sacco.length) { const t = st.sacco.pop(); if (posti(st.board, t).length) { st.tessera = t; return t; } st.scartate = (st.scartate || 0) + 1; } st.tessera = null; return null; }
// i muli possibili sulla tessera appena messa
function muliPossibili(st, k, p) {
  if ((st.mano[p] ?? MULI) <= 0) return [];
  const A = analizza(st.board), M = muliPer(st, A), [tipo] = st.board[k];
  return T[tipo].f.map((_, j) => j).filter((j) => !(M.get(A.root(k, j)) || []).length);
}
// applica una mossa completa (tessera + mulo eventuale) e fa i conti
function applica(st, p, k, rot, j, nomi) {
  const n = clone(st), tipo = n.tessera;
  n.board[k] = [tipo, rot]; n.ultima = k; n.tessera = null;
  if (j != null && j >= 0) { const [x, y] = parse(k); n.muli.push({ x, y, j, p }); n.mano[p]--; }
  const A = analizza(n.board), M = muliPer(n, A), [x, y] = parse(k), fatti = [], eventi = [];
  // gruppi toccati dalla tessera nuova + osmize attorno
  const toccati = new Set(T[tipo].f.map((_, i) => A.root(k, i)));
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) { const nk = key(x + dx, y + dy); if (n.board[nk]) T[n.board[nk][0]].f.forEach((d, i) => { if (d[0] === 'm') toccati.add(A.root(nk, i)); }); }
  for (const r of toccati) {
    const g = A.G.get(r); if (!g || g.kind === 'f' || g.open > 0) continue;
    const mu = M.get(r) || []; if (!mu.length) { if (g.kind === 'c' && g.tiles.size >= 2) eventi.push({ tipo: 'chiuso', kind: g.kind, tiles: [...g.tiles] }); continue; }
    const pts = valore(g, false, A), vinc = assegna(n, mu, pts);
    vinc.forEach(([q, v]) => segna(n, q, g.kind, v));
    mu.forEach((m) => { n.mano[m.p]++; }); n.muli = n.muli.filter((m) => !mu.includes(m)) ;
    fatti.push({ kind: g.kind, pts, chi: vinc.map(([q]) => q), tiles: [...g.tiles] });
    eventi.push({ tipo: 'punti', kind: g.kind, pts, chi: vinc.map(([q]) => q), tiles: [...g.tiles], at: mu.map((m) => key(m.x, m.y) + '#' + m.j) });
  }
  // cronaca
  const NOMEK = { c: 'un borgo', r: 'una strada', m: 'un\'osmiza' };
  fatti.forEach((f) => n.log.push(`🏁 ${f.chi.map((q) => nomi[q]).join(' e ')} chiude ${NOMEK[f.kind]}: +${f.pts}`));
  n.eventi = eventi; n.mossa = (n.mossa || 0) + 1;
  return n;
}
// punteggio finale: tutto quello che è rimasto aperto + i campi
function finale(st, nomi) {
  const n = clone(st), A = analizza(n.board), M = muliPer(n, A); n.finali = [];
  for (const [r, mu] of M) {
    const g = A.G.get(r); if (!g) continue;
    const pts = valore(g, true, A), vinc = assegna(n, mu, pts);
    vinc.forEach(([q, v]) => segna(n, q, g.kind, v));
    if (pts) n.finali.push({ kind: g.kind, pts, chi: vinc.map(([q]) => q) });
  }
  const tot = (k) => n.finali.filter((f) => f.kind === k).length;
  n.log.push(`🏁 Conti finali: ${tot('f')} vigneti, ${tot('c')} borghi aperti, ${tot('r')} strade, ${tot('m')} osmize.`);
  n.muli = []; n.fine = true;
  return n;
}

/* ─────────── disegno delle tessere (SVG, 100×100) ─────────── */
const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const BORGO = {
  N: 'M0 0H100C82 24 66 30 50 30S18 24 0 0Z',
  EO: 'M0 0C24 16 40 20 50 20S76 16 100 0V100C76 84 60 80 50 80S24 84 0 100Z',
  'E+O': ['M100 0C76 18 70 34 70 50S76 82 100 100Z', 'M0 0C24 18 30 34 30 50S24 82 0 100Z'],
  'N+O': ['M0 0H100C82 24 66 30 50 30S18 24 0 0Z', 'M0 0C24 18 30 34 30 50S24 82 0 100Z'],
  NO: 'M0 0H100C60 30 30 60 0 100Z',
  NEO: 'M0 0H100V100C72 66 28 66 0 100Z',
  tutto: 'M0 0H100V100H0Z',
};
const CASE = { N: [[30, 8], [52, 6], [70, 9], [42, 16], [60, 17]], EO: [[12, 40], [12, 60], [30, 50], [70, 50], [88, 40], [88, 60], [50, 42]], 'E+O': [[84, 30], [86, 56], [80, 76], [14, 30], [12, 56], [18, 76]], 'N+O': [[30, 8], [55, 7], [70, 10], [8, 40], [10, 62]],
  NO: [[12, 12], [32, 10], [54, 8], [10, 34], [26, 28], [8, 56]], NEO: [[16, 14], [40, 12], [64, 14], [86, 18], [20, 38], [80, 40], [50, 30], [36, 50], [64, 50]], tutto: [[16, 16], [40, 14], [64, 16], [86, 20], [18, 44], [82, 46], [30, 72], [56, 80], [80, 74], [50, 50]] };
function svgTessera(tipo) {
  const t = T[tipo], R = rnd(tipo.charCodeAt(0) * 977), parts = [], deco = []; // deco: [x, y, svg] sempre dritti, anche se la tessera è girata
  // campo: verde del Carso con i filari e qualche sasso e sommaco rosso
  parts.push('<rect width="100" height="100" fill="url(#cc-prato)"/>', '<rect width="100" height="100" fill="url(#cc-filari)" opacity=".55"/>', '<rect width="100" height="100" fill="url(#cc-erba)"/>');
  for (let i = 0; i < 5; i++) parts.push(`<ellipse cx="${(8 + R() * 84).toFixed(1)}" cy="${(8 + R() * 84).toFixed(1)}" rx="${(1.6 + R() * 1.6).toFixed(1)}" ry="${(1 + R()).toFixed(1)}" fill="#cfcabb" stroke="#a9a493" stroke-width=".4"/>`);
  for (let i = 0; i < 2; i++) { const x = 10 + R() * 80, y = 10 + R() * 80; parts.push(`<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><ellipse cy="2.6" rx="4.4" ry="1.4" fill="rgba(0,0,0,.18)"/><circle r="3.4" fill="#b8402c"/><circle cx="2.4" cy="-1.6" r="2.4" fill="#d2553a"/><circle cx="-2" cy="-1.2" r="2" fill="#a83524"/><circle cx=".6" cy="-2.6" r="1.2" fill="#e57a52"/></g>`); }
  // muretto a secco del Carso, a pezzi
  if (R() < 0.7) { const y0 = 20 + R() * 60, x0 = 6 + R() * 30, len = 26 + R() * 30; let d = ''; for (let x = x0; x < Math.min(96, x0 + len); x += 3.2) d += `<ellipse cx="${x.toFixed(1)}" cy="${(y0 + Math.sin(x / 7) * 1.5).toFixed(1)}" rx="1.9" ry="1.3" fill="${R() < 0.5 ? '#d9d4c5' : '#c4bfae'}" stroke="#9a9584" stroke-width=".35"/>`; parts.push(`<g opacity=".95">${d}</g>`); }
  // strade
  const C = { N: [50, 0], E: [100, 50], S: [50, 100], O: [0, 50] };
  (t.strade || []).forEach(([a, b, ctl]) => {
    let d;
    if (C[b]) { const [x1, y1] = C[a], [x2, y2] = C[b]; const opp = (a === 'N' && b === 'S') || (a === 'E' && b === 'O'); d = opp ? `M${x1} ${y1}L${x2} ${y2}` : `M${x1} ${y1}Q${ctl || 50} ${ctl || 50} ${x2} ${y2}`; }
    else { const [x1, y1] = C[a], fine = b === 'm' ? [50, 62] : b === 'c' ? [50, 68] : [50, 50]; d = `M${x1} ${y1}L${fine[0]} ${fine[1]}`; }
    parts.push(`<path d="${d}" stroke="rgba(0,0,0,.18)" stroke-width="15" fill="none" transform="translate(0 1.2)"/>`, `<path d="${d}" stroke="#a8946a" stroke-width="13" fill="none"/>`, `<path d="${d}" stroke="#ece2c8" stroke-width="9.6" fill="none"/>`, `<path d="${d}" stroke="#d9cba6" stroke-width="5" fill="none" stroke-dasharray="1.2 2.6" opacity=".9"/>`);
  });
  if ((t.strade || []).some((s) => s[1] === 'x')) deco.push([50, 50, '<g><rect x="-9" y="-9" width="18" height="18" rx="2" fill="#e9e1cc" stroke="#9c8a62" stroke-width="1.2"/><path d="M-10 -9L0 -16L10 -9Z" fill="#c8553a" stroke="#8a3a26" stroke-width=".8"/><rect x="-3" y="-1" width="6" height="8" fill="#6b4a2e"/></g>']);
  // borghi in pietra carsica, tetti rossi
  if (t.borgo) {
    const shapes = [].concat(BORGO[t.borgo]);
    shapes.forEach((d) => parts.push(`<path d="${d}" fill="rgba(0,0,0,.22)" transform="translate(0 2.2)"/>`, `<path d="${d}" fill="url(#cc-pietra)"/>`, `<path d="${d}" fill="none" stroke="#8a7a5a" stroke-width="4.2"/>`, `<path d="${d}" fill="none" stroke="#efe6cf" stroke-width="2.6" stroke-dasharray="3.2 1.6"/>`));
    // campanile nei borghi grandi
    if (['tutto', 'NEO', 'EO', 'NO'].includes(t.borgo)) { const [cx, cy] = { tutto: [32, 30], NEO: [30, 24], EO: [50, 56], NO: [16, 20] }[t.borgo]; deco.push([cx, cy, `<g><rect x="-3.4" y="-12" width="6.8" height="16" fill="#f3ecdb" stroke="#8a7a5a" stroke-width=".6"/><rect x="-1.4" y="-9" width="2.8" height="3.2" fill="#5a4a32"/><path d="M-4.4 -12L0 -19L4.4 -12Z" fill="#7a8a96" stroke="#4a5560" stroke-width=".5"/></g>`]); }
    (CASE[t.borgo] || []).forEach(([x, y], i) => { const w = 9 + (i % 3) * 1.5; deco.push([x, y, `<g><rect x="${-w / 2}" y="-2" width="${w}" height="7" fill="#f3ecdb" stroke="#8a7a5a" stroke-width=".5"/><path d="M${-w / 2 - 1} -2L0 ${-7 - (i % 2)}L${w / 2 + 1} -2Z" fill="${['#c8553a', '#b94a30', '#d46a44'][i % 3]}" stroke="#7a3320" stroke-width=".5"/><rect x="-1.2" y="1" width="2.4" height="3" fill="#5a7da8"/></g>`]); });
    if (t.f.some((f) => f[0] === 'c' && f[4] === true)) { const c = t.f.find((f) => f[0] === 'c' && f[4] === true); const sx = c[2] + 13, sy = c[3] - 6; deco.push([sx, sy, `<g transform="scale(.9)"><path d="M-8 -9H8V1Q8 9 0 12Q-8 9 -8 1Z" fill="#d22630" stroke="#fff" stroke-width="1.4"/><path d="M0 -7V9M-4 -4Q0 -7 4 -4M-3.5 -4L-4.5 -1M3.5 -4L4.5 -1M-2 2H2" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round"/><path d="M-2 -6L0 -9L2 -6" fill="#fff"/></g>`]); }
  }
  // osmiza: casa in pietra con la frasca
  if (t.forma === 'osmiza') deco.push([50, 46, `<g><ellipse cx="0" cy="15" rx="22" ry="5" fill="rgba(0,0,0,.18)"/><rect x="-16" y="-6" width="32" height="20" fill="#efe6cf" stroke="#8a7a5a" stroke-width="1"/><path d="M-19 -6L0 -20L19 -6Z" fill="#c8553a" stroke="#7a3320" stroke-width="1"/><rect x="-4" y="3" width="8" height="11" fill="#6b4a2e"/><rect x="-13" y="0" width="6" height="6" fill="#5a7da8"/><rect x="7" y="0" width="6" height="6" fill="#5a7da8"/>
    <path d="M21 14V-14" stroke="#6b4a2e" stroke-width="1.6"/><path d="M21 -12q-6 2 -8 7q4 -1 8 -2z M21 -8q6 2 7 8q-4 -2 -7 -3z M21 -4q-5 3 -6 8q3 -2 6 -3z" fill="#3f8f3a"/><path d="M14 -16l7 -2v4z" fill="#c22"/>
    <rect x="-28" y="10" width="12" height="2" fill="#8a5a32"/><rect x="-27" y="12" width="1.4" height="5" fill="#8a5a32"/><rect x="-18" y="12" width="1.4" height="5" fill="#8a5a32"/><circle cx="-24" cy="8.6" r="1.6" fill="#f3ecdb"/><circle cx="-20" cy="8.6" r="1.4" fill="#8a2a3a"/></g>`]);
  return { base: parts.join(''), deco };
}
const DEFS = `<defs>
  <linearGradient id="cc-prato" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9fcb62"/><stop offset="1" stop-color="#7fb24c"/></linearGradient>
  <pattern id="cc-filari" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)"><path d="M0 4H8" stroke="#5f9a3a" stroke-width="1.6" stroke-dasharray="2 1.4"/></pattern>
  <linearGradient id="cc-luce" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient>
  <linearGradient id="cc-lucemulo" x1="0" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset=".35" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>
  <pattern id="cc-erba" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M2 6l1 -3l1 3M9 12l1 -3l1 3M6 2l.8 -2l.8 2" stroke="#4f8a30" stroke-width=".7" fill="none" opacity=".55"/><circle cx="12" cy="4" r=".8" fill="#f2e27a" opacity=".7"/></pattern>
  <pattern id="cc-pietra" width="12" height="8" patternUnits="userSpaceOnUse"><rect width="12" height="8" fill="#e6dcc4"/><path d="M0 4H12M6 0V4M0 4V8M12 4V8" stroke="#cbbd9c" stroke-width=".7"/></pattern>
</defs>`;
const BEVEL = '<rect width="100" height="100" fill="url(#cc-luce)"/><path d="M.8 99.2V.8H99.2" stroke="rgba(255,255,255,.55)" stroke-width="1.6" fill="none"/><path d="M99.2 .8V99.2H.8" stroke="rgba(0,0,0,.35)" stroke-width="1.6" fill="none"/>';
const CACHE = {};
// tavolo in legno scuro, disegnato una volta sola
let LEGNO = null;
function legno() {
  if (LEGNO) return LEGNO;
  const W = 512, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  const R = rnd(4242), assi = 4, ah = H / assi;
  for (let a = 0; a < assi; a++) {
    const y0 = a * ah, tono = [[74, 44, 26], [62, 36, 21], [82, 50, 30], [68, 40, 24]][a];
    x.fillStyle = `rgb(${tono})`; x.fillRect(0, y0, W, ah);
    // venature
    for (let i = 0; i < 130; i++) {
      const yy = y0 + R() * ah, amp = 1 + R() * 4, f = 0.004 + R() * 0.01, ph = R() * 9, chiaro = R() < 0.5;
      x.strokeStyle = chiaro ? `rgba(176,122,78,${0.10 + R() * 0.22})` : `rgba(18,8,3,${0.15 + R() * 0.3})`; x.lineWidth = 0.6 + R() * 1.8;
      x.beginPath(); for (let px = 0; px <= W; px += 8) { const py = yy + Math.sin(px * f + ph) * amp + Math.sin(px * f * 3.1 + ph) * amp * 0.3; px ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
    }
    // un nodo ogni tanto
    if (R() < 0.8) { const nx = 60 + R() * (W - 120), ny = y0 + ah * (0.3 + R() * 0.4); for (let r = 12; r > 1; r -= 2) { x.strokeStyle = `rgba(25,12,5,${0.12 + (12 - r) * 0.02})`; x.lineWidth = 1.2; x.beginPath(); x.ellipse(nx, ny, r * 2.2, r * 0.8, 0, 0, Math.PI * 2); x.stroke(); } }
    // fessura tra le assi
    x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(0, y0, W, 2); x.fillStyle = 'rgba(255,220,170,.08)'; x.fillRect(0, y0 + 2, W, 1);
  }
  LEGNO = c.toDataURL('image/jpeg', 0.85); return LEGNO;
}
function tesseraEl(h, tipo, rot, extra = '') {
  if (!CACHE[tipo]) CACHE[tipo] = svgTessera(tipo);
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('class', 'cc-t' + (extra ? ' ' + extra : ''));
  const { base, deco } = CACHE[tipo], a = rot * Math.PI / 2, co = Math.round(Math.cos(a)), si = Math.round(Math.sin(a));
  // il terreno gira, case/campanili/stemmi/osmize restano dritti (si sposta solo il punto)
  const su = deco.slice().map(([x, y, g]) => [50 + (x - 50) * co - (y - 50) * si, 50 + (x - 50) * si + (y - 50) * co, g]).sort((p, q) => p[1] - q[1]);
  s.innerHTML = `<g transform="rotate(${rot * 90} 50 50)">${base}</g>` + su.map(([x, y, g]) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">${g}</g>`).join('') + BEVEL;
  return s;
}
const MULO_D = 'M12 2.5a3.6 3.6 0 0 1 3.6 3.6c0 1.2-.6 2.3-1.5 2.9 2.7.6 6.6 1.8 7.4 3.2.6 1-1 1.7-3.4 1.4l1.3 6.4c.2 1-.5 1.5-1.5 1.5h-3.6L12 16.6 9.7 21.5H6.1c-1 0-1.7-.5-1.5-1.5l1.3-6.4c-2.4.3-4-.4-3.4-1.4.8-1.4 4.7-2.6 7.4-3.2-.9-.6-1.5-1.7-1.5-2.9A3.6 3.6 0 0 1 12 2.5z';
const MULO = (col, sdraiato) => `<svg viewBox="-2 -1 28 27" class="cc-mulo${sdraiato ? ' giu' : ''}"><ellipse cx="13" cy="23" rx="10" ry="2.4" fill="rgba(0,0,0,.35)"/><path d="${MULO_D}" fill="${col}" transform="translate(1.3 1.6)"/><path d="${MULO_D}" fill="rgba(0,0,0,.45)" transform="translate(1.3 1.6)"/><path d="${MULO_D}" fill="${col}"/><path d="${MULO_D}" fill="url(#cc-lucemulo)" stroke="rgba(0,0,0,.5)" stroke-width=".8" stroke-linejoin="round"/><path d="M9.4 4.2a3 3 0 0 1 3.4-1.1" stroke="rgba(255,255,255,.8)" stroke-width="1" fill="none" stroke-linecap="round"/></svg>`;

/* ─────────── computer: prova ogni posto, rotazione e mulo, e sceglie il meglio ─────────── */
function stima(st, p) {
  const A = analizza(st.board), M = muliPer(st, A), pot = new Array(st.punti.length).fill(0), fine = st.sacco.length < 12;
  for (const [r, mu] of M) {
    const g = A.G.get(r); if (!g) continue;
    let v = g.kind === 'r' ? g.tiles.size * 0.9 : g.kind === 'c' ? (g.tiles.size + g.shields) * (g.open <= 1 ? 1.8 : 1.3) : g.kind === 'm' ? 1 + g.vicini * 0.95 : (() => { let n = 0; for (const c of g.cities) n += A.G.get(c)?.open === 0 ? 3 : 1.2; return n * (fine ? 1 : 0.7); })();
    assegna(st, mu, v).forEach(([q, x]) => { pot[q] += x; });
  }
  const tot = st.punti.map((s, q) => s + pot[q] + (st.mano[q] || 0) * (fine ? 0.5 : 2.6) - ((st.mano[q] || 0) === 0 ? 4 : 0));
  const altri = tot.filter((_, q) => q !== p); return tot[p] - (altri.length ? Math.max(...altri) * 0.55 + (altri.reduce((a, b) => a + b, 0) / altri.length) * 0.25 : 0);
}
function miglioreMossa(st, p, livello) {
  const tipo = st.tessera, cand = posti(st.board, tipo); let best = null;
  const rumore = livello === 'facile' ? 6 : livello === 'difficile' ? 0.3 : 2;
  for (const c of cand) for (const r of c.rots) {
    const prova = clone(st); prova.board[c.k] = [tipo, r];
    const opzioni = [-1, ...muliPossibili(prova, c.k, p)];
    for (const j of opzioni) {
      if (j >= 0 && T[tipo].f[j][0] === 'f' && st.sacco.length > 40 && livello !== 'difficile') continue; // i contadini meglio più avanti
      const n = applica(st, p, c.k, r, j, []); const v = stima(n, p) + Math.random() * rumore;
      if (!best || v > best.v) best = { v, k: c.k, r, j };
    }
  }
  return best;
}

/* ─────────── il modulo per il tavolo della cerchia ─────────── */
function nuovoSacco() { const s = []; for (const [t, d] of Object.entries(T)) for (let i = 0; i < d.n; i++) s.push(t); for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; } return s; }
async function gioca(ctx, k, rot, j) {
  const g = ctx.g, p = g.players.indexOf(ctx.me), nomi = g.players.map((id) => ctx.person(id).username);
  let n = applica(g.state, p, k, rot, j, nomi);
  pesca(n);
  if (!n.tessera) { n = finale(n, nomi); const max = Math.max(...n.punti), w = n.punti.indexOf(max); return ctx.move(n, null, { status: 'finita', winner: n.punti.filter((x) => x === max).length > 1 ? null : g.players[w], result: n.punti.join('-') }); }
  return ctx.move(n, ctx.nextAfter(ctx.me));
}
const NOMI_EL = { c: 'nel borgo', r: 'sulla strada', m: 'nell\'osmiza', f: 'nel vigneto (contadino)' };

export default {
  kind: 'carcarso', name: 'CarCarso', emoji: '🧩', min: 2, max: 5,
  desc: 'Il gioco delle tessere alla triestina: costruite insieme il Carso, con borghi, strade, osmize e vigneti, e piazzate i vostri muli per fare punti.',
  rules: [
    '🧩 A turno peschi una tessera e la attacchi al Carso: i lati devono combaciare (strada con strada, borgo con borgo, prato con prato). Si illuminano solo i posti giusti; tocca la tessera per girarla.',
    '🧍 Dopo averla messa puoi mettere uno dei tuoi 7 muli su un elemento di quella tessera, se non c\'è già un mulo su quella strada, borgo, osmiza o vigneto.',
    '🛤️ Strada chiusa: 1 punto per tessera. 🏰 Borgo chiuso: 2 punti per tessera e 2 per ogni alabarda. 🍷 Osmiza circondata da 8 tessere: 9 punti. Chi ha più muli prende i punti (a pari merito tutti) e i muli tornano a casa.',
    '🏁 Finite le tessere: strade e osmize aperte valgono 1 punto per tessera, i borghi aperti 1 per tessera e 1 per alabarda. I contadini nei vigneti fanno 3 punti per ogni borgo chiuso che toccano.',
    '🏆 Vince chi ha più punti.',
  ],
  color: (s, pid, i) => COLS[i],
  badge: (s, pid, i) => `${s.punti[i]} pt · 🧍${s.mano[i]}`,
  initialState(players) {
    const st = { board: { '0,0': ['D', 0] }, sacco: nuovoSacco(), muli: [], mano: players.map(() => MULI), punti: players.map(() => 0), dett: players.map(() => ({ c: 0, r: 0, m: 0, f: 0 })), log: ['🧩 Si parte dal Molo: la prima tessera è già sul tavolo.'], tessera: null, ultima: '0,0' };
    // la D di partenza non è nel sacco
    const i = st.sacco.indexOf('D'); st.sacco.splice(i, 1);
    pesca(st); return st;
  },
  async bot(ctx, level) {
    const g = ctx.g, p = g.players.indexOf(ctx.me), st = g.state;
    if (!st.tessera) return;
    const m = miglioreMossa(st, p, level || 'normale'); if (!m) return;
    await gioca(ctx, m.k, m.r, m.j);
  },
  view(el, ctx) {
    const { h } = ctx, g = ctx.g, s = g.state, me = ctx.me, myTurn = ctx.myTurn(), mi = g.players.indexOf(me), ui = ctx.ui;
    ui.zoom = ui.zoom || 1; ui.pan = ui.pan || null;
    if (ui.mossa !== s.mossa) { ui.mossa = s.mossa; ui.scelta = null; ui.fase = 'posto'; ui.centra = true; }
    const tipo = s.tessera, cand = myTurn && tipo ? posti(s.board, tipo) : [];
    const keys = Object.keys(s.board).map(parse), xs = keys.map((k) => k[0]), ys = keys.map((k) => k[1]);
    const minX = Math.min(...xs) - 1, maxX = Math.max(...xs) + 1, minY = Math.min(...ys) - 1, maxY = Math.max(...ys) + 1, TS = 84;
    const W = (maxX - minX + 1) * TS, H = (maxY - minY + 1) * TS;
    const tav = h('div', { class: 'cc-tavolo', style: `background-image:radial-gradient(ellipse at 50% 40%, rgba(255,200,140,.10), rgba(0,0,0,.45) 95%),url(${legno()})` }), piano = h('div', { class: 'cc-piano', style: `width:${W}px;height:${H}px` });
    const at = (x, y) => `left:${(x - minX) * TS}px;top:${(y - minY) * TS}px;width:${TS}px;height:${TS}px`;
    const A = analizza(s.board), M = muliPer(s, A);
    // evidenzia i gruppi appena chiusi
    const lampo = new Set(); (s.eventi || []).forEach((e) => e.tiles.forEach((t) => lampo.add(t)));
    for (const [k, [t, r]] of Object.entries(s.board).sort((a, b) => { const p = parse(a[0]), q = parse(b[0]); return p[1] - q[1] || p[0] - q[0]; })) {
      const [x, y] = parse(k), box = h('div', { class: 'cc-cella' + (k === s.ultima ? ' ultima' : '') + (lampo.has(k) && k !== s.ultima ? ' lampo' : ''), style: at(x, y) });
      box.append(tesseraEl(h, t, r)); piano.append(box);
    }
    for (const mu of s.muli) {
      const [t, r] = s.board[key(mu.x, mu.y)], d = T[t].f[mu.j], [px, py] = rotPt(d[2], d[3], r);
      const rg = A.root(key(mu.x, mu.y), mu.j), gr = A.G.get(rg), sp = gr && spiega(gr, A), val = gr ? (gr.kind === 'c' ? sp.ora : sp.fine) : 0;
      const m = h('button', { class: 'cc-mulo-box' + (ui.focus?.r === rg ? ' on' : ''), style: `left:${(mu.x - minX) * TS + (px / 100) * TS}px;top:${(mu.y - minY) * TS + (py / 100) * TS}px`, onclick: (e) => { e.stopPropagation(); ui.focus = ui.focus?.r === rg ? null : { r: rg, prova: false }; ctx.rerender(); } });
      m.innerHTML = MULO(COLS[mu.p], d[0] === 'f'); m.append(h('span', { class: 'cc-tag', style: `--c:${COLS[mu.p]}` }, `${ICO[d[0]]}${val}`)); piano.append(m);
    }
    // punti appena fatti, che salgono
    (ui.popVisto === s.mossa ? [] : (s.eventi || [])).filter((e) => e.tipo === 'punti').forEach((e) => { const [x, y] = parse(e.at[0].split('#')[0]); e.chi.forEach((q, i) => { const b = h('div', { class: 'cc-pop', style: `left:${(x - minX) * TS + TS / 2 + i * 18}px;top:${(y - minY) * TS}px;--c:${COLS[q]}` }, `+${e.pts} ${ICO[e.kind] || ''}`); piano.append(b); }); });
    // posti dove si può mettere la tessera
    const fase = ui.fase || 'posto';
    if (myTurn && tipo && fase === 'posto') cand.forEach((c) => {
      const b = h('button', { class: 'cc-posto' + (ui.scelta?.k === c.k ? ' scelto' : ''), style: at(c.x, c.y), onclick: () => {
        if (ui.scelta?.k === c.k) { const i = c.rots.indexOf(ui.scelta.r); ui.scelta.r = c.rots[(i + 1) % c.rots.length]; } else ui.scelta = { k: c.k, r: c.rots[0], rots: c.rots };
        navigator.vibrate?.(6); ctx.rerender(); } });
      if (ui.scelta?.k === c.k) b.append(tesseraEl(h, tipo, ui.scelta.r, 'fantasma'));
      piano.append(b);
    });
    if (myTurn && fase === 'mulo' && ui.scelta) {
      const [x, y] = parse(ui.scelta.k), box = h('div', { class: 'cc-cella fantasma-ok', style: at(x, y) }); box.append(tesseraEl(h, tipo, ui.scelta.r)); piano.append(box);
      const prova = clone(s); prova.board[ui.scelta.k] = [tipo, ui.scelta.r];
      const AP = analizza(prova.board);
      muliPossibili(prova, ui.scelta.k, mi).forEach((j) => {
        const d = T[tipo].f[j], [px, py] = rotPt(d[2], d[3], ui.scelta.r), rj = AP.root(ui.scelta.k, j);
        const b = h('button', { class: 'cc-slot cc-k-' + d[0] + (ui.mulo === j ? ' on' : ''), title: NOMI_EL[d[0]], style: `left:${(x - minX) * TS + (px / 100) * TS}px;top:${(y - minY) * TS + (py / 100) * TS}px;--c:${COLS[mi]}`, onclick: () => { ui.mulo = ui.mulo === j ? null : j; ui.focus = ui.mulo == null ? null : { r: rj, prova: true }; ctx.rerender(); } });
        b.innerHTML = MULO(COLS[mi], d[0] === 'f'); b.append(h('span', { class: 'cc-tag sl' }, ICO[d[0]]));
        piano.append(b);
      });
    }
    // zona evidenziata: tutte le tessere del gruppo scelto, col colore di chi lo comanda
    let scheda = null;
    if (ui.focus) {
      const prova = ui.focus.prova && ui.scelta ? Object.assign(clone(s), { board: { ...s.board, [ui.scelta.k]: [tipo, ui.scelta.r] }, muli: [...s.muli, ...(ui.mulo != null ? [{ ...Object.fromEntries([['x', parse(ui.scelta.k)[0]], ['y', parse(ui.scelta.k)[1]]]), j: ui.mulo, p: mi }] : [])] }) : s;
      const AF = prova === s ? A : analizza(prova.board), gr = AF.G.get(ui.focus.r);
      if (!gr) ui.focus = null; else {
        const chi = muliPer(prova, AF).get(ui.focus.r) || [], conta = g.players.map((_, q) => chi.filter((m) => m.p === q).length), mx = Math.max(0, ...conta), cap = conta.map((c, q) => (c === mx && mx ? q : -1)).filter((q) => q >= 0);
        const col = cap.length === 1 ? COLS[cap[0]] : '#fff';
        for (const tk of gr.tiles) { const [x, y] = parse(tk); piano.append(h('div', { class: 'cc-zona', style: at(x, y) + `;--c:${col}` })); }
        const sp = spiega(gr, AF), nomi = cap.map((q) => ctx.person(g.players[q]).username).join(' e ');
        const righe = sp.campo ? [`A fine partita: ${sp.fine} pt (3 per ogni borgo chiuso che tocca)`] : gr.kind === 'm' ? [`Se ha tutte le 8 tessere attorno: 9 pt`, `A fine partita: ${sp.fine} pt (1 + una per tessera attorno)`] : gr.kind === 'c' ? [`Se lo chiudi: ${sp.ora} pt`, `Se resta aperto a fine partita: ${sp.fine} pt`] : [`Se la chiudi: ${sp.ora} pt`, `Anche aperta, a fine partita: ${sp.fine} pt`];
        scheda = h('div', { class: 'cc-scheda', style: `--c:${col}` },
          h('button', { class: 'cc-x', onclick: () => { ui.focus = null; ctx.rerender(); } }, '✕'),
          h('b', {}, `${ICO[gr.kind]} ${NOMEG[gr.kind]}${nomi ? ' di ' + nomi : ''}`), h('small', {}, sp.su + (conta.filter((c) => c).length > 1 ? ' · conteso!' : '')), righe.map((r) => h('div', {}, r)));
      }
    }
    // spiegazione dei punti, sempre a portata
    const legenda = ui.leg ? h('div', { class: 'cc-legenda', onclick: () => { ui.leg = false; ctx.rerender(); } },
      h('b', {}, 'Come si fanno i punti'),
      h('div', {}, h('span', {}, '🏰'), h('p', {}, h('b', {}, 'Borgo chiuso: '), '2 pt per tessera e per stemma. Aperto a fine partita: 1.')),
      h('div', {}, h('span', {}, '🛤️'), h('p', {}, h('b', {}, 'Strada: '), '1 pt per tessera, chiusa o no.')),
      h('div', {}, h('span', {}, '🍷'), h('p', {}, h('b', {}, 'Osmiza: '), 'circondata da 8 tessere = 9 pt. A fine partita 1 + una per tessera attorno.')),
      h('div', {}, h('span', {}, '🍇'), h('p', {}, h('b', {}, 'Vigneto (mulo sdraiato): '), 'resta lì fino alla fine, 3 pt per ogni borgo chiuso che tocca.')),
      h('div', {}, h('span', {}, '🧍'), h('p', {}, 'Il mulo torna a casa quando chiudi la sua zona. Se in una zona ci sono più muli, vince chi ne ha di più (pari = punti a tutti).')),
      h('small', {}, 'Tocca un mulo sul tavolo per vedere la sua zona e quanto vale.')) : null;
    ui.popVisto = s.mossa;
    tav.append(piano);
    // centra sul tavolo la prima volta, poi ricorda dove eri
    requestAnimationFrame(() => {
      // se il tavolo è cresciuto a sinistra/in alto, sposta la vista per non saltare
      if (ui.pan && ui.pan.minX !== minX) { ui.pan.x -= (ui.pan.minX - minX) * TS * ui.zoom; ui.pan.minX = minX; } if (ui.pan && ui.pan.minY !== minY) { ui.pan.y -= (ui.pan.minY - minY) * TS * ui.zoom; ui.pan.minY = minY; }
      // dopo ogni mossa, se l'ultima tessera è fuori vista, ricentra
      if (ui.pan && ui.centra && s.ultima) { const r0 = parse(s.ultima), cx = ((r0[0] - minX) * TS + TS / 2) * ui.zoom + ui.pan.x, cy = ((r0[1] - minY) * TS + TS / 2) * ui.zoom + ui.pan.y; if (cx < 70 || cy < 70 || cx > tav.clientWidth - 70 || cy > tav.clientHeight - 70) ui.pan = null; }
      ui.centra = false;
      if (!ui.pan) { const r0 = s.ultima ? parse(s.ultima) : [0, 0]; ui.pan = { x: tav.clientWidth / 2 - ((r0[0] - minX) * TS + TS / 2) * ui.zoom, y: tav.clientHeight / 2 - ((r0[1] - minY) * TS + TS / 2) * ui.zoom, minX, minY }; }
      piano.style.transform = `translate(${ui.pan.x}px,${ui.pan.y}px) scale(${ui.zoom})`;
    });
    // trascina per spostarti, due dita per lo zoom
    const pts = new Map(); let base = null;
    tav.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, [e.clientX, e.clientY]); base = { pan: { ...ui.pan }, zoom: ui.zoom, pts: new Map(pts), mosso: false }; });
    tav.addEventListener('pointermove', (e) => {
      if (!pts.has(e.pointerId) || !base) return; pts.set(e.pointerId, [e.clientX, e.clientY]);
      const a = [...pts.values()], b0 = [...base.pts.values()];
      if (a.length === 1 && b0.length === 1) { const dx = a[0][0] - b0[0][0], dy = a[0][1] - b0[0][1]; if (Math.abs(dx) + Math.abs(dy) > 6) base.mosso = true; if (base.mosso) { ui.pan.x = base.pan.x + dx; ui.pan.y = base.pan.y + dy; } }
      else if (a.length >= 2 && b0.length >= 2) { base.mosso = true; const d1 = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), d0 = Math.hypot(b0[0][0] - b0[1][0], b0[0][1] - b0[1][1]) || 1; const z = Math.min(2.4, Math.max(0.35, base.zoom * d1 / d0)); const r = tav.getBoundingClientRect(), cx = (a[0][0] + a[1][0]) / 2 - r.left, cy = (a[0][1] + a[1][1]) / 2 - r.top; ui.pan.x = cx - (cx - base.pan.x) * (z / base.zoom); ui.pan.y = cy - (cy - base.pan.y) * (z / base.zoom); ui.zoom = z; }
      piano.style.transform = `translate(${ui.pan.x}px,${ui.pan.y}px) scale(${ui.zoom})`;
    });
    const su = (e) => { pts.delete(e.pointerId); if (!pts.size) base = null; };
    tav.addEventListener('pointerup', su); tav.addEventListener('pointercancel', su);
    tav.addEventListener('click', (e) => { if (base?.mosso) { e.stopPropagation(); e.preventDefault(); } }, true);
    tav.addEventListener('wheel', (e) => { e.preventDefault(); const z = Math.min(2.4, Math.max(0.35, ui.zoom * (e.deltaY < 0 ? 1.1 : 0.9))); const r = tav.getBoundingClientRect(), cx = e.clientX - r.left, cy = e.clientY - r.top; ui.pan.x = cx - (cx - ui.pan.x) * (z / ui.zoom); ui.pan.y = cy - (cy - ui.pan.y) * (z / ui.zoom); ui.zoom = z; piano.style.transform = `translate(${ui.pan.x}px,${ui.pan.y}px) scale(${ui.zoom})`; }, { passive: false });
    const zoomBtn = (f) => () => { const z = Math.min(2.4, Math.max(0.35, ui.zoom * f)), cx = tav.clientWidth / 2, cy = tav.clientHeight / 2; ui.pan.x = cx - (cx - ui.pan.x) * (z / ui.zoom); ui.pan.y = cy - (cy - ui.pan.y) * (z / ui.zoom); ui.zoom = z; piano.style.transform = `translate(${ui.pan.x}px,${ui.pan.y}px) scale(${ui.zoom})`; };

    // barra in basso: tessera pescata e comandi
    const punti = h('div', { class: 'cc-punti' }, g.players.map((pid, i) => h('div', { class: 'cc-pg' + (g.turn === pid ? ' on' : ''), style: `--c:${COLS[i]}` }, h('i', {}), h('b', {}, s.punti[i]), h('span', { class: 'cc-mano' }, `🧍×${s.mano[i]}`))));
    let barra;
    if (g.status !== 'in_corso') {
      const ordine = g.players.map((pid, i) => [pid, i]).sort((a, b) => s.punti[b[1]] - s.punti[a[1]]);
      barra = h('div', { class: 'cc-fine' }, h('b', {}, '🏁 Classifica finale'), ordine.map(([pid, i], pos) => h('div', { class: 'cc-cl', style: `--c:${COLS[i]}` }, h('span', {}, ['🥇', '🥈', '🥉', '4°', '5°'][pos]), h('i', {}), h('b', {}, ctx.person(pid).username), h('span', { class: 'cc-dt' }, s.dett ? ['c', 'r', 'm', 'f'].map((k) => `${ICO[k]}${s.dett[i]?.[k] || 0}`).join(' ') : ''), h('em', {}, `${s.punti[i]} punti`))));
    } else if (!myTurn) {
      barra = h('div', { class: 'cc-barra' }, h('div', { class: 'cc-pesca' }, tipo ? tesseraEl(h, tipo, 0) : ''), h('div', { class: 'cc-msg' }, h('b', {}, `⏳ Tocca a ${ctx.person(g.turn).username}`), h('small', {}, `${s.sacco.length + (tipo ? 1 : 0)} tessere ancora da mettere`)));
    } else if (fase === 'posto') {
      barra = h('div', { class: 'cc-barra' },
        h('div', { class: 'cc-pesca', onclick: () => { if (ui.scelta) { const i = ui.scelta.rots.indexOf(ui.scelta.r); ui.scelta.r = ui.scelta.rots[(i + 1) % ui.scelta.rots.length]; ctx.rerender(); } } }, tesseraEl(h, tipo, ui.scelta?.r || 0)),
        h('div', { class: 'cc-msg' }, h('b', {}, ui.scelta ? 'Tocca ancora per girarla' : '👆 Scegli dove metterla'), h('small', {}, ui.scelta ? (ui.scelta.rots.length > 1 ? `${ui.scelta.rots.length} modi possibili qui` : 'Qui va solo così') : `Si illuminano i posti giusti · ${s.sacco.length + 1} tessere rimaste`)),
        h('button', { class: 'cc-ok', disabled: !ui.scelta, onclick: () => { ui.fase = 'mulo'; ui.mulo = null; ctx.rerender(); } }, '✓'));
    } else {
      barra = h('div', { class: 'cc-barra' },
        h('button', { class: 'cc-indietro', onclick: () => { ui.fase = 'posto'; ctx.rerender(); } }, '↩'),
        h('div', { class: 'cc-msg' }, h('b', {}, s.mano[mi] ? (ui.mulo != null ? `Mulo ${NOMI_EL[T[tipo].f[ui.mulo][0]]}` : '🧍 Vuoi mettere un mulo?') : 'Non hai più muli liberi'), h('small', {}, s.mano[mi] ? 'Tocca un cerchio sulla tessera, oppure conferma senza' : 'Tornano quando chiudi qualcosa')),
        h('button', { class: 'cc-ok', onclick: async (e) => { e.currentTarget.disabled = true; const sc = ui.scelta, j = ui.mulo; ui.scelta = null; ui.fase = 'posto'; ui.mulo = null; await gioca(ctx, sc.k, sc.r, j); } }, ui.mulo != null ? '✓ 🧍' : '✓'));
    }
    const zoom = h('div', { class: 'cc-zoom' }, h('button', { onclick: zoomBtn(1.25) }, '+'), h('button', { onclick: zoomBtn(0.8) }, '−'), h('button', { onclick: () => { ui.pan = null; ui.zoom = 1; ctx.rerender(); } }, '◎'), h('button', { class: 'cc-qm', onclick: () => { ui.leg = !ui.leg; ctx.rerender(); } }, '?'));
    const svgDefs = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svgDefs.setAttribute('class', 'cc-defs'); svgDefs.innerHTML = DEFS;
    el.replaceChildren(svgDefs, h('div', { class: 'cc-wrap' }, tav, zoom, scheda, legenda), barra);
    if (s.eventi?.length && ui.visti !== s.mossa) { ui.visti = s.mossa; const mio = (s.eventi || []).some((e) => e.tipo === 'punti' && e.chi.includes(mi)); if (mio) navigator.vibrate?.([20, 40, 20]); }
  },
  // usato da tavolo.js quando il turno viene saltato: si scarta la tessera e passa la mano
  skip(state, ctx) { const n = clone(state); pesca(n); return { state: n, turn: ctx.nextAfter(ctx.g.turn) }; },
};
export const _test = { T, posti, analizza, applica, finale, pesca, miglioreMossa, nuovoSacco, muliPossibili };

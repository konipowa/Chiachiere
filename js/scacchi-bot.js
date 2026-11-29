// 🤖 Il computer di Chiacchiere per gli scacchi: alfa-beta con tabelle dei pezzi e catture "tranquille".
// Gira in un Web Worker (così lo schermo non si blocca); se il worker non parte, si usa direttamente.
import { Chess } from './vendor/chess.js';

export const LIVELLI_BOT = [
  { id: 1, nome: 'Principiante', emoji: '🐣', depth: 1, noise: 180, random: 0.25, ms: 400 },
  { id: 2, nome: 'Facile', emoji: '🙂', depth: 2, noise: 70, random: 0.05, ms: 700 },
  { id: 3, nome: 'Medio', emoji: '😎', depth: 3, noise: 20, random: 0, ms: 1500 },
  { id: 4, nome: 'Difficile', emoji: '🧠', depth: 5, noise: 0, random: 0, ms: 2600 },
];

const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
// tabelle dal punto di vista del bianco (riga 0 = ottava traversa)
const PST = {
  p: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
  n: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
  b: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
  r: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
  q: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
  k: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
  ke: [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50],
};

// valutazione dal punto di vista di chi deve muovere
function evaluate(c) {
  const b = c.board();
  let mat = 0, score = 0;
  for (const row of b) for (const p of row) if (p && p.type !== 'p' && p.type !== 'k') mat += VAL[p.type];
  const endgame = mat <= 1600;
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const p = b[r][f]; if (!p) continue;
    const idx = p.color === 'w' ? r * 8 + f : (7 - r) * 8 + f;
    const t = p.type === 'k' && endgame ? 'ke' : p.type;
    const v = VAL[p.type] + PST[t][idx];
    score += p.color === 'w' ? v : -v;
  }
  return c.turn() === 'w' ? score : -score;
}

const MATE = 100000;
function order(moves) {
  return moves.sort((a, b) => score(b) - score(a));
  function score(m) { return (m.captured ? 10 * VAL[m.captured] - VAL[m.piece] + 1000 : 0) + (m.promotion ? 800 : 0) + (m.san.includes('+') ? 50 : 0); }
}

export function bestMove(fen, levelId = 3) {
  const L = LIVELLI_BOT.find((l) => l.id === levelId) || LIVELLI_BOT[2];
  const c = new Chess(fen);
  const root = c.moves({ verbose: true });
  if (!root.length) return null;
  if (L.random && Math.random() < L.random) { const m = root[Math.floor(Math.random() * root.length)]; return { from: m.from, to: m.to, promotion: m.promotion }; }
  const deadline = Date.now() + L.ms;
  let nodes = 0, stop = false;

  function quiesce(alpha, beta, qd) {
    const stand = evaluate(c);
    if (stand >= beta) return beta;
    if (alpha < stand) alpha = stand;
    if (qd <= 0) return alpha;
    const caps = order(c.moves({ verbose: true }).filter((m) => m.captured || m.promotion));
    for (const m of caps) {
      c.move(m); const s = -quiesce(-beta, -alpha, qd - 1); c.undo();
      if (s >= beta) return beta;
      if (s > alpha) alpha = s;
    }
    return alpha;
  }
  function search(depth, alpha, beta, ply) {
    if ((++nodes & 255) === 0 && Date.now() > deadline) stop = true;
    if (stop) return 0;
    const moves = c.moves({ verbose: true });
    if (!moves.length) return c.inCheck() ? -MATE + ply : 0;
    if (c.isDraw()) return 0;
    if (depth <= 0) return quiesce(alpha, beta, L.depth >= 3 ? 4 : 1);
    for (const m of order(moves)) {
      c.move(m); const s = -search(depth - 1, -beta, -alpha, ply + 1); c.undo();
      if (stop) return 0;
      if (s >= beta) return beta;
      if (s > alpha) alpha = s;
    }
    return alpha;
  }

  // approfondimento iterativo: tiene il risultato dell'ultima profondità completata
  let ordered = order(root), scores = null;
  for (let d = 1; d <= L.depth; d++) {
    const res = [];
    for (const m of ordered) {
      c.move(m); const s = -search(d - 1, -MATE, MATE, 1); c.undo();
      if (stop) break;
      res.push([m, s]);
    }
    if (stop && d > 1) break;
    if (res.length === ordered.length) { scores = res; ordered = res.slice().sort((a, b) => b[1] - a[1]).map((x) => x[0]); }
    if (stop) break;
  }
  if (!scores) scores = ordered.map((m) => [m, 0]);
  // un po' di "umanità" ai livelli bassi: rumore sui punteggi
  const pick = scores.map(([m, s]) => [m, s + (Math.abs(s) > MATE / 2 ? 0 : (Math.random() * 2 - 1) * L.noise)]).sort((a, b) => b[1] - a[1])[0][0];
  return { from: pick.from, to: pick.to, promotion: pick.promotion };
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = (e) => { const { fen, level, id } = e.data; self.postMessage({ id, move: bestMove(fen, level) }); };
}

// Generatore dei livelli di Friend Founder (stile "Queens"): griglia N×N divisa in N zone colorate.
// Soluzione: un amico per riga, uno per colonna, uno per zona, e due amici non si toccano mai (neanche in diagonale).
// Ogni livello ha UNA sola soluzione: lo verifico con un risolutore a maschere di bit.

export function rng(seed) { let h = 1779033703 ^ seed.length; for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); } return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }

// conta le soluzioni (si ferma a `limit`)
export function solve(N, reg, limit = 2, out = null, diff = null, avoid = null) {
  let count = 0; const cols = new Array(N);
  const go = (r, colMask, regMask, prevCol) => {
    if (r === N) { count++; if (out && count === 1) out.push(...cols); if (diff && !diff.length && (!avoid || cols.some((c, i) => c !== avoid[i]))) diff.push(...cols); return count >= limit; }
    for (let c = 0; c < N; c++) {
      if (colMask & (1 << c)) continue; if (prevCol >= 0 && Math.abs(prevCol - c) <= 1) continue;
      const g = reg[r * N + c]; if (regMask & (1 << g)) continue;
      cols[r] = c; if (go(r + 1, colMask | (1 << c), regMask | (1 << g), c)) return true;
    }
    return false;
  };
  go(0, 0, 0, -1); return count;
}

function queens(N, R) { // permutazione con colonne vicine distanti almeno 2
  for (let t = 0; t < 500; t++) {
    const cols = []; const used = new Set(); let ok = true;
    for (let r = 0; r < N; r++) { const opts = [...Array(N).keys()].filter((c) => !used.has(c) && (r === 0 || Math.abs(c - cols[r - 1]) > 1)); if (!opts.length) { ok = false; break; } const c = opts[Math.floor(R() * opts.length)]; cols.push(c); used.add(c); }
    if (ok) return cols;
  }
  return null;
}
function grow(N, cols, R) { // zone che crescono a caso partendo da ogni amico
  const reg = new Array(N * N).fill(-1), front = [];
  cols.forEach((c, r) => { reg[r * N + c] = r; front.push(r * N + c); });
  let left = N * N - N;
  while (left > 0) {
    const i = Math.floor(R() * front.length), cell = front[i], g = reg[cell], x = cell % N, y = (cell / N) | 0;
    const nb = [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N && reg[b * N + a] < 0);
    if (!nb.length) { front.splice(i, 1); continue; }
    const [a, b] = nb[Math.floor(R() * nb.length)]; reg[b * N + a] = g; front.push(b * N + a); left--;
  }
  return reg;
}
// sposta una casella di confine in una zona vicina (senza spezzare la zona di partenza) per eliminare soluzioni extra
function connected(N, reg, g) {
  const cells = []; reg.forEach((v, i) => v === g && cells.push(i)); if (!cells.length) return false;
  const seen = new Set([cells[0]]), st = [cells[0]];
  while (st.length) { const c = st.pop(), x = c % N, y = (c / N) | 0; for (const [a, b] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) { const k = b * N + a; if (a >= 0 && b >= 0 && a < N && b < N && reg[k] === g && !seen.has(k)) { seen.add(k); st.push(k); } } }
  return seen.size === cells.length;
}
export function generate(N, seed) {
  const R = rng(seed);
  for (let tries = 0; tries < 400; tries++) {
    const cols = queens(N, R); if (!cols) continue;
    const reg = grow(N, cols, R), sol = new Set(cols.map((c, r) => r * N + c));
    // ritocchi mirati: prendo una seconda soluzione e sposto una sua casella in una zona vicina.
    // La soluzione vera resta valida, quella in più si rompe (due amici nella stessa zona).
    for (let fix = 0; fix < 80; fix++) {
      const other = []; const n = solve(N, reg, 2, null, other, cols); if (n === 1) return { N, reg, sol: cols };
      if (!other.length) break;
      const cand = shuffle(other.map((c, r) => r * N + c).filter((k) => !sol.has(k)), R);
      let moved = false;
      for (const cell of cand) {
        const x = cell % N, y = (cell / N) | 0, from = reg[cell];
        if (reg.filter((v) => v === from).length < 2) continue;
        for (const [a, b] of shuffle([[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]], R)) {
          if (a < 0 || b < 0 || a >= N || b >= N || reg[b * N + a] === from) continue;
          reg[cell] = reg[b * N + a];
          if (connected(N, reg, from)) { moved = true; break; } reg[cell] = from;
        }
        if (moved) break;
      }
      if (!moved) break;
    }
  }
  return null;
}
const shuffle = (a, R) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const sizeFor = (lvl) => (lvl <= 3 ? 5 : lvl <= 8 ? 6 : lvl <= 15 ? 7 : lvl <= 25 ? 8 : 9);

// 🧱 Mattoncini: i pezzi cadono, completa le righe.
import { txt, sfx } from './core.js';

const COLS = 10, ROWS = 20, C = 9, BX = 6, BY = 30;
const SHAPES = {
  I: [[0, 1], [1, 1], [2, 1], [3, 1]], O: [[1, 0], [2, 0], [1, 1], [2, 1]], T: [[1, 0], [0, 1], [1, 1], [2, 1]],
  S: [[1, 0], [2, 0], [0, 1], [1, 1]], Z: [[0, 0], [1, 0], [1, 1], [2, 1]], J: [[0, 0], [0, 1], [1, 1], [2, 1]], L: [[2, 0], [0, 1], [1, 1], [2, 1]],
};
const COL = { I: '#3fd0ff', O: '#ffd23f', T: '#c56bff', S: '#4cd964', Z: '#ff4d6d', J: '#4d7cff', L: '#ff9f3f' };
const GRAV = [48, 43, 38, 33, 28, 23, 18, 13, 8, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2];
const POINTS = [0, 40, 100, 300, 1200];

function shade(hex, k) { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }
function block(ctx, x, y, col, s = C) {
  ctx.fillStyle = shade(col, 0.55); ctx.fillRect(x, y, s, s);
  ctx.fillStyle = col; ctx.fillRect(x, y, s - 1, s - 1);
  ctx.fillStyle = shade(col, 1.35); ctx.fillRect(x, y, s - 1, 1); ctx.fillRect(x, y, 1, s - 1);
  ctx.fillStyle = shade(col, 0.75); ctx.fillRect(x + 2, y + 2, s - 5, s - 5);
  ctx.fillStyle = col; ctx.fillRect(x + 3, y + 3, s - 7, s - 7);
}
const rotate = (cells, n) => {
  // ruota dentro un quadrato 4x4 (I) o 3x3 (gli altri)
  const size = cells.some(([x, y]) => x === 3 || y === 3) ? 4 : 3;
  let c = cells;
  for (let i = 0; i < ((n % 4) + 4) % 4; i++) c = c.map(([x, y]) => [size - 1 - y, x]);
  return c;
};

export default {
  id: 'blocchi', name: 'Mattoncini', color: '#3fd0ff', w: 160, h: 220, brand: 'MATTONCINI',
  buttons: { a: 'GIRA', b: 'GIÙ!' },
  help: ['◀ ▶ SPOSTA   ▼ SCENDE', 'A GIRA   B FA CADERE', 'COMPLETA LE RIGHE!'].map((s) => s.replace('◀ ▶', '<>').replace('▼', 'V')),
  drawTitle(ctx, cab) {
    const f = cab.frame, ks = Object.keys(SHAPES);
    for (let i = 0; i < 6; i++) {
      const k = ks[i % 7], x = 10 + i * 24, y = ((f * 0.6 + i * 50) % 260) - 30;
      for (const [cx, cy] of SHAPES[k]) block(ctx, x + cx * 6, y + cy * 6, COL[k], 6);
    }
  },
  create(cab) {
    const grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    let bag = [], cur, next, score = 0, lines = 0, level = 0, fall = 0, das = 0, clearing = null, dead = false, deadT = 0, lockT = 0, frames = 0;
    const take = () => { if (!bag.length) { bag = Object.keys(SHAPES); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } } return bag.pop(); };
    const cellsOf = (p, r = p.r, x = p.x, y = p.y) => rotate(SHAPES[p.k], r).map(([cx, cy]) => [x + cx, y + cy]);
    const fits = (p, r, x, y) => cellsOf(p, r, x, y).every(([cx, cy]) => cx >= 0 && cx < COLS && cy < ROWS && (cy < 0 || !grid[cy][cx]));
    function spawn() {
      cur = { k: next || take(), r: 0, x: 3, y: -1 }; next = take();
      if (!fits(cur, cur.r, cur.x, cur.y)) { dead = true; cab.shake = 6; sfx.boom(); }
    }
    function lock() {
      for (const [x, y] of cellsOf(cur)) { if (y < 0) { dead = true; sfx.boom(); return; } grid[y][x] = COL[cur.k]; }
      sfx.drop();
      const full = grid.map((r, i) => (r.every(Boolean) ? i : -1)).filter((i) => i >= 0);
      if (full.length) { clearing = { rows: full, t: 0 }; full.length === 4 ? sfx.power() : sfx.line(); if (full.length === 4) cab.shake = 5; }
      else spawn();
    }
    const clock = () => { const t = Math.floor(frames / 60); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
    spawn();
    return {
      step(inp) {
        if (dead) { if (++deadT === 70) cab.gameOver(score, `${lines} righe in ${clock()}`); return; }
        frames++;
        if (clearing) {
          if (++clearing.t >= 22) {
            for (const r of clearing.rows) { grid.splice(r, 1); grid.unshift(Array(COLS).fill(null)); }
            const n = clearing.rows.length; score += POINTS[n] * (level + 1); lines += n;
            const nl = Math.floor(lines / 10); if (nl > level) { level = nl; sfx.coin(); }
            clearing = null; spawn();
          }
          return;
        }
        // spostamento con ripetizione automatica
        const dx = inp.held.left ? -1 : inp.held.right ? 1 : 0;
        if (inp.hit('left') || inp.hit('right')) das = 0;
        if (dx && (das === 0 || (das > 10 && das % 3 === 0))) { if (fits(cur, cur.r, cur.x + dx, cur.y)) { cur.x += dx; sfx.move(); } }
        das = dx ? das + 1 : 0;
        if (inp.hit('a') || inp.hit('up')) {
          const r = (cur.r + 1) % 4;
          for (const k of [0, -1, 1, -2, 2]) if (fits(cur, r, cur.x + k, cur.y)) { cur.r = r; cur.x += k; sfx.turn(); break; }
        }
        if (inp.hit('b')) { let d = 0; while (fits(cur, cur.r, cur.x, cur.y + 1)) { cur.y++; d++; } score += d * 2; cab.shake = 2; lock(); return; }
        const g = inp.held.down ? 2 : GRAV[Math.min(level, GRAV.length - 1)];
        if (++fall >= g) {
          fall = 0;
          if (fits(cur, cur.r, cur.x, cur.y + 1)) { cur.y++; lockT = 0; if (inp.held.down) score += 1; }
          else if (++lockT > 1) { lockT = 0; lock(); }
        }
      },
      draw(ctx) {
        const { w, h } = cab;
        ctx.fillStyle = '#10102a'; ctx.fillRect(0, 0, w, h);
        // mattoni sullo sfondo
        ctx.fillStyle = '#17173a';
        for (let y = 0; y < h; y += 8) for (let x = (y / 8) % 2 ? -8 : 0; x < w; x += 16) ctx.fillRect(x + 1, y + 1, 14, 6);
        txt(ctx, 'MATTONCINI', w / 2, 8, { a: 'center', size: 8, c: '#3fd0ff' });
        // pozzo
        ctx.fillStyle = '#5a5a8a'; ctx.fillRect(BX - 3, BY - 3, COLS * C + 6, ROWS * C + 6);
        ctx.fillStyle = '#05050f'; ctx.fillRect(BX, BY, COLS * C, ROWS * C);
        ctx.fillStyle = '#0d0d22'; for (let x = 1; x < COLS; x++) ctx.fillRect(BX + x * C, BY, 1, ROWS * C);
        for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
          const c = grid[y][x]; if (!c) continue;
          if (clearing?.rows.includes(y)) { if (Math.floor(clearing.t / 3) % 2 === 0) { ctx.fillStyle = '#fff'; ctx.fillRect(BX + x * C, BY + y * C, C, C); } else block(ctx, BX + x * C, BY + y * C, c); }
          else block(ctx, BX + x * C, BY + y * C, dead ? '#55556a' : c);
        }
        if (!clearing && !dead && cur) {
          // ombra di dove cadrà
          let gy = cur.y; while (fits(cur, cur.r, cur.x, gy + 1)) gy++;
          ctx.fillStyle = 'rgba(255,255,255,.14)';
          for (const [x, y] of cellsOf(cur, cur.r, cur.x, gy)) if (y >= 0) ctx.fillRect(BX + x * C + 1, BY + y * C + 1, C - 2, C - 2);
          for (const [x, y] of cellsOf(cur)) if (y >= 0) block(ctx, BX + x * C, BY + y * C, COL[cur.k]);
        }
        // pannello
        const px = BX + COLS * C + 8, pw = w - px - 4;
        const box = (y, hh, label) => { ctx.fillStyle = '#5a5a8a'; ctx.fillRect(px - 1, y - 1, pw + 2, hh + 2); ctx.fillStyle = '#05050f'; ctx.fillRect(px, y, pw, hh); txt(ctx, label, px + pw / 2, y + 4, { a: 'center', size: 5, c: '#8890c0' }); };
        box(BY, 40, 'PROSSIMO');
        if (next) { const cs = SHAPES[next], mw = Math.max(...cs.map(([x]) => x)) + 1, mh = Math.max(...cs.map(([, y]) => y)) + 1, s = 7;
          for (const [x, y] of cs) block(ctx, px + pw / 2 - (mw * s) / 2 + x * s, BY + 24 - (mh * s) / 2 + y * s, COL[next], s); }
        box(BY + 48, 24, 'PUNTI'); txt(ctx, String(score).padStart(6, '0'), px + pw / 2, BY + 60, { a: 'center', size: 6, c: '#ffd23f' });
        box(BY + 78, 24, 'RIGHE'); txt(ctx, lines, px + pw / 2, BY + 90, { a: 'center', size: 6 });
        box(BY + 108, 24, 'LIVELLO'); txt(ctx, level + 1, px + pw / 2, BY + 120, { a: 'center', size: 6, c: '#4cd964' });
        box(BY + 138, 24, 'TEMPO'); txt(ctx, clock(), px + pw / 2, BY + 150, { a: 'center', size: 6, c: '#3fd0ff' });
      },
    };
  },
};

// 🔴 Quattro in fila: fai cadere i gettoni, vince chi ne allinea 4.
import { discSVG } from './pezzi.js?v=117';
const C = 7, R = 6, COLS = ['#e74c3c', '#f2c94c'];
const clone = (s) => JSON.parse(JSON.stringify(s));
function winLine(grid, who) {
  const at = (r, c) => (r >= 0 && r < R && c >= 0 && c < C ? grid[r * C + c] : null);
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const cells = [0, 1, 2, 3].map((k) => [r + dr * k, c + dc * k]);
    if (cells.every(([a, b]) => at(a, b) === who)) return cells.map(([a, b]) => a * C + b);
  }
  return null;
}
async function play(ctx, c) {
  const s = ctx.g.state, me = ctx.me, mi = ctx.g.players.indexOf(me);
  const n = clone(s); let r = R - 1; while (r >= 0 && n.grid[r * C + c] != null) r--; if (r < 0) return;
  n.grid[r * C + c] = mi; n.last = r * C + c; navigator.vibrate?.(12);
  const w = winLine(n.grid, mi);
  if (w) { n.win = w; return ctx.move(n, null, { status: 'finita', winner: me, result: 'quattro' }); }
  if (n.grid.every((x) => x != null)) return ctx.move(n, null, { status: 'finita', result: 'patta' });
  await ctx.move(n, ctx.nextAfter(me));
}
// 🤖 negamax con potatura alfa-beta: conta le finestre di 4 caselle ancora aperte
const ORDER = [3, 2, 4, 1, 5, 0, 6];
function score(grid, p) {
  let sc = 0; const at = (r, c) => grid[r * C + c];
  for (let r = 0; r < R; r++) if (at(r, 3) === p) sc += 3;
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const er = r + dr * 3, ec = c + dc * 3; if (er >= R || ec < 0 || ec >= C) continue;
    let mine = 0, theirs = 0; for (let k = 0; k < 4; k++) { const v = at(r + dr * k, c + dc * k); if (v === p) mine++; else if (v != null) theirs++; }
    if (!theirs) sc += [0, 1, 5, 40, 0][mine]; else if (!mine) sc -= [0, 1, 6, 60, 0][theirs];
  }
  return sc;
}
function negamax(grid, p, depth, a, b) {
  const cols = ORDER.filter((c) => grid[c] == null);
  if (!cols.length) return 0;
  if (depth === 0) return score(grid, p);
  let best = -Infinity;
  for (const c of cols) {
    let r = R - 1; while (grid[r * C + c] != null) r--;
    grid[r * C + c] = p;
    const v = winLine(grid, p) ? 100000 + depth : -negamax(grid, 1 - p, depth - 1, -b, -a);
    grid[r * C + c] = null;
    if (v > best) best = v; if (v > a) a = v; if (a >= b) break;
  }
  return best;
}
function bestCol(grid, p, depth) {
  let best = -Infinity, pick = [];
  for (const c of ORDER.filter((c) => grid[c] == null)) {
    let r = R - 1; while (grid[r * C + c] != null) r--;
    grid[r * C + c] = p; const v = winLine(grid, p) ? 1e6 : -negamax(grid, 1 - p, depth - 1, -Infinity, Infinity); grid[r * C + c] = null;
    if (v > best) { best = v; pick = [c]; } else if (v === best) pick.push(c);
  }
  return pick[Math.floor(Math.random() * pick.length)];
}
export default {
  kind: 'forza', name: 'Quattro in fila', emoji: '🔴', min: 2, max: 2,
  desc: 'Fai cadere i gettoni nelle colonne: vince chi ne mette 4 in fila, in orizzontale, verticale o diagonale.',
  rules: ['A turno scegli una colonna: il gettone cade fino in fondo.', 'Vince chi allinea 4 gettoni del suo colore. Se la griglia si riempie è patta.'],
  color: (s, pid, i) => COLS[i],
  async bot(ctx, level) {
    const grid = ctx.g.state.grid.slice(), p = ctx.g.players.indexOf(ctx.me);
    const free = [...Array(C).keys()].filter((c) => grid[c] == null);
    const c = level === 'facile' && Math.random() < 0.5 ? free[Math.floor(Math.random() * free.length)] : bestCol(grid, p, level === 'difficile' ? 7 : level === 'facile' ? 2 : 4);
    await play(ctx, c);
  },
  initialState() { return { grid: Array(C * R).fill(null), log: [] }; },
  view(el, ctx) {
    const { h } = ctx, g = ctx.g, s = g.state, me = ctx.me, myTurn = ctx.myTurn(), mi = g.players.indexOf(me);
    const win = s.win || [];
    const board = h('div', { class: 'f4-board' });
    for (let c = 0; c < C; c++) {
      const colEl = h('button', { class: 'f4-col', disabled: !myTurn || s.grid[c] != null, onclick: () => drop(c) });
      for (let r = 0; r < R; r++) { const v = s.grid[r * C + c], i = r * C + c; const cell = h('span', { class: 'f4-cell' + (v != null ? ' on' : '') + (win.includes(i) ? ' win' : '') + (s.last === i ? ' last' : ''), style: v != null ? `--fc:${COLS[v]}; --fall:${r + 1}` : '' }); if (v != null) cell.innerHTML = discSVG(COLS[v]); colEl.append(cell); }
      board.append(colEl);
    }
    el.replaceChildren(
      h('div', { class: 'cq-phase' + (myTurn ? ' me' : '') }, g.status !== 'in_corso' ? '' : myTurn ? '👇 Tocca una colonna' : `⏳ Tocca a ${ctx.person(g.turn).username}`),
      board,
      h('div', { class: 'f4-legend' }, g.players.map((p, i) => h('span', {}, h('i', { style: `background:${COLS[i]}` }), ctx.person(p).username))));
    const drop = (c) => play(ctx, c);
  },
};

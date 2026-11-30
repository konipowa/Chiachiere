// 🔴 Quattro in fila: fai cadere i gettoni, vince chi ne allinea 4.
import { discSVG } from './pezzi.js?v=60';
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
export default {
  kind: 'forza', name: 'Quattro in fila', emoji: '🔴', min: 2, max: 2,
  desc: 'Fai cadere i gettoni nelle colonne: vince chi ne mette 4 in fila, in orizzontale, verticale o diagonale.',
  rules: ['A turno scegli una colonna: il gettone cade fino in fondo.', 'Vince chi allinea 4 gettoni del suo colore. Se la griglia si riempie è patta.'],
  color: (s, pid, i) => COLS[i],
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
    async function drop(c) {
      const n = clone(s); let r = R - 1; while (r >= 0 && n.grid[r * C + c] != null) r--; if (r < 0) return;
      n.grid[r * C + c] = mi; n.last = r * C + c; navigator.vibrate?.(12);
      const w = winLine(n.grid, mi);
      if (w) { n.win = w; return ctx.move(n, null, { status: 'finita', winner: me, result: 'quattro' }); }
      if (n.grid.every((x) => x != null)) return ctx.move(n, null, { status: 'finita', result: 'patta' });
      await ctx.move(n, ctx.nextAfter(me));
    }
  },
};

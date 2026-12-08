// ⚪ Dama all'italiana: presa obbligatoria (si mangia il massimo), la pedina non mangia la dama.
import { checkerSVG, svgEl } from './pezzi.js?v=157';
const N = 8;
const clone = (s) => JSON.parse(JSON.stringify(s));
const inB = (r, c) => r >= 0 && r < N && c >= 0 && c < N;

// tutte le mosse legali di un colore: [{ path:[from, ..., to], caps:[idx], kings, byKing }]
export function legalMoves(b, col) {
  const dirsOf = (p) => (p.k ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : col === 0 ? [[-1, -1], [-1, 1]] : [[1, -1], [1, 1]]);
  const caps = [], steps = [];
  for (let i = 0; i < 64; i++) {
    const p = b[i]; if (!p || p.c !== col) continue;
    const r = Math.floor(i / 8), c = i % 8;
    // spostamenti semplici
    for (const [dr, dc] of dirsOf(p)) { const rr = r + dr, cc = c + dc; if (inB(rr, cc) && !b[rr * 8 + cc]) steps.push({ path: [i, rr * 8 + cc], caps: [], kings: 0, byKing: p.k }); }
    // prese (anche multiple)
    const dfs = (pos, path, taken, board) => {
      const pr = Math.floor(pos / 8), pc = pos % 8; let more = false;
      for (const [dr, dc] of dirsOf(p)) {
        const mr = pr + dr, mc = pc + dc, lr = pr + 2 * dr, lc = pc + 2 * dc;
        if (!inB(lr, lc)) continue;
        const mid = board[mr * 8 + mc], land = lr * 8 + lc;
        if (!mid || mid.c === col || taken.includes(mr * 8 + mc) || board[land]) continue;
        if (mid.k && !p.k) continue; // la pedina non mangia la dama
        more = true;
        const nb = board.slice(); nb[land] = nb[pos]; nb[pos] = null;
        const promoted = !p.k && ((col === 0 && lr === 0) || (col === 1 && lr === 7));
        const t2 = [...taken, mr * 8 + mc];
        if (promoted) caps.push({ path: [...path, land], caps: t2, kings: t2.filter((x) => b[x].k).length, byKing: p.k });
        else dfs(land, [...path, land], t2, nb);
      }
      if (!more && taken.length) caps.push({ path, caps: taken, kings: taken.filter((x) => b[x].k).length, byKing: p.k });
    };
    dfs(i, [i], [], b);
  }
  if (!caps.length) return steps;
  // regole di precedenza: più pezzi, poi con la dama, poi più dame mangiate
  const best = Math.max(...caps.map((m) => m.caps.length));
  let list = caps.filter((m) => m.caps.length === best);
  if (list.some((m) => m.byKing)) list = list.filter((m) => m.byKing);
  const bk = Math.max(...list.map((m) => m.kings)); list = list.filter((m) => m.kings === bk);
  return list;
}
function apply(b, m) {
  const nb = b.slice(), from = m.path[0], to = m.path[m.path.length - 1], p = { ...nb[from] };
  nb[from] = null; for (const x of m.caps) nb[x] = null;
  if (!p.k && ((p.c === 0 && to < 8) || (p.c === 1 && to >= 56))) p.k = true;
  nb[to] = p; return nb;
}
async function play(ctx, m) {
  const s = ctx.g.state, col = ctx.g.players.indexOf(ctx.me);
  const n = clone(s); n.b = apply(s.b, m); n.last = m.path;
  navigator.vibrate?.(m.caps.length ? [15, 30, 15] : 10);
  if (!legalMoves(n.b, 1 - col).length) return ctx.move(n, null, { status: 'finita', winner: ctx.me, result: 'dama' });
  return ctx.move(n, ctx.nextAfter(ctx.me));
}
// 🤖 minimax: materiale (dama = 3), avanzamento e bordi
function evalB(b, col) {
  let v = 0;
  b.forEach((p, i) => { if (!p) return; const r = Math.floor(i / 8), c = i % 8, adv = p.c === 0 ? 7 - r : r; const w = (p.k ? 3 : 1 + adv * 0.06) + (c === 0 || c === 7 ? 0.05 : 0); v += p.c === col ? w : -w; });
  return v;
}
function mm(b, col, me, depth, a, bt) {
  const ms = legalMoves(b, col);
  if (!ms.length) return col === me ? -100 - depth : 100 + depth;
  if (!depth) return evalB(b, me);
  if (col === me) { let best = -Infinity; for (const m of ms) { best = Math.max(best, mm(apply(b, m), 1 - col, me, depth - 1, a, bt)); a = Math.max(a, best); if (a >= bt) break; } return best; }
  let best = Infinity; for (const m of ms) { best = Math.min(best, mm(apply(b, m), 1 - col, me, depth - 1, a, bt)); bt = Math.min(bt, best); if (a >= bt) break; } return best;
}
export default {
  kind: 'dama', name: 'Dama', emoji: '⚪', min: 2, max: 2,
  desc: 'La dama all\'italiana: si muove in diagonale, la presa è obbligatoria e si deve mangiare il più possibile.',
  rules: ['Le pedine vanno avanti in diagonale di una casella; arrivate in fondo diventano dame, che si muovono di una casella in tutte le diagonali.',
    'Se puoi mangiare devi farlo, e devi scegliere la presa che mangia più pezzi (a parità, con la dama e mangiando più dame).', 'La pedina non può mangiare la dama. Vince chi lascia l\'avversario senza pezzi o senza mosse.'],
  color: (s, pid, i) => (i === 0 ? '#f5efe0' : '#3a2a20'),
  async bot(ctx, level) {
    const b = ctx.g.state.b, col = ctx.g.players.indexOf(ctx.me), ms = legalMoves(b, col);
    if (!ms.length) return;
    const depth = level === 'facile' ? 1 : level === 'difficile' ? 6 : 3;
    let best = -Infinity, pick = [];
    for (const m of ms) { const v = mm(apply(b, m), 1 - col, col, depth - 1, -Infinity, Infinity) + (level === 'facile' ? Math.random() * 2 : Math.random() * 0.01); if (v > best) { best = v; pick = [m]; } else if (v === best) pick.push(m); }
    await play(ctx, pick[0]);
  },
  initialState() {
    const b = Array(64).fill(null);
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if ((r + c) % 2 === 1) { if (r < 3) b[r * 8 + c] = { c: 1, k: false }; if (r > 4) b[r * 8 + c] = { c: 0, k: false }; }
    return { b, log: [] };
  },
  view(el, ctx) {
    const { h } = ctx, g = ctx.g, s = g.state, me = ctx.me, ui = ctx.ui, myTurn = ctx.myTurn(), col = g.players.indexOf(me), flip = col === 1;
    if (ui.v !== g.version) { ui.v = g.version; ui.sel = null; }
    const moves = myTurn ? legalMoves(s.b, col) : [];
    const mustCap = moves.some((m) => m.caps.length);
    const fromSet = new Set(moves.map((m) => m.path[0]));
    const dests = ui.sel != null ? moves.filter((m) => m.path[0] === ui.sel) : [];
    const board = h('div', { class: 'dm-board' });
    for (let k = 0; k < 64; k++) {
      const i = flip ? 63 - k : k, r = Math.floor(i / 8), c = i % 8, dark = (r + c) % 2 === 1, p = s.b[i];
      const dest = dests.find((m) => m.path[m.path.length - 1] === i), onPath = dests.some((m) => m.path.includes(i) && m.path[0] !== i), capd = dests.some((m) => m.caps.includes(i));
      board.append(h('button', { class: `dm-sq ${dark ? 'd' : 'l'}${s.last?.includes(i) ? ' last' : ''}${dest ? ' dest' : ''}${onPath && !dest ? ' path' : ''}`, onclick: () => tap(i, dest) },
        p ? h('span', { class: `dm-pc c${p.c}${p.k ? ' k' : ''}${ui.sel === i ? ' sel' : ''}${fromSet.has(i) && myTurn ? ' can' : ''}${capd ? ' cap' : ''}` }, svgEl(checkerSVG(p.c ? '#4a3426' : '#f3e6c8', p.k))) : null));
    }
    const count = (c) => s.b.filter((p) => p && p.c === c).length;
    el.replaceChildren(
      h('div', { class: 'cq-phase' + (myTurn ? ' me' : '') }, g.status !== 'in_corso' ? '' : myTurn ? (mustCap ? '⚠️ Devi mangiare!' : '👉 Tocca a te: scegli una pedina') : `⏳ Tocca a ${ctx.person(g.turn).username}`),
      board,
      h('div', { class: 'f4-legend' }, g.players.map((p, i) => h('span', {}, h('i', { class: 'dm-dot c' + i }), `${ctx.person(p).username} · ${count(i)} pezzi`))));
    async function tap(i, dest) {
      if (!myTurn) return;
      if (dest) return play(ctx, dest);
      if (fromSet.has(i)) { ui.sel = i; ctx.rerender(); }
      else if (s.b[i]?.c === col) ctx.toast(mustCap ? 'Devi mangiare con un altro pezzo' : 'Questo pezzo non può muoversi');
    }
  },
};

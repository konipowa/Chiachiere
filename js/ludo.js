// 🎲 Non t'arrabbiare: porta a casa le tue 4 pedine. Col 6 esci e ritiri, e se mangi qualcuno… si arrabbia!
import { pawnSVG, forseLancio, scuotiPer } from './pezzi.js?v=190';
const PATH = [[4, 0], [4, 1], [4, 2], [4, 3], [4, 4], [3, 4], [2, 4], [1, 4], [0, 4], [0, 5], [0, 6], [1, 6], [2, 6], [3, 6], [4, 6], [4, 7], [4, 8], [4, 9], [4, 10], [5, 10],
  [6, 10], [6, 9], [6, 8], [6, 7], [6, 6], [7, 6], [8, 6], [9, 6], [10, 6], [10, 5], [10, 4], [9, 4], [8, 4], [7, 4], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0], [5, 0]];
const HOME = [[[5, 1], [5, 2], [5, 3], [5, 4]], [[1, 5], [2, 5], [3, 5], [4, 5]], [[5, 9], [5, 8], [5, 7], [5, 6]], [[9, 5], [8, 5], [7, 5], [6, 5]]];
const BASE = [[[0, 0], [0, 1], [1, 0], [1, 1]], [[0, 9], [0, 10], [1, 9], [1, 10]], [[9, 9], [9, 10], [10, 9], [10, 10]], [[9, 0], [9, 1], [10, 0], [10, 1]]];
const COLS = ['#e74c3c', '#2f80ed', '#27ae60', '#f2c94c'];
const clone = (s) => JSON.parse(JSON.stringify(s));
const abs = (seat, step) => (seat * 10 + step) % 40;
// dove finisce una pedina (-1 base, 0..39 percorso, 40..43 casa)
function target(s, seat, k, d) {
  const p = s.p[seat][k];
  if (p === -1) return d === 6 ? 0 : null;
  if (p + d > 43) return null;
  return p + d;
}
function movable(s, seat, d) {
  const out = [];
  for (let k = 0; k < 4; k++) {
    const t = target(s, seat, k, d); if (t == null) continue;
    // non sulla propria pedina
    const mine = s.p[seat].some((q, j) => j !== k && q === t && (t >= 40 || q >= 0));
    if (mine) continue;
    out.push(k);
  }
  // col 6, se puoi uscire devi uscire
  if (d === 6 && out.some((k) => s.p[seat][k] === -1)) return out.filter((k) => s.p[seat][k] === -1);
  return out;
}
async function doRoll(ctx) {
  const g = ctx.g, s = g.state, me = ctx.me, seat = g.players.indexOf(me), nm = (p) => ctx.person(p).username;
  const n = clone(s), d = Math.floor(Math.random() * 6) + 1; n.dado = d; n.tiro = (s.tiro || 0) + 1; n.chi = me; navigator.vibrate?.(12);
  const opts = movable(n, seat, d);
  const allBase = n.p[seat].every((x) => x === -1 || x >= 40);
  if (!opts.length) {
    if (d === 6) { n.sei = (n.sei || 0) + 1; n.fase = 'tira'; n.log.push(`${nm(me)} fa 6 ma non può muovere: ritira.`); return ctx.move(n, me); }
    if (allBase && (n.tentativi || 0) < 2) { n.tentativi = (n.tentativi || 0) + 1; n.fase = 'tira'; n.log.push(`${nm(me)} fa ${d}…`); return ctx.move(n, me); }
    n.log.push(`${nm(me)} fa ${d} e non può muovere.`); n.fase = 'tira'; n.tentativi = 0; n.sei = 0; n.dado = d;
    return ctx.move(n, ctx.nextAfter(me));
  }
  n.fase = 'muovi'; n.tentativi = 0;
  await ctx.move(n, me);
}
async function doMove(ctx, k) {
  const g = ctx.g, s = g.state, me = ctx.me, seat = g.players.indexOf(me), nm = (p) => ctx.person(p).username;
  const n = clone(s), d = n.dado, t = target(n, seat, k, d);
  n.p[seat][k] = t; navigator.vibrate?.(10);
  let txt = `${nm(me)} fa ${d}` + (t === 0 ? ' ed esce!' : t >= 40 ? ' ed entra in casa!' : '.');
  if (t < 40) { const a = abs(seat, t); n.p.forEach((ps, si) => { if (si === seat) return; ps.forEach((q, j) => { if (q >= 0 && q < 40 && abs(si, q) === a) { ps[j] = -1; txt += ` Mangia ${nm(g.players[si])}! 😤`; } }); }); }
  n.log.push(txt);
  if (n.p[seat].every((x) => x >= 40)) return ctx.move(n, null, { status: 'finita', winner: me, result: 'casa' });
  if (d === 6 && (n.sei || 0) < 2) { n.sei = (n.sei || 0) + 1; n.fase = 'tira'; return ctx.move(n, me); }
  n.fase = 'tira'; n.sei = 0; n.dado = d;
  await ctx.move(n, ctx.nextAfter(me));
}

// 🤖 sceglie la mossa: entrare in casa, mangiare, uscire, scappare da chi sta dietro, avanzare la più avanti
async function botTurn(ctx, level) {
  const g = ctx.g, s = g.state, seat = g.players.indexOf(ctx.me);
  if (s.fase === 'tira') return doRoll(ctx);
  const d = s.dado, opts = movable(s, seat, d);
  if (!opts.length) return;
  if (level === 'facile') return doMove(ctx, opts[Math.floor(Math.random() * opts.length)]);
  const enemyAt = (a) => s.p.some((ps, si) => si !== seat && ps.some((q) => q >= 0 && q < 40 && abs(si, q) === a));
  const danger = (a) => s.p.some((ps, si) => si !== seat && ps.some((q) => q >= 0 && q < 40 && [1, 2, 3, 4, 5, 6].includes((a - abs(si, q) + 40) % 40)));
  const val = (k) => {
    const from = s.p[seat][k], t = target(s, seat, k, d); let v = t;
    if (t >= 40) v += 60; if (from === -1) v += 50;
    if (t < 40 && enemyAt(abs(seat, t))) v += 80;
    if (t < 40 && danger(abs(seat, t))) v -= level === 'difficile' ? 35 : 15;
    if (from >= 0 && from < 40 && danger(abs(seat, from))) v += level === 'difficile' ? 25 : 10;
    return v + Math.random();
  };
  return doMove(ctx, opts.sort((a, b) => val(b) - val(a))[0]);
}
export default {
  kind: 'ludo', name: "Non t'arrabbiare", emoji: '🎲', min: 2, max: 4,
  desc: 'Il classico coi dadi: esci col 6, fai il giro del tabellone e porta a casa le 4 pedine. Se ti mangiano… non arrabbiarti!',
  rules: ['Con il 6 esci di casa (se puoi, devi farlo) e tiri ancora.', 'Se finisci su una pedina avversaria la rimandi alla base. Non puoi finire su una tua.', 'Per entrare nella colonna di casa serve il numero giusto. Se hai tutte le pedine in base hai 3 tentativi per fare 6.', 'Vince chi porta a casa per primo tutte e 4 le pedine.'],
  color: (s, pid, i) => COLS[i],
  bot: botTurn,
  initialState(players) { return { p: players.map(() => [-1, -1, -1, -1]), fase: 'tira', dado: null, tentativi: 0, sei: 0, log: [] }; },
  skip(state, ctx) { const s = clone(state); s.fase = 'tira'; s.dado = null; s.tentativi = 0; s.sei = 0; return { state: s, turn: ctx.nextAfter(ctx.g.turn) }; },
  view(el, ctx) {
    const { h } = ctx, g = ctx.g, s = g.state, me = ctx.me, myTurn = ctx.myTurn(), seat = g.players.indexOf(me), nm = (p) => ctx.person(p).username;
    const can = myTurn && s.fase === 'muovi' ? movable(s, seat, s.dado) : [];
    const roll = () => doRoll(ctx), moveP = (k) => doMove(ctx, k);
    // tabellone
    const cells = new Map();
    PATH.forEach(([r, c], i) => cells.set(`${r},${c}`, { kind: 'path', i }));
    HOME.forEach((hs, seatI) => hs.forEach(([r, c], j) => cells.set(`${r},${c}`, { kind: 'home', seat: seatI, j })));
    BASE.forEach((bs, seatI) => bs.forEach(([r, c], j) => cells.set(`${r},${c}`, { kind: 'base', seat: seatI, j })));
    const pawnsAt = (r, c) => {
      const out = [];
      s.p.forEach((ps, si) => ps.forEach((pos, k) => {
        let rc;
        if (pos === -1) rc = BASE[si][k]; else if (pos >= 40) rc = HOME[si][pos - 40]; else rc = PATH[abs(si, pos)];
        if (rc[0] === r && rc[1] === c) out.push({ si, k });
      }));
      return out;
    };
    forseLancio(ctx.ui, s.tiro, s.dado, { chi: s.chi ? (s.chi === me ? 'Hai tirato tu' : `Ha tirato ${nm(s.chi)}`) : '' });
    const board = h('div', { class: 'ld-board' });
    for (let r = 0; r < 11; r++) for (let c = 0; c < 11; c++) {
      const info = cells.get(`${r},${c}`);
      if (r === 5 && c === 5) { board.append(h('span', { class: 'ld-center' })); continue; }
      if (!info) { const q = r < 4 && c < 4 ? 0 : r < 4 && c > 6 ? 1 : r > 6 && c > 6 ? 2 : r > 6 && c < 4 ? 3 : -1; board.append(h('span', { class: 'ld-x' + (q >= 0 ? ' yard' : ''), style: q >= 0 ? `--lc:${COLS[q]}` : '' })); continue; }
      const pcs = pawnsAt(r, c), startSeat = info.kind === 'path' && info.i % 10 === 0 ? info.i / 10 : null;
      const colr = info.kind === 'path' ? (startSeat != null ? COLS[startSeat] : null) : COLS[info.seat];
      board.append(h('span', { class: `ld-c ${info.kind}${startSeat != null ? ' start' : ''}`, style: colr && g.players[info.kind === 'path' ? startSeat : info.seat] != null ? `--lc:${colr}` : info.kind !== 'path' ? '--lc:#ddd' : '' },
        pcs.map(({ si, k }, j) => { const b = h('button', { class: 'ld-pawn' + (si === seat && can.includes(k) ? ' can' : ''), style: `--pc:${COLS[si]};--off:${j * 4}px`, onclick: () => { if (si === seat && can.includes(k)) moveP(k); } }); b.innerHTML = pawnSVG(COLS[si]); return b; })));
    }
    const home = (si) => s.p[si].filter((x) => x >= 40).length;
    el.replaceChildren(
      h('div', { class: 'cq-phase' + (myTurn ? ' me' : '') }, g.status !== 'in_corso' ? '' : !myTurn ? `⏳ Tocca a ${nm(g.turn)}` : s.fase === 'tira' ? (s.tentativi ? `🎲 Tentativo ${s.tentativi + 1} di 3 per fare 6` : s.sei ? '🎲 Hai fatto 6: tira ancora!' : '🎲 Tocca a te: tira!') : `👆 Hai fatto ${s.dado}: tocca la pedina da muovere`),
      board,
      myTurn && s.fase === 'tira' ? scuotiPer(h('button', { class: 'btn block', style: 'margin-top:10px', onclick: roll }, '🎲 Tira il dado'), roll) : '',
      myTurn && s.fase === 'tira' ? h('div', { class: 'scuoti-hint' }, '📳 …oppure scuoti il telefono') : '',
      h('div', { class: 'f4-legend' }, g.players.map((p, i) => h('span', {}, h('i', { style: `background:${COLS[i]}` }), `${nm(p)} · 🏠 ${home(i)}/4`))),
      h('div', { class: 'cq-log' }, (s.log || []).slice(-3).reverse().map((l) => h('div', {}, l))));
  },
};

// 🗺️ Conquista: gioco di strategia stile "conquista il mondo", su una mappa a esagoni delle nostre parti.
// Rinforzi → attacchi coi dadi (fino a 3 contro 3) → uno spostamento. Le carte si scambiano per truppe extra.

import { soldierDefs, troopsSVG, shade, lancioDadi } from './pezzi.js?v=190';

const ROWS = [
  'AAA.BBB',
  'AA.BBCC',
  '.DD.CCC',
  'EDDFF.C',
  'EE.FFF.',
];
const REG = {
  A: { name: 'Alpi', bonus: 3, col: '#8fb8de', terr: ['Tarvisio', 'Sella Nevea', 'Forni', 'Sappada', 'Piancavallo'] },
  B: { name: 'Collio', bonus: 3, col: '#c9a0dc', terr: ['Cividale', 'Gorizia', 'Cormons', 'Udine', 'Palmanova'] },
  C: { name: 'Carso', bonus: 4, col: '#e8b86d', terr: ['Opicina', 'Prosecco', 'Basovizza', 'Sgonico', 'Monrupino', 'Muggia'] },
  D: { name: 'Laguna', bonus: 2, col: '#7fd3c4', terr: ['Grado', 'Marano', 'Aquileia', 'Lignano'] },
  E: { name: 'Isole', bonus: 1, col: '#9ad07a', terr: ['Lussino', 'Cherso', 'Veglia'] },
  F: { name: 'Istria', bonus: 3, col: '#f0a0a0', terr: ['Capodistria', 'Pirano', 'Umago', 'Parenzo', 'Rovigno'] },
};
const BRIDGES = [['2,0', '4,0'], ['1,4', '3,4'], ['0,1', '0,3']];
// celle
const CELLS = [];
{
  const cnt = {};
  ROWS.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === '.') return; cnt[ch] = (cnt[ch] || 0); CELLS.push({ id: CELLS.length, c, r, reg: ch, name: REG[ch].terr[cnt[ch]++] }); }));
}
const byPos = new Map(CELLS.map((x) => [`${x.c},${x.r}`, x.id]));
const NB = CELLS.map((x) => {
  const odd = x.r % 2 === 1;
  const d = odd ? [[-1, 0], [1, 0], [0, -1], [1, -1], [0, 1], [1, 1]] : [[-1, 0], [1, 0], [-1, -1], [0, -1], [-1, 1], [0, 1]];
  const out = d.map(([a, b]) => byPos.get(`${x.c + a},${x.r + b}`)).filter((v) => v != null);
  for (const [p, q] of BRIDGES) { if (`${x.c},${x.r}` === p) out.push(byPos.get(q)); if (`${x.c},${x.r}` === q) out.push(byPos.get(p)); }
  return out;
});
const COLORS = ['#e74c3c', '#2f80ed', '#27ae60', '#f2c94c', '#9b51e0', '#f2994a', '#16a085', '#ff6b9a'];
const START = { 2: 26, 3: 21, 4: 18, 5: 15, 6: 13, 7: 12, 8: 11 };
const CARD = { ancora: '⚓', vela: '⛵', bora: '🌬️', jolly: '⭐' };

const rand = (n) => Math.floor(Math.random() * n);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const owned = (s, pid) => s.terr.filter((t) => t.o === pid).length;
function reinforcements(s, pid) {
  let n = Math.max(3, Math.floor(owned(s, pid) / 3));
  for (const [k, R] of Object.entries(REG)) if (CELLS.every((x) => x.reg !== k || s.terr[x.id].o === pid)) n += R.bonus;
  return n;
}
function cardSetValue(cards) {
  const c = (t) => cards.filter((x) => x === t).length, j = c('jolly');
  if (j && cards.length === 3) return 10;
  if (c('ancora') === 3 || c('vela') === 3 || c('bora') === 3) return 6;
  if (c('ancora') && c('vela') && c('bora')) return 8;
  return 0;
}
const clone = (s) => JSON.parse(JSON.stringify(s));

// 🤖 il computer gioca il turno a tappe (rinforzi → un attacco alla volta → spostamento), così si vede cosa fa
function winCheck(ctx, n) {
  const me = ctx.me, need = n.goal === 'breve' ? Math.ceil(CELLS.length * 2 / 3) : CELLS.length;
  const alive = ctx.g.players.filter((p) => !(n.out || []).includes(p));
  if (owned(n, me) >= need || alive.length === 1) { n.log.push(`🏆 ${ctx.person(me).username} conquista la mappa!`); return ctx.move(n, null, { status: 'finita', winner: me, result: 'conquista' }); }
  return ctx.move(n, me);
}
async function botTurn(ctx, level) {
  const g = ctx.g, s = g.state, me = ctx.me, nm = ctx.person(me).username, n = clone(s);
  const mine = () => n.terr.map((t, i) => (t.o === me ? i : -1)).filter((i) => i >= 0);
  const foes = (i) => NB[i].filter((j) => n.terr[j].o !== me);
  const threat = (i) => foes(i).reduce((a, j) => a + n.terr[j].a, 0);
  if (n.pending) { const c = n.pending, k = Math.max(c.min, n.terr[c.from].a - 1); n.terr[c.from].a -= k; n.terr[c.to].a = k; delete n.pending; n.phase = 'attacco'; return winCheck(ctx, n); }
  if (n.phase === 'rinforzi') {
    const cards = n.cards[me] || [];
    if (cards.length >= 3) { // miglior tris disponibile
      let best = null;
      for (let a = 0; a < cards.length; a++) for (let b = a + 1; b < cards.length; b++) for (let c = b + 1; c < cards.length; c++) { const v = cardSetValue([cards[a], cards[b], cards[c]]); if (v && (!best || v > best.v)) best = { v, idx: [a, b, c] }; }
      if (best) { n.cards[me] = cards.filter((_, i) => !best.idx.includes(i)); n.bonus += best.v; n.log.push(`${nm} scambia 3 carte: +${best.v} armate.`); }
    }
    const front = mine().filter((i) => foes(i).length);
    for (let k = 0; k < n.bonus; k++) {
      let pick;
      if (level === 'facile') pick = front[rand(front.length)];
      else pick = front.slice().sort((a, b) => { // punta dove c'è un nemico debole da prendere o una minaccia da reggere
        const sc = (i) => Math.max(...foes(i).map((j) => n.terr[i].a - n.terr[j].a)) * -0.3 + threat(i) * 0.2 + (foes(i).some((j) => n.terr[j].a <= 2) ? 2 : 0) - n.terr[i].a * 0.15;
        return sc(b) - sc(a); })[0];
      if (pick == null) pick = mine()[0];
      n.terr[pick].a++;
    }
    n.log.push(`${nm} ha piazzato ${n.bonus} armate.`); n.phase = 'attacco'; n.bonus = 0;
    return ctx.move(n, me);
  }
  if (n.phase === 'attacco') {
    const margin = level === 'difficile' ? 1 : level === 'facile' ? 0 : 2;
    const opts = [];
    for (const f of mine()) { if (n.terr[f].a < 3) continue; for (const t of foes(f)) { const d = n.terr[f].a - n.terr[t].a; if (d >= margin) opts.push({ f, t, d: d + (level === 'facile' ? rand(4) : 0) }); } }
    if (!opts.length || (n.attacks || 0) > 12) { n.phase = 'spostamento'; delete n.attacks; return ctx.move(n, me); }
    const { f, t } = opts.sort((a, b) => b.d - a.d)[0], A = n.terr[f], Dd = n.terr[t];
    let la = 0, ld = 0, lastA = 1, rounds = 0;
    while (A.a > 1 && Dd.a > 0 && rounds++ < 200 && A.a > Dd.a * (level === 'difficile' ? 0.6 : 0.9)) {
      const ad = Math.min(3, A.a - 1), dd = Math.min(3, Dd.a);
      const ra = Array.from({ length: ad }, () => rand(6) + 1).sort((x, y) => y - x), rd = Array.from({ length: dd }, () => rand(6) + 1).sort((x, y) => y - x);
      for (let i = 0; i < Math.min(ad, dd); i++) { if (ra[i] > rd[i]) { Dd.a--; ld++; } else { A.a--; la++; } }
      lastA = ad;
    }
    n.attacks = (n.attacks || 0) + 1; n.last = { from: f, to: t };
    const defender = Dd.o;
    if (Dd.a <= 0) {
      Dd.o = me; n.conquered = true;
      const k = foes(f).length ? Math.max(lastA, Math.ceil((A.a - 1) * 0.7)) : A.a - 1;
      Dd.a = Math.min(A.a - 1, k); A.a -= Dd.a;
      n.log.push(`${nm} conquista ${CELLS[t].name} (−${la} / −${ld}).`);
      if (!owned(n, defender)) { n.out = [...(n.out || []), defender]; n.cards[me] = [...(n.cards[me] || []), ...(n.cards[defender] || [])]; n.cards[defender] = []; n.log.push(`☠️ ${ctx.person(defender).username} è stato eliminato da ${nm}!`); }
      return winCheck(ctx, n);
    }
    n.log.push(`${nm} attacca ${CELLS[t].name} da ${CELLS[f].name}: −${la} a sé, −${ld} a ${ctx.person(defender).username}.`);
    return ctx.move(n, me);
  }
  // spostamento: porta le armate "chiuse" all'interno verso il fronte
  const inner = mine().filter((i) => !foes(i).length && n.terr[i].a > 1).sort((a, b) => n.terr[b].a - n.terr[a].a);
  for (const f of inner) { const to = NB[f].filter((j) => n.terr[j].o === me).sort((a, b) => threat(b) - threat(a))[0]; if (to != null) { const k = n.terr[f].a - 1; n.terr[f].a -= k; n.terr[to].a += k; n.log.push(`${nm} sposta ${k} armate in ${CELLS[to].name}.`); break; } }
  if (n.conquered) { const c = shuffle(['ancora', 'vela', 'bora', 'ancora', 'vela', 'bora', 'jolly'])[0]; n.cards[me] = [...(n.cards[me] || []), c].slice(-6); n.log.push(`${nm} pesca una carta.`); }
  const next = ctx.nextAfter(me, n.out);
  n.phase = 'rinforzi'; n.bonus = reinforcements(n, next); n.conquered = false; delete n.last; delete n.attacks;
  if (g.players.indexOf(next) <= g.players.indexOf(me)) n.round = (n.round || 1) + 1;
  return ctx.move(n, next);
}

export default {
  kind: 'conquista', name: 'Conquista', emoji: '🗺️', min: 2, max: 6,
  desc: 'Strategia a turni: rinforza i tuoi territori, attacca coi dadi e conquista la mappa delle nostre parti.',
  options: [{ key: 'goal', label: '🏁 Come si vince', def: 'breve', choices: [['breve', 'Partita breve: 2/3 della mappa'], ['totale', 'Conquista tutto']] }],
  rules: ['Ogni turno ha 3 fasi: rinforzi, attacchi, spostamento.', "Rinforzi: un'armata ogni 3 territori (almeno 3), più il bonus delle regioni che controlli tutte. Tre carte uguali valgono 6, tre diverse 8, con una ⭐ valgono 10.",
    'Attacco: da un tuo territorio con almeno 2 armate verso uno vicino nemico. Attacchi con fino a 3 dadi, si difende con fino a 3: si confrontano i più alti, in caso di pari vince chi difende.',
    'Se conquisti almeno un territorio nel turno, peschi una carta. Spostamento: una volta per turno puoi spostare armate tra due tuoi territori vicini.', 'Le linee tratteggiate sono ponti tra territori lontani.'],
  color: (s, pid, i) => COLORS[i],
  isOut: (s, pid) => (s.out || []).includes(pid),
  bot: botTurn,
  initialState(players, opts) {
    const order = shuffle(CELLS.map((x) => x.id));
    const terr = CELLS.map(() => ({ o: null, a: 1 }));
    order.forEach((id, i) => (terr[id].o = players[i % players.length]));
    // armate iniziali distribuite a caso sui propri territori
    const tot = START[players.length] || 12;
    for (const pid of players) {
      const mine = terr.map((t, i) => (t.o === pid ? i : -1)).filter((i) => i >= 0);
      for (let k = mine.length; k < tot; k++) terr[mine[rand(mine.length)]].a++;
    }
    const s = { terr, phase: 'rinforzi', goal: opts.goal || 'breve', cards: Object.fromEntries(players.map((p) => [p, []])), trades: 0, out: [], conquered: false, log: ['Le armate sono schierate: si comincia!'], round: 1 };
    s.bonus = reinforcements(s, players[0]);
    return s;
  },
  skip(state, ctx) {
    const s = clone(state), next = ctx.nextAfter(ctx.g.turn, s.out);
    if (s.pending) { const c = s.pending, k = Math.max(1, Math.min(c.min, s.terr[c.from].a - 1)); s.terr[c.from].a -= k; s.terr[c.to].a = k; delete s.pending; }
    s.phase = 'rinforzi'; s.bonus = reinforcements(s, next); s.conquered = false; s.moved = false;
    return { state: s, turn: next };
  },
  view(el, ctx) {
    const { h } = ctx, g = ctx.g, s = g.state, me = ctx.me, ui = ctx.ui;
    const myTurn = ctx.myTurn(), idx = (pid) => g.players.indexOf(pid), col = (pid) => COLORS[idx(pid)] || '#999';
    ui.place = ui.place && ui.place.v === g.version ? ui.place : { v: g.version, add: {} };
    if (ui.v !== g.version) { ui.v = g.version; ui.from = null; ui.to = null; ui.dice = ui.keepDice ? ui.dice : null; ui.keepDice = false; }
    const placed = Object.values(ui.place.add).reduce((a, b) => a + b, 0);
    const armies = (id) => s.terr[id].a + (ui.place.add[id] || 0);
    // ---- mappa SVG ----
    const S = 25, W3 = Math.sqrt(3) * S;
    const px = (x) => W3 * (x.c + (x.r % 2 ? 0.5 : 0)) + W3 / 2 + 4, py = (x) => S * 1.5 * x.r + S + 4;
    const hex = (cx, cy, r) => Array.from({ length: 6 }, (_, i) => { const a = (Math.PI / 180) * (60 * i - 30); return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`; }).join(' ');
    const vw = W3 * 7.5 + 8, vh = S * 1.5 * 4 + S * 2 + 8;
    const targets = new Set();
    if (myTurn && s.phase === 'attacco' && ui.from != null) NB[ui.from].forEach((n) => { if (s.terr[n].o !== me) targets.add(n); });
    if (myTurn && s.phase === 'spostamento' && ui.from != null) NB[ui.from].forEach((n) => { if (s.terr[n].o === me) targets.add(n); });
    let svg = `<svg viewBox="0 0 ${vw.toFixed(0)} ${vh.toFixed(0)}" class="cq-map">`;
    svg += `<defs><pattern id="cq-sea" width="12" height="8" patternUnits="userSpaceOnUse"><path d="M0 4 q3 -3 6 0 t6 0" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="1"><animateTransform attributeName="transform" type="translate" from="0 0" to="12 0" dur="3s" repeatCount="indefinite"/></path></pattern>
      <radialGradient id="cq-seag" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#3a8fbf"/><stop offset="1" stop-color="#1f4f6e"/></radialGradient>
      <linearGradient id="cq-shine" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient>
      ${soldierDefs(g.players.map(col))}</defs>`;
    svg += `<rect width="100%" height="100%" rx="14" fill="url(#cq-seag)"/><rect width="100%" height="100%" rx="14" fill="url(#cq-sea)"/>`;
    // ombre e "spessore" delle isole: ogni esagono ha un fianco più scuro sotto
    for (const x of CELLS) svg += `<polygon points="${hex(px(x), py(x) + 3.5, S - 0.5)}" fill="#14303f" opacity=".8"/>`;
    for (const [p, q] of BRIDGES) { const a = CELLS[byPos.get(p)], b = CELLS[byPos.get(q)]; svg += `<line x1="${px(a)}" y1="${py(a)}" x2="${px(b)}" y2="${py(b)}" stroke="#fff" stroke-width="2" stroke-dasharray="4 4" opacity=".55"/>`; }
    for (const x of CELLS) {
      const t = s.terr[x.id], sel = ui.from === x.id || ui.to === x.id, tg = targets.has(x.id), last = s.last && (s.last.from === x.id || s.last.to === x.id);
      svg += `<g data-t="${x.id}" class="cq-cell${sel ? ' sel' : ''}${tg ? ' tg' : ''}">`;
      svg += `<polygon points="${hex(px(x), py(x), S - 0.5)}" fill="${REG[x.reg].col}" stroke="#1d3b50" stroke-width="1.5"/>`;
      svg += `<polygon points="${hex(px(x), py(x), S - 5)}" fill="${shade(col(t.o), sel ? 0.25 : 0.42)}" stroke="${sel ? '#fff' : tg ? '#ffe066' : last ? '#fff' : 'none'}" stroke-width="${sel || tg ? 3 : last ? 1.5 : 0}" ${last && !sel ? 'stroke-dasharray="3 2"' : ''}/>`;
      svg += `<polygon points="${hex(px(x), py(x), S - 5)}" fill="url(#cq-shine)" pointer-events="none"/>`;
      svg += `<text x="${px(x)}" y="${py(x) - 11}" text-anchor="middle" class="cq-name">${x.name}</text>`;
      svg += troopsSVG(px(x) - 2, py(x) + 4, armies(x.id), col(t.o), idx(t.o));
      if (ui.place.add[x.id]) svg += `<text x="${px(x) + 13}" y="${py(x) - 1}" class="cq-plus">+${ui.place.add[x.id]}</text>`;
      svg += `</g>`;
    }
    svg += `</svg>`;
    const map = h('div', { class: 'cq-wrap' }); map.innerHTML = svg;
    map.querySelectorAll('[data-t]').forEach((gEl) => gEl.addEventListener('click', () => tap(+gEl.dataset.t)));
    // ---- legenda ----
    const legend = h('div', { class: 'cq-legend' }, g.players.map((pid) => h('span', { class: (s.out || []).includes(pid) ? 'out' : '' }, h('i', { style: `background:${col(pid)}` }), `${ctx.person(pid).username} ${owned(s, pid)}`)),
      h('span', { class: 'muted' }, s.goal === 'breve' ? `🏁 vince chi arriva a ${Math.ceil(CELLS.length * 2 / 3)}` : '🏁 conquista tutto'));
    const regs = h('div', { class: 'cq-regs' }, Object.entries(REG).map(([k, R]) => { const full = g.players.find((p) => CELLS.every((x) => x.reg !== k || s.terr[x.id].o === p)); return h('span', { style: `border-color:${R.col}` }, `${R.name} +${R.bonus}`, full ? h('i', { style: `background:${col(full)}` }) : null); }));
    // ---- pannello della fase ----
    const panel = h('div', { class: 'cq-panel' });
    const lastLog = (s.log || []).slice(-3).reverse();
    const myCards = s.cards?.[me] || [];
    if (g.status === 'in_corso' && !myTurn) panel.append(h('div', { class: 'cq-phase' }, `⏳ Tocca a ${ctx.person(g.turn).username} · fase: ${s.phase}`));
    if (myTurn && s.phase === 'rinforzi') {
      const left = s.bonus - placed, val = ui.trade ? cardSetValue(ui.trade.map((i) => myCards[i])) : 0;
      panel.append(h('div', { class: 'cq-phase me' }, left > 0 ? `🪖 Piazza ${left} ${left === 1 ? 'armata' : 'armate'}: tocca i tuoi territori` : '✅ Tutte piazzate!'),
        h('div', { class: 'row', style: 'gap:6px;justify-content:center;flex-wrap:wrap' },
          h('button', { class: 'btn small plain', disabled: !placed, onclick: () => { ui.place.add = {}; ctx.rerender(); } }, '↶ Rifai'),
          h('button', { class: 'btn small', disabled: left > 0, onclick: async () => {
            const n = clone(s); for (const [id, k] of Object.entries(ui.place.add)) n.terr[id].a += k;
            n.phase = 'attacco'; n.bonus = 0; n.log = [...(n.log || []), `${ctx.person(me).username} ha piazzato ${placed} armate.`];
            ui.place.add = {}; await ctx.move(n, me);
          } }, '⚔️ Vai agli attacchi')));
      if (myCards.length >= 3) panel.append(h('div', { class: 'cq-cards' }, h('div', { class: 'muted small' }, 'Le tue carte: scegline 3 da scambiare'),
        h('div', { class: 'row', style: 'gap:6px;justify-content:center' }, myCards.map((c, i) => h('button', { class: 'cq-card' + (ui.trade?.includes(i) ? ' on' : ''), onclick: () => { ui.trade = ui.trade || []; ui.trade = ui.trade.includes(i) ? ui.trade.filter((x) => x !== i) : [...ui.trade, i].slice(-3); ctx.rerender(); } }, CARD[c]))),
        ui.trade?.length === 3 ? h('button', { class: 'btn small block', style: 'margin-top:6px', disabled: !val, onclick: async () => {
          const n = clone(s); n.cards[me] = myCards.filter((_, i) => !ui.trade.includes(i)); n.bonus += val; n.trades = (n.trades || 0) + 1;
          n.log = [...n.log, `${ctx.person(me).username} scambia 3 carte: +${val} armate.`]; ui.trade = null; await ctx.move(n, me);
        } }, val ? `🃏 Scambia: +${val} armate` : 'Combinazione non valida') : null));
    }
    if (myTurn && s.phase === 'attacco') {
      const f = ui.from, t = ui.to;
      if (f != null && t != null) {
        const att = s.terr[f], def = s.terr[t];
        const ad = Math.min(3, att.a - 1), dd = Math.min(3, def.a);
        panel.append(h('div', { class: 'cq-phase me' }, `⚔️ ${CELLS[f].name} (${att.a}) → ${CELLS[t].name} (${def.a})`),
          ui.dice ? diceView(ui.dice) : h('div', { class: 'muted small center' }, `Attacchi con ${ad} ${ad === 1 ? 'dado' : 'dadi'}, si difende con ${dd}`),
          h('div', { class: 'row', style: 'gap:6px;justify-content:center;flex-wrap:wrap' },
            h('button', { class: 'btn small', disabled: att.a < 2, onclick: () => attack(false) }, '🎲 Attacca'),
            h('button', { class: 'btn small ghost', disabled: att.a < 2, onclick: () => attack(true) }, '💥 Fino in fondo'),
            h('button', { class: 'btn small plain', onclick: () => { ui.from = ui.to = null; ui.dice = null; ctx.rerender(); } }, 'Annulla')));
      } else panel.append(h('div', { class: 'cq-phase me' }, f == null ? '⚔️ Scegli da dove attaccare (almeno 2 armate)' : '🎯 Ora scegli il bersaglio (bordo giallo)'), ui.dice ? diceView(ui.dice) : null);
      panel.append(h('button', { class: 'btn small block ghost', style: 'margin-top:6px', onclick: async () => { const n = clone(s); n.phase = 'spostamento'; await ctx.move(n, me); } }, '➡️ Basta attacchi: spostamento'));
    }
    if (myTurn && s.phase === 'conquista') {
      const c = s.pending, maxMove = s.terr[c.from].a - 1, minMove = Math.min(c.min, maxMove);
      ui.mv = Math.max(minMove, Math.min(maxMove, ui.mv ?? maxMove));
      panel.append(h('div', { class: 'cq-phase me' }, `🏳️ Hai conquistato ${CELLS[c.to].name}! Quante armate sposti?`),
        h('input', { type: 'range', min: minMove, max: maxMove, value: ui.mv, class: 'cq-range', oninput: (e) => { ui.mv = +e.target.value; e.target.nextSibling.textContent = `${ui.mv} armate`; } }), h('div', { class: 'center', style: 'font-weight:800' }, `${ui.mv} armate`),
        h('button', { class: 'btn small block', onclick: async () => {
          const n = clone(s); n.terr[c.from].a -= ui.mv; n.terr[c.to].a = ui.mv; n.phase = 'attacco'; delete n.pending; ui.mv = null;
          await finishOrMove(n);
        } }, '✅ Conferma'));
    }
    if (myTurn && s.phase === 'spostamento') {
      const f = ui.from, t = ui.to;
      if (f != null && t != null) {
        const maxMove = s.terr[f].a - 1; ui.mv = Math.max(1, Math.min(maxMove, ui.mv ?? maxMove));
        panel.append(h('div', { class: 'cq-phase me' }, `🚚 Da ${CELLS[f].name} a ${CELLS[t].name}`),
          h('input', { type: 'range', min: 1, max: maxMove, value: ui.mv, class: 'cq-range', oninput: (e) => { ui.mv = +e.target.value; e.target.nextSibling.textContent = `${ui.mv} armate`; } }), h('div', { class: 'center', style: 'font-weight:800' }, `${ui.mv} armate`),
          h('div', { class: 'row', style: 'gap:6px;justify-content:center' },
            h('button', { class: 'btn small', onclick: () => endTurn({ from: f, to: t, k: ui.mv }) }, '✅ Sposta e passa il turno'),
            h('button', { class: 'btn small plain', onclick: () => { ui.from = ui.to = null; ctx.rerender(); } }, 'Annulla')));
      } else panel.append(h('div', { class: 'cq-phase me' }, '🚚 Puoi spostare armate tra due tuoi territori vicini (una volta)'), h('button', { class: 'btn small block', onclick: () => endTurn(null) }, '⏭️ Passa il turno senza spostare'));
    }
    if (myCards.length && !(myTurn && s.phase === 'rinforzi' && myCards.length >= 3)) panel.append(h('div', { class: 'muted small center', style: 'margin-top:6px' }, 'Le tue carte: ', myCards.map((c) => CARD[c]).join(' ')));
    const log = h('div', { class: 'cq-log' }, lastLog.map((l) => h('div', {}, l)));
    el.replaceChildren(map, legend, regs, panel, log);

    function diceView(d) {
      return h('div', { class: 'cq-dice testo' }, h('span', {}, `⚔️ ${d.a.join(' ')}`), h('b', {}, `perdi ${d.la} · perde ${d.ld}`), h('span', {}, `🛡️ ${d.d.join(' ')}`));
    }
    function tap(id) {
      if (!myTurn) return;
      const t = s.terr[id];
      if (s.phase === 'rinforzi') {
        if (t.o !== me) return ctx.toast('Solo sui tuoi territori');
        if (placed >= s.bonus) return ctx.toast('Hai già piazzato tutto');
        ui.place.add[id] = (ui.place.add[id] || 0) + 1; navigator.vibrate?.(5); return ctx.rerender();
      }
      if (s.phase === 'attacco') {
        ui.dice = null;
        if (t.o === me) { if (t.a < 2) return ctx.toast('Servono almeno 2 armate per attaccare'); ui.from = id; ui.to = null; return ctx.rerender(); }
        if (ui.from != null && NB[ui.from].includes(id)) { ui.to = id; return ctx.rerender(); }
        return ctx.toast(ui.from == null ? 'Prima scegli un tuo territorio' : 'Puoi attaccare solo i territori vicini');
      }
      if (s.phase === 'spostamento') {
        if (t.o !== me) return;
        if (ui.from == null || (ui.from != null && ui.to != null) || !NB[ui.from].includes(id)) { if (t.a < 2) return ctx.toast('Servono almeno 2 armate'); ui.from = id; ui.to = null; ui.mv = null; }
        else { ui.to = id; ui.mv = null; }
        return ctx.rerender();
      }
    }
    async function attack(all) {
      const n = clone(s), f = ui.from, t = ui.to, A = n.terr[f], Dd = n.terr[t];
      let la = 0, ld = 0, lastRoll = null, rounds = 0;
      do {
        const ad = Math.min(3, A.a - 1), dd = Math.min(3, Dd.a);
        const ra = Array.from({ length: ad }, () => rand(6) + 1).sort((a, b) => b - a), rd = Array.from({ length: dd }, () => rand(6) + 1).sort((a, b) => b - a);
        let l1 = 0, l2 = 0;
        for (let i = 0; i < Math.min(ad, dd); i++) { if (ra[i] > rd[i]) l2++; else l1++; }
        A.a -= l1; Dd.a -= l2; la += l1; ld += l2; rounds++; lastRoll = { a: ra, d: rd, la: l1, ld: l2 };
      } while (all && A.a > 1 && Dd.a > 0 && rounds < 200);
      const defender = Dd.o, nm = ctx.person(me).username;
      n.last = { from: f, to: t };
      ui.dice = { ...lastRoll, la: all ? la : lastRoll.la, ld: all ? ld : lastRoll.ld }; ui.keepDice = true;
      lancioDadi(null, { gruppi: [{ valori: lastRoll.a, colore: '#ffd9d4', pip: '#c0392b', etichetta: '⚔️' }, { valori: lastRoll.d, colore: '#d6e6f6', pip: '#2f6fa8', etichetta: '🛡️' }],
        testo: Dd.a <= 0 ? '🏳️ Conquistato!' : all ? `Perdi ${la} · Perde ${ld}` : `Perdi ${lastRoll.la} · Perde ${lastRoll.ld}`, chi: all && rounds > 1 ? `${rounds} lanci, fino in fondo` : '' });
      navigator.vibrate?.(Dd.a <= 0 ? [20, 30, 60] : 15);
      if (Dd.a <= 0) {
        Dd.o = me; Dd.a = 0; n.conquered = true;
        n.log = [...n.log, `${nm} conquista ${CELLS[t].name} (−${la} / −${ld}).`];
        // eliminato? prende le sue carte
        if (!owned(n, defender)) { n.out = [...(n.out || []), defender]; n.cards[me] = [...(n.cards[me] || []), ...(n.cards[defender] || [])]; n.cards[defender] = []; n.log.push(`☠️ ${ctx.person(defender).username} è stato eliminato da ${nm}!`); }
        n.pending = { from: f, to: t, min: lastRoll.a.length };
        if (A.a - 1 <= 1) { Dd.a = A.a - 1; A.a = 1; delete n.pending; return finishOrMove(n); }
        n.phase = 'conquista';
      } else n.log = [...n.log, `${nm} attacca ${CELLS[t].name} da ${CELLS[f].name}: −${la} a sé, −${ld} a ${ctx.person(defender).username}.`];
      await ctx.move(n, me);
    }
    async function finishOrMove(n) {
      const mine = owned(n, me), need = n.goal === 'breve' ? Math.ceil(CELLS.length * 2 / 3) : CELLS.length;
      const alive = g.players.filter((p) => !(n.out || []).includes(p));
      if (mine >= need || alive.length === 1) { n.log = [...n.log, `🏆 ${ctx.person(me).username} conquista la mappa!`]; return ctx.move(n, null, { status: 'finita', winner: me, result: 'conquista' }); }
      return ctx.move(n, me);
    }
    async function endTurn(mv) {
      const n = clone(s), nm = ctx.person(me).username;
      if (mv) { n.terr[mv.from].a -= mv.k; n.terr[mv.to].a += mv.k; n.log = [...n.log, `${nm} sposta ${mv.k} armate in ${CELLS[mv.to].name}.`]; }
      if (n.conquered) { const c = shuffle(['ancora', 'vela', 'bora', 'ancora', 'vela', 'bora', 'jolly'])[0]; n.cards[me] = [...(n.cards[me] || []), c].slice(-6); n.log.push(`${nm} pesca una carta.`); }
      const next = ctx.nextAfter(me, n.out);
      n.phase = 'rinforzi'; n.bonus = reinforcements(n, next); n.conquered = false; delete n.last;
      if (g.players.indexOf(next) <= g.players.indexOf(me)) n.round = (n.round || 1) + 1;
      ui.from = ui.to = null; ui.mv = null;
      await ctx.move(n, next);
    }
  },
};

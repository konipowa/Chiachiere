// 🚢 Battaglia navale: schiera la flotta di nascosto, poi spara a turno. Se colpisci, spari ancora.
const FLEET = [4, 3, 3, 2, 2];
const NAMES = { 4: 'Corazzata', 3: 'Incrociatore', 2: 'Motovedetta' };
const clone = (s) => JSON.parse(JSON.stringify(s));
function shipCells(start, len, horiz) {
  const r = Math.floor(start / 8), c = start % 8;
  if (horiz ? c + len > 8 : r + len > 8) return null;
  return Array.from({ length: len }, (_, k) => (horiz ? start + k : start + k * 8));
}
function randomFleet() {
  for (let tries = 0; tries < 500; tries++) {
    const used = new Set(), ships = [];
    let ok = true;
    for (const len of FLEET) {
      let placed = false;
      for (let t = 0; t < 200 && !placed; t++) {
        const cells = shipCells(Math.floor(Math.random() * 64), len, Math.random() < 0.5);
        if (cells && cells.every((x) => !used.has(x))) { cells.forEach((x) => used.add(x)); ships.push(cells); placed = true; }
      }
      if (!placed) { ok = false; break; }
    }
    if (ok) return ships;
  }
  return null;
}
// forma delle navi: per ogni casella dice se è prua, centro o poppa e il verso
const partOf = (ships, i) => { for (const sh of ships || []) { const k = sh.indexOf(i); if (k < 0) continue; const o = sh.length > 1 && sh[1] - sh[0] === 1 ? 'h' : 'v'; return ` sp ${o} ${k === 0 ? 'p0' : k === sh.length - 1 ? 'p2' : 'p1'}`; } return ''; };
export default {
  kind: 'navale', name: 'Battaglia navale', emoji: '🚢', min: 2, max: 2,
  desc: 'Schiera di nascosto la tua flotta, poi spara a turno nel mare dell\'avversario. Chi affonda tutto vince.',
  rules: ['Prima ognuno schiera 5 navi (4, 3, 3, 2, 2 caselle), dritte e senza sovrapporle: le vede solo chi le ha messe.', 'Poi si spara a turno: se colpisci spari ancora, se fai acqua tocca all\'altro.', 'Vince chi affonda per primo tutta la flotta avversaria.'],
  initialState() { return { fase: 'schiera', pronti: [], colpi: {}, affondate: {}, log: ['Schierate le flotte!'] }; },
  skip(state, ctx) { return { state: clone(state), turn: ctx.nextAfter(ctx.g.turn) }; },
  // ── contro il computer: le stesse regole del server, eseguite sul telefono
  attore: (g) => (g.state.fase === 'schiera' ? g.players.find((p) => !(g.state.pronti || []).includes(p) && !p.startsWith('bot:')) : null) || g.turn,
  localStart(L) { L.g.players.filter((p) => p.startsWith('bot:')).forEach((b) => { L.sec[b] = { navi: randomFleet() }; L.g.state.pronti.push(b); }); if (L.g.state.pronti.length === L.g.players.length) L.g.state.fase = 'fuoco'; },
  local: {
    navale_place(L, me, { p_ships }, nm) {
      const g = L.g, st = g.state;
      if ((st.pronti || []).includes(me)) throw new Error('Hai già schierato la flotta');
      L.sec[me] = { navi: p_ships }; st.pronti.push(me); st.log.push(`${nm(me)} ha schierato la flotta.`);
      if (st.pronti.length === g.players.length) { st.fase = 'fuoco'; g.turn = g.players[0]; } else g.turn = g.players.find((p) => !st.pronti.includes(p));
      g.version++;
    },
    navale_fire(L, me, { p_cell }, nm) {
      const g = L.g, st = g.state, opp = g.players.find((p) => p !== me);
      if (g.turn !== me || st.fase !== 'fuoco') throw new Error('Non è il tuo turno');
      const shots = st.colpi[me] = st.colpi[me] || [];
      if (shots.some((x) => x.i === p_cell)) throw new Error('Lì hai già sparato');
      const ships = L.sec[opp].navi, ship = ships.find((sh) => sh.includes(p_cell)), hit = !!ship;
      shots.push({ i: p_cell, h: hit });
      const sunk = hit && ship.every((c) => shots.some((x) => x.i === c && x.h)) ? ship : null;
      if (sunk) (st.affondate[me] = st.affondate[me] || []).push(sunk);
      st.log.push(nm(me) + (sunk ? ' affonda una nave! 💥' : hit ? ' colpisce!' : ' fa acqua.'));
      st.ultimo = { da: me, i: p_cell, h: hit, affondata: !!sunk };
      const done = shots.filter((x) => x.h).length >= ships.flat().length;
      if (done) { st.navi_scoperte = { [opp]: ships }; g.status = 'finita'; g.winner = me; g.turn = null; } else g.turn = hit ? me : opp;
      g.version++;
      return { hit, sunk: !!sunk, done };
    },
  },
  async bot(ctx, level) {
    const g = ctx.g, s = g.state, me = ctx.me;
    if (s.fase === 'schiera') return ctx.rpc('navale_place', { p_ships: randomFleet() });
    const shots = s.colpi?.[me] || [], tried = new Set(shots.map((x) => x.i)), sunk = new Set((s.affondate?.[me] || []).flat());
    const open = shots.filter((x) => x.h && !sunk.has(x.i)).map((x) => x.i);
    const nb = (i) => [i - 8, i + 8, i % 8 ? i - 1 : -1, i % 8 < 7 ? i + 1 : -1].filter((x) => x >= 0 && x < 64 && !tried.has(x));
    let cand = [];
    if (open.length && level !== 'facile') {
      if (open.length >= 2) { // segue la linea dei colpi
        const horiz = open.some((a) => open.includes(a + 1) && Math.floor(a / 8) === Math.floor((a + 1) / 8));
        open.forEach((a) => nb(a).forEach((x) => { if (horiz ? Math.floor(x / 8) === Math.floor(a / 8) : x % 8 === a % 8) cand.push(x); }));
      }
      if (!cand.length) open.forEach((a) => cand.push(...nb(a)));
    }
    if (!cand.length) { const all = [...Array(64).keys()].filter((x) => !tried.has(x)); const par = level === 'difficile' ? all.filter((x) => (Math.floor(x / 8) + x) % 2 === 0) : all; cand = par.length ? par : all; }
    const cell = cand[Math.floor(Math.random() * cand.length)];
    await ctx.rpc('navale_fire', { p_version: g.version, p_cell: cell });
  },
  view(el, ctx) {
    const { h } = ctx, g = ctx.g, s = g.state, me = ctx.me, ui = ctx.ui, opp = g.players.find((p) => p !== me);
    const myShips = ctx.secret?.navi || null, ready = (s.pronti || []).includes(me);
    const grid = (cls, cellFn) => { const gEl = h('div', { class: 'nv-grid ' + cls }); for (let i = 0; i < 64; i++) gEl.append(cellFn(i)); return gEl; };
    if (s.fase === 'schiera') {
      if (ready || !g.players.includes(me)) {
        el.replaceChildren(h('div', { class: 'cq-phase' }, `⏳ Flotta schierata! Aspettiamo ${g.players.filter((p) => !(s.pronti || []).includes(p)).map((p) => ctx.person(p).username).join(', ')}`),
          myShips ? grid('mine', (i) => h('span', { class: 'nv-c' + (myShips.some((sh) => sh.includes(i)) ? ' ship' : '') })) : '');
        return;
      }
      ui.ships = ui.ships || []; ui.horiz = ui.horiz ?? true;
      const next = FLEET[ui.ships.length];
      const used = new Set(ui.ships.flat());
      el.replaceChildren(
        h('div', { class: 'cq-phase me' }, next ? `⚓ Piazza la ${NAMES[next].toLowerCase()} (${next} caselle): tocca dove inizia` : '✅ Flotta pronta! Confermala'),
        grid('mine place', (i) => h('button', { class: 'nv-c' + (used.has(i) ? ' ship' + partOf(ui.ships, i) : ''), onclick: () => {
          if (!next) return;
          const cells = shipCells(i, next, ui.horiz);
          if (!cells || cells.some((x) => used.has(x))) return ctx.toast('Non ci sta lì');
          ui.ships.push(cells); navigator.vibrate?.(10); ctx.rerender();
        } })),
        h('div', { class: 'row wrap', style: 'gap:6px;justify-content:center;margin-top:10px' },
          h('button', { class: 'btn small ghost', onclick: () => { ui.horiz = !ui.horiz; ctx.rerender(); } }, ui.horiz ? '↔️ In orizzontale' : '↕️ In verticale'),
          h('button', { class: 'btn small ghost', onclick: () => { ui.ships = randomFleet(); ctx.rerender(); } }, '🎲 A caso'),
          h('button', { class: 'btn small plain', onclick: () => { ui.ships = []; ctx.rerender(); } }, '↶ Ricomincia')),
        h('button', { class: 'btn block', style: 'margin-top:8px', disabled: !!next, onclick: async () => {
          const { error } = await ctx.rpc('navale_place', { p_game: g.id, p_ships: ui.ships });
          if (error) return ctx.toast(ctx.errMsg(error)); ui.ships = null; ctx.reload();
        } }, '⚓ Conferma la flotta'));
      return;
    }
    const myTurn = ctx.myTurn(), shots = s.colpi?.[me] || [], theirs = s.colpi?.[opp] || [];
    const sunkCells = new Set((s.affondate?.[me] || []).flat()), mySunk = new Set((s.affondate?.[opp] || []).flat());
    const revealed = s.navi_scoperte?.[opp];
    const enemy = grid('enemy' + (myTurn ? ' aim' : ''), (i) => {
      const sh = shots.find((x) => x.i === i), last = s.ultimo?.da === me && s.ultimo.i === i;
      return h('button', { class: 'nv-c' + (sh ? (sh.h ? ' hit' : ' miss') : '') + (sunkCells.has(i) ? ' sunk ship' + partOf(s.affondate?.[me], i) : '') + (revealed?.some((x) => x.includes(i)) && !sh ? ' ship' + partOf(revealed, i) : '') + (last ? ' last' : ''), disabled: !myTurn || !!sh, onclick: () => fire(i) }, sh ? (sh.h ? (sunkCells.has(i) ? '💥' : '🔥') : '•') : '');
    });
    const mine = grid('mine small', (i) => {
      const sh = theirs.find((x) => x.i === i), ship = myShips?.some((x) => x.includes(i)), last = s.ultimo?.da === opp && s.ultimo.i === i;
      return h('span', { class: 'nv-c' + (ship ? ' ship' + partOf(myShips, i) : '') + (sh ? (sh.h ? ' hit' : ' miss') : '') + (mySunk.has(i) ? ' sunk' : '') + (last ? ' last' : '') }, sh ? (sh.h ? '🔥' : '•') : '');
    });
    const left = (who) => 5 - (s.affondate?.[who] || []).length;
    el.replaceChildren(
      h('div', { class: 'cq-phase' + (myTurn ? ' me' : '') }, g.status !== 'in_corso' ? '' : myTurn ? (s.ultimo?.da === me && s.ultimo.h ? '🔥 Colpito! Spara ancora' : '🎯 Tocca a te: scegli dove sparare') : `⏳ Spara ${ctx.person(g.turn).username}…`),
      h('div', { class: 'nv-lbl' }, `🎯 Il mare di ${ctx.person(opp).username} · navi rimaste ${left(me)}`), enemy,
      h('div', { class: 'nv-lbl' }, `🛟 La tua flotta · navi rimaste ${left(opp)}`), mine,
      h('div', { class: 'cq-log' }, (s.log || []).slice(-3).reverse().map((l) => h('div', {}, l))));
    async function fire(i) {
      if (ctx.ui.sparo === g.version) return; ctx.ui.sparo = g.version; // un colpo alla volta: i tocchi ripetuti ingolfavano il server
      const { data, error } = await ctx.rpc('navale_fire', { p_game: g.id, p_version: g.version, p_cell: i });
      if (error) ctx.ui.sparo = null;
      if (error) return ctx.toast(ctx.errMsg(error));
      navigator.vibrate?.(data?.hit ? [30, 40, 60] : 10);
      ctx.toast(data?.done ? '🏆 Flotta nemica affondata!' : data?.sunk ? '💥 Affondata!' : data?.hit ? '🔥 Colpito!' : '💦 Acqua…');
      ctx.reload();
    }
  },
};

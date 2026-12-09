// 🏠 Affari a Trieste: compravendita di vie e piazze di Trieste, affitti, case e alberghi. Vince chi resta in piedi
// (o il più ricco dopo i giri scelti). Le carte sono "Bora!" e "Al bar".
import { pawnSVG, forseLancio, scuotiPer } from './pezzi.js?v=181';

const GRP = {
  marrone: { col: '#8d5a3b', house: 50 }, celeste: { col: '#7fd0f0', house: 50 }, rosa: { col: '#e86fb4', house: 100 }, arancio: { col: '#f39c3c', house: 100 },
  rosso: { col: '#e74c3c', house: 150 }, giallo: { col: '#f4d03f', house: 150 }, verde: { col: '#27ae60', house: 200 }, blu: { col: '#2c4fb8', house: 200 },
};
// [nome, tipo, gruppo/valore, prezzo, affitti]
const SQ = [
  ['Via!', 'via'], ['Borgo San Sergio', 'p', 'marrone', 60, [2, 10, 30, 90, 160, 250]], ['Al bar', 'caffe'], ['Valmaura', 'p', 'marrone', 60, [4, 20, 60, 180, 320, 450]], ['Tassa sul caffè', 'tassa', 200],
  ['Stazione Centrale', 'st', 'st', 200], ['Via Flavia', 'p', 'celeste', 100, [6, 30, 90, 270, 400, 550]], ['Bora!', 'bora'], ['Servola', 'p', 'celeste', 100, [6, 30, 90, 270, 400, 550]], ['Roiano', 'p', 'celeste', 120, [8, 40, 100, 300, 450, 600]],
  ['Coroneo', 'carcere'], ['San Giacomo', 'p', 'rosa', 140, [10, 50, 150, 450, 625, 750]], ['Acquedotto Teresiano', 'ut', 'ut', 150], ["Via dell'Istria", 'p', 'rosa', 140, [10, 50, 150, 450, 625, 750]], ['Rozzol', 'p', 'rosa', 160, [12, 60, 180, 500, 700, 900]],
  ['Tram di Opicina', 'st', 'st', 200], ['Viale Miramare', 'p', 'arancio', 180, [14, 70, 200, 550, 750, 950]], ['Al bar', 'caffe'], ['Barcola', 'p', 'arancio', 180, [14, 70, 200, 550, 750, 950]], ['Grignano', 'p', 'arancio', 200, [16, 80, 220, 600, 800, 1000]],
  ['Al Pedocin', 'libero'], ['Via Battisti', 'p', 'rosso', 220, [18, 90, 250, 700, 875, 1050]], ['Bora!', 'bora'], ['Viale XX Settembre', 'p', 'rosso', 220, [18, 90, 250, 700, 875, 1050]], ['Piazza Goldoni', 'p', 'rosso', 240, [20, 100, 300, 750, 925, 1100]],
  ['Porto Vecchio', 'st', 'st', 200], ['Via Carducci', 'p', 'giallo', 260, [22, 110, 330, 800, 975, 1150]], ['Corso Italia', 'p', 'giallo', 260, [22, 110, 330, 800, 975, 1150]], ['Faro della Vittoria', 'ut', 'ut', 150], ['Via San Nicolò', 'p', 'giallo', 280, [24, 120, 360, 850, 1025, 1200]],
  ['Vai al Coroneo', 'vaicarcere'], ['Piazza della Borsa', 'p', 'verde', 300, [26, 130, 390, 900, 1100, 1275]], ['Canal Grande', 'p', 'verde', 300, [26, 130, 390, 900, 1100, 1275]], ['Al bar', 'caffe'], ['Teatro Romano', 'p', 'verde', 320, [28, 150, 450, 1000, 1200, 1400]],
  ['Aeroporto di Ronchi', 'st', 'st', 200], ['Bora!', 'bora'], ['Molo Audace', 'p', 'blu', 350, [35, 175, 500, 1100, 1300, 1500]], ['Multa per la Bora', 'tassa', 100], ['Piazza Unità', 'p', 'blu', 400, [50, 200, 600, 1400, 1700, 2000]],
].map(([name, t, g, price, rent], i) => ({ i, name, t, g: t === 'tassa' ? null : g, price: t === 'tassa' ? null : price, tax: t === 'tassa' ? g : null, rent }));
const ICO = { via: '➡️', caffe: '☕', bora: '🌬️', tassa: '💶', st: '🚋', ut: '💡', carcere: '🚔', vaicarcere: '👮', libero: '🏖️' };
const STATION_ICO = { 5: '🚉', 15: '🚋', 25: '⛴️', 35: '✈️' };
const BUYABLE = (q) => ['p', 'st', 'ut'].includes(q.t);
const COLORS = ['#e74c3c', '#2f80ed', '#27ae60', '#f2c94c', '#9b51e0', '#f2994a'];
const BORA = [
  ['La Bora ti spinge fino in Piazza Unità!', { to: 39 }], ['Raffica da 150 km/h: torni al Via! e incassi 200 €', { to: 0 }], ['Prendi il Tram di Opicina', { to: 15 }],
  ['La Bora ti porta in Viale XX Settembre', { to: 23 }], ['Un colpo di vento ti fa indietreggiare di 3 caselle', { back: 3 }], ['La Bora ti ha strappato il cappello: paghi 15 €', { pay: 15 }],
  ['Vinci la regata della Barcolana: +150 €', { get: 150 }], ['Ti fermano col monopattino controvento: vai al Coroneo!', { jail: true }], ['Esci di prigione gratis (tienila)', { card: true }],
  ['Il tetto di casa vola via: 25 € per casa, 100 € per albergo', { repair: [25, 100] }], ['Sei nominato capitano del molo: paghi 50 € a ogni giocatore', { payAll: 50 }], ['Vai alla stazione più vicina', { station: true }],
];
const CAFFE = [
  ['Errore della banca a tuo favore: +200 €', { get: 200 }], ['Il barista ti fa lo sconto: +50 €', { get: 50 }], ['Hai ordinato un "nero in b" per tutti: −50 €', { pay: 50 }],
  ['È il tuo compleanno: ogni giocatore ti dà 10 €', { getAll: 10 }], ['Vinci a briscola: +100 €', { get: 100 }], ['Visita dal dentista: −100 €', { pay: 100 }],
  ['Rimborso delle tasse: +20 €', { get: 20 }], ['Torna al Via!', { to: 0 }], ['Litighi per il parcheggio: vai al Coroneo!', { jail: true }], ['Esci di prigione gratis (tienila)', { card: true }],
  ['Eredità dalla zia di Opicina: +100 €', { get: 100 }], ['Lavori in casa: 40 € per casa, 115 € per albergo', { repair: [40, 115] }],
];
const clone = (s) => JSON.parse(JSON.stringify(s));
const rand = (n) => Math.floor(Math.random() * n);
const shuffled = (n) => { const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const groupOf = (g) => SQ.filter((q) => q.g === g);
const eur = (n) => `${n.toLocaleString('it-IT')} €`;

function rentOf(s, q, dice) {
  const o = s.own[q.i]; if (o == null || s.mort[q.i]) return 0;
  if (q.t === 'st') { const n = SQ.filter((x) => x.t === 'st' && s.own[x.i] === o && !s.mort[x.i]).length; return 25 * 2 ** (n - 1); }
  if (q.t === 'ut') { const n = SQ.filter((x) => x.t === 'ut' && s.own[x.i] === o).length; return (n === 2 ? 10 : 4) * (dice || 7); }
  const hs = s.houses[q.i] || 0;
  if (hs) return q.rent[hs];
  const full = groupOf(q.g).every((x) => s.own[x.i] === o);
  return q.rent[0] * (full ? 2 : 1);
}
const worth = (s, pid) => s.money[pid] + SQ.reduce((a, q) => a + (s.own[q.i] === pid ? (s.mort[q.i] ? q.price / 2 : q.price) + (s.houses[q.i] || 0) * (GRP[q.g]?.house || 0) : 0), 0);

/* ---------- 🔨 asta: chi rinuncia a comprare manda la casella all'asta; si rilancia a turno ---------- */
function nextBidder(s, players, cur) {
  const a = s.asta, n = players.length, i0 = players.indexOf(cur);
  for (let k = 1; k <= n; k++) { const p = players[(i0 + k) % n]; if ((s.out || []).includes(p) || a.passed.includes(p) || p === a.leader) continue; return p; }
  return null;
}
// chiude l'asta e restituisce di chi è il turno
function closeAuction(s, nm) {
  const a = s.asta, q = SQ[a.q];
  if (a.leader) { s.money[a.leader] -= a.bid; s.own[q.i] = a.leader; s.log.push(`🔨 ${nm(a.leader)} si aggiudica ${q.name} all'asta per ${eur(a.bid)}!`); }
  else s.log.push(`🔨 Nessuno offre per ${q.name}: resta libera.`);
  s.phase = a.after; const back = a.from; delete s.asta; return back;
}
// dopo un rilancio o un "passo" di cur: a chi tocca (null = asta chiusa, turno già restituito in s)
function auctionStep(s, players, cur, nm) {
  const nx = nextBidder(s, players, cur);
  if (nx) return nx;
  return closeAuction(s, nm);
}
const tradeable = (s, q) => !groupOf(q.g || '_').some((x) => s.houses[x.i]) && !s.houses[q.i];
// valore di uno scambio per chi lo riceve (per il computer)
function tradeValue(s, pid, gets, gives, money) {
  // valore del patrimonio "strategico" prima e dopo lo scambio: i gruppi completi valgono molto di più
  const worthOf = (owned) => SQ.reduce((a, q) => { if (!owned.has(q.i)) return a; let x = s.mort[q.i] ? q.price / 2 : q.price; if (q.g && GRP[q.g] && groupOf(q.g).every((y) => owned.has(y.i))) x *= 2.2; return a + x; }, 0);
  const before = new Set(SQ.filter((q) => s.own[q.i] === pid).map((q) => q.i)), after = new Set([...before].filter((i) => !gives.includes(i)).concat(gets));
  return worthOf(after) - worthOf(before) * 1.0 - gives.length * 15 + money;
}

// 🤖 il computer: compra se gli restano soldi di scorta, costruisce sui gruppi completi, esce presto dal Coroneo
async function botTurn(ctx, level) {
  const M = AFFARI; M.view(document.createElement('div'), ctx);
  const A = ctx.ui.actions, s = ctx.g.state, me = ctx.me, money = s.money[me];
  const reserve = level === 'facile' ? 0 : level === 'difficile' ? 120 : 200;
  if (s.phase === 'tira') {
    if (s.jail[me] != null && s.round < 12 && level !== 'facile') { if (s.jailCards[me]) return A.payJail(true); if (money >= 50 + reserve) return A.payJail(false); }
    return A.roll();
  }
  if (s.phase === 'compra') {
    const q = SQ[s.pending], grp = q.g && GRP[q.g] ? groupOf(q.g) : [];
    const completes = grp.length && grp.filter((x) => x.i !== q.i).every((x) => s.own[x.i] === me);
    const blocks = grp.some((x) => s.own[x.i] && s.own[x.i] !== me);
    const want = money >= q.price && (money - q.price >= reserve || (completes && level === 'difficile' && money - q.price >= 0)) && (level === 'facile' ? Math.random() < 0.8 : true) && !(blocks && level === 'difficile' && money - q.price < reserve * 1.5);
    return A.buy(!!want);
  }
  if (s.phase === 'asta') {
    const a = s.asta, q = SQ[a.q], grp = q.g && GRP[q.g] ? groupOf(q.g) : [];
    let val = q.price * (level === 'facile' ? 0.8 + Math.random() * 0.4 : 1.05);
    if (grp.length && grp.filter((x) => x.i !== q.i).every((x) => s.own[x.i] === me)) val *= 1.8;
    else if (level === 'difficile' && grp.some((x) => s.own[x.i] && s.own[x.i] !== me) && grp.filter((x) => x.i !== q.i).every((x) => s.own[x.i] && s.own[x.i] !== me)) val *= 1.5; // non lasciargli il gruppo
    const step = a.bid < 100 ? 10 : a.bid < 300 ? 20 : 50, nb = Math.max(10, a.bid + step);
    return nb <= Math.min(val, money - reserve * 0.5) ? A.auction(nb) : A.auction(0);
  }
  if (s.phase === 'scambio') {
    const t = s.scambio, v = tradeValue(s, me, t.give, t.get, t.money);
    const ok = level === 'facile' ? v > -40 : v > (level === 'difficile' ? 60 : 20);
    return A.answerTrade(ok && s.money[me] >= -t.money);
  }
  if (s.phase === 'fine') {
    if (level !== 'facile') {
      // riscatta un'ipoteca se è ricco
      const mortd = SQ.find((q) => s.own[q.i] === me && s.mort[q.i] && money - Math.ceil(q.price * 0.55) > reserve * 2);
      if (mortd) return A.act('unmort', mortd);
      // costruisce in modo uniforme sui gruppi completi
      const cand = SQ.filter((q) => q.t === 'p' && s.own[q.i] === me && GRP[q.g]).filter((q) => {
        const grp = groupOf(q.g), hs = s.houses[q.i] || 0, minH = Math.min(...grp.map((x) => s.houses[x.i] || 0));
        return grp.every((x) => s.own[x.i] === me && !s.mort[x.i]) && hs < 5 && hs === minH && money - GRP[q.g].house >= reserve;
      }).sort((a, b) => b.price - a.price);
      if (cand.length) return A.act('build', cand[0]);
    }
    return A.endTurn();
  }
}

const AFFARI = {
  kind: 'affari', name: 'Affari a Trieste', emoji: '🏠', min: 2, max: 6,
  desc: 'Compra vie e piazze di Trieste, costruisci case e alberghi e fai pagare l\'affitto agli amici. Occhio alla Bora!',
  options: [{ key: 'giri', label: '🏁 Numero di giri', def: 15, choices: [[15, '15 giri'], [30, '30 giri'], [0, 'Illimitato (fino alla bancarotta)']] }],
  rules: ['Tira i dadi e muoviti. Se finisci su una casella libera puoi comprarla; se è di un altro, paghi l\'affitto (automatico).', 'Con tutte le vie dello stesso colore l\'affitto raddoppia e puoi costruire case (fino a 4, poi l\'albergo), in modo uniforme.',
    'Ogni passaggio dal Via! vale 200 €. Con un doppio ritiri; tre doppi di fila e finisci al Coroneo.', 'Al Coroneo: paghi 50 €, usi la carta o provi a fare un doppio (dopo 3 tentativi paghi).',
    'Se non compri una casella libera va all\'asta: tutti (anche tu) rilanciano a turno, vince l\'offerta più alta.', 'Nel tuo turno puoi proporre uno scambio a un altro giocatore: vie, stazioni e soldi. Lui accetta o rifiuta.', 'Se non hai soldi, vendi case e ipotechi in automatico; se non basta, sei in bancarotta.', 'Con la durata a giri, alla fine vince chi ha il patrimonio più alto.'],
  color: (s, pid, i) => COLORS[i],
  isOut: (s, pid) => (s.out || []).includes(pid),
  // chi esce: le sue vie (e le case) tornano alla banca, i soldi spariscono
  abbandonaTesto: 'Le tue vie tornano alla banca.',
  // restituisce { state, turn } quando serve decidere a chi passa (aste e scambi in corso)
  abbandona: (s, pid, g) => {
    for (const k of Object.keys(s.own || {})) if (s.own[k] === pid) { delete s.own[k]; delete s.mort?.[k]; delete s.houses?.[k]; }
    if (s.money) s.money[pid] = 0; s.out = [...new Set([...(s.out || []), pid])]; if (s.jail) delete s.jail[pid];
    const nm = () => 'Il banditore';
    if (s.asta) { // asta in corso: chi esce passa; se era il migliore offerente l'offerta salta
      const a = s.asta; if (a.leader === pid) { a.leader = null; a.bid = 0; } if (!a.passed.includes(pid)) a.passed.push(pid);
      if (g.turn === pid) { const t = auctionStep(s, g.players, pid, nm); return { state: s, turn: t === pid ? null : t }; }
      if (a.from === pid) a.from = null;
      return { state: s };
    }
    if (s.scambio && (s.scambio.from === pid || s.scambio.to === pid)) { // scambio annullato
      const t = s.scambio; s.phase = t.back; delete s.scambio;
      if (t.from !== pid) return { state: s, turn: t.from };
    }
    if (g.turn === pid) { s.phase = 'tira'; s.dice = null; s.card = null; s.doubles = 0; } // tocca al prossimo, che inizia il suo turno
    return { state: s };
  },
  initialState(players, opts) {
    return { pos: Object.fromEntries(players.map((p) => [p, 0])), money: Object.fromEntries(players.map((p) => [p, 1500])), own: {}, houses: {}, mort: {}, jail: {}, jailCards: {},
      phase: 'tira', dice: null, doubles: 0, round: 1, giri: opts.giri ?? 20, out: [], bora: shuffled(BORA.length), caffe: shuffled(CAFFE.length), bi: 0, ci: 0, log: ['Si parte dal Via! con 1.500 € a testa.'] };
  },
  skip(state, ctx) {
    const s = clone(state), cur = ctx.g.turn, nm = (p) => ctx.person?.(p)?.username || 'qualcuno';
    if (s.phase === 'asta') { s.asta.passed.push(cur); s.log.push(`${nm(cur)} non risponde: passa.`); return { state: s, turn: auctionStep(s, ctx.g.players, cur, nm) }; }
    if (s.phase === 'scambio') { const t = s.scambio; s.log.push(`${nm(cur)} non risponde allo scambio.`); s.phase = t.back; delete s.scambio; return { state: s, turn: t.from }; }
    s.phase = 'tira'; s.doubles = 0; s.pending = null; return { state: s, turn: ctx.nextAfter(cur, s.out) };
  },
  badge: null,
  bot: botTurn,
  view(el, ctx) {
    const { h } = ctx, g = ctx.g, s = g.state, me = ctx.me, ui = ctx.ui, myTurn = ctx.myTurn();
    const col = (pid) => COLORS[g.players.indexOf(pid)] || '#999', nm = (pid) => ctx.person(pid).username;
    // ---- tabellone 11x11 ----
    const posOf = (i) => (i <= 10 ? [10, 10 - i] : i <= 20 ? [10 - (i - 10), 0] : i <= 30 ? [0, i - 20] : [i - 30, 10]);
    const board = h('div', { class: 'af-board' });
    for (const q of SQ) {
      const [r, c] = posOf(q.i), side = q.i < 10 ? 'b' : q.i < 20 ? 'l' : q.i < 30 ? 't' : 'r', corner = q.i % 10 === 0;
      const o = s.own[q.i], hs = s.houses[q.i] || 0, here = g.players.filter((p) => s.pos[p] === q.i && !(s.out || []).includes(p));
      const cell = h('button', { class: `af-sq ${side}${corner ? ' corner' : ''}${s.last === q.i ? ' last' : ''}${s.mort[q.i] ? ' mort' : ''}`, style: `grid-row:${r + 1};grid-column:${c + 1}`, onclick: () => info(q) },
        q.t === 'p' ? h('i', { class: 'af-band', style: `background:${GRP[q.g].col}` }, hs ? (hs === 5 ? h('b', { class: 'af-hotel' }) : Array.from({ length: hs }, () => h('b', { class: 'af-house' }))) : '') : null,
        h('span', { class: 'af-ico' }, q.t === 'p' ? '' : q.t === 'st' ? STATION_ICO[q.i] : ICO[q.t]),
        h('span', { class: 'af-nm' }, q.name),
        o ? h('b', { class: 'af-own', style: `background:${col(o)}` }) : null,
        here.length ? h('span', { class: 'af-tok' + (here.length > 1 ? ' many' : '') }, here.map((p) => { const e = h('em', { title: ctx.person(p).username }); e.innerHTML = pawnSVG(col(p)); return e; })) : null);
      board.append(cell);
    }
    // centro
    const center = h('div', { class: 'af-center' });
    center.append(h('div', { class: 'af-logo' }, h('b', {}, 'AFFARI'), h('span', {}, 'a Trieste')));
    forseLancio(ctx.ui, s.tiro, s.dice, { chi: s.chi ? (s.chi === me ? 'Hai tirato tu' : `Ha tirato ${nm(s.chi)}`) : '' });
    center.append(h('div', { class: 'af-money' }, g.players.map((p) => h('div', { class: (s.out || []).includes(p) ? 'out' : g.turn === p ? 'on' : '' }, h('i', { style: `background:${col(p)}` }), nm(p), h('b', {}, eur(s.money[p]))))));
    board.append(center);
    // ---- azioni ----
    const panel = h('div', { class: 'af-panel' });
    const inJail = s.jail[me] != null;
    if (g.status === 'in_corso' && !myTurn) panel.append(h('div', { class: 'cq-phase' }, `⏳ Tocca a ${nm(g.turn)}`));
    if (myTurn && s.phase === 'tira') {
      panel.append(h('div', { class: 'cq-phase me' }, inJail ? `🚔 Sei al Coroneo (tentativo ${s.jail[me] + 1}/3)` : s.doubles ? '🎲 Doppio! Tira ancora' : '🎲 Tocca a te: tira i dadi'));
      const btns = h('div', { class: 'row', style: 'gap:6px;justify-content:center;flex-wrap:wrap' }, scuotiPer(h('button', { class: 'btn', onclick: roll }, '🎲 Tira i dadi'), roll));
      panel.append(btns, h('div', { class: 'scuoti-hint' }, '📳 …oppure scuoti il telefono'));
      if (inJail) { btns.append(h('button', { class: 'btn ghost', disabled: s.money[me] < 50, onclick: () => payJail(false) }, '💶 Paga 50 €')); if (s.jailCards[me]) btns.append(h('button', { class: 'btn ghost', onclick: () => payJail(true) }, '🃏 Usa la carta')); }
    }
    if (myTurn && s.phase === 'compra') {
      const q = SQ[s.pending];
      panel.append(h('div', { class: 'cq-phase me' }, `${q.name}: costa ${eur(q.price)}. La compri?`),
        h('div', { class: 'row', style: 'gap:6px;justify-content:center' },
          h('button', { class: 'btn', disabled: s.money[me] < q.price, onclick: () => buy(true) }, `✅ Compra (${eur(q.price)})`),
          h('button', { class: 'btn plain', onclick: () => buy(false) }, 'No, grazie')));
    }
    if (s.phase === 'asta') {
      const a = s.asta, q = SQ[a.q], mine = g.turn === me;
      const steps = [10, 50, 100].map((k) => Math.max(10, a.bid + k));
      panel.append(h('div', { class: 'af-auction' },
        h('div', { class: 'af-au-h' }, '🔨 ASTA · ', h('b', {}, q.name), h('span', { class: 'muted small' }, ` (valore ${eur(q.price)})`)),
        h('div', { class: 'af-au-bid' }, a.leader ? [h('span', {}, 'Offerta più alta'), h('b', {}, eur(a.bid)), h('span', { style: `color:${col(a.leader)};font-weight:800` }, nm(a.leader))] : h('span', {}, 'Nessuna offerta per ora')),
        a.passed.length ? h('div', { class: 'muted small' }, `Hanno passato: ${a.passed.map(nm).join(', ')}`) : null,
        mine && myTurn ? h('div', { class: 'row wrap', style: 'gap:6px;justify-content:center;margin-top:8px' },
          steps.map((v) => h('button', { class: 'btn small', disabled: s.money[me] < v, onclick: () => auction(v) }, `+ ${eur(v - a.bid)} → ${eur(v)}`)),
          h('button', { class: 'btn small plain', onclick: () => auction(0) }, '✋ Passo'))
          : h('div', { class: 'cq-phase' }, `⏳ Rilancia ${nm(g.turn)}…`)));
    }
    if (s.phase === 'scambio') {
      const t = s.scambio, mine = g.turn === me && myTurn;
      const list = (ids) => ids.length ? ids.map((i) => h('span', { class: 'af-chip', style: `border-color:${SQ[i].g && GRP[SQ[i].g] ? GRP[SQ[i].g].col : '#888'}` }, SQ[i].name)) : [h('span', { class: 'muted small' }, 'niente')];
      panel.append(h('div', { class: 'af-trade' }, h('div', { class: 'af-au-h' }, `🤝 ${nm(t.from)} propone uno scambio a ${nm(t.to)}`),
        h('div', { class: 'af-tr-cols' },
          h('div', {}, h('b', {}, `${nm(t.from)} dà`), h('div', { class: 'af-chips' }, list(t.give)), t.money > 0 ? h('div', { class: 'af-tr-m' }, `+ ${eur(t.money)}`) : null),
          h('div', { class: 'af-tr-arrow' }, '⇄'),
          h('div', {}, h('b', {}, `${nm(t.to)} dà`), h('div', { class: 'af-chips' }, list(t.get)), t.money < 0 ? h('div', { class: 'af-tr-m' }, `+ ${eur(-t.money)}`) : null)),
        mine ? h('div', { class: 'row', style: 'gap:6px;justify-content:center;margin-top:8px' },
          h('button', { class: 'btn small', disabled: s.money[me] < -t.money, onclick: () => answerTrade(true) }, '✅ Accetto'), h('button', { class: 'btn small plain', onclick: () => answerTrade(false) }, '❌ No'))
          : h('div', { class: 'cq-phase' }, `⏳ Decide ${nm(t.to)}…`)));
    }
    if (myTurn && s.phase === 'fine') {
      panel.append(h('div', { class: 'cq-phase me' }, '🏗️ Puoi costruire o ipotecare (tocca le tue caselle), poi passa'),
        h('button', { class: 'btn block', onclick: endTurn }, '⏭️ Fine turno'));
    }
    if (myTurn && ['tira', 'fine'].includes(s.phase) && g.players.some((p) => p !== me && !(s.out || []).includes(p)))
      panel.append(h('button', { class: 'btn small ghost', style: 'margin-top:8px;width:100%', onclick: tradeSheet }, '🤝 Proponi uno scambio'));
    if (s.card) panel.append(h('div', { class: 'af-card ' + s.card.deck }, h('b', {}, s.card.deck === 'bora' ? '🌬️ BORA!' : '☕ AL BAR'), h('div', {}, s.card.text)));
    const mine = SQ.filter((q) => s.own[q.i] === me);
    const props = h('div', { class: 'af-props' }, h('div', { class: 'muted small', style: 'font-weight:700' }, `🏘️ Le tue proprietà (${mine.length}) · patrimonio ${eur(worth(s, me))}`),
      h('div', { class: 'af-chips' }, mine.map((q) => h('button', { class: 'af-chip' + (s.mort[q.i] ? ' mort' : ''), style: `border-color:${q.t === 'p' ? GRP[q.g].col : '#888'}`, onclick: () => info(q) }, q.t === 'p' ? '' : q.t === 'st' ? STATION_ICO[q.i] : '💡', q.name, s.houses[q.i] ? ` ${s.houses[q.i] === 5 ? '🏨' : '🏠×' + s.houses[q.i]}` : ''))));
    const log = h('div', { class: 'cq-log' }, (s.log || []).slice(-4).reverse().map((l) => h('div', {}, l)));
    el.replaceChildren(board, panel, mine.length ? props : '', log, s.giri ? h('div', { class: 'muted small center', style: 'margin-top:6px' }, `Giro ${Math.min(s.round, s.giri)} di ${s.giri}`) : '');

    /* ---------- dettaglio casella ---------- */
    function info(q) {
      const o = s.own[q.i], hs = s.houses[q.i] || 0, canAct = myTurn && ['fine', 'tira'].includes(s.phase) && o === me;
      const grp = q.g && GRP[q.g] ? groupOf(q.g) : [], full = grp.length && grp.every((x) => s.own[x.i] === me) && grp.every((x) => !s.mort[x.i]);
      const minH = grp.length ? Math.min(...grp.map((x) => s.houses[x.i] || 0)) : 0, maxH = grp.length ? Math.max(...grp.map((x) => s.houses[x.i] || 0)) : 0;
      const canBuild = canAct && q.t === 'p' && full && hs < 5 && hs === minH && s.money[me] >= GRP[q.g].house;
      const canSell = canAct && hs > 0 && hs === maxH;
      const canMort = canAct && !s.mort[q.i] && !grp.some((x) => s.houses[x.i]);
      const canUnmort = canAct && s.mort[q.i] && s.money[me] >= Math.ceil(q.price * 0.55);
      ctx.openSheet(h('div', {},
        h('div', { class: 'af-deed', style: q.t === 'p' ? `--gc:${GRP[q.g].col}` : '' }, h('div', { class: 'af-deed-h' }, q.t === 'st' ? STATION_ICO[q.i] : ICO[q.t] || '', ' ', q.name),
          q.t === 'p' ? h('table', {}, ['Terreno', '1 casa', '2 case', '3 case', '4 case', 'Albergo'].map((l, k) => h('tr', { class: hs === k && o ? 'on' : '' }, h('td', {}, l), h('td', {}, eur(q.rent[k])))),
            h('tr', {}, h('td', {}, 'Costo casa'), h('td', {}, eur(GRP[q.g].house)))) : null,
          q.t === 'st' ? h('p', {}, 'Affitto: 25 € · con 2: 50 € · con 3: 100 € · con 4: 200 €') : null,
          q.t === 'ut' ? h('p', {}, 'Affitto: 4 volte i dadi, 10 volte se hai entrambe') : null,
          q.tax ? h('p', {}, `Paghi ${eur(q.tax)}`) : null,
          BUYABLE(q) ? h('p', { class: 'muted' }, `Prezzo ${eur(q.price)} · ${o ? `di ${nm(o)}${s.mort[q.i] ? ' (ipotecata)' : ''}` : 'libera'}`) : null),
        canAct ? h('div', { class: 'row wrap', style: 'gap:6px;margin-top:10px' },
          canBuild ? h('button', { class: 'btn small', onclick: () => act('build', q) }, `🏗️ ${hs === 4 ? 'Albergo' : 'Casa'} (${eur(GRP[q.g].house)})`) : null,
          canSell ? h('button', { class: 'btn small ghost', onclick: () => act('sell', q) }, `Vendi ${hs === 5 ? 'albergo' : 'casa'} (+${eur(GRP[q.g].house / 2)})`) : null,
          canMort ? h('button', { class: 'btn small ghost', onclick: () => act('mort', q) }, `Ipoteca (+${eur(q.price / 2)})`) : null,
          canUnmort ? h('button', { class: 'btn small ghost', onclick: () => act('unmort', q) }, `Riscatta (−${eur(Math.ceil(q.price * 0.55))})`) : null) : null,
        h('button', { class: 'btn block plain', style: 'margin-top:10px', onclick: ctx.closeSheet }, 'Chiudi')));
    }
    async function act(kind, q) {
      const n = clone(s), cost = GRP[q.g]?.house || 0;
      if (kind === 'build') { n.houses[q.i] = (n.houses[q.i] || 0) + 1; n.money[me] -= cost; n.log.push(`${nm(me)} costruisce ${n.houses[q.i] === 5 ? 'un albergo' : 'una casa'} in ${q.name}.`); }
      if (kind === 'sell') { n.houses[q.i]--; n.money[me] += cost / 2; n.log.push(`${nm(me)} vende una casa in ${q.name}.`); }
      if (kind === 'mort') { n.mort[q.i] = true; n.money[me] += q.price / 2; n.log.push(`${nm(me)} ipoteca ${q.name}.`); }
      if (kind === 'unmort') { delete n.mort[q.i]; n.money[me] -= Math.ceil(q.price * 0.55); n.log.push(`${nm(me)} riscatta ${q.name}.`); }
      if (!ctx.bot) ctx.closeSheet(); await ctx.move(n, me);
    }
    ctx.ui.actions = { roll, buy, payJail, endTurn, act, auction, answerTrade };
    async function auction(v) {
      const n = clone(s), a = n.asta;
      if (v) { if (v <= a.bid || v > n.money[me]) return; a.bid = v; a.leader = me; n.log.push(`🔨 ${nm(me)} offre ${eur(v)} per ${SQ[a.q].name}.`); }
      else { a.passed.push(me); n.log.push(`${nm(me)} passa.`); }
      const next = auctionStep(n, g.players, me, nm);
      await ctx.move(n, next);
    }
    async function answerTrade(yes) {
      const n = clone(s), t = n.scambio;
      if (yes) {
        if (n.money[t.from] < t.money || n.money[t.to] < -t.money) yes = false;
        if (![...t.give].every((i) => n.own[i] === t.from) || ![...t.get].every((i) => n.own[i] === t.to)) yes = false;
      }
      if (yes) { t.give.forEach((i) => (n.own[i] = t.to)); t.get.forEach((i) => (n.own[i] = t.from)); n.money[t.from] -= t.money; n.money[t.to] += t.money; n.log.push(`🤝 Scambio fatto tra ${nm(t.from)} e ${nm(t.to)}!`); }
      else n.log.push(`${nm(t.to)} rifiuta lo scambio di ${nm(t.from)}.`);
      n.phase = t.back; delete n.scambio; await ctx.move(n, t.from);
    }
    function tradeSheet() {
      const others = g.players.filter((p) => p !== me && !(s.out || []).includes(p));
      let to = others[0], give = new Set(), get = new Set(), money = 0;
      const box = h('div');
      const props = (pid, set) => SQ.filter((q) => s.own[q.i] === pid && tradeable(s, q)).map((q) => h('button', { class: 'af-chip' + (set.has(q.i) ? ' on' : '') + (s.mort[q.i] ? ' mort' : ''), style: `border-color:${q.g && GRP[q.g] ? GRP[q.g].col : '#888'}`, onclick: () => { set.has(q.i) ? set.delete(q.i) : set.add(q.i); draw(); } }, q.name));
      const draw = () => box.replaceChildren(
        h('h2', { style: 'margin-top:0' }, '🤝 Proponi uno scambio'),
        h('div', { class: 'row wrap', style: 'gap:6px' }, others.map((p) => h('button', { class: 'chip' + (p === to ? ' on' : ''), onclick: () => { to = p; get = new Set(); draw(); } }, nm(p)))),
        h('div', { class: 'af-sec' }, '📤 Tu dai'), h('div', { class: 'af-chips' }, props(me, give).length ? props(me, give) : h('span', { class: 'muted small' }, 'Nessuna proprietà scambiabile (senza case)')),
        h('div', { class: 'af-sec' }, `📥 ${nm(to)} ti dà`), h('div', { class: 'af-chips' }, props(to, get).length ? props(to, get) : h('span', { class: 'muted small' }, 'Non ha proprietà scambiabili')),
        h('div', { class: 'af-sec' }, '💶 Soldi'),
        h('div', { class: 'row', style: 'gap:8px;align-items:center' }, h('select', { class: 'input bg-select', onchange: (e) => { money = Math.abs(money) * +e.target.value; } }, h('option', { value: 1, selected: money >= 0 }, 'Io do'), h('option', { value: -1, selected: money < 0 }, 'Io ricevo')),
          h('input', { class: 'input', type: 'number', min: 0, step: 10, value: Math.abs(money), style: 'flex:1', oninput: (e) => { const sgn = box.querySelector('select').value === '-1' ? -1 : 1; money = sgn * Math.max(0, +e.target.value || 0); } }), h('span', {}, '€')),
        h('button', { class: 'btn block', style: 'margin-top:14px', onclick: async () => {
          if (!give.size && !get.size && !money) return ctx.toast('Scegli cosa scambiare');
          if (money > s.money[me]) return ctx.toast('Non hai abbastanza soldi');
          if (-money > s.money[to]) return ctx.toast(`${nm(to)} non ha abbastanza soldi`);
          const n = clone(s); n.scambio = { from: me, to, give: [...give], get: [...get], money, back: s.phase }; n.phase = 'scambio';
          n.log.push(`🤝 ${nm(me)} propone uno scambio a ${nm(to)}.`); ctx.closeSheet(); await ctx.move(n, to);
        } }, '📨 Proponi'),
        h('button', { class: 'btn block plain', style: 'margin-top:6px', onclick: ctx.closeSheet }, 'Annulla'));
      draw(); ctx.openSheet(box);
    }

    /* ---------- regole del turno ---------- */
    function pay(n, from, to, amount, why) {
      n.money[from] -= amount; if (to) n.money[to] += amount;
      n.log.push(`${nm(from)} paga ${eur(amount)}${to ? ' a ' + nm(to) : ''}${why ? ' (' + why + ')' : ''}.`);
      if (n.money[from] < 0) liquidate(n, from, to);
    }
    // senza soldi: vende case e ipoteca da solo; se non basta, bancarotta
    function liquidate(n, pid, creditor) {
      const mine = SQ.filter((q) => n.own[q.i] === pid);
      for (const q of mine.filter((x) => n.houses[x.i]).sort((a, b) => GRP[a.g].house - GRP[b.g].house)) { while (n.money[pid] < 0 && n.houses[q.i] > 0) { n.houses[q.i]--; n.money[pid] += GRP[q.g].house / 2; } }
      for (const q of mine) { if (n.money[pid] >= 0) break; if (!n.mort[q.i] && !n.houses[q.i]) { n.mort[q.i] = true; n.money[pid] += q.price / 2; } }
      if (n.money[pid] >= 0) { n.log.push(`${nm(pid)} vende e ipoteca per pagare.`); return; }
      n.log.push(`💸 ${nm(pid)} va in bancarotta!`);
      for (const q of mine) { if (creditor) n.own[q.i] = creditor; else { delete n.own[q.i]; delete n.mort[q.i]; } delete n.houses[q.i]; }
      if (creditor) n.money[creditor] += Math.max(0, n.money[pid] + 0);
      n.money[pid] = 0; n.out = [...(n.out || []), pid]; delete n.jail[pid];
    }
    function goTo(n, pid, to, passGo = true) {
      if (passGo && to < n.pos[pid] && to !== 10) { n.money[pid] += 200; n.log.push(`${nm(pid)} passa dal Via! (+200 €)`); }
      n.pos[pid] = to;
    }
    function toJail(n, pid) { n.pos[pid] = 10; n.jail[pid] = 0; n.doubles = 0; n.log.push(`🚔 ${nm(pid)} va al Coroneo!`); n.phase = 'fine'; }
    function land(n, pid, diceSum) {
      const q = SQ[n.pos[pid]]; n.last = q.i; n.card = null;
      if (q.t === 'vaicarcere') return toJail(n, pid);
      if (q.t === 'tassa') pay(n, pid, null, q.tax, q.name);
      if (q.t === 'bora' || q.t === 'caffe') {
        const deck = q.t, list = deck === 'bora' ? BORA : CAFFE, key = deck === 'bora' ? 'bi' : 'ci';
        const [text, fx] = list[n[deck][n[key] % list.length]]; n[key]++;
        n.card = { deck, text }; n.log.push(`${deck === 'bora' ? '🌬️' : '☕'} ${nm(pid)}: ${text}`);
        if (fx.get) n.money[pid] += fx.get;
        if (fx.pay) pay(n, pid, null, fx.pay);
        if (fx.getAll) for (const o of g.players) if (o !== pid && !(n.out || []).includes(o)) pay(n, o, pid, fx.getAll, 'compleanno');
        if (fx.payAll) for (const o of g.players) if (o !== pid && !(n.out || []).includes(o)) pay(n, pid, o, fx.payAll);
        if (fx.card) n.jailCards[pid] = (n.jailCards[pid] || 0) + 1;
        if (fx.repair) { let c = 0; for (const x of SQ) if (n.own[x.i] === pid && n.houses[x.i]) c += n.houses[x.i] === 5 ? fx.repair[1] : n.houses[x.i] * fx.repair[0]; if (c) pay(n, pid, null, c, 'riparazioni'); }
        if (fx.jail) return toJail(n, pid);
        if (fx.to != null) { goTo(n, pid, fx.to); return land(n, pid, diceSum); }
        if (fx.back) { n.pos[pid] = (n.pos[pid] - fx.back + 40) % 40; return land(n, pid, diceSum); }
        if (fx.station) { let p = n.pos[pid]; do p = (p + 1) % 40; while (SQ[p].t !== 'st'); goTo(n, pid, p); return land(n, pid, diceSum); }
      }
      if (BUYABLE(q)) {
        const o = n.own[q.i];
        if (o == null) { n.pending = q.i; n.phase = 'compra'; return; }
        if (o !== pid && !n.mort[q.i] && !(n.out || []).includes(o)) pay(n, pid, o, rentOf(n, q, diceSum), `affitto in ${q.name}`);
      }
    }
    function afterMove(n) {
      if ((n.out || []).includes(me)) return n.phase = 'fine';
      if (n.phase === 'compra') return;
      n.phase = n.doubles && n.jail[me] == null ? 'tira' : 'fine';
    }
    async function roll() {
      const n = clone(s), d = [rand(6) + 1, rand(6) + 1], dbl = d[0] === d[1], sum = d[0] + d[1];
      n.dice = d; n.tiro = (s.tiro || 0) + 1; n.chi = me; n.card = null; navigator.vibrate?.(15);
      if (n.jail[me] != null) {
        if (dbl) { delete n.jail[me]; n.log.push(`${nm(me)} fa doppio ed esce dal Coroneo!`); n.doubles = 0; }
        else if (n.jail[me] >= 2) { delete n.jail[me]; pay(n, me, null, 50, 'uscita dal Coroneo'); n.doubles = 0; }
        else { n.jail[me]++; n.log.push(`${nm(me)} resta al Coroneo.`); n.phase = 'fine'; return ctx.move(n, me); }
        goTo(n, me, (n.pos[me] + sum) % 40); land(n, me, sum); if (n.phase !== 'compra') n.phase = 'fine';
        return ctx.move(n, me);
      }
      n.doubles = dbl ? (n.doubles || 0) + 1 : 0;
      if (n.doubles >= 3) { toJail(n, me); return ctx.move(n, me); }
      const to = (n.pos[me] + sum) % 40; goTo(n, me, to); n.log.push(`${nm(me)} tira ${d[0]}+${d[1]} e arriva in ${SQ[to].name}.`);
      land(n, me, sum); afterMove(n);
      await ctx.move(n, me);
    }
    async function payJail(card) {
      const n = clone(s);
      if (card) { n.jailCards[me]--; n.log.push(`${nm(me)} usa la carta ed esce dal Coroneo.`); } else pay(n, me, null, 50, 'uscita dal Coroneo');
      delete n.jail[me]; await ctx.move(n, me);
    }
    async function buy(yes) {
      const n = clone(s), q = SQ[n.pending];
      if (yes) { n.money[me] -= q.price; n.own[q.i] = me; n.log.push(`🏠 ${nm(me)} compra ${q.name} per ${eur(q.price)}.`); }
      n.pending = null;
      const after = n.doubles && n.jail[me] == null ? 'tira' : 'fine';
      if (!yes) {
        n.log.push(`${nm(me)} non compra ${q.name}: si va all'asta! 🔨`);
        n.asta = { q: q.i, bid: 0, leader: null, passed: [], from: me, after }; n.phase = 'asta';
        // comincia il giocatore dopo; chi ha rinunciato può comunque offrire quando torna il suo giro
        const first = nextBidder(n, g.players, me) || me;
        return ctx.move(n, first);
      }
      n.phase = after;
      await ctx.move(n, me);
    }
    async function endTurn() {
      const n = clone(s); n.doubles = 0; n.card = null; n.dice = null;
      const alive = g.players.filter((p) => !(n.out || []).includes(p));
      if (alive.length <= 1) return ctx.move(n, null, { status: 'finita', winner: alive[0], result: 'bancarotta' });
      const next = ctx.nextAfter(me, n.out);
      if (g.players.indexOf(next) <= g.players.indexOf(me)) n.round = (n.round || 1) + 1;
      if (n.giri && n.round > n.giri) {
        const best = alive.sort((a, b) => worth(n, b) - worth(n, a))[0];
        n.log.push(`🏁 Finiti i ${n.giri} giri: vince ${nm(best)} con ${eur(worth(n, best))} di patrimonio!`);
        return ctx.move(n, null, { status: 'finita', winner: best, result: 'giri' });
      }
      n.phase = 'tira';
      await ctx.move(n, next);
    }
  },
};
export default AFFARI;

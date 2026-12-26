import { forseLancio, scuotiPer } from './pezzi.js?v=252';
// DA FARE: modalità daltonici anche negli altri giochi coi colori (stessa chiave localStorage 'daltonici').
// 🐔 «Pollaio de Trieste» — variante di Hick Hack (Stefan Dorra), chiesta da sauro. Nome, regole e disegni sono nostri.
// Ogni giro ognuno sceglie di nascosto una carta: un pennuto va a mangiare i chicchi nel suo cortile, la volpe va a caccia.
// Si scoprono tutte insieme. Nel cortile: da solo prendi tutti i chicchi; in tanti si TRATTA (chi ha la carta più alta propone
// come dividere, gli altri accettano o no); se uno rifiuta si fa il DUELLO col dado (carta + dado, chi fa di più prende tutto).
// La volpe mangia i pennuti del suo cortile (valgono punti a lei) e i chicchi restano lì. Vince chi ha più punti quando finiscono le carte.
// tutte galline (richiesta di Kamy): i 5 pollai si distinguono dal colore
const CORTILI = [
  { n: 'Pollaio giallo', e: '🟡', c: '#f4c430' }, { n: 'Pollaio azzurro', e: '🔵', c: '#3d8fd6' }, { n: 'Pollaio rosso', e: '🔴', c: '#d9534f' },
  { n: 'Pollaio verde', e: '🟢', c: '#3fa34d' }, { n: 'Pollaio viola', e: '🟣', c: '#8e5bb5' }];
// 👁️ modalità daltonici (idea di ZioTibia, cioè Antonio Z): ogni pollaio ha anche un simbolo e un disegno sul tetto, non solo il colore
const SIMBOLI = ['●', '▲', '■', '★', '◆'];
const DISEGNI = [ // motivi SVG per il tetto: pois, righe, diagonali, quadretti, rete
  '<circle cx="4" cy="4" r="1.8" fill="#fff" fill-opacity=".75"/>',
  '<rect width="8" height="3" fill="#fff" fill-opacity=".6"/>',
  '<path d="M-2 2 L2 -2 M0 8 L8 0 M6 10 L10 6" stroke="#fff" stroke-opacity=".7" stroke-width="2"/>',
  '<rect width="4" height="4" fill="#fff" fill-opacity=".6"/><rect x="4" y="4" width="4" height="4" fill="#fff" fill-opacity=".6"/>',
  '<path d="M0 0 L8 8 M8 0 L0 8" stroke="#fff" stroke-opacity=".7" stroke-width="1.4"/>'];
const daltonici = () => { try { return localStorage.getItem('daltonici') === '1'; } catch { return false; } };
// 🐔 pedine disegnate in SVG
export const gallina = (col) => `<svg viewBox="0 0 64 70" aria-hidden="true">
  <ellipse cx="32" cy="65" rx="22" ry="4.5" fill="${col}" stroke="#3a2a1a" stroke-width="1.5"/>
  <g stroke="#3a2a1a" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
  <path d="M25 56 L24 64 M24 64 L19 65 M24 64 L28 65 M38 56 L39 64 M39 64 L34 65 M39 64 L44 65" fill="none" stroke="#e08a1e" stroke-width="2.8"/>
  <path d="M13 34 Q3 24 9 12 Q14 22 20 26Z" fill="#fff"/><path d="M11 38 Q0 32 4 20 Q10 30 18 32Z" fill="#ececec"/>
  <path d="M12 42 Q10 24 28 24 Q50 22 52 42 Q52 58 32 58 Q13 58 12 42Z" fill="#fff"/>
  <path d="M20 40 Q30 32 40 42 Q32 52 20 46Z" fill="#ececec"/><path d="M24 43 q4 -3 8 0 M26 47 q3 -2 6 0" fill="none" stroke-width="1.3"/>
  <circle cx="45" cy="22" r="11.5" fill="#fff"/>
  <path d="M38 13 Q37 4 43 8 Q45 1 49 7 Q54 4 52 13Z" fill="#e8362e"/>
  <path d="M55 20 L63 23.5 L55 27Z" fill="#f6a81e"/><path d="M55 23.5 L62 23.5" stroke-width="1.2"/>
  <path d="M51 28 Q53 36 49 35 Q46 33 48 28Z" fill="#e8362e"/>
  <path d="M34 29 Q44 37 55 30 L54 35 Q44 42 35 34Z" fill="${col}"/><path d="M38 35 L34 44 L42 39Z" fill="${col}"/></g>
  <circle cx="48" cy="20" r="2.3" fill="#111"/><circle cx="48.8" cy="19.2" r=".8" fill="#fff"/><ellipse cx="42" cy="26" rx="2.6" ry="1.6" fill="#ffb3b3" opacity=".8"/></svg>`;
export const volpe = (col) => `<svg viewBox="0 0 64 70" aria-hidden="true">
  <ellipse cx="32" cy="65" rx="22" ry="4.5" fill="${col}" stroke="#3a1a0a" stroke-width="1.5"/>
  <g stroke="#3a1a0a" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
  <path d="M44 60 Q62 58 60 40 Q58 30 50 34 Q56 44 44 50Z" fill="#f0792b"/><path d="M60 40 Q58 30 50 34 Q53 38 54 42 Q57 42 60 40Z" fill="#fff"/>
  <path d="M18 62 Q14 42 32 40 Q50 42 46 62Z" fill="#f0792b"/><path d="M25 62 Q24 48 32 46 Q40 48 39 62Z" fill="#fff6ea"/>
  <path d="M22 58 L22 64 M42 58 L42 64" stroke="#5a2a10" stroke-width="5"/>
  <path d="M12 8 L24 16 L14 26Z" fill="#f0792b"/><path d="M52 8 L40 16 L50 26Z" fill="#f0792b"/><path d="M14 11 L20 16 L15 20Z M50 11 L44 16 L49 20Z" fill="#3a1a0a" stroke="none"/>
  <path d="M10 26 Q12 12 32 12 Q52 12 54 26 Q50 38 32 46 Q14 38 10 26Z" fill="#f0792b"/>
  <path d="M10 27 Q20 28 26 36 L32 46 L38 36 Q44 28 54 27 Q50 38 32 46 Q14 38 10 27Z" fill="#fff6ea"/>
  <path d="M19 40 Q32 50 45 40 L44 46 Q32 55 20 46Z" fill="${col}"/><path d="M28 49 L24 59 L33 53Z" fill="${col}"/></g>
  <ellipse cx="32" cy="41" rx="3.2" ry="2.4" fill="#111"/><path d="M21 25 q4 -4 7 1 M36 26 q3 -5 7 -1" fill="none" stroke="#111" stroke-width="2.4" stroke-linecap="round"/>
  <path d="M28 44.5 q4 2.5 8 0" fill="none" stroke="#3a1a0a" stroke-width="1.4" stroke-linecap="round"/></svg>`;
const pollaioSvg = (col, c, dal) => `<svg viewBox="0 0 100 70" aria-hidden="true">${dal ? `<defs><pattern id="pl-pat${c}" width="8" height="8" patternUnits="userSpaceOnUse">${DISEGNI[c]}</pattern></defs>` : ''}<g stroke="#4a2e14" stroke-width="2" stroke-linejoin="round">
  <path d="M8 34 L50 6 L92 34Z" fill="${col}"/>${dal ? `<path d="M8 34 L50 6 L92 34Z" fill="url(#pl-pat${c})" stroke="none"/><text x="50" y="30" text-anchor="middle" font-size="19" font-weight="900" fill="#fff" stroke="#2a1a08" stroke-width="1.6" paint-order="stroke" font-family="system-ui,sans-serif">${SIMBOLI[c]}</text>` : ''}<path d="M8 34 L50 6 L92 34" fill="none" stroke-width="3"/>
  <rect x="16" y="34" width="68" height="34" fill="#c98b4a"/><path d="M16 42 H84 M16 50 H84 M16 58 H84" stroke="#a86b32" stroke-width="1.5"/>
  <path d="M40 68 V50 Q50 40 60 50 V68Z" fill="#3a2410"/><path d="M44 66 L56 52" stroke="#c98b4a" stroke-width="1.5"/></g></svg>`;
const dado = () => 1 + Math.floor(Math.random() * 6);
const somma = (a) => a.reduce((x, y) => x + y, 0);
const nome = (ctx, pid) => ctx.person(pid).username;

function mazzo() {
  const d = []; let id = 0;
  CORTILI.forEach((_, c) => { for (let v = 1; v <= 5; v++) d.push({ id: id++, c, v }); d.push({ id: id++, c, v: 1, f: 1 }); d.push({ id: id++, c, v: 3, f: 1 }); });
  for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}
const chicco = () => [1, 1, 1, 2, 2, 3][Math.floor(Math.random() * 6)];
const colore = (c) => CORTILI[c].n.replace('Pollaio ', '');
const etichetta = (k) => (k.f ? `🦊 volpe ${k.v} del pollaio ${colore(k.c)}` : `🐔 gallina ${k.v} del pollaio ${colore(k.c)}`);

// tutti hanno scelto: si scoprono le carte e si risolvono i cortili; quelli con più pennuti vanno in trattativa
function scopri(s, players, ctx) {
  const st = JSON.parse(JSON.stringify(s)); st.giocate = st.scelte; st.scelte = {}; st.coda = []; const log = [`🃏 Giro ${st.giro}: carte scoperte!`];
  st.prima = JSON.parse(JSON.stringify(st.cortili)); st.eventi = []; st.batch = (st.batch || 0) + 1; st.mangiate = [];
  const ev = (o, txt) => { st.eventi.push({ ...o, txt }); log.push(txt); };
  CORTILI.forEach((C, c) => {
    const qui = players.filter((p) => st.giocate[p]?.c === c), pen = qui.filter((p) => !st.giocate[p].f), volpi = qui.filter((p) => st.giocate[p].f), tot = somma(st.cortili[c]);
    if (volpi.length && pen.length) {
      let vince = volpi[0], extra = '';
      if (volpi.length > 1) { let best = -1; for (const p of volpi) { const t = st.giocate[p].v + dado(); if (t > best) { best = t; vince = p; } } extra = ` (${volpi.length} volpi: la più svelta è quella di ${nome(ctx, vince)})`; }
      const preda = somma(pen.map((p) => st.giocate[p].v)); st.punti[vince] = (st.punti[vince] || 0) + preda; st.mangiate.push(...pen);
      ev({ c, t: 'volpe', chi: vince, prede: pen, n: preda }, `🦊 ${C.n}: la volpe di ${nome(ctx, vince)} mangia ${pen.map((p) => `la gallina ${st.giocate[p].v} di ${nome(ctx, p)}`).join(' e ')}${extra}. ${nome(ctx, vince)} +${preda} punti. I chicchi restano lì.`);
    } else if (volpi.length) ev({ c, t: 'bocca', chi: volpi[0] }, `🦊 ${C.n}: la volpe di ${volpi.map((p) => nome(ctx, p)).join(' e ')} non trova galline. Niente punti.`);
    else if (pen.length === 1) { st.punti[pen[0]] = (st.punti[pen[0]] || 0) + tot; st.cortili[c] = []; ev({ c, t: 'mangia', chi: pen[0], n: tot }, `🐔 ${C.n}: la gallina di ${nome(ctx, pen[0])} è l'unica arrivata e si prende tutti i chicchi. ${nome(ctx, pen[0])} +${tot} punti.`); }
    else if (pen.length > 1) { if (tot > 0) { st.coda.push(c); ev({ c, t: 'lite', chi: pen }, `🤝 ${C.n}: sono arrivate ${pen.length} galline (${pen.map((p) => nome(ctx, p)).join(', ')}) per ${tot} chicchi. Bisogna mettersi d'accordo!`); } }
  });
  st.log = [...(st.log || []), ...log].slice(-14);
  return st;
}
// apre la trattativa del prossimo cortile conteso, oppure passa al giro dopo
function avanti(st, players, ctx) {
  if (st.coda.length) {
    const c = st.coda[0], pen = players.filter((p) => st.giocate[p]?.c === c && !st.giocate[p].f);
    const prop = pen.reduce((a, b) => (st.giocate[b].v > st.giocate[a].v ? b : a));
    st.fase = 'tratta'; st.tratta = { c, pen, prop, proposta: null, ok: [] };
    return { st, turn: prop };
  }
  // giro nuovo: si pesca, nei cortili cade un chicco nuovo
  st.fase = 'scelta'; st.tratta = null; st.giro++; st.mostra = st.giocate; // le pedine del giro appena finito restano sul tabellone per l'animazione
  players.forEach((p) => { if (st.mazzo.length) st.mani[p].push(st.mazzo.pop()); });
  st.cortili.forEach((g) => g.push(chicco()));
  if (players.some((p) => !st.mani[p].length)) {
    const max = Math.max(...players.map((p) => st.punti[p] || 0)), vinc = players.filter((p) => (st.punti[p] || 0) === max);
    st.giocateFine = st.giocate;
    st.log = [...st.log, `🏁 Carte finite! ${vinc.map((p) => nome(ctx, p)).join(' e ')} con ${max} punti.`].slice(-14);
    return { st, turn: null, fine: { status: 'finita', winner: vinc.length === 1 ? vinc[0] : null, result: 'punti' } };
  }
  return { st, turn: players[0] };
}
function chiudiTratta(st, players, ctx, accordo) {
  const T = st.tratta, C = CORTILI[T.c], tot = somma(st.cortili[T.c]); let txt;
  st.prima = JSON.parse(JSON.stringify(st.cortili)); st.batch = (st.batch || 0) + 1; st.mangiate = [];
  if (accordo) {
    T.pen.forEach((p) => { st.punti[p] = (st.punti[p] || 0) + (T.proposta[p] || 0); });
    txt = `🤝 ${C.n}: accordo fatto! Chicchi divisi così: ${T.pen.map((p) => `${nome(ctx, p)} +${T.proposta[p]}`).join(', ')}.`;
    st.eventi = [{ c: T.c, t: 'accordo', quote: T.proposta, txt }];
  } else {
    // duello: carta + dado. In caso di parità vince la gallina più forte (poi a sorte)
    const tot2 = (p) => st.giocate[p].v + T.dadi[p], max = Math.max(...T.pen.map(tot2));
    let pari = T.pen.filter((p) => tot2(p) === max); const mv = Math.max(...pari.map((p) => st.giocate[p].v)); pari = pari.filter((p) => st.giocate[p].v === mv);
    const vince = pari[Math.floor(Math.random() * pari.length)], dadi = Object.fromEntries(T.pen.map((p) => [p, [st.giocate[p].v, T.dadi[p]]]));
    st.punti[vince] = (st.punti[vince] || 0) + tot;
    txt = `⚔️ ${C.n}, duello: ${T.pen.map((p) => `${nome(ctx, p)} ${st.giocate[p].v}+🎲${T.dadi[p]}=${tot2(p)}`).join(', ')}. Vince ${nome(ctx, vince)} e si prende tutti i chicchi: +${tot} punti.`;
    st.eventi = [{ c: T.c, t: 'duello', dadi, chi: vince, n: tot, txt }];
  }
  st.log.push(txt); st.cortili[T.c] = []; st.coda.shift(); st.log = st.log.slice(-14);
  return avanti(st, players, ctx);
}
async function gioca(ctx, carta) {
  const g = ctx.g, s = JSON.parse(JSON.stringify(g.state)), me = ctx.me, P = g.players;
  s.mani[me] = s.mani[me].filter((k) => k.id !== carta.id); s.scelte[me] = carta;
  const manca = P.find((p) => !s.scelte[p]);
  if (manca) return ctx.move(s, manca);
  const st = scopri(s, P, ctx);
  const r = avanti(st, P, ctx); return ctx.move(r.st, r.turn, r.fine);
}
async function proponi(ctx, proposta) {
  const s = JSON.parse(JSON.stringify(ctx.g.state)), T = s.tratta;
  T.proposta = proposta; T.ok = [ctx.me];
  s.log = [...s.log, `💬 ${CORTILI[T.c].n}: ${nome(ctx, ctx.me)} propone di dividere così: ${T.pen.map((p) => `${nome(ctx, p)} ${proposta[p]}`).join(', ')}.`].slice(-14);
  return ctx.move(s, T.pen.find((p) => !T.ok.includes(p)));
}
async function rispondi(ctx, si) {
  const s = JSON.parse(JSON.stringify(ctx.g.state)), T = s.tratta, P = ctx.g.players;
  if (!si) { s.log.push(`⚔️ ${CORTILI[T.c].n}: ${nome(ctx, ctx.me)} rifiuta la proposta. Duello: ognuno tira il dado!`); s.fase = 'duello'; T.dadi = {}; return ctx.move(s, T.pen[0]); }
  T.ok.push(ctx.me);
  const prossimo = T.pen.find((p) => !T.ok.includes(p));
  if (prossimo) return ctx.move(s, prossimo);
  const r = chiudiTratta(s, P, ctx, true); return ctx.move(r.st, r.turn, r.fine);
}
// 🎲 duello: ogni gallina tira il suo dado (dado grande, come negli altri giochi da tavolo)
async function tira(ctx) {
  const s = JSON.parse(JSON.stringify(ctx.g.state)), T = s.tratta, P = ctx.g.players, me = ctx.me;
  if (s.fase !== 'duello' || T.dadi[me]) return;
  const d = dado(); T.dadi[me] = d; s.tiro = (s.tiro || 0) + 1; s.dadoUlt = d; s.chi = me; s.chiCarta = s.giocate[me].v;
  const prossimo = T.pen.find((p) => !T.dadi[p]);
  if (prossimo) return ctx.move(s, prossimo);
  const r = chiudiTratta(s, P, ctx, false); return ctx.move(r.st, r.turn, r.fine);
}
// proposta "giusta": in proporzione alle carte giocate
function giusta(s) {
  const T = s.tratta, tot = somma(s.cortili[T.c]), vs = T.pen.map((p) => s.giocate[p].v), sv = somma(vs), out = {};
  let resto = tot; T.pen.forEach((p, i) => { out[p] = Math.floor((tot * vs[i]) / sv); resto -= out[p]; });
  out[T.prop] += resto; return out;
}

export default {
  kind: 'pollaio', name: 'Pollaio de Trieste', emoji: '🐔', min: 2, max: 6,
  desc: 'Scegli di nascosto un pennuto e mandalo a mangiare: da solo prendi tutto, in tanti si tratta… o si fa a botte col dado! Occhio alla volpe del Carso.',
  rules: ['Ogni giro tutti scelgono di nascosto una carta. Il pennuto va nel cortile del suo colore.', 'Da solo nel cortile prendi tutti i chicchi.',
    'In tante si tratta: chi ha la gallina più forte propone come dividere. Se uno rifiuta, duello: ognuno tira il dado e lo somma alla gallina, chi fa di più prende tutto.',
    'La 🦊 volpe mangia i pennuti del suo cortile: il loro valore va a lei. Vince chi ha più punti quando finiscono le carte.',
    '👁️ Modalità daltonici (idea di ZioTibia): accendi l\'interruttore in alto e ogni pollaio ha anche un simbolo e un disegno.'],
  badge: (s, pid) => s.punti ? `🌾${s.punti[pid] || 0}` : null,
  initialState(players) {
    const d = mazzo(), mani = {}; players.forEach((p) => { mani[p] = d.splice(0, 5); });
    return { fase: 'scelta', giro: 1, mazzo: d, mani, scelte: {}, giocate: {}, punti: Object.fromEntries(players.map((p) => [p, 0])), cortili: CORTILI.map(() => [chicco()]), coda: [], tratta: null, log: ['🐔 Si apre il pollaio! Scegli una carta.'] };
  },
  async bot(ctx, level) {
    const s = ctx.g.state, me = ctx.me, furbo = level === 'difficile' ? 1 : level === 'facile' ? 0.3 : 0.7;
    if (s.fase === 'scelta') {
      const mano = s.mani[me];
      const voto = (k) => (k.f ? 2 + Math.random() * 3 : somma(s.cortili[k.c]) * (0.5 + k.v / 10)) + Math.random() * (1 - furbo) * 6;
      return gioca(ctx, mano.reduce((a, b) => (voto(b) > voto(a) ? b : a)));
    }
    const T = s.tratta, tot = somma(s.cortili[T.c]);
    if (s.fase === 'duello') return tira(ctx);
    if (!T.proposta) { const p = giusta(s); if (furbo > 0.6 && T.pen.length === 2) { const altro = T.pen.find((x) => x !== me); if (p[altro] > 0 && Math.random() < 0.5) { p[altro]--; p[me]++; } } return proponi(ctx, p); }
    const quota = (tot * s.giocate[me].v) / somma(T.pen.map((p) => s.giocate[p].v));
    return rispondi(ctx, level === 'facile' ? Math.random() < 0.75 : T.proposta[me] >= Math.floor(quota) - (Math.random() < 0.3 ? 1 : 0));
  },
  view(el, ctx) {
    const { h } = ctx, g = ctx.g, s = g.state, me = ctx.me, P = g.players, mio = ctx.myTurn(), T = s.tratta, ui = ctx.ui;
    // 🎬 se l'animazione di questo giro è ancora in corso, un nuovo ridisegno (l'eco della mossa dal server, un messaggio…) non deve
    // troncarla: rimetto a schermo gli stessi pezzi e la lascio finire. Alla fine si ridisegna con lo stato aggiornato.
    if (ui.anim && ui.anim.batch === s.batch) { el.replaceChildren(...ui.anim.nodi); return; }
    const tiroNuovo = 'ultimoTiro' in ui && s.tiro != null && ui.ultimoTiro !== s.tiro;
    forseLancio(ui, s.tiro, s.dadoUlt, { chi: s.chi ? `${s.chi === me ? 'Hai tirato tu' : `Ha tirato ${nome(ctx, s.chi)}`}: gallina ${s.chiCarta} + dado ${s.dadoUlt} = ${s.chiCarta + s.dadoUlt}` : '' });
    const anima = s.batch && ui.visto !== s.batch && (s.eventi || []).length;
    // pedine sul tabellone: durante la trattativa e durante l'animazione del giro appena scoperto
    const sorgente = s.fase === 'tratta' || s.fase === 'duello' ? s.giocate : g.status === 'finita' ? (s.giocateFine || s.giocate) : anima ? (s.mostra || s.giocate) : {};
    const grani = anima ? s.prima || s.cortili : s.cortili;
    const fineLite = anima && ['duello', 'accordo'].includes(s.eventi[0].t) ? s.eventi[0] : null; // dopo una lite si rivedono solo le galline di quel pollaio
    const svg = (html, cls) => { const d = h('div', { class: cls }); d.innerHTML = html; return d; };
    const dal = daltonici(), sim = (c) => (dal ? SIMBOLI[c] + ' ' : '');
    const pedina = (p) => { const k = sorgente[p], P0 = ctx.person(p);
      return h('div', { class: 'pl-ped' + (k.f ? ' volpe' : '') + ((s.mangiate || []).includes(p) && !anima ? ' via' : ''), 'data-p': p, style: `--pc:${CORTILI[k.c].c}` },
        svg(k.f ? volpe(CORTILI[k.c].c) : gallina(CORTILI[k.c].c), 'pl-ped-svg'), h('span', { class: 'pl-ped-v' }, dal ? SIMBOLI[k.c] + k.v : k.v), h('span', { class: 'pl-ped-av' }, P0.avatar || '🙂')); };
    const board = h('div', { class: 'pl-board' }, CORTILI.map((C, c) => {
      const qui = P.filter((p) => sorgente[p]?.c === c && (!fineLite || (fineLite.c === c && !sorgente[p].f))), tot = somma(grani[c]);
      return h('div', { class: 'pl-coop' + (T && T.c === c ? ' tratta' : ''), 'data-c': c, style: `--pc:${C.c}` },
        svg(pollaioSvg(C.c, c, dal), 'pl-coop-svg'),
        h('div', { class: 'pl-mucchio' }, grani[c].map((v) => h('span', { class: 'pl-g g' + v }, '🌾')), h('b', { class: 'pl-tot' }, tot ? tot : '')),
        h('div', { class: 'pl-peds' }, qui.map(pedina)));
    }));
    const carta = (k, on) => h('button', { class: 'pl-carta' + (k.f ? ' volpe' : '') + (dal ? ' pat' + k.c : ''), style: `--pc:${CORTILI[k.c].c}`, disabled: !on, onclick: () => on && gioca(ctx, k) },
      h('small', { class: 'pl-c-col' }, sim(k.c) + colore(k.c)), svg(k.f ? volpe('#fff') : gallina('#fff'), 'pl-c-svg'), h('b', {}, k.v), h('small', {}, k.f ? '🦊 volpe' : 'gallina'));
    let azione = null;
    if (g.status === 'in_corso' && s.fase === 'scelta') {
      azione = h('div', { class: 'pl-fase' + (mio ? ' me' : '') }, mio ? '👇 Scegli di nascosto una gallina (o la volpe!)' : h('span', {}, `⏳ ${nome(ctx, g.turn)} sta scegliendo `, ...P.filter((p) => s.scelte[p]).map((p) => h('span', { class: 'pl-ok' }, `✅ ${nome(ctx, p)}`))));
    } else if (g.status === 'in_corso' && T) {
      const C = CORTILI[T.c], tot = somma(s.cortili[T.c]);
      if (s.fase === 'duello') {
        azione = h('div', { class: 'pl-tratta', style: `--pc:${C.c}` }, h('b', {}, `⚔️ Duello nel ${C.n}: chi vince prende tutti i ${tot} chicchi`), h('p', { class: 'small', style: 'margin:2px 0 6px;opacity:.8' }, 'Ognuno tira il dado e lo somma alla sua gallina. Il totale più alto vince.'),
          h('div', { class: 'pl-prop' }, T.pen.map((p) => h('div', { class: p === me ? 'io' : '' }, ctx.avatarEl(ctx.person(p), 'sm'), h('span', { style: 'flex:1' }, p === me ? 'Tu' : nome(ctx, p)),
            h('b', {}, T.dadi[p] ? `${s.giocate[p].v} + 🎲${T.dadi[p]} = ${s.giocate[p].v + T.dadi[p]}` : `${s.giocate[p].v} + 🎲 ?`)))),
          mio ? scuotiPer(h('button', { class: 'btn block', style: 'margin-top:8px', onclick: () => tira(ctx) }, '🎲 Tira il dado (o scuoti il telefono)'), () => tira(ctx)) : h('div', { class: 'small', style: 'margin-top:6px;text-align:center' }, `⏳ Tocca a ${nome(ctx, g.turn)} tirare il dado`));
      } else
      if (!T.proposta && mio) {
        const prop = giusta(s), righe = h('div');
        const disegna = () => righe.replaceChildren(...T.pen.map((p) => h('div', { class: 'pl-split' }, ctx.avatarEl(ctx.person(p), 'sm'), h('span', { style: 'flex:1' }, p === me ? 'Tu' : nome(ctx, p)),
          h('button', { class: 'pl-pm', onclick: () => { const a = p === me ? T.pen.find((x) => x !== me) : me; if (prop[p] > 0) { prop[p]--; prop[a]++; disegna(); } } }, '−'),
          h('b', { class: 'pl-n' }, prop[p], ' 🌾'),
          h('button', { class: 'pl-pm', onclick: () => { const da = p === me ? T.pen.find((x) => x !== me && prop[x] > 0) : prop[me] > 0 ? me : T.pen.find((x) => x !== p && prop[x] > 0); if (da !== undefined) { prop[da]--; prop[p]++; disegna(); } } }, '+'))));
        disegna();
        azione = h('div', { class: 'pl-tratta', style: `--pc:${C.c}` }, h('b', {}, `🤝 Trattativa nel ${C.n}: ${tot} chicchi`), h('p', { class: 'small', style: 'margin:2px 0 6px;opacity:.8' }, 'Hai la gallina più forte: proponi tu come dividere. Se qualcuno non ci sta… duello col dado!'),
          righe, h('button', { class: 'btn block', style: 'margin-top:8px', onclick: () => proponi(ctx, prop) }, '💬 Proponi'));
      } else if (T.proposta && mio) {
        azione = h('div', { class: 'pl-tratta', style: `--pc:${C.c}` }, h('b', {}, `💬 ${nome(ctx, T.prop)} propone (${tot} chicchi nel ${C.n}):`),
          h('div', { class: 'pl-prop' }, T.pen.map((p) => h('div', { class: p === me ? 'io' : '' }, ctx.avatarEl(ctx.person(p), 'sm'), h('span', { style: 'flex:1' }, p === me ? 'Tu' : nome(ctx, p)), h('b', {}, `${T.proposta[p]} 🌾`)))),
          h('div', { class: 'row', style: 'gap:8px;margin-top:8px' }, h('button', { class: 'btn', style: 'flex:1', onclick: () => rispondi(ctx, true) }, '🤝 Accetto'), h('button', { class: 'btn ghost', style: 'flex:1', onclick: () => rispondi(ctx, false) }, '⚔️ Duello!')));
      } else azione = h('div', { class: 'pl-fase' }, `⏳ Trattativa nel ${C.n}: ${T.proposta ? `aspettiamo la risposta di ${nome(ctx, g.turn)}` : `${nome(ctx, g.turn)} sta pensando alla proposta`}`);
    }
    if (anima) azione = h('div', { class: 'pl-fase' }, fineLite ? (fineLite.t === 'duello' ? '⚔️ Il duello è deciso!' : '🤝 Accordo fatto!') : '🃏 Carte scoperte! Guardate cosa succede nei pollai…');
    const mano = s.mani[me] || [];
    // 🐓 la cronaca: solo l'ultima notizia in un fumetto; tutte le altre si aprono a parte
    const ultima = anima ? (fineLite ? '…' : '🃏 Carte scoperte!') : s.log[s.log.length - 1] || '';
    const cronaca = h('button', { class: 'pl-cron', onclick: () => ctx.openSheet(h('div', { class: 'stack' }, h('h2', { style: 'margin:0' }, '📜 Cronaca del pollaio'), ...[...s.log].reverse().map((t) => h('div', { class: 'pl-cron-r' }, t)), h('button', { class: 'btn block', onclick: ctx.closeSheet }, 'Chiudi'))) },
      h('span', { class: 'pl-cron-g' }, '🐓'), h('span', { class: 'pl-cron-t' }, ultima), h('span', { class: 'pl-cron-m' }, '📜'));
    el.replaceChildren(
      h('div', { class: 'pl-giro' }, `Giro ${s.giro} · 🃏 ${s.mazzo.length} carte nel mazzo · `,
        h('button', { class: 'pl-dal' + (dal ? ' on' : ''), 'aria-pressed': dal ? 'true' : 'false', onclick: () => { try { localStorage.setItem('daltonici', dal ? '0' : '1'); } catch {} ctx.rerender(); }, 'aria-label': 'Modalità daltonici' }, h('span', { class: 'pl-dal-t' }, '👁️ Daltonici'), h('span', { class: 'pl-dal-sw' }, h('i')))),
      azione, board, cronaca,
      P.includes(me) ? h('div', { class: 'pl-mano' }, h('div', { class: 'pl-mano-t' }, s.scelte?.[me] ? `Hai scelto: ${etichetta(s.scelte[me])}` : 'Le tue carte'),
        h('div', { class: 'pl-carte' }, mano.map((k) => carta(k, !anima && mio && s.fase === 'scelta' && g.status === 'in_corso')))) : null);
    if (anima) { ui.visto = s.batch; ui.anim = { batch: s.batch, nodi: [...el.childNodes] }; recita(board, s.eventi, ctx, cronaca.querySelector('.pl-cron-t'), tiroNuovo ? 2700 : 0).then(() => { ui.anim = null; if (board.isConnected) ctx.rerender(); }); }
  },
};

// 🎬 l'animazione del giro: le pedine cadono sul tabellone, poi un pollaio alla volta succede qualcosa
const attendi = (ms) => new Promise((r) => setTimeout(r, ms));
let AC = null;
const bip = (f, d = 0.06, v = 0.04, tipo = 'square') => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const a = AC, o = a.createOscillator(), g = a.createGain(); o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(v, a.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + d); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + d + 0.02); } catch {} };
function vola(el, testo, cls = '') { if (!el) return; const f = document.createElement('span'); f.className = 'pl-float ' + cls; f.textContent = testo; el.append(f); setTimeout(() => f.remove(), 1600); }
async function recita(board, eventi, ctx, fumetto, aspetta = 0) {
  board.querySelectorAll('.pl-ped').forEach((p) => { p.style.visibility = aspetta ? 'hidden' : ''; });
  if (aspetta) { await attendi(aspetta); board.querySelectorAll('.pl-ped').forEach((p) => { p.style.visibility = ''; }); }
  board.querySelectorAll('.pl-ped').forEach((p, i) => { p.style.animationDelay = `${i * 110}ms`; p.classList.add('giu'); });
  await attendi(650 + board.querySelectorAll('.pl-ped').length * 110);
  board.querySelectorAll('.pl-ped').forEach((p) => { p.classList.remove('giu'); p.style.animationDelay = ''; });
  for (const e of eventi) {
    if (!board.isConnected) return;
    const coop = board.querySelector(`[data-c="${e.c}"]`), ped = (p) => coop.querySelector(`[data-p="${p}"]`);
    coop.classList.add('focus'); if (fumetto && e.txt) { fumetto.textContent = e.txt; fumetto.classList.remove('nuovo'); void fumetto.offsetWidth; fumetto.classList.add('nuovo'); }
    const mangiaGrani = () => coop.querySelectorAll('.pl-g').forEach((x, i) => { x.style.animationDelay = `${i * 70}ms`; x.classList.add('mangiato'); });
    if (e.t === 'mangia') { ped(e.chi)?.classList.add('becca'); for (let i = 0; i < 3; i++) setTimeout(() => bip(1400, 0.03, 0.03), i * 180); mangiaGrani(); vola(ped(e.chi), `+${e.n} 🌾`); await attendi(2400); }
    else if (e.t === 'volpe') {
      const f = ped(e.chi); f?.classList.add('salta'); bip(160, 0.3, 0.06, 'sawtooth'); await attendi(450);
      e.prede.forEach((p) => { const x = ped(p); if (!x) return; x.classList.add('piume'); for (let i = 0; i < 6; i++) { const pi = document.createElement('i'); pi.className = 'pl-piuma'; pi.textContent = '🪶'; pi.style.setProperty('--dx', `${(Math.random() - 0.5) * 90}px`); pi.style.setProperty('--dy', `${-20 - Math.random() * 50}px`); pi.style.setProperty('--r', `${Math.random() * 360}deg`); x.parentNode.append(pi); setTimeout(() => pi.remove(), 1300); } });
      bip(900, 0.15, 0.04, 'triangle'); vola(f, `+${e.n} 🦊`, 'volpe'); await attendi(2600);
    }
    else if (e.t === 'bocca') { ped(e.chi)?.classList.add('scuote'); vola(ped(e.chi), '…niente', 'grigio'); await attendi(2000); }
    else if (e.t === 'lite') { e.chi.forEach((p) => ped(p)?.classList.add('lite')); vola(coop, 'Lite! 🤝 o ⚔️?', 'lite'); bip(500, 0.1); await attendi(2200); }
    else if (e.t === 'accordo') { vola(coop, '🤝 Accordo!', 'lite'); mangiaGrani(); Object.entries(e.quote).forEach(([p, n]) => { ped(p)?.classList.add('becca'); if (n) vola(ped(p), `+${n} 🌾`); }); await attendi(2400); }
    else if (e.t === 'duello') {
      const ps = Object.keys(e.dadi);
      ps.forEach((p, i) => { const d = ped(p); if (!d) return; const b = document.createElement('span'); b.style.top = `${-22 - (i % 2) * 20}px`; b.className = 'pl-dado' + (p === e.chi ? ' vince' : ''); b.textContent = `${e.dadi[p][0]}+🎲${e.dadi[p][1]}=${e.dadi[p][0] + e.dadi[p][1]}`; d.append(b); });
      await attendi(900); ped(e.chi)?.classList.add('becca'); mangiaGrani(); vola(ped(e.chi), `+${e.n} 🌾`); bip(1200, 0.2, 0.05, 'triangle'); await attendi(2800);
    }
    coop.classList.remove('focus');
  }
  await attendi(300);
}

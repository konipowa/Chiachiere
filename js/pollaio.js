// 🐔 «Pollaio de Trieste» — variante di Hick Hack (Stefan Dorra), chiesta da sauro. Nome, regole e disegni sono nostri.
// Ogni giro ognuno sceglie di nascosto una carta: un pennuto va a mangiare i chicchi nel suo cortile, la volpe va a caccia.
// Si scoprono tutte insieme. Nel cortile: da solo prendi tutti i chicchi; in tanti si TRATTA (chi ha la carta più alta propone
// come dividere, gli altri accettano o no); se uno rifiuta si fa il DUELLO col dado (carta + dado, chi fa di più prende tutto).
// La volpe mangia i pennuti del suo cortile (valgono punti a lei) e i chicchi restano lì. Vince chi ha più punti quando finiscono le carte.
const CORTILI = [
  { n: 'Galine', e: '🐔', c: '#f4c430' }, { n: 'Cocai del Molo', e: '🐦', c: '#9fb3c8' }, { n: 'Anatre de Barcola', e: '🦆', c: '#3d8fd6' },
  { n: 'Tacchini de Opicina', e: '🦃', c: '#d9534f' }, { n: 'Faraone del Carso', e: '🐓', c: '#8e5bb5' }];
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
const etichetta = (k) => (k.f ? `🦊 ${k.v}` : `${CORTILI[k.c].e} ${k.v}`);

// tutti hanno scelto: si scoprono le carte e si risolvono i cortili; quelli con più pennuti vanno in trattativa
function scopri(s, players, ctx) {
  const st = JSON.parse(JSON.stringify(s)); st.giocate = st.scelte; st.scelte = {}; st.coda = []; const log = [`🃏 Giro ${st.giro}: carte scoperte!`];
  CORTILI.forEach((C, c) => {
    const qui = players.filter((p) => st.giocate[p]?.c === c), pen = qui.filter((p) => !st.giocate[p].f), volpi = qui.filter((p) => st.giocate[p].f);
    if (volpi.length && pen.length) {
      let vince = volpi[0];
      if (volpi.length > 1) { let best = -1; for (const p of volpi) { const t = st.giocate[p].v + dado(); if (t > best) { best = t; vince = p; } } log.push(`🦊 Duello tra volpi nel cortile ${C.n}: vince ${nome(ctx, vince)}.`); }
      const preda = somma(pen.map((p) => st.giocate[p].v)); st.punti[vince] = (st.punti[vince] || 0) + preda;
      log.push(`🦊 La volpe di ${nome(ctx, vince)} si pappa ${pen.map((p) => nome(ctx, p)).join(', ')} nel cortile ${C.n}: +${preda}!`);
    } else if (volpi.length) log.push(`🦊 Nel cortile ${C.n} la volpe di ${volpi.map((p) => nome(ctx, p)).join(', ')} resta a bocca asciutta.`);
    else if (pen.length === 1) { const t = somma(st.cortili[c]); st.punti[pen[0]] = (st.punti[pen[0]] || 0) + t; st.cortili[c] = []; log.push(`${C.e} ${nome(ctx, pen[0])} mangia da solo nel cortile ${C.n}: +${t}.`); }
    else if (pen.length > 1) { if (somma(st.cortili[c]) > 0) st.coda.push(c); else log.push(`${C.e} Nel cortile ${C.n} non c'è niente da mangiare.`); }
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
  st.fase = 'scelta'; st.tratta = null; st.giro++;
  players.forEach((p) => { if (st.mazzo.length) st.mani[p].push(st.mazzo.pop()); });
  st.cortili.forEach((g) => g.push(chicco()));
  if (players.some((p) => !st.mani[p].length)) {
    const max = Math.max(...players.map((p) => st.punti[p] || 0)), vinc = players.filter((p) => (st.punti[p] || 0) === max);
    st.log = [...st.log, `🏁 Carte finite! ${vinc.map((p) => nome(ctx, p)).join(' e ')} con ${max} punti.`].slice(-14);
    return { st, turn: null, fine: { status: 'finita', winner: vinc.length === 1 ? vinc[0] : null, result: 'punti' } };
  }
  return { st, turn: players[0] };
}
function chiudiTratta(st, players, ctx, accordo) {
  const T = st.tratta, C = CORTILI[T.c], tot = somma(st.cortili[T.c]);
  if (accordo) { T.pen.forEach((p) => { st.punti[p] = (st.punti[p] || 0) + (T.proposta[p] || 0); }); st.log.push(`🤝 Accordo nel cortile ${C.n}: ${T.pen.map((p) => `${nome(ctx, p)} ${T.proposta[p]}`).join(', ')}.`); }
  else {
    let vince = null, best = -1; const tiri = [];
    for (const p of T.pen) { const d = dado(), t = st.giocate[p].v + d; tiri.push(`${nome(ctx, p)} ${st.giocate[p].v}+🎲${d}=${t}`); if (t > best || (t === best && Math.random() < 0.5)) { best = t; vince = p; } }
    st.punti[vince] = (st.punti[vince] || 0) + tot; st.log.push(`⚔️ Duello nel cortile ${C.n} (${tiri.join(', ')}): ${nome(ctx, vince)} prende tutto, +${tot}!`);
    st.duello = { c: T.c, tiri, vince };
  }
  st.cortili[T.c] = []; st.coda.shift(); st.log = st.log.slice(-14);
  return avanti(st, players, ctx);
}
async function gioca(ctx, carta) {
  const g = ctx.g, s = JSON.parse(JSON.stringify(g.state)), me = ctx.me, P = g.players;
  s.mani[me] = s.mani[me].filter((k) => k.id !== carta.id); s.scelte[me] = carta;
  const manca = P.find((p) => !s.scelte[p]);
  if (manca) return ctx.move(s, manca);
  let st = scopri(s, P, ctx); st.duello = null;
  const r = avanti(st, P, ctx); return ctx.move(r.st, r.turn, r.fine);
}
async function proponi(ctx, proposta) {
  const s = JSON.parse(JSON.stringify(ctx.g.state)), T = s.tratta;
  T.proposta = proposta; T.ok = [ctx.me];
  s.log = [...s.log, `💬 ${nome(ctx, ctx.me)} propone: ${T.pen.map((p) => `${nome(ctx, p)} ${proposta[p]}`).join(', ')}.`].slice(-14);
  return ctx.move(s, T.pen.find((p) => !T.ok.includes(p)));
}
async function rispondi(ctx, si) {
  const s = JSON.parse(JSON.stringify(ctx.g.state)), T = s.tratta, P = ctx.g.players;
  if (!si) { s.log.push(`🙅 ${nome(ctx, ctx.me)} non ci sta!`); const r = chiudiTratta(s, P, ctx, false); return ctx.move(r.st, r.turn, r.fine); }
  T.ok.push(ctx.me);
  const prossimo = T.pen.find((p) => !T.ok.includes(p));
  if (prossimo) return ctx.move(s, prossimo);
  const r = chiudiTratta(s, P, ctx, true); return ctx.move(r.st, r.turn, r.fine);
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
    'In tanti si tratta: chi ha la carta più alta propone come dividere. Se uno rifiuta, duello: carta + dado, chi fa di più prende tutto.',
    'La 🦊 volpe mangia i pennuti del suo cortile: il loro valore va a lei. Vince chi ha più punti quando finiscono le carte.'],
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
    if (!T.proposta) { const p = giusta(s); if (furbo > 0.6 && T.pen.length === 2) { const altro = T.pen.find((x) => x !== me); if (p[altro] > 0 && Math.random() < 0.5) { p[altro]--; p[me]++; } } return proponi(ctx, p); }
    const quota = (tot * s.giocate[me].v) / somma(T.pen.map((p) => s.giocate[p].v));
    return rispondi(ctx, level === 'facile' ? Math.random() < 0.75 : T.proposta[me] >= Math.floor(quota) - (Math.random() < 0.3 ? 1 : 0));
  },
  view(el, ctx) {
    const { h } = ctx, g = ctx.g, s = g.state, me = ctx.me, P = g.players, mio = ctx.myTurn(), T = s.tratta;
    const cortile = (C, c) => {
      const contesa = T && T.c === c, qui = s.fase === 'tratta' || g.status === 'finita' ? P.filter((p) => s.giocate[p]?.c === c) : [];
      return h('div', { class: 'pl-cort' + (contesa ? ' tratta' : ''), style: `--pc:${C.c}` },
        h('div', { class: 'pl-cort-t' }, h('span', {}, C.e), h('b', {}, C.n)),
        h('div', { class: 'pl-grani' }, s.cortili[c].length ? s.cortili[c].map((v) => h('i', { class: 'g' + v }, '🌾')) : h('small', { class: 'muted' }, 'vuoto'),
          s.cortili[c].length ? h('small', { class: 'pl-tot' }, `= ${somma(s.cortili[c])}`) : null),
        qui.length ? h('div', { class: 'pl-qui' }, qui.map((p) => h('span', { class: 'pl-mini' + (s.giocate[p].f ? ' volpe' : '') }, ctx.avatarEl(ctx.person(p), 'sm'), etichetta(s.giocate[p])))) : null);
    };
    const carta = (k, on) => h('button', { class: 'pl-carta' + (k.f ? ' volpe' : ''), style: `--pc:${CORTILI[k.c].c}`, disabled: !on, onclick: () => on && gioca(ctx, k) },
      h('span', { class: 'pl-c-e' }, k.f ? '🦊' : CORTILI[k.c].e), h('b', {}, k.v), h('small', {}, k.f ? `volpe · ${CORTILI[k.c].n}` : CORTILI[k.c].n));
    let azione = null;
    if (g.status === 'in_corso' && s.fase === 'scelta') {
      azione = h('div', { class: 'cq-phase' + (mio ? ' me' : '') }, mio ? '👇 Scegli di nascosto la tua carta' : `⏳ ${nome(ctx, g.turn)} sta scegliendo… ` + P.filter((p) => s.scelte[p]).map((p) => `✅${nome(ctx, p)}`).join(' '));
    } else if (g.status === 'in_corso' && T) {
      const C = CORTILI[T.c], tot = somma(s.cortili[T.c]);
      if (!T.proposta && mio) {
        const prop = giusta(s), righe = h('div');
        const disegna = () => righe.replaceChildren(...T.pen.map((p) => h('div', { class: 'pl-split' }, ctx.avatarEl(ctx.person(p), 'sm'), h('span', { style: 'flex:1' }, p === me ? 'Tu' : nome(ctx, p)),
          h('button', { class: 'btn small ghost', onclick: () => { const a = p === me ? T.pen.find((x) => x !== me) : me; if (prop[p] > 0) { prop[p]--; prop[a]++; disegna(); } } }, '−'),
          h('b', { class: 'pl-n' }, prop[p]),
          h('button', { class: 'btn small ghost', onclick: () => { const da = p === me ? T.pen.find((x) => x !== me && prop[x] > 0) : prop[me] > 0 ? me : T.pen.find((x) => x !== p && prop[x] > 0); if (da !== undefined) { prop[da]--; prop[p]++; disegna(); } } }, '+'))));
        disegna();
        azione = h('div', { class: 'pl-tratta' }, h('b', {}, `${C.e} Trattativa nel cortile ${C.n}: ${tot} chicchi`), h('p', { class: 'muted small', style: 'margin:2px 0 6px' }, 'Hai la carta più alta: proponi tu come dividere. Se qualcuno rifiuta… duello col dado!'),
          righe, h('button', { class: 'btn block', style: 'margin-top:8px', onclick: () => proponi(ctx, prop) }, '💬 Proponi'));
      } else if (T.proposta && mio) {
        azione = h('div', { class: 'pl-tratta' }, h('b', {}, `${C.e} ${nome(ctx, T.prop)} propone (${tot} chicchi):`),
          h('div', { class: 'pl-prop' }, T.pen.map((p) => h('div', {}, `${p === me ? '👉 Tu' : nome(ctx, p)}: `, h('b', {}, T.proposta[p])))),
          h('div', { class: 'row', style: 'gap:8px;margin-top:8px' }, h('button', { class: 'btn', style: 'flex:1', onclick: () => rispondi(ctx, true) }, '🤝 Accetto'), h('button', { class: 'btn ghost', style: 'flex:1', onclick: () => rispondi(ctx, false) }, '⚔️ Duello!')));
      } else azione = h('div', { class: 'cq-phase' }, `⏳ Trattativa nel cortile ${C.n}: ${T.proposta ? `aspettiamo la risposta di ${nome(ctx, g.turn)}` : `${nome(ctx, g.turn)} sta pensando alla proposta`}`);
    }
    const mano = s.mani[me] || [];
    el.replaceChildren(
      h('div', { class: 'pl-giro' }, `Giro ${s.giro} · carte nel mazzo ${s.mazzo.length}`),
      azione,
      h('div', { class: 'pl-cortili' }, CORTILI.map(cortile)),
      P.includes(me) ? h('div', { class: 'pl-mano' }, h('div', { class: 'muted small', style: 'font-weight:700;margin-bottom:4px' }, s.scelte?.[me] ? `Hai scelto: ${etichetta(s.scelte[me])}` : 'Le tue carte'),
        h('div', { class: 'pl-carte' }, mano.map((k) => carta(k, mio && s.fase === 'scelta' && g.status === 'in_corso')))) : null,
      h('div', { class: 'pl-log' }, [...s.log].reverse().slice(0, 6).map((t) => h('div', {}, t))));
  },
};

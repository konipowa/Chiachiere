// 🐔 «Pollaio de Trieste» — variante di Hick Hack (Stefan Dorra), chiesta da sauro. Nome, regole e disegni sono nostri.
// Ogni giro ognuno sceglie di nascosto una carta: un pennuto va a mangiare i chicchi nel suo cortile, la volpe va a caccia.
// Si scoprono tutte insieme. Nel cortile: da solo prendi tutti i chicchi; in tanti si TRATTA (chi ha la carta più alta propone
// come dividere, gli altri accettano o no); se uno rifiuta si fa il DUELLO col dado (carta + dado, chi fa di più prende tutto).
// La volpe mangia i pennuti del suo cortile (valgono punti a lei) e i chicchi restano lì. Vince chi ha più punti quando finiscono le carte.
// tutte galline (richiesta di Kamy): i 5 pollai si distinguono dal colore
const CORTILI = [
  { n: 'Pollaio giallo', e: '🟡', c: '#f4c430' }, { n: 'Pollaio azzurro', e: '🔵', c: '#3d8fd6' }, { n: 'Pollaio rosso', e: '🔴', c: '#d9534f' },
  { n: 'Pollaio verde', e: '🟢', c: '#3fa34d' }, { n: 'Pollaio viola', e: '🟣', c: '#8e5bb5' }];
// 🐔 pedine disegnate in SVG
export const gallina = (col) => `<svg viewBox="0 0 60 64" aria-hidden="true"><g stroke="#3a2a1a" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
  <path d="M22 54 L20 62 M20 62 L16 62 M20 62 L23 63 M36 54 L37 62 M37 62 L33 62 M37 62 L41 62" fill="none" stroke="#e08a1e" stroke-width="2.6"/>
  <path d="M10 30 Q4 18 12 12 Q14 22 18 26Z" fill="#f2f2f2"/><path d="M8 34 Q0 26 6 18 Q10 28 16 30Z" fill="#e6e6e6"/>
  <ellipse cx="30" cy="38" rx="20" ry="17" fill="#fff"/><path d="M20 36 Q30 30 38 40 Q30 48 20 42Z" fill="#eee"/>
  <circle cx="42" cy="20" r="11" fill="#fff"/><path d="M37 10 Q38 3 42 7 Q44 1 47 6 Q51 4 49 11Z" fill="#e8362e"/>
  <path d="M52 19 L60 22 L52 25Z" fill="#f4a21e"/><path d="M48 26 Q49 32 46 31 Q44 29 46 26Z" fill="#e8362e"/>
  <path d="M33 27 Q42 34 51 27 L50 31 Q42 37 34 31Z" fill="${col}"/></g><circle cx="45" cy="18" r="2" fill="#111"/></svg>`;
export const volpe = () => `<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#3a1a0a" stroke-width="2" stroke-linejoin="round">
  <path d="M6 50 Q2 34 14 30 Q12 44 22 50Z" fill="#e8742a"/><path d="M6 50 Q4 44 8 40 Q10 47 14 49Z" fill="#fff"/>
  <ellipse cx="30" cy="46" rx="15" ry="12" fill="#e8742a"/><path d="M24 50 Q30 58 36 50 Q30 46 24 50Z" fill="#fff"/>
  <path d="M30 34 L18 6 L28 18 L36 18 L46 6 L40 34Z" fill="#e8742a"/><path d="M22 12 L26 20 L21 19Z M42 12 L38 20 L43 19Z" fill="#3a1a0a"/>
  <path d="M26 30 Q32 44 38 30 Q32 33 26 30Z" fill="#fff"/><circle cx="32" cy="38" r="2" fill="#111"/>
  <path d="M22 58 L22 62 M38 58 L38 62" stroke-width="3"/></g><circle cx="27" cy="25" r="2" fill="#111"/><circle cx="37" cy="25" r="2" fill="#111"/></svg>`;
const pollaioSvg = (col) => `<svg viewBox="0 0 100 70" aria-hidden="true"><g stroke="#4a2e14" stroke-width="2" stroke-linejoin="round">
  <path d="M8 34 L50 6 L92 34Z" fill="${col}"/><path d="M8 34 L50 6 L92 34" fill="none" stroke-width="3"/>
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
const etichetta = (k) => (k.f ? `🦊 volpe ${k.v} (${CORTILI[k.c].n.replace('Pollaio ', '')})` : `🐔 ${k.v} (${CORTILI[k.c].n.replace('Pollaio ', '')})`);

// tutti hanno scelto: si scoprono le carte e si risolvono i cortili; quelli con più pennuti vanno in trattativa
function scopri(s, players, ctx) {
  const st = JSON.parse(JSON.stringify(s)); st.giocate = st.scelte; st.scelte = {}; st.coda = []; const log = [`🃏 Giro ${st.giro}: carte scoperte!`];
  st.prima = JSON.parse(JSON.stringify(st.cortili)); st.eventi = []; st.batch = (st.batch || 0) + 1; st.mangiate = [];
  CORTILI.forEach((C, c) => {
    const qui = players.filter((p) => st.giocate[p]?.c === c), pen = qui.filter((p) => !st.giocate[p].f), volpi = qui.filter((p) => st.giocate[p].f);
    if (volpi.length && pen.length) {
      let vince = volpi[0];
      if (volpi.length > 1) { let best = -1; for (const p of volpi) { const t = st.giocate[p].v + dado(); if (t > best) { best = t; vince = p; } } log.push(`🦊 Duello tra volpi nel cortile ${C.n}: vince ${nome(ctx, vince)}.`); }
      const preda = somma(pen.map((p) => st.giocate[p].v)); st.punti[vince] = (st.punti[vince] || 0) + preda;
      log.push(`🦊 La volpe di ${nome(ctx, vince)} si pappa le galline di ${pen.map((p) => nome(ctx, p)).join(', ')} nel ${C.n}: +${preda}!`);
      st.eventi.push({ c, t: 'volpe', chi: vince, prede: pen, n: preda }); st.mangiate.push(...pen);
    } else if (volpi.length) { log.push(`🦊 Nel ${C.n} la volpe di ${volpi.map((p) => nome(ctx, p)).join(', ')} resta a bocca asciutta.`); st.eventi.push({ c, t: 'bocca', chi: volpi[0] }); }
    else if (pen.length === 1) { const t = somma(st.cortili[c]); st.punti[pen[0]] = (st.punti[pen[0]] || 0) + t; st.cortili[c] = []; log.push(`🐔 ${nome(ctx, pen[0])} mangia da sola nel ${C.n}: +${t}.`); st.eventi.push({ c, t: 'mangia', chi: pen[0], n: t }); }
    else if (pen.length > 1) { if (somma(st.cortili[c]) > 0) { st.coda.push(c); st.eventi.push({ c, t: 'lite', chi: pen }); } else log.push(`🐔 Nel ${C.n} non c'è niente da mangiare.`); }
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
  const T = st.tratta, C = CORTILI[T.c], tot = somma(st.cortili[T.c]);
  st.prima = JSON.parse(JSON.stringify(st.cortili)); st.batch = (st.batch || 0) + 1;
  if (accordo) { T.pen.forEach((p) => { st.punti[p] = (st.punti[p] || 0) + (T.proposta[p] || 0); }); st.log.push(`🤝 Accordo nel ${C.n}: ${T.pen.map((p) => `${nome(ctx, p)} ${T.proposta[p]}`).join(', ')}.`); st.eventi = [{ c: T.c, t: 'accordo', quote: T.proposta }]; }
  else {
    let vince = null, best = -1; const tiri = [];
    const dadi = {};
    for (const p of T.pen) { const d = dado(), t = st.giocate[p].v + d; dadi[p] = [st.giocate[p].v, d]; tiri.push(`${nome(ctx, p)} ${st.giocate[p].v}+🎲${d}=${t}`); if (t > best || (t === best && Math.random() < 0.5)) { best = t; vince = p; } }
    st.punti[vince] = (st.punti[vince] || 0) + tot; st.log.push(`⚔️ Duello nel cortile ${C.n} (${tiri.join(', ')}): ${nome(ctx, vince)} prende tutto, +${tot}!`);
    st.eventi = [{ c: T.c, t: 'duello', dadi, chi: vince, n: tot }];
  }
  st.cortili[T.c] = []; st.coda.shift(); st.log = st.log.slice(-14);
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
    const { h } = ctx, g = ctx.g, s = g.state, me = ctx.me, P = g.players, mio = ctx.myTurn(), T = s.tratta, ui = ctx.ui;
    const anima = s.batch && ui.visto !== s.batch && (s.eventi || []).length;
    // pedine sul tabellone: durante la trattativa e durante l'animazione del giro appena scoperto
    const sorgente = s.fase === 'tratta' ? s.giocate : g.status === 'finita' ? (s.giocateFine || s.giocate) : anima ? (s.mostra || s.giocate) : {};
    const grani = anima ? s.prima || s.cortili : s.cortili;
    const svg = (html, cls) => { const d = h('div', { class: cls }); d.innerHTML = html; return d; };
    const pedina = (p) => { const k = sorgente[p], P0 = ctx.person(p);
      return h('div', { class: 'pl-ped' + (k.f ? ' volpe' : '') + ((s.mangiate || []).includes(p) && !anima ? ' via' : ''), 'data-p': p, style: `--pc:${CORTILI[k.c].c}` },
        svg(k.f ? volpe() : gallina(P0.color || '#ffd23f'), 'pl-ped-svg'), h('span', { class: 'pl-ped-v' }, k.v), h('span', { class: 'pl-ped-av' }, P0.avatar || '🙂')); };
    const board = h('div', { class: 'pl-board' }, CORTILI.map((C, c) => {
      const qui = P.filter((p) => sorgente[p]?.c === c), tot = somma(grani[c]);
      return h('div', { class: 'pl-coop' + (T && T.c === c ? ' tratta' : ''), 'data-c': c, style: `--pc:${C.c}` },
        svg(pollaioSvg(C.c), 'pl-coop-svg'),
        h('div', { class: 'pl-mucchio' }, grani[c].map((v) => h('span', { class: 'pl-g g' + v }, '🌾')), h('b', { class: 'pl-tot' }, tot ? tot : '')),
        h('div', { class: 'pl-peds' }, qui.map(pedina)));
    }));
    const carta = (k, on) => h('button', { class: 'pl-carta' + (k.f ? ' volpe' : ''), style: `--pc:${CORTILI[k.c].c}`, disabled: !on, onclick: () => on && gioca(ctx, k) },
      svg(k.f ? volpe() : gallina('#fff'), 'pl-c-svg'), h('b', {}, k.v), h('small', {}, k.f ? 'volpe' : 'gallina'));
    let azione = null;
    if (g.status === 'in_corso' && s.fase === 'scelta') {
      azione = h('div', { class: 'pl-fase' + (mio ? ' me' : '') }, mio ? '👇 Scegli di nascosto una gallina (o la volpe!)' : h('span', {}, `⏳ ${nome(ctx, g.turn)} sta scegliendo `, ...P.filter((p) => s.scelte[p]).map((p) => h('span', { class: 'pl-ok' }, `✅ ${nome(ctx, p)}`))));
    } else if (g.status === 'in_corso' && T) {
      const C = CORTILI[T.c], tot = somma(s.cortili[T.c]);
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
    if (anima) azione = h('div', { class: 'pl-fase' }, '🃏 Carte scoperte! Guardate cosa succede nei pollai…');
    const mano = s.mani[me] || [];
    // 🐓 la cronaca: solo l'ultima notizia in un fumetto; tutte le altre si aprono a parte
    const ultima = s.log[s.log.length - 1] || '';
    const cronaca = h('button', { class: 'pl-cron', onclick: () => ctx.openSheet(h('div', { class: 'stack' }, h('h2', { style: 'margin:0' }, '📜 Cronaca del pollaio'), ...[...s.log].reverse().map((t) => h('div', { class: 'pl-cron-r' }, t)), h('button', { class: 'btn block', onclick: ctx.closeSheet }, 'Chiudi'))) },
      h('span', { class: 'pl-cron-g' }, '🐓'), h('span', { class: 'pl-cron-t' }, ultima), h('span', { class: 'pl-cron-m' }, '📜'));
    el.replaceChildren(
      h('div', { class: 'pl-giro' }, `Giro ${s.giro} · 🃏 ${s.mazzo.length} carte nel mazzo`),
      azione, board, cronaca,
      P.includes(me) ? h('div', { class: 'pl-mano' }, h('div', { class: 'pl-mano-t' }, s.scelte?.[me] ? `Hai scelto: ${etichetta(s.scelte[me])}` : 'Le tue carte'),
        h('div', { class: 'pl-carte' }, mano.map((k) => carta(k, !anima && mio && s.fase === 'scelta' && g.status === 'in_corso')))) : null);
    if (anima) { ui.visto = s.batch; recita(board, s.eventi, ctx).then(() => { if (board.isConnected) ctx.rerender(); }); }
  },
};

// 🎬 l'animazione del giro: le pedine cadono sul tabellone, poi un pollaio alla volta succede qualcosa
const attendi = (ms) => new Promise((r) => setTimeout(r, ms));
let AC = null;
const bip = (f, d = 0.06, v = 0.04, tipo = 'square') => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const a = AC, o = a.createOscillator(), g = a.createGain(); o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(v, a.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + d); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + d + 0.02); } catch {} };
function vola(el, testo, cls = '') { if (!el) return; const f = document.createElement('span'); f.className = 'pl-float ' + cls; f.textContent = testo; el.append(f); setTimeout(() => f.remove(), 1600); }
async function recita(board, eventi, ctx) {
  board.querySelectorAll('.pl-ped').forEach((p, i) => { p.style.animationDelay = `${i * 110}ms`; p.classList.add('giu'); });
  await attendi(650 + board.querySelectorAll('.pl-ped').length * 110);
  for (const e of eventi) {
    if (!board.isConnected) return;
    const coop = board.querySelector(`[data-c="${e.c}"]`), ped = (p) => coop.querySelector(`[data-p="${p}"]`);
    coop.classList.add('focus'); coop.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
    const mangiaGrani = () => coop.querySelectorAll('.pl-g').forEach((x, i) => { x.style.animationDelay = `${i * 70}ms`; x.classList.add('mangiato'); });
    if (e.t === 'mangia') { ped(e.chi)?.classList.add('becca'); for (let i = 0; i < 3; i++) setTimeout(() => bip(1400, 0.03, 0.03), i * 180); mangiaGrani(); vola(ped(e.chi), `+${e.n} 🌾`); await attendi(1400); }
    else if (e.t === 'volpe') {
      const f = ped(e.chi); f?.classList.add('salta'); bip(160, 0.3, 0.06, 'sawtooth'); await attendi(450);
      e.prede.forEach((p) => { const x = ped(p); if (!x) return; x.classList.add('piume'); for (let i = 0; i < 6; i++) { const pi = document.createElement('i'); pi.className = 'pl-piuma'; pi.textContent = '🪶'; pi.style.setProperty('--dx', `${(Math.random() - 0.5) * 90}px`); pi.style.setProperty('--dy', `${-20 - Math.random() * 50}px`); pi.style.setProperty('--r', `${Math.random() * 360}deg`); x.parentNode.append(pi); setTimeout(() => pi.remove(), 1300); } });
      bip(900, 0.15, 0.04, 'triangle'); vola(f, `+${e.n} 🦊`, 'volpe'); await attendi(1500);
    }
    else if (e.t === 'bocca') { ped(e.chi)?.classList.add('scuote'); vola(ped(e.chi), '…niente', 'grigio'); await attendi(1000); }
    else if (e.t === 'lite') { e.chi.forEach((p) => ped(p)?.classList.add('lite')); vola(coop, 'Lite! 🤝 o ⚔️?', 'lite'); bip(500, 0.1); await attendi(1100); }
    else if (e.t === 'accordo') { vola(coop, '🤝 Accordo!', 'lite'); mangiaGrani(); Object.entries(e.quote).forEach(([p, n]) => { ped(p)?.classList.add('becca'); if (n) vola(ped(p), `+${n} 🌾`); }); await attendi(1500); }
    else if (e.t === 'duello') {
      const ps = Object.keys(e.dadi);
      for (let k = 0; k < 8; k++) { ps.forEach((p) => { const d = ped(p); if (!d) return; let b = d.querySelector('.pl-dado'); if (!b) { b = document.createElement('span'); b.className = 'pl-dado'; d.append(b); } b.textContent = `🎲${1 + Math.floor(Math.random() * 6)}`; }); bip(700 + k * 40, 0.03, 0.03); await attendi(90); }
      ps.forEach((p) => { const b = ped(p)?.querySelector('.pl-dado'); if (b) { b.textContent = `${e.dadi[p][0]}+🎲${e.dadi[p][1]}=${e.dadi[p][0] + e.dadi[p][1]}`; b.classList.toggle('vince', p === e.chi); } });
      await attendi(900); ped(e.chi)?.classList.add('becca'); mangiaGrani(); vola(ped(e.chi), `+${e.n} 🌾`); bip(1200, 0.2, 0.05, 'triangle'); await attendi(1500);
    }
    coop.classList.remove('focus');
  }
  await attendi(300);
}

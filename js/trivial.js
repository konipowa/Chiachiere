// ❓ Trivial Trieste: tabellone a ruota, dado, 6 spicchi da vincere e la domanda finale al centro.
// Due versioni: Trieste (metà domande triestine) e normale (solo cultura generale), si sceglie quando si crea la partita.
// DA FARE (vedi idee/trivial.md): pezzo 2 = tante domande controllate; poi rifiniture dopo che Kamy prova.
import { forseLancio, scuotiPer } from './pezzi.js?v=191';
import { POOLS } from './trivial-domande.js?v=191';

// le 6 categorie: i colori sono sempre gli stessi, cambia cosa c'è dentro a seconda della versione
const COLORI = ['#2f80ed', '#e86fa0', '#f2c94c', '#27ae60', '#a0632f', '#f2994a'];
const VERSIONI = {
  trieste: [['Mondo', '🌍', ['mondo']], ['Dialeto', '🗣️', ['dialeto']], ['Trieste', '🏛️', ['trieste']], ['Scienza e natura', '🔬', ['scienza']], ['Magnar e usanze', '☕', ['magnar']], ['Sport e spettacolo', '⚽', ['sport', 'spettacolo', 'sporttrieste']]],
  normale: [['Mondo', '🌍', ['mondo']], ['Spettacolo', '🎬', ['spettacolo']], ['Storia', '📜', ['storia']], ['Scienza e natura', '🔬', ['scienza']], ['Arte e libri', '🎨', ['arte']], ['Sport', '⚽', ['sport']]],
};
const cats = (s) => (VERSIONI[s.versione] || VERSIONI.trieste).map(([nome, ico, pool], k) => ({ nome, ico, pool, col: COLORI[k] }));
const COLS = ['#e74c3c', '#2f80ed', '#27ae60', '#f2c94c', '#9b51e0', '#16a085'];
const TEMPO = 30; // secondi per rispondere
const clone = (s) => JSON.parse(JSON.stringify(s));
const rnd = (n) => Math.floor(Math.random() * n);

// ---- il tabellone: anello di 42 caselle, 6 raggi da 5 caselle, il centro ----
// anello i: ogni 7 c'è la casella "spicchio" (categoria k = i/7); le caselle 2 e 5 di ogni tratto sono "tira ancora".
function casella(id) {
  if (id === 'C') return { tipo: 'centro' };
  if (id[0] === 'r') {
    const i = +id.slice(1), k = Math.floor(i / 7), j = i % 7;
    if (j === 0) return { tipo: 'spicchio', cat: k };
    if (j === 2 || j === 5) return { tipo: 'ancora' };
    return { tipo: 'normale', cat: (k + { 1: 1, 3: 2, 4: 3, 6: 4 }[j]) % 6 };
  }
  const [k, j] = id.slice(1).split('_').map(Number);
  return { tipo: 'normale', cat: (k + j) % 6 };
}
function vicini(id) {
  if (id === 'C') return [0, 1, 2, 3, 4, 5].map((k) => `s${k}_5`);
  if (id[0] === 'r') {
    const i = +id.slice(1), out = [`r${(i + 41) % 42}`, `r${(i + 1) % 42}`];
    if (i % 7 === 0) out.push(`s${i / 7}_1`);
    return out;
  }
  const [k, j] = id.slice(1).split('_').map(Number);
  return [j === 1 ? `r${k * 7}` : `s${k}_${j - 1}`, j === 5 ? 'C' : `s${k}_${j + 1}`];
}
// tutte le caselle dove si arriva con esattamente d passi, senza tornare indietro
function mete(da, d) {
  const out = new Set();
  const giro = (n, passi, visti) => {
    if (passi === d) { out.add(n); return; }
    for (const v of vicini(n)) if (!visti.has(v)) { visti.add(v); giro(v, passi + 1, visti); visti.delete(v); }
  };
  giro(da, 0, new Set([da]));
  out.delete(da);
  return [...out];
}
// posizione sul disegno (viewBox 0 0 360 360)
const R = 160, CX = 180, CY = 180;
function xy(id) {
  if (id === 'C') return [CX, CY];
  if (id[0] === 'r') { const a = -Math.PI / 2 + (+id.slice(1)) * 2 * Math.PI / 42; return [CX + R * Math.cos(a), CY + R * Math.sin(a)]; }
  const [k, j] = id.slice(1).split('_').map(Number), a = -Math.PI / 2 + k * 7 * 2 * Math.PI / 42, r = R - j * 21.5;
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)];
}
const TUTTE = ['C', ...Array.from({ length: 42 }, (_, i) => `r${i}`), ...[0, 1, 2, 3, 4, 5].flatMap((k) => [1, 2, 3, 4, 5].map((j) => `s${k}_${j}`))];

// ---- domande ----
function pescaDomanda(s, cat) {
  const tutte = cats(s)[cat].pool.flatMap((k) => (POOLS[k] || []).map((_, i) => `${k}:${i}`));
  const usate = new Set(s.usate[cat] || []);
  let libere = tutte.filter((x) => !usate.has(x));
  if (!libere.length) { s.usate[cat] = []; libere = tutte; }
  const id = libere[rnd(libere.length)];
  s.usate[cat] = [...(s.usate[cat] || []), id];
  const ordine = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
  return { cat, id, ordine };
}
const testoDomanda = (q) => { const [k, i] = q.id.split(':'); return POOLS[k][+i]; };

// ---- mosse ----
async function tira(ctx) {
  const g = ctx.g, s = g.state, me = ctx.me;
  const n = clone(s); n.dado = rnd(6) + 1; n.tiro = (s.tiro || 0) + 1; n.chi = me; n.fase = 'muovi'; navigator.vibrate?.(12);
  await ctx.move(n, me);
}
async function vai(ctx, meta) {
  const g = ctx.g, s = g.state, me = ctx.me, nm = (p) => ctx.person(p).username;
  const n = clone(s); n.pos[me] = meta; navigator.vibrate?.(8);
  const c = casella(meta);
  if (c.tipo === 'ancora') { n.fase = 'tira'; n.log.push(`${nm(me)} finisce su 🎲 e tira ancora.`); return ctx.move(n, me); }
  let cat = c.cat, finale = false;
  if (c.tipo === 'centro') {
    finale = (n.spicchi[me] || []).length === 6;
    cat = rnd(6); // al centro la categoria la sceglie la sorte
  }
  n.q = { ...pescaDomanda(n, cat), finale, spicchio: c.tipo === 'spicchio' && !(n.spicchi[me] || []).includes(cat), scade: Date.now() + TEMPO * 1000 };
  n.fase = 'domanda';
  await ctx.move(n, me);
}
async function rispondi(ctx, scelta) {
  const g = ctx.g, s = g.state, me = ctx.me, nm = (p) => ctx.person(p).username;
  if (s.fase !== 'domanda' || !s.q) return;
  const n = clone(s), q = n.q, D = testoDomanda(q), giusta = scelta === 0, CAT = cats(n);
  n.ultima = { n: (s.ultima?.n || 0) + 1, t: Date.now(), chi: me, cat: q.cat, id: q.id, ordine: q.ordine, scelta, giusta, spicchio: giusta && q.spicchio, finale: q.finale };
  n.q = null; navigator.vibrate?.(giusta ? [15, 40, 15] : 40);
  if (giusta) {
    if (q.spicchio) { n.spicchi[me] = [...(n.spicchi[me] || []), q.cat]; n.log.push(`${nm(me)} vince lo spicchio ${CAT[q.cat].ico} ${CAT[q.cat].nome}!`); }
    else if (!q.finale) n.log.push(`${nm(me)} risponde giusto ${CAT[q.cat].ico} e tira ancora.`);
    if (q.finale) { n.log.push(`🏆 ${nm(me)} risponde alla domanda finale e vince!`); return ctx.move(n, null, { status: 'finita', winner: me, result: 'trivial' }); }
    n.fase = 'tira'; return ctx.move(n, me);
  }
  n.log.push(scelta < 0 ? `${nm(me)} non risponde in tempo ⏱️` : `${nm(me)} sbaglia ${CAT[q.cat].ico}: era «${D[1]}».`);
  n.fase = 'tira';
  await ctx.move(n, ctx.nextAfter(me));
}

// 🤖 il computer: va verso gli spicchi che gli mancano, poi al centro; risponde giusto più o meno spesso
const BRAVURA = { facile: 0.45, normale: 0.62, difficile: 0.8 };
async function botTurn(ctx, level) {
  const g = ctx.g, s = g.state, me = ctx.me;
  if (s.fase === 'tira') { const attesa = s.ultima ? 4300 - (Date.now() - (s.ultima.t || 0)) : 0; if (attesa > 0) await new Promise((r) => setTimeout(r, attesa)); return tira(ctx); }
  if (s.fase === 'muovi') {
    const mie = s.spicchi[me] || [], opz = mete(s.pos[me], s.dado);
    const valore = (id) => {
      const c = casella(id);
      if (c.tipo === 'centro') return mie.length === 6 ? 1000 : 1;
      if (mie.length === 6) { const [x, y] = xy(id); return 200 - Math.hypot(x - CX, y - CY); } // tutti gli spicchi: verso il centro
      if (c.tipo === 'spicchio' && !mie.includes(c.cat)) return 500;
      if (c.tipo === 'ancora') return 60;
      return 20 + Math.random() * 10;
    };
    return vai(ctx, opz.sort((a, b) => valore(b) - valore(a))[0]);
  }
  if (s.fase === 'domanda') {
    await new Promise((r) => setTimeout(r, 1600)); // il tempo di leggere la domanda anche per gli altri
    const giusto = Math.random() < (BRAVURA[level] || 0.62);
    return rispondi(ctx, giusto ? 0 : 1 + rnd(3));
  }
}

// ---- disegni ----
function torta(spicchi, r) { const CAT = COLORI.map((col) => ({ col })); // la pedina: un cerchio con 6 spicchi colorati
  let out = `<circle r="${r}" fill="#fff" stroke="#333" stroke-width="1.5"/>`;
  for (let k = 0; k < 6; k++) {
    if (!spicchi.includes(k)) continue;
    const a0 = -Math.PI / 2 + k * Math.PI / 3, a1 = a0 + Math.PI / 3, rr = r - 2;
    out += `<path d="M0 0 L${(rr * Math.cos(a0)).toFixed(2)} ${(rr * Math.sin(a0)).toFixed(2)} A${rr} ${rr} 0 0 1 ${(rr * Math.cos(a1)).toFixed(2)} ${(rr * Math.sin(a1)).toFixed(2)} Z" fill="${CAT[k].col}"/>`;
  }
  return out + `<g stroke="#333" stroke-width=".8" opacity=".5">${[0, 1, 2].map((k) => { const a = -Math.PI / 2 + k * Math.PI / 3; return `<line x1="${(r * Math.cos(a)).toFixed(2)}" y1="${(r * Math.sin(a)).toFixed(2)}" x2="${(-r * Math.cos(a)).toFixed(2)}" y2="${(-r * Math.sin(a)).toFixed(2)}"/>`; }).join('')}</g>`;
}
function disegnaTabellone(s, players, colPl, evid) {
  const CAT = cats(s);
  let svg = `<svg viewBox="0 0 360 360" class="tv-svg">`;
  svg += `<circle cx="${CX}" cy="${CY}" r="${R + 16}" fill="#2d4a63"/><circle cx="${CX}" cy="${CY}" r="${R - 14}" fill="#f6efe0"/>`;
  // raggi (sotto le caselle)
  for (let k = 0; k < 6; k++) { const [x, y] = xy(`r${k * 7}`); svg += `<line x1="${CX}" y1="${CY}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#d9cdb3" stroke-width="18" stroke-linecap="round"/>`; }
  for (const id of TUTTE) {
    const [x, y] = xy(id), c = casella(id), on = evid.includes(id);
    if (c.tipo === 'centro') {
      svg += `<g data-c="C">${on ? `<circle cx="${CX}" cy="${CY}" r="35" class="tv-meta"/>` : ''}<circle cx="${CX}" cy="${CY}" r="30" fill="#2d4a63" stroke="${on ? '#fff' : '#c9a227'}" stroke-width="${on ? 4 : 3}" class="${on ? 'tv-on' : ''}"/>`;
      for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + k * Math.PI / 3 + Math.PI / 6; svg += `<circle cx="${(CX + 19 * Math.cos(a)).toFixed(1)}" cy="${(CY + 19 * Math.sin(a)).toFixed(1)}" r="5" fill="${CAT[k].col}"/>`; }
      svg += `<text x="${CX}" y="${CY + 5}" text-anchor="middle" font-size="15">❓</text></g>`;
      continue;
    }
    const big = c.tipo === 'spicchio', r = big ? 16 : 10.5;
    const fill = c.tipo === 'ancora' ? '#ffffff' : CAT[c.cat].col;
    svg += `<g data-c="${id}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="16" fill="transparent"/>`
      + (on ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r + 5}" class="tv-meta"/>` : '')
      + `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${fill}" stroke="${on ? '#fff' : big ? '#fff8' : '#0003'}" stroke-width="${on ? 3.5 : big ? 3 : 1}" class="${on ? 'tv-on' : ''}"/>`;
    if (big) svg += `<text x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" text-anchor="middle" font-size="14">${CAT[c.cat].ico}</text>`;
    if (c.tipo === 'ancora') svg += `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle" font-size="10">🎲</text>`;
    svg += `</g>`;
  }
  // pedine (sopra a tutto)
  const perCasa = {};
  players.forEach((p) => { (perCasa[s.pos[p]] ||= []).push(p); });
  for (const [id, chi] of Object.entries(perCasa)) {
    const [x, y] = xy(id);
    chi.forEach((p, j) => {
      const off = chi.length > 1 ? (j - (chi.length - 1) / 2) * (id === 'C' ? 12 : 9) : 0, dy = id === 'C' ? 0 : -4;
      svg += `<g transform="translate(${(x + off).toFixed(1)} ${(y + dy - (id === 'C' ? 0 : 0)).toFixed(1)})" class="tv-ped"><circle r="13" fill="${colPl(p)}" stroke="#fff" stroke-width="2"/><g>${torta(s.spicchi[p] || [], 9)}</g></g>`;
    });
  }
  return svg + `</svg>`;
}

// la scheda con la domanda (per chi risponde: bottoni; per gli altri: si guarda)
function schedaDomanda(ctx, s, mia) {
  const { h } = ctx, q = s.q, D = testoDomanda(q), C = cats(s)[q.cat];
  const resta = Math.max(0, Math.ceil((q.scade - Date.now()) / 1000));
  const barra = h('i', { style: `width:${(resta / TEMPO) * 100}%` });
  const sec = h('b', {}, `${resta}`);
  const box = h('div', { class: 'tv-q', style: `--cc:${C.col}` },
    h('div', { class: 'tv-q-cat' }, h('span', {}, `${C.ico} ${C.nome}`), q.finale ? h('em', {}, '🏆 Domanda finale') : q.spicchio ? h('em', {}, '🥧 Vale lo spicchio') : '', h('span', { class: 'tv-q-t' }, '⏱️ ', sec)),
    h('div', { class: 'tv-q-bar' }, barra),
    h('div', { class: 'tv-q-testo' }, D[0]),
    h('div', { class: 'tv-q-opz' }, q.ordine.map((i) => h('button', { class: 'tv-q-b', disabled: !mia, onclick: (e) => { if (!mia || box.dataset.fatto) return; box.dataset.fatto = 1; e.currentTarget.classList.add('scelta'); rispondi(ctx, i); } }, D[1 + i]))),
    mia ? '' : h('div', { class: 'tv-q-attesa' }, `⏳ ${ctx.person(ctx.g.turn).username} sta pensando…`));
  // conto alla rovescia; se scade, per chi risponde vale come sbagliata
  clearInterval(ctx.ui.timer);
  ctx.ui.timer = setInterval(() => {
    if (!box.isConnected) return clearInterval(ctx.ui.timer);
    const r = Math.max(0, (q.scade - Date.now()) / 1000);
    sec.textContent = Math.ceil(r); barra.style.width = `${(r / TEMPO) * 100}%`; if (r < 8) box.classList.add('fretta');
    if (r <= 0) { clearInterval(ctx.ui.timer); if (mia && !box.dataset.fatto) { box.dataset.fatto = 1; rispondi(ctx, -1); } }
  }, 250);
  return box;
}
// 🚩 chi trova un errore lo segnala: finisce nella posta delle proposte, Dream avvisa Kamy e Claude la corregge
function segnala(ctx, u) {
  const { h } = ctx, D = testoDomanda(u);
  const nota = h('textarea', { class: 'input', rows: 3, maxlength: 400, placeholder: 'Cosa c\'è di sbagliato? (puoi anche lasciare vuoto)' });
  ctx.openSheet(h('div', {},
    h('h3', {}, '🚩 Segnala la domanda'),
    h('p', {}, h('b', {}, D[0]), h('br'), `Risposta data per giusta: ${D[1]}`),
    nota,
    h('button', { class: 'btn block', style: 'margin-top:10px', onclick: async () => {
      // va nella posta delle proposte (submissions): così la vede anche Dream, il postino di Kamy
      const testo = `Domanda ${u.id}: ${D[0]}\nRisposta data per giusta: ${D[1]}\nAltre: ${D.slice(2).join(' / ')}` + (nota.value.trim() ? `\n\nNota: ${nota.value.trim()}` : '');
      const uid = (await ctx.sb.auth.getSession()).data.session?.user?.id;
      const { error } = uid ? await ctx.sb.from('submissions').insert({ user_id: uid, kind: 'idea', title: '🚩 Trivial: domanda sbagliata', description: testo.slice(0, 2900) }) : { error: 1 };
      ctx.closeSheet(); ctx.toast(error ? 'Non sono riuscito a inviarla, riprova' : 'Grazie! La controlliamo 👍');
    } }, 'Invia')));
}
// dopo ogni risposta: a tutti per un attimo la domanda con la risposta giusta
function mostraEsito(ctx, u) {
  const { h } = ctx, D = testoDomanda(u), C = cats(ctx.g.state)[u.cat], me = ctx.me;
  document.querySelector('.tv-esito')?.remove();
  const chi = u.chi === me ? 'Tu' : ctx.person(u.chi).username;
  const titolo = u.giusta ? (u.finale ? `🏆 ${chi === 'Tu' ? 'Hai vinto!' : chi + ' ha vinto!'}` : u.spicchio ? `🥧 ${chi === 'Tu' ? 'Spicchio tuo!' : chi + ' vince lo spicchio!'}` : `✅ ${chi === 'Tu' ? 'Giusto!' : chi + ': giusto!'}`)
    : u.scelta < 0 ? `⏱️ ${chi === 'Tu' ? 'Tempo scaduto' : chi + ': tempo scaduto'}` : `❌ ${chi === 'Tu' ? 'Sbagliato' : chi + ': sbagliato'}`;
  const ov = h('div', { class: 'tv-esito' + (u.giusta ? ' ok' : ' no'), style: `--cc:${C.col}`, onclick: () => ov.remove() },
    h('div', { class: 'tv-esito-box' },
      h('div', { class: 'tv-esito-t' }, titolo),
      h('div', { class: 'tv-q-cat' }, h('span', {}, `${C.ico} ${C.nome}`)),
      h('div', { class: 'tv-q-testo' }, D[0]),
      h('div', { class: 'tv-esito-r' }, '👉 ', h('b', {}, D[1])),
      !u.giusta && u.scelta > 0 ? h('div', { class: 'tv-esito-s' }, `${chi === 'Tu' ? 'Hai' : 'Ha'} risposto: ${D[1 + u.scelta]}`) : '',
      h('div', { class: 'tv-esito-pie' }, h('small', {}, 'Tocca per chiudere'), h('button', { class: 'tv-segnala', onclick: (e) => { e.stopPropagation(); ov.remove(); segnala(ctx, u); } }, '🚩 Domanda sbagliata?'))));
  document.body.append(ov);
  setTimeout(() => ov.classList.add('via'), u.giusta ? 3200 : 4500);
  setTimeout(() => ov.remove(), u.giusta ? 3600 : 4900);
}

export default {
  kind: 'trivial', name: 'Trivial Trieste', emoji: '❓', min: 2, max: 6,
  desc: 'Domande di cultura generale: gira il tabellone, vinci i 6 spicchi e rispondi alla domanda finale al centro. La versione triestina arriva presto!',
  rules: [
    'Tira il dado (o scuoti il telefono) e scegli dove andare tra le caselle che lampeggiano.',
    'Rispondi alla domanda del colore della casella: hai 30 secondi. Se è giusta, tiri ancora.',
    'Sulle caselle grandi con l\'icona vinci lo spicchio di quella categoria.',
    'Sulle caselle 🎲 tiri ancora senza domanda.',
    'Con tutti e 6 gli spicchi torna al centro: se rispondi giusto alla domanda finale, vinci!',
  ],
  color: (s, pid, i) => COLS[i],
  badge: (s, pid) => { const n = (s.spicchi?.[pid] || []).length; return n ? `🥧${n}` : null; },
  bot: botTurn,
  // la versione Trieste è nascosta finché Kamy non ha controllato le domande col dizionario (idee/trivial.md).
  // Per riaccenderla: options: [{ key: 'versione', label: '❓ Domande', def: 'trieste', choices: [['trieste', '🏛️ Versione Trieste'], ['normale', '🌍 Versione normale']] }],
  initialState(players, opts = {}) { return { versione: opts.versione === 'trieste' ? 'trieste' : 'normale', pos: Object.fromEntries(players.map((p) => [p, 'C'])), spicchi: {}, fase: 'tira', dado: '', q: '', usate: {}, log: [] }; },
  skip(state, ctx) { const s = clone(state); s.fase = 'tira'; s.q = null; s.dado = null; return { state: s, turn: ctx.nextAfter(ctx.g.turn) }; },
  view(el, ctx) {
    const { h } = ctx, g = ctx.g, s = g.state, me = ctx.me, myTurn = ctx.myTurn(), nm = (p) => ctx.person(p).username;
    const colPl = (p) => COLS[g.players.indexOf(p)], CAT = cats(s);
    forseLancio(ctx.ui, s.tiro, s.dado, { chi: s.chi ? (s.chi === me ? 'Hai tirato tu' : `Ha tirato ${nm(s.chi)}`) : '' });
    if (s.ultima) { const visto = 'ultimaVista' in ctx.ui; if (visto && ctx.ui.ultimaVista !== s.ultima.n) setTimeout(() => mostraEsito(ctx, s.ultima), s.ultima.chi === me ? 0 : 200); ctx.ui.ultimaVista = s.ultima.n; }
    else ctx.ui.ultimaVista = null;
    const evid = myTurn && s.fase === 'muovi' ? mete(s.pos[me], s.dado) : [];
    const board = h('div', { class: 'tv-board' }); board.innerHTML = disegnaTabellone(s, g.players, colPl, evid);
    board.querySelectorAll('[data-c]').forEach((el2) => { const id = el2.dataset.c; if (evid.includes(id)) el2.addEventListener('click', () => vai(ctx, id)); });
    const mie = s.spicchi[me] || [];
    const fase = g.status !== 'in_corso' ? '' : !myTurn ? (s.fase === 'domanda' ? `❓ ${nm(g.turn)} risponde…` : `⏳ Tocca a ${nm(g.turn)}`)
      : s.fase === 'tira' ? (mie.length === 6 ? '🎲 Hai tutti gli spicchi: vai al centro!' : '🎲 Tocca a te: tira!')
        : s.fase === 'muovi' ? `👆 Hai fatto ${s.dado}: tocca una casella che lampeggia` : '❓ Rispondi!';
    const tiraBtn = myTurn && s.fase === 'tira' ? scuotiPer(h('button', { class: 'btn block', style: 'margin-top:10px', onclick: () => tira(ctx) }, '🎲 Tira il dado'), () => tira(ctx)) : '';
    el.replaceChildren(
      h('div', { class: 'cq-phase' + (myTurn ? ' me' : '') }, fase),
      board,
      s.fase === 'domanda' && s.q && g.status === 'in_corso' ? schedaDomanda(ctx, s, myTurn) : '',
      tiraBtn || '', tiraBtn ? h('div', { class: 'scuoti-hint' }, '📳 …oppure scuoti il telefono') : '',
      h('div', { class: 'tv-legenda' }, CAT.map((c, k) => h('span', { style: `--cc:${c.col}`, class: mie.includes(k) ? 'mio' : '' }, h('i', {}), `${c.ico} ${c.nome}`))),
      h('div', { class: 'cq-log' }, (s.log || []).slice(-3).reverse().map((l) => h('div', {}, l))));
  },
};

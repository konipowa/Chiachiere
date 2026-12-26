// 🏰 Bora sui Castei — idea di michelangelo (Castle Busters di Voodoo), voluta da Kamy a tema Trieste.
// Il tuo castello di San Giusto contro quello de Muja: costruisci le mura, metti dentro 4 eroi,
// tira col dito (fionda all'indietro) e sbriciola il castello avversario mattone per mattone.
// DA FARE (vedi idee/castei.md): costruire il castello, eroi nascosti nei blocchi scelti dal giocatore,
// eroi da scegliere e far salire di livello con abilità speciali, blocchi e monete da guadagnare, sfide tra amici.
// Grafica "gommosa": contorni scuri spessi, colori pieni, rimbalzi, scossoni e tanti pezzetti.
let D;
export function initCastei(deps) { D = deps; }

const W = 640, H = 560, C = 20, GROUND = 470, COLS = 8, ROWS = 11, G = 650, VMAX = 780;
const INK = '#2a1a3a';
const PRESET = [
  'S.S..S.S',
  'SSSSSSSS',
  'S11WW22S',
  'S11WW22S',
  'SSSSSSSS',
  'SWWSSWWS',
  'S33SS44S',
  'S33SS44S',
  'SSSSSSSS',
  'SSWSSWSS',
  'SSSSSSSS',
];
// 🧱 pezzo 2: tre materiali. Legno costa poco e cede subito, pietra è la base, ferro regge tanto ma costa caro.
const HP_BLOCCO = { W: 1, S: 2, F: 5 }, COSTO = { W: 1, S: 2, F: 4 }, BUDGET = 160;
const MATERIALI = [['.', '🫥', 'Vuoto', 0], ['W', '🪵', 'Legno', 1], ['S', '🪨', 'Pietra', 2], ['F', '⛓️', 'Ferro', 4]];
const pieno = (ch) => ch === 'W' || ch === 'S' || ch === 'F';
// i castelli de Muja: ne sceglie uno a caso a ogni battaglia
const MUJA_CASTELLI = [
  ['S.S..S.S', 'SSSSSSSS', 'SWWWWWWS', 'SWWWWWWS', 'SSSSSSSS', 'SWWSSWWS', 'SWWSSWWS', 'SWWSSWWS', 'SSSSSSSS', 'SSWSSWSS', 'SSSSSSSS'],
  ['F.F..F.F', 'FFSSSSFF', 'FWWSSWWF', 'FWWSSWWF', 'SSSSSSSS', 'SWWWWWWS', 'SWWSSWWS', 'SSSSSSSS', 'SWWSSWWS', 'SWWSSWWS', 'SSSSSSSS'],
  ['..S..S..', '..SSSS..', '.SSWWSS.', '.SWWWWS.', 'SSSFFSSS', 'SWWSSWWS', 'SWWSSWWS', 'SSSFFSSS', 'SWWSSWWS', 'SWWFFWWS', 'SSSSSSSS'],
  ['S......S', 'SS....SS', 'SWS..SWS', 'SWWSSWWS', 'SSSSSSSS', 'FWWWWWWF', 'FWWSSWWF', 'FSSSSSSF', 'SWWSSWWS', 'SWWSSWWS', 'SSSSSSSS'],
];
// 🦸 eroi nascosti (pezzo 1): ogni eroe sta in UNA cella, dietro un mattone del muro davanti. pos = [{ c, r }] ×4.
// I vecchi castelli avevano le "stanze" 2x2 segnate con 1-4: le trasformo in legno e metto l'eroe in basso a sinistra.
function normalizza(sc, pos) {
  const righe = sc.map((r) => r.split('')), daStanze = [];
  for (let k = 1; k <= 4; k++) { let p = null; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (righe[r][c] === String(k)) { if (!p) p = { r, c }; p.rMax = r; righe[r][c] = 'W'; } if (p) daStanze.push({ c: p.c, r: p.rMax }); }
  const ok = Array.isArray(pos) && pos.length === 4 && pos.every((p) => p && p.c >= 0 && p.c < COLS && p.r >= 0 && p.r < ROWS) && new Set(pos.map((p) => p.r * COLS + p.c)).size === 4;
  const out = righe.map((r) => r.join(''));
  let P = ok ? pos.map((p) => ({ c: p.c, r: p.r })) : daStanze.length === 4 ? daStanze : posCasuali(out);
  for (const p of P) if (!/[SWF]/.test(out[p.r][p.c])) out[p.r] = out[p.r].slice(0, p.c) + 'W' + out[p.r].slice(p.c + 1); // un eroe va sempre coperto
  return { sc: out, pos: P };
}
// dove Muja nasconde i suoi: 4 celle coperte, non in cima, non attaccate tra loro
function posCasuali(sc) {
  const libere = []; for (let r = 2; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (/[SWF]/.test(sc[r][c])) libere.push({ c, r });
  const P = [];
  for (const x of libere.sort(() => Math.random() - 0.5)) { if (P.length === 4) break; if (P.every((p) => Math.abs(p.c - x.c) + Math.abs(p.r - x.r) > 2)) P.push(x); }
  for (const x of libere) { if (P.length === 4) break; if (!P.some((p) => p.c === x.c && p.r === x.r)) P.push(x); }
  return P;
}
// gli eroi: ognuno ha la sua arma
const EROI = {
  portual: { nome: 'El Portual', ico: '💣', arma: 'Barile', desc: 'Lancia un barile del porto: esplosione grossa, lento a ricaricare.', cd: 4.5, colore: '#ff9f43' },
  mula: { nome: 'La Mula', ico: '🪃', arma: 'Fionda', desc: 'Tre sassetti veloci: poco danno ma ricarica in un attimo.', cd: 1.6, colore: '#feca57' },
  barista: { nome: 'El Barista', ico: '☕', arma: 'Caffè bollente', desc: 'Un nero bollente: scotta chi sta vicino e brucia il legno.', cd: 3.2, colore: '#a0522d' },
  gabbian: { nome: 'El Gabbian', ico: '🐦', arma: 'Picchiata', desc: 'Il gabbiano vola dritto dove punti e scoppia sul bersaglio.', cd: 3.8, colore: '#dfe6e9' },
  marinaio: { nome: 'El Marinaio', ico: '⚓', arma: 'Ancora', desc: 'L\'ancora pesante sfonda fino a 4 mattoni di fila.', cd: 5, colore: '#54a0ff' },
  // 🛒 pezzo 4: eroi nuovi da comprare con le monete dei duelli (prezzo)
  pescador: { nome: 'El Pescador', ico: '🎣', arma: 'Rete', desc: 'Butta la rete: gli eroi nemici nascosti lì vicino vengono fuori.', cd: 3, colore: '#2a9d8f', prezzo: 120 },
  nona: { nome: 'La Nona', ico: '🍰', arma: 'Riparazioni', desc: 'Potere: sistema i mattoni rovinati del tuo castello e cura gli eroi.', cd: 12, colore: '#f4a3c4', prezzo: 150 },
  tranvier: { nome: 'El Tranvier', ico: '🚋', arma: 'Tram de Opicina', desc: 'Il tram parte rasoterra e sfonda la base del muro nemico.', cd: 4.5, colore: '#e63946', prezzo: 180 },
  // ⚔️ gli eroi medievali (modelli KayKit), con le loro armi
  cavaliere: { nome: 'El Cavalier', ico: '🛡️', arma: 'Lancia', desc: 'La lancia passa attraverso legno e pietra.', cd: 3, colore: '#9aa7b8', prezzo: 300 },
  barbaro: { nome: 'El Barbaro', ico: '🪓', arma: 'Ascia', desc: 'L\'ascia spacca tutto dove cade: tanto danno, poco spazio.', cd: 3, colore: '#8b5a2b', prezzo: 300 },
  maga: { nome: 'La Maga', ico: '🔮', arma: 'Palla de fogo', desc: 'Fuoco su un\'area grande: brucia il legno e scotta gli eroi.', cd: 3, colore: '#6a4c93', prezzo: 350 },
  ladro: { nome: 'El Ladro', ico: '🗡️', arma: 'Pugnali', desc: 'Cinque pugnali veloci: fanno male agli eroi scoperti.', cd: 2, colore: '#2e7d32', prezzo: 250 },
  vecio: { nome: 'El Vecio dela Bora', ico: '🌬️', arma: 'Raffica di Bora', desc: 'Potere: una raffica spinge i tiri verso Muja e sgretola i merli in cima.', cd: 14, colore: '#c8d6e5' },
};
const SQUADRA_BASE = ['portual', 'mula', 'barista', 'marinaio'];
// prezzi dei sei eroi di partenza (uno si sceglie gratis all'inizio, gli altri si comprano)
Object.assign(EROI.portual, { prezzo: 100 }); Object.assign(EROI.mula, { prezzo: 80 }); Object.assign(EROI.barista, { prezzo: 100 });
Object.assign(EROI.gabbian, { prezzo: 120 }); Object.assign(EROI.marinaio, { prezzo: 120 }); Object.assign(EROI.vecio, { prezzo: 150 });
const PRIMI = ['portual', 'mula', 'barista', 'gabbian', 'marinaio', 'vecio'];
// 🗡️ le seconde armi (stessi prezzi del server, castei_listino)
const ARMI_EXTRA = {
  banane: { eroe: 'portual', nome: 'Cassa de banane', ico: '🍌', desc: 'Tre barili più piccoli, sparpagliati.', prezzo: 150 },
  fionda_oro: { eroe: 'mula', nome: 'Fionda d\'oro', ico: '✨', desc: 'Cinque sassi invece di tre.', prezzo: 120 },
  moka: { eroe: 'barista', nome: 'Moka bollente', ico: '🫖', desc: 'Brucia un\'area più larga, il legno sparisce.', prezzo: 140 },
  arpione: { eroe: 'marinaio', nome: 'Arpione', ico: '🔱', desc: 'Perfora anche il ferro, fino a 7 mattoni.', prezzo: 180 },
  stormo: { eroe: 'gabbian', nome: 'Stormo', ico: '🐦‍⬛', desc: 'Tre gabbiani in picchiata insieme.', prezzo: 180 },
  bora_scura: { eroe: 'vecio', nome: 'Bora scura', ico: '🌪️', desc: 'Raffica più forte: sgretola le 5 file in cima.', prezzo: 200 },
  rete_grande: { eroe: 'pescador', nome: 'Rete grande', ico: '🕸️', desc: 'Scopre gli eroi in un\'area molto più grande.', prezzo: 150 },
  pranzo: { eroe: 'nona', nome: 'Pranzo dela domenica', ico: '🍝', desc: 'Ripara tanti più mattoni e cura di più.', prezzo: 180 },
  tram_doppio: { eroe: 'tranvier', nome: 'Tram doppio', ico: '🚃', desc: 'Due tram affiancati sulla base del muro.', prezzo: 200 },
  lancia_ferro: { eroe: 'cavaliere', nome: 'Lancia de fero', ico: '⚔️', desc: 'Passa anche attraverso il ferro.', prezzo: 220 },
  ascia_doppia: { eroe: 'barbaro', nome: 'Due asce', ico: '🪓', desc: 'Due asce invece di una.', prezzo: 220 },
  meteora: { eroe: 'maga', nome: 'Meteora', ico: '☄️', desc: 'Una palla di fuoco enorme.', prezzo: 250 },
  fumogena: { eroe: 'ladro', nome: 'Fumogena', ico: '💨', desc: 'Scopre tutti gli eroi nascosti in un\'area enorme.', prezzo: 180 },
};

// ─── suoni
let AC = null;
const ac = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch { return null; } };
function rumore(dur, freq, vol, tipo = 'lowpass') {
  const a = ac(); if (!a) return; const t = a.currentTime, n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; f.type = tipo; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(a.destination); s.start(t);
}
function tono(f0, f1, dur, vol, tipo = 'sine') {
  const a = ac(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.type = tipo;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
const suono = {
  tiro: () => { tono(320, 120, 0.15, 0.12, 'triangle'); rumore(0.08, 1200, 0.15); },
  boom: (k = 1) => { rumore(0.45 * k, 420, 0.5 * Math.min(1, k)); tono(110, 40, 0.35, 0.25 * k); },
  tac: () => rumore(0.05, 2500, 0.2, 'bandpass'),
  ahi: () => tono(700, 300, 0.18, 0.1, 'square'),
  bora: () => { rumore(1.6, 700, 0.35, 'bandpass'); },
  vinci: () => [523, 659, 784, 1047].forEach((f, k) => setTimeout(() => tono(f, f, 0.35, 0.12, 'triangle'), k * 140)),
  perdi: () => [392, 330, 262].forEach((f, k) => setTimeout(() => tono(f, f * 0.98, 0.4, 0.1, 'triangle'), k * 200)),
};

// ─── castello
function nuovoCastello(team, schema, pos) {
  const x0 = team === 0 ? 22 : W - 22 - COLS * C, y0 = GROUND - ROWS * C;
  const celle = [], stanze = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const cc = team === 0 ? c : COLS - 1 - c, ch = schema[r][cc];
    celle.push(pieno(ch) ? { t: ch, hp: HP_BLOCCO[ch] } : null);
  }
  for (const p of pos || []) stanze.push({ c: (team === 0 ? p.c : COLS - 1 - p.c) - 0.5, r: p.r - 0.9, cella: true }); // eroe in una cella (vedi normalizza)
  return { team, x0, y0, celle, stanze };
}
const cella = (k, c, r) => (c < 0 || r < 0 || c >= COLS || r >= ROWS ? null : k.celle[r * COLS + c]);
function sostegno(k) { // i mattoni non attaccati a terra (anche passando di lato) cadono
  const ok = new Set(), coda = [];
  for (let c = 0; c < COLS; c++) if (cella(k, c, ROWS - 1)) { ok.add((ROWS - 1) * COLS + c); coda.push([c, ROWS - 1]); }
  while (coda.length) { const [c, r] = coda.pop(); for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = (r + dr) * COLS + c + dc; if (cella(k, c + dc, r + dr) && !ok.has(i)) { ok.add(i); coda.push([c + dc, r + dr]); } } }
  const cadono = [];
  k.celle.forEach((b, i) => { if (b && !ok.has(i)) { cadono.push({ i, b }); k.celle[i] = null; } });
  return cadono;
}
const groundY = (x) => GROUND - 46 * Math.exp(-Math.pow((x - W / 2) / 70, 2));

// ═══════════════════════════════════════════════════════════════════
export function openCastei(opz = {}) {
  const { h } = D;
  const root = h('div', { class: 'cs-root' }); document.body.append(root); document.body.style.overflow = 'hidden';
  let vivo = true, raf = 0, intervallo = 0;
  const chiudi = () => { smettiAttesa?.(); vivo = false; cancelAnimationFrame(raf); clearInterval(intervallo); root.remove(); document.body.style.overflow = ''; };
  let squadra = (() => { try { const s = JSON.parse(localStorage.getItem('cs-squadra')); if (Array.isArray(s) && s.length >= 1 && s.length <= 4 && s.every((x) => EROI[x])) return s; } catch {} return SQUADRA_BASE.slice(); })();
  // 🏰 fino a 3 castelli salvati (cs-castelli); uno è quello attivo (cs-attivo). Il vecchio castello unico diventa il primo.
  let castelliMiei = (() => {
    try { const L = JSON.parse(localStorage.getItem('cs-castelli')); if (Array.isArray(L) && L.length) return L.slice(0, 3).map((c, i) => ({ nome: String(c.nome || `Castello ${i + 1}`).slice(0, 24), ...normalizza(Array.isArray(c.sc) && c.sc.length === ROWS ? c.sc : PRESET, c.pos) })); } catch {}
    let sc = PRESET, p = null; try { const s = JSON.parse(localStorage.getItem('cs-castello')); if (Array.isArray(s) && s.length === ROWS) sc = s; p = JSON.parse(localStorage.getItem('cs-eroi-pos')); } catch {}
    return [{ nome: 'San Giusto', ...normalizza(sc, p) }];
  })();
  // 🪙 portafoglio dal server: monete, eroi che ho (con il livello), cava
  let mio = { monete: 0, eroi: null, armi: [], cava: 0, vinte: 0, perse: 0 }; // eroi null = non ancora caricato
  const ho = (id) => !!mio.eroi?.[id], lv = (id) => mio.eroi?.[id] || 1, hoArma = (w) => (mio.armi || []).includes(w), budget = () => BUDGET + 20 * (mio.cava || 0);
  const caricaMio = async () => { try { const { data } = await D.sb.rpc('castei_mio'); if (data) mio = data; } catch {} return mio; };
  caricaMio().then(() => { sistemaSquadra(); if (vivo && root.querySelector('.cs-menu .cs-logo')) menu(); });
  // la squadra: da 1 a 4 eroi che ho davvero; le armi scelte (cs-armi) solo se le ho
  let armiScelte = (() => { try { return JSON.parse(localStorage.getItem('cs-armi')) || {}; } catch { return {}; } })();
  function sistemaSquadra() { if (!mio.eroi) return; squadra = squadra.filter(ho).slice(0, 4); if (!squadra.length) squadra = Object.keys(mio.eroi).slice(0, 1); for (const [e, w] of Object.entries(armiScelte)) if (!hoArma(w)) delete armiScelte[e]; }
  const armiPer = () => Object.fromEntries(squadra.filter((e) => armiScelte[e]).map((e) => [e, armiScelte[e]]));
  let attivo = Math.min(castelliMiei.length - 1, Math.max(0, +localStorage.getItem('cs-attivo') || 0));
  let { sc: schema, pos } = castelliMiei[attivo];
  const salvaCastelli = () => { try { localStorage.setItem('cs-castelli', JSON.stringify(castelliMiei)); localStorage.setItem('cs-attivo', String(attivo)); } catch {} };
  const usa = (i) => { attivo = i; ({ sc: schema, pos } = castelliMiei[i]); salvaCastelli(); };

  // ── menu
  function menu() {
    cancelAnimationFrame(raf); clearInterval(intervallo);
    if (mio.eroi && !Object.keys(mio.eroi).length) return primoEroe();
    root.replaceChildren(
      h('div', { class: 'cs-top' }, h('button', { class: 'cs-x', onclick: chiudi }, '✕'), h('b', {}, '🏰 Bora sui Castei')),
      h('div', { class: 'cs-menu' },
        h('div', { class: 'cs-logo' }, h('span', {}, '🏰'), h('h1', {}, 'Bora sui Castei'), h('p', {}, 'San Giusto contro Muja: sbriciola il castello nemico mattone per mattone!')),
        h('button', { class: 'cs-big', onclick: () => battaglia() }, '🤖 Allenati contro Muja'),
        h('button', { class: 'cs-big', onclick: sceltaEroi }, `🦸 I tuoi eroi · ${squadra.map((e) => EROI[e].ico).join(' ')}`),
        h('button', { class: 'cs-big solo-rete', onclick: bottega }, `🛒 Bottega · 🪙 ${mio.monete || 0}`),
        h('button', { class: 'cs-big', onclick: iMieiCastelli }, `🧱 I tuoi castelli · ${castelliMiei[attivo].nome}`),
        h('button', { class: 'cs-big oro solo-rete', onclick: duelli }, '⚔️ Duello dal vivo · vinci monete 🪙'),
        h('p', { class: 'cs-nota' }, 'Tocca la carta di un eroe, poi tira indietro col dito sul campo e lascia: come una fionda.')));
  }
  // ── il primo eroe: si parte con uno solo, gratis, scelto tra i sei di partenza
  function primoEroe() {
    root.replaceChildren(h('div', { class: 'cs-top' }, h('button', { class: 'cs-x', onclick: chiudi }, '✕'), h('b', {}, '🦸 Il tuo primo eroe')),
      h('div', { class: 'cs-menu' }, h('p', { class: 'cs-nota', style: 'font-size:1rem' }, 'Scegli il tuo primo eroe: lo nasconderai nel castello. Gli altri li potrai comprare con le monete dei duelli.'),
        h('div', { class: 'cs-eroi' }, ...PRIMI.map((id) => { const e = EROI[id];
          return h('button', { class: 'cs-eroe', onclick: async () => {
            if (!await D.askConfirm(`${e.ico} ${e.nome}?`, `${e.arma}: ${e.desc}`, 'Sì, lui!')) return;
            const { data, error } = await D.sb.rpc('castei_compra', { p_cosa: 'primo:' + id }); if (error) return D.toast(D.errMsg(error));
            mio = data; squadra = [id]; try { localStorage.setItem('cs-squadra', JSON.stringify(squadra)); } catch {} suono.vinci(); D.toast(`${e.nome} è con te! Adesso nascondilo nel castello 🏰`); costruisci(attivo, 'eroi');
          } }, h('span', { class: 'cs-eico', style: `background:${e.colore}` }, ritratto(id)), h('b', {}, `${e.nome} ${e.ico}`), h('small', {}, `${e.arma} · ${e.desc}`)); }))));
  }
  // ── scelta eroi
  function sceltaEroi() {
    let sel = squadra.slice();
    const lista = h('div', { class: 'cs-eroi' });
    const disegna = () => lista.replaceChildren(...Object.entries(EROI).map(([id, e]) => h('button', { class: 'cs-eroe' + (sel.includes(id) ? ' on' : '') + (ho(id) ? '' : ' chiuso'), onclick: () => {
      if (!ho(id)) return D.toast(`${e.nome} si compra in Bottega per ${e.prezzo} 🪙: le monete si vincono nei duelli`);
      if (sel.includes(id)) { if (sel.length === 1) return D.toast('Almeno un eroe ci vuole!'); sel = sel.filter((x) => x !== id); } else if (sel.length < 4) sel.push(id); else return D.toast('Massimo 4 eroi');
      disegna();
    } }, h('span', { class: 'cs-eico', style: `background:${e.colore}` }, ritratto(id)), h('b', {}, `${e.nome} ${e.ico}`, ho(id) ? h('em', { class: 'cs-lv' }, `Lv ${lv(id)}`) : h('em', { class: 'cs-lv no' }, `🔒 ${e.prezzo} 🪙`)), h('small', {}, `${e.arma} · ${e.desc}`),
      // se ha comprato la seconda arma, si sceglie quale portare
      ho(id) && sel.includes(id) && Object.entries(ARMI_EXTRA).some(([w, a]) => a.eroe === id && hoArma(w)) ? h('div', { class: 'cs-scegli-arma' }, ...[[null, EROI[id].arma, '⚫'], ...Object.entries(ARMI_EXTRA).filter(([w, a]) => a.eroe === id && hoArma(w)).map(([w, a]) => [w, a.nome, a.ico])].map(([w, nm, ic]) =>
        h('span', { class: 'cs-arma-opz' + ((armiScelte[id] || null) === w ? ' on' : ''), onclick: (ev) => { ev.stopPropagation(); if (w) armiScelte[id] = w; else delete armiScelte[id]; disegna(); } }, `${ic} ${nm}`))) : '')));
    const ok = h('button', { class: 'cs-big oro', onclick: () => { squadra = sel; try { localStorage.setItem('cs-squadra', JSON.stringify(sel)); localStorage.setItem('cs-armi', JSON.stringify(armiScelte)); } catch {} menu(); } }, '✅ Questa è la mia squadra');
    disegna();
    root.replaceChildren(h('div', { class: 'cs-top' }, h('button', { class: 'cs-x', onclick: menu }, '‹'), h('b', {}, '🦸 La tua squadra (1-4)')), h('div', { class: 'cs-menu' }, lista, ok));
  }
  // ═══ 🛒 Bottega (pezzo 4): eroi nuovi, livelli, cava. Si paga con le monete dei duelli.
  async function bottega() {
    smettiAttesa?.();
    const box = h('div', { class: 'cs-menu' });
    root.replaceChildren(h('div', { class: 'cs-top' }, h('button', { class: 'cs-x', onclick: menu }, '‹'), h('b', {}, '🛒 Bottega del castel')), box);
    const compra = async (cosa, cosaDico) => {
      const { data, error } = await D.sb.rpc('castei_compra', { p_cosa: cosa });
      if (error) return D.toast(D.errMsg(error));
      mio = data; suono.vinci(); D.toast(cosaDico); if (cosa === 'cambio') D.loadGemme?.(); disegna();
    };
    const disegna = () => {
      const riga = (id) => { const e = EROI[id], l = lv(id), prezzoLv = 50 * l;
        return h('div', { class: 'cs-merce' }, h('span', { class: 'cs-eico', style: `background:${e.colore}` }, ritratto(id, 0, 48)),
          h('div', { class: 'cs-merce-info' }, h('b', {}, `${e.nome} ${e.ico}`), h('small', {}, ho(id) ? `Livello ${l}/5 · ${l < 5 ? `+12% di danno e +10 di vita al prossimo` : 'al massimo! 💪'}` : `${e.arma}: ${e.desc}`)),
          !ho(id) ? h('button', { class: 'cs-pic oro', disabled: mio.monete < e.prezzo, onclick: () => compra('eroe:' + id, `${e.nome} è nella tua squadra! 🎉`) }, `${e.prezzo} 🪙`)
            : l < 5 ? h('button', { class: 'cs-pic', disabled: mio.monete < prezzoLv, onclick: () => compra('livello:' + id, `${e.nome} sale al livello ${l + 1}! ⬆️`) }, `⬆️ ${prezzoLv} 🪙`) : h('span', { class: 'cs-max' }, '⭐'));
      };
      const arma = ([w, a]) => h('div', { class: 'cs-merce' }, h('span', { class: 'cs-eico cs-arma-ico', style: `background:${EROI[a.eroe].colore}` }, a.ico),
        h('div', { class: 'cs-merce-info' }, h('b', {}, `${a.nome} · ${EROI[a.eroe].nome}`), h('small', {}, a.desc)),
        h('button', { class: 'cs-pic oro', disabled: mio.monete < a.prezzo, onclick: () => compra('arma:' + w, `${a.nome} comprata! La scegli in "I tuoi eroi" 🗡️`) }, `${a.prezzo} 🪙`));
      const nuovi = Object.keys(EROI).filter((id) => EROI[id].prezzo && !ho(id)), armiNuove = Object.entries(ARMI_EXTRA).filter(([w, a]) => ho(a.eroe) && !hoArma(w));
      const cava = mio.cava || 0, prezzoCava = 60 * (cava + 1);
      const oggi = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date()), cambiOggi = mio.cambio_giorno === oggi ? mio.cambio_oggi || 0 : 0;
      box.replaceChildren(
        h('div', { class: 'cs-soldi' }, h('b', {}, `🪙 ${mio.monete || 0} monete`), h('small', {}, 'Si vincono nei duelli dal vivo ⚔️')),
        h('div', { class: 'cs-lista' }, h('b', {}, '🦸 Eroi'), ...nuovi.map(riga), nuovi.length ? '' : h('small', { class: 'cs-vuoto' }, 'Li hai tutti! 🎉')),
        h('div', { class: 'cs-lista' }, h('b', {}, '🗡️ Armi in più'), ...armiNuove.map(arma), armiNuove.length ? '' : h('small', { class: 'cs-vuoto' }, 'Le armi in più compaiono qui per gli eroi che hai.')),
        h('div', { class: 'cs-lista' }, h('b', {}, '⬆️ Allena i tuoi eroi'), ...Object.keys(EROI).filter(ho).map(riga)),
        h('div', { class: 'cs-lista' }, h('b', {}, '🪨 La cava de piera'),
          h('div', { class: 'cs-merce' }, h('span', { class: 'cs-eico cs-arma-ico', style: 'background:#b9b2a8' }, '⛏️'),
            h('div', { class: 'cs-merce-info' }, h('b', {}, `Cava livello ${cava}/5`), h('small', {}, `Hai ${budget()} masegni per costruire. ${cava < 5 ? 'Ogni livello: +20 masegni.' : 'Al massimo!'}`)),
            cava < 5 ? h('button', { class: 'cs-pic', disabled: mio.monete < prezzoCava, onclick: () => compra('cava', `Cava più grande: ora hai ${budget() + 20} masegni! 🧱`) }, `⬆️ ${prezzoCava} 🪙`) : h('span', { class: 'cs-max' }, '⭐'))),
        h('div', { class: 'cs-lista' }, h('b', {}, '💎 Cambia gemme in monete'),
          h('div', { class: 'cs-merce' }, h('span', { class: 'cs-eico cs-arma-ico', style: 'background:#d9ccff' }, '💎'),
            h('div', { class: 'cs-merce-info' }, h('b', {}, '10 💎 → 50 🪙'), h('small', {}, `Al massimo 5 volte al giorno (oggi: ${cambiOggi}/5). Si può giocare benissimo anche senza!`)),
            h('button', { class: 'cs-pic', disabled: cambiOggi >= 5, onclick: () => compra('cambio', '+50 monete! 🪙') }, 'Cambia'))));
    };
    disegna(); await caricaMio(); if (vivo && box.isConnected) disegna();
  }

  // ═══ ⚔️ duelli dal vivo (pezzo 3): partita casuale, sfida in chat, bacheca. Le monete si vincono solo qui.
  const me = () => D.S.me?.id;
  const mioCastello = () => { const sq = squadra.filter(ho).slice(0, 4); return { sc: schema, pos: pos.slice(0, sq.length), squadra: sq, armi: armiPer(), nome: castelliMiei[attivo].nome }; };
  let attesa = null; // { canale, giro } mentre aspetto uno sfidante
  const smettiAttesa = () => { if (attesa) { clearInterval(attesa.giro); if (attesa.canale) D.sb.removeChannel(attesa.canale); attesa = null; } };
  async function duelli() {
    smettiAttesa();
    const box = h('div', { class: 'cs-menu' }, h('div', { class: 'cs-carica' }, h('b', {}, 'Un attimo…')));
    root.replaceChildren(h('div', { class: 'cs-top' }, h('button', { class: 'cs-x', onclick: menu }, '‹'), h('b', {}, '⚔️ Duello dal vivo')), box);
    const [{ data: soldi }, { data: aperte }, { data: mie }] = await Promise.all([
      D.sb.from('castei_giocatori').select('monete, vinte, perse').eq('user_id', me()).maybeSingle(),
      D.sb.from('castei_duelli').select('id, a, circle_id, casuale, creato').eq('stato', 'aperta').neq('a', me()).order('creato', { ascending: false }).limit(20),
      D.sb.from('castei_duelli').select('id, a, b, tocca, aggiornato').eq('stato', 'in_corso').or(`a.eq.${me()},b.eq.${me()}`).order('aggiornato', { ascending: false }).limit(5),
    ]);
    if (!vivo) return;
    if (soldi) Object.assign(mio, soldi);
    const nome = (id) => D.person(id)?.username || 'qualcuno';
    const fa = (t) => { const m = Math.round((Date.now() - new Date(t)) / 60000); return m < 1 ? 'adesso' : m < 60 ? `${m} min fa` : `${Math.round(m / 60)} h fa`; };
    box.replaceChildren(
      h('div', { class: 'cs-soldi' }, h('b', {}, `🪙 ${soldi?.monete || 0} monete`), h('small', {}, `🏆 ${soldi?.vinte || 0} vinte · 💥 ${soldi?.perse || 0} perse`)),
      h('p', { class: 'cs-nota' }, `Giochi con «${castelliMiei[attivo].nome}». Chi vince prende 40 🪙, chi perde 15 🪙 per aver difeso, +5 🪙 per ogni eroe nemico messo KO.`),
      mie?.length ? h('div', { class: 'cs-lista' }, h('b', {}, '🔥 Le tue partite in corso'), ...mie.map((d) => h('button', { class: 'cs-riga', onclick: () => avvia(d.id) }, h('span', {}, `⚔️ contro ${nome(d.a === me() ? d.b : d.a)}`), h('small', {}, d.tocca === me() ? '🎯 tocca a te!' : `⏳ tocca a lui · ${fa(d.aggiornato)}`)))) : '',
      h('button', { class: 'cs-big oro', onclick: async () => { const { data, error } = await D.sb.rpc('castei_cerca', { p_castello: mioCastello() }); if (error) return D.toast(D.errMsg(error)); dopoApertura(data); } }, '🎲 Partita casuale'),
      h('button', { class: 'cs-big', onclick: sfidaInChat }, '📣 Sfida la tua cerchia in chat'),
      h('button', { class: 'cs-big', onclick: async () => { const { data, error } = await D.sb.rpc('castei_apri', { p_castello: mioCastello() }); if (error) return D.toast(D.errMsg(error)); aspetta(data, 'La tua sfida è in bacheca: chi la vede può accettarla.'); } }, '📌 Metti la sfida in bacheca'),
      h('div', { class: 'cs-lista' }, h('b', {}, '📋 Bacheca delle sfide'),
        ...(aperte?.length ? aperte.map((d) => h('button', { class: 'cs-riga', onclick: () => accetta(d.id) }, h('span', {}, `🏰 ${nome(d.a)} ${d.casuale ? '· cerca una partita' : ''}`), h('small', {}, `${fa(d.creato)} · ⚔️ Accetta`))) : [h('small', { class: 'cs-vuoto' }, 'Nessuna sfida aperta. Mettine una tu!')])));
  }
  // se la partita casuale è già partita vado subito, sennò aspetto
  async function dopoApertura(id) {
    const { data } = await D.sb.from('castei_duelli').select('stato').eq('id', id).maybeSingle();
    if (data?.stato === 'in_corso') return avvia(id);
    aspetta(id, 'Cerco qualcuno da sfidare… appena arriva, si parte!');
  }
  async function sfidaInChat() {
    const cerchie = D.S.circles || [];
    if (!cerchie.length) return D.toast('Prima entra in una cerchia 👥');
    const scegli = async (c) => { D.closeSheet(); const { data, error } = await D.sb.rpc('castei_apri', { p_castello: mioCastello(), p_circle: c.id }); if (error) return D.toast(D.errMsg(error)); aspetta(data, `Ho scritto in «${c.name}»: chi tocca il messaggio ti sfida.`); };
    if (cerchie.length === 1) return scegli(cerchie[0]);
    D.openSheet(h('div', { class: 'stack' }, h('h3', { style: 'margin:0' }, '📣 In quale cerchia?'), ...cerchie.map((c) => h('button', { class: 'btn ghost block', onclick: () => scegli(c) }, c.name))));
  }
  function aspetta(id, testo) {
    smettiAttesa();
    root.replaceChildren(h('div', { class: 'cs-top' }, h('button', { class: 'cs-x', onclick: async () => { await D.sb.rpc('castei_chiudi', { p_id: id }); duelli(); } }, '‹'), h('b', {}, '⏳ In attesa')),
      h('div', { class: 'cs-menu cs-attesa' }, h('div', { class: 'cs-clessidra' }, '🏰'), h('h2', {}, 'Aspetto uno sfidante'), h('p', {}, testo),
        h('p', { class: 'cs-nota' }, 'Puoi anche chiudere: quando qualcuno accetta ti arriva la notifica.'),
        h('button', { class: 'cs-big', onclick: async () => { await D.sb.rpc('castei_chiudi', { p_id: id }); duelli(); } }, '✖️ Ritira la sfida')));
    const guarda = async (riga) => { if (!vivo || !attesa) return; const r = riga || (await D.sb.from('castei_duelli').select('stato').eq('id', id).maybeSingle()).data; if (r?.stato === 'in_corso') { smettiAttesa(); suono.vinci(); avvia(id); } else if (r && r.stato !== 'aperta') { smettiAttesa(); D.toast('La sfida è scaduta'); duelli(); } };
    attesa = { canale: D.sb.channel('castei-attesa-' + id).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'castei_duelli', filter: `id=eq.${id}` }, (p) => guarda(p.new)).subscribe(), giro: setInterval(() => guarda(), 5000) };
  }
  async function accetta(id) {
    const { error } = await D.sb.rpc('castei_entra', { p_id: id, p_castello: mioCastello() });
    if (error) { D.toast(D.errMsg(error)); return duelli(); }
    avvia(id);
  }
  // apro la partita: carico il 3D e passo tutto quello che serve
  async function avvia(id) {
    smettiAttesa(); cancelAnimationFrame(raf); clearInterval(intervallo);
    const c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) { D.toast('Per il duello serve il 3D, e questo telefono non ce l\'ha 😔'); return menu(); }
    root.replaceChildren(h('div', { class: 'cs-carica' }, h('span', {}, '⚔️'), h('b', {}, 'Carico il duello…')));
    const [{ data: riga, error }, M] = await Promise.all([D.sb.from('castei_duelli').select('*').eq('id', id).maybeSingle(), import('./castei3d.js?v=253')]);
    if (!vivo) return;
    if (error || !riga) { D.toast('Partita non trovata'); return duelli(); }
    if (riga.stato === 'finita') { D.toast(riga.vincitore === me() ? 'Questa partita l\'hai vinta tu! 🏆' : 'Questa partita è già finita'); return duelli(); }
    if (riga.stato !== 'in_corso') { D.toast('Questa sfida non c\'è più'); return duelli(); }
    const io = riga.a === me() ? 'a' : 'b', mioC = io === 'a' ? riga.castello_a : riga.castello_b, suo = io === 'a' ? riga.castello_b : riga.castello_a;
    const altro = io === 'a' ? riga.b : riga.a, nm = D.person(altro)?.username || (await D.sb.from('profiles').select('username').eq('id', altro).maybeSingle()).data?.username || 'Sfidante';
    const qA = sqOk(mioC.squadra), qB = sqOk(suo.squadra), A = normalizza(mioC.sc, (mioC.pos || []).concat(posCasuali(mioC.sc)).slice(0, 4)), B = normalizza(suo.sc, (suo.pos || []).concat(posCasuali(suo.sc)).slice(0, 4));
    const sqOk = (q) => (Array.isArray(q) && q.length >= 1 && q.length <= 4 && q.every((x) => EROI[x]) ? q : SQUADRA_BASE.slice(0, 1));
    M.battaglia3d({ root, h, squadra: qA, schema: A.sc, pos: A.pos.slice(0, qA.length), muja: { sc: B.sc, pos: B.pos.slice(0, qB.length) }, D, livelli: [mioC.livelli || {}, suo.livelli || {}], armi: [mioC.armi || {}, suo.armi || {}], duello: { id, sb: D.sb, me: me(), io, nome: nm, squadra: qB, riga }, onFine: (vinto, vivi, extra = {}) => {
      if (vinto === null) return duelli();
      (vinto ? suono.vinci : suono.perdi)();
      root.append(h('div', { class: 'cs-fine' }, h('div', { class: 'cs-fcard' + (vinto ? ' vinto' : '') },
        h('div', { class: 'cs-fico' }, vinto ? '🏆' : '💥'), h('h2', {}, vinto ? 'Hai vinto el duelo!' : `${nm} ga vinto…`),
        h('p', {}, vinto ? `Castel de ${nm} sbriciolà! Eroi ancora in piedi: ${vivi}/${qA.length}` : 'Stavolta te ga fregà. Rinforza el castel e riprova!'),
        extra.monete != null ? h('div', { class: 'cs-premio' }, `+${extra.monete} 🪙`) : '',
        h('button', { class: 'cs-big oro', onclick: duelli }, '⚔️ Un altro duello'), h('button', { class: 'cs-big', onclick: menu }, '🏰 Menu'))));
    } });
  }
  // dal link (chat o notifica): accetto, aspetto o riprendo
  async function apriDuello(id) {
    const { data: r } = await D.sb.from('castei_duelli').select('id, a, b, stato').eq('id', id).maybeSingle();
    if (!vivo) return;
    if (!r) { D.toast('Questa sfida non c\'è più'); return duelli(); }
    if (r.stato === 'aperta' && r.a === me()) return aspetta(id, 'La tua sfida è ancora aperta.');
    if (r.stato === 'aperta') { const ok = await D.askConfirm(`⚔️ Accetti la sfida di ${D.person(r.a)?.username || 'un amico'}?`, `Giochi con il tuo castello «${castelliMiei[attivo].nome}». Duello dal vivo, a turni.`, 'Sì, si gioca!'); return ok ? accetta(id) : duelli(); }
    return avvia(id);
  }

  // ── i castelli salvati: scegli quello con cui giocare, modificalo o fanne uno nuovo
  function anteprima(sc, posE, px = 96) {
    const c = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1), w = px, hh = px * ROWS / COLS;
    c.width = w * dpr; c.height = hh * dpr; c.style.width = w + 'px'; c.style.height = hh + 'px'; c.className = 'cs-ante';
    const x = c.getContext('2d'); x.scale(dpr * w / (COLS * C), dpr * w / (COLS * C));
    for (let r = 0; r < ROWS; r++) for (let cc = 0; cc < COLS; cc++) if (pieno(sc[r][cc])) mattone(x, cc * C, r * C, sc[r][cc], 9, 9);
    return c;
  }
  function iMieiCastelli() {
    const lista = h('div', { class: 'cs-castelli' });
    castelliMiei.forEach((k, i) => lista.append(h('div', { class: 'cs-cast' + (i === attivo ? ' on' : '') },
      anteprima(k.sc, k.pos),
      h('div', { class: 'cs-cast-info' }, h('b', {}, k.nome), h('small', {}, i === attivo ? '✅ Giochi con questo' : `🧱 ${k.sc.join('').split('').reduce((n, ch) => n + (COSTO[ch] || 0), 0)} masegni`),
        h('div', { class: 'cs-row' },
          i === attivo ? '' : h('button', { class: 'cs-pic oro', onclick: () => { usa(i); iMieiCastelli(); } }, '⚔️ Usa'),
          h('button', { class: 'cs-pic', onclick: () => costruisci(i) }, '✏️ Modifica'),
          castelliMiei.length > 1 ? h('button', { class: 'cs-pic', onclick: async () => { if (!await D.askConfirm(`Buttare via «${k.nome}»?`, 'Non si può tornare indietro.', 'Sì, buttalo')) return; castelliMiei.splice(i, 1); if (attivo >= castelliMiei.length || attivo === i) attivo = 0; else if (attivo > i) attivo--; usa(attivo); iMieiCastelli(); } }, '🗑️') : '')))));
    root.replaceChildren(h('div', { class: 'cs-top' }, h('button', { class: 'cs-x', onclick: menu }, '‹'), h('b', {}, '🧱 I tuoi castelli')),
      h('div', { class: 'cs-menu' }, lista,
        castelliMiei.length < 3 ? h('button', { class: 'cs-big oro', onclick: () => { const n = normalizza(PRESET, null); castelliMiei.push({ nome: `Castello ${castelliMiei.length + 1}`, sc: n.sc, pos: n.pos }); salvaCastelli(); costruisci(castelliMiei.length - 1); } }, '➕ Nuovo castello') : h('p', { class: 'cs-nota' }, 'Puoi tenere fino a 3 castelli.'),
        h('p', { class: 'cs-nota' }, 'Con quello che ha la ✅ giochi le battaglie. Muja ne ha 4 diversi e ne sceglie uno a caso!')));
  }
  // ── costruzione: due modi. 🧱 Muri: tocchi un mattone (vuoto → legno → pietra) con un budget.
  //    🦸 Eroi: scegli un eroe e tocchi il mattone dietro cui nasconderlo. Muja non saprà dove sono.
  function costruisci(quale = attivo, modoIniziale = 'muri') {
    const cv = h('canvas', { class: 'cs-cv' }), info = h('div', { class: 'cs-budget' }), barra = h('div', { class: 'cs-modi' }), chips = h('div', { class: 'cs-chips' });
    const K = castelliMiei[quale], S = K.sc.map((r) => r.split('')), P = K.pos.map((p) => ({ ...p }));
    let modo = modoIniziale, scelto = 0, pennello = 'S';
    const nome = h('input', { class: 'cs-nome', value: K.nome, maxlength: 24, 'aria-label': 'Nome del castello' });
    const palette = h('div', { class: 'cs-palette' });
    const MAX = budget();
    const costo = () => S.flat().reduce((n, ch) => n + (COSTO[ch] || 0), 0);
    const eroeIn = (c, r) => P.slice(0, squadra.length).findIndex((p) => p.c === c && p.r === r);
    const aggiorna = () => {
      info.textContent = modo === 'muri' ? `🧱 Masegni: ${MAX - costo()} rimasti · scegli il materiale e tocca o trascina col dito` : `🦸 Scegli un eroe, poi tocca il mattone dove nasconderlo. Muja non lo vedrà!`;
      barra.replaceChildren(
        h('button', { class: 'cs-modo' + (modo === 'muri' ? ' on' : ''), onclick: () => { modo = 'muri'; aggiorna(); disegna(); } }, '🧱 Muri'),
        h('button', { class: 'cs-modo' + (modo === 'eroi' ? ' on' : ''), onclick: () => { modo = 'eroi'; aggiorna(); disegna(); } }, '🦸 Nascondi gli eroi'));
      chips.style.display = modo === 'eroi' ? '' : 'none'; palette.style.display = modo === 'muri' ? '' : 'none';
      palette.replaceChildren(...MATERIALI.map(([ch, ico, nm, cst]) => h('button', { class: 'cs-mat' + (pennello === ch ? ' on' : ''), onclick: () => { pennello = ch; aggiorna(); } }, h('span', {}, ico), h('b', {}, nm), h('small', {}, ch === '.' ? 'togli' : `${cst} 🧱 · ${'❤️'.repeat(Math.ceil(HP_BLOCCO[ch] / 2))}`))));
      chips.replaceChildren(...squadra.map((id, i) => h('button', { class: 'cs-chip' + (i === scelto ? ' on' : ''), onclick: () => { scelto = i; aggiorna(); disegna(); } }, h('span', { class: 'cs-eico', style: `background:${EROI[id].colore}` }, ritratto(id, 0, 40)), h('small', {}, EROI[id].nome))));
    };
    const cambiato = () => S.map((r) => r.join('')).join() !== K.sc.join() || JSON.stringify(P) !== JSON.stringify(K.pos) || nome.value.trim() !== K.nome;
    root.replaceChildren(h('div', { class: 'cs-top' }, h('button', { class: 'cs-x', onclick: async () => { if (!cambiato() || await D.askConfirm('Esci senza salvare?', 'Le modifiche al castello andranno perse.', 'Sì, esco')) iMieiCastelli(); } }, '‹'), nome), barra, info, palette, chips,
      h('div', { class: 'cs-campo' }, cv),
      h('div', { class: 'cs-row' }, h('button', { class: 'cs-big', onclick: () => { const n = normalizza(PRESET, null); for (let r = 0; r < ROWS; r++) S[r] = n.sc[r].split(''); n.pos.forEach((p, i) => { P[i] = p; }); disegna(); aggiorna(); } }, '↺ Originale'),
        h('button', { class: 'cs-big oro', onclick: () => {
          if (S[ROWS - 1].every((ch) => !pieno(ch))) return D.toast('Serve almeno un mattone per terra, sennò il castello vola! 🏰');
          castelliMiei[quale] = { nome: nome.value.trim().slice(0, 24) || `Castello ${quale + 1}`, sc: S.map((r) => r.join('')), pos: P.map((p) => ({ ...p })) };
          usa(quale); D.toast('Castello salvato! I tuoi eroi sono ben nascosti 🤫'); iMieiCastelli();
        } }, '💾 Salva')));
    const ctx = cv.getContext('2d'); let sc = 1, ox = 0, oy = 0;
    function disegna() {
      const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); cv.width = r.width * dpr; cv.height = r.height * dpr;
      sc = Math.min(r.width / (COLS * C + 40), r.height / (ROWS * C + 60)); ox = (r.width - COLS * C * sc) / 2; oy = (r.height - ROWS * C * sc) / 2 + 10;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, r.width, r.height);
      ctx.save(); ctx.translate(ox, oy); ctx.scale(sc, sc);
      ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(0, 0, COLS * C, ROWS * C);
      for (let rr = 0; rr < ROWS; rr++) for (let c = 0; c < COLS; c++) {
        const ch = S[rr][c];
        if (pieno(ch)) mattone(ctx, c * C, rr * C, ch, HP_BLOCCO[ch], HP_BLOCCO[ch]);
        else { ctx.strokeStyle = 'rgba(255,255,255,.15)'; ctx.strokeRect(c * C + 1, rr * C + 1, C - 2, C - 2); }
      }
      // gli eroi dietro i mattoni: si vedono "in trasparenza" solo qui, in costruzione
      P.slice(0, squadra.length).forEach((p, i) => {
        ctx.save(); ctx.globalAlpha = modo === 'eroi' ? 0.95 : 0.55;
        ctx.translate(p.c * C + C / 2, p.r * C + C + 1); ctx.scale(0.8, 0.8); eroe(ctx, 0, -18, squadra[i], 0); ctx.restore();
        if (modo === 'eroi' && i === scelto) { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2.5; ctx.setLineDash([4, 3]); ctx.strokeRect(p.c * C + 1.5, p.r * C + 1.5, C - 3, C - 3); ctx.setLineDash([]); }
      });
      ctx.restore();
    }
    let tocco = false, ultimaCella = '', avvisato = 0;
    const cellaDa = (e) => { const r = cv.getBoundingClientRect(); return [Math.floor((e.clientX - r.left - ox) / sc / C), Math.floor((e.clientY - r.top - oy) / sc / C)]; };
    const avvisa = (t) => { if (Date.now() - avvisato > 1500) { avvisato = Date.now(); D.toast(t); } };
    function dipingi(c, rr) {
      if (c < 0 || rr < 0 || c >= COLS || rr >= ROWS || S[rr][c] === pennello) return;
      if (!pieno(pennello) && eroeIn(c, rr) >= 0) return avvisa('Lì dietro c\'è un eroe nascosto: spostalo prima 🦸');
      const diff = (COSTO[pennello] || 0) - (COSTO[S[rr][c]] || 0);
      if (diff > 0 && costo() + diff > MAX) return avvisa('Hai finito i masegni: togline da un\'altra parte 🧱');
      S[rr][c] = pennello; suono.tac(); navigator.vibrate?.(5); disegna(); aggiorna();
    }
    cv.addEventListener('pointerdown', (e) => {
      const [c, rr] = cellaDa(e);
      if (c < 0 || rr < 0 || c >= COLS || rr >= ROWS) return;
      if (modo === 'eroi') {
        const gia = eroeIn(c, rr);
        if (gia >= 0) { scelto = gia; aggiorna(); disegna(); return; }
        if (!pieno(S[rr][c])) { D.toast('Nascondilo dietro un mattone, sennò lo vedono subito! 🧱'); return; }
        P[scelto] = { c, r: rr }; suono.tac(); navigator.vibrate?.(8);
        scelto = (scelto + 1) % squadra.length; aggiorna(); disegna(); return;
      }
      tocco = true; ultimaCella = `${c},${rr}`; try { cv.setPointerCapture(e.pointerId); } catch {} dipingi(c, rr);
    });
    cv.addEventListener('pointermove', (e) => { if (!tocco) return; const [c, rr] = cellaDa(e), k = `${c},${rr}`; if (k !== ultimaCella) { ultimaCella = k; dipingi(c, rr); } });
    cv.addEventListener('pointerup', () => { tocco = false; }); cv.addEventListener('pointercancel', () => { tocco = false; });
    cv.style.touchAction = 'none';
    requestAnimationFrame(() => { disegna(); aggiorna(); });
  }

  // ═══ la battaglia
  // ⚔️ la battaglia è in 3D (caricata solo quando serve); se il telefono non ha il 3D resta quella piatta
  async function battaglia() {
    cancelAnimationFrame(raf); clearInterval(intervallo);
    const c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) return battaglia2d();
    root.replaceChildren(h('div', { class: 'cs-carica' }, h('span', {}, '🏰'), h('b', {}, 'Carico la battaglia…')));
    let M; try { M = await import('./castei3d.js?v=253'); } catch (e) { console.error(e); return battaglia2d(); }
    if (!vivo) return;
    const nE = squadra.length, sqMuja = PRIMI.slice().sort(() => Math.random() - 0.5).slice(0, nE);
    const muja = normalizza(MUJA_CASTELLI[Math.floor(Math.random() * MUJA_CASTELLI.length)], null); muja.pos = posCasuali(muja.sc).slice(0, nE);
    M.battaglia3d({ root, h, squadra, schema, pos: pos.slice(0, nE), muja, squadraMuja: sqMuja, armi: [armiPer(), {}], D, livelli: [mio.eroi || {}, {}], onFine: (vinto, vivi) => {
      if (vinto === null) return menu();
      (vinto ? suono.vinci : suono.perdi)();
      root.append(h('div', { class: 'cs-fine' }, h('div', { class: 'cs-fcard' + (vinto ? ' vinto' : '') },
        h('div', { class: 'cs-fico' }, vinto ? '🏆' : '💥'), h('h2', {}, vinto ? 'San Giusto vince!' : 'Muja ga vinto…'),
        h('p', {}, vinto ? `Castel de Muja sbriciolà! Eroi ancora in piedi: ${vivi}/${squadra.length}` : 'Stavolta i mujesani ve ga fregà. Rinforza el castel e riprova!'),
        h('button', { class: 'cs-big oro', onclick: battaglia }, '🔄 Rivincita'), h('button', { class: 'cs-big', onclick: menu }, '🏰 Menu'))));
    } });
  }
  function battaglia2d() {
    cancelAnimationFrame(raf); clearInterval(intervallo);
    const cv = h('canvas', { class: 'cs-cv' });
    const barre = h('div', { class: 'cs-barre' }), carte = h('div', { class: 'cs-carte' });
    root.replaceChildren(h('div', { class: 'cs-top' }, h('button', { class: 'cs-x', onclick: async () => { if (finita || await D.askConfirm('🏳️ Vuoi lasciare la battaglia?', 'Muja vincerà a tavolino.', 'Sì, esco')) menu(); } }, '✕'), barre), h('div', { class: 'cs-campo' }, cv), carte);
    const ctx = cv.getContext('2d');
    const muja = normalizza(MUJA_CASTELLI[Math.floor(Math.random() * MUJA_CASTELLI.length)], null);
    const castelli = [nuovoCastello(0, schema, pos), nuovoCastello(1, muja.sc, posCasuali(muja.sc))];
    const botSquadra = Object.keys(EROI).sort(() => Math.random() - 0.5).slice(0, 4);
    const eroi = [];
    castelli.forEach((k) => k.stanze.forEach((st, i) => {
      const id = k.team === 0 ? squadra[i] : botSquadra[i];
      eroi.push({ team: k.team, id, x: k.x0 + (st.c + 1) * C, y: k.y0 + (st.r + 1) * C, hp: 100, cd: 1 + i * 0.6, sq: 1, ko: false, vy: 0, rot: 0, colpito: 0 });
    }));
    let colpi = [], parti = [], fuochi = [], numeri = [], detriti = [], vento = 0, ventoT = 0, bora = 0, boraDir = 0, scossa = 0, tempo = 0, finita = false, scelto = null, mira = null, botT = 3.5;
    const miei = () => eroi.filter((e) => e.team === 0);

    // carte degli eroi
    const carta = new Map();
    miei().forEach((e) => {
      const b = h('button', { class: 'cs-carta', onclick: () => { if (e.ko) return; if (e.id === 'vecio') return spara(e, 0, 0); scelto = e; aggiornaCarte(); } },
        h('span', { class: 'cs-eico', style: `background:${EROI[e.id].colore}` }, ritratto(e.id, 0, 46)), h('small', {}, `${EROI[e.id].ico} ${EROI[e.id].arma}`), h('i', { class: 'cs-cd' }));
      carta.set(e, b); carte.append(b);
    });
    function aggiornaCarte() {
      for (const [e, b] of carta) {
        const p = e.ko ? 1 : Math.max(0, e.cd / EROI[e.id].cd);
        b.style.setProperty('--p', String(p)); b.classList.toggle('on', scelto === e); b.classList.toggle('pronto', !e.ko && e.cd <= 0); b.classList.toggle('ko', e.ko);
      }
      const vita = (t) => eroi.filter((e) => e.team === t).reduce((n, e) => n + Math.max(0, e.hp), 0) / 4;
      barre.replaceChildren(h('div', { class: 'cs-vita' }, h('small', {}, '🏰 San Giusto'), h('i', { style: `--v:${vita(0)}%` })),
        h('div', { class: 'cs-vento' }, vento + bora * boraDir > 0.2 ? '🌬️ →' : vento + bora * boraDir < -0.2 ? '← 🌬️' : '🍃', h('small', {}, `${Math.max(0, Math.ceil(150 - tempo))}s`)),
        h('div', { class: 'cs-vita r' }, h('small', {}, 'Muja 🏰'), h('i', { style: `--v:${vita(1)}%` })));
    }
    if (!scelto) scelto = miei().find((e) => e.id !== 'vecio') || null;

    // ── tiro
    function spara(e, vx, vy) {
      if (finita || e.ko || e.cd > 0) return;
      const tipo = e.id; e.cd = EROI[tipo].cd * (e.team === 1 ? 1.25 : 1); e.sq = 0.7; suono.tiro();
      if (tipo === 'vecio') { bora = 4; boraDir = e.team === 0 ? 1 : -1; suono.bora(); sgretolaMerli(castelli[1 - e.team]); return; }
      const base = { team: e.team, x: e.x, y: e.y - 6, vx, vy, tipo, t: 0, buca: 0, rot: 0 };
      if (tipo === 'mula') [-0.07, 0, 0.07].forEach((a) => { const c = Math.cos(a), s = Math.sin(a); colpi.push({ ...base, vx: vx * c - vy * s, vy: vx * s + vy * c }); });
      else if (tipo === 'gabbian') { const l = Math.hypot(vx, vy) || 1; colpi.push({ ...base, vx: (vx / l) * 380, vy: (vy / l) * 380 }); }
      else colpi.push(base);
      if (e.team === 0) { seguo = colpi[colpi.length - (tipo === 'mula' ? 2 : 1)]; sbircia = 0; }
    }
    function sgretolaMerli(k) {
      for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) { const b = cella(k, c, r); if (b) { danno(k, c, r, 1); break; } }
      for (let i = 0; i < 40; i++) parti.push({ x: k.x0 + Math.random() * COLS * C, y: k.y0 + Math.random() * 60, vx: 260 * (k.team === 1 ? 1 : -1) * (0.5 + Math.random()), vy: -30 + Math.random() * 60, r: 2 + Math.random() * 3, col: 'rgba(255,255,255,.8)', t: 0.8, max: 0.8, linea: true });
      dopoDanno(k);
    }
    function danno(k, c, r, d) {
      const i = r * COLS + c, b = k.celle[i]; if (!b) return;
      b.hp -= d; if (b.hp <= 0) { k.celle[i] = null; for (let j = 0; j < 4; j++) parti.push(pezzo(k.x0 + c * C + C / 2, k.y0 + r * C + C / 2, b.t)); }
    }
    function dopoDanno(k) {
      for (const { i, b } of sostegno(k)) detriti.push({ team: k.team, x: k.x0 + (i % COLS) * C, y: k.y0 + Math.floor(i / COLS) * C, vy: 0, vx: (Math.random() - 0.5) * 40, rot: 0, vr: (Math.random() - 0.5) * 4, t: b.t, hp: b.hp });
    }
    const pezzo = (x, y, t) => ({ x, y, vx: (Math.random() - 0.5) * 260, vy: -80 - Math.random() * 220, r: 3 + Math.random() * 4, col: t === 'W' ? '#e0954a' : t === 'F' ? '#8d99aa' : '#cfc3ad', t: 1.2, max: 1.2, g: 1 });
    function esplodi(x, y, R, dB, dE, team, colpo) {
      const k = castelli[1 - team];
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        if (!cella(k, c, r)) continue; const cx = k.x0 + c * C + C / 2, cy = k.y0 + r * C + C / 2, d = Math.hypot(cx - x, cy - y);
        if (d < R + C / 2) danno(k, c, r, Math.max(1, Math.round(dB * (1 - d / (R + C)))));
      }
      for (const e of eroi) if (e.team !== team && !e.ko) { const d = Math.hypot(e.x - x, e.y - y); if (d < R + 15) ferisci(e, dE * (1 - (d / (R + 15)) * 0.6)); }
      dopoDanno(k);
      // effetti
      scossa = Math.min(14, scossa + R / 6); suono.boom(R / 55);
      parti.push({ x, y, r: R, flash: true, t: 0.22, max: 0.22 });
      const n = Math.round(R / 3);
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = 80 + Math.random() * 260; parti.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: 3 + Math.random() * 6, col: ['#ffd23f', '#ff9f1c', '#ff5d3a', '#fff3b0'][i % 4], t: 0.5 + Math.random() * 0.4, max: 0.9, g: 0.4 }); }
      for (let i = 0; i < n / 2; i++) parti.push({ x: x + (Math.random() - 0.5) * R, y: y + (Math.random() - 0.5) * R, vx: (Math.random() - 0.5) * 30, vy: -30 - Math.random() * 30, r: 8 + Math.random() * 10, col: 'rgba(90,80,100,.55)', t: 1.1, max: 1.1, fumo: true });
      if (colpo?.tipo === 'barista') fuochi.push({ x, y: Math.min(y, groundY(x)), t: 2.6, team });
    }
    function ferisci(e, d) {
      d = Math.round(d); if (d <= 0) return; e.hp -= d; e.colpito = 0.3; suono.ahi(); numeri.push({ x: e.x, y: e.y - 18, txt: `-${d}`, t: 0.9 });
      if (e.hp <= 0 && !e.ko) { e.ko = true; e.vy = -260; scossa += 6; for (let i = 0; i < 10; i++) parti.push({ x: e.x, y: e.y, vx: (Math.random() - 0.5) * 220, vy: -150 - Math.random() * 150, r: 4, col: '#fff27a', t: 1, max: 1, g: 1, stella: true }); }
    }
    // ── fisica
    function passo(dt) {
      tempo += dt;
      ventoT -= dt; if (ventoT <= 0) { ventoT = 8 + Math.random() * 6; vento = Math.round((Math.random() * 2 - 1) * 2) / 2; }
      if (bora > 0) bora -= dt;
      const ax = (vento + (bora > 0 ? boraDir * 3.2 : 0)) * 70;
      for (const e of eroi) { if (e.cd > 0) e.cd -= dt; e.sq += (1 - e.sq) * Math.min(1, dt * 10); if (e.colpito > 0) e.colpito -= dt; if (e.ko) { e.vy += G * dt; e.y += e.vy * dt; e.rot += dt * 6; } }
      for (const p of colpi) {
        const sub = 4, h2 = dt / sub;
        for (let s = 0; s < sub && !p.morto; s++) {
          if (p.tipo !== 'gabbian') { p.vy += G * h2; p.vx += ax * h2; } else p.vy += Math.sin(p.t * 12) * 30 * h2;
          p.x += p.vx * h2; p.y += p.vy * h2; p.t += h2; p.rot += h2 * 10;
          if (p.x < -60 || p.x > W + 60 || p.y > H + 40 || p.t > 6) { p.morto = true; break; }
          if (p.y >= groundY(p.x)) { impatto(p, true); break; }
          const k = castelli[1 - p.team], c = Math.floor((p.x - k.x0) / C), r = Math.floor((p.y - k.y0) / C);
          if (cella(k, c, r)) {
            if (p.tipo === 'ancora' || p.tipo === 'marinaio') { danno(k, c, r, 3); suono.tac(); scossa += 2; p.vx *= 0.78; p.vy *= 0.78; p.buca++; dopoDanno(k); if (p.buca >= 4) { p.morto = true; parti.push({ x: p.x, y: p.y, r: 18, flash: true, t: 0.15, max: 0.15 }); } }
            else impatto(p);
            break;
          }
          for (const e of eroi) if (e.team !== p.team && !e.ko && Math.hypot(e.x - p.x, e.y - p.y) < 16) { impatto(p, false, e); break; }
        }
      }
      if (seguo && seguo.morto) { seguo = null; tienimi = 0.6; boomX = cam.x; }
      colpi = colpi.filter((p) => !p.morto);
      for (const f of fuochi) { f.t -= dt; for (const e of eroi) if (e.team !== f.team && !e.ko && Math.hypot(e.x - f.x, e.y - f.y) < 40) { e.hp -= 12 * dt; e.colpito = 0.1; if (e.hp <= 0) ferisci(e, 1); }
        if (Math.random() < dt * 14) parti.push({ x: f.x + (Math.random() - 0.5) * 50, y: f.y - Math.random() * 10, vx: 0, vy: -60 - Math.random() * 40, r: 4 + Math.random() * 5, col: Math.random() < 0.5 ? '#ff9f1c' : '#ffd23f', t: 0.5, max: 0.5 }); }
      fuochi = fuochi.filter((f) => f.t > 0);
      for (const p of parti) { p.t -= dt; if (p.vx !== undefined) { p.x += p.vx * dt; p.y += p.vy * dt; if (p.g) p.vy += G * p.g * dt; if (p.fumo) p.r += dt * 8; } }
      parti = parti.filter((p) => p.t > 0);
      for (const d of detriti) { d.vy += G * dt; d.y += d.vy * dt; d.x += d.vx * dt; d.rot += d.vr * dt; if (d.y + C > groundY(d.x + C / 2)) { d.morto = true; suono.tac(); for (let j = 0; j < 3; j++) parti.push(pezzo(d.x + C / 2, d.y + C / 2, d.t)); } }
      detriti = detriti.filter((d) => !d.morto);
      for (const n of numeri) { n.t -= dt; n.y -= 30 * dt; } numeri = numeri.filter((n) => n.t > 0);
      scossa *= Math.pow(0.02, dt);
      bot(dt); camera(dt);
      // fine
      if (!finita) {
        const vivi = (t) => eroi.filter((e) => e.team === t && !e.ko).length;
        if (!vivi(0) || !vivi(1) || tempo >= 150) {
          const v = vivi(1) === 0 ? 0 : vivi(0) === 0 ? 1 : (eroi.filter((e) => e.team === 0).reduce((n, e) => n + Math.max(0, e.hp), 0) >= eroi.filter((e) => e.team === 1).reduce((n, e) => n + Math.max(0, e.hp), 0) ? 0 : 1);
          finita = true; setTimeout(() => fine(v === 0), 1400);
        }
      }
    }
    function impatto(p, terra, e) {
      p.morto = true; if (p === seguo) { seguo = null; tienimi = 0.9; boomX = p.x; }
      const T = { portual: [55, 3, 40], mula: [16, 1, 14], barista: [30, 1, 18], gabbian: [40, 2, 28], marinaio: [22, 2, 45] }[p.tipo] || [20, 1, 10];
      esplodi(p.x, terra ? groundY(p.x) - 2 : p.y, T[0], T[1], T[2], p.team, p);
      if (e && p.tipo === 'marinaio') ferisci(e, 15);
    }
    // ── il bot (Muja)
    function bot(dt) {
      if (finita) return; botT -= dt; if (botT > 0) return; botT = 1 + Math.random() * 1.3;
      const pronti = eroi.filter((e) => e.team === 1 && !e.ko && e.cd <= 0); if (!pronti.length) return;
      const e = pronti[Math.floor(Math.random() * pronti.length)];
      if (e.id === 'vecio') return spara(e, 0, 0);
      const bers = eroi.filter((x) => x.team === 0 && !x.ko); if (!bers.length) return;
      const t = bers[Math.floor(Math.random() * bers.length)], dx = t.x - e.x, su = e.y - t.y;
      if (e.id === 'gabbian') { const l = Math.hypot(dx, -su); return spara(e, dx / l * 380 * (1 + (Math.random() - 0.5) * 0.12), (-su / l) * 380 + (Math.random() - 0.5) * 60); }
      for (let th = 0.75; th < 1.35; th += 0.05) {
        const den = 2 * Math.cos(th) ** 2 * (Math.abs(dx) * Math.tan(th) - su); if (den <= 0) continue;
        let v = Math.sqrt((G * dx * dx) / den); if (v > VMAX) continue;
        v *= 1 + (Math.random() - 0.5) * 0.24; // sbaglia un po': è Muja, non un cecchino
        return spara(e, Math.sign(dx) * v * Math.cos(th), -v * Math.sin(th));
      }
    }
    // ── disegno
    // 🎥 telecamera vicina: sta sul tuo castello, segue il tuo tiro fino a Muja e torna
    let cw = 0, ch = 0, z = 1, cam = { x: 0 }, seguo = null, tienimi = 0, boomX = 0, sbircia = 0;
    const casaX = () => castelli[0].x0 + COLS * C / 2 + 70, nemicoX = () => castelli[1].x0 + COLS * C / 2 - 70;
    const MINI = { w: 116, h: 0, x: 0, y: 8 };
    function misura() { const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); cw = r.width; ch = r.height; cv.width = cw * dpr; cv.height = ch * dpr; z = Math.max(cw / 340, Math.min(cw / 300, ch * 0.8 / 300)); if (!cam.x) cam.x = casaX(); MINI.h = MINI.w * 0.42; MINI.x = cw - MINI.w - 8; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function camera(dt) {
      let tx;
      if (seguo && !seguo.morto) tx = seguo.x; else if (tienimi > 0) { tienimi -= dt; tx = boomX; } else if (sbircia > 0) { sbircia -= dt; tx = nemicoX(); } else tx = casaX();
      const mezzo = cw / (2 * z); tx = Math.max(mezzo - 30, Math.min(W - mezzo + 30, tx));
      cam.x += (tx - cam.x) * Math.min(1, dt * (seguo ? 6 : 3.2));
    }
    function disegna() {
      ctx.clearRect(0, 0, cw, ch);
      ctx.save(); ctx.translate(cw / 2 + (Math.random() - 0.5) * scossa, ch * 0.88 + (Math.random() - 0.5) * scossa); ctx.scale(z, z); ctx.translate(-cam.x, -GROUND);
      sfondo(ctx, tempo, vento + (bora > 0 ? boraDir * 3 : 0));
      for (const k of castelli) disegnaCastello(ctx, k);
      for (const d of detriti) { ctx.save(); ctx.translate(d.x + C / 2, d.y + C / 2); ctx.rotate(d.rot); mattone(ctx, -C / 2, -C / 2, d.t, 1, HP_BLOCCO[d.t], d.team); ctx.restore(); }
      for (const f of fuochi) { ctx.fillStyle = 'rgba(255,120,30,.25)'; ctx.beginPath(); ctx.ellipse(f.x, f.y, 42, 10, 0, 0, Math.PI * 2); ctx.fill(); }
      for (const e of eroi) eroe(ctx, e.x, e.y, e.id, e.team, e.sq, e.rot, e.hp / 100, e.colpito > 0, e.ko);
      // mira
      if (mira && scelto && !scelto.ko) {
        const v = velocita(); ctx.save(); let x = scelto.x, y = scelto.y - 6, vx = v.vx, vy = v.vy; const ax = (vento + (bora > 0 ? boraDir * 3.2 : 0)) * 70;
        for (let i = 0; i < 26; i++) {
          if (scelto.id === 'gabbian') { const l = Math.hypot(vx, vy) || 1; x += vx / l * 14; y += vy / l * 14; } else { for (let s = 0; s < 3; s++) { vy += G * 0.012; vx += ax * 0.012; x += vx * 0.012; y += vy * 0.012; } }
          ctx.globalAlpha = 1 - i / 28; ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          if (y > groundY(x)) break;
        }
        ctx.restore();
      }
      for (const p of colpi) proiettile(ctx, p);
      for (const p of parti) particella(ctx, p);
      ctx.font = `900 13px system-ui, sans-serif`; ctx.textAlign = 'center';
      for (const n of numeri) { ctx.globalAlpha = Math.min(1, n.t * 2); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText(n.txt, n.x, n.y); ctx.fillStyle = '#fff27a'; ctx.fillText(n.txt, n.x, n.y); }
      ctx.globalAlpha = 1;
      if (bora > 0) { ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; for (let i = 0; i < 14; i++) { const yy = 60 + ((i * 37 + tempo * 80) % 380), xx = ((tempo * 900 * boraDir + i * 173) % (W + 200) + W + 200) % (W + 200) - 100; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx - 60 * boraDir, yy + 3); ctx.stroke(); } }
      ctx.restore();
      mappa();
      return;
      ctx.restore();
    }
    function mappa() { // tutti e due i castelli in piccolo; toccala per sbirciare Muja
      const m = MINI.w / W, X = MINI.x, Y = MINI.y, Hm = MINI.h, base = Y + Hm - 6;
      ctx.save(); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; tondo(ctx, X, Y, MINI.w, Hm, 10); ctx.fill(); ctx.stroke(); ctx.clip();
      ctx.fillStyle = '#8fd3ff'; ctx.fillRect(X, Y, MINI.w, Hm - 6); ctx.fillStyle = '#4fbf4f'; ctx.fillRect(X, base, MINI.w, 6);
      for (const k of castelli) for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (cella(k, c, r)) { ctx.fillStyle = k.team === 0 ? '#efe5d2' : '#ffd98a'; ctx.fillRect(X + (k.x0 + c * C) * m, base - (GROUND - k.y0 - r * C) * m * 1.1, C * m + 0.4, C * m * 1.1 + 0.4); }
      for (const e of eroi) if (!e.ko) { ctx.fillStyle = e.team === 0 ? '#e63946' : '#e0a100'; ctx.beginPath(); ctx.arc(X + e.x * m, base - (GROUND - e.y) * m * 1.1, 2.4, 0, Math.PI * 2); ctx.fill(); }
      for (const p of colpi) { ctx.fillStyle = INK; ctx.fillRect(X + p.x * m - 1, base - (GROUND - p.y) * m * 1.1 - 1, 2, 2); }
      const mezzo = cw / (2 * z); ctx.strokeStyle = '#ff5d3a'; ctx.lineWidth = 2; ctx.strokeRect(X + (cam.x - mezzo) * m, Y + 2, mezzo * 2 * m, Hm - 4);
      ctx.restore();
      ctx.fillStyle = '#fff'; ctx.font = '800 10px system-ui'; ctx.textAlign = 'right'; ctx.fillText(sbircia > 0 ? '👀 stai guardando Muja' : '👀 tocca per vedere Muja', X + MINI.w, Y + Hm + 13);
    }
    const velocita = () => { const dx = mira.x0 - mira.x, dy = mira.y0 - mira.y, l = Math.hypot(dx, dy) || 1, p = Math.min(1, l / (Math.min(cw, ch) * 0.42)); return { vx: (dx / l) * VMAX * (0.25 + 0.75 * p), vy: (dy / l) * VMAX * (0.25 + 0.75 * p), p }; };
    // ── input: si tira indietro come una fionda
    cv.addEventListener('pointerdown', (e) => {
      if (finita) return;
      const rr = cv.getBoundingClientRect(), px = e.clientX - rr.left, py = e.clientY - rr.top;
      if (px > MINI.x - 6 && py < MINI.y + MINI.h + 18) { sbircia = sbircia > 0 ? 0 : 3; return; }
      if (!scelto || scelto.ko || scelto.cd > 0) { const pr = miei().find((x) => !x.ko && x.cd <= 0 && x.id !== 'vecio'); if (pr) scelto = pr; else return; }
      cv.setPointerCapture(e.pointerId); mira = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; ac();
    });
    cv.addEventListener('pointermove', (e) => { if (mira) { mira.x = e.clientX; mira.y = e.clientY; } });
    const lascia = () => { if (!mira) return; const v = velocita(); if (v.p > 0.08 && scelto) { spara(scelto, v.vx, v.vy); const pr = miei().find((x) => !x.ko && x.cd <= 0 && x.id !== 'vecio' && x !== scelto); if (pr) scelto = pr; } mira = null; };
    cv.addEventListener('pointerup', lascia); cv.addEventListener('pointercancel', () => { mira = null; });
    // ── fine partita
    function fine(vinto) {
      if (!vivo) return; (vinto ? suono.vinci : suono.perdi)();
      const vivi = eroi.filter((e) => e.team === 0 && !e.ko).length;
      root.append(h('div', { class: 'cs-fine' }, h('div', { class: 'cs-fcard' + (vinto ? ' vinto' : '') },
        h('div', { class: 'cs-fico' }, vinto ? '🏆' : '💥'), h('h2', {}, vinto ? 'San Giusto vince!' : 'Muja ga vinto…'),
        h('p', {}, vinto ? `Castel de Muja sbriciolà! Eroi ancora in piedi: ${vivi}/4` : 'Stavolta i mujesani ve ga fregà. Rinforza el castel e riprova!'),
        h('button', { class: 'cs-big oro', onclick: battaglia }, '🔄 Rivincita'), h('button', { class: 'cs-big', onclick: menu }, '🏰 Menu'))));
    }
    // ── giro
    let ultimo = performance.now();
    const giro = (t) => { if (!vivo || !cv.isConnected) return; const dt = Math.min(0.033, (t - ultimo) / 1000); ultimo = t; passo(dt); disegna(); raf = requestAnimationFrame(giro); };
    requestAnimationFrame(() => { misura(); aggiornaCarte(); raf = requestAnimationFrame(giro); });
    addEventListener('resize', () => cv.isConnected && misura());
    clearInterval(intervallo); intervallo = setInterval(() => vivo && cv.isConnected && aggiornaCarte(), 120);
  }

  if (opz?.duello) apriDuello(opz.duello); else menu();
}

// ═══ disegni "gommosi"
function tondo(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
const PIETRA = [['#f7f0e2', '#cdbb98', '#e2d5bb'], ['#ffe8b0', '#d9a95b', '#f0cf8a']]; // San Giusto bianco, Muja arenaria
function mattone(ctx, x, y, t, hp, max, team = 0) {
  const g = ctx.createLinearGradient(x, y, x, y + C), P = PIETRA[team];
  if (t === 'W') { g.addColorStop(0, '#ffc27a'); g.addColorStop(1, '#c9692a'); } else if (t === 'F') { g.addColorStop(0, '#d5dde8'); g.addColorStop(1, '#7d8a9c'); } else { g.addColorStop(0, P[0]); g.addColorStop(1, P[1]); }
  tondo(ctx, x + 0.8, y + 0.8, C - 1.6, C - 1.6, 4.5); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = INK; ctx.stroke();
  if (t === 'W') { // assi con i chiodi
    ctx.strokeStyle = 'rgba(110,50,15,.45)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x + 3, y + 7.5); ctx.lineTo(x + C - 3, y + 7.5); ctx.moveTo(x + 3, y + 13.5); ctx.lineTo(x + C - 3, y + 13.5); ctx.stroke();
    ctx.fillStyle = 'rgba(60,30,10,.7)'; for (const [cx, cy] of [[5, 4.5], [C - 5, 4.5], [5, C - 4.5], [C - 5, C - 4.5]]) { ctx.beginPath(); ctx.arc(x + cx, y + cy, 1, 0, 7); ctx.fill(); }
  } else if (t === 'F') { // piastra di ferro con i bulloni
    ctx.strokeStyle = 'rgba(42,26,58,.3)'; ctx.lineWidth = 1.2; ctx.strokeRect(x + 4, y + 4, C - 8, C - 8);
    ctx.fillStyle = '#4a5568'; for (const [cx, cy] of [[4.5, 4.5], [C - 4.5, 4.5], [4.5, C - 4.5], [C - 4.5, C - 4.5]]) { ctx.beginPath(); ctx.arc(x + cx, y + cy, 1.6, 0, 7); ctx.fill(); }
  } else { // due mattoncini con la calce
    ctx.strokeStyle = 'rgba(42,26,58,.22)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x + 2.5, y + C / 2); ctx.lineTo(x + C - 2.5, y + C / 2); ctx.moveTo(x + C * 0.62, y + 2.5); ctx.lineTo(x + C * 0.62, y + C / 2); ctx.moveTo(x + C * 0.35, y + C / 2); ctx.lineTo(x + C * 0.35, y + C - 2.5); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,.5)'; tondo(ctx, x + 3.5, y + 2.6, C - 9, 2.6, 1.5); ctx.fill();
  if (hp < max) { ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + 4, y + 5); ctx.lineTo(x + 9, y + 10); ctx.lineTo(x + 7, y + 16); if (hp < max - 1) { ctx.moveTo(x + 16, y + 3); ctx.lineTo(x + 12, y + 9); ctx.lineTo(x + 15, y + 13); } ctx.stroke(); }
}
function disegnaCastello(ctx, k) {
  const tetto = k.team === 0 ? ['#ff6b6b', '#c0392b'] : ['#7bd389', '#2e8b57'];
  // stanze: finestroni ad arco in ombra, dove stanno gli eroi
  for (const st of k.stanze) {
    if (st.cella) continue; // eroi nascosti: niente finestroni
    if (!cella(k, st.c - 1, st.r + 1) && !cella(k, st.c + 2, st.r + 1)) continue; // muri spariti: niente finestrone sospeso
    const x = k.x0 + st.c * C + 1, y = k.y0 + st.r * C + 1, w = 2 * C - 2, hh = 2 * C - 2;
    ctx.beginPath(); ctx.moveTo(x, y + hh); ctx.lineTo(x, y + w / 2); ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w, y + hh); ctx.closePath();
    const g = ctx.createLinearGradient(0, y, 0, y + hh); g.addColorStop(0, '#2a1d45'); g.addColorStop(1, '#4b3a6b'); ctx.fillStyle = g; ctx.fill();
  }
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const b = cella(k, c, r); if (b) mattone(ctx, k.x0 + c * C, k.y0 + r * C, b.t, b.hp, HP_BLOCCO[b.t], k.team); }
  // tetti a punta sulle torri (cadono se crolla il mattone sotto)
  for (const c of [0, COLS - 1]) {
    let r = 0; while (r < ROWS && !cella(k, c, r)) r++; if (r >= ROWS || r > 2) continue;
    const x = k.x0 + c * C + C / 2, y = k.y0 + r * C, g = ctx.createLinearGradient(x - 14, 0, x + 14, 0); g.addColorStop(0, tetto[0]); g.addColorStop(1, tetto[1]);
    ctx.beginPath(); ctx.moveTo(x - 15, y + 2); ctx.quadraticCurveTo(x - 6, y - 16, x, y - 36); ctx.quadraticCurveTo(x + 6, y - 16, x + 15, y + 2); ctx.closePath(); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 2.4; ctx.strokeStyle = INK; ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x - 10, y - 8); ctx.lineTo(x + 10, y - 8); ctx.moveTo(x - 6, y - 19); ctx.lineTo(x + 6, y - 19); ctx.stroke();
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x, y - 38, 3, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
  }
  // bandiera sulla cima più alta rimasta
  let top = null; for (let r = 0; r < ROWS && !top; r++) for (let c = 2; c < COLS - 2; c++) if (cella(k, c, r)) { top = { x: k.x0 + c * C + C / 2, y: k.y0 + r * C }; break; }
  if (top) {
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(top.x, top.y - 46); ctx.stroke();
    const dir = k.team === 0 ? 1 : -1, wave = Math.sin(performance.now() / 200) * 3;
    ctx.beginPath(); ctx.moveTo(top.x, top.y - 46); ctx.quadraticCurveTo(top.x + dir * 18, top.y - 50 + wave, top.x + dir * 34, top.y - 44); ctx.lineTo(top.x + dir * 34, top.y - 26); ctx.quadraticCurveTo(top.x + dir * 18, top.y - 30 + wave, top.x, top.y - 26); ctx.closePath();
    ctx.fillStyle = k.team === 0 ? '#e63946' : '#ffd23f'; ctx.fill(); ctx.lineWidth = 2.2; ctx.stroke();
    if (k.team === 0) { const ax = top.x + dir * 17, ay = top.y - 36; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ax, ay - 6); ctx.lineTo(ax, ay + 6); ctx.moveTo(ax - 5, ay - 2); ctx.quadraticCurveTo(ax, ay + 2, ax + 5, ay - 2); ctx.stroke(); }
    else { ctx.fillStyle = INK; ctx.font = '900 9px system-ui'; ctx.textAlign = 'center'; ctx.fillText('MUJA', top.x + dir * 17, top.y - 32); }
  }
}
// ritratto dell'eroe per le carte (disegnato una volta)
function ritratto(id, team = 0, px = 56) {
  const c = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1); c.width = c.height = px * dpr; c.style.width = c.style.height = px + 'px'; c.className = 'cs-ritr';
  const x = c.getContext('2d'); x.scale(dpr * px / 56, dpr * px / 56); x.translate(0, 6); x.scale(1.25, 1.25); eroe(x, 22.4, 24, id, team); return c;
}
// ── gli eroi: personaggini "chibi" con testa grande, contorno spesso e accessori loro
const PELLE = '#ffd3a8', SCIARPA = ['#e63946', '#ffd23f'];
const lin = (ctx, w = 2) => { ctx.lineWidth = w; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; };
function el(ctx, x, y, rx, ry, col, w = 2) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); if (w) { lin(ctx, w); ctx.stroke(); } }
function eroe(ctx, x, y, id, team, sq = 1, rot = 0, vita = 1, colpito = false, ko = false) {
  const e = EROI[id]; if (!e) return;
  const t = performance.now() / 1000, seme = (x * 7 + y * 3) % 10, bob = ko ? 0 : Math.sin(t * 3 + seme) * 1.1, dir = team === 0 ? 1 : -1;
  const chiusi = !ko && ((t + seme) % 3.7) < 0.13;
  ctx.save(); ctx.translate(x, y + 18);
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(0, 0, 13, 3.2, 0, 0, 7); ctx.fill();
  ctx.rotate(rot); ctx.scale(dir * (1 + (1 - sq) * 0.5), sq); ctx.translate(0, bob);
  if (id === 'gabbian') gabbiano(ctx, team, chiusi, ko, t); else umano(ctx, id, team, chiusi, ko, t);
  if (colpito) { ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(-20, -48, 40, 50); ctx.globalCompositeOperation = 'source-over'; }
  ctx.restore();
  if (!ko && vita < 1) { ctx.fillStyle = INK; tondo(ctx, x - 14, y + 21, 28, 5, 3); ctx.fill(); ctx.fillStyle = vita > 0.5 ? '#6be37a' : vita > 0.25 ? '#ffd23f' : '#ff5d3a'; tondo(ctx, x - 13, y + 22, 26 * Math.max(0, vita), 3, 2); ctx.fill(); }
}
function occhi(ctx, y, chiusi, ko, sopracciglia = 0) {
  for (const ex of [-4.2, 4.6]) {
    if (ko) { lin(ctx, 1.6); ctx.beginPath(); ctx.moveTo(ex - 2.2, y - 2.2); ctx.lineTo(ex + 2.2, y + 2.2); ctx.moveTo(ex + 2.2, y - 2.2); ctx.lineTo(ex - 2.2, y + 2.2); ctx.stroke(); continue; }
    if (chiusi) { lin(ctx, 1.6); ctx.beginPath(); ctx.arc(ex, y, 2.4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); continue; }
    el(ctx, ex, y, 2.9, 3.6, '#fff', 1.4); el(ctx, ex + 0.9, y + 0.4, 1.7, 2.2, INK, 0); el(ctx, ex + 1.5, y - 0.6, 0.6, 0.7, '#fff', 0);
    if (sopracciglia) { lin(ctx, sopracciglia); ctx.beginPath(); ctx.moveTo(ex - 2.6, y - 5.2 + (ex < 0 ? 0.8 : 0)); ctx.lineTo(ex + 2.6, y - 5.6 + (ex < 0 ? 0 : 0.8)); ctx.stroke(); }
  }
}
function umano(ctx, id, team, chiusi, ko, t) {
  const MAGLIA = { cavaliere: '#b8c0cc', barbaro: '#7a4a24', maga: '#5b3d8c', ladro: '#2e7d32', portual: '#3d6fb6', mula: '#e8505b', barista: '#2d2d3a', marinaio: '#f4f6fb', vecio: '#8a6a4a', pescador: '#ffd23f', nona: '#9b5de5', tranvier: '#264653' }[id];
  // gambe e scarpe
  lin(ctx); for (const lx of [-4.5, 4.5]) { tondo(ctx, lx - 3, -9, 6, 8, 2.5); ctx.fillStyle = id === 'mula' ? '#3b5bdb' : '#3b3b58'; ctx.fill(); ctx.stroke(); el(ctx, lx + 1, -1.2, 4.2, 2.4, '#5a3a2a', 1.8); }
  // corpo
  tondo(ctx, -10, -24, 20, 17, 7); ctx.fillStyle = MAGLIA; ctx.fill(); lin(ctx, 2.2); ctx.stroke();
  if (id === 'portual') { ctx.save(); tondo(ctx, -10, -24, 20, 17, 7); ctx.clip(); ctx.fillStyle = '#f4f6fb'; for (let yy = -21; yy < -7; yy += 5) ctx.fillRect(-10, yy, 20, 2.2); ctx.restore(); lin(ctx, 2.2); tondo(ctx, -10, -24, 20, 17, 7); ctx.stroke(); }
  if (id === 'barista') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-4, -24); ctx.lineTo(0, -12); ctx.lineTo(4, -24); ctx.fill(); el(ctx, -2.6, -22.5, 2.6, 1.8, '#111', 1.2); el(ctx, 2.6, -22.5, 2.6, 1.8, '#111', 1.2); }
  if (id === 'marinaio') { ctx.fillStyle = '#2f5aa8'; ctx.beginPath(); ctx.moveTo(-9, -24); ctx.lineTo(0, -16); ctx.lineTo(9, -24); ctx.closePath(); ctx.fill(); lin(ctx, 1.6); ctx.stroke(); }
  // sciarpetta della squadra (rossa San Giusto, gialla Muja)
  if (id !== 'barista' && id !== 'marinaio') { tondo(ctx, -8, -25.5, 16, 4.5, 2.2); ctx.fillStyle = SCIARPA[team]; ctx.fill(); lin(ctx, 1.6); ctx.stroke(); }
  if (id === 'vecio') { ctx.fillStyle = SCIARPA[team]; ctx.beginPath(); ctx.moveTo(-6, -23); ctx.quadraticCurveTo(-16, -22 + Math.sin(t * 9) * 2, -22, -18 + Math.sin(t * 7) * 3); ctx.lineTo(-19, -15); ctx.quadraticCurveTo(-13, -19, -5, -19); ctx.closePath(); ctx.fill(); lin(ctx, 1.6); ctx.stroke(); }
  // braccia con l'attrezzo
  el(ctx, -10.5, -16, 3.2, 3.2, PELLE, 1.8);
  ctx.save(); ctx.translate(11, -16);
  if (id === 'portual') { tondo(ctx, -1, -8, 11, 13, 3); ctx.fillStyle = '#b5651d'; ctx.fill(); lin(ctx, 1.8); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-1, -3.5); ctx.lineTo(10, -3.5); ctx.moveTo(-1, 1); ctx.lineTo(10, 1); ctx.stroke(); }
  if (id === 'mula') { lin(ctx, 2.4); ctx.strokeStyle = '#8b5a2b'; ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, -2); ctx.lineTo(-3, -8); ctx.moveTo(0, -2); ctx.lineTo(3, -8); ctx.stroke(); lin(ctx, 1); ctx.strokeStyle = '#555'; ctx.beginPath(); ctx.moveTo(-3, -8); ctx.quadraticCurveTo(0, -4, 3, -8); ctx.stroke(); }
  if (id === 'barista') { tondo(ctx, -2, -8, 8, 7, 2); ctx.fillStyle = '#fff'; ctx.fill(); lin(ctx, 1.6); ctx.stroke(); ctx.fillStyle = '#5a3015'; ctx.fillRect(-0.8, -7, 5.6, 2); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(1, -11 - Math.sin(t * 4)); ctx.quadraticCurveTo(3, -13, 1, -16); ctx.stroke(); }
  if (id === 'marinaio') { lin(ctx, 2.6); ctx.strokeStyle = '#6c7a89'; ctx.beginPath(); ctx.moveTo(2, -12); ctx.lineTo(2, 4); ctx.moveTo(-3, 0); ctx.quadraticCurveTo(2, 7, 7, 0); ctx.moveTo(-1, -11); ctx.lineTo(5, -11); ctx.stroke(); }
  if (id === 'vecio') { lin(ctx, 2.4); ctx.strokeStyle = '#6b4423'; ctx.beginPath(); ctx.moveTo(2, -6); ctx.lineTo(2, 15); ctx.moveTo(2, -6); ctx.quadraticCurveTo(-2, -9, -3, -5); ctx.stroke(); }
  if (id === 'pescador') { lin(ctx, 2.2); ctx.strokeStyle = '#7a4a1f'; ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(9, -20); ctx.stroke(); lin(ctx, 1); ctx.strokeStyle = '#444'; ctx.beginPath(); ctx.moveTo(9, -20); ctx.quadraticCurveTo(13, -8 + Math.sin(t * 3) * 2, 12, 2); ctx.stroke(); el(ctx, 12, 3, 1.8, 2.4, '#e63946', 1); }
  if (id === 'nona') { tondo(ctx, -3, -9, 11, 6, 3); ctx.fillStyle = '#e9b96e'; ctx.fill(); lin(ctx, 1.6); ctx.stroke(); ctx.strokeStyle = 'rgba(120,60,20,.6)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-1, -6); ctx.lineTo(6, -6); ctx.stroke(); ctx.fillStyle = '#fff'; for (const xx of [0, 3, 6]) { ctx.beginPath(); ctx.arc(xx, -9.2, 0.8, 0, 7); ctx.fill(); } }
  if (id === 'tranvier') { el(ctx, 2, -6, 4.2, 4.2, '#ffd23f', 1.8); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(2, -3.5, 1, 0, 7); ctx.fill(); lin(ctx, 1.6); ctx.beginPath(); ctx.moveTo(2, -10); ctx.lineTo(2, -12); ctx.stroke(); }
  ctx.restore();
  el(ctx, 10.5, -16, 3.2, 3.2, PELLE, 1.8);
  // testa
  const hy = -36;
  if (id === 'mula') { el(ctx, -11, hy + 2, 3.6, 5, '#8b4a1f', 1.8); el(ctx, 11, hy + 2, 3.6, 5, '#8b4a1f', 1.8); } // codini
  el(ctx, 0, hy, 11.5, 11, PELLE, 2.2);
  el(ctx, -6.5, hy + 4.2, 2.2, 1.4, 'rgba(255,120,120,.55)', 0); el(ctx, 7, hy + 4.2, 2.2, 1.4, 'rgba(255,120,120,.55)', 0);
  occhi(ctx, hy + 0.5, chiusi, ko, id === 'portual' || id === 'vecio' || id === 'tranvier' ? 2.2 : 0);
  // bocca
  lin(ctx, 1.6);
  if (ko) { ctx.beginPath(); ctx.moveTo(-3, hy + 6.5); ctx.quadraticCurveTo(-1.5, hy + 5, 0, hy + 6.5); ctx.quadraticCurveTo(1.5, hy + 8, 3, hy + 6.5); ctx.stroke(); }
  else if (id !== 'vecio') { ctx.beginPath(); ctx.arc(0.5, hy + 5, 2.8, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
  // capelli e cappelli
  if (id === 'portual') { ctx.beginPath(); ctx.ellipse(0, hy - 5, 11.8, 8, 0, Math.PI, 0); ctx.lineTo(11.8, hy - 3); ctx.lineTo(-11.8, hy - 3); ctx.closePath(); ctx.fillStyle = '#1f3c88'; ctx.fill(); lin(ctx, 2); ctx.stroke(); tondo(ctx, -12, hy - 5, 24, 4.5, 2); ctx.fillStyle = '#2f55b5'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(60,40,30,.35)'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(-5 + (i % 5) * 2.6, hy + 7 + Math.floor(i / 5) * 1.8, 0.6, 0, 7); ctx.fill(); } }
  if (id === 'mula') { ctx.beginPath(); ctx.ellipse(0, hy - 4, 11.6, 8, 0, Math.PI, 0); ctx.quadraticCurveTo(4, hy - 6, -2, hy - 2); ctx.quadraticCurveTo(-6, hy - 6, -11.6, hy - 4); ctx.fillStyle = '#8b4a1f'; ctx.fill(); lin(ctx, 2); ctx.stroke();
    ctx.fillStyle = 'rgba(170,90,40,.6)'; for (const [fx, fy] of [[-6, 3], [-4.5, 4.5], [6, 3], [7.5, 4.3]]) { ctx.beginPath(); ctx.arc(fx, hy + fy, 0.7, 0, 7); ctx.fill(); } }
  if (id === 'barista') { ctx.beginPath(); ctx.ellipse(0, hy - 5, 11.6, 7, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#1b1b22'; ctx.fill(); lin(ctx, 2); ctx.stroke();
    ctx.fillStyle = '#1b1b22'; ctx.beginPath(); ctx.moveTo(0, hy + 3.4); ctx.quadraticCurveTo(-4, hy + 2, -6.5, hy + 4.5); ctx.quadraticCurveTo(-3, hy + 4.5, 0, hy + 4.2); ctx.quadraticCurveTo(3, hy + 4.5, 7, hy + 4.5); ctx.quadraticCurveTo(4, hy + 2, 0, hy + 3.4); ctx.fill(); }
  if (id === 'marinaio') { el(ctx, 0, hy - 8, 12, 4, '#fff', 2); ctx.beginPath(); ctx.ellipse(0, hy - 9, 8.5, 6, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); lin(ctx, 2); ctx.stroke(); tondo(ctx, -8.5, hy - 10.5, 17, 3, 1); ctx.fillStyle = '#2f5aa8'; ctx.fill(); }
  if (id === 'cavaliere') { ctx.beginPath(); ctx.ellipse(0, hy - 1, 12.5, 12, 0, Math.PI, 0); ctx.lineTo(12.5, hy + 6); ctx.lineTo(-12.5, hy + 6); ctx.closePath(); ctx.fillStyle = '#b8c0cc'; ctx.fill(); lin(ctx, 2); ctx.stroke(); ctx.fillStyle = '#2a1a3a'; tondo(ctx, -8, hy - 1, 16, 3, 1.5); ctx.fill(); ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.moveTo(0, hy - 13); ctx.quadraticCurveTo(8, hy - 20, 4, hy - 9); ctx.fill(); }
  if (id === 'barbaro') { ctx.beginPath(); ctx.ellipse(0, hy - 4, 13, 9, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#6b4423'; ctx.fill(); lin(ctx, 2); ctx.stroke(); el(ctx, -10, hy - 10, 3.5, 3.5, '#6b4423', 2); el(ctx, 10, hy - 10, 3.5, 3.5, '#6b4423', 2); ctx.fillStyle = '#c8a27a'; ctx.beginPath(); ctx.moveTo(-9, hy + 3); ctx.quadraticCurveTo(0, hy + 16, 9, hy + 3); ctx.quadraticCurveTo(0, hy + 7, -9, hy + 3); ctx.fill(); lin(ctx, 1.6); ctx.stroke(); }
  if (id === 'maga') { ctx.beginPath(); ctx.moveTo(-15, hy - 3); ctx.lineTo(15, hy - 3); ctx.lineTo(4, hy - 10); ctx.quadraticCurveTo(2, hy - 24, 10, hy - 28); ctx.quadraticCurveTo(-4, hy - 24, -5, hy - 10); ctx.closePath(); ctx.fillStyle = '#4a2f7a'; ctx.fill(); lin(ctx, 2); ctx.stroke(); ctx.fillStyle = '#ffd23f'; ctx.fillRect(-5, hy - 7, 10, 2.4); }
  if (id === 'ladro') { ctx.beginPath(); ctx.moveTo(-13, hy + 8); ctx.quadraticCurveTo(-15, hy - 16, 0, hy - 17); ctx.quadraticCurveTo(15, hy - 16, 13, hy + 8); ctx.lineTo(9, hy + 8); ctx.quadraticCurveTo(10, hy - 9, 0, hy - 9); ctx.quadraticCurveTo(-10, hy - 9, -9, hy + 8); ctx.closePath(); ctx.fillStyle = '#2e7d32'; ctx.fill(); lin(ctx, 2); ctx.stroke(); }
  if (id === 'pescador') { ctx.beginPath(); ctx.moveTo(-15, hy - 1); ctx.quadraticCurveTo(-12, hy - 15, 0, hy - 14); ctx.quadraticCurveTo(12, hy - 15, 14, hy - 4); ctx.quadraticCurveTo(16, hy + 1, 17, hy + 3); ctx.lineTo(11, hy - 2); ctx.lineTo(-11, hy - 2); ctx.closePath(); ctx.fillStyle = '#ffc300'; ctx.fill(); lin(ctx, 2); ctx.stroke();
    ctx.fillStyle = '#a0522d'; for (const [fx, fy] of [[-7, 7], [-4, 9], [0, 10], [4, 9], [7, 7]]) { ctx.beginPath(); ctx.arc(fx, hy + fy, 1.1, 0, 7); ctx.fill(); } } // barba corta
  if (id === 'nona') { el(ctx, 0, hy - 12, 5.5, 4.5, '#d9d9e0', 2); ctx.beginPath(); ctx.ellipse(0, hy - 4, 12, 8, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#d9d9e0'; ctx.fill(); lin(ctx, 2); ctx.stroke();
    lin(ctx, 1.4); ctx.beginPath(); ctx.arc(-4.2, hy + 0.5, 3.3, 0, 7); ctx.moveTo(7.5, hy + 0.5); ctx.arc(4.2, hy + 0.5, 3.3, 0, 7); ctx.moveTo(-0.9, hy + 0.5); ctx.lineTo(0.9, hy + 0.5); ctx.stroke(); } // crocchia e occhiali
  if (id === 'tranvier') { ctx.beginPath(); ctx.moveTo(-11, hy - 3); ctx.lineTo(-9, hy - 12); ctx.lineTo(9, hy - 12); ctx.lineTo(11, hy - 3); ctx.closePath(); ctx.fillStyle = '#1d3557'; ctx.fill(); lin(ctx, 2); ctx.stroke(); tondo(ctx, -12, hy - 4.5, 24, 3.5, 1.5); ctx.fillStyle = '#111'; ctx.fill(); ctx.fillStyle = '#ffd23f'; ctx.fillRect(-9, hy - 8, 18, 2); }
  if (id === 'vecio') { ctx.beginPath(); ctx.moveTo(-9, hy + 2); ctx.quadraticCurveTo(-10, hy + 15, 0, hy + 17); ctx.quadraticCurveTo(10, hy + 15, 9, hy + 2); ctx.quadraticCurveTo(0, hy + 7, -9, hy + 2); ctx.fillStyle = '#f2f2f2'; ctx.fill(); lin(ctx, 1.8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12.5, hy - 3); ctx.quadraticCurveTo(-8, hy - 14, 4, hy - 12); ctx.quadraticCurveTo(14, hy - 10, 15, hy - 4); ctx.lineTo(9, hy - 4); ctx.lineTo(-12.5, hy - 3); ctx.closePath(); ctx.fillStyle = '#7a7a86'; ctx.fill(); lin(ctx, 2); ctx.stroke(); }
}
function gabbiano(ctx, team, chiusi, ko, t) {
  lin(ctx, 2); ctx.strokeStyle = INK; ctx.fillStyle = '#ffa630';
  for (const lx of [-4, 4]) { ctx.beginPath(); ctx.moveTo(lx, -6); ctx.lineTo(lx, -1); ctx.lineTo(lx + 3.5, 0); ctx.lineTo(lx - 2.5, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  el(ctx, 0, -16, 13, 11.5, '#fdfdfd', 2.2);
  const a = Math.sin(t * 6) * 0.15; ctx.save(); ctx.translate(-6, -16); ctx.rotate(-0.3 + a); el(ctx, 0, 0, 8, 5, '#b9c3cc', 2); ctx.restore();
  tondo(ctx, -8, -25, 16, 4.5, 2.2); ctx.fillStyle = SCIARPA[team]; ctx.fill(); lin(ctx, 1.6); ctx.stroke();
  el(ctx, 2, -33, 9.5, 9, '#fdfdfd', 2.2);
  ctx.beginPath(); ctx.moveTo(9, -33); ctx.lineTo(18, -31); ctx.lineTo(9, -29); ctx.closePath(); ctx.fillStyle = '#ffb703'; ctx.fill(); lin(ctx, 1.8); ctx.stroke();
  ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(15, -30.6, 1.2, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(-1.5, 0); occhi(ctx, -35, chiusi, ko); ctx.restore();
  ctx.fillStyle = '#1b1b22'; ctx.beginPath(); ctx.moveTo(-6, -39); ctx.lineTo(-1, -42); ctx.lineTo(3, -40); ctx.lineTo(-1, -38.5); ctx.closePath(); ctx.fill(); // ciuffo da pirata
}
function proiettile(ctx, p) {
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.lineWidth = 2.2; ctx.strokeStyle = INK;
  if (p.tipo === 'portual') { tondo(ctx, -8, -9, 16, 18, 4); ctx.fillStyle = '#b5651d'; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-8, -3); ctx.lineTo(8, -3); ctx.moveTo(-8, 3); ctx.lineTo(8, 3); ctx.stroke(); }
  else if (p.tipo === 'mula') { ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fillStyle = '#9aa5b1'; ctx.fill(); ctx.stroke(); }
  else if (p.tipo === 'barista') { tondo(ctx, -6, -6, 12, 11, 3); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke(); ctx.fillStyle = '#5a3015'; ctx.fillRect(-4.5, -4.5, 9, 3); }
  else if (p.tipo === 'gabbian') { ctx.rotate(-p.rot + Math.atan2(p.vy, p.vx)); ctx.beginPath(); ctx.ellipse(0, 0, 10, 6, 0, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffb703'; ctx.beginPath(); ctx.moveTo(9, -1); ctx.lineTo(16, 1); ctx.lineTo(9, 3); ctx.fill(); ctx.stroke(); const ali = Math.sin(p.t * 30) * 6; ctx.beginPath(); ctx.moveTo(-2, -2); ctx.lineTo(-8, -10 - ali); ctx.lineTo(3, -3); ctx.fillStyle = '#e8eef2'; ctx.fill(); ctx.stroke(); }
  else { ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, 8); ctx.moveTo(-8, 3); ctx.quadraticCurveTo(0, 13, 8, 3); ctx.moveTo(-5, -10); ctx.lineTo(5, -10); ctx.stroke(); ctx.strokeStyle = '#8fa7c0'; ctx.lineWidth = 1.5; ctx.stroke(); }
  ctx.restore();
}
function particella(ctx, p) {
  const a = Math.max(0, p.t / p.max);
  if (p.flash) { const r = p.r * (1.2 - a * 0.6); ctx.globalAlpha = a; ctx.fillStyle = '#fff7c2'; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#ffb703'; ctx.stroke(); ctx.globalAlpha = 1; return; }
  ctx.globalAlpha = Math.min(1, a * 1.5);
  if (p.linea) { ctx.strokeStyle = p.col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.05, p.y); ctx.stroke(); ctx.globalAlpha = 1; return; }
  if (p.stella) { ctx.fillStyle = p.col; ctx.font = '12px system-ui'; ctx.fillText('★', p.x, p.y); ctx.globalAlpha = 1; return; }
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (p.fumo ? 1 : 0.6 + a * 0.4), 0, Math.PI * 2); ctx.fillStyle = p.col; ctx.fill();
  if (!p.fumo) { ctx.lineWidth = 1.6; ctx.strokeStyle = INK; ctx.stroke(); }
  ctx.globalAlpha = 1;
}
// il golfo di Trieste: cielo al tramonto, mare, il Faro della Vittoria a sinistra e Miramare a destra
function sfondo(ctx, t, vento) {
  const g = ctx.createLinearGradient(0, -40, 0, GROUND); g.addColorStop(0, '#6ec6ff'); g.addColorStop(0.6, '#bfe6ff'); g.addColorStop(1, '#ffe3b3');
  ctx.fillStyle = g; ctx.fillRect(-400, -900, W + 800, H + 1400);
  ctx.fillStyle = '#fff6c9'; ctx.beginPath(); ctx.arc(W * 0.78, 90, 34, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,190,80,.6)'; ctx.stroke();
  // nuvole gommose che vanno col vento
  for (let i = 0; i < 4; i++) { const x = ((i * 230 + t * (12 + vento * 25)) % (W + 300) + W + 300) % (W + 300) - 150, y = 50 + (i % 2) * 45;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(42,26,58,.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.arc(x + 22, y - 8, 24, 0, Math.PI * 2); ctx.arc(x + 46, y, 18, 0, Math.PI * 2); ctx.fill(); }
  // mare
  const ym = GROUND - 70; ctx.fillStyle = '#2f9de0'; ctx.fillRect(-200, ym, W + 400, 200);
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; for (let i = 0; i < 9; i++) { const x = ((i * 97 + t * 20) % (W + 100)) - 50, y = ym + 12 + (i % 3) * 14; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 8, y - 4, x + 16, y); ctx.stroke(); }
  // Faro della Vittoria (sinistra, dietro il castello)
  ctx.save(); ctx.translate(214, ym); ctx.fillStyle = '#e9e2d0'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-6, -78); ctx.lineTo(6, -78); ctx.lineTo(9, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  tondo(ctx, -9, -90, 18, 12, 3); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -96, 6, Math.PI, 0); ctx.fillStyle = '#6b8f71'; ctx.fill(); ctx.stroke();
  const l = (Math.sin(t * 2) + 1) / 2; ctx.fillStyle = `rgba(255,240,150,${0.25 + l * 0.3})`; ctx.beginPath(); ctx.moveTo(0, -84); ctx.lineTo(70, -100); ctx.lineTo(70, -70); ctx.closePath(); ctx.fill();
  ctx.restore();
  // Miramare (destra, piccolo e bianco sul mare)
  ctx.save(); ctx.translate(420, ym + 4); ctx.fillStyle = '#fbfbf6'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
  tondo(ctx, -28, -22, 56, 22, 2); ctx.fill(); ctx.stroke(); tondo(ctx, 10, -40, 16, 40, 2); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 4; i++) { ctx.fillStyle = '#9fb6c8'; ctx.fillRect(-22 + i * 9, -15, 4, 7); }
  ctx.restore();
  // colline e terra
  ctx.beginPath(); ctx.moveTo(-200, H + 200); ctx.lineTo(-200, GROUND);
  for (let x = -200; x <= W + 200; x += 10) ctx.lineTo(x, groundY(x));
  ctx.lineTo(W + 200, H + 200); ctx.closePath();
  const gt = ctx.createLinearGradient(0, GROUND - 50, 0, H); gt.addColorStop(0, '#7ee06b'); gt.addColorStop(0.12, '#4fbf4f'); gt.addColorStop(0.13, '#c48a55'); gt.addColorStop(1, '#8a5a35');
  ctx.fillStyle = gt; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  // masegni sotto
  ctx.strokeStyle = 'rgba(42,26,58,.25)'; ctx.lineWidth = 1.5; for (let x = -10; x < W; x += 36) for (let y = GROUND + 16; y < H; y += 22) { tondo(ctx, x + ((y / 22) % 2) * 18, y, 32, 18, 5); ctx.stroke(); }
}
export { EROI, PRESET, eroe, ROWS, COLS, suono, HP_BLOCCO };

// ☕ Colibrì Coffee Road — il gioco del caricatore (idea di Kamy, dicembre 2026). Scheda: idee/colibri.md
// Versione 2 (19 dic 2026, richieste di Kamy dopo aver giocato):
// - il furgone segue le STRADE (rete di strade con incroci, percorso più corto);
// - MAGAZZINO come scena di gioco: scaffali con le casse, furgone aperto da riempire toccando (niente più lista che torna su);
// - la macchina lasciata aperta la RITROVI aperta;
// - VISITA a schermo intero con gli ATTREZZI (chiavi, chiavetta, pennello, sacco, mano) e i menù a scomparsa;
// - UFFICIO: furgone più grande, OPERAI che coprono dei clienti, macchine più grandi;
// - mappa più grande con CLIENTI NUOVI da andare a CONTRATTARE.
// Versione 3 (19 dic 2026, sera — Kamy): puntini luminosi al posto dei bottoni, sporco (polvere sbordata, secchio che puzza,
// vaschetta), musichette (js/colibri-musica.js), deviare in viaggio, chiamate arrabbiate, rientro obbligatorio a un'ora che dipende dai clienti,
// AZIENDA col nome, si parte con 1 cliente + tutorial, MAPPA GENERATA con sempre 2-3 clienti liberi, clienti che si possono SOFFIARE.
// In rete con la chat: js/colibri-rete.js + idee/colibri-multi.sql. Senza rete: due aziende finte (Caffè Rossi, Vending Giuliano).
// DA FARE: macchine più grandi (prima la Canto, più avanti — Kamy), salvataggi nel cloud, chicchi → monete del Borgo,
// giro del giorno uguale per tutti, eventi (ferie, caldo, fiera), richieste di polveri, gesto vero per secchio/sacco/incasso.

import { startColibri3D } from './colibri3d.js?v=264';
import { startSolista3D } from './solista3d.js?v=264';
import { startBianchi3D } from './bianchi3d.js?v=264';
import { creaMusica } from './colibri-musica.js?v=264';

const INIZIO = 8 * 60, FINE = 12 * 60 + 30; // il giro va dalle 8:00 alle 12:30
const SEC_PER_MIN = 1.5; // secondi veri per ogni minuto di gioco (Kamy: il tempo era troppo poco; prima 0.8)
const CASELLE_BASE = 22;
const FURGONI = [[22, 0], [28, 120], [34, 220], [42, 380]]; // [caselle, costo]
// Kamy (22 dic): non tutti lavorano bene uguale e costano diverso. brav = bravura (0..1), paga = chicchi al giorno.
// Sulle macchine semplici non si sente la differenza, su quelle complesse sì. La merce che caricano la paghi tu.
const OPERAI = [{ id: 'bepi', nome: 'Bepi', ico: '👨‍🔧', costo: 200, brav: .5, paga: 4 }, { id: 'nini', nome: 'Nini', ico: '👩‍🔧', costo: 320, brav: .75, paga: 6 }, { id: 'mara', nome: 'Mara', ico: '🧑‍🔧', costo: 480, brav: 1, paga: 9 }];
const DIFFICILE = { colibri: 0, solista: .5, bianchi: 1 }; // quanto è complessa la macchina
const PAGA = 6; // (vecchio: ora ogni operaio ha la sua paga)

const GUASTI = { mixer: { nome: 'Mixer intasato', peso: 4 }, mixerTe: { nome: 'Mixer del tè incrostato', peso: 2.5 }, paletta: { nome: 'Paletta incastrata', peso: 2.5 }, gettoniera: { nome: 'Gettoniera incastrata', peso: 2 }, caldaia: { nome: 'Caldaia guasta', peso: 1 } };
function guastoACaso() { let t = Object.values(GUASTI).reduce((a, x) => a + x.peso, 0) * Math.random(); for (const [k, x] of Object.entries(GUASTI)) { if ((t -= x.peso) <= 0) return k; } return 'mixer'; }

const PRODOTTI = [
  { id: 'grani', nome: 'Caffè in grani', unita: 'busta', icona: '☕', colore: '#6e4127', caselle: 1, cap: 2, min: 1 },
  { id: 'latte', nome: 'Latte', unita: 'busta', icona: '🥛', colore: '#efe3cc', caselle: 1, cap: 2, min: 1 },
  { id: 'cioc', nome: 'Cioccolato', unita: 'busta', icona: '🍫', colore: '#5b3a27', caselle: 1, cap: 2, min: 1 },
  { id: 'te', nome: 'Tè al limone', unita: 'busta', icona: '🍋', colore: '#e0b04a', caselle: 1, cap: 2, min: 1 },
  { id: 'zucchero', nome: 'Zucchero', unita: 'busta', icona: '🍬', colore: '#f1ede2', caselle: 1, cap: 2, min: 1 },
  { id: 'bicchieri', nome: 'Bicchieri', unita: 'stecca', icona: '🥤', colore: '#bfe0ec', caselle: 2, cap: 3, min: 2 },
  { id: 'palette', nome: 'Palette', unita: 'pacco', icona: '🥄', colore: '#e6d6b3', caselle: 1, cap: 1, min: 1 },
];
// La polvere IN PIÙ della macchina grande (Kamy, 21 dic): nel quarto bussolotto metti ginseng, orzo o decaffeinato.
// Ogni posto ha i suoi gusti (nascosti): devi capire tu quale vende di più. Si cambia solo quando è a zero (o se il cliente lo chiede).
const EXTRA = [
  { id: 'ginseng', nome: 'Ginseng', unita: 'busta', icona: '🌿', colore: '#c9a66b', caselle: 1, cap: 2, min: 1 },
  { id: 'orzo', nome: 'Orzo', unita: 'busta', icona: '🌾', colore: '#8a6a45', caselle: 1, cap: 2, min: 1 },
  { id: 'deca', nome: 'Decaffeinato', unita: 'busta', icona: '🌙', colore: '#4a3526', caselle: 1, cap: 2, min: 1 },
];
// Gli «accessori» della macchina più grande (idee di Andrea, il manutentore): topping, sciroppi, bicchieri di carta, biscotti e bustine del tè
const AGGIUNTE = [
  { id: 'topping', nome: 'Topping', unita: 'busta', icona: '🍡', colore: '#e9b7c9', caselle: 1, cap: 2, min: 1 },
  { id: 'sciroppo', nome: 'Sciroppi', unita: 'bottiglia', icona: '🍯', colore: '#d9a441', caselle: 1, cap: 1, min: 1 },
  { id: 'carta', nome: 'Bicchieri XL di carta', unita: 'stecca', icona: '🥡', colore: '#e9d48a', caselle: 2, cap: 2, min: 2 },
  { id: 'coperchi', nome: 'Coperchi XL', unita: 'pacco', icona: '🧢', colore: '#f4f4f0', caselle: 1, cap: 1, min: 1 },
  { id: 'biscotti', nome: 'Biscotti e bustine tè', unita: 'scatola', icona: '🍪', colore: '#c0392b', caselle: 1, cap: 2, min: 2 },
];
const IN_PIU_BIG = ['ginseng', 'deca', 'topping', 'sciroppo', 'carta', 'coperchi', 'biscotti']; // quello che la macchina più grande ha in più
const TUTTI = [...PRODOTTI, ...EXTRA, ...AGGIUNTE];
const gusto = (idCliente, tipo) => { let h = 2166136261; for (const ch of idCliente + tipo) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return .06 + ((h >>> 0) % 1000) / 1000 * .38; }; // buste al giorno
const P = Object.fromEntries(TUTTI.map((p) => [p.id, p]));
// Kamy: la merce e le chiavette costano chicchi. Prezzo per unità (se la togli dal furgone te li ridanno).
const PREZZO = { grani: 2, latte: 2, cioc: 2, te: 2, zucchero: 1, bicchieri: 1, palette: 1, ginseng: 3, orzo: 3, deca: 3, topping: 3, sciroppo: 4, carta: 2, coperchi: 1, biscotti: 4 };
const COSTO_CHIAVETTA = 15;

// ─── IL MONDO (Kamy): mappa generata, clienti inventati, sempre 2-3 clienti liberi che tutti possono prendere ───
// Tipi di posti (inventati, nessun cliente vero). bev = quanto caffè, latte, cioccolato, tè al giorno.
const TIPI = [
  ['Cantiere Navale', '🚢', false, [.7, .1, .05, .05], .1, 70], ['Biblioteca', '📚', true, [.25, .25, .25, .2], .1, 60], ['Studio', '💼', false, [.5, .35, .1, .1], .1, 60],
  ['Palestra', '🏋️', true, [.2, .2, .15, .35], .1, 60], ['Hotel', '🏨', true, [.45, .4, .15, .2], .15, 70], ['Officina', '🔧', false, [.55, .15, .05, .05], .05, 50],
  ['Ospedale', '🏥', true, [.8, .5, .3, .3], .3, 120], ['Stazione', '🚉', true, [.7, .35, .25, .3], .25, 100], ['Scuola', '🏫', true, [.2, .3, .45, .3], .1, 70],
  ['Università', '🎓', true, [.75, .3, .3, .25], .2, 90], ['Mercato Coperto', '🛒', true, [.5, .3, .2, .25], .1, 60], ['Uffici', '🏛️', false, [.6, .35, .15, .2], .3, 100],
  ['Piscina', '🏊', true, [.2, .25, .3, .3], .1, 60], ['Teatro', '🎭', true, [.35, .3, .3, .2], .15, 70], ['Autosalone', '🚗', false, [.45, .2, .1, .1], .1, 60],
  ['Lavanderia', '🧺', true, [.2, .15, .1, .15], .05, 40], ['Tipografia', '🖨️', false, [.45, .15, .05, .1], .05, 50], ['Centro Commerciale', '🛍️', true, [.8, .5, .4, .35], .3, 130],
  ['Caserma dei Pompieri', '🚒', false, [.7, .2, .1, .15], .2, 80], ['Ufficio Postale', '📮', true, [.35, .2, .1, .15], .15, 60],
];
const LUOGHI = ['Bora', 'del Molo', 'Tergeste', 'di Barcola', 'di Roiano', 'di Servola', 'San Giacomo', 'di Opicina', 'Miramare', 'del Faro', 'della Lanterna',
  'di Gretta', 'del Canale', 'di Cologna', 'delle Rive', 'San Vito', 'di Chiadino', 'del Borgo', 'di Valmaura', 'di Melara', 'del Carso', 'di Scorcola'];
function consumo(b) { const [g, l, ch, t] = b, bic = +(g + l * .5 + ch + t).toFixed(2);
  return { grani: g, latte: l, cioc: ch, te: t, zucchero: +(bic * .4).toFixed(2), bicchieri: bic, palette: +(bic * .19).toFixed(2) }; }
// i 12 clienti della versione 2 (per non perdere le partite vecchie)
const CLIENTI_V2 = [
  ['cantiere', 'Cantiere Navale', '🚢', false, 250, 225, 0, 70], ['biblio', 'Biblioteca Civica', '📚', true, 465, 222, 0, 60], ['studio', 'Studio Tergeste', '💼', false, 655, 240, 0, 60],
  ['palestra', 'Palestra del Molo', '🏋️', true, 268, 432, 0, 60], ['hotel', 'Hotel Bora', '🏨', true, 470, 430, .15, 60], ['officina', 'Officina Bora', '🔧', false, 655, 450, .05, 50],
  ['ospedale', 'Ospedale Maggiore', '🏥', true, 268, 652, .3, 120], ['stazione', 'Stazione Centrale', '🚉', true, 660, 660, .25, 100], ['scuola', 'Scuola del Rione', '🏫', true, 482, 858, .1, 70],
  ['universita', 'Università', '🎓', true, 285, 868, .2, 90], ['mercato', 'Mercato Coperto', '🛒', true, 680, 878, .1, 60], ['comune', 'Uffici del Comune', '🏛️', false, 495, 1052, .35, 110],
].map(([id, nome, icona, pubblico, x, y, diff, inst]) => ({ id, nome, icona, pubblico, x, y, diff, inst, c: consumo(TIPI.find((t) => nome.startsWith(t[0].split(' ')[0]))?.[3] || [.5, .3, .2, .2]) }));
CLIENTI_V2.find((c) => c.id === 'comune').c = consumo([.6, .35, .15, .2]);
const MAGAZZINO = { id: 'magazzino', nome: 'Magazzino', x: 475, y: 612 };

// strade: una griglia di incroci un po' storta; le prime 5 file sono quelle di sempre, poi la città cresce verso il basso
const RIGHE_V2 = [[[170, 120], [360, 110], [560, 130], [730, 150]], [[170, 330], [370, 320], [560, 330], [720, 350]], [[170, 540], [380, 540], [570, 550], [730, 560]],
  [[180, 760], [390, 750], [580, 770], [720, 780]], [[200, 970], [400, 980], [600, 990], [740, 960]]];
const caso = (str) => { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return ((h >>> 0) % 100000) / 100000; };
function incrocio(r, c) { if (r < 5) return RIGHE_V2[r][c];
  return [[185, 390, 590, 735][c] + (caso('x' + r + c) - .5) * 40, 970 + (r - 4) * 210 + (caso('y' + r + c) - .5) * 30]; }
const centroLotto = (r, c) => { const p = [incrocio(r, c), incrocio(r, c + 1), incrocio(r + 1, c), incrocio(r + 1, c + 1)];
  return { x: p.reduce((t, q) => t + q[0], 0) / 4 + (caso('lx' + r + c) - .5) * 24, y: p.reduce((t, q) => t + q[1], 0) / 4 + (caso('ly' + r + c) - .5) * 20 }; };
let RIGHE = 5, MONDO = { w: 800, h: 1130 }, INCROCI = {}, CLIENTI = [], C = {}, STRADE = null;
const camminiCache = {};
// 🏘️ QUARTIERI (Kamy, 29 dic 2026: niente limite di giocatori per chat). La città cresce verso il basso senza fine e ogni quartiere ha il suo posto
// per il magazzino: chi arriva nuovo parte in un quartiere con spazio, col cliente e i posti liberi VICINO alla sua ditta. Il quartiere 0 è quello di sempre.
const DITTE_PER_QUARTIERE = 3, BASE0 = { x: MAGAZZINO.x, y: MAGAZZINO.y };
const baseDi = (z) => (z ? centroLotto(3 + z * 5, 1) : BASE0);
const quartiereDi = (y) => { let z = 0; while (Math.abs(baseDi(z + 1).y - y) < Math.abs(baseDi(z).y - y)) z++; return z; };
const vicinoBase = (p) => { const q = quartiereDi(p.y); return [q ? q - 1 : 0, q, q + 1].some((z) => Math.hypot(p.x - baseDi(z).x, p.y - baseDi(z).y) < 90); }; // posto riservato a un magazzino
function impostaBase(z) { const b = baseDi(z); MAGAZZINO.x = b.x; MAGAZZINO.y = b.y; }
function scegliQuartiere(defs, io, salvato) {
  const casa = (chi) => { const y = defs.filter((d) => d.owner === chi).map((d) => posDi(d).y); return y.length ? quartiereDi(y.reduce((t, v) => t + v, 0) / y.length) : null; };
  const miei = defs.filter((d) => d.owner === io).map(posDi);
  if (miei.length) return salvato != null && miei.some((p) => Math.hypot(p.x - baseDi(salvato).x, p.y - baseDi(salvato).y) < 900) ? salvato : casa(io);
  const ditte = {}; for (const chi of new Set(defs.map((d) => d.owner).filter(Boolean))) { const z = casa(chi); ditte[z] = (ditte[z] || 0) + 1; }
  for (let z = 0; ; z++) if ((ditte[z] || 0) < DITTE_PER_QUARTIERE && defs.filter((d) => quartiereDi(posDi(d).y) === z).length < 11 && !defs.some((d) => { const p = posDi(d), b = baseDi(z); return Math.hypot(p.x - b.x, p.y - b.y) < 80; })) return z;
}
function posDi(d) { if (d.x != null) return { x: d.x, y: d.y }; const [r, c] = d.lotto.split('_').map(Number); return centroLotto(r, c); }
function impostaMondo(defs) {
  CLIENTI = defs.map((d) => ({ ...d, ...posDi(d) })); C = Object.fromEntries(CLIENTI.map((c) => [c.id, c]));
  const giu = Math.max(1000, MAGAZZINO.y, ...CLIENTI.map((c) => c.y)); RIGHE = Math.max(5, Math.ceil((giu - 970) / 210) + 6);
  INCROCI = {}; for (let r = 0; r < RIGHE; r++) for (let c = 0; c < 4; c++) INCROCI[`n${r}_${c}`] = incrocio(r, c);
  MONDO = { w: 800, h: Math.round(incrocio(RIGHE - 1, 0)[1] + 150) };
  for (const k in camminiCache) delete camminiCache[k];
  STRADE = costruisciStrade();
}
function lottiLiberi(quanti) { // i posti liberi più vicini al magazzino
  const L = []; for (let r = 0; r < RIGHE + 3; r++) for (let c = 0; c < 3; c++) { const p = centroLotto(r, c);
    if (vicinoBase(p) || CLIENTI.some((k) => Math.hypot(k.x - p.x, k.y - p.y) < 80)) continue;
    L.push({ lotto: `${r}_${c}`, d: Math.hypot(p.x - MAGAZZINO.x, p.y - MAGAZZINO.y) }); }
  return L.sort((a, b) => a.d - b.d).slice(0, quanti).map((l) => l.lotto);
}
function generaCliente(lotto, extra = {}) {
  const usati = new Set(CLIENTI.map((c) => c.nome)), icone = new Set(CLIENTI.map((c) => c.icona)); let nome, t, n = 0;
  do { t = TIPI[Math.floor(Math.random() * TIPI.length)]; nome = `${t[0]} ${LUOGHI[Math.floor(Math.random() * LUOGHI.length)]}`; } while ((usati.has(nome) || (icone.has(t[1]) && n < 30)) && ++n < 60);
  return { id: 'cl' + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36), nome, icona: t[1], pubblico: t[2], c: consumo(t[3].map((v) => +(v * caz(.8, 1.2)).toFixed(2))),
    diff: t[4], inst: t[5], lotto, owner: null, stelle: 4, ...extra };
}
function costruisciStrade() {
  const nodi = {}; for (const [k, [x, y]] of Object.entries(INCROCI)) nodi[k] = { x, y };
  const lati = [];
  const curva = (a, b, piega) => { // strada leggermente curva (quadratica), campionata in punti
    const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
    const cx = mx - dy / l * piega, cy = my + dx / l * piega, pts = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16, u = 1 - t; pts.push([u * u * a.x + 2 * u * t * cx + t * t * b.x, u * u * a.y + 2 * u * t * cy + t * t * b.y]); }
    return { pts, d: `M${a.x.toFixed(1)} ${a.y.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}` };
  };
  const unisci = (ka, kb, piega, vialetto = false) => { const c = curva(nodi[ka], nodi[kb], piega); let len = 0;
    for (let i = 1; i < c.pts.length; i++) len += Math.hypot(c.pts[i][0] - c.pts[i - 1][0], c.pts[i][1] - c.pts[i - 1][1]);
    lati.push({ a: ka, b: kb, pts: c.pts, d: c.d, len, vialetto }); };
  for (let r = 0; r < RIGHE; r++) for (let c = 0; c < 4; c++) {
    if (c < 3) unisci(`n${r}_${c}`, `n${r}_${c + 1}`, (caso(`h${r}${c}`) - .5) * 46);
    if (r < RIGHE - 1) unisci(`n${r}_${c}`, `n${r + 1}_${c}`, (caso(`v${r}${c}`) - .5) * 46); }
  // ogni cliente (e il magazzino) ha un vialetto verso l'incrocio più vicino
  const vicino = (p, quanti = 1) => Object.keys(INCROCI).map((k) => [k, Math.hypot(nodi[k].x - p.x, nodi[k].y - p.y)]).sort((a, b) => a[1] - b[1]).slice(0, quanti).map((x) => x[0]);
  for (const c of [...CLIENTI, MAGAZZINO]) { nodi[c.id] = { x: c.x, y: c.y }; for (const k of vicino(c, c.id === 'magazzino' ? 2 : 1)) unisci(c.id, k, 0, true); }
  const vicini = {}; for (const [i, l] of lati.entries()) { (vicini[l.a] ||= []).push([l.b, i]); (vicini[l.b] ||= []).push([l.a, i]); }
  return { nodi, lati, vicini };
}
impostaMondo(CLIENTI_V2);

function percorso(da, a) { // Dijkstra: punti del percorso e lunghezza
  const chiave = da + '>' + a; if (camminiCache[chiave]) return camminiCache[chiave];
  const dist = { [da]: 0 }, prec = {}, fatti = new Set();
  while (true) {
    let u = null; for (const k in dist) if (!fatti.has(k) && (u === null || dist[k] < dist[u])) u = k;
    if (u === null || u === a) break; fatti.add(u);
    for (const [v, i] of STRADE.vicini[u] || []) {
      if (STRADE.lati[i].vialetto && v !== a && v !== da && !(v in INCROCI) && u !== da) continue; // non si passa dentro i cortili degli altri
      const nd = dist[u] + STRADE.lati[i].len; if (nd < (dist[v] ?? Infinity)) { dist[v] = nd; prec[v] = [u, i]; }
    }
  }
  const pezzi = [], nodi = [a]; let k = a; while (k !== da && prec[k]) { const [u, i] = prec[k]; const l = STRADE.lati[i]; pezzi.unshift(l.a === u ? l.pts : [...l.pts].reverse()); nodi.unshift(u); k = u; }
  const pts = pezzi.flatMap((p, i) => (i ? p.slice(1) : p)); const cum = [0];
  const fine = []; let acc = 0; for (const p of pezzi) { acc += p.length - (fine.length ? 1 : 0); fine.push(acc - 1); } // indice del punto dove arriva ogni nodo
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return (camminiCache[chiave] = { pts, cum, len: cum[cum.length - 1] || 0, nodi: nodi.slice(1).map((n, i) => [n, fine[i]]) });
}
const minuti = (da, a) => Math.round(percorso(da, a).len / 24 + 3);
// Deviare a metà strada (Kamy): dal punto dove sei fino al prossimo incrocio, poi la strada più corta verso il posto nuovo.
function deviazione(pc, frac, verso) {
  const L = pc.len * frac, qui = puntoA(pc, frac);
  const [nodo, idx] = pc.nodi.find(([, i]) => pc.cum[i] > L + 1) || pc.nodi[pc.nodi.length - 1];
  let j = 1; while (j < pc.cum.length && pc.cum[j] <= L) j++;
  const pts = [[qui.x, qui.y], ...pc.pts.slice(j, idx + 1)], dopo = percorso(nodo, verso);
  const tutti = [...pts, ...dopo.pts.slice(1)], cum = [0];
  for (let i = 1; i < tutti.length; i++) cum.push(cum[i - 1] + Math.hypot(tutti[i][0] - tutti[i - 1][0], tutti[i][1] - tutti[i - 1][1]));
  const base = pts.length - 1; return { pts: tutti, cum, len: cum[cum.length - 1], nodi: [[nodo, base], ...dopo.nodi.map(([n, i]) => [n, i + base])] };
}
function puntoA(pc, frac) { const L = pc.len * frac; let i = 1; while (i < pc.cum.length - 1 && pc.cum[i] < L) i++;
  const t = (L - pc.cum[i - 1]) / ((pc.cum[i] - pc.cum[i - 1]) || 1), a = pc.pts[i - 1], b = pc.pts[i] || a;
  return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, dx: b[0] - a[0] }; }

const CHICCO = '<svg viewBox="0 0 20 20" width="16" height="16" style="vertical-align:-2px"><ellipse cx="10" cy="10" rx="6.5" ry="8.5" transform="rotate(25 10 10)" fill="#7a4a2a" stroke="#4a2a16" stroke-width="1.2"/><path d="M7.5 3.5 C12 7 8 13 12.5 16.5" stroke="#f3dcc0" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>';

const ora = (m) => { const h = Math.floor(m / 60), mm = Math.floor(m % 60); return `${h}:${String(mm).padStart(2, '0')}`; };
const num = (v) => (Math.abs(v - Math.round(v)) < .05 ? String(Math.round(v)) : v.toFixed(1));
const caz = (a, b) => a + Math.random() * (b - a);
const GRANDE = { nome: 'Corista', costo: 260, extra: 170, giu: 40 }; // costo = cambio da un cliente che hai già · extra = in più sull'installazione da un cliente nuovo · giu = tornare alla Colibrì // la macchina di livello superiore (3D: js/solista3d.js). Nome inventato, da confermare con Kamy
const BIG = { nome: 'Regina', costo: 520, extra: 400 }; // la più costosa in listino (3D: js/bianchi3d.js): tiene tantissimo, ha gli accessori, ma «si intasa sempre tutto». Nome inventato, da confermare
const capDi = (m, p) => P[p].cap * (m.tipo === 'bianchi' ? 2.2 : m.tipo === 'solista' ? 1.6 : 1);

// ─── stato e salvataggio ───
function macchinaNuova(vuota = false) {
  const liv = {}; for (const p of PRODOTTI) liv[p.id] = vuota ? 0 : +(p.cap * caz(.35, .85)).toFixed(2);
  return { liv, secchio: vuota ? 0 : caz(.2, .6), fondi: vuota ? 0 : caz(.2, .6), cassetto: vuota ? 0 : Math.floor(caz(0, 3)), monete: vuota ? 0 : Math.round(caz(30, 160)),
    incasso: vuota ? 11 : 2 + Math.floor(Math.random() * 10), stelle: 4, guasto: null, tipo: 'colibri', porta: Math.random() < .25, noto: { liv: { ...liv }, giorniFa: vuota ? 0 : 1 } };
}
function nuovaPartita() {
  // Kamy: si sceglie il nome dell'azienda e si parte con UN cliente e il tutorial
  return completa({ giorno: 1, chicchi: 0, macchine: {}, clienti: [], furgone: Object.fromEntries(PRODOTTI.map((p) => [p.id, 0])), storia: [], tut: 1 });
}
// Aggiunge quello che manca ai salvataggi vecchi (così chi ha già una partita non la perde).
function completa(s) {
  s.clienti ||= []; s.caselle ||= CASELLE_BASE; s.avvisi ||= [];
  if ((s.tutVer || 0) < 2) { s.tut = 1; s.tutVer = 2; } // 20 dic: tutorial nuovo, lo rifanno tutti una volta
  if (!s.mondo) s.mondo = { clienti: s.clienti.length ? CLIENTI_V2.map((c) => ({ ...c, owner: s.clienti.includes(c.id) ? 'io' : null, stelle: 4 })) : [], aziende: [] }; // le partite della v2 tengono i loro clienti s.comprate ||= []; s.record ||= 0;
  s.operai ||= []; s.contratti ||= {}; s.tratt ||= {}; s.obiettivi ||= [];
  s.chiavette ??= 1;
  if (!s.fondo) { s.fondo = true; s.chicchi += 60; } // una volta sola: soldi per comprare la prima merce
  for (const id of s.clienti) s.macchine[id] ||= macchinaNuova();
  for (const m of Object.values(s.macchine)) { m.sp ||= { polvere: null, secchio: 1, vaschetta: 1 }; m.guasto ??= null; m.tipo ||= 'colibri'; m.porta ??= Math.random() < .25; } // porta difettosa: a volte non si chiude
  for (const p of TUTTI) s.furgone[p.id] ??= 0;
  return s;
}

// Un giorno che passa per tutte le macchine (consumi con un po' di caso).
function passaGiorno(s) {
  for (const id of s.clienti) {
    const c = C[id], m = s.macchine[id]; if (!c || !m) continue;
    const f = caz(.8, 1.25); let finito = false;
    // Kamy: un guasto BLOCCA la macchina: niente vendite, le polveri non scendono, e più giorni lo lasci più il cliente si arrabbia
    if (m.guasto) { m.giorniGuasto = (m.giorniGuasto || 0) + 1; m.stelle = Math.max(1, m.stelle - .5 * Math.min(3, m.giorniGuasto)); // ferma: non fa fondi né sporco (Kamy)
       m.incasso -= 1; m.noto.giorniFa += 1; continue; }
    m.giorniGuasto = 0;
    for (const p of PRODOTTI) { m.liv[p.id] = Math.max(0, m.liv[p.id] - c.c[p.id] * f); if (m.liv[p.id] <= 0.01) finito = true; }
    const sp = m.sp || {}, sporco = (sp.polvere ? .85 : 1) * ((sp.secchio || 0) >= 4 ? .8 : 1) * ((sp.vaschetta || 0) >= 4 ? .85 : 1);
    if (m.tipo === 'solista') { // quarto bussolotto: vende secondo i gusti del posto
      const t = m.extraTipo, q = t ? Math.min(m.liv[t] || 0, gusto(id, t) * f) : 0;
      if (q > 0) { m.liv[t] -= q; m.extraVend = (m.extraVend || 0) + q; m.monete += Math.round(q * 55); }
      if (!m.richiesta && Math.random() < .12) { const meglio = [...EXTRA].sort((a, b) => gusto(id, b.id) - gusto(id, a.id))[0].id; if (meglio !== t) { m.richiesta = meglio; s.avvisi.push(`📞 <b>${c.nome}</b>: «Ci mettete ${P[meglio].nome.toLowerCase()} ${P[meglio].icona} nella macchina? Qui lo chiedono in tanti.»`); } } }
    if (m.tipo === 'bianchi') for (const t of IN_PIU_BIG) { const q = Math.min(m.liv[t] || 0, gusto(id, t) * f); if (q > 0) { m.liv[t] -= q; m.monete += Math.round(q * 55); } }
    const vendita = (m.tipo === 'bianchi' ? 1.5 : m.tipo === 'solista' ? 1.3 : 1) * ((m.liv.bicchieri > 0 && m.liv.grani > 0) ? 1 : .35) * (s.contratti[id]?.sconto || 1) * sporco;
    if (sporco < .9) m.stelle = Math.max(1, m.stelle - .25);
    m.monete += Math.round(c.c.bicchieri * 100 * f * .5 * vendita);
    m.secchio += .32 * f; m.fondi += c.c.grani * f * .9; m.cassetto += 1; m.incasso -= 1;
    m.noto.giorniFa += 1;
    // sporco (Kamy): polvere sbordata non pulita, secchio non spennellato (puzza), vaschetta del bicchiere sporca → si vende meno
    m.sp ||= { polvere: null, secchio: 0, vaschetta: 0 }; m.sp.secchio += 1; m.sp.vaschetta += 1;
    if (finito) m.stelle = Math.max(1, m.stelle - .5);
    if (m.tipo === 'bianchi') { if (Math.random() < .38) m.guasto = Math.random() < .75 ? (Math.random() < .6 ? 'mixer' : 'mixerTe') : guastoACaso(); } // «si intasa sempre tutto»
    else if (Math.random() < .2) m.guasto = guastoACaso();
  }
}

// ─── grafica ───
const FURGONE_SVG = `<svg viewBox="0 0 64 40" width="46" height="29"><g>
  <rect x="2" y="8" width="42" height="22" rx="5" fill="#fbfaf6" stroke="#2c3e36" stroke-width="2"/>
  <path d="M44 14 h9 l8 9 v7 h-17 z" fill="#fbfaf6" stroke="#2c3e36" stroke-width="2" stroke-linejoin="round"/>
  <path d="M47 16 h5 l5 6 h-10 z" fill="#9fd3e6"/>
  <rect x="2" y="19" width="42" height="5" fill="#2f6d5a"/><text x="23" y="17" font-size="6.5" font-weight="800" text-anchor="middle" fill="#2f6d5a" font-family="system-ui">COLIBRÌ</text>
  <circle cx="14" cy="31" r="5.5" fill="#2c3e36"/><circle cx="14" cy="31" r="2.2" fill="#ccc"/>
  <circle cx="50" cy="31" r="5.5" fill="#2c3e36"/><circle cx="50" cy="31" r="2.2" fill="#ccc"/></g></svg>`;

function mappaSVG() {
  const ds = STRADE.lati.map((l) => l.d);
  let mare = 'M0 0 H105'; for (let y = 0; y < MONDO.h; y += 280) mare += ` C${130} ${y + 90} ${90} ${y + 190} ${112 + (caso('m' + y) - .5) * 20} ${y + 280}`; mare += ` H0 Z`;
  let seme = 11; const rnd = () => { seme = (seme * 9301 + 49297) % 233280; return seme / 233280; };
  const case_ = []; // casette e alberi negli isolati (fissi)
  for (let i = 0; i < MONDO.h / 7.5; i++) { const x = 140 + rnd() * 640, y = 60 + rnd() * (MONDO.h - 80);
    if (CLIENTI.some((c) => Math.hypot(c.x - x, c.y - y) < 55) || Math.hypot(MAGAZZINO.x - x, MAGAZZINO.y - y) < 70) continue;
    if (STRADE.lati.some((l) => l.pts.some(([px, py]) => Math.hypot(px - x, py - y) < 26))) continue;
    case_.push(rnd() < .35 ? `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(7 + rnd() * 5).toFixed(1)}" fill="${rnd() < .5 ? '#8fc07a' : '#a3cf8c'}"/>`
      : `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${(16 + rnd() * 14).toFixed(0)}" height="${(14 + rnd() * 10).toFixed(0)}" rx="3" fill="${['#e9d9bd', '#dfcaa8', '#e6d3c0', '#d9c6aa'][Math.floor(rnd() * 4)]}" stroke="#cbb796"/>`); }
  return `<svg viewBox="0 0 ${MONDO.w} ${MONDO.h}" class="cg-map" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="cgMare" x1="0" x2="1"><stop offset="0" stop-color="#2f7fa8"/><stop offset="1" stop-color="#5fb0cf"/></linearGradient>
    <pattern id="cgOnde" width="40" height="18" patternUnits="userSpaceOnUse"><path d="M0 9 q10 -7 20 0 t20 0" stroke="#fff" stroke-opacity=".25" stroke-width="2" fill="none"/></pattern>
  </defs>
  <rect width="${MONDO.w}" height="${MONDO.h}" fill="#ece2cc"/>
  <path d="${mare}" fill="url(#cgMare)"/><path d="${mare}" fill="url(#cgOnde)"/>
  <path d="M108 205 h60 v14 h-60 z M112 620 h52 v12 h-52 z" fill="#cbbd9f"/>
  <text x="40" y="560" font-size="20" font-weight="800" fill="#fff" opacity=".65" transform="rotate(-82 40 560)" font-family="system-ui">MARE</text>
  ${case_.join('')}
  ${ds.map((d) => `<path d="${d}" stroke="#d5c8aa" stroke-width="17" fill="none" stroke-linecap="round"/>`).join('')}
  ${ds.map((d) => `<path d="${d}" stroke="#fbf7ee" stroke-width="12" fill="none" stroke-linecap="round"/>`).join('')}
  ${STRADE.lati.filter((l) => !l.vialetto).map((l) => `<path d="${l.d}" stroke="#e2d6b8" stroke-width="1.6" stroke-dasharray="7 8" fill="none"/>`).join('')}
  <polyline class="cg-rotta" points="" stroke="#2f6d5a" stroke-width="5" stroke-dasharray="1 9" stroke-linecap="round" fill="none"/>
</svg>`;
}

const CSS = `
.cg{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;background:#f6f0e4;font-family:system-ui,sans-serif;color:#2c3e36;user-select:none;-webkit-user-select:none;overflow:hidden}
.cg-hud{display:flex;align-items:center;gap:8px;padding:max(10px,env(safe-area-inset-top)) 10px 10px;background:#1f3b33;color:#fff;box-shadow:0 2px 10px rgba(0,0,0,.18);z-index:6;position:relative}
.cg-hud-mini{padding:max(6px,env(safe-area-inset-top)) 8px 6px;background:rgba(31,59,51,.92);box-shadow:none}
.cg-hud-mini b{font-size:14px!important}.cg-hud-mini .cg-x{width:32px;height:32px}.cg-hud-mini .cg-pill{padding:4px 8px;font-size:12.5px}
.cg-hud b{display:block;font-size:15px;line-height:1.2;font-weight:800}.cg-hud small{opacity:.75;font-size:11.5px}
.cg-hud .cg-sp{flex:1}
.cg-pill{background:rgba(255,255,255,.12);border-radius:10px;padding:6px 9px;font-weight:700;font-size:13px;white-space:nowrap;border:1px solid rgba(255,255,255,.14);color:#fff;font-variant-numeric:tabular-nums}
.cg-x{width:36px;height:36px;border-radius:10px;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.08);color:#fff;font-size:16px;flex:0 0 auto}
.cg-corpo{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:12px 12px 96px;min-height:0}
.cg-tit{font-size:13px;font-weight:800;letter-spacing:.6px;color:#6a7a72;margin:14px 4px 8px;text-transform:uppercase}
.cg-card{background:#fffdf8;border-radius:18px;box-shadow:0 3px 12px rgba(60,50,30,.09);padding:12px;margin-bottom:10px}
.cg-chip{flex:0 0 auto;border-radius:12px;padding:5px 9px;font-weight:800;font-size:12px;text-align:center;white-space:nowrap}
.cg-v{background:#dcefdc;color:#2e6b39}.cg-g{background:#fbeec6;color:#8a6312}.cg-r{background:#f8d4cf;color:#9b2c22}
.cg-cli{display:flex;gap:10px;align-items:center}
.cg-ico{width:44px;height:44px;border-radius:14px;background:#eef3ee;display:grid;place-items:center;font-size:24px;flex:0 0 auto}
.cg-cli h4{margin:0;font-size:15px}.cg-cli small{color:#6a7a72}
.cg-barre{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-top:10px}
.cg-bar{height:46px;border-radius:8px;background:#eee7da;position:relative;overflow:hidden}
.cg-bar i{position:absolute;left:0;right:0;bottom:0;border-radius:0 0 8px 8px;box-shadow:inset 0 2px 0 rgba(0,0,0,.14)}
.cg-bar span{position:absolute;inset:auto 0 2px 0;text-align:center;font-size:13px}
.cg-bar.cg-vuoto{outline:2px solid #d64b3b}
.cg-riga{display:flex;align-items:center;gap:10px}
.cg-riga .cg-nm{flex:1;font-weight:700;font-size:14px}.cg-riga .cg-nm small{display:block;font-weight:500;color:#6a7a72;font-size:12px}
.cg-fondo{position:absolute;left:0;right:0;bottom:0;padding:10px 12px max(12px,env(safe-area-inset-bottom));background:linear-gradient(transparent,#f6f0e4 30%);display:flex;gap:8px;justify-content:center;z-index:4}
.cg-b{border:0;border-radius:16px;padding:13px 18px;font-size:16px;font-weight:800;color:#fff;background:linear-gradient(135deg,#3f8a72,#2f6d5a);box-shadow:0 6px 16px rgba(47,109,90,.35)}
.cg-b.cg-sec{background:linear-gradient(135deg,#7a8086,#555b61);box-shadow:none}
.cg-b.cg-oro{background:linear-gradient(135deg,#d2a44c,#a87a2a)}
.cg-b:disabled{opacity:.45}
.cg-stelle{color:#e0a81e;letter-spacing:1px}
.cg-gross{font-size:34px;font-weight:900;color:#2f6d5a}
.cg-avviso{position:absolute;left:10px;right:10px;top:74px;z-index:30;background:#fffdf8;border-left:6px solid #d64b3b;border-radius:14px;padding:10px 12px;font-weight:700;box-shadow:0 8px 20px rgba(0,0,0,.2);transition:transform .35s,opacity .35s}
.cg-avviso.cg-via{transform:translateY(-130%);opacity:0}
.cg-piu{position:fixed;z-index:90;font-weight:900;color:#d64b3b;font-size:18px;pointer-events:none;animation:cgSu 1s forwards}
@keyframes cgSu{to{transform:translateY(-40px);opacity:0}}
.cg-velo{position:absolute;inset:0;z-index:40;background:rgba(20,30,28,.6);display:grid;place-items:center;padding:16px}
.cg-foglio{background:#fffdf8;border-radius:22px;padding:18px;max-width:390px;width:100%;box-shadow:0 20px 50px rgba(0,0,0,.4);max-height:92%;overflow:auto}
.cg-foglio h3{margin:0 0 8px;font-size:20px}.cg-foglio p{margin:7px 0;font-size:15px;line-height:1.4}.cg-foglio>.cg-b{width:100%;margin-top:10px}
.cg-mxa{position:relative;width:200px;height:220px;margin:6px auto;touch-action:none;background:#eef1f2;border-radius:16px;overflow:hidden}
.cg-mxs,.cg-mxc{position:absolute;inset:0;width:100%;height:100%}.cg-mxp{transition:transform .3s cubic-bezier(.3,1.5,.5,1);transform-origin:100px 100px}
.cg-mxc{touch-action:none}.cg-mxtubo{cursor:pointer;transition:opacity .2s}.cg-mxt{min-height:44px;text-align:center}
.cg-mxb{display:grid;gap:6px}.cg-mxb .cg-b{padding:10px;font-size:14px}
.cg-obi summary{cursor:pointer;font-weight:700;list-style:none}.cg-obi summary::-webkit-details-marker{display:none}
.cg-ob{display:flex;gap:10px;align-items:center;padding:7px 0;opacity:.55}.cg-ob.cg-ok{opacity:1}
.cg-ob>span{font-size:24px;width:30px;text-align:center}.cg-ob small{display:block;color:#6a7a72;font-size:13px}
/* tutorial e aziende */
.tut{position:absolute;left:10px;right:10px;bottom:150px;z-index:35;display:flex;gap:10px;align-items:center;background:#fff6d6;border:2px solid #e0a81e;border-radius:16px;padding:8px 10px;font-size:13.5px;line-height:1.3;box-shadow:0 8px 22px rgba(0,0,0,.25);animation:mgEntra .3s}
.tut>span{font-size:26px}.tut>div{flex:1}.tut>button{border:0;background:none;font-size:16px;color:#8a6312;padding:4px}
.cg-pin.cg-altro .cg-tondo{border-color:#7a4fa3;border-style:solid;background:#f1e8f8}
/* tutorial nello stile del giro guidato di Chiacchiere (tour.js) */
.cgt{position:fixed;inset:0;z-index:200;pointer-events:none}
.cgt-buio{position:fixed;background:rgba(20,10,3,.72);pointer-events:auto;transition:all .25s ease}
.cgt-anello{position:fixed;border-radius:16px;box-shadow:0 0 0 3px #fff,0 0 0 7px var(--brand,#ff7a59),0 0 26px 8px rgba(255,122,89,.7);pointer-events:none;transition:all .25s ease;animation:cgtPulsa 1.4s ease-in-out infinite}
.cgt.cgt-blocca .cgt-anello{pointer-events:auto}
@keyframes cgtPulsa{50%{box-shadow:0 0 0 3px #fff,0 0 0 9px var(--brand,#ff7a59),0 0 34px 12px rgba(255,122,89,.8)}}
.cgt-nuvola{position:fixed;width:min(330px,calc(100vw - 24px));background:#fff;color:var(--ink,#2b2118);border-radius:20px;padding:14px 16px 12px;box-shadow:0 10px 30px rgba(0,0,0,.3);pointer-events:auto;transition:top .25s ease,left .25s ease;box-sizing:border-box}
.cgt-nuvola[data-freccia]::after{content:'';position:absolute;left:var(--fx,50%);width:16px;height:16px;background:#fff;transform:translateX(-50%) rotate(45deg)}
.cgt-nuvola[data-freccia="su"]::after{top:-7px}.cgt-nuvola[data-freccia="giu"]::after{bottom:-7px}.cgt-nuvola[data-freccia=""]::after{display:none}
.cgt-conta{font-size:.78rem;color:var(--soft,#7a6a5c);font-weight:700}
.cgt-testo{margin:4px 0 12px;font-size:1.02rem;line-height:1.4}
.cgt-riga{display:flex;align-items:center;justify-content:space-between;gap:10px}
.cgt-salta{background:none;border:none;color:var(--soft,#7a6a5c);padding:8px 4px;font-size:15px}
.cgt-avanti{background:var(--brand,#ff7a59);color:#fff;border:none;border-radius:999px;padding:9px 18px;font-weight:700;font-size:15px}
.cgt-dito{font-weight:700;color:var(--brand-dark,#e85d3b);animation:cgtDito 1s ease-in-out infinite}
@keyframes cgtDito{50%{transform:translateY(-3px)}}
.cg-obi-new{background:linear-gradient(135deg,#fff6d6,#ffe9a8)}

/* ── magazzino: scena ── */
.mg{flex:1;display:flex;flex-direction:column;min-height:0;position:relative;overflow:auto;padding-bottom:86px;
  background:linear-gradient(#cdbb9a 0,#d8c7a6 38%,#a89577 38.2%,#b9a688 100%)}
.mg-agenda{display:flex;gap:6px;overflow-x:auto;padding:6px 10px;flex:0 0 auto}
.mg-scaff{margin:10px 10px 0;padding:10px 8px 0;border-radius:10px;background:linear-gradient(#7b5a3a,#6a4c30);box-shadow:inset 0 0 0 4px #5b3f27,0 8px 18px rgba(0,0,0,.25)}
.mg-ripiano{display:flex;gap:8px;justify-content:center;padding:0 4px 8px;border-bottom:9px solid #c9a46e;margin-bottom:10px;border-radius:0 0 3px 3px}
.mg-ripiano:last-child{margin-bottom:0}
.mg-cassa{position:relative;width:78px;height:84px;border:0;padding:0;background:none;cursor:pointer;flex:0 0 auto;transition:transform .12s}
.mg-cassa:active{transform:scale(.93)}
.mg-cassa .mg-box{position:absolute;left:4px;right:4px;bottom:0;height:62px;border-radius:6px;background:linear-gradient(#d9b57e,#c49a5e);box-shadow:inset 0 -6px 0 rgba(0,0,0,.12),0 3px 0 #8a6a3e;display:grid;place-items:center;font-size:30px}
.mg-cassa .mg-box::before{content:'';position:absolute;left:0;right:0;top:12px;height:6px;background:rgba(0,0,0,.12)}
.mg-cassa .mg-dietro{position:absolute;left:12px;right:12px;bottom:56px;height:22px;border-radius:5px;background:linear-gradient(#cfa86f,#b98f55);box-shadow:0 2px 0 #8a6a3e}
.mg-cassa .mg-et{position:absolute;left:0;right:0;bottom:-2px;transform:translateY(100%);font-size:11px;font-weight:800;color:#fff;text-shadow:0 1px 2px #000;white-space:nowrap}
.mg-cassa .mg-tag{position:absolute;right:2px;top:20px;background:#2f6d5a;color:#fff;font-size:11px;font-weight:800;border-radius:8px;padding:1px 6px;box-shadow:0 2px 4px rgba(0,0,0,.3)}
.mg-van{margin:28px auto 0;width:min(94%,380px);position:relative}
.mg-carro{background:linear-gradient(#f4f1ea,#e3ddd0);border-radius:22px 22px 10px 10px;padding:14px 14px 12px;box-shadow:0 12px 26px rgba(0,0,0,.35),inset 0 0 0 4px #fffdf8;position:relative}
.mg-carro::before{content:'COLIBRÌ COFFEE ROAD';position:absolute;top:-13px;left:50%;transform:translateX(-50%);background:#2f6d5a;color:#fff;font-weight:900;font-size:11px;letter-spacing:1px;padding:4px 12px;border-radius:10px;white-space:nowrap}
.mg-anta{position:absolute;top:8px;bottom:8px;width:16px;background:linear-gradient(90deg,#dcd6c8,#f4f1ea);border-radius:6px;box-shadow:0 2px 6px rgba(0,0,0,.25)}
.mg-anta.sx{left:-12px}.mg-anta.dx{right:-12px}
.mg-vano{background:#3a3631;border-radius:10px;padding:8px;display:grid;grid-template-columns:repeat(6,1fr);gap:5px;box-shadow:inset 0 6px 14px rgba(0,0,0,.5)}
.mg-slot{aspect-ratio:1;border-radius:5px;border:1.5px dashed rgba(255,255,255,.16)}
.mg-pacco{aspect-ratio:1;border-radius:6px;border:0;padding:0;display:grid;place-items:center;font-size:18px;box-shadow:inset 0 -4px 0 rgba(0,0,0,.18),0 2px 0 rgba(0,0,0,.3);cursor:pointer;animation:mgEntra .25s ease-out}
.mg-pacco.lungo{grid-column:span 2;aspect-ratio:auto}
@keyframes mgEntra{from{transform:scale(.4)}}
.mg-ruote{display:flex;justify-content:space-between;padding:0 28px;margin-top:-6px}
.mg-ruote i{width:46px;height:20px;border-radius:0 0 12px 12px;background:#2a2622}
.mg-info{text-align:center;color:#fff;font-weight:800;text-shadow:0 1px 3px #000;margin:8px 0 0;font-size:14px}
.mg-vola{position:fixed;z-index:80;font-size:26px;pointer-events:none;transition:transform .45s cubic-bezier(.5,-.3,.5,1),opacity .45s}
.mg-bar{position:absolute;left:0;right:0;bottom:0;display:flex;gap:8px;padding:10px 10px max(12px,env(safe-area-inset-bottom));background:linear-gradient(transparent,rgba(30,25,18,.55) 35%);z-index:5}
.mg-bar .cg-b{flex:1;padding:12px 6px;font-size:14px}.mg-bar .cg-b.cg-big{flex:1.5;font-size:16px}
.lv{background:#2e3b34;color:#e9efe6;border-radius:18px;padding:12px;box-shadow:inset 0 0 0 6px #6a4c30}
.lv h4{margin:0;font-size:15px;color:#fff}.lv small{color:#b9c9bf}
.lv .cg-bar{background:rgba(255,255,255,.12)}

/* ── ufficio ── */
.uf-tabs{display:flex;gap:6px;padding:8px 10px 0;overflow-x:auto}
.uf-tab{border:0;border-radius:12px 12px 0 0;padding:10px 12px;font-weight:800;font-size:14px;background:#e5dccb;color:#5a6a62;white-space:nowrap}
.uf-tab.on{background:#fffdf8;color:#2c3e36}
.uf-chip{border:0;border-radius:12px;padding:7px 10px;font-weight:800;font-size:13px;background:#eef3ee;color:#2c3e36;margin:3px}
.uf-chip.on{background:#2f6d5a;color:#fff}
.uf-chip:disabled{opacity:.4}

/* ── mappa ── */
.cg-mapbox{position:relative;flex:1;min-height:0;overflow:hidden;touch-action:none;background:#ece2cc}
.cg-mondo{position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform}
.cg-map{position:absolute;inset:0;width:100%;height:100%}
.cg-pin{position:absolute;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;gap:2px;border:0;background:none;padding:0;z-index:2}
.cg-pin .cg-tondo{width:46px;height:46px;border-radius:16px;background:#fffdf8;display:grid;place-items:center;font-size:24px;box-shadow:0 4px 10px rgba(0,0,0,.25);border:3px solid #2f6d5a;position:relative}
.cg-pin .cg-et{background:rgba(255,253,248,.95);border-radius:8px;padding:2px 6px;font-size:10.5px;font-weight:800;max-width:112px;line-height:1.15;text-align:center;box-shadow:0 2px 6px rgba(0,0,0,.15)}
.cg-pin .cg-et small{display:block;font-weight:700;color:#6a7a72;font-size:9.5px}
.cg-pin.cg-fatto .cg-tondo{border-color:#9aa39d;filter:grayscale(.6);opacity:.75}
.cg-pin.cg-chiuso .cg-tondo{border-color:#a08a62;border-style:dashed;background:#f1e8d4;filter:saturate(.4)}
.cg-pin.cg-mag .cg-tondo{border-color:#a87a2a;background:#fff3d6}
.cg-pin.cg-allarme .cg-tondo{border-color:#d64b3b;animation:cgPulsa 1s infinite}
.cg-pin .cg-badge{position:absolute;right:-8px;top:-8px;background:#d64b3b;color:#fff;border-radius:10px;font-size:11px;font-weight:800;padding:1px 5px}
.cg-pin .cg-badge.cg-inc{background:#e0a81e;left:-8px;right:auto}
.cg-pin .cg-badge.cg-op{background:#2f6d5a;left:-8px;right:auto;top:auto;bottom:-6px}
@keyframes cgPulsa{50%{box-shadow:0 0 0 7px rgba(214,75,59,.25)}}
.cg-van{position:absolute;transform:translate(-50%,-70%);filter:drop-shadow(0 3px 4px rgba(0,0,0,.3));pointer-events:none;z-index:3;transition:left .1s linear,top .1s linear}
.cg-van.sx svg{transform:scaleX(-1)}
.cg-stock{display:flex;gap:6px;overflow-x:auto;padding:8px 10px;background:#fffdf8;box-shadow:0 -2px 10px rgba(0,0,0,.06);z-index:3}
.cg-stock span{flex:0 0 auto;background:#f1ebdf;border-radius:10px;padding:5px 8px;font-weight:800;font-size:13px}
.cg-x5{right:auto!important;left:10px;width:auto!important;padding:0 12px;font-size:15px!important;font-weight:800;color:#2c3e36}.cg-x5.on{background:#2f6d5a!important;color:#fff}
.cg-centra{position:absolute;right:10px;bottom:10px;z-index:4;width:44px;height:44px;border-radius:14px;border:0;background:#fffdf8;font-size:20px;box-shadow:0 4px 12px rgba(0,0,0,.25)}

/* ── visita: macchina a schermo intero + attrezzi ── */
.vs{flex:1;position:relative;min-height:0;display:flex;flex-direction:column;background:#e9dfcf}
.vs-scena{position:relative;flex:1;min-height:0}
.vs-kpi{position:relative;margin:8px 8px 0;z-index:4;background:rgba(255,255,255,.94);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);border-radius:16px;padding:8px;box-shadow:0 4px 16px rgba(20,40,32,.12);border:1px solid rgba(20,40,32,.06)}
.kp-liv{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}
.kl{display:flex;flex-direction:column;align-items:center;gap:1px;font-variant-numeric:tabular-nums}
.kl span{font-size:15px;line-height:1}.kl b{font-size:12px;color:#1d2b25}.kl b i{font-style:normal;font-weight:600;color:#8a968f;font-size:10px}
.kl u{display:block;width:100%;height:4px;border-radius:3px;background:#e7ebe8;overflow:hidden;text-decoration:none}.kl u em{display:block;height:100%;background:#3f8a72;border-radius:3px}
.kl.kl-g u em{background:#e0a81e}.kl.kl-r u em{background:#d64b3b}.kl.kl-r b{color:#c0392b}
.kl small{font-size:9.5px;color:#7b8781;font-weight:700}
.kp-chip{display:flex;gap:4px;flex-wrap:wrap;margin-top:7px;padding-top:7px;border-top:1px solid #eef1ef}
.kc{font-size:11px;font-weight:700;padding:3px 7px;border-radius:8px;background:#f2f4f3;color:#43524b;font-variant-numeric:tabular-nums}
.kc-v{background:#e3f2e7;color:#2e6b39}.kc-r{background:#fde6e3;color:#b3261e}
.vs-tit{font-weight:800;font-size:14px;margin:2px 2px 8px}.vs-tit small{display:block;font-weight:600;color:#7b8781;font-size:11.5px}
.vs-bar{background:#fff;border-top:1px solid #e6ebe8;padding:8px 8px max(8px,env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:8px;box-shadow:0 -4px 18px rgba(20,40,32,.08)}
.vs-az{display:flex;gap:6px}
.vs-b{flex:1;border:1px solid #dfe5e2;background:#f7f9f8;border-radius:12px;padding:10px 4px;font-weight:800;font-size:13.5px;color:#1d2b25}
.vs-b.on{background:#1f3b33;color:#fff;border-color:#1f3b33}
.vs-b.vs-esci{background:#2f6d5a;color:#fff;border-color:#2f6d5a}
.vs-3d{position:absolute;inset:0}
.vs-barra{position:absolute;left:50%;top:12px;transform:translateX(-50%);z-index:5;pointer-events:none;background:rgba(29,43,37,.92);color:#fff;border-radius:16px;padding:10px 14px;width:min(78%,300px);text-align:center;font-size:14px;box-shadow:0 6px 18px rgba(0,0,0,.25)}
.vs-barra b{display:block;font-size:16px;margin-bottom:6px}
.vs-barra .vb-b{height:16px;border-radius:9px;background:rgba(255,255,255,.2);overflow:hidden;margin-bottom:6px}
.vs-barra .vb-b i{display:block;height:100%;background:#3ecf8e;border-radius:9px}
.vs-barra.quasi .vb-b i{background:#f5a623}
.vs-barra.quasi span{color:#ffd58a;font-weight:700}
.vs-barra.rosso{background:#b3261e;animation:vbTrema .35s 3}
.vs-barra.rosso .vb-b i{background:#fff}
.vs-barra.rosso span{font-weight:800;font-size:15px}
@keyframes vbTrema{0%,100%{transform:translateX(-50%)}25%{transform:translateX(calc(-50% - 7px))}75%{transform:translateX(calc(-50% + 7px))}}
.vs-msg{position:absolute;left:10px;right:10px;bottom:10px;z-index:4;text-align:center;pointer-events:none}
.vs-msg span{display:inline-block;background:rgba(29,43,37,.88);color:#fff;font-weight:600;font-size:13px;padding:7px 12px;border-radius:12px;max-width:92%}
.vs-hot{position:absolute;inset:0;z-index:3;pointer-events:none}
.hs{position:absolute;transform:translate(-50%,-50%);pointer-events:auto;border:0;padding:0;background:none;width:46px;height:46px;display:grid;place-items:center;touch-action:none}
.hs i{width:14px;height:14px;border-radius:50%;background:rgba(255,255,255,.92);box-shadow:0 0 6px 3px rgba(255,255,255,.75),0 0 14px 6px rgba(255,236,170,.35);animation:hsPulsa 1.4s ease-in-out infinite}
.hs.off i{background:rgba(255,255,255,.35);box-shadow:none;animation:none}
.hs:active i{transform:scale(1.5)}
@keyframes hsPulsa{50%{transform:scale(1.35);box-shadow:0 0 10px 5px rgba(255,255,255,.9),0 0 22px 10px rgba(255,236,170,.3)}}
.vs-giu{position:relative;z-index:5;display:flex;flex-direction:column}
.vs-giu>*{pointer-events:auto}
.vs-attr{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;background:#f2f4f3;border-radius:14px;padding:4px}
.vs-at{height:52px;border-radius:11px;border:0;background:transparent;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;color:#43524b}
.vs-at span{font-size:21px;line-height:1}
.vs-at small{font-size:10.5px;font-weight:700}
.vs-at.on{background:#fff;color:#1f3b33;box-shadow:0 2px 8px rgba(20,40,32,.15)}
.vs-at.on small{color:#2f6d5a}
.vs-foglio{background:#fffdf8;border-radius:22px 22px 0 0;box-shadow:0 -6px 20px rgba(0,0,0,.2);padding-bottom:env(safe-area-inset-bottom)}
.vs-tabs{display:flex;gap:4px;padding:8px 8px 6px}
.vs-tab{flex:1;border:0;border-radius:12px;padding:9px 2px;font-weight:800;font-size:12.5px;background:#eef3ee;color:#2c3e36;position:relative}
.vs-tab.on{background:#2f6d5a;color:#fff}
.vs-tab .pt{position:absolute;top:-4px;right:-2px;width:12px;height:12px;border-radius:50%;background:#d64b3b;border:2px solid #fffdf8}
.vs-cont{position:absolute;left:0;right:0;bottom:100%;max-height:0;overflow:auto;transition:max-height .25s;padding:0 10px;background:#fff;border-radius:18px 18px 0 0}
.vs-cont.aperto{max-height:40vh;padding:12px 10px 10px;box-shadow:0 -6px 18px rgba(20,40,32,.12)}
.cg-az{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.cg-azb{border:0;border-radius:14px;padding:10px 8px;background:#eef3ee;color:#2c3e36;font-weight:800;font-size:14px;text-align:left;position:relative;touch-action:none}
.cg-azb small{display:block;font-weight:600;color:#6a7a72;font-size:11px;margin-top:2px}
.cg-azb.cg-fatta{background:#dcefdc}.cg-azb.cg-male{background:#f8e0dc}.cg-azb.cg-luce{box-shadow:0 0 0 3px #e0a81e}
.cg-azb:disabled{opacity:.45}
.cg-sporco{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
.cg-sporco span{border-radius:10px;padding:5px 8px;font-size:12px;font-weight:800;background:#f1ebdf}
.cg-sporco .cg-guaio{background:#f8d4cf;color:#9b2c22}
.vs-esito{margin-top:8px;background:#f1ebdf;border-radius:12px;padding:8px 10px;font-size:14px}

/* ── trattativa ── */
.tr{flex:1;overflow:auto;padding:16px 14px 30px;background:linear-gradient(#f6f0e4,#efe4cf)}
.tr-capo{display:flex;gap:12px;align-items:flex-end;margin:6px 0 14px}
.tr-faccia{width:74px;height:74px;border-radius:22px;background:#fffdf8;display:grid;place-items:center;font-size:44px;box-shadow:0 6px 14px rgba(0,0,0,.15);flex:0 0 auto}
.tr-nuvola{background:#fffdf8;border-radius:18px 18px 18px 4px;padding:12px 14px;font-size:15px;line-height:1.4;box-shadow:0 4px 12px rgba(0,0,0,.1)}
.tr-of{display:flex;gap:12px;align-items:center;width:100%;border:0;text-align:left;background:#fffdf8;border-radius:18px;padding:12px;margin-bottom:10px;box-shadow:0 3px 10px rgba(60,50,30,.1);color:#2c3e36}
.tr-of b{display:block;font-size:15px}.tr-of small{color:#6a7a72;font-size:12.5px}
.tr-of .tr-p{margin-left:auto;font-weight:900;font-size:15px;white-space:nowrap}
.tr-of:disabled{opacity:.45}
`;

// 🏅 Obiettivi (19 dic 2026, collegamento in Chiacchiere): danno il trofeo «Colibrì Coffee Road» a gradini (3 · 6 · 9)
// 🏅 Obiettivi v3 (19 dic 2026, chat di Chiacchiere): usano le cose nuove (contratti, operai, soffiare). Trofeo a gradini 3 · 6 · 9.
export const OBIETTIVI = [
  ['primo', '☀️', 'Primo giorno', 'Finisci il tuo primo giro'],
  ['tutti', '🗺️', 'Giro completo', 'Visita tutti i tuoi clienti in un giorno'],
  ['pulito', '🧽', 'Tutto pulito', 'Secchio, cassetto e fondi da almeno 3 clienti nello stesso giorno'],
  ['riparo', '🔧', 'Meccanico', 'Sistema un guasto'],
  ['nuovo', '🤝', 'Primo contratto', 'Prendi un cliente nuovo'],
  ['squadra', '👷', 'Capo squadra', 'Assumi un operaio'],
  ['stelle', '⭐', 'Cliente felice', 'Porta un cliente a 5 stelle'],
  ['soffia', '😎', 'Più bravo di loro', 'Soffia un cliente a un\'altra azienda'],
  ['mese', '🏆', 'Veterano', '30 giorni di giro'],
];

// rete = gioco con la chat (vedi js/colibri-rete.js): senza rete si gioca contro due aziende finte.
export function startColibriGiro({ onClose, onFineGiornata, chiave = 'colibri_giro_v1', rete = null, grande = true, regina = true, buoni = [] } = {}) { // buoni = buoni regalo per un'installazione gratuita della Regina (id dei regali; ognuno vale una volta sola)
  // regina = si può installare la macchina più grande (per ora solo in prova, in attesa dell'ok di Kamy)
  // grande = si può installare la macchina grande «Corista» (confermata da Kamy il 21 dic)
  if (!document.getElementById('cg2-css')) { const st = document.createElement('style'); st.id = 'cg2-css'; st.textContent = CSS; document.head.append(st); }
  const carica = () => { try { const x = JSON.parse(localStorage.getItem(chiave)); if (x?.macchine) return completa(x); } catch {} return nuovaPartita(); };
  const salva = () => { try { localStorage.setItem(chiave, JSON.stringify(s)); } catch {} };
  let s = carica();
  const root = document.createElement('div'); root.className = 'cg';
  document.body.append(root); document.body.style.overflow = 'hidden';
  const vibra = (ms) => { try { navigator.vibrate?.(ms); } catch {} };
  const attivi = () => CLIENTI.filter((c) => s.clienti.includes(c.id));
  const buono = () => buoni.find((b) => !(s.buoniUsati || []).includes(b)); // il primo buono non ancora usato
  const usaBuono = () => { const b = buono(); if (b) (s.buoniUsati ||= []).push(b); return !!b; };
  // ═══════════ IL MONDO: azienda, clienti liberi, rivali ═══════════
  let IO = 'io', inRete = false;
  const RIVALI = [{ id: 'r1', nome: 'Caffè Rossi', ico: '🔴' }, { id: 'r2', nome: 'Vending Giuliano', ico: '🔵' }];
  const nomeDi = (owner) => (s.mondo.aziende.find((a) => a.id === owner)?.nome || 'un\'altra azienda');
  const mediaMia = () => { const a = attivi(); return a.length ? a.reduce((t, x) => t + s.macchine[x.id].stelle, 0) / a.length : 3.5; };
  const liberiVicini = () => s.mondo.clienti.filter((c) => { if (c.owner) return false; const p = posDi(c); return Math.hypot(p.x - MAGAZZINO.x, p.y - MAGAZZINO.y) < 700; }).length; // 2-3 liberi in OGNI quartiere, non in tutta la città
  function applica(cambioChat = false) { // il mondo → mappa e i miei clienti
    impostaMondo(s.mondo.clienti);
    const miei = s.mondo.clienti.filter((c) => c.owner === IO).map((c) => c.id), persi = s.clienti.filter((id) => !miei.includes(id));
    for (const id of persi) { const c = C[id]; if (!cambioChat) s.avvisi.push(`📉 <b>${c?.nome || 'Un cliente'}</b> è passato a <b>${c ? nomeDi(c.owner) : '?'}</b>: «Le vostre macchine erano spesso vuote o sporche.»`);
      for (const o of s.operai) o.clienti = o.clienti.filter((x) => x !== id); }
    for (const id of miei) s.macchine[id] ||= macchinaNuova(true);
    s.clienti = miei;
  }
  function liberi() { return s.mondo.clienti.filter((c) => !c.owner).length; }
  function nuoviLiberi(quanti) { impostaMondo(s.mondo.clienti); return lottiLiberi(quanti).map((l) => generaCliente(l)); }
  function preparaLocale() {
    impostaBase(0);
    if (!s.mondo.aziende.length) s.mondo.aziende = RIVALI.map((r) => ({ ...r }));
    impostaMondo(s.mondo.clienti);
    if (!s.mondo.clienti.some((c) => c.owner === IO)) { const [l] = lottiLiberi(1); const d = generaCliente(l, { owner: IO, diff: .05 }); s.mondo.clienti.push(d);
      if (s.giorno > 1) s.avvisi.push(`📞 Per fortuna ti ha chiamato <b>${d.nome}</b>: vogliono una tua macchina. Ripartiamo da qui!`);
      impostaMondo(s.mondo.clienti); s.macchine[d.id] = macchinaNuova(); s.clienti = [d.id]; }
    for (const r of RIVALI) if (!s.mondo.clienti.some((c) => c.owner === r.id)) { impostaMondo(s.mondo.clienti);
      for (const l of lottiLiberi(4).slice(2)) { s.mondo.clienti.push(generaCliente(l, { owner: r.id, stelle: +caz(2.6, 4.2).toFixed(1) })); impostaMondo(s.mondo.clienti); break; } }
    let i = 0; for (const c of s.mondo.clienti) if (!c.owner && liberi() > 3) { c.owner = RIVALI[i++ % 2].id; c.stelle = +caz(2.6, 4.2).toFixed(1); } // sempre 2-3 liberi
    if (liberi() < 2) s.mondo.clienti.push(...nuoviLiberi(3 - liberi()));
    applica();
  }
  async function preparaRete() {
    const w = await rete.carica(), cambioChat = !!s.citta && s.citta !== rete.citta; // ho aperto il gioco da un'altra chat: è un'altra città
    const ids = new Set(w.clienti.map((c) => c.id));
    const mancanti = (cambioChat ? [] : s.clienti).filter((id) => !ids.has(id) && C[id]).map((id) => { const d = { ...C[id], owner: IO, ownerNome: s.azienda, stelle: s.macchine[id]?.stelle || 4 }; delete d.x; delete d.y;
      const v2 = CLIENTI_V2.find((x) => x.id === id); return v2 ? { ...d, x: v2.x, y: v2.y } : { ...d, lotto: C[id].lotto }; });
    s.mondo = { clienti: w.clienti, aziende: w.aziende };
    s.basi ||= {}; const prima = s.basi[rete.citta] ?? 0, z = scegliQuartiere([...w.clienti, ...mancanti], IO, s.basi[rete.citta]);
    if (z !== prima && (s.giorno > 1 || s.clienti.length)) s.avvisi.push('🏭 La tua ditta ha un <b>magazzino nuovo</b>, vicino ai tuoi clienti: meno strada da fare!');
    s.basi[rete.citta] = z; impostaBase(z); impostaMondo(s.mondo.clienti);
    if (mancanti.length) { await rete.nuovi(mancanti); s.mondo.clienti.push(...mancanti); }
    if (!s.mondo.clienti.some((c) => c.owner === IO)) { impostaMondo(s.mondo.clienti); const [l] = lottiLiberi(1); const d = generaCliente(l, { owner: IO, ownerNome: s.azienda, diff: .05 });
      await rete.nuovi([d]); s.mondo.clienti.push(d); impostaMondo(s.mondo.clienti); s.macchine[d.id] = macchinaNuova(); s.clienti = [d.id]; }
    { let n = liberiVicini() < 2 ? nuoviLiberi(3 - liberiVicini()).filter((d) => { const p = posDi(d); return Math.hypot(p.x - MAGAZZINO.x, p.y - MAGAZZINO.y) < 700; }) : []; // solo se nel quartiere c'è ancora posto
      if (!n.length && liberi() < 2) n = nuoviLiberi(3 - liberi()); if (n.length) { await rete.nuovi(n); s.mondo.clienti.push(...n); } }
    applica(cambioChat); s.citta = rete.citta;
    for (const e of await rete.eventi()) s.avvisi.push(`📣 ${e.testo}`);
  }
  async function preparaMondo() {
    if (rete && s.rete !== 'no') { try { IO = rete.io; await preparaRete(); inRete = true; salva(); return; }
      catch (e) { console.warn('Colibrì: rete non disponibile', e); inRete = false; IO = 'io'; s.avvisi.push('📡 Il gioco con la chat non è ancora attivo: per ora giochi contro due aziende finte.'); } }
    preparaLocale(); salva();
  }
  // le aziende finte (solo senza rete): ogni tanto prendono un cliente libero o ti soffiano un cliente tenuto male
  function rivaliGiorno() {
    if (inRete) return;
    for (const c of s.mondo.clienti) if (c.owner && c.owner !== IO) c.stelle = Math.max(2, Math.min(4.8, (c.stelle || 3.5) + caz(-.3, .3)));
    for (const r of RIVALI) { const lib = s.mondo.clienti.filter((c) => !c.owner);
      if (lib.length > 2 && Math.random() < .15) { const c = lib[Math.floor(Math.random() * lib.length)]; c.owner = r.id; c.stelle = +caz(2.8, 4).toFixed(1); s.avvisi.push(`🏁 <b>${r.nome}</b> si è preso ${c.nome}.`); } }
    for (const id of s.clienti) { const m = s.macchine[id], c = s.mondo.clienti.find((x) => x.id === id); if (!m || !c || m.stelle >= 3.2) continue;
      const r = RIVALI[Math.floor(Math.random() * RIVALI.length)]; const loro = s.mondo.clienti.filter((x) => x.owner === r.id), media = loro.length ? loro.reduce((t, x) => t + x.stelle, 0) / loro.length : 3.5;
      if (media > m.stelle && Math.random() < .12 + (3.2 - m.stelle) * .25) { c.owner = r.id; c.stelle = +media.toFixed(1); } }
    if (liberi() < 2) s.mondo.clienti.push(...nuoviLiberi(3 - liberi()));
    applica();
  }
  function chiediAzienda() {
    const d = document.createElement('div'); d.className = 'cg-velo';
    d.innerHTML = `<div class="cg-foglio"><h3>☕ La tua azienda</h3><p>Come si chiama la tua ditta di macchinette? La vedranno anche gli altri della chat.</p>
      <input class="cg-nome" maxlength="28" placeholder="es. Caffè ${['Bora', 'Molo', 'Faro', 'Carso'][Math.floor(Math.random() * 4)]} Service" style="width:100%;box-sizing:border-box;font-size:17px;padding:12px;border-radius:14px;border:2px solid #cdd8d2;margin:6px 0">
      <button class="cg-b" data-ok>Inizia</button></div>`;
    root.append(d); const inp = d.querySelector('input'); setTimeout(() => inp.focus(), 50);
    const ok = () => { const n = inp.value.trim().replace(/[<>]/g, ''); if (n.length < 2) { inp.style.borderColor = '#d64b3b'; return; }
      s.azienda = n; d.remove(); salva(); avvio(); };
    d.querySelector('[data-ok]').onclick = ok; inp.onkeydown = (e) => { if (e.key === 'Enter') ok(); };
  }
  function mostraAvvisi() {
    if (!s.avvisi.length) return; const lista = s.avvisi.splice(0); salva();
    const d = document.createElement('div'); d.className = 'cg-velo';
    d.innerHTML = `<div class="cg-foglio"><h3>📰 Novità in città</h3>${lista.map((t) => `<p>${t}</p>`).join('')}<button class="cg-b" data-chiudi>Ok</button></div>`;
    root.append(d); d.querySelector('[data-chiudi]').onclick = () => d.remove();
  }
  function regaloBug() { // 🎁 29 dic 2026 (Kamy): scuse per il bug dei clienti lontanissimi, 100 chicchi a tutti una volta sola (fino al 31 gennaio)
    if ((s.regali ||= []).includes('bug-29dic') || Date.now() > Date.parse('2027-02-01T00:00:00+01:00')) return;
    s.regali.push('bug-29dic'); s.chicchi += 100; s.avvisi.unshift('🛠️ <b>Bug corretto!</b> Chi arrivava da poco aveva il cliente troppo lontano e il tutorial si bloccava. Ora ogni ditta parte vicino ai suoi clienti.', '🎁 Per scusarci, ecco <b>100 chicchi</b> per te!'); salva();
  }
  async function avvio() {
    if (!s.azienda) return chiediAzienda();
    await preparaMondo(); regaloBug(); magazzino();
  }
  // ═══════════ TUTORIAL (Kamy: nello stile del giro guidato dell'app: schermo scuro, si accende solo il pezzo giusto + nuvoletta) ═══════════
  const schermo = () => (root.dataset.visita ? 'visita' : root.querySelector('.cg-mapbox') ? 'mappa' : root.querySelector('.mg') ? 'mag' : 'altro');
  const st3 = () => c3?.stato?.() || {};
  const mioPrimo = () => attivi()[0]?.id;
  const TUT = [null,
    { su: 'mag', dove: '.mg-cassa[data-p=grani]', testo: () => `Benvenuto in ${s.azienda}! 👋 Ogni mattina carichi il furgone in magazzino. Tocca la cassa del ☕ caffè (ogni pacco costa un po' di chicchi).`, fatto: () => s.furgone.grani >= 1 },
    { su: 'mag', dove: '.mg-cassa[data-p=latte]', testo: 'Bene! Ora tocca il 🥛 latte.', fatto: () => s.furgone.latte >= 1 },
    { su: 'mag', dove: '.mg-cassa[data-p=bicchieri]', testo: 'E i 🥤 bicchieri: senza bicchieri la macchina non vende niente.', fatto: () => s.furgone.bicchieri >= 1 },
    { su: 'mag', dove: '.mg-van', avanti: true, testo: 'Questo è il furgone: ogni pacco occupa dei posti. Se hai sbagliato, tocca un pacco nel furgone e lo togli (i chicchi tornano). La 📋 Lavagna ti dice come sono messi i clienti.' },
    { su: 'mag', dove: '[data-a=parti]', testo: 'Tutto pronto: tocca 🚐 Parti. Da adesso l\'orologio corre (durante il tutorial è fermo, tranne quando guidi).', fatto: () => schermo() !== 'mag' },
    { su: 'mappa', dove: () => `.cg-pin[data-c="${mioPrimo()}"]`, testo: 'Questo è il tuo cliente. Toccalo: il furgone ci va seguendo le strade.', fatto: () => g?.viaggio || schermo() === 'visita' },
    { su: 'mappa', dove: '.cg-mapbox', buco: true, avanti: true, testo: 'Mentre guidi puoi trascinare la mappa col dito. Se un cliente ti chiama, tocca un altro posto e il furgone cambia strada.', fatto: () => schermo() === 'visita' },
    { su: 'visita', dove: '.vs-scena', testo: 'Sei arrivato! In mano hai le 🔑 chiavi: tocca lo sportello di SOTTO, poi quello di SOPRA, per aprirli.', fatto: () => st3().su && st3().giu, prima: () => { if (attrezzo !== 'chiavi') { attrezzo = 'chiavi'; aggiornaAttrezzi(); } } },
    { su: 'visita', dove: '.vs-kpi', avanti: true, testo: 'Qui in alto vedi tutto: quanto caffè, latte, bicchieri… c\'è nella macchina e 🚐 quanto ne hai nel furgone. Sotto: secchio, fondi, cassetto, incasso. Quello in rosso è da fare.' },
    { su: 'visita', dove: '.vs-at[data-p=mano]', testo: 'Prendi la ✋ mano.', fatto: () => attrezzo === 'mano' },
    { su: 'visita', dove: '.vs-scena', nv: 'giu', testo: 'Tocca la parte GRIGIA della cupola, in cima alla macchina: scorre sopra il vetro e apre il buco del caffè.', fatto: () => st3().cupola },
    { su: 'visita', dove: '.vs-scena', nv: 'giu', testo: 'Ora TIENI PREMUTO sul caffè per versarlo. Guarda il numero ☕ in alto: fermati prima del massimo, sennò sbordi e sporchi!', fatto: () => g?.visitati[root.dataset.visita]?.caricato.grani && !versa },
    { su: 'visita', dove: '.vs-scena', nv: 'giu', buco: true, avanti: true, testo: 'Il 🥛 latte e il 🍫 cioccolato: tocca il coperchio GRANDE sul tetto e tieni premuto nel buco. Il 🍋 tè: coperchio piccolo. I 🥤 bicchieri: tocca le colonne sullo sportello. Lo 🍬 zucchero: apri l\'aletta a sinistra.' },
    { su: 'visita', dove: '.vs-at[data-p=chiavi]', testo: 'Finito? Riprendi le 🔑 chiavi.', fatto: () => attrezzo === 'chiavi' },
    { su: 'visita', dove: '.vs-scena', testo: 'Chiudi lo sportello di sopra e quello di sotto. (Se avevi messo la 🔌 chiavetta, toglila prima!)', fatto: () => !st3().su && !st3().giu },
    { su: 'visita', dove: '[data-a=esciVisita]', testo: 'Tocca «Riparti →».', fatto: () => schermo() !== 'visita' },
    { su: 'mappa', dove: () => { const q = nodo(g?.pos || 'magazzino'), c = CLIENTI.filter((x) => !x.owner && !s.clienti.includes(x.id)).sort((a, b) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y))[0]; return c ? `.cg-pin[data-c="${c.id}"]` : null; }, avanti: true,
      testo: 'I posti col 🔒 sono clienti LIBERI: chi della chat arriva prima se li prende (paghi la macchina). Quelli «di …» sono di altre aziende: se li tengono male, glieli puoi soffiare!' },
    { su: 'mappa', dove: '[data-a=rientra]', testo: 'Per oggi basta: tocca 🏁 Rientra. Più presto rientri, più chicchi guadagni. Buon lavoro! ☕', fatto: () => schermo() !== 'mappa' || g?.viaggio?.a === 'magazzino' },
  ];
  let tutEl = null, tutPasso = -1, tutTimer = null;
  function tutChiudi() { tutEl?.remove(); tutEl = null; tutPasso = -1; }
  function tutGira() { // controlla ogni poco a che punto sei
    if (!s.tut || !TUT[s.tut]) return tutChiudi();
    const p = TUT[s.tut];
    if (p.fatto?.()) { s.tut = s.tut + 1 < TUT.length ? s.tut + 1 : 0; salva(); tutChiudi(); return; }
    if (schermo() !== p.su || root.querySelector('.cg-velo')) return tutChiudi();
    if (tutPasso !== s.tut) { tutPasso = s.tut; p.prima?.(); tutDisegna(p); }
    tutPosiziona(p);
  }
  function tutDisegna(p) {
    tutEl?.remove(); tutEl = document.createElement('div'); tutEl.className = 'cgt';
    tutEl.innerHTML = `${'<div class="cgt-buio"></div>'.repeat(4)}<div class="cgt-anello"></div><div class="cgt-nuvola" role="dialog"><div class="cgt-conta">${s.tut} di ${TUT.length - 1}</div>
      <p class="cgt-testo">${typeof p.testo === 'function' ? p.testo() : p.testo}</p><div class="cgt-riga"><button class="cgt-salta" data-t="salta">Salta</button>
      ${p.avanti ? `<button class="cgt-avanti" data-t="avanti">${s.tut === TUT.length - 1 ? 'Fatto! 🎉' : 'Avanti ›'}</button>` : '<span class="cgt-dito">👆 Toccalo</span>'}</div></div>`;
    tutEl.addEventListener('click', (e) => { const t = e.target.closest('[data-t]')?.dataset.t; if (!t) return; e.stopPropagation();
      if (t === 'salta') { s.tut = 0; s.visto = true; } else s.tut = s.tut + 1 < TUT.length ? s.tut + 1 : 0; salva(); tutChiudi(); tutGira(); });
    tutEl.classList.toggle('cgt-blocca', !!p.avanti && !p.buco); root.append(tutEl);
  }
  function tutPosiziona(p) {
    if (!tutEl) return; const W = innerWidth, H = innerHeight, [b0, b1, b2, b3] = tutEl.querySelectorAll('.cgt-buio'), an = tutEl.querySelector('.cgt-anello'), nv = tutEl.querySelector('.cgt-nuvola');
    const sel = typeof p.dove === 'function' ? p.dove() : p.dove, el = sel && root.querySelector(sel);
    const at = (e, x, y, w, h) => Object.assign(e.style, { left: x + 'px', top: y + 'px', width: Math.max(0, w) + 'px', height: Math.max(0, h) + 'px' });
    if (el?.dataset.c && !g?.viaggio && C[el.dataset.c]) { const m = root.querySelector('.cg-mapbox')?.getBoundingClientRect(), q = el.getBoundingClientRect(), c = C[el.dataset.c]; // il posto indicato è fuori dallo schermo: ci porto la mappa (prima il tutorial si bloccava qui)
      if (m && (q.top < m.top || q.bottom > m.bottom || q.left < m.left || q.right > m.right)) centra(c.x, c.y, 1); }
    if (!el) { at(b0, 0, 0, W, H); [b1, b2, b3].forEach((b) => at(b, 0, 0, 0, 0)); an.style.display = 'none';
      nv.style.left = Math.max(12, (W - nv.offsetWidth) / 2) + 'px'; nv.style.top = Math.max(12, (H - nv.offsetHeight) / 2) + 'px'; nv.dataset.freccia = ''; return; }
    const r = el.getBoundingClientRect(), x = Math.max(0, r.left - 6), y = Math.max(0, r.top - 6), x2 = Math.min(W, r.right + 6), y2 = Math.min(H, r.bottom + 6);
    at(b0, 0, 0, W, y); at(b1, 0, y2, W, H - y2); at(b2, 0, y, x, y2 - y); at(b3, x2, y, W - x2, y2 - y);
    an.style.display = ''; at(an, x, y, x2 - x, y2 - y);
    const nh = nv.offsetHeight, nw = nv.offsetWidth, grande = y2 - y > H * .45; // pezzo grande (la macchina): nuvoletta sopra, dentro
    let top, freccia; if (grande) { top = p.nv === 'giu' ? y2 - nh - 60 : Math.max(12, y + 10); freccia = ''; } else if (H - y2 > y) { top = Math.min(H - nh - 12, y2 + 14); freccia = 'su'; } else { top = Math.max(12, y - nh - 14); freccia = 'giu'; }
    nv.style.top = top + 'px'; const cx = (x + x2) / 2; nv.style.left = Math.min(W - nw - 12, Math.max(12, cx - nw / 2)) + 'px';
    nv.dataset.freccia = freccia; nv.style.setProperty('--fx', Math.min(nw - 22, Math.max(22, cx - parseFloat(nv.style.left))) + 'px');
  }
  tutTimer = setInterval(tutGira, 250);
  function tutMostra() {} // (vecchio tutorial: ora fa tutto tutGira)
  function tut() {}
  const coperto = (id) => s.operai.find((o) => o.clienti.includes(id));
  let timer = null, g = null, c3 = null, versa = null;
  const musica = creaMusica();

  function chiudi() { clearInterval(tutTimer); tutChiudi(); musica.chiudi(); clearInterval(timer); clearInterval(versa); c3?.distruggi(); salva(); root.remove(); document.body.style.overflow = ''; onClose?.(); }
  function hud(titolo, sotto, extra = '', mini = false) {
    return `<div class="cg-hud ${mini ? 'cg-hud-mini' : ''}"><button class="cg-x" data-a="esci" aria-label="Chiudi">✕</button>
      <div><b>${titolo}</b>${sotto ? `<small>${sotto}</small>` : ''}</div><div class="cg-sp"></div>${extra}<button class="cg-pill" data-a="muto" aria-label="Musica">${musica.eMuto() ? '🔇' : '🎵'}</button><span class="cg-pill">${CHICCO} <span class="cg-ch">${s.chicchi}</span></span></div>`;
  }
  const casOccupate = () => TUTTI.reduce((t, p) => t + Math.ceil(s.furgone[p.id] - .05) * p.caselle, 0);
  const colore = (gg) => (gg <= 1 ? 'cg-r' : gg <= 5 ? 'cg-g' : 'cg-v');
  function avviso(html, ms = 3200) {
    const a = document.createElement('div'); a.className = 'cg-avviso cg-via'; a.innerHTML = html; root.append(a);
    requestAnimationFrame(() => a.classList.remove('cg-via'));
    setTimeout(() => { a.classList.add('cg-via'); setTimeout(() => a.remove(), 400); }, ms);
  }
  function piu(testo, el) {
    const r = el?.getBoundingClientRect?.() || { left: innerWidth / 2, top: 120, width: 0 };
    const d = document.createElement('div'); d.className = 'cg-piu'; d.textContent = testo;
    d.style.left = r.left + r.width / 2 - 20 + 'px'; d.style.top = r.top + 'px'; document.body.append(d); setTimeout(() => d.remove(), 1000);
  }
  function stima(c) { const m = s.macchine[c.id];
    return Object.fromEntries(PRODOTTI.map((p) => [p.id, Math.max(0, m.noto.liv[p.id] - c.c[p.id] * m.noto.giorniFa)])); }
  function barre(m, liv) {
    return `<div class="cg-barre">${PRODOTTI.map((p) => { const v = liv[p.id], cap = capDi(m, p.id), pc = Math.min(100, (v / cap) * 100);
      return `<div class="cg-bar ${v <= .05 ? 'cg-vuoto' : ''}" data-liv="${p.id}" title="${p.nome}"><i style="height:${pc}%;background:${p.colore}"></i><span>${p.icona}</span></div>`; }).join('')}</div>`;
  }
  const stelle = (m) => `<span class="cg-stelle">${'★'.repeat(Math.round(m.stelle))}${'☆'.repeat(5 - Math.round(m.stelle))}</span>`;

  // ═══════════ 1. MAGAZZINO (scena) ═══════════
  function magazzino() {
    musica.suona('ditta');
    clearInterval(timer); c3?.distruggi(); c3 = null; delete root.dataset.visita;
    const casse = (lista) => lista.map((id) => { const p = P[id];
      return `<button class="mg-cassa" data-a="piu" data-p="${id}"><span class="mg-dietro"></span><span class="mg-box">${p.icona}</span>
        <span class="mg-tag">${CHICCO.replace(/16/g, '11')} ${PREZZO[id]}</span><span class="mg-et">${p.nome}</span></button>`; }).join('');
    root.innerHTML = hud(`${s.azienda || 'Magazzino'} · giorno ${s.giorno}${inRete ? ' 🌐' : ''}`, '', '', true) + `
    <div class="mg">
      <div class="mg-agenda">${[...attivi()].sort((a, b) => s.macchine[a.id].incasso - s.macchine[b.id].incasso).map((c) => {
        const gg = s.macchine[c.id].incasso; return `<span class="cg-chip ${colore(gg)}">💶 ${c.icona} ${gg <= 0 ? 'OGGI' : gg === 1 ? 'domani' : gg + ' gg'}</span>`; }).join('')}</div>
      <div class="mg-scaff">
        <div class="mg-ripiano">${casse(['grani', 'latte', 'cioc', 'te'])}</div>
        <div class="mg-ripiano">${casse(['zucchero', 'bicchieri', 'palette'])}<button class="mg-cassa" data-a="chiavetta"><span class="mg-box" style="background:linear-gradient(#f6d64a,#e0b52a)">🔌</span>
          <span class="mg-tag">${CHICCO.replace(/16/g, '11')} ${COSTO_CHIAVETTA}</span><span class="mg-et">Chiavetta · ne hai <b class="mg-nch">${s.chiavette}</b></span></button></div>
      </div>
      ${s.clienti.some((id) => (s.macchine[id]?.tipo || 'colibri') !== 'colibri') ? `<div class="mg-scaff" style="margin-top:26px"><div class="mg-ripiano">${casse(['ginseng', 'orzo', 'deca'])}</div>${s.clienti.some((id) => s.macchine[id]?.tipo === 'bianchi') ? `<div class="mg-ripiano">${casse(['topping', 'sciroppo', 'carta', 'coperchi'])}</div><div class="mg-ripiano">${casse(['biscotti'])}</div>` : ''}</div>` : ''}
      <div class="mg-van"><div class="mg-carro"><span class="mg-anta sx"></span><span class="mg-anta dx"></span><div class="mg-vano"></div></div>
        <div class="mg-ruote"><i></i><i></i></div><div class="mg-info"></div></div>
    </div>
    <div class="mg-bar"><button class="cg-b cg-sec" data-a="lavagna">📋 Lavagna</button><button class="cg-b cg-oro" data-a="ufficio">🏢 Ufficio</button><button class="cg-b cg-big" data-a="parti">🚐 Parti</button></div>`;
    disegnaFurgone(); tutMostra();
    if (!s.visto && !s.tut) { s.visto = true; salva(); aiutoGioco(); }
    mostraAvvisi();
  }
  function disegnaFurgone() { // aggiorna solo il furgone: la pagina non si muove
    const vano = root.querySelector('.mg-vano'); if (!vano) return;
    const occ = casOccupate(); let html = '';
    for (const p of TUTTI) for (let i = 0; i < Math.ceil(s.furgone[p.id] - .05); i++)
      html += `<button class="mg-pacco ${p.caselle > 1 ? 'lungo' : ''}" data-a="meno" data-p="${p.id}" style="background:${p.colore}">${p.icona}</button>`;
    for (let i = occ; i < s.caselle; i++) html += '<span class="mg-slot"></span>';
    vano.innerHTML = html;
    root.querySelector('.mg-info').innerHTML = `Furgone: <b>${occ}/${s.caselle}</b> posti · tocca un pacco per toglierlo${s.chiavette ? '' : '<br>⚠️ Non hai la chiavetta!'}`;
    root.querySelectorAll('.mg-cassa[data-a="piu"]').forEach((b) => { b.disabled = occ + P[b.dataset.p].caselle > s.caselle || s.chicchi < PREZZO[b.dataset.p]; });
    const ch = root.querySelector('[data-a="chiavetta"]'); if (ch) ch.disabled = s.chicchi < COSTO_CHIAVETTA;
    root.querySelectorAll('.cg-ch').forEach((x) => (x.textContent = s.chicchi));
    if (s.tut === 1 && s.furgone.grani >= 1 && s.furgone.bicchieri >= 1) tut(1, 2); const n = root.querySelector('.mg-nch'); if (n) n.textContent = s.chiavette;
  }
  function vola(da, icona) { // il pacco vola dalla cassa al furgone
    const vano = root.querySelector('.mg-vano'); if (!da || !vano) return;
    const r1 = da.getBoundingClientRect(), r2 = vano.getBoundingClientRect(), v = document.createElement('div');
    v.className = 'mg-vola'; v.textContent = icona; v.style.left = r1.left + r1.width / 2 - 14 + 'px'; v.style.top = r1.top + 20 + 'px'; document.body.append(v);
    requestAnimationFrame(() => { v.style.transform = `translate(${r2.left + r2.width / 2 - r1.left - r1.width / 2}px,${r2.top + 30 - r1.top - 20}px) scale(.6)`; v.style.opacity = .3; });
    setTimeout(() => v.remove(), 470);
  }
  function lavagna() {
    const d = document.createElement('div'); d.className = 'cg-velo';
    d.innerHTML = `<div class="cg-foglio" style="background:#3a2a1c;padding:12px"><h3 style="color:#fff;padding:4px">📋 Lavagna dei clienti · stima di oggi</h3>
      ${attivi().map((c) => { const m = s.macchine[c.id], op = coperto(c.id); return `<div class="lv" style="margin-bottom:8px"><div class="cg-cli"><div class="cg-ico">${c.icona}</div><div style="flex:1"><h4>${c.nome}</h4>
        <small>Visto ${m.noto.giorniFa <= 1 ? 'ieri' : `${m.noto.giorniFa} giorni fa`} · ${stelle(m)}${m.tipo === 'solista' ? ` · ${GRANDE.nome}` : m.tipo === 'bianchi' ? ` · ${BIG.nome}` : ''}${op ? ` · 👷 ${op.nome}` : ''}</small></div></div>${barre(m, stima(c))}</div>`; }).join('')}
      <button class="cg-b" style="width:100%" data-chiudi>Chiudi</button></div>`;
    root.append(d); d.querySelector('[data-chiudi]').onclick = () => d.remove();
  }
  function aiutoGioco() {
    const d = document.createElement('div'); d.className = 'cg-velo';
    d.innerHTML = `<div class="cg-foglio"><h3>☕ Colibrì Coffee Road</h3>
      <p>Sei un caricatore di macchinette. Ogni giorno:</p>
      <p><b>1. Magazzino</b> · tocca le casse per caricare il furgone. La 📋 lavagna ti dice come sono messi i clienti.</p>
      <p><b>2. Giro</b> · dalle 8:00 alle 12:30 il tempo non si ferma. I posti con il 🔒 sono clienti nuovi da convincere.</p>
      <p><b>3. Macchina</b> · scegli l'attrezzo in basso (🔑 chiavi, 🔌 chiavetta, 🖌️ pennello, 🗑️ sacco, ✋ mano) e tocca il pezzo giusto. Tieni premuto per versare.</p>
      <p><b>4. Guasti</b> · con la chiavetta fai le bevande di prova e capisci cos'ha.</p>
      <p><b>5. Ufficio</b> · coi chicchi compri un furgone più grande e assumi operai.</p>
      <p><b>La merce costa chicchi</b> (te li ridanno se la togli dal furgone). Porta sempre una chiavetta: e toglila prima di chiudere!</p>
      <p><b>Niente è obbligatorio</b>, ma quello che salti lo ritrovi peggio. E chiudi sempre la macchina!</p>
      <button class="cg-b" data-chiudi>Ho capito</button></div>`;
    root.append(d); d.querySelector('[data-chiudi]').onclick = () => d.remove();
  }

  // ═══════════ UFFICIO ═══════════
  let tabUff = 'furgone';
  function ufficio() {
    const prossimo = FURGONI.find(([cas]) => cas > s.caselle);
    const corpo = {
      furgone: `<div class="cg-card" style="text-align:center"><div style="font-size:52px">🚐</div><b>Il tuo furgone: ${s.caselle} posti</b>
        ${prossimo ? `<p style="color:#6a7a72;margin:6px 0 10px">Il prossimo ne ha <b>${prossimo[0]}</b>: più merce, meno ritorni al magazzino.</p>
        <button class="cg-b" data-a="compraFurgone" ${s.chicchi < prossimo[1] ? 'disabled' : ''}>Compralo · ${CHICCO} ${prossimo[1]}</button>` : '<p>Hai già il furgone più grande!</p>'}</div>`,
      operai: `<div class="cg-card" style="color:#6a7a72;font-size:14px">Un operaio fa il giro al posto tuo da <b>2 clienti</b>: carica tutto (la <b>merce la paghi tu</b>), pulisce, fa l'incasso (tiene il 30%) e sistema i guasti semplici. <b>Non lavorano tutti uguale</b>: sulla Colibrì vanno bene tutti, sulle macchine grandi chi è meno bravo dimentica qualcosa.</div>
        ${OPERAI.map((o) => { const h = s.operai.find((x) => x.id === o.id);
          if (!h) return `<div class="cg-card cg-riga"><span style="font-size:34px">${o.ico}</span><div class="cg-nm">${o.nome}<small>${'★'.repeat(Math.round(o.brav * 4) + 1)}${'☆'.repeat(4 - Math.round(o.brav * 4))} · ${o.paga} chicchi al giorno</small></div>
            <button class="cg-b" data-a="assumi" data-p="${o.id}" ${s.chicchi < o.costo ? 'disabled' : ''}>${CHICCO} ${o.costo}</button></div>`;
          return `<div class="cg-card"><div class="cg-riga"><span style="font-size:34px">${o.ico}</span><div class="cg-nm">${o.nome}<small>${'★'.repeat(Math.round(o.brav * 4) + 1)}${'☆'.repeat(4 - Math.round(o.brav * 4))} · ${o.paga} al giorno · copre ${h.clienti.length}/2 · tocca per assegnare</small></div></div>
            <div style="margin-top:6px">${attivi().map((c) => { const altro = coperto(c.id); const on = h.clienti.includes(c.id);
              return `<button class="uf-chip ${on ? 'on' : ''}" data-a="assegna" data-p="${o.id}" data-c="${c.id}" ${(!on && (altro || h.clienti.length >= 2)) ? 'disabled' : ''}>${c.icona} ${c.nome}</button>`; }).join('')}</div></div>`; }).join('')}`,
      macchine: `<div class="cg-card" style="color:#6a7a72;font-size:14px;${regina ? '' : 'display:none'}">${buono() ? '🎁 <b>Hai un buono per un\'installazione gratuita della ' + BIG.nome + '!</b> Scegli tu da quale cliente: qui sotto, oppure da un cliente nuovo quando lo convinci.<br><br>' : ''}👑 La <b>${BIG.nome}</b> (idea di Andrea, il manutentore) è la più costosa: un armadio a sportello unico. Tiene <b>più del doppio</b> (ci vai meno volte), <b>vende il 50% in più</b> e ha ginseng, decaffeinato e gli accessori: 🍡 topping, 🍯 sciroppi, 🥡 bicchieri XL di carta coi 🧢 coperchi, 🍪 biscotti e bustine del tè. Però <b>i mixer si intasano spesso</b>.</div><div class="cg-card" style="color:#6a7a72;font-size:14px">La <b>${GRANDE.nome}</b> è la macchina grande: alta, nera, col tetto che si alza. Tiene il <b>60% di merce in più</b>, <b>vende il 30% in più</b> e ha un <b>quarto bussolotto</b> per ginseng, orzo o decaffeinato: <b>la polvere la scegli quando la installi</b>. Puoi anche tornare alla Colibrì. La merce che c'è dentro resta.</div>
        ${attivi().map((c) => { const m = s.macchine[c.id]; return `<div class="cg-card cg-riga"><span style="font-size:28px">${c.icona}</span><div class="cg-nm">${c.nome}<small>${m.tipo === 'bianchi' ? `👑 ${BIG.nome}` : m.tipo === 'solista' ? `⬛ ${GRANDE.nome}${m.extraTipo ? ` · ${P[m.extraTipo].icona} ${P[m.extraTipo].nome}` : ''}` : '🐦 Colibrì'}</small></div>
          <div style="display:grid;gap:6px">${m.tipo !== 'solista' && m.tipo !== 'bianchi' ? `<button class="cg-b" data-a="grande" data-c="${c.id}" ${s.chicchi < GRANDE.costo ? 'disabled' : ''}>⬆️ ${GRANDE.nome} ${CHICCO} ${GRANDE.costo}</button>` : ''}
            ${regina && m.tipo !== 'bianchi' ? (buono() ? `<button class="cg-b cg-oro" data-a="regina" data-c="${c.id}">🎁 ${BIG.nome} GRATIS col buono</button>` : `<button class="cg-b cg-oro" data-a="regina" data-c="${c.id}" ${s.chicchi < BIG.costo ? 'disabled' : ''}>⬆️ ${BIG.nome} ${CHICCO} ${BIG.costo}</button>`) : ''}
            ${m.tipo === 'solista' || m.tipo === 'bianchi' ? `<button class="cg-b cg-sec" data-a="piccola" data-c="${c.id}" ${s.chicchi < GRANDE.giu ? 'disabled' : ''}>⬇️ Colibrì ${CHICCO} ${GRANDE.giu}</button>` : ''}</div></div>`; }).join('')}`,
      obiettivi: `<div class="cg-card">${OBIETTIVI.map(([k, ico, nome, desc]) => `<div class="cg-ob ${s.obiettivi.includes(k) ? 'cg-ok' : ''}"><span>${s.obiettivi.includes(k) ? ico : '🔒'}</span><div><b>${nome}</b><small>${desc}</small></div></div>`).join('')}</div>
        <div class="cg-card" style="text-align:center"><button class="cg-b cg-sec" data-a="aiuto">❓ Come si gioca</button>${s.record ? `<div style="margin-top:8px;color:#6a7a72">🏆 Record di una giornata: <b>${s.record}</b> chicchi</div>` : ''}</div>`,
    };
    const tab = (k, t) => `<button class="uf-tab ${tabUff === k ? 'on' : ''}" data-a="tabUff" data-p="${k}">${t}</button>`;
    root.innerHTML = hud('🏢 Ufficio', 'Spendi i chicchi per crescere') + `
      <div class="uf-tabs">${tab('furgone', '🚐 Furgone')}${tab('operai', '👷 Operai')}${grande ? tab('macchine', '☕ Macchine') : ''}${tab('obiettivi', `🏅 ${OBIETTIVI.filter(([o]) => s.obiettivi.includes(o)).length}/${OBIETTIVI.length}`)}</div>
      <div class="cg-corpo" style="background:#fffdf8;padding-top:14px">${corpo[tabUff]}</div>
      <div class="cg-fondo"><button class="cg-b" data-a="magazzino">⬅️ Torna al magazzino</button></div>`;
  }

  // ═══════════ 2. GIRO (mappa con le strade) ═══════════
  function iniziaGiro() {
    tut(2, 3); tut(1, 3);
    const chiamate = [];
    for (const c of attivi()) { if (coperto(c.id)) continue;
      const m = s.macchine[c.id], vuoto = PRODOTTI.find((p) => m.liv[p.id] <= .05);
      if (m.guasto && m.giorniGuasto >= 1) { chiamate.push({ id: c.id, quando: INIZIO + Math.round(caz(5, 45)), cosa: 'guasto', fatta: false }); continue; }
      if (vuoto) { chiamate.push({ id: c.id, quando: INIZIO + Math.round(caz(15, 90)), cosa: vuoto.nome, fatta: false }); continue; }
      // finisce qualcosa durante la mattina? allora chiamano quando finisce (la mattina consuma circa metà del giorno)
      let quando = Infinity, cosa = null; for (const p of PRODOTTI) { const t = INIZIO + m.liv[p.id] / (C[c.id].c[p.id] * .5 || 1e-9) * 270; if (t < quando) { quando = t; cosa = p.nome; } }
      if (quando < FINE) chiamate.push({ id: c.id, quando: Math.round(quando), cosa, fatta: false }); }
    // Kamy: dopo un certo orario si rientra per forza. Più clienti hai da fare, più tempo hai (circa 45′ a cliente).
    const daFare = attivi().filter((c) => !coperto(c.id)).length, fine = INIZIO + Math.max(240, Math.min(360, 120 + 50 * daFare)); // Kamy 20 dic: almeno fino alle 12 (prima 11)
    g = { fine, t: INIZIO, pos: 'magazzino', visitati: {}, viaggio: null, chiamate, aperte: [], lasciate: {}, daChiudere: {}, chicchiOggi: 0, note: [], cam: null, mossoA: 0 };
    salva(); mappa(); avviaTimer();
  }
  const nodo = (id) => (id === 'magazzino' ? MAGAZZINO : C[id]);
  function avviaTimer() {
    clearInterval(timer);
    timer = setInterval(() => {
      if (!g) return;
      if (s.tut && !g.viaggio) return; // durante il tutorial l'orologio è fermo (tranne in viaggio)
      if (root.querySelector('.cg-guida')) return; // e anche mentre leggi la guida del guasto
      g.t += 0.1 / SEC_PER_MIN * (g.viaggio && s.veloce ? 5 : 1); // ⏩ idea di Andrea (manutentore): in viaggio il tempo può correre ×5
      for (const ch of g.chiamate) if (!ch.fatta && g.t >= ch.quando && !g.visitati[ch.id]) {
        ch.fatta = true; const seconda = !!ch.seconda; s.macchine[ch.id].stelle = Math.max(1, s.macchine[ch.id].stelle - (seconda ? .25 : .5)); g.chicchiOggi -= seconda ? 3 : 5; // Kamy 20 dic: malus più leggeri (prima −10/−5 e −1/−0.5 stelle)
        g.note.push(`📞 ${C[ch.id].nome} ${seconda ? 'ha richiamato, arrabbiato' : 'ha chiamato'}: ${ch.cosa === 'guasto' ? 'macchina guasta' : 'finito ' + ch.cosa.toLowerCase()} (−${seconda ? 3 : 5})`);
        const cosa = ch.cosa.toLowerCase(), frasi = cosa === 'guasto' ? (seconda ? ['La macchina è ancora ferma! Qui non si vive senza caffè!', 'Sono di nuovo io: la macchina NON funziona!']
          : (s.macchine[ch.id].guasto === 'gettoniera' ? ['Metto la moneta e mi torna indietro! Non prende i soldi!', 'La gettoniera è bloccata, non si può prendere niente!'] : [`La macchina non va da ${s.macchine[ch.id].giorniGuasto > 1 ? s.macchine[ch.id].giorniGuasto + ' giorni' : 'ieri'}!`, 'Guardi che la macchina è rotta, venga a vedere!'])) : seconda ? [`Ancora niente?! Qui senza ${cosa} la gente si lamenta!`, `Sono di nuovo io. Il ${cosa}… quando arriva?`, `Guardi che chiamo la ditta, eh! Manca ${cosa}!`]
          : [`Scusi, è finito ${cosa}. Si sbriga?`, `La macchina non dà più ${cosa}, qui sono tutti nervosi.`, `Ma possibile? Di nuovo senza ${cosa}!`];
        avviso(`📞 <b>${C[ch.id].nome}</b>: «${frasi[Math.floor(Math.random() * frasi.length)]}»`, 4200); vibra([80, 60, 80, 60, 80]); aggiornaPin();
        if (!seconda) g.chiamate.push({ id: ch.id, cosa: ch.cosa, quando: g.t + 40, fatta: false, seconda: true }); }
      if (!g.avvisato && g.t >= g.fine - 30) { g.avvisato = true; avviso(`⏰ Alle <b>${ora(g.fine)}</b> si rientra in ditta per forza: organizzati!`, 4200); vibra([40, 40, 40]); }
      for (const a of g.aperte) if (!a.fatta && g.t >= a.quando) macchinaAperta(a);
      if (g.viaggio) {
        const v = g.viaggio, k = Math.min(1, (g.t - v.partenza) / v.durata), p = puntoA(v.pc, k);
        mettiVan(p.x, p.y, p.dx);
        if (performance.now() - g.mossoA > 2500) centra(p.x, p.y, .18);
        if (k >= 1) { g.pos = v.a; g.viaggio = null; root.querySelector('.cg-rotta')?.setAttribute('points', '');
          if (v.a === 'magazzino') return fineGiornata(); return s.clienti.includes(v.a) ? visita(v.a) : trattativa(v.a); }
      }
      const el = root.querySelector('.cg-ora'); if (el) { el.textContent = `🕗 ${ora(g.t)}`; el.style.background = g.t >= g.fine - 30 ? 'rgba(214,75,59,.85)' : ''; }
      if (g.t >= g.fine && !g.finito) { g.finito = true; avviso(`⏰ Sono le ${ora(g.fine)}: rientro obbligatorio in ditta!`, 4000);
        if (root.dataset.visita) lasciaVisita(root.dataset.visita); vai('magazzino', true); }
    }, 100);
  }
  function stockHTML() { return `<div class="cg-stock">${TUTTI.filter((p) => P[p.id] && (PRODOTTI.includes(p) || s.furgone[p.id] > .05)).map((p) => `<span>${p.icona} ${num(s.furgone[p.id])}</span>`).join('')}</div>`; }
  let scala = 1;
  function mappa() {
    musica.suona('guida');
    delete root.dataset.visita; c3?.distruggi(); c3 = null;
    root.innerHTML = hud(`Giorno ${s.giorno} · Il giro`, 'Trascina la mappa · tocca un posto per andarci', '<span class="cg-pill cg-ora"></span>') + `
      <div class="cg-mapbox"><div class="cg-mondo">${mappaSVG()}<div class="cg-pins"></div><div class="cg-van">${FURGONE_SVG}</div></div>
        <button class="cg-centra" data-a="centra" aria-label="Vai al furgone">🚐</button>
        <button class="cg-centra cg-x5 ${s.veloce ? 'on' : ''}" data-a="veloce" aria-label="Viaggio veloce">${s.veloce ? '⏩ ×5' : '▶️ ×1'}</button></div>
      ${stockHTML()}
      <div class="cg-fondo" style="position:relative;background:#f6f0e4"><button class="cg-b cg-sec" data-a="rientra">🏁 Rientra in magazzino</button></div>`;
    root.querySelector('.cg-ora').textContent = `🕗 ${ora(g.t)}`;
    const box = root.querySelector('.cg-mapbox'), mondo = root.querySelector('.cg-mondo');
    scala = Math.max(box.clientWidth / 560, box.clientHeight / MONDO.h);
    mondo.style.width = MONDO.w * scala + 'px'; mondo.style.height = MONDO.h * scala + 'px';
    aggiornaPin();
    const p = g.viaggio ? puntoA(g.viaggio.pc, Math.min(1, (g.t - g.viaggio.partenza) / g.viaggio.durata)) : nodo(g.pos);
    mettiVan(p.x, p.y, 1); centra(p.x, p.y, 1);
    if (g.viaggio) disegnaRotta(g.viaggio.pc);
    tutMostra();
    // trascinare la mappa
    let x0 = null, y0 = 0, c0 = null; g.trasc = false;
    box.addEventListener('pointerdown', (e) => { x0 = e.clientX; y0 = e.clientY; c0 = { ...g.cam }; g.trasc = false; });
    box.addEventListener('pointermove', (e) => { if (x0 === null) return; const dx = e.clientX - x0, dy = e.clientY - y0;
      if (!g.trasc && Math.hypot(dx, dy) > 8) g.trasc = true;
      if (g.trasc) { g.mossoA = performance.now(); g.cam = { x: c0.x - dx, y: c0.y - dy }; applicaCam(); } });
    const fine = () => { x0 = null; setTimeout(() => { if (g) g.trasc = false; }, 0); };
    box.addEventListener('pointerup', fine); box.addEventListener('pointercancel', fine);
    box.addEventListener('click', (e) => { if (g?.trasc) { e.stopPropagation(); e.preventDefault(); } }, true);
  }
  function applicaCam() {
    const box = root.querySelector('.cg-mapbox'), mondo = root.querySelector('.cg-mondo'); if (!box || !mondo || !g.cam) return;
    const maxX = Math.max(0, MONDO.w * scala - box.clientWidth), maxY = Math.max(0, MONDO.h * scala - box.clientHeight);
    g.cam.x = Math.max(0, Math.min(maxX, g.cam.x)); g.cam.y = Math.max(0, Math.min(maxY, g.cam.y));
    mondo.style.transform = `translate(${-g.cam.x}px,${-g.cam.y}px)`;
  }
  function centra(x, y, morbido = 1) {
    const box = root.querySelector('.cg-mapbox'); if (!box) return;
    const vx = x * scala - box.clientWidth / 2, vy = y * scala - box.clientHeight / 2;
    g.cam = g.cam ? { x: g.cam.x + (vx - g.cam.x) * morbido, y: g.cam.y + (vy - g.cam.y) * morbido } : { x: vx, y: vy }; applicaCam();
  }
  function mettiVan(x, y, dx) { const v = root.querySelector('.cg-van'); if (!v) return; v.style.left = x * scala + 'px'; v.style.top = y * scala + 'px'; if (Math.abs(dx) > .01) v.classList.toggle('sx', dx < 0); }
  function disegnaRotta(pc) { root.querySelector('.cg-rotta')?.setAttribute('points', pc.pts.map((p) => p.join(',')).join(' ')); }
  function aggiornaPin() {
    const box = root.querySelector('.cg-pins'); if (!box) return;
    box.innerHTML = [...CLIENTI, MAGAZZINO].map((c) => {
      const mio = s.clienti.includes(c.id), mag = c.id === 'magazzino', m = s.macchine[c.id], op = mio && coperto(c.id);
      const chiama = g.chiamate.some((ch) => ch.id === c.id && ch.fatta) && !g.visitati[c.id];
      const inc = mio && m.incasso <= 0 && !g.visitati[c.id] && !op, porta = g.daChiudere[c.id];
      const attesa = !mio && !mag && s.tratt[c.id] > s.giorno;
      const altro = !mio && !mag && c.owner;
      const cls = mag ? 'cg-mag' : altro ? 'cg-altro' : !mio ? 'cg-chiuso' : (g.visitati[c.id] && !porta) || op ? 'cg-fatto' : '';
      const sotto = mag ? (s.azienda || 'Magazzino') : !mio ? (attesa ? `${c.nome}<small>riprova tra ${s.tratt[c.id] - s.giorno} gg</small>` : altro ? `${c.nome}<small>di ${nomeDi(c.owner)} ⭐${(+c.stelle || 3).toFixed(1)}</small>` : `${c.nome}<small>🔒 libero</small>`) : c.nome;
      return `<button class="cg-pin ${cls} ${chiama || porta ? 'cg-allarme' : ''}" data-a="vai" data-c="${c.id}" style="left:${c.x * scala}px;top:${c.y * scala}px">
        <div class="cg-tondo">${mag ? '🏭' : c.icona}${chiama || porta ? `<span class="cg-badge">${porta ? '🚪' : '📞'}</span>` : ''}${inc ? '<span class="cg-badge cg-inc">€</span>' : ''}${op ? `<span class="cg-badge cg-op">👷</span>` : ''}</div>
        <div class="cg-et">${sotto}${!g.viaggio && c.id !== g.pos && Math.hypot(c.x - nodo(g.pos).x, c.y - nodo(g.pos).y) < 1100 ? `<small>🚐 ${minuti(g.pos, c.id)}′</small>` : g.viaggio?.a === c.id ? '<small>🚐 ci vado</small>' : ''}</div></button>`;
    }).join('');
  }
  function vai(id, forzato = false) {
    if (!forzato && g.finito && id !== 'magazzino') return;
    if (g.viaggio) { // deviare (Kamy): mentre guidi puoi cambiare destinazione
      if (id === g.viaggio.a || (g.finito && !forzato)) return;
      if (!s.clienti.includes(id) && id !== 'magazzino' && s.tratt[id] > s.giorno) return;
      const k = Math.min(1, (g.t - g.viaggio.partenza) / g.viaggio.durata), pc = deviazione(g.viaggio.pc, k, id);
      g.viaggio = { da: 'strada', a: id, pc, durata: Math.max(1, pc.len / 24), partenza: g.t };
      disegnaRotta(pc); aggiornaPin(); vibra([15, 30, 15]); avviso(`↪️ Cambio strada: vado da <b>${nodo(id).nome}</b>`, 1800); return; }
    if (!s.clienti.includes(id) && id !== 'magazzino' && s.tratt[id] > s.giorno) { avviso(`${C[id].icona} ${C[id].nome}: «Ci stiamo ancora pensando. Ripassi tra ${s.tratt[id] - s.giorno} giorni.»`); return; }
    if (id === g.pos) { if (id !== 'magazzino') (s.clienti.includes(id) ? visita(id) : trattativa(id)); else fineGiornata(); return; }
    if (!root.querySelector('.cg-mapbox')) mappa();
    const pc = percorso(g.pos, id);
    g.viaggio = { da: g.pos, a: id, pc, durata: minuti(g.pos, id), partenza: g.t };
    disegnaRotta(pc); aggiornaPin(); vibra(15); g.mossoA = 0;
  }

  // ═══════════ TRATTATIVA (clienti nuovi) ═══════════
  let trMac = 'colibri', trPol = 'orzo', trId = null;
  function trattativa(id) {
    if (trId !== id || !grande) { trId = id; trMac = 'colibri'; }
    const gratis = trMac === 'bianchi' && !!buono(); // buono regalo: installazione gratuita
    const piu2 = trMac === 'solista' ? GRANDE.extra : trMac === 'bianchi' ? (gratis ? 0 : BIG.extra) : 0;
    const c = C[id], media = mediaMia(), altro = c.owner && c.owner !== IO, loro = +c.stelle || 3.5;
    // Kamy: se un'altra azienda tiene male le macchine e tu nella media le tieni meglio, il cliente passa a te
    const bonus = altro ? (media > loro ? (media - loro) * .35 - .15 : -.45) : (media - 3.5) * .08, inst = gratis ? 0 : (c.inst || 80) + piu2; // la macchina grande costa di più da installare
    const offerte = [
      { k: 'basso', t: '💸 Prezzi bassi', d: 'incassi il 20% in meno, per sempre', p: .85 - c.diff + bonus, costo: inst },
      { k: 'normale', t: '🤝 Prezzi normali', d: 'incasso pieno', p: .5 - c.diff * 1.4 + bonus, costo: inst },
      { k: 'regalo', t: '🎁 Prezzi normali + caffè omaggio', d: 'incasso pieno · offri tu i primi caffè', p: .95 - c.diff * .4 + bonus, costo: inst + 40 },
    ].map((o) => ({ ...o, p: Math.max(.05, Math.min(.97, altro ? o.p * .65 : o.p)) })); // soffiare un cliente è più difficile
    const prob = (p) => (p > .75 ? '😀 facile' : p > .45 ? '🙂 così così' : '😬 difficile');
    root.innerHTML = hud(`${c.icona} ${c.nome}`, altro ? `Cliente di ${nomeDi(c.owner)}: soffiaglielo` : 'Cliente libero: convincilo', '<span class="cg-pill cg-ora"></span>') + `
      <div class="tr"><div class="tr-capo"><div class="tr-faccia">🧑‍💼</div><div class="tr-nuvola">${altro
        ? `Buongiorno. Veramente la macchina ce l'ha già <b>${nomeDi(c.owner)}</b> (per noi vale ⭐${loro.toFixed(1)}).${loro < 3.2 ? ' Però spesso è vuota o sporca…' : ' E finora ci troviamo bene.'}<br><small>Le tue macchine in media: ⭐${media.toFixed(1)}</small>`
        : `Buongiorno! Stiamo cercando chi ci metta una <b>macchina del caffè</b>. Consuma ${c.c.bicchieri >= 1 ? 'tanto' : c.c.bicchieri >= .8 ? 'abbastanza' : 'poco'}${c.pubblico ? ', ed è un posto pubblico' : ''}. Cosa ci offre?`}</div></div>
      ${grande ? `<div class="cg-card"><b style="font-size:14px">Che macchina installi?</b><div style="margin-top:6px">
        <button class="uf-chip ${trMac === 'colibri' ? 'on' : ''}" data-a="trMac" data-p="colibri" data-c="${id}">🐦 Colibrì</button><button class="uf-chip ${trMac === 'solista' ? 'on' : ''}" data-a="trMac" data-p="solista" data-c="${id}">⬛ ${GRANDE.nome} · +${GRANDE.extra}</button>${regina ? `<button class="uf-chip ${trMac === 'bianchi' ? 'on' : ''}" data-a="trMac" data-p="bianchi" data-c="${id}">👑 ${BIG.nome} · ${buono() ? '🎁 gratis col buono' : '+' + BIG.extra}</button>` : ''}</div>
        ${trMac === 'bianchi' ? '<div style="margin-top:4px"><small style="color:#6a7a72">Tiene più del doppio, vende di più, ha gli accessori. Ma si intasa spesso.</small></div>' : ''}
        ${trMac === 'solista' ? `<div style="margin-top:4px"><small style="color:#6a7a72">Vende di più e ha il quarto bussolotto. Polvere:</small><br>${EXTRA.map((e) => `<button class="uf-chip ${trPol === e.id ? 'on' : ''}" data-a="trPol" data-p="${e.id}" data-c="${id}">${e.icona} ${e.nome}</button>`).join('')}</div>` : ''}</div>` : ''}
      ${offerte.map((o) => `<button class="tr-of" data-a="offri" data-p="${o.k}" data-c="${id}" data-prob="${o.p}" data-costo="${o.costo}" ${s.chicchi < o.costo ? 'disabled' : ''}>
        <div><b>${o.t}</b><small>${o.d}</small></div><span class="tr-p">${o.costo ? `${CHICCO} ${o.costo}<br>` : ''}<small>${prob(o.p)}</small></span></button>`).join('')}
      <div class="cg-card" style="font-size:13px;color:#6a7a72">Parlare costa <b>10 minuti</b>. Se dicono di no, puoi riprovare tra 3 giorni. Clienti con più ⭐ ti fanno buona fama.</div>
      <button class="cg-b cg-sec" style="width:100%" data-a="lasciaPerdere">⬅️ Lascia perdere</button></div>`;
    root.querySelector('.cg-ora').textContent = `🕗 ${ora(g.t)}`;
  }
  async function offri(id, k, prob, el, costo) {
    const c = C[id]; g.t += 10; piu('+10′', el);
    if (Math.random() < prob) {
      const daChi = c.owner && c.owner !== IO ? c.owner : null, def = s.mondo.clienti.find((x) => x.id === id);
      if (inRete) { let ok = false; try { ok = daChi ? await rete.ruba(id, daChi, s.azienda, `${rete.ioNome || s.azienda} (${s.azienda}) ti ha soffiato ${c.nome}: «tiene le macchine meglio». Tienile bene, o te ne porta via altri!`) : await rete.prendi(id, s.azienda); } catch (e) { console.warn(e); }
        if (!ok) { avviso('🏃 Troppo tardi: qualcuno della chat è arrivato prima di te!'); return mappa(); } }
      if (def) { def.owner = IO; def.ownerNome = s.azienda; def.stelle = 4; impostaMondo(s.mondo.clienti); }
      if (daChi) { g.note.push(`😎 Hai soffiato ${c.nome} a ${nomeDi(daChi)}!`); s.soffiati = (s.soffiati || 0) + 1; }
      s.chicchi -= costo; // la macchina nuova si paga sempre
      s.clienti.push(id); s.contratti[id] = { sconto: k === 'basso' ? .8 : 1, dal: s.giorno }; s.macchine[id] = macchinaNuova(true);
      if (grande && trMac === 'solista') Object.assign(s.macchine[id], { tipo: 'solista', extraTipo: trPol, extraVend: 0 });
      if (grande && trMac === 'bianchi') { usaBuono(); s.macchine[id].tipo = 'bianchi'; for (const t of IN_PIU_BIG) s.macchine[id].liv[t] = 0; }
      g.note.push(`🤝 ${c.nome}: nuovo cliente! (−${costo} macchina nuova)`); salva(); vibra([30, 50, 30, 50, 80]);
      const d = document.createElement('div'); d.className = 'cg-velo';
      d.innerHTML = `<div class="cg-foglio" style="text-align:center"><div style="font-size:60px">🤝</div><h3>Affare fatto!</h3><p>${c.nome} è un tuo cliente. La macchina è appena installata ed è <b>vuota</b>: caricala adesso.</p><button class="cg-b" data-chiudi>Apri la macchina</button></div>`;
      root.append(d); d.querySelector('[data-chiudi]').onclick = () => { d.remove(); visita(id); };
    } else {
      const daChi = c.owner && c.owner !== IO ? c.owner : null;
      if (inRete && daChi) rete.avvisa?.(daChi, `${rete.ioNome || s.azienda} (${s.azienda}) ha provato a soffiarti ${c.nome}, ma il cliente è rimasto con te. Tieni bene le macchine!`).catch(() => {});
      s.tratt[id] = s.giorno + 3; salva(); vibra([60, 40, 60]);
      const d = document.createElement('div'); d.className = 'cg-velo';
      d.innerHTML = `<div class="cg-foglio" style="text-align:center"><div style="font-size:60px">🙅</div><h3>Per ora no</h3><p>«Grazie, ci pensiamo.» Puoi riprovare tra 3 giorni.</p><button class="cg-b" data-chiudi>Torna alla mappa</button></div>`;
      root.append(d); d.querySelector('[data-chiudi]').onclick = () => { d.remove(); mappa(); };
    }
  }

  // ═══════════ 3. VISITA: macchina a schermo intero + attrezzi ═══════════
  const PROVE = [['caffe', '☕ Caffè'], ['capp', '🥛 Cappuccino'], ['cioc', '🍫 Cioccolata'], ['te', '🍋 Tè'], ['moneta', '💶 Moneta']];
  function esitoProva(m, quale) {
    const serve = { caffe: ['grani'], capp: ['grani', 'latte'], cioc: ['cioc'], te: ['te'] }[quale];
    // gettoniera incastrata (Kamy, 20 dic): la moneta non entra, quindi non vende
    if (quale === 'moneta') return m.guasto === 'gettoniera' ? 'La moneta non scende e torna indietro: la gettoniera è incastrata.' : 'La moneta viene accettata. ✔';
    if (m.liv.bicchieri <= .05) return 'Non scende il bicchiere: la bevanda va nello scarico.';
    const vuoto = serve.find((k) => m.liv[k] <= .05); if (vuoto) return `Esce solo acqua: manca ${P[vuoto].nome.toLowerCase()}.`;
    if (m.guasto === 'caldaia') return 'La bevanda esce fredda.';
    if (m.guasto === 'mixer' && (quale === 'capp' || quale === 'cioc')) return 'Esce acquosa e a grumi, e scende piano.';
    if (m.guasto === 'mixerTe' && quale === 'te') return 'Esce poco, torbido, con dei pezzetti.';
    if (m.guasto === 'paletta') return 'La bevanda è buona, ma la paletta non scende.';
    return 'Bevanda perfetta. ✔';
  }
  function riparato(id, cosa, pulito = true) {
    const m = s.macchine[id], v = g.visitati[id];
    if (m.guasto === cosa) { m.guasto = null; m.giorniGuasto = 0; v.riparati = (v.riparati || 0) + 1; v.bonus = (v.bonus || 0) + ((v.prove || 0) <= 2 ? 3 : 0);
      m.stelle = Math.min(5, m.stelle + .25); avviso(pulito ? '✅ Sistemato! Il cliente ringrazia.' : '✅ Sistemato, ma hai lasciato sporco.'); vibra([20, 40, 20]); }
    else avviso('🤷 Era a posto: tempo perso.');
    pannello();
  }
  // Minigioco: pulire il mixer come lo fa Kamy. Sgancia (su), sfila (verso di te), stacca il tubo, pennellino, rimonta nell'ordine giusto.
  function miniMixer(id, cosa) {
    const te = cosa === 'mixerTe', col = te ? '#2a6fc0' : '#1d1f22';
    const d = document.createElement('div'); d.className = 'cg-velo';
    d.innerHTML = `<div class="cg-foglio cg-mx"><h3>${te ? 'Mixer del tè' : 'Mixer'}</h3><p class="cg-mxt"></p>
      <div class="cg-mxa"><svg viewBox="0 0 200 220" class="cg-mxs">
        <rect x="20" y="10" width="160" height="26" rx="6" fill="#8f969c"/><rect x="60" y="36" width="80" height="14" fill="#cfd5d9"/>
        <g class="cg-mxp"><rect x="62" y="50" width="76" height="100" rx="34" fill="${col}"/><rect x="74" y="64" width="10" height="64" rx="5" fill="#fff" opacity=".2"/>
          <circle cx="100" cy="150" r="13" fill="${te ? '#3fae5a' : '#33363a'}"/></g>
        <path class="cg-mxtubo" d="M100 160 C100 190 130 196 168 204" stroke="#7a3326" stroke-width="9" fill="none" stroke-linecap="round"/>
        <path class="cg-mxtocco" d="M100 160 C100 190 130 196 168 204" stroke="transparent" stroke-width="44" fill="none" pointer-events="stroke"/>
      </svg><canvas class="cg-mxc" width="200" height="220"></canvas></div>
      <div class="cg-mxb"></div></div>`;
    root.append(d);
    const txt = d.querySelector('.cg-mxt'), pezzo = d.querySelector('.cg-mxp'), tubo = d.querySelector('.cg-mxtubo'), cv = d.querySelector('.cg-mxc'), area = d.querySelector('.cg-mxa'), bot = d.querySelector('.cg-mxb');
    const cx = cv.getContext('2d'); let fase = 0, y0 = null, sporco = 0, totale = 0, rim = [], tuboOk = true;
    const dì = (t) => { txt.innerHTML = t; };
    const sbaglio = (t) => { g.t += 1; vibra([40, 30, 40]); dì(`<b style="color:#c0392b">${t}</b> (+1′)`); setTimeout(passo, 900); };
    function passo() {
      cv.style.display = fase === 3 ? '' : 'none'; bot.innerHTML = '';
      if (fase === 0) dì('1 · Sgancialo: <b>scorri in SU</b> ⬆️');
      if (fase === 1) dì('2 · Sfilalo: <b>scorri in GIÙ</b>, verso di te ⬇️');
      if (fase === 2) dì('3 · <b>Tocca il tubo</b> per staccarlo');
      if (fase === 3) { dì(`4 · <b>Strofina</b> col pennellino${te ? ' (è incrostato: insisti)' : ''}. Non bagnare le polveri!`);
        cx.clearRect(0, 0, 200, 220); cx.fillStyle = te ? '#c9b98a' : '#8a5a3a'; totale = 0;
        for (let i = 0; i < (te ? 34 : 22); i++) { cx.beginPath(); cx.arc(70 + Math.random() * 60, 60 + Math.random() * 90, 9 + Math.random() * 9, 0, 7); cx.fill(); }
        sporco = conta(); totale = sporco; }
      if (fase === 4) { dì('5 · Rimonta <b>nell\'ordine giusto</b>, poi chiudi');
        const pezzi = [['infila', '⬆️ Infila il mixer'], ['clack', '🔒 Aggancia (clack)'], ['tubo', '🧵 Riattacca il tubo']].sort(() => Math.random() - .5);
        bot.innerHTML = pezzi.map(([k, t]) => `<button class="cg-b cg-sec" data-k="${k}">${t}</button>`).join('') + '<button class="cg-b" data-k="fine">✅ Fatto, lavaggio</button>'; }
    }
    function conta() { const dati = cx.getImageData(0, 0, 200, 220).data; let n = 0; for (let i = 3; i < dati.length; i += 16) if (dati[i] > 40) n++; return n; }
    area.addEventListener('pointerdown', (e) => { y0 = e.clientY; if (fase === 2 && e.target.classList.contains('cg-mxtocco')) { tubo.style.opacity = .15; tuboOk = false; fase = 3; vibra(15); passo(); } });
    area.addEventListener('pointermove', (e) => { if (fase !== 3 || y0 === null) return; const r = cv.getBoundingClientRect();
      cx.globalCompositeOperation = 'destination-out'; cx.beginPath(); cx.arc((e.clientX - r.left) * 200 / r.width, (e.clientY - r.top) * 220 / r.height, te ? 9 : 14, 0, 7); cx.fill(); cx.globalCompositeOperation = 'source-over'; });
    area.addEventListener('pointerup', (e) => { if (y0 === null) return; const dy = e.clientY - y0; y0 = null;
      if (fase === 0) { if (dy < -30) { pezzo.style.transform = 'translateY(-14px)'; fase = 1; vibra(25); passo(); } else if (dy > 30) sbaglio('È incastrato: prima va sganciato in su'); }
      else if (fase === 1) { if (dy > 30) { pezzo.style.transform = 'translateY(26px) scale(1.12)'; fase = 2; vibra(15); passo(); } else if (dy < -30) sbaglio('Così non esce'); }
      else if (fase === 3 && conta() < totale * .12) { fase = 4; vibra(20); passo(); } });
    bot.addEventListener('click', (e) => { const k = e.target.dataset.k; if (!k) return;
      if (k === 'fine') { const completo = rim.includes('infila') && rim.includes('clack');
        if (!completo) return sbaglio('Il mixer non è montato');
        d.remove(); g.t += 3;
        if (!tuboOk) { g.t += 3; s.macchine[id].stelle = Math.max(1, s.macchine[id].stelle - .5); avviso('💦 Hai dimenticato il tubo! La bevanda è finita nel vano (+3′)'); return setTimeout(() => riparato(id, cosa, false), 1200); }
        return riparato(id, cosa); }
      const ordine = ['infila', 'clack', 'tubo'], atteso = ordine.find((x) => !rim.includes(x) && x !== 'tubo') ;
      if (k === 'tubo') { if (!rim.includes('infila')) return sbaglio('Prima infila il mixer'); tuboOk = true; tubo.style.opacity = 1; }
      else if (k !== atteso) return sbaglio('Non entra: ordine sbagliato');
      else if (k === 'infila') pezzo.style.transform = 'translateY(-14px)'; else pezzo.style.transform = '';
      rim.push(k); e.target.disabled = true; vibra(k === 'clack' ? 30 : 12); });
    passo();
  }


  const RICH_EXTRA = ['su', 'cupola', 'grande'];
  const RICH = { coperchi: ['su'], topping: ['su'], sciroppo: ['su'], carta: ['su'], biscotti: ['su'], extra: RICH_EXTRA, ginseng: RICH_EXTRA, orzo: RICH_EXTRA, deca: RICH_EXTRA, grani: ['su', 'cupola'], latte: ['su', 'cupola', 'grande'], cioc: ['su', 'cupola', 'grande'], te: ['su', 'cupola', 'piccolo'],
    zucchero: ['su', 'aletta'], palette: ['su'], bicchieri: ['su'], secchio: ['giu'], cassetto: ['giu'], fondi: ['giu'], incasso: ['su'],
    mixer: ['su', 'corrente'], mixerTe: ['su', 'corrente'], prova: ['su', 'corrente'], paletta: ['su', 'aletta'], gettoniera: ['su'] };
  const NOMI = { corrente: 'chiavetta 🔌', su: 'sportello sopra 🔑', giu: 'sportello sotto 🔑', cupola: 'cupola ✋', grande: 'coperchio grande ✋', piccolo: 'coperchio piccolo ✋', aletta: 'aletta dello zucchero ✋' };
  NOMI.torre = 'torre dei bicchieri ✋ (tocca la maniglia verde: gira in fuori)';
  NOMI.tetto = 'tetto ✋ (toccalo: si alza)';
  const manca = (k) => { const st = c3?.stato?.() || {}; let m = (RICH[k] || k).filter((r) => !st[r]);
    if (c3?.tipo === 'bianchi') m = [...new Set(m.map((r) => (['cupola', 'grande', 'piccolo', 'aletta'].includes(r) ? 'torre' : r)))]; // nella più grande si gira in fuori la torre dei bicchieri
    if (c3?.tipo === 'solista') m = [...new Set(m.map((r) => (['cupola', 'grande', 'piccolo'].includes(r) ? 'tetto' : r)))]; // nella grande si alza tutto il tetto
    return m; };
  const aiuto = (k) => { const m = manca(k); return m.length ? ` · 🔒 ${m.map((r) => NOMI[r]).join(' + ')}` : ''; };
  const ATTREZZI = [['mano', '✋', 'Mano'], ['chiavi', '🔑', 'Chiavi'], ['chiavetta', '🔌', 'Chiavetta'], ['pennello', '🖌️', 'Pennello'], ['sacco', '🗑️', 'Sacco']];
  const SPIEGA = { mano: 'Apri cupola, coperchi, aletta · TIENI PREMUTO su caffè, polveri e zucchero per versare · tocca bicchieri e palette', chiavi: 'Tocca uno sportello per aprirlo o chiuderlo', chiavetta: 'Tocca la presa gialla in alto', pennello: 'Mixer, cassetto, secchio, vaschetta del bicchiere e polvere sbordata', sacco: 'Tocca il cestino dei fondi' };
  let attrezzo = 'chiavi', tabVis = null, focus = null;
  // nome del pezzo 3D → cosa è per il gioco
  function chiDi(pezzo = '') {
    const t = [['Contenitore dello zucchero', 'zucchero'], ['Contenitore del tè', 'te'], ['Contenitore del ginseng', 'ginseng'], ['Contenitore dei grani', 'grani'], ['Contenitore del cioccolato', 'cioc'], ['Contenitore del latte', 'latte'], ['Contenitore del decaffeinato', 'deca'], ['Stazione del bicchiere', 'vaschetta'], ['Sportello di sopra', 'su'], ['Sportello di sotto', 'giu'], ['Presa della chiavetta', 'presa'], ['Cupola:', 'cupola'], ['Coperchio', 'coperchio'],
      ['Palette (', 'palette'], ['Aletta', 'aletta'], ['Zucchero', 'zucchero'], ['Quarto bussolotto', 'extra'], ['Fila dei contenitori', 'fila'], ['Il pennello', 'pennelloBensi'], ['Topping', 'topping'], ['Sciroppi', 'sciroppo'], ['Bicchieri di carta', 'carta'], ['Scatola dei bicchieri di carta', 'carta'], ['Biscotti', 'biscotti'], ['Coperchi', 'coperchi'], ['Bussolotto tè', 'te'], ['Bussolotto latte', 'latte'], ['Bussolotto cioccolato', 'cioc'],
      ['Apertura per il caffè', 'grani'], ['Pozzo te', 'te'], ['Pozzo latte', 'latte'], ['Pozzo cioc', 'cioc'], ['Cupola dei grani', 'grani'], ['Carosello', 'bicchieri'], ['Mixer latte', 'mixer'], ['Mixer del tè', 'mixerTe'],
      ['Cassetto (cesto', 'cassetto'], ['Secchio', 'secchio'], ['Cestino dei fondi', 'fondi'], ['Cassetta delle monete', 'incasso'], ['Vano del bicchiere', 'vaschetta'], ['Cassettino', 'vaschetta']];
    return (t.find(([n]) => pezzo.startsWith(n)) || [])[1]; }
  function msg(t) { const el = root.querySelector('.vs-msg span'); if (el) { el.innerHTML = t; el.parentElement.style.opacity = 1; } }
  function serve(k) { const m = manca(k); if (!m.length) return true; msg(`🔒 Prima: ${m.map((r) => NOMI[r]).join(' + ')}`); vibra([30, 30]); return false; }

  // ─── SEGNAPOSTI (Kamy: i comandi dal cliente erano poco pratici) ───
  // Sulla macchina compaiono dei bottoni tondi DOVE puoi agire con l'attrezzo che hai in mano: niente più mirare ai pezzi piccoli.
  const NOME = { su: 'Sportello di sopra', giu: 'Sportello di sotto', presa: 'Presa della chiavetta', cupola: 'Cupola: la metà grigia si sposta',
    piccolo: 'Coperchio piccolo (tè)', grande: 'Coperchio grande (latte e cioccolato)', aletta: 'Aletta con le palette', zucchero: "Zucchero (attaccato dietro l'aletta)",
    palette: 'Aletta con le palette', bicchieri: 'Carosello dei bicchieri (attaccato allo sportello)', mixer: 'Mixer latte e cioccolato (col cappuccio)',
    mixerTe: 'Mixer del tè (si incrosta)', cassetto: "Cassetto (cesto dell'acqua, forato)", secchio: 'Secchio (va svuotato in bagno)', fondi: 'Cestino dei fondi (sacco)',
    incasso: 'Cassetta delle monete', vaschetta: 'Vano del bicchiere', pSecchio: 'Secchio (va svuotato in bagno)', grani: 'Apertura per il caffè in grani', te: 'Pozzo te', latte: 'Pozzo latte', cioc: 'Pozzo cioc' };
  const SPOSTA = { latte: [-6, 0], cioc: [6, 0], piccolo: [0, -22], grande: [0, -22], grani: [10, 8], cupola: [-30, -18], pol: [0, 0], vaschetta: [0, 0], pSecchio: [0, 22], palette: [0, 50], zucchero: [-30, -40], mixerTe: [10, 0], incasso: [0, 10] }; // i bottoni non coprono i pozzi: si vede la polvere scendere
  function segnaposti(id) {
    const st = c3?.stato?.() || {}, m = s.macchine[id], v = g.visitati[id], L = [];
    const add = (k, ico, txt, extra = {}) => L.push({ k, ico, txt, ...extra });
    const merce = (k, ico) => { const pr = P[k], vuoto = s.furgone[k] <= .05;
      add(k, ico, vuoto ? 'furgone vuoto' : pr.unita === 'busta' ? `${m.liv[k].toFixed(1)}/${num(capDi(m, k))}` : `+1 ${pr.unita} · ${m.liv[k].toFixed(1)}/${num(capDi(m, k))}`,
        { a: pr.unita === 'busta' ? 'versa' : 'carica', off: vuoto }); };
    if (attrezzo === 'chiavi') { add('su', '🔑', st.su ? 'chiudi sopra' : 'apri sopra'); add('giu', '🔑', st.giu ? 'chiudi sotto' : 'apri sotto'); }
    if (attrezzo === 'chiavetta' && st.su) add('presa', '🔌', st.corrente ? 'togli la chiavetta' : 'metti la chiavetta');
    if (attrezzo === 'mano') {
      if (st.su) {
        add('cupola', '✋', st.cupola ? 'chiudi cupola' : 'apri cupola');
        if (st.cupola) { if (!st.grande) add('piccolo', '✋', st.piccolo ? 'chiudi coperchio' : 'coperchio piccolo'); if (!st.piccolo) add('grande', '✋', st.grande ? 'chiudi coperchio' : 'coperchio grande');
          merce('grani', '☕'); if (st.piccolo) merce('te', '🍋'); if (st.grande) { merce('latte', '🥛'); merce('cioc', '🍫'); } }
        add('aletta', '✋', st.aletta ? 'chiudi aletta' : 'apri aletta');
        if (st.aletta) { merce('zucchero', '🍬'); merce('palette', '🥄'); }
        merce('bicchieri', '🥤');
        if (!v.fatto.incasso) add('incasso', '💶', m.incasso <= 0 ? 'INCASSO OGGI!' : `incasso · ${m.monete} €`);
      }
      if (st.giu && !v.fatto.secchio) add('secchio', '🪣', m.secchio >= 1 ? 'TRABOCCA! svuota' : 'svuota secchio');
    }
    if (attrezzo === 'pennello') { if (st.su) { add('mixer', '🖌️', 'pulisci mixer'); add('mixerTe', '🖌️', 'mixer del tè'); }
      if (m.sp?.polvere && st.su) add('pol', '🖌️', 'polvere sbordata: pulisci');
      if (st.giu && !v.fatto.cassetto) add('cassetto', '🖌️', m.cassetto >= 3 ? 'MUFFA! pulisci' : 'pulisci cassetto');
      if (st.giu && !v.fatto.pSecchio) add('pSecchio', '🖌️', m.sp?.secchio >= 4 ? 'il secchio PUZZA: spennellalo' : 'spennella il secchio');
      if (!v.fatto.vaschetta) add('vaschetta', '🖌️', m.sp?.vaschetta >= 4 ? 'vaschetta sporca: pulisci' : 'pulisci la vaschetta del bicchiere'); }
    if (attrezzo === 'sacco' && st.giu && !v.fatto.fondi) add('fondi', '🗑️', m.fondi >= 1 ? 'SBORDA! cambia sacco' : 'cambia sacco');
    return L;
  }
  function disegnaSegnaposti() {
    const id = root.dataset.visita, box = root.querySelector('.vs-hot'); if (!id || !box || !g) return;
    const L = segnaposti(id);
    box.innerHTML = L.map((h) => `<button class="hs ${h.off ? 'off' : ''}" data-a="${h.a || 'hs'}" data-p="${h.k}" aria-label="${h.txt}" title="${h.txt}"><i></i></button>`).join(''); // puntini luminosi (Kamy): non coprono la macchina
    if (!L.length) msg(attrezzo === 'mano' || attrezzo === 'pennello' || attrezzo === 'sacco' || attrezzo === 'chiavetta' ? (c3?.stato?.().su || c3?.stato?.().giu ? 'Qui non c\'è niente da fare con questo attrezzo' : 'Prima apri con le 🔑 chiavi') : '');
  }
  function muoviSegnaposti() {
    const box = root.querySelector('.vs-hot'); if (!box || !root.dataset.visita) return;
    if (c3?.dove) for (const el of box.children) { const k = el.dataset.p, d = c3.dove(k === 'pol' ? (c3.tipo === 'bianchi' ? 'Contenitore del cioccolato' : NOME[s.macchine[root.dataset.visita]?.sp?.polvere] || NOME.grani) : NOME[k]); if (!d) { el.style.display = 'none'; continue; }
      const [ox, oy] = SPOSTA[k] || [0, 0]; el.style.display = d.ok ? '' : 'none'; el.style.left = d.x + ox + 'px'; el.style.top = d.y + oy + 'px'; }
   
  }
  function aggiornaLivelli(id) { const m = s.macchine[id]; if (!c3?.livelli || !m) return;
    c3.livelli({ ...Object.fromEntries(PRODOTTI.map((p) => [p.id, m.liv[p.id] / capDi(m, p.id)])), secchio: Math.min(1, m.secchio), fondi: Math.min(1, m.fondi),
      ...(m.tipo === 'bianchi' ? { ...Object.fromEntries(IN_PIU_BIG.map((t) => [t, (m.liv[t] || 0) / capDi(m, t)])), sbordato: m.sp?.polvere ? 1 : 0 } : {}),
      ...(m.tipo === 'solista' ? { extra: m.extraTipo ? (m.liv[m.extraTipo] || 0) / capDi(m, m.extraTipo) : 0, extraColore: m.extraTipo ? P[m.extraTipo].colore : null } : {}) }); }

  function visita(id) {
    musica.suona('cliente'); tut(3, 4);
    const c = C[id];
    if (!g.visitati[id]) g.visitati[id] = { fatto: {}, caricato: {} };
    const iniziale = g.lasciate[id] || null; // la ritrovi come l'hai lasciata
    for (const a of g.aperte) if (a.id === id && !a.fatta) a.fatta = true; // sei tornato prima della chiamata
    attrezzo = iniziale ? 'mano' : 'chiavi'; tabVis = null; focus = null;
    root.innerHTML = hud(`${c.icona} ${c.nome}`, `${stelle(s.macchine[id])}${coperto(id) ? ` · 👷 ${coperto(id).nome}` : ''}`, '<span class="cg-pill cg-ora"></span>') + `
    <div class="vs"><div class="vs-kpi"></div><div class="vs-scena"><div class="vs-3d"></div><div class="vs-msg"><span></span></div></div>
      <div class="vs-giu"><div class="vs-cont"></div>
        <div class="vs-bar"><div class="vs-attr">${ATTREZZI.map(([k, ico, n]) => `<button class="vs-at" data-a="attrezzo" data-p="${k}"><span>${ico}</span><small>${n}</small></button>`).join('')}</div>
          <div class="vs-az"><button class="vs-b" data-a="tabVis" data-p="prove">🧪 Prove</button><button class="vs-b" data-a="tabVis" data-p="ripara">🔧 Ripara</button><button class="vs-b vs-esci" data-a="esciVisita">Riparti →</button></div></div></div></div>`;
    root.querySelector('.cg-ora').textContent = `🕗 ${ora(g.t)}`;
    root.dataset.visita = id;
    c3?.distruggi(); c3 = null;
    ({ solista: startSolista3D, bianchi: startBianchi3D }[s.macchine[id].tipo] || startColibri3D)({ dentro: root.querySelector('.vs-3d'), comandi: false, iniziale, onCambia: () => pannello(), onPezzo: (info) => tocco(id, info), onPremi: (info) => premi(id, info), onRilascia: (x) => rilascia(id, x?.annulla) })
      .then((x) => { if (root.dataset.visita === id) { c3 = x; root._c3 = x; pannello(); requestAnimationFrame(muoviSegnaposti); } else x.distruggi(); });
    pannello(); aggiornaAttrezzi();
    if (iniziale) msg('🚪 È ancora aperta come l\'avevi lasciata!');
    const gu = s.macchine[id].guasto; if (gu && !(s.guastiVisti || []).includes(gu)) setTimeout(() => { if (root.dataset.visita === id) guidaGuasto(gu); }, 700);
  }
  function aggiornaAttrezzi() { root.querySelectorAll('.vs-at').forEach((b) => b.classList.toggle('on', b.dataset.p === attrezzo));
    msg(attrezzo === 'mano' && s.macchine[root.dataset.visita]?.tipo === 'bianchi' ? (c3?.stato?.().torre ? 'TIENI PREMUTO su un contenitore per versare · maniglia verde per richiudere la torre' : 'Tocca la MANIGLIA VERDE: la torre gira in fuori e vedi i contenitori · tocca bicchieri, topping, sciroppi e biscotti per aggiungerne') : attrezzo === 'chiavi' && s.macchine[root.dataset.visita]?.tipo === 'bianchi' ? 'Tocca lo sportello: qui ce n\'è uno solo' : attrezzo === 'chiavetta' && s.macchine[root.dataset.visita]?.tipo === 'bianchi' ? 'Tocca il quadrato GIALLO a sinistra, a metà altezza, vicino ai biscotti' : attrezzo === 'mano' && s.macchine[root.dataset.visita]?.tipo === 'solista' ? 'Tocca il TETTO nero per alzarlo · TIENI PREMUTO su grani e bussolotti per versare · tocca il 4° bussolotto per scegliere la polvere' : SPIEGA[attrezzo]); }
  function tocco(id, info) { // un pezzo della macchina toccato con l'attrezzo in mano
    let k = chiDi(info.pezzo); const st = c3?.stato?.() || {};
    if (attrezzo === 'chiavi' && c3?.tipo === 'bianchi' && !st.su) k = 'su'; // sportello unico chiuso: ovunque tocchi con le chiavi, lo apri
    if (attrezzo === 'chiavi' && k === 'bicchieri' && st.su) return tocco(id, { ...info, pezzo: 'Sportello di sopra' }); // le colonne sono sul retro dello sportello
    if (attrezzo === 'chiavi') {
      if (k === 'su' && st.su && st.corrente) { portaBloccata(id, 'chiavetta'); return true; }
      if ((k === 'su' || k === 'giu') && st[k] && s.macchine[id].porta && Math.random() < .35) { portaBloccata(id, 'difetto', k); return true; }
      if (k === 'su' || k === 'giu') { c3.cambia(k); vibra(20); } else msg('🔑 Le chiavi servono per gli sportelli'); return true; }
    if (attrezzo === 'chiavetta') { if (k === 'presa') { if (!st.su) msg(c3.tipo === 'bianchi' ? 'Prima apri lo sportello' : 'Prima apri lo sportello di sopra'); else if (st.corrente) c3.togliChiavetta(); else if (s.chiavette <= 0) msg('😬 Non hai la chiavetta! Comprala al magazzino'); else c3.chiavetta(); } else msg(c3.tipo === 'bianchi' ? '🔌 La chiavetta va nel quadrato giallo a sinistra, a metà altezza' : '🔌 La chiavetta va nella presa gialla in alto'); return true; }
    if (attrezzo === 'pennello') {
      if (k === 'mixer' || k === 'mixerTe') { if (serve(k)) miniMixer(id, k); return true; }
      if (k === 'cassetto') { if (serve('cassetto')) pulisci(id, 'cassetto'); return true; }
      if (k === 'vaschetta') { pulisci(id, 'vaschetta'); return true; }
      if (s.macchine[id].sp?.polvere && (versabili().includes(k) || k === 'cupola')) { pulisci(id, 'pol'); return true; }
      if (k === 'secchio') { if (!serve('secchio')) return true; if (!g.visitati[id].fatto.secchio && s.macchine[id].secchio > .05) { msg('Prima svuota il secchio con la ✋ mano, poi lo spennelli'); return true; } pulisci(id, 'pSecchio'); return true; }
      if (k === 'fondi') { msg('Il sacco dei fondi non si spennella: prendi il 🗑️ sacco e cambialo'); return true; }
      msg('🖌️ Il pennello serve per mixer, cassetto, secchio, vaschetta e la polvere'); return true; }
    if (attrezzo === 'sacco') { if (k === 'fondi') { if (serve('fondi')) pulisci(id, 'fondi'); } else msg('🗑️ Il sacco va nel cestino dei fondi'); return true; }
    // mano
    if (k === 'su' || k === 'giu') { msg('Serve la 🔑 chiave per gli sportelli'); return true; }
    if (k === 'presa') { msg('Prendi la 🔌 chiavetta'); return true; }
    if (k === 'secchio') { if (serve('secchio')) pulisci(id, 'secchio'); return true; }
    if (k === 'incasso') { if (!serve('incasso')) return true; if (s.macchine[id].guasto === 'gettoniera') { g.t += 2; piu('+2′', root.querySelector('.vs-msg')); riparato(id, 'gettoniera'); if (!g.visitati[id].fatto.incasso) pulisci(id, 'incasso'); msg('💶 Hai tolto la moneta incastrata: la gettoniera è sbloccata, e hai fatto l\'incasso'); return true; } pulisci(id, 'incasso'); return true; }
    if (k === 'palette') { if (serve('palette')) caricaPezzo(id, 'palette'); return true; } // il portapalette sta davanti all'aletta: +1 pacco
    if (k === 'aletta') { if (st.su) { c3.cambia('aletta'); if (c3.tipo === 'bianchi') msg(c3.stato().torre ? 'Ora TIENI PREMUTO su un contenitore per versare. Guarda la barra in alto: fermati prima del massimo!' : 'Torre richiusa'); } return true; } // l'aletta si apre e si chiude toccandola
    if (k === 'bicchieri') { if (serve('bicchieri')) caricaPezzo(id, 'bicchieri'); return true; }
    if (k === 'grani' && !st.cupola && c3?.tipo !== 'bianchi') { msg(c3?.tipo === 'solista' ? 'Alza il tetto nero (toccalo) e tieni premuto sulla campana dei grani' : 'Apri la cupola: tocca la parte grigia'); return true; }
    if (k === 'extra') { if (serve('extra')) quarto(id); return true; }
    if (k === 'pennelloBensi') { // sorpresa nascosta voluta da Kamy: se lo tocca lui (Nico) o Andrea lo raccolgono, gli altri no
      const chi = String(rete?.ioNome || '').toLowerCase(), amico = /^(nico|kamy|andrea)/.test(chi) || chiave.includes('prova');
      if (amico) { c3?.nascondi?.('Il pennello per terra'); msg('🖌️ Ah, ecco dov\'era il pennello!'); vibra([20, 30, 20, 30, 60]); }
      else { msg('🖌️ Non si usa il pennello del Bensi!'); vibra([20, 30, 20]); }
      return true; }
    if (AGGIUNTE.some((e) => e.id === k)) { if (serve(k)) caricaPezzo(id, k); return true; }
    if (P[k]) { if (serve(k)) msg(`${P[k].icona} ${P[k].nome}: <b>tieni premuto</b> per versare`); return true; }
    if (k === 'mixer' || k === 'mixerTe') { msg('Per pulire il mixer prendi il 🖌️ pennello'); return true; }
    if (k === 'cassetto') { msg('Il cassetto si pulisce col 🖌️ pennello'); return true; }
    if (k === 'fondi') { msg('Per i fondi prendi il 🗑️ sacco'); return true; }
    return false; // cupola, coperchi, aletta: li apre il 3D
  }
  // 🔧 Guida al primo guasto (Kamy, 20 dic): la prima volta che trovi un guasto di un tipo, ti spiega come si capisce e come si sistema.
  // Mentre la guida è aperta l'orologio è fermo.
  const GUIDA = {
    mixer: { sint: 'il 🥛 cappuccino e la 🍫 cioccolata escono <b>acquosi e a grumi</b>', fix: 'Prendi il 🖌️ <b>pennello</b> e tocca il <b>mixer nero</b> (o 🔧 Ripara → Mixer). Poi: scorri in SU per sganciarlo, in GIÙ per sfilarlo, tocca il tubo per staccarlo, strofina via lo sporco e rimonta: infila, clack, e <b>riattacca il tubo</b>!' },
    mixerTe: { sint: 'il 🍋 tè esce <b>poco e torbido</b>', fix: 'Prendi il 🖌️ <b>pennello</b> e tocca il <b>mixer blu del tè</b> (o 🔧 Ripara → Mixer del tè). Si pulisce come l\'altro mixer, ma è più incrostato: strofina di più.' },
    paletta: { sint: 'la bevanda è buona ma <b>la paletta non scende</b>', fix: 'Con la ✋ <b>mano</b> apri l\'<b>aletta</b> a sinistra, poi 🔧 Ripara → <b>Sblocca la paletta</b>.' },
    gettoniera: { sint: 'la 💶 moneta <b>torna indietro</b>', fix: 'Con la ✋ <b>mano</b> tocca la <b>cassetta grigia delle monete</b> (o 💶 incasso in alto): togli la moneta incastrata e intanto fai anche l\'incasso.' },
    caldaia: { sint: 'le bevande escono <b>fredde</b>', fix: 'La caldaia non si ripara da soli: 🔧 Ripara → <b>Chiama il tecnico</b> (costa 10 chicchi e 6 minuti).' },
  };
  function guidaGuasto(gu) {
    const x = GUIDA[gu]; if (!x) return; s.guastiVisti = [...(s.guastiVisti || []), gu]; salva();
    const pagine = [
      `<div style="font-size:54px">⚠️</div><h3>Questa macchina è guasta!</h3><p>Quando una macchina ha un guasto <b>si ferma</b>: non vende niente e il cliente ogni giorno è più arrabbiato. Va sistemata subito.</p>`,
      `<div style="font-size:54px">🧪</div><h3>1 · Capisci cos'ha</h3><p>Apri lo <b>sportello di sopra</b> con le 🔑, metti la 🔌 <b>chiavetta</b> nella presa gialla e tocca <b>🧪 Prove</b> in basso. Fai una bevanda alla volta.</p><p>Qui succede che ${x.sint}: è il guasto <b>${GUASTI[gu].nome}</b>.</p>`,
      `<div style="font-size:54px">🔧</div><h3>2 · Sistemalo</h3><p>${x.fix}</p>`,
      `<div style="font-size:54px">⭐</div><h3>3 · Bravo!</h3><p>Se lo capisci con <b>poche prove</b> prendi <b>+3 chicchi</b> di bonus, e il cliente ti ridà mezza stella. Alla fine togli la 🔌 chiavetta e chiudi gli sportelli.</p>`];
    let i = 0; const d = document.createElement('div'); d.className = 'cg-velo cg-guida';
    const mostra = () => { d.innerHTML = `<div class="cg-foglio" style="text-align:center"><div class="cgt-conta">Guasto · ${i + 1} di ${pagine.length}</div>${pagine[i]}
      <div style="display:flex;gap:8px;margin-top:12px">${i ? '<button class="cg-b cg-sec" data-g="indietro">‹</button>' : ''}<button class="cg-b" data-g="avanti" style="flex:1">${i === pagine.length - 1 ? 'Ho capito 👍' : 'Avanti ›'}</button></div></div>`; };
    d.addEventListener('click', (e) => { const k = e.target.closest('[data-g]')?.dataset.g; if (!k) return; e.stopPropagation();
      if (k === 'indietro') i = Math.max(0, i - 1); else if (++i >= pagine.length) return d.remove(); mostra(); });
    mostra(); root.append(d); vibra([30, 40, 30]);
  }
  // Kamy: se chiudi con la chiavetta dentro la porta non si chiude → «Forza»: la chiavetta si rompe e devi portarne un'altra.
  // Da alcuni clienti la porta è difettosa e ogni tanto non si chiude anche senza motivo.
  function portaBloccata(id, perche, k = 'su') {
    vibra([50, 40, 50]); const d = document.createElement('div'); d.className = 'cg-velo';
    d.innerHTML = `<div class="cg-foglio" style="text-align:center"><div style="font-size:54px">🚪</div><h3>La porta non si chiude!</h3>
      <p>${perche === 'chiavetta' ? 'C\'è qualcosa che blocca…' : 'Si incastra. Questa porta fa i capricci.'}</p>
      <div style="display:grid;gap:8px;margin-top:10px">${perche === 'chiavetta' ? '<button class="cg-b" data-k="togli">🔌 Guarda meglio</button>' : '<button class="cg-b" data-k="riprova">🔁 Riprova</button>'}
      <button class="cg-b cg-oro" data-k="forza">💪 Forza</button></div></div>`;
    root.append(d);
    d.addEventListener('click', (e) => { const x = e.target.closest('[data-k]')?.dataset.k; if (!x) return; d.remove();
      if (x === 'togli') { msg('Ah, c\'è la chiavetta inserita! Toglila prima di chiudere'); return; }
      if (x === 'riprova') { if (Math.random() < .5) { c3.cambia(k); msg('🚪 Chiusa, al secondo colpo'); } else portaBloccata(id, 'difetto', k); return; }
      if (perche === 'chiavetta') { s.chiavette = Math.max(0, s.chiavette - 1); c3.togliChiavetta(); c3.cambia('su'); g.note.push(`🔌 ${C[id].nome}: hai forzato la porta e rotto la chiavetta`);
        msg(`💥 CRACK! Hai rotto la chiavetta${s.chiavette ? `: ne hai ancora ${s.chiavette}` : '. Domani compratene un\'altra!'}`); salva(); return; }
      g.t += 1; c3.cambia(k); msg('💪 Chiusa a forza (+1′)'); });
  }
  function quarto(id) { // scheda del quarto bussolotto: cosa c'è, quanto ha venduto, e cambio polvere
    const m = s.macchine[id], t = m.extraTipo, liv = t ? m.liv[t] || 0 : 0, vuoto = liv <= .05, d = document.createElement('div'); d.className = 'cg-velo';
    d.innerHTML = `<div class="cg-foglio"><h3>Quarto bussolotto</h3>
      <p>${t ? `Dentro c'è <b>${P[t].icona} ${P[t].nome}</b>: ${liv.toFixed(1)}/${num(capDi(m, t))} buste.` : 'È vuoto: scegli che polvere metterci.'}</p>
      ${t ? `<p>Dall'ultima visita ne ha vendute <b>${(m.extraVend || 0).toFixed(1)}</b> buste in ${Math.max(1, m.noto.giorniFa)} ${m.noto.giorniFa > 1 ? 'giorni' : 'giorno'}.</p>` : ''}
      ${m.richiesta ? `<p>📞 Il cliente ha chiesto: <b>${P[m.richiesta].icona} ${P[m.richiesta].nome}</b>.</p>` : ''}
      <p style="color:#6a7a72;font-size:13px">Puoi cambiare polvere solo quando è a zero${m.richiesta ? ', oppure sostituendo tutto il pezzo perché l\'ha chiesto il cliente (quella dentro si butta)' : ''}. Ogni posto ha i suoi gusti: prova e guarda quale vende di più.</p>
      <div style="display:grid;gap:8px">${EXTRA.map((e) => { const stesso = e.id === t, ok = stesso || vuoto || m.richiesta === e.id;
        return `<button class="cg-b ${stesso ? '' : 'cg-sec'}" data-e="${e.id}" ${ok && s.furgone[e.id] > .05 ? '' : 'disabled'}>${e.icona} ${e.nome} · furgone ${num(s.furgone[e.id])}${stesso ? ' · c\'è già' : !ok ? ' · 🔒 non è a zero' : m.richiesta === e.id && !vuoto ? ' · sostituisci il pezzo' : ''}</button>`; }).join('')}
      <button class="cg-b cg-oro" data-chiudi>Chiudi</button></div></div>`;
    root.append(d);
    d.addEventListener('click', (e) => { if (e.target.closest('[data-chiudi]')) return d.remove(); const b = e.target.closest('[data-e]'); if (!b || b.disabled) return; const n = b.dataset.e; d.remove();
      if (n !== t) { if (t) m.liv[t] = 0; m.extraTipo = n; m.liv[n] = 0; m.extraVend = 0; g.t += 2; if (m.richiesta === n) { m.richiesta = null; m.stelle = Math.min(5, m.stelle + .5); } }
      else if (m.richiesta === n) m.richiesta = null;
      pannello(); msg(`${P[n].icona} ${P[n].nome}: ora <b>tieni premuto</b> sul quarto bussolotto per versare`); });
  }
  const VERSABILI = ['grani', 'latte', 'cioc', 'te', 'zucchero'];
  const versabili = () => (c3?.tipo === 'bianchi' ? [...VERSABILI, 'ginseng', 'deca'] : VERSABILI); // nella Regina ogni contenitore della fila si versa tenendo premuto
  function premi(id, info) { // tieni premuto sul pezzo giusto con la mano = versi
    if (attrezzo !== 'mano' || !g) return false; let k = chiDi(info.pezzo);
    if (k === 'cupola' && c3?.stato?.().cupola) k = 'grani'; // a cupola aperta tutta la cupola serve per versare il caffè
    if (k === 'extra') { const m = s.macchine[id], t = m.extraTipo; if (manca('extra').length) return false;
      if (!t) return false; // mai scelta: un tocco apre la scelta
      if (s.furgone[t] <= .05) { msg(`Nel furgone non c'è più ${P[t].nome.toLowerCase()}`); return true; } k = t;
      clearTimeout(premuto?.t); premuto = { info, t: setTimeout(() => { premuto.t = null; iniziaVersa(id, k); }, 180) }; return true; }
    if (!versabili().includes(k) || manca(k).length) return false;
    if (s.furgone[k] <= .05) { msg(`Nel furgone non c'è più ${P[k].nome.toLowerCase()}`); return true; }
    // si versa solo se tieni premuto: un tocco veloce resta un tocco (es. chiudere la cupola)
    clearTimeout(premuto?.t); premuto = { info, t: setTimeout(() => { premuto.t = null; iniziaVersa(id, k); }, 180) }; return true;
  }
  let premuto = null;
  function rilascia(id, annulla) {
    if (annulla) { clearTimeout(premuto?.t); premuto = null; return fineVersa(); } // è partito lo zoom a due dita
    if (premuto?.t) { clearTimeout(premuto.t); const info = premuto.info; premuto = null;
      if (chiDi(info.pezzo) === 'cupola') { c3?.cambia('cupola'); return; } tocco(id, info); return; }
    premuto = null; fineVersa();
  }
  function caricaPezzo(id, p) { const m = s.macchine[id], pr = P[p];
    if (s.furgone[p] <= .05) return msg(`Nel furgone non ci sono più ${pr.nome.toLowerCase()}`);
    if (m.liv[p] >= capDi(m, p) - .05) return msg(`${pr.icona} ${pr.nome}: è già pieno`);
    s.furgone[p] = Math.max(0, s.furgone[p] - 1); m.liv[p] = Math.min(capDi(m, p), m.liv[p] + 1); g.visitati[id].caricato[p] = true; g.t += pr.min;
    piu(`+${pr.min}′`, root.querySelector('.vs-msg')); vibra(12); msg(`${pr.icona} +1 ${pr.unita}: <b>${m.liv[p].toFixed(1)}/${num(capDi(m, p))}</b>`); pannello(); }
  function apriMerce(p) { focus = p; tabVis = 'merce'; pannello(); const el = root.querySelector(`.vs-cont [data-p="${p}"]`); el?.scrollIntoView({ block: 'nearest' }); if (manca(p).length) msg(`🔒 Per ${P[p].nome.toLowerCase()}: ${manca(p).map((r) => NOMI[r]).join(' + ')}`); }
  function pulisci(id, p) {
    const m = s.macchine[id], v = g.visitati[id];
    if (v.fatto[p] && p !== 'incasso') { msg('Già fatto ✔'); return; }
    if (p === 'incasso' && v.fatto.incasso) { msg('Incasso già fatto ✔'); return; }
    const tempo = { secchio: m.secchio >= 1 ? 6 : 3, cassetto: m.cassetto >= 3 ? 6 : 3, fondi: m.fondi >= 1 ? 4 : 2, incasso: 4, pol: 2, pSecchio: 2, vaschetta: 2 }[p];
    m.sp ||= { polvere: null, secchio: 0, vaschetta: 0 };
    if (p === 'pol') { m.sp.polvere = null; aggiornaLivelli(id); msg('🖌️ Polvere pulita: niente più sporco'); g.t += 2; piu('+2′', root.querySelector('.vs-msg')); vibra(15); return pannello(); }
    if (p === 'pSecchio') { m.sp.secchio = 0; msg(m.secchio > .3 ? '🖌️ Spennellato, ma il secchio è ancora pieno: svuotalo con la ✋' : '🖌️ Secchio spennellato: niente puzza'); }
    if (p === 'vaschetta') { m.sp.vaschetta = 0; msg('🖌️ Vaschetta del bicchiere pulita'); }
    if (p === 'secchio') { if (m.secchio >= 1) m.stelle = Math.max(1, m.stelle - .5); m.secchio = 0; msg('🪣 Secchio svuotato in bagno e pulito'); }
    if (p === 'cassetto') { m.cassetto = 0; msg('🧽 Cassetto pulito'); }
    if (p === 'fondi') { if (m.fondi >= 1) m.stelle = Math.max(1, m.stelle - .5); m.fondi = 0; msg('🗑️ Sacco dei fondi cambiato'); }
    if (p === 'incasso') { v.incassoChicchi = Math.round(m.monete * (s.contratti[id]?.sconto || 1) / 10); m.monete = 0; m.incasso = 11; msg(`💶 Incasso fatto: +${v.incassoChicchi} chicchi`); }
    v.fatto[p] = true; g.t += tempo; piu(`+${tempo}′`, root.querySelector('.vs-msg')); vibra(15); pannello();
  }
  function pannello() {
    const id = root.dataset.visita, cont = root.querySelector('.vs-cont'), kpi = root.querySelector('.vs-kpi'); if (!id || !cont || !g) return;
    const m = s.macchine[id], v = g.visitati[id];
    kpiDisegna(id);
    root.querySelectorAll('.vs-b[data-a="tabVis"]').forEach((b) => b.classList.toggle('on', b.dataset.p === tabVis));
    const corpo = {
      fila: `<div class="vs-tit">🫙 Contenitori <small>tieni premuto per versare · fermati prima del massimo</small></div><div class="cg-az">${['grani', 'zucchero', 'te', 'ginseng', 'cioc', 'latte', 'deca'].map((k) => { m.liv[k] ??= 0;
        return `<button class="cg-azb" data-versa="${k}" ${s.furgone[k] <= .05 ? 'disabled' : ''}>${P[k].icona} ${P[k].nome}<small>${m.liv[k].toFixed(1)}/${num(capDi(m, k))} · furgone ${num(s.furgone[k])}</small></button>`; }).join('')}</div>`,
      prove: `<div class="vs-tit">🧪 Bevande di prova <small>servono lo sportello aperto e la chiavetta · 1′</small></div><div class="cg-az">${PROVE.map(([k, t]) => `<button class="cg-azb" data-a="prova" data-p="${k}" ${manca('prova').length ? 'disabled' : ''}>${t}</button>`).join('')}</div>
        ${manca('prova').length ? `<div class="vs-esito">🔒 ${aiuto('prova').replace(' · 🔒 ', '')}</div>` : v.esito ? `<div class="vs-esito">${v.esito}</div>` : ''}`,
      ripara: `<div class="vs-tit">🔧 Riparazioni</div><div class="cg-az">
        <button class="cg-azb" data-a="ripara" data-p="mixer" ${manca('mixer').length ? 'disabled' : ''}>Mixer latte/cioccolato<small>anche col 🖌️ sul mixer nero</small></button>
        <button class="cg-azb" data-a="ripara" data-p="mixerTe" ${manca('mixerTe').length ? 'disabled' : ''}>Mixer del tè<small>quello blu</small></button>
        <button class="cg-azb" data-a="ripara" data-p="gettoniera" ${manca('gettoniera').length ? 'disabled' : ''}>Sblocca la gettoniera<small>apri sopra · o ✋ sulla cassetta monete · 2′</small></button>
        <button class="cg-azb" data-a="ripara" data-p="paletta" ${manca('paletta').length ? 'disabled' : ''}>Sblocca la paletta<small>serve l'aletta aperta · 2′</small></button>
        <button class="cg-azb" data-a="ripara" data-p="caldaia" ${s.chicchi + g.chicchiOggi < 10 ? 'disabled' : ''}>Chiama il tecnico<small>caldaia · 6′ · 10 chicchi</small></button></div>`,
    };
    cont.innerHTML = tabVis ? corpo[tabVis] : '';
    cont.classList.toggle('aperto', !!tabVis);
    aggiornaLivelli(id);
    if (s.tut === 4 && c3?.stato?.().su) tut(4, 5); else if (s.tut >= 4 && s.tut <= 6 && !root.querySelector('.tut')) tutMostra();
  }
  // valori in alto (Kamy): livelli della macchina e quanto hai nel furgone, poi sporco, incasso e guasti
  function kpiDisegna(id) {
    const kpi = root.querySelector('.vs-kpi'), m = s.macchine[id], v = g?.visitati[id]; if (!kpi || !m || !v) return;
    const chip = (ok, testo, male) => `<span class="kc ${male ? 'kc-r' : ok ? 'kc-v' : ''}">${testo}</span>`;
    const voci = m.tipo === 'bianchi' ? [...PRODOTTI, ...IN_PIU_BIG.map((t) => P[t])] : m.tipo === 'solista' && m.extraTipo ? [...PRODOTTI, P[m.extraTipo]] : PRODOTTI;
    kpi.innerHTML = `<div class="kp-liv" style="grid-template-columns:repeat(${Math.min(voci.length, 7)},1fr);row-gap:6px">${voci.map((p) => { m.liv[p.id] ??= 0; const cap = capDi(m, p.id), pc = Math.min(100, m.liv[p.id] / cap * 100);
      return `<div class="kl ${pc < 8 ? 'kl-r' : pc < 35 ? 'kl-g' : ''}" data-k="${p.id}"><span>${p.icona}</span><b>${m.liv[p.id].toFixed(1)}<i>/${num(cap)}</i></b><u><em style="width:${pc}%"></em></u><small>🚐 ${num(s.furgone[p.id])}</small></div>`; }).join('')}</div>
      <div class="kp-chip">
        ${m.tipo === 'solista' ? `<button class="kc ${m.richiesta ? 'kc-r' : ''}" data-a="quarto" style="border:0">${m.extraTipo ? `${P[m.extraTipo].icona} vendute ${(m.extraVend || 0).toFixed(1)}` : '➕ quarto bussolotto vuoto'}${m.richiesta ? ` · chiedono ${P[m.richiesta].icona}` : ''}</button>` : ''}
        ${m.giorniGuasto ? chip(false, `⚠️ Ferma da ${m.giorniGuasto} gg`, true) : ''}
        ${chip(v.fatto.secchio, `🪣 secchio ${v.fatto.secchio ? '✔' : Math.round(m.secchio * 100) + '%'}`, m.secchio >= 1 && !v.fatto.secchio)}
        ${chip(v.fatto.fondi, `☕ fondi ${v.fatto.fondi ? '✔' : Math.round(m.fondi * 100) + '%'}`, m.fondi >= 1 && !v.fatto.fondi)}
        ${chip(v.fatto.cassetto, `🧽 cassetto ${v.fatto.cassetto ? '✔' : m.cassetto + ' gg'}`, m.cassetto >= 3 && !v.fatto.cassetto)}
        ${v.fatto.vaschetta ? chip(true, '🥤 vaschetta ✔') : `<button class="kc ${m.sp?.vaschetta >= 4 ? 'kc-r' : ''}" data-a="vaschettaKpi" style="border:0">🥤 vaschetta ${(m.sp?.vaschetta || 0)} gg · 🖌️ tocca</button>`}
        ${v.fatto.pSecchio || (m.sp?.secchio || 0) >= 2 ? chip(v.fatto.pSecchio, `🤢 ${v.fatto.pSecchio ? 'spennellato ✔' : m.sp.secchio >= 4 ? 'il secchio puzza' : 'da spennellare'}`, m.sp?.secchio >= 4 && !v.fatto.pSecchio) : ''}
        ${m.sp?.polvere ? chip(false, '🌫️ polvere sbordata', true) : ''}
        ${v.fatto.incasso ? '' : `<button class="kc ${m.incasso <= 0 ? 'kc-r' : ''}" data-a="incassoKpi" style="border:0">💶 incasso ${m.incasso <= 0 ? 'OGGI' : 'tra ' + m.incasso + ' gg'} · tocca</button>`}${!v.fatto.incasso ? '' : chip(v.fatto.incasso, `💶 incasso ${v.fatto.incasso ? '✔' : m.incasso <= 0 ? 'OGGI' : 'tra ' + m.incasso + ' gg'}`, m.incasso <= 0 && !v.fatto.incasso)}
      </div>`;
  }
  function macchinaAperta(a, fineGiorno = false) {
    a.fatta = true; const m = s.macchine[a.id]; if (!m) return;
    if (C[a.id].pubblico && a.su && Math.random() < .4) { m.monete = 0; return; } // nessuna segnalazione: lo scopri al prossimo incasso
    m.stelle = Math.max(1, m.stelle - .5);
    if (fineGiorno) { g.chicchiOggi -= 12; g.note.push(`🚪 ${C[a.id].nome}: macchina rimasta aperta tutto il giorno (−12)`); return; }
    g.daChiudere[a.id] = true; g.note.push(`🚪 ${C[a.id].nome}: hai lasciato la macchina aperta`);
    avviso(`📞 <b>${C[a.id].nome}</b>: «Hai lasciato la macchina aperta! Torna a chiuderla.»`); vibra([80, 60, 80]); aggiornaPin();
  }
  function lasciaVisita(id) { const st = c3?.stato?.() || {};
    if (st.su || st.giu) { g.lasciate[id] = st; g.aperte.push({ id, su: !!st.su, quando: g.t + 999, fatta: false }); }
    delete root.dataset.visita; c3?.distruggi(); c3 = null; }
  function esciVisita(id) {
    const m = s.macchine[id];
    if (m.incasso <= 0 && !g.visitati[id].fatto.incasso) { avviso('💶 Qui l\'incasso è <b>obbligatorio</b> oggi: apri lo sportello di sopra e tocca <b>💶 incasso</b> in alto (o la cassetta grigia delle monete con la ✋).', 5000); vibra([40, 40, 40]); return; }
    const st = c3?.stato?.() || {};
    if (st.su || st.giu) { g.lasciate[id] = st; g.aperte.push({ id, su: !!st.su, quando: g.t + caz(12, 30), fatta: false }); }
    else { if (g.daChiudere[id]) g.note.push(`✔ ${C[id].nome}: sei tornato a chiuderla`); delete g.lasciate[id]; delete g.daChiudere[id]; }
    if (s.macchine[id].tipo === 'solista') s.macchine[id].extraVend = 0;
    tut(6, 7); salva(); mappa();
  }

  // ═══════════ 4. FINE GIORNATA ═══════════
  function fineGiornata() {
    clearInterval(timer); c3?.distruggi(); c3 = null;
    for (const a of g.aperte) if (!a.fatta) macchinaAperta(a, true);
    for (const id of Object.keys(g.daChiudere)) { g.chicchiOggi -= 12; g.note.push(`🚪 ${C[id].nome}: non sei tornato a chiuderla (−12)`); }
    let chicchi = g.chicchiOggi; const righe = [];
    for (const c of attivi()) {
      const m = s.macchine[c.id], v = g.visitati[c.id], op = coperto(c.id);
      if (!v && op) { // l'operaio fa il giro al posto tuo
        const O = OPERAI.find((x) => x.id === op.id) || OPERAI[1], sbaglio = (DIFFICILE[m.tipo] || 0) * (1 - O.brav), scordati = []; let merce = 0; // sbaglio: 0 sulla Colibrì, fino a 0.5 con Bepi sulla più grande
        const carica = (t, fino) => { const prima = m.liv[t] || 0, dopo = Math.max(prima, capDi(m, t) * fino); merce += (dopo - prima) * (PREZZO[t] || 2); m.liv[t] = dopo; };
        for (const p of PRODOTTI) carica(p.id, .85 * (1 - sbaglio * .5));
        for (const t of m.tipo === 'bianchi' ? IN_PIU_BIG : m.tipo === 'solista' && m.extraTipo ? [m.extraTipo] : []) { if (Math.random() < sbaglio) scordati.push(P[t].nome.toLowerCase()); else carica(t, .85); }
        m.sp ||= { polvere: null, secchio: 0, vaschetta: 0 };
        for (const [k, nome, fai] of [['secchio', 'il secchio', () => { m.secchio = 0; m.sp.secchio = 0; }], ['fondi', 'i fondi', () => { m.fondi = 0; }], ['cassetto', 'il cassetto', () => { m.cassetto = 0; m.sp.vaschetta = 0; m.sp.polvere = null; }]]) { if (Math.random() < sbaglio * .6) scordati.push(nome); else fai(); }
        if (m.guasto && m.guasto !== 'caldaia' && Math.random() < .6 * (1 - sbaglio * .8)) { m.guasto = null; m.giorniGuasto = 0; }
        let inc = 0; if (m.incasso <= 2) { inc = Math.round(m.monete * (s.contratti[c.id]?.sconto || 1) / 10 * .7); m.monete = 0; m.incasso = 11; }
        merce = Math.round(merce); const guad = 6 + inc - merce; chicchi += guad; m.noto = { liv: { ...m.liv }, giorniFa: 0 };
        righe.push(`👷 ${op.nome} da ${c.icona} ${c.nome}: caricato e pulito${merce ? `, merce −${merce}` : ''}${inc ? `, incasso +${inc}` : ''}${scordati.length ? ` · 🙈 ha scordato ${scordati.join(', ')}` : ''}${m.guasto ? ' · ⚠️ guasto rimasto' : ''} → <b>${guad >= 0 ? '+' : ''}${guad}</b>`); continue; }
      if (!v) { righe.push(`⏭️ ${c.nome}: saltato`); continue; }
      const pieno = PRODOTTI.reduce((t, p) => t + Math.min(1, m.liv[p.id] / capDi(m, p.id)), 0) / PRODOTTI.length;
      const pul = ['secchio', 'cassetto', 'fondi'].filter((k) => v.fatto[k]).length;
      const rip = (v.riparati || 0) * 6 + (v.bonus || 0);
      const guad = Math.round(pieno * 12) + pul * 2 + (v.incassoChicchi || 0) + rip;
      chicchi += guad;
      m.stelle = Math.min(5, m.stelle + (pieno > .7 ? .5 : 0) + (pul === 3 ? .25 : 0));
      m.noto = { liv: { ...m.liv }, giorniFa: 0 };
      righe.push(`${c.icona} ${c.nome}: pieno ${Math.round(pieno * 100)}%, pulizie ${pul}/3${v.incassoChicchi ? `, incasso +${v.incassoChicchi}` : ''}${rip ? `, riparazioni +${rip}` : ''}${m.guasto ? ' · ⚠️ guasto non sistemato' : ''} → <b>+${guad}</b>`);
    }
    // Kamy: meno tempo ci metti, più guadagni. Rientri presto = fino a ×1.3; all'ultimo minuto = ×0.9 (prima 0.8) (solo sui guadagni, non sulle multe)
    { const avanzo = Math.max(0, g.fine - g.t), molt = +(0.9 + 0.4 * Math.min(1, avanzo / 90)).toFixed(2), base = chicchi - g.chicchiOggi;
      if (base > 0) { const extra = Math.round(base * molt) - base; chicchi += extra;
        righe.push(`⏱️ Rientro alle ${ora(g.t)} (limite ${ora(g.fine)}): velocità <b>×${molt}</b> → <b>${extra >= 0 ? '+' : ''}${extra}</b>`); } }
    if (s.operai.length) { const paga = s.operai.reduce((t, o) => t + (OPERAI.find((x) => x.id === o.id)?.paga ?? PAGA), 0); chicchi -= paga; righe.push(`👷 Paga degli operai: <b>−${paga}</b>`); }
    s.chicchi = Math.max(0, s.chicchi + chicchi);
    s.storia.push({ giorno: s.giorno, chicchi, ora: Math.round(g.t) }); if (s.storia.length > 60) s.storia.shift();
    const nuovoRecord = chicchi > s.record; if (nuovoRecord) s.record = chicchi;
    const vis = Object.values(g.visitati), tutti = attivi().every((c) => g.visitati[c.id] || coperto(c.id));
    const presi = { primo: true, tutti, riparo: vis.some((v) => (v.riparati || 0) > 0),
      pulito: vis.filter((v) => ['secchio', 'cassetto', 'fondi'].every((k) => v.fatto[k])).length >= 3,
      nuovo: Object.keys(s.contratti).length > 0, squadra: s.operai.length > 0, soffia: (s.soffiati || 0) > 0,
      stelle: attivi().some((c) => s.macchine[c.id].stelle >= 5), mese: s.giorno >= 30 };
    const nuoviObi = OBIETTIVI.filter(([k]) => presi[k] && !s.obiettivi.includes(k));
    s.obiettivi.push(...nuoviObi.map(([k]) => k));
    try { onFineGiornata?.({ giorno: s.giorno, chicchi, totale: s.chicchi, record: s.record, obiettivi: s.obiettivi.filter((k) => OBIETTIVI.some(([o]) => o === k)).length }); } catch {}
    const note = g.note; g = null;
    s.giorno += 1; passaGiorno(s); s.tut = 0;
    for (const c of s.mondo.clienti) if (c.owner === IO && s.macchine[c.id]) { c.stelle = +s.macchine[c.id].stelle.toFixed(2); c.ownerNome = s.azienda; }
    rivaliGiorno(); salva();
    if (inRete) rete.pubblica({ nome: s.azienda, media: +mediaMia().toFixed(2), stelle: Object.fromEntries(s.clienti.map((id) => [id, +s.macchine[id].stelle.toFixed(2)])) }).catch((e) => console.warn(e));
    root.innerHTML = hud(`Fine del giorno ${s.giorno - 1}`, 'Ecco com\'è andata') + `
    <div class="cg-corpo"><div class="cg-card" style="text-align:center"><div>Chicchi guadagnati oggi${nuovoRecord && chicchi > 0 ? ' · 🏆 nuovo record!' : ''}</div><div class="cg-gross">${CHICCO.replace(/16/g, '30')} ${chicchi >= 0 ? '+' : ''}${chicchi}</div></div>
      ${nuoviObi.length ? `<div class="cg-card cg-obi-new">${nuoviObi.map(([, ico, nome, desc]) => `<div class="cg-ob cg-ok"><span>${ico}</span><div><b>🏅 Obiettivo: ${nome}</b><small>${desc}</small></div></div>`).join('')}</div>` : ''}
      <div class="cg-card">${righe.map((r) => `<div style="padding:5px 0">${r}</div>`).join('')}</div>
      ${note.length ? `<div class="cg-card">${note.map((r) => `<div style="padding:4px 0">${r}</div>`).join('')}</div>` : ''}
      <div class="cg-card" style="color:#6a7a72;font-size:14px">Quello che hai saltato lo ritrovi peggio domani: il secchio si riempie, nel cassetto viene la muffa, i fondi sbordano.</div>
    </div>
    <div class="cg-fondo"><button class="cg-b" data-a="nuovoGiorno">☀️ Giorno ${s.giorno}: al magazzino</button></div>`;
  }

  // ═══════════ tocchi ═══════════
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    const a = b.dataset.a, p = b.dataset.p;
    if (a === 'esci') return chiudi();
    if (a === 'tutSalta') { s.tut = 0; s.visto = true; salva(); return root.querySelector('.tut')?.remove(); }
    if (a === 'muto') { musica.muto(!musica.eMuto()); b.textContent = musica.eMuto() ? '🔇' : '🎵'; return; }
    if (a === 'chiavetta') { if (s.chicchi < COSTO_CHIAVETTA) return; s.chicchi -= COSTO_CHIAVETTA; s.chiavette++; vola(b, '🔌'); vibra(10); salva(); return disegnaFurgone(); }
    if (a === 'piu') { if (casOccupate() + P[p].caselle > s.caselle || s.chicchi < PREZZO[p]) return; s.chicchi -= PREZZO[p]; s.furgone[p] = Math.ceil(s.furgone[p] - .05) + 1; vola(b, P[p].icona); vibra(8); salva(); return setTimeout(disegnaFurgone, 380); }
    if (a === 'meno') { if (s.furgone[p] >= .95) s.chicchi += PREZZO[p]; s.furgone[p] = Math.max(0, Math.ceil(s.furgone[p] - .05) - 1); vibra(8); salva(); return disegnaFurgone(); }
    if (a === 'parti') return iniziaGiro();
    if (a === 'lavagna') return lavagna();
    if (a === 'ufficio') return ufficio();
    if (a === 'magazzino') return magazzino();
    if (a === 'nuovoGiorno') return avvio();
    if (a === 'aiuto') return aiutoGioco();
    if (a === 'tabUff') { tabUff = p; return ufficio(); }
    if (a === 'compraFurgone') { const x = FURGONI.find(([cas]) => cas > s.caselle); if (!x || s.chicchi < x[1]) return; s.chicchi -= x[1]; s.caselle = x[0]; vibra([20, 40, 20]); salva(); return ufficio(); }
    if (a === 'grande') { const cid = b.dataset.c, m = s.macchine[cid]; if (!grande || !m || m.tipo === 'solista' || s.chicchi < GRANDE.costo) return;
      const d = document.createElement('div'); d.className = 'cg-velo'; // la polvere in più si sceglie all'installazione (Kamy)
      d.innerHTML = `<div class="cg-foglio"><h3>⬆️ ${GRANDE.nome} da ${C[cid]?.nome || ''}</h3><p>Che polvere metti nel quarto bussolotto? Ogni posto ha i suoi gusti: poi la cambi solo quando è finita, o se il cliente te lo chiede.</p>
        <div style="display:grid;gap:8px">${EXTRA.map((e) => `<button class="cg-b" data-e="${e.id}">${e.icona} ${e.nome}</button>`).join('')}<button class="cg-b cg-sec" data-chiudi>Annulla</button></div></div>`;
      root.append(d); d.addEventListener('click', (ev) => { if (ev.target.closest('[data-chiudi]')) return d.remove(); const x = ev.target.closest('[data-e]'); if (!x) return; d.remove();
        s.chicchi -= GRANDE.costo; m.tipo = 'solista'; m.extraTipo = x.dataset.e; m.liv[m.extraTipo] = 0; m.extraVend = 0; vibra([20, 40, 20]); salva(); ufficio(); }); return; }
    if (a === 'regina') { const m = s.macchine[b.dataset.c]; if (!m || m.tipo === 'bianchi') return; if (!usaBuono()) { if (s.chicchi < BIG.costo) return; s.chicchi -= BIG.costo; } m.tipo = 'bianchi';
      if (m.liv.orzo) delete m.liv.orzo; delete m.extraTipo; delete m.richiesta; for (const t of IN_PIU_BIG) m.liv[t] ??= 0; vibra([20, 40, 20, 40, 60]); salva(); return ufficio(); }
    if (a === 'piccola') { const m = s.macchine[b.dataset.c]; if (!m || (m.tipo !== 'solista' && m.tipo !== 'bianchi') || s.chicchi < GRANDE.giu) return; for (const e of AGGIUNTE) delete m.liv[e.id]; s.chicchi -= GRANDE.giu; m.tipo = 'colibri';
      for (const q of PRODOTTI) m.liv[q.id] = Math.min(m.liv[q.id], q.cap); for (const e of EXTRA) delete m.liv[e.id]; delete m.extraTipo; delete m.richiesta; vibra(20); salva(); return ufficio(); }
    if (a === 'trMac') { trMac = p; return trattativa(b.dataset.c); }
    if (a === 'trPol') { trPol = p; return trattativa(b.dataset.c); }
    if (a === 'assumi') { const o = OPERAI.find((x) => x.id === p); if (!o || s.chicchi < o.costo || s.operai.some((x) => x.id === p)) return; s.chicchi -= o.costo; s.operai.push({ id: o.id, nome: o.nome, clienti: [] }); vibra([20, 40, 20]); salva(); return ufficio(); }
    if (a === 'assegna') { const h = s.operai.find((x) => x.id === p), cid = b.dataset.c; if (!h) return; if (h.clienti.includes(cid)) h.clienti = h.clienti.filter((x) => x !== cid); else if (h.clienti.length < 2 && !coperto(cid)) h.clienti.push(cid); salva(); return ufficio(); }
    if (a === 'vai') return vai(b.dataset.c);
    if (a === 'veloce') { s.veloce = !s.veloce; salva(); b.classList.toggle('on', s.veloce); b.textContent = s.veloce ? '⏩ ×5' : '▶️ ×1'; return vibra(10); }
    if (a === 'centra') { g.mossoA = 0; const q = g.viaggio ? puntoA(g.viaggio.pc, Math.min(1, (g.t - g.viaggio.partenza) / g.viaggio.durata)) : nodo(g.pos); return centra(q.x, q.y, 1); }
    if (a === 'rientra') return vai('magazzino');
    if (a === 'offri') return offri(b.dataset.c, p, +b.dataset.prob, b, +b.dataset.costo);
    if (a === 'lasciaPerdere') return mappa();
    const id = root.dataset.visita;
    if (a === 'hs' && g && id) { const k = p;
      if (k === 'pol') return pulisci(id, 'pol');
      if (k === 'pSecchio') return pulisci(id, 'pSecchio');
      msg(b.title); if (tocco(id, { pezzo: NOME[k] })) return;
      if (k === 'cupola' || k === 'aletta') c3?.cambia(k); else if (k === 'piccolo' || k === 'grande') c3?.tappo(k);
      vibra(12); return; }
    if (a === 'quarto' && g && id) { if (serve('extra')) quarto(id); return; }
    if (a === 'incassoKpi' && g && id) { // scorciatoia: l'incasso dal bottone in alto
      if (!serve('incasso')) return; if (s.macchine[id].guasto === 'gettoniera') { g.t += 2; riparato(id, 'gettoniera'); if (!g.visitati[id].fatto.incasso) pulisci(id, 'incasso'); return msg('💶 Hai tolto la moneta incastrata: la gettoniera è sbloccata, e hai fatto l\'incasso'); }
      return pulisci(id, 'incasso'); }
    if (a === 'vaschettaKpi' && g && id) { // il vano del bicchiere a sportello aperto resta dietro l'aletta: si pulisce da qui (bug trovato in prova, 20 dic)
      if (attrezzo !== 'pennello') { attrezzo = 'pennello'; aggiornaAttrezzi(); } return pulisci(id, 'vaschetta'); }
    if (a === 'attrezzo') { attrezzo = p; vibra(10); return aggiornaAttrezzi(); }
    if (a === 'tabVis') { tabVis = tabVis === p ? null : p; focus = null; return pannello(); }
    if (a === 'carica' && g && id) { const m = s.macchine[id], pr = P[p]; if (s.furgone[p] <= .05) return msg(`Nel furgone non ci sono più ${pr.nome.toLowerCase()}`);
      if (b.classList.contains('hs')) setTimeout(() => msg(`${pr.icona} ${pr.nome}: <b>${m.liv[p].toFixed(1)}/${num(capDi(m, p))}</b> · nel furgone ${num(s.furgone[p])}`), 0);
      const q = Math.min(1, s.furgone[p]); s.furgone[p] = Math.max(0, s.furgone[p] - q); m.liv[p] = Math.min(capDi(m, p) + .3, m.liv[p] + q); g.visitati[id].caricato[p] = true; g.t += pr.min; piu(`+${pr.min}′`, b); vibra(12); return pannello(); }
    if (a === 'prova' && g && id) { const v = g.visitati[id]; v.prove = (v.prove || 0) + 1; v.esito = `<b>${PROVE.find((x) => x[0] === p)[1]}</b>: ${esitoProva(s.macchine[id], p)}`; g.t += 1; piu('+1′', b); return pannello(); }
    if (a === 'ripara' && g && id) {
      if (p === 'mixer' || p === 'mixerTe') return miniMixer(id, p);
      if (p === 'paletta') { g.t += 2; piu('+2′', b); return riparato(id, 'paletta'); }
      if (p === 'gettoniera') { g.t += 2; piu('+2′', b); return riparato(id, 'gettoniera'); }
      if (p === 'caldaia') { g.t += 6; piu('+6′', b); g.chicchiOggi -= 10; return riparato(id, 'caldaia'); } }
    if (a === 'esciVisita' && g && id) return esciVisita(id);
  });
  // Versare "a occhio": tieni premuto sul pezzo e la polvere scende; se esageri sborda e sporca.
  function iniziaVersa(id, p) {
    const pr = P[p], m = s.macchine[id], cap = capDi(m, p); g.t += pr.min; piu(`+${pr.min}′`, root.querySelector('.vs-msg')); g.visitati[id].caricato[p] = true;
    let t0 = performance.now(); clearInterval(versa);
    versa = setInterval(() => {
      const t1 = performance.now(), q = Math.min((t1 - t0) / 1000 * .9, s.furgone[p]); t0 = t1; if (q <= 0) return fineVersa();
      s.furgone[p] -= q; m.liv[p] += q;
      if (m.liv[p] > cap + .02) { m.liv[p] = cap; s.furgone[p] = Math.max(0, s.furgone[p] - .25); (m.sp ||= { polvere: null, secchio: 0, vaschetta: 0 }).polvere = p; fineVersa(); msg('💥 Sbordato! Polvere dappertutto: prendi il 🖌️ pennello e tocca un contenitore per pulire, sennò il cliente vende meno.'); barra(pr, 1, cap, cap, true); aggiornaLivelli(id); vibra([60, 40, 60]); return; }
      msg(`${pr.icona} ${pr.nome}: <b>${m.liv[p].toFixed(1)}/${num(cap)}</b> · nel furgone ${num(s.furgone[p])}`); barra(pr, m.liv[p] / cap, m.liv[p], cap);
      kpiDisegna(id); aggiornaLivelli(id);
    }, 50);
  }
  // barra grande mentre versi (Kamy: non si capiva quando sbordava): verde, poi arancione «quasi pieno», poi rossa «SBORDATO»
  let barraT = null;
  function barra(pr, f, liv, cap, sbordato) { const sc = root.querySelector('.vs-scena'); if (!sc) return; let el = sc.querySelector('.vs-barra'); if (!el) { el = document.createElement('div'); el.className = 'vs-barra'; sc.appendChild(el); }
    const stato = sbordato ? 'rosso' : f > .85 ? 'quasi' : '';
    el.className = 'vs-barra ' + stato; el.style.display = '';
    el.innerHTML = `<b>${pr.icona} ${pr.nome}</b><div class="vb-b"><i style="width:${Math.round(Math.min(1, f) * 100)}%"></i></div><span>${sbordato ? '💥 SBORDATO! Hai sporcato la macchina' : f > .85 ? `⚠️ Quasi pieno: fermati! ${liv.toFixed(1)}/${num(cap)}` : `${liv.toFixed(1)} / ${num(cap)}`}</span>`;
    clearTimeout(barraT); if (sbordato) barraT = setTimeout(() => { el.style.display = 'none'; }, 4500); }
  function barraVia() { const el = root.querySelector('.vs-barra'); if (el && !el.classList.contains('rosso')) { clearTimeout(barraT); barraT = setTimeout(() => { el.style.display = 'none'; }, 1200); } }
  function fineVersa() { if (!versa) return; barraVia(); tut(5, 6); clearInterval(versa); versa = null; for (const k of Object.keys(s.furgone)) s.furgone[k] = Math.round(s.furgone[k] * 20) / 20; pannello(); }

  root.addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-versa]'), id = root.dataset.visita; if (!b || b.disabled || !g || !id) return; e.preventDefault(); iniziaVersa(id, b.dataset.versa); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) root.addEventListener(ev, () => { if (versa && tabVis === 'fila') fineVersa(); });
  window.addEventListener('resize', () => { if (g && root.querySelector('.cg-mapbox')) mappa(); });

  avvio();
  return { root, stato: () => s, nuova: () => { s = nuovaPartita(); salva(); root.innerHTML = ''; avvio(); } };
}

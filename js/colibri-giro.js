// ☕ Colibrì Coffee Road — magazzino, furgone, agenda incassi e giro (pezzo 5 della prima versione).
// Scheda completa: idee/colibri.md · La macchina disegnata: js/colibri.js
//
// Come funziona una giornata:
// 1. MAGAZZINO: guardi l'agenda incassi e le stime dei clienti, carichi il furgone (spazio a caselle).
// 2. GIRO: mappa coi clienti, scegli tu l'ordine. Il tempo è TOTALE (8:00 → 12:30) e scorre sempre.
// 3. VISITA: carichi a occhio (una busta per tocco), pulisci, fai l'incasso. Niente è obbligatorio,
//    tranne l'incasso quando il conto alla rovescia del posto arriva a zero.
// 4. Regola d'oro: quello che salti lo ritrovi peggio la volta dopo (secchio che trabocca, muffa, fondi che sbordano).
// 5. Se un cliente resta senza qualcosa, ti chiama durante il giro.
//
// DA FARE:
// - FATTO (19 dic): nella visita c'è la Colibrì 3D (js/colibri3d.js): per ogni lavoro vanno aperti gli sportelli/coperchi giusti;
//   macchina dimenticata aperta = chiamata, o incasso sparito nei posti pubblici. Mancano i gesti veri (versare, mixer, pennellino);
// - salvataggi nel cloud di Chiacchiere al posto del localStorage; chicchi → monete del Borgo; classifica tra colleghi;
// - giro del giorno uguale per tutti (stesso seme), eventi (ferie, caldo, fiera), richieste di polveri, macchina dimenticata aperta.

import { startColibri3D } from './colibri3d.js?v=2';

const CHIAVE = 'colibri_giro_v1';
const INIZIO = 8 * 60, FINE = 12 * 60 + 30; // il giro va dalle 8:00 alle 12:30
const SEC_PER_MIN = 0.8; // secondi veri per ogni minuto di gioco
const CASELLE_FURGONE = 22;

const PRODOTTI = [
  { id: 'grani', nome: 'Caffè in grani', unita: 'busta', icona: '☕', colore: '#6e4127', caselle: 1, cap: 2, min: 1 },
  { id: 'latte', nome: 'Latte', unita: 'busta', icona: '🥛', colore: '#efe3cc', caselle: 1, cap: 2, min: 1 },
  { id: 'cioc', nome: 'Cioccolato', unita: 'busta', icona: '🍫', colore: '#5b3a27', caselle: 1, cap: 2, min: 1 },
  { id: 'te', nome: 'Tè al limone', unita: 'busta', icona: '🍋', colore: '#e0b04a', caselle: 1, cap: 2, min: 1 },
  { id: 'zucchero', nome: 'Zucchero', unita: 'busta', icona: '🍬', colore: '#f1ede2', caselle: 1, cap: 2, min: 1 },
  { id: 'bicchieri', nome: 'Bicchieri', unita: 'stecca', icona: '🥤', colore: '#bfe0ec', caselle: 2, cap: 3, min: 2 },
  { id: 'palette', nome: 'Palette', unita: 'pacco', icona: '🥄', colore: '#e6d6b3', caselle: 1, cap: 1, min: 1 },
];
const P = Object.fromEntries(PRODOTTI.map((p) => [p.id, p]));

// Clienti inventati (nessun cliente vero). Consumi = unità al giorno.
const CLIENTI = [
  { id: 'cantiere', nome: 'Cantiere Navale', icona: '🚢', pubblico: false, x: 118, y: 150, c: { grani: .7, latte: .1, cioc: .05, te: .05, zucchero: .4, bicchieri: .8, palette: .15 } },
  { id: 'biblio', nome: 'Biblioteca Civica', icona: '📚', pubblico: true, x: 228, y: 150, c: { grani: .25, latte: .25, cioc: .25, te: .2, zucchero: .2, bicchieri: .6, palette: .12 } },
  { id: 'studio', nome: 'Studio Tergeste', icona: '💼', pubblico: false, x: 272, y: 290, c: { grani: .5, latte: .35, cioc: .1, te: .1, zucchero: .25, bicchieri: .75, palette: .15 } },
  { id: 'palestra', nome: 'Palestra del Molo', icona: '🏋️', pubblico: true, x: 140, y: 330, c: { grani: .2, latte: .2, cioc: .15, te: .35, zucchero: .15, bicchieri: .5, palette: .1 } },
  { id: 'officina', nome: 'Officina Bora', icona: '🔧', pubblico: false, x: 300, y: 425, c: { grani: .55, latte: .15, cioc: .05, te: .05, zucchero: .35, bicchieri: .7, palette: .15 } },
  { id: 'scuola', nome: 'Scuola del Rione', icona: '🏫', pubblico: true, x: 178, y: 470, c: { grani: .2, latte: .3, cioc: .45, te: .3, zucchero: .3, bicchieri: .9, palette: .2 } },
];
const C = Object.fromEntries(CLIENTI.map((c) => [c.id, c]));
const MAGAZZINO = { id: 'magazzino', nome: 'Magazzino', x: 330, y: 548 };

// Il chicco di caffè (disegnato, l'emoji dei fagioli non va bene).
const CHICCO = '<svg viewBox="0 0 20 20" width="16" height="16" style="vertical-align:-2px"><ellipse cx="10" cy="10" rx="6.5" ry="8.5" transform="rotate(25 10 10)" fill="#7a4a2a" stroke="#4a2a16" stroke-width="1.2"/><path d="M7.5 3.5 C12 7 8 13 12.5 16.5" stroke="#f3dcc0" stroke-width="1.4" fill="none" stroke-linecap="round"/></svg>';

const ora = (m) => { const h = Math.floor(m / 60), mm = Math.floor(m % 60); return `${h}:${String(mm).padStart(2, '0')}`; };
const caz = (a, b) => a + Math.random() * (b - a);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const minutiViaggio = (a, b) => Math.round(dist(a, b) / 11 + 4);

// ─── stato e salvataggio ───
function nuovaPartita() {
  const macchine = {};
  for (const c of CLIENTI) {
    const liv = {}; for (const p of PRODOTTI) liv[p.id] = +(p.cap * caz(.35, .85)).toFixed(2);
    macchine[c.id] = {
      liv, secchio: caz(.2, .6), fondi: caz(.2, .6), cassetto: Math.floor(caz(0, 3)), monete: Math.round(caz(30, 160)),
      incasso: 2 + Math.floor(Math.random() * 10), stelle: 4,
      noto: { liv: { ...liv }, giorniFa: 1 }, // quello che sai dall'ultima visita
    };
  }
  macchine[CLIENTI[2].id].incasso = 1; // un incasso vicino per far vedere l'agenda
  return { giorno: 1, chicchi: 0, macchine, furgone: Object.fromEntries(PRODOTTI.map((p) => [p.id, 0])), storia: [] };
}
function carica() { try { const s = JSON.parse(localStorage.getItem(CHIAVE)); if (s?.macchine) return s; } catch {} return nuovaPartita(); }
function salva(s) { try { localStorage.setItem(CHIAVE, JSON.stringify(s)); } catch {} }

// Un giorno che passa per tutte le macchine (consumi con un po' di caso).
function passaGiorno(s) {
  for (const c of CLIENTI) {
    const m = s.macchine[c.id], f = caz(.8, 1.25);
    let finito = false;
    for (const p of PRODOTTI) { m.liv[p.id] = Math.max(0, m.liv[p.id] - c.c[p.id] * f); if (m.liv[p.id] <= 0.01) finito = true; }
    const vendita = (m.liv.bicchieri > 0 && m.liv.grani > 0) ? 1 : .35;
    m.monete += Math.round(c.c.bicchieri * 100 * f * .5 * vendita);
    m.secchio += .32 * f; m.fondi += c.c.grani * f * .9; m.cassetto += 1; m.incasso -= 1;
    m.noto.giorniFa += 1;
    if (finito) m.stelle = Math.max(1, m.stelle - .5);
  }
}

// ─── grafica ───
const FURGONE_SVG = `<svg viewBox="0 0 64 40" width="44" height="28"><g>
  <rect x="2" y="8" width="42" height="22" rx="5" fill="#fbfaf6" stroke="#2c3e36" stroke-width="2"/>
  <path d="M44 14 h9 l8 9 v7 h-17 z" fill="#fbfaf6" stroke="#2c3e36" stroke-width="2" stroke-linejoin="round"/>
  <path d="M47 16 h5 l5 6 h-10 z" fill="#9fd3e6"/>
  <rect x="2" y="19" width="42" height="5" fill="#2f6d5a"/><text x="23" y="17" font-size="6.5" font-weight="800" text-anchor="middle" fill="#2f6d5a" font-family="system-ui">COLIBRÌ</text>
  <circle cx="14" cy="31" r="5.5" fill="#2c3e36"/><circle cx="14" cy="31" r="2.2" fill="#ccc"/>
  <circle cx="50" cy="31" r="5.5" fill="#2c3e36"/><circle cx="50" cy="31" r="2.2" fill="#ccc"/></g></svg>`;

function mappaSVG() {
  const strade = [
    'M60 560 C140 520 230 540 330 548', 'M118 150 C170 140 200 150 228 150', 'M228 150 C260 200 270 240 272 290',
    'M140 330 C190 300 230 290 272 290', 'M272 290 C300 340 305 380 300 425', 'M300 425 C320 470 330 510 330 548',
    'M178 470 C230 450 270 440 300 425', 'M140 330 C150 390 160 430 178 470', 'M118 150 C120 220 128 280 140 330',
    'M178 470 C220 510 280 540 330 548', 'M228 150 C300 120 360 140 380 180', 'M272 290 C320 280 360 300 390 330',
  ];
  return `<svg viewBox="0 0 400 600" class="cg-map" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="cgMare" x1="0" x2="1"><stop offset="0" stop-color="#2f7fa8"/><stop offset="1" stop-color="#5fb0cf"/></linearGradient>
    <linearGradient id="cgTerra" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#efe6d2"/><stop offset="1" stop-color="#e6dbc2"/></linearGradient>
    <pattern id="cgOnde" width="40" height="18" patternUnits="userSpaceOnUse"><path d="M0 9 q10 -7 20 0 t20 0" stroke="#fff" stroke-opacity=".25" stroke-width="2" fill="none"/></pattern>
  </defs>
  <rect width="400" height="600" fill="url(#cgTerra)"/>
  <path d="M0 0 H70 C95 80 60 140 80 210 C100 280 70 360 95 430 C110 490 70 540 60 600 H0 Z" fill="url(#cgMare)"/>
  <path d="M0 0 H70 C95 80 60 140 80 210 C100 280 70 360 95 430 C110 490 70 540 60 600 H0 Z" fill="url(#cgOnde)"/>
  <path d="M78 330 h40 v12 h-40 z" fill="#cbbd9f"/><path d="M80 210 h32 v10 h-32 z" fill="#cbbd9f"/>
  <circle cx="40" cy="120" r="9" fill="#fff" opacity=".85"/><path d="M34 120 l6 -16 l6 16 z" fill="#e9e3d6"/>
  <ellipse cx="330" cy="215" rx="42" ry="26" fill="#bcd9a5"/><ellipse cx="215" cy="385" rx="34" ry="20" fill="#bcd9a5"/>
  <ellipse cx="350" cy="420" rx="22" ry="15" fill="#bcd9a5"/>
  ${[[300, 200], [350, 230], [320, 235], [205, 380], [228, 392], [345, 425]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7" fill="#8fc07a"/>`).join('')}
  ${strade.map((d) => `<path d="${d}" stroke="#d5c8aa" stroke-width="15" fill="none" stroke-linecap="round"/>`).join('')}
  ${strade.map((d) => `<path d="${d}" stroke="#fbf7ee" stroke-width="10" fill="none" stroke-linecap="round"/>`).join('')}
  ${strade.map((d) => `<path d="${d}" stroke="#e2d6b8" stroke-width="1.5" stroke-dasharray="6 7" fill="none"/>`).join('')}
  <path class="cg-rotta" d="" stroke="#2f6d5a" stroke-width="4" stroke-dasharray="2 8" stroke-linecap="round" fill="none"/>
  <text x="22" y="300" font-size="13" font-weight="800" fill="#fff" opacity=".7" transform="rotate(-80 22 300)" font-family="system-ui">MARE</text>
</svg>`;
}

const CSS = `
.cg{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;background:#f6f0e4;font-family:system-ui,sans-serif;color:#2c3e36;user-select:none;-webkit-user-select:none}
.cg-hud{display:flex;align-items:center;gap:10px;padding:max(10px,env(safe-area-inset-top)) 12px 10px;background:linear-gradient(135deg,#2f6d5a,#1f3f36);color:#fff;box-shadow:0 4px 18px rgba(0,0,0,.25);z-index:3}
.cg-hud b{display:block;font-size:16px}.cg-hud small{opacity:.85;font-size:12px}
.cg-hud .cg-sp{flex:1}
.cg-pill{background:rgba(255,255,255,.16);border-radius:12px;padding:6px 10px;font-weight:800;font-size:14px;white-space:nowrap}
.cg-x{width:38px;height:38px;border-radius:12px;border:0;background:rgba(255,255,255,.16);color:#fff;font-size:18px}
.cg-corpo{flex:1;overflow:auto;-webkit-overflow-scrolling:touch;padding:12px 12px 90px;min-height:0}
.cg-tit{font-size:13px;font-weight:800;letter-spacing:.6px;color:#6a7a72;margin:14px 4px 8px;text-transform:uppercase}
.cg-card{background:#fffdf8;border-radius:18px;box-shadow:0 3px 12px rgba(60,50,30,.09);padding:12px;margin-bottom:10px}
.cg-agenda{display:flex;gap:8px;overflow-x:auto;padding-bottom:4px}
.cg-chip{flex:0 0 auto;border-radius:14px;padding:8px 10px;font-weight:700;font-size:13px;text-align:center;min-width:76px}
.cg-chip b{display:block;font-size:20px}
.cg-v{background:#dcefdc;color:#2e6b39}.cg-g{background:#fbeec6;color:#8a6312}.cg-r{background:#f8d4cf;color:#9b2c22}
.cg-cli{display:flex;gap:10px;align-items:center}
.cg-ico{width:44px;height:44px;border-radius:14px;background:#eef3ee;display:grid;place-items:center;font-size:24px;flex:0 0 auto}
.cg-cli h4{margin:0;font-size:15px}.cg-cli small{color:#6a7a72}
.cg-barre{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-top:10px}
.cg-bar{height:46px;border-radius:8px;background:#eee7da;position:relative;overflow:hidden}
.cg-bar i{position:absolute;left:0;right:0;bottom:0;border-radius:0 0 8px 8px;box-shadow:inset 0 2px 0 rgba(0,0,0,.14)}
.cg-bar span{position:absolute;inset:auto 0 2px 0;text-align:center;font-size:13px}
.cg-bar.cg-vuoto{outline:2px solid #d64b3b}
.cg-furg{display:grid;grid-template-columns:repeat(11,1fr);gap:4px;margin:10px 0}
.cg-slot{aspect-ratio:1;border-radius:6px;background:#eee7da;border:1px solid #e0d6c2}
.cg-righe{display:grid;gap:8px}
.cg-riga{display:flex;align-items:center;gap:10px}
.cg-riga .cg-nm{flex:1;font-weight:700;font-size:14px}.cg-riga .cg-nm small{display:block;font-weight:500;color:#6a7a72;font-size:12px}
.cg-pm{width:40px;height:40px;border-radius:12px;border:0;font-size:22px;font-weight:800;background:#e9efe9;color:#2f6d5a}
.cg-n{min-width:26px;text-align:center;font-weight:800;font-size:18px}
.cg-pieno{font-weight:800;font-size:14px}
.cg-fondo{position:absolute;left:0;right:0;bottom:0;padding:10px 12px max(12px,env(safe-area-inset-bottom));background:linear-gradient(transparent,#f6f0e4 30%);display:flex;gap:8px;justify-content:center;z-index:4}
.cg-b{border:0;border-radius:16px;padding:13px 18px;font-size:16px;font-weight:800;color:#fff;background:linear-gradient(135deg,#3f8a72,#2f6d5a);box-shadow:0 6px 16px rgba(47,109,90,.35)}
.cg-b.cg-sec{background:linear-gradient(135deg,#7a8086,#555b61);box-shadow:none}
.cg-b:disabled{opacity:.45}
.cg-mapbox{position:relative;flex:1;min-height:0;overflow:hidden}
.cg-map{position:absolute;inset:0;width:100%;height:100%}
.cg-pin{position:absolute;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;gap:2px;border:0;background:none;padding:0}
.cg-pin .cg-tondo{width:44px;height:44px;border-radius:16px;background:#fffdf8;display:grid;place-items:center;font-size:23px;box-shadow:0 4px 10px rgba(0,0,0,.25);border:3px solid #2f6d5a;position:relative}
.cg-pin .cg-et{background:rgba(255,253,248,.95);border-radius:8px;padding:2px 6px;font-size:11px;font-weight:800;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,.15)}
.cg-pin.cg-fatto .cg-tondo{border-color:#9aa39d;filter:grayscale(.6);opacity:.75}
.cg-pin.cg-allarme .cg-tondo{border-color:#d64b3b;animation:cgPulsa 1s infinite}
.cg-pin .cg-badge{position:absolute;right:-8px;top:-8px;background:#d64b3b;color:#fff;border-radius:10px;font-size:11px;font-weight:800;padding:1px 5px}
.cg-pin .cg-badge.cg-inc{background:#e0a81e;left:-8px;right:auto}
@keyframes cgPulsa{50%{box-shadow:0 0 0 7px rgba(214,75,59,.25)}}
.cg-van{position:absolute;transform:translate(-50%,-75%);transition:none;filter:drop-shadow(0 3px 4px rgba(0,0,0,.3));pointer-events:none;z-index:2}
.cg-avviso{position:absolute;left:10px;right:10px;top:10px;z-index:5;background:#fffdf8;border-left:6px solid #d64b3b;border-radius:14px;padding:10px 12px;font-weight:700;box-shadow:0 8px 20px rgba(0,0,0,.2);transition:transform .35s,opacity .35s}
.cg-avviso.cg-via{transform:translateY(-130%);opacity:0}
.cg-stock{display:flex;gap:6px;overflow-x:auto;padding:8px 10px;background:#fffdf8;box-shadow:0 -2px 10px rgba(0,0,0,.06);z-index:3}
.cg-stock span{flex:0 0 auto;background:#f1ebdf;border-radius:10px;padding:5px 8px;font-weight:800;font-size:13px}
.cg-vis{padding:0 0 90px}.cg-3d{height:46vh;min-height:300px}.cg-pan{padding:10px 12px}
.cg-mini{width:92px;flex:0 0 auto}.cg-mini svg{width:100%;height:auto;display:block}
.cg-az{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.cg-azb{border:0;border-radius:14px;padding:10px 8px;background:#eef3ee;color:#2c3e36;font-weight:800;font-size:14px;text-align:left;position:relative}
.cg-azb small{display:block;font-weight:600;color:#6a7a72;font-size:11px;margin-top:2px}
.cg-azb.cg-fatta{background:#dcefdc}.cg-azb.cg-fatta:disabled{opacity:1}.cg-azb.cg-fatta:disabled::after{content:'✓';position:absolute;right:10px;top:8px;color:#2e6b39;font-size:18px}.cg-azb.cg-male{background:#f8e0dc}
.cg-azb:disabled{opacity:.45}
.cg-sporco{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
.cg-sporco span{border-radius:10px;padding:5px 8px;font-size:12px;font-weight:800;background:#f1ebdf}
.cg-sporco .cg-guaio{background:#f8d4cf;color:#9b2c22}
.cg-piu{position:fixed;z-index:9;font-weight:900;color:#d64b3b;font-size:18px;pointer-events:none;animation:cgSu 1s forwards}
@keyframes cgSu{to{transform:translateY(-40px);opacity:0}}
.cg-stelle{color:#e0a81e;letter-spacing:1px}
.cg-gross{font-size:34px;font-weight:900;color:#2f6d5a}
`;

export function startColibriGiro({ onClose } = {}) {
  if (!document.getElementById('cg-css')) { const st = document.createElement('style'); st.id = 'cg-css'; st.textContent = CSS; document.head.append(st); }
  let s = carica();
  const root = document.createElement('div'); root.className = 'cg';
  document.body.append(root); document.body.style.overflow = 'hidden';
  const vibra = (ms) => { try { navigator.vibrate?.(ms); } catch {} };
  let timer = null, g = null, c3 = null; // g = stato del giro in corso · c3 = la Colibrì 3D della visita

  function chiudi() { clearInterval(timer); c3?.distruggi(); salva(s); root.remove(); document.body.style.overflow = ''; onClose?.(); }
  function hud(titolo, sotto, extra = '') {
    return `<div class="cg-hud"><button class="cg-x" data-a="esci" aria-label="Chiudi">✕</button>
      <div><b>${titolo}</b><small>${sotto}</small></div><div class="cg-sp"></div>${extra}<span class="cg-pill">${CHICCO} ${s.chicchi}</span></div>`;
  }
  const casOccupate = () => PRODOTTI.reduce((t, p) => t + s.furgone[p.id] * p.caselle, 0);
  const colore = (gg) => (gg <= 1 ? 'cg-r' : gg <= 5 ? 'cg-g' : 'cg-v');

  // ─── 1. MAGAZZINO ───
  function stima(c) { // livello stimato oggi: quello visto all'ultima visita meno il consumo medio dei giorni passati
    const m = s.macchine[c.id];
    return Object.fromEntries(PRODOTTI.map((p) => [p.id, Math.max(0, m.noto.liv[p.id] - c.c[p.id] * m.noto.giorniFa)]));
  }
  function barre(liv, stimato) {
    return `<div class="cg-barre">${PRODOTTI.map((p) => {
      const v = liv[p.id], pc = Math.min(100, (v / p.cap) * 100);
      return `<div class="cg-bar ${v <= .05 ? 'cg-vuoto' : ''}" title="${p.nome}"><i style="height:${pc}%;background:${p.colore}"></i><span>${stimato ? '' : ''}${p.icona}</span></div>`;
    }).join('')}</div>`;
  }
  function magazzino() {
    clearInterval(timer);
    const occ = casOccupate();
    const slots = []; for (const p of PRODOTTI) for (let i = 0; i < s.furgone[p.id] * p.caselle; i++) slots.push(p.colore);
    root.innerHTML = hud(`Giorno ${s.giorno} · Magazzino`, 'Carica il furgone e parti per il giro') + `
    <div class="cg-corpo">
      <div class="cg-tit">📅 Agenda incassi</div>
      <div class="cg-agenda">${[...CLIENTI].sort((a, b) => s.macchine[a.id].incasso - s.macchine[b.id].incasso).map((c) => {
        const gg = s.macchine[c.id].incasso;
        return `<div class="cg-chip ${colore(gg)}"><b>${gg <= 0 ? '!' : gg}</b>${c.icona} ${gg <= 0 ? 'oggi' : gg === 1 ? 'domani' : 'giorni'}</div>`;
      }).join('')}</div>
      <div class="cg-tit">📋 I tuoi clienti (stima di oggi)</div>
      ${CLIENTI.map((c) => { const m = s.macchine[c.id]; return `<div class="cg-card">
        <div class="cg-cli"><div class="cg-ico">${c.icona}</div><div style="flex:1"><h4>${c.nome}</h4>
        <small>Visto ${m.noto.giorniFa === 1 ? 'ieri' : `${m.noto.giorniFa} giorni fa`} · <span class="cg-stelle">${'★'.repeat(Math.round(m.stelle))}${'☆'.repeat(5 - Math.round(m.stelle))}</span>${c.pubblico ? ' · posto pubblico' : ''}</small></div></div>
        ${barre(stima(c), true)}</div>`; }).join('')}
      <div class="cg-tit">🚐 Il furgone · ${occ}/${CASELLE_FURGONE} caselle</div>
      <div class="cg-card">
        <div class="cg-furg">${Array.from({ length: CASELLE_FURGONE }, (_, i) => `<div class="cg-slot" style="${slots[i] ? `background:${slots[i]};border-color:rgba(0,0,0,.15)` : ''}"></div>`).join('')}</div>
        <div class="cg-righe">${PRODOTTI.map((p) => `<div class="cg-riga"><span style="font-size:24px">${p.icona}</span>
          <div class="cg-nm">${p.nome}<small>1 ${p.unita} = ${p.caselle} ${p.caselle > 1 ? 'caselle' : 'casella'} · nella Colibrì ne stanno ${p.cap}</small></div>
          <button class="cg-pm" data-a="meno" data-p="${p.id}">−</button><span class="cg-n">${s.furgone[p.id]}</span>
          <button class="cg-pm" data-a="piu" data-p="${p.id}" ${occ + p.caselle > CASELLE_FURGONE ? 'disabled' : ''}>+</button></div>`).join('')}</div>
      </div>
    </div>
    <div class="cg-fondo"><button class="cg-b" data-a="parti">🚐 Parti per il giro</button></div>`;
  }

  // ─── 2. GIRO ───
  function iniziaGiro() {
    const chiamate = [];
    for (const c of CLIENTI) {
      const m = s.macchine[c.id];
      const vuoto = PRODOTTI.find((p) => m.liv[p.id] <= .05);
      if (vuoto) chiamate.push({ id: c.id, quando: INIZIO + Math.round(caz(15, 120)), cosa: vuoto.nome, fatta: false });
    }
    g = { t: INIZIO, pos: MAGAZZINO, visitati: {}, viaggio: null, chiamate, aperte: [], avvisi: 0, chicchiOggi: 0, note: [] };
    salva(s); mappa(); avviaTimer();
  }
  function avviaTimer() {
    clearInterval(timer);
    timer = setInterval(() => {
      if (!g) return;
      g.t += 0.1 / SEC_PER_MIN;
      for (const ch of g.chiamate) if (!ch.fatta && g.t >= ch.quando && !g.visitati[ch.id]) {
        ch.fatta = true; s.macchine[ch.id].stelle = Math.max(1, s.macchine[ch.id].stelle - 1); g.chicchiOggi -= 10;
        g.note.push(`📞 ${C[ch.id].nome} ha chiamato: finito ${ch.cosa.toLowerCase()} (−10)`);
        avviso(`📞 <b>${C[ch.id].nome}</b>: «È finito ${ch.cosa.toLowerCase()}!»`); vibra([80, 60, 80]);
        aggiornaPin();
      }
      for (const a of g.aperte) if (!a.fatta && g.t >= a.quando) macchinaAperta(a);
      if (g.viaggio) {
        const v = g.viaggio; v.fatto = Math.min(v.durata, g.t - v.partenza);
        const k = v.fatto / v.durata, x = v.da.x + (v.a.x - v.da.x) * k, y = v.da.y + (v.a.y - v.da.y) * k;
        mettiVan(x, y);
        if (k >= 1) { g.pos = v.a; g.viaggio = null; if (v.a.id === 'magazzino') fineGiornata(); else visita(v.a.id); return; }
      }
      const el = root.querySelector('.cg-ora'); if (el) el.textContent = `🕗 ${ora(g.t)}`;
      if (g.t >= FINE && !g.finito) { g.finito = true; avviso('⏰ Sono le 12:30: si rientra in magazzino!'); vai('magazzino', true); }
    }, 100);
  }
  function avviso(html) {
    const box = root.querySelector('.cg-mapbox, .cg-corpo'); if (!box) return;
    const a = document.createElement('div'); a.className = 'cg-avviso cg-via'; a.innerHTML = html; box.append(a);
    requestAnimationFrame(() => a.classList.remove('cg-via'));
    setTimeout(() => { a.classList.add('cg-via'); setTimeout(() => a.remove(), 400); }, 3200);
  }
  function piu(testo, el) {
    const r = el?.getBoundingClientRect?.() || { left: innerWidth / 2, top: 120, width: 0 };
    const d = document.createElement('div'); d.className = 'cg-piu'; d.textContent = testo;
    d.style.left = r.left + r.width / 2 - 20 + 'px'; d.style.top = r.top + 'px'; document.body.append(d); setTimeout(() => d.remove(), 1000);
  }
  function stockHTML() { return `<div class="cg-stock">${PRODOTTI.map((p) => `<span>${p.icona} ${s.furgone[p.id]}</span>`).join('')}</div>`; }
  function mappa() {
    delete root.dataset.visita; c3?.distruggi(); c3 = null;
    root.innerHTML = hud(`Giorno ${s.giorno} · Il giro`, 'Tocca un cliente per andarci', '<span class="cg-pill cg-ora"></span>') + `
      <div class="cg-mapbox">${mappaSVG()}<div class="cg-pins"></div><div class="cg-van">${FURGONE_SVG}</div></div>
      ${stockHTML()}
      <div class="cg-fondo" style="position:relative;background:#f6f0e4"><button class="cg-b cg-sec" data-a="rientra">🏁 Rientra in magazzino</button></div>`;
    root.querySelector('.cg-ora').textContent = `🕗 ${ora(g.t)}`;
    aggiornaPin(); mettiVan(g.pos.x, g.pos.y);
  }
  // coordinate della mappa (viewBox 400x600, slice) → pixel del box
  function aPixel(x, y) {
    const box = root.querySelector('.cg-mapbox'); if (!box) return [0, 0];
    const W = box.clientWidth, H = box.clientHeight, sc = Math.max(W / 400, H / 600);
    return [(x - 200) * sc + W / 2, (y - 300) * sc + H / 2];
  }
  function mettiVan(x, y) { const v = root.querySelector('.cg-van'); if (!v) return; const [px, py] = aPixel(x, y); v.style.left = px + 'px'; v.style.top = py + 'px'; }
  function aggiornaPin() {
    const box = root.querySelector('.cg-pins'); if (!box) return;
    box.innerHTML = [...CLIENTI, MAGAZZINO].map((c) => {
      const [px, py] = aPixel(c.x, c.y), m = s.macchine[c.id];
      const chiama = g.chiamate.some((ch) => ch.id === c.id && ch.fatta) && !g.visitati[c.id];
      const inc = m && m.incasso <= 0 && !g.visitati[c.id];
      return `<button class="cg-pin ${g.visitati[c.id] ? 'cg-fatto' : ''} ${chiama ? 'cg-allarme' : ''}" data-a="vai" data-c="${c.id}" style="left:${px}px;top:${py}px">
        <div class="cg-tondo">${c.icona || '🏭'}${chiama ? '<span class="cg-badge">📞</span>' : ''}${inc ? '<span class="cg-badge cg-inc">€</span>' : ''}</div>
        <div class="cg-et">${c.nome}${c.id !== 'magazzino' && !g.viaggio ? ` · ${minutiViaggio(g.pos, c)}′` : ''}</div></button>`;
    }).join('');
  }
  function vai(id, forzato = false) {
    if (g.viaggio || (!forzato && g.finito)) return;
    const meta = id === 'magazzino' ? MAGAZZINO : C[id];
    if (meta === g.pos) { if (id !== 'magazzino') visita(id); return; }
    if (!root.querySelector('.cg-mapbox')) mappa();
    g.viaggio = { da: g.pos, a: meta, durata: minutiViaggio(g.pos, meta), partenza: g.t, fatto: 0 };
    root.querySelector('.cg-rotta')?.setAttribute('d', `M${g.pos.x} ${g.pos.y} L${meta.x} ${meta.y}`);
    aggiornaPin(); vibra(15);
  }

  // ─── 3. VISITA (qui entrerà la Colibrì vera) ───
  // Per ogni lavoro: cosa deve essere aperto sulla macchina (come nella realtà, spiegato da Kamy).
  const RICH = { grani: ['su', 'cupola'], latte: ['su', 'cupola', 'grande'], cioc: ['su', 'cupola', 'grande'], te: ['su', 'cupola', 'piccolo'],
    zucchero: ['su', 'aletta'], palette: ['su', 'aletta'], bicchieri: ['su'], secchio: ['giu'], cassetto: ['giu'], fondi: ['giu'], incasso: ['su'] };
  const NOMI = { su: 'sportello sopra', giu: 'sportello sotto', cupola: 'cupola', grande: 'coperchio grande', piccolo: 'coperchio piccolo', aletta: 'zucchero' };
  const manca = (k) => { const st = c3?.stato?.() || {}; return RICH[k].filter((r) => !st[r]); };
  const aiuto = (k) => { const m = manca(k); return m.length ? ` · 🔒 apri: ${m.map((r) => NOMI[r]).join(' + ')}` : ''; };
  function visita(id) {
    const c = C[id];
    if (!g.visitati[id]) g.visitati[id] = { fatto: {}, caricato: {} };
    root.innerHTML = hud(`${c.icona} ${c.nome}`, 'Apri la macchina come nella realtà', '<span class="cg-pill cg-ora"></span>') + `
    <div class="cg-corpo cg-vis"><div class="cg-3d"></div><div class="cg-pan"></div></div>
    <div class="cg-fondo"><button class="cg-b" data-a="esciVisita">🚪 Riparti</button></div>`;
    root.querySelector('.cg-ora').textContent = `🕗 ${ora(g.t)}`;
    root.dataset.visita = id;
    c3?.distruggi(); c3 = null;
    startColibri3D({ dentro: root.querySelector('.cg-3d'), onCambia: () => pannello() }).then((x) => { if (root.dataset.visita === id) { c3 = x; pannello(); } else x.distruggi(); });
    pannello();
  }
  function pannello() {
    const id = root.dataset.visita, pan = root.querySelector('.cg-pan'); if (!id || !pan || !g) return;
    const m = s.macchine[id], v = g.visitati[id];
    const trabocca = m.secchio >= 1, muffa = m.cassetto >= 3, sborda = m.fondi >= 1;
    const tempo = { secchio: trabocca ? 6 : 3, cassetto: muffa ? 6 : 3, fondi: sborda ? 4 : 2, incasso: 4 };
    const obbligo = m.incasso <= 0 && !v.fatto.incasso;
    root.dataset.tempi = JSON.stringify(tempo);
    const pul = (k, testo, extra, male) => `<button class="cg-azb ${v.fatto[k] ? 'cg-fatta' : male ? 'cg-male' : ''}" data-a="pulisci" data-p="${k}" ${v.fatto[k] || manca(k).length ? 'disabled' : ''}>${testo}<small>${extra}${v.fatto[k] ? '' : aiuto(k)}</small></button>`;
    pan.innerHTML = `
      <div class="cg-card"><b>Com'è la macchina</b>${barre(m.liv)}
        <div class="cg-sporco">
          <span class="${trabocca ? 'cg-guaio' : ''}">🪣 Secchio ${trabocca ? 'TRABOCCA' : Math.round(m.secchio * 100) + '%'}</span>
          <span class="${muffa ? 'cg-guaio' : ''}">🧽 Cassetto ${muffa ? 'MUFFA' : m.cassetto + ' gg'}</span>
          <span class="${sborda ? 'cg-guaio' : ''}">☕ Fondi ${sborda ? 'SBORDANO' : Math.round(m.fondi * 100) + '%'}</span>
          <span class="${m.incasso <= 0 ? 'cg-guaio' : ''}">💶 Incasso ${m.incasso <= 0 ? 'OGGI!' : 'tra ' + m.incasso + ' gg'}</span>
        </div></div>
      <div class="cg-tit">Carica a occhio (una per tocco)</div>
      <div class="cg-az">${PRODOTTI.map((p) => `<button class="cg-azb ${v.caricato[p.id] ? 'cg-fatta' : ''}" data-a="carica" data-p="${p.id}" ${s.furgone[p.id] <= 0 || manca(p.id).length ? 'disabled' : ''}>
        ${p.icona} +1 ${p.unita}<small>${p.nome} · ${m.liv[p.id].toFixed(1)}/${p.cap} · furgone ${s.furgone[p.id]} · ${p.min}′${aiuto(p.id)}</small></button>`).join('')}</div>
      <div class="cg-tit">Pulizia e incasso</div>
      <div class="cg-az">
        ${pul('secchio', '🪣 Svuota il secchio', `${tempo.secchio}′${trabocca ? ' · doppio: trabocca' : ''}`, trabocca)}
        ${pul('cassetto', '🧽 Pulisci il cassetto', `${tempo.cassetto}′${muffa ? ' · doppio: muffa' : ''}`, muffa)}
        ${pul('fondi', '☕ Cambia il sacco fondi', `${tempo.fondi}′${sborda ? ' · doppio: sborda' : ''}`, sborda)}
        ${pul('incasso', "💶 Fai l'incasso", `${tempo.incasso}′ · ${m.monete} € dentro${obbligo ? ' · OBBLIGATORIO' : ''}`, obbligo)}
      </div>`;
  }
  // macchina dimenticata aperta (idea di Kamy): di solito ti chiamano; nei posti pubblici, ogni tanto, sparisce l'incasso senza avvisi
  function macchinaAperta(a) {
    a.fatta = true; const m = s.macchine[a.id];
    if (C[a.id].pubblico && a.su && Math.random() < .4) { m.monete = 0; return; } // nessuna segnalazione: lo scopri al prossimo incasso
    m.stelle = Math.max(1, m.stelle - .5); g.chicchiOggi -= 8;
    g.note.push(`🚪 ${C[a.id].nome}: hai lasciato la macchina aperta (−8)`);
    avviso(`📞 <b>${C[a.id].nome}</b>: «Guarda che hai lasciato la macchina aperta!»`); vibra([80, 60, 80]);
  }
  function lavora(min, el) { g.t += min; piu(`+${min}′`, el); vibra(12); }

  // ─── 4. FINE GIORNATA ───
  function fineGiornata() {
    clearInterval(timer); c3?.distruggi(); c3 = null;
    for (const a of g.aperte) if (!a.fatta) macchinaAperta(a);
    let chicchi = g.chicchiOggi; const righe = [];
    for (const c of CLIENTI) {
      const m = s.macchine[c.id], v = g.visitati[c.id];
      if (!v) { righe.push(`⏭️ ${c.nome}: saltato`); continue; }
      const pieno = PRODOTTI.reduce((t, p) => t + Math.min(1, m.liv[p.id] / p.cap), 0) / PRODOTTI.length;
      const pul = ['secchio', 'cassetto', 'fondi'].filter((k) => v.fatto[k]).length;
      const guad = Math.round(pieno * 12) + pul * 2 + (v.incassoChicchi || 0);
      chicchi += guad;
      m.stelle = Math.min(5, m.stelle + (pieno > .7 ? .5 : 0) + (pul === 3 ? .25 : 0));
      m.noto = { liv: { ...m.liv }, giorniFa: 0 };
      righe.push(`${c.icona} ${c.nome}: pieno ${Math.round(pieno * 100)}%, pulizie ${pul}/3${v.incassoChicchi ? `, incasso +${v.incassoChicchi}` : ''} → <b>+${guad}</b>`);
    }
    s.chicchi = Math.max(0, s.chicchi + chicchi);
    s.storia.push({ giorno: s.giorno, chicchi, ora: Math.round(g.t) });
    const note = g.note; g = null;
    s.giorno += 1; passaGiorno(s); salva(s);
    root.innerHTML = hud(`Fine del giorno ${s.giorno - 1}`, 'Ecco com\'è andata') + `
    <div class="cg-corpo"><div class="cg-card" style="text-align:center"><div>Chicchi guadagnati oggi</div><div class="cg-gross">${CHICCO.replace(/16/g, '30')} ${chicchi >= 0 ? '+' : ''}${chicchi}</div></div>
      <div class="cg-card">${righe.map((r) => `<div style="padding:5px 0">${r}</div>`).join('')}</div>
      ${note.length ? `<div class="cg-card">${note.map((r) => `<div style="padding:4px 0">${r}</div>`).join('')}</div>` : ''}
      <div class="cg-card" style="color:#6a7a72;font-size:14px">Quello che hai saltato lo ritrovi peggio domani: il secchio si riempie, nel cassetto viene la muffa, i fondi sbordano.</div>
    </div>
    <div class="cg-fondo"><button class="cg-b" data-a="domani">☀️ Giorno ${s.giorno}: al magazzino</button></div>`;
  }

  // ─── tocchi ───
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    const a = b.dataset.a, p = b.dataset.p;
    if (a === 'esci') return chiudi();
    if (a === 'piu') { s.furgone[p]++; vibra(8); return magazzino(); }
    if (a === 'meno') { s.furgone[p] = Math.max(0, s.furgone[p] - 1); vibra(8); return magazzino(); }
    if (a === 'parti') return iniziaGiro();
    if (a === 'vai') return vai(b.dataset.c);
    if (a === 'rientra') return vai('magazzino');
    if (a === 'domani') return magazzino();
    const id = root.dataset.visita;
    if (a === 'carica' && g && id) {
      const m = s.macchine[id], pr = P[p];
      if (s.furgone[p] <= 0) return;
      s.furgone[p]--; m.liv[p] = Math.min(pr.cap + .3, m.liv[p] + 1); // a occhio: se esageri la busta in più va sprecata
      g.visitati[id].caricato[p] = true; lavora(pr.min, b); return pannello();
    }
    if (a === 'pulisci' && g && id) {
      const m = s.macchine[id], v = g.visitati[id], t = JSON.parse(root.dataset.tempi || '{}');
      if (p === 'secchio') { if (m.secchio >= 1) m.stelle = Math.max(1, m.stelle - .5); m.secchio = 0; }
      if (p === 'cassetto') m.cassetto = 0;
      if (p === 'fondi') { if (m.fondi >= 1) m.stelle = Math.max(1, m.stelle - .5); m.fondi = 0; }
      if (p === 'incasso') { v.incassoChicchi = Math.round(m.monete / 10); m.monete = 0; m.incasso = 11; }
      v.fatto[p] = true; lavora(t[p] || 2, b); return pannello();
    }
    if (a === 'esciVisita' && g && id) {
      const m = s.macchine[id];
      if (m.incasso <= 0 && !g.visitati[id].fatto.incasso) { avviso('💶 Qui l\'incasso è <b>obbligatorio</b> oggi: fallo prima di andare.'); vibra([40, 40, 40]); return; }
      const st = c3?.stato?.() || {}; if (st.su || st.giu) g.aperte.push({ id, su: !!st.su, quando: g.t + caz(12, 30), fatta: false }); // dimenticata aperta!
      salva(s); mappa();
    }
  });
  window.addEventListener('resize', () => { if (g && root.querySelector('.cg-mapbox')) { aggiornaPin(); mettiVan(g.pos.x, g.pos.y); } });

  magazzino();
  return { root, stato: () => s, nuova: () => { s = nuovaPartita(); salva(s); magazzino(); } };
}

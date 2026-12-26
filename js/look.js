import { scenaNatale26 } from './tema-natale26.js?v=256';
// 👕 Avatar animati e cornici: premi dei trofei d'oro e dei campioni della settimana.
// Ogni avatar è un piccolo SVG animato via CSS (classi lk-*), così pesa poco anche in una chat piena.

export const FX = {
  gru: { name: 'La gru', from: 'Borgo Chiacchiere', bg: '#bfe3f7', svg: `
    <rect x="0" y="32" width="40" height="8" fill="#9fcf6c"/>
    <rect x="16" y="9" width="4" height="25" fill="#f2b632"/><path d="M16 12 L20 16 M20 12 L16 16 M16 18 L20 22 M20 18 L16 22 M16 24 L20 28 M20 24 L16 28" stroke="#c98a1c" stroke-width="1"/>
    <g class="lk-jib"><rect x="6" y="7" width="30" height="3" fill="#f2b632"/><rect x="6" y="5.5" width="5" height="5" fill="#777"/>
      <g class="lk-hook"><line x1="31" y1="10" x2="31" y2="19" stroke="#444" stroke-width=".8"/><rect x="27.5" y="19" width="7" height="5" rx="1" fill="#c4553a"/></g></g>
    <rect x="15" y="4" width="6" height="4" fill="#3b7ca8"/>` },
  acquario: { name: "L'acquario", from: "Palline d'acquario", bg: '#e8f6ff', svg: `
    <circle cx="20" cy="21" r="16" fill="#d8f0ff" stroke="#8cc7ea" stroke-width="1.5"/>
    <clipPath id="lkaq"><circle cx="20" cy="21" r="15"/></clipPath>
    <g clip-path="url(#lkaq)"><path class="lk-wave" d="M-20 22 Q-15 19 -10 22 T0 22 T10 22 T20 22 T30 22 T40 22 T50 22 T60 22 V45 H-20Z" fill="#4fb3e6"/>
      <circle class="lk-ball" cx="17" cy="29" r="5" fill="#ff6a3d"/><circle class="lk-ball2" cx="26" cy="31" r="3.5" fill="#ffd23f"/>
      <circle class="lk-bub" cx="12" cy="34" r="1.3" fill="#fff" opacity=".8"/><circle class="lk-bub lk-d2" cx="28" cy="34" r="1" fill="#fff" opacity=".8"/></g>
    <ellipse cx="13" cy="12" rx="3" ry="1.5" fill="#fff" opacity=".7" transform="rotate(-30 13 12)"/>` },
  razzo: { name: 'Il razzo', from: 'Astro Assalto', bg: '#1d2346', svg: `
    <g class="lk-stars"><circle cx="6" cy="6" r=".8" fill="#fff"/><circle cx="33" cy="12" r=".7" fill="#fff"/><circle cx="10" cy="26" r=".6" fill="#fff"/><circle cx="30" cy="30" r=".8" fill="#fff"/><circle cx="22" cy="3" r=".6" fill="#fff"/></g>
    <g class="lk-ship"><path class="lk-flame" d="M17 30 L20 39 L23 30Z" fill="#ffb02e"/><path class="lk-flame" d="M18.5 30 L20 35 L21.5 30Z" fill="#fff3a0"/>
      <path d="M20 5 C26 11 26 22 24 30 H16 C14 22 14 11 20 5Z" fill="#eef2f7"/><circle cx="20" cy="16" r="3" fill="#4fb3e6" stroke="#8a97a8"/>
      <path d="M16 23 L11 31 L16 29Z M24 23 L29 31 L24 29Z" fill="#e74c3c"/></g>` },
  lettere: { name: 'Le lettere', from: 'Parola del giorno', bg: '#fff4d6', svg: `
    <g class="lk-tile"><rect x="2" y="12" width="11" height="14" rx="2" fill="#6aaa64"/><text x="7.5" y="23.5" font-size="10" font-weight="900" text-anchor="middle" fill="#fff" font-family="system-ui">C</text></g>
    <g class="lk-tile lk-d1"><rect x="14.5" y="12" width="11" height="14" rx="2" fill="#c9b458"/><text x="20" y="23.5" font-size="10" font-weight="900" text-anchor="middle" fill="#fff" font-family="system-ui">I</text></g>
    <g class="lk-tile lk-d2"><rect x="27" y="12" width="11" height="14" rx="2" fill="#6aaa64"/><text x="32.5" y="23.5" font-size="10" font-weight="900" text-anchor="middle" fill="#fff" font-family="system-ui">A</text></g>` },
  griglia: { name: 'La griglia', from: 'Sudoku', bg: '#eef1ff', svg: `
    <rect x="5" y="5" width="30" height="30" rx="3" fill="#fff" stroke="#5b6abf" stroke-width="1.6"/>
    <path d="M15 5 V35 M25 5 V35 M5 15 H35 M5 25 H35" stroke="#5b6abf" stroke-width="1"/>
    ${[[10, 'lk-num', 7], [20, 'lk-num lk-d1', 3], [30, 'lk-num lk-d2', 9], [10, 'lk-num lk-d3', 5], [30, 'lk-num lk-d1', 1], [20, 'lk-num lk-d2', 8]].map(([x, c, n], i) => `<text class="${c}" x="${x}" y="${i < 3 ? 13.5 : i === 3 ? 23.5 : i === 4 ? 33.5 : 23.5}" font-size="8" font-weight="900" text-anchor="middle" fill="#3d4ba8" font-family="system-ui">${n}</text>`).join('')}` },
  tessera: { name: 'La tessera', from: 'Puzzle del giorno', bg: '#f3e9ff', svg: `
    <path d="M6 10 H15 C15 6 21 6 21 10 H30 V19 C34 19 34 25 30 25 V34 H6Z" fill="#b06fff" opacity=".35"/>
    <path class="lk-piece" d="M6 10 H15 C15 6 21 6 21 10 H30 V19 C34 19 34 25 30 25 V34 H6Z" fill="#9b59b6" stroke="#fff" stroke-width="1.2"/>
    <circle class="lk-spark" cx="31" cy="8" r="1.6" fill="#ffd23f"/>` },
  ponte: { name: 'Il ponte', from: 'Ponti', bg: '#dff3ff', svg: `
    <circle cx="9" cy="20" r="6.5" fill="#fff" stroke="#2f86c4" stroke-width="2"/><text x="9" y="23.5" font-size="8" font-weight="900" text-anchor="middle" fill="#2f86c4" font-family="system-ui">2</text>
    <circle cx="31" cy="20" r="6.5" fill="#fff" stroke="#2f86c4" stroke-width="2"/><text x="31" y="23.5" font-size="8" font-weight="900" text-anchor="middle" fill="#2f86c4" font-family="system-ui">2</text>
    <line class="lk-draw" x1="15.5" y1="18" x2="24.5" y2="18" stroke="#e67e22" stroke-width="1.8" stroke-linecap="round"/><line class="lk-draw lk-d1" x1="15.5" y1="22" x2="24.5" y2="22" stroke="#e67e22" stroke-width="1.8" stroke-linecap="round"/>` },
  fulmine: { name: 'Il fulmine', from: 'Riflessi', bg: '#2b2d52', svg: `
    <circle class="lk-glow" cx="20" cy="20" r="15" fill="#ffd23f" opacity=".25"/>
    <path class="lk-bolt" d="M23 3 L10 22 H19 L16 37 L30 16 H21Z" fill="#ffd23f" stroke="#fff3a0" stroke-width="1"/>` },
  dado: { name: 'Il dado', from: 'Giochi da tavolo', bg: '#e9f7ef', svg: `
    <g class="lk-die"><rect x="9" y="9" width="22" height="22" rx="5" fill="#fff" stroke="#27ae60" stroke-width="1.6"/>
      <g class="lk-f1"><circle cx="20" cy="20" r="2.4" fill="#e74c3c"/></g>
      <g class="lk-f2"><circle cx="14.5" cy="14.5" r="2" fill="#2c3e50"/><circle cx="25.5" cy="25.5" r="2" fill="#2c3e50"/><circle cx="20" cy="20" r="2" fill="#2c3e50"/></g>
      <g class="lk-f3"><circle cx="14.5" cy="14.5" r="2" fill="#2c3e50"/><circle cx="25.5" cy="14.5" r="2" fill="#2c3e50"/><circle cx="14.5" cy="25.5" r="2" fill="#2c3e50"/><circle cx="25.5" cy="25.5" r="2" fill="#2c3e50"/><circle cx="14.5" cy="20" r="2" fill="#2c3e50"/><circle cx="25.5" cy="20" r="2" fill="#2c3e50"/></g></g>` },
  pipistrello: { name: 'Il pipistrello', from: 'Grotta', bg: '#3a2f4a', svg: `
    <circle cx="31" cy="9" r="5" fill="#f6e7b4"/>
    <g class="lk-bat"><path class="lk-wing" d="M20 20 C15 12 8 12 3 15 C7 16 7 20 9 22 C11 19 14 21 20 22Z" fill="#1a1423"/><path class="lk-wing lk-r" d="M20 20 C25 12 32 12 37 15 C33 16 33 20 31 22 C29 19 26 21 20 22Z" fill="#1a1423"/>
      <ellipse cx="20" cy="21" rx="3.2" ry="4" fill="#2b2238"/><circle cx="18.8" cy="20" r=".8" fill="#ff4d4d"/><circle cx="21.2" cy="20" r=".8" fill="#ff4d4d"/></g>` },
  topo: { name: 'Il topolino', from: 'Topolini', bg: '#fff0e6', svg: `
    <rect x="0" y="31" width="40" height="9" fill="#e8c9a0"/>
    <g class="lk-mouse"><path class="lk-tail" d="M9 27 C4 27 3 22 6 21" stroke="#e59ab0" stroke-width="1.3" fill="none"/>
      <ellipse cx="19" cy="25" rx="10" ry="6.5" fill="#a8a8b3"/><circle cx="28" cy="21" r="5" fill="#b7b7c2"/><circle cx="27" cy="16" r="3" fill="#e59ab0" stroke="#b7b7c2" stroke-width="1.5"/>
      <circle cx="30" cy="20" r="1" fill="#222"/><circle cx="33" cy="22.5" r="1" fill="#e59ab0"/>
      <g class="lk-feet"><rect x="13" y="30" width="3" height="2" rx="1" fill="#e59ab0"/><rect x="23" y="30" width="3" height="2" rx="1" fill="#e59ab0"/></g></g>` },
  invasore: { name: "L'invasore", from: 'Sala giochi retrò', bg: '#111', svg: `
    <g fill="#39ff6a"><g class="lk-fa">${pix('..X.....X..|...X...X...|..XXXXXXX..|.XX.XXX.XX.|XXXXXXXXXXX|X.XXXXXXX.X|X.X.....X.X|...XX.XX...')}</g>
      <g class="lk-fb">${pix('..X.....X..|X..X...X..X|X.XXXXXXX.X|XXX.XXX.XXX|XXXXXXXXXXX|.XXXXXXXXX.|..X.....X..|.X.......X.')}</g></g>` },
  fumetto: { name: 'Il fumetto', from: 'Chiacchierone', bg: '#fff', svg: `
    <path d="M6 8 H34 Q37 8 37 11 V25 Q37 28 34 28 H17 L10 34 L11 28 H6 Q3 28 3 25 V11 Q3 8 6 8Z" fill="#4fb3d9"/>
    <circle class="lk-dot" cx="13" cy="18" r="2.4" fill="#fff"/><circle class="lk-dot lk-d1" cx="20" cy="18" r="2.4" fill="#fff"/><circle class="lk-dot lk-d2" cx="27" cy="18" r="2.4" fill="#fff"/>` },
  blocchi: { name: 'I blocchi', from: 'Blocchi 8×8', bg: '#1a1450', svg: `
    <rect x="6" y="6" width="28" height="28" rx="4" fill="rgba(255,255,255,.08)"/>
    <rect x="7" y="27" width="6" height="6" rx="1.5" fill="#ff5a5f"/><rect x="14" y="27" width="6" height="6" rx="1.5" fill="#ffb02e"/><rect x="21" y="27" width="6" height="6" rx="1.5" fill="#4cd97b"/>
    <rect x="7" y="20" width="6" height="6" rx="1.5" fill="#36c5f0"/><rect x="27" y="27" width="6" height="6" rx="1.5" fill="#b06fff" class="lk-blk"/>
    <g class="lk-drop"><rect x="20" y="6" width="6" height="6" rx="1.5" fill="#ffd93d"/><rect x="27" y="6" width="6" height="6" rx="1.5" fill="#ffd93d"/><rect x="27" y="13" width="6" height="6" rx="1.5" fill="#ffd93d"/></g>` },
  founder: { name: 'Gli amici', from: 'Friend Founder', bg: '#fff1e0', svg: `
    <rect x="5" y="5" width="30" height="30" rx="4" fill="#ffd6a5" stroke="#3b2f2f" stroke-width="1.5"/>
    <path d="M5 15 H22 V25 H35 M15 5 V15 M22 25 V35" stroke="#3b2f2f" stroke-width="1.5" fill="none"/>
    <circle class="lk-num" cx="10" cy="10" r="3.4" fill="#ff7a59"/><circle class="lk-num lk-d1" cx="29" cy="12" r="3.4" fill="#4fb3d9"/>
    <circle class="lk-num lk-d2" cx="17" cy="30" r="3.4" fill="#9b59b6"/><circle class="lk-num lk-d3" cx="30" cy="30" r="3.4" fill="#27ae60" opacity="0"/>
    <text x="22" y="22" font-size="7" font-weight="900" fill="#3b2f2f" text-anchor="middle" font-family="system-ui" opacity=".5">✕</text>` },
  mahjong: { name: 'La tessera', from: 'Tesserato', bg: '#1f7a5a', svg: `
    <g class="lk-flip2"><rect x="9" y="6" width="22" height="29" rx="4" fill="#2b8f6b"/><rect x="7.5" y="4.5" width="22" height="29" rx="4" fill="#fffdf6" stroke="#d8c7a2"/>
    <text x="18.5" y="26" font-size="17" font-weight="900" text-anchor="middle" fill="#c0392b" font-family="serif">中</text></g>
    <circle class="lk-spark" cx="31" cy="7" r="1.8" fill="#ffd23f"/>` },
  fiamma: { name: 'La fiamma', from: 'Costante', bg: '#fff1e0', svg: `
    <path class="lk-fire" d="M20 4 C24 11 31 14 31 24 C31 31 26 36 20 36 C14 36 9 31 9 24 C9 18 13 15 15 10 C16 15 18 16 19 15 C19 11 18 8 20 4Z" fill="#ff6a3d"/>
    <path class="lk-fire lk-d1" d="M20 16 C22 20 26 22 26 27 C26 31 23 34 20 34 C17 34 14 31 14 27 C14 24 16 22 17 20 C18 22 19 22 20 21Z" fill="#ffd23f"/>` },
};
function pix(rows) { const out = []; rows.split('|').forEach((r, y) => [...r].forEach((c, x) => { if (c === 'X') out.push(`<rect x="${4.5 + x * 2.8}" y="${9 + y * 2.8}" width="2.9" height="2.9"/>`); })); return out.join(''); }

export const FRAMES = {
  bronzo: { name: 'Cornice di bronzo', how: '3 trofei qualsiasi' },
  argento: { name: "Cornice d'argento", how: "3 trofei d'argento" },
  oro: { name: "Cornice d'oro", how: "3 trofei d'oro" },
  arcobaleno: { name: 'Cornice arcobaleno', how: "8 trofei d'oro" },
};

// definizione dei trofei (deve combaciare con trofei_def() sul server)
export const TROFEI = [
  ['giocatore', '🎮', 'Giocatore', 'partite giocate', [10, 50, 200]],
  ['esploratore', '🧭', 'Esploratore', 'giochi diversi provati', [5, 10, 20]],
  ['costante', '🔥', 'Costante', 'giorni di fila a giocare', [3, 7, 30]],
  ['missioni', '🎯', 'Missioni', 'giorni con le missioni completate', [7, 14, 30]],
  ['chiacchierone', '💬', 'Chiacchierone', 'messaggi in chat', [100, 1000, 5000]],
  ['parola', '🔤', 'Parola del giorno', 'parole indovinate', [5, 20, 60]],
  ['sudoku', '🔢', 'Sudoku', 'sudoku del giorno risolti', [3, 15, 50]],
  ['puzzle', '🧩', 'Puzzle', 'puzzle del giorno finiti', [3, 15, 50]],
  ['ponti', '🌉', 'Ponti', 'ponti del giorno risolti', [3, 15, 50]],
  ['riflessi', '⚡', 'Riflessi', 'giorni di riflessi', [5, 20, 60]],
  ['parole', '🀄', 'Tessere', 'livello raggiunto', [5, 15, 30]],
  ['parola_inf', '♾️', 'Parola infinita', 'parole di fila', [5, 15, 30]],
  ['blocchi', '🟦', 'Blocchi 8×8', 'punti record', [2000, 8000, 20000]],
  ['founder', '🔎', 'Friend Founder', 'livelli finiti', [5, 20, 50]],
  ['travasi', '🧪', 'Travasi', 'livelli finiti', [5, 20, 50]],
  ['viti', '🔩', 'Svitati!', 'livelli finiti', [5, 15, 40]],
  ['mahjong', '🀄', 'Tesserato', 'tavoli puliti', [3, 15, 40]],
  ['palline', '🫧', "Palline d'acquario", 'punti record', [5000, 20000, 50000]],
  ['astro', '🚀', 'Astro Assalto', 'punti record', [100000, 800000, 2000000]],
  ['topolini', '🐭', 'Topolini', 'livello raggiunto', [5, 15, 30]],
  ['grotta', '🦇', 'Grotta', 'punti record', [300, 1500, 5000]],
  ['bus', '🚌', 'Bus', 'livello raggiunto', [5, 15, 30]],
  ['retro', '👾', 'Sala giochi', 'partite retrò', [5, 25, 100]],
  ['tavolo', '🎲', 'Giochi da tavolo', 'partite vinte', [1, 10, 30]],
  ['borgo_edifici', '🏗️', 'Costruttore', 'livelli di botteghe e case', [20, 60, 150]],
  ['borgo_lotti', '🗺️', 'Latifondista', 'lotti nel rione', [6, 10, 16]],
  ['collezionista', '⏳', 'Collezionista', 'caricamenti comprati', [2, 4, 7]],
  ['colibri', '☕', 'Colibrì Coffee Road', 'obiettivi del giro', [3, 6, 9]],
  ['labirinto', '🌀', 'Eroe del labirinto', '', [1, 1, 1]], // segreto: NON spiegare mai come si ottiene (Kamy)
];
export const TROFEO_FX = { mahjong: 'mahjong', founder: 'founder', blocchi: 'blocchi', borgo_edifici: 'gru', palline: 'acquario', astro: 'razzo', parola: 'lettere', sudoku: 'griglia', puzzle: 'tessera', ponti: 'ponte', riflessi: 'fulmine', tavolo: 'dado', grotta: 'pipistrello', topolini: 'topo', retro: 'invasore', chiacchierone: 'fumetto', costante: 'fiamma' };
export const CAMPIONI = { mahjong: ['🀄', 'Tesserato'], founder: ['🔎', 'Friend Founder'], blocchi: ['🟦', 'Blocchi 8×8'], borgo: ['🏘️', 'Borgo'], parola: ['🔤', 'Parola del giorno'], sudoku: ['🔢', 'Sudoku'], puzzle: ['🧩', 'Puzzle'], ponti: ['🌉', 'Ponti'], riflessi: ['⚡', 'Riflessi'], palline: ['🫧', "Palline d'acquario"], astro: ['🚀', 'Astro Assalto'], topolini: ['🐭', 'Topolini'], grotta: ['🦇', 'Grotta'], retro: ['👾', 'Sala giochi'], tavolo: ['🎲', 'Giochi da tavolo'] };
export const CAMPIONE_FX = { mahjong: 'mahjong', founder: 'founder', blocchi: 'blocchi', borgo: 'gru', parola: 'lettere', sudoku: 'griglia', puzzle: 'tessera', ponti: 'ponte', riflessi: 'fulmine', palline: 'acquario', astro: 'razzo', topolini: 'topo', grotta: 'pipistrello', retro: 'invasore', tavolo: 'dado' };
export const TIER = ['', 'bronzo', 'argento', 'oro'];

let uid = 0;
export function fxSvg(id) {
  const f = FX[id]; if (!f) return null;
  const k = 'lk' + ++uid; // id unici per i clipPath
  const s = document.createElement('span'); s.className = 'lk lk-' + id; s.style.background = f.bg;
  s.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true">${f.svg.replaceAll('lkaq', k)}</svg>`;
  return s;
}

// 🛍️ Negozio: temi animati per lo sfondo (7 giorni) ed emoji animate per la faccina (7 giorni o per sempre)
// prezzi uguali a negozio_catalogo() sul server
export const TEMI = {
  natale26: { name: 'Natale 2026', ico: '🎄', dono: 'Regalo del Natale 2026', bg: 'linear-gradient(180deg,#0b1437 0%,#1a2f66 46%,#3d4f8f 72%,#0a1433 100%)', parts: [], mode: 'n26', icone: { muro: '🔮', oggi: '🌟', chat: '💌', extra: '🎁', amici: '🍪', profilo: '🐦' }, dark: true, scena: scenaNatale26 },
  neve: { name: 'Neve', ico: '❄️', sett: 40, bg: 'linear-gradient(180deg,#dfefff,#f7fbff)', parts: ['❄️', '❅', '❆', '•'], mode: 'fall', icone: { oggi: '🌨️', amici: '⛄', mic: '❄️' } },
  natale: { name: 'Natale', ico: '🎄', sett: 60, bg: 'linear-gradient(180deg,#fde6e6,#eaf7ea)', parts: ['❄️', '⭐', '🎁', '🔔', '•'], mode: 'fall', icone: { muro: '❄️', oggi: '⭐', chat: '💌', extra: '🎁', amici: '⛄', profilo: '🎅', mic: '🔔', cam: '🎄', clip: '🍬' }, lights: true },
  mare: { name: 'Mare di Barcola', ico: '🌊', sett: 40, bg: 'linear-gradient(180deg,#d9f1ff,#bfe6fb)', parts: ['⛵', '🐟', '🫧', '🐚'], mode: 'drift', icone: { muro: '🌊', oggi: '🐚', chat: '🐬', extra: '⚓', amici: '🐟', profilo: '🦀', mic: '🐳', cam: '🐠', clip: '🪝' }, waves: true },
  spazio: { name: 'Spazio', ico: '🌌', sett: 50, bg: 'radial-gradient(circle at 30% 20%,#3b2a8a,#0c0626 75%)', parts: ['✦', '✧', '⭐', '🪐', '☄️'], mode: 'twinkle', icone: { muro: '🌌', oggi: '🪐', chat: '🛸', extra: '🧑‍🚀', amici: '👽', profilo: '🌙', mic: '🚀', cam: '🔭', clip: '🛰️' }, dark: true },
  aurora: { name: 'Aurora boreale', ico: '🌈', sett: 60, bg: 'linear-gradient(160deg,#a8edea,#fed6e3,#c3b1ff,#a8edea)', parts: ['✨'], mode: 'twinkle', icone: { muro: '🌈', oggi: '🌅', chat: '🦋', extra: '🔮', amici: '🦄', profilo: '💫', mic: '🎵', clip: '🪄' }, aurora: true },
  bora: { name: 'Bora', ico: '💨', sett: 50, bg: 'linear-gradient(180deg,#e7eef5,#f6f8fb)', parts: ['🍃', '🍂', '💨', '🍃', '—'], mode: 'wind', icone: { muro: '🌬️', oggi: '🌤️', chat: '🪁', extra: '🍃', amici: '🍂', profilo: '🧣', mic: '💨', cam: '⛵' } },
  sakura: { name: 'Ciliegi in fiore', ico: '🌸', sett: 50, bg: 'linear-gradient(180deg,#fff0f5,#ffe4ee)', parts: ['🌸', '🌸', '💮', '•'], mode: 'fall', icone: { muro: '🌸', oggi: '🍡', chat: '🍵', extra: '🏮', amici: '🎎', profilo: '🌺', mic: '🎐', cam: '🗻', clip: '🎋' } },
  lucciole: { name: 'Lucciole', ico: '✨', sett: 50, bg: 'radial-gradient(circle at 50% 120%,#1e3a2b,#0b1712 70%)', parts: ['•'], mode: 'firefly', icone: { muro: '✨', oggi: '🌙', chat: '🦉', extra: '🍄', amici: '🦊', profilo: '🌿', mic: '🦗', cam: '🏕️', clip: '🪵' }, dark: true },
  bolle: { name: 'Bolle', ico: '🫧', sett: 40, bg: 'linear-gradient(180deg,#e6fbff,#d4f1ff)', parts: ['🫧', '○', '🫧', '◦'], mode: 'rise', icone: { muro: '🫧', chat: '🐡', mic: '🐠' } },
  social: { name: 'Social', ico: '📣', esclusivo: 'Invita 5 amici', bg: 'linear-gradient(160deg,#ffe1f0 0%,#efe3ff 45%,#dcefff 100%)', parts: ['❤️', '👍', '💬', '🔔', '#', '@', '⭐', '📸', '🔁', '😍'], mode: 'rise', icone: { muro: '📰', oggi: '❤️', chat: '💬', extra: '📣', amici: '👥', profilo: '🤳', mic: '🎙️', cam: '📸', clip: '#️⃣' }, badges: true },
  neon: { name: 'Neon anni 80', ico: '🕹️', sett: 80, bg: 'linear-gradient(180deg,#2b0a3d 0%,#6a1b6e 55%,#ff6ec7 100%)', parts: ['✦', '◆', '▲'], mode: 'twinkle', icone: { muro: '🕹️', oggi: '🌇', chat: '📟', extra: '👾', amici: '🎮', profilo: '😎', mic: '📻', cam: '📼', clip: '💾' }, dark: true, grid: true },
};
export const EMOJI = {
  fantasma: { name: 'Fantasmino', e: '👻', sett: 150, sempre: 1500, anim: 'float' },
  robot: { name: 'Robottino', e: '🤖', sett: 150, sempre: 1500, anim: 'beep' },
  polpo: { name: 'Polpo', e: '🐙', sett: 150, sempre: 1500, anim: 'wobble' },
  gatto: { name: 'Gattino', e: '🐱', sett: 150, sempre: 1500, anim: 'tilt' },
  pinguino: { name: 'Pinguino', e: '🐧', sett: 150, sempre: 1500, anim: 'waddle' },
  dino: { name: 'Dinosauro', e: '🦖', sett: 200, sempre: 2000, anim: 'stomp' },
  alieno: { name: 'Alieno', e: '👽', sett: 200, sempre: 2000, anim: 'ufo' },
  volpe: { name: 'Volpe', e: '🦊', sett: 200, sempre: 2000, anim: 'tilt' },
  unicorno: { name: 'Unicorno', e: '🦄', sett: 250, sempre: 2500, anim: 'gallop', fx: 'rainbow' },
  drago: { name: 'Drago', e: '🐉', sett: 300, sempre: 3000, anim: 'float', fx: 'fire' },
  corona: { name: 'Corona reale', e: '👑', sett: 400, sempre: 4000, anim: 'spin', fx: 'gold' },
  influencer: { name: 'Influencer', e: '🤳', esclusivo: 'Invita 10 amici', anim: 'tilt', fx: 'gold' },
  diamante: { name: 'Diamante', e: '💎', sett: 500, sempre: 5000, anim: 'spin', fx: 'shine' },
  // 🦩 regali fatti a mano per un amico: non si comprano, nel negozio li vede solo chi li ha
  fenicottero: { name: 'Fenicottero cool', e: '🦩', regalo: true, anim: 'tilt', svg: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="8 5 76 80" width="1em" height="1em"> <defs> <linearGradient id="fen-p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffb3cf"/><stop offset="1" stop-color="#ef5a93"/></linearGradient> <linearGradient id="fen-b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8db7"/><stop offset="1" stop-color="#e2437f"/></linearGradient> <linearGradient id="fen-l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#40405a"/><stop offset="1" stop-color="#0b0b12"/></linearGradient> </defs> <path d="M14 100 C 12 84, 30 76, 46 80 C 60 83, 70 92, 72 100 Z" fill="url(#fen-b)"/> <path d="M30 90 C 38 82, 52 82, 60 90 C 50 88, 40 89, 30 94 Z" fill="#ffc2d8" opacity=".8"/> <path d="M42 84 C 36 72, 58 66, 54 54 C 51 45, 36 47, 36 38" fill="none" stroke="url(#fen-p)" stroke-width="12" stroke-linecap="round"/> <ellipse cx="40" cy="30" rx="16" ry="14.5" fill="url(#fen-p)"/> <path d="M31 17 q1 -9 9 -7 q-4 3 -3 7 z" fill="#ef5a93"/> <path d="M52 24 C 62 22, 72 24, 76 30 C 79 35, 78 42, 74 47 C 73 42, 70 38, 64 37 C 60 36.5, 55 37, 52 37 Z" fill="#fff1f5"/> <path d="M71 28.5 C 75 31, 78 35, 77.5 40 C 77 44, 75.5 46, 74 47.5 C 73 43, 71 39.5, 67 38 C 69 35, 70.5 32, 71 28.5 Z" fill="#17171f"/> <path d="M52 30.5 C 58 30, 64 31, 68 33" fill="none" stroke="#e8b9c9" stroke-width="1.2" stroke-linecap="round"/> <ellipse cx="38" cy="38" rx="4.2" ry="2.6" fill="#ff7aa8" opacity=".75"/> <path d="M23 23.5 L 57 21.5" stroke="#111" stroke-width="2.8" stroke-linecap="round"/> <path d="M25 22.8 h12.5 q1 9.5 -6.3 10.4 q-7.2 0 -6.2 -10.4 z" fill="url(#fen-l)" stroke="#111" stroke-width="1.5"/> <path d="M41.5 22 h13 q1 9.5 -6.5 10.4 q-7.4 0 -6.5 -10.4 z" fill="url(#fen-l)" stroke="#111" stroke-width="1.5"/> <path d="M28 25.6 l4.2 -1.1" stroke="#fff" stroke-width="1.7" stroke-linecap="round" opacity=".9"/> <path d="M44.6 24.9 l4.2 -1.1" stroke="#fff" stroke-width="1.7" stroke-linecap="round" opacity=".9"/> </svg>' },
};
export function emojiEl(id) {
  const x = EMOJI[id]; if (!x) return null;
  const s = document.createElement('span'); s.className = `em em-${x.anim}${x.fx ? ' emfx-' + x.fx : ''}`;
  s.innerHTML = `<i>${x.svg || x.e}</i>`; return s;
}
// lo sfondo animato dietro tutta l'app
export function temaLayer(id) {
  const t = TEMI[id]; if (!t) return null;
  const el = document.createElement('div'); el.className = `tema tm-${t.mode}${t.dark ? ' tm-dark' : ''}`; el.style.background = t.bg;
  if (t.scena) { el.innerHTML = t.scena(); return el; } // sfondi disegnati a mano
  if (t.aurora) el.insertAdjacentHTML('beforeend', '<div class="tm-aurora"></div>');
  if (t.grid) el.insertAdjacentHTML('beforeend', '<div class="tm-grid"></div><div class="tm-sun"></div>');
  if (t.badges) el.insertAdjacentHTML('beforeend', Array.from({ length: 9 }, (_, i) => `<b class="tm-badge" style="left:${8 + ((i * 37) % 84)}%;animation-delay:${-i * 1.7}s;animation-duration:${11 + (i % 4) * 2}s">${['1', '3', '9+', '❤️ 12', '2', '👍 5', '99+', '💬 4', '7'][i]}</b>`).join(''));
  if (t.waves) el.insertAdjacentHTML('beforeend', '<div class="tm-wave w1"></div><div class="tm-wave w2"></div>');
  if (t.lights) el.insertAdjacentHTML('beforeend', `<div class="tm-lights">${Array.from({ length: 16 }, (_, i) => `<b style="--c:${['#ff4d4d', '#ffd23f', '#4fd16b', '#4fb3ff'][i % 4]};animation-delay:${(i % 4) * 0.35}s"></b>`).join('')}</div>`);
  const n = t.mode === 'firefly' ? 26 : t.mode === 'twinkle' ? 34 : 22;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('span'); p.textContent = t.parts[i % t.parts.length];
    p.style.left = Math.random() * 100 + '%'; p.style.top = Math.random() * 100 + '%';
    p.style.fontSize = (t.mode === 'twinkle' || t.mode === 'firefly' ? 6 + Math.random() * 12 : 12 + Math.random() * 18) + 'px';
    p.style.animationDuration = (t.mode === 'wind' ? 3 + Math.random() * 4 : 7 + Math.random() * 10) + 's'; p.style.animationDelay = -Math.random() * 14 + 's';
    p.style.opacity = 0.35 + Math.random() * 0.5; el.append(p);
  }
  return el;
}

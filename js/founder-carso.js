// ⛏️ Friend Founder — skin «Caccia al tesoro sul Carso» (Kamy, 16 dic 2026)
// Ogni zona del gioco diventa un campo del Carso con il suo terreno (prato, erba secca, sommacco rosso, erica,
// pietra, muschio, terra rossa, trifoglio, ghiaia, felci), i confini sono muretti a secco, ogni casella una zolla.
// Le texture le disegno io col canvas una volta sola (niente immagini da scaricare).
const TAU = Math.PI * 2;
let cache = null;
// seme fisso: le texture sono sempre uguali, così il campo non "cambia" tra un livello e l'altro
function rng(s) { return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export const TERRENI = ['Prato', 'Erba secca', 'Sommacco', 'Erica', 'Pietra carsica', 'Stagno', 'Terra rossa', 'Trifoglio', 'Ghiaia', 'Ciclamini'];
// colore di base di ogni terreno (serve anche per l'errore e i bordi)
export const BASE = ['#6fa34a', '#c9a44a', '#b8442e', '#8a6aa8', '#9a9a92', '#4a86b0', '#a4532f', '#9fd07a', '#bfae8e', '#c4587e'];

function tela(n, fn) { const c = document.createElement('canvas'); c.width = c.height = n; fn(c.getContext('2d'), n); return c.toDataURL('image/png'); }
function filiErba(x, n, R, cols, k, lung = 0.22, spess = 1.4) {
  for (let i = 0; i < k; i++) { const px = R() * n, py = R() * n, l = n * lung * (0.5 + R() * 0.7), a = -Math.PI / 2 + (R() - 0.5) * 0.9;
    x.strokeStyle = cols[(R() * cols.length) | 0]; x.lineWidth = spess * (0.6 + R() * 0.8); x.lineCap = 'round';
    for (const dx of [0, n, -n]) for (const dy of [0, n, -n]) { x.beginPath(); x.moveTo(px + dx, py + dy); x.quadraticCurveTo(px + dx + Math.cos(a) * l * 0.4 + (R() - 0.5) * 4, py + dy + Math.sin(a) * l * 0.5, px + dx + Math.cos(a) * l, py + dy + Math.sin(a) * l); x.stroke(); } }
}
function macchie(x, n, R, cols, k, r0, r1) {
  for (let i = 0; i < k; i++) { const px = R() * n, py = R() * n, r = r0 + R() * (r1 - r0); x.fillStyle = cols[(R() * cols.length) | 0];
    for (const dx of [0, n, -n]) for (const dy of [0, n, -n]) { x.beginPath(); x.ellipse(px + dx, py + dy, r, r * (0.6 + R() * 0.5), R() * TAU, 0, TAU); x.fill(); } }
}
function rumore(x, n, R, a = 0.08) { const img = x.getImageData(0, 0, n, n), d = img.data; for (let i = 0; i < d.length; i += 4) { const v = (R() - 0.5) * 255 * a; d[i] += v; d[i + 1] += v; d[i + 2] += v; } x.putImageData(img, 0, 0); }

const DISEGNA = [
  (x, n, R) => { x.fillStyle = '#5e9440'; x.fillRect(0, 0, n, n); macchie(x, n, R, ['#6aa548', '#548a38', '#77b053'], 30, 6, 14); filiErba(x, n, R, ['#8cc562', '#4e8234', '#a2d474', '#3f6f2a'], 260); },
  (x, n, R) => { x.fillStyle = '#b89340'; x.fillRect(0, 0, n, n); macchie(x, n, R, ['#c9a44a', '#a98536'], 24, 6, 14); filiErba(x, n, R, ['#e2c46a', '#9c7a2c', '#f0d88a', '#8a6a22'], 280, 0.28, 1.2); },
  (x, n, R) => { x.fillStyle = '#5f6b32'; x.fillRect(0, 0, n, n); filiErba(x, n, R, ['#6f7d3a', '#4f5a28'], 90); // il sommacco rosso d'autunno
    for (let i = 0; i < 70; i++) { const px = R() * n, py = R() * n, s = 4 + R() * 6, a = R() * TAU; x.fillStyle = ['#d9482b', '#b8321f', '#e86a2c', '#9c2418', '#f08a3a'][(R() * 5) | 0];
      for (const dx of [0, n, -n]) for (const dy of [0, n, -n]) { x.save(); x.translate(px + dx, py + dy); x.rotate(a); x.beginPath(); x.ellipse(0, 0, s, s * 0.42, 0, 0, TAU); x.fill(); x.restore(); } } },
  (x, n, R) => { x.fillStyle = '#6e5a86'; x.fillRect(0, 0, n, n); macchie(x, n, R, ['#7a6494', '#5f4c78'], 30, 6, 14); filiErba(x, n, R, ['#6f7f48', '#4c5a30'], 70); // erica e lavanda
    for (let i = 0; i < 90; i++) { const px = R() * n, py = R() * n; x.fillStyle = ['#a67fcf', '#8a5fb8', '#c7a3e8', '#7a4aa0'][(R() * 4) | 0];
      for (const dx of [0, n, -n]) for (const dy of [0, n, -n]) for (let k = 0; k < 4; k++) { x.beginPath(); x.arc(px + dx, py + dy - k * 2.4, 1.6 - k * 0.2, 0, TAU); x.fill(); } } },
  (x, n, R) => { x.fillStyle = '#8f8f88'; x.fillRect(0, 0, n, n); macchie(x, n, R, ['#a3a39b', '#7f7f78', '#b1b0a6', '#94938a'], 26, 8, 20); // pietra carsica con crepe e licheni
    x.strokeStyle = 'rgba(50,50,45,.45)'; x.lineWidth = 1; for (let i = 0; i < 9; i++) { let px = R() * n, py = R() * n; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 4; k++) { px += (R() - 0.5) * 22; py += (R() - 0.5) * 22; x.lineTo(px, py); } x.stroke(); }
    macchie(x, n, R, ['#c9c26a', '#d8d07a', '#e8e4b0', '#9fae6a'], 26, 1.5, 4); },
  (x, n, R) => { const g = x.createLinearGradient(0, 0, n, n); g.addColorStop(0, '#3f7fae'); g.addColorStop(1, '#2f6a98'); x.fillStyle = g; x.fillRect(0, 0, n, n); // lo stagno del Carso (la «lokva»)
    x.strokeStyle = 'rgba(200,235,255,.35)'; x.lineWidth = 1.4; for (let i = 0; i < 14; i++) { const px = R() * n, py = R() * n, w = 8 + R() * 14; for (const dx of [0, n, -n]) for (const dy of [0, n, -n]) { x.beginPath(); x.ellipse(px + dx, py + dy, w, w * 0.3, 0, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); } }
    for (let i = 0; i < 6; i++) { const px = R() * n, py = R() * n; x.fillStyle = '#5f9a42'; for (const dx of [0, n, -n]) for (const dy of [0, n, -n]) { x.beginPath(); x.arc(px + dx, py + dy, 6, 0.4, TAU - 0.1); x.lineTo(px + dx, py + dy); x.fill(); } } },
  (x, n, R) => { x.fillStyle = '#9c4a2a'; x.fillRect(0, 0, n, n); macchie(x, n, R, ['#a85530', '#8a3e22', '#b4603a'], 40, 4, 12); // terra rossa con sassolini
    macchie(x, n, R, ['#d6c8b0', '#bfb19a', '#e6dccb'], 22, 1.5, 3.5); filiErba(x, n, R, ['#6f8a3a', '#5a7430'], 26, 0.16); },
  (x, n, R) => { x.fillStyle = '#5f9a42'; x.fillRect(0, 0, n, n); filiErba(x, n, R, ['#7ab35a', '#4f8634'], 120); // trifoglio con fiorellini
    for (let i = 0; i < 50; i++) { const px = R() * n, py = R() * n, c = ['#7cbc58', '#6aa84a', '#8ccb66'][(R() * 3) | 0]; x.fillStyle = c; for (const dx of [0, n, -n]) for (const dy of [0, n, -n]) for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU; x.beginPath(); x.arc(px + dx + Math.cos(a) * 2.6, py + dy + Math.sin(a) * 2.6, 2.6, 0, TAU); x.fill(); } }
    macchie(x, n, R, ['#ffffff', '#f6f0ff', '#ffe9f2'], 26, 1.6, 2.6); },
  (x, n, R) => { x.fillStyle = '#b3a283'; x.fillRect(0, 0, n, n); macchie(x, n, R, ['#c9b99a', '#9e8e70', '#d8cbb0', '#a89878', '#e2d8c2'], 120, 1.5, 4.5); },
  (x, n, R) => { x.fillStyle = '#4a6a3a'; x.fillRect(0, 0, n, n); macchie(x, n, R, ['#3f5f30', '#557a42'], 40, 4, 9); // ciclamini nel sottobosco
    for (let i = 0; i < 34; i++) { const px = R() * n, py = R() * n, c = ['#e8649a', '#d94a86', '#f28cb8', '#c23a74'][(R() * 4) | 0]; x.fillStyle = c;
      for (const dx of [0, n, -n]) for (const dy of [0, n, -n]) { for (let k = 0; k < 5; k++) { x.save(); x.translate(px + dx, py + dy); x.rotate(-Math.PI / 2 + (k - 2) * 0.35); x.beginPath(); x.ellipse(0, -4, 1.8, 4.5, 0, 0, TAU); x.fill(); x.restore(); } x.strokeStyle = '#3f5f30'; x.lineWidth = 1; x.beginPath(); x.moveTo(px + dx, py + dy); x.lineTo(px + dx, py + dy + 6); x.stroke(); } } },
];

// 🧱 muretto a secco (per i confini tra le zone): pietre chiare irregolari, da usare come border-image
function muro() { return tela(48, (x, n) => { const R = rng(77); x.fillStyle = '#6d6a62'; x.fillRect(0, 0, n, n);
  for (let y = 0; y < n; y += 8) for (let px = (y / 8) % 2 ? -6 : 0; px < n; px += 12) { x.fillStyle = ['#d8d4c8', '#c4c0b2', '#e6e2d6', '#b7b2a4'][(R() * 4) | 0]; x.beginPath(); x.roundRect(px + 1, y + 1, 10 + (R() - 0.5) * 3, 6.4, 2.5); x.fill(); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(px + 2, y + 6, 9, 1.2); } }); }

export function texture() {
  if (cache) return cache;
  cache = { terreni: DISEGNA.map((f, i) => tela(128, (x, n) => { const R = rng(1000 + i * 97); f(x, n, R); rumore(x, n, R, 0.07); })), muro: muro() };
  return cache;
}

// 🌄 paesaggio del Carso dietro al gioco: cielo d'autunno, il golfo lontano, colline, sommacco, un pino e un muretto
export function paesaggio() {
  return `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 800' preserveAspectRatio='xMidYMid slice'>
<defs><linearGradient id='c' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#7fb6e0'/><stop offset='.45' stop-color='#cfe3ee'/><stop offset='.6' stop-color='#f3dfb8'/></linearGradient>
<linearGradient id='m' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#5d8fb0'/><stop offset='1' stop-color='#88b3c8'/></linearGradient></defs>
<rect width='400' height='800' fill='url(#c)'/>
<circle cx='320' cy='120' r='34' fill='#fff6d8' opacity='.9'/><circle cx='320' cy='120' r='60' fill='#fff6d8' opacity='.25'/>
<g fill='#fff' opacity='.8'><ellipse cx='80' cy='90' rx='46' ry='12'/><ellipse cx='110' cy='82' rx='30' ry='12'/><ellipse cx='240' cy='170' rx='40' ry='9'/></g>
<path d='M0 300 L400 290 L400 330 L0 340Z' fill='url(#m)'/>
<path d='M0 300 Q60 280 120 296 T240 288 T400 282 L400 330 L0 330Z' fill='#8aa38a' opacity='.6'/>
<path d='M0 340 Q80 300 170 326 T330 310 T400 318 L400 800 L0 800Z' fill='#9aa86a'/>
<path d='M0 390 Q100 350 200 380 T400 362 L400 800 L0 800Z' fill='#7f9a52'/>
<g fill='#b8442e'><ellipse cx='60' cy='384' rx='26' ry='11'/><ellipse cx='300' cy='372' rx='30' ry='12'/><ellipse cx='352' cy='380' rx='18' ry='8' fill='#d9632e'/><ellipse cx='150' cy='392' rx='16' ry='7' fill='#e07a34'/></g>
<g><rect x='356' y='300' width='5' height='70' fill='#5a3e2a'/><ellipse cx='358' cy='300' rx='30' ry='14' fill='#355a2c'/><ellipse cx='352' cy='290' rx='22' ry='11' fill='#2f4f27'/></g>
<path d='M0 430 Q100 400 210 425 T400 410 L400 800 L0 800Z' fill='#6c8a44'/>
<g fill='#d6d1c3'>${Array.from({ length: 26 }, (_, i) => `<rect x='${i * 16 - 4}' y='${414 + Math.sin(i) * 3}' width='14' height='7' rx='3'/>`).join('')}</g>
<path d='M0 520 Q120 480 230 510 T400 500 L400 800 L0 800Z' fill='#5a7a3a'/>
<path d='M0 640 Q150 600 260 630 T400 620 L400 800 L0 800Z' fill='#4a6a30'/>
</svg>`)}")`;
}

// 🔊 suoni del Carso
let AC = null;
const ac = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch { return null; } };
let buf = null;
function rumoreBuf(a) { if (buf) return buf; buf = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return buf; }
function soffio(dur, f, q, vol, tipo = 'bandpass', dt = 0, f2 = null) { const a = ac(); if (!a) return; const t = a.currentTime + dt, s = a.createBufferSource(), fl = a.createBiquadFilter(), g = a.createGain();
  s.buffer = rumoreBuf(a); fl.type = tipo; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); fl.Q.value = q;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(fl).connect(g).connect(a.destination); s.start(t); s.stop(t + dur + 0.02); }
function tono(f, dur, vol, tipo = 'sine', dt = 0, f2 = null) { const a = ac(); if (!a) return; const t = a.currentTime + dt, o = a.createOscillator(), g = a.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02); }
export const suoni = {
  pala() { soffio(0.16, 700, 1.2, 0.5, 'bandpass', 0, 300); soffio(0.12, 400, 1, 0.35, 'lowpass', 0.12); tono(140, 0.08, 0.12, 'triangle', 0.02, 80); }, // la pala nella terra
  sasso() { tono(1900, 0.05, 0.05, 'triangle'); tono(1300, 0.06, 0.04, 'triangle', 0.035); },
  monete() { [1568, 2093, 1760, 2349, 2637].forEach((f, k) => { tono(f, 0.22, 0.06, 'triangle', 0.18 + k * 0.06); tono(f * 2.7, 0.08, 0.015, 'sine', 0.18 + k * 0.06); }); },
  vipera() { soffio(0.9, 5200, 3, 0.14, 'highpass', 0.05); soffio(0.4, 3800, 4, 0.08, 'bandpass', 0.4); },
  picchetto() { tono(220, 0.06, 0.12, 'square', 0, 150); soffio(0.05, 1800, 2, 0.1, 'bandpass', 0.02); },
  bora() { soffio(2.2, 300, 0.7, 0.06, 'bandpass', 0, 900); },
};

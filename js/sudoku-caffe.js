// ☕ Skin «Capo in B» per il Sudoku: il sudoku stampato sul giornale, sul tavolino di marmo del caffè.
// I numeri si scrivono a penna, le note a matita, gli errori si cerchiano in rosso.
// Il capo in B si beve mentre riempi lo schema; con 3 errori si rovescia sul giornale.
const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const TITOLI = ['Bora a 120 sul Molo Audace: volano i cappelli', 'In osmiza il primo terrano della stagione', 'Barcolana, già mille barche iscritte',
  'Tram de Opcina: la campanella torna a suonare', 'Jota o pasta e fasoi? Il rione si divide', 'Sulle Rive torna il sole, tutti al Pedocin',
  'Caffè: a Trieste si ordina in cento modi', 'Gabbiano ruba un panino in piazza Unità'];

let AC = null;
export const suonoOn = () => { try { return localStorage.getItem('sdc-suono') !== '0'; } catch { return true; } };
function ac() { if (!suonoOn()) return null; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch { return null; } }
// fruscio filtrato: penna, gomma, carta
function fruscio(dur, f, q, v, t0 = 0, curva = null) {
  const a = ac(); if (!a) return;
  const n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (curva ? curva(i / n) : 1);
  const s = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain(), t = a.currentTime + t0;
  s.buffer = b; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q;
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(bp).connect(g).connect(a.destination); s.start(t);
}
function tono(f, t0, v, d, tipo = 'sine') {
  const a = ac(); if (!a) return; const t = a.currentTime + t0;
  const o = a.createOscillator(), g = a.createGain(); o.type = tipo; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + 0.05);
}
// la penna fa due-tre tratti veloci
const penna = () => { const k = 2 + Math.floor(Math.random() * 2); for (let i = 0; i < k; i++) fruscio(0.07, 3200 + Math.random() * 1500, 1.2, 0.09, i * 0.075, (x) => Math.sin(Math.PI * x)); };
const matita = () => fruscio(0.06, 5200, 2, 0.05, 0, (x) => Math.sin(Math.PI * x));
const gomma = () => { for (let i = 0; i < 3; i++) fruscio(0.09, 700, 0.8, 0.08, i * 0.08, (x) => Math.sin(Math.PI * x)); };
const carta = () => fruscio(0.45, 1800, 0.5, 0.12, 0, (x) => Math.sin(Math.PI * x) * (0.6 + 0.4 * Math.random()));
const tin = (t0 = 0) => { tono(2637, t0, 0.07, 0.9); tono(3960, t0, 0.035, 0.6); tono(5274, t0, 0.015, 0.4); };
const timbro = (t0 = 0) => { tono(95, t0, 0.35, 0.22, 'triangle'); fruscio(0.08, 400, 0.7, 0.2, t0); };

const capoSvg = `<svg viewBox="0 0 60 92" aria-hidden="true">
  <defs><linearGradient id="sdc-vetro" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".25" stop-color="#fff" stop-opacity=".1"/><stop offset=".8" stop-color="#fff" stop-opacity=".05"/><stop offset="1" stop-color="#fff" stop-opacity=".45"/></linearGradient>
  <clipPath id="sdc-dentro"><path d="M9 22 L51 22 L46 84 Q30 88 14 84 Z"/></clipPath>
  <linearGradient id="sdc-caffe" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a4a26"/><stop offset="1" stop-color="#3b2010"/></linearGradient></defs>
  <g class="sdc-fumo"><path d="M24 16 q-5 -6 0 -11 q4 -4 -1 -9"/><path d="M34 15 q5 -6 0 -11 q-4 -4 1 -9"/></g>
  <g clip-path="url(#sdc-dentro)"><g class="sdc-liquido">
    <rect x="0" y="40" width="60" height="60" fill="url(#sdc-caffe)"/>
    <rect x="0" y="30" width="60" height="11" fill="#f3e4c8"/><rect x="0" y="38" width="60" height="4" fill="#c8a06e" opacity=".7"/>
    <ellipse cx="30" cy="30" rx="22" ry="2.4" fill="#fbf1de"/></g></g>
  <path d="M9 22 L51 22 L46 84 Q30 88 14 84 Z" fill="url(#sdc-vetro)" stroke="#fff" stroke-opacity=".8" stroke-width="1.4"/>
  <path d="M14 84 Q30 88 46 84 L45.5 89 Q30 93 14.5 89 Z" fill="#fff" opacity=".55"/>
</svg>`;
const piattinoSvg = `<svg viewBox="0 0 120 40" aria-hidden="true"><ellipse cx="60" cy="20" rx="58" ry="17" fill="#fdfdfb" stroke="#d9d4c8"/><ellipse cx="60" cy="20" rx="36" ry="10" fill="none" stroke="#e6e1d6"/><rect x="88" y="9" width="26" height="5" rx="2" fill="#c9a66b" transform="rotate(-18 101 11)"/></svg>`;
// alone di caffè sul giornale (fatto a mano, ogni volta un po' diverso)
function alone(r) {
  const pts = []; for (let i = 0; i <= 40; i++) { const a = (i / 40) * Math.PI * 2, rr = r * (1 + (Math.random() - 0.5) * 0.06); pts.push(`${(50 + Math.cos(a) * rr).toFixed(1)},${(50 + Math.sin(a) * rr).toFixed(1)}`); }
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><polyline points="${pts.join(' ')}" fill="none" stroke="#8a5a2b" stroke-opacity=".28" stroke-width="3.2" stroke-linejoin="round"/><polyline points="${pts.join(' ')}" fill="none" stroke="#6b3f1a" stroke-opacity=".18" stroke-width="1" transform="translate(1.5 1)"/></svg>`;
}
// la macchia quando si rovescia il capo in B: un cerchio "sporcato" dal rumore, bordi da liquido vero
function macchia() {
  const sd = Math.floor(Math.random() * 999);
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><defs><filter id="sdc-sp" x="-30%" y="-30%" width="160%" height="160%">
    <feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="${sd}"/><feDisplacementMap in="SourceGraphic" scale="26"/></filter>
    <radialGradient id="sdc-spg"><stop offset=".55" stop-color="#7a4a22" stop-opacity=".42"/><stop offset=".92" stop-color="#5a3214" stop-opacity=".62"/><stop offset="1" stop-color="#4a2810" stop-opacity=".7"/></radialGradient></defs>
    <g filter="url(#sdc-sp)"><ellipse cx="52" cy="48" rx="30" ry="24" fill="url(#sdc-spg)"/><ellipse cx="74" cy="22" rx="12" ry="9" fill="url(#sdc-spg)"/><circle cx="20" cy="74" r="6" fill="url(#sdc-spg)"/></g>
    <circle cx="90" cy="8" r="2" fill="#5a3214" fill-opacity=".5"/><circle cx="10" cy="40" r="1.6" fill="#5a3214" fill-opacity=".5"/></svg>`;
}
export function creaCaffe(root, h, spec, livello) {
  root.classList.add('sd-caffe');
  const main = root.querySelector('.sd-main'), info = root.querySelector('.sd-info'), grid = root.querySelector('.sd-grid');
  const oggi = new Date(), titolo = TITOLI[(oggi.getDate() + oggi.getMonth()) % TITOLI.length];
  const foglio = h('div', { class: 'sdc-foglio' },
    h('div', { class: 'sdc-testata' }, h('div', { class: 'sdc-nome' }, 'La Ciacola'),
      h('div', { class: 'sdc-riga' }, h('span', {}, 'Trieste'), h('span', {}, `${GIORNI[oggi.getDay()]} ${oggi.getDate()} ${MESI[oggi.getMonth()]}`), h('span', {}, 'cent. 50'))),
    h('div', { class: 'sdc-breve' }, h('b', {}, titolo), h('i'), h('i', { class: 'corta' })),
    h('div', { class: 'sdc-rubrica' }, h('span', {}, spec.daily ? 'Sudoku del giorno' : 'Sudoku'), info, h('span', {}, livello || '')));
  const alone1 = h('div', { class: 'sdc-alone' }); alone1.innerHTML = alone(40);
  main.insertBefore(foglio, grid); foglio.append(grid, alone1);
  const capo = h('div', { class: 'sdc-capo' }); capo.innerHTML = piattinoSvg + capoSvg;
  main.append(capo);
  // ogni numero scritto a mano è un po' storto
  grid.querySelectorAll('.sd-cell').forEach((c, i) => { const r = Math.sin(i * 12.9898) * 43758.5453; c.style.setProperty('--r', `${((r - Math.floor(r)) * 12 - 6).toFixed(1)}deg`); });
  setTimeout(carta, 80);
  let finito = false;
  return {
    bottone: () => h('button', { class: 'pt-audio', 'aria-label': 'Suono', onclick: (e) => { try { localStorage.setItem('sdc-suono', suonoOn() ? '0' : '1'); } catch {} e.currentTarget.textContent = suonoOn() ? '🔊' : '🔇'; if (suonoOn()) penna(); } }, suonoOn() ? '🔊' : '🔇'),
    scrivi(cella, nota) { if (nota) return matita(); penna(); if (cella) { cella.classList.add('inchiostro'); } },
    cancella: gomma,
    // quanto è pieno lo schema (0…1): il capo in B cala
    livello(f) { const l = capo.querySelector('.sdc-liquido'); if (l) l.style.transform = `translateY(${Math.round(Math.min(1, Math.max(0, f)) * 52)}px)`; capo.classList.toggle('vuoto', f >= 1); },
    vinto() {
      if (finito) return; finito = true;
      const t = h('div', { class: 'sdc-timbro' }, h('b', {}, 'Risolto'), h('span', {}, '☕ al caffè')); foglio.append(t);
      tin(0); timbro(0.55);
      const a2 = h('div', { class: 'sdc-alone due' }); a2.innerHTML = alone(38); foglio.append(a2);
    },
    perso() {
      capo.classList.add('rovescia');
      const m = h('div', { class: 'sdc-macchia' }); m.innerHTML = macchia(); foglio.append(m);
      tin(0); fruscio(0.6, 300, 0.6, 0.18, 0.15, (x) => 1 - x);
    },
    riprova() { capo.classList.remove('rovescia'); foglio.querySelectorAll('.sdc-macchia').forEach((x) => x.remove()); carta(); },
  };
}

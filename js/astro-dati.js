// 🚀 Astro Assalto — hangar: navi, armi, modifiche, nemici e boss nuovi (richiesta di Kamy, dic 2026).
// Qui ci sono i dati (statistiche, prezzi in 🪙 monete comuni) e i disegni: tutto disegnato a mano sul canvas, niente immagini.
// I prezzi veri li decide il server (astro_listino): questi servono solo per mostrarli.
const TAU = Math.PI * 2;

export const NAVI = {
  freccia: { n: 'Freccia', ico: '🚀', vite: 3, danno: 1, vel: 1, abil: null, prezzo: 0, col: '#3fd0ff', desc: 'La nave di partenza: equilibrata, senza abilità.' },
  prisma: { n: 'Prisma', ico: '🔷', vite: 3, danno: 1.1, vel: 1.05, abil: 'rifrazione', prezzo: 1500, col: '#b388ff', desc: 'Scafo di cristallo. Abilità: rimanda indietro i proiettili.' },
  spettro: { n: 'Spettro', ico: '👻', vite: 2, danno: 1.45, vel: 1.25, abil: 'ghost', prezzo: 2500, col: '#7dffcf', desc: 'Fragile ma micidiale e veloce. Abilità: diventa intangibile.' },
  titano: { n: 'Titano', ico: '🛡️', vite: 5, danno: 1.2, vel: 0.85, abil: 'crono', prezzo: 4000, col: '#ffb13f', desc: 'Una corazzata lenta e robusta. Abilità: rallenta il tempo.' },
  // 🏆 navi premio dei capitoli della modalità storia (non si comprano: si vincono finendo il capitolo)
  pattuglia: { n: 'Pattugliatore', ico: '⚓', vite: 4, danno: 1.2, vel: 1.1, abil: 'rifrazione', premio: 1, col: '#5fe0ff', desc: 'Il premio del Capitolo 1: robusto e svelto, con la rifrazione.' },
  refolo: { n: 'Refolo', ico: '🌬️', vite: 3, danno: 1.4, vel: 1.25, abil: 'ghost', premio: 2, col: '#c8f4ff', desc: 'Il premio del Capitolo 2: veloce come la bora, diventa intangibile.' },
  ammiraglia: { n: 'Ammiraglia', ico: '🎖️', vite: 5, danno: 1.55, vel: 1.05, abil: 'crono', premio: 3, col: '#ffd24a', desc: 'Il premio del Capitolo 3: la nave dell\'Ammiraglio. Forte, robusta e ferma il tempo.' },
};
export const ABIL = {
  rifrazione: { n: 'Rifrazione', ico: '🔷', dura: 360, carica: 1200, desc: 'Per 6 secondi i proiettili nemici vicini rimbalzano e tornano indietro. Ricarica 20 s.' },
  ghost: { n: 'Fantasma', ico: '👻', dura: 240, carica: 1080, desc: 'Per 4 secondi sei intangibile: colpi e nemici ti passano attraverso. Ricarica 18 s.' },
  crono: { n: 'Crono', ico: '⏳', dura: 300, carica: 1500, desc: 'Per 5 secondi nemici e proiettili vanno al rallentatore. Ricarica 25 s.' },
};
export const ARMI = {
  blaster: { n: 'Blaster', ico: '🔹', prezzo: 0, desc: 'Colpi veloci. Al livello 5 aggiunge i missili a ricerca.' },
  esplosivo: { n: 'Esplosivi', ico: '💣', prezzo: 1200, desc: 'Colpi lenti che esplodono e feriscono tutti i nemici vicini.' },
  laser: { n: 'Laser', ico: '📡', prezzo: 2000, desc: 'Un raggio fisso che aggancia il nemico e lo segue: meno danno, ma costante e non sbaglia mai.' },
  fulmine: { n: 'Fulmine', ico: '⚡', prezzo: 3000, desc: 'Una scarica che salta da un nemico all\'altro, a catena.' },
};
export const MOD = {
  cannoni: { n: 'Cannoni', ico: '💥', max: 3, prezzi: [300, 700, 1500], desc: '+10% di danno per livello.' },
  cadenza: { n: 'Cadenza', ico: '⏩', max: 3, prezzi: [300, 700, 1500], desc: 'Spari l\'8% più in fretta per livello.' },
  scafo: { n: 'Scafo', ico: '🛡️', max: 3, prezzi: [400, 900, 1800], desc: 'Parti con uno scudo in più per livello.' },
  ricarica: { n: 'Generatore', ico: '🔋', max: 3, prezzi: [400, 900, 1800], desc: 'L\'abilità si ricarica il 10% più in fretta per livello.' },
};
export const BOSS = ['madre', 'kraken', 'fortezza', 'serpe', 'occhio'];
export const BOSS_NOMI = { madre: 'la Nave Madre!', kraken: 'il Kraken!', fortezza: 'la Fortezza Rotante!', serpe: 'il Serpente Stellare!', occhio: 'l\'Occhio Nero!' };

/* ---------- disegni ---------- */
export function disegnaNave(x, tipo) { // x già scalato e traslato: muso verso destra, centro in (18, 0) circa
  if (tipo === 'prisma') {
    x.shadowColor = '#b388ff'; x.shadowBlur = 10;
    const g = x.createLinearGradient(0, -14, 0, 14); g.addColorStop(0, '#f3e8ff'); g.addColorStop(0.5, '#b388ff'); g.addColorStop(1, '#4a2a9a');
    x.fillStyle = g; x.beginPath(); x.moveTo(46, 0); x.lineTo(22, -9); x.lineTo(2, -14); x.lineTo(-6, -4); x.lineTo(-6, 4); x.lineTo(2, 14); x.lineTo(22, 9); x.closePath(); x.fill();
    x.shadowBlur = 0; x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(46, 0); x.lineTo(8, 0); x.moveTo(22, -9); x.lineTo(8, 0); x.lineTo(22, 9); x.moveTo(2, -14); x.lineTo(8, 0); x.lineTo(2, 14); x.stroke();
    x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.moveTo(40, -1); x.lineTo(22, -8); x.lineTo(12, -2); x.closePath(); x.fill();
    x.fillStyle = '#ff7ad9'; x.beginPath(); x.arc(8, 0, 2.6, 0, TAU); x.fill(); x.fillStyle = '#7ff'; x.fillRect(-7, -3, 3, 6);
  } else if (tipo === 'spettro') {
    x.shadowColor = '#7dffcf'; x.shadowBlur = 12;
    const g = x.createLinearGradient(-8, 0, 46, 0); g.addColorStop(0, 'rgba(20,80,70,.9)'); g.addColorStop(0.6, '#2a9a86'); g.addColorStop(1, '#d6fff4');
    x.fillStyle = g; x.beginPath(); x.moveTo(48, 0); x.quadraticCurveTo(20, -5, 6, -3); x.lineTo(-10, -16); x.lineTo(-2, -3); x.lineTo(-8, 0); x.lineTo(-2, 3); x.lineTo(-10, 16); x.lineTo(6, 3); x.quadraticCurveTo(20, 5, 48, 0); x.fill();
    x.shadowBlur = 0; x.fillStyle = '#062a24'; x.beginPath(); x.ellipse(26, 0, 9, 2, 0, 0, TAU); x.fill();
    x.fillStyle = '#7dffcf'; x.beginPath(); x.ellipse(29, -0.4, 4, 0.8, 0, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(125,255,207,.8)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-8, -14); x.lineTo(4, -4); x.moveTo(-8, 14); x.lineTo(4, 4); x.stroke();
  } else if (tipo === 'titano') {
    x.shadowColor = '#ffb13f'; x.shadowBlur = 10;
    x.fillStyle = '#6a4a1a'; x.fillRect(-8, -17, 26, 7); x.fillRect(-8, 10, 26, 7);
    const g = x.createLinearGradient(0, -12, 0, 12); g.addColorStop(0, '#ffe7b8'); g.addColorStop(0.5, '#d9902a'); g.addColorStop(1, '#6a3a08');
    x.fillStyle = g; x.beginPath(); x.moveTo(42, -5); x.lineTo(42, 5); x.lineTo(30, 12); x.lineTo(-8, 12); x.lineTo(-10, 6); x.lineTo(-10, -6); x.lineTo(-8, -12); x.lineTo(30, -12); x.closePath(); x.fill();
    x.shadowBlur = 0; x.fillStyle = '#3a2408'; x.fillRect(0, -9, 3, 18); x.fillRect(12, -9, 3, 18); x.fillRect(24, -9, 3, 18);
    x.fillStyle = '#2a1a04'; x.fillRect(28, -4, 12, 8); x.fillStyle = '#ffe9a0'; x.fillRect(30, -2.5, 8, 2); x.fillRect(30, 0.8, 8, 2);
    x.fillStyle = '#ffd27a'; x.fillRect(18, -19, 12, 3); x.fillRect(18, 16, 12, 3); x.fillStyle = '#ff6b4a'; x.fillRect(-11, -4, 3, 8);
  } else if (tipo === 'pattuglia') { // ⚓ pattugliatore: scafo largo blu con ali corte e due motori
    x.shadowColor = '#5fe0ff'; x.shadowBlur = 10;
    const g = x.createLinearGradient(0, -12, 0, 12); g.addColorStop(0, '#e4fbff'); g.addColorStop(0.5, '#2f8fd0'); g.addColorStop(1, '#0d2f5a');
    x.fillStyle = '#123a66'; x.beginPath(); x.moveTo(14, -6); x.lineTo(2, -18); x.lineTo(-6, -18); x.lineTo(0, -6); x.closePath(); x.fill(); x.beginPath(); x.moveTo(14, 6); x.lineTo(2, 18); x.lineTo(-6, 18); x.lineTo(0, 6); x.closePath(); x.fill();
    x.fillStyle = g; x.beginPath(); x.moveTo(44, 0); x.lineTo(30, -8); x.lineTo(-6, -9); x.lineTo(-10, -4); x.lineTo(-10, 4); x.lineTo(-6, 9); x.lineTo(30, 8); x.closePath(); x.fill();
    x.shadowBlur = 0; x.fillStyle = '#9ff0ff'; x.beginPath(); x.ellipse(24, 0, 7, 3.5, 0, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.fillRect(4, -1, 14, 2);
    x.fillStyle = '#ffd24a'; x.beginPath(); x.arc(8, -5, 1.6, 0, TAU); x.arc(8, 5, 1.6, 0, TAU); x.fill(); x.fillStyle = '#7ff'; x.fillRect(-12, -7, 3, 4); x.fillRect(-12, 3, 3, 4);
  } else if (tipo === 'refolo') { // 🌬️ refolo: sottile e affilato, con le scie del vento
    x.shadowColor = '#c8f4ff'; x.shadowBlur = 12;
    const g = x.createLinearGradient(0, -10, 0, 10); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#9fdcff'); g.addColorStop(1, '#3a6a9a');
    x.fillStyle = g; x.beginPath(); x.moveTo(48, 0); x.lineTo(16, -5); x.lineTo(-2, -16); x.lineTo(2, -4); x.lineTo(-8, -2); x.lineTo(-8, 2); x.lineTo(2, 4); x.lineTo(-2, 16); x.lineTo(16, 5); x.closePath(); x.fill();
    x.shadowBlur = 0; x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-14, -8); x.quadraticCurveTo(-4, -10, 6, -8); x.moveTo(-16, 8); x.quadraticCurveTo(-4, 10, 6, 8); x.moveTo(-18, 0); x.lineTo(-10, 0); x.stroke();
    x.fillStyle = '#2a4a7a'; x.beginPath(); x.ellipse(26, 0, 6, 2.6, 0, 0, TAU); x.fill(); x.fillStyle = '#e9ffff'; x.fillRect(22, -1, 4, 1);
  } else if (tipo === 'ammiraglia') { // 🎖️ ammiraglia: oro e blu notte, tre cannoni e la stella
    x.shadowColor = '#ffd24a'; x.shadowBlur = 12;
    x.fillStyle = '#1a2450'; x.beginPath(); x.moveTo(20, -8); x.lineTo(4, -20); x.lineTo(-8, -20); x.lineTo(-4, -8); x.closePath(); x.fill(); x.beginPath(); x.moveTo(20, 8); x.lineTo(4, 20); x.lineTo(-8, 20); x.lineTo(-4, 8); x.closePath(); x.fill();
    const g = x.createLinearGradient(0, -12, 0, 12); g.addColorStop(0, '#fff6c8'); g.addColorStop(0.5, '#e0a91a'); g.addColorStop(1, '#6a4404');
    x.fillStyle = g; x.beginPath(); x.moveTo(46, 0); x.lineTo(32, -10); x.lineTo(-8, -11); x.lineTo(-12, -5); x.lineTo(-12, 5); x.lineTo(-8, 11); x.lineTo(32, 10); x.closePath(); x.fill();
    x.shadowBlur = 0; x.fillStyle = '#2a1a04'; for (const yy of [-6, 0, 6]) x.fillRect(34, yy - 1, 12, 2);
    x.fillStyle = '#1a2450'; x.beginPath(); x.ellipse(18, 0, 8, 4.5, 0, 0, TAU); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2, rr = i % 2 ? 2 : 4.5; x.lineTo(4 + Math.cos(a) * rr, Math.sin(a) * rr); } x.closePath(); x.fill();
    x.fillStyle = '#ff6b4a'; x.fillRect(-14, -4, 3, 8);
  } else { // freccia (la nave di sempre)
    x.shadowColor = '#3fd0ff'; x.shadowBlur = 10;
    x.fillStyle = '#1b4f8a'; x.beginPath(); x.moveTo(4, -4); x.lineTo(-6, -15); x.lineTo(12, -6); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(4, 4); x.lineTo(-6, 15); x.lineTo(12, 6); x.closePath(); x.fill();
    const g = x.createLinearGradient(0, -8, 0, 8); g.addColorStop(0, '#e8f6ff'); g.addColorStop(0.5, '#9fd8ff'); g.addColorStop(1, '#3a7ac0');
    x.fillStyle = g; x.beginPath(); x.moveTo(44, 0); x.bezierCurveTo(30, -7, 8, -8, -2, -5); x.lineTo(-2, 5); x.bezierCurveTo(8, 8, 30, 7, 44, 0); x.fill();
    x.shadowBlur = 0;
    x.fillStyle = '#0b2a4a'; x.beginPath(); x.ellipse(24, 0, 8, 3.2, 0, 0, TAU); x.fill();
    x.fillStyle = 'rgba(160,240,255,.9)'; x.beginPath(); x.ellipse(26, -1, 4, 1.3, 0, 0, TAU); x.fill();
    x.fillStyle = '#ff6b8a'; x.fillRect(6, -2, 10, 1.2); x.fillRect(6, 0.8, 10, 1.2);
  }
}
const occhio = (x, cx, cy, r, iride = '#ff5fa2') => { x.fillStyle = '#fff'; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); x.fillStyle = iride; x.beginPath(); x.arc(cx - r * 0.25, cy, r * 0.6, 0, TAU); x.fill(); x.fillStyle = '#111'; x.beginPath(); x.arc(cx - r * 0.35, cy, r * 0.3, 0, TAU); x.fill(); };

// costruisce gli sprite nuovi dentro SPR (make e S arrivano da astro.js)
export function costruisci(SPR, make, S) {
  const enemy = (w, h, col, draw) => make(w * S, h * S, (x) => { x.scale(S, S); x.translate(w / 2, h / 2); x.shadowColor = col; x.shadowBlur = 8; x.lineJoin = 'round'; draw(x); });
  for (const k of Object.keys(NAVI)) SPR['nave_' + k] = make(64 * S, 44 * S, (x) => { x.scale(S, S); x.translate(12, 22); disegnaNave(x, k); });
  // 1 🪼 medusa: cupola trasparente e tentacoli
  SPR.medusa = enemy(40, 46, '#6ad6ff', (x) => {
    const g = x.createRadialGradient(-3, -10, 2, 0, -4, 18); g.addColorStop(0, '#f0fbff'); g.addColorStop(0.6, 'rgba(90,190,255,.9)'); g.addColorStop(1, 'rgba(30,80,200,.85)');
    x.fillStyle = g; x.beginPath(); x.moveTo(-16, -2); x.bezierCurveTo(-16, -24, 16, -24, 16, -2); x.quadraticCurveTo(12, 2, 8, -2); x.quadraticCurveTo(4, 2, 0, -2); x.quadraticCurveTo(-4, 2, -8, -2); x.quadraticCurveTo(-12, 2, -16, -2); x.fill();
    x.shadowBlur = 0; x.strokeStyle = 'rgba(160,230,255,.85)'; x.lineWidth = 1.6; x.lineCap = 'round';
    for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(i * 6, 0); x.bezierCurveTo(i * 6 + 4, 7, i * 6 - 4, 13, i * 6 + (i % 2 ? 2 : -2), 20); x.stroke(); }
    x.fillStyle = 'rgba(255,255,255,.7)'; x.beginPath(); x.ellipse(-6, -13, 5, 3, -0.5, 0, TAU); x.fill(); x.fillStyle = '#ff7ad9'; x.beginPath(); x.arc(0, -7, 3, 0, TAU); x.fill();
  });
  // 2 ☄️ cometa kamikaze
  SPR.cometa = enemy(40, 26, '#ff7a1a', (x) => {
    const t = x.createLinearGradient(-4, 0, 18, 0); t.addColorStop(0, '#ffd27a'); t.addColorStop(1, 'rgba(255,90,20,0)'); x.fillStyle = t; x.beginPath(); x.moveTo(-4, -8); x.lineTo(19, -3); x.lineTo(14, 0); x.lineTo(19, 3); x.lineTo(-4, 8); x.closePath(); x.fill();
    const g = x.createRadialGradient(-9, -3, 1, -7, 0, 10); g.addColorStop(0, '#fff'); g.addColorStop(0.4, '#ffb347'); g.addColorStop(1, '#a02a00');
    x.fillStyle = g; x.beginPath(); x.moveTo(-18, 0); x.lineTo(-10, -9); x.lineTo(0, -8); x.lineTo(3, 0); x.lineTo(0, 8); x.lineTo(-10, 9); x.closePath(); x.fill();
    x.shadowBlur = 0; x.fillStyle = '#3a0a00'; x.beginPath(); x.moveTo(-12, -4); x.lineTo(-6, -2); x.lineTo(-12, 0); x.closePath(); x.fill(); x.beginPath(); x.moveTo(-12, 4); x.lineTo(-6, 2); x.lineTo(-12, 0); x.closePath(); x.fill();
  });
  // 3 🐢 testuggine corazzata
  SPR.tartaruga = enemy(52, 44, '#5ad66a', (x) => {
    x.fillStyle = '#1d5a2a'; x.beginPath(); x.ellipse(-16, -12, 6, 4, -0.5, 0, TAU); x.ellipse(-16, 12, 6, 4, 0.5, 0, TAU); x.ellipse(10, -14, 6, 4, 0.4, 0, TAU); x.ellipse(10, 14, 6, 4, -0.4, 0, TAU); x.fill();
    x.fillStyle = '#2f8a3f'; x.beginPath(); x.ellipse(-20, 0, 7, 6, 0, 0, TAU); x.fill();
    const g = x.createRadialGradient(-2, -8, 2, 0, 0, 20); g.addColorStop(0, '#d8ffd0'); g.addColorStop(0.5, '#3fae4f'); g.addColorStop(1, '#0f4a1c');
    x.fillStyle = g; x.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; x.lineTo(2 + Math.cos(a) * 19, Math.sin(a) * 16); } x.closePath(); x.fill();
    x.shadowBlur = 0; x.strokeStyle = '#0a3414'; x.lineWidth = 1.5; x.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; x.moveTo(2, 0); x.lineTo(2 + Math.cos(a) * 19, Math.sin(a) * 16); } x.stroke();
    x.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.52; x.lineTo(2 + Math.cos(a) * 9, Math.sin(a) * 8); } x.closePath(); x.stroke();
    x.fillStyle = '#ff4d4d'; x.beginPath(); x.arc(-22, -2, 1.6, 0, TAU); x.fill();
  });
  // 4 💣 mina con le punte
  SPR.mina = enemy(34, 34, '#ff4d6d', (x) => {
    x.strokeStyle = '#9aa3b5'; x.lineWidth = 2.4; x.lineCap = 'round'; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; x.beginPath(); x.moveTo(Math.cos(a) * 8, Math.sin(a) * 8); x.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); x.stroke(); }
    const g = x.createRadialGradient(-3, -4, 1, 0, 0, 10); g.addColorStop(0, '#e8ecf5'); g.addColorStop(0.6, '#6b7385'); g.addColorStop(1, '#22262f');
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, 10, 0, TAU); x.fill();
    x.shadowBlur = 6; x.shadowColor = '#ff2a4d'; x.fillStyle = '#ff2a4d'; x.beginPath(); x.arc(0, 0, 3.5, 0, TAU); x.fill();
  });
  // 5 👁️ cecchino: un occhio in una corazza a mezzaluna
  SPR.cecchino = enemy(40, 44, '#ffe04d', (x) => {
    const g = x.createLinearGradient(0, -18, 0, 18); g.addColorStop(0, '#fff3a8'); g.addColorStop(0.5, '#c79a10'); g.addColorStop(1, '#5a4200');
    x.fillStyle = g; x.beginPath(); x.moveTo(-6, -19); x.quadraticCurveTo(18, -16, 16, 0); x.quadraticCurveTo(18, 16, -6, 19); x.quadraticCurveTo(6, 0, -6, -19); x.fill();
    x.shadowBlur = 0; occhio(x, -4, 0, 8, '#ff3d3d'); x.fillStyle = '#2a2000'; x.fillRect(8, -2, 7, 4);
  });
  // 6 🦟 moscerino dello sciame
  SPR.sciame = enemy(20, 18, '#ffd23f', (x) => {
    x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(1, -5, 5, 2.4, -0.5, 0, TAU); x.ellipse(1, 5, 5, 2.4, 0.5, 0, TAU); x.fill();
    const g = x.createRadialGradient(-2, -1, 0.5, 0, 0, 6); g.addColorStop(0, '#fff7c0'); g.addColorStop(1, '#d98a00'); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, 6, 3.6, 0, 0, TAU); x.fill();
    x.shadowBlur = 0; x.fillStyle = '#2a1a00'; x.fillRect(-1, -3.4, 1.4, 6.8); x.fillRect(2, -3, 1.4, 6); x.fillStyle = '#ff3d3d'; x.beginPath(); x.arc(-4, 0, 1.2, 0, TAU); x.fill();
  });
  // 7 🫧 ameba (si divide) e amebina
  const ameba = (r) => (x) => {
    const g = x.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r); g.addColorStop(0, '#f2ffd0'); g.addColorStop(0.6, 'rgba(160,230,60,.9)'); g.addColorStop(1, 'rgba(60,120,10,.85)');
    x.fillStyle = g; x.beginPath(); for (let i = 0; i <= 10; i++) { const a = (i / 10) * TAU, rr = r * (0.82 + 0.18 * Math.sin(i * 2.3)); const px = Math.cos(a) * rr, py = Math.sin(a) * rr; i ? x.quadraticCurveTo(Math.cos(a - 0.31) * rr * 1.12, Math.sin(a - 0.31) * rr * 1.12, px, py) : x.moveTo(px, py); } x.fill();
    x.shadowBlur = 0; x.fillStyle = 'rgba(40,90,0,.75)'; x.beginPath(); x.arc(r * 0.15, r * 0.1, r * 0.32, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.arc(-r * 0.35, -r * 0.35, r * 0.16, 0, TAU); x.arc(r * 0.3, -r * 0.45, r * 0.09, 0, TAU); x.fill();
  };
  SPR.ameba = enemy(44, 44, '#b6f24a', ameba(17)); SPR.amebina = enemy(26, 26, '#b6f24a', ameba(9));
  // 8 🦈 manta
  SPR.manta = enemy(56, 54, '#4d8dff', (x) => {
    const g = x.createLinearGradient(-20, 0, 20, 0); g.addColorStop(0, '#dbe9ff'); g.addColorStop(0.5, '#3a6fe0'); g.addColorStop(1, '#0d1f6a');
    x.fillStyle = g; x.beginPath(); x.moveTo(-22, 0); x.quadraticCurveTo(-8, -8, 2, -25); x.quadraticCurveTo(10, -10, 14, -3); x.lineTo(26, 0); x.lineTo(14, 3); x.quadraticCurveTo(10, 10, 2, 25); x.quadraticCurveTo(-8, 8, -22, 0); x.fill();
    x.shadowBlur = 0; x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.moveTo(-18, 0); x.quadraticCurveTo(-6, -5, 0, -16); x.quadraticCurveTo(-2, -4, -18, 0); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(-14, -3, 1.8, 0, TAU); x.arc(-14, 3, 1.8, 0, TAU); x.fill(); x.fillStyle = '#ff3d7a'; x.fillRect(-8, -1, 14, 2);
  });
  /* ---------- boss ---------- */
  // 🐙 Kraken: testa (i tentacoli si disegnano dal vivo)
  SPR.kraken = enemy(150, 150, '#b04dff', (x) => {
    const g = x.createRadialGradient(-10, -25, 8, 10, 0, 70); g.addColorStop(0, '#f1d6ff'); g.addColorStop(0.5, '#8a2be2'); g.addColorStop(1, '#2a0550');
    x.fillStyle = g; x.beginPath(); x.moveTo(-50, 10); x.bezierCurveTo(-62, -60, 62, -70, 60, 0); x.bezierCurveTo(60, 40, 20, 52, -10, 46); x.bezierCurveTo(-40, 44, -48, 30, -50, 10); x.fill();
    x.shadowBlur = 0; x.fillStyle = 'rgba(255,255,255,.18)'; for (const [a, b, r] of [[20, -38, 9], [38, -18, 6], [0, -44, 5], [42, 8, 7], [22, 26, 5]]) { x.beginPath(); x.arc(a, b, r, 0, TAU); x.fill(); }
    occhio(x, -22, -6, 13, '#ffe04d'); occhio(x, -18, 24, 8, '#ffe04d');
    x.fillStyle = '#1a0030'; x.beginPath(); x.moveTo(-50, 10); x.lineTo(-38, 14); x.lineTo(-46, 22); x.closePath(); x.fill();
  });
  // 🏰 Fortezza rotante: anello a otto lati con 4 torrette
  SPR.fortezza = enemy(160, 160, '#4dd0ff', (x) => {
    const g = x.createRadialGradient(-20, -20, 10, 0, 0, 74); g.addColorStop(0, '#e6f8ff'); g.addColorStop(0.55, '#3a7fa8'); g.addColorStop(1, '#0a2438');
    x.fillStyle = g; x.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.39; x.lineTo(Math.cos(a) * 72, Math.sin(a) * 72); } x.closePath();
    x.moveTo(40, 0); x.arc(0, 0, 40, 0, TAU, true); x.fill('evenodd');
    x.shadowBlur = 0; x.strokeStyle = 'rgba(180,235,255,.55)'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 56, 0, TAU); x.stroke();
    for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; x.save(); x.rotate(a); x.fillStyle = '#0a2438'; x.fillRect(48, -9, 22, 18); x.fillStyle = '#ffb13f'; x.fillRect(66, -4, 10, 8); x.fillStyle = '#4dd0ff'; x.fillRect(52, -5, 8, 10); x.restore(); }
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.39; x.fillStyle = '#ff4d6d'; x.beginPath(); x.arc(Math.cos(a) * 62, Math.sin(a) * 62, 2.5, 0, TAU); x.fill(); }
  });
  SPR.fortezzaCuore = enemy(70, 70, '#ff4d6d', (x) => {
    const g = x.createRadialGradient(-6, -8, 2, 0, 0, 30); g.addColorStop(0, '#fff'); g.addColorStop(0.4, '#ff6b8a'); g.addColorStop(1, '#5a0018'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 28, 0, TAU); x.fill();
    x.shadowBlur = 0; x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 18, 0.3, 2.2); x.stroke();
  });
  // 🐍 Serpente stellare: testa e anello del corpo
  SPR.serpe = enemy(96, 86, '#3dff8a', (x) => {
    const g = x.createRadialGradient(-12, -14, 5, 0, 0, 42); g.addColorStop(0, '#e2ffe9'); g.addColorStop(0.5, '#1faa55'); g.addColorStop(1, '#053a1a');
    x.fillStyle = g; x.beginPath(); x.moveTo(-44, 0); x.bezierCurveTo(-36, -30, 10, -40, 38, -22); x.lineTo(30, -6); x.lineTo(40, 0); x.lineTo(30, 6); x.lineTo(38, 22); x.bezierCurveTo(10, 40, -36, 30, -44, 0); x.fill();
    x.shadowBlur = 0; x.fillStyle = '#ffe04d'; x.beginPath(); x.ellipse(-16, -14, 9, 5, 0.4, 0, TAU); x.ellipse(-16, 14, 9, 5, -0.4, 0, TAU); x.fill();
    x.fillStyle = '#111'; x.beginPath(); x.ellipse(-18, -14, 2, 4.5, 0.4, 0, TAU); x.ellipse(-18, 14, 2, 4.5, -0.4, 0, TAU); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-42, -4); x.lineTo(-50, -1); x.lineTo(-42, 0); x.closePath(); x.fill(); x.beginPath(); x.moveTo(-42, 4); x.lineTo(-50, 1); x.lineTo(-42, 0); x.closePath(); x.fill();
    x.strokeStyle = '#053a1a'; x.lineWidth = 1.5; for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(8 + i * 8, 0, 14 - i * 2, -1.1, 1.1); x.stroke(); }
  });
  SPR.serpeCorpo = enemy(44, 44, '#3dff8a', (x) => {
    const g = x.createRadialGradient(-5, -6, 2, 0, 0, 18); g.addColorStop(0, '#d0ffe0'); g.addColorStop(0.6, '#1faa55'); g.addColorStop(1, '#053a1a'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 17, 0, TAU); x.fill();
    x.shadowBlur = 0; x.fillStyle = '#ffe04d'; x.beginPath(); x.moveTo(0, -17); x.lineTo(5, -24); x.lineTo(-5, -24); x.closePath(); x.fill(); x.beginPath(); x.moveTo(0, 17); x.lineTo(5, 24); x.lineTo(-5, 24); x.closePath(); x.fill();
  });
  // 👁️ Occhio Nero: un occhio gigante con le palpebre di metallo (l'iride si disegna dal vivo e guarda la nave)
  SPR.occhio = enemy(160, 160, '#ff3d3d', (x) => {
    const m = x.createLinearGradient(0, -74, 0, 74); m.addColorStop(0, '#8a93a8'); m.addColorStop(0.5, '#2a2f3d'); m.addColorStop(1, '#0a0c12');
    x.fillStyle = m; x.beginPath(); x.arc(0, 0, 72, 0, TAU); x.fill();
    x.shadowBlur = 0; x.strokeStyle = '#ff3d3d'; x.lineWidth = 2; for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; x.beginPath(); x.moveTo(Math.cos(a) * 60, Math.sin(a) * 60); x.lineTo(Math.cos(a) * 71, Math.sin(a) * 71); x.stroke(); }
    const g = x.createRadialGradient(-12, -14, 4, 0, 0, 52); g.addColorStop(0, '#fff'); g.addColorStop(0.7, '#f3e6e6'); g.addColorStop(1, '#b08a8a'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 52, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(200,30,30,.5)'; x.lineWidth = 1.2; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2; x.beginPath(); x.moveTo(Math.cos(a) * 50, Math.sin(a) * 50); x.quadraticCurveTo(Math.cos(a + 0.2) * 38, Math.sin(a + 0.2) * 38, Math.cos(a - 0.1) * 28, Math.sin(a - 0.1) * 28); x.stroke(); }
  });
  SPR.iride = enemy(64, 64, '#ff3d3d', (x) => {
    const g = x.createRadialGradient(0, 0, 4, 0, 0, 28); g.addColorStop(0, '#ffb0b0'); g.addColorStop(0.5, '#e01a1a'); g.addColorStop(1, '#5a0000'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 27, 0, TAU); x.fill();
    x.shadowBlur = 0; x.fillStyle = '#080000'; x.beginPath(); x.ellipse(0, 0, 7, 17, 0, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.arc(-8, -10, 4, 0, TAU); x.fill();
  });
  // colpi delle armi nuove
  SPR.bomba = make(40, 40, (x) => { const g = x.createRadialGradient(16, 16, 1, 20, 20, 16); g.addColorStop(0, '#fff'); g.addColorStop(0.35, '#ffb13f'); g.addColorStop(0.7, '#d9480f'); g.addColorStop(1, 'rgba(120,20,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 40, 40); });
  SPR.saetta = make(40, 14, (x) => { x.shadowColor = '#fff27a'; x.shadowBlur = 8; x.strokeStyle = '#fffbd0'; x.lineWidth = 3; x.lineJoin = 'round'; x.beginPath(); x.moveTo(4, 7); x.lineTo(14, 3); x.lineTo(20, 10); x.lineTo(28, 4); x.lineTo(36, 7); x.stroke(); });
}

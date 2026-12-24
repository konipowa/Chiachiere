// 🚀 Astro Assalto: sparatutto spaziale a scorrimento orizzontale. Idea di Ciuchino.
// Trascina il dito per muovere l'astronave (spara da sola), raccogli i potenziamenti, batti i boss.
import { beep, noise, audio } from './retro/core.js?v=248';
import { NAVI, ABIL, BOSS, BOSS_NOMI, costruisci } from './astro-dati.js?v=248';
import { MISSIONE, CAPO, costruisciMissioni } from './astro-missioni.js?v=248';
import { musicaBattaglia } from './astro-musica.js?v=248';

const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- sprite disegnati una volta, con il bagliore ---------- */
function make(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
function glowDot(color, r = 16) {
  return make(r * 2, r * 2, (x) => { const g = x.createRadialGradient(r, r, 0, r, r, r); g.addColorStop(0, '#fff'); g.addColorStop(0.25, color); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2); });
}
const SPR = {};
function buildSprites() {
  if (SPR.ship) return;
  const S = 3; // risoluzione degli sprite
  SPR.ship = make(64 * S, 36 * S, (x) => {
    x.scale(S, S); x.translate(10, 18); x.shadowColor = '#3fd0ff'; x.shadowBlur = 10;
    // ali
    x.fillStyle = '#1b4f8a'; x.beginPath(); x.moveTo(4, -4); x.lineTo(-6, -15); x.lineTo(12, -6); x.closePath(); x.fill();
    x.beginPath(); x.moveTo(4, 4); x.lineTo(-6, 15); x.lineTo(12, 6); x.closePath(); x.fill();
    // corpo
    const g = x.createLinearGradient(0, -8, 0, 8); g.addColorStop(0, '#e8f6ff'); g.addColorStop(0.5, '#9fd8ff'); g.addColorStop(1, '#3a7ac0');
    x.fillStyle = g; x.beginPath(); x.moveTo(44, 0); x.bezierCurveTo(30, -7, 8, -8, -2, -5); x.lineTo(-2, 5); x.bezierCurveTo(8, 8, 30, 7, 44, 0); x.fill();
    x.shadowBlur = 0;
    x.fillStyle = '#0b2a4a'; x.beginPath(); x.ellipse(24, 0, 8, 3.2, 0, 0, TAU); x.fill();
    x.fillStyle = 'rgba(160,240,255,.9)'; x.beginPath(); x.ellipse(26, -1, 4, 1.3, 0, 0, TAU); x.fill();
    x.fillStyle = '#ff6b8a'; x.fillRect(6, -2, 10, 1.2); x.fillRect(6, 0.8, 10, 1.2);
  });
  SPR.flame = glowDot('#3fd0ff', 18); SPR.pBullet = make(36, 12, (x) => { x.shadowColor = '#7ff'; x.shadowBlur = 6; const g = x.createLinearGradient(0, 0, 36, 0); g.addColorStop(0, 'rgba(60,200,255,0)'); g.addColorStop(1, '#eaffff'); x.fillStyle = g; x.beginPath(); x.ellipse(20, 6, 15, 2.5, 0, 0, TAU); x.fill(); });
  SPR.eBullet = glowDot('#ff4d9a', 10); SPR.eBullet2 = glowDot('#ffb13f', 10);
  SPR.spark = glowDot('#ffd27a', 12); SPR.blue = glowDot('#4fc3ff', 12); SPR.pink = glowDot('#ff5fa2', 12); SPR.green = glowDot('#6dff9a', 12);
  SPR.missile = make(30, 12, (x) => { x.shadowColor = '#ffb13f'; x.shadowBlur = 6; x.fillStyle = '#ffe0a0'; x.beginPath(); x.ellipse(18, 6, 8, 2.5, 0, 0, TAU); x.fill(); });
  const enemy = (w, h, col, draw) => make(w * S, h * S, (x) => { x.scale(S, S); x.translate(w / 2, h / 2); x.shadowColor = col; x.shadowBlur = 8; draw(x); });
  SPR.drone = enemy(34, 30, '#ff5fa2', (x) => {
    const g = x.createRadialGradient(-2, -3, 1, 0, 0, 12); g.addColorStop(0, '#ffd0e6'); g.addColorStop(1, '#c0246a');
    x.fillStyle = g; x.beginPath(); x.moveTo(-13, 0); x.lineTo(2, -11); x.lineTo(12, -4); x.lineTo(12, 4); x.lineTo(2, 11); x.closePath(); x.fill();
    x.shadowBlur = 0; x.fillStyle = '#2a0018'; x.beginPath(); x.arc(-2, 0, 3.5, 0, TAU); x.fill(); x.fillStyle = '#ff9ccf'; x.beginPath(); x.arc(-3, -1, 1.3, 0, TAU); x.fill();
  });
  SPR.dart = enemy(38, 22, '#ffb13f', (x) => {
    const g = x.createLinearGradient(-16, 0, 16, 0); g.addColorStop(0, '#fff2c0'); g.addColorStop(1, '#d96a10');
    x.fillStyle = g; x.beginPath(); x.moveTo(-17, 0); x.lineTo(14, -9); x.lineTo(8, 0); x.lineTo(14, 9); x.closePath(); x.fill();
    x.shadowBlur = 0; x.fillStyle = '#3a1a00'; x.fillRect(-4, -1.5, 9, 3);
  });
  SPR.pod = enemy(40, 40, '#b36bff', (x) => {
    const g = x.createRadialGradient(-4, -5, 2, 0, 0, 17); g.addColorStop(0, '#ead6ff'); g.addColorStop(1, '#5a20a8');
    x.fillStyle = g; x.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, r = i % 2 ? 13 : 17; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); x.fill();
    x.shadowBlur = 0; x.fillStyle = '#16002e'; x.beginPath(); x.arc(0, 0, 7, 0, TAU); x.fill(); x.fillStyle = '#ff5fa2'; x.beginPath(); x.arc(-2, 0, 3, 0, TAU); x.fill();
  });
  SPR.snake = enemy(24, 24, '#6dff9a', (x) => {
    const g = x.createRadialGradient(-2, -3, 1, 0, 0, 10); g.addColorStop(0, '#e0ffe8'); g.addColorStop(1, '#14a04a');
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, 9, 0, TAU); x.fill(); x.shadowBlur = 0; x.fillStyle = '#003a14'; x.beginPath(); x.arc(-3, 0, 3, 0, TAU); x.fill();
  });
  SPR.cruiser = enemy(90, 56, '#ff6b4a', (x) => {
    const g = x.createLinearGradient(0, -26, 0, 26); g.addColorStop(0, '#ffc8b0'); g.addColorStop(0.5, '#c8442a'); g.addColorStop(1, '#5a1408');
    x.fillStyle = g; x.beginPath(); x.moveTo(-44, 0); x.lineTo(-20, -18); x.lineTo(30, -22); x.lineTo(42, -10); x.lineTo(42, 10); x.lineTo(30, 22); x.lineTo(-20, 18); x.closePath(); x.fill();
    x.shadowBlur = 0; x.fillStyle = '#2a0800'; x.fillRect(-10, -6, 36, 12); x.fillStyle = '#ffb13f'; for (let i = 0; i < 4; i++) x.fillRect(-6 + i * 8, -2, 4, 4);
    x.fillStyle = '#ff9070'; x.fillRect(-30, -12, 8, 3); x.fillRect(-30, 9, 8, 3);
  });
  SPR.boss = enemy(170, 150, '#ff3d7a', (x) => {
    const g = x.createRadialGradient(-10, -20, 10, 0, 0, 80); g.addColorStop(0, '#ffd0e0'); g.addColorStop(0.5, '#a0204a'); g.addColorStop(1, '#2a0010');
    x.fillStyle = g; x.beginPath(); x.moveTo(-80, 0); x.bezierCurveTo(-60, -70, 40, -75, 78, -40); x.lineTo(60, 0); x.lineTo(78, 40); x.bezierCurveTo(40, 75, -60, 70, -80, 0); x.fill();
    x.shadowBlur = 0; x.fillStyle = 'rgba(0,0,0,.45)'; x.beginPath(); x.ellipse(10, 0, 50, 34, 0, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(255,150,190,.5)'; x.lineWidth = 2; for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(-40, i * 16); x.lineTo(50, i * 13); x.stroke(); }
  });
  SPR.core = glowDot('#ff3d7a', 30);
  const pw = (col, letter) => make(44, 44, (x) => { x.shadowColor = col; x.shadowBlur = 10; x.fillStyle = col; x.beginPath(); x.arc(22, 22, 13, 0, TAU); x.fill(); x.shadowBlur = 0; x.fillStyle = 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(18, 17, 5, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.font = '900 15px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(letter, 22, 23); });
  SPR.P = pw('#ff9f1a', 'P'); SPR.S = pw('#2f9bff', 'S'); SPR.B = pw('#23c26b', 'B');
  // nebulose dello sfondo
  SPR.neb = ['#3a1a6a', '#0a3a6a', '#5a1440'].map((c) => make(400, 400, (x) => { const g = x.createRadialGradient(200, 200, 0, 200, 200, 200); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = 0.55; x.fillStyle = g; x.fillRect(0, 0, 400, 400); }));
  costruisci(SPR, make, S); costruisciMissioni(SPR, make, S); // navi, nemici, boss e oggetti delle missioni
  SPR.planet = make(220, 220, (x) => {
    const g = x.createRadialGradient(80, 70, 10, 110, 110, 100); g.addColorStop(0, '#9ad0ff'); g.addColorStop(0.6, '#3a5ab0'); g.addColorStop(1, '#0a1030');
    x.fillStyle = g; x.beginPath(); x.arc(110, 110, 100, 0, TAU); x.fill();
    x.globalAlpha = 0.25; x.strokeStyle = '#cfe8ff'; x.lineWidth = 6; for (let i = 0; i < 5; i++) { x.beginPath(); x.ellipse(110, 70 + i * 22, 95 - Math.abs(i - 2) * 12, 6, 0, 0, TAU); x.stroke(); }
  });
}

export function naveSprite(k) { buildSprites(); return SPR['nave_' + k] || SPR.nave_freccia; }

/* ---------- suoni ---------- */
const snd = {
  shot: () => beep(1400, 0.04, 'triangle', 0.012, -700),
  hit: () => beep(300, 0.04, 'square', 0.015, -120),
  boom: (big) => { noise(big ? 0.6 : 0.25, big ? 0.14 : 0.07); beep(big ? 90 : 160, big ? 0.5 : 0.2, 'sawtooth', 0.04, -60); },
  power: () => [660, 880, 1320].forEach((f, i) => beep(f, 0.09, 'triangle', 0.04, 0, i * 0.06)),
  hurt: () => { noise(0.4, 0.12); beep(200, 0.4, 'sawtooth', 0.06, -150); },
  bomb: () => { noise(0.9, 0.16); beep(60, 0.9, 'sine', 0.12, 30); },
  warn: () => [0, 0.3, 0.6].forEach((d) => beep(440, 0.2, 'square', 0.03, -200, d)),
};

export function startAstro({ best = 0, onEnd, onClose, author, ripresa = null, config = {} }) {
  buildSprites();
  // 🛠️ l'allestimento scelto nell'hangar: nave, arma e modifiche
  const NV = NAVI[config.nave] || NAVI.freccia, naveK = NAVI[config.nave] ? config.nave : 'freccia', ARMA = config.arma || 'blaster', MD = { cannoni: 0, cadenza: 0, scafo: 0, ricarica: 0, ...(config.mod || {}) };
  const AB = NV.abil ? ABIL[NV.abil] : null, abCarica = AB ? Math.round(AB.carica * (1 - 0.1 * MD.ricarica)) : 0;
  const DANNO = NV.danno * (1 + 0.1 * MD.cannoni), CAD = 1 - 0.08 * MD.cadenza;
  const MIS = config.missione ? MISSIONE[config.missione] : null; // 🎖️ modalità storia
  const root = document.createElement('div');
  root.className = 'as-root'; root.__st = () => st; // per i test automatici delle missioni
  root.innerHTML = `<canvas></canvas>
    <div class="as-hud"><button class="as-x" aria-label="Chiudi">✕</button><div class="as-score"><b>0</b><span>x1</span></div><div class="as-lives"></div><button class="as-pause" aria-label="Pausa">⏸</button><button class="as-snd">${audio.on ? '🔊' : '🔇'}</button></div>
    <div class="as-paused"><div class="as-card"><div class="as-big">⏸ PAUSA</div><button class="btn block as-resume" style="margin-top:14px">▶️ Riprendi</button></div></div>
    <button class="as-bomb" aria-label="Bomba">💥<span>2</span></button>
    ${AB ? `<button class="as-abil" aria-label="${AB.n}"><i></i><b>${AB.ico}</b><small>${AB.n}</small></button>` : ''}
    <div class="as-obj"></div><div class="as-radio"></div><div class="as-brief"></div>
    <div class="as-over"></div>`;
  document.body.append(root); document.body.style.overflow = 'hidden';
  const cv = root.querySelector('canvas'), ctx = cv.getContext('2d');
  const mus = musicaBattaglia(); // 🔥 musica grintosa in partita (Kamy)
  root.addEventListener('pointerdown', () => mus.vol(audio.on), { once: true });
  // col telefono in verticale il mondo di gioco viene ruotato: la nave sta in basso e i nemici arrivano dall'alto
  let W = 300, H = 420, scale = 1, offY = 0, dpr = 1, rot = false;
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const sw = root.clientWidth, sh = root.clientHeight;
    rot = sh > sw;
    if (rot) { H = 420; W = Math.max(420, (sh / sw) * H); scale = sw / H; offY = 0; }
    else { H = 420; W = Math.max(280, (sw / sh) * H); scale = Math.min(sw / W, sh / H); offY = (sh - H * scale) / 2; }
    cv.width = sw * dpr; cv.height = sh * dpr; cv.style.width = sw + 'px'; cv.style.height = sh + 'px';
  }
  resize(); addEventListener('resize', resize);

  /* ---------- stato ---------- */
  let st, raf = 0, last = performance.now(), alive = true, paused = false;
  const stars = [0, 1, 2].map((l) => Array.from({ length: 50 + l * 30 }, () => ({ x: Math.random() * 2000, y: Math.random() * 420, s: Math.random() })));
  function newGame(rip = null) {
    mus.pausa(false);
    st = { ab: { on: 0, cd: 0 }, beams: [], bolts: [], slowAcc: 0, bossKills: 0, laserT: 0, t: 0, score: 0, mult: 1, multT: 0, lives: NV.vite, bombs: 2, wave: 0, waveT: 0, spawnQ: [], ship: { x: 50, y: H / 2, vx: 0, vy: 0, inv: 120, shield: MD.scafo, lvl: 1, fire: 0, missile: 0 },
      shots: [], ebul: [], foes: [], parts: [], rings: [], pows: [], texts: [], shake: 0, boss: null, over: false, flash: 0, banner: null, bgX: 0, kills: 0, killsWave: 0, dead: 0 };
    if (rip) { // ↩️ partita ripresa: stessi punti e stessa difficoltà dell'ondata, si parte in pausa
      st.score = rip.score || 0; st.wave = Math.max(0, (rip.wave || 1) - 1); st.lives = rip.lives || 3; st.bombs = rip.bombs ?? 2; st.ship.lvl = rip.lvl || 3;
    }
    if (MIS) { st.giaVisto = misVista; misVista = true; st.wave = MIS.onda; MIS.setup(api); briefing(); } else nextWave();
    root.querySelector('.as-over').classList.remove('on');
    updHud();
    if (rip) { root.querySelector('.as-paused .as-big').textContent = `↩️ RIPRESA · ONDATA ${st.wave}`; setPause(true); }
  }
  // salvataggio automatico a ogni ondata: se esci per sbaglio (tasto indietro, chiamata…) la riprendi da qui
  function salva() { if (MIS) return; try { if (st && !st.over && st.wave > 1) localStorage.setItem('astro-salvata', JSON.stringify({ score: st.score, wave: st.wave, lives: st.lives, bombs: st.bombs, lvl: st.ship.lvl, t: Date.now() })); } catch {} }
  const banner = (t, sub = '', dur = 140) => (st.banner = { t, sub, life: dur, dur });

  /* ---------- ondate ---------- */
  function nextWave() {
    st.wave++; st.waveT = 0; st.killsWave = 0; salva();
    const n = st.wave;
    if (n % 5 === 0) { const bk = BOSS[(n / 5 - 1) % BOSS.length]; banner(`BOSS · ONDATA ${n}`, BOSS_NOMI[bk], 160); snd.warn(); st.spawnQ.push({ at: 150, kind: 'boss', bk }); return; }
    banner(`ONDATA ${n}`, n === 1 ? 'trascina il dito per muoverti' : '');
    const q = [], dur = 1400 + n * 60, lvl = Math.min(n, 14);
    // [tipo, dall'ondata, peso, quanti]
    const TIPI = [['droneLine', 1, 30, 3 + Math.floor(lvl / 3)], ['snake', 1, 18, 6], ['dart', 2, 16, 2 + Math.floor(lvl / 4)], ['pod', 3, 14, 1 + Math.floor(lvl / 5)], ['cruiser', 4, 8, 1],
      ['cometa', 3, 12, 2 + Math.floor(lvl / 5)], ['sciame', 4, 12, 8], ['medusa', 6, 12, 2 + Math.floor(lvl / 6)], ['mina', 7, 10, 3 + Math.floor(lvl / 5)], ['tartaruga', 8, 8, 1],
      ['cecchino', 9, 9, 1 + Math.floor(lvl / 7)], ['ameba', 11, 9, 1 + Math.floor(lvl / 7)], ['manta', 12, 9, 1 + Math.floor(lvl / 8)]].filter((x) => n >= x[1]);
    // i tipi appena sbloccati escono più spesso, così si vedono
    const pesi = TIPI.map((x) => x[2] * (n - x[1] < 2 ? 2.2 : 1)), tot = pesi.reduce((a, b) => a + b, 0);
    let t = 100;
    while (t < dur) {
      let rr = Math.random() * tot, k = 0; while (rr > pesi[k]) { rr -= pesi[k]; k++; }
      q.push({ at: t, kind: TIPI[k][0], n: TIPI[k][3] });
      t += Math.max(70, 190 - n * 9) + rnd(0, 60);
    }
    st.spawnQ = q;
  }
  const hpScale = () => 1 + (st.wave - 1) * 0.12;
  function spawn(s) {
    const x0 = W + 30;
    if (s.kind === 'droneLine') { const y = rnd(50, H - 50), amp = rnd(20, 60); for (let i = 0; i < s.n; i++) st.foes.push({ k: 'drone', x: x0 + i * 34, y, y0: y, amp, ph: i * 0.6, hp: 1 * hpScale(), r: 12, pts: 100, vx: -1.7 - st.wave * 0.05 }); }
    if (s.kind === 'snake') { const y = rnd(70, H - 70), grp = { left: s.n, id: Math.random() }; for (let i = 0; i < s.n; i++) st.foes.push({ k: 'snake', x: x0 + i * 22, y, y0: y, ph: i * 0.45, hp: 1, r: 9, pts: 80, vx: -2, grp }); }
    if (s.kind === 'dart') for (let i = 0; i < s.n; i++) st.foes.push({ k: 'dart', x: x0 + i * 40, y: rnd(40, H - 40), hp: 2 * hpScale(), r: 12, pts: 150, vx: -2.4, state: 0, t: 0 });
    if (s.kind === 'pod') for (let i = 0; i < s.n; i++) st.foes.push({ k: 'pod', x: x0 + i * 60, y: rnd(60, H - 60), hp: 5 * hpScale(), r: 16, pts: 250, vx: -0.8, t: rnd(0, 60), y0: 0 });
    if (s.kind === 'cruiser') st.foes.push({ k: 'cruiser', x: x0 + 30, y: rnd(90, H - 90), hp: 22 * hpScale(), r: 26, pts: 900, vx: -0.6, t: 0, drop: 'P' });
    if (s.kind === 'cometa') for (let i = 0; i < s.n; i++) st.foes.push({ k: 'cometa', x: x0 + i * 50, y: rnd(40, H - 40), hp: 2 * hpScale(), r: 11, pts: 180, vx: -2, vy: 0, t: -i * 20 });
    if (s.kind === 'sciame') { const y = rnd(90, H - 90), grp = { left: s.n, id: Math.random() }, c = { x: x0 + 40, y }; for (let i = 0; i < s.n; i++) st.foes.push({ k: 'sciame', x: c.x, y, c, ph: (i / s.n) * TAU, hp: 0.6, r: 7, pts: 40, grp, capo: i === 0 }); }
    if (s.kind === 'medusa') for (let i = 0; i < s.n; i++) st.foes.push({ k: 'medusa', x: x0 + i * 70, y: rnd(70, H - 70), y0: 0, hp: 4 * hpScale(), r: 15, pts: 220, vx: -0.7, t: rnd(0, 80) });
    if (s.kind === 'mina') for (let i = 0; i < s.n; i++) st.foes.push({ k: 'mina', x: x0 + i * 60 + rnd(0, 30), y: rnd(40, H - 40), hp: 3 * hpScale(), r: 12, pts: 120, vx: -1, t: rnd(0, 60) });
    if (s.kind === 'tartaruga') st.foes.push({ k: 'tartaruga', x: x0 + 20, y: rnd(80, H - 80), hp: 16 * hpScale(), r: 20, pts: 600, vx: -0.5, t: 0, drop: Math.random() < 0.5 ? 'S' : null });
    if (s.kind === 'cecchino') for (let i = 0; i < s.n; i++) st.foes.push({ k: 'cecchino', x: x0 + i * 40, y: rnd(50, H - 50), hp: 4 * hpScale(), r: 14, pts: 300, t: -i * 50, ang: Math.PI });
    if (s.kind === 'ameba') for (let i = 0; i < s.n; i++) st.foes.push({ k: 'ameba', x: x0 + i * 70, y: rnd(80, H - 80), y0: 0, hp: 6 * hpScale(), r: 16, pts: 260, vx: -1, t: rnd(0, 60) });
    if (s.kind === 'manta') for (let i = 0; i < s.n; i++) { const y = H / 2; st.foes.push({ k: 'manta', x: x0 + i * 120, y, y0: y, hp: 8 * hpScale(), r: 18, pts: 350, vx: -1.9, t: i * 40 }); }
    if (s.kind === 'boss') { const lvl = st.wave / 5, bk = s.bk || 'madre', hp = 260 * (1 + (lvl - 1) * 0.6) * (bk === 'madre' ? 1 : 1.15);
      st.boss = { k: 'boss', bk, x: W + 120, y: H / 2, hp, max: hp, r: bk === 'serpe' ? 36 : 60, pts: 5000 * lvl, t: 0, phase: 0, lvl, enter: true, scia: [], raggio: null }; st.foes.push(st.boss); }
  }

  /* ---------- effetti ---------- */
  function burst(x, y, n, spr = SPR.spark, sp = 3, life = 40) { for (let i = 0; i < n && st.parts.length < 500; i++) { const a = rnd(0, TAU), v = rnd(0.3, sp); st.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rnd(life * 0.5, life), max: life, spr, s: rnd(0.4, 1) }); } }
  function explode(x, y, big = false) {
    burst(x, y, big ? 60 : 18, SPR.spark, big ? 6 : 3.5, big ? 60 : 36); burst(x, y, big ? 30 : 8, SPR.pink, big ? 4 : 2.5, 40);
    st.rings.push({ x, y, r: 4, max: big ? 120 : 40, life: 1 }); st.shake = Math.max(st.shake, big ? 14 : 4); snd.boom(big);
  }
  const popText = (x, y, t, c = '#ffd27a') => st.texts.push({ x, y, t, c, life: 50 });

  /* ---------- sparo del giocatore ---------- */
  function fire() {
    const s = st.ship, L = s.lvl, x = s.x + 34, y = s.y;
    if (ARMA === 'esplosivo') { // 💣 colpi lenti che esplodono
      const b = (dy, ang = 0) => st.shots.push({ x, y: y + dy, vx: Math.cos(ang) * 7, vy: Math.sin(ang) * 7, dmg: 2 * DANNO, aoe: 34 + L * 3, k: 'bomba' });
      if (L <= 2) b(0); else if (L <= 4) { b(-6, -0.07); b(6, 0.07); } else { b(0); b(-8, -0.14); b(8, 0.14); }
      beep(220, 0.08, 'square', 0.02, -90); return;
    }
    if (ARMA === 'fulmine') { // ⚡ scarica a catena
      st.shots.push({ x, y, vx: 13, vy: 0, dmg: 1.3 * DANNO, catena: 1 + Math.floor(L / 2), k: 'saetta' });
      if (L >= 4) st.shots.push({ x, y: y + (st.t % 2 ? -8 : 8), vx: 13, vy: 0, dmg: 1.3 * DANNO, catena: 1 + Math.floor(L / 2), k: 'saetta' });
      beep(1900, 0.05, 'sawtooth', 0.012, -1200); return;
    }
    const shot = (dy, ang = 0) => st.shots.push({ x, y: y + dy, vx: Math.cos(ang) * 11, vy: Math.sin(ang) * 11, dmg: DANNO });
    if (L === 1) shot(0);
    else if (L === 2) { shot(-5); shot(5); }
    else if (L === 3) { shot(0); shot(-4, -0.12); shot(4, 0.12); }
    else if (L === 4) { shot(-5); shot(5); shot(-6, -0.16); shot(6, 0.16); }
    else { shot(0); shot(-6); shot(6); shot(-7, -0.2); shot(7, 0.2); }
    snd.shot();
  }
  // 📡 laser: aggancia i nemici più vicini davanti alla nave e li tiene sotto tiro
  function laser() {
    const s = st.ship, L = s.lvl, quanti = L >= 5 ? 3 : L >= 3 ? 2 : 1, dps = 0.1 * (1 + 0.25 * (L - 1)) * DANNO / CAD;
    const vivi = st.foes.filter((f) => !f.dead && f.x > s.x + 20 && f.x < W + 10 && !(f.k === 'boss' && f.enter)).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y)).slice(0, quanti);
    st.beams = vivi.map((f) => ({ x: f.x, y: f.y }));
    for (const f of vivi) { hitFoe(f, dps, f.x, f.y); if (st.t % 4 === 0) burst(f.x + rnd(-6, 6), f.y + rnd(-6, 6), 1, SPR.pink, 1.5, 12); }
    if (!vivi.length) st.beams = [{ x: W + 20, y: s.y, vuoto: true }];
    if (st.t % 9 === 0) beep(vivi.length ? 980 : 700, 0.07, 'sawtooth', 0.006);
  }
  // ⚡ la scarica salta sui nemici vicini
  function catena(da, n, dmg) {
    let cur = da; const fatti = new Set([da]);
    for (let i = 0; i < n; i++) {
      let nx = null, bd = 120; for (const f of st.foes) { if (f.dead || fatti.has(f)) continue; const d = Math.hypot(f.x - cur.x, f.y - cur.y); if (d < bd) { bd = d; nx = f; } }
      if (!nx) break; st.bolts.push({ x1: cur.x, y1: cur.y, x2: nx.x, y2: nx.y, life: 8 }); fatti.add(nx); hitFoe(nx, dmg, nx.x, nx.y); cur = nx;
    }
  }
  // ✨ abilità della nave
  function usaAbil() {
    if (!AB || !st || st.over || paused || st.ab.on > 0 || st.ab.cd > 0) return;
    st.ab.on = AB.dura; st.ab.cd = abCarica; st.flash = 0.3; snd.power(); popText(st.ship.x + 20, st.ship.y - 24, AB.n.toUpperCase() + '!', NV.col);
    st.rings.push({ x: st.ship.x + 18, y: st.ship.y, r: 6, max: 90, life: 1 });
  }
  const abOn = (k) => NV.abil === k && st.ab.on > 0;
  function hitFoe(f, dmg, x, y) {
    if (f.dead) return;
    f.hp -= dmg; f.flash = 4;
    if (f.hp > 0) { if (dmg >= 0.5 && Math.random() < 0.3) burst(x, y, 2, SPR.blue, 1.5, 14); return; }
    f.dead = true;
    st.mult = Math.min(8, st.mult + (st.multT > 0 ? 1 : 0)); st.multT = 90;
    const pts = Math.round(f.pts * st.mult); st.score += pts; st.kills++; st.killsWave++;
    popText(f.x, f.y - 10, `${pts}`);
    explode(f.x, f.y, f.k === 'cruiser' || f.k === 'boss' || f.k === 'tartaruga');
    if (f.k === 'mina') for (let i = 0; i < 8; i++) enemyShot(f.x, f.y, (i / 8) * TAU + 0.2, 2.2, true);
    MIS?.abbattuto?.(f, api); // le missioni contano chi abbattono (e il ghiaccio si spacca)
    if (f.k === 'ameba') for (const d of [-1, 1]) st.foes.push({ k: 'amebina', x: f.x, y: f.y, hp: 2 * hpScale(), r: 9, pts: 90, vx: -1.6, vy: d * 1.4, t: 0 });
    if (f.k === 'boss') {
      st.boss = null; st.flash = 1; st.bossKills++; banner((f.nome && `${f.nome} SCONFITTO!`) || { madre: 'NAVE MADRE DISTRUTTA!', kraken: 'KRAKEN SCONFITTO!', fortezza: 'FORTEZZA DISTRUTTA!', serpe: 'SERPENTE ABBATTUTO!', occhio: 'OCCHIO NERO ACCECATO!' }[f.bk] || 'BOSS SCONFITTO!', `+${pts}`, 160);
      for (let i = 0; i < 6; i++) setTimeout(() => alive && explode(f.x + rnd(-60, 60), f.y + rnd(-50, 50), true), i * 150);
      st.pows.push({ k: 'P', x: f.x, y: f.y - 30, t: 0 }, { k: 'S', x: f.x, y: f.y + 30, t: 0 }, { k: 'B', x: f.x + 30, y: f.y, t: 0 });
      st.ebul = [];
      if (!MIS) setTimeout(() => alive && st && !st.over && nextWave(), 2500);
    }
    if (f.grp && --f.grp.left === 0) { st.pows.push({ k: Math.random() < 0.8 ? 'P' : 'S', x: f.x, y: f.y, t: 0 }); popText(f.x, f.y - 24, 'SQUADRIGLIA!', '#6dff9a'); }
    else if (f.drop) st.pows.push({ k: f.drop, x: f.x, y: f.y, t: 0 });
    else if (Math.random() < 0.03) { const r = Math.random(); st.pows.push({ k: r < 0.5 ? 'P' : r < 0.85 ? 'B' : 'S', x: f.x, y: f.y, t: 0 }); }
  }
  function enemyShot(x, y, ang, sp = 2.6, alt = false) { st.ebul.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, alt }); }
  const aim = (x, y) => { const b = st.bers || st.ship; return Math.atan2(b.y - y, b.x - x); };

  function hurtShip() {
    const s = st.ship;
    if (s.inv > 0 || st.over || abOn('ghost')) return;
    if (s.shield) { s.shield--; s.inv = 60; snd.hit(); burst(s.x + 16, s.y, 20, SPR.blue, 4, 30); st.shake = 6; return; }
    st.lives--; s.lvl = Math.max(1, s.lvl - 1); s.inv = 150; st.mult = 1; snd.hurt(); explode(s.x + 16, s.y, true); st.flash = 0.6;
    if (st.lives <= 0) { st.over = true; st.dead = 0; }
    updHud();
  }
  function useBomb() {
    if (!st || st.over || st.bombs <= 0) return;
    st.bombs--; snd.bomb(); st.flash = 1; st.shake = 18; st.ebul = [];
    st.rings.push({ x: st.ship.x, y: st.ship.y, r: 10, max: W * 1.3, life: 1, bomb: true });
    for (const f of st.foes) hitFoe(f, f.k === 'boss' ? 25 : 40, f.x, f.y);
    updHud();
  }

  /* ---------- aggiornamento ---------- */
  function update() {
    if (st.briefing) { st.bgX += 0.6; return; }
    st.t++;
    const s = st.ship;
    st.bgX += 0.6;
    if (st.banner && --st.banner.life <= 0) st.banner = null;
    if (st.multT > 0 && --st.multT === 0) st.mult = 1;
    if (st.flash > 0) st.flash = Math.max(0, st.flash - 0.05);
    st.shake *= 0.86;
    // movimento: segue il dito
    if (!st.over) {
      if (keys.size) { const sp = 4.2 * NV.vel; s.x += (keys.has('r') - keys.has('l')) * sp; s.y += (keys.has('d') - keys.has('u')) * sp; }
      s.x = clamp(s.x, 6, W - 60); s.y = clamp(s.y, 18, H - 18);
      if (s.inv > 0) s.inv--;
      if (ARMA === 'laser') laser();
      else if (++s.fire >= (ARMA === 'esplosivo' ? 17 : ARMA === 'fulmine' ? 12 : 8) * CAD) { s.fire = 0; fire(); }
      if (st.ab.on > 0) { st.ab.on--; if (st.ab.on === 0) popText(s.x + 20, s.y - 24, 'finita', '#aaa'); } else if (st.ab.cd > 0 && --st.ab.cd === 0) { snd.power(); popText(s.x + 20, s.y - 24, `${AB.n} pronta!`, NV.col); }
      // 🔷 rifrazione: i proiettili vicini rimbalzano e diventano tuoi
      if (abOn('rifrazione')) for (const b of st.ebul) if (Math.hypot(b.x - (s.x + 18), b.y - s.y) < 58) { b.hit = true; const a = Math.atan2(b.y - s.y, b.x - (s.x + 18)); st.shots.push({ x: b.x, y: b.y, vx: Math.max(3, Math.cos(a) * 9), vy: Math.sin(a) * 9, dmg: 2 * DANNO, k: 'riflesso' }); burst(b.x, b.y, 3, SPR.blue, 2, 14); if (st.t % 3 === 0) beep(1600 + rnd(0, 600), 0.03, 'triangle', 0.01); }
      if (ARMA === 'blaster' && s.lvl >= 5 && ++s.missile >= 40) { s.missile = 0; for (const dy of [-10, 10]) st.shots.push({ x: s.x + 20, y: s.y + dy, vx: 3, vy: dy * 0.2, dmg: 3, homing: true }); }
      // scia del motore
      if (st.t % 2 === 0) st.parts.push({ x: s.x - 2, y: s.y + rnd(-2, 2), vx: rnd(-3, -1.5), vy: rnd(-0.3, 0.3), life: 18, max: 18, spr: SPR.flame, s: 0.6 });
    } else if (++st.dead === 110) gameOver();
    // ⏳ crono: nemici, proiettili e ondate vanno al 30% della velocità
    let lento = false; if (abOn('crono')) { st.slowAcc += 0.3; if (st.slowAcc < 1) lento = true; else st.slowAcc -= 1; }
    for (const z of st.bolts) z.life--; st.bolts = st.bolts.filter((z) => z.life > 0);
    if (ARMA !== 'laser' || st.over) st.beams = [];
    // ondate
    if (!lento) st.waveT++;
    while (st.spawnQ.length && st.spawnQ[0].at <= st.waveT) spawn(st.spawnQ.shift());
    if (MIS) { if (st.fine) { st.spawnQ = []; st.ship.inv = Math.max(st.ship.inv, 30); if (++st.fine.t === 150) finale(); } else if (!st.over) MIS.update(api); }
    else if (!st.spawnQ.length && !st.boss && !st.foes.length && st.wave % 5 !== 0 && !st.over) { st.score += 500 * st.wave; popText(W / 2, H / 2 + 40, `BONUS ONDATA +${500 * st.wave}`, '#6dff9a'); nextWave(); }
    // colpi
    for (const b of st.shots) {
      if (b.homing) { let tgt = null, bd = 1e9; for (const f of st.foes) { const d = Math.hypot(f.x - b.x, f.y - b.y); if (d < bd && f.x > b.x) { bd = d; tgt = f; } } if (tgt) { const a = Math.atan2(tgt.y - b.y, tgt.x - b.x); b.vx += Math.cos(a) * 0.6; b.vy += Math.sin(a) * 0.6; const v = Math.hypot(b.vx, b.vy); b.vx *= 7 / v; b.vy *= 7 / v; } if (st.t % 2) st.parts.push({ x: b.x, y: b.y, vx: 0, vy: 0, life: 12, max: 12, spr: SPR.spark, s: 0.4 }); }
      b.x += b.vx; b.y += b.vy;
      for (const f of st.foes) {
        if (f.dead || (f.k === 'boss' && f.enter)) continue;
        const rr = f.k === 'boss' ? 55 : f.r + 4;
        if (Math.abs(b.x - f.x) < rr && Math.abs(b.y - f.y) < (f.k === 'boss' ? 45 : rr)) {
          b.hit = true; hitFoe(f, b.dmg, b.x, b.y); if (!f.dead) snd.hit();
          if (b.aoe) { st.rings.push({ x: b.x, y: b.y, r: 4, max: b.aoe, life: 1 }); burst(b.x, b.y, 10, SPR.spark, 3, 26); noise(0.12, 0.04); for (const o of st.foes) if (o !== f && !o.dead && Math.hypot(o.x - b.x, o.y - b.y) < b.aoe + o.r) hitFoe(o, b.dmg * 0.75, o.x, o.y); }
          if (b.catena) catena(f, b.catena, b.dmg * 0.6);
          break;
        }
      }
    }
    st.shots = st.shots.filter((b) => !b.hit && b.x < W + 30 && b.y > -20 && b.y < H + 20);
    // nemici
    for (const f of st.foes) {
      if (f.flash) f.flash--;
      if (lento) { if (!f.dead && !st.over && !abOn('ghost') && Math.abs(f.x - (s.x + 18)) < f.r + 12 && Math.abs(f.y - s.y) < f.r + 8 && !(f.k === 'boss' && f.enter)) hurtShip(); continue; }
      f.t = (f.t || 0) + 1;
      if (f.k === 'cometa' && f.t > 0) { if (f.t < 40) f.x += (W * 0.86 - f.x) * 0.06; else { const a = aim(f.x, f.y), v = Math.min(5.2, 1.5 + (f.t - 40) * 0.05); f.vx += (Math.cos(a) * v - f.vx) * 0.045; f.vy += (Math.sin(a) * v - f.vy) * 0.045; f.x += f.vx; f.y += f.vy; if (f.t % 2 === 0) st.parts.push({ x: f.x + 8, y: f.y, vx: 0.6, vy: 0, life: 14, max: 14, spr: SPR.spark, s: 0.7 }); if (f.t > 420) f.dead = true; } }
      if (f.k === 'sciame') { if (f.capo) { f.c.x -= 1.4; f.c.y += Math.sin(f.t * 0.03) * 0.9; } f.x = f.c.x + Math.cos(f.ph + f.t * 0.07) * 30; f.y = f.c.y + Math.sin(f.ph + f.t * 0.07) * 30; if (!f.capo && f.t % 3 === 0 && !st.foes.some((o) => o.capo && o.c === f.c && !o.dead)) f.capo = true; }
      if (f.k === 'medusa') { f.x += f.vx * (0.6 + 0.6 * Math.abs(Math.sin(f.t * 0.05))); f.y += Math.sin(f.t * 0.025) * 0.7; if (f.t % 130 === 65 && f.x < W - 10) for (let i = 0; i < 6; i++) enemyShot(f.x, f.y, (i / 6) * TAU + f.t, 1.6, true); }
      if (f.k === 'mina') { f.x += f.vx; f.y += Math.sin(f.t * 0.04) * 0.4; }
      if (f.k === 'tartaruga') { f.x += f.x > W * 0.75 ? f.vx : -0.2; f.y += Math.sin(f.t * 0.012) * 0.5; const m = f.t % 170; if ((m === 100 || m === 110 || m === 120) && f.x < W) enemyShot(f.x - 22, f.y, aim(f.x, f.y), 3); }
      if (f.k === 'cecchino' && f.t > 0) { f.x += (W - 36 - f.x) * 0.05; const m = f.t % 170; if (m < 70) f.ang = aim(f.x, f.y); f.mira = m >= 70 && m < 120; if (m === 120) { enemyShot(f.x - 10, f.y, f.ang, 7.5); beep(1500, 0.1, 'square', 0.02, -900); } if (f.t > 1100) f.x += 3; }
      if (f.k === 'ameba') { f.x += f.vx; f.y += Math.sin(f.t * 0.03) * 1.1; }
      if (f.k === 'amebina') { f.x += f.vx; f.y += f.vy; if (f.y < 20 || f.y > H - 20) f.vy *= -1; }
      if (f.k === 'manta') { f.x += f.vx; f.y = f.y0 + Math.sin(f.t * 0.035) * (H / 2 - 50); if (f.t % 70 === 35 && f.x < W - 10) for (let i = -1; i <= 1; i++) enemyShot(f.x - 20, f.y, Math.PI + i * 0.3, 2.6); }
      if (f.k === 'drone') { f.x += f.vx; f.y = f.y0 + Math.sin(f.t * 0.05 + f.ph) * f.amp; if (st.wave >= 3 && f.t % 140 === 70 && f.x < W - 20) enemyShot(f.x, f.y, aim(f.x, f.y), 2.2); }
      if (f.k === 'snake') { f.x += f.vx; f.y = f.y0 + Math.sin(f.t * 0.07 + f.ph) * 70; }
      if (f.k === 'dart') {
        if (f.state === 0) { f.x += (W * 0.72 - f.x) * 0.05; if (f.t > 50) { f.state = 1; f.ang = aim(f.x, f.y); } }
        else if (f.state === 1) { if (f.t > 75) f.state = 2; }
        else { f.x += Math.cos(f.ang) * 6; f.y += Math.sin(f.ang) * 6; if (f.t % 3 === 0) st.parts.push({ x: f.x + 10, y: f.y, vx: 1, vy: 0, life: 12, max: 12, spr: SPR.spark, s: 0.5 }); }
      }
      if (f.k === 'pod') { f.x = Math.max(f.x + f.vx, W * 0.6 + Math.sin(f.t * 0.01) * 40); f.y += Math.sin(f.t * 0.03) * 0.8; if (f.t % Math.max(50, 110 - st.wave * 5) === 0) { const a = aim(f.x, f.y); enemyShot(f.x, f.y, a, 2.6); if (st.wave > 6) { enemyShot(f.x, f.y, a - 0.25, 2.6); enemyShot(f.x, f.y, a + 0.25, 2.6); } } if (f.t > 900) f.vx = -2, f.x += -2; }
      if (f.k === 'cruiser') { f.x += f.x > W * 0.7 ? f.vx : -0.15; f.y += Math.sin(f.t * 0.015) * 0.6; if (f.t % 90 === 45) for (let i = -2; i <= 2; i++) enemyShot(f.x - 30, f.y, Math.PI + i * 0.22, 2.3, true); if (f.t % 120 === 0) enemyShot(f.x, f.y, aim(f.x, f.y), 3.2); }
      if (f.k === 'boss') bossAI(f);
      // contatto con l'astronave
      if (!f.dead && !st.over && !abOn('ghost') && Math.abs(f.x - (s.x + 18)) < f.r + 12 && Math.abs(f.y - s.y) < f.r + 8 && !(f.k === 'boss' && f.enter)) { hurtShip(); if (f.k !== 'boss' && f.k !== 'cruiser' && f.k !== 'tartaruga') hitFoe(f, 99, f.x, f.y); }
    }
    st.foes = st.foes.filter((f) => !f.dead && f.x > -60 && f.y > -80 && f.y < H + 80);
    // proiettili nemici
    for (const b of st.ebul) {
      if (!lento) { b.x += b.vx; b.y += b.vy; }
      if (!st.over && Math.abs(b.x - (s.x + 18)) < 10 && Math.abs(b.y - s.y) < 6) { b.hit = true; hurtShip(); }
    }
    st.ebul = st.ebul.filter((b) => !b.hit && b.x > -20 && b.x < W + 40 && b.y > -20 && b.y < H + 20);
    // potenziamenti
    for (const p of st.pows) {
      p.t++; p.x -= 0.9; p.y += Math.sin(p.t * 0.06) * 0.6;
      if (!st.over && Math.hypot(p.x - (s.x + 18), p.y - s.y) < 26) {
        p.got = true; snd.power();
        if (p.k === 'P') { if (s.lvl < 5) { s.lvl++; popText(p.x, p.y - 14, s.lvl === 5 ? 'ARMI AL MASSIMO + MISSILI!' : `ARMA LIVELLO ${s.lvl}`, '#ffb13f'); } else { st.score += 1000; popText(p.x, p.y - 14, '+1000', '#ffb13f'); } }
        if (p.k === 'S') { s.shield = Math.min(3, s.shield + 1); popText(p.x, p.y - 14, s.shield > 1 ? `SCUDO x${s.shield}!` : 'SCUDO!', '#4fc3ff'); }
        if (p.k === 'B') { st.bombs = Math.min(5, st.bombs + 1); popText(p.x, p.y - 14, '+1 BOMBA', '#6dff9a'); }
        burst(p.x, p.y, 16, p.k === 'S' ? SPR.blue : p.k === 'B' ? SPR.green : SPR.spark, 3, 30);
        updHud();
      }
    }
    st.pows = st.pows.filter((p) => !p.got && p.x > -30);
    // particelle, anelli, scritte
    for (const p of st.parts) { p.x += p.vx; p.y += p.vy; p.vx *= 0.96; p.vy *= 0.96; p.life--; }
    st.parts = st.parts.filter((p) => p.life > 0);
    for (const r of st.rings) { r.r += (r.max - r.r) * (r.bomb ? 0.06 : 0.15); r.life -= r.bomb ? 0.018 : 0.05; }
    st.rings = st.rings.filter((r) => r.life > 0);
    for (const t of st.texts) { t.y -= 0.6; t.life--; }
    st.texts = st.texts.filter((t) => t.life > 0);
    if (st.t % 6 === 0) updHud();
  }
  function bossAI(b) {
    const X0 = W - 110, lvl = b.lvl, hpR = b.hp / b.max;
    if (b.enter) { b.x += (X0 - b.x) * 0.02; if (b.x < X0 + 5) b.enter = false; return; }
    const ring = (n, sp, x = b.x - 30, y = b.y, alt = true) => { for (let i = 0; i < n; i++) enemyShot(x, y, (i / n) * TAU + b.t, sp, alt); };
    if (b.t % 30 === 0 && hpR < 0.5) burst(b.x + rnd(-50, 40), b.y + rnd(-40, 40), 4, SPR.spark, 2, 20);
    if (b.bk === 'kraken') { // 🐙 due bracci di colpi che spazzano, nuvole d'inchiostro, meduse
      b.y = H / 2 + Math.sin(b.t * 0.014) * (H / 2 - 100); b.x = X0 + Math.sin(b.t * 0.023) * 24;
      if (b.t % 6 === 0) { const a = Math.PI + Math.sin(b.t * 0.02) * 0.9; enemyShot(b.x - 50, b.y - 30, a - 0.25, 2.3 + lvl * 0.15); enemyShot(b.x - 50, b.y + 30, a + 0.25, 2.3 + lvl * 0.15); }
      if (b.t % 190 === 95) ring(18 + lvl * 2, 1.9);
      if (hpR < 0.5 && b.t % 260 === 130) for (let i = 0; i < 2; i++) st.foes.push({ k: 'medusa', x: b.x - 40, y: b.y + (i ? 60 : -60), hp: 3, r: 15, pts: 100, vx: -0.9, t: 0 });
    } else if (b.bk === 'fortezza') { // 🏰 quattro torrette che girano, ventagli mirati, mine
      b.y = H / 2 + Math.sin(b.t * 0.008) * 50; b.x = X0 - 10;
      b.rot = (b.rot || 0) + 0.012 + (hpR < 0.4 ? 0.01 : 0);
      if (b.t % Math.max(7, 12 - lvl) === 0) for (let i = 0; i < 4; i++) { const a = b.rot + (i / 4) * TAU; enemyShot(b.x + Math.cos(a) * 60, b.y + Math.sin(a) * 60, a, 2.1 + lvl * 0.15, true); }
      if (b.t % 140 === 70) { const base = aim(b.x, b.y); for (let i = -2; i <= 2; i++) enemyShot(b.x, b.y, base + i * 0.16, 3); }
      if (b.t % 300 === 150) for (let i = 0; i < 3; i++) st.foes.push({ k: 'mina', x: b.x - 60, y: b.y + (i - 1) * 70, hp: 3, r: 12, pts: 60, vx: -1.3, t: 0 });
    } else if (b.bk === 'serpe') { // 🐍 attraversa lo schermo con il corpo dietro (che fa male)
      b.x = W * 0.62 + Math.cos(b.t * 0.017) * (W * 0.26); b.y = H / 2 + Math.sin(b.t * 0.031) * (H / 2 - 60);
      b.scia.unshift({ x: b.x, y: b.y }); if (b.scia.length > 130) b.scia.pop();
      if (b.t % Math.max(45, 80 - lvl * 8) === 0) { const a = aim(b.x, b.y); for (let i = -1; i <= 1; i++) enemyShot(b.x, b.y, a + i * 0.2, 3 + lvl * 0.2); }
      if (b.t % 50 === 25 && b.scia[120]) enemyShot(b.scia[120].x, b.scia[120].y, aim(b.scia[120].x, b.scia[120].y), 2, true);
      if (hpR < 0.4 && b.t % 200 === 100) ring(14, 2, b.x, b.y);
      if (!st.over && !abOn('ghost')) for (let i = 12; i < b.scia.length; i += 12) if (Math.hypot(b.scia[i].x - (st.ship.x + 18), b.scia[i].y - st.ship.y) < 22) hurtShip();
    } else if (b.bk === 'occhio') { // 👁️ ti guarda, avvisa con una riga rossa e poi spara il raggio
      b.y += (clamp(st.ship.y, 90, H - 90) - b.y) * 0.008; b.x = X0 + Math.sin(b.t * 0.02) * 14;
      const ciclo = Math.max(150, 230 - lvl * 20), m = b.t % ciclo;
      if (m === 20) { b.raggio = { y: st.ship.y, t: 0 }; snd.warn(); }
      if (b.raggio) { b.raggio.t++; if (b.raggio.t === 60) { noise(0.5, 0.12); st.shake = 10; } if (b.raggio.t >= 60 && b.raggio.t < 100 && !st.over && !abOn('ghost') && Math.abs(st.ship.y - b.raggio.y) < 13 && st.ship.x < b.x) hurtShip(); if (b.raggio.t >= 100) b.raggio = null; }
      if (b.t % 60 === 30) { const a = aim(b.x - 50, b.y); enemyShot(b.x - 50, b.y, a, 2.8); if (lvl > 1) { enemyShot(b.x - 50, b.y, a - 0.3, 2.8); enemyShot(b.x - 50, b.y, a + 0.3, 2.8); } }
      if (hpR < 0.5 && b.t % 7 === 0) enemyShot(b.x - 40, b.y, b.t * 0.11, 2.1, true);
    } else { // la Nave Madre di sempre
      b.y = H / 2 + Math.sin(b.t * 0.012) * (H / 2 - 90); b.x = X0 + Math.sin(b.t * 0.02) * 20;
      if (b.t % Math.max(40, 80 - lvl * 8) === 0) { const base = aim(b.x - 60, b.y); for (let i = -3; i <= 3; i++) enemyShot(b.x - 60, b.y, base + i * 0.13, 2.4 + lvl * 0.2); }
      if (hpR < 0.6 && b.t % 150 === 75) ring(16 + lvl * 2, 2);
      if (hpR < 0.3 && b.t % 6 === 0) enemyShot(b.x - 40, b.y, Math.PI + Math.sin(b.t * 0.05) * 1.2, 2.6, true);
      if (b.t % 240 === 120) for (let i = 0; i < 3; i++) st.foes.push({ k: 'drone', x: b.x - 40, y: b.y + (i - 1) * 40, y0: b.y + (i - 1) * 40, amp: 30, ph: i, hp: 1, r: 12, pts: 50, vx: -2.2 });
    }
  }

  /* ---------- disegno ---------- */
  const upText = (t, x, y) => { if (!rot) return ctx.fillText(t, x, y); ctx.save(); ctx.translate(x, y); ctx.rotate(Math.PI / 2); ctx.fillText(t, 0, 0); ctx.restore(); };
  function draw() {
    const sw = cv.width, sh = cv.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const bg = ctx.createLinearGradient(0, 0, 0, sh); bg.addColorStop(0, '#05030f'); bg.addColorStop(1, '#0c0626');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, sw, sh);
    const sx = (Math.random() - 0.5) * st.shake, sy = (Math.random() - 0.5) * st.shake;
    if (rot) ctx.setTransform(0, -scale * dpr, scale * dpr, 0, sx * dpr, (W * scale + sy) * dpr);
    else ctx.setTransform(scale * dpr, 0, 0, scale * dpr, ((root.clientWidth - W * scale) / 2 + sx) * dpr, (offY + sy) * dpr);
    ctx.save(); ctx.beginPath(); ctx.rect(-40, -200, W + 80, H + 400); ctx.clip();
    // nebulose e pianeta
    ctx.globalAlpha = 1;
    SPR.neb.forEach((n, i) => { const x = ((i * 700 - st.bgX * (0.15 + i * 0.05)) % 2100 + 2100) % 2100 - 400; ctx.drawImage(n, x, -60 + i * 120, 500, 500); });
    const px = ((900 - st.bgX * 0.25) % 2400 + 2400) % 2400 - 300; ctx.drawImage(SPR.planet, px, H * 0.55, 160, 160);
    // stelle
    stars.forEach((layer, l) => { ctx.fillStyle = ['#556', '#99a', '#fff'][l]; const sp = [0.4, 1, 2.2][l]; for (const s of layer) { const x = ((s.x - st.bgX * sp) % (W + 20) + W + 20) % (W + 20) - 10; ctx.fillRect(x, s.y, l === 2 ? 2.2 + s.s * 2 : 1 + l * 0.5, l === 2 ? 1 : 1 + l * 0.5); } });
    ctx.globalCompositeOperation = 'lighter';
    for (const r of st.rings) { ctx.strokeStyle = r.bomb ? `rgba(120,255,180,${r.life})` : `rgba(255,200,120,${r.life})`; ctx.lineWidth = r.bomb ? 8 * r.life + 2 : 3 * r.life + 1; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, TAU); ctx.stroke(); }
    for (const p of st.parts) { const k = p.life / p.max, sz = 18 * p.s * (0.4 + k * 0.6); ctx.globalAlpha = k; ctx.drawImage(p.spr, p.x - sz / 2, p.y - sz / 2, sz, sz); }
    ctx.globalAlpha = 1;
    for (const z of st.bolts) { ctx.strokeStyle = `rgba(255,250,170,${z.life / 8})`; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(z.x1, z.y1); for (let i = 1; i < 5; i++) ctx.lineTo(z.x1 + (z.x2 - z.x1) * (i / 5) + rnd(-7, 7), z.y1 + (z.y2 - z.y1) * (i / 5) + rnd(-7, 7)); ctx.lineTo(z.x2, z.y2); ctx.stroke(); }
    for (const b of st.beams) { const s0 = st.ship, w = b.vuoto ? 1.2 : 3 + Math.sin(st.t * 0.6) * 1; ctx.strokeStyle = b.vuoto ? 'rgba(255,90,160,.35)' : 'rgba(255,90,160,.9)'; ctx.lineWidth = w + 3; ctx.beginPath(); ctx.moveTo(s0.x + 40, s0.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = w * 0.45; ctx.stroke(); if (!b.vuoto) ctx.drawImage(SPR.pink, b.x - 14, b.y - 14, 28, 28); }
    for (const b of st.shots) { if (b.k === 'bomba') ctx.drawImage(SPR.bomba, b.x - 13, b.y - 13, 26, 26); else if (b.k === 'saetta') ctx.drawImage(SPR.saetta, b.x - 24, b.y - 7); else if (b.k === 'riflesso') ctx.drawImage(SPR.blue, b.x - 9, b.y - 9, 18, 18); else if (b.homing) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx)); ctx.drawImage(SPR.missile, -18, -6); ctx.restore(); } else { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx)); ctx.drawImage(SPR.pBullet, -24, -6); ctx.restore(); } }
    ctx.globalCompositeOperation = 'source-over';
    // potenziamenti
    for (const p of st.pows) { const sc = 1 + Math.sin(p.t * 0.15) * 0.08; ctx.drawImage(SPR[p.k], p.x - 22 * sc, p.y - 22 * sc, 44 * sc, 44 * sc); }
    // nemici
    MIS?.draw?.(ctx, api);
    for (const f of st.foes) {
      const B = f.k === 'boss' ? f.bk : null, sp = SPR[B && B !== 'madre' ? B : f.k], w = sp.width / 3, h = sp.height / 3;
      if (B === 'kraken') { // tentacoli che ondeggiano
        ctx.lineCap = 'round';
        for (let i = 0; i < 6; i++) { const y0 = f.y - 34 + i * 16, len = 70 + (i % 2) * 18; ctx.beginPath(); ctx.moveTo(f.x + 20, y0);
          for (let k = 1; k <= 8; k++) ctx.lineTo(f.x + 20 + (k / 8) * len, y0 + Math.sin(f.t * 0.06 + i * 1.3 + k * 0.7) * (4 + k * 1.6) + (i - 2.5) * k * 1.2);
          ctx.strokeStyle = '#4a0f8a'; ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = '#b06aff'; ctx.lineWidth = 4; ctx.stroke(); }
      }
      if (B === 'serpe') for (let i = Math.min(120, f.scia.length - 1); i >= 12; i -= 12) { const q = f.scia[i], k = 1 - i / 170; ctx.drawImage(SPR.serpeCorpo, q.x - 22 * k, q.y - 22 * k, 44 * k, 44 * k); }
      if (B === 'occhio' && f.raggio) { const R = f.raggio, on = R.t >= 60; ctx.globalCompositeOperation = 'lighter';
        if (!on) { ctx.strokeStyle = `rgba(255,60,60,${0.3 + 0.4 * Math.abs(Math.sin(R.t * 0.4))})`; ctx.lineWidth = 2; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(-20, R.y); ctx.lineTo(f.x, R.y); ctx.stroke(); ctx.setLineDash([]); }
        else { const g = ctx.createLinearGradient(0, R.y - 16, 0, R.y + 16); g.addColorStop(0, 'rgba(255,40,40,0)'); g.addColorStop(0.5, '#fff'); g.addColorStop(1, 'rgba(255,40,40,0)'); ctx.fillStyle = g; ctx.fillRect(-30, R.y - 16, f.x + 30, 32); ctx.fillStyle = 'rgba(255,60,60,.5)'; ctx.fillRect(-30, R.y - 9, f.x + 30, 18); }
        ctx.globalCompositeOperation = 'source-over'; }
      ctx.save(); ctx.translate(f.x, f.y);
      if (f.k === 'dart' && f.state === 2) ctx.rotate(f.ang + Math.PI);
      if (f.k === 'pod') ctx.rotate(f.t * 0.03);
      if (f.k === 'mina') ctx.rotate(f.t * 0.02);
      if (f.k === 'cometa') ctx.rotate(Math.atan2(f.vy, f.vx) + Math.PI);
      if (f.k === 'sciame') ctx.rotate(f.ph + f.t * 0.07 + Math.PI / 2 + Math.PI);
      if (f.k === 'medusa') ctx.scale(1 + Math.sin(f.t * 0.1) * 0.08, 1 - Math.sin(f.t * 0.1) * 0.1);
      if (f.k === 'ameba' || f.k === 'amebina') { ctx.rotate(f.t * 0.015); ctx.scale(1 + Math.sin(f.t * 0.12) * 0.07, 1 - Math.sin(f.t * 0.12) * 0.07); }
      if (f.k === 'manta') ctx.scale(1, 0.75 + Math.abs(Math.sin(f.t * 0.09)) * 0.3);
      if (f.k === 'cecchino') ctx.rotate(f.ang + Math.PI);
      if (B === 'fortezza') ctx.rotate(f.rot || 0);
      if (B === 'serpe' && f.scia[4]) ctx.rotate(Math.atan2(f.y - f.scia[4].y, f.x - f.scia[4].x) + Math.PI);
      if (f.flash) ctx.filter = 'brightness(2.5)'; else if (f.tinta) ctx.filter = f.tinta; // i boss dei capitoli nuovi hanno i loro colori
      if (f.grande) ctx.scale(f.grande, f.grande);
      ctx.drawImage(sp, -w / 2, -h / 2, w, h);
      ctx.restore();
      if (B === 'fortezza') { const pu = 1 + Math.sin(f.t * 0.12) * 0.08; ctx.drawImage(SPR.fortezzaCuore, f.x - 35 * pu, f.y - 35 * pu, 70 * pu, 70 * pu); }
      if (B === 'occhio') { const a = aim(f.x, f.y); ctx.drawImage(SPR.iride, f.x + Math.cos(a) * 20 - 32, f.y + Math.sin(a) * 20 - 32, 64, 64); }
      if (B === 'madre') { ctx.globalCompositeOperation = 'lighter'; const pulse = 50 + Math.sin(f.t * 0.12) * 8; ctx.globalAlpha = 0.85; ctx.drawImage(SPR.core, f.x + 10 - pulse / 2, f.y - pulse / 2, pulse, pulse); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
      if (f.k === 'dart' && f.state === 1) { ctx.strokeStyle = 'rgba(255,177,63,.5)'; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x + Math.cos(f.ang) * 400, f.y + Math.sin(f.ang) * 400); ctx.stroke(); ctx.setLineDash([]); }
      if (f.k === 'cecchino' && f.mira) { ctx.strokeStyle = `rgba(255,60,60,${0.35 + 0.4 * Math.abs(Math.sin(f.t * 0.5))})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x + Math.cos(f.ang) * 700, f.y + Math.sin(f.ang) * 700); ctx.stroke(); }
    }
    // proiettili nemici
    ctx.globalCompositeOperation = 'lighter';
    for (const b of st.ebul) ctx.drawImage(b.alt ? SPR.eBullet2 : SPR.eBullet, b.x - 9, b.y - 9, 18, 18);
    ctx.globalCompositeOperation = 'source-over';
    // astronave
    const s = st.ship;
    if (!st.over && !(s.inv > 0 && Math.floor(s.inv / 5) % 2)) {
      ctx.globalCompositeOperation = 'lighter';
      const fl = 22 + Math.random() * 8; ctx.drawImage(SPR.flame, s.x - fl * 0.7, s.y - fl / 2, fl, fl);
      ctx.globalCompositeOperation = 'source-over';
      if (abOn('ghost')) { ctx.globalAlpha = 0.25; for (let i = 1; i <= 3; i++) ctx.drawImage(SPR['nave_' + naveK], s.x - 12 - i * 9, s.y - 22, 64, 44); ctx.globalAlpha = 0.45 + Math.sin(st.t * 0.4) * 0.15; }
      ctx.drawImage(SPR['nave_' + naveK], s.x - 12, s.y - 22, 64, 44); ctx.globalAlpha = 1;
      if (abOn('rifrazione')) { ctx.save(); ctx.translate(s.x + 18, s.y); ctx.rotate(st.t * 0.05); ctx.globalCompositeOperation = 'lighter'; for (let k = 0; k < 2; k++) { ctx.strokeStyle = ['rgba(180,140,255,.85)', 'rgba(120,255,255,.6)'][k]; ctx.lineWidth = 2.5 - k; ctx.beginPath(); for (let i = 0; i <= 6; i++) { const a = (i / 6) * TAU + k * 0.5; ctx.lineTo(Math.cos(a) * (52 + k * 6), Math.sin(a) * (52 + k * 6)); } ctx.stroke(); } ctx.restore(); ctx.globalCompositeOperation = 'source-over'; }
      if (s.shield) { ctx.strokeStyle = `rgba(79,195,255,${0.5 + Math.sin(st.t * 0.2) * 0.25})`; ctx.lineWidth = 2.5; for (let i = 0; i < s.shield; i++) { ctx.beginPath(); ctx.ellipse(s.x + 18, s.y, 34 + i * 5, 22 + i * 4, 0, 0, TAU); ctx.stroke(); } }
    }
    MIS?.sopra?.(ctx, api); // nebbia, buio e vento delle missioni: sopra a tutto, sotto le scritte
    // scritte
    ctx.textAlign = 'center';
    for (const t of st.texts) { ctx.globalAlpha = Math.min(1, t.life / 20); ctx.font = '800 11px system-ui, sans-serif'; ctx.fillStyle = t.c; upText(t.t, t.x, t.y); }
    ctx.globalAlpha = 1;
    // barra del boss
    if (st.boss && !st.boss.enter) { const bw = W * 0.6; ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(W / 2 - bw / 2, 44, bw, 7); const g = ctx.createLinearGradient(W / 2 - bw / 2, 0, W / 2 + bw / 2, 0); g.addColorStop(0, '#ff3d7a'); g.addColorStop(1, '#ffb13f'); ctx.fillStyle = g; ctx.fillRect(W / 2 - bw / 2, 44, bw * (st.boss.hp / st.boss.max), 7); ctx.font = '800 9px system-ui'; ctx.fillStyle = '#ffb0c8'; upText(st.boss.nome || { madre: 'NAVE MADRE', kraken: 'KRAKEN', fortezza: 'FORTEZZA ROTANTE', serpe: 'SERPENTE STELLARE', occhio: 'OCCHIO NERO' }[st.boss.bk] || 'BOSS', W / 2, 40); }
    if (st.banner) {
      const b = st.banner, k = Math.min(1, b.life / 20, (b.dur - b.life) / 15);
      ctx.globalAlpha = k; ctx.font = '900 22px system-ui, sans-serif'; ctx.fillStyle = '#fff'; ctx.shadowColor = '#3fd0ff'; ctx.shadowBlur = 16; upText(b.t, W / 2, H * 0.42); ctx.shadowBlur = 0;
      if (b.sub) { ctx.font = '700 12px system-ui, sans-serif'; ctx.fillStyle = '#9fd8ff'; upText(b.sub, rot ? W / 2 - 22 : W / 2, rot ? H * 0.42 : H * 0.42 + 22); }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    if (abOn('crono')) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = 'rgba(255,180,60,.10)'; ctx.fillRect(0, 0, sw, sh); const g = ctx.createRadialGradient(sw / 2, sh / 2, Math.min(sw, sh) * 0.3, sw / 2, sh / 2, Math.max(sw, sh) * 0.7); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(255,170,40,.35)'); ctx.fillStyle = g; ctx.fillRect(0, 0, sw, sh); }
    if (st.flash > 0) { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(255,255,255,${st.flash * 0.5})`; ctx.fillRect(0, 0, sw, sh); }
  }

  /* ---------- HUD e fine partita ---------- */
  function updHud() {
    if (!st) return;
    root.querySelector('.as-score b').textContent = st.score.toLocaleString('it-IT');
    const m = root.querySelector('.as-score span'); m.textContent = `x${st.mult}`; m.classList.toggle('hot', st.mult > 1);
    root.querySelector('.as-lives').innerHTML = '🚀'.repeat(Math.max(0, st.lives)) + (st.ship.shield ? ' ' + '🛡️'.repeat(st.ship.shield) : '') + ` <small>ARMA ${st.ship.lvl}</small>`;
    root.querySelector('.as-bomb span').textContent = st.bombs;
    root.querySelector('.as-bomb').disabled = st.bombs <= 0;
    if (AB) { const el = root.querySelector('.as-abil'), on = st.ab.on > 0; el.classList.toggle('attiva', on); el.classList.toggle('pronta', !on && st.ab.cd === 0); el.querySelector('i').style.height = `${on ? (st.ab.on / AB.dura) * 100 : (1 - st.ab.cd / abCarica) * 100}%`; el.querySelector('small').textContent = on ? `${Math.ceil(st.ab.on / 60)} s` : st.ab.cd ? `${Math.ceil(st.ab.cd / 60)} s` : AB.n; }
  }
  function gameOver() {
    mus.pausa(true);
    if (MIS) { if (!st.fine) st.fine = { vinto: false, testo: 'La tua nave è stata abbattuta…', t: 150 }; return finale(); }
    const rec = st.score > best;
    if (rec) best = st.score;
    onEnd?.(st.score, rec, st.wave, { boss: st.bossKills, nemici: st.kills });
    const el = root.querySelector('.as-over');
    el.innerHTML = `<div class="as-card"><div class="as-big">${rec ? '🏆 NUOVO RECORD!' : 'PARTITA FINITA'}</div><div class="as-pts">${st.score.toLocaleString('it-IT')}</div>
      <div class="as-stats">ondata ${st.wave} · ${st.kills} nemici abbattuti · record ${best.toLocaleString('it-IT')}</div>
      <button class="btn block as-again">🚀 Riprova</button><button class="btn plain block as-quit" style="margin-top:6px;color:#cfe">Esci</button>
      ${author ? `<div class="as-credit">✨ creato da ${author}</div>` : ''}</div>`;
    el.classList.add('on');
    el.querySelector('.as-again').onclick = () => newGame();
    try { localStorage.removeItem('astro-salvata'); } catch {}
    el.querySelector('.as-quit').onclick = close;
  }

  /* ---------- 🎖️ missioni: ologramma del capitano, radio, fine ---------- */
  const scrivi = (el, testo, dopo) => { let i = 0; clearInterval(el._t); el.textContent = ''; el._t = setInterval(() => { el.textContent = testo.slice(0, ++i); if (i % 2 === 0) beep(1200 + Math.random() * 400, 0.015, 'square', 0.006); if (i >= testo.length) { clearInterval(el._t); dopo?.(); } }, 22); return () => { clearInterval(el._t); el.textContent = testo; dopo?.(); }; };
  function briefing() {
    st.briefing = true; const el = root.querySelector('.as-brief');
    el.innerHTML = `<div class="ab-card"><div class="ab-capo">${CAPO}</div><div class="ab-raggio"></div><div class="ab-nome">CAPITANO BORA · in collegamento</div>
      <div class="ab-tit">${MIS.ico} ${MIS.n}</div><div class="ab-testo"></div><div class="ab-pass"></div><button class="ab-ok">Avanti ▸</button></div>`;
    el.classList.add('on'); snd.power();
    const testo = el.querySelector('.ab-testo'), ok = el.querySelector('.ab-ok'), pass = el.querySelector('.ab-pass'); let i = 0, salta = null;
    if (st.giaVisto) i = MIS.intro.length - 1; // rigiocando si salta il discorso
    const riga = () => { pass.textContent = `${i + 1} / ${MIS.intro.length}`; ok.textContent = i === MIS.intro.length - 1 ? '🚀 Pronto!' : 'Avanti ▸'; salta = scrivi(testo, MIS.intro[i], () => (salta = null)); };
    ok.onclick = () => { if (salta) return salta(); if (++i < MIS.intro.length) return riga(); el.classList.remove('on'); st.briefing = false; banner(MIS.n.toUpperCase(), 'missione iniziata', 140); radio('Buona fortuna, marinaio. Io ti guardo da qui.'); };
    riga();
  }
  let radioT = 0, misVista = false;
  function radio(testo) {
    const el = root.querySelector('.as-radio'); if (el.dataset.t === testo && el.classList.contains('on')) return; el.dataset.t = testo; clearTimeout(radioT);
    el.innerHTML = `<div class="ar-capo">${CAPO}</div><div class="ar-t"><b>Cap. Bora</b><span></span></div>`; el.classList.add('on');
    scrivi(el.querySelector('span'), testo); beep(880, 0.08, 'sine', 0.03); beep(1320, 0.08, 'sine', 0.03, 0, 0.09);
    radioT = setTimeout(() => el.classList.remove('on'), 2600 + testo.length * 40);
  }
  const hudObj = (t) => { const el = root.querySelector('.as-obj'); if (el.textContent !== t) el.textContent = t; };
  function vinci(stelle, testo) { if (st.fine) return; st.fine = { vinto: true, stelle, testo, t: 0 }; st.ebul = []; banner('MISSIONE COMPIUTA!', '⭐'.repeat(stelle), 160); snd.power(); for (const f of st.foes) if (!f.dead && f.k !== 'boss') hitFoe(f, 999, f.x, f.y); }
  function perdi(testo) { if (st.fine) return; st.fine = { vinto: false, testo, t: 0 }; banner('MISSIONE FALLITA', '', 160); snd.hurt(); const o = st.esc || st.staz; if (o) for (let i = 0; i < 5; i++) setTimeout(() => alive && explode(o.x + rnd(-30, 30), o.y + rnd(-20, 20), true), i * 160); }
  async function finale() {
    mus.pausa(true);
    if (st.fine.mostrato) return; st.fine.mostrato = true;
    const f = st.fine, el = root.querySelector('.as-over'); root.querySelector('.as-obj').textContent = ''; root.querySelector('.as-radio').classList.remove('on');
    el.innerHTML = `<div class="as-card ab-fine"><div class="ab-capo mini">${CAPO}</div><div class="as-big">${f.vinto ? '🎖️ MISSIONE COMPIUTA' : '📡 MISSIONE FALLITA'}</div>
      ${f.vinto ? `<div class="ab-stelle">${[1, 2, 3].map((i) => `<i class="${i <= f.stelle ? 'on' : ''}" style="animation-delay:${i * 0.25}s">★</i>`).join('')}</div>` : ''}
      <div class="as-stats">${f.testo}</div><div class="ab-premio">${f.vinto ? '⏳ Il capitano conta i crediti…' : ''}</div>
      <button class="btn block as-again">${f.vinto ? '🔁 Rigioca' : '🚀 Riprova'}</button><button class="btn plain block as-quit" style="margin-top:6px;color:#cfe">🛠️ Torna all'hangar</button></div>`;
    el.classList.add('on');
    el.querySelector('.as-again').onclick = () => newGame(); el.querySelector('.as-quit').onclick = close;
    if (f.vinto) { let r = null; try { r = await config.onMissione?.(MIS.id, f.stelle); } catch {} const p = el.querySelector('.ab-premio'); if (!p) return;
      p.innerHTML = r?.premio ? `⭐ +${r.premio.toLocaleString('it-IT')} astrocrediti${r.primo ? ' · <b>prima volta!</b>' : ''}${r.sblocca ? `<br>🔓 Nuova missione: ${MISSIONE[r.sblocca]?.ico || ''} ${MISSIONE[r.sblocca]?.n || r.sblocca}` : ''}${r.capitolo ? `<br>🏆 <b>Capitolo ${r.capitolo.capitolo} completato!</b> +${r.capitolo.gemme} 💎 e la nave ${NAVI[r.capitolo.nave]?.n || r.capitolo.nave}${r.capitolo.capitolo === 3 ? ' · ora sei <b>Ammiraglio</b> 🎖️' : ''}` : ''}` : r?.offline ? '💾 Missione salvata: gli astrocrediti arrivano quando torni online' : r ? 'Missione già fatta: niente premio in più questa volta.' : ''; }
  }
  const api = { get st() { return st; }, get W() { return W; }, get H() { return H; }, SPR, snd, banner: (...a) => banner(...a), popText: (...a) => popText(...a), burst: (...a) => burst(...a), explode: (...a) => explode(...a),
    enemyShot: (...a) => enemyShot(...a), hitFoe: (...a) => hitFoe(...a), spawn: (k) => spawn(k), radio, hud: hudObj, vinci, perdi };

  /* ---------- comandi: trascina il dito ---------- */
  let drag = null;
  const keys = new Set();
  cv.addEventListener('pointerdown', (e) => { if (!st || st.over) return; cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, sx: st.ship.x, sy: st.ship.y }; });
  cv.addEventListener('pointermove', (e) => { if (!drag || !st) return; const k = 1.25 * NV.vel / scale; const dx = rot ? -(e.clientY - drag.y) : e.clientX - drag.x, dy = rot ? e.clientX - drag.x : e.clientY - drag.y; st.ship.x = clamp(drag.sx + dx * k, 6, W - 60); st.ship.y = clamp(drag.sy + dy * k, 18, H - 18); });
  const end = () => (drag = null); cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  const KM = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', a: 'l', d: 'r', w: 'u', s: 'd' };
  const kd = (e) => { if (KM[e.key]) { keys.add(KM[e.key]); e.preventDefault(); } if (e.key === ' ' || e.key === 'b') { useBomb(); e.preventDefault(); } if (e.key === 'x' || e.key === 'Shift') usaAbil(); if (e.key === 'Escape') close(); if (e.key === 'p') setPause(!paused); };
  const ku = (e) => KM[e.key] && keys.delete(KM[e.key]);
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  root.querySelector('.as-bomb').addEventListener('pointerdown', (e) => { e.stopPropagation(); useBomb(); });
  root.querySelector('.as-abil')?.addEventListener('pointerdown', (e) => { e.stopPropagation(); usaAbil(); });
  const pauseEl = root.querySelector('.as-paused');
  const setPause = (v) => { paused = v; mus.pausa(v); pauseEl.classList.toggle('on', v); if (!v) { last = performance.now(); pauseEl.querySelector('.as-big').textContent = '⏸ PAUSA'; } else salva(); };
  root.querySelector('.as-pause').addEventListener('click', () => { if (st && !st.over) setPause(!paused); });
  root.querySelector('.as-resume').addEventListener('click', () => setPause(false));
  root.querySelector('.as-x').onclick = () => close();
  root.querySelector('.as-snd').onclick = (e) => { audio.on = !audio.on; localStorage.setItem('retro-audio', audio.on ? '1' : '0'); e.target.textContent = audio.on ? '🔊' : '🔇'; mus.vol(audio.on); };
  const vis = () => { if (document.hidden) setPause(true); };
  document.addEventListener('visibilitychange', vis);
  function close() {
    mus.stop();
    alive = false; cancelAnimationFrame(raf);
    removeEventListener('resize', resize); removeEventListener('keydown', kd); removeEventListener('keyup', ku); document.removeEventListener('visibilitychange', vis);
    root.remove(); document.body.style.overflow = ''; onClose?.();
  }
  let acc = 0;
  function loop(t) {
    if (!alive) return;
    acc += Math.min(100, t - last); last = t;
    if (!paused) while (acc >= 1000 / 60) { update(); acc -= 1000 / 60; } else acc = 0;
    draw();
    raf = requestAnimationFrame(loop);
  }
  newGame(ripresa);
  root.__dbg = () => st; root.__upd = (n) => { for (let i = 0; i < n && !st.over; i++) update(); };
  raf = requestAnimationFrame(loop);
}

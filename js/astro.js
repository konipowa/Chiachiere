// 🚀 Astro Assalto: sparatutto spaziale a scorrimento orizzontale. Idea di Ciuchino.
// Trascina il dito per muovere l'astronave (spara da sola), raccogli i potenziamenti, batti i boss.
import { beep, noise, audio } from './retro/core.js?v=175';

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
  SPR.planet = make(220, 220, (x) => {
    const g = x.createRadialGradient(80, 70, 10, 110, 110, 100); g.addColorStop(0, '#9ad0ff'); g.addColorStop(0.6, '#3a5ab0'); g.addColorStop(1, '#0a1030');
    x.fillStyle = g; x.beginPath(); x.arc(110, 110, 100, 0, TAU); x.fill();
    x.globalAlpha = 0.25; x.strokeStyle = '#cfe8ff'; x.lineWidth = 6; for (let i = 0; i < 5; i++) { x.beginPath(); x.ellipse(110, 70 + i * 22, 95 - Math.abs(i - 2) * 12, 6, 0, 0, TAU); x.stroke(); }
  });
}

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

export function startAstro({ best = 0, onEnd, onClose, author, ripresa = null }) {
  buildSprites();
  const root = document.createElement('div');
  root.className = 'as-root';
  root.innerHTML = `<canvas></canvas>
    <div class="as-hud"><button class="as-x" aria-label="Chiudi">✕</button><div class="as-score"><b>0</b><span>x1</span></div><div class="as-lives"></div><button class="as-pause" aria-label="Pausa">⏸</button><button class="as-snd">${audio.on ? '🔊' : '🔇'}</button></div>
    <div class="as-paused"><div class="as-card"><div class="as-big">⏸ PAUSA</div><button class="btn block as-resume" style="margin-top:14px">▶️ Riprendi</button></div></div>
    <button class="as-bomb" aria-label="Bomba">💥<span>2</span></button>
    <div class="as-over"></div>`;
  document.body.append(root); document.body.style.overflow = 'hidden';
  const cv = root.querySelector('canvas'), ctx = cv.getContext('2d');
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
    st = { t: 0, score: 0, mult: 1, multT: 0, lives: 3, bombs: 2, wave: 0, waveT: 0, spawnQ: [], ship: { x: 50, y: H / 2, vx: 0, vy: 0, inv: 120, shield: 0, lvl: 1, fire: 0, missile: 0 },
      shots: [], ebul: [], foes: [], parts: [], rings: [], pows: [], texts: [], shake: 0, boss: null, over: false, flash: 0, banner: null, bgX: 0, kills: 0, killsWave: 0, dead: 0 };
    if (rip) { // ↩️ partita ripresa: stessi punti e stessa difficoltà dell'ondata, si parte in pausa
      st.score = rip.score || 0; st.wave = Math.max(0, (rip.wave || 1) - 1); st.lives = rip.lives || 3; st.bombs = rip.bombs ?? 2; st.ship.lvl = rip.lvl || 3;
    }
    nextWave();
    root.querySelector('.as-over').classList.remove('on');
    updHud();
    if (rip) { root.querySelector('.as-paused .as-big').textContent = `↩️ RIPRESA · ONDATA ${st.wave}`; setPause(true); }
  }
  // salvataggio automatico a ogni ondata: se esci per sbaglio (tasto indietro, chiamata…) la riprendi da qui
  function salva() { try { if (st && !st.over && st.wave > 1) localStorage.setItem('astro-salvata', JSON.stringify({ score: st.score, wave: st.wave, lives: st.lives, bombs: st.bombs, lvl: st.ship.lvl, t: Date.now() })); } catch {} }
  const banner = (t, sub = '', dur = 140) => (st.banner = { t, sub, life: dur, dur });

  /* ---------- ondate ---------- */
  function nextWave() {
    st.wave++; st.waveT = 0; st.killsWave = 0; salva();
    const n = st.wave;
    if (n % 5 === 0) { banner(`BOSS · ONDATA ${n}`, 'la Nave Madre!', 160); snd.warn(); st.spawnQ.push({ at: 150, kind: 'boss' }); return; }
    banner(`ONDATA ${n}`, n === 1 ? 'trascina il dito per muoverti' : '');
    const q = [], dur = 1400 + n * 60;
    let t = 100;
    while (t < dur) {
      const r = Math.random(), lvl = Math.min(n, 12);
      if (r < 0.32) q.push({ at: t, kind: 'droneLine', n: 3 + Math.floor(lvl / 3) });
      else if (r < 0.52) q.push({ at: t, kind: 'snake', n: 6 });
      else if (r < 0.7 && n >= 2) q.push({ at: t, kind: 'dart', n: 2 + Math.floor(lvl / 4) });
      else if (r < 0.86 && n >= 3) q.push({ at: t, kind: 'pod', n: 1 + Math.floor(lvl / 5) });
      else if (n >= 4) q.push({ at: t, kind: 'cruiser', n: 1 });
      else q.push({ at: t, kind: 'droneLine', n: 4 });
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
    if (s.kind === 'boss') { const lvl = st.wave / 5; st.boss = { k: 'boss', x: W + 120, y: H / 2, hp: 260 * (1 + (lvl - 1) * 0.6), max: 260 * (1 + (lvl - 1) * 0.6), r: 60, pts: 5000 * lvl, t: 0, phase: 0, lvl, enter: true }; st.foes.push(st.boss); }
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
    const shot = (dy, ang = 0) => st.shots.push({ x, y: y + dy, vx: Math.cos(ang) * 11, vy: Math.sin(ang) * 11, dmg: 1 });
    if (L === 1) shot(0);
    else if (L === 2) { shot(-5); shot(5); }
    else if (L === 3) { shot(0); shot(-4, -0.12); shot(4, 0.12); }
    else if (L === 4) { shot(-5); shot(5); shot(-6, -0.16); shot(6, 0.16); }
    else { shot(0); shot(-6); shot(6); shot(-7, -0.2); shot(7, 0.2); }
    snd.shot();
  }
  function hitFoe(f, dmg, x, y) {
    if (f.dead) return;
    f.hp -= dmg; f.flash = 4;
    if (f.hp > 0) { if (Math.random() < 0.3) burst(x, y, 2, SPR.blue, 1.5, 14); return; }
    f.dead = true;
    st.mult = Math.min(8, st.mult + (st.multT > 0 ? 1 : 0)); st.multT = 90;
    const pts = Math.round(f.pts * st.mult); st.score += pts; st.kills++; st.killsWave++;
    popText(f.x, f.y - 10, `${pts}`);
    explode(f.x, f.y, f.k === 'cruiser' || f.k === 'boss');
    if (f.k === 'boss') {
      st.boss = null; st.flash = 1; banner('NAVE MADRE DISTRUTTA!', `+${pts}`, 160);
      for (let i = 0; i < 6; i++) setTimeout(() => alive && explode(f.x + rnd(-60, 60), f.y + rnd(-50, 50), true), i * 150);
      st.pows.push({ k: 'P', x: f.x, y: f.y - 30, t: 0 }, { k: 'S', x: f.x, y: f.y + 30, t: 0 }, { k: 'B', x: f.x + 30, y: f.y, t: 0 });
      st.ebul = [];
      setTimeout(() => alive && st && !st.over && nextWave(), 2500);
    }
    if (f.grp && --f.grp.left === 0) { st.pows.push({ k: Math.random() < 0.8 ? 'P' : 'S', x: f.x, y: f.y, t: 0 }); popText(f.x, f.y - 24, 'SQUADRIGLIA!', '#6dff9a'); }
    else if (f.drop) st.pows.push({ k: f.drop, x: f.x, y: f.y, t: 0 });
    else if (Math.random() < 0.03) { const r = Math.random(); st.pows.push({ k: r < 0.5 ? 'P' : r < 0.85 ? 'B' : 'S', x: f.x, y: f.y, t: 0 }); }
  }
  function enemyShot(x, y, ang, sp = 2.6, alt = false) { st.ebul.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, alt }); }
  const aim = (x, y) => Math.atan2(st.ship.y - y, st.ship.x - x);

  function hurtShip() {
    const s = st.ship;
    if (s.inv > 0 || st.over) return;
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
    st.t++;
    const s = st.ship;
    st.bgX += 0.6;
    if (st.banner && --st.banner.life <= 0) st.banner = null;
    if (st.multT > 0 && --st.multT === 0) st.mult = 1;
    if (st.flash > 0) st.flash = Math.max(0, st.flash - 0.05);
    st.shake *= 0.86;
    // movimento: segue il dito
    if (!st.over) {
      if (keys.size) { const sp = 4.2; s.x += (keys.has('r') - keys.has('l')) * sp; s.y += (keys.has('d') - keys.has('u')) * sp; }
      s.x = clamp(s.x, 6, W - 60); s.y = clamp(s.y, 18, H - 18);
      if (s.inv > 0) s.inv--;
      if (++s.fire >= 8) { s.fire = 0; fire(); }
      if (s.lvl >= 5 && ++s.missile >= 40) { s.missile = 0; for (const dy of [-10, 10]) st.shots.push({ x: s.x + 20, y: s.y + dy, vx: 3, vy: dy * 0.2, dmg: 3, homing: true }); }
      // scia del motore
      if (st.t % 2 === 0) st.parts.push({ x: s.x - 2, y: s.y + rnd(-2, 2), vx: rnd(-3, -1.5), vy: rnd(-0.3, 0.3), life: 18, max: 18, spr: SPR.flame, s: 0.6 });
    } else if (++st.dead === 110) gameOver();
    // ondate
    st.waveT++;
    while (st.spawnQ.length && st.spawnQ[0].at <= st.waveT) spawn(st.spawnQ.shift());
    if (!st.spawnQ.length && !st.boss && !st.foes.length && st.wave % 5 !== 0 && !st.over) { st.score += 500 * st.wave; popText(W / 2, H / 2 + 40, `BONUS ONDATA +${500 * st.wave}`, '#6dff9a'); nextWave(); }
    // colpi
    for (const b of st.shots) {
      if (b.homing) { let tgt = null, bd = 1e9; for (const f of st.foes) { const d = Math.hypot(f.x - b.x, f.y - b.y); if (d < bd && f.x > b.x) { bd = d; tgt = f; } } if (tgt) { const a = Math.atan2(tgt.y - b.y, tgt.x - b.x); b.vx += Math.cos(a) * 0.6; b.vy += Math.sin(a) * 0.6; const v = Math.hypot(b.vx, b.vy); b.vx *= 7 / v; b.vy *= 7 / v; } if (st.t % 2) st.parts.push({ x: b.x, y: b.y, vx: 0, vy: 0, life: 12, max: 12, spr: SPR.spark, s: 0.4 }); }
      b.x += b.vx; b.y += b.vy;
      for (const f of st.foes) {
        if (f.dead || (f.k === 'boss' && f.enter)) continue;
        const rr = f.k === 'boss' ? 55 : f.r + 4;
        if (Math.abs(b.x - f.x) < rr && Math.abs(b.y - f.y) < (f.k === 'boss' ? 45 : rr)) { b.hit = true; hitFoe(f, b.dmg, b.x, b.y); if (!f.dead) snd.hit(); break; }
      }
    }
    st.shots = st.shots.filter((b) => !b.hit && b.x < W + 30 && b.y > -20 && b.y < H + 20);
    // nemici
    for (const f of st.foes) {
      if (f.flash) f.flash--;
      f.t = (f.t || 0) + 1;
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
      if (!f.dead && !st.over && Math.abs(f.x - (s.x + 18)) < f.r + 12 && Math.abs(f.y - s.y) < f.r + 8 && !(f.k === 'boss' && f.enter)) { hurtShip(); if (f.k !== 'boss' && f.k !== 'cruiser') hitFoe(f, 99, f.x, f.y); }
    }
    st.foes = st.foes.filter((f) => !f.dead && f.x > -60 && f.y > -80 && f.y < H + 80);
    // proiettili nemici
    for (const b of st.ebul) {
      b.x += b.vx; b.y += b.vy;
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
    if (b.enter) { b.x += (W - 110 - b.x) * 0.02; if (b.x < W - 105) b.enter = false; return; }
    const lvl = b.lvl, hpR = b.hp / b.max;
    b.y = H / 2 + Math.sin(b.t * 0.012) * (H / 2 - 90);
    b.x = W - 110 + Math.sin(b.t * 0.02) * 20;
    // ventagli di colpi
    if (b.t % Math.max(40, 80 - lvl * 8) === 0) { const base = aim(b.x - 60, b.y); for (let i = -3; i <= 3; i++) enemyShot(b.x - 60, b.y, base + i * 0.13, 2.4 + lvl * 0.2); }
    // anelli quando è ferito
    if (hpR < 0.6 && b.t % 150 === 75) for (let i = 0; i < 16 + lvl * 2; i++) enemyShot(b.x - 30, b.y, (i / (16 + lvl * 2)) * TAU + b.t, 2, true);
    // spirale finale
    if (hpR < 0.3 && b.t % 6 === 0) enemyShot(b.x - 40, b.y, Math.PI + Math.sin(b.t * 0.05) * 1.2, 2.6, true);
    // manda droni
    if (b.t % 240 === 120) for (let i = 0; i < 3; i++) st.foes.push({ k: 'drone', x: b.x - 40, y: b.y + (i - 1) * 40, y0: b.y + (i - 1) * 40, amp: 30, ph: i, hp: 1, r: 12, pts: 50, vx: -2.2 });
    if (b.t % 30 === 0 && hpR < 0.5) burst(b.x + rnd(-50, 40), b.y + rnd(-40, 40), 4, SPR.spark, 2, 20);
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
    for (const b of st.shots) { if (b.homing) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx)); ctx.drawImage(SPR.missile, -18, -6); ctx.restore(); } else { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(Math.atan2(b.vy, b.vx)); ctx.drawImage(SPR.pBullet, -24, -6); ctx.restore(); } }
    ctx.globalCompositeOperation = 'source-over';
    // potenziamenti
    for (const p of st.pows) { const sc = 1 + Math.sin(p.t * 0.15) * 0.08; ctx.drawImage(SPR[p.k], p.x - 22 * sc, p.y - 22 * sc, 44 * sc, 44 * sc); }
    // nemici
    for (const f of st.foes) {
      const sp = SPR[f.k], w = sp.width / 3, h = sp.height / 3;
      ctx.save(); ctx.translate(f.x, f.y);
      if (f.k === 'dart' && f.state === 2) ctx.rotate(f.ang + Math.PI);
      if (f.k === 'pod') ctx.rotate(f.t * 0.03);
      if (f.flash) ctx.filter = 'brightness(2.5)';
      ctx.drawImage(sp, -w / 2, -h / 2, w, h);
      ctx.restore();
      if (f.k === 'boss') { ctx.globalCompositeOperation = 'lighter'; const pulse = 50 + Math.sin(f.t * 0.12) * 8; ctx.globalAlpha = 0.85; ctx.drawImage(SPR.core, f.x + 10 - pulse / 2, f.y - pulse / 2, pulse, pulse); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
      if (f.k === 'dart' && f.state === 1) { ctx.strokeStyle = 'rgba(255,177,63,.5)'; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x + Math.cos(f.ang) * 400, f.y + Math.sin(f.ang) * 400); ctx.stroke(); ctx.setLineDash([]); }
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
      ctx.drawImage(SPR.ship, s.x - 10, s.y - 18, 64, 36);
      if (s.shield) { ctx.strokeStyle = `rgba(79,195,255,${0.5 + Math.sin(st.t * 0.2) * 0.25})`; ctx.lineWidth = 2.5; for (let i = 0; i < s.shield; i++) { ctx.beginPath(); ctx.ellipse(s.x + 18, s.y, 34 + i * 5, 22 + i * 4, 0, 0, TAU); ctx.stroke(); } }
    }
    // scritte
    ctx.textAlign = 'center';
    for (const t of st.texts) { ctx.globalAlpha = Math.min(1, t.life / 20); ctx.font = '800 11px system-ui, sans-serif'; ctx.fillStyle = t.c; upText(t.t, t.x, t.y); }
    ctx.globalAlpha = 1;
    // barra del boss
    if (st.boss && !st.boss.enter) { const bw = W * 0.6; ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(W / 2 - bw / 2, 44, bw, 7); const g = ctx.createLinearGradient(W / 2 - bw / 2, 0, W / 2 + bw / 2, 0); g.addColorStop(0, '#ff3d7a'); g.addColorStop(1, '#ffb13f'); ctx.fillStyle = g; ctx.fillRect(W / 2 - bw / 2, 44, bw * (st.boss.hp / st.boss.max), 7); ctx.font = '800 9px system-ui'; ctx.fillStyle = '#ffb0c8'; upText('NAVE MADRE', W / 2, 40); }
    if (st.banner) {
      const b = st.banner, k = Math.min(1, b.life / 20, (b.dur - b.life) / 15);
      ctx.globalAlpha = k; ctx.font = '900 22px system-ui, sans-serif'; ctx.fillStyle = '#fff'; ctx.shadowColor = '#3fd0ff'; ctx.shadowBlur = 16; upText(b.t, W / 2, H * 0.42); ctx.shadowBlur = 0;
      if (b.sub) { ctx.font = '700 12px system-ui, sans-serif'; ctx.fillStyle = '#9fd8ff'; upText(b.sub, rot ? W / 2 - 22 : W / 2, rot ? H * 0.42 : H * 0.42 + 22); }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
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
  }
  function gameOver() {
    const rec = st.score > best;
    if (rec) best = st.score;
    onEnd?.(st.score, rec, st.wave);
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

  /* ---------- comandi: trascina il dito ---------- */
  let drag = null;
  const keys = new Set();
  cv.addEventListener('pointerdown', (e) => { if (!st || st.over) return; cv.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, sx: st.ship.x, sy: st.ship.y }; });
  cv.addEventListener('pointermove', (e) => { if (!drag || !st) return; const k = 1.25 / scale; const dx = rot ? -(e.clientY - drag.y) : e.clientX - drag.x, dy = rot ? e.clientX - drag.x : e.clientY - drag.y; st.ship.x = clamp(drag.sx + dx * k, 6, W - 60); st.ship.y = clamp(drag.sy + dy * k, 18, H - 18); });
  const end = () => (drag = null); cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  const KM = { ArrowLeft: 'l', ArrowRight: 'r', ArrowUp: 'u', ArrowDown: 'd', a: 'l', d: 'r', w: 'u', s: 'd' };
  const kd = (e) => { if (KM[e.key]) { keys.add(KM[e.key]); e.preventDefault(); } if (e.key === ' ' || e.key === 'b') { useBomb(); e.preventDefault(); } if (e.key === 'Escape') close(); if (e.key === 'p') setPause(!paused); };
  const ku = (e) => KM[e.key] && keys.delete(KM[e.key]);
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  root.querySelector('.as-bomb').addEventListener('pointerdown', (e) => { e.stopPropagation(); useBomb(); });
  const pauseEl = root.querySelector('.as-paused');
  const setPause = (v) => { paused = v; pauseEl.classList.toggle('on', v); if (!v) { last = performance.now(); pauseEl.querySelector('.as-big').textContent = '⏸ PAUSA'; } else salva(); };
  root.querySelector('.as-pause').addEventListener('click', () => { if (st && !st.over) setPause(!paused); });
  root.querySelector('.as-resume').addEventListener('click', () => setPause(false));
  root.querySelector('.as-x').onclick = () => close();
  root.querySelector('.as-snd').onclick = (e) => { audio.on = !audio.on; localStorage.setItem('retro-audio', audio.on ? '1' : '0'); e.target.textContent = audio.on ? '🔊' : '🔇'; };
  const vis = () => { if (document.hidden) setPause(true); };
  document.addEventListener('visibilitychange', vis);
  function close() {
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
  root.__dbg = () => st;
  raf = requestAnimationFrame(loop);
}

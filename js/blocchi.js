// 🟦 Blocchi 8×8 — trascina i pezzi sulla griglia, completa righe e colonne per farle esplodere.
// Combo se fai sparire linee di fila (hai 3 mosse per tenerla viva), bonus "Perfetto!" se svuoti la griglia.
// La partita si salva a ogni mossa: se chiudi, riprendi da dove eri.
// 👀 Sotto i tre pezzi si vede già la mano dopo (`st.dopo`), idea di ZioTibia, 1 gen 2027. Simulato (test/simb.mjs): la difficoltà resta quella di prima.
import { beep, noise, audio } from './retro/core.js?v=270';
import * as PT from './blocchi-porto.js?v=270'; // 🚢 skin «Porto de Trieste»

const N = 8, SAVE = 'blocchi-partita';
const COLORS = [ // [base, chiaro, scuro]
  ['#ff5a5f', '#ff9a9d', '#c22e33'], ['#ffb02e', '#ffd27a', '#c97a00'], ['#ffd93d', '#fff08a', '#c9a400'], ['#4cd97b', '#8ff0ad', '#1e9e4c'],
  ['#36c5f0', '#8ee3fa', '#1488b3'], ['#5b7cfa', '#9db0ff', '#2f4ad0'], ['#b06fff', '#d4adff', '#7a3ad0'], ['#ff6fb5', '#ffadd6', '#c93a83'],
  ['#6b7080', '#9aa0b0', '#454a58'], // 8: grigio (pezzi che non entrano, fine partita)
];
const NCOL = 8;
// pezzi [celle]: tutte le forme classiche, con le rotazioni
const R = (cells) => cells.map(([x, y]) => [y, -x]);
const norm = (cells) => { const mx = Math.min(...cells.map((c) => c[0])), my = Math.min(...cells.map((c) => c[1])); return cells.map(([x, y]) => [x - mx, y - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]); };
const rots = (cells, n = 4) => { const out = []; let c = cells; for (let i = 0; i < n; i++) { const k = norm(c); if (!out.some((o) => JSON.stringify(o) === JSON.stringify(k))) out.push(k); c = R(c); } return out; };
const SHAPES = [
  ...[[[0, 0]], [[0, 0], [1, 0]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]]].flatMap((s, i) => rots(s, 2).map((c) => ({ c, w: [3, 5, 6, 5, 3][i], big: i >= 4 }))),
  { c: [[0, 0], [1, 0], [0, 1], [1, 1]], w: 7 },
  { c: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2]], w: 2, big: true },
  { c: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]], w: 3 }, { c: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2], [1, 2]], w: 3 },
  ...rots([[0, 0], [0, 1], [0, 2], [1, 2]]).map((c) => ({ c, w: 2.5 })), ...rots([[1, 0], [1, 1], [1, 2], [0, 2]]).map((c) => ({ c, w: 2.5 })), // L e J
  ...rots([[0, 0], [1, 0], [2, 0], [1, 1]]).map((c) => ({ c, w: 2.5 })), // T
  ...rots([[1, 0], [2, 0], [0, 1], [1, 1]], 2).map((c) => ({ c, w: 2 })), ...rots([[0, 0], [1, 0], [1, 1], [2, 1]], 2).map((c) => ({ c, w: 2 })), // S e Z
  ...rots([[0, 0], [1, 0], [0, 1]]).map((c) => ({ c, w: 3 })), // angolo piccolo
  ...rots([[0, 0], [1, 0], [2, 0], [0, 1], [0, 2]]).map((c) => ({ c, w: 1.6, big: true })), // angolo grande
  ...rots([[0, 0], [1, 1]], 2).map((c) => ({ c, w: 1.2 })), // diagonale
];
const rnd = (a) => a[Math.floor(Math.random() * a.length)];

export function startBlocchi({ best = 0, onEnd, onClose, skin = null }) {
  const PORTO = skin === 'porto';
  const root = document.createElement('div'); root.className = 'bk-root' + (PORTO ? ' bk-porto' : '');
  root.innerHTML = `<div class="bk-hud"><button class="bk-b bk-x" aria-label="Chiudi">✕</button><div class="bk-score"><small>PUNTI</small><b>0</b></div><div class="bk-best"><small>🏆 RECORD</small><b>${best.toLocaleString('it-IT')}</b></div><button class="bk-b bk-snd" aria-label="Suono">${audio.on ? '🔊' : '🔇'}</button></div><canvas class="bk-cv"></canvas><div class="bk-combo"></div>`;
  document.body.append(root); document.body.style.overflow = 'hidden';
  const cv = root.querySelector('canvas'), ctx = cv.getContext('2d'), scoreEl = root.querySelector('.bk-score b'), bestEl = root.querySelector('.bk-best b'), comboEl = root.querySelector('.bk-combo');
  let W = 0, H = 0, dpr = 1, cell = 0, bx = 0, by = 0, trayY = 0, slotW = 0, dopoY = 0;
  let lavori = [], carr = { x: 0 }; // 🏗️ la gru (solo nella skin del porto)
  let st = null, drag = null, fx = [], texts = [], shake = 0, over = false, raf = 0, last = performance.now(), dead = false, pops = new Map();

  function fresh() { const s = { board: Array.from({ length: N }, () => Array(N).fill(-1)), score: 0, combo: 0, left: 0, moves: 0, tray: [] }; s.tray = deal(s); s.dopo = deal(s); return s; }
  function load() { try { const s = JSON.parse(localStorage.getItem(SAVE)); return s && s.board?.length === N ? s : null; } catch { return null; } }
  function save() { try { localStorage.setItem(SAVE, JSON.stringify(st)); } catch {} }
  const fits = (b, c, gx, gy) => c.every(([x, y]) => { const X = gx + x, Y = gy + y; return X >= 0 && Y >= 0 && X < N && Y < N && b[Y][X] < 0; });
  const canPlace = (b, c) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (fits(b, c, x, y)) return true; return false; };
  function pickShape(s) {
    const lvl = Math.min(1, (s?.score || 0) / 6000), pool = SHAPES.map((p) => ({ ...p, ww: p.w * (p.big ? 0.6 + lvl : 1) }));
    let t = Math.random() * pool.reduce((a, p) => a + p.ww, 0); for (const p of pool) { t -= p.ww; if (t <= 0) return p.c; } return pool[0].c;
  }
  // tre pezzi nuovi: almeno uno deve sempre entrare, e cerco di non dare tre pezzi impossibili
  function deal(s) {
    let best3 = null, bestOk = -1;
    for (let tries = 0; tries < 30; tries++) {
      const set = [0, 1, 2].map(() => ({ c: pickShape(s), col: Math.floor(Math.random() * NCOL) }));
      const ok = set.filter((p) => canPlace(s.board, p.c)).length;
      if (ok > bestOk) { best3 = set; bestOk = ok; } if (ok >= 2 && (ok === 3 || Math.random() < 0.6)) break;
    }
    return best3;
  }

  // arriva la mano che si vedeva già: i pezzi non si cambiano di nascosto. Paracadute: se non ne entra nessuno (1 partita su 100) uno si scambia, e si dice.
  function avanti() {
    st.tray = st.dopo; const t = performance.now();
    if (!st.tray.some((p) => canPlace(st.board, p.c)) && st.board.some((r) => r.some((v) => v < 0))) {
      let c = null; for (let q = 0; q < 200 && !c; q++) { const k = pickShape(st); if (canPlace(st.board, k)) c = k; }
      st.tray[1] = { c: c || [[0, 0]], col: st.tray[1].col }; texts.push({ s: '🎁 Pezzo di scorta!', x: W / 2, y: by + cell * 5, c: '#7dfcff', size: cell * 0.55, t0: t + 200, d: 1800 });
    }
    st.dopo = deal(st); st.tray.forEach((x) => (x.born = t + 60)); st.dopo.forEach((x) => (x.born = t + 160));
  }

  st = load() || fresh(); if (!Array.isArray(st.dopo) || st.dopo.length !== 3) st.dopo = deal(st); // partite lasciate a metà prima dell'anteprima

  /* ---------- disegno ---------- */
  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2.5); W = root.clientWidth; H = root.clientHeight - 64;
    cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
    const size = Math.min(W - (PORTO ? 80 : 28), PORTO ? H * 8 / 15.9 : H * 8 / 14, 520); // sotto devono starci il vassoio e la mano dopo
    cell = Math.floor(size / N); bx = Math.round((W - cell * N) / 2); by = Math.round(Math.max(PORTO ? cell * 2.2 : 10, (H - cell * N - cell * 5.8) / 2.2));
    trayY = by + cell * N + cell * 0.7; dopoY = trayY + cell * 3.3; slotW = Math.min(W / 3, cell * N / 3 + 20);
  }
  function block(x, y, s, col, a = 1, scale = 1) {
    if (PORTO) return PT.container(ctx, rr, x, y, s, col, a, scale);
    const [base, light, dark] = COLORS[col], r = s * 0.18, pad = s * 0.04, k = s * (1 - scale) / 2;
    x += pad + k; y += pad + k; s = (s - pad * 2) * scale; ctx.globalAlpha = a;
    ctx.fillStyle = dark; rr(x, y + s * 0.06, s, s, r); ctx.fill();
    const g = ctx.createLinearGradient(x, y, x, y + s); g.addColorStop(0, light); g.addColorStop(0.45, base); g.addColorStop(1, base);
    ctx.fillStyle = g; rr(x, y, s, s * 0.94, r); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.45)'; rr(x + s * 0.14, y + s * 0.1, s * 0.72, s * 0.16, s * 0.08); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.25)'; rr(x + s * 0.12, y + s * 0.12, s * 0.14, s * 0.55, s * 0.07); ctx.fill();
    ctx.globalAlpha = 1;
  }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  const pieceSize = (c) => [Math.max(...c.map((p) => p[0])) + 1, Math.max(...c.map((p) => p[1])) + 1];
  function ghostAt() {
    if (!drag) return null;
    const p = st.tray[drag.i], [pw, ph] = pieceSize(p.c);
    const gx = Math.round((drag.x - (pw * cell) / 2 - bx) / cell), gy = Math.round((drag.y - (ph * cell) / 2 - by) / cell);
    return fits(st.board, p.c, gx, gy) ? { gx, gy } : null;
  }
  function wouldClear(c, gx, gy) {
    const b = st.board.map((r) => r.slice()); c.forEach(([x, y]) => (b[gy + y][gx + x] = 9));
    const rows = [], cols = []; for (let i = 0; i < N; i++) { if (b[i].every((v) => v >= 0)) rows.push(i); if (b.every((r) => r[i] >= 0)) cols.push(i); }
    return { rows, cols };
  }
  function draw(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
    const sx = shake ? (Math.random() - 0.5) * shake : 0, sy = shake ? (Math.random() - 0.5) * shake : 0; ctx.translate(sx, sy);
    // griglia (o il molo del porto)
    if (PORTO) { PT.sfondo(ctx, W, H, t, by); PT.molo(ctx, rr, bx, by, cell, N); }
    else {
      ctx.fillStyle = 'rgba(10,14,40,.55)'; rr(bx - 8, by - 8, cell * N + 16, cell * N + 16, 18); ctx.fill();
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { ctx.fillStyle = (x + y) % 2 ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.09)'; rr(bx + x * cell + 2, by + y * cell + 2, cell - 4, cell - 4, cell * 0.16); ctx.fill(); }
    }
    const gh = ghostAt(), hl = gh ? wouldClear(st.tray[drag.i].c, gh.gx, gh.gy) : null;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const v = st.board[y][x]; if (v < 0) continue;
      const pk = pops.get(y * N + x), sc = pk ? 1 + Math.sin(Math.min(1, (t - pk) / 220) * Math.PI) * 0.12 : 1;
      const lit = hl && (hl.rows.includes(y) || hl.cols.includes(x));
      block(bx + x * cell, by + y * cell, cell, lit ? st.tray[drag.i].col : v, 1, sc);
      if (lit) { ctx.fillStyle = `rgba(255,255,255,${0.18 + Math.sin(t / 90) * 0.1})`; rr(bx + x * cell + 3, by + y * cell + 3, cell - 6, cell - 6, cell * 0.16); ctx.fill(); }
    }
    if (gh) {
      const p = st.tray[drag.i]; p.c.forEach(([x, y]) => block(bx + (gh.gx + x) * cell, by + (gh.gy + y) * cell, cell, p.col, 0.35));
      if (hl) [...hl.rows.map((r) => [0, r, N, 1]), ...hl.cols.map((c) => [c, 0, 1, N])].forEach(([x, y, w, h]) => { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 2; rr(bx + x * cell + 1, by + y * cell + 1, w * cell - 2, h * cell - 2, cell * 0.2); ctx.stroke(); });
    }
    if (PORTO) { if (!carr.x) carr.x = bx + cell * N; PT.gru(ctx, bx, by, cell, N, lavori, t, carr);
      // la banchina dove arrivano i container nuovi
      const bY = trayY + cell * 0.2; ctx.fillStyle = 'rgba(30,24,20,.55)'; rr(bx - 12, bY, cell * N + 24, cell * 2.9, 10); ctx.fill();
      ctx.strokeStyle = 'rgba(242,194,48,.7)'; ctx.setLineDash([10, 8]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx - 4, bY + cell * 2.75); ctx.lineTo(bx + cell * N + 4, bY + cell * 2.75); ctx.stroke(); ctx.setLineDash([]); }
    // vassoio
    st.tray.forEach((p, i) => {
      if (!p || (drag && drag.i === i)) return;
      const [pw, ph] = pieceSize(p.c), s = Math.min(cell * 0.56, (slotW - 16) / pw, (cell * 3) / ph), cx = W / 2 + (i - 1) * slotW, cy = trayY + cell * 1.6;
      const ok = canPlace(st.board, p.c), bob = p.born ? Math.max(0, 1 - (t - p.born) / 350) : 0;
      p.c.forEach(([x, y]) => block(cx - (pw * s) / 2 + x * s, cy - (ph * s) / 2 + y * s + bob * 60, s, ok ? p.col : 8, ok ? 1 - bob * 0.6 : 0.45));
    });
    // 👀 la mano dopo, in piccolo
    { const h = cell * 1.55, w = cell * N + 16, x0 = bx - 8; ctx.fillStyle = PORTO ? 'rgba(30,24,20,.55)' : 'rgba(10,14,40,.45)'; rr(x0, dopoY, w, h, cell * 0.3); ctx.fill();
      const fs = Math.max(9, cell * 0.24); ctx.font = `800 ${fs}px system-ui,sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = PORTO ? '#f2c230' : 'rgba(255,255,255,.75)'; ctx.fillText('DOPO', x0 + cell * 0.3, dopoY + h / 2); ctx.textBaseline = 'alphabetic';
      const sx0 = x0 + cell * 0.45 + fs * 2.9, sw = (x0 + w - sx0 - cell * 0.15) / 3;
      st.dopo.forEach((p, i) => { const [pw, ph] = pieceSize(p.c), s = Math.min(cell * 0.36, (sw - 8) / pw, (h - 10) / ph), bob = p.born ? Math.min(1, Math.max(0, 1 - (t - p.born) / 350)) : 0;
        p.c.forEach(([x, y]) => block(sx0 + sw * (i + 0.5) - (pw * s) / 2 + x * s, dopoY + h / 2 - (ph * s) / 2 + y * s + bob * 20, s, p.col, 0.85 * (1 - bob))); }); }
    if (drag) { const p = st.tray[drag.i], [pw, ph] = pieceSize(p.c); p.c.forEach(([x, y]) => block(drag.x - (pw * cell) / 2 + x * cell, drag.y - (ph * cell) / 2 + y * cell, cell, p.col, 0.95)); }
    // schegge e scritte
    fx.forEach((f) => { ctx.globalAlpha = Math.max(0, f.life); ctx.fillStyle = f.c; ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.r); ctx.fillRect(-f.s / 2, -f.s / 2, f.s, f.s); ctx.restore(); });
    ctx.globalAlpha = 1;
    texts.forEach((tx) => { const k = (t - tx.t0) / tx.d; ctx.globalAlpha = Math.max(0, 1 - k * k); ctx.font = `900 ${tx.size * (1 + Math.sin(Math.min(1, k * 4) * Math.PI) * 0.15)}px system-ui,sans-serif`; ctx.textAlign = 'center';
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(20,10,50,.65)'; ctx.strokeText(tx.s, tx.x, tx.y - k * 50); ctx.fillStyle = tx.c; ctx.fillText(tx.s, tx.x, tx.y - k * 50); });
    ctx.globalAlpha = 1; ctx.setTransform(1, 0, 0, 1, 0, 0);
  }
  function loop(t) {
    const dt = Math.min(0.05, (t - last) / 1000); last = t;
    fx.forEach((f) => { f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 1400 * dt; f.r += f.vr * dt; f.life -= dt * 1.3; }); fx = fx.filter((f) => f.life > 0);
    texts = texts.filter((x) => t - x.t0 < x.d); lavori = lavori.filter((L) => t - L.t0 < 1250); shake = Math.max(0, shake - dt * 40);
    draw(t); if (!dead) raf = requestAnimationFrame(loop);
  }

  /* ---------- mosse ---------- */
  function place(i, gx, gy) {
    const p = st.tray[i], t = performance.now();
    p.c.forEach(([x, y]) => { st.board[gy + y][gx + x] = p.col; pops.set((gy + y) * N + gx + x, t); });
    st.tray[i] = null; st.moves++; let pts = p.c.length;
    if (PORTO) PT.suoni.posa(p.c.length); else beep(330 + p.c.length * 40, 0.06, 'triangle', 0.05); navigator.vibrate?.(8);
    const rows = [], cols = []; for (let k = 0; k < N; k++) { if (st.board[k].every((v) => v >= 0)) rows.push(k); if (st.board.every((r) => r[k] >= 0)) cols.push(k); }
    const L = rows.length + cols.length;
    if (L) {
      st.combo = st.left > 0 ? st.combo + 1 : 1; st.left = 3;
      const mult = Math.min(st.combo, 10), base = [0, 100, 300, 600, 1000, 1500, 2100, 2800][Math.min(L, 7)];
      const gain = base * mult; pts += gain;
      const cells = new Set(); rows.forEach((r) => { for (let x = 0; x < N; x++) cells.add(r * N + x); }); cols.forEach((c) => { for (let y = 0; y < N; y++) cells.add(y * N + c); });
      // 🏗️ porto: la gru scende su ogni riga/colonna e si porta via i container
      if (PORTO) { const presi = new Set(); [...rows.map((i) => ['r', i]), ...cols.map((i) => ['c', i])].forEach(([tipo, idx], j) => {
        const celle = []; for (let q = 0; q < N; q++) { const x = tipo === 'r' ? q : idx, y = tipo === 'r' ? idx : q, kk = y * N + x; if (presi.has(kk)) continue; presi.add(kk); celle.push({ x, y, col: st.board[y][x] }); }
        lavori.push({ tipo, idx, celle, t0: t + j * 160, disegna: (xx, yy, col, a, seme) => PT.container(ctx, rr, xx, yy, cell, col, a, 1, seme) }); });
        PT.suoni.gancio(); PT.suoni.argano(); if (st.combo >= 2 || L >= 3) PT.suoni.sirena(); if (Math.random() < 0.35) PT.suoni.gabbiano(0.6); }
      [...cells].forEach((k, j) => { const x = k % N, y = (k / N) | 0, col = (PORTO ? PT.CONT : COLORS)[st.board[y][x]][0];
        if (!PORTO || j % 3 === 0) for (let q = 0; q < (PORTO ? 2 : 5); q++) fx.push({ x: bx + x * cell + cell / 2, y: by + y * cell + cell / 2, vx: (Math.random() - 0.5) * 520, vy: -200 - Math.random() * 420, vr: (Math.random() - 0.5) * 12, r: 0, s: cell * (0.18 + Math.random() * 0.2), c: col, life: 1 + Math.random() * 0.4 });
        st.board[y][x] = -1; });
      const midY = by + ((rows.length ? rows.reduce((a, b) => a + b, 0) / rows.length : N / 2) + 0.5) * cell;
      texts.push({ s: `+${gain.toLocaleString('it-IT')}`, x: W / 2, y: midY, c: '#fff', size: cell * 0.7, t0: t, d: 1000 });
      const word = L >= 4 ? 'FANTASTICO!' : L === 3 ? 'SUPER!' : L === 2 ? 'Ottimo!' : st.combo >= 3 ? 'Bravo!' : '';
      if (word) texts.push({ s: word, x: W / 2, y: midY - cell * 0.9, c: '#ffe066', size: cell * 0.62, t0: t + 80, d: 1100 });
      if (st.combo >= 2) { comboEl.textContent = `COMBO ×${st.combo}`; comboEl.classList.remove('on'); void comboEl.offsetWidth; comboEl.classList.add('on'); }
      shake = Math.min(16, 4 + L * 3); navigator.vibrate?.(L > 1 ? [20, 30, 30] : 18);
      if (!PORTO) { [0, 1, 2, 3].slice(0, 1 + Math.min(3, L)).forEach((k) => beep(520 + k * 140 + st.combo * 30, 0.12, 'square', 0.04, 200, k * 0.07)); noise(0.18, 0.04); }
      if (st.board.every((r) => r.every((v) => v < 0))) { if (PORTO) { PT.suoni.sirena(); PT.suoni.gabbiano(0.4); PT.suoni.gabbiano(1); } pts += 1500; texts.push({ s: 'PERFETTO! +1.500', x: W / 2, y: by + cell * 2, c: '#7dfcff', size: cell * 0.7, t0: t + 300, d: 1600 }); [0, 1, 2, 3, 4].forEach((k) => beep(660 + k * 110, 0.15, 'triangle', 0.05, 0, k * 0.09)); navigator.vibrate?.([30, 40, 30, 40, 60]); }
    } else if (st.left > 0 && --st.left === 0) st.combo = 0;
    st.score += pts; scoreEl.textContent = st.score.toLocaleString('it-IT'); scoreEl.parentElement.classList.remove('bump'); void scoreEl.offsetWidth; scoreEl.parentElement.classList.add('bump');
    if (st.score > best) { if (best > 0 && !st.recordShown) { st.recordShown = true; texts.push({ s: '🏆 NUOVO RECORD!', x: W / 2, y: by + cell * 4, c: '#ffd23f', size: cell * 0.6, t0: t + 500, d: 1800 }); } bestEl.textContent = st.score.toLocaleString('it-IT'); }
    if (st.tray.every((x) => !x)) { avanti(); beep(440, 0.05, 'sine', 0.03); }
    save();
    if (!st.tray.some((x) => x && canPlace(st.board, x.c))) setTimeout(gameOver, 700);
  }
  function gameOver() {
    if (over) return; over = true; localStorage.removeItem(SAVE);
    const rec = st.score > best; [440, 370, 300, 220].forEach((f, k) => beep(f, 0.18, 'sawtooth', 0.04, -40, k * 0.14)); navigator.vibrate?.([40, 60, 40]);
    // la griglia si spegne riga per riga
    let row = 0; const fade = setInterval(() => { if (row >= N) { clearInterval(fade); panel(); return; } for (let x = 0; x < N; x++) if (st.board[row][x] >= 0) st.board[row][x] = 8; row++; beep(180 + row * 10, 0.04, 'sine', 0.02); }, 70);
    function panel() {
      const p = document.createElement('div'); p.className = 'bk-over';
      p.innerHTML = `<div class="bk-card"><div class="bk-ico">${rec ? '🏆' : PORTO ? '🚢' : '🟦'}</div><h2>${rec ? 'Nuovo record!' : PORTO ? 'Molo pieno!' : 'Fine partita'}</h2><div class="bk-final">${st.score.toLocaleString('it-IT')}</div><p>${rec ? 'Hai battuto il tuo record: finisce nella classifica della cerchia!' : `Il tuo record è ${best.toLocaleString('it-IT')}`}</p><button class="btn block bk-again">🔄 Rigioca</button><button class="btn plain block bk-out">Esci</button></div>`;
      root.append(p); p.querySelector('.bk-again').onclick = () => { p.remove(); restart(); }; p.querySelector('.bk-out').onclick = close;
    }
    const sc = st.score; if (rec) best = sc; onEnd?.(sc, rec);
  }
  function restart() { over = false; st = fresh(); st.tray.forEach((x) => (x.born = performance.now())); scoreEl.textContent = '0'; bestEl.textContent = best.toLocaleString('it-IT'); save(); }

  /* ---------- tocco ---------- */
  const pos = (e) => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener('pointerdown', (e) => {
    if (over) return; const [x, y] = pos(e); if (y < trayY - 10 || y > dopoY + 4) return;
    const i = Math.max(0, Math.min(2, Math.floor((x - (W / 2 - slotW * 1.5)) / slotW))); if (!st.tray[i]) return;
    const lift = cell * (pieceSize(st.tray[i].c)[1] / 2 + 1.3);
    drag = { i, x, y: y - lift, lift, oy: y }; cv.setPointerCapture(e.pointerId); beep(600, 0.03, 'sine', 0.03); navigator.vibrate?.(5);
  });
  cv.addEventListener('pointermove', (e) => { if (!drag) return; const [x, y] = pos(e); drag.x = x; drag.y = y - drag.lift; });
  const up = () => { if (!drag) return; const g = ghostAt(), i = drag.i; drag = null; if (g) place(i, g.gx, g.gy); else beep(200, 0.06, 'sine', 0.03); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => (drag = null));

  function close() { dead = true; cancelAnimationFrame(raf); removeEventListener('resize', resize); root.remove(); document.body.style.overflow = ''; onClose?.(); }
  root.querySelector('.bk-x').onclick = close;
  root.querySelector('.bk-snd').onclick = (e) => { audio.on = !audio.on; localStorage.setItem('retro-audio', audio.on ? '1' : '0'); e.currentTarget.textContent = audio.on ? '🔊' : '🔇'; };
  addEventListener('resize', resize); resize();
  scoreEl.textContent = st.score.toLocaleString('it-IT'); if (st.score > best) bestEl.textContent = st.score.toLocaleString('it-IT');
  [...st.tray, ...st.dopo].forEach((x) => x && (x.born = performance.now()));
  if (!st.tray.some((x) => x && canPlace(st.board, x.c))) setTimeout(gameOver, 600);
  raf = requestAnimationFrame(loop);
  window.__bk = { get st() { return st; }, geo: () => ({ cell, bx, by, trayY, slotW, W, H, dopoY }), place, avanti }; // per i test automatici
}

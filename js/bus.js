// 🚌 Ingorgo di Bus (originale Chiacchiere, ispirato ai "bus jam"): tocca i mezzi per farli uscire dal parcheggio,
// vanno nelle piazzole e caricano i passeggeri del loro colore. Livelli infiniti, sempre risolvibili.
const COLORS = ['#ff4d4d', '#ffc21a', '#2f80ed', '#27ae60', '#9b51e0', '#ff8a1f', '#ff5fa2', '#00bcd4'];
const DIR = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
const CAP = { 2: 4, 3: 6 };
function rng(seed) { let s = seed | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------------- generatore (risolvibile per costruzione) ---------------- */
export function makeLevel(level) {
  const r = rng(level * 7919 + 13);
  const W = Math.min(9, 6 + Math.floor(level / 6)), H = Math.min(12, 7 + Math.floor(level / 4));
  const want = Math.min(34, 5 + Math.floor(level * 1.1));
  const nColors = Math.min(COLORS.length, 3 + Math.floor(level / 4));
  const occ = Array.from({ length: H }, () => new Array(W).fill(-1));
  const veh = [];
  let tries = 0;
  while (veh.length < want && tries++ < 6000) {
    const len = r() < Math.min(0.55, 0.15 + level * 0.02) ? 3 : 2;
    const horiz = r() < 0.5, dir = horiz ? (r() < 0.5 ? 'l' : 'r') : (r() < 0.5 ? 'u' : 'd');
    const x = Math.floor(r() * (horiz ? W - len + 1 : W)), y = Math.floor(r() * (horiz ? H : H - len + 1));
    const cells = Array.from({ length: len }, (_, k) => (horiz ? [x + k, y] : [x, y + k]));
    if (cells.some(([cx, cy]) => occ[cy][cx] >= 0)) continue;
    // la strada fino al bordo deve essere libera dai mezzi già messi: così togliendoli al contrario si risolve sempre
    const [dx, dy] = DIR[dir];
    const front = dir === 'r' || dir === 'd' ? cells[len - 1] : cells[0];
    let px = front[0] + dx, py = front[1] + dy, ok = true;
    while (px >= 0 && py >= 0 && px < W && py < H) { if (occ[py][px] >= 0) { ok = false; break; } px += dx; py += dy; }
    if (!ok) continue;
    const id = veh.length;
    cells.forEach(([cx, cy]) => (occ[cy][cx] = id));
    veh.push({ id, x, y, len, horiz, dir, color: Math.floor(r() * nColors), cap: CAP[len] });
  }
  // ordine di uscita possibile: al contrario dell'inserimento. La fila segue quell'ordine, un po' mescolata a coppie.
  const order = veh.map((v) => v.id).reverse();
  const queue = [];
  const mix = level < 12 ? 2 : 3; // più avanti si mescolano i passeggeri di 3 mezzi: serve più strategia
  for (let i = 0; i < order.length; i += mix) {
    const chunk = [];
    for (const id of order.slice(i, i + mix)) for (let k = 0; k < veh[id].cap; k++) chunk.push(veh[id].color);
    for (let k = chunk.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [chunk[k], chunk[j]] = [chunk[j], chunk[k]]; }
    queue.push(...chunk);
  }
  return { W, H, veh, queue, slots: 5 };
}

/* ---------------- gioco ---------------- */
export function startBus({ level: startLevel = 1, onWin, onClose, skin = null }) {
  const TSP = skin === 'trieste' ? import('./bus-trieste.js?v=168') : null; let TS = null;
  const root = document.createElement('div');
  root.className = 'bus-root';
  root.innerHTML = `<div class="bus-top"><button class="topo-x" aria-label="Chiudi">✕</button><div class="bus-title"><b>🚌 Ingorgo di Bus</b><span></span></div>
    <button class="topo-x" aria-label="Ricomincia">↻</button></div><div class="bus-stage"><canvas></canvas></div>
    <div class="bus-bar"><button class="btn small ghost" data-extra>➕ Piazzola extra</button><span class="bus-left"></span></div>`;
  document.body.append(root); document.body.style.overflow = 'hidden';
  const [btnX, btnR] = root.querySelectorAll('.topo-x');
  const canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d');
  const titleSpan = root.querySelector('.bus-title span'), leftEl = root.querySelector('.bus-left'), extraBtn = root.querySelector('[data-extra]');
  let level = startLevel, L, board, parked, queue, anims, flying, extraUsed, over, raf = 0, CW = 0, CH = 0, dpr = 1;
  let geo = {};

  function load(lv) {
    level = lv; L = makeLevel(lv);
    board = L.veh.map((v) => ({ ...v, gone: false, shake: 0 }));
    parked = new Array(L.slots).fill(null); queue = L.queue.slice(); anims = []; flying = []; extraUsed = false; over = false;
    titleSpan.textContent = `Livello ${lv}`; extraBtn.disabled = false; extraBtn.textContent = '➕ Piazzola extra';
    layout(); updateLeft();
  }
  function layout() {
    if (!L) return;
    dpr = window.devicePixelRatio || 1;
    const stage = root.querySelector('.bus-stage');
    CW = Math.min(stage.clientWidth, 520); CH = stage.clientHeight;
    canvas.width = CW * dpr; canvas.height = CH * dpr; canvas.style.width = CW + 'px'; canvas.style.height = CH + 'px';
    const qH = Math.min(150, CH * 0.2), sH = Math.min(78, CH * 0.11);
    const top = qH + sH + 34, cell = Math.min((CW - 20) / L.W, (CH - top - 10) / L.H);
    geo = { qH, sH, slotY: qH + 14, cell, bx: (CW - cell * L.W) / 2, by: top + Math.max(0, (CH - top - 10 - cell * L.H) / 2) };
    makeDecor();
    if (TS) { TS.layout(CW, CH, geo, level, L, dpr); TS.arredo(decor, level); }
  }
  const updateLeft = () => { leftEl.textContent = `👥 ${queue.length} in fila`; };

  /* ---- regole ---- */
  function pathFree(v) {
    const [dx, dy] = DIR[v.dir], cells = vehCells(v);
    const front = v.dir === 'r' || v.dir === 'd' ? cells[cells.length - 1] : cells[0];
    let px = front[0] + dx, py = front[1] + dy;
    while (px >= 0 && py >= 0 && px < L.W && py < L.H) {
      if (board.some((o) => !o.gone && o !== v && vehCells(o).some(([cx, cy]) => cx === px && cy === py))) return false;
      px += dx; py += dy;
    }
    return true;
  }
  const vehCells = (v) => Array.from({ length: v.len }, (_, k) => (v.horiz ? [v.x + k, v.y] : [v.x, v.y + k]));
  function tap(v) {
    if (over || v.gone || v.moving) return;
    if (!pathFree(v)) { v.shake = 1; v.flash = 1; navigator.vibrate?.([15, 30, 15]); TS?.suono('clacson'); return; }
    const slot = parked.findIndex((s) => s === null);
    if (slot < 0) { toastMsg(TS ? TS.testi.piazzole : 'Piazzole piene! 🅿️'); return; }
    parked[slot] = { color: v.color, cap: v.cap, seats: 0, arriving: true, len: v.len, leaving: 0 };
    v.moving = true; v.t = 0; v.slot = slot; TS?.suono(v.len === 3 ? 'tram' : 'bus');
    navigator.vibrate?.(10);
  }
  function boardStep() {
    // il primo della fila sale sul primo bus del suo colore con posto libero
    if (!queue.length || flying.length > 2) return;
    const c = queue[0];
    const i = parked.findIndex((p) => p && !p.arriving && !p.leaving && p.color === c && p.seats + (p.pending || 0) < p.cap);
    if (i < 0) return checkLose();
    queue.shift(); parked[i].pending = (parked[i].pending || 0) + 1; updateLeft();
    flying.push({ c, to: i, t: 0 });
  }
  function checkLose() {
    // aspetto che tutto sia fermo: omini in volo, bus in arrivo, bus pieni che stanno per partire o che partono
    if (over || flying.length || board.some((v) => v.moving) || parked.some((p) => p && (p.arriving || p.leaving || p.pending > 0 || p.seats >= p.cap || (p.inT ?? 1) < 1))) return;
    if (!queue.length) return;
    const c = queue[0];
    if (parked.every((p) => p !== null) && !parked.some((p) => p.color === c && p.seats < p.cap)) lose();
  }
  function lose() {
    over = true;
    sheet(...(TS ? TS.testi.piene : ['😵 Piazzole piene!', 'Nessun mezzo del colore giusto per chi è in fila.']), [
      !extraUsed ? ['➕ Usa la piazzola extra', () => { over = false; useExtra(); }] : null,
      ['🔁 Riprova il livello', () => load(level)]]);
  }
  function win() {
    over = true; navigator.vibrate?.([20, 40, 20]);
    onWin?.(level + 1); confetti(); TS?.suono('vince');
    setTimeout(() => sheet(TS ? TS.testi.vinto[0] : '🎉 Livello superato!', TS ? TS.testi.vinto[1](level) : `Tutti a bordo! Livello ${level} completato.`, [['▶️ Livello ' + (level + 1), () => { parts = []; load(level + 1); }]]), 1100);
  }
  function useExtra() {
    if (extraUsed) return;
    extraUsed = true; parked.push(null); L.slots++; extraBtn.disabled = true; extraBtn.textContent = 'Piazzola extra usata';
  }
  extraBtn.onclick = () => useExtra();

  /* ---- disegno e animazioni ---- */
  const ANG = { u: 0, r: Math.PI / 2, d: Math.PI, l: -Math.PI / 2 };
  const SKIN = ['#f6d1b1', '#e9b68e', '#c98d5f', '#8d5a3b', '#fbe0c8', '#d9a57c'];
  const HAIR = ['#4a3326', '#1f1a17', '#c8893b', '#7a4a24', '#e8c36a'];
  let parts = [], decor = [], time = 0;
  function puff(x, y, n = 6, color = 'rgba(255,255,255,.85)') { for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - 0.5) * 50, vy: (Math.random() - 0.5) * 50 - 12, life: 0.8, size: 2 + Math.random() * 3, color, kind: 'puff' }); }
  function confetti() { for (let i = 0; i < 110; i++) parts.push({ x: CW / 2 + (Math.random() - 0.5) * 80, y: CH * 0.5, vx: (Math.random() - 0.5) * 560, vy: -Math.random() * 560 - 140, life: 1.8, size: 4 + Math.random() * 4, color: COLORS[i % COLORS.length], kind: 'conf', rot: Math.random() * 6 }); }
  function stars(x, y) { for (let i = 0; i < 12; i++) { const an = (i / 12) * 6.283; parts.push({ x, y, vx: Math.cos(an) * 130, vy: Math.sin(an) * 130, life: 0.9, size: 3.2, color: '#fff3a0', kind: 'star' }); } }
  function slotRect(i) {
    const n = parked.length, gap = 6, w = Math.min(62, (CW - 20 - gap * (n - 1)) / n), total = n * w + (n - 1) * gap;
    return { x: (CW - total) / 2 + i * (w + gap), y: geo.slotY, w, h: geo.sH };
  }
  function queuePos(k) {
    // la fila serpeggia sul marciapiede, il primo in basso a sinistra (vicino alle piazzole)
    const per = Math.max(8, Math.floor((CW - 70) / 22)), row = Math.floor(k / per), col = k % per;
    const sz = Math.min(20, (CW - 70) / per);
    const x = 18 + (row % 2 === 0 ? col : per - 1 - col) * sz + sz / 2, y = geo.qH - 14 - row * (sz + 5);
    return { x, y, r: sz * 0.42 };
  }
  function makeDecor() {
    const r = rng(level * 31 + 7), out = [];
    const res = [[0, 0, CW, geo.qH + 8], [0, geo.slotY - 12, CW, geo.sH + 24], [geo.bx - 12, geo.by - 12, geo.cell * L.W + 24, geo.cell * L.H + 24]];
    const free = (x, y, rr) => res.every(([rx, ry, rw, rh]) => x + rr < rx || x - rr > rx + rw || y + rr < ry || y - rr > ry + rh) && x > rr && x < CW - rr && y < CH - rr / 2;
    for (let i = 0; i < 160; i++) { const x = r() * CW, y = r() * CH; if (free(x, y, 2)) out.push({ k: 'tuft', x, y }); }
    for (let i = 0; i < 80 && out.filter((d) => d.k !== 'tuft').length < 14; i++) {
      const rr = 9 + r() * 8, x = r() * CW, y = r() * CH;
      if (!free(x, y, rr) || out.some((d) => d.k !== 'tuft' && Math.hypot(d.x - x, d.y - y) < d.rr + rr + 2)) continue;
      out.push({ k: r() < 0.65 ? 'tree' : 'bush', x, y, rr, c: r() < 0.25 ? ['#ff7aa8', '#ffd23f', '#ffffff'][Math.floor(r() * 3)] : null });
    }
    decor = out;
  }
  function roundRect(x, y, w, h, rr, fillC, stroke) { ctx.beginPath(); ctx.roundRect(x, y, w, h, rr); ctx.fillStyle = fillC; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); } }
  function shade(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; r = Math.round(r * k); g = Math.round(g * k); b = Math.round(b * k); return `rgb(${Math.min(255, r)},${Math.min(255, g)},${Math.min(255, b)})`; }
  function drawPerson(x, y, s, c, k) {
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x, y + s * 1.05, s * 0.8, s * 0.28, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.roundRect(x - s * 0.72, y - s * 0.15, s * 1.44, s * 1.2, s * 0.55); ctx.fillStyle = c; ctx.fill();
    ctx.strokeStyle = shade(c, 0.7); ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y - s * 0.55, s * 0.5, 0, 7); ctx.fillStyle = SKIN[k % SKIN.length]; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y - s * 0.62, s * 0.52, Math.PI * 1.02, Math.PI * 1.98); ctx.fillStyle = HAIR[(k * 7) % HAIR.length]; ctx.fill();
  }
  function drawBus(cx, cy, Lp, Wd, dir, color, o = {}) {
    const col = COLORS[color];
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ANG[dir]); ctx.globalAlpha = o.alpha ?? 1;
    const x = -Wd / 2, y = -Lp / 2, r = Math.min(Wd * 0.3, 9);
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.roundRect(x + 2, y + 4, Wd, Lp, r); ctx.fill();
    ctx.fillStyle = '#20242a';
    for (const fy of [y + Lp * 0.14, y + Lp * 0.76]) for (const fx of [x - 2, x + Wd - 3]) { ctx.beginPath(); ctx.roundRect(fx, fy, 5, Lp * 0.11, 2); ctx.fill(); }
    const gr = ctx.createLinearGradient(x, 0, x + Wd, 0); gr.addColorStop(0, shade(col, 0.75)); gr.addColorStop(0.45, col); gr.addColorStop(1, shade(col, 0.8));
    ctx.fillStyle = gr; ctx.beginPath(); ctx.roundRect(x, y, Wd, Lp, r); ctx.fill(); ctx.strokeStyle = shade(col, 0.55); ctx.lineWidth = 1.2; ctx.stroke();
    // parabrezza con riflesso
    ctx.fillStyle = '#26384a'; ctx.beginPath(); ctx.roundRect(x + Wd * 0.12, y + Lp * 0.045, Wd * 0.76, Lp * 0.13, [r * 0.8, r * 0.8, 3, 3]); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.moveTo(x + Wd * 0.2, y + Lp * 0.16); ctx.lineTo(x + Wd * 0.38, y + Lp * 0.06); ctx.lineTo(x + Wd * 0.5, y + Lp * 0.06); ctx.lineTo(x + Wd * 0.32, y + Lp * 0.16); ctx.fill();
    ctx.fillStyle = '#fff4a8'; for (const fx of [0.2, 0.8]) { ctx.beginPath(); ctx.arc(x + Wd * fx, y + 2, Math.max(1.4, Wd * 0.06), 0, 7); ctx.fill(); }
    // tetto e finestrini laterali
    const rx = x + Wd * 0.17, ry = y + Lp * 0.22, rw = Wd * 0.66, rh = Lp * 0.7;
    ctx.fillStyle = shade(col, 1.2); ctx.beginPath(); ctx.roundRect(rx, ry, rw, rh, r * 0.6); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(rx + rw * 0.1, ry + 3, rw * 0.12, rh - 6);
    ctx.fillStyle = 'rgba(28,42,58,.8)';
    const nw = Math.max(2, Math.round(rh / 13)), step = (rh - 4) / nw;
    for (let k = 0; k < nw; k++) { const wy = ry + 2 + k * step; ctx.fillRect(x + Wd * 0.04, wy, Wd * 0.09, step - 2.5); ctx.fillRect(x + Wd * 0.87, wy, Wd * 0.09, step - 2.5); }
    ctx.fillStyle = '#ff5a4a'; for (const fx of [0.14, 0.86]) ctx.fillRect(x + Wd * fx - 2, y + Lp - 3, 4, 2);
    if (o.seats) {
      const { n, cap } = o.seats, rows = cap / 2, sr = Math.min(rw / 5, rh / (rows * 2.5));
      for (let k = 0; k < cap; k++) {
        const sx = rx + rw * (k % 2 ? 0.72 : 0.28), sy = ry + rh * ((Math.floor(k / 2) + 0.5) / rows);
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0, 7);
        if (k < n) { ctx.fillStyle = SKIN[k % SKIN.length]; ctx.fill(); ctx.beginPath(); ctx.arc(sx, sy - sr * 0.15, sr, Math.PI * 1.05, Math.PI * 1.95); ctx.fillStyle = HAIR[(k * 7) % HAIR.length]; ctx.fill(); }
        else { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fill(); }
      }
    } else {
      ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = Math.max(2.2, Wd * 0.11); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const s2 = Wd * 0.2, ay = ry + Math.min(rh * 0.35, Wd * 0.45);
      ctx.beginPath(); ctx.moveTo(-s2, ay + s2 * 0.7); ctx.lineTo(0, ay - s2 * 0.3); ctx.lineTo(s2, ay + s2 * 0.7); ctx.stroke();
    }
    if (o.flash) { ctx.fillStyle = `rgba(255,40,40,${o.flash * 0.45})`; ctx.beginPath(); ctx.roundRect(x, y, Wd, Lp, r); ctx.fill(); }
    ctx.restore();
  }
  function stepFx(dt) {
    time += dt;
    for (const p of parts) {
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'conf') { p.vy += 700 * dt; p.vx *= 0.99; p.rot += dt * 8; p.life -= dt * 0.6; }
      else if (p.kind === 'puff') { p.vx *= 0.94; p.vy *= 0.94; p.size += dt * 6; p.life -= dt * 2; }
      else { p.vx *= 0.92; p.vy *= 0.92; p.life -= dt * 1.4; }
    }
    parts = parts.filter((p) => p.life > 0 && p.y < CH + 40);
    parked.forEach((p) => { if (p && p.inT != null && p.inT < 1) p.inT = Math.min(1, p.inT + dt * 3.2); });
    for (const v of board) if (v.flash) v.flash = Math.max(0, v.flash - dt * 2.5);
  }
  function frame(now) {
    const dt = Math.min(0.05, (now - (frame.last || now)) / 1000); frame.last = now;
    for (const v of board) {
      if (v.shake) v.shake = Math.max(0, v.shake - dt * 3);
      if (v.moving) {
        v.t += dt * 2.4;
        if (v.t >= 1) { v.moving = false; v.gone = true; const p = parked[v.slot]; if (p) { p.arriving = false; p.inT = 0; } }
      }
    }
    parked.forEach((p, i) => {
      if (!p) return;
      if (p.leaving) { p.leaving += dt * 1.6; if (p.leaving >= 1) parked[i] = null; }
      else if (p.seats >= p.cap && !(p.pending > 0) && (p.inT ?? 1) >= 1) { p.leaving = 0.001; navigator.vibrate?.(6); TS?.suono(p.len === 3 ? 'tram' : 'bus'); const s = slotRect(i); stars(s.x + s.w / 2, s.y + s.h / 2); }
    });
    for (const f of flying) f.t += dt * 4.5;
    for (const f of flying.filter((f) => f.t >= 1)) { const p = parked[f.to]; if (p) { p.seats++; p.pending--; TS?.suono('sale'); } }
    flying = flying.filter((f) => f.t < 1);
    boardStep(); boardStep();
    if (!over && !queue.length && !flying.length && parked.every((p) => !p)) win();
    stepFx(dt); TS?.passo(dt);
    draw();
    raf = requestAnimationFrame(frame);
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (TS) TS.sfondo(); else {
    // prato
    const g = ctx.createLinearGradient(0, 0, 0, CH); g.addColorStop(0, '#a5e27f'); g.addColorStop(1, '#6dbd57');
    ctx.fillStyle = g; ctx.fillRect(0, 0, CW, CH);
    ctx.strokeStyle = 'rgba(40,110,40,.35)'; ctx.lineWidth = 1.3; ctx.beginPath();
    for (const d of decor) if (d.k === 'tuft') { ctx.moveTo(d.x - 3, d.y); ctx.lineTo(d.x - 1.5, d.y - 5); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x + 0.5, d.y - 6); ctx.moveTo(d.x + 3, d.y); ctx.lineTo(d.x + 4, d.y - 4); }
    ctx.stroke();
    // marciapiede della fermata
    roundRect(6, 4, CW - 12, geo.qH, 16, '#e9e3d5');
    ctx.save(); ctx.beginPath(); ctx.roundRect(6, 4, CW - 12, geo.qH, 16); ctx.clip();
    ctx.strokeStyle = 'rgba(120,100,70,.12)'; ctx.lineWidth = 1; ctx.beginPath();
    for (let x = 6; x < CW; x += 26) { ctx.moveTo(x, 4); ctx.lineTo(x, geo.qH + 4); }
    for (let y = 4; y < geo.qH + 4; y += 26) { ctx.moveTo(6, y); ctx.lineTo(CW, y); }
    ctx.stroke(); ctx.restore();
    // pensilina della fermata
    const px0 = CW - 44;
    ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.beginPath(); ctx.roundRect(px0 + 3, 16, 34, geo.qH - 30, 8); ctx.fill();
    ctx.fillStyle = 'rgba(160,215,240,.55)'; ctx.beginPath(); ctx.roundRect(px0, 12, 34, geo.qH - 30, 8); ctx.fill();
    ctx.strokeStyle = '#7d8a96'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#2f80ed'; ctx.beginPath(); ctx.arc(px0 + 17, 26, 11, 0, 7); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '900 9px system-ui'; ctx.textAlign = 'center'; ctx.fillText('BUS', px0 + 17, 29);
    }
    if (TS) TS.fila();
    // persone in fila (saltellano)
    let show = Math.min(queue.length, 72);
    if (TS) { const per = Math.max(8, Math.floor((CW - 70) / 22)), sz = Math.min(20, (CW - 70) / per), righe = Math.max(2, Math.floor((geo.qH - 14 - TS.mare() - sz * 0.7) / (sz + 5)) + 1); show = Math.min(queue.length, per * righe); }
    for (let k = show - 1; k >= 0; k--) {
      const { x, y, r } = queuePos(k);
      const bob = k === 0 ? -Math.abs(Math.sin(time * 7)) * 3 : Math.sin(time * 4 + k * 1.3) * 0.9;
      (TS ? TS.persona : drawPerson)(x, y + bob, r * 1.05, COLORS[queue[k]], k + queue.length);
    }
    if (TS && queue.length > show) TS.piu(queue.length - show); else if (queue.length > show) { ctx.fillStyle = '#5b5446'; ctx.font = '800 12px system-ui'; ctx.textAlign = 'right'; ctx.fillText(`+${queue.length - show}`, CW - 52, 20); }
    // strada con le piazzole
    const ry = geo.slotY - 8, rh = geo.sH + 16;
    if (TS) TS.strada(ry, rh); else {
    ctx.fillStyle = '#c8c1b2'; ctx.fillRect(0, ry - 4, CW, rh + 8);
    ctx.fillStyle = '#4b5560'; ctx.fillRect(0, ry, CW, rh);
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.setLineDash([10, 9]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, ry + rh - 4); ctx.lineTo(CW, ry + rh - 4); ctx.stroke(); ctx.setLineDash([]); }
    parked.forEach((p, i) => {
      const s = slotRect(i);
      if (TS) { TS.slot(s, i, !p, i >= 5); if (!p) return; } else {
      ctx.strokeStyle = i >= 5 ? '#8fe3ff' : '#ffd23f'; ctx.lineWidth = 2.5; ctx.beginPath();
      ctx.moveTo(s.x, s.y + s.h); ctx.lineTo(s.x, s.y); ctx.lineTo(s.x + s.w, s.y); ctx.lineTo(s.x + s.w, s.y + s.h); ctx.stroke();
      if (!p) { ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.font = `900 ${Math.min(22, s.w * 0.45)}px system-ui`; ctx.textAlign = 'center'; ctx.fillText('P', s.x + s.w / 2, s.y + s.h / 2 + 7); return; } }
      if (p.arriving) return;
      const ein = 1 - Math.pow(1 - (p.inT ?? 1), 3);
      let off = (1 - ein) * (s.h + 30);
      if (p.leaving) off = -p.leaving * p.leaving * (geo.qH + s.h + 40);
      ctx.save(); if (p.leaving) { ctx.beginPath(); ctx.rect(0, -400, CW, ry + rh + 400); ctx.clip(); }
      else { ctx.beginPath(); ctx.rect(0, ry, CW, rh); ctx.clip(); }
      (TS ? TS.mezzo : drawBus)(s.x + s.w / 2, s.y + s.h / 2 + off, s.h - 8, s.w * 0.72, 'u', p.color, { seats: { n: p.seats, cap: p.cap }, len: p.len });
      ctx.restore();
      if (p.leaving && Math.random() < 0.25) puff(s.x + s.w / 2, s.y + s.h + off, 1, 'rgba(230,230,230,.8)');
    });
    // parcheggio
    const { bx, by, cell } = geo;
    if (!TS) {
    roundRect(bx - 10, by - 10, cell * L.W + 20, cell * L.H + 20, 18, '#cfc8b9');
    roundRect(bx - 6, by - 6, cell * L.W + 12, cell * L.H + 12, 14, '#59636d');
    ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 1.5; ctx.beginPath();
    for (let x = 1; x < L.W; x++) for (let y = 0; y < L.H; y++) { ctx.moveTo(bx + x * cell, by + y * cell + cell * 0.18); ctx.lineTo(bx + x * cell, by + (y + 1) * cell - cell * 0.18); }
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.12)';
    for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) if ((x * 3 + y * 5) % 7 === 0) { ctx.beginPath(); ctx.arc(bx + (x + 0.3) * cell, by + (y + 0.7) * cell, 1.2, 0, 7); ctx.fill(); }
    }
    for (const v of board) {
      if (v.gone) continue;
      let px = bx + v.x * cell, py = by + v.y * cell;
      const w = (v.horiz ? v.len : 1) * cell, hh = (v.horiz ? 1 : v.len) * cell;
      if (v.moving) { const [dx, dy] = DIR[v.dir], dist = Math.max(L.W, L.H) * cell + 80; px += dx * dist * v.t * v.t; py += dy * dist * v.t * v.t;
        if (Math.random() < 0.25) { const [ddx, ddy] = DIR[v.dir]; puff(px + w / 2 - ddx * w / 2, py + hh / 2 - ddy * hh / 2, 1); } }
      if (v.shake) px += Math.sin(v.shake * 30) * 4 * v.shake;
      (TS ? TS.mezzo : drawBus)(px + w / 2, py + hh / 2, v.len * cell - 7, cell - 9, v.dir, v.color, { alpha: v.moving ? Math.max(0, 1 - v.t * 0.7) : 1, flash: v.flash, len: v.len, id: v.id });
    }
    // persone che salgono (camminano a saltelli)
    for (const f of flying) {
      const a = queuePos(0), s = slotRect(f.to), tx = s.x + s.w / 2, ty = s.y + s.h / 2;
      const x = a.x + (tx - a.x) * f.t, y = a.y + (ty - a.y) * f.t - Math.sin(f.t * Math.PI) * 26;
      (TS ? TS.persona : drawPerson)(x, y, a.r * 1.05 * (1 - f.t * 0.35), COLORS[f.c], f.c * 3);
    }
    // alberi e cespugli
    if (TS) TS.arredo2();
    else for (const d of decor) {
      if (d.k === 'tuft') continue;
      const sway = Math.sin(time * 1.5 + d.x) * 0.8;
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(d.x + 4, d.y + d.rr * 0.5, d.rr, d.rr * 0.55, 0, 0, 7); ctx.fill();
      if (d.k === 'tree') {
        ctx.fillStyle = '#3f9a45'; ctx.beginPath(); ctx.arc(d.x + sway, d.y, d.rr, 0, 7); ctx.fill();
        ctx.fillStyle = '#56b856'; ctx.beginPath(); ctx.arc(d.x - d.rr * 0.2 + sway, d.y - d.rr * 0.2, d.rr * 0.72, 0, 7); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.arc(d.x - d.rr * 0.35 + sway, d.y - d.rr * 0.4, d.rr * 0.3, 0, 7); ctx.fill();
      } else {
        for (const [ox, oy, k] of [[-0.45, 0.1, 0.6], [0.45, 0.1, 0.6], [0, -0.2, 0.7]]) { ctx.fillStyle = '#4caf50'; ctx.beginPath(); ctx.arc(d.x + ox * d.rr, d.y + oy * d.rr, d.rr * k, 0, 7); ctx.fill(); }
        if (d.c) { ctx.fillStyle = d.c; for (const [ox, oy] of [[-0.4, -0.1], [0.3, -0.3], [0.1, 0.2]]) { ctx.beginPath(); ctx.arc(d.x + ox * d.rr, d.y + oy * d.rr, 2, 0, 7); ctx.fill(); } }
      }
    }
    if (TS) TS.sopra();
    // particelle
    for (const p of parts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life)) * (p.kind === 'puff' ? 0.6 : 1);
      ctx.fillStyle = p.color;
      if (p.kind === 'conf') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); ctx.restore(); }
      else { ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 7); ctx.fill(); }
    }
    ctx.globalAlpha = 1;
  }
  canvas.addEventListener('pointerdown', (e) => {
    const rc = canvas.getBoundingClientRect(), x = e.clientX - rc.left, y = e.clientY - rc.top;
    const cx = Math.floor((x - geo.bx) / geo.cell), cy = Math.floor((y - geo.by) / geo.cell);
    const v = board.find((o) => !o.gone && !o.moving && vehCells(o).some(([a, b]) => a === cx && b === cy));
    if (v) tap(v);
  });
  function toastMsg(t) { const el = document.createElement('div'); el.className = 'bus-toast'; el.textContent = t; root.append(el); setTimeout(() => el.remove(), 1600); }
  function sheet(title, text, buttons) {
    const el = document.createElement('div'); el.className = 'bus-sheet';
    el.innerHTML = `<div class="bus-card"><h2></h2><p></p><div class="bus-btns"></div></div>`;
    el.querySelector('h2').textContent = title; el.querySelector('p').textContent = text;
    for (const b of buttons.filter(Boolean)) { const bt = document.createElement('button'); bt.className = 'btn block'; bt.textContent = b[0]; bt.onclick = () => { el.remove(); b[1](); }; el.querySelector('.bus-btns').append(bt); }
    root.append(el);
  }
  const close = () => { cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); root.remove(); document.body.style.overflow = ''; onClose?.(); };
  btnX.onclick = close;
  btnR.onclick = () => load(level);
  const onResize = () => layout();
  window.addEventListener('resize', onResize);
  root.__dbg = { get TS() { return TS; }, get board() { return board; }, tap: (v) => tap(v), get queue() { return queue; } };
  const parti = (m) => {
    if (m) {
      TS = m.creaTrieste({ ctx, COLORS, SKIN, HAIR }); root.classList.add('ts');
      root.querySelector('.bus-title b').textContent = TS.testi.titolo;
      const sb = document.createElement('button'); sb.className = 'btn small ghost bus-suono'; const on = () => (sb.textContent = TS.suonoOn() ? '🔊' : '🔇'); on();
      sb.onclick = () => { try { localStorage.setItem('bus-suono', TS.suonoOn() ? '0' : '1'); } catch {} on(); }; root.querySelector('.bus-bar').insertBefore(sb, leftEl);
    }
    load(startLevel); raf = requestAnimationFrame(frame);
  };
  requestAnimationFrame(() => (TSP ? TSP.then(parti, () => parti(null)) : parti(null)));
}

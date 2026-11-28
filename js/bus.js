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
export function startBus({ level: startLevel = 1, onWin, onClose }) {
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
    dpr = window.devicePixelRatio || 1;
    const stage = root.querySelector('.bus-stage');
    CW = Math.min(stage.clientWidth, 520); CH = stage.clientHeight;
    canvas.width = CW * dpr; canvas.height = CH * dpr; canvas.style.width = CW + 'px'; canvas.style.height = CH + 'px';
    const qH = Math.min(150, CH * 0.2), sH = Math.min(78, CH * 0.11);
    const top = qH + sH + 18, cell = Math.min((CW - 20) / L.W, (CH - top - 10) / L.H);
    geo = { qH, sH, slotY: qH + 6, cell, bx: (CW - cell * L.W) / 2, by: top + Math.max(0, (CH - top - 10 - cell * L.H) / 2) };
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
    if (!pathFree(v)) { v.shake = 1; navigator.vibrate?.([15, 30, 15]); return; }
    const slot = parked.findIndex((s) => s === null);
    if (slot < 0) { toastMsg('Piazzole piene! 🅿️'); return; }
    parked[slot] = { color: v.color, cap: v.cap, seats: 0, arriving: true, len: v.len, leaving: 0 };
    v.moving = true; v.t = 0; v.slot = slot;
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
    if (over || flying.length || board.some((v) => v.moving) || parked.some((p) => p && (p.arriving || p.leaving))) return;
    if (!queue.length) return;
    const c = queue[0];
    if (parked.every((p) => p !== null) && !parked.some((p) => p.color === c && p.seats < p.cap)) lose();
  }
  function lose() {
    over = true;
    sheet('😵 Piazzole piene!', 'Nessun mezzo del colore giusto per chi è in fila.', [
      !extraUsed ? ['➕ Usa la piazzola extra', () => { over = false; useExtra(); }] : null,
      ['🔁 Riprova il livello', () => load(level)]]);
  }
  function win() {
    over = true; navigator.vibrate?.([20, 40, 20]);
    onWin?.(level + 1);
    sheet('🎉 Livello superato!', `Tutti a bordo! Livello ${level} completato.`, [['▶️ Livello ' + (level + 1), () => load(level + 1)]]);
  }
  function useExtra() {
    if (extraUsed) return;
    extraUsed = true; parked.push(null); L.slots++; extraBtn.disabled = true; extraBtn.textContent = 'Piazzola extra usata';
  }
  extraBtn.onclick = () => useExtra();

  /* ---- disegno e animazioni ---- */
  function slotRect(i) {
    const n = parked.length, gap = 6, w = Math.min(62, (CW - 20 - gap * (n - 1)) / n), total = n * w + (n - 1) * gap;
    return { x: (CW - total) / 2 + i * (w + gap), y: geo.slotY, w, h: geo.sH };
  }
  function queuePos(k) {
    // la fila serpeggia su 3 righe, il primo in basso a sinistra
    const per = Math.max(8, Math.floor((CW - 30) / 22)), row = Math.floor(k / per), col = k % per;
    const sz = Math.min(20, (CW - 30) / per);
    const x = 15 + (row % 2 === 0 ? col : per - 1 - col) * sz + sz / 2, y = geo.qH - 12 - row * (sz + 4);
    return { x, y, r: sz * 0.42 };
  }
  function roundRect(x, y, w, h, rr, fillC, stroke) { ctx.beginPath(); ctx.roundRect(x, y, w, h, rr); ctx.fillStyle = fillC; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); } }
  function shade(hex, k) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; r = Math.round(r * k); g = Math.round(g * k); b = Math.round(b * k); return `rgb(${Math.min(255, r)},${Math.min(255, g)},${Math.min(255, b)})`; }
  function drawVehicle(px, py, w, h, color, dir, alpha = 1) {
    ctx.save(); ctx.globalAlpha = alpha;
    roundRect(px + 2, py + 3, w - 4, h - 4, 7, 'rgba(0,0,0,.18)');
    roundRect(px + 2, py + 1, w - 4, h - 4, 7, COLORS[color], shade(COLORS[color], 0.75));
    // finestrini
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    const horiz = dir === 'l' || dir === 'r';
    const n = Math.max(1, Math.round((horiz ? w : h) / 22));
    for (let k = 0; k < n; k++) {
      if (horiz) ctx.fillRect(px + 8 + k * ((w - 16) / n), py + h * 0.22, (w - 16) / n - 4, h * 0.22);
      else ctx.fillRect(px + w * 0.22, py + 8 + k * ((h - 16) / n), w * 0.22, (h - 16) / n - 4);
    }
    // freccia
    ctx.fillStyle = '#fff'; ctx.strokeStyle = shade(COLORS[color], 0.55); ctx.lineWidth = 1.5;
    const cx = px + w / 2, cy = py + h / 2 + (horiz ? h * 0.12 : 0), s = Math.min(w, h) * 0.22;
    const pts = { r: [[s, 0], [-s, -s], [-s, s]], l: [[-s, 0], [s, -s], [s, s]], u: [[0, -s], [-s, s], [s, s]], d: [[0, s], [-s, -s], [s, -s]] }[dir];
    ctx.beginPath(); pts.forEach(([a, b], i) => (i ? ctx.lineTo(cx + a, cy + b) : ctx.moveTo(cx + a, cy + b))); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
  function frame(now) {
    const dt = Math.min(0.05, (now - (frame.last || now)) / 1000); frame.last = now;
    // avanzamento animazioni
    for (const v of board) {
      if (v.shake) v.shake = Math.max(0, v.shake - dt * 3);
      if (v.moving) {
        v.t += dt * 2.4;
        if (v.t >= 1) { v.moving = false; v.gone = true; const p = parked[v.slot]; if (p) p.arriving = false; if (board.every((o) => o.gone) && !queue.length) {} }
      }
    }
    parked.forEach((p, i) => {
      if (!p) return;
      if (p.leaving) { p.leaving += dt * 2; if (p.leaving >= 1) parked[i] = null; }
      else if (p.seats >= p.cap && !(p.pending > 0)) { p.leaving = 0.001; navigator.vibrate?.(6); }
    });
    for (const f of flying) f.t += dt * 4.5;
    for (const f of flying.filter((f) => f.t >= 1)) { const p = parked[f.to]; if (p) { p.seats++; p.pending--; } }
    flying = flying.filter((f) => f.t < 1);
    boardStep(); boardStep();
    if (!over && !queue.length && !flying.length && parked.every((p) => !p) && board.every((v) => v.gone || !v.moving)) {
      if (board.every((v) => v.gone)) win();
    }
    if (!over && !queue.length && !flying.length && parked.every((p) => !p) && !board.every((v) => v.gone)) {
      // fila finita ma restano mezzi: livello comunque superato (tutti i passeggeri a bordo)
      win();
    }
    draw();
    raf = requestAnimationFrame(frame);
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, CW, CH);
    // fila
    roundRect(6, 4, CW - 12, geo.qH, 16, '#e9f1f7');
    const show = Math.min(queue.length, 60);
    for (let k = show - 1; k >= 0; k--) {
      const { x, y, r } = queuePos(k);
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = COLORS[queue[k]]; ctx.fill();
      ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.35, r * 0.3, 0, 7); ctx.fillStyle = 'rgba(255,255,255,.45)'; ctx.fill();
    }
    if (queue.length > show) { ctx.fillStyle = '#556'; ctx.font = '700 12px system-ui'; ctx.textAlign = 'right'; ctx.fillText(`+${queue.length - show}`, CW - 14, 18); }
    // piazzole
    parked.forEach((p, i) => {
      const s = slotRect(i);
      roundRect(s.x, s.y, s.w, s.h, 10, '#f4f6f8', '#c9d3dc');
      if (!p) return;
      const off = p.leaving ? -p.leaving * (geo.qH + s.h) : 0, alpha = p.arriving ? 0.35 : 1;
      drawVehicle(s.x + 3, s.y + 3 + off, s.w - 6, s.h - 6, p.color, 'u', alpha);
      // posti
      ctx.fillStyle = '#fff'; ctx.font = `800 ${Math.min(13, s.w / 4)}px system-ui`; ctx.textAlign = 'center';
      ctx.fillText(`${p.seats}/${p.cap}`, s.x + s.w / 2, s.y + s.h - 9 + off);
    });
    // persone in volo
    for (const f of flying) {
      const a = queuePos(0), s = slotRect(f.to), bx = s.x + s.w / 2, byy = s.y + s.h / 2;
      const x = a.x + (bx - a.x) * f.t, y = a.y + (byy - a.y) * f.t - Math.sin(f.t * Math.PI) * 30;
      ctx.beginPath(); ctx.arc(x, y, a.r, 0, 7); ctx.fillStyle = COLORS[f.c]; ctx.fill();
    }
    // parcheggio
    const { bx, by, cell } = geo;
    roundRect(bx - 6, by - 6, cell * L.W + 12, cell * L.H + 12, 14, '#d9dee4');
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1;
    for (let x = 0; x <= L.W; x++) { ctx.beginPath(); ctx.moveTo(bx + x * cell, by); ctx.lineTo(bx + x * cell, by + L.H * cell); ctx.stroke(); }
    for (let y = 0; y <= L.H; y++) { ctx.beginPath(); ctx.moveTo(bx, by + y * cell); ctx.lineTo(bx + L.W * cell, by + y * cell); ctx.stroke(); }
    for (const v of board) {
      if (v.gone) continue;
      let px = bx + v.x * cell, py = by + v.y * cell;
      const w = (v.horiz ? v.len : 1) * cell, hh = (v.horiz ? 1 : v.len) * cell;
      if (v.moving) { const [dx, dy] = DIR[v.dir], dist = Math.max(L.W, L.H) * cell + 60; px += dx * dist * v.t * v.t; py += dy * dist * v.t * v.t; }
      if (v.shake) px += Math.sin(v.shake * 30) * 4 * v.shake;
      drawVehicle(px + 1, py + 1, w - 2, hh - 2, v.color, v.dir, v.moving ? 1 - v.t * 0.6 : 1);
    }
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
  root.__dbg = { get board() { return board; }, tap: (v) => tap(v), get queue() { return queue; } };
  requestAnimationFrame(() => { load(startLevel); raf = requestAnimationFrame(frame); });
}

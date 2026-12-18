// 🍬 Topolini Golosi — skin «Candy» (Kamy, 17 dic 2026).
// Il disegno non è più fatto di cubetti staccati: diventa una caramella gommosa intera, lucida, con i bordi morbidi.
// Quando un topolino mangia un blocchetto non sparisce un quadrato: resta il segno di un morso, con i dentini.
// Come funziona: ogni blocchetto "spinge" un po' di colore intorno a sé (una campana morbida); dove la spinta
// supera metà c'è caramella. Così le scalette dei pixel diventano curve e il disegno si legge come un'immagine vera.

// due campane: una larga per la forma (bordi tondi) e una stretta per i colori (così i dettagli piccoli, tipo i semini, restano)
const SIG = 0.8, SIGC = 0.72, R2 = 2;
const KER = []; for (let dy = -R2; dy <= R2; dy++) for (let dx = -R2; dx <= R2; dx++) KER.push([dx, dy]);
let Z = 0, ZC = 0; for (const [dx, dy] of KER) { Z += Math.exp(-(dx * dx + dy * dy) / (2 * SIG * SIG)); ZC += Math.exp(-(dx * dx + dy * dy) / (2 * SIGC * SIGC)); }
const hash = (i, k) => { let t = (i * 374761393 + k * 668265263) | 0; t = Math.imul(t ^ (t >>> 13), 1274126177); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
const rgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// il segno di un morso: un cerchio grande un po' spostato e 4 dentini sul bordo (sempre uguale per lo stesso blocchetto)
function morso(x, y, W) {
  const i = y * W + x, cx = x + 0.5 + (hash(i, 1) - 0.5) * 0.25, cy = y + 0.5 + (hash(i, 2) - 0.5) * 0.25, r = 0.6 + hash(i, 3) * 0.12;
  const c = [[cx, cy, r]], a0 = hash(i, 4) * Math.PI * 2;
  for (let k = 0; k < 4; k++) { const a = a0 + k * 1.57 + (hash(i, 5 + k) - 0.5) * 0.6; c.push([cx + Math.cos(a) * r * 0.95, cy + Math.sin(a) * r * 0.95, 0.17 + hash(i, 9 + k) * 0.08]); }
  return c;
}

// la caramella: si calcola tutta all'inizio, poi a ogni morso si rifà solo il pezzetto intorno (così non rallenta)
export function caramella(G, G0, colors, W, H, cell, img = null) {
  const sp = 1; // passo di campionamento: 1 px css
  const M = Math.ceil(cell * 0.5); // margine per l'ombra e i bordi
  const PW = Math.ceil((W * cell + M * 2) / sp), PH = Math.ceil((H * cell + M * 2) / sp);
  const cols = colors.map(rgb), nC = colors.length, wsum = new Float32Array(nC), picco = new Float32Array(nC);
  const fuori = (x, y) => x < 0 || y < 0 || x >= W || y >= H;
  const biteAt = new Map(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (G0[y][x] >= 0 && G[y][x] < 0) biteAt.set(y * W + x, morso(x, y, W));
  // quanto colore ha ogni blocchetto al suo centro (contando i vicini dello stesso colore): così anche i puntini da soli restano tondi
  const cen = new Float32Array(W * H), cenT = new Float32Array(W * H);
  const centri = (x0, y0, x1, y1) => { for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) {
    const c = G[y][x]; let f = 0, t = 0; if (c >= 0) for (const [dx, dy] of KER) { const yy = y + dy, xx = x + dx; if (fuori(xx, yy) || G[yy][xx] < 0) continue; const e2 = dx * dx + dy * dy; t += Math.exp(-e2 / (2 * SIG * SIG)); if (G[yy][xx] === c) f += Math.exp(-e2 / (2 * SIGC * SIGC)); }
    cen[y * W + x] = f; cenT[y * W + x] = t; } };
  centri(0, 0, W - 1, H - 1);
  // pesi delle campane già pronti per ogni riga e colonna (la campana si separa in x per y: niente esponenziali nel giro grosso)
  const pesi = (n, off) => { const c = new Float32Array(n * 5), t = new Float32Array(n * 5), base = new Int16Array(n); for (let p = 0; p < n; p++) { const u = (p * sp + sp / 2 - M) / cell, g = Math.floor(u); base[p] = g; for (let i = 0; i < 5; i++) { const e = g + i - 2 + 0.5 - u; c[p * 5 + i] = Math.exp(-e * e / (2 * SIGC * SIGC)); t[p * 5 + i] = Math.exp(-e * e / (2 * SIG * SIG)); } } return { c, t, base }; };
  const PX = pesi(PW), PY = pesi(PH);
  // 🖼️ il disegno vero (Twemoji) messo sotto la griglia: dà i dettagli; la griglia decide dove c'è caramella e di che colore è
  let id = null, ib = null;
  if (img?.el?.complete && img.el.naturalWidth) {
    const ic = document.createElement('canvas'); ic.width = PW; ic.height = PH; const x = ic.getContext('2d', { willReadFrequently: true });
    const sz = (img.N * cell) / sp, X = (M - img.x0 * cell) / sp, Y = (M - img.y0 * cell) / sp;
    x.drawImage(img.el, X, Y, sz, sz); id = x.getImageData(0, 0, PW, PH).data;
    x.clearRect(0, 0, PW, PH); x.filter = `blur(${Math.max(1, cell * 0.1 / sp)}px)`; x.drawImage(img.el, X, Y, sz, sz); ib = x.getImageData(0, 0, PW, PH).data;
  }
  const soglia = id ? [0.2, 0.46] : [0.38, 0.62];
  const hgt = new Float32Array(PW * PH), best = new Int8Array(PW * PH), mix = new Float32Array(PW * PH), sec = new Int8Array(PW * PH);

  function campi(px0, py0, px1, py1) {
    for (let py = py0; py <= py1; py++) for (let px = px0; px <= px1; px++) {
      const k = py * PW + px; best[k] = -1; hgt[k] = 0;
      const gx = PX.base[px], gy = PY.base[py], u = (px * sp + sp / 2 - M) / cell, v = (py * sp + sp / 2 - M) / cell;
      wsum.fill(0); picco.fill(0); let tot = 0, pt = 0;
      for (let j = 0; j < 5; j++) { const y = gy + j - 2; if (y < 0 || y >= H) continue; const row = G[y], yc = PY.c[py * 5 + j], yt = PY.t[py * 5 + j];
        for (let i = 0; i < 5; i++) { const x = gx + i - 2; if (x < 0 || x >= W) continue; const c = row[x]; if (c < 0) continue;
          const wc = PX.c[px * 5 + i] * yc, wt = PX.t[px * 5 + i] * yt, q = y * W + x;
          wsum[c] += wc; tot += wt; picco[c] += wc * cen[q]; pt += wt * cenT[q]; } } // «picchi» medi pesati: cambiano piano, niente righe
      if (!tot) continue; pt = Math.max(pt / tot, 0.85 * Z); if (tot < 0.3 * pt) continue; // le linee sottili restano, i bordi non si gonfiano
      let b = -1, bs = 0, b2 = -1, s2 = 0;
      for (let c = 0; c < nC; c++) if (wsum[c] > 0) { const sc = wsum[c] / (picco[c] / wsum[c]); if (sc > bs) { b2 = b; s2 = bs; bs = sc; b = c; } else if (sc > s2) { s2 = sc; b2 = c; } }
      if (b < 0) continue;
      // i segni dei morsi tagliano la caramella
      let md = 9; // distanza dal morso più vicino (negativa = dentro): bordo del morso morbido, non a scalini
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (fuori(gx + dx, gy + dy)) continue; const cs = biteAt.get((gy + dy) * W + gx + dx); if (!cs) continue;
        for (const [cx, cy, r] of cs) { const e = Math.sqrt((u - cx) ** 2 + (v - cy) ** 2) - r; if (e < md) md = e; }
      }
      const morsoF = ss(0, 1.2 / cell, md); if (morsoF <= 0) continue;
      sec[k] = b2; mix[k] = b2 < 0 ? 1 : 0.5 + 0.5 * ss(0, 0.12, bs - s2);
      hgt[k] = morsoF * ss(soglia[0], soglia[1], tot / pt) * (ib ? ss(0.15, 0.85, ib[k * 4 + 3] / 255) : 1) * (0.6 + 0.4 * ss(0.3, 0.85, bs));
      best[k] = b;
    }
  }
  const can = document.createElement('canvas'); can.width = PW; can.height = PH;
  const cx2 = can.getContext('2d'), out = cx2.createImageData(PW, PH), d = out.data;
  const L = [-0.55, -0.7, 0.45]; // luce da in alto a sinistra
  function colora(px0, py0, px1, py1) {
    for (let py = py0; py <= py1; py++) for (let px = px0; px <= px1; px++) {
      const k = py * PW + px, b = best[k]; d[k * 4 + 3] = 0; if (b < 0) continue;
      const h0 = hgt[k], a = ss(0.02, 0.22, h0); if (a <= 0) continue;
      const hx = (hgt[k + (px < PW - 1 ? 1 : 0)] - hgt[k - (px > 0 ? 1 : 0)]) * 1.6 * cell / 30 / sp;
      const hy = (hgt[k + (py < PH - 1 ? PW : 0)] - hgt[k - (py > 0 ? PW : 0)]) * 1.6 * cell / 30 / sp;
      const nl = Math.hypot(hx, hy, 0.35), nx = -hx / nl, ny = -hy / nl, nz = 0.35 / nl;
      const dif = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
      const spec = Math.pow(Math.max(0, nx * -0.35 + ny * -0.45 + nz * 0.82), 28) * 0.85; // riflesso lucido
      const fondo = 1 - (1 - h0) * 0.25; // un po' più scuro sui bordi, come una gelatina
      let [r, g, bb] = cols[b]; const m2 = mix[k]; if (m2 < 1) { const c2 = cols[sec[k]]; r = r * m2 + c2[0] * (1 - m2); g = g * m2 + c2[1] * (1 - m2); bb = bb * m2 + c2[2] * (1 - m2); }
      if (id && id[k * 4 + 3] > 30) { const f = img.forza, q = 1 - f, dl = img.delta?.[b] || [0, 0, 0]; r = Math.max(0, Math.min(255, id[k * 4] + dl[0])) * q + r * f; g = Math.max(0, Math.min(255, id[k * 4 + 1] + dl[1])) * q + g * f; bb = Math.max(0, Math.min(255, id[k * 4 + 2] + dl[2])) * q + bb * f; } // dettagli del disegno, con un velo del colore del topolino
      const lum = (0.72 + 0.42 * dif) * fondo;
      d[k * 4] = Math.min(255, r * lum + 255 * spec); d[k * 4 + 1] = Math.min(255, g * lum + 255 * spec); d[k * 4 + 2] = Math.min(255, bb * lum + 255 * spec);
      d[k * 4 + 3] = 255 * a;
    }
  }
  // bollicine: una per blocchetto, così si capisce più o meno quanti morsi ci sono
  function bolle(x0, y0, x1, y1) {
    cx2.save(); cx2.beginPath(); cx2.rect(x0, y0, x1 - x0 + 1, y1 - y0 + 1); cx2.clip(); cx2.scale(1 / sp, 1 / sp); cx2.globalCompositeOperation = 'source-atop';
    const gx0 = Math.max(0, Math.floor((x0 * sp - M) / cell) - 1), gx1 = Math.min(W - 1, Math.ceil((x1 * sp - M) / cell) + 1), gy0 = Math.max(0, Math.floor((y0 * sp - M) / cell) - 1), gy1 = Math.min(H - 1, Math.ceil((y1 * sp - M) / cell) + 1);
    for (let y = gy0; y <= gy1; y++) for (let x = gx0; x <= gx1; x++) {
      if (G[y][x] < 0) continue; const i = y * W + x;
      const bx = M + (x + 0.3 + hash(i, 20) * 0.4) * cell, by = M + (y + 0.3 + hash(i, 21) * 0.4) * cell, br = cell * (0.07 + hash(i, 22) * 0.05);
      cx2.fillStyle = 'rgba(255,255,255,.16)'; cx2.beginPath(); cx2.arc(bx, by, br, 0, Math.PI * 2); cx2.fill();
      cx2.fillStyle = 'rgba(255,255,255,.45)'; cx2.beginPath(); cx2.arc(bx - br * 0.35, by - br * 0.35, br * 0.3, 0, Math.PI * 2); cx2.fill();
    }
    cx2.restore();
  }
  campi(0, 0, PW - 1, PH - 1); colora(0, 0, PW - 1, PH - 1); cx2.putImageData(out, 0, 0); bolle(0, 0, PW - 1, PH - 1);

  // un morso al blocchetto (x, y): rifà solo il pezzetto intorno
  function mangiato(x, y) {
    biteAt.set(y * W + x, morso(x, y, W)); centri(x - 2, y - 2, x + 2, y + 2);
    const R = 4.2, a0 = (v) => Math.floor(((v - R) * cell + M) / sp), a1 = (v) => Math.ceil(((v + 1 + R) * cell + M) / sp);
    const px0 = Math.max(0, a0(x)), px1 = Math.min(PW - 1, a1(x)), py0 = Math.max(0, a0(y)), py1 = Math.min(PH - 1, a1(y));
    campi(px0, py0, px1, py1);
    const qx0 = Math.max(0, px0 + 1), qx1 = Math.min(PW - 1, px1 - 1), qy0 = Math.max(0, py0 + 1), qy1 = Math.min(PH - 1, py1 - 1);
    colora(qx0, qy0, qx1, qy1); cx2.putImageData(out, 0, 0, qx0, qy0, qx1 - qx0 + 1, qy1 - qy0 + 1); bolle(qx0, qy0, qx1, qy1);
  }
  return { can, M, sp, mangiato };
}

// lo sfondo del piatto: un piattino con le righe a spirale come un lecca-lecca
export function piattino(ctx, x, y, w, h, t) {
  ctx.save();
  const cx = x + w / 2, cy = y + h / 2, r = Math.hypot(w, h) / 2;
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, 28) : ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = '#fff5fb'; ctx.fillRect(x, y, w, h);
  ctx.translate(cx, cy); ctx.rotate(t * 0.05);
  for (let i = 0; i < 16; i++) { ctx.fillStyle = i % 2 ? 'rgba(255,170,210,.16)' : 'rgba(140,220,255,.12)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, (i / 16) * Math.PI * 2, ((i + 1) / 16) * Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

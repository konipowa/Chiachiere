// 🚢 Blocchi — skin «Porto de Trieste» (Kamy, 15 dic 2026)
// I pezzi sono container, la griglia è il molo. Quando fai una riga o una colonna la gru scende, aggancia i container
// e li porta via verso la nave. Con la combo suona la sirena della nave; ogni tanto passano i gabbiani.
import { beep, noise } from './retro/core.js?v=210';

const TAU = Math.PI * 2;
// colori dei container (stesso ordine dei colori di Blocchi) + il 9° «ruggine» per la fine partita
export const CONT = [
  ['#c8442f', '#e8705a', '#8a2a1c'], ['#e07b26', '#f5a35c', '#9e4f10'], ['#e9b730', '#f7d66e', '#a47c10'], ['#3f8f4a', '#6cc078', '#245a2b'],
  ['#2f8fc0', '#69b9e3', '#1b5c80'], ['#2a4f9a', '#5d7fcc', '#172f63'], ['#7a4a9e', '#a77acb', '#4c2b66'], ['#c9558a', '#e88ab3', '#86305a'],
  ['#7a6a60', '#9c8b80', '#4e423b'],
];
const SIGLE = ['TRS', 'ADR', 'MIR', 'BAR', 'OPC', 'SGU', 'MUG', 'DUI'];

// 📦 un container visto dall'alto-davanti: lamiera ondulata, bordi rinforzati, targhetta col codice
export function container(ctx, rr, x, y, s, col, a = 1, scale = 1, seme = 0) {
  const [base, light, dark] = CONT[col] || CONT[8], pad = s * 0.05, k = (s * (1 - scale)) / 2;
  x += pad + k; y += pad + k; s = (s - pad * 2) * scale; ctx.globalAlpha = a;
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x + s * 0.06, y + s * 0.1, s, s); // ombra sul molo
  ctx.fillStyle = dark; ctx.fillRect(x, y, s, s);
  const g = ctx.createLinearGradient(x, y, x + s, y); g.addColorStop(0, light); g.addColorStop(0.35, base); g.addColorStop(1, dark);
  ctx.fillStyle = g; ctx.fillRect(x + s * 0.06, y + s * 0.08, s * 0.88, s * 0.84);
  // lamiera ondulata
  const n = 6; for (let i = 0; i < n; i++) { const xx = x + s * 0.1 + (i * s * 0.8) / n; ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(xx, y + s * 0.1, s * 0.035, s * 0.8); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(xx + s * 0.05, y + s * 0.1, s * 0.03, s * 0.8); }
  // bordi e angoli rinforzati
  ctx.fillStyle = dark; ctx.fillRect(x, y, s, s * 0.08); ctx.fillRect(x, y + s * 0.92, s, s * 0.08);
  ctx.fillStyle = '#2b2b30'; [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([i, j]) => ctx.fillRect(x + i * (s - s * 0.12), y + j * (s - s * 0.1), s * 0.12, s * 0.1));
  // targhetta col codice (solo se il container è abbastanza grande da leggerla)
  if (s > 26) { ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.fillRect(x + s * 0.2, y + s * 0.38, s * 0.6, s * 0.22); ctx.fillStyle = '#222'; ctx.font = `800 ${s * 0.15}px system-ui,sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(SIGLE[(col + seme) % SIGLE.length], x + s / 2, y + s * 0.495); }
  ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = 1;
}

// 🌅 sfondo: tramonto sul golfo, Lanterna col faro, una nave lontana e i gabbiani
const gabbiani = Array.from({ length: 4 }, (_, i) => ({ x: Math.random(), y: 0.06 + Math.random() * 0.12, v: 0.012 + Math.random() * 0.02, f: Math.random() * TAU, d: i % 2 ? 1 : -1 }));
export function sfondo(ctx, W, H, t, by) {
  const oriz = Math.max(40, by * 0.75);
  const cielo = ctx.createLinearGradient(0, 0, 0, oriz); cielo.addColorStop(0, '#2b1d4a'); cielo.addColorStop(0.55, '#b5507a'); cielo.addColorStop(1, '#f6a65a');
  ctx.fillStyle = cielo; ctx.fillRect(0, 0, W, oriz);
  // sole che tramonta
  const sg = ctx.createRadialGradient(W * 0.3, oriz, 2, W * 0.3, oriz, oriz * 0.9); sg.addColorStop(0, 'rgba(255,230,150,.95)'); sg.addColorStop(0.25, 'rgba(255,170,90,.6)'); sg.addColorStop(1, 'rgba(255,140,80,0)');
  ctx.fillStyle = sg; ctx.fillRect(0, 0, W, oriz);
  // il Carso sullo sfondo
  ctx.fillStyle = '#5a3355'; ctx.beginPath(); ctx.moveTo(0, oriz); for (let x = 0; x <= W; x += 20) ctx.lineTo(x, oriz - 10 - Math.sin(x * 0.013) * 7 - Math.sin(x * 0.041) * 4); ctx.lineTo(W, oriz); ctx.fill();
  // mare
  const mare = ctx.createLinearGradient(0, oriz, 0, H); mare.addColorStop(0, '#d9876b'); mare.addColorStop(0.08, '#3d5a8a'); mare.addColorStop(1, '#13243f');
  ctx.fillStyle = mare; ctx.fillRect(0, oriz, W, H - oriz);
  ctx.strokeStyle = 'rgba(255,200,150,.25)'; ctx.lineWidth = 1.5;
  for (let i = 0; i < 9; i++) { const y = oriz + 6 + i * i * 5, o = (t / (900 + i * 200)) % 1; ctx.beginPath(); for (let x = -20; x < W + 20; x += 16) ctx.lineTo(x + o * 32, y + Math.sin(x * 0.05 + t / 700 + i) * (1 + i * 0.3)); ctx.stroke(); }
  // nave lontana che passa piano
  const nx = ((t / 90000) % 1) * (W + 160) - 80;
  ctx.fillStyle = '#2a1e3a'; ctx.beginPath(); ctx.moveTo(nx - 34, oriz - 2); ctx.lineTo(nx + 30, oriz - 2); ctx.lineTo(nx + 24, oriz + 5); ctx.lineTo(nx - 30, oriz + 5); ctx.fill();
  ctx.fillRect(nx - 22, oriz - 9, 30, 7); ctx.fillRect(nx + 12, oriz - 15, 9, 13);
  // la Lanterna, col faro che lampeggia
  const lx = W - 34, ly = oriz + 4;
  ctx.fillStyle = '#3a2a3a'; ctx.fillRect(lx - 30, ly, 60, 5); ctx.fillStyle = '#e8dccb'; ctx.beginPath(); ctx.moveTo(lx - 6, ly); ctx.lineTo(lx - 4, ly - 34); ctx.lineTo(lx + 4, ly - 34); ctx.lineTo(lx + 6, ly); ctx.fill();
  ctx.fillStyle = '#3a2a3a'; ctx.fillRect(lx - 6, ly - 40, 12, 6); ctx.beginPath(); ctx.arc(lx, ly - 41, 6, Math.PI, 0); ctx.fill();
  const lampo = (Math.sin(t / 380) + 1) / 2; ctx.fillStyle = `rgba(255,240,170,${0.4 + lampo * 0.6})`; ctx.beginPath(); ctx.arc(lx, ly - 37, 3, 0, TAU); ctx.fill();
  if (lampo > 0.6) { const fg = ctx.createRadialGradient(lx, ly - 37, 0, lx, ly - 37, 40); fg.addColorStop(0, 'rgba(255,240,170,.5)'); fg.addColorStop(1, 'rgba(255,240,170,0)'); ctx.fillStyle = fg; ctx.fillRect(lx - 40, ly - 77, 80, 80); }
  // gabbiani
  ctx.strokeStyle = '#fff6ee'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  for (const g of gabbiani) { g.x += g.v * g.d * 0.016; if (g.x > 1.1) g.x = -0.1; if (g.x < -0.1) g.x = 1.1; const x = g.x * W, y = g.y * oriz * 1.4 + Math.sin(t / 900 + g.f) * 6, al = Math.sin(t / 160 + g.f) * 4;
    ctx.beginPath(); ctx.moveTo(x - 7, y - al); ctx.quadraticCurveTo(x - 3, y - 4, x, y); ctx.quadraticCurveTo(x + 3, y - 4, x + 7, y - al); ctx.stroke(); }
  return oriz;
}

// ⚓ il molo: lastre di cemento, bordo giallo e nero, bitte agli angoli
export function molo(ctx, rr, bx, by, cell, N) {
  const S = cell * N;
  ctx.fillStyle = '#2b2b33'; rr(bx - 12, by - 12, S + 24, S + 24, 6); ctx.fill();
  // bordo a strisce gialle e nere
  ctx.save(); rr(bx - 12, by - 12, S + 24, S + 24, 6); ctx.clip();
  for (let i = -S; i < S * 2; i += 16) { ctx.fillStyle = '#f2c230'; ctx.beginPath(); ctx.moveTo(bx - 12 + i, by - 12); ctx.lineTo(bx - 4 + i, by - 12); ctx.lineTo(bx - 4 + i - S - 24, by + S + 12); ctx.lineTo(bx - 12 + i - S - 24, by + S + 12); ctx.fill(); }
  ctx.restore();
  const cem = ctx.createLinearGradient(bx, by, bx + S, by + S); cem.addColorStop(0, '#8d8f94'); cem.addColorStop(1, '#6d7075');
  ctx.fillStyle = cem; ctx.fillRect(bx - 4, by - 4, S + 8, S + 8);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    ctx.fillStyle = (x + y) % 2 ? 'rgba(255,255,255,.04)' : 'rgba(0,0,0,.05)'; ctx.fillRect(bx + x * cell + 1, by + y * cell + 1, cell - 2, cell - 2);
    ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.setLineDash([cell * 0.12, cell * 0.1]); ctx.lineWidth = 1; ctx.strokeRect(bx + x * cell + cell * 0.12, by + y * cell + cell * 0.12, cell * 0.76, cell * 0.76); ctx.setLineDash([]);
  }
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1; for (let i = 1; i < N; i++) { ctx.beginPath(); ctx.moveTo(bx + i * cell, by - 4); ctx.lineTo(bx + i * cell, by + S + 4); ctx.moveTo(bx - 4, by + i * cell); ctx.lineTo(bx + S + 4, by + i * cell); ctx.stroke(); }
  // bitte
  [[bx - 12, by + S + 12], [bx + S + 12, by + S + 12]].forEach(([x, y]) => { ctx.fillStyle = '#1c1c22'; ctx.beginPath(); ctx.arc(x, y, 7, 0, TAU); ctx.fill(); ctx.fillStyle = '#44444e'; ctx.beginPath(); ctx.arc(x - 1.5, y - 1.5, 4, 0, TAU); ctx.fill(); });
}

// 🏗️ la gru a portale: due gambe ai lati del molo, la trave in alto, il carrello che corre
export function gru(ctx, bx, by, cell, N, lavori, t, carr) {
  const S = cell * N, ty = by - cell * 0.95, gL = bx - 20, gR = bx + S + 20, gamba = (x) => {
    ctx.fillStyle = '#e0962a'; ctx.fillRect(x - 5, ty, 10, by + S + 14 - ty);
    ctx.strokeStyle = '#b06d14'; ctx.lineWidth = 1.5; for (let y = ty + 10; y < by + S; y += 22) { ctx.beginPath(); ctx.moveTo(x - 5, y); ctx.lineTo(x + 5, y + 11); ctx.moveTo(x + 5, y); ctx.lineTo(x - 5, y + 11); ctx.stroke(); }
  };
  gamba(gL); gamba(gR);
  // trave
  ctx.fillStyle = '#f2ab35'; ctx.fillRect(gL - 10, ty - 12, gR - gL + 20, 12); ctx.fillStyle = '#b06d14'; ctx.fillRect(gL - 10, ty - 2, gR - gL + 20, 3);
  ctx.strokeStyle = '#b06d14'; ctx.lineWidth = 1; for (let x = gL - 6; x < gR + 6; x += 14) { ctx.beginPath(); ctx.moveTo(x, ty - 11); ctx.lineTo(x + 7, ty - 3); ctx.lineTo(x + 14, ty - 11); ctx.stroke(); }
  ctx.fillStyle = '#2b2b33'; ctx.fillRect(gR - 4, ty - 24, 22, 14); ctx.fillStyle = '#9fe8ff'; ctx.fillRect(gR, ty - 21, 8, 6); // cabina del gruista
  // carrello e lavori in corso (uno per riga/colonna fatta)
  let cx = carr.x;
  for (const L of lavori) {
    const k = (t - L.t0) / 1150; if (k < 0) continue;
    const tx = bx + (L.tipo === 'r' ? S / 2 : (L.idx + 0.5) * cell), yRiga = by + (L.tipo === 'r' ? L.idx * cell : 0);
    const scendi = Math.min(1, k / 0.25), su = Math.max(0, (k - 0.35) / 0.65), e = su * su;
    const x = cx + (tx - cx) * Math.min(1, k / 0.2) + e * (gR + 140 - tx);
    const ganciY = ty + (yRiga - ty - cell * 0.12) * scendi - e * (yRiga - ty + cell * N * 0.2);
    // carrello
    ctx.fillStyle = '#2b2b33'; ctx.fillRect(x - 14, ty - 8, 28, 9); ctx.fillStyle = '#ffd23f'; ctx.fillRect(x - 12, ty - 6, 4, 4);
    // cavi e spreader
    const lw = L.tipo === 'r' ? S * 0.98 : cell * 0.9, sx = x - lw / 2;
    ctx.strokeStyle = '#1c1c22'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x - 6, ty); ctx.lineTo(sx + 4, ganciY); ctx.moveTo(x + 6, ty); ctx.lineTo(sx + lw - 4, ganciY); ctx.stroke();
    ctx.fillStyle = '#f2c230'; ctx.fillRect(sx, ganciY - 4, lw, 6); ctx.fillStyle = '#1c1c22'; for (let i = 0; i <= 4; i++) ctx.fillRect(sx + (i * (lw - 4)) / 4, ganciY - 6, 4, 4);
    // i container agganciati salgono e vanno via
    if (k > 0.3) {
      const dx = x - tx, dy = ganciY + cell * 0.12 - yRiga, a = Math.max(0, 1 - Math.max(0, (k - 0.85) / 0.15));
      L.celle.forEach((c) => L.disegna(bx + c.x * cell + dx, by + c.y * cell + dy, c.col, a, c.x + c.y));
    }
    cx = x;
  }
  if (!lavori.length) { carr.x += (gR - 30 - carr.x) * 0.05; cx = carr.x; ctx.fillStyle = '#2b2b33'; ctx.fillRect(cx - 14, ty - 8, 28, 9); ctx.strokeStyle = '#1c1c22'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(cx, ty); ctx.lineTo(cx, ty + 16); ctx.stroke(); ctx.fillStyle = '#f2c230'; ctx.fillRect(cx - 10, ty + 16, 20, 4); }
  else carr.x = cx;
}

// 🔊 i suoni del porto
export const suoni = {
  gancio() { beep(90, 0.08, 'square', 0.05, -20); noise(0.06, 0.04); beep(140, 0.06, 'square', 0.03, 0, 0.12); },
  argano() { beep(70, 0.5, 'sawtooth', 0.02, 60, 0.3); },
  sirena() { beep(110, 1.1, 'sawtooth', 0.045, -6); beep(165, 1.1, 'sawtooth', 0.025, -8); beep(110, 0.7, 'sawtooth', 0.04, -4, 1.3); },
  gabbiano(d = 0) { beep(1900, 0.11, 'triangle', 0.03, -800, d); beep(1700, 0.13, 'triangle', 0.03, -700, d + 0.15); beep(1500, 0.18, 'triangle', 0.025, -600, d + 0.32); },
  posa(n) { beep(120 + n * 8, 0.07, 'square', 0.035, -40); noise(0.05, 0.025); },
};

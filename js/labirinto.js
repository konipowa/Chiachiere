// 🌀 Labirinto in prima persona (21 dic 2026, idea di Kamy): chi torna dopo tanto tempo deve ritrovare la strada per Chiacchiere.
// Finto 3D (raycasting): avanti, gira a sinistra, gira a destra. Il labirinto è sempre diverso e si può sempre finire:
// ogni punto è collegato, e l'uscita è il punto più lontano dalla partenza. C'è sempre «Salta».
import { faccina } from './mascotte.js?v=253';
const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // nord est sud ovest

export function creaLabirinto(C = 4, R = 5, caso = Math.random) {
  const W = C * 2 + 1, H = R * 2 + 1, g = Array.from({ length: H }, () => Array(W).fill(1));
  const pila = [[0, R - 1]]; g[(R - 1) * 2 + 1][1] = 0;
  while (pila.length) {
    const [x, y] = pila[pila.length - 1];
    const v = DIR.filter(([a, b]) => x + a >= 0 && y + b >= 0 && x + a < C && y + b < R && g[(y + b) * 2 + 1][(x + a) * 2 + 1]);
    if (!v.length) { pila.pop(); continue; }
    const [a, b] = v[Math.floor(caso() * v.length)];
    g[y * 2 + 1 + b][x * 2 + 1 + a] = 0; g[(y + b) * 2 + 1][(x + a) * 2 + 1] = 0; pila.push([x + a, y + b]);
  }
  const da = { x: 1, y: H - 2 }, dist = distanze(g, da.x, da.y); let ex = da.x, ey = da.y;
  for (let y = 1; y < H; y += 2) for (let x = 1; x < W; x += 2) if (dist[y][x] > dist[ey][ex]) { ex = x; ey = y; }
  const via = DIR.findIndex(([a, b]) => g[ey + b][ex + a] === 0), po = DIR[(via + 2) % 4]; // la porta sta in fondo, di fronte a chi arriva
  g[ey + po[1]][ex + po[0]] = 2;
  return { g, W, H, da, dir: DIR.findIndex(([a, b]) => g[da.y + b][da.x + a] === 0), uscita: { x: ex, y: ey, px: ex + po[0], py: ey + po[1] }, passi: dist[ey][ex] / 2 };
}
export function distanze(g, sx, sy) {
  const d = g.map((r) => r.map(() => -1)), q = [[sx, sy]]; d[sy][sx] = 0;
  for (let i = 0; i < q.length; i++) { const [x, y] = q[i]; for (const [a, b] of DIR) if (g[y + b]?.[x + a] === 0 && d[y + b][x + a] < 0) { d[y + b][x + a] = d[y][x] + 1; q.push([x + a, y + b]); } }
  return d;
}

function pietra(seme, scritta) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); let s = seme;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  x.fillStyle = '#6f675c'; x.fillRect(0, 0, 64, 64);
  for (let i = 0; i < 4; i++) for (let j = -1; j < 3; j++) { const l = 118 + r() * 46; x.fillStyle = `rgb(${l + 14},${l + 6},${l - 10})`; x.fillRect(j * 26 + (i % 2) * 13 + 1, i * 16 + 1, 24, 14); x.fillStyle = 'rgba(255,255,255,.13)'; x.fillRect(j * 26 + (i % 2) * 13 + 1, i * 16 + 1, 24, 2); }
  for (let i = 0; i < 50; i++) { x.fillStyle = r() < .5 ? 'rgba(0,0,0,.12)' : 'rgba(255,255,255,.08)'; x.fillRect(r() * 64, r() * 64, 2, 2); }
  if (scritta) { x.fillStyle = '#fff4dc'; x.fillRect(9, 15, 46, 30); x.strokeStyle = '#d2553f'; x.lineWidth = 2; x.strokeRect(10, 16, 44, 28); x.fillStyle = '#d2553f'; x.textAlign = 'center'; x.font = 'bold 9px system-ui'; scritta.split('|').forEach((t, i, a) => x.fillText(t, 32, 33 + (i - (a.length - 1) / 2) * 10, 42)); }
  return c;
}
function porta() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.drawImage(pietra(9), 0, 0); const g = x.createLinearGradient(0, 8, 0, 64); g.addColorStop(0, '#ff9a5a'); g.addColorStop(1, '#ff5d6c');
  x.fillStyle = '#ffe9a8'; x.fillRect(8, 6, 48, 58); x.fillStyle = g; x.fillRect(11, 9, 42, 55);
  x.fillStyle = '#fff'; x.beginPath(); x.roundRect(18, 20, 28, 19, 8); x.fill(); x.beginPath(); x.moveTo(24, 37); x.lineTo(23, 45); x.lineTo(32, 38); x.fill();
  x.fillStyle = '#ff5d6c'; for (const q of [25, 32, 39]) { x.beginPath(); x.arc(q, 29.5, 2.2, 0, 7); x.fill(); }
  x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(47, 50, 2.5, 0, 7); x.fill(); return c;
}

export function apriLabirinto({ h, onFine } = {}) {
  return new Promise((ok) => {
    const L = creaLabirinto(), { g } = L;
    const tex = [pietra(3), pietra(77), pietra(41, 'DE QUA|NO SE PASSA'), pietra(12, 'BORA|FORTE'), pietra(55, 'TI SON|PERSO?')], tPorta = porta();
    let px = L.da.x + .5, py = L.da.y + .5, dir = L.dir, ang = dir * Math.PI / 2 - Math.PI / 2, mossa = null, tenuto = null, passi = 0, finito = false, morto = false, inizio = performance.now(), aiuto = false;
    const visti = new Set([L.da.x + ',' + L.da.y]);
    const cv = h('canvas', { class: 'lab-cv', width: 240, height: 300 }), mappa = h('canvas', { class: 'lab-mappa', width: L.W * 6, height: L.H * 6 });
    const fac = h('div', { class: 'lab-fac' }); fac.innerHTML = faccina('occhiolino', 46);
    const dico = h('div', { class: 'lab-dico' }, 'Bentornato! Mi ero perso senza di te… e adesso ti sei perso tu. Trova la porta di Chiacchiere!');
    const tasto = (k, t, l) => { const b = h('button', { class: 'lab-t', 'aria-label': l }, t);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); tenuto = k; fai(k); }); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, () => { if (tenuto === k) tenuto = null; }); return b; };
    const root = h('div', { class: 'lab-root', role: 'dialog', 'aria-label': 'Labirinto' },
      h('div', { class: 'lab-top' }, h('b', {}, '🌀 Ritrova la strada'), h('button', { class: 'lab-salta', onclick: () => chiudi(false) }, 'Salta ›')),
      h('div', { class: 'lab-vista' }, cv, mappa), h('div', { class: 'lab-coc' }, fac, dico),
      h('div', { class: 'lab-tasti' }, tasto('sx', '↺', 'Gira a sinistra'), tasto('su', '⬆', 'Avanti'), tasto('dx', '↻', 'Gira a destra')));
    const x = cv.getContext('2d'), mx = mappa.getContext('2d');
    const cella = () => [Math.floor(px), Math.floor(py)];
    function fai(k) {
      if (mossa || finito) return; const t0 = performance.now();
      if (k === 'sx' || k === 'dx') { const v = k === 'dx' ? 1 : -1; mossa = { t0, ms: 230, a0: ang, a1: ang + v * Math.PI / 2 }; dir = (dir + v + 4) % 4; return; }
      const [cx, cy] = cella(), [a, b] = DIR[dir], q = g[cy + b][cx + a];
      if (q === 2) return vinci();
      if (q === 1) { navigator.vibrate?.(20); mossa = { t0, ms: 160, sbatti: [a, b], x0: px, y0: py }; return; }
      passi++; mossa = { t0, ms: 380, x0: px, y0: py, x1: px + a * 2, y1: py + b * 2 };
    }
    const tasti = (e) => { const k = { ArrowUp: 'su', w: 'su', ArrowLeft: 'sx', a: 'sx', ArrowRight: 'dx', d: 'dx' }[e.key]; if (k) { e.preventDefault(); fai(k); } };
    addEventListener('keydown', tasti);
    function disegna() {
      const W = cv.width, H = cv.height, oriz = H / 2;
      let s = x.createLinearGradient(0, 0, 0, oriz); s.addColorStop(0, '#16224a'); s.addColorStop(1, '#6b5b8e'); x.fillStyle = s; x.fillRect(0, 0, W, oriz);
      x.fillStyle = '#fff'; for (let i = 0; i < 40; i++) { const sx = ((i * 97.3 - ang * 153) % 480 + 480) % 480; if (sx < W) x.fillRect(sx, (i * 53) % (oriz - 30), 1.4, 1.4); }
      s = x.createLinearGradient(0, oriz, 0, H); s.addColorStop(0, '#2a2530'); s.addColorStop(1, '#7c705f'); x.fillStyle = s; x.fillRect(0, oriz, W, oriz);
      const FOV = 1.15, piano = W / 2 / Math.tan(FOV / 2);
      for (let c = 0; c < W; c++) {
        const ra = ang + Math.atan((c - W / 2) / piano), dx = Math.cos(ra), dy = Math.sin(ra);
        let ix = Math.floor(px), iy = Math.floor(py); const ddx = Math.abs(1 / dx), ddy = Math.abs(1 / dy), stx = dx < 0 ? -1 : 1, sty = dy < 0 ? -1 : 1;
        let tx = (dx < 0 ? px - ix : ix + 1 - px) * ddx, ty = (dy < 0 ? py - iy : iy + 1 - py) * ddy, lato = 0;
        for (let n = 0; n < 60; n++) { if (tx < ty) { tx += ddx; ix += stx; lato = 0; } else { ty += ddy; iy += sty; lato = 1; } if (!g[iy] || g[iy][ix] !== 0) break; }
        const d = Math.max(.05, lato ? ty - ddy : tx - ddx), dp = d * Math.cos(ra - ang), hh = piano / dp * 1.05;
        let u = lato ? px + d * dx : py + d * dy; u -= Math.floor(u); if ((lato === 0 && dx < 0) || (lato === 1 && dy > 0)) u = 1 - u;
        const usc = g[iy]?.[ix] === 2, T = usc ? tPorta : tex[(ix * 7 + iy * 13) % 11 === 0 ? 2 + (ix + iy) % 3 : (ix + iy) % 2];
        x.drawImage(T, Math.min(63, Math.floor(u * 64)), 0, 1, 64, c, oriz - hh / 2, 1, hh);
        const buio = Math.min(usc ? .35 : .86, dp * .1 + (lato ? .12 : 0)); x.fillStyle = `rgba(18,14,34,${buio})`; x.fillRect(c, oriz - hh / 2 - 1, 1, hh + 2);
      }
      // mappa: solo dove sei già stato
      const z = 6; mx.clearRect(0, 0, mappa.width, mappa.height); mx.fillStyle = 'rgba(255,255,255,.75)';
      for (const k of visti) { const [a, b] = k.split(',').map(Number); mx.fillRect(a * z, b * z, z, z); }
      if (aiuto) { mx.fillStyle = '#ffd23f'; mx.fillRect(L.uscita.x * z, L.uscita.y * z, z, z); }
      mx.save(); mx.translate(px * z, py * z); mx.rotate(ang); mx.fillStyle = '#ff5d6c'; mx.beginPath(); mx.moveTo(6, 0); mx.lineTo(-4, -4); mx.lineTo(-4, 4); mx.fill(); mx.restore();
    }
    function giro(t) {
      if (morto) return;
      if (mossa) { const p = Math.max(0, Math.min(1, (t - mossa.t0) / mossa.ms)), e = p * p * (3 - 2 * p);
        if (mossa.a1 != null) ang = mossa.a0 + (mossa.a1 - mossa.a0) * e;
        else if (mossa.sbatti) { const k = Math.sin(p * Math.PI) * .14; px = mossa.x0 + mossa.sbatti[0] * k; py = mossa.y0 + mossa.sbatti[1] * k; }
        else { px = mossa.x0 + (mossa.x1 - mossa.x0) * e; py = mossa.y0 + (mossa.y1 - mossa.y0) * e; visti.add(Math.floor(px) + ',' + Math.floor(py)); }
        if (p >= 1) { mossa = null; if (tenuto) fai(tenuto); } }
      if (!aiuto && !finito && t - inizio > 60000) { aiuto = true; dico.textContent = 'Dai, ti aiuto: il quadratino giallo sulla mappa è la porta 🟡'; }
      disegna(); requestAnimationFrame(giro);
    }
    function vinci() {
      finito = true; navigator.vibrate?.([40, 60, 120]); import('./muro-audio.js?v=253').then((m) => m.suono('monete')).catch(() => {});
      fac.innerHTML = faccina('felice', 46); dico.textContent = `Eccoti a casa! 🎉 Trovata in ${passi} passi.`;
      root.classList.add('vinto'); root.append(h('div', { class: 'lab-fine' }, h('div', { style: 'font-size:64px' }, '🏠'), h('h2', {}, 'Bentornato a Chiacchiere!'), h('p', {}, 'Ci sei mancato, dai. Entra che è caldo.'), h('button', { class: 'btn', onclick: () => chiudi(true) }, 'Entra')));
    }
    function chiudi(vinto) { if (morto) return; morto = true; removeEventListener('keydown', tasti); root.classList.add('via'); setTimeout(() => root.remove(), 300); onFine?.(vinto); ok(vinto); }
    document.body.append(root); requestAnimationFrame(giro);
    root.__lab = { L, stato: () => ({ px, py, dir, finito, fermo: !mossa }), fai }; // per le prove
  });
}

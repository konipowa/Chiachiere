// 🚋 Skin «Trieste in bus» per Ingorgo di Bus: le Rive col mare, i masegni di piazza Unità,
// i bus arancioni coi numeri delle linee, il Tram de Opcina coi suoi pantografi, lampioni in ghisa,
// bitte, gabbiani… e ogni tanto la bora che spazza tutto. Suoni sintetizzati, niente file.
// Il colore dei mezzi e dei passeggeri resta quello del gioco: è lui che dice chi sale dove.

const LINEE = ['6', '17', '9', '10', '36', '20', '30', '1', '8', '5', '15', '4'];
function rng(seed) { let s = seed | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = (c) => Math.max(0, Math.min(255, Math.round(c * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
const mix = (hex, k) => { const n = parseInt(hex.slice(1), 16); const f = (c) => Math.round(c + (255 - c) * k); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };

export function creaTrieste({ ctx, COLORS, SKIN, HAIR }) {
  let CW = 0, CH = 0, geo = {}, L = null, dpr = 1, time = 0, livello = 1;
  let bg = null, decor = [], gabbiani = [], foglie = [], striature = [], barca = null;
  const bora = { t: 0, prossima: 9 + Math.random() * 6, forza: 0, dur: 0, scritta: 0, vista: false };

  /* ───────────── suoni ───────────── */
  let AC = null, rumore = null;
  const suonoOn = () => { try { return localStorage.getItem('bus-suono') !== '0'; } catch { return true; } };
  function ac() { if (!suonoOn()) return null; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch { return null; } }
  function bufRumore(a) { if (rumore) return rumore; const b = a.createBuffer(1, a.sampleRate * 2, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return (rumore = b); }
  function soffio(a, t, dur, f0, f1, g, tipo = 'bandpass', q = 1) {
    const s = a.createBufferSource(), fl = a.createBiquadFilter(), v = a.createGain(); s.buffer = bufRumore(a);
    fl.type = tipo; fl.Q.value = q; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + Math.min(0.05, dur * 0.2)); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl).connect(v).connect(a.destination); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  }
  function tono(a, t, f, dur, g, tipo = 'sine', f2) {
    const o = a.createOscillator(), v = a.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + 0.008); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(v).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  const SUONI = {
    // freno ad aria + motore che parte
    bus() { const a = ac(); if (!a) return; const t = a.currentTime; soffio(a, t, 0.32, 4200, 2200, 0.16, 'highpass', 0.7);
      const o = a.createOscillator(), fl = a.createBiquadFilter(), v = a.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(48, t + 0.15); o.frequency.exponentialRampToValueAtTime(95, t + 0.9);
      fl.type = 'lowpass'; fl.frequency.value = 340; v.gain.setValueAtTime(0.0001, t + 0.15); v.gain.exponentialRampToValueAtTime(0.09, t + 0.3); v.gain.exponentialRampToValueAtTime(0.0001, t + 1.0);
      o.connect(fl).connect(v).connect(a.destination); o.start(t + 0.15); o.stop(t + 1.05); },
    // la campanella del tram: din-din
    tram() { const a = ac(); if (!a) return; const t = a.currentTime; for (const d of [0, 0.2]) { tono(a, t + d, 1568, 0.55, 0.12); tono(a, t + d, 3920, 0.25, 0.03); tono(a, t + d, 2350, 0.4, 0.025); } },
    // clacson: bloccato
    clacson() { const a = ac(); if (!a) return; const t = a.currentTime; for (const d of [0, 0.16]) { tono(a, t + d, 392, 0.11, 0.05, 'square'); tono(a, t + d, 494, 0.11, 0.04, 'square'); } },
    sale() { const a = ac(); if (!a) return; tono(a, a.currentTime, 700 + Math.random() * 300, 0.07, 0.025, 'triangle'); },
    gabbiano() { const a = ac(); if (!a) return; const t = a.currentTime; for (const [d, f] of [[0, 1500], [0.22, 1650], [0.46, 1400]]) { const o = a.createOscillator(), v = a.createGain(), lfo = a.createOscillator(), lg = a.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 0.8, t + d); o.frequency.linearRampToValueAtTime(f, t + d + 0.05); o.frequency.exponentialRampToValueAtTime(f * 0.55, t + d + 0.2);
      lfo.frequency.value = 38; lg.gain.value = 60; lfo.connect(lg).connect(o.frequency); const fl = a.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = 1800; fl.Q.value = 2;
      v.gain.setValueAtTime(0.0001, t + d); v.gain.exponentialRampToValueAtTime(0.05, t + d + 0.02); v.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.2);
      o.connect(fl).connect(v).connect(a.destination); o.start(t + d); lfo.start(t + d); o.stop(t + d + 0.22); lfo.stop(t + d + 0.22); } },
    bora() { const a = ac(); if (!a) return; const t = a.currentTime; soffio(a, t, 2.8, 260, 1300, 0.2, 'bandpass', 0.8); soffio(a, t + 0.5, 2.4, 1600, 500, 0.08, 'bandpass', 2); },
    vince() { SUONI.tram(); setTimeout(() => SUONI.gabbiano(), 500); },
  };

  /* ───────────── preparazione: sfondo fisso (masegni) e arredo ───────────── */
  function layout(cw, ch, g, lv, Lv, d) {
    CW = cw; CH = ch; geo = g; livello = lv; L = Lv; dpr = d;
    bg = document.createElement('canvas'); bg.width = CW * dpr; bg.height = CH * dpr;
    const b = bg.getContext('2d'); b.setTransform(dpr, 0, 0, dpr, 0, 0);
    const r = rng(lv * 101 + 5);
    // masegni: lastre di arenaria grigia posate a corsi
    b.fillStyle = '#a9a191'; b.fillRect(0, 0, CW, CH);
    for (let y = -4, row = 0; y < CH; y += 21, row++) {
      let x = -((row * 17) % 40);
      while (x < CW) { const w = 30 + r() * 26, t = 0.92 + r() * 0.14;
        b.fillStyle = shade('#bdb4a2', t); b.fillRect(x + 0.8, y + 0.8, w - 1.6, 21 - 1.6);
        if (r() < 0.35) { b.fillStyle = 'rgba(255,255,255,.07)'; b.fillRect(x + 2, y + 2, w * 0.5, 3); }
        if (r() < 0.2) { b.fillStyle = 'rgba(60,50,40,.08)'; b.beginPath(); b.ellipse(x + w * r(), y + 10, 5 + r() * 6, 3, 0, 0, 7); b.fill(); }
        x += w; }
    }
    // puntini e usura
    for (let i = 0; i < 700; i++) { b.fillStyle = r() < 0.5 ? 'rgba(255,255,255,.08)' : 'rgba(50,40,30,.08)'; b.fillRect(r() * CW, r() * CH, 1.2, 1.2); }
    // la piazza del parcheggio: grandi lastre con le fasce chiare, come piazza Unità
    const { bx, by, cell } = geo, PW = cell * L.W, PH = cell * L.H;
    b.fillStyle = 'rgba(0,0,0,.25)'; b.beginPath(); b.roundRect(bx - 10, by - 6, PW + 20, PH + 20, 14); b.fill();
    b.fillStyle = '#efe9dc'; b.beginPath(); b.roundRect(bx - 11, by - 11, PW + 22, PH + 22, 14); b.fill();
    b.strokeStyle = 'rgba(120,105,80,.35)'; b.lineWidth = 1; // giunti della pietra d'Istria
    for (let x = bx - 11 + 24; x < bx + PW + 11; x += 34) { b.beginPath(); b.moveTo(x, by - 11); b.lineTo(x, by - 3); b.moveTo(x, by + PH + 3); b.lineTo(x, by + PH + 11); b.stroke(); }
    for (let y = by - 11 + 24; y < by + PH + 11; y += 34) { b.beginPath(); b.moveTo(bx - 11, y); b.lineTo(bx - 3, y); b.moveTo(bx + PW + 3, y); b.lineTo(bx + PW + 11, y); b.stroke(); }
    for (let y = 0; y < L.H; y++) for (let x = 0; x < L.W; x++) {
      const t = 0.9 + r() * 0.16; b.fillStyle = shade('#8e8a80', t); b.fillRect(bx + x * cell, by + y * cell, cell, cell);
      b.fillStyle = 'rgba(255,255,255,.05)'; b.fillRect(bx + x * cell + 3, by + y * cell + 3, cell * 0.4, 2);
      for (let k = 0; k < 4; k++) { b.fillStyle = 'rgba(30,25,20,.12)'; b.fillRect(bx + (x + r()) * cell, by + (y + r()) * cell, 1.3, 1.3); }
    }
    b.strokeStyle = '#ddd5c3'; b.lineWidth = Math.max(2, cell * 0.06);
    b.beginPath(); for (let x = 0; x <= L.W; x++) { b.moveTo(bx + x * cell, by); b.lineTo(bx + x * cell, by + PH); } for (let y = 0; y <= L.H; y++) { b.moveTo(bx, by + y * cell); b.lineTo(bx + PW, by + y * cell); } b.stroke();
    b.strokeStyle = 'rgba(0,0,0,.18)'; b.lineWidth = 1; b.strokeRect(bx + 0.5, by + 0.5, PW - 1, PH - 1);
    // ombra calda della sera sul bordo
    const vg = b.createRadialGradient(CW * 0.2, -CH * 0.1, 10, CW * 0.5, CH * 0.5, CH); vg.addColorStop(0, 'rgba(255,220,160,.12)'); vg.addColorStop(1, 'rgba(40,30,60,.18)'); b.fillStyle = vg; b.fillRect(0, 0, CW, CH);
    barca = { x: CW * (0.2 + r() * 0.5), v: 4 + r() * 4, dir: r() < 0.5 ? 1 : -1 };
  }
  // arredo urbano al posto di alberi e cespugli
  function arredo(lista, lv) {
    const r = rng(lv * 57 + 3), tipi = ['lampione', 'bitta', 'panchina', 'gabbiano', 'vespa', 'fioriera', 'lampione', 'gabbiano'];
    decor = lista.filter((d) => d.k !== 'tuft').map((d, i) => ({ ...d, k: d.k === 'tree' ? 'platano' : tipi[Math.floor(r() * tipi.length)], a: r() * 6.28, c: ['#d84a3a', '#2f80ed', '#f2c94c', '#6fcf97'][Math.floor(r() * 4)], ph: r() * 6 }));
  }

  /* ───────────── pezzi da disegnare ───────────── */
  const vento = () => bora.forza; // 0..1
  function sfondo() { if (bg) ctx.drawImage(bg, 0, 0, CW, CH); }

  // le Rive: mare in alto, il bordo in pietra con le bitte, e la fermata
  function fila() {
    const { qH } = geo, seaH = Math.min(34, qH * 0.24);
    ctx.save(); ctx.beginPath(); ctx.roundRect(6, 4, CW - 12, qH, 16); ctx.clip();
    // marciapiede della riva, un po' più chiaro
    ctx.fillStyle = 'rgba(236,228,212,.55)'; ctx.fillRect(6, 4, CW - 12, qH);
    // mare
    const sg = ctx.createLinearGradient(0, 4, 0, 4 + seaH); sg.addColorStop(0, '#1d5f8f'); sg.addColorStop(1, '#3a8fbf');
    ctx.fillStyle = sg; ctx.fillRect(6, 4, CW - 12, seaH);
    ctx.strokeStyle = `rgba(255,255,255,${0.35 + vento() * 0.4})`; ctx.lineWidth = 1.2;
    for (let i = 0; i < 18; i++) { const wx = ((i * 53 + time * (12 + vento() * 60) * (i % 2 ? 1 : 0.7)) % (CW + 40)) - 20, wy = 9 + ((i * 7) % (seaH - 8));
      ctx.beginPath(); ctx.arc(CW - wx, wy, 4 + (i % 3), Math.PI * 1.1, Math.PI * 1.9); ctx.stroke(); }
    // riflessi del sole
    ctx.fillStyle = 'rgba(255,236,180,.5)'; for (let i = 0; i < 7; i++) { const gx = CW * 0.62 + Math.sin(time * 0.7 + i) * 26 + i * 6, gy = 8 + i * (seaH / 8); ctx.fillRect(gx, gy, 6 + Math.sin(time * 3 + i) * 3, 1.4); }
    // barca a vela vista dall'alto
    if (barca) { barca.x += barca.dir * (barca.v + vento() * 20) * 0.016; if (barca.x > CW + 30) barca.x = -30; if (barca.x < -30) barca.x = CW + 30;
      const yb = 4 + seaH * 0.45; ctx.save(); ctx.translate(barca.x, yb); ctx.scale(barca.dir, 1);
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(-16, 2); ctx.lineTo(-30, 0); ctx.lineTo(-16, -1); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.quadraticCurveTo(-8, -5, 8, -2); ctx.lineTo(12, 0); ctx.lineTo(8, 2); ctx.quadraticCurveTo(-8, 5, -10, 0); ctx.fill();
      ctx.fillStyle = '#c8553a'; ctx.beginPath(); ctx.moveTo(-1, 0); ctx.lineTo(9, -7 - vento() * 3); ctx.lineTo(9, 0); ctx.fill(); ctx.restore(); }
    // Molo Audace che entra nel mare
    const mx = 16; ctx.fillStyle = '#e3dccb'; ctx.fillRect(mx, 4, 22, seaH + 2); ctx.strokeStyle = 'rgba(110,95,70,.4)'; ctx.lineWidth = 1;
    for (let y = 8; y < seaH; y += 9) { ctx.beginPath(); ctx.moveTo(mx, y); ctx.lineTo(mx + 22, y); ctx.stroke(); }
    ctx.fillStyle = '#2c2c30'; for (let y = 10; y < seaH; y += 12) { ctx.beginPath(); ctx.arc(mx + 4, y, 2.2, 0, 7); ctx.arc(mx + 18, y, 2.2, 0, 7); ctx.fill(); }
    // bordo della riva in pietra d'Istria con le bitte
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(6, 4 + seaH, CW - 12, 3);
    ctx.fillStyle = '#f1ebdf'; ctx.fillRect(6, 4 + seaH, CW - 12, 6); ctx.strokeStyle = 'rgba(120,105,80,.35)';
    for (let x = 30; x < CW; x += 28) { ctx.beginPath(); ctx.moveTo(x, 4 + seaH); ctx.lineTo(x, 10 + seaH); ctx.stroke(); }
    for (let x = 60; x < CW - 60; x += 74) { ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.arc(x + 1.5, 15 + seaH, 4.5, 0, 7); ctx.fill(); ctx.fillStyle = '#26262b'; ctx.beginPath(); ctx.arc(x, 13.5 + seaH, 4.2, 0, 7); ctx.fill(); ctx.fillStyle = '#55555c'; ctx.beginPath(); ctx.arc(x - 1, 12.5 + seaH, 1.6, 0, 7); ctx.fill(); }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(6, 4, CW - 12, qH, 16); ctx.stroke();
    // fermata: palina con il cartello arancione e la pensilina in vetro
    const px0 = CW - 46, top = 6 + seaH + 10, ph = geo.qH - seaH - 16;
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.roundRect(px0 + 4, top + 4, 34, ph, 6); ctx.fill();
    ctx.fillStyle = 'rgba(190,225,240,.55)'; ctx.beginPath(); ctx.roundRect(px0, top, 34, ph, 6); ctx.fill(); ctx.strokeStyle = '#4a4f57'; ctx.lineWidth = 2.2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(px0 + 6, top + 4); ctx.lineTo(px0 + 14, top + 4); ctx.stroke();
    ctx.fillStyle = '#2b2f36'; ctx.fillRect(px0 + 4, top + ph - 12, 26, 5); // panchina sotto la pensilina
    const sx = px0 - 10, sy = top + 6; ctx.fillStyle = '#ef7d1a'; ctx.beginPath(); ctx.roundRect(sx - 11, sy - 9, 22, 30, 4); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '900 8px system-ui'; ctx.textAlign = 'center'; ctx.fillText('BUS', sx, sy - 1);
    ctx.font = '800 6.5px system-ui'; ctx.fillText('6 · 9', sx, sy + 8); ctx.fillText('17 · 36', sx, sy + 16);
  }

  // strada con i binari del tram e le piazzole con lo zig-zag giallo
  function strada(ry, rh) {
    ctx.fillStyle = '#e9e2d3'; ctx.fillRect(0, ry - 5, CW, 5); ctx.fillRect(0, ry + rh, CW, 5);
    ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fillRect(0, ry + rh + 5, CW, 2);
    const ag = ctx.createLinearGradient(0, ry, 0, ry + rh); ag.addColorStop(0, '#454a51'); ag.addColorStop(1, '#3a3e44'); ctx.fillStyle = ag; ctx.fillRect(0, ry, CW, rh);
    ctx.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < CW; i += 7) ctx.fillRect(i, ry + ((i * 13) % rh), 1.4, 1.4);
    // binari
    for (const yy of [ry + rh * 0.3, ry + rh * 0.7]) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, yy - 4, CW, 8); ctx.fillStyle = '#9aa0a8'; ctx.fillRect(0, yy - 3.5, CW, 1.6); ctx.fillRect(0, yy + 2, CW, 1.6); }
  }
  function slot(s, i, vuota, extra) {
    const col = extra ? '#8fe3ff' : '#ffd23f';
    ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.lineJoin = 'round'; ctx.beginPath();
    // zig-zag giallo della fermata sul fondo della piazzola
    const n = 4, zx = s.w / n; ctx.moveTo(s.x, s.y); ctx.lineTo(s.x, s.y + s.h);
    for (let k = 0; k < n; k++) ctx.lineTo(s.x + zx * (k + 0.5), s.y + s.h - 6), ctx.lineTo(s.x + zx * (k + 1), s.y + s.h);
    ctx.lineTo(s.x + s.w, s.y); ctx.stroke();
    if (vuota) { ctx.fillStyle = extra ? 'rgba(143,227,255,.5)' : 'rgba(255,210,63,.55)'; ctx.font = `900 ${Math.min(14, s.w * 0.28)}px system-ui`; ctx.textAlign = 'center'; ctx.fillText('BUS', s.x + s.w / 2, s.y + s.h / 2 + 2); }
  }

  // persone: cappotto del colore del bus, e qualche dettaglio triestino (basco, sciarpa, borsa della spesa)
  function persona(x, y, s, c, k, salto = 0) {
    const lean = -vento() * s * 0.45 * (0.6 + ((k * 37) % 10) / 25), acc = (k * 2654435761) >>> 0;
    ctx.fillStyle = 'rgba(0,0,0,.2)'; ctx.beginPath(); ctx.ellipse(x + 1, y + s * 1.05, s * 0.8, s * 0.28, 0, 0, 7); ctx.fill();
    if (acc % 6 === 1) { ctx.fillStyle = '#c9a26a'; ctx.beginPath(); ctx.roundRect(x + s * 0.55, y + s * 0.1, s * 0.5, s * 0.6, 2); ctx.fill(); ctx.strokeStyle = '#7a5a30'; ctx.lineWidth = 0.8; ctx.stroke(); }
    ctx.beginPath(); ctx.roundRect(x - s * 0.72, y - s * 0.15, s * 1.44, s * 1.2, s * 0.55); ctx.fillStyle = c; ctx.fill();
    ctx.strokeStyle = shade(c, 0.65); ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.22)'; ctx.beginPath(); ctx.roundRect(x - s * 0.5, y - s * 0.05, s * 0.3, s * 0.8, s * 0.2); ctx.fill();
    if (acc % 4 === 2) { // sciarpa che sventola con la bora
      const sc = ['#f2f2f2', '#2b2b2b', '#c0392b', '#f1c40f'][acc % 4 === 2 ? (acc >> 3) % 4 : 0];
      ctx.fillStyle = sc; ctx.fillRect(x - s * 0.6, y - s * 0.12, s * 1.2, s * 0.24);
      ctx.beginPath(); ctx.moveTo(x - s * 0.5, y - s * 0.05); ctx.quadraticCurveTo(x - s * (0.9 + vento()), y + s * 0.1 + Math.sin(time * 18 + k) * vento() * 2, x - s * (1.1 + vento() * 1.4), y + s * 0.25); ctx.lineTo(x - s * 0.4, y + s * 0.15); ctx.fill();
    }
    const hx = x + lean, hy = y - s * 0.55;
    ctx.beginPath(); ctx.arc(hx, hy, s * 0.5, 0, 7); ctx.fillStyle = SKIN[k % SKIN.length]; ctx.fill();
    const nonna = acc % 9 === 4;
    if (acc % 5 === 0) { ctx.fillStyle = ['#2b2b33', '#5b3a29', '#1e3a5f'][(acc >> 4) % 3]; ctx.beginPath(); ctx.ellipse(hx, hy - s * 0.18, s * 0.58, s * 0.42, -0.2, 0, 7); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.beginPath(); ctx.arc(hx - s * 0.15, hy - s * 0.3, s * 0.12, 0, 7); ctx.fill(); }
    else { ctx.beginPath(); ctx.arc(hx, hy - s * 0.07, s * 0.52, Math.PI * 1.02, Math.PI * 1.98); ctx.fillStyle = nonna ? '#d9d9de' : HAIR[(k * 7) % HAIR.length]; ctx.fill(); if (nonna) { ctx.beginPath(); ctx.arc(hx, hy - s * 0.5, s * 0.2, 0, 7); ctx.fill(); } }
  }

  // i mezzi: bus urbano (2) o Tram de Opcina (3). o = {alpha, flash, seats, len}
  function mezzo(cx, cy, Lp, Wd, dir, color, o = {}) {
    const col = COLORS[color], ang = { u: 0, r: Math.PI / 2, d: Math.PI, l: -Math.PI / 2 }[dir], tram = o.len === 3;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang); ctx.globalAlpha = o.alpha ?? 1;
    const x = -Wd / 2, y = -Lp / 2, r = tram ? Wd * 0.42 : Math.min(Wd * 0.28, 8);
    // ombra lunga della sera
    ctx.fillStyle = 'rgba(20,15,30,.32)'; ctx.beginPath(); ctx.roundRect(x + 3, y + 5, Wd, Lp, r); ctx.fill();
    // ruote
    ctx.fillStyle = '#17191d';
    const ruote = tram ? [0.12, 0.3, 0.7, 0.88] : [0.17, 0.78];
    for (const fy of ruote) for (const fx of [x - 2.2, x + Wd - 2.8]) { ctx.beginPath(); ctx.roundRect(fx, y + Lp * fy - Lp * 0.045, 5, Lp * 0.09, 2); ctx.fill(); }
    // specchietti a orecchie (solo bus)
    if (!tram) { ctx.strokeStyle = '#1c1f24'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x + 1, y + Lp * 0.06); ctx.quadraticCurveTo(x - 3.5, y + Lp * 0.05, x - 3, y + 1); ctx.moveTo(x + Wd - 1, y + Lp * 0.06); ctx.quadraticCurveTo(x + Wd + 3.5, y + Lp * 0.05, x + Wd + 3, y + 1); ctx.stroke();
      ctx.fillStyle = '#1c1f24'; for (const mx of [x - 3, x + Wd + 3]) { ctx.beginPath(); ctx.ellipse(mx, y + 1, 1.5, 2.3, 0, 0, 7); ctx.fill(); } }
    // carrozzeria
    const gr = ctx.createLinearGradient(x, 0, x + Wd, 0); gr.addColorStop(0, shade(col, 0.7)); gr.addColorStop(0.18, col); gr.addColorStop(0.6, mix(col, 0.12)); gr.addColorStop(1, shade(col, 0.72));
    ctx.fillStyle = gr; ctx.beginPath(); ctx.roundRect(x, y, Wd, Lp, r); ctx.fill(); ctx.strokeStyle = shade(col, 0.5); ctx.lineWidth = 1.2; ctx.stroke();
    if (tram) {
      // tram d'epoca: fascia color crema tutt'intorno e lanterna sul tetto
      ctx.strokeStyle = '#f4ead0'; ctx.lineWidth = Math.max(1.6, Wd * 0.07); ctx.beginPath(); ctx.roundRect(x + Wd * 0.07, y + Wd * 0.07, Wd * 0.86, Lp - Wd * 0.14, r * 0.85); ctx.stroke();
      ctx.fillStyle = 'rgba(30,40,55,.85)'; // vetri delle due testate
      for (const [yy, dd] of [[y + Lp * 0.02, 1], [y + Lp * 0.98, -1]]) { ctx.beginPath(); ctx.ellipse(0, yy + dd * Lp * 0.035, Wd * 0.3, Lp * 0.03, 0, 0, 7); ctx.fill(); }
      ctx.fillStyle = 'rgba(30,40,55,.78)'; const nw = 6, st = (Lp * 0.76) / nw;
      for (let k = 0; k < nw; k++) { const wy = y + Lp * 0.12 + k * st; ctx.fillRect(x + Wd * 0.02, wy, Wd * 0.07, st - 2); ctx.fillRect(x + Wd * 0.91, wy, Wd * 0.07, st - 2); }
    } else {
      ctx.fillStyle = 'rgba(22,30,40,.85)'; // fascia vetrata sui fianchi
      ctx.fillRect(x + Wd * 0.02, y + Lp * 0.2, Wd * 0.08, Lp * 0.66); ctx.fillRect(x + Wd * 0.9, y + Lp * 0.2, Wd * 0.08, Lp * 0.66);
      ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x + Wd * 0.9, y + Lp * 0.42, Wd * 0.08, 1.5); // porta
      // parabrezza curvo con riflesso
      ctx.fillStyle = '#1f2f40'; ctx.beginPath(); ctx.roundRect(x + Wd * 0.08, y + Lp * 0.035, Wd * 0.84, Lp * 0.12, [r, r, 3, 3]); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(x + Wd * 0.18, y + Lp * 0.145); ctx.lineTo(x + Wd * 0.34, y + Lp * 0.05); ctx.lineTo(x + Wd * 0.46, y + Lp * 0.05); ctx.lineTo(x + Wd * 0.3, y + Lp * 0.145); ctx.fill();
      // griglia del motore dietro
      ctx.strokeStyle = shade(col, 0.55); ctx.lineWidth = 1; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x + Wd * 0.25, y + Lp * (0.92 + k * 0.022)); ctx.lineTo(x + Wd * 0.75, y + Lp * (0.92 + k * 0.022)); ctx.stroke(); }
    }
    // fari e fanali
    ctx.fillStyle = '#fff6c2'; for (const fx of [0.2, 0.8]) { ctx.beginPath(); ctx.arc(x + Wd * fx, y + 1.8, Math.max(1.5, Wd * 0.065), 0, 7); ctx.fill(); }
    ctx.fillStyle = '#ff4a3a'; for (const fx of [0.16, 0.84]) ctx.fillRect(x + Wd * fx - 2, y + Lp - 2.6, 4, 2);
    const rx = x + Wd * 0.18, ry = y + Lp * (tram ? 0.1 : 0.2), rw = Wd * 0.64, rh = Lp * (tram ? 0.8 : 0.7);
    if (o.seats) {
      // tetto «aperto»: si vedono i posti e chi è già salito
      ctx.fillStyle = '#d9d4c8'; ctx.beginPath(); ctx.roundRect(rx - 1, ry, rw + 2, rh, 4); ctx.fill();
      const { n, cap } = o.seats, rows = cap / 2, sr = Math.min(rw / 5, rh / (rows * 2.5));
      for (let k = 0; k < cap; k++) {
        const sx = rx + rw * (k % 2 ? 0.74 : 0.26), sy = ry + rh * ((Math.floor(k / 2) + 0.5) / rows);
        ctx.fillStyle = shade(col, 0.55); ctx.beginPath(); ctx.roundRect(sx - sr * 1.1, sy - sr * 0.6, sr * 2.2, sr * 1.8, 2); ctx.fill();
        if (k < n) { ctx.fillStyle = SKIN[k % SKIN.length]; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(sx, sy - sr * 0.15, sr, Math.PI * 1.05, Math.PI * 1.95); ctx.fillStyle = HAIR[(k * 7) % HAIR.length]; ctx.fill(); }
      }
    } else {
      if (tram) {
        // tetto a lanterna e pantografo
        ctx.fillStyle = mix(col, 0.22); ctx.beginPath(); ctx.roundRect(x + Wd * 0.3, y + Lp * 0.16, Wd * 0.4, Lp * 0.68, 3); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(x + Wd * 0.33, y + Lp * 0.18, Wd * 0.06, Lp * 0.64);
        const pc = 0; ctx.strokeStyle = '#2b2e33'; ctx.lineWidth = 1.4; ctx.beginPath();
        ctx.moveTo(-Wd * 0.3, pc); ctx.lineTo(0, pc - Lp * 0.09); ctx.lineTo(Wd * 0.3, pc); ctx.lineTo(0, pc + Lp * 0.09); ctx.closePath(); ctx.stroke();
        ctx.lineWidth = 1.8; ctx.strokeStyle = '#3d4148'; ctx.beginPath(); ctx.moveTo(-Wd * 0.34, pc - Lp * 0.09); ctx.lineTo(Wd * 0.34, pc - Lp * 0.09); ctx.stroke();
        ctx.fillStyle = '#2b2e33'; ctx.fillRect(-2, pc - 2, 4, 4);
      } else {
        // condizionatore sul tetto e botole
        ctx.fillStyle = mix(col, 0.25); ctx.beginPath(); ctx.roundRect(rx, ry, rw, rh, r * 0.6); ctx.fill();
        ctx.fillStyle = '#e6e8eb'; ctx.beginPath(); ctx.roundRect(x + Wd * 0.24, y + Lp * 0.56, Wd * 0.52, Lp * 0.24, 3); ctx.fill(); ctx.strokeStyle = '#a9adb3'; ctx.lineWidth = 0.8; ctx.stroke();
        ctx.strokeStyle = '#b8bcc2'; for (let k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(x + Wd * 0.28, y + Lp * (0.56 + k * 0.06)); ctx.lineTo(x + Wd * 0.72, y + Lp * (0.56 + k * 0.06)); ctx.stroke(); }
        ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(x + Wd * 0.36, y + Lp * 0.43, Wd * 0.28, Lp * 0.07);
      }
      // freccia di direzione: chiara, perché è quella che serve per giocare
      const s2 = Wd * 0.19, ay = y + Lp * (tram ? 0.27 : 0.32);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = Math.max(3.4, Wd * 0.15); ctx.beginPath(); ctx.moveTo(-s2, ay + s2 * 0.75 + 1); ctx.lineTo(0, ay - s2 * 0.3 + 1); ctx.lineTo(s2, ay + s2 * 0.75 + 1); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(2.4, Wd * 0.11); ctx.beginPath(); ctx.moveTo(-s2, ay + s2 * 0.75); ctx.lineTo(0, ay - s2 * 0.3); ctx.lineTo(s2, ay + s2 * 0.75); ctx.stroke();
    }
    // display della linea sul davanti (LED arancione)
    const dw = Wd * 0.46, dh = Math.max(5, Wd * 0.2), dy = tram ? y + Lp * 0.065 : y + Lp * 0.165;
    ctx.fillStyle = '#121316'; ctx.beginPath(); ctx.roundRect(-dw / 2, dy, dw, dh, 1.5); ctx.fill();
    ctx.fillStyle = '#ffae2b'; ctx.font = `900 ${Math.max(5, dh * 0.85)}px ui-monospace, monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.save(); if (dir === 'd') { ctx.translate(0, dy + dh / 2); ctx.rotate(Math.PI); ctx.fillText(tram ? '2' : LINEE[(o.id ?? color) % LINEE.length], 0, 0.5); } else ctx.fillText(tram ? '2' : LINEE[(o.id ?? color) % LINEE.length], 0, dy + dh / 2 + 0.5); ctx.restore();
    ctx.textBaseline = 'alphabetic';
    if (o.flash) { ctx.fillStyle = `rgba(255,40,40,${o.flash * 0.45})`; ctx.beginPath(); ctx.roundRect(x, y, Wd, Lp, r); ctx.fill(); }
    ctx.restore();
  }

  // arredo urbano
  function arredoDisegna() {
    const w = vento();
    for (const d of decor) {
      const { x, y, rr } = d;
      if (d.k === 'platano') {
        ctx.fillStyle = '#5a5248'; ctx.fillRect(x - rr * 0.5, y - rr * 0.5, rr, rr); ctx.strokeStyle = '#3a342d'; ctx.lineWidth = 1; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(x - rr * 0.5, y + k * rr * 0.18); ctx.lineTo(x + rr * 0.5, y + k * rr * 0.18); ctx.stroke(); }
        const sw = Math.sin(time * 1.4 + d.ph) * 0.8 - w * rr * 0.35;
        ctx.fillStyle = 'rgba(20,15,30,.25)'; ctx.beginPath(); ctx.ellipse(x + 5, y + 5, rr * 1.05, rr * 0.8, 0, 0, 7); ctx.fill();
        for (const [ox, oy, k, c] of [[0, 0, 1, '#5e8c3a'], [-0.3, -0.25, 0.7, '#76a447'], [0.35, -0.1, 0.55, '#6b9a40'], [-0.15, 0.3, 0.55, '#557f34']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + ox * rr + sw, y + oy * rr, rr * k, 0, 7); ctx.fill(); }
        ctx.fillStyle = 'rgba(255,240,180,.18)'; ctx.beginPath(); ctx.arc(x - rr * 0.35 + sw, y - rr * 0.4, rr * 0.3, 0, 7); ctx.fill();
      } else if (d.k === 'lampione') {
        ctx.fillStyle = 'rgba(20,15,30,.25)'; ctx.beginPath(); ctx.ellipse(x + 6, y + 3, 9, 3, 0.3, 0, 7); ctx.fill();
        const gl = ctx.createRadialGradient(x, y, 1, x, y, 16); gl.addColorStop(0, 'rgba(255,214,130,.55)'); gl.addColorStop(1, 'rgba(255,214,130,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(x, y, 16, 0, 7); ctx.fill();
        ctx.fillStyle = '#26282c'; ctx.beginPath(); ctx.arc(x, y, 5, 0, 7); ctx.fill(); ctx.strokeStyle = '#26282c'; ctx.lineWidth = 1.5;
        for (const a of [0, 2.09, 4.19]) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a + d.a) * 8, y + Math.sin(a + d.a) * 8); ctx.stroke(); ctx.fillStyle = '#ffe6a8'; ctx.beginPath(); ctx.arc(x + Math.cos(a + d.a) * 8, y + Math.sin(a + d.a) * 8, 2.6, 0, 7); ctx.fill(); }
        ctx.fillStyle = '#4a4d52'; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 7); ctx.fill();
      } else if (d.k === 'bitta') {
        ctx.fillStyle = 'rgba(20,15,30,.3)'; ctx.beginPath(); ctx.arc(x + 2, y + 2.5, 6, 0, 7); ctx.fill();
        ctx.fillStyle = '#25262a'; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); ctx.fillStyle = '#4b4d53'; ctx.beginPath(); ctx.arc(x - 1.5, y - 1.5, 2.4, 0, 7); ctx.fill();
        ctx.strokeStyle = '#c9a26a'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(x, y, 7.5, 0.5, 2.2); ctx.stroke(); // cima d'ormeggio
      } else if (d.k === 'panchina') {
        ctx.save(); ctx.translate(x, y); ctx.rotate(d.a);
        ctx.fillStyle = 'rgba(20,15,30,.25)'; ctx.fillRect(-12, -3, 26, 10);
        ctx.fillStyle = '#2c2e33'; ctx.fillRect(-13, -5, 2, 11); ctx.fillRect(11, -5, 2, 11);
        ctx.fillStyle = '#9a6a3c'; for (let k = 0; k < 3; k++) ctx.fillRect(-12, -5 + k * 3.6, 24, 2.6); ctx.restore();
      } else if (d.k === 'gabbiano') {
        const hop = Math.max(0, Math.sin(time * 2 + d.ph)) * 1.5;
        ctx.save(); ctx.translate(x, y - hop); ctx.rotate(d.a);
        ctx.fillStyle = 'rgba(20,15,30,.25)'; ctx.beginPath(); ctx.ellipse(1.5, 2 + hop, 6, 3, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#f4f4f2'; ctx.beginPath(); ctx.ellipse(0, 0, 6.5, 3.4, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#9aa3ad'; ctx.beginPath(); ctx.ellipse(-1, 0, 4.5, 3, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#222'; ctx.fillRect(-7.5, -0.8, 2.5, 1.6);
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(5, 0, 2.3, 0, 7); ctx.fill(); ctx.fillStyle = '#f2c230'; ctx.beginPath(); ctx.moveTo(7, -0.6); ctx.lineTo(9.5, 0); ctx.lineTo(7, 0.7); ctx.fill(); ctx.restore();
      } else if (d.k === 'vespa') {
        ctx.save(); ctx.translate(x, y); ctx.rotate(d.a);
        ctx.fillStyle = 'rgba(20,15,30,.25)'; ctx.beginPath(); ctx.ellipse(2, 2, 11, 5, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#1c1c1c'; ctx.fillRect(-11, -1.5, 4, 3); ctx.fillRect(8, -1.5, 4, 3);
        ctx.fillStyle = d.c; ctx.beginPath(); ctx.ellipse(-2, 0, 7.5, 4.6, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(7, 0, 3.5, 2.4, 0, 0, 7); ctx.fill();
        ctx.fillStyle = '#5a3a24'; ctx.beginPath(); ctx.ellipse(-3, 0, 4, 2.6, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = '#bbb'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(8, -5); ctx.lineTo(8, 5); ctx.stroke(); ctx.restore();
      } else if (d.k === 'fioriera') {
        ctx.fillStyle = 'rgba(20,15,30,.25)'; ctx.beginPath(); ctx.arc(x + 3, y + 3, rr * 0.75, 0, 7); ctx.fill();
        ctx.fillStyle = '#e8e1d2'; ctx.beginPath(); ctx.arc(x, y, rr * 0.75, 0, 7); ctx.fill(); ctx.fillStyle = '#4f7f35'; ctx.beginPath(); ctx.arc(x, y, rr * 0.58, 0, 7); ctx.fill();
        ctx.fillStyle = d.c; for (let k = 0; k < 5; k++) { const a = k * 1.256 + d.a; ctx.beginPath(); ctx.arc(x + Math.cos(a) * rr * 0.32, y + Math.sin(a) * rr * 0.32, 2, 0, 7); ctx.fill(); }
      }
    }
  }

  /* ───────────── sopra a tutto: bora, gabbiani in volo, luce ───────────── */
  function passo(dt) {
    time += dt;
    // bora a raffiche
    bora.t += dt;
    if (!bora.dur && bora.t > bora.prossima) { bora.dur = 3.6; bora.t = 0; bora.scritta = bora.vista ? 0 : 1; bora.vista = true; SUONI.bora(); }
    if (bora.dur) {
      const p = bora.t / bora.dur; bora.forza = Math.sin(Math.min(1, p) * Math.PI) ** 0.7;
      if (Math.random() < bora.forza * 0.9) striature.push({ x: CW + 20, y: Math.random() * CH, l: 30 + Math.random() * 80, v: 500 + Math.random() * 400, a: 0.15 + Math.random() * 0.25 });
      if (Math.random() < bora.forza * 0.25) foglie.push({ x: CW + 10, y: Math.random() * CH, vx: -(160 + Math.random() * 200), vy: (Math.random() - 0.5) * 60, r: Math.random() * 6, vr: (Math.random() - 0.5) * 12, k: Math.random() < 0.12 ? 'giornale' : 'foglia', c: ['#c8792e', '#a8541f', '#d9a441', '#8a6a2a'][Math.floor(Math.random() * 4)] });
      if (bora.t > bora.dur) { bora.dur = 0; bora.forza = 0; bora.t = 0; bora.prossima = 16 + Math.random() * 14; }
    }
    if (bora.scritta) bora.scritta = Math.max(0, bora.scritta - dt * 0.4);
    striature = striature.filter((s) => (s.x -= s.v * dt) > -s.l - 20);
    foglie = foglie.filter((f) => { f.x += f.vx * dt; f.y += f.vy * dt + Math.sin(time * 6 + f.r) * 0.6; f.r += f.vr * dt; return f.x > -30; });
    // gabbiani che passano in volo
    if (Math.random() < dt * 0.06 && gabbiani.length < 2) { const da = Math.random() < 0.5; gabbiani.push({ x: da ? -30 : CW + 30, y: 20 + Math.random() * CH * 0.6, vx: (da ? 1 : -1) * (50 + Math.random() * 30), f: Math.random() * 6 }); if (Math.random() < 0.6) SUONI.gabbiano(); }
    gabbiani = gabbiani.filter((g) => { g.x += (g.vx - vento() * 120) * dt; g.y += Math.sin(time + g.f) * 0.2; return g.x > -50 && g.x < CW + 50; });
  }
  function sopra() {
    // gabbiani in volo (con l'ombra per terra)
    for (const g of gabbiani) {
      const ap = Math.sin(time * 9 + g.f) * 4, dir = Math.sign(g.vx);
      ctx.fillStyle = 'rgba(20,15,30,.18)'; ctx.beginPath(); ctx.ellipse(g.x + 14, g.y + 26, 9, 2.5, 0, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(g.x, g.y); ctx.scale(dir, 1);
      ctx.strokeStyle = '#f7f7f5'; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-11, ap); ctx.quadraticCurveTo(-5, -4 - ap * 0.3, 0, 0); ctx.quadraticCurveTo(5, -4 - ap * 0.3, 11, ap); ctx.stroke();
      ctx.strokeStyle = '#7d8790'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-11, ap); ctx.lineTo(-8, ap - 1); ctx.moveTo(11, ap); ctx.lineTo(8, ap - 1); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, 0.5, 3.5, 1.8, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#f2c230'; ctx.fillRect(3, 0, 2.5, 1); ctx.restore();
    }
    // foglie e qualche pagina del Piccolo
    for (const f of foglie) {
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.r);
      if (f.k === 'giornale') { ctx.fillStyle = '#f2efe6'; ctx.fillRect(-7, -5, 14, 10); ctx.fillStyle = '#9a958a'; for (let k = 0; k < 4; k++) ctx.fillRect(-5, -3 + k * 2, 10, 0.8); ctx.fillStyle = '#2b4f8a'; ctx.fillRect(-5, -4.4, 6, 1.2); }
      else { ctx.fillStyle = f.c; ctx.beginPath(); ctx.ellipse(0, 0, 4, 2.2, 0, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(4, 0); ctx.stroke(); }
      ctx.restore();
    }
    // strisce di vento
    ctx.lineCap = 'round';
    for (const s of striature) { ctx.strokeStyle = `rgba(255,255,255,${s.a})`; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.quadraticCurveTo(s.x + s.l * 0.5, s.y - 3, s.x + s.l, s.y + 1); ctx.stroke(); }
    if (bora.scritta > 0) {
      const a = Math.min(1, bora.scritta * 2.5), x = CW / 2 + (1 - bora.scritta) * -60, y = geo.qH + geo.sH + 6;
      ctx.save(); ctx.globalAlpha = a; ctx.font = '900 30px system-ui'; ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(20,50,90,.7)'; ctx.strokeText('BORA! 🌬️', x, y); ctx.fillStyle = '#fff'; ctx.fillText('BORA! 🌬️', x, y); ctx.restore();
    }
  }

  return {
    mare: () => Math.min(34, geo.qH * 0.24) + 4, forzaBora: () => { bora.t = bora.prossima + 1; },
    piu(n) { const x = CW - 82, y = geo.qH - 4; ctx.fillStyle = 'rgba(28,74,114,.92)'; ctx.beginPath(); ctx.roundRect(x - 20, y - 14, 40, 18, 9); ctx.fill(); ctx.fillStyle = '#fff'; ctx.font = '900 11px system-ui'; ctx.textAlign = 'center'; ctx.fillText(`+${n}`, x, y - 1); },
    layout, arredo, sfondo, fila, strada, slot, persona, mezzo, arredo2: arredoDisegna, passo, sopra, vento,
    suono: (k) => SUONI[k]?.(), suonoOn,
    testi: { titolo: '🚋 Trieste in bus', vinto: ['🎉 Tuti a bordo!', (l) => `Livello ${l} fatto: Trieste xe in orario! 🚌`], piene: ['😵 Ocio, piazzole piene!', 'Nessun bus del colore giusto per chi aspetta in fila.'], piazzole: 'Piazzole piene! 🅿️' },
  };
}

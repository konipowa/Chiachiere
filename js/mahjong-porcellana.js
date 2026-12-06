// 🏺 Skin «Porcellana e Sakura» per Tesserato (mahjong): tavolo di marmo, tessere di porcellana col bordo d'oro,
// melodia di koto in sottofondo (scala giapponese a cinque note) e petali di ciliegio che cadono.
// Quando fai una coppia le tessere si crepano e si frantumano in schegge, col suono della ceramica che si rompe.
// Tutto disegnato e suonato dal telefono: niente immagini né file audio.

const rnd = (a, b) => a + Math.random() * (b - a);

/* ───────── marmo: disegnato una volta su un canvas ───────── */
let MARMO = null;
function marmo() {
  if (MARMO) return MARMO;
  const W = 700, H = 700, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  x.fillStyle = '#f3f0ea'; x.fillRect(0, 0, W, H);
  // nuvole morbide nel marmo
  for (let i = 0; i < 26; i++) { const gx = Math.random() * W, gy = Math.random() * H, r = rnd(80, 260), g = x.createRadialGradient(gx, gy, 0, gx, gy, r);
    const t = Math.random() < 0.5 ? '205,200,192' : '255,255,255'; g.addColorStop(0, `rgba(${t},${rnd(0.12, 0.3)})`); g.addColorStop(1, `rgba(${t},0)`); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  // venature: linee che vagano, sfumate, alcune grigie e qualcuna d'oro
  const vena = (col, w, blur, alpha) => {
    x.save(); x.filter = `blur(${blur}px)`; x.strokeStyle = col; x.globalAlpha = alpha; x.lineWidth = w; x.lineCap = 'round';
    let px = Math.random() * W, py = -20, a = rnd(0.9, 2.2); x.beginPath(); x.moveTo(px, py);
    for (let k = 0; k < 90; k++) { a += rnd(-0.35, 0.35); px += Math.cos(a) * 12; py += Math.abs(Math.sin(a)) * 12 + 2; x.lineTo(px, py);
      if (Math.random() < 0.06) { x.stroke(); x.lineWidth = Math.max(0.4, x.lineWidth * rnd(0.6, 1.3)); x.beginPath(); x.moveTo(px, py); } }
    x.stroke(); x.restore();
  };
  for (let i = 0; i < 7; i++) vena('#8f8a82', rnd(2, 6), 3, rnd(0.25, 0.45));
  for (let i = 0; i < 14; i++) vena('#7d786f', rnd(0.6, 1.6), 0.6, rnd(0.25, 0.5));
  for (let i = 0; i < 4; i++) vena('#c9a24e', rnd(0.8, 1.6), 0.4, rnd(0.45, 0.7));
  // grana finissima
  const d = x.getImageData(0, 0, W, H), p = d.data; for (let i = 0; i < p.length; i += 4) { const n = (Math.random() - 0.5) * 7; p[i] += n; p[i + 1] += n; p[i + 2] += n; } x.putImageData(d, 0, 0);
  MARMO = c.toDataURL('image/jpeg', 0.86); return MARMO;
}

/* ───────── audio: koto, porcellana, crepe ───────── */
let AC = null, OUT = null, RIV = null, RUMORE = null;
function ac() {
  try {
    if (!AC) {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      OUT = AC.createGain(); OUT.gain.value = 0.9; OUT.connect(AC.destination);
      // riverbero «da sala di legno»: risposta all'impulso inventata (rumore che si spegne)
      RIV = AC.createConvolver(); const len = AC.sampleRate * 2.6, b = AC.createBuffer(2, len, AC.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
      RIV.buffer = b; const wet = AC.createGain(); wet.gain.value = 0.32; RIV.connect(wet).connect(OUT);
    }
    if (AC.state === 'suspended') AC.resume();
    return AC;
  } catch { return null; }
}
function rumore(a) { if (RUMORE) return RUMORE; const b = a.createBuffer(1, a.sampleRate, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return (RUMORE = b); }
function dest(g, riv = 0.5) { g.connect(OUT); if (riv) { const s = AC.createGain(); s.gain.value = riv; g.connect(s).connect(RIV); } }
const NOTE = { E3: 164.81, B3: 246.94, E4: 329.63, F4: 349.23, A4: 440, B4: 493.88, C5: 523.25, E5: 659.25, F5: 698.46, A5: 880 };
// una corda di koto pizzicata: attacco con un filo di rumore, armoniche che si spengono, una piccola piegatura della nota
function koto(f, t, vol = 0.12, dur = 1.6) {
  const a = AC, v = a.createGain(); v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(vol, t + 0.006); v.gain.exponentialRampToValueAtTime(vol * 0.35, t + 0.18); v.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(f * 9, t); lp.frequency.exponentialRampToValueAtTime(f * 2.2, t + 0.6); lp.connect(v); dest(v, 0.55);
  [[1, 'triangle', 1], [2, 'sine', 0.45], [3, 'sine', 0.22], [4.02, 'sine', 0.1]].forEach(([k, tipo, g]) => {
    const o = a.createOscillator(), og = a.createGain(); o.type = tipo; o.frequency.setValueAtTime(f * k * 1.012, t); o.frequency.exponentialRampToValueAtTime(f * k, t + 0.07);
    og.gain.value = g; o.connect(og).connect(lp); o.start(t); o.stop(t + dur + 0.05);
  });
  const n = a.createBufferSource(), nf = a.createBiquadFilter(), ng = a.createGain(); n.buffer = rumore(a); nf.type = 'bandpass'; nf.frequency.value = f * 4; nf.Q.value = 3;
  ng.gain.setValueAtTime(vol * 0.6, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.04); n.connect(nf).connect(ng); dest(ng, 0.2); n.start(t, Math.random() * 0.5); n.stop(t + 0.05);
}
// frasi in scala «miyako-bushi» (mi fa la si do): lente, con pause, come un giardino la sera
const FRASI = [
  [['A4', 1], ['B4', 1], ['C5', 1.5], ['B4', 0.5], ['A4', 1], ['F4', 1], ['E4', 2]],
  [['A4', 0.5], ['A4', 0.5], ['B4', 1], ['A4', 0.5], ['A4', 0.5], ['B4', 1], ['A4', 0.5], ['B4', 0.5], ['C5', 1], ['B4', 1], ['A4', 2]],
  [['E5', 1], ['C5', 0.5], ['B4', 0.5], ['A4', 1], ['B4', 1], ['C5', 1], ['B4', 1], ['A4', 2]],
  [['F4', 1], ['A4', 1], ['B4', 0.5], ['C5', 0.5], ['E5', 1], ['F5', 1], ['E5', 0.5], ['C5', 0.5], ['B4', 2]],
  [['E4', 0.5], ['F4', 0.5], ['A4', 1], ['B4', 1], ['A4', 0.5], ['F4', 0.5], ['E4', 1], ['C5', 1], ['B4', 1], ['A4', 2]],
  [['A5', 1], ['F5', 0.5], ['E5', 0.5], ['C5', 1], ['B4', 0.5], ['C5', 0.5], ['A4', 2], ['E4', 2]],
];
const musicaOn = () => { try { return localStorage.getItem('mj-musica') !== '0'; } catch { return true; } };

export function creaPorcellana(root) {
  root.classList.add('pc');
  root.style.backgroundImage = `radial-gradient(ellipse at 50% 35%, rgba(255,255,255,0) 40%, rgba(60,45,30,.35) 100%), url(${marmo()})`;
  // petali di ciliegio che cadono piano sul tavolo (dietro alle tessere)
  const cielo = document.createElement('div'); cielo.className = 'pc-petali'; root.prepend(cielo);
  const petalo = (tanti) => {
    const s = document.createElement('i'); s.className = 'pc-pet';
    const dur = rnd(7, 13); s.style.left = rnd(-5, 100) + '%'; s.style.setProperty('--dx', rnd(-90, 60) + 'px'); s.style.setProperty('--r', rnd(180, 720) + 'deg'); s.style.animationDuration = dur + 's';
    const k = rnd(0.6, 1.25); s.style.width = 13 * k + 'px'; s.style.height = 10 * k + 'px'; if (tanti) s.style.animationDelay = rnd(0, 2) + 's';
    cielo.append(s); setTimeout(() => s.remove(), (dur + 3) * 1000);
  };
  for (let i = 0; i < 5; i++) setTimeout(() => petalo(), i * 900);
  const tPet = setInterval(() => { if (!document.hidden && cielo.childElementCount < 10) petalo(); }, 2200);

  /* musica */
  let suona = false, prossima = 0, tMus = null, ultima = -1;
  function programma() {
    if (!suona || !AC) return;
    while (prossima < AC.currentTime + 1.2) {
      let i; do i = Math.floor(Math.random() * FRASI.length); while (i === ultima); ultima = i;
      const beat = 0.62; let t = Math.max(prossima, AC.currentTime + 0.05);
      koto(NOTE.E3, t, 0.07, 3.2); koto(NOTE.B3, t + 0.02, 0.05, 3); // accordo basso all'inizio della frase
      for (const [n, d] of FRASI[i]) { koto(NOTE[n], t, rnd(0.09, 0.13)); if (Math.random() < 0.12) koto(NOTE[n] * 2, t + beat * d * 0.5, 0.04, 0.8); t += beat * d; }
      prossima = t + beat * (2 + Math.floor(Math.random() * 3)); // respiro tra le frasi
    }
    tMus = setTimeout(programma, 400);
  }
  const avviaMusica = () => { if (!musicaOn() || suona || !ac()) return; suona = true; prossima = AC.currentTime + 0.3; programma(); };
  const fermaMusica = () => { suona = false; clearTimeout(tMus); };
  // il browser lascia partire l'audio solo dopo un tocco
  const primoTocco = () => { avviaMusica(); root.removeEventListener('pointerdown', primoTocco); };
  root.addEventListener('pointerdown', primoTocco);
  const visib = () => { if (document.hidden) fermaMusica(); else if (musicaOn() && AC) avviaMusica(); };
  document.addEventListener('visibilitychange', visib);

  /* effetti */
  const tink = () => { if (!ac()) return; const t = AC.currentTime; [[2637, 0.05], [3951, 0.025], [5274, 0.012]].forEach(([f, g]) => { const o = AC.createOscillator(), v = AC.createGain(); o.frequency.value = f * rnd(0.98, 1.02); v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + 0.003); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.25); o.connect(v); dest(v, 0.3); o.start(t); o.stop(t + 0.3); }); };
  const tok = () => { if (!ac()) return; const t = AC.currentTime, o = AC.createOscillator(), v = AC.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(320, t); o.frequency.exponentialRampToValueAtTime(180, t + 0.08); v.gain.setValueAtTime(0.12, t); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.1); o.connect(v); dest(v, 0.1); o.start(t); o.stop(t + 0.12); };
  function crack() {
    if (!ac()) return; const t = AC.currentTime;
    const burst = (at, dur, f, q, g) => { const n = AC.createBufferSource(), fl = AC.createBiquadFilter(), v = AC.createGain(); n.buffer = rumore(AC); fl.type = 'bandpass'; fl.frequency.value = f; fl.Q.value = q; v.gain.setValueAtTime(g, at); v.gain.exponentialRampToValueAtTime(0.0001, at + dur); n.connect(fl).connect(v); dest(v, 0.35); n.start(at, Math.random() * 0.8); n.stop(at + dur + 0.02); };
    const ping = (at, f, g, dur) => { const o = AC.createOscillator(), v = AC.createGain(); o.frequency.value = f; v.gain.setValueAtTime(0.0001, at); v.gain.exponentialRampToValueAtTime(g, at + 0.002); v.gain.exponentialRampToValueAtTime(0.0001, at + dur); o.connect(v); dest(v, 0.45); o.start(at); o.stop(at + dur + 0.02); };
    // le crepe: piccoli schiocchi secchi
    for (let i = 0; i < 6; i++) burst(t + i * 0.055 + rnd(0, 0.02), 0.025, rnd(2500, 5000), 1.5, 0.25);
    // la rottura: botta + tintinnio delle schegge di porcellana
    const r = t + 0.38; burst(r, 0.18, 1800, 0.8, 0.45); burst(r, 0.32, 5200, 1.2, 0.22);
    for (let i = 0; i < 14; i++) ping(r + rnd(0, 0.5), rnd(2800, 7800), rnd(0.02, 0.06), rnd(0.06, 0.2));
    // schegge che toccano il marmo
    for (let i = 0; i < 6; i++) burst(r + rnd(0.35, 0.9), 0.02, rnd(3000, 6000), 2, rnd(0.04, 0.1));
  }
  function vittoria() { if (!ac()) return; const t = AC.currentTime + 0.05; ['E4', 'F4', 'A4', 'B4', 'C5', 'E5', 'F5', 'A5'].forEach((n, i) => koto(NOTE[n], t + i * 0.09, 0.12, 2.2)); koto(NOTE.E3, t, 0.1, 3.5); for (let i = 0; i < 40; i++) setTimeout(() => petalo(true), i * 60); }

  /* ───────── rottura: crepe che si allargano, poi schegge ───────── */
  function frantuma(el) {
    const r = el.getBoundingClientRect(), W = r.width, H = r.height;
    const P = [rnd(0.35, 0.65), rnd(0.35, 0.6)]; // punto d'impatto (in frazioni della tessera)
    // raggi dal punto d'impatto verso il bordo, con gli angoli in mezzo
    const n = 7, ang = Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2 + rnd(-0.25, 0.25)).sort((a, b) => a - b);
    const bordo = (a) => { const dx = Math.cos(a), dy = Math.sin(a); const tx = dx > 0 ? (1 - P[0]) / dx : dx < 0 ? -P[0] / dx : 1e9, ty = dy > 0 ? (1 - P[1]) / dy : dy < 0 ? -P[1] / dy : 1e9, k = Math.min(tx, ty); return [P[0] + dx * k, P[1] + dy * k]; };
    const angDi = (q) => Math.atan2(q[1] - P[1], q[0] - P[0]);
    const angoli = [[0, 0], [1, 0], [1, 1], [0, 1]].map((q) => [q, (angDi(q) + Math.PI * 2) % (Math.PI * 2)]);
    const Q = ang.map((a) => bordo(a)), A = ang.map((a, i) => { const k = rnd(0.35, 0.6); return [P[0] + (Q[i][0] - P[0]) * k, P[1] + (Q[i][1] - P[1]) * k]; });
    const pezzi = [];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a0 = (ang[i] + Math.PI * 2) % (Math.PI * 2); let a1 = (ang[j] + Math.PI * 2) % (Math.PI * 2); if (j === 0) a1 += Math.PI * 2;
      const mezzo = angoli.filter(([, a]) => (a > a0 && a < a1) || (a + Math.PI * 2 > a0 && a + Math.PI * 2 < a1)).sort((x, y) => ((x[1] < a0 ? x[1] + Math.PI * 2 : x[1]) - (y[1] < a0 ? y[1] + Math.PI * 2 : y[1]))).map(([q]) => q);
      pezzi.push([P, A[i], A[j]]); pezzi.push([A[i], Q[i], ...mezzo, Q[j], A[j]]);
    }
    // la tessera fantasma con le crepe sopra
    const base = el.cloneNode(true); base.className = 'mj-t pc-rotta'; base.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${W}px;height:${H}px;z-index:9000;margin:0;transform:none`;
    const crepe = Q.map((q, i) => `M${P[0] * 100} ${P[1] * 100}L${A[i][0] * 100} ${A[i][1] * 100}L${q[0] * 100} ${q[1] * 100}`).join('') + 'M' + A.map((a) => `${a[0] * 100} ${a[1] * 100}`).join('L') + 'Z';
    const sv = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); sv.setAttribute('viewBox', '0 0 100 100'); sv.setAttribute('preserveAspectRatio', 'none'); sv.setAttribute('class', 'pc-crepe');
    sv.innerHTML = `<path d="${crepe}" pathLength="100"/>`; base.append(sv); root.append(base);
    base.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-1.5px,1px) rotate(-1deg)' }, { transform: 'translate(1.5px,-1px) rotate(1deg)' }, { transform: 'translate(0,0)' }], { duration: 120, iterations: 3 });
    setTimeout(() => {
      // le schegge: copie della tessera ritagliate con clip-path, che volano via
      pezzi.forEach((poly) => {
        const g = el.cloneNode(true); g.className = 'mj-t pc-scheggia'; g.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${W}px;height:${H}px;z-index:9001;margin:0;transform:none;clip-path:polygon(${poly.map(([x, y]) => `${(x * 100).toFixed(1)}% ${(y * 100).toFixed(1)}%`).join(',')})`;
        root.append(g);
        const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
        const dx = (cx - P[0]) * W * rnd(2.2, 4.5) + rnd(-12, 12), dy = (cy - P[1]) * H * rnd(1.8, 3.5) - rnd(10, 40), rot = rnd(-260, 260), dur = rnd(900, 1300);
        g.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${dx * 0.6}px,${dy * 0.6}px) rotate(${rot * 0.5}deg)`, opacity: 1, offset: 0.45 }, { transform: `translate(${dx}px,${dy + rnd(70, 130)}px) rotate(${rot}deg) scale(.7)`, opacity: 0 }],
          { duration: dur, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' }).onfinish = () => g.remove();
      });
      // polvere di porcellana
      for (let i = 0; i < 12; i++) { const s = document.createElement('i'); s.className = 'pc-polvere'; s.style.left = r.left + P[0] * W + 'px'; s.style.top = r.top + P[1] * H + 'px'; root.append(s);
        s.animate([{ transform: 'translate(0,0) scale(1)', opacity: 0.9 }, { transform: `translate(${rnd(-60, 60)}px,${rnd(-50, 40)}px) scale(.2)`, opacity: 0 }], { duration: rnd(400, 800), easing: 'ease-out', fill: 'forwards' }).onfinish = () => s.remove(); }
      base.remove();
    }, 400);
  }

  // dopo ogni ridisegno del gioco rimetto petali e bottone della musica
  function monta() {
    if (!cielo.isConnected) root.prepend(cielo);
    const hud = root.querySelector('.mj-hud'); if (!hud || hud.querySelector('.mj-mus')) return;
    const b = document.createElement('button'); b.className = 'mj-b mj-mus' + (musicaOn() ? '' : ' off'); b.textContent = '🎵'; b.title = 'Musica';
    b.onclick = (e) => { e.stopPropagation(); try { localStorage.setItem('mj-musica', musicaOn() ? '0' : '1'); } catch {} b.classList.toggle('off', !musicaOn()); if (musicaOn()) avviaMusica(); else fermaMusica(); };
    hud.insertBefore(b, hud.querySelector('.mj-time'));
  }
  return {
    monta,
    frantuma: (a, b) => { crack(); frantuma(a); frantuma(b); navigator.vibrate?.([8, 30, 20, 10, 40]); },
    tink, tok, vittoria,
    chiudi() { fermaMusica(); clearInterval(tPet); document.removeEventListener('visibilitychange', visib); },
  };
}

// anteprima audio (per provare la melodia senza giocare): suona qualche frase su un contesto audio dato
export function anteprimaMusica(ctx, frasi = 5) {
  AC = ctx; OUT = null; RIV = null; RUMORE = null;
  OUT = AC.createGain(); OUT.gain.value = 0.9; OUT.connect(AC.destination);
  RIV = AC.createConvolver(); const len = AC.sampleRate * 2.6, b = AC.createBuffer(2, len, AC.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
  RIV.buffer = b; const wet = AC.createGain(); wet.gain.value = 0.32; RIV.connect(wet).connect(OUT);
  let t = 0.3, ult = -1;
  for (let k = 0; k < frasi; k++) {
    let i; do i = Math.floor(Math.random() * FRASI.length); while (i === ult); ult = i;
    const beat = 0.62; koto(NOTE.E3, t, 0.07, 3.2); koto(NOTE.B3, t + 0.02, 0.05, 3);
    for (const [n, d] of FRASI[i]) { koto(NOTE[n], t, rnd(0.09, 0.13)); t += beat * d; }
    t += beat * 2.5;
  }
  return t;
}

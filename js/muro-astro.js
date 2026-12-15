// 🚀 Muro — card «Astro Assalto aggiornato» (idea di Kamy, 15 dic 2026)
// Le quattro navi volano in fila indiana e con la scia scrivono una «à»; la «à» si trasforma in una «A»
// e da sopra e da sotto arrivano le scritte ASTRO e ASSALTO. Riparte ogni volta che la card torna a schermo.
const TAU = Math.PI * 2;

// i tratti delle due lettere, in coordinate da -1 a 1 (y in giù). Stesso numero di tratti: si trasformano uno nell'altro.
const N = 60; // punti per tratto
const linea = (a, b) => Array.from({ length: N }, (_, i) => { const t = i / (N - 1); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; });
const arco = (cx, cy, r, a0, a1) => Array.from({ length: N }, (_, i) => { const a = a0 + (a1 - a0) * (i / (N - 1)); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
const A_MIN = [linea([-0.32, -0.95], [0.06, -0.62]), arco(-0.02, 0.32, 0.42, -0.35, -0.35 - TAU * 0.98), linea([0.42, -0.12], [0.42, 0.78])]; // accento, pancia, gamba
const A_MAI = [linea([-0.3, 0.28], [0.3, 0.28]), linea([-0.62, 0.78], [0, -0.92]), linea([0, -0.92], [0.62, 0.78])]; // stanghetta, gamba sinistra, gamba destra

export function cardAstroAggiornato({ h, shell, D }) {
  const cv = h('canvas', { class: 'ma-cv' });
  const su = h('div', { class: 'ma-scritta ma-su' }, 'ASTRO'), giu = h('div', { class: 'ma-scritta ma-giu' }, 'ASSALTO');
  const g = D.gameCatalog().find((x) => x.id === 'astro');
  const el = shell('quiz', 'agg:astro-missioni',
    h('div', { class: 'ma-palco' }, cv, su, giu),
    h('div', { class: 'mc-novita' }, '🛠️ AGGIORNATO'),
    h('p', { class: 'mc-sub ma-testo' }, '🎖️ Missioni col Capitano Bora · 🚀 nuove navi, armi e boss · 🎶 musiche nuove'),
    g ? h('button', { class: 'btn mc-btn mc-pulse', onclick: () => D.playGame(g) }, '🚀 Decolla') : null);
  el.classList.add('sc-astro'); el.style.background = 'radial-gradient(circle at 50% 30%, #1b2a6b 0, #0a0d2e 55%, #03030c 100%)';
  el.querySelector('.mc-parts')?.remove();

  const ctx = cv.getContext('2d');
  let navi = null, raf = 0, t0 = 0, W = 0, H = 0, R = 1;
  const stelle = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), v: 0.2 + Math.random() * 0.8 }));
  import('./astro.js?v=203').then((m) => { navi = ['freccia', 'prisma', 'spettro', 'titano'].map((k) => m.naveSprite(k)); }).catch(() => (navi = []));

  const misura = () => { const r = cv.getBoundingClientRect(); R = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * R; cv.height = H * R; };
  const P = ([x, y]) => [W / 2 + x * H * 0.36, H * 0.5 + y * H * 0.36]; // dalla lettera allo schermo
  // tutta la «à» come un unico percorso che le navi seguono (con i salti tra un tratto e l'altro)
  const percorso = A_MIN.flat(), TOT = percorso.length;
  const DISEGNA = 3.2, MUTA = 1.1, ATTESA = 0.5;

  function frame(now) {
    if (!t0) t0 = now; const t = (now - t0) / 1000;
    if (!cv.isConnected) return; if (!W) misura();
    ctx.setTransform(R, 0, 0, R, 0, 0); ctx.clearRect(0, 0, W, H);
    for (const s of stelle) { s.x -= s.v * 0.0016; if (s.x < 0) s.x += 1; ctx.fillStyle = `rgba(200,230,255,${0.25 + s.v * 0.5})`; ctx.fillRect(s.x * W, s.y * H, 1 + s.v, 1); }
    const fatto = Math.min(1, t / DISEGNA), muta = Math.max(0, Math.min(1, (t - DISEGNA - ATTESA) / MUTA)), e = muta < 0.5 ? 2 * muta * muta : 1 - Math.pow(-2 * muta + 2, 2) / 2;
    // 1) la scia: i punti già toccati dalle navi, che poi scivolano verso la «A»
    const fin = Math.floor(fatto * TOT);
    ctx.lineCap = ctx.lineJoin = 'round';
    for (let k = 0; k < 3; k++) {
      const pts = A_MIN[k].map((p, i) => [p[0] + (A_MAI[k][i][0] - p[0]) * e, p[1] + (A_MAI[k][i][1] - p[1]) * e]).slice(0, Math.max(0, Math.min(N, fin - k * N)));
      if (pts.length < 2) continue;
      for (const [w, c] of [[16, 'rgba(63,208,255,.18)'], [8, 'rgba(120,230,255,.55)'], [3, '#f2feff']]) {
        ctx.strokeStyle = c; ctx.lineWidth = w * (H / 300); ctx.beginPath(); pts.forEach((p, i) => { const [x, y] = P(p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.stroke();
      }
    }
    if (muta > 0 && muta < 1) { ctx.globalCompositeOperation = 'lighter'; const gl = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, H * 0.5); gl.addColorStop(0, `rgba(120,220,255,${Math.sin(muta * Math.PI) * 0.45})`); gl.addColorStop(1, 'rgba(120,220,255,0)'); ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
    // 2) le navi in fila indiana: la prima traccia la lettera, le altre la inseguono; finito, escono a destra
    if (navi?.length) navi.forEach((img, i) => {
      const ritardo = (i + 1) * 0.07;
      let x, y, ang;
      if (t < DISEGNA + ritardo * DISEGNA) {
        const f = Math.max(0, (t / DISEGNA - ritardo)) * (TOT - 1), j = Math.min(TOT - 2, Math.floor(f)), r = f - j;
        if (t / DISEGNA - ritardo <= 0) { const [sx, sy] = P(percorso[0]); x = sx - (ritardo - t / DISEGNA) * W * 1.2; y = sy; ang = 0; }
        else { const a = P(percorso[j]), b = P(percorso[j + 1]); x = a[0] + (b[0] - a[0]) * r; y = a[1] + (b[1] - a[1]) * r; ang = Math.atan2(b[1] - a[1], b[0] - a[0]); }
      } else { const v = t - (DISEGNA + ritardo * DISEGNA), [sx, sy] = P(percorso[TOT - 1]); x = sx + v * v * W * 1.4; y = sy - v * 40; ang = -0.25; }
      if (x > W + 80) return;
      const s = (H / 300) * 46, hh = s * (img.height / img.width);
      ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(63,208,255,.5)'; ctx.beginPath(); ctx.arc(-s * 0.45, 0, s * 0.18 * (0.8 + Math.random() * 0.4), 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(img, -s / 2, -hh / 2, s, hh); ctx.restore();
    });
    // 3) le scritte entrano quando la «A» è finita
    const pronta = t > DISEGNA + ATTESA + MUTA * 0.7;
    su.classList.toggle('on', pronta); giu.classList.toggle('on', pronta);
    raf = requestAnimationFrame(frame);
  }
  const parti = () => { cancelAnimationFrame(raf); t0 = 0; W = 0; su.classList.remove('on'); giu.classList.remove('on'); raf = requestAnimationFrame(frame); };
  const io = new IntersectionObserver((v) => { if (v[0].isIntersecting) parti(); else cancelAnimationFrame(raf); }, { threshold: 0.5 });
  io.observe(el);
  cv.addEventListener('click', parti); // toccala per rivederla
  return el;
}

// 🧳 card «Tesserato aggiornato»: un passaporto che si riempie di timbri, uno per tappa
export function cardTesseratoAggiornato({ h, shell, D, TAPPE }) {
  const g = D.gameCatalog().find((x) => x.id === 'mahjong');
  const timbri = TAPPE.map((T, i) => { const s = h('div', { class: 'mt-timbro' }, h('span', {}, T.ico), h('small', {}, T.nome.toUpperCase())); s.style.setProperty('--r', ((i * 37) % 30) - 15 + 'deg'); s.style.animationDelay = 0.4 + i * 0.28 + 's'; return s; });
  const pass = h('div', { class: 'mt-pass' }, h('div', { class: 'mt-pass-t' }, '🛂 PASSAPORTO DEL VIAGGIATORE'), h('div', { class: 'mt-griglia' }, timbri));
  const el = shell('quiz', 'agg:tesserato-viaggio', pass,
    h('div', { class: 'mc-novita' }, '🛠️ AGGIORNATO'),
    h('h1', {}, '🀄 Tesserato: il Viaggio'),
    h('p', { class: 'mc-sub' }, '10 tappe da Barcola a Opicina, tavoli a forma di Trieste, timbri, premi e tessere colorate'),
    h('small', { class: 'mc-dim' }, 'Se eri già avanti, ti aspetta il pacco del viaggiatore 📦'),
    g ? h('button', { class: 'btn mc-btn mc-pulse', onclick: () => D.playGame(g) }, '🧳 Parti') : null);
  el.style.background = 'radial-gradient(circle at 50% 30%, #3fae86, #145a43 60%, #0b3a2b)'; el.classList.add('sc-tesserato');
  // i timbri ripartono ogni volta che la card torna a schermo
  // 🀄 una tessera che salta da una casella all'altra e «timbra» il passaporto
  const tess = h('div', { class: 'mt-tessera' }, '🀄'); pass.append(tess);
  const salti = () => {
    const pr = pass.getBoundingClientRect(); if (!pr.width) return;
    const punti = timbri.map((t) => { const r = t.getBoundingClientRect(); return [r.left - pr.left + r.width / 2, r.top - pr.top + r.height / 2]; });
    const fr = []; punti.forEach(([x, y], i) => { const o = (0.4 + i * 0.28) / 3.6; fr.push({ transform: `translate(${x}px,${y - 34}px) rotate(-10deg)`, offset: Math.max(0, o - 0.03) }, { transform: `translate(${x}px,${y - 6}px) scale(1.15,.85)`, offset: o }, { transform: `translate(${x}px,${y - 30}px) rotate(8deg)`, offset: Math.min(1, o + 0.02) }); });
    fr.push({ transform: `translate(${pr.width / 2}px,-40px) scale(1.4) rotate(360deg)`, opacity: 0, offset: 1 });
    fr.unshift({ transform: `translate(-30px,-40px)`, opacity: 1, offset: 0 });
    tess.animate(fr, { duration: 3600, easing: 'linear', fill: 'forwards' });
  };
  new IntersectionObserver((v) => { if (!v[0].isIntersecting) return; timbri.forEach((s, i) => { s.style.animation = 'none'; void s.offsetWidth; s.style.animation = ''; s.style.animationDelay = 0.4 + i * 0.28 + 's'; }); requestAnimationFrame(salti); }, { threshold: 0.5 }).observe(el);
  return el;
}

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
  import('./astro.js?v=212').then((m) => { navi = ['freccia', 'prisma', 'spettro', 'titano'].map((k) => m.naveSprite(k)); }).catch(() => (navi = []));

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

// 🧳 card «Tesserato aggiornato» (idea di Kamy): le tessere cadono e fanno una piramide, le coppie si accendono e
// spariscono in scintille, poi una valigia percorre la strada delle 10 tappe; alla fine entrano TESSERATO e IL VIAGGIO.
export function cardTesseratoAggiornato({ h, shell, D, TAPPE, DORSI }) {
  const g = D.gameCatalog().find((x) => x.id === 'mahjong');
  const cv = h('canvas', { class: 'ma-cv' });
  const su = h('div', { class: 'ma-scritta ma-su mt-su' }, 'TESSERATO'), giu = h('div', { class: 'ma-scritta ma-giu mt-giu' }, 'IL VIAGGIO');
  const el = shell('quiz', 'agg:tesserato-viaggio', h('div', { class: 'ma-palco' }, cv, su, giu),
    h('div', { class: 'mc-novita' }, '🛠️ AGGIORNATO'),
    h('p', { class: 'mc-sub' }, '🗺️ 10 tappe da Barcola a Opicina · 🀄 tavoli a forma di Trieste · 🛂 timbri, premi e tessere colorate'),
    h('small', { class: 'mc-dim' }, 'Se eri già avanti, ti aspetta il pacco del viaggiatore 📦'),
    g ? h('button', { class: 'btn mc-btn mc-pulse', onclick: () => D.playGame(g) }, '🧳 Parti') : null);
  el.style.background = 'radial-gradient(circle at 50% 30%, #3fae86, #145a43 60%, #0b3a2b)'; el.classList.add('sc-tesserato');
  el.querySelector('.mc-parts')?.remove();

  const ctx = cv.getContext('2d'); let W = 0, H = 0, R = 1, raf = 0, t0 = 0, scint = [];
  const FACCE = ['中', '發', '東', '南', '西', '北', '🌸', '🎋', '☀️', '❄️', '⛵', '⚓'];
  // la piramide: 18 sotto (6×3) e 6 sopra (3×2), ogni tessera col fianco di un colore diverso
  const T = []; for (let y = 0; y < 3; y++) for (let x = 0; x < 6; x++) T.push({ gx: x, gy: y, z: 0 }); for (let y = 0; y < 2; y++) for (let x = 0; x < 3; x++) T.push({ gx: x + 1.5, gy: y + 0.5, z: 1 });
  const ordineCoppie = [[18, 23], [19, 22], [20, 21], [0, 17], [5, 12], [1, 16], [4, 13], [2, 15], [3, 14], [6, 11], [7, 10], [8, 9]];
  ordineCoppie.forEach(([a, b], i) => { T[a].f = T[b].f = FACCE[i]; T[a].cp = T[b].cp = i; });
  T.forEach((t, i) => { t.d = DORSI[1 + (i % (DORSI.length - 1))].col; t.cade = 0.05 * i + (t.z ? 0.25 : 0); });
  const CADUTA = 1.9, COPPIE = 2.0, STRADA = 1.9;
  const misura = () => { const r = cv.getBoundingClientRect(); R = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * R; cv.height = H * R; };
  function tessera(x, y, w, hh, t, luce) {
    const sp = w * 0.12;
    ctx.fillStyle = t.d; rr(x + sp, y + sp, w, hh, w * 0.14); ctx.fill();
    ctx.fillStyle = '#d8c7a2'; rr(x + sp / 2, y + sp / 2, w, hh, w * 0.14); ctx.fill();
    const gr = ctx.createLinearGradient(x, y, x + w, y + hh); gr.addColorStop(0, '#fffdf6'); gr.addColorStop(1, '#eadcbf'); ctx.fillStyle = gr; rr(x, y, w, hh, w * 0.14); ctx.fill();
    if (luce) { ctx.save(); ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 18; ctx.strokeStyle = '#ffb627'; ctx.lineWidth = 3; rr(x, y, w, hh, w * 0.14); ctx.stroke(); ctx.restore(); }
    ctx.font = `900 ${w * 0.62}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = t.f === '中' ? '#c0392b' : t.f === '發' ? '#1e8a4a' : '#1d2a4a'; ctx.fillText(t.f, x + w / 2, y + hh / 2 + 1);
  }
  function rr(x, y, w, hh, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + hh, r); ctx.arcTo(x + w, y + hh, x, y + hh, r); ctx.arcTo(x, y + hh, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  const strada = (u) => [W * 0.08 + u * W * 0.84, H * 0.52 + Math.sin(u * Math.PI * 2.2) * H * 0.16]; // la strada delle tappe, a onde
  function frame(now) {
    if (!cv.isConnected) return; if (!W) misura(); if (!t0) t0 = now; const t = (now - t0) / 1000;
    ctx.setTransform(R, 0, 0, R, 0, 0); ctx.clearRect(0, 0, W, H);
    const tw = Math.min(W / 7.4, H / 6.2), th = tw * 1.32, ox = W / 2 - tw * 3, oy = H / 2 - th * 1.5;
    // 1-2) tessere che cadono, poi le coppie che si accendono e volano via
    const fase2 = t - CADUTA, coppia = fase2 / (COPPIE / 12);
    T.slice().sort((a, b) => a.z - b.z || a.gy - b.gy).forEach((tt) => {
      const tx = ox + tt.gx * tw - tt.z * tw * 0.12, tyF = oy + tt.gy * th - tt.z * tw * 0.12;
      const c = Math.max(0, Math.min(1, (t - tt.cade) / 0.45)); if (c <= 0) return;
      const rimb = c < 1 ? 1 - Math.pow(1 - c, 2) + Math.sin(c * Math.PI) * 0.08 : 1, ty = tyF - (1 - rimb) * H * 0.9;
      if (fase2 > 0 && tt.cp < coppia - 0.6) return; // già sparita
      const accesa = fase2 > 0 && tt.cp < coppia;
      if (accesa && !tt.scoppiata && tt.cp < coppia - 0.45) { tt.scoppiata = true; for (let i = 0; i < 9; i++) scint.push({ x: tx + tw / 2, y: ty + th / 2, vx: (Math.random() - 0.5) * 5, vy: -Math.random() * 4 - 1, v: 1, c: ['✨', '⭐', '✦'][i % 3] }); }
      if (accesa && tt.cp < coppia - 0.45) return;
      tessera(tx, ty, tw, th, tt, accesa);
    });
    // 3) la strada delle 10 tappe con la valigia
    const s3 = Math.max(0, Math.min(1, (t - CADUTA - COPPIE - 0.2) / STRADA));
    if (s3 > 0) {
      ctx.setLineDash([6, 7]); ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.beginPath();
      for (let u = 0; u <= s3; u += 0.01) { const [x, y] = strada(u); u ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); ctx.setLineDash([]);
      TAPPE.forEach((tp, i) => { const u = i / 9; if (u > s3 + 0.001) return; const [x, y] = strada(u), p = Math.min(1, (s3 - u) * 8 + 0.2);
        ctx.fillStyle = '#fffaf0'; ctx.beginPath(); ctx.arc(x, y, tw * 0.42 * p, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2; ctx.stroke();
        ctx.font = `${tw * 0.48 * p}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(tp.ico, x, y + 1); });
      const [vx, vy] = strada(s3); ctx.font = `${tw * 0.8}px system-ui`; ctx.fillText('🧳', vx, vy - tw * 0.75 + Math.sin(t * 14) * 2);
    }
    // scintille
    ctx.textAlign = 'center'; scint = scint.filter((p) => (p.v -= 0.02) > 0); for (const p of scint) { p.x += p.vx; p.y += p.vy; p.vy += 0.15; ctx.globalAlpha = p.v; ctx.font = `${tw * 0.4}px system-ui`; ctx.fillText(p.c, p.x, p.y); } ctx.globalAlpha = 1;
    const pronta = s3 >= 1; su.classList.toggle('on', pronta); giu.classList.toggle('on', pronta);
    raf = requestAnimationFrame(frame);
  }
  const parti = () => { cancelAnimationFrame(raf); t0 = 0; W = 0; scint = []; T.forEach((x) => (x.scoppiata = false)); su.classList.remove('on'); giu.classList.remove('on'); raf = requestAnimationFrame(frame); };
  new IntersectionObserver((v) => { if (v[0].isIntersecting) parti(); else cancelAnimationFrame(raf); }, { threshold: 0.5 }).observe(el);
  cv.addEventListener('click', parti);
  return el;
}

// 🌊 Grotta: pacchetto «Il Timavo». La grotta è al buio, nel fiume passa il Proteo gigante,
// poi un lampo di Lanterna accende la Speleologa e il Palombaro nella sua bolla, e salgono le scritte.
export function cardGrottaTimavo({ h, shell, D }) {
  const g = D.gameCatalog().find((x) => x.id === 'grotta');
  const cv = h('canvas', { class: 'ma-cv' });
  const su = h('div', { class: 'ma-scritta ma-su gt-su' }, 'GROTTA'), giu = h('div', { class: 'ma-scritta ma-giu gt-giu' }, 'IL TIMAVO');
  const el = shell('quiz', 'agg:grotta-timavo', h('div', { class: 'ma-palco' }, cv, su, giu),
    h('div', { class: 'mc-novita' }, '🌊 PACCHETTO NUOVO'),
    h('p', { class: 'mc-sub' }, '🔦 la Speleologa · 🫧 il Palombaro · 3 armi nuove · il fiume sotterraneo · 🦎 il Proteo gigante'),
    h('small', { class: 'mc-dim' }, 'Nel negozio puoi provare la demo gratis'),
    h('div', { class: 'gt-btns' },
      h('button', { class: 'btn mc-btn mc-pulse', onclick: () => D.openNegozio('pack') }, '🎮 Prova la demo'),
      g ? h('button', { class: 'btn plain mc-btn', onclick: () => D.playGame(g) }, '🔫 Gioca') : null));
  el.style.background = 'radial-gradient(circle at 50% 30%, #1f4a5c, #0c1e28 60%, #05090e)'; el.classList.add('sc-grotta');
  el.querySelector('.mc-parts')?.remove();

  const ctx = cv.getContext('2d'); let W = 0, H = 0, R = 1, raf = 0, t0 = 0, SP = null, bolle = [], gocce = [];
  import('./grotta.js?v=212').then(async (m) => { const { spr } = await import('./retro/core.js?v=212'); SP = { sp: m.CHARS.speleologa, pa: m.CHARS.palombaro, pr: m.PROTEO, spr }; });
  const misura = () => { const r = cv.getBoundingClientRect(); R = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height; cv.width = W * R; cv.height = H * R; };
  const PROTEO = 2.2, LAMPO = 0.5;
  function pix(rows, pal, x, y, s, flip) { const c = SP.spr(rows, pal); ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(x, y); if (flip) ctx.scale(-1, 1); ctx.drawImage(c, -c.width * s / 2, -c.height * s, c.width * s, c.height * s); ctx.restore(); }
  function frame(now) {
    if (!cv.isConnected) return; if (!W) misura(); if (!t0) t0 = now; const t = (now - t0) / 1000;
    ctx.setTransform(R, 0, 0, R, 0, 0); ctx.clearRect(0, 0, W, H);
    const fy = H * 0.62, px = Math.max(3, Math.floor(Math.min(W, H) / 52));
    // stalattiti
    ctx.fillStyle = '#1a3a48'; for (let i = 0; i < 9; i++) { const x = (i + 0.5) * W / 9, l = H * (0.08 + ((i * 37) % 5) * 0.025); ctx.beginPath(); ctx.moveTo(x - W / 30, 0); ctx.lineTo(x + W / 30, 0); ctx.lineTo(x, l); ctx.fill(); }
    if (Math.random() < 0.05) gocce.push({ x: (((Math.random() * 9) | 0) + 0.5) * W / 9, y: H * 0.12, v: 0 });
    ctx.fillStyle = '#7fdcff'; gocce = gocce.filter((d) => (d.v += 0.25, d.y += d.v) < fy); for (const d of gocce) ctx.fillRect(d.x - 1, d.y, 2, 5);
    // riva e fiume
    ctx.fillStyle = '#26404c'; ctx.fillRect(0, fy - px * 2, W, px * 2);
    const ga = ctx.createLinearGradient(0, fy, 0, H); ga.addColorStop(0, '#16506a'); ga.addColorStop(1, '#071a24'); ctx.fillStyle = ga; ctx.fillRect(0, fy, W, H - fy);
    ctx.strokeStyle = 'rgba(127,220,255,.25)'; ctx.lineWidth = 2; for (let k = 0; k < 4; k++) { ctx.beginPath(); for (let x = 0; x <= W; x += 8) ctx.lineTo(x, fy + 14 + k * 18 + Math.sin(x * 0.04 + t * 2 + k) * 3); ctx.stroke(); }
    if (SP) {
      // 1) il Proteo gigante attraversa il fiume
      const u = t / PROTEO; if (u < 1.4) pix(SP.pr.f[0], SP.pr.pal, -W * 0.3 + u * W * 1.1, fy + H * 0.2 + Math.sin(t * 5) * 3, px * 1.6, true);
      // 2) il lampo della Lanterna
      const tl = t - PROTEO; if (tl > 0 && tl < LAMPO + 0.6) { ctx.fillStyle = `rgba(255,250,210,${Math.max(0, 1 - tl / (LAMPO + 0.6))})`; ctx.fillRect(0, 0, W, H); }
      // 3) i due personaggi sulla riva
      if (tl > 0.15) {
        const k = Math.min(1, (tl - 0.15) / 0.3), x1 = W * 0.33, x2 = W * 0.67, yy = fy - px * 2 + Math.sin(t * 3) * 1;
        ctx.globalAlpha = k;
        const lu = ctx.createRadialGradient(x1, yy - px * 10, 4, x1, yy - px * 10, W * 0.35); lu.addColorStop(0, 'rgba(255,240,160,.35)'); lu.addColorStop(1, 'rgba(255,240,160,0)'); ctx.fillStyle = lu; ctx.fillRect(0, 0, W, H);
        pix(SP.sp.f[Math.floor(t * 3) % 2], SP.sp.pal, x1, yy, px, false);
        pix(SP.pa.f[Math.floor(t * 3 + 1) % 2], SP.pa.pal, x2, yy, px, true);
        ctx.strokeStyle = 'rgba(127,240,255,.8)'; ctx.fillStyle = 'rgba(127,240,255,.12)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x2, yy - px * 7, px * 10 + Math.sin(t * 4) * 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.globalAlpha = 1;
        if (Math.random() < 0.15) bolle.push({ x: x2 + (Math.random() - 0.5) * px * 16, y: yy - px * 4, r: 2 + Math.random() * 4, v: 1 });
      }
    }
    ctx.strokeStyle = 'rgba(200,245,255,.7)'; ctx.lineWidth = 1.5; bolle = bolle.filter((b) => (b.y -= 1.1, b.v -= 0.012) > 0); for (const b of bolle) { ctx.globalAlpha = b.v; ctx.beginPath(); ctx.arc(b.x + Math.sin(b.y * 0.1) * 3, b.y, b.r, 0, Math.PI * 2); ctx.stroke(); } ctx.globalAlpha = 1;
    const pronta = t > PROTEO + 1.1; su.classList.toggle('on', pronta); giu.classList.toggle('on', pronta);
    raf = requestAnimationFrame(frame);
  }
  const parti = () => { cancelAnimationFrame(raf); t0 = 0; W = 0; bolle = []; su.classList.remove('on'); giu.classList.remove('on'); raf = requestAnimationFrame(frame); };
  new IntersectionObserver((v) => { if (v[0].isIntersecting) parti(); else cancelAnimationFrame(raf); }, { threshold: 0.5 }).observe(el);
  cv.addEventListener('click', parti);
  return el;
}

// 🧪 Travasi — versa i liquidi da una provetta all'altra finché ogni provetta ha un solo colore.
// Si versa solo sopra lo stesso colore (o in una provetta vuota), e solo se c'è posto.
// Livelli generati e verificati da un risolutore: si possono sempre finire. Più si sale, più colori,
// meno margine e, dal livello 12, strati nascosti "?" che si scoprono quando arrivano in cima.
const CAP = 4;
const PAL = ['#ff4d5e', '#ff9a3c', '#ffd43b', '#9be15d', '#2fbf71', '#22c7c7', '#4cb3ff', '#3f5bd8', '#9b5cf6', '#ff73c6', '#9a6b4f', '#7d8aa3'];
const NOMI = ['Rosso', 'Arancio', 'Giallo', 'Lime', 'Verde', 'Turchese', 'Celeste', 'Blu', 'Viola', 'Rosa', 'Cacao', 'Ardesia'];
function rng(seed) { let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h += 0x6d2b79f5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const top = (t) => t[t.length - 1];
const runLen = (t) => { let n = 0; for (let i = t.length - 1; i >= 0 && t[i] === t[t.length - 1]; i--) n++; return n; };
const done = (t) => t.length === 0 || (t.length === CAP && runLen(t) === CAP);
function canPour(a, b) { return a.length && b.length < CAP && (!b.length || top(b) === top(a)); }
function pour(a, b) { const n = Math.min(runLen(a), CAP - b.length), c = top(a); for (let i = 0; i < n; i++) { a.pop(); b.push(c); } return n; }

// risolutore: DFS con memoria; restituisce numero di stati visitati (= difficoltà) e se è risolvibile
export function risolvi(tubes, limite = 60000) {
  const seen = new Set(); let nodi = 0;
  const key = (ts) => ts.map((t) => t.join(',')).sort().join('|');
  const dfs = (ts) => {
    if (ts.every(done)) return true;
    if (++nodi > limite) return false;
    const k = key(ts); if (seen.has(k)) return false; seen.add(k);
    const mosse = [];
    for (let i = 0; i < ts.length; i++) for (let j = 0; j < ts.length; j++) {
      if (i === j || !canPour(ts[i], ts[j])) continue;
      const a = ts[i], b = ts[j];
      if (!b.length && runLen(a) === a.length) continue; // inutile: sposto una provetta già uniforme in una vuota
      const fill = Math.min(runLen(a), CAP - b.length), pulisce = runLen(a) <= CAP - b.length;
      mosse.push([i, j, (b.length ? 2 : 0) + (pulisce ? 1 : 0) + (b.length + fill === CAP ? 2 : 0)]);
    }
    mosse.sort((x, y) => y[2] - x[2]);
    for (const [i, j] of mosse) { const n = ts.map((t) => t.slice()); pour(n[i], n[j]); if (dfs(n)) return true; }
    return false;
  };
  const ok = dfs(tubes.map((t) => t.slice()));
  return { ok, nodi };
}
export function genera(L) {
  const nC = Math.min(12, 3 + Math.floor((L - 1) / 4)), vuote = 2;
  const R = rng('travasi-' + L); let best = null;
  for (let k = 0; k < 14; k++) {
    const bag = []; for (let c = 0; c < nC; c++) for (let i = 0; i < CAP; i++) bag.push(c);
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    const tubes = []; for (let c = 0; c < nC; c++) tubes.push(bag.slice(c * CAP, c * CAP + CAP));
    if (tubes.some((t) => runLen(t) >= 3)) continue; // niente provette quasi pronte
    for (let e = 0; e < vuote; e++) tubes.push([]);
    const r = risolvi(tubes, L < 10 ? 20000 : 60000);
    if (!r.ok) continue;
    if (!best || r.nodi > best.nodi) best = { tubes, nodi: r.nodi };
    if (L < 5 && best) break;
  }
  if (!best) { const tubes = []; for (let c = 0; c < nC; c++) tubes.push([c, c, c, c]); const t0 = tubes[0], t1 = tubes[1] || tubes[0]; [t0[3], t1[3]] = [t1[3], t0[3]]; for (let e = 0; e < 2; e++) tubes.push([]); best = { tubes, nodi: 1 }; }
  // strati nascosti: dal livello 12, sempre più fitti
  const nasc = L < 12 ? 0 : Math.min(0.9, 0.25 + (L - 12) * 0.03);
  const R2 = rng('travasi-n-' + L);
  const hidden = best.tubes.map((t) => t.map((_, i) => i < t.length - 1 && R2() < nasc));
  return { tubes: best.tubes, hidden, nC };
}

// ─── suoni sintetizzati: vetro, liquido che si versa (il tono sale mentre la provetta si riempie), tappo ───
let AC = null;
const suonoOn = () => { try { return localStorage.getItem('tv-suono') !== '0'; } catch { return true; } };
function ac() { if (!suonoOn()) return null; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch { return null; } }
let rumore = null;
function bufRumore(a) { if (rumore) return rumore; const b = a.createBuffer(1, a.sampleRate * 1.5, a.sampleRate), d = b.getChannelData(0); let last = 0; for (let i = 0; i < d.length; i++) { last = last * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = last; } return (rumore = b); }
function tin(alto = 1) { const a = ac(); if (!a) return; const t = a.currentTime;
  [[2350 * alto, 0.07], [3510 * alto, 0.04], [5200 * alto, 0.02]].forEach(([f, g]) => { const o = a.createOscillator(), v = a.createGain(); o.type = 'sine'; o.frequency.value = f; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.35); o.connect(v).connect(a.destination); o.start(t); o.stop(t + 0.4); }); }
function sVersa(dur, da, a2) { // da/a2 = riempimento della provetta che riceve (0..1)
  const a = ac(); if (!a) return; const t = a.currentTime, n = a.createBufferSource(); n.buffer = bufRumore(a); n.loop = true;
  const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 7; bp.frequency.setValueAtTime(420 + da * 950, t); bp.frequency.linearRampToValueAtTime(420 + a2 * 950, t + dur);
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
  const g = a.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.5, t + 0.06); g.gain.setValueAtTime(0.5, t + dur - 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05);
  n.connect(bp).connect(lp).connect(g).connect(a.destination); n.start(t); n.stop(t + dur + 0.1);
  // "glu glu": bollicine che salgono di tono
  for (let k = 0, tt = 0.03; tt < dur - 0.05; k++, tt += 0.055 + Math.random() * 0.06) {
    const o = a.createOscillator(), v = a.createGain(), f0 = (260 + (da + (a2 - da) * (tt / dur)) * 520) * (0.85 + Math.random() * 0.3);
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t + tt); o.frequency.exponentialRampToValueAtTime(f0 * 1.9, t + tt + 0.05);
    v.gain.setValueAtTime(0.0001, t + tt); v.gain.exponentialRampToValueAtTime(0.09, t + tt + 0.008); v.gain.exponentialRampToValueAtTime(0.0001, t + tt + 0.06);
    o.connect(v).connect(a.destination); o.start(t + tt); o.stop(t + tt + 0.08);
  }
}
function sTappo() { const a = ac(); if (!a) return; const t = a.currentTime;
  const o = a.createOscillator(), v = a.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(160, t + 0.09); v.gain.setValueAtTime(0.35, t); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); o.connect(v).connect(a.destination); o.start(t); o.stop(t + 0.15);
  [1318, 1760, 2637].forEach((f, k) => { const o2 = a.createOscillator(), v2 = a.createGain(), t2 = t + 0.1 + k * 0.07; o2.type = 'triangle'; o2.frequency.value = f; v2.gain.setValueAtTime(0.0001, t2); v2.gain.exponentialRampToValueAtTime(0.09, t2 + 0.01); v2.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.5); o2.connect(v2).connect(a.destination); o2.start(t2); o2.stop(t2 + 0.55); });
}
function sVittoria() { const a = ac(); if (!a) return; const t = a.currentTime;
  [523, 659, 784, 1047, 1319, 1568].forEach((f, k) => { const o = a.createOscillator(), v = a.createGain(), t2 = t + k * 0.09; o.type = 'triangle'; o.frequency.value = f; v.gain.setValueAtTime(0.0001, t2); v.gain.exponentialRampToValueAtTime(0.12, t2 + 0.01); v.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.7); o.connect(v).connect(a.destination); o.start(t2); o.stop(t2 + 0.75); }); }
function sNo() { const a = ac(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), v = a.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(1500, t); o.frequency.exponentialRampToValueAtTime(1100, t + 0.08); v.gain.setValueAtTime(0.05, t); v.gain.exponentialRampToValueAtTime(0.0001, t + 0.12); o.connect(v).connect(a.destination); o.start(t); o.stop(t + 0.14); }

// ─── geometria: area di un poligono tagliato da un semipiano (serve per il liquido che resta orizzontale quando inclini la provetta) ───
function taglia(P, d, h) { const out = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], da = a[0] * d[0] + a[1] * d[1] - h, db = b[0] * d[0] + b[1] * d[1] - h; if (da >= 0) out.push(a); if ((da >= 0) !== (db >= 0)) { const k = da / (da - db); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); } } return out; }
const area = (P) => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
function livello(P, d, A, lo, hi) { // profondità h tale che l'area con p·d >= h sia A
  for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2; if (area(taglia(P, d, m)) > A) lo = m; else hi = m; } return (lo + hi) / 2;
}

// ✨ suono della magia quando un'ampolla si chiude (skin «Bottega dell'alchimista»)
function sMagia() { const a = ac(); if (!a) return; const t = a.currentTime;
  [1568, 2093, 2637, 3136, 3951].forEach((f, k) => { const o = a.createOscillator(), v = a.createGain(), t2 = t + 0.15 + k * 0.045; o.type = 'sine'; o.frequency.setValueAtTime(f, t2); o.frequency.exponentialRampToValueAtTime(f * 1.02, t2 + 0.4); v.gain.setValueAtTime(0.0001, t2); v.gain.exponentialRampToValueAtTime(0.05, t2 + 0.01); v.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.6); o.connect(v).connect(a.destination); o.start(t2); o.stop(t2 + 0.65); }); }
// 🧪 la forma dell'ampolla: collo stretto, spalle arrotondate, pancia larga col fondo tondo
function puntiAmpolla(W, H, inset = 0) {
  const n = W * 0.2 - inset * 0.5, b = W / 2 - inset, top = -4 + inset, yN = H * 0.13, yS = H * 0.3, rc = W * 0.3, P = [];
  P.push([-n, top], [-n, yN]);
  for (let k = 1; k <= 8; k++) { const t = k / 8, u = 1 - t; P.push([u * u * -n + 2 * u * t * -b + t * t * -b, u * u * yN + 2 * u * t * yN + t * t * yS]); }
  P.push([-b, H - inset - rc]);
  for (let k = 1; k <= 8; k++) { const a = Math.PI + (k / 8) * (Math.PI / 2); P.push([-b + rc + Math.cos(a) * rc, H - inset - rc - Math.sin(a) * rc]); }
  for (let k = 0; k <= 8; k++) { const a = Math.PI * 1.5 + (k / 8) * (Math.PI / 2); P.push([b - rc + Math.cos(a) * rc, H - inset - rc - Math.sin(a) * rc]); }
  P.push([b, yS]);
  for (let k = 1; k <= 8; k++) { const t = k / 8, u = 1 - t; P.push([u * u * b + 2 * u * t * b + t * t * n, u * u * yS + 2 * u * t * yN + t * t * yN]); }
  P.push([n, top]);
  return P;
}

export function startTravasi({ level, onWin, onClose, skin = null }) {
  const ALC = skin === 'alchimista'; // 🧪 skin «Bottega dell'alchimista»
  let L = level, T, Hd, sel = -1, hist, moves, undos, extra, won, busy = false, visite = new Map(), consiglio = null, attesa = 0;
  const root = document.createElement('div'); root.className = 'tv-root' + (ALC ? ' tv-alc' : '');
  document.body.append(root); document.body.style.overflow = 'hidden';
  const SAVE = 'travasi-partita';
  const hud = el('div', 'tv-hud'), tools = el('div', 'tv-tools'), wrap = el('div', 'tv-stage'), cv = document.createElement('canvas'); wrap.append(cv);
  root.append(hud, wrap, tools);
  const ctx = cv.getContext('2d');
  // stato visivo di ogni provetta
  let V = [], W = 50, H = 170, CAPH = 0, POLY = [], AREA_U = 0, scintilleP = [], gocce = [], getto = null, alive = true, festa = 0, fumi = [], muro = null;

  function setup(lv, fresh) {
    L = lv; const g = genera(L);
    let sv = null; try { sv = JSON.parse(localStorage.getItem(SAVE)); } catch {}
    if (!fresh && sv && sv.L === L) ({ T, Hd, moves, undos, extra } = sv); else { T = g.tubes.map((t) => t.slice()); Hd = g.hidden.map((h) => h.slice()); moves = 0; undos = 5; extra = false; }
    hist = []; sel = -1; won = false; festa = 0; visite = new Map(); consiglio = null; clearTimeout(attesa); rifaiV(); layout(); draw();
    if (L === 1 && !localStorage.getItem('travasi-regole')) { localStorage.setItem('travasi-regole', '1'); regole(); }
    if (L === 12 && !localStorage.getItem('travasi-nascosti')) { localStorage.setItem('travasi-nascosti', '1'); avviso('❓ Strati nascosti', 'Da qui alcuni strati sono coperti: scopri il colore quando arriva in cima alla provetta.'); }
  }
  const save = () => { try { if (won) localStorage.removeItem(SAVE); else localStorage.setItem(SAVE, JSON.stringify({ L, T, Hd, moves, undos, extra })); } catch {} };
  function rifaiV() { V = T.map((t, i) => ({ lift: 0, liftT: 0, rot: 0, ox: 0, oy: 0, shake: 0, wob: 0, vol: t.map(() => 1), bolle: [], chiusa: done(t) && t.length ? 1 : 0, glow: 0, salto: 0 })); }
  function draw() {
    const daFare = T.reduce((n, t) => n + t.length, 0) / CAP - T.filter((t) => t.length && done(t)).length;
    hud.replaceChildren(btn('tv-b', '✕', close), el('div', 'tv-title', [el('b', '', ALC ? '⚗️ Alchimista' : 'Travasi'), el('small', '', `Livello ${L} · ${daFare} ${daFare === 1 ? 'colore' : 'colori'} da sistemare`)]),
      btn('tv-b', suonoOn() ? '🔊' : '🔇', function () { try { localStorage.setItem('tv-suono', suonoOn() ? '0' : '1'); } catch {} this.textContent = suonoOn() ? '🔊' : '🔇'; if (suonoOn()) tin(); }), el('div', 'tv-mosse', `${moves} mosse`));
    tools.replaceChildren(btn('tv-tool' + (consiglio === 'annulla' ? ' pulsa' : ''), `↩️ Annulla (${undos})`, undo, !hist.length || !undos), btn('tv-tool' + (consiglio === 'extra' ? ' pulsa' : ''), extra ? '✅ Provetta extra' : '🧪 +1 provetta', addTube, extra), btn('tv-tool' + (consiglio === 'ricomincia' ? ' pulsa' : ''), '🔄 Ricomincia', () => { setup(L, true); save(); }), btn('tv-tool', '❔', regole));
  }
  // ── disposizione: una o due file di provette su mensole di legno ──
  let pos = [], righe = [], dpr = 1, CW = 0, CHh = 0;
  function layout() {
    const r = wrap.getBoundingClientRect(); dpr = Math.min(2.5, devicePixelRatio || 1); CW = r.width; CHh = r.height;
    cv.width = CW * dpr; cv.height = CHh * dpr; cv.style.width = CW + 'px'; cv.style.height = CHh + 'px';
    const n = T.length, per = n <= 6 ? n : Math.ceil(n / 2), nr = Math.ceil(n / per);
    const kH = ALC ? 3 : 3.5; W = Math.min(ALC ? 66 : 58, (CW - 16) / per - 12, (CHh / nr - 70) / kH); H = W * kH;
    const gap = (CW - per * W) / (per + 1), rowH = CHh / nr;
    pos = []; righe = [];
    for (let i = 0; i < n; i++) { const rr = Math.floor(i / per), inRow = rr === nr - 1 ? n - rr * per : per, g2 = (CW - inRow * W) / (inRow + 1), c = i - rr * per;
      pos.push({ x: g2 + W / 2 + c * (W + g2), y: rr * rowH + (rowH - H) / 2 + 22 }); }
    for (let rr = 0; rr < nr; rr++) righe.push(rr * rowH + (rowH - H) / 2 + 22 + H + 4);
    // poligono della provetta in coordinate locali: origine al centro della bocca, y verso il basso
    const r0 = W / 2 - 3, P = []; P.push([-r0, 2]); P.push([r0, 2]);
    for (let k = 0; k <= 14; k++) { const a = (k / 14) * Math.PI; P.push([r0 * Math.cos(a), H - 3 - r0 + r0 * Math.sin(a)]); }
    P.push([-r0, 2]); POLY = P.slice(0, -1).reverse().reverse();
    CAPH = H * 0.8; // il liquido pieno arriva fino al 20% dalla bocca
    if (ALC) { POLY = puntiAmpolla(W, H, 3); CAPH = H * 0.66; muro = null; } // nell'ampolla il liquido arriva alle spalle
    AREA_U = area(taglia(POLY, [0, 1], H - CAPH)) / CAP;
  }
  const ro = new ResizeObserver(() => { layout(); }); ro.observe(wrap);

  function pathProvetta(c, inset = 0) { if (ALC) { const P = puntiAmpolla(W, H, inset); c.beginPath(); P.forEach(([x, y], j) => (j ? c.lineTo(x, y) : c.moveTo(x, y))); return; } const r0 = W / 2 - inset; c.beginPath(); c.moveTo(-r0, -4 + inset); c.lineTo(-r0, H - r0 - inset); c.arc(0, H - r0 - inset, r0, Math.PI, 0, true); c.lineTo(r0, -4 + inset); }
  function disegnaLiquido(i, v, wob) {
    const t = T[i], d = [Math.sin(v.rot + wob), Math.cos(v.rot + wob)];
    // volumi animati per strato
    const tot = v.vol.reduce((a, b) => a + b, 0); if (tot < 0.001) return;
    let acc = tot * AREA_U; const lo = Math.min(...POLY.map((p) => p[0] * d[0] + p[1] * d[1])), hi = Math.max(...POLY.map((p) => p[0] * d[0] + p[1] * d[1]));
    let hPrec = hi;
    // dal basso (strato 0) verso l'alto: lo strato k occupa il volume [sum(0..k-1), sum(0..k)] contando dal fondo
    let sotto = 0; const bande = [];
    for (let k = 0; k < v.vol.length; k++) { if (v.vol[k] < 0.001) continue; sotto += v.vol[k]; const h = livello(POLY, d, sotto * AREA_U, lo, hi); bande.push([k, h, hPrec]); hPrec = h; }
    ctx.save(); pathProvetta(ctx, 3); ctx.clip();
    bande.forEach(([k, h1, h0]) => {
      const col = PAL[t[k] ?? t[t.length - 1]] || '#888', nasc = Hd[i]?.[k] && k < t.length;
      const P = taglia(taglia(POLY, d, h1), [-d[0], -d[1]], -h0 - 0.6);
      if (P.length < 3) return;
      ctx.beginPath(); P.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath();
      if (nasc) { ctx.fillStyle = '#3b3556'; ctx.fill(); ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 5; for (let x = -W; x < W; x += 10) { ctx.beginPath(); ctx.moveTo(x, h0 * 0 - 10 + 0 + (h1 + h0) / 2 - W); ctx.lineTo(x + W * 2, (h1 + h0) / 2 + W); ctx.stroke(); } ctx.restore();
        const cy = P.reduce((s, p) => s + p[1], 0) / P.length; ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = `900 ${W * 0.42}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('?', 0, cy); return; }
      const gr = ctx.createLinearGradient(-W / 2, 0, W / 2, 0); gr.addColorStop(0, scurisci(col, 0.72)); gr.addColorStop(0.3, col); gr.addColorStop(0.62, schiarisci(col, 0.28)); gr.addColorStop(1, scurisci(col, 0.8));
      ctx.fillStyle = gr; ctx.fill();
    });
    // superficie: una lucina sul pelo del liquido
    if (bande.length) { const hTop = bande[bande.length - 1][1], P = taglia(taglia(POLY, d, hTop), [-d[0], -d[1]], -hTop - 3); if (P.length > 2) { ctx.beginPath(); P.forEach(([x, y], j) => (j ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fill(); } }
    // bollicine
    v.bolle = v.bolle.filter((b) => (b.y -= b.v) > H - CAPH * (tot / CAP) + 6 && b.y > 0);
    ctx.fillStyle = 'rgba(255,255,255,.55)'; v.bolle.forEach((b) => { ctx.beginPath(); ctx.arc(b.x + Math.sin(b.y * 0.15) * 1.5, b.y, b.r, 0, 7); ctx.fill(); });
    ctx.restore();
  }
  function disegnaProvetta(i, now) {
    const v = V[i], p = pos[i]; if (!p) return;
    v.lift += ((i === sel ? -18 : 0) - v.lift) * 0.25; v.wob *= 0.92; const wob = v.wob * Math.sin(now / 70);
    const sx = v.shake ? Math.sin(now / 20) * v.shake * 6 : 0; v.shake = Math.max(0, v.shake - 0.06);
    const salto = v.salto > 0 ? -Math.sin(Math.min(1, v.salto) * Math.PI) * 16 : 0; if (v.salto > 0) v.salto -= 0.045;
    ctx.save(); ctx.translate(p.x + v.ox + sx, p.y + v.oy + v.lift + salto); ctx.rotate(v.rot);
    // ombra sul ripiano
    if (!v.rot) { ctx.save(); ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(0, H + 2 - v.lift - salto, W * 0.55, 5, 0, 0, 7); ctx.fill(); ctx.restore(); }
    // vetro dietro
    pathProvetta(ctx); const gb = ctx.createLinearGradient(-W / 2, 0, W / 2, 0); gb.addColorStop(0, 'rgba(255,255,255,.13)'); gb.addColorStop(0.5, 'rgba(255,255,255,.03)'); gb.addColorStop(1, 'rgba(255,255,255,.1)'); ctx.fillStyle = gb; ctx.fill();
    disegnaLiquido(i, v, wob);
    // vetro davanti: bordo, riflessi, bocca
    pathProvetta(ctx); ctx.lineWidth = 2.4; ctx.strokeStyle = i === sel ? 'rgba(255,255,255,.95)' : 'rgba(255,255,255,.55)'; if (i === sel) { ctx.shadowColor = 'rgba(255,255,255,.8)'; ctx.shadowBlur = 14; } ctx.stroke(); ctx.shadowBlur = 0;
    const lr = ctx.createLinearGradient(0, 0, 0, H); lr.addColorStop(0, 'rgba(255,255,255,.55)'); lr.addColorStop(1, 'rgba(255,255,255,0)');
    if (ALC) { // riflessi curvi sulla pancia e bordino del collo
      ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.ellipse(-W * 0.26, H * 0.55, W * 0.06, H * 0.2, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.beginPath(); ctx.ellipse(W * 0.27, H * 0.62, W * 0.035, H * 0.14, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(255,240,200,.8)'; ctx.beginPath(); ctx.roundRect(-W * 0.27, -8, W * 0.54, 7, 3); ctx.fill();
      // etichetta di pergamena con un segno alchemico
      const sg = ['☿', '♁', '🜁', '🜂', '🜃', '🜄', '♄', '♃'][i % 8]; ctx.fillStyle = 'rgba(240,222,180,.85)'; ctx.beginPath(); ctx.roundRect(-W * 0.24, H * 0.74, W * 0.48, H * 0.11, 3); ctx.fill();
      ctx.fillStyle = '#5a3a1a'; ctx.font = `700 ${W * 0.22}px serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(sg, 0, H * 0.797);
    } else {
    ctx.fillStyle = lr; ctx.beginPath(); ctx.roundRect(-W * 0.3, H * 0.08, W * 0.11, H * 0.72, 99); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.roundRect(W * 0.2, H * 0.12, W * 0.06, H * 0.5, 99); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.beginPath(); ctx.roundRect(-W / 2 - 4, -8, W + 8, 7, 4); ctx.fill(); }
    // tappo di sughero e luce quando è finita
    if (v.chiusa) { const k = Math.min(1, v.chiusa); v.chiusa = Math.min(1, v.chiusa + 0.06); const cy = -30 * (1 - k) * (1 - k) - 16;
      const gt = ctx.createLinearGradient(0, cy, 0, cy + 18); gt.addColorStop(0, '#e2ad73'); gt.addColorStop(1, '#9d6a3a'); const tw2 = ALC ? 0.24 : 0.36; ctx.fillStyle = gt; ctx.beginPath(); ctx.roundRect(-W * tw2, cy, W * tw2 * 2, 18, [6, 6, 3, 3]); ctx.fill();
      ctx.fillStyle = 'rgba(90,50,20,.35)'; for (let q = 0; q < (ALC ? 3 : 5); q++) { ctx.beginPath(); ctx.arc((ALC ? -W * 0.12 : -W * 0.22) + q * W * 0.11, cy + 6 + (q % 2) * 5, 1.4, 0, 7); ctx.fill(); }
      if (v.glow > 0) { ctx.globalAlpha = v.glow; pathProvetta(ctx); ctx.strokeStyle = '#fff6a8'; ctx.lineWidth = 4; ctx.shadowColor = '#ffe066'; ctx.shadowBlur = 24; ctx.stroke(); ctx.globalAlpha = 1; ctx.shadowBlur = 0; v.glow -= 0.015; } }
    ctx.restore();
  }
  function bocca(i) { const v = V[i], p = pos[i], lato = Math.sign(v.rot) || 1; const lx = lato * (ALC ? W * 0.22 : W / 2 + 2), ly = -6; return [p.x + v.ox + lx * Math.cos(v.rot) - ly * Math.sin(v.rot), p.y + v.oy + v.lift + lx * Math.sin(v.rot) + ly * Math.cos(v.rot)]; }
  function frame(now) {
    if (!alive) return; requestAnimationFrame(frame);
    if (!pos.length) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, CW, CHh);
    if (ALC) sfondoAlchimista(now);
    // mensole
    righe.forEach((y) => { const g = ctx.createLinearGradient(0, y, 0, y + 16); g.addColorStop(0, '#c4935f'); g.addColorStop(0.35, '#9c6c3f'); g.addColorStop(1, '#6b4526'); ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(8, y, CW - 16, 14, 5); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(14, y + 14, CW - 28, 6); ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(12, y + 1, CW - 24, 2);
      ctx.strokeStyle = 'rgba(80,45,20,.25)'; ctx.lineWidth = 1; for (let x = 30; x < CW - 20; x += 57) { ctx.beginPath(); ctx.moveTo(x, y + 4); ctx.bezierCurveTo(x + 15, y + 7, x + 25, y + 3, x + 40, y + 8); ctx.stroke(); } });
    if (ALC) candele(now);
    // prima le provette ferme, poi quella che versa (sopra)
    const ord = T.map((_, i) => i).sort((a, b) => (V[a].rot ? 1 : 0) - (V[b].rot ? 1 : 0)); ord.forEach((i) => disegnaProvetta(i, now));
    // getto di liquido
    if (getto) { const g = getto, [bx, by] = bocca(g.a), p = pos[g.b], tot = V[g.b].vol.reduce((s, x) => s + x, 0), ty = p.y + H - CAPH * (tot / CAP) - 2;
      if (g.on > 0) { const w = 5 * g.on; ctx.strokeStyle = g.col; ctx.lineCap = 'round'; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(bx, by); ctx.bezierCurveTo(bx + (p.x - bx) * 0.2, by + 8, p.x + Math.sin(now / 40) * 1.2, by + (ty - by) * 0.3, p.x + Math.sin(now / 33), ty); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = w * 0.3; ctx.stroke();
        if (Math.random() < 0.6) gocce.push({ x: p.x + (Math.random() - 0.5) * 6, y: ty, vx: (Math.random() - 0.5) * 2.4, vy: -1.5 - Math.random() * 2, c: g.col, l: 1 }); } }
    gocce = gocce.filter((d) => (d.l -= 0.05) > 0); gocce.forEach((d) => { d.x += d.vx; d.y += d.vy; d.vy += 0.25; ctx.fillStyle = d.c; ctx.globalAlpha = d.l; ctx.beginPath(); ctx.arc(d.x, d.y, 2.2, 0, 7); ctx.fill(); }); ctx.globalAlpha = 1;
    if (ALC) fumiDisegna(now);
    scintilleP = scintilleP.filter((s) => (s.l -= 0.02) > 0); scintilleP.forEach((s) => { s.x += s.vx; s.y += s.vy; s.vy += 0.05; ctx.globalAlpha = s.l; ctx.fillStyle = s.c; ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.l * 6); ctx.beginPath(); for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283, a2 = a + 0.628; ctx.lineTo(Math.cos(a) * s.r, Math.sin(a) * s.r); ctx.lineTo(Math.cos(a2) * s.r * 0.45, Math.sin(a2) * s.r * 0.45); } ctx.fill(); ctx.restore(); }); ctx.globalAlpha = 1;
  }
  // 🕯️ la bottega: muro di pietra (disegnato una volta), candele che tremolano, fumi colorati dalle ampolle aperte
  function sfondoAlchimista() {
    if (!muro) {
      muro = document.createElement('canvas'); muro.width = CW * dpr; muro.height = CHh * dpr; const m = muro.getContext('2d'); m.scale(dpr, dpr);
      const g = m.createLinearGradient(0, 0, 0, CHh); g.addColorStop(0, '#2a1f1a'); g.addColorStop(1, '#16100c'); m.fillStyle = g; m.fillRect(0, 0, CW, CHh);
      const bh = 26; for (let y = 0, r = 0; y < CHh; y += bh, r++) for (let x = (r % 2) * -24; x < CW; x += 48) {
        const t = 0.8 + ((x * 7 + y * 13) % 17) / 60; m.fillStyle = `rgba(${90 * t | 0},${72 * t | 0},${60 * t | 0},.55)`; m.beginPath(); m.roundRect(x + 2, y + 2, 44, bh - 4, 4); m.fill();
        m.fillStyle = 'rgba(255,255,255,.04)'; m.fillRect(x + 4, y + 3, 40, 2); }
      // ragnatela in un angolo
      m.strokeStyle = 'rgba(230,230,230,.18)'; m.lineWidth = 0.8; for (let k = 0; k < 6; k++) { m.beginPath(); m.moveTo(CW, 0); m.lineTo(CW - Math.cos(k * 0.3) * 70, Math.sin(k * 0.3) * 70); m.stroke(); }
      for (let rr2 = 15; rr2 < 70; rr2 += 14) { m.beginPath(); for (let k = 0; k < 6; k++) { const x = CW - Math.cos(k * 0.3) * rr2, y = Math.sin(k * 0.3) * rr2; k ? m.lineTo(x, y) : m.moveTo(x, y); } m.stroke(); }
    }
    ctx.drawImage(muro, 0, 0, CW, CHh);
  }
  function candele(now) {
    righe.forEach((y, r) => [16, CW - 16].forEach((x, j) => {
      const fl = 1 + Math.sin(now / 90 + r * 2 + j) * 0.08 + Math.sin(now / 37 + j) * 0.05, cx = x, cy = y - 26;
      const gl = ctx.createRadialGradient(cx, cy - 8, 2, cx, cy - 8, 90 * fl); gl.addColorStop(0, 'rgba(255,190,90,.32)'); gl.addColorStop(1, 'rgba(255,150,60,0)');
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gl; ctx.fillRect(cx - 100, cy - 110, 200, 200); ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#efe3c6'; ctx.beginPath(); ctx.roundRect(cx - 5, cy, 10, 26, 2); ctx.fill(); ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(cx + 2, cy, 3, 26);
      ctx.fillStyle = '#efe3c6'; ctx.beginPath(); ctx.ellipse(cx - 3, cy + 6, 2, 5, 0, 0, 7); ctx.fill(); // colatura di cera
      ctx.save(); ctx.translate(cx, cy - 2); ctx.scale(1, fl); const fg = ctx.createRadialGradient(0, -6, 1, 0, -6, 9); fg.addColorStop(0, '#fffbe0'); fg.addColorStop(0.4, '#ffd36b'); fg.addColorStop(1, 'rgba(255,120,40,0)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(0, -16); ctx.quadraticCurveTo(6, -6, 0, 0); ctx.quadraticCurveTo(-6, -6, 0, -16); ctx.fill(); ctx.restore();
    }));
  }
  function fumiDisegna(now) {
    T.forEach((t, i) => { if (!t.length || done(t) || V[i].rot || Math.random() > 0.05) return; const p = pos[i];
      fumi.push({ x: p.x + (Math.random() - 0.5) * W * 0.2, y: p.y + V[i].lift - 6, r: 3, a: 0.28, c: PAL[top(t)], vx: (Math.random() - 0.5) * 0.3, f: Math.random() * 6 }); });
    fumi = fumi.filter((f) => (f.a -= 0.0035) > 0); fumi.forEach((f) => { f.y -= 0.45; f.r += 0.12; f.x += f.vx + Math.sin(now / 400 + f.f) * 0.2; ctx.globalAlpha = f.a; ctx.fillStyle = f.c; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 7); ctx.fill(); }); ctx.globalAlpha = 1;
  }
  requestAnimationFrame(frame);
  const scurisci = (hex, k) => { const n = parseInt(hex.slice(1), 16); return `rgb(${((n >> 16) & 255) * k | 0},${((n >> 8) & 255) * k | 0},${(n & 255) * k | 0})`; };
  const schiarisci = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = (c) => (c + (255 - c) * k) | 0; return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`; };
  function stelle(i, n = 18, col) { const p = pos[i]; for (let k = 0; k < n; k++) scintilleP.push({ x: p.x, y: p.y + 10, vx: (Math.random() - 0.5) * 5, vy: -2 - Math.random() * 4, r: 3 + Math.random() * 4, l: 1, c: col || ['#fff6a8', '#ffd23f', '#ffffff'][k % 3] }); }

  cv.addEventListener('pointerdown', (e) => {
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; ac();
    let best = -1, bd = 1e9; pos.forEach((p, i) => { const dx = Math.abs(x - p.x), dy = y < p.y - 30 ? p.y - 30 - y : y > p.y + H + 20 ? y - p.y - H - 20 : 0; const dd = dx + dy * 2; if (dx < W * 0.5 + 12 && dy < 40 && dd < bd) { bd = dd; best = i; } });
    if (best >= 0) tocca(best);
  });
  function tocca(i) {
    if (won || busy) return;
    if (sel < 0) { if (!T[i].length || done(T[i])) { nudge(i); return; } sel = i; tin(1); navigator.vibrate?.(5); return; }
    if (sel === i) { sel = -1; tin(0.85); return; }
    if (!canPour(T[sel], T[i])) { nudge(i); sel = T[i].length && !done(T[i]) ? i : -1; if (sel >= 0) tin(1); navigator.vibrate?.(20); return; }
    versa(sel, i);
  }
  function nudge(i) { V[i].shake = 1; sNo(); }
  const tween = (ms, fn, ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2)) => new Promise((res) => { const t0 = performance.now(); const st = (now) => { const k = Math.min(1, (now - t0) / ms); fn(ease(k)); if (k < 1) requestAnimationFrame(st); else res(); }; requestAnimationFrame(st); });
  async function versa(a, b) {
    busy = true; const va = V[a], vb = V[b], pa = pos[a], pb = pos[b], dir = pb.x >= pa.x ? 1 : -1;
    hist.push({ T: T.map((t) => t.slice()), Hd: Hd.map((h) => h.slice()) });
    const c = top(T[a]), n = Math.min(runLen(T[a]), CAP - T[b].length), riempDa = T[b].length / CAP;
    const ang = dir * (1.05 + (CAP - T[a].length + n) * 0.1); // più è vuota, più va inclinata
    const tx = pb.x - pa.x - dir * (W * 0.62 + H * 0.0), ty = pb.y - pa.y - H * 0.34;
    const l0 = va.lift; sel = -1;
    await tween(330, (k) => { va.ox = tx * k; va.oy = ty * k - 10 * Math.sin(k * Math.PI) - l0 * (1 - k); va.lift = 0; va.rot = ang * k; va.wob = 0.06 * (1 - k); });
    // trasferimento: lo strato in cima scende in una e sale nell'altra
    const kA = T[a].length - 1, startA = T[a].length; T[b].push(...Array(n).fill(c)); vb.vol.push(...Array(n).fill(0));
    getto = { a, b, col: PAL[c], on: 1 }; const dur = 0.22 + n * 0.16; sVersa(dur, riempDa, (T[b].length) / CAP); navigator.vibrate?.(8);
    await tween(dur * 1000, (k) => { for (let q = 0; q < n; q++) { va.vol[kA - q] = 1 - Math.min(1, Math.max(0, n * k - q)); vb.vol[vb.vol.length - n + q] = Math.min(1, Math.max(0, n * k - q)); } if (Math.random() < 0.3) vb.bolle.push({ x: (Math.random() - 0.5) * W * 0.5, y: H - 8, v: 0.8 + Math.random() * 1.2, r: 1 + Math.random() * 1.8 }); }, (t) => t);
    for (let q = 0; q < n; q++) T[a].pop(); va.vol = T[a].map(() => 1); vb.vol = T[b].map(() => 1); moves++;
    Hd[a] = Hd[a].slice(0, T[a].length); if (T[a].length) Hd[a][T[a].length - 1] = false;
    Hd[b] = Hd[b].slice(0, T[b].length - n).concat(Array(n).fill(false));
    getto.on = 0; getto = null; vb.wob = 0.12;
    await tween(300, (k) => { va.ox = tx * (1 - k); va.oy = ty * (1 - k); va.rot = ang * (1 - k); va.wob = 0.1 * Math.sin(k * Math.PI); });
    va.ox = va.oy = va.rot = 0; va.wob = 0.08; busy = false; draw(); save();
    if (done(T[b]) && T[b].length) { vb.chiusa = 0.001; vb.glow = 1; vb.salto = 1; stelle(b, 22, ALC ? PAL[T[b][0]] : undefined); if (ALC) { stelle(b, 14); for (let q = 0; q < 10; q++) fumi.push({ x: pos[b].x + (Math.random() - 0.5) * W, y: pos[b].y - 10, r: 5 + Math.random() * 6, a: 0.45, c: PAL[T[b][0]], vx: (Math.random() - 0.5) * 1.2, f: q }); setTimeout(sMagia, 120); } setTimeout(sTappo, 120); navigator.vibrate?.([10, 30, 20]); }
    if (T.every(done)) vinto(); else if (!mosseDisponibili()) bloccato(); else controllaVicolo();
  }
  function mosseDisponibili() { for (let i = 0; i < T.length; i++) for (let j = 0; j < T.length; j++) if (i !== j && canPour(T[i], T[j]) && !(done(T[i]))) return true; return false; }
  function undo() { if (!hist.length || !undos || busy || won) return; const h = hist.pop(); T = h.T; Hd = h.Hd; undos--; moves++; sel = -1; rifaiV(); draw(); save(); tin(0.9); guardaVicolo(); }
  function addTube() { if (extra || won) return; extra = true; visite = new Map(); consiglio = null; clearTimeout(attesa); T.push([]); Hd.push([]); V.push({ lift: 0, rot: 0, ox: 0, oy: 0, shake: 0, wob: 0, vol: [], bolle: [], chiusa: 0, glow: 0, salto: 1 }); layout(); draw(); save(); tin(1.2); navigator.vibrate?.(10); }
  // 🌀 girare in tondo: non avviso più appena la partita è persa (era invadente, idea di Kamy).
  // Lascio giocare; se torni nella STESSA situazione per la 3ª volta (cioè hai rifatto il giro 2 volte) te lo faccio notare.
  const chiave = (ts) => ts.map((t) => t.join(',')).sort().join('|');
  // 🤔 vicolo cieco "silenzioso": se da qui non si vince più, il bottone giusto pulsa piano;
  // se poi resti fermo 15 secondi senza muovere (come Andrea, che non vedeva mosse utili) arriva l'avviso.
  function guardaVicolo() {
    clearTimeout(attesa);
    const m0 = moves; setTimeout(() => {
      if (!alive || won || moves !== m0) return;
      const LIM = 40000, r = risolvi(T, LIM); if (r.ok || r.nodi > LIM) return;
      const conExtra = !extra && risolvi([...T, []], LIM).ok;
      // (niente bottone che pulsa: Kamy preferisce solo l'avviso dopo 15 secondi fermo)
      attesa = setTimeout(() => {
        if (!alive || won || moves !== m0 || document.querySelector('.tv-over')) return;
        if (conExtra) avviso('🤔 Sembra che non ci siano mosse utili', 'Le mosse che restano girano solo in tondo: forse è il caso di usare la provetta extra.', [['🧪 Usa la provetta extra', addTube]]);
        else avviso('🤔 Sembra che non ci siano mosse utili', 'Le mosse che restano girano solo in tondo: da qui non si vince più. ' + (undos && hist.length ? 'Torna indietro con "Annulla" oppure ricomincia.' : 'Ricomincia il livello.'), [['🔄 Ricomincia', () => { setup(L, true); save(); }]]);
      }, 15000);
    }, 400);
  }
  function controllaVicolo() {
    guardaVicolo();
    const k = chiave(T), c = (visite.get(k) || 0) + 1; visite.set(k, c);
    if (c < 3) return;
    const m0 = moves; setTimeout(() => {
      if (!alive || won || moves !== m0) return;
      visite = new Map(); // dopo l'avviso si riparte da zero: niente avvisi a raffica
      const LIM = 40000, r = risolvi(T, LIM), perso = !r.ok && r.nodi <= LIM;
      const conExtra = !extra && perso && risolvi([...T, []], LIM).ok;
      if (conExtra) return avviso('🌀 Stai rifacendo sempre le stesse mosse?', 'Forse è il caso di usare la provetta extra: da qui con quelle che hai non se ne esce.', [['🧪 Usa la provetta extra', addTube]]);
      if (perso) return avviso('🌀 Stai rifacendo sempre le stesse mosse?', undos && hist.length ? 'Da qui non si può più vincere: torna indietro con "Annulla" oppure ricomincia il livello.' : 'Da qui non si può più vincere: ricomincia il livello.', [['🔄 Ricomincia', () => { setup(L, true); save(); }]]);
      avviso('🌀 Stai girando in tondo?', 'Stai rifacendo sempre le stesse mosse. Prova un\'altra strada' + (extra ? '' : ', oppure aiutati con la provetta extra') + '.');
    }, 350);
  }
  function bloccato() {
    setTimeout(() => avviso('😵 Nessuna mossa', undos && hist.length ? 'Non puoi più versare niente. Usa "Annulla" o la provetta extra, oppure ricomincia.' : 'Non puoi più versare niente: ricomincia il livello' + (extra ? '.' : ' o usa la provetta extra.')), 300);
  }
  function vinto() {
    won = true; save(); onWin?.(L, moves);
    const usati = 5 - undos, stars = extra ? 1 : usati > 2 ? 2 : 3;
    setTimeout(() => {
      sVittoria(); V.forEach((v, k) => setTimeout(() => { v.salto = 1; v.glow = 0.8; stelle(k, 8, PAL[T[k][0]] || '#fff'); }, k * 70));
      for (let k = 0; k < 24; k++) { const s = el('span', 'bo-fly', (ALC ? ['⚗️', '✨', '🔮', '⭐'] : ['🧪', '✨', '⭐', '🎉'])[k % 4]); s.style.left = innerWidth / 2 + 'px'; s.style.top = innerHeight * 0.45 + 'px'; s.style.zIndex = 100; s.style.setProperty('--dx', (Math.random() - 0.5) * 360 + 'px'); s.style.setProperty('--dy', -60 - Math.random() * 300 + 'px'); s.style.animationDelay = k * 25 + 'ms'; document.body.append(s); setTimeout(() => s.remove(), 1700); }
    }, 500);
    setTimeout(() => {
      const p = el('div', 'tv-over', [el('div', 'tv-card', [el('div', 'tv-stars', '⭐'.repeat(stars) + '☆'.repeat(3 - stars)), el('h2', '', `Livello ${L} completato!`), el('p', '', `${moves} mosse${extra ? ', con la provetta extra' : ''}.`),
        btn('btn block', `▶ Livello ${L + 1}`, () => { p.remove(); setup(L + 1, true); save(); }), btn('btn plain block', 'Esci', close)])]);
      root.append(p);
    }, 1700);
  }
  function avviso(t, txt, extraBtn = []) { const p = el('div', 'tv-over', [el('div', 'tv-card', [el('h2', '', t), el('p', '', txt), ...extraBtn.map(([l, f]) => btn('btn block', l, () => { p.remove(); f(); })), btn('btn block' + (extraBtn.length ? ' ghost' : ''), 'Ok', () => p.remove())])]); p.onclick = (e) => { if (e.target === p) p.remove(); }; root.append(p); }
  function regole() { avviso('🧪 Come si gioca', 'Tocca una provetta e poi un\'altra per versare. Puoi versare solo sopra lo stesso colore o in una provetta vuota, finché c\'è posto. Sistema ogni colore in una provetta tutta sua!'); }
  function close() { save(); alive = false; ro.disconnect(); root.remove(); document.body.style.overflow = ''; onClose?.(); }
  function el(tag, cls, kids) { const e = document.createElement(['b', 'small', 'p', 'h2', 'span'].includes(tag) ? tag : 'div'); if (cls) e.className = cls; if (typeof kids === 'string') e.textContent = kids; else if (kids) e.append(...kids.filter(Boolean)); return e; }
  function btn(cls, txt, fn, dis) { const b = document.createElement('button'); b.className = cls; b.textContent = txt; b.onclick = fn; if (dis) b.disabled = true; return b; }
  setup(L);
  window.__tv = { get T() { return T; }, tocca, get won() { return won; }, get busy() { return busy; } };
}

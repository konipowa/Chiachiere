// 🔩 Svitati! — svita le viti colorate e mettile nella scatola del loro colore.
// Le placche sono una sopra l'altra: una vite si può svitare solo se nessuna placca più in alto la copre.
// Quando una placca resta senza viti, cade. Le viti senza scatola libera vanno nella cassetta (5 posti):
// se la cassetta si riempie e non c'è più niente da fare, hai perso. Ogni livello è risolvibile:
// i colori delle scatole seguono un ordine di smontaggio possibile.
const W = 5, H = 7, BUF = 5;
const COL = [
  ['#ff5a5f', '#c0262c'], ['#3d8bff', '#1c56b8'], ['#ffc531', '#c98d00'], ['#3ccf7a', '#1d8a4a'],
  ['#b06fff', '#7434c4'], ['#ff8fd1', '#d64a9a'], ['#ff8a3d', '#c9560b'], ['#2fd3d3', '#14908f'],
];
const PLACCHE = ['#f7d9a8', '#cfe8ff', '#ffd6e6', '#d9f5d0', '#e8dcff', '#fff1b8', '#ffd9c2', '#d4f4f4'];
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function rng(seed) { let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h += 0x6d2b79f5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ── generatore di livelli ──
export function genera(L) {
  const R = rng('viti-' + L), ri = (a, b) => a + Math.floor(R() * (b - a + 1));
  const nP = Math.min(7 + L, 16), nC = Math.min(3 + Math.floor(L / 3), 6);
  const plates = [], used = new Set();
  for (let tries = 0; plates.length < nP && tries < 400; tries++) {
    const w = ri(1, 3), h = ri(0, 3) || (w > 1 ? 0 : 1);
    let x, y;
    if (plates.length && R() < 0.75) { const p = plates[Math.floor(R() * plates.length)]; x = Math.max(0, Math.min(W - 1 - w, p.x + ri(-1, 1))); y = Math.max(0, Math.min(H - 1 - h, p.y + ri(-1, 1))); }
    else { x = ri(0, W - 1 - w); y = ri(0, H - 1 - h); }
    const corners = [[x, y], [x + w, y], [x, y + h], [x + w, y + h]].filter((c, i, a) => a.findIndex((d) => d[0] === c[0] && d[1] === c[1]) === i);
    const free = corners.filter(([a, b]) => !used.has(a + ',' + b));
    if (free.length < Math.min(2, corners.length)) continue;
    const screws = free.sort(() => R() - 0.5).slice(0, ri(Math.min(2, free.length), free.length));
    screws.forEach(([a, b]) => used.add(a + ',' + b));
    plates.push({ id: plates.length, x, y, w, h, tint: PLACCHE[plates.length % PLACCHE.length], rot: (R() - 0.5) * 0, screws: screws.map(([a, b]) => ({ x: a, y: b })) });
  }
  // il totale delle viti dev'essere multiplo di 3
  let tot = plates.reduce((n, p) => n + p.screws.length, 0);
  for (const p of [...plates].reverse()) { while (tot % 3 && p.screws.length > 1) { const s = p.screws.pop(); used.delete(s.x + ',' + s.y); tot--; } }
  for (const p of plates) { if (!(tot % 3)) break; const c = [[p.x, p.y], [p.x + p.w, p.y], [p.x, p.y + p.h], [p.x + p.w, p.y + p.h]].find(([a, b]) => !used.has(a + ',' + b)); if (c) { p.screws.push({ x: c[0], y: c[1] }); used.add(c.join(',')); tot++; } }
  while (tot % 3) { const p = plates.find((q) => q.screws.length > 1); const s = p.screws.pop(); used.delete(s.x + ',' + s.y); tot--; }
  // colori a caso (a terne) e ordine delle scatole a caso; poi un risolutore prova il livello:
  // lo tengo solo se si risolve con la cassetta e se la cassetta serve davvero (più livelli = più posti usati)
  const target = Math.min(4, 2 + Math.floor(L / 3));
  let best = null;
  for (let k = 0; k < 300; k++) {
    const R2 = rng(`viti-${L}-${k}`), triple = [];
    for (let i = 0; i < tot / 3; i++) triple.push(i < nC ? i : Math.floor(R2() * nC));
    const cols = triple.flatMap((c) => [c, c, c]).sort(() => R2() - 0.5);
    const all = plates.flatMap((p) => p.screws); all.forEach((sc, i) => (sc.c = cols[i]));
    const boxes = triple.slice().sort(() => R2() - 0.5);
    const r = risolvi(plates, boxes);
    const score = !r.ok || r.max > 4 ? -1 : r.max >= target ? 100 - (r.max - target) : r.max;
    if (score >= 0 && (!best || score > best.score)) best = { score, max: r.max, cols: all.map((sc) => sc.c), boxes };
    if (score === 100) break;
  }
  if (!best) { // ripiego sicuro: ordine di smontaggio diretto
    const alive = new Set(plates.map((p) => p.id)), left = new Map(plates.map((p) => [p.id, [...p.screws]])), order = [];
    while (order.length < tot) { const fs = []; for (const p of plates) if (alive.has(p.id)) for (const x of left.get(p.id)) if (!coperta(plates, alive, p.id, x)) fs.push([p.id, x]); const [pid, x] = fs[0]; order.push(x); const l = left.get(pid); l.splice(l.indexOf(x), 1); if (!l.length) alive.delete(pid); }
    const boxes = []; for (let i = 0; i < order.length; i += 3) { const c = (i / 3) % nC; boxes.push(c); order.slice(i, i + 3).forEach((x) => (x.c = c)); }
    return { plates, boxes };
  }
  plates.flatMap((p) => p.screws).forEach((sc, i) => (sc.c = best.cols[i]));
  const boxes = best.boxes;
  return { plates, boxes };
}
// risolutore "furbo": prende le viti che vanno in scatola, altrimenti mette in cassetta quella che servirà prima
export function risolvi(plates, boxesQ, cap = BUF) {
  const alive = new Set(plates.map((p) => p.id)), via = new Set(); let vis = [{ c: boxesQ[0], n: 0 }, boxesQ[1] != null ? { c: boxesQ[1], n: 0 } : null], qi = 2, buf = [], max = 0;
  const rest = (p) => p.screws.filter((x) => !via.has(x)).length;
  for (let guard = 0; guard < 400; guard++) {
    const free = []; for (const p of plates) if (alive.has(p.id)) for (const x of p.screws) if (!via.has(x) && !coperta(plates, alive, p.id, x)) free.push([p, x]);
    if (!free.length) break;
    let pick = free.find(([, x]) => vis.some((b) => b && b.c === x.c && b.n < 3));
    let inBox = !!pick;
    if (!pick) {
      if (buf.length >= cap) return { ok: false, max };
      const when = (c) => { const i = boxesQ.indexOf(c, qi); return i < 0 ? 999 : i; };
      pick = free.slice().sort((a, b) => when(a[1].c) - when(b[1].c) || rest(a[0]) - rest(b[0]))[0];
    }
    const [p, x] = pick; via.add(x);
    if (inBox) vis.find((b) => b && b.c === x.c && b.n < 3).n++; else buf.push(x.c);
    if (!rest(p)) alive.delete(p.id);
    max = Math.max(max, buf.length);
    for (let i = 0; i < 2; i++) while (vis[i] && vis[i].n >= 3) { vis[i] = qi < boxesQ.length ? { c: boxesQ[qi++], n: 0 } : null; if (vis[i]) { let k; while (vis[i].n < 3 && (k = buf.indexOf(vis[i].c)) >= 0) { buf.splice(k, 1); vis[i].n++; } } }
  }
  return { ok: plates.every((p) => !rest(p)) && !buf.length, max };
}
function coperta(plates, alive, pid, s) {
  for (const q of plates) if (q.id > pid && alive.has(q.id) && s.x >= q.x - 0.42 && s.x <= q.x + q.w + 0.42 && s.y >= q.y - 0.42 && s.y <= q.y + q.h + 0.42) return true;
  return false;
}

// 🛵 skin «Officina del nonno»: colori delle lamiere della Vespa e suoni d'officina
const VESPA = ['#9fd8c8', '#e8d9b0', '#c8443a', '#7fb0d8', '#6f8f5a', '#d9a441', '#9aa0a6', '#e8834a'];
let AC = null;
const ac = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch { return null; } };
function tono(f, dur, vol, tipo = 'sine', dt = 0, f2 = null) { const a = ac(); if (!a) return; const t = a.currentTime + dt, o = a.createOscillator(), g = a.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02); }
const OFF_SUONI = {
  svita() { for (let k = 0; k < 4; k++) tono(900 + k * 140, 0.05, 0.025, 'square', k * 0.045, 1200 + k * 160); }, // il cacciavite che cigola
  latta() { [2400, 3150, 1880].forEach((f, k) => tono(f, 0.35 - k * 0.08, 0.04, 'triangle', 0.02 * k)); },     // vite che cade nel barattolo
  clang() { [180, 260, 410, 655].forEach((f, k) => tono(f, 0.7, 0.05 - k * 0.008, 'triangle', 0, f * 0.97)); },  // lamiera che cade
  vespa() { const a = ac(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), l = a.createOscillator(), lg = a.createGain(), g = a.createGain(), f = a.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(55, t); o.frequency.linearRampToValueAtTime(140, t + 0.8); o.frequency.linearRampToValueAtTime(90, t + 1.3); o.frequency.linearRampToValueAtTime(170, t + 2);
    l.frequency.value = 28; lg.gain.value = 12; l.connect(lg).connect(o.frequency); f.type = 'lowpass'; f.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + 0.1); g.gain.setValueAtTime(0.06, t + 1.8); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
    o.connect(f).connect(g).connect(a.destination); o.start(t); l.start(t); o.stop(t + 2.5); l.stop(t + 2.5); },
};

export function startViti({ level, onWin, onClose, skin = null }) {
  const OFF = skin === 'officina'; // 🔧 skin «Officina del nonno»
  let L = level, G, alive, boxes, qi, buf, extra, secs, timer, won, lost, busy = 0;
  const root = document.createElement('div'); root.className = 'vt-root' + (OFF ? ' vt-off' : '');
  document.body.append(root); document.body.style.overflow = 'hidden';

  function setup(lvl) {
    L = lvl; G = genera(L); alive = new Set(G.plates.map((p) => p.id)); G.plates.forEach((p) => p.screws.forEach((s) => (s.via = false)));
    boxes = [nuova(0), nuova(1)]; qi = 2; buf = []; extra = false; secs = 0; won = lost = false;
    draw(); clearInterval(timer); timer = setInterval(() => { if (!won && !lost && !document.hidden) { secs++; const t = root.querySelector('.vt-time'); if (t) t.textContent = '⏱ ' + fmt(secs); } }, 1000);
  }
  const nuova = (i) => (i < G.boxes.length ? { c: G.boxes[i], n: 0 } : null);
  const restanti = () => G.boxes.length - qi + boxes.filter(Boolean).length;

  // ── disegno ──
  function draw() {
    root.replaceChildren(
      el('div', 'vt-hud', [btn('vt-b', '✕', close), el('div', 'vt-title', [el('b', '', OFF ? '🔧 Officina del nonno' : 'Svitati!'), el('small', '', `Livello ${L}`)]), el('div', 'vt-time', '⏱ ' + fmt(secs))]),
      el('div', 'vt-boxes', [...boxes.map((b, i) => boxEl(b, i)), el('div', 'vt-coda', [el('b', '', String(Math.max(0, G.boxes.length - qi))), el('small', '', 'in arrivo')])]),
      bufEl(), OFF ? el('div', 'vt-palco', [el('div', 'vt-lampada', [el('i', 'vt-filo'), el('i', 'vt-paralume'), el('i', 'vt-luce')]), boardEl()]) : boardEl(),
      el('div', 'vt-tools', [btn('vt-tool', extra ? '✅ Posto extra usato' : '➕ Posto extra', addExtra, extra), btn('vt-tool', '🔄 Ricomincia', () => setup(L))]),
    );
  }
  function boxEl(b, i) {
    const d = el('div', 'vt-box' + (b ? '' : ' vuota')); d.dataset.box = i;
    if (!b) return d;
    d.style.setProperty('--c', COL[b.c][0]); d.style.setProperty('--d', COL[b.c][1]);
    for (let k = 0; k < 3; k++) d.append(el('span', 'vt-slot' + (k < b.n ? ' pieno' : '')));
    return d;
  }
  function bufEl() {
    const d = el('div', 'vt-buf'); const n = BUF + (extra ? 1 : 0);
    for (let k = 0; k < n; k++) { const s = el('span', 'vt-bslot' + (k >= BUF ? ' extra' : '')); s.dataset.b = k; if (buf[k] != null) s.append(vite(buf[k])); d.append(s); }
    if (buf.length >= n - 1 && !won) d.classList.add('quasi');
    return d;
  }
  function vite(c) { const v = el('span', 'vt-vite'); v.style.setProperty('--c', COL[c][0]); v.style.setProperty('--d', COL[c][1]); return v; }
  function boardEl() {
    const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
    const xs = G.plates.flatMap((p) => [p.x, p.x + p.w]), ys = G.plates.flatMap((p) => [p.y, p.y + p.h]);
    const x0 = Math.min(...xs) - 0.95, y0 = Math.min(...ys) - 0.95, vw = Math.max(...xs) - Math.min(...xs) + 1.9, vh = Math.max(...ys) - Math.min(...ys) + 1.9;
    svg.setAttribute('viewBox', `${x0} ${y0} ${vw} ${vh}`); svg.classList.add('vt-board'); svg.style.setProperty('--ar', vw / vh);
    svg.__box = [x0, y0, vw, vh];
    const mk = (t, a, p = svg) => { const e = document.createElementNS(ns, t); for (const k in a) e.setAttribute(k, a[k]); p.append(e); return e; };
    const defs = mk('defs', {});
    defs.innerHTML = `<radialGradient id="vtg" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <pattern id="vtm" width=".12" height=".12" patternUnits="userSpaceOnUse" patternTransform="rotate(-8)"><rect width=".12" height=".12" fill="#fff" fill-opacity=".05"/><rect width=".12" height=".025" fill="#fff" fill-opacity=".14"/><rect y=".06" width=".12" height=".015" fill="#000" fill-opacity=".06"/></pattern>
      <linearGradient id="vtp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".06"/></linearGradient>`;
    // forellini di fondo del pannello
    for (let x = Math.ceil(x0); x < x0 + vw; x++) for (let y = Math.ceil(y0); y < y0 + vh; y++) mk('circle', { cx: x, cy: y, r: 0.07, class: 'vt-pin' });
    for (const p of G.plates) {
      if (!alive.has(p.id)) continue;
      const g0 = mk('g', { class: 'vt-plate', 'data-p': p.id }), g = mk('g', { class: 'vt-pend' }, g0); // g0 cade, g pendola
      if (p.ang) g.setAttribute('transform', `rotate(${p.ang} ${p.piv.x} ${p.piv.y})`);
      const pad = 0.42, x = p.x - pad, y = p.y - pad, w = p.w + pad * 2, h = p.h + pad * 2;
      mk('rect', { x: x + 0.04, y: y + 0.1, width: w, height: h, rx: 0.42, class: 'vt-ombra' }, g);
      mk('rect', { x, y, width: w, height: h, rx: 0.42, fill: OFF ? VESPA[p.id % VESPA.length] : p.tint, class: 'vt-pl' }, g);
      if (OFF) { mk('rect', { x, y, width: w, height: h, rx: 0.42, fill: 'url(#vtm)', class: 'vt-pl-luce' }, g); // lamiera spazzolata, graffi e rivetti
        for (let k = 0; k < 3; k++) mk('path', { d: `M${x + 0.3 + ((p.id * 7 + k * 13) % 10) / 10 * (w - 0.6)} ${y + 0.25 + k * 0.3} l${0.25 + k * 0.1} ${0.12 - k * 0.05}`, class: 'vt-graffio' }, g);
        [[x + 0.18, y + 0.18], [x + w - 0.18, y + h - 0.18]].forEach(([cx, cy]) => mk('circle', { cx, cy, r: 0.05, class: 'vt-rivetto' }, g)); }
      for (const s of p.screws) {
        mk('circle', { cx: s.x, cy: s.y, r: 0.24, class: 'vt-foro' }, g);
        if (s.via) continue;
        const v = mk('g', { class: 'vt-v', transform: `translate(${s.x} ${s.y})` }, g); v.__s = s; v.__p = p; v.__a = (s.x * 37 + s.y * 53) % 90;
        mk('circle', { r: 0.3, fill: COL[s.c][1] }, v);
        mk('circle', { r: 0.26, cy: -0.02, fill: COL[s.c][0] }, v);
        mk('circle', { r: 0.26, cy: -0.02, fill: 'url(#vtg)' }, v);
        const cr = mk('g', { class: 'vt-croce', transform: `rotate(${v.__a})` }, v);
        mk('rect', { x: -0.15, y: -0.035, width: 0.3, height: 0.07, rx: 0.03, fill: COL[s.c][1] }, cr);
        mk('rect', { x: -0.035, y: -0.15, width: 0.07, height: 0.3, rx: 0.03, fill: COL[s.c][1] }, cr);
      }
    }
    svg.addEventListener('click', (e) => { const v = e.target.closest('.vt-v'); if (v) tocca(v); });
    return svg;
  }

  // ── mosse ──
  function tocca(v) {
    if (won || lost) return;
    const s = v.__s, p = v.__p;
    if (s.via) return; // doppio tocco sulla stessa vite mentre vola: la contavo due volte
    if (coperta(G.plates, alive, p.id, s)) { anima(v, 380, (k) => [Math.sin(k * Math.PI * 4) * 0.07 * (1 - k), 1, Math.sin(k * Math.PI * 4) * 12 * (1 - k)]); navigator.vibrate?.(25); bloccanti(p, s); return; }
    const bi = boxes.findIndex((b) => b && b.c === s.c && b.n < 3);
    const dest = bi >= 0 ? { box: bi } : buf.length < BUF + (extra ? 1 : 0) ? { buf: buf.length } : null;
    if (!dest) { cassettaPiena(); return; }
    s.via = true; v.style.pointerEvents = 'none'; navigator.vibrate?.(8); if (OFF) OFF_SUONI.svita();
    if (dest.box != null) boxes[bi].n++; else buf.push(s.c);
    const rimaste = p.screws.filter((x) => !x.via);
    if (OFF && rimaste.length === 1) pendola(p, rimaste[0]); else if (OFF && rimaste.length > 1) traballa(p);
    volo(v, s.c, dest, () => {
      if (OFF) OFF_SUONI.latta();
      if (!p.screws.some((x) => !x.via)) cade(p); else ridisegna();
      dopo();
    });
  }
  function anima(v, ms, f, done) { const t0 = performance.now(), s = v.__s, cr = v.querySelector('.vt-croce');
    const step = (t) => { const k = Math.min(1, (t - t0) / ms), [dx, sc, rot] = f(k); v.setAttribute('transform', `translate(${s.x + dx} ${s.y}) scale(${sc})`); cr?.setAttribute('transform', `rotate(${v.__a + rot})`); if (k < 1) requestAnimationFrame(step); else done?.(); };
    requestAnimationFrame(step); }
  function bloccanti(p, s) { // fa lampeggiare le placche che coprono la vite
    for (const q of G.plates) if (q.id > p.id && alive.has(q.id) && s.x >= q.x - 0.42 && s.x <= q.x + q.w + 0.42 && s.y >= q.y - 0.42 && s.y <= q.y + q.h + 0.42) {
      const g = root.querySelector(`.vt-plate[data-p="${q.id}"]`); g?.classList.remove('lampo'); void g?.getBBox(); g?.classList.add('lampo');
    }
  }
  function volo(v, c, dest, done) {
    const r = v.getBoundingClientRect(), target = dest.box != null ? root.querySelectorAll(`.vt-box[data-box="${dest.box}"] .vt-slot`)[boxes[dest.box].n - 1] : root.querySelector(`.vt-bslot[data-b="${dest.buf}"]`);
    const t = target?.getBoundingClientRect() || r;
    busy++; anima(v, 220, (k) => [0, 1 + 0.25 * k, -300 * k]);
    const f = vite(c); f.classList.add('vt-fly'); const sz = r.width; Object.assign(f.style, { left: r.left + 'px', top: r.top + 'px', width: sz + 'px', height: sz + 'px' });
    setTimeout(() => {
      v.style.visibility = 'hidden'; document.body.append(f);
      f.animate([{ transform: 'translate(0,0) rotate(0) scale(1)' }, { transform: `translate(${(t.left + t.width / 2 - r.left - sz / 2) / 2}px, ${Math.min(0, t.top - r.top) / 2 - 60}px) rotate(-360deg) scale(1.2)`, offset: 0.5 }, { transform: `translate(${t.left + t.width / 2 - r.left - sz / 2}px, ${t.top + t.height / 2 - r.top - sz / 2}px) rotate(-720deg) scale(${t.width / sz * 0.9})` }], { duration: 420, easing: 'cubic-bezier(.4,0,.2,1)' }).onfinish = () => { f.remove(); busy--; done(); };
    }, 220);
  }
  // 🕰️ la lamiera resta appesa a una vite sola: ruota intorno a lei e pendola finché si ferma un po' storta
  function pendola(p, piv) {
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2, phi = Math.atan2(cy - piv.y, cx - piv.x), dist = Math.hypot(cx - piv.x, cy - piv.y);
    let giu = (Math.PI / 2 - phi) * 180 / Math.PI; while (giu > 180) giu -= 360; while (giu < -180) giu += 360;
    const fine = dist < 0.05 ? 0 : Math.max(-24, Math.min(24, giu * 0.32)), a0 = p.ang || 0; p.piv = piv; p.swing = (p.swing || 0) + 1; const mio = p.swing, t0 = performance.now();
    const step = (t) => { if (p.swing !== mio || !alive.has(p.id)) return; const k = (t - t0) / 1000;
      p.ang = fine - (fine - a0) * Math.exp(-k / 1.1) * Math.cos(k * 6.5);
      root.querySelector(`.vt-plate[data-p="${p.id}"] .vt-pend`)?.setAttribute('transform', `rotate(${p.ang} ${piv.x} ${piv.y})`);
      if (k < 4) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }
  function traballa(p) { // tolta una vite ma ne restano altre: un piccolo scossone
    const g = root.querySelector(`.vt-plate[data-p="${p.id}"] .vt-pend`); if (!g || p.ang) return; const t0 = performance.now(), cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    const step = (t) => { const k = (t - t0) / 1000; g.setAttribute('transform', `rotate(${Math.sin(k * 30) * 2.2 * Math.exp(-k * 7)} ${cx} ${cy})`); if (k < 0.6) requestAnimationFrame(step); else g.removeAttribute('transform'); }; requestAnimationFrame(step);
  }
  function cade(p) {
    if (OFF) setTimeout(() => OFF_SUONI.clang(), 350);
    alive.delete(p.id); const g = root.querySelector(`.vt-plate[data-p="${p.id}"]`);
    navigator.vibrate?.([10, 20, 10]);
    if (g) { g.classList.add('cade'); g.style.setProperty('--r', (p.id % 2 ? 1 : -1) * (14 + (p.id * 7) % 20) + 'deg'); setTimeout(() => g.remove(), 900); }
  }
  function ridisegna() { // aggiorna scatole e cassetta senza toccare la tavola (che sta animando)
    root.querySelectorAll('.vt-box').forEach((d, i) => d.replaceWith(boxEl(boxes[i], i)));
    root.querySelector('.vt-buf')?.replaceWith(bufEl());
    const c = root.querySelector('.vt-coda b'); if (c) c.textContent = Math.max(0, G.boxes.length - qi);
  }
  function dopo() {
    ridisegna();
    // scatole piene: volano via e ne arriva una nuova, che si prende dalla cassetta le viti del suo colore
    boxes.forEach((b, i) => {
      if (!b || b.n < 3 || b.chiude) return; b.chiude = true;
      const d = root.querySelector(`.vt-box[data-box="${i}"]`); d?.classList.add('chiusa'); navigator.vibrate?.([15, 30, 25]);
      busy++;
      setTimeout(() => {
        busy--; boxes[i] = nuova(qi++); ridisegna();
        const nb = root.querySelector(`.vt-box[data-box="${i}"]`); nb?.classList.add('arriva');
        if (boxes[i]) setTimeout(() => dallaCassetta(i), 280);
        else fine();
      }, 520);
    });
    fine();
  }
  function dallaCassetta(i) {
    const b = boxes[i]; if (!b) return;
    const k = buf.findIndex((c) => c === b.c); if (k < 0 || b.n >= 3) { fine(); return; }
    const sl = root.querySelector(`.vt-bslot[data-b="${k}"] .vt-vite`);
    buf.splice(k, 1); b.n++;
    if (sl) { const r = sl.getBoundingClientRect(), t = root.querySelectorAll(`.vt-box[data-box="${i}"] .vt-slot`)[b.n - 1]?.getBoundingClientRect() || r; const f = sl.cloneNode(); f.classList.add('vt-fly'); Object.assign(f.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' }); document.body.append(f); sl.style.visibility = 'hidden'; busy++;
      f.animate([{ transform: 'none' }, { transform: `translate(${t.left - r.left}px, ${t.top - r.top}px) rotate(-360deg)` }], { duration: 320, easing: 'ease-in-out' }).onfinish = () => { f.remove(); busy--; ridisegna(); if (b.n >= 3) dopo(); else dallaCassetta(i); }; }
    else { ridisegna(); if (b.n >= 3) dopo(); else dallaCassetta(i); }
  }
  function libere() { const out = []; for (const p of G.plates) if (alive.has(p.id)) for (const s of p.screws) if (!s.via && !coperta(G.plates, alive, p.id, s)) out.push(s); return out; }
  function fine() {
    if (won || lost || busy) return;
    if (!G.plates.some((p) => p.screws.some((s) => !s.via)) && !buf.length) return vinto();
    // stallo: cassetta piena e nessuna vite libera entra in una scatola
    const cap = BUF + (extra ? 1 : 0);
    if (buf.length >= cap && !libere().some((s) => boxes.some((b) => b && b.c === s.c && b.n < 3))) cassettaPiena(true);
  }
  function cassettaPiena(stallo) {
    const d = root.querySelector('.vt-buf'); d?.classList.remove('scossa'); void d?.offsetWidth; d?.classList.add('scossa'); navigator.vibrate?.([40, 40, 60]);
    if (!stallo) return;
    lost = true; clearInterval(timer);
    setTimeout(() => {
      const p = el('div', 'vt-over', [el('div', 'vt-card', [el('div', 'vt-big', '🧰'), el('h2', '', 'Cassetta piena!'), el('p', '', 'Non c\'è più posto per le viti. Guarda bene l\'ordine delle scatole e riprova.'),
        !extra ? btn('btn block', '➕ Usa un posto extra', () => { p.remove(); lost = false; addExtra(); timer = setInterval(() => { if (!won && !lost && !document.hidden) { secs++; const t = root.querySelector('.vt-time'); if (t) t.textContent = '⏱ ' + fmt(secs); } }, 1000); }) : null,
        btn(extra ? 'btn block' : 'btn plain block', '🔄 Riprova il livello', () => { p.remove(); setup(L); }), btn('btn plain block', 'Esci', close)])]);
      root.append(p);
    }, 500);
  }
  function addExtra() { if (extra) return; extra = true; draw(); navigator.vibrate?.(10); }
  function vinto() {
    won = true; clearInterval(timer); navigator.vibrate?.([20, 50, 20, 50, 60]); if (OFF) { OFF_SUONI.vespa(); const ve = el('div', 'vt-vespa', '🛵'); root.append(ve); setTimeout(() => ve.remove(), 2600); }
    for (let k = 0; k < 26; k++) { const s = el('span', 'bo-fly', (OFF ? ['🔩', '🛵', '⚙️', '🪛', '✨'] : ['🔩', '✨', '⭐', '🎉', '🪛'])[k % 5]); s.style.left = innerWidth / 2 + 'px'; s.style.top = innerHeight * 0.5 + 'px'; s.style.zIndex = 100; s.style.setProperty('--dx', (Math.random() - 0.5) * 360 + 'px'); s.style.setProperty('--dy', -60 - Math.random() * 300 + 'px'); s.style.animationDelay = k * 25 + 'ms'; document.body.append(s); setTimeout(() => s.remove(), 1700); }
    const stars = extra ? 1 : secs <= 40 + L * 8 ? 3 : 2;
    onWin?.(L, secs);
    setTimeout(() => {
      const p = el('div', 'vt-over', [el('div', 'vt-card', [el('div', 'vt-stars', '⭐'.repeat(stars) + '☆'.repeat(3 - stars)), el('h2', '', OFF ? `Vespa ${L} smontata!` : `Livello ${L} smontato!`),
        el('div', 'vt-big', OFF ? '🛵' : '🪛'), el('p', '', `Tutte le viti al loro posto in ${fmt(secs)}${extra ? ' (con il posto extra)' : ''}.`),
        btn('btn block', `▶ Livello ${L + 1}`, () => { p.remove(); setup(L + 1); }), btn('btn plain block', 'Esci', close)])]);
      root.append(p);
    }, 900);
  }
  function close() { clearInterval(timer); root.remove(); document.body.style.overflow = ''; onClose?.(); }
  function el(tag, cls, kids) { const e = document.createElement(['b', 'small', 'p', 'h2', 'span'].includes(tag) ? tag : 'div'); if (cls) e.className = cls; if (typeof kids === 'string') e.textContent = kids; else if (kids) e.append(...kids.filter(Boolean)); return e; }
  function btn(cls, txt, fn, dis) { const b = document.createElement('button'); b.className = cls; b.textContent = txt; b.onclick = fn; if (dis) b.disabled = true; return b; }
  setup(L);
  window.__vt = { get G() { return G; }, get boxes() { return boxes; }, get buf() { return buf; }, get alive() { return alive; }, libere, get won() { return won; }, get busy() { return busy; } };
}

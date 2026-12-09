// 🎨 Pezzi grafici condivisi dai giochi da tavolo: pedine lucide, soldatini, dischi, dame, dadi veri.
const hex2 = (c) => { c = c.replace('#', ''); if (c.length === 3) c = [...c].map((x) => x + x).join(''); return [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16)); };
export const shade = (c, f) => { const [r, g, b] = hex2(c); const m = (v) => Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f); return `rgb(${m(r)},${m(g)},${m(b)})`; };
const gid = (p, c) => p + c.replace(/[^a-z0-9]/gi, '');
const grad = (id, c) => `<radialGradient id="${id}" cx="35%" cy="28%" r="75%"><stop offset="0" stop-color="${shade(c, 0.65)}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${shade(c, -0.45)}"/></radialGradient>`;

// pedina classica (testa tonda, base larga) — stringa SVG
export function pawnSVG(c, cls = '') {
  const id = gid('pp', c);
  return `<svg class="pz-pawn ${cls}" viewBox="0 0 40 54"><defs>${grad(id, c)}</defs><ellipse cx="20" cy="49" rx="15" ry="4.5" fill="rgba(0,0,0,.28)"/>
  <path d="M7 47c0-6 4-9 8-10l2-8c-5-2-8-6-8-11a11 11 0 0 1 22 0c0 5-3 9-8 11l2 8c4 1 8 4 8 10z" fill="url(#${id})" stroke="${shade(c, -0.55)}" stroke-width="1.2"/>
  <ellipse cx="15.5" cy="13" rx="3.2" ry="4.5" fill="rgba(255,255,255,.55)"/></svg>`;
}
export const pawnEl = (c, cls = '') => { const t = document.createElement('template'); t.innerHTML = pawnSVG(c, cls).trim(); return t.content.firstChild; };

// soldatino per la mappa di Conquista (simbolo da mettere dentro un SVG già esistente)
export function soldierDefs(colors) {
  return colors.map((c, i) => `<radialGradient id="sg${i}" cx="35%" cy="25%" r="80%"><stop offset="0" stop-color="${shade(c, 0.5)}"/><stop offset="1" stop-color="${shade(c, -0.35)}"/></radialGradient>`).join('') +
    `<symbol id="cq-sold" viewBox="0 0 12 18"><ellipse cx="6" cy="17" rx="4.6" ry="1.1" fill="rgba(0,0,0,.35)"/><path d="M2.4 16.6 3 9.5q0-2 3-2t3 2l.6 7.1z" style="fill:var(--sc)" stroke="rgba(0,0,0,.6)" stroke-width=".6"/>
    <circle cx="6" cy="5.4" r="2.4" fill="#f2cfa5" stroke="rgba(0,0,0,.35)" stroke-width=".4"/><path d="M3.2 5q0-3.4 2.8-3.4T8.8 5z" style="fill:var(--sh)" stroke="rgba(0,0,0,.4)" stroke-width=".4"/>
    <path d="M9.6 3.2v9.6" stroke="#5b3a22" stroke-width=".9" stroke-linecap="round"/><path d="M9.6 2.6v1.4" stroke="#999" stroke-width=".7"/></symbol>`;
}
// fino a 3 soldatini + bandierina con il numero
export function troopsSVG(cx, cy, n, c, i) {
  const k = Math.min(3, n), w = 9, pos = k === 1 ? [0] : k === 2 ? [-5, 5] : [-8, 0, 8];
  let s = `<g class="cq-troops" style="--sc:url(#sg${i});--sh:${shade(c, -0.35)}">`;
  pos.forEach((dx, j) => { s += `<use href="#cq-sold" x="${(cx + dx - w / 2).toFixed(1)}" y="${(cy - 9 + (j === 1 && k === 3 ? -2 : 0)).toFixed(1)}" width="${w}" height="${w * 1.5}" fill="${c}"/>`; });
  s += `<g transform="translate(${(cx + 9).toFixed(1)} ${(cy + 3).toFixed(1)})"><circle r="6" fill="#fff" stroke="${c}" stroke-width="1.6"/><text y="2.6" text-anchor="middle" class="cq-n">${n}</text></g></g>`;
  return s;
}

// disco lucido (Quattro in fila)
export function discSVG(c) {
  const id = gid('dg', c);
  return `<svg class="pz-disc" viewBox="0 0 40 40"><defs>${grad(id, c)}</defs><circle cx="20" cy="21.5" r="17" fill="${shade(c, -0.5)}"/><circle cx="20" cy="19.5" r="17" fill="url(#${id})"/>
  <circle cx="20" cy="19.5" r="11.5" fill="none" stroke="${shade(c, -0.3)}" stroke-width="1.6" opacity=".7"/><ellipse cx="14" cy="12.5" rx="5" ry="3" fill="rgba(255,255,255,.45)"/></svg>`;
}
// pedina della dama, con corona se è una dama
export function checkerSVG(c, king) {
  const id = gid('ck', c), d = shade(c, -0.55);
  return `<svg class="pz-checker" viewBox="0 0 40 40"><defs>${grad(id, c)}</defs><ellipse cx="20" cy="25" rx="17" ry="12" fill="rgba(0,0,0,.35)"/><ellipse cx="20" cy="22" rx="17" ry="12" fill="${d}"/>
  <ellipse cx="20" cy="18" rx="17" ry="12" fill="url(#${id})" stroke="${d}" stroke-width="1"/><ellipse cx="20" cy="18" rx="11" ry="7.5" fill="none" stroke="${shade(c, -0.25)}" stroke-width="1.5"/>
  ${king ? `<path d="M11 21l-1-9 5 4 5-6 5 6 5-4-1 9z" fill="#ffd23f" stroke="#a87b00" stroke-width="1"/>` : ''}</svg>`;
}
export const svgEl = (s) => { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content.firstChild; };

// 🎲 dado 3D: un cubo vero con 6 facce; roll=true lo fa rotolare e fermare sulla faccia giusta
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const FACE = { 1: 'front', 6: 'back', 3: 'right', 4: 'left', 5: 'top', 2: 'bottom' };
const ROT = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 5: [-90, 0], 2: [90, 0] };
export function dieEl(v, { color = '#ffffff', pip = '#222', roll = false, size = 40 } = {}) {
  const d = document.createElement('span'); d.className = 'pz-die3'; d.style.cssText = `--dc:${color};--dp:${pip};--ds:${size}px`;
  const cube = document.createElement('span'); cube.className = 'pz-cube';
  for (const [val, side] of Object.entries(FACE)) {
    const f = document.createElement('span'); f.className = 'pz-face ' + side;
    for (let i = 0; i < 9; i++) { const p = document.createElement('i'); if (PIPS[val].includes(i)) p.className = 'on'; f.append(p); }
    cube.append(f);
  }
  const shadow = document.createElement('span'); shadow.className = 'pz-dshadow';
  d.append(shadow, cube);
  const [rx, ry] = ROT[v] || [0, 0], tilt = `rotateX(${rx - 18}deg) rotateY(${ry + 22}deg)`;
  if (roll) {
    const sx = 360 * (2 + Math.floor(Math.random() * 2)) * (Math.random() < 0.5 ? 1 : -1), sy = 360 * (2 + Math.floor(Math.random() * 2));
    cube.style.transform = `rotateX(${rx - 18 + sx}deg) rotateY(${ry + 22 + sy}deg)`; d.classList.add('rolling');
    requestAnimationFrame(() => requestAnimationFrame(() => { cube.style.transition = 'transform .95s cubic-bezier(.15,.75,.3,1.08)'; cube.style.transform = tilt; setTimeout(() => d.classList.remove('rolling'), 950); }));
  } else cube.style.transform = tilt;
  return d;
}

// ---- Lancio dei dadi in sovraimpressione: si vede solo quando qualcuno tira ----
// valori: [3] o [2,5]. Per più squadre (es. attacco/difesa): gruppi: [{ valori, colore, pip, etichetta }], testo: 'cosa è successo'
export function lancioDadi(valori, { colori = [], chi = '', gruppi = null, testo = null } = {}) {
  document.querySelector('.dado-lancio')?.remove();
  const ov = document.createElement('div'); ov.className = 'dado-lancio';
  const righe = gruppi || [{ valori, colori }];
  const quanti = Math.max(...righe.map((g) => g.valori.length)), size = gruppi ? (quanti > 2 ? 60 : 72) : 92;
  for (const g of righe) {
    const fila = document.createElement('div'); fila.className = 'dl-dadi';
    if (g.etichetta) { const e = document.createElement('b'); e.className = 'dl-et'; e.textContent = g.etichetta; fila.append(e); }
    g.valori.forEach((v, i) => fila.append(dieEl(v, { roll: true, size, color: g.colore || g.colori?.[i] || '#ffffff', pip: g.pip || '#222' })));
    ov.append(fila);
  }
  const tot = valori ? valori.reduce((a, b) => a + b, 0) : 0;
  const num = document.createElement('div'); num.className = 'dl-num' + (testo ? ' testo' : '');
  num.textContent = testo ?? (valori.length > 1 ? `${valori.join(' + ')} = ${tot}` : String(tot));
  const sub = document.createElement('div'); sub.className = 'dl-chi'; sub.textContent = chi;
  ov.append(num, sub); document.body.append(ov);
  setTimeout(() => ov.classList.add('mostra'), 900);
  setTimeout(() => ov.classList.add('via'), 2300);
  setTimeout(() => ov.remove(), 2750);
}
// mostra il lancio una sola volta per ogni tiro (st.tiro cresce solo quando si tirano i dadi)
export function forseLancio(ui, tiro, valori, opz) {
  const visto = 'ultimoTiro' in ui, prima = ui.ultimoTiro; ui.ultimoTiro = tiro ?? null;
  if (visto && tiro != null && valori && prima !== tiro) lancioDadi([].concat(valori), opz);
}

// ---- Tira scuotendo il telefono ----
let scuotiBtn = null, scuotiFn = null, scuotiUltimo = 0, scuotiAttivo = false;
function suMoto(e) {
  const a = e.acceleration?.x != null ? e.acceleration : null, g = e.accelerationIncludingGravity;
  const m = a ? Math.hypot(a.x || 0, a.y || 0, a.z || 0) : g ? Math.abs(Math.hypot(g.x || 0, g.y || 0, g.z || 0) - 9.8) : 0;
  if (m < 16) return;
  const ora = Date.now(); if (ora - scuotiUltimo < 2000) return;
  if (!scuotiBtn?.isConnected || scuotiBtn.disabled || !scuotiFn) return;
  scuotiUltimo = ora; const f = scuotiFn; scuotiFn = null; navigator.vibrate?.([20, 40, 20]); f();
}
function attivaMoto() {
  if (scuotiAttivo || typeof DeviceMotionEvent === 'undefined') return;
  scuotiAttivo = true; addEventListener('devicemotion', suMoto);
}
// da chiamare dentro un tocco (iOS chiede il permesso solo così)
export async function permessoScuoti() {
  try {
    if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
      const r = await DeviceMotionEvent.requestPermission(); if (r !== 'granted') return false;
      try { localStorage.setItem('scuoti-ok', '1'); } catch {}
    }
    attivaMoto(); return true;
  } catch { return false; }
}
// collega lo scuotimento al bottone del tiro: vale finché il bottone è a schermo
export function scuotiPer(btn, fn) {
  scuotiBtn = btn; scuotiFn = fn;
  const ios = typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function';
  if (!ios) attivaMoto(); else { let ok = false; try { ok = localStorage.getItem('scuoti-ok') === '1'; } catch {} if (ok) attivaMoto(); }
  btn.addEventListener('click', () => permessoScuoti(), { capture: true });
  return btn;
}

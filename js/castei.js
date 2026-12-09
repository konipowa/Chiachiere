// 🏰 Bora sui Castei — idea di michelangelo (Castle Busters di Voodoo), voluta da Kamy a tema Trieste.
// Il tuo castello di San Giusto contro quello de Muja: costruisci le mura, metti dentro 4 eroi,
// tira col dito (fionda all'indietro) e sbriciola il castello avversario mattone per mattone.
// DA FARE (vedi idee/castei.md): costruire il castello, eroi nascosti nei blocchi scelti dal giocatore,
// eroi da scegliere e far salire di livello con abilità speciali, blocchi e monete da guadagnare, sfide tra amici.
// Grafica "gommosa": contorni scuri spessi, colori pieni, rimbalzi, scossoni e tanti pezzetti.
let D;
export function initCastei(deps) { D = deps; }

const W = 640, H = 560, C = 20, GROUND = 470, COLS = 8, ROWS = 11, G = 650, VMAX = 780;
const INK = '#2a1a3a';
const PRESET = [
  'S.S..S.S',
  'SSSSSSSS',
  'S11WW22S',
  'S11WW22S',
  'SSSSSSSS',
  'SWWSSWWS',
  'S33SS44S',
  'S33SS44S',
  'SSSSSSSS',
  'SSWSSWSS',
  'SSSSSSSS',
];
const HP_BLOCCO = { S: 3, W: 2 }, COSTO = { S: 2, W: 1 };
// gli eroi: ognuno ha la sua arma
const EROI = {
  portual: { nome: 'El Portual', ico: '💣', arma: 'Barile', desc: 'Lancia un barile del porto: esplosione grossa, lento a ricaricare.', cd: 4.5, colore: '#ff9f43' },
  mula: { nome: 'La Mula', ico: '🪃', arma: 'Fionda', desc: 'Tre sassetti veloci: poco danno ma ricarica in un attimo.', cd: 1.6, colore: '#feca57' },
  barista: { nome: 'El Barista', ico: '☕', arma: 'Caffè bollente', desc: 'Un nero bollente: scotta chi sta vicino e brucia il legno.', cd: 3.2, colore: '#a0522d' },
  gabbian: { nome: 'El Gabbian', ico: '🐦', arma: 'Picchiata', desc: 'Il gabbiano vola dritto dove punti e scoppia sul bersaglio.', cd: 3.8, colore: '#dfe6e9' },
  marinaio: { nome: 'El Marinaio', ico: '⚓', arma: 'Ancora', desc: 'L\'ancora pesante sfonda fino a 4 mattoni di fila.', cd: 5, colore: '#54a0ff' },
  vecio: { nome: 'El Vecio dela Bora', ico: '🌬️', arma: 'Raffica di Bora', desc: 'Potere: una raffica spinge i tiri verso Muja e sgretola i merli in cima.', cd: 14, colore: '#c8d6e5' },
};
const SQUADRA_BASE = ['portual', 'mula', 'barista', 'marinaio'];

// ─── suoni
let AC = null;
const ac = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch { return null; } };
function rumore(dur, freq, vol, tipo = 'lowpass') {
  const a = ac(); if (!a) return; const t = a.currentTime, n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; f.type = tipo; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(a.destination); s.start(t);
}
function tono(f0, f1, dur, vol, tipo = 'sine') {
  const a = ac(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.type = tipo;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
const suono = {
  tiro: () => { tono(320, 120, 0.15, 0.12, 'triangle'); rumore(0.08, 1200, 0.15); },
  boom: (k = 1) => { rumore(0.45 * k, 420, 0.5 * Math.min(1, k)); tono(110, 40, 0.35, 0.25 * k); },
  tac: () => rumore(0.05, 2500, 0.2, 'bandpass'),
  ahi: () => tono(700, 300, 0.18, 0.1, 'square'),
  bora: () => { rumore(1.6, 700, 0.35, 'bandpass'); },
  vinci: () => [523, 659, 784, 1047].forEach((f, k) => setTimeout(() => tono(f, f, 0.35, 0.12, 'triangle'), k * 140)),
  perdi: () => [392, 330, 262].forEach((f, k) => setTimeout(() => tono(f, f * 0.98, 0.4, 0.1, 'triangle'), k * 200)),
};

// ─── castello
function nuovoCastello(team, schema) {
  const x0 = team === 0 ? 22 : W - 22 - COLS * C, y0 = GROUND - ROWS * C;
  const celle = [], stanze = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const cc = team === 0 ? c : COLS - 1 - c, ch = schema[r][cc];
    celle.push(ch === 'S' || ch === 'W' ? { t: ch, hp: HP_BLOCCO[ch] } : null);
  }
  for (let k = 1; k <= 4; k++) { // stanze 2x2: angolo in alto a sinistra
    outer: for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const cc = team === 0 ? c : COLS - 1 - c; if (schema[r][cc] === String(k)) { stanze.push({ c: team === 0 ? c : c - 1, r }); break outer; }
    }
  }
  return { team, x0, y0, celle, stanze };
}
const cella = (k, c, r) => (c < 0 || r < 0 || c >= COLS || r >= ROWS ? null : k.celle[r * COLS + c]);
function sostegno(k) { // i mattoni non attaccati a terra (anche passando di lato) cadono
  const ok = new Set(), coda = [];
  for (let c = 0; c < COLS; c++) if (cella(k, c, ROWS - 1)) { ok.add((ROWS - 1) * COLS + c); coda.push([c, ROWS - 1]); }
  while (coda.length) { const [c, r] = coda.pop(); for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const i = (r + dr) * COLS + c + dc; if (cella(k, c + dc, r + dr) && !ok.has(i)) { ok.add(i); coda.push([c + dc, r + dr]); } } }
  const cadono = [];
  k.celle.forEach((b, i) => { if (b && !ok.has(i)) { cadono.push({ i, b }); k.celle[i] = null; } });
  return cadono;
}
const groundY = (x) => GROUND - 46 * Math.exp(-Math.pow((x - W / 2) / 70, 2));

// ═══════════════════════════════════════════════════════════════════
export function openCastei() {
  const { h } = D;
  const root = h('div', { class: 'cs-root' }); document.body.append(root); document.body.style.overflow = 'hidden';
  let vivo = true, raf = 0, intervallo = 0;
  const chiudi = () => { vivo = false; cancelAnimationFrame(raf); clearInterval(intervallo); root.remove(); document.body.style.overflow = ''; };
  let squadra = (() => { try { const s = JSON.parse(localStorage.getItem('cs-squadra')); if (Array.isArray(s) && s.length === 4 && s.every((x) => EROI[x])) return s; } catch {} return SQUADRA_BASE.slice(); })();
  let schema = (() => { try { const s = JSON.parse(localStorage.getItem('cs-castello')); if (Array.isArray(s) && s.length === ROWS) return s; } catch {} return PRESET.slice(); })();

  // ── menu
  function menu() {
    cancelAnimationFrame(raf); clearInterval(intervallo);
    root.replaceChildren(
      h('div', { class: 'cs-top' }, h('button', { class: 'cs-x', onclick: chiudi }, '✕'), h('b', {}, '🏰 Bora sui Castei')),
      h('div', { class: 'cs-menu' },
        h('div', { class: 'cs-logo' }, h('span', {}, '🏰'), h('h1', {}, 'Bora sui Castei'), h('p', {}, 'San Giusto contro Muja: sbriciola il castello nemico mattone per mattone!')),
        h('button', { class: 'cs-big oro', onclick: () => battaglia() }, '⚔️ Gioca contro Muja'),
        h('button', { class: 'cs-big', onclick: sceltaEroi }, `🦸 I tuoi eroi · ${squadra.map((e) => EROI[e].ico).join(' ')}`),
        h('button', { class: 'cs-big', onclick: costruisci }, '🧱 Costruisci il castello'),
        h('button', { class: 'cs-big spento', onclick: () => D.toast('La sfida a turni con gli amici arriva presto! 🏰') }, '👥 Sfida un amico · presto'),
        h('p', { class: 'cs-nota' }, 'Tocca la carta di un eroe, poi tira indietro col dito sul campo e lascia: come una fionda.')));
  }
  // ── scelta eroi
  function sceltaEroi() {
    let sel = squadra.slice();
    const lista = h('div', { class: 'cs-eroi' });
    const disegna = () => lista.replaceChildren(...Object.entries(EROI).map(([id, e]) => h('button', { class: 'cs-eroe' + (sel.includes(id) ? ' on' : ''), onclick: () => {
      if (sel.includes(id)) sel = sel.filter((x) => x !== id); else if (sel.length < 4) sel.push(id); else return D.toast('Massimo 4 eroi');
      disegna(); ok.disabled = sel.length !== 4; ok.textContent = sel.length === 4 ? '✅ Questa è la mia squadra' : `Scegline ancora ${4 - sel.length}`;
    } }, h('span', { class: 'cs-eico', style: `background:${e.colore}` }, ritratto(id)), h('b', {}, `${e.nome} ${e.ico}`), h('small', {}, `${e.arma} · ${e.desc}`))));
    const ok = h('button', { class: 'cs-big oro', onclick: () => { squadra = sel; try { localStorage.setItem('cs-squadra', JSON.stringify(sel)); } catch {} menu(); } }, '✅ Questa è la mia squadra');
    disegna();
    root.replaceChildren(h('div', { class: 'cs-top' }, h('button', { class: 'cs-x', onclick: menu }, '‹'), h('b', {}, '🦸 Scegli 4 eroi')), h('div', { class: 'cs-menu' }, lista, ok));
  }
  // ── costruzione: tocchi un mattone per cambiarlo (vuoto → legno → pietra), con un budget
  function costruisci() {
    const cv = h('canvas', { class: 'cs-cv' }), info = h('div', { class: 'cs-budget' });
    const S = schema.map((r) => r.split(''));
    const costo = () => S.flat().reduce((n, ch) => n + (COSTO[ch] || 0), 0), MAX = PRESET.join('').split('').reduce((n, ch) => n + (COSTO[ch] || 0), 0) + 12;
    const aggiorna = () => { info.textContent = `🧱 Masegni: ${MAX - costo()} rimasti · tocca per cambiare: vuoto → legno → pietra`; };
    root.replaceChildren(h('div', { class: 'cs-top' }, h('button', { class: 'cs-x', onclick: menu }, '‹'), h('b', {}, '🧱 Il tuo castello')), info,
      h('div', { class: 'cs-campo' }, cv),
      h('div', { class: 'cs-row' }, h('button', { class: 'cs-big', onclick: () => { for (let r = 0; r < ROWS; r++) S[r] = PRESET[r].split(''); disegna(); aggiorna(); } }, '↺ Originale'),
        h('button', { class: 'cs-big oro', onclick: () => { schema = S.map((r) => r.join('')); try { localStorage.setItem('cs-castello', JSON.stringify(schema)); } catch {} menu(); } }, '💾 Salva')));
    const ctx = cv.getContext('2d'); let sc = 1, ox = 0, oy = 0;
    function disegna() {
      const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); cv.width = r.width * dpr; cv.height = r.height * dpr;
      sc = Math.min(r.width / (COLS * C + 40), r.height / (ROWS * C + 60)); ox = (r.width - COLS * C * sc) / 2; oy = (r.height - ROWS * C * sc) / 2 + 10;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, r.width, r.height);
      ctx.save(); ctx.translate(ox, oy); ctx.scale(sc, sc);
      ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(0, 0, COLS * C, ROWS * C);
      for (let rr = 0; rr < ROWS; rr++) for (let c = 0; c < COLS; c++) {
        const ch = S[rr][c];
        if (ch === 'S' || ch === 'W') mattone(ctx, c * C, rr * C, ch, HP_BLOCCO[ch], HP_BLOCCO[ch]);
        else if (/\d/.test(ch)) { ctx.fillStyle = 'rgba(255,230,150,.18)'; ctx.fillRect(c * C, rr * C, C, C); }
        else { ctx.strokeStyle = 'rgba(255,255,255,.15)'; ctx.strokeRect(c * C + 1, rr * C + 1, C - 2, C - 2); }
      }
      // gli eroi nelle stanze
      const k = nuovoCastello(0, S.map((r) => r.join('')));
      k.stanze.forEach((st, i) => eroe(ctx, (st.c + 1) * C, (st.r + 1) * C, squadra[i], 0, 1, 0, 1));
      ctx.restore();
    }
    cv.addEventListener('pointerdown', (e) => {
      const r = cv.getBoundingClientRect(), c = Math.floor((e.clientX - r.left - ox) / sc / C), rr = Math.floor((e.clientY - r.top - oy) / sc / C);
      if (c < 0 || rr < 0 || c >= COLS || rr >= ROWS || /\d/.test(S[rr][c])) return;
      const prossimo = { '.': 'W', W: 'S', S: '.' }[S[rr][c]] || 'W', diff = (COSTO[prossimo] || 0) - (COSTO[S[rr][c]] || 0);
      if (diff > 0 && costo() + diff > MAX) { D.toast('Hai finito i masegni: togline da un\'altra parte'); return; }
      S[rr][c] = prossimo; suono.tac(); navigator.vibrate?.(5); disegna(); aggiorna();
    });
    requestAnimationFrame(() => { disegna(); aggiorna(); });
  }

  // ═══ la battaglia
  // ⚔️ la battaglia è in 3D (caricata solo quando serve); se il telefono non ha il 3D resta quella piatta
  async function battaglia() {
    cancelAnimationFrame(raf); clearInterval(intervallo);
    const c = document.createElement('canvas'); if (!(c.getContext('webgl2') || c.getContext('webgl'))) return battaglia2d();
    root.replaceChildren(h('div', { class: 'cs-carica' }, h('span', {}, '🏰'), h('b', {}, 'Carico la battaglia…')));
    let M; try { M = await import('./castei3d.js?v=179'); } catch (e) { console.error(e); return battaglia2d(); }
    if (!vivo) return;
    M.battaglia3d({ root, h, squadra, schema, D, onFine: (vinto, vivi) => {
      if (vinto === null) return menu();
      (vinto ? suono.vinci : suono.perdi)();
      root.append(h('div', { class: 'cs-fine' }, h('div', { class: 'cs-fcard' + (vinto ? ' vinto' : '') },
        h('div', { class: 'cs-fico' }, vinto ? '🏆' : '💥'), h('h2', {}, vinto ? 'San Giusto vince!' : 'Muja ga vinto…'),
        h('p', {}, vinto ? `Castel de Muja sbriciolà! Eroi ancora in piedi: ${vivi}/4` : 'Stavolta i mujesani ve ga fregà. Rinforza el castel e riprova!'),
        h('button', { class: 'cs-big oro', onclick: battaglia }, '🔄 Rivincita'), h('button', { class: 'cs-big', onclick: menu }, '🏰 Menu'))));
    } });
  }
  function battaglia2d() {
    cancelAnimationFrame(raf); clearInterval(intervallo);
    const cv = h('canvas', { class: 'cs-cv' });
    const barre = h('div', { class: 'cs-barre' }), carte = h('div', { class: 'cs-carte' });
    root.replaceChildren(h('div', { class: 'cs-top' }, h('button', { class: 'cs-x', onclick: async () => { if (finita || await D.askConfirm('🏳️ Vuoi lasciare la battaglia?', 'Muja vincerà a tavolino.', 'Sì, esco')) menu(); } }, '✕'), barre), h('div', { class: 'cs-campo' }, cv), carte);
    const ctx = cv.getContext('2d');
    const castelli = [nuovoCastello(0, schema), nuovoCastello(1, PRESET)];
    const botSquadra = Object.keys(EROI).sort(() => Math.random() - 0.5).slice(0, 4);
    const eroi = [];
    castelli.forEach((k) => k.stanze.forEach((st, i) => {
      const id = k.team === 0 ? squadra[i] : botSquadra[i];
      eroi.push({ team: k.team, id, x: k.x0 + (st.c + 1) * C, y: k.y0 + (st.r + 1) * C, hp: 100, cd: 1 + i * 0.6, sq: 1, ko: false, vy: 0, rot: 0, colpito: 0 });
    }));
    let colpi = [], parti = [], fuochi = [], numeri = [], detriti = [], vento = 0, ventoT = 0, bora = 0, boraDir = 0, scossa = 0, tempo = 0, finita = false, scelto = null, mira = null, botT = 3.5;
    const miei = () => eroi.filter((e) => e.team === 0);

    // carte degli eroi
    const carta = new Map();
    miei().forEach((e) => {
      const b = h('button', { class: 'cs-carta', onclick: () => { if (e.ko) return; if (e.id === 'vecio') return spara(e, 0, 0); scelto = e; aggiornaCarte(); } },
        h('span', { class: 'cs-eico', style: `background:${EROI[e.id].colore}` }, ritratto(e.id, 0, 46)), h('small', {}, `${EROI[e.id].ico} ${EROI[e.id].arma}`), h('i', { class: 'cs-cd' }));
      carta.set(e, b); carte.append(b);
    });
    function aggiornaCarte() {
      for (const [e, b] of carta) {
        const p = e.ko ? 1 : Math.max(0, e.cd / EROI[e.id].cd);
        b.style.setProperty('--p', String(p)); b.classList.toggle('on', scelto === e); b.classList.toggle('pronto', !e.ko && e.cd <= 0); b.classList.toggle('ko', e.ko);
      }
      const vita = (t) => eroi.filter((e) => e.team === t).reduce((n, e) => n + Math.max(0, e.hp), 0) / 4;
      barre.replaceChildren(h('div', { class: 'cs-vita' }, h('small', {}, '🏰 San Giusto'), h('i', { style: `--v:${vita(0)}%` })),
        h('div', { class: 'cs-vento' }, vento + bora * boraDir > 0.2 ? '🌬️ →' : vento + bora * boraDir < -0.2 ? '← 🌬️' : '🍃', h('small', {}, `${Math.max(0, Math.ceil(150 - tempo))}s`)),
        h('div', { class: 'cs-vita r' }, h('small', {}, 'Muja 🏰'), h('i', { style: `--v:${vita(1)}%` })));
    }
    if (!scelto) scelto = miei().find((e) => e.id !== 'vecio') || null;

    // ── tiro
    function spara(e, vx, vy) {
      if (finita || e.ko || e.cd > 0) return;
      const tipo = e.id; e.cd = EROI[tipo].cd * (e.team === 1 ? 1.25 : 1); e.sq = 0.7; suono.tiro();
      if (tipo === 'vecio') { bora = 4; boraDir = e.team === 0 ? 1 : -1; suono.bora(); sgretolaMerli(castelli[1 - e.team]); return; }
      const base = { team: e.team, x: e.x, y: e.y - 6, vx, vy, tipo, t: 0, buca: 0, rot: 0 };
      if (tipo === 'mula') [-0.07, 0, 0.07].forEach((a) => { const c = Math.cos(a), s = Math.sin(a); colpi.push({ ...base, vx: vx * c - vy * s, vy: vx * s + vy * c }); });
      else if (tipo === 'gabbian') { const l = Math.hypot(vx, vy) || 1; colpi.push({ ...base, vx: (vx / l) * 380, vy: (vy / l) * 380 }); }
      else colpi.push(base);
      if (e.team === 0) { seguo = colpi[colpi.length - (tipo === 'mula' ? 2 : 1)]; sbircia = 0; }
    }
    function sgretolaMerli(k) {
      for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) { const b = cella(k, c, r); if (b) { danno(k, c, r, 1); break; } }
      for (let i = 0; i < 40; i++) parti.push({ x: k.x0 + Math.random() * COLS * C, y: k.y0 + Math.random() * 60, vx: 260 * (k.team === 1 ? 1 : -1) * (0.5 + Math.random()), vy: -30 + Math.random() * 60, r: 2 + Math.random() * 3, col: 'rgba(255,255,255,.8)', t: 0.8, max: 0.8, linea: true });
      dopoDanno(k);
    }
    function danno(k, c, r, d) {
      const i = r * COLS + c, b = k.celle[i]; if (!b) return;
      b.hp -= d; if (b.hp <= 0) { k.celle[i] = null; for (let j = 0; j < 4; j++) parti.push(pezzo(k.x0 + c * C + C / 2, k.y0 + r * C + C / 2, b.t)); }
    }
    function dopoDanno(k) {
      for (const { i, b } of sostegno(k)) detriti.push({ team: k.team, x: k.x0 + (i % COLS) * C, y: k.y0 + Math.floor(i / COLS) * C, vy: 0, vx: (Math.random() - 0.5) * 40, rot: 0, vr: (Math.random() - 0.5) * 4, t: b.t, hp: b.hp });
    }
    const pezzo = (x, y, t) => ({ x, y, vx: (Math.random() - 0.5) * 260, vy: -80 - Math.random() * 220, r: 3 + Math.random() * 4, col: t === 'W' ? '#e0954a' : '#cfc3ad', t: 1.2, max: 1.2, g: 1 });
    function esplodi(x, y, R, dB, dE, team, colpo) {
      const k = castelli[1 - team];
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        if (!cella(k, c, r)) continue; const cx = k.x0 + c * C + C / 2, cy = k.y0 + r * C + C / 2, d = Math.hypot(cx - x, cy - y);
        if (d < R + C / 2) danno(k, c, r, Math.max(1, Math.round(dB * (1 - d / (R + C)))));
      }
      for (const e of eroi) if (e.team !== team && !e.ko) { const d = Math.hypot(e.x - x, e.y - y); if (d < R + 15) ferisci(e, dE * (1 - (d / (R + 15)) * 0.6)); }
      dopoDanno(k);
      // effetti
      scossa = Math.min(14, scossa + R / 6); suono.boom(R / 55);
      parti.push({ x, y, r: R, flash: true, t: 0.22, max: 0.22 });
      const n = Math.round(R / 3);
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = 80 + Math.random() * 260; parti.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, r: 3 + Math.random() * 6, col: ['#ffd23f', '#ff9f1c', '#ff5d3a', '#fff3b0'][i % 4], t: 0.5 + Math.random() * 0.4, max: 0.9, g: 0.4 }); }
      for (let i = 0; i < n / 2; i++) parti.push({ x: x + (Math.random() - 0.5) * R, y: y + (Math.random() - 0.5) * R, vx: (Math.random() - 0.5) * 30, vy: -30 - Math.random() * 30, r: 8 + Math.random() * 10, col: 'rgba(90,80,100,.55)', t: 1.1, max: 1.1, fumo: true });
      if (colpo?.tipo === 'barista') fuochi.push({ x, y: Math.min(y, groundY(x)), t: 2.6, team });
    }
    function ferisci(e, d) {
      d = Math.round(d); if (d <= 0) return; e.hp -= d; e.colpito = 0.3; suono.ahi(); numeri.push({ x: e.x, y: e.y - 18, txt: `-${d}`, t: 0.9 });
      if (e.hp <= 0 && !e.ko) { e.ko = true; e.vy = -260; scossa += 6; for (let i = 0; i < 10; i++) parti.push({ x: e.x, y: e.y, vx: (Math.random() - 0.5) * 220, vy: -150 - Math.random() * 150, r: 4, col: '#fff27a', t: 1, max: 1, g: 1, stella: true }); }
    }
    // ── fisica
    function passo(dt) {
      tempo += dt;
      ventoT -= dt; if (ventoT <= 0) { ventoT = 8 + Math.random() * 6; vento = Math.round((Math.random() * 2 - 1) * 2) / 2; }
      if (bora > 0) bora -= dt;
      const ax = (vento + (bora > 0 ? boraDir * 3.2 : 0)) * 70;
      for (const e of eroi) { if (e.cd > 0) e.cd -= dt; e.sq += (1 - e.sq) * Math.min(1, dt * 10); if (e.colpito > 0) e.colpito -= dt; if (e.ko) { e.vy += G * dt; e.y += e.vy * dt; e.rot += dt * 6; } }
      for (const p of colpi) {
        const sub = 4, h2 = dt / sub;
        for (let s = 0; s < sub && !p.morto; s++) {
          if (p.tipo !== 'gabbian') { p.vy += G * h2; p.vx += ax * h2; } else p.vy += Math.sin(p.t * 12) * 30 * h2;
          p.x += p.vx * h2; p.y += p.vy * h2; p.t += h2; p.rot += h2 * 10;
          if (p.x < -60 || p.x > W + 60 || p.y > H + 40 || p.t > 6) { p.morto = true; break; }
          if (p.y >= groundY(p.x)) { impatto(p, true); break; }
          const k = castelli[1 - p.team], c = Math.floor((p.x - k.x0) / C), r = Math.floor((p.y - k.y0) / C);
          if (cella(k, c, r)) {
            if (p.tipo === 'ancora' || p.tipo === 'marinaio') { danno(k, c, r, 3); suono.tac(); scossa += 2; p.vx *= 0.78; p.vy *= 0.78; p.buca++; dopoDanno(k); if (p.buca >= 4) { p.morto = true; parti.push({ x: p.x, y: p.y, r: 18, flash: true, t: 0.15, max: 0.15 }); } }
            else impatto(p);
            break;
          }
          for (const e of eroi) if (e.team !== p.team && !e.ko && Math.hypot(e.x - p.x, e.y - p.y) < 16) { impatto(p, false, e); break; }
        }
      }
      if (seguo && seguo.morto) { seguo = null; tienimi = 0.6; boomX = cam.x; }
      colpi = colpi.filter((p) => !p.morto);
      for (const f of fuochi) { f.t -= dt; for (const e of eroi) if (e.team !== f.team && !e.ko && Math.hypot(e.x - f.x, e.y - f.y) < 40) { e.hp -= 12 * dt; e.colpito = 0.1; if (e.hp <= 0) ferisci(e, 1); }
        if (Math.random() < dt * 14) parti.push({ x: f.x + (Math.random() - 0.5) * 50, y: f.y - Math.random() * 10, vx: 0, vy: -60 - Math.random() * 40, r: 4 + Math.random() * 5, col: Math.random() < 0.5 ? '#ff9f1c' : '#ffd23f', t: 0.5, max: 0.5 }); }
      fuochi = fuochi.filter((f) => f.t > 0);
      for (const p of parti) { p.t -= dt; if (p.vx !== undefined) { p.x += p.vx * dt; p.y += p.vy * dt; if (p.g) p.vy += G * p.g * dt; if (p.fumo) p.r += dt * 8; } }
      parti = parti.filter((p) => p.t > 0);
      for (const d of detriti) { d.vy += G * dt; d.y += d.vy * dt; d.x += d.vx * dt; d.rot += d.vr * dt; if (d.y + C > groundY(d.x + C / 2)) { d.morto = true; suono.tac(); for (let j = 0; j < 3; j++) parti.push(pezzo(d.x + C / 2, d.y + C / 2, d.t)); } }
      detriti = detriti.filter((d) => !d.morto);
      for (const n of numeri) { n.t -= dt; n.y -= 30 * dt; } numeri = numeri.filter((n) => n.t > 0);
      scossa *= Math.pow(0.02, dt);
      bot(dt); camera(dt);
      // fine
      if (!finita) {
        const vivi = (t) => eroi.filter((e) => e.team === t && !e.ko).length;
        if (!vivi(0) || !vivi(1) || tempo >= 150) {
          const v = vivi(1) === 0 ? 0 : vivi(0) === 0 ? 1 : (eroi.filter((e) => e.team === 0).reduce((n, e) => n + Math.max(0, e.hp), 0) >= eroi.filter((e) => e.team === 1).reduce((n, e) => n + Math.max(0, e.hp), 0) ? 0 : 1);
          finita = true; setTimeout(() => fine(v === 0), 1400);
        }
      }
    }
    function impatto(p, terra, e) {
      p.morto = true; if (p === seguo) { seguo = null; tienimi = 0.9; boomX = p.x; }
      const T = { portual: [55, 3, 40], mula: [16, 1, 14], barista: [30, 1, 18], gabbian: [40, 2, 28], marinaio: [22, 2, 45] }[p.tipo] || [20, 1, 10];
      esplodi(p.x, terra ? groundY(p.x) - 2 : p.y, T[0], T[1], T[2], p.team, p);
      if (e && p.tipo === 'marinaio') ferisci(e, 15);
    }
    // ── il bot (Muja)
    function bot(dt) {
      if (finita) return; botT -= dt; if (botT > 0) return; botT = 1 + Math.random() * 1.3;
      const pronti = eroi.filter((e) => e.team === 1 && !e.ko && e.cd <= 0); if (!pronti.length) return;
      const e = pronti[Math.floor(Math.random() * pronti.length)];
      if (e.id === 'vecio') return spara(e, 0, 0);
      const bers = eroi.filter((x) => x.team === 0 && !x.ko); if (!bers.length) return;
      const t = bers[Math.floor(Math.random() * bers.length)], dx = t.x - e.x, su = e.y - t.y;
      if (e.id === 'gabbian') { const l = Math.hypot(dx, -su); return spara(e, dx / l * 380 * (1 + (Math.random() - 0.5) * 0.12), (-su / l) * 380 + (Math.random() - 0.5) * 60); }
      for (let th = 0.75; th < 1.35; th += 0.05) {
        const den = 2 * Math.cos(th) ** 2 * (Math.abs(dx) * Math.tan(th) - su); if (den <= 0) continue;
        let v = Math.sqrt((G * dx * dx) / den); if (v > VMAX) continue;
        v *= 1 + (Math.random() - 0.5) * 0.24; // sbaglia un po': è Muja, non un cecchino
        return spara(e, Math.sign(dx) * v * Math.cos(th), -v * Math.sin(th));
      }
    }
    // ── disegno
    // 🎥 telecamera vicina: sta sul tuo castello, segue il tuo tiro fino a Muja e torna
    let cw = 0, ch = 0, z = 1, cam = { x: 0 }, seguo = null, tienimi = 0, boomX = 0, sbircia = 0;
    const casaX = () => castelli[0].x0 + COLS * C / 2 + 70, nemicoX = () => castelli[1].x0 + COLS * C / 2 - 70;
    const MINI = { w: 116, h: 0, x: 0, y: 8 };
    function misura() { const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); cw = r.width; ch = r.height; cv.width = cw * dpr; cv.height = ch * dpr; z = Math.max(cw / 340, Math.min(cw / 300, ch * 0.8 / 300)); if (!cam.x) cam.x = casaX(); MINI.h = MINI.w * 0.42; MINI.x = cw - MINI.w - 8; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function camera(dt) {
      let tx;
      if (seguo && !seguo.morto) tx = seguo.x; else if (tienimi > 0) { tienimi -= dt; tx = boomX; } else if (sbircia > 0) { sbircia -= dt; tx = nemicoX(); } else tx = casaX();
      const mezzo = cw / (2 * z); tx = Math.max(mezzo - 30, Math.min(W - mezzo + 30, tx));
      cam.x += (tx - cam.x) * Math.min(1, dt * (seguo ? 6 : 3.2));
    }
    function disegna() {
      ctx.clearRect(0, 0, cw, ch);
      ctx.save(); ctx.translate(cw / 2 + (Math.random() - 0.5) * scossa, ch * 0.88 + (Math.random() - 0.5) * scossa); ctx.scale(z, z); ctx.translate(-cam.x, -GROUND);
      sfondo(ctx, tempo, vento + (bora > 0 ? boraDir * 3 : 0));
      for (const k of castelli) disegnaCastello(ctx, k);
      for (const d of detriti) { ctx.save(); ctx.translate(d.x + C / 2, d.y + C / 2); ctx.rotate(d.rot); mattone(ctx, -C / 2, -C / 2, d.t, 1, HP_BLOCCO[d.t], d.team); ctx.restore(); }
      for (const f of fuochi) { ctx.fillStyle = 'rgba(255,120,30,.25)'; ctx.beginPath(); ctx.ellipse(f.x, f.y, 42, 10, 0, 0, Math.PI * 2); ctx.fill(); }
      for (const e of eroi) eroe(ctx, e.x, e.y, e.id, e.team, e.sq, e.rot, e.hp / 100, e.colpito > 0, e.ko);
      // mira
      if (mira && scelto && !scelto.ko) {
        const v = velocita(); ctx.save(); let x = scelto.x, y = scelto.y - 6, vx = v.vx, vy = v.vy; const ax = (vento + (bora > 0 ? boraDir * 3.2 : 0)) * 70;
        for (let i = 0; i < 26; i++) {
          if (scelto.id === 'gabbian') { const l = Math.hypot(vx, vy) || 1; x += vx / l * 14; y += vy / l * 14; } else { for (let s = 0; s < 3; s++) { vy += G * 0.012; vx += ax * 0.012; x += vx * 0.012; y += vy * 0.012; } }
          ctx.globalAlpha = 1 - i / 28; ctx.fillStyle = '#fff'; ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          if (y > groundY(x)) break;
        }
        ctx.restore();
      }
      for (const p of colpi) proiettile(ctx, p);
      for (const p of parti) particella(ctx, p);
      ctx.font = `900 13px system-ui, sans-serif`; ctx.textAlign = 'center';
      for (const n of numeri) { ctx.globalAlpha = Math.min(1, n.t * 2); ctx.lineWidth = 4; ctx.strokeStyle = INK; ctx.strokeText(n.txt, n.x, n.y); ctx.fillStyle = '#fff27a'; ctx.fillText(n.txt, n.x, n.y); }
      ctx.globalAlpha = 1;
      if (bora > 0) { ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; for (let i = 0; i < 14; i++) { const yy = 60 + ((i * 37 + tempo * 80) % 380), xx = ((tempo * 900 * boraDir + i * 173) % (W + 200) + W + 200) % (W + 200) - 100; ctx.beginPath(); ctx.moveTo(xx, yy); ctx.lineTo(xx - 60 * boraDir, yy + 3); ctx.stroke(); } }
      ctx.restore();
      mappa();
      return;
      ctx.restore();
    }
    function mappa() { // tutti e due i castelli in piccolo; toccala per sbirciare Muja
      const m = MINI.w / W, X = MINI.x, Y = MINI.y, Hm = MINI.h, base = Y + Hm - 6;
      ctx.save(); ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.strokeStyle = INK; ctx.lineWidth = 2.5; tondo(ctx, X, Y, MINI.w, Hm, 10); ctx.fill(); ctx.stroke(); ctx.clip();
      ctx.fillStyle = '#8fd3ff'; ctx.fillRect(X, Y, MINI.w, Hm - 6); ctx.fillStyle = '#4fbf4f'; ctx.fillRect(X, base, MINI.w, 6);
      for (const k of castelli) for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (cella(k, c, r)) { ctx.fillStyle = k.team === 0 ? '#efe5d2' : '#ffd98a'; ctx.fillRect(X + (k.x0 + c * C) * m, base - (GROUND - k.y0 - r * C) * m * 1.1, C * m + 0.4, C * m * 1.1 + 0.4); }
      for (const e of eroi) if (!e.ko) { ctx.fillStyle = e.team === 0 ? '#e63946' : '#e0a100'; ctx.beginPath(); ctx.arc(X + e.x * m, base - (GROUND - e.y) * m * 1.1, 2.4, 0, Math.PI * 2); ctx.fill(); }
      for (const p of colpi) { ctx.fillStyle = INK; ctx.fillRect(X + p.x * m - 1, base - (GROUND - p.y) * m * 1.1 - 1, 2, 2); }
      const mezzo = cw / (2 * z); ctx.strokeStyle = '#ff5d3a'; ctx.lineWidth = 2; ctx.strokeRect(X + (cam.x - mezzo) * m, Y + 2, mezzo * 2 * m, Hm - 4);
      ctx.restore();
      ctx.fillStyle = '#fff'; ctx.font = '800 10px system-ui'; ctx.textAlign = 'right'; ctx.fillText(sbircia > 0 ? '👀 stai guardando Muja' : '👀 tocca per vedere Muja', X + MINI.w, Y + Hm + 13);
    }
    const velocita = () => { const dx = mira.x0 - mira.x, dy = mira.y0 - mira.y, l = Math.hypot(dx, dy) || 1, p = Math.min(1, l / (Math.min(cw, ch) * 0.42)); return { vx: (dx / l) * VMAX * (0.25 + 0.75 * p), vy: (dy / l) * VMAX * (0.25 + 0.75 * p), p }; };
    // ── input: si tira indietro come una fionda
    cv.addEventListener('pointerdown', (e) => {
      if (finita) return;
      const rr = cv.getBoundingClientRect(), px = e.clientX - rr.left, py = e.clientY - rr.top;
      if (px > MINI.x - 6 && py < MINI.y + MINI.h + 18) { sbircia = sbircia > 0 ? 0 : 3; return; }
      if (!scelto || scelto.ko || scelto.cd > 0) { const pr = miei().find((x) => !x.ko && x.cd <= 0 && x.id !== 'vecio'); if (pr) scelto = pr; else return; }
      cv.setPointerCapture(e.pointerId); mira = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY }; ac();
    });
    cv.addEventListener('pointermove', (e) => { if (mira) { mira.x = e.clientX; mira.y = e.clientY; } });
    const lascia = () => { if (!mira) return; const v = velocita(); if (v.p > 0.08 && scelto) { spara(scelto, v.vx, v.vy); const pr = miei().find((x) => !x.ko && x.cd <= 0 && x.id !== 'vecio' && x !== scelto); if (pr) scelto = pr; } mira = null; };
    cv.addEventListener('pointerup', lascia); cv.addEventListener('pointercancel', () => { mira = null; });
    // ── fine partita
    function fine(vinto) {
      if (!vivo) return; (vinto ? suono.vinci : suono.perdi)();
      const vivi = eroi.filter((e) => e.team === 0 && !e.ko).length;
      root.append(h('div', { class: 'cs-fine' }, h('div', { class: 'cs-fcard' + (vinto ? ' vinto' : '') },
        h('div', { class: 'cs-fico' }, vinto ? '🏆' : '💥'), h('h2', {}, vinto ? 'San Giusto vince!' : 'Muja ga vinto…'),
        h('p', {}, vinto ? `Castel de Muja sbriciolà! Eroi ancora in piedi: ${vivi}/4` : 'Stavolta i mujesani ve ga fregà. Rinforza el castel e riprova!'),
        h('button', { class: 'cs-big oro', onclick: battaglia }, '🔄 Rivincita'), h('button', { class: 'cs-big', onclick: menu }, '🏰 Menu'))));
    }
    // ── giro
    let ultimo = performance.now();
    const giro = (t) => { if (!vivo || !cv.isConnected) return; const dt = Math.min(0.033, (t - ultimo) / 1000); ultimo = t; passo(dt); disegna(); raf = requestAnimationFrame(giro); };
    requestAnimationFrame(() => { misura(); aggiornaCarte(); raf = requestAnimationFrame(giro); });
    addEventListener('resize', () => cv.isConnected && misura());
    clearInterval(intervallo); intervallo = setInterval(() => vivo && cv.isConnected && aggiornaCarte(), 120);
  }

  menu();
}

// ═══ disegni "gommosi"
function tondo(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
const PIETRA = [['#f7f0e2', '#cdbb98', '#e2d5bb'], ['#ffe8b0', '#d9a95b', '#f0cf8a']]; // San Giusto bianco, Muja arenaria
function mattone(ctx, x, y, t, hp, max, team = 0) {
  const g = ctx.createLinearGradient(x, y, x, y + C), P = PIETRA[team];
  if (t === 'W') { g.addColorStop(0, '#ffc27a'); g.addColorStop(1, '#c9692a'); } else { g.addColorStop(0, P[0]); g.addColorStop(1, P[1]); }
  tondo(ctx, x + 0.8, y + 0.8, C - 1.6, C - 1.6, 4.5); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 2.2; ctx.strokeStyle = INK; ctx.stroke();
  if (t === 'W') { // assi con i chiodi
    ctx.strokeStyle = 'rgba(110,50,15,.45)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x + 3, y + 7.5); ctx.lineTo(x + C - 3, y + 7.5); ctx.moveTo(x + 3, y + 13.5); ctx.lineTo(x + C - 3, y + 13.5); ctx.stroke();
    ctx.fillStyle = 'rgba(60,30,10,.7)'; for (const [cx, cy] of [[5, 4.5], [C - 5, 4.5], [5, C - 4.5], [C - 5, C - 4.5]]) { ctx.beginPath(); ctx.arc(x + cx, y + cy, 1, 0, 7); ctx.fill(); }
  } else { // due mattoncini con la calce
    ctx.strokeStyle = 'rgba(42,26,58,.22)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x + 2.5, y + C / 2); ctx.lineTo(x + C - 2.5, y + C / 2); ctx.moveTo(x + C * 0.62, y + 2.5); ctx.lineTo(x + C * 0.62, y + C / 2); ctx.moveTo(x + C * 0.35, y + C / 2); ctx.lineTo(x + C * 0.35, y + C - 2.5); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,.5)'; tondo(ctx, x + 3.5, y + 2.6, C - 9, 2.6, 1.5); ctx.fill();
  if (hp < max) { ctx.strokeStyle = INK; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + 4, y + 5); ctx.lineTo(x + 9, y + 10); ctx.lineTo(x + 7, y + 16); if (hp < max - 1) { ctx.moveTo(x + 16, y + 3); ctx.lineTo(x + 12, y + 9); ctx.lineTo(x + 15, y + 13); } ctx.stroke(); }
}
function disegnaCastello(ctx, k) {
  const tetto = k.team === 0 ? ['#ff6b6b', '#c0392b'] : ['#7bd389', '#2e8b57'];
  // stanze: finestroni ad arco in ombra, dove stanno gli eroi
  for (const st of k.stanze) {
    if (!cella(k, st.c - 1, st.r + 1) && !cella(k, st.c + 2, st.r + 1)) continue; // muri spariti: niente finestrone sospeso
    const x = k.x0 + st.c * C + 1, y = k.y0 + st.r * C + 1, w = 2 * C - 2, hh = 2 * C - 2;
    ctx.beginPath(); ctx.moveTo(x, y + hh); ctx.lineTo(x, y + w / 2); ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w, y + hh); ctx.closePath();
    const g = ctx.createLinearGradient(0, y, 0, y + hh); g.addColorStop(0, '#2a1d45'); g.addColorStop(1, '#4b3a6b'); ctx.fillStyle = g; ctx.fill();
  }
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const b = cella(k, c, r); if (b) mattone(ctx, k.x0 + c * C, k.y0 + r * C, b.t, b.hp, HP_BLOCCO[b.t], k.team); }
  // tetti a punta sulle torri (cadono se crolla il mattone sotto)
  for (const c of [0, COLS - 1]) {
    let r = 0; while (r < ROWS && !cella(k, c, r)) r++; if (r >= ROWS || r > 2) continue;
    const x = k.x0 + c * C + C / 2, y = k.y0 + r * C, g = ctx.createLinearGradient(x - 14, 0, x + 14, 0); g.addColorStop(0, tetto[0]); g.addColorStop(1, tetto[1]);
    ctx.beginPath(); ctx.moveTo(x - 15, y + 2); ctx.quadraticCurveTo(x - 6, y - 16, x, y - 36); ctx.quadraticCurveTo(x + 6, y - 16, x + 15, y + 2); ctx.closePath(); ctx.fillStyle = g; ctx.fill(); ctx.lineWidth = 2.4; ctx.strokeStyle = INK; ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x - 10, y - 8); ctx.lineTo(x + 10, y - 8); ctx.moveTo(x - 6, y - 19); ctx.lineTo(x + 6, y - 19); ctx.stroke();
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x, y - 38, 3, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.stroke();
  }
  // bandiera sulla cima più alta rimasta
  let top = null; for (let r = 0; r < ROWS && !top; r++) for (let c = 2; c < COLS - 2; c++) if (cella(k, c, r)) { top = { x: k.x0 + c * C + C / 2, y: k.y0 + r * C }; break; }
  if (top) {
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(top.x, top.y - 46); ctx.stroke();
    const dir = k.team === 0 ? 1 : -1, wave = Math.sin(performance.now() / 200) * 3;
    ctx.beginPath(); ctx.moveTo(top.x, top.y - 46); ctx.quadraticCurveTo(top.x + dir * 18, top.y - 50 + wave, top.x + dir * 34, top.y - 44); ctx.lineTo(top.x + dir * 34, top.y - 26); ctx.quadraticCurveTo(top.x + dir * 18, top.y - 30 + wave, top.x, top.y - 26); ctx.closePath();
    ctx.fillStyle = k.team === 0 ? '#e63946' : '#ffd23f'; ctx.fill(); ctx.lineWidth = 2.2; ctx.stroke();
    if (k.team === 0) { const ax = top.x + dir * 17, ay = top.y - 36; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(ax, ay - 6); ctx.lineTo(ax, ay + 6); ctx.moveTo(ax - 5, ay - 2); ctx.quadraticCurveTo(ax, ay + 2, ax + 5, ay - 2); ctx.stroke(); }
    else { ctx.fillStyle = INK; ctx.font = '900 9px system-ui'; ctx.textAlign = 'center'; ctx.fillText('MUJA', top.x + dir * 17, top.y - 32); }
  }
}
// ritratto dell'eroe per le carte (disegnato una volta)
function ritratto(id, team = 0, px = 56) {
  const c = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1); c.width = c.height = px * dpr; c.style.width = c.style.height = px + 'px'; c.className = 'cs-ritr';
  const x = c.getContext('2d'); x.scale(dpr * px / 56, dpr * px / 56); x.translate(0, 6); x.scale(1.25, 1.25); eroe(x, 22.4, 24, id, team); return c;
}
// ── gli eroi: personaggini "chibi" con testa grande, contorno spesso e accessori loro
const PELLE = '#ffd3a8', SCIARPA = ['#e63946', '#ffd23f'];
const lin = (ctx, w = 2) => { ctx.lineWidth = w; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; };
function el(ctx, x, y, rx, ry, col, w = 2) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill(); if (w) { lin(ctx, w); ctx.stroke(); } }
function eroe(ctx, x, y, id, team, sq = 1, rot = 0, vita = 1, colpito = false, ko = false) {
  const e = EROI[id]; if (!e) return;
  const t = performance.now() / 1000, seme = (x * 7 + y * 3) % 10, bob = ko ? 0 : Math.sin(t * 3 + seme) * 1.1, dir = team === 0 ? 1 : -1;
  const chiusi = !ko && ((t + seme) % 3.7) < 0.13;
  ctx.save(); ctx.translate(x, y + 18);
  ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(0, 0, 13, 3.2, 0, 0, 7); ctx.fill();
  ctx.rotate(rot); ctx.scale(dir * (1 + (1 - sq) * 0.5), sq); ctx.translate(0, bob);
  if (id === 'gabbian') gabbiano(ctx, team, chiusi, ko, t); else umano(ctx, id, team, chiusi, ko, t);
  if (colpito) { ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(-20, -48, 40, 50); ctx.globalCompositeOperation = 'source-over'; }
  ctx.restore();
  if (!ko && vita < 1) { ctx.fillStyle = INK; tondo(ctx, x - 14, y + 21, 28, 5, 3); ctx.fill(); ctx.fillStyle = vita > 0.5 ? '#6be37a' : vita > 0.25 ? '#ffd23f' : '#ff5d3a'; tondo(ctx, x - 13, y + 22, 26 * Math.max(0, vita), 3, 2); ctx.fill(); }
}
function occhi(ctx, y, chiusi, ko, sopracciglia = 0) {
  for (const ex of [-4.2, 4.6]) {
    if (ko) { lin(ctx, 1.6); ctx.beginPath(); ctx.moveTo(ex - 2.2, y - 2.2); ctx.lineTo(ex + 2.2, y + 2.2); ctx.moveTo(ex + 2.2, y - 2.2); ctx.lineTo(ex - 2.2, y + 2.2); ctx.stroke(); continue; }
    if (chiusi) { lin(ctx, 1.6); ctx.beginPath(); ctx.arc(ex, y, 2.4, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); continue; }
    el(ctx, ex, y, 2.9, 3.6, '#fff', 1.4); el(ctx, ex + 0.9, y + 0.4, 1.7, 2.2, INK, 0); el(ctx, ex + 1.5, y - 0.6, 0.6, 0.7, '#fff', 0);
    if (sopracciglia) { lin(ctx, sopracciglia); ctx.beginPath(); ctx.moveTo(ex - 2.6, y - 5.2 + (ex < 0 ? 0.8 : 0)); ctx.lineTo(ex + 2.6, y - 5.6 + (ex < 0 ? 0 : 0.8)); ctx.stroke(); }
  }
}
function umano(ctx, id, team, chiusi, ko, t) {
  const MAGLIA = { portual: '#3d6fb6', mula: '#e8505b', barista: '#2d2d3a', marinaio: '#f4f6fb', vecio: '#8a6a4a' }[id];
  // gambe e scarpe
  lin(ctx); for (const lx of [-4.5, 4.5]) { tondo(ctx, lx - 3, -9, 6, 8, 2.5); ctx.fillStyle = id === 'mula' ? '#3b5bdb' : '#3b3b58'; ctx.fill(); ctx.stroke(); el(ctx, lx + 1, -1.2, 4.2, 2.4, '#5a3a2a', 1.8); }
  // corpo
  tondo(ctx, -10, -24, 20, 17, 7); ctx.fillStyle = MAGLIA; ctx.fill(); lin(ctx, 2.2); ctx.stroke();
  if (id === 'portual') { ctx.save(); tondo(ctx, -10, -24, 20, 17, 7); ctx.clip(); ctx.fillStyle = '#f4f6fb'; for (let yy = -21; yy < -7; yy += 5) ctx.fillRect(-10, yy, 20, 2.2); ctx.restore(); lin(ctx, 2.2); tondo(ctx, -10, -24, 20, 17, 7); ctx.stroke(); }
  if (id === 'barista') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-4, -24); ctx.lineTo(0, -12); ctx.lineTo(4, -24); ctx.fill(); el(ctx, -2.6, -22.5, 2.6, 1.8, '#111', 1.2); el(ctx, 2.6, -22.5, 2.6, 1.8, '#111', 1.2); }
  if (id === 'marinaio') { ctx.fillStyle = '#2f5aa8'; ctx.beginPath(); ctx.moveTo(-9, -24); ctx.lineTo(0, -16); ctx.lineTo(9, -24); ctx.closePath(); ctx.fill(); lin(ctx, 1.6); ctx.stroke(); }
  // sciarpetta della squadra (rossa San Giusto, gialla Muja)
  if (id !== 'barista' && id !== 'marinaio') { tondo(ctx, -8, -25.5, 16, 4.5, 2.2); ctx.fillStyle = SCIARPA[team]; ctx.fill(); lin(ctx, 1.6); ctx.stroke(); }
  if (id === 'vecio') { ctx.fillStyle = SCIARPA[team]; ctx.beginPath(); ctx.moveTo(-6, -23); ctx.quadraticCurveTo(-16, -22 + Math.sin(t * 9) * 2, -22, -18 + Math.sin(t * 7) * 3); ctx.lineTo(-19, -15); ctx.quadraticCurveTo(-13, -19, -5, -19); ctx.closePath(); ctx.fill(); lin(ctx, 1.6); ctx.stroke(); }
  // braccia con l'attrezzo
  el(ctx, -10.5, -16, 3.2, 3.2, PELLE, 1.8);
  ctx.save(); ctx.translate(11, -16);
  if (id === 'portual') { tondo(ctx, -1, -8, 11, 13, 3); ctx.fillStyle = '#b5651d'; ctx.fill(); lin(ctx, 1.8); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-1, -3.5); ctx.lineTo(10, -3.5); ctx.moveTo(-1, 1); ctx.lineTo(10, 1); ctx.stroke(); }
  if (id === 'mula') { lin(ctx, 2.4); ctx.strokeStyle = '#8b5a2b'; ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(0, -2); ctx.lineTo(-3, -8); ctx.moveTo(0, -2); ctx.lineTo(3, -8); ctx.stroke(); lin(ctx, 1); ctx.strokeStyle = '#555'; ctx.beginPath(); ctx.moveTo(-3, -8); ctx.quadraticCurveTo(0, -4, 3, -8); ctx.stroke(); }
  if (id === 'barista') { tondo(ctx, -2, -8, 8, 7, 2); ctx.fillStyle = '#fff'; ctx.fill(); lin(ctx, 1.6); ctx.stroke(); ctx.fillStyle = '#5a3015'; ctx.fillRect(-0.8, -7, 5.6, 2); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(1, -11 - Math.sin(t * 4)); ctx.quadraticCurveTo(3, -13, 1, -16); ctx.stroke(); }
  if (id === 'marinaio') { lin(ctx, 2.6); ctx.strokeStyle = '#6c7a89'; ctx.beginPath(); ctx.moveTo(2, -12); ctx.lineTo(2, 4); ctx.moveTo(-3, 0); ctx.quadraticCurveTo(2, 7, 7, 0); ctx.moveTo(-1, -11); ctx.lineTo(5, -11); ctx.stroke(); }
  if (id === 'vecio') { lin(ctx, 2.4); ctx.strokeStyle = '#6b4423'; ctx.beginPath(); ctx.moveTo(2, -6); ctx.lineTo(2, 15); ctx.moveTo(2, -6); ctx.quadraticCurveTo(-2, -9, -3, -5); ctx.stroke(); }
  ctx.restore();
  el(ctx, 10.5, -16, 3.2, 3.2, PELLE, 1.8);
  // testa
  const hy = -36;
  if (id === 'mula') { el(ctx, -11, hy + 2, 3.6, 5, '#8b4a1f', 1.8); el(ctx, 11, hy + 2, 3.6, 5, '#8b4a1f', 1.8); } // codini
  el(ctx, 0, hy, 11.5, 11, PELLE, 2.2);
  el(ctx, -6.5, hy + 4.2, 2.2, 1.4, 'rgba(255,120,120,.55)', 0); el(ctx, 7, hy + 4.2, 2.2, 1.4, 'rgba(255,120,120,.55)', 0);
  occhi(ctx, hy + 0.5, chiusi, ko, id === 'portual' || id === 'vecio' ? 2.2 : 0);
  // bocca
  lin(ctx, 1.6);
  if (ko) { ctx.beginPath(); ctx.moveTo(-3, hy + 6.5); ctx.quadraticCurveTo(-1.5, hy + 5, 0, hy + 6.5); ctx.quadraticCurveTo(1.5, hy + 8, 3, hy + 6.5); ctx.stroke(); }
  else if (id !== 'vecio') { ctx.beginPath(); ctx.arc(0.5, hy + 5, 2.8, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke(); }
  // capelli e cappelli
  if (id === 'portual') { ctx.beginPath(); ctx.ellipse(0, hy - 5, 11.8, 8, 0, Math.PI, 0); ctx.lineTo(11.8, hy - 3); ctx.lineTo(-11.8, hy - 3); ctx.closePath(); ctx.fillStyle = '#1f3c88'; ctx.fill(); lin(ctx, 2); ctx.stroke(); tondo(ctx, -12, hy - 5, 24, 4.5, 2); ctx.fillStyle = '#2f55b5'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(60,40,30,.35)'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(-5 + (i % 5) * 2.6, hy + 7 + Math.floor(i / 5) * 1.8, 0.6, 0, 7); ctx.fill(); } }
  if (id === 'mula') { ctx.beginPath(); ctx.ellipse(0, hy - 4, 11.6, 8, 0, Math.PI, 0); ctx.quadraticCurveTo(4, hy - 6, -2, hy - 2); ctx.quadraticCurveTo(-6, hy - 6, -11.6, hy - 4); ctx.fillStyle = '#8b4a1f'; ctx.fill(); lin(ctx, 2); ctx.stroke();
    ctx.fillStyle = 'rgba(170,90,40,.6)'; for (const [fx, fy] of [[-6, 3], [-4.5, 4.5], [6, 3], [7.5, 4.3]]) { ctx.beginPath(); ctx.arc(fx, hy + fy, 0.7, 0, 7); ctx.fill(); } }
  if (id === 'barista') { ctx.beginPath(); ctx.ellipse(0, hy - 5, 11.6, 7, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#1b1b22'; ctx.fill(); lin(ctx, 2); ctx.stroke();
    ctx.fillStyle = '#1b1b22'; ctx.beginPath(); ctx.moveTo(0, hy + 3.4); ctx.quadraticCurveTo(-4, hy + 2, -6.5, hy + 4.5); ctx.quadraticCurveTo(-3, hy + 4.5, 0, hy + 4.2); ctx.quadraticCurveTo(3, hy + 4.5, 7, hy + 4.5); ctx.quadraticCurveTo(4, hy + 2, 0, hy + 3.4); ctx.fill(); }
  if (id === 'marinaio') { el(ctx, 0, hy - 8, 12, 4, '#fff', 2); ctx.beginPath(); ctx.ellipse(0, hy - 9, 8.5, 6, 0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill(); lin(ctx, 2); ctx.stroke(); tondo(ctx, -8.5, hy - 10.5, 17, 3, 1); ctx.fillStyle = '#2f5aa8'; ctx.fill(); }
  if (id === 'vecio') { ctx.beginPath(); ctx.moveTo(-9, hy + 2); ctx.quadraticCurveTo(-10, hy + 15, 0, hy + 17); ctx.quadraticCurveTo(10, hy + 15, 9, hy + 2); ctx.quadraticCurveTo(0, hy + 7, -9, hy + 2); ctx.fillStyle = '#f2f2f2'; ctx.fill(); lin(ctx, 1.8); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-12.5, hy - 3); ctx.quadraticCurveTo(-8, hy - 14, 4, hy - 12); ctx.quadraticCurveTo(14, hy - 10, 15, hy - 4); ctx.lineTo(9, hy - 4); ctx.lineTo(-12.5, hy - 3); ctx.closePath(); ctx.fillStyle = '#7a7a86'; ctx.fill(); lin(ctx, 2); ctx.stroke(); }
}
function gabbiano(ctx, team, chiusi, ko, t) {
  lin(ctx, 2); ctx.strokeStyle = INK; ctx.fillStyle = '#ffa630';
  for (const lx of [-4, 4]) { ctx.beginPath(); ctx.moveTo(lx, -6); ctx.lineTo(lx, -1); ctx.lineTo(lx + 3.5, 0); ctx.lineTo(lx - 2.5, 0); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  el(ctx, 0, -16, 13, 11.5, '#fdfdfd', 2.2);
  const a = Math.sin(t * 6) * 0.15; ctx.save(); ctx.translate(-6, -16); ctx.rotate(-0.3 + a); el(ctx, 0, 0, 8, 5, '#b9c3cc', 2); ctx.restore();
  tondo(ctx, -8, -25, 16, 4.5, 2.2); ctx.fillStyle = SCIARPA[team]; ctx.fill(); lin(ctx, 1.6); ctx.stroke();
  el(ctx, 2, -33, 9.5, 9, '#fdfdfd', 2.2);
  ctx.beginPath(); ctx.moveTo(9, -33); ctx.lineTo(18, -31); ctx.lineTo(9, -29); ctx.closePath(); ctx.fillStyle = '#ffb703'; ctx.fill(); lin(ctx, 1.8); ctx.stroke();
  ctx.fillStyle = '#e63946'; ctx.beginPath(); ctx.arc(15, -30.6, 1.2, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(-1.5, 0); occhi(ctx, -35, chiusi, ko); ctx.restore();
  ctx.fillStyle = '#1b1b22'; ctx.beginPath(); ctx.moveTo(-6, -39); ctx.lineTo(-1, -42); ctx.lineTo(3, -40); ctx.lineTo(-1, -38.5); ctx.closePath(); ctx.fill(); // ciuffo da pirata
}
function proiettile(ctx, p) {
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.lineWidth = 2.2; ctx.strokeStyle = INK;
  if (p.tipo === 'portual') { tondo(ctx, -8, -9, 16, 18, 4); ctx.fillStyle = '#b5651d'; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-8, -3); ctx.lineTo(8, -3); ctx.moveTo(-8, 3); ctx.lineTo(8, 3); ctx.stroke(); }
  else if (p.tipo === 'mula') { ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fillStyle = '#9aa5b1'; ctx.fill(); ctx.stroke(); }
  else if (p.tipo === 'barista') { tondo(ctx, -6, -6, 12, 11, 3); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke(); ctx.fillStyle = '#5a3015'; ctx.fillRect(-4.5, -4.5, 9, 3); }
  else if (p.tipo === 'gabbian') { ctx.rotate(-p.rot + Math.atan2(p.vy, p.vx)); ctx.beginPath(); ctx.ellipse(0, 0, 10, 6, 0, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffb703'; ctx.beginPath(); ctx.moveTo(9, -1); ctx.lineTo(16, 1); ctx.lineTo(9, 3); ctx.fill(); ctx.stroke(); const ali = Math.sin(p.t * 30) * 6; ctx.beginPath(); ctx.moveTo(-2, -2); ctx.lineTo(-8, -10 - ali); ctx.lineTo(3, -3); ctx.fillStyle = '#e8eef2'; ctx.fill(); ctx.stroke(); }
  else { ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, 8); ctx.moveTo(-8, 3); ctx.quadraticCurveTo(0, 13, 8, 3); ctx.moveTo(-5, -10); ctx.lineTo(5, -10); ctx.stroke(); ctx.strokeStyle = '#8fa7c0'; ctx.lineWidth = 1.5; ctx.stroke(); }
  ctx.restore();
}
function particella(ctx, p) {
  const a = Math.max(0, p.t / p.max);
  if (p.flash) { const r = p.r * (1.2 - a * 0.6); ctx.globalAlpha = a; ctx.fillStyle = '#fff7c2'; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#ffb703'; ctx.stroke(); ctx.globalAlpha = 1; return; }
  ctx.globalAlpha = Math.min(1, a * 1.5);
  if (p.linea) { ctx.strokeStyle = p.col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx * 0.05, p.y); ctx.stroke(); ctx.globalAlpha = 1; return; }
  if (p.stella) { ctx.fillStyle = p.col; ctx.font = '12px system-ui'; ctx.fillText('★', p.x, p.y); ctx.globalAlpha = 1; return; }
  ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (p.fumo ? 1 : 0.6 + a * 0.4), 0, Math.PI * 2); ctx.fillStyle = p.col; ctx.fill();
  if (!p.fumo) { ctx.lineWidth = 1.6; ctx.strokeStyle = INK; ctx.stroke(); }
  ctx.globalAlpha = 1;
}
// il golfo di Trieste: cielo al tramonto, mare, il Faro della Vittoria a sinistra e Miramare a destra
function sfondo(ctx, t, vento) {
  const g = ctx.createLinearGradient(0, -40, 0, GROUND); g.addColorStop(0, '#6ec6ff'); g.addColorStop(0.6, '#bfe6ff'); g.addColorStop(1, '#ffe3b3');
  ctx.fillStyle = g; ctx.fillRect(-400, -900, W + 800, H + 1400);
  ctx.fillStyle = '#fff6c9'; ctx.beginPath(); ctx.arc(W * 0.78, 90, 34, 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,190,80,.6)'; ctx.stroke();
  // nuvole gommose che vanno col vento
  for (let i = 0; i < 4; i++) { const x = ((i * 230 + t * (12 + vento * 25)) % (W + 300) + W + 300) % (W + 300) - 150, y = 50 + (i % 2) * 45;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(42,26,58,.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.arc(x + 22, y - 8, 24, 0, Math.PI * 2); ctx.arc(x + 46, y, 18, 0, Math.PI * 2); ctx.fill(); }
  // mare
  const ym = GROUND - 70; ctx.fillStyle = '#2f9de0'; ctx.fillRect(-200, ym, W + 400, 200);
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2; for (let i = 0; i < 9; i++) { const x = ((i * 97 + t * 20) % (W + 100)) - 50, y = ym + 12 + (i % 3) * 14; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 8, y - 4, x + 16, y); ctx.stroke(); }
  // Faro della Vittoria (sinistra, dietro il castello)
  ctx.save(); ctx.translate(214, ym); ctx.fillStyle = '#e9e2d0'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(-6, -78); ctx.lineTo(6, -78); ctx.lineTo(9, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  tondo(ctx, -9, -90, 18, 12, 3); ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.arc(0, -96, 6, Math.PI, 0); ctx.fillStyle = '#6b8f71'; ctx.fill(); ctx.stroke();
  const l = (Math.sin(t * 2) + 1) / 2; ctx.fillStyle = `rgba(255,240,150,${0.25 + l * 0.3})`; ctx.beginPath(); ctx.moveTo(0, -84); ctx.lineTo(70, -100); ctx.lineTo(70, -70); ctx.closePath(); ctx.fill();
  ctx.restore();
  // Miramare (destra, piccolo e bianco sul mare)
  ctx.save(); ctx.translate(420, ym + 4); ctx.fillStyle = '#fbfbf6'; ctx.strokeStyle = INK; ctx.lineWidth = 2;
  tondo(ctx, -28, -22, 56, 22, 2); ctx.fill(); ctx.stroke(); tondo(ctx, 10, -40, 16, 40, 2); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 4; i++) { ctx.fillStyle = '#9fb6c8'; ctx.fillRect(-22 + i * 9, -15, 4, 7); }
  ctx.restore();
  // colline e terra
  ctx.beginPath(); ctx.moveTo(-200, H + 200); ctx.lineTo(-200, GROUND);
  for (let x = -200; x <= W + 200; x += 10) ctx.lineTo(x, groundY(x));
  ctx.lineTo(W + 200, H + 200); ctx.closePath();
  const gt = ctx.createLinearGradient(0, GROUND - 50, 0, H); gt.addColorStop(0, '#7ee06b'); gt.addColorStop(0.12, '#4fbf4f'); gt.addColorStop(0.13, '#c48a55'); gt.addColorStop(1, '#8a5a35');
  ctx.fillStyle = gt; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke();
  // masegni sotto
  ctx.strokeStyle = 'rgba(42,26,58,.25)'; ctx.lineWidth = 1.5; for (let x = -10; x < W; x += 36) for (let y = GROUND + 16; y < H; y += 22) { tondo(ctx, x + ((y / 22) % 2) * 18, y, 32, 18, 5); ctx.stroke(); }
}
export { EROI, PRESET, eroe, ROWS, COLS, suono };

// ⛰️ «Le Grotte del Carso» — avventura alla vecchia maniera con le meccaniche di AD&D (Intellivision, 1982), idea di Gabriele K.
// Nome, mappa e disegni sono nostri (quel gioco non ha licenza aperta): si rifà solo il modo di giocare.
// Sulla mappa guidi la spedizione verso il Monte Nuvoloso; fiume, bosco e cancello si passano solo con barca, ascia e chiave,
// che si trovano nelle grotte. Le grotte sono labirinti bui: vedi solo vicino a te, i mostri ti cercano, tiri frecce nelle 4 direzioni.
// Hai 3 avventurieri. Nel Monte Nuvoloso ci sono le due metà della Corona del Carso, custodite dal drago.
const W = 240, H = 176;
const rnd = (n) => Math.floor(Math.random() * n);
let AC = null;
const ac = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch { return null; } };
const bip = (f, d = 0.06, v = 0.05, tipo = 'square', f2 = null) => { const a = ac(); if (!a) return; const o = a.createOscillator(), g = a.createGain(); o.type = tipo; o.frequency.setValueAtTime(f, a.currentTime); if (f2) o.frequency.exponentialRampToValueAtTime(f2, a.currentTime + d); g.gain.setValueAtTime(v, a.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + d); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + d + 0.02); };

// 🎵 «Greensleeves» (melodia tradizionale inglese, libera) col suono a 8 bit: suona nel titolo e sulla mappa; nelle grotte c'è silenzio (come nell'originale)
const GREEN = [[69, 1], [72, 2], [74, 1], [76, 1.5], [77, 0.5], [76, 1], [74, 2], [71, 1], [67, 1.5], [69, 0.5], [71, 1], [72, 2], [69, 1], [69, 1.5], [68, 0.5], [69, 1], [71, 2], [68, 1], [64, 2],
  [69, 1], [72, 2], [74, 1], [76, 1.5], [77, 0.5], [76, 1], [74, 2], [71, 1], [67, 1.5], [69, 0.5], [71, 1], [72, 1.5], [71, 0.5], [69, 1], [68, 1.5], [66, 0.5], [68, 1], [69, 3]];
const BASSO = [45, 48, 43, 40, 45, 45, 40, 45, 45, 48, 43, 40, 45, 40, 45];
const NF = (n) => 440 * Math.pow(2, (n - 69) / 12);
const VIVE = new Set();
function nota(f, t, d, v, tipo) { const a = ac(); if (!a) return; const o = a.createOscillator(), g = a.createGain(); o.type = tipo; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.setValueAtTime(v, t + d * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + 0.02); VIVE.add(o); o.onended = () => VIVE.delete(o); }
function suonaGreen(stop) {
  const a = ac(); if (!a) return () => {};
  let fermo = false, timer = null;
  const giro = () => {
    if (fermo || stop()) return;
    const u = 0.24; let t = a.currentTime + 0.1, tot = 0;
    for (const [n, d] of GREEN) { nota(NF(n), t, d * u * 0.95, 0.035, 'square'); t += d * u; tot += d * u; }
    BASSO.forEach((b, i) => nota(NF(b), a.currentTime + 0.1 + u + i * 3 * u, 3 * u * 0.9, 0.05, 'triangle'));
    timer = setTimeout(giro, (tot + 1.5) * 1000);
  };
  giro();
  return () => { fermo = true; clearTimeout(timer); VIVE.forEach((o) => { try { o.stop(); } catch {} }); VIVE.clear(); };
}
// 🗺️ mappa: . prato · ^ monte (grotta) · M Monte Nuvoloso · ~ fiume (barca) · T bosco (ascia) · | cancello (chiave) · C casa (partenza)
const MAPPA = [
  '..........~...|....',
  '.C...^....~...|.M..',
  '.....T....~...|....',
  '..^..T..^.~.^.|....',
  '.....T....~...|.^..',
  '..^..T....~...|....',
  '.....T..^.~...|....',
];
// cosa c'è in ogni grotta, nell'ordine in cui si scoprono (le prime 3 danno barca, ascia, chiave; le altre frecce e tesori)
const PREMI = ['ascia', 'barca', 'chiave', 'frecce', 'frecce', 'tesoro'];
const ICO = { barca: '⛵', ascia: '🪓', chiave: '🗝️', frecce: '🏹', tesoro: '💰', corona1: '👑', corona2: '👑' };
const NOMI = { barca: 'la barca', ascia: "l'ascia", chiave: 'la chiave', frecce: 'altre frecce', tesoro: 'un tesoro', corona1: 'metà corona', corona2: "l'altra metà della corona" };
const MOSTRI = { pip: { c: '#c56bff', v: 0.9, hp: 1, p: 50, n: 'pipistrel' }, bisa: { c: '#4cd964', v: 0.35, hp: 1, p: 30, n: 'bisa' }, ragno: { c: '#ff6a5c', v: 0.55, hp: 1, p: 60, n: 'ragno' },
  ratto: { c: '#b0b0b0', v: 0.6, hp: 1, p: 40, n: 'pantegana' }, orco: { c: '#ffd23f', v: 0.45, hp: 2, p: 150, n: 'orco' }, drago: { c: '#ff3030', v: 0.5, hp: 4, p: 500, n: 'drago' } };

export function startGrotte({ best = 0, onEnd, onClose }) {
  const root = document.createElement('div'); root.className = 'crs-root';
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
  const b = (cls, t) => { const x = document.createElement('button'); x.className = 'crs-t ' + cls; x.textContent = t; return x; };
  const bMus = b('mus', '🎵'), bSu = b('su', '▲'), bGiu = b('giu', '▼'), bSx = b('sx', '◀'), bDx = b('dx', '▶'), bTira = b('tira', '🏹'), bX = b('x topo-x', '✕');
  const croce = document.createElement('div'); croce.className = 'crs-croce'; croce.append(bSu, bSx, bDx, bGiu);
  const pad = document.createElement('div'); pad.className = 'crs-pad'; pad.append(croce, bTira);
  root.append(bX, bMus, cv, pad); document.body.append(root);
  const K = { su: 0, giu: 0, sx: 0, dx: 0, tira: 0 };
  const tieni = (el, k) => { const on = (e) => { e.preventDefault(); K[k] = 1; el.classList.add('on'); ac(); }, off = (e) => { e.preventDefault(); K[k] = 0; el.classList.remove('on'); };
    el.addEventListener('pointerdown', on); el.addEventListener('pointerup', off); el.addEventListener('pointercancel', off); el.addEventListener('pointerleave', off); };
  tieni(bSu, 'su'); tieni(bGiu, 'giu'); tieni(bSx, 'sx'); tieni(bDx, 'dx'); tieni(bTira, 'tira');
  const kd = (e) => { const k = { ArrowUp: 'su', ArrowDown: 'giu', ArrowLeft: 'sx', ArrowRight: 'dx', ' ': 'tira', w: 'su', s: 'giu', a: 'sx', d: 'dx' }[e.key]; if (k) { K[k] = e.type === 'keydown' ? 1 : 0; e.preventDefault(); ac(); } };
  addEventListener('keydown', kd); addEventListener('keyup', kd);

  let musicaOn = (() => { try { return localStorage.getItem('grotte-musica') !== '0'; } catch { return true; } })(), fermaMusica = () => {}, suona = false;
  bMus.textContent = musicaOn ? '🎵' : '🔇';
  const musica = () => { const vuole = musicaOn && (fase === 'titolo' || fase === 'mappa' || fase === 'fine'); if (vuole && !suona) { suona = true; fermaMusica = suonaGreen(() => !(musicaOn && (fase === 'titolo' || fase === 'mappa' || fase === 'fine'))); } else if (!vuole && suona) { suona = false; fermaMusica(); } };
  bMus.onclick = () => { musicaOn = !musicaOn; try { localStorage.setItem('grotte-musica', musicaOn ? '1' : '0'); } catch {} bMus.textContent = musicaOn ? '🎵' : '🔇'; ac(); musica(); };
  addEventListener('pointerdown', function primo() { removeEventListener('pointerdown', primo); ac(); musica(); });
  // stato
  let fase = 'titolo', frame = 0, vite, frecce, punti, zaino, fatti, mx, my, msg = '', tMsg = 0, grotta = null, premioIdx = 0, attesaTasto = true, coolMappa = 0;
  function nuova() { vite = 3; frecce = 12; punti = 0; zaino = new Set(); fatti = new Set(); premioIdx = 0; mx = 1; my = 1; fase = 'mappa'; dice('Cerca barca, ascia e chiave nei monti!', 260); }
  const dice = (t, n = 150) => { msg = t; tMsg = n; };
  const cella = (x, y) => (y < 0 || y >= MAPPA.length || x < 0 || x >= MAPPA[0].length) ? '#' : MAPPA[y][x];

  // —— mappa ——
  function passoMappa() {
    if (coolMappa > 0) { coolMappa--; return; }
    const dx = K.dx - K.sx, dy = K.giu - K.su; if (!dx && !dy) return;
    const nx = mx + (dx ? dx : 0), ny = my + (dx ? 0 : dy), ch = cella(nx, ny);
    coolMappa = 10;
    if (ch === '#') return;
    if (ch === '~' && !zaino.has('barca')) return dice('Il fiume è troppo largo: serve una barca ⛵'), bip(150, 0.1);
    if (ch === 'T' && !zaino.has('ascia')) return dice('Il bosco è troppo fitto: serve un\'ascia 🪓'), bip(150, 0.1);
    if (ch === '|' && !zaino.has('chiave')) return dice('Il cancello è chiuso: serve la chiave 🗝️'), bip(150, 0.1);
    mx = nx; my = ny; bip(400, 0.03, 0.03);
    if (ch === '^' && !fatti.has(`${mx},${my}`)) entraGrotta(false);
    else if (ch === '^') dice('Questa grotta l\'hai già esplorata.');
    else if (ch === 'M') entraGrotta(true);
  }

  // —— grotte: labirinto generato al momento ——
  function entraGrotta(finale) {
    const CW = 14, CH = 8, GW = CW * 2 + 1, GH = CH * 2 + 1;
    const g = Array.from({ length: GH }, () => Array(GW).fill(1));
    const vis = new Set(), pila = [[0, 0]]; vis.add('0,0'); g[1][1] = 0;
    while (pila.length) {
      const [x, y] = pila[pila.length - 1];
      const v = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, bb]) => [x + a, y + bb]).filter(([a, bb]) => a >= 0 && bb >= 0 && a < CW && bb < CH && !vis.has(`${a},${bb}`));
      if (!v.length) { pila.pop(); continue; }
      const [nx, ny] = v[rnd(v.length)]; vis.add(`${nx},${ny}`); g[y * 2 + 1 + (ny - y)][x * 2 + 1 + (nx - x)] = 0; g[ny * 2 + 1][nx * 2 + 1] = 0; pila.push([nx, ny]);
    }
    // qualche passaggio in più, così non è solo un corridoio
    for (let i = 0; i < 22; i++) { const x = 1 + rnd(GW - 2), y = 1 + rnd(GH - 2); if (g[y][x] && ((g[y][x - 1] === 0 && g[y][x + 1] === 0) || (g[y - 1][x] === 0 && g[y + 1][x] === 0))) g[y][x] = 0; }
    // il premio sta nella cella più lontana dall'ingresso
    const dist = Array.from({ length: GH }, () => Array(GW).fill(-1)); dist[1][1] = 0; const q = [[1, 1]]; let lont = [1, 1];
    while (q.length) { const [x, y] = q.shift(); for (const [a, bb] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + a, ny = y + bb; if (!g[ny][nx] && dist[ny][nx] < 0) { dist[ny][nx] = dist[y][x] + 1; q.push([nx, ny]); if (dist[ny][nx] > dist[lont[1]][lont[0]]) lont = [nx, ny]; } } }
    const oggetti = [];
    if (finale) {
      oggetti.push({ x: lont[0], y: lont[1], tipo: zaino.has('corona1') ? 'corona2' : 'corona1' });
    } else oggetti.push({ x: lont[0], y: lont[1], tipo: PREMI[Math.min(premioIdx, PREMI.length - 1)] });
    // frecce sparse
    for (let i = 0; i < 2; i++) { let x, y; do { x = 1 + rnd(GW - 2); y = 1 + rnd(GH - 2); } while (g[y][x] || dist[y][x] < 8); oggetti.push({ x, y, tipo: 'faretra' }); }
    const tipi = finale ? ['orco', 'drago', 'pip', 'ragno', 'orco'] : [['pip', 'bisa', 'ratto'], ['ragno', 'pip', 'bisa', 'ratto'], ['ragno', 'orco', 'pip', 'bisa']][Math.min(2, fatti.size >> 1)];
    const mostri = [];
    for (const t of tipi) { let x, y; do { x = 1 + rnd(GW - 2); y = 1 + rnd(GH - 2); } while (g[y][x] || dist[y][x] < 10); mostri.push({ t, x: x * 8, y: y * 8, hp: MOSTRI[t].hp, dir: [1, 0], cool: 0 }); }
    if (finale) { const d = mostri.find((m) => m.t === 'drago'); d.x = lont[0] * 8; d.y = lont[1] * 8; d.guardia = true; }
    grotta = { g, GW, GH, finale, oggetti, mostri, visto: Array.from({ length: GH }, () => Array(GW).fill(false)), px: 8, py: 8, dir: [1, 0], frecceVolo: [], inv: 60, preso: false };
    fase = 'grotta'; dice(finale ? 'Monte Nuvoloso: si sente il drago russare…' : 'Trova il tesoro e torna all\'uscita!', 200);
    bip(120, 0.6, 0.06, 'triangle', 60);
  }
  const muro = (x, y) => { const G = grotta; const tx = Math.floor(x / 8), ty = Math.floor(y / 8); return tx < 0 || ty < 0 || tx >= G.GW || ty >= G.GH || G.g[ty][tx] === 1; };
  const libero = (x, y) => !muro(x + 1, y + 1) && !muro(x + 6, y + 1) && !muro(x + 1, y + 6) && !muro(x + 6, y + 6);
  function passoGrotta() {
    const G = grotta;
    const dx = K.dx - K.sx, dy = K.giu - K.su;
    if (dx || dy) { G.dir = dx ? [dx, 0] : [0, dy]; const v = 0.8;
      if (dx && libero(G.px + dx * v, G.py)) G.px += dx * v; else if (dx) { const ay = Math.round(G.py / 8) * 8; if (Math.abs(ay - G.py) < 4 && libero(G.px + dx * v, ay)) { G.py += Math.sign(ay - G.py) * 0.5; } }
      if (dy && libero(G.px, G.py + dy * v)) G.py += dy * v; else if (dy) { const ax = Math.round(G.px / 8) * 8; if (Math.abs(ax - G.px) < 4 && libero(ax, G.py + dy * v)) { G.px += Math.sign(ax - G.px) * 0.5; } }
    }
    // la lanterna: si vede (e si ricorda) solo vicino
    const cx = Math.floor((G.px + 4) / 8), cy = Math.floor((G.py + 4) / 8);
    for (let y = cy - 3; y <= cy + 3; y++) for (let x = cx - 3; x <= cx + 3; x++) if (y >= 0 && x >= 0 && y < G.GH && x < G.GW && Math.hypot(x - cx, y - cy) < 3.6) G.visto[y][x] = true;
    // frecce
    if (K.tira && !G.tiro) { G.tiro = 1; if (frecce > 0) { frecce--; G.frecceVolo.push({ x: G.px + 3, y: G.py + 3, d: [...G.dir] }); bip(900, 0.08, 0.04, 'sawtooth', 300); } else dice('Niente frecce! 🏹'); }
    if (!K.tira) G.tiro = 0;
    for (const f of G.frecceVolo) { for (let s = 0; s < 3 && !f.via; s++) { f.x += f.d[0] * 1.2; f.y += f.d[1] * 1.2; if (muro(f.x, f.y)) f.via = true;
      for (const m of G.mostri) if (!m.morto && Math.abs(f.x - (m.x + 4)) < 5 && Math.abs(f.y - (m.y + 4)) < 5) { f.via = true; if (--m.hp <= 0) { m.morto = true; punti += MOSTRI[m.t].p; bip(300, 0.2, 0.06, 'square', 80); dice(`Preso: ${MOSTRI[m.t].n}! +${MOSTRI[m.t].p}`); } else bip(500, 0.05); } } }
    G.frecceVolo = G.frecceVolo.filter((f) => !f.via);
    // mostri: se ti sentono vengono verso di te, sennò girano
    if (G.inv) G.inv--;
    for (const m of G.mostri) { if (m.morto) continue; const M = MOSTRI[m.t];
      const d = Math.hypot(m.x - G.px, m.y - G.py), segue = d < (m.guardia ? 40 : 70);
      if (m.t === 'pip' && frame % 20 === 0) m.dir = [[1, 0], [-1, 0], [0, 1], [0, -1]][rnd(4)];
      else if (segue && frame % 8 === 0) { const ax = Math.sign(G.px - m.x), ay = Math.sign(G.py - m.y); m.dir = (Math.abs(G.px - m.x) > Math.abs(G.py - m.y) && libero(m.x + ax * 2, m.y)) || !libero(m.x, m.y + ay * 2) ? [ax, 0] : [0, ay]; }
      const nx = m.x + m.dir[0] * M.v, ny = m.y + m.dir[1] * M.v;
      if (libero(nx, ny)) { m.x = nx; m.y = ny; } else { m.dir = [[1, 0], [-1, 0], [0, 1], [0, -1]][rnd(4)]; const ax = Math.round(m.x / 8) * 8, ay = Math.round(m.y / 8) * 8; m.x += Math.sign(ax - m.x) * 0.5; m.y += Math.sign(ay - m.y) * 0.5; }
      if (segue && frame % 50 === 0) bip(m.t === 'drago' ? 70 : 180 + rnd(80), 0.15, 0.03, 'triangle');
      if (!G.inv && d < 6) return colpito(m);
    }
    // oggetti
    for (const o of G.oggetti) if (!o.preso && Math.abs(o.x * 8 - G.px) < 6 && Math.abs(o.y * 8 - G.py) < 6) {
      o.preso = true; bip(800, 0.1, 0.05); bip(1200, 0.15, 0.05);
      if (o.tipo === 'faretra') { frecce += 4; dice('+4 frecce 🏹'); continue; }
      if (o.tipo === 'frecce') { frecce += 8; punti += 100; } else if (o.tipo === 'tesoro') punti += 500; else { zaino.add(o.tipo); punti += 300; }
      G.preso = o.tipo; dice(`Hai trovato ${NOMI[o.tipo]} ${ICO[o.tipo]}! Torna all'uscita.`, 220);
    }
    // uscita (l'angolo in alto a sinistra)
    if (G.px > 40 || G.py > 40) G.lontano = true;
    if (G.px < 10 && G.py < 10 && G.lontano) esci();
  }
  function colpito(m) {
    vite--; bip(200, 0.5, 0.08, 'sawtooth', 50); navigator.vibrate?.(200);
    if (vite <= 0) return fine(false);
    dice(`Il ${MOSTRI[m.t].n} ti ha preso! Restano ${vite} avventurieri.`, 200);
    grotta.px = 8; grotta.py = 8; grotta.inv = 120;
  }
  function esci() {
    const G = grotta;
    if (!G.preso) { fase = 'mappa'; grotta = null; coolMappa = 20; return dice('Sei uscito senza il tesoro: la grotta ti aspetta.'); }
    if (!G.finale) { fatti.add(`${mx},${my}`); premioIdx++; }
    if (G.finale && zaino.has('corona1') && zaino.has('corona2')) return fine(true);
    fase = 'mappa'; grotta = null; coolMappa = 20;
    dice(zaino.has('corona1') && !zaino.has('corona2') ? 'Metà corona! L\'altra metà è ancora nel Monte Nuvoloso.' : 'Fuori dalla grotta. Avanti!', 200);
  }
  function fine(vinto) { fase = 'fine'; if (vinto) punti += 3000 + vite * 500; if (punti > best) best = punti; onEnd?.(punti, vinto); dice(vinto ? 'La Corona del Carso è tua!' : 'La spedizione è finita…', 9999); bip(vinto ? 880 : 110, 0.8, 0.06, 'triangle', vinto ? 1760 : 55); }

  // —— disegno ——
  function disegna() {
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.textAlign = 'center';
    if (fase === 'titolo') {
      c.fillStyle = '#7dffcf'; c.font = 'bold 18px monospace'; c.fillText('LE GROTTE', W / 2, 40); c.fillText('DEL CARSO', W / 2, 60);
      c.font = '20px serif'; c.fillText('⛰️🏹👑', W / 2, 92); c.fillStyle = '#fff'; c.font = '8px monospace';
      ['Trova barca, ascia e chiave nelle grotte,', 'poi entra nel Monte Nuvoloso', 'e riporta la Corona del Carso.'].forEach((t, i) => c.fillText(t, W / 2, 112 + i * 11));
      c.fillStyle = frame % 40 < 25 ? '#ffd23f' : '#000'; c.font = 'bold 9px monospace'; c.fillText('TOCCA 🏹 PER PARTIRE', W / 2, 158); c.fillStyle = '#777'; c.font = '7px monospace'; c.fillText(`Record ${best}`, W / 2, 170); return;
    }
    if (fase === 'grotta' || (fase === 'fine' && grotta)) disegnaGrotta(); else disegnaMappa();
    c.fillStyle = '#111'; c.fillRect(0, H - 22, W, 22); c.fillStyle = '#fff'; c.font = '8px monospace'; c.textAlign = 'left';
    c.fillText(`🧝x${Math.max(0, vite)} 🏹${frecce} ${[...zaino].map((z) => ICO[z]).join('')}`, 4, H - 12);
    c.textAlign = 'right'; c.fillText(`${punti}`, W - 4, H - 12);
    if (tMsg) { c.textAlign = 'center'; c.fillStyle = '#ffd23f'; c.font = '7px monospace'; c.fillText(msg, W / 2, H - 2, W - 6); }
    if (fase === 'fine') { c.fillStyle = 'rgba(0,0,0,.7)'; c.fillRect(20, 50, W - 40, 60); c.textAlign = 'center'; c.fillStyle = '#7dffcf'; c.font = 'bold 11px monospace'; c.fillText(msg, W / 2, 74); c.fillStyle = '#fff'; c.font = '8px monospace'; c.fillText(`${punti} punti · tocca 🏹 per rigiocare`, W / 2, 94); }
  }
  function disegnaMappa() {
    const S = 12, ox = (W - MAPPA[0].length * S) / 2, oy = 20;
    c.fillStyle = '#7dffcf'; c.font = 'bold 9px monospace'; c.fillText('IL CARSO', W / 2, 12);
    MAPPA.forEach((row, y) => [...row].forEach((ch, x) => {
      const X = ox + x * S, Y = oy + y * S;
      c.fillStyle = '#1d4a1d'; c.fillRect(X, Y, S, S);
      if (ch === '~') { c.fillStyle = '#1f63d6'; c.fillRect(X, Y, S, S); c.fillStyle = '#8fd3ff'; c.fillRect(X + ((frame >> 3) + y) % S, Y + 5, 3, 1); }
      if (ch === 'T') { c.fillStyle = '#0a3a0a'; c.fillRect(X, Y, S, S); c.fillStyle = '#2a8a2a'; c.beginPath(); c.moveTo(X + 6, Y + 1); c.lineTo(X + 11, Y + 10); c.lineTo(X + 1, Y + 10); c.fill(); }
      if (ch === '|') { c.fillStyle = '#8a6a2a'; for (let i = 1; i < S; i += 3) c.fillRect(X + i, Y, 1, S); c.fillRect(X, Y + 3, S, 1); }
      if (ch === '^' || ch === 'M') { c.fillStyle = ch === 'M' ? '#aaa' : fatti.has(`${x},${y}`) ? '#5a4a3a' : '#a0703a'; c.beginPath(); c.moveTo(X + 6, Y + 1); c.lineTo(X + 12, Y + 12); c.lineTo(X, Y + 12); c.fill();
        if (ch === 'M') { c.fillStyle = '#ddd'; c.beginPath(); c.arc(X + 4, Y + 3, 3, 0, 7); c.arc(X + 8, Y + 2, 3, 0, 7); c.fill(); } }
      if (ch === 'C') { c.fillStyle = '#ffd23f'; c.fillRect(X + 2, Y + 5, 8, 6); c.fillStyle = '#c0392b'; c.beginPath(); c.moveTo(X + 1, Y + 6); c.lineTo(X + 6, Y + 1); c.lineTo(X + 11, Y + 6); c.fill(); }
    }));
    // la spedizione
    const X = ox + mx * S, Y = oy + my * S; c.fillStyle = frame % 30 < 20 ? '#fff' : '#ffd23f'; c.fillRect(X + 3, Y + 2, 6, 8); c.fillStyle = '#000'; c.fillRect(X + 4, Y + 4, 1, 1); c.fillRect(X + 7, Y + 4, 1, 1);
    c.fillStyle = '#ccc'; c.font = '7px monospace'; c.fillText('Frecce: muoviti · Entra nei monti marroni', W / 2, oy + MAPPA.length * S + 12);
  }
  function disegnaGrotta() {
    const G = grotta, ox = Math.floor((W - G.GW * 8) / 2), oy = 6;
    for (let y = 0; y < G.GH; y++) for (let x = 0; x < G.GW; x++) {
      if (!G.visto[y][x]) continue;
      const vicino = Math.hypot(x * 8 - G.px, y * 8 - G.py) < 30;
      if (G.g[y][x]) { c.fillStyle = vicino ? '#8a5a2a' : '#3a2a1a'; c.fillRect(ox + x * 8, oy + y * 8, 8, 8); c.fillStyle = vicino ? '#a0703a' : '#4a3a2a'; c.fillRect(ox + x * 8, oy + y * 8, 8, 1); }
      else if (vicino) { c.fillStyle = '#141008'; c.fillRect(ox + x * 8, oy + y * 8, 8, 8); }
    }
    c.fillStyle = '#7dffcf'; c.fillRect(ox + 8, oy + 8, 8, 1); // uscita
    const vede = (x, y) => Math.hypot(x - G.px, y - G.py) < 30;
    c.font = '8px serif'; c.textAlign = 'center';
    for (const o of G.oggetti) if (!o.preso && (vede(o.x * 8, o.y * 8) || G.visto[o.y][o.x] && o.tipo !== 'faretra')) c.fillText(o.tipo === 'faretra' ? '🏹' : ICO[o.tipo], ox + o.x * 8 + 4, oy + o.y * 8 + 7);
    for (const m of G.mostri) if (!m.morto && vede(m.x, m.y)) { const M = MOSTRI[m.t], X = ox + m.x, Y = oy + m.y; c.fillStyle = M.c;
      if (m.t === 'pip') { const a = frame % 10 < 5; c.fillRect(X + 3, Y + 3, 2, 2); c.fillRect(X, Y + (a ? 1 : 4), 3, 2); c.fillRect(X + 5, Y + (a ? 1 : 4), 3, 2); }
      else if (m.t === 'bisa') { for (let i = 0; i < 4; i++) c.fillRect(X + i * 2, Y + 4 + ((i + (frame >> 3)) % 2), 2, 2); }
      else if (m.t === 'drago') { c.fillRect(X - 2, Y, 12, 8); c.fillStyle = '#ffd23f'; c.fillRect(X + 7, Y + 2, 2, 2); if (frame % 40 < 10) { c.fillStyle = '#ff9d00'; c.fillRect(X + 10, Y + 3, 4, 2); } }
      else { c.fillRect(X + 1, Y + 1, 6, 6); c.fillStyle = '#000'; c.fillRect(X + 2, Y + 3, 1, 1); c.fillRect(X + 5, Y + 3, 1, 1); } }
    c.fillStyle = '#fff'; for (const f of G.frecceVolo) c.fillRect(ox + f.x - 1, oy + f.y - 1, 2 + Math.abs(f.d[0]) * 3, 2 + Math.abs(f.d[1]) * 3);
    if (!G.inv || frame % 8 < 5) { const X = ox + G.px, Y = oy + G.py; c.fillStyle = '#7dff8a'; c.fillRect(X + 2, Y, 4, 3); c.fillStyle = '#ffd9b8'; c.fillRect(X + 2, Y + 1, 4, 2); c.fillStyle = '#2a8a2a'; c.fillRect(X + 1, Y + 3, 6, 4); c.fillStyle = '#8a5a2a'; c.fillRect(X + 1, Y + 7, 2, 1); c.fillRect(X + 5, Y + 7, 2, 1); }
  }
  // ciclo
  let raf, acc = 0, prima = performance.now(), tiraPrima = 0;
  function loop(t) {
    raf = requestAnimationFrame(loop); acc += Math.min(100, t - prima); prima = t;
    while (acc >= 1000 / 60) { acc -= 1000 / 60; frame++; if (tMsg && tMsg < 9999) tMsg--;
      if (fase === 'mappa') passoMappa(); else if (fase === 'grotta') passoGrotta();
      else if (K.tira && !tiraPrima) nuova();
      tiraPrima = K.tira; }
    if (frame % 30 === 0) musica();
    disegna();
  }
  raf = requestAnimationFrame(loop);
  function chiudi() { cancelAnimationFrame(raf); musicaOn = false; fermaMusica(); removeEventListener('keydown', kd); removeEventListener('keyup', kd); root.remove(); onClose?.(); }
  bX.onclick = chiudi;
  return { root, chiudi };
}

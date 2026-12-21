// 🦖 «Ponzi da Sauro» — platform a schermate fisse con le meccaniche di Jet Set Willy 2 (idea chiesta a Kamy):
// giri per la casa stanza dopo stanza, raccogli tutti gli oggetti che luccicano, eviti i guardiani e i pericoli,
// salti sempre con lo stesso arco (in aria non cambi direzione), una caduta troppo alta è fatale, le scale si salgono camminando.
// Grafica e stanze sono nostre (a tema Trieste). Musica del titolo: «Per Elisa» di Beethoven (libera), suonata dal telefono.
// Le stanze sono state generate e controllate con un programma: ogni oggetto è raggiungibile.
const STANZE = {"soffitta":{"n":"La Soffitta","pos":[0,0],"rows":["################################","#  *                           #","#         * X                  #","# ----   >>>>>>    ----   ---- #","#                              #","#                              #","#  ---   ---  ---    ---   --- #","#                           *  #","#           *                  #","# ------  ------   ---    ---- #","#         *                    #","#                              #","#  ---   ---   ------   ------  ","#                               ","#                               ","####   #########################"]},"faro":{"n":"El Faro","pos":[1,0],"rows":["################################","#                              #","#       *        *             #","#   ------    -----   ------   #","#                              #","#                 X            #","#   ---  ----   ----    -----  #","#                              #","#  * X                         #","# >>>>>>  -----  -----  ----   #","#    *                   *     #","#                              #","   ----    ----  -----  ---     ","                                ","                                ","##########################   ###"]},"tetti":{"n":"Sui Copi","pos":[2,0],"rows":["################################","#                              #","#   *                          #","#  ------  ---   ---   ---     #","#                              #","#   *        *                 #","#  -----   -----   -----   --- #","#                              #","#   *                          #","#  ---    ---  ----  ----      #","#    *                         #","#                       X      #","  ------    -----    ------    #","                               #","                               #","######################   #######"]},"letto":{"n":"Camera de Sauro","pos":[0,1],"rows":["####   ###################  /###","#                          /   #","#            *     X      /    #","#  -----   ----  ----    /     #","#                       /  *   #","#   *      *           /       #","# -----  -----        /  ----- #","#                    /         #","#     *             /          #","#    ---           /           #","#                 /            #","#                /             #","#     ----      /  <<<<<  ----  ","# BB           /                ","# BB          /                 ","########################   #####"]},"salon":{"n":"El Salon","pos":[1,1],"rows":["###\\  ####################   ###","#   \\                          #","#    \\                         #","#     \\     ------       ----- #","#      \\             *         #","#       \\                      #","#        \\          ---  ----- #","#         \\         *          #","#          \\                *  #","# ---       \\     ----    ---- #","#    *       \\                 #","#   *         \\                #","  ------       \\          ----  ","                \\               ","                 \\              ","################################"]},"molo":{"n":"Molo Audace","pos":[2,1],"rows":["######################   #######","#                           *  #","#                              #","#   -----  ------    --------- #","#                              #","#                              #","#    ----  ------    ------    #","#             *                #","#        *     X       X       #","#    ------  -----   ----      #","#                              #","#   *                  *       #","  <<<<<    ---  ---   ----     #","                               #","                               #","########   #####################"]},"cantina":{"n":"La Cantina","pos":[0,2],"rows":["########################   #####","#                *             #","#               X              #","#     -----  ------    -----   #","#                         *    #","#                              #","#  ---    ---   <<<<<    ----- #","#  *          *                #","#                      *       #","# ------    ----    ------     #","#                              #","#                              #","#     ---   ----    -----       ","#                               ","#                               ","################################"]},"bunker":{"n":"Bunker de Opicina","pos":[1,2],"rows":["##########################  /###","#                          /   #","#      *     *            /    #","#     ----  ----         /     #","#                       /      #","#    X                 /       #","# ------    ------    /        #","#  *                 /         #","#                   /          #","# ----   -----     /  ---  --- #","#                 /*        *  #","#                /          X  #","    -----       / ----    ----  ","               /                ","              /                 ","################################"]},"osmiza":{"n":"Osmiza de Sauro","pos":[2,2],"rows":["###\\  ##   #####################","#   \\                          #","#    \\                         #","#     \\-----    ---    -----   #","#     *\\                       #","#       \\              X       #","#    --- \\           ----      #","#         \\                *   #","#      *   \\                *  #","#   -----   \\      ---    ---- #","#            \\                 #","#             \\        *       #","    ----       \\     <<<<<     #","                \\              #","                 \\             #","################################"]}};
const W = 256, HR = 128, HUD = 40, T = 8;
const PAL = { soffitta: ['#d7a24a', '#6b4a1a'], faro: ['#4cd1ff', '#1a4a6b'], tetti: ['#ff6a5c', '#6b1a1a'], letto: ['#c56bff', '#3a1a6b'], salon: ['#ffd23f', '#6b5a00'],
  molo: ['#4cd964', '#1a5a2a'], cantina: ['#b0b0b0', '#3a3a3a'], bunker: ['#7dffcf', '#0f4a3a'], osmiza: ['#ff9f3f', '#6b3a00'] };
// sprite 8×16 ("1" = pieno): il sauro in due passi, e i guardiani
const SPR = (rows) => rows.map((r) => [...r].map((c) => c === '1'));
const SAURO = [SPR(['00011100', '00111110', '00110110', '00111111', '00111110', '00011100', '10111100', '11111110', '01111111', '00111101', '00111100', '00111100', '00100100', '00100100', '00100100', '01100110']),
  SPR(['00011100', '00111110', '00110110', '00111111', '00111110', '00011100', '10111100', '11111110', '01111111', '00111101', '00111100', '00111100', '00011000', '00100100', '01000010', '11000011'])];
const GUARD = {
  gabbiano: [SPR(['00000000', '00000000', '11000011', '01100110', '00111100', '00011000', '00111100', '01111110', '00011000', '00011000', '00000000', '00000000', '00000000', '00000000', '00000000', '00000000']),
    SPR(['00000000', '00000000', '00000000', '00000000', '00011000', '00011000', '01111110', '11111111', '10011001', '00011000', '00000000', '00000000', '00000000', '00000000', '00000000', '00000000'])],
  granzo: [SPR(['00000000', '00000000', '00000000', '00000000', '00000000', '00000000', '00000000', '01000010', '11100111', '01111110', '11111111', '00111100', '01111110', '10100101', '10000001', '00000000']),
    SPR(['00000000', '00000000', '00000000', '00000000', '00000000', '00000000', '01000010', '11100111', '01111110', '11111111', '00111100', '01111110', '01011010', '01000010', '01000010', '00000000'])],
  bora: [SPR(['00000000', '00111000', '01111100', '11111110', '11111111', '01111110', '00000000', '11110000', '00111100', '00001110', '00000000', '01111000', '00011110', '00000111', '00000000', '00000000']),
    SPR(['00000000', '00011100', '00111110', '01111111', '11111111', '01111110', '00000000', '00111100', '11110000', '01110000', '00000000', '00011110', '01111000', '11100000', '00000000', '00000000'])],
  bottiglia: [SPR(['00011000', '00011000', '00011000', '00111100', '00111100', '01111110', '01111110', '01011010', '01011010', '01111110', '01111110', '01111110', '01111110', '01111110', '00111100', '00000000']),
    SPR(['00000000', '00011000', '00011000', '00011000', '00111100', '00111100', '01111110', '01111110', '01011010', '01011010', '01111110', '01111110', '01111110', '01111110', '01111110', '00111100'])],
};
// guardiani di ogni stanza: [tipo, 'h'|'v', x, y, da, a, velocità]
const GUARDIANI = {
  letto: [['bottiglia', 'h', 120, 104, 96, 220, 0.6]], soffitta: [['bora', 'h', 60, 104, 40, 230, 0.7], ['gabbiano', 'v', 200, 20, 16, 96, 0.5]],
  faro: [['gabbiano', 'h', 80, 30, 40, 220, 0.8], ['granzo', 'h', 150, 104, 60, 200, 0.5]], tetti: [['gabbiano', 'v', 120, 20, 10, 100, 0.6], ['bora', 'h', 40, 104, 20, 120, 0.8]],
  salon: [['bottiglia', 'h', 180, 104, 150, 236, 0.6], ['gabbiano', 'v', 60, 30, 20, 90, 0.5]], molo: [['granzo', 'h', 60, 104, 30, 220, 0.7], ['gabbiano', 'h', 100, 40, 40, 200, 0.9]],
  cantina: [['bottiglia', 'h', 90, 104, 40, 200, 0.7], ['bora', 'v', 170, 20, 16, 96, 0.5]], bunker: [['granzo', 'h', 120, 104, 20, 236, 0.9], ['bora', 'v', 60, 20, 16, 90, 0.6], ['gabbiano', 'h', 140, 20, 60, 220, 0.7]],
  osmiza: [['bottiglia', 'h', 60, 104, 20, 140, 0.6], ['granzo', 'h', 200, 104, 150, 236, 0.5]],
};
// 🏠 Ponzi Custom: il gioco legge una «casa» (stanze, colori, guardiani, partenza). Senza casa usa quella di Sauro.
export const COLORI = Object.values(PAL);
export const TIPI_GUARDIANI = Object.keys(GUARD);
export { GUARD, SAURO, SPR, T as TILE, suonaElisa }; // suonaElisa: la usa anche il Muro per la card di Ponzi
export const CASA_SAURO = { nome: 'La casa di Sauro', stanze: Object.fromEntries(Object.entries(STANZE).map(([k, s]) => [k, { ...s, pal: PAL[k], g: GUARDIANI[k] || [] }])), start: { k: 'letto', x: 40, y: 104 } };
// disegna una stanza su un contesto (serve anche all'editor e alle anteprime)
export function disegnaStanza(c, st, frame = 0, presi = null) {
  const [col1, col2] = st.pal || COLORI[0];
  st.rows.forEach((row, r) => [...row].forEach((ch, k) => {
    const x = k * T, y = r * T;
    if (ch === '#') { c.fillStyle = col2; c.fillRect(x, y, 8, 8); c.fillStyle = col1; c.fillRect(x, y, 8, 1); c.fillRect(x, y + 4, 8, 1); c.fillRect(x + (r % 2 ? 4 : 0), y, 1, 4); c.fillRect(x + (r % 2 ? 0 : 4), y + 4, 1, 4); }
    else if (ch === '-') { c.fillStyle = col1; c.fillRect(x, y, 8, 2); c.fillStyle = col2; c.fillRect(x, y + 2, 8, 2); }
    else if (ch === '<' || ch === '>') { c.fillStyle = '#ddd'; c.fillRect(x, y, 8, 3); c.fillStyle = '#555'; const o = (frame >> 2) % 4; c.fillRect(x + ((ch === '>' ? o : 3 - o) * 2), y, 2, 3); }
    else if (ch === '/' || ch === '\\') { c.fillStyle = col1; for (let i = 0; i < 8; i += 2) c.fillRect(x + (ch === '/' ? 6 - i : i), y + i + 1, 2, 2); }
    else if (ch === 'X') { c.fillStyle = frame % 20 < 10 ? '#ff3030' : '#ffb000'; for (let i = 0; i < 4; i++) c.fillRect(x + i * 2, y + 4 - (i % 2) * 3, 2, 4 + (i % 2) * 3); }
    else if (ch === '*' && !presi?.(r, k)) { const cc = ['#fff', '#ffd23f', '#4cd1ff', '#ff6ad5'][(frame >> 3) % 4]; c.fillStyle = cc; c.fillRect(x + 3, y + 1, 2, 6); c.fillRect(x + 1, y + 3, 6, 2); }
    else if (ch === 'B') { c.fillStyle = '#fff'; c.fillRect(x, y + 2, 8, 6); c.fillStyle = '#c56bff'; c.fillRect(x, y + 5, 8, 3); }
  }));
}
export const COLORE_GUARDIANO = (tipo) => ['#ff6a5c', '#7dffcf', '#ffd23f', '#fff'][TIPI_GUARDIANI.indexOf(tipo)] || '#fff';

// 🎹 «Per Elisa» (Beethoven, 1810): pianoforte sintetizzato
let AC = null;
const ac = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch { return null; } };
const NF = (n) => 440 * Math.pow(2, (n - 69) / 12);
function piano(n, t, d, v = 0.12) {
  const a = ac(); if (!a) return; const f = NF(n);
  for (const [k, vv, tipo] of [[1, v, 'triangle'], [2, v * 0.35, 'sine'], [3, v * 0.12, 'sine']]) {
    const o = a.createOscillator(), g = a.createGain(); o.type = tipo; o.frequency.value = f * k;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vv, t + 0.008); g.gain.exponentialRampToValueAtTime(vv * 0.3, t + 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.6);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + 0.7);
  }
}
// melodia (nota midi, durata in sedicesimi) e basso
const ELISA = [[76, 1], [75, 1], [76, 1], [75, 1], [76, 1], [71, 1], [74, 1], [72, 1], [69, 3], [0, 0],
  [60, 1], [64, 1], [69, 1], [71, 3], [64, 1], [68, 1], [71, 1], [72, 3], [64, 1],
  [76, 1], [75, 1], [76, 1], [75, 1], [76, 1], [71, 1], [74, 1], [72, 1], [69, 3], [60, 1], [64, 1], [69, 1], [71, 3], [64, 1], [72, 1], [71, 1], [69, 4]];
const BASSI = { 8: [45, 52, 57], 13: [40, 52, 56], 17: [45, 52, 57], 28: [45, 52, 57], 32: [40, 52, 56], 36: [45, 52, 57] };
function suonaElisa(stop) {
  const a = ac(); if (!a) return () => {};
  let fermo = false, timer = null;
  const giro = () => {
    if (fermo || stop()) return;
    const sed = 0.17; let t = a.currentTime + 0.1, tot = 0;
    ELISA.forEach(([n, d], i) => { if (n) piano(n, t, d * sed); if (BASSI[i]) BASSI[i].forEach((b, j) => piano(b, t + j * sed, sed * 2, 0.07)); t += d * sed; tot += d * sed; });
    timer = setTimeout(giro, (tot + 1.2) * 1000);
  };
  giro();
  return () => { fermo = true; clearTimeout(timer); };
}
// 🎸 «Romanza» di Giochi proibiti (anonima, tradizionale): chitarra pizzicata (Karplus-Strong) in loop durante il gioco
const corde = new Map();
function corda(n) {
  const a = ac(); if (!a) return null; if (corde.has(n)) return corde.get(n);
  const sr = a.sampleRate, len = Math.floor(sr * 2.2), b = a.createBuffer(1, len, sr), d = b.getChannelData(0), p = Math.round(sr / NF(n));
  const buf = new Float32Array(p); for (let i = 0; i < p; i++) buf[i] = Math.random() * 2 - 1;
  let j = 0; for (let i = 0; i < len; i++) { const k = (j + 1) % p; const v = (buf[j] + buf[k]) * 0.4985; d[i] = buf[j]; buf[j] = v; j = k; }
  corde.set(n, b); return b;
}
function pizzica(n, t, v) { const a = ac(), b = corda(n); if (!a || !b) return; const s = a.createBufferSource(), g = a.createGain(); s.buffer = b; g.gain.value = v; s.connect(g).connect(a.destination); s.start(t); }
// ogni battuta: 3 note di melodia (una per tempo) + accordo [basso, interne]
const ROMANZA = [
  [[71, 71, 71], 40, [59, 55]], [[71, 69, 67], 40, [59, 55]], [[67, 66, 64], 40, [59, 55]], [[64, 67, 71], 40, [59, 55]],
  [[76, 76, 76], 40, [59, 55]], [[76, 74, 72], 48, [60, 55]], [[72, 71, 69], 45, [60, 57]], [[69, 71, 72], 45, [60, 57]],
  [[71, 72, 71], 47, [63, 57]], [[75, 72, 71], 47, [63, 57]], [[71, 69, 67], 40, [59, 55]], [[67, 66, 64], 40, [59, 55]],
  [[66, 66, 66], 47, [63, 57]], [[66, 67, 66], 47, [63, 57]], [[64, 64, 64], 40, [59, 55]], [[64, 64, 64], 40, [59, 55]]];
function suonaRomanza(stop) {
  const a = ac(); if (!a) return () => {};
  let fermo = false, timer = null;
  const giro = () => {
    if (fermo || stop()) return;
    const e = 0.2; let t = a.currentTime + 0.15;
    for (const [mel, basso, [i1, i2]] of ROMANZA) {
      mel.forEach((m, k) => { const t0 = t + k * 3 * e; pizzica(m, t0, 0.09); pizzica(i1, t0 + e, 0.035); pizzica(i2, t0 + 2 * e, 0.035); if (k === 0) pizzica(basso, t0, 0.07); });
      t += 9 * e;
    }
    timer = setTimeout(giro, (ROMANZA.length * 9 * 0.2 + 0.05) * 1000);
  };
  giro();
  return () => { fermo = true; clearTimeout(timer); };
}
const bip = (f, d = 0.05, v = 0.05, tipo = 'square') => { const a = ac(); if (!a) return; const o = a.createOscillator(), g = a.createGain(); o.type = tipo; o.frequency.value = f; g.gain.setValueAtTime(v, a.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + d); o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + d + 0.02); };

export function startPonzi({ best = 0, onEnd, onClose, casa = null, prova = false, extra = null }) {
  const CASA = casa || CASA_SAURO, STZ = CASA.stanze, custom = !!casa;
  const pos = {}; for (const [k, s] of Object.entries(STZ)) pos[s.pos.join(',')] = k;
  const vicina = (k, dx, dy) => { const [x, y] = STZ[k].pos; return pos[`${x + dx},${y + dy}`]; };
  const root = document.createElement('div'); root.className = 'pnz-root pnz-titolo';
  const cv = document.createElement('canvas'); cv.width = W; cv.height = HR + HUD; const c = cv.getContext('2d');
  const tasto = (cls, txt) => { const b = document.createElement('button'); b.className = 'pnz-t ' + cls; b.textContent = txt; return b; };
  const bSx = tasto('sx', '◀'), bDx = tasto('dx', '▶'), bSu = tasto('su', 'SALTA'), bX = tasto('x topo-x', '✕'), bMus = tasto('mus', '🎵');
  const pad = document.createElement('div'); pad.className = 'pnz-pad'; pad.append(bSx, bDx, bSu);
  root.append(bX, bMus, cv, pad); if (extra) root.append(extra); document.body.append(root);
  // input
  const tasti = { sx: false, dx: false, su: false };
  const tieni = (b, k) => { const on = (e) => { e.preventDefault(); tasti[k] = true; b.classList.add('on'); ac(); }, off = (e) => { e.preventDefault(); tasti[k] = false; b.classList.remove('on'); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off); };
  tieni(bSx, 'sx'); tieni(bDx, 'dx'); tieni(bSu, 'su');
  const kd = (e) => { const k = { ArrowLeft: 'sx', a: 'sx', ArrowRight: 'dx', d: 'dx', ' ': 'su', ArrowUp: 'su', w: 'su' }[e.key]; if (k) { tasti[k] = e.type === 'keydown'; e.preventDefault(); ac(); } };
  addEventListener('keydown', kd); addEventListener('keyup', kd);
  let musicaOn = (() => { try { return localStorage.getItem('pz-musica') !== '0'; } catch { return true; } })();
  bMus.textContent = musicaOn ? '🎵' : '🔇';
  let fase = 'titolo', fermaMusica = () => {};
  const avviaMusica = () => { fermaMusica(); if (!musicaOn) return; fermaMusica = fase === 'gioco' ? suonaRomanza(() => fase !== 'gioco') : suonaElisa(() => fase !== 'titolo' && fase !== 'fine'); };
  bMus.onclick = () => { musicaOn = !musicaOn; try { localStorage.setItem('pz-musica', musicaOn ? '1' : '0'); } catch {} bMus.textContent = musicaOn ? '🎵' : '🔇'; if (musicaOn) avviaMusica(); else fermaMusica(); };

  // stato del gioco
  let stanza, P, vite, presi, guard, ingresso, frame = 0, morto = 0, msg = '', tMsg = 0, ora = 0, tot = 0, finito = false;
  for (const s of Object.values(STZ)) tot += s.rows.join('').split('*').length - 1;
  const tile = (r, col) => (r < 0 || r > 15 || col < 0 || col > 31) ? ' ' : STZ[stanza].rows[r][col];
  const preso = (r, col) => presi.has(`${stanza}:${r}:${col}`);
  function entra(k, x, y, extra = {}) {
    stanza = k; P = { ...P, x, y, ...extra };
    guard = (STZ[k].g || []).map(([tipo, dir, gx, gy, a, b, v]) => ({ tipo, dir, x: gx, y: gy, a, b, v, s: 1 }));
    ingresso = { k, P: { ...P } };
  }
  function nuova() {
    vite = 7; presi = new Set(); ora = 0; finito = false;
    P = { x: 40, y: 104, vy: 0, a: false, jd: 0, dir: 1, f0: 104, passo: 0, blocco: true };
    const st = CASA.start; P.x = st.x; P.y = st.y; P.f0 = st.y;
    entra(st.k, st.x, st.y); fase = 'gioco'; avviaMusica(); msg = custom ? `${CASA.nome}${CASA.autore ? ' · di ' + CASA.autore : ''}` : 'Raccogli tutto e torna a dormir!'; tMsg = 200;
  }
  // superficie di una scala sotto il punto (px, piedi)
  function scala(px, piedi) {
    const col = Math.floor(px / T);
    for (const r of [Math.floor((piedi - 1) / T), Math.floor((piedi - 1) / T) + 1, Math.floor((piedi - 1) / T) - 1]) {
      const ch = tile(r, col); if (ch !== '/' && ch !== '\\') continue;
      const o = px - col * T; const s = r * T + (ch === '/' ? 7 - o : o);
      if (Math.abs(s + 1 - piedi) <= 5) return s + 1;
    }
    return null;
  }
  const solido = (px, py) => tile(Math.floor(py / T), Math.floor(px / T)) === '#';
  function appoggio(x, piediVecchi, piediNuovi, attraversaScale = false) {
    // piattaforme e pavimenti: si atterra solo scendendo
    for (const px of [x + 1, x + 6]) {
      const col = Math.floor(px / T);
      for (let r = Math.floor(piediVecchi / T); r <= Math.floor(piediNuovi / T); r++) {
        const ch = tile(r, col), top = r * T;
        if ('#-<>'.includes(ch) && ch !== ' ' && piediVecchi <= top && piediNuovi >= top) return top;
      }
    }
    if (attraversaScale) return null; // saltando di lato le scale si attraversano (come in Jet Set Willy): così si può scendere dalle scale
    const s = scala(x + 4, piediNuovi); if (s != null && piediVecchi <= s + 2) return s;
    return null;
  }
  function muori(perche) {
    if (morto) return; morto = 40; bip(110, 0.4, 0.1, 'sawtooth'); bip(80, 0.5, 0.08, 'sawtooth'); msg = perche; tMsg = 90;
  }
  function passo() {
    frame++; if (frame % 60 === 0) ora++;
    if (morto) { if (--morto === 0) { vite--; if (vite < 0) return fineGioco(false); stanza = ingresso.k; P = { ...ingresso.P, inv: 90 }; entra(stanza, P.x, P.y); } return; }
    const dir = (tasti.dx ? 1 : 0) - (tasti.sx ? 1 : 0);
    const piedi = P.y + 16;
    if (!P.a) {
      // a terra: cammina, nastri, salto
      let vx = dir;
      const sotto = tile(Math.floor(piedi / T), Math.floor((P.x + 4) / T));
      if (sotto === '<') vx = dir === 1 ? 0.4 : -1; if (sotto === '>') vx = dir === -1 ? -0.4 : 1;
      if (dir) P.dir = dir;
      if (!tasti.su) P.blocco = false;
      if (tasti.su && !P.blocco) { P.a = true; P.vy = -2.9; P.jd = vx > 0 ? 1 : vx < 0 ? -1 : 0; P.f0 = P.y; bip(600, 0.06, 0.03); }
      else {
        const nx = P.x + vx;
        if (!solido(nx + 1, P.y + 2) && !solido(nx + 6, P.y + 2) && !solido(nx + 1, P.y + 14) && !solido(nx + 6, P.y + 14)) P.x = nx;
        if (vx) P.passo += Math.abs(vx);
        const s = scala(P.x + 4, P.y + 16);
        if (s != null) P.y = s - 16;
        else if (appoggio(P.x, P.y + 15, P.y + 17) == null) { P.a = true; P.vy = 0.5; P.jd = 0; P.f0 = P.y; }
      }
    }
    if (P.a) {
      const nx = P.x + P.jd;
      if (!solido(nx + 1, P.y + 2) && !solido(nx + 6, P.y + 2) && !solido(nx + 1, P.y + 14) && !solido(nx + 6, P.y + 14)) P.x = nx; else P.jd = 0;
      P.vy = Math.min(3, P.vy + 0.16);
      const ny = P.y + P.vy;
      if (P.vy < 0 && (solido(P.x + 1, ny) || solido(P.x + 6, ny))) P.vy = 0;
      else if (P.vy >= 0) {
        const top = appoggio(P.x, P.y + 16, ny + 16, P.jd !== 0); // 19 dic: senza questo 14 oggetti su 45 non si potevano prendere
        if (top != null) { P.y = top - 16; P.a = false; P.vy = 0; if (P.y - P.f0 > 52) muori('Caduta troppo alta! 🤕'); else bip(200, 0.03, 0.03); }
        else P.y = ny;
      } else P.y = ny;
    }
    // uscite dalla stanza
    if (P.x < -4) { const n = vicina(stanza, -1, 0); if (n) entra(n, 248, P.y); else P.x = -4; }
    else if (P.x > 252) { const n = vicina(stanza, 1, 0); if (n) entra(n, 0, P.y); else P.x = 252; }
    else if (P.y + 16 < 10 && !(P.a && P.vy >= 0) && tile(0, Math.floor((P.x + 4) / T)) !== '#') { const n = vicina(stanza, 0, -1); if (n) entra(n, P.x, 104, { a: false, vy: 0, f0: 104 }); }
    else if (P.y > HR - 4) { const n = vicina(stanza, 0, 1); if (n) entra(n, P.x, -12, { f0: -12 }); else muori('Giù nel vuoto!'); }
    // oggetti e pericoli
    for (let yy = P.y + 1; yy < P.y + 16; yy += 7) for (const xx of [P.x + 1, P.x + 6]) {
      const r = Math.floor(yy / T), col = Math.floor(xx / T), ch = tile(r, col);
      if (ch === 'X') muori('Ahia! Te ga tocà el pericolo!');
      if (ch === '*' && !preso(r, col)) { presi.add(`${stanza}:${r}:${col}`); bip(1200, 0.05, 0.05); bip(1800, 0.08, 0.04); if (presi.size === tot) { msg = 'Tutto raccolto! Torna a letto 🛏️'; tMsg = 240; } }
      if (ch === 'B' && presi.size === tot) return fineGioco(true);
    }
    // guardiani
    for (const g of guard) {
      if (g.dir === 'h') { g.x += g.v * g.s; if (g.x < g.a || g.x > g.b) g.s *= -1; } else { g.y += g.v * g.s; if (g.y < g.a || g.y > g.b) g.s *= -1; }
      if (!P.inv && P.x + 6 > g.x + 1 && P.x + 1 < g.x + 7 && P.y + 15 > g.y + 2 && P.y + 1 < g.y + 14) muori('Becà dal guardian!');
    }
    if (tMsg) tMsg--; if (P.inv) P.inv--;
  }
  function fineGioco(vinto) {
    fase = 'fine'; finito = vinto; root.classList.toggle('pnz-titolo', true);
    const punti = presi.size * 100 + (vinto ? 2000 + Math.max(0, vite) * 300 + Math.max(0, 1800 - ora) : 0);
    if (punti > best) best = punti;
    onEnd?.(punti, { vinto, oggetti: presi.size, tot, custom });
    msg = vinto ? `Sauro dormi contento! ${punti} punti` : `Fine! ${presi.size} oggetti su ${tot} · ${punti} punti`; avviaMusica();
  }
  // disegno
  function sprite(m, x, y, col, flip = false) { c.fillStyle = col; m.forEach((row, r) => row.forEach((on, i) => { if (on) c.fillRect(Math.round(x + (flip ? 7 - i : i)), Math.round(y + r), 1, 1); })); }
  function disegna() {
    c.fillStyle = '#000'; c.fillRect(0, 0, W, HR + HUD);
    if (fase === 'titolo') return titolo();
    disegnaStanza(c, STZ[stanza], frame, preso);
    for (const g of guard) sprite(GUARD[g.tipo][(frame >> 3) % 2], g.x, g.y, COLORE_GUARDIANO(g.tipo), g.s < 0);
    if ((!morto || frame % 6 < 3) && (!P.inv || frame % 8 < 5)) sprite(SAURO[P.a ? 0 : (P.passo >> 3) % 2], P.x, P.y, morto ? '#f33' : '#7dff8a', P.dir < 0);
    // barra in basso
    c.fillStyle = '#111'; c.fillRect(0, HR, W, HUD);
    c.fillStyle = '#ffd23f'; c.font = 'bold 9px monospace'; c.textAlign = 'center'; c.fillText((STZ[stanza].n || '').toUpperCase(), W / 2, HR + 10);
    c.textAlign = 'left'; c.fillStyle = '#fff'; c.font = '8px monospace';
    c.fillText(`Oggetti ${presi.size}/${tot}`, 4, HR + 22);
    const h = 7 + Math.floor(ora / 60), m = ora % 60; c.textAlign = 'right'; c.fillText(`${h}:${String(m).padStart(2, '0')}`, W - 4, HR + 22);
    for (let i = 0; i < Math.min(vite, 7); i++) sprite(SAURO[(frame >> 4) % 2], 90 + i * 11, HR + 16, '#7dff8a');
    if (tMsg && msg) { c.textAlign = 'center'; c.fillStyle = '#ff6ad5'; c.fillText(msg, W / 2, HR + 35); }
    if (fase === 'fine') fine();
  }
  function titolo() {
    c.textAlign = 'center';
    const cols = ['#ff3030', '#ffd23f', '#4cd964', '#4cd1ff', '#c56bff'];
    if (custom) { // titolo di una casa fatta da un giocatore
      c.font = 'bold 13px monospace'; c.fillStyle = cols[(frame >> 4) % 5]; c.fillText(CASA.nome.toUpperCase().slice(0, 30), W / 2, 34);
      c.fillStyle = '#aaa'; c.font = '8px monospace'; c.fillText(prova ? 'PROVA DELLA TUA CASA' : CASA.autore ? 'una casa di ' + CASA.autore : 'Ponzi Custom', W / 2, 48);
      sprite(SAURO[(frame >> 4) % 2], W / 2 - 4, 58, '#7dff8a');
      c.fillStyle = '#fff'; [`${Object.keys(STZ).length} ${Object.keys(STZ).length === 1 ? 'stanza' : 'stanze'} · ${tot} ${tot === 1 ? 'oggetto' : 'oggetti'}`, prova ? 'Finiscila per poterla pubblicare!' : 'Raccogli tutto e torna nel letto.'].forEach((t, i) => c.fillText(t, W / 2, 92 + i * 11));
    } else {
    c.font = 'bold 22px monospace'; 'PONZI DA SAURO'.split('').forEach((ch, i) => { c.fillStyle = cols[(i + (frame >> 3)) % 5]; c.fillText(ch, W / 2 - 91 + i * 14, 40); });
    sprite(SAURO[(frame >> 4) % 2], W / 2 - 4, 54, '#7dff8a');
    c.fillStyle = '#fff'; c.font = '8px monospace';
    ['Raccogli tutti gli oggetti della casa', 'e torna nel letto prima di dormir.', 'Occhio ai guardiani e alle cadute!'].forEach((t, i) => c.fillText(t, W / 2, 90 + i * 11));
    }
    c.fillStyle = frame % 40 < 25 ? '#ffd23f' : '#000'; c.font = 'bold 10px monospace'; c.fillText('TOCCA SALTA PER INIZIARE', W / 2, 136);
    c.fillStyle = '#888'; c.font = '7px monospace'; c.fillText(custom ? 'Musica: Per Elisa e Giochi proibiti' : `Record: ${best} · Musica: Per Elisa e Giochi proibiti`, W / 2, 156);
  }
  function fine() {
    c.fillStyle = 'rgba(0,0,0,.75)'; c.fillRect(0, 30, W, 70); c.textAlign = 'center';
    c.fillStyle = finito ? '#7dff8a' : '#ff6a5c'; c.font = 'bold 14px monospace'; c.fillText(finito ? 'BONA NOTE, SAURO!' : 'GAME OVER', W / 2, 54);
    c.fillStyle = '#fff'; c.font = '8px monospace'; c.fillText(msg, W / 2, 72); c.fillStyle = '#ffd23f'; c.fillText('Tocca SALTA per rigiocare', W / 2, 90);
  }
  // ciclo
  let raf, acc = 0, prima = performance.now(), suPrima = false;
  function loop(t) {
    raf = requestAnimationFrame(loop);
    acc += Math.min(100, t - prima); prima = t;
    while (acc >= 1000 / 60) { acc -= 1000 / 60;
      if (fase === 'gioco') passo(); else { frame++; if (tasti.su && !suPrima) { nuova(); root.classList.remove('pnz-titolo'); } }
      suPrima = tasti.su; }
    disegna();
  }
  raf = requestAnimationFrame(loop);
  // la musica parte al primo tocco (i telefoni non la fanno partire da sola)
  const primoTocco = () => { removeEventListener('pointerdown', primoTocco); if (fase === 'titolo') avviaMusica(); };
  addEventListener('pointerdown', primoTocco);
  function chiudi() { cancelAnimationFrame(raf); fermaMusica(); removeEventListener('keydown', kd); removeEventListener('keyup', kd); removeEventListener('pointerdown', primoTocco); root.remove(); onClose?.(); }
  bX.onclick = chiudi;
  return { root, chiudi };
}

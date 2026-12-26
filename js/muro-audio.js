// 🎵 Audio del Muro (21 dic 2026, idea di Kamy)
// - suoni: «bling» risposta giusta, «bzz» sbagliata, «tin tin tin» delle monete dello scrigno
// - musica: quando guardi una card di un gioco suona la musichetta di quel gioco,
//   su tutto il resto la «musica d'ascensore» (bossa nova tranquilla).
// Tutto generato dal telefono (Web Audio): nessun file, niente diritti d'autore.
// API: suono(tipo) · musicaPer(chiaveCard) · fermaMusica() · setMuto(bool) · eMuto()

const F = (m) => 440 * Math.pow(2, (m - 69) / 12);
let AC = null, master = null, bus = null, sfx = null, rumoreBuf = null;
let muto = false; try { muto = localStorage.getItem('muro-audio') === 'no'; } catch {}
let tema = null, temaVoluto = null, passo = 0, prossimo = 0, timer = null, sbloccato = false;
let inGioco = null, inGiocoDa = 0, esterna = null, esternaDi = null; // gioco aperto con la nostra musica · motore musicale di un gioco che ne ha una sua

function avvia() {
  if (AC) return true;
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch { return false; }
  master = AC.createGain(); master.gain.value = muto ? 0 : 1; master.connect(AC.destination);
  bus = AC.createGain(); bus.gain.value = 0;
  const lim = AC.createDynamicsCompressor(); lim.threshold.value = -12; lim.ratio.value = 8; lim.attack.value = .004; lim.release.value = .15; bus.connect(lim); lim.connect(master); // tiene a bada i picchi
  sfx = AC.createGain(); sfx.gain.value = .9; sfx.connect(master);
  rumoreBuf = AC.createBuffer(1, AC.sampleRate * .5, AC.sampleRate); const d = rumoreBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  document.addEventListener('visibilitychange', () => { if (document.hidden) AC.suspend?.(); else if (sbloccato) AC.resume?.(); });
  return true;
}
// il browser fa suonare solo dopo un tocco: la prima volta che tocchi il Muro sblocco l'audio
export function sblocca() {
  if (!avvia()) return; sbloccato = true; AC.resume?.();
  if (temaVoluto && !tema) cambia(temaVoluto);
}

function nota(dest, m, t, dur, v, tipo = 'triangle', { att = .008, filtro = 0, trem = 0 } = {}) {
  const o = AC.createOscillator(), g = AC.createGain(); o.type = tipo; o.frequency.setValueAtTime(F(m), t);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  let ultimo = o;
  if (filtro) { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filtro; o.connect(f); ultimo = f; }
  if (trem) { const l = AC.createOscillator(), lg = AC.createGain(); l.frequency.value = trem; lg.gain.value = v * .35; l.connect(lg); lg.connect(g.gain); l.start(t); l.stop(t + dur + .05); }
  ultimo.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + .05);
}
function rumore(dest, t, dur, v, passa = 7000) {
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = rumoreBuf;
  f.type = 'highpass'; f.frequency.value = passa; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(dest); s.start(t); s.stop(t + dur + .02);
}

// ───── suoni
export function suono(tipo) {
  if (muto || !avvia()) return; sbloccato = true; AC.resume?.();
  const t = AC.currentTime + .01;
  if (tipo === 'giusto') { // bling: due note che salgono con un luccichio
    nota(sfx, 88, t, .35, .14, 'triangle'); nota(sfx, 95, t + .09, .6, .14, 'triangle'); nota(sfx, 100, t + .09, .5, .05, 'sine'); rumore(sfx, t + .09, .25, .03, 9000);
  } else if (tipo === 'sbagliato') { // bzz: ronzio basso e un po' storto
    const o = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter();
    o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = 98; o2.frequency.value = 103.5; f.type = 'lowpass'; f.frequency.value = 900;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.12, t + .02); g.gain.setValueAtTime(.12, t + .32); g.gain.exponentialRampToValueAtTime(.0001, t + .45);
    o.connect(f); o2.connect(f); f.connect(g); g.connect(sfx); o.start(t); o2.start(t); o.stop(t + .5); o2.stop(t + .5);
  } else if (tipo === 'monete') { // tin tin tin tin tin: monetine che cadono, sempre più veloci
    const n = [84, 88, 91, 96, 93, 98, 100, 103]; let dt = 0;
    n.forEach((m, i) => { const q = t + dt; nota(sfx, m, q, .3, .09, 'square', { filtro: 6000 }); nota(sfx, m + 12, q, .18, .04, 'sine'); dt += Math.max(.05, .12 - i * .01); });
    rumore(sfx, t + dt, .5, .04, 8000);
  } else if (tipo === 'tocco') { nota(sfx, 84, t, .06, .05, 'sine'); }
}

// ───── 🃏 carte vere: tutto rumore filtrato, come carta che sfrega e che scatta (26 dic 2026)
const CARTA = 2.3; // la carta è un rumore leggero: sugli altoparlanti dei telefoni va alzata
function sfrega(t, dur, v, da, a) { v *= CARTA; // fruscio: la carta scivola
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = rumoreBuf; s.loop = true;
  f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(da, t); f.frequency.exponentialRampToValueAtTime(a, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + dur * .35); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(sfx); s.start(t, Math.random() * .3); s.stop(t + dur + .02);
}
function scatta(t, v, tono = 2600) { v *= CARTA; // tic: il bordo della carta che scatta
  const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = rumoreBuf; f.type = 'bandpass'; f.Q.value = 1.1; f.frequency.value = tono * (.85 + Math.random() * .3);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .028); s.connect(f); f.connect(g); g.connect(sfx); s.start(t, Math.random() * .4); s.stop(t + .04);
}
function tonfo(t, v) { // la carta o il mazzo che tocca il tavolo
  const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(75, t + .07); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + .09);
  o.connect(g); g.connect(sfx); o.start(t); o.stop(t + .1); scatta(t, v * 1.1, 1500);
}
function carteA(t, tipo, n = 1) {
  if (tipo === 'taglio') { sfrega(t, .2, .3, 1800, 3800); scatta(t + .02, .25, 2000); }
  else if (tipo === 'mescola') { for (let k = 0; k < n; k++) { const q = t + .17 + k * .042; scatta(q, .3 + Math.random() * .22, 2300 + k * 70); scatta(q + .019, .16, 3600); } sfrega(t + .12, n * .042 + .15, .07, 2500, 4200); }
  else if (tipo === 'pareggia') { tonfo(t + .02, .3); tonfo(t + .13, .36); }
  else if (tipo === 'apri') { for (let k = 0; k < n; k++) { sfrega(t + k * .045, .1, .2, 2200, 4600); scatta(t + .09 + k * .045, .2); } }
  else if (tipo === 'scambia') { sfrega(t, .17, .27, 3200, 1700); scatta(t + .2, .26, 1900); }
  else if (tipo === 'pesca') { sfrega(t, .3, .38, 1600, 5200); scatta(t + .03, .3, 3000); }
  else if (tipo === 'gira') { sfrega(t + .06, .22, .22, 1200, 3000); scatta(t + .3, .5, 2100); scatta(t + .325, .3, 3400); }
  else if (tipo === 'pop') { nota(sfx, 79, t, .07, .12, 'sine'); nota(sfx, 86, t + .05, .1, .1, 'sine'); } // è arrivata una risposta
  else if (tipo === 'rullo') { for (let k = 0; k < 26; k++) { const v = .08 + k * .009; scatta(t + k * .036, v, 900); if (k % 2) tonfo(t + k * .036, v * .35); } tonfo(t + .96, .6); rumore(sfx, t + .96, .5, .13, 5000); }
  else if (tipo === 'esito') { // n = punti: da gelo a fogo
    if (n >= 4) { [72, 76, 79, 84].forEach((m, i) => { nota(sfx, m, t + i * .09, .3, .13, 'square', { filtro: 3200 }); nota(sfx, m - 12, t + i * .09, .3, .08); }); [84, 88, 91].forEach((m) => nota(sfx, m, t + .4, .9, .09)); sfrega(t, .9, .22, 400, 2600); for (let k = 0; k < 22; k++) scatta(t + .3 + Math.random() * 1.1, .1 + Math.random() * .22, 1800 + Math.random() * 2500); }
    else if (n === 3) [76, 79, 84].forEach((m, i) => nota(sfx, m, t + i * .1, .45, .13));
    else if (n === 2) { nota(sfx, 72, t, .25, .12); nota(sfx, 72, t + .2, .4, .1); }
    else if (n === 1) { nota(sfx, 69, t, .25, .12); nota(sfx, 65, t + .22, .5, .11); }
    else { [96, 91, 87, 82].forEach((m, i) => nota(sfx, m, t + i * .13, .7, .08, 'sine')); [55, 54, 53, 52].forEach((m, i) => nota(sfx, m, t + i * .2, i === 3 ? .7 : .2, .12, 'sawtooth', { filtro: 700 })); }
  } else if (tipo === 'vittoria') { [[67, 0], [67, .13], [67, .26], [72, .39], [76, .62], [72, .8], [79, .95]].forEach(([m, d], i) => { const l = i === 6 ? 1.1 : .22; nota(sfx, m, t + d, l, .13, 'square', { filtro: 3000 }); nota(sfx, m + 4, t + d, l, .07); }); [60, 64, 67, 84].forEach((m) => nota(sfx, m, t + .95, 1.2, .07)); rumore(sfx, t + .95, .9, .06, 7000); }
  else if (tipo === 'posa') { sfrega(t, .26, .2, 4200, 1600); tonfo(t + .31, .45); }
}
export function carte(tipo, n) {
  globalThis.__carte?.push([performance.now(), tipo, n]); // per registrare i video
  if (muto || !avvia()) return; sbloccato = true; AC.resume?.(); carteA(AC.currentTime + .005, tipo, n);
}

// ───── musica
// ascensore: bossa nova morbida (accordi di settima, basso che cammina, spazzole)
const ASCENSORE = { bpm: 104, acc: [[65, 69, 72, 76], [62, 65, 69, 72], [67, 70, 74, 77], [60, 64, 67, 70]], basso: [41, 38, 43, 36],
  mel: [[76, 0, 0, 74, 0, 72, 0, 0, 74, 0, 76, 0, 0, 0, 0, 0], [77, 0, 0, 76, 0, 74, 0, 0, 72, 0, 0, 0, 69, 0, 0, 0], [74, 0, 0, 72, 0, 70, 0, 0, 72, 0, 74, 0, 0, 77, 0, 0], [76, 0, 0, 0, 72, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]], stile: 'bossa' };
// giochi che hanno già la loro musica nell'app: stessi accordi e melodia
const PROPRI = {
  colibri: { bpm: 132, acc: [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]], basso: [48, 53, 55, 48], mel: [[72, 76, 79, 76, 74, 77, 81, 77, 79, 83, 79, 74, 76, 72, 67, 72]], stile: 'chip' },
};
const STILI_GIOCO = { // che tipo di musichetta per ogni gioco (gli altri a caso, ma sempre la stessa per lo stesso gioco)
  chip: ['astro', 'palline', 'topolini', 'grotta', 'ponzi', 'riflessi', 'blocchi', 'bus', 'imperial', 'parola-inf', 'retro', 'flipper'],
  calmo: ['sudoku', 'puzzle', 'ponti', 'mahjong', 'travasi', 'viti', 'parola', 'parole', 'audiolibri', 'tesserato'],
  festa: ['tavolo', 'tombola', 'scacchi', 'biliardo', 'carte', 'castei', 'borgo', 'trivial', 'domanda', 'affari', 'paese', 'calcetto'],
};
const hash = (s) => { let x = 2166136261; for (const c of s) x = Math.imul(x ^ c.charCodeAt(0), 16777619); return x >>> 0; };
function rng(seme) { let s = seme || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909), (s >>>= 0) / 4294967296)); }
function temaGioco(id) {
  if (PROPRI[id]) return PROPRI[id];
  const r = rng(hash(id)); let stile = Object.keys(STILI_GIOCO).find((k) => STILI_GIOCO[k].some((x) => id.startsWith(x))) || ['chip', 'calmo', 'festa'][Math.floor(r() * 3)];
  const minore = r() < .4, rad = 55 + Math.floor(r() * 8), sc = minore ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11];
  const gradi = minore ? [[0, 5, 6, 4], [0, 3, 6, 4], [0, 5, 2, 4]] : [[0, 4, 5, 3], [0, 5, 3, 4], [0, 3, 4, 4]];
  const giro = gradi[Math.floor(r() * gradi.length)];
  const nota7 = (g, o = 0) => rad + 12 * Math.floor((g + o) / 7) + sc[(g + o) % 7];
  const acc = giro.map((g) => [nota7(g), nota7(g, 2), nota7(g, 4)]), basso = giro.map((g) => nota7(g) - 12);
  const mel = giro.map((g) => { let p = g + 7; return Array.from({ length: 16 }, (_, i) => { if (r() < (stile === 'calmo' ? .55 : .3) && i % 4) return 0; p += Math.floor(r() * 5) - 2; p = Math.max(g + 4, Math.min(g + 12, p)); return nota7(p) + 12; }); });
  const bpm = { chip: 128 + Math.floor(r() * 24), calmo: 78 + Math.floor(r() * 14), festa: 108 + Math.floor(r() * 16) }[stile];
  return { bpm, acc, basso, mel, stile };
}
function temaDi(chiave) {
  if (!chiave) return null;
  if (chiave === 'ascensore') return ASCENSORE;
  return temaGioco(chiave.replace(/^gioco:/, ''));
}
function suonaPasso(T, p, t, s) {
  const st = p % 16, bar = Math.floor(p / 16), a = T.acc[bar % T.acc.length], b = T.basso[bar % T.basso.length], m = T.mel[bar % T.mel.length][st];
  if (T.stile === 'bossa') {
    if ([0, 3, 6, 10, 12].includes(st)) a.forEach((n) => nota(bus, n, t, s * 2.2, .022, 'sine', { trem: 5.5 }));       // piano elettrico, ritmo bossa
    if (st === 0) nota(bus, b, t, s * 3, .11, 'triangle'); if (st === 6) nota(bus, b + 7, t, s * 2, .08, 'triangle'); if (st === 8) nota(bus, b + 12, t, s * 2, .07, 'triangle'); if (st === 12) nota(bus, b + 7, t, s * 2, .08, 'triangle');
    rumore(bus, t, s * .9, st % 2 ? .006 : .012, 6500);                                                                  // spazzole
    if (m) nota(bus, m, t, s * 3.2, .045, 'sine', { att: .02 });                                                         // vibrafono
  } else if (T.stile === 'chip') {
    if (m) nota(bus, m, t, s * 1.6, .035, 'square', { filtro: 3500 });
    if (st % 4 === 0) nota(bus, b, t, s * 1.6, .12, 'triangle'); if (st % 4 === 2) nota(bus, b + 12, t, s * 1.2, .09, 'triangle');
    if (st % 2 === 1) a.forEach((n) => nota(bus, n + 12, t, s * .8, .012, 'square', { filtro: 2500 }));
    if (st % 4 === 0) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + .12); g.gain.setValueAtTime(.16, t); g.gain.exponentialRampToValueAtTime(.0001, t + .14); o.connect(g); g.connect(bus); o.start(t); o.stop(t + .15); }
    if (st % 2 === 0) rumore(bus, t, .04, .02, 8000); if (st % 8 === 4) rumore(bus, t, .14, .05, 1500);
  } else if (T.stile === 'calmo') {
    if (st === 0) a.forEach((n) => nota(bus, n, t, s * 15, .02, 'sine', { att: .4 }));                                   // tappeto
    if (st % 2 === 0) nota(bus, a[(st / 2) % a.length] + 12, t, s * 3, .03, 'triangle');                                  // arpeggio
    if (st === 0 || st === 8) nota(bus, b, t, s * 7, .07, 'sine');
    if (m) nota(bus, m, t, s * 4, .03, 'sine', { att: .03 });
  } else { // festa
    if (m) nota(bus, m, t, s * 1.4, .04, 'triangle');
    if (st % 4 === 0) nota(bus, b, t, s * 1.8, .12, 'triangle'); if (st % 4 === 2) a.forEach((n) => nota(bus, n, t, s * 1, .018, 'sawtooth', { filtro: 1800 }));
    if (st % 8 === 4) rumore(bus, t, .12, .04, 2000); if (st % 2 === 0) rumore(bus, t, .03, .012, 9000);
  }
}
// il gioco è chiuso solo se l'app sotto si vede per 1,8 s di fila: tra il menu e la partita (che carica) si vede un attimo
const vistaDa = {};
function uscito(chi, siVede) { if (!siVede) { vistaDa[chi] = 0; return false; } vistaDa[chi] ||= Date.now(); if (Date.now() - vistaDa[chi] < 1800) return false; vistaDa[chi] = 0; return true; }
// ogni stile portato allo stesso volume delle musiche di Ponzi e Astro (misurato il 26 dic); dentro i giochi un po' meno
const forza = (T) => ({ chip: 2.4, calmo: 3.4, festa: 4.2, bossa: 4.6 }[T?.stile] || 3);
function tick() {
  if (!AC) return;
  if (esternaDi && !inGioco) { const muro = document.querySelector('.muro'), al = document.elementFromPoint(innerWidth / 2, innerHeight / 2); if (!muro?.getClientRects().length || !(al && muro.contains(al)) || document.hidden) { const id = esternaDi; fermaEsterna(); temaVoluto = 'gioco:' + id; } return; }
  if (inGioco) { // musica dentro un gioco: si ferma quando il gioco si chiude (torna a vedersi l'app sotto)
    const al = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    if (Date.now() - inGiocoDa > 1500 && uscito('musica', !!al?.closest?.('#content, .muro'))) { inGioco = null; tastoGioco(false); cambia(temaVoluto && document.querySelector('.muro') ? temaVoluto : null); return; }
    bus.gain.setTargetAtTime(document.hidden ? 0 : .6 * forza(tema) * .6, AC.currentTime, .3);
    const s = 60 / tema.bpm / 4; while (prossimo < AC.currentTime + .15) { suonaPasso(tema, passo, prossimo, s); passo++; prossimo += s; }
    return;
  }
  if (!tema) return;
  // (il Muro è position:fixed: offsetParent è sempre null, si guarda getClientRects)
  // niente musica se c'è un gioco aperto sopra, se il Muro non si vede, o se il telefono suona già altro
  // se al centro dello schermo non c'è il Muro (un gioco aperto sopra, un'altra scheda, un foglio) sto zitto
  const muro = document.querySelector('.muro'), al = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
  const zitto = !muro?.getClientRects().length || !(al && (muro.contains(al) || al.closest?.('.mc-audio')));
  bus.gain.setTargetAtTime(zitto ? 0 : .7 * forza(tema), AC.currentTime, .3);
  if (!tema) return;
  const s = 60 / tema.bpm / 4;
  while (prossimo < AC.currentTime + .15) { if (!zitto) suonaPasso(tema, passo, prossimo, s); passo++; prossimo += s; }
}
const ESTERNE = {
  astro: async () => { const m = await import('./astro-musica.js?v=253'); const e = m.musicaMenu(); return () => e.stop(); },
  ponzi: async () => { const m = await import('./ponzi.js?v=253'); let fine = false; const st = m.suonaElisa(() => fine); return () => { fine = true; try { st?.(); } catch {} }; },
};
function fermaEsterna() { const e = esterna; esterna = null; esternaDi = null; if (typeof e === 'function') e(); else if (e?.then) e.then((f) => f?.()); }
function cambia(chiave) {
  const id = chiave?.startsWith('gioco:') ? chiave.slice(6) : null;
  if (id && ESTERNE[id] && !muto) { // gioco con la sua musica: la uso al posto della mia
    if (esternaDi === id) return; fermaEsterna(); if (tema && bus) bus.gain.setTargetAtTime(0, AC.currentTime, .12); tema = null;
    esternaDi = id; const p = ESTERNE[id]().catch(() => null); esterna = p; p.then((f) => { if (esternaDi === id && esterna === p) esterna = f; else f?.(); });
    if (!timer) timer = setInterval(tick, 40); return;
  }
  if (esternaDi) fermaEsterna();
  const nuovo = temaDi(chiave);
  if (!nuovo) { tema = null; clearInterval(timer); timer = null; if (bus) bus.gain.setTargetAtTime(0, AC.currentTime, .2); return; }
  if (nuovo === tema) return;
  if (!timer) timer = setInterval(tick, 40);
  if (tema) { bus.gain.setTargetAtTime(0, AC.currentTime, .12); prossimo = AC.currentTime + .35; } else prossimo = AC.currentTime + .05;
  tema = nuovo; passo = 0;
}
// la card che stai guardando decide la musica
const AGG = { 'topolini-candy': 'topolini', 'ponzi-custom': 'ponzi', 'grotta-timavo': 'grotta', 'astro-missioni': 'astro', 'tesserato-viaggio': 'tesserato', 'stanze-libere': 'tavolo' };
export function giocoDellaCard(k = '') {
  const [tipo, a, , c] = k.split(':');
  if (tipo === 'gioco' || tipo === 'novita') return a;
  if (tipo === 'agg') return AGG[a] || null;
  if (tipo === 'batti') return (c || '').replace(/-oggi$/, '') || null;
  if (tipo === 'sfida') return 'tavolo';
  if (tipo === 'borgo') return 'borgo';
  return null;
}
export function musicaPer(k) {
  const g = giocoDellaCard(k), chiave = g ? 'gioco:' + g : 'ascensore';
  temaVoluto = chiave; if (muto || !sbloccato || !AC) return; cambia(chiave);
}
export function fermaMusica() { temaVoluto = null; if (AC) cambia(null); }
export function eMuto() { return muto; }
export const acceso = () => !!AC && AC.state === 'running'; // il telefono lo fa suonare davvero?
export function setMuto(v) {
  muto = !!v; try { localStorage.setItem('muro-audio', muto ? 'no' : 'si'); } catch {}
  if (muto) { inGioco = null; aggiornaTasto(); if (AC) { master.gain.setTargetAtTime(0, AC.currentTime, .05); cambia(null); } return; }
  sblocca(); master.gain.setTargetAtTime(1, AC.currentTime, .05); if (temaVoluto) cambia(temaVoluto);
}
// per le prove: suona offline un pezzo (chiave card o suono) e restituisce l'AudioBuffer
export async function _registraCarte(eventi, secondi) { // colonna sonora di un video: [[secondo, tipo, n], …]
  const salva = [AC, master, bus, sfx, rumoreBuf, muto, sbloccato];
  AC = new OfflineAudioContext(1, Math.ceil(44100 * secondi), 44100); master = AC.createGain(); master.connect(AC.destination); bus = AC.createGain(); bus.gain.value = .32; bus.connect(master); sfx = AC.createGain(); sfx.gain.value = 1.1; sfx.connect(master);
  rumoreBuf = AC.createBuffer(1, AC.sampleRate * .5, AC.sampleRate); const d = rumoreBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const T = temaGioco('domanda'), s = 60 / T.bpm / 4; for (let p = 0, t = .05; t < secondi - .6; p++, t += s) suonaPasso(T, p, t, s);
  eventi.forEach(([t, tipo, n]) => carteA(t, tipo, n)); const buf = await AC.startRendering();
  [AC, master, bus, sfx, rumoreBuf, muto, sbloccato] = salva; return buf;
}
export async function _registra(cosa, secondi = 8) {
  const salva = [AC, master, bus, sfx, rumoreBuf, muto, sbloccato];
  AC = new OfflineAudioContext(1, 44100 * secondi, 44100); muto = false; sbloccato = true;
  master = AC.createGain(); master.connect(AC.destination); bus = AC.createGain(); bus.gain.value = .6; bus.connect(master); sfx = AC.createGain(); sfx.gain.value = .9; sfx.connect(master);
  rumoreBuf = AC.createBuffer(1, AC.sampleRate * .5, AC.sampleRate); const d = rumoreBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  if (['giusto', 'sbagliato', 'monete'].includes(cosa)) suono(cosa);
  else { const T = temaDi(giocoDellaCard(cosa) ? 'gioco:' + giocoDellaCard(cosa) : 'ascensore'), s = 60 / T.bpm / 4; for (let p = 0, t = .05; t < secondi - .5; p++, t += s) suonaPasso(T, p, t, s); }
  const buf = await AC.startRendering();
  [AC, master, bus, sfx, rumoreBuf, muto, sbloccato] = salva; return buf;
}

// 🎮 dentro i giochi che non hanno una musica loro: la stessa musichetta della loro card sul Muro (Kamy, 21 dic)
const CON_MUSICA = new Set(['astro', 'palline', 'colibri', 'ponzi', 'grotte', 'retro', 'valdoria', 'momento', 'lotteria', 'gratta', 'slot']);
export function musicaGioco(id, { haGiaMusica = false } = {}) {
  if (muto || haGiaMusica || CON_MUSICA.has(id) || !avvia()) return;
  sblocca(); fermaEsterna(); inGioco = id; inGiocoDa = Date.now(); tastoGioco(true);
  const T = temaGioco(id); if (!timer) timer = setInterval(tick, 40);
  bus.gain.setTargetAtTime(0, AC.currentTime, .05); tema = T; passo = 0; prossimo = AC.currentTime + .3;
}
export const _stato = () => ({ inGioco, tema: tema ? (tema === ASCENSORE ? 'ascensore' : tema.stile + '/' + tema.bpm) : null, esternaDi, muto, sbloccato });

// 🎵 tastino dentro i giochi (Kamy, 21 dic): spegne/accende musica e suoni, come il 🔊 del Muro
let tasto = null;
function aggiornaTasto() { if (tasto) tasto.textContent = muto ? '🔇' : '🎵'; }
// il tastino sta in ALTO (Kamy, 21 dic: in basso copriva i comandi): cerca da solo un punto senza scritte né bottoni
function occupato(x, y, L = 32) {
  const R = { l: x - 3, t: y - 2, r: x + L + 3, b: y + L + 2 }, visti = new Set();
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) { const e = document.elementFromPoint(R.l + (R.r - R.l) * i / 4, R.t + (R.b - R.t) * j / 4); if (e) visti.add(e); }
  for (const e of visti) {
    if (e.closest('button, a, input, img, svg, [role=button]')) return true;
    for (const n of e.childNodes) { if (n.nodeType !== 3 || !n.data.trim()) continue; const g = document.createRange(); g.selectNodeContents(n);
      for (const q of g.getClientRects()) if (q.left < R.r && q.right > R.l && q.top < R.b && q.bottom > R.t) return true; }
  }
  return false;
}
function piazzaTasto() {
  if (!tasto) return; tasto.style.pointerEvents = 'none';
  try {
    const q = tasto.getBoundingClientRect(); if (tasto.dataset.ok && !occupato(q.left, q.top)) return;
    const su = parseFloat(getComputedStyle(tasto).getPropertyValue('--su')) || 0;
    const posti = []; for (let x = 60; x <= innerWidth - 40; x += 6) posti.push([x, 12 + su]);
    for (let y = 56; y <= 120; y += 8) posti.push([8, y + su], [innerWidth - 40, y + su]);
    const [x, y] = posti.find(([a, b]) => !occupato(a, b)) || [60, 12 + su];
    tasto.style.left = x + 'px'; tasto.style.top = y + 'px'; tasto.dataset.ok = '1';
  } finally { tasto.style.pointerEvents = ''; }
}
function tastoGioco(on) {
  if (!on) { tasto?.remove(); tasto = null; return; }
  if (!tasto) { tasto = document.createElement('button'); tasto.className = 'gioco-audio'; tasto.setAttribute('aria-label', 'Musica');
    tasto.onclick = (e) => { e.stopPropagation(); const id = inGioco || ultimoGioco; setMuto(!muto); if (!muto && id) { musicaGioco(id); inGiocoDa = 0; } aggiornaTasto(); }; }
  ultimoGioco = inGioco; aggiornaTasto(); document.body.append(tasto); piazzaTasto();
  clearInterval(tastoGioco.g); const da = Date.now();
  tastoGioco.g = setInterval(() => { // anche a musica spenta: quando il gioco si chiude il tastino sparisce
    const al = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    if (Date.now() - da > 1500 && uscito('tasto', !!al?.closest?.('#content, .muro'))) { clearInterval(tastoGioco.g); tasto?.remove(); tasto = null; ultimoGioco = null; return; }
    piazzaTasto();
  }, 400);
}
let ultimoGioco = null;

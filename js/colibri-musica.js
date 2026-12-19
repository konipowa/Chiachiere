// 🎵 Musichette di Colibrì Coffee Road (Kamy, 19 dic 2026): suonate dal telefono, nessun file audio.
// 'ditta' = tranquilla in magazzino · 'guida' = allegra quando guidi · 'cliente' = più tesa dalla macchina.
// musica.suona(mood) · musica.ferma() · musica.muto(true/false) · musica.eMuto()

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12); // numero MIDI → frequenza
const PEZZI = {
  // accordi (MIDI), basso, melodia: ogni passo è una croma
  ditta: { bpm: 84, onda: 'triangle', vol: .05, filtro: 1400,
    accordi: [[60, 64, 67, 71], [57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65]],
    basso: [48, 45, 50, 43], mel: [76, 0, 74, 0, 72, 0, 71, 0, 72, 0, 0, 0, 69, 0, 71, 0], batt: false },
  guida: { bpm: 132, onda: 'square', vol: .035, filtro: 2600,
    accordi: [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]],
    basso: [48, 53, 55, 48], mel: [72, 76, 79, 76, 74, 77, 81, 77, 79, 83, 79, 74, 76, 72, 67, 72], batt: true },
  cliente: { bpm: 112, onda: 'sawtooth', vol: .028, filtro: 1100,
    accordi: [[57, 60, 64], [57, 60, 64], [53, 57, 60], [52, 56, 59]],
    basso: [45, 45, 41, 40], mel: [69, 0, 72, 69, 0, 71, 68, 0, 69, 0, 72, 74, 72, 71, 69, 68], batt: true, tic: true },
};

export function creaMusica() {
  let ctx = null, master = null, mood = null, passo = 0, prossimo = 0, timer = null;
  let muto = false; try { muto = localStorage.getItem('colibri_musica') === 'no'; } catch {}
  function avvia() {
    if (ctx) return true;
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return false; }
    master = ctx.createGain(); master.gain.value = muto ? 0 : 1; master.connect(ctx.destination); return true;
  }
  function nota(t, freq, dur, onda, vol, filtro) {
    const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = onda; o.frequency.value = freq; f.type = 'lowpass'; f.frequency.value = filtro;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
    o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + dur + .05);
  }
  function rumore(t, dur, vol, alto = true) {
    const n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b;
    f.type = alto ? 'highpass' : 'lowpass'; f.frequency.value = alto ? 6000 : 160; g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }
  function giro() {
    if (!ctx || !mood) return; const P = PEZZI[mood], croma = 60 / P.bpm / 2;
    while (prossimo < ctx.currentTime + .15) {
      const t = prossimo, bar = Math.floor(passo / 8) % 4, i = passo % 16;
      if (passo % 8 === 0) for (const n of P.accordi[bar]) nota(t, NOTE(n), croma * 7.5, P.onda === 'square' ? 'triangle' : P.onda, P.vol * .55, P.filtro * .7);
      if (passo % 2 === 0) nota(t, NOTE(P.basso[bar] - (passo % 4 === 2 && mood === 'guida' ? -12 : 0)), croma * 1.6, 'sine', P.vol * 2.4, 600);
      const m = P.mel[i]; if (m) nota(t, NOTE(m), croma * (mood === 'ditta' ? 3 : 1.2), P.onda, P.vol, P.filtro);
      if (P.batt) { if (passo % 4 === 0) rumore(t, .12, .18, false); if (passo % 2 === 1) rumore(t, .04, .05); }
      if (P.tic && passo % 2 === 0) rumore(t, .02, .04);
      passo++; prossimo += croma;
    }
  }
  return {
    suona(m) { if (m === mood) return; mood = m; if (!avvia()) return; ctx.resume?.(); passo = 0; prossimo = ctx.currentTime + .08; clearInterval(timer); timer = setInterval(giro, 40); },
    ferma() { mood = null; clearInterval(timer); timer = null; },
    muto(x) { muto = x; try { localStorage.setItem('colibri_musica', x ? 'no' : 'si'); } catch {} if (master) master.gain.value = x ? 0 : 1; },
    eMuto: () => muto,
    chiudi() { clearInterval(timer); try { ctx?.close(); } catch {} ctx = null; mood = null; },
  };
}

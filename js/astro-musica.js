// 🎵 Astro Assalto — musiche originali (idea di Kamy, 15 dic 2026)
// menu(): allegra e orecchiabile per l'hangar · battaglia(): grintosa per la partita.
// Tutto sintetizzato con Web Audio, a sedicesimi, con un piccolo sequencer.
import { audio } from './retro/core.js';

const F = (m) => 440 * Math.pow(2, (m - 69) / 12);

function motore({ bpm, giro, vol = 0.8, eco = 0.3, taglio = 3000 }) {
  let AC; try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch { return { stop() {}, vol() {}, pausa() {} }; }
  const master = AC.createGain(); master.gain.value = 0;
  const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = taglio;
  const d = AC.createDelay(1); d.delayTime.value = (60 / bpm) * 0.75; const dg = AC.createGain(); dg.gain.value = eco;
  lp.connect(master); master.connect(AC.destination);
  const invio = AC.createGain(); invio.gain.value = 1; invio.connect(d); d.connect(dg); dg.connect(d); dg.connect(master);
  // rumore bianco per la batteria
  const buf = AC.createBuffer(1, AC.sampleRate * 0.5, AC.sampleRate), ch = buf.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  const S = {
    nota(m, t, dur, v, tipo = 'square', { att = 0.005, ecoOn = false, slide = 0 } = {}) {
      const o = AC.createOscillator(), g = AC.createGain(); o.type = tipo; o.frequency.setValueAtTime(F(m), t); if (slide) o.frequency.linearRampToValueAtTime(F(m + slide), t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(lp); if (ecoOn) g.connect(invio); o.start(t); o.stop(t + dur + 0.05);
    },
    cassa(t, v = 0.5) { const o = AC.createOscillator(), g = AC.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.2); },
    rumore(t, dur, v, freq, tipo = 'highpass') { const s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = buf; f.type = tipo; f.frequency.value = freq; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(master); s.start(t); s.stop(t + dur + 0.02); },
  };
  const sedic = 60 / bpm / 4; let passo = 0, prossimo = 0, timer = null, vivo = true, ferma = false;
  const avanti = () => {
    if (!vivo) return;
    if (!prossimo || prossimo < AC.currentTime) prossimo = AC.currentTime + 0.06;
    while (prossimo < AC.currentTime + 0.25) { if (!ferma) giro(S, passo, prossimo, sedic); passo++; prossimo += sedic; }
    timer = setTimeout(avanti, 60);
  };
  // i telefoni tengono l'audio spento finché non tocchi lo schermo
  const sveglia = () => { if (AC.state === 'suspended') AC.resume().catch(() => {}); };
  sveglia(); document.addEventListener('pointerdown', sveglia, true);
  avanti();
  const volume = (on) => { try { master.gain.cancelScheduledValues(AC.currentTime); master.gain.linearRampToValueAtTime(on ? vol : 0, AC.currentTime + 0.4); } catch {} };
  volume(audio.on);
  return {
    vol: volume,
    pausa(p) { ferma = p; },
    stop() { vivo = false; clearTimeout(timer); document.removeEventListener('pointerdown', sveglia, true); try { master.gain.linearRampToValueAtTime(0, AC.currentTime + 0.3); setTimeout(() => AC.close(), 500); } catch {} },
  };
}

/* ---------- 🎶 hangar: allegra, in Do maggiore, con un ritornello che resta in testa ---------- */
// accordi: C G Am F (giro di 4 battute) · melodia a sedicesimi (null = pausa, numeri = nota MIDI)
const M_ACC = [[48, 52, 55], [43, 47, 50], [45, 48, 52], [41, 45, 48]];
const _ = null;
const M_MEL = [
  [72, _, 76, _, 79, _, 76, _, 77, _, 76, _, 74, _, 72, _], [71, _, 74, _, 79, _, _, 77, 76, _, 74, _, 71, _, _, _],
  [72, _, 76, _, 81, _, 79, _, 76, _, 72, _, 76, 77, 79, _], [77, _, 76, _, 74, _, 72, _, 74, _, _, _, _, _, _, _],
  [72, 72, 76, _, 79, 79, 84, _, 83, _, 79, _, 76, _, _, _], [74, 74, 79, _, 83, 83, 86, _, 84, _, 83, _, 79, _, _, _],
  [81, _, 79, _, 76, _, 72, _, 74, _, 76, _, 79, _, 81, _], [79, _, 77, _, 76, _, 74, _, 72, _, _, _, 67, _, 71, _],
];
export function musicaMenu() {
  return motore({ bpm: 118, vol: 1.1, eco: 0.22, taglio: 4200, giro(S, p, t, s) {
    const step = p % 16, bar = Math.floor(p / 16), a = M_ACC[bar % 4], mel = M_MEL[bar % 8][step];
    if (mel != null) S.nota(mel, t, s * 1.8, 0.055, 'square', { ecoOn: true });
    if (step % 4 === 0) S.nota(a[0] - 12, t, s * 1.6, 0.13, 'triangle');                        // basso saltellante
    if (step % 4 === 2) S.nota(a[0], t, s * 1.2, 0.1, 'triangle');
    if (step % 2 === 1) a.forEach((m) => S.nota(m + 12, t, s * 0.9, 0.018, 'square'));         // accordi in levare
    if (step === 0 || step === 8) S.cassa(t, 0.35);
    if (step === 4 || step === 12) S.rumore(t, 0.12, 0.12, 1800);                               // rullante leggero
    if (step % 2 === 0) S.rumore(t, 0.03, 0.04, 8000);                                          // charleston
    if (bar % 8 === 7 && step >= 12) S.nota(84 + (step - 12) * 2, t, s, 0.03, 'sine');           // svolazzo a fine giro
  } });
}

/* ---------- 🔥 partita: grintosa, in La minore, basso martellante e batteria piena ---------- */
const B_ACC = [45, 45, 41, 43, 45, 45, 48, 47]; // Am Am F G Am Am C B (tensione prima di ripartire)
const B_MEL = [
  [81, _, _, 79, 81, _, 84, _, 83, _, 79, _, 76, _, _, _], [81, _, _, 79, 81, _, 76, _, 79, _, 74, _, 76, _, _, _],
  [77, _, 76, _, 74, _, 72, _, 74, _, 76, _, 77, _, 79, _], [79, _, 81, _, 83, _, 79, _, 76, _, _, _, 74, 76, 79, _],
  [81, 81, _, 81, 84, _, 81, _, 88, _, 86, _, 84, _, 83, _], [81, _, 79, _, 76, _, 79, _, 81, _, _, _, _, _, 76, 79],
  [84, _, 83, _, 81, _, 79, _, 81, _, 84, _, 88, _, _, _], [87, _, 86, _, 83, _, 80, _, 83, _, 80, _, 76, _, 71, _],
];
export function musicaBattaglia() {
  return motore({ bpm: 148, vol: 0.9, eco: 0.18, taglio: 3200, giro(S, p, t, s) {
    const step = p % 16, bar = Math.floor(p / 16), r = B_ACC[bar % 8], intro = bar < 2;
    // basso a ottavi con l'ottava sul levare: è lui che dà la grinta
    if (step % 2 === 0) S.nota(r - 12 + (step % 4 === 2 ? 12 : 0), t, s * 1.6, 0.11, 'sawtooth');
    if (step === 0 || step === 6 || step === 8 || step === 11) S.cassa(t, 0.5);
    if (step === 4 || step === 12) { S.rumore(t, 0.16, 0.22, 1200); S.nota(r + 12, t, 0.08, 0.03, 'square'); }
    S.rumore(t, step % 4 === 2 ? 0.07 : 0.025, step % 4 === 2 ? 0.06 : 0.03, 9000);
    if (intro) { if (step % 4 === 0) S.nota(r + 24, t, s * 3, 0.03, 'square', { slide: 12 }); return; }
    const mel = B_MEL[(bar - 2) % 8][step];
    if (mel != null) S.nota(mel - 12, t, s * 1.7, 0.05, 'square', { ecoOn: true });
    if (step % 8 === 4) [r + 12, r + 19, r + 24].forEach((m) => S.nota(m, t, s * 2, 0.014, 'sawtooth'));
    if ((bar - 2) % 8 === 7 && step >= 8) S.rumore(t, 0.08, 0.12, 1500);                    // rullata prima del giro
  } });
}

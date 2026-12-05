// 🤠 Skin "Mezzogiorno di fuoco" per Riflessi: duello nel Far West al tramonto.
// Al posto del verde suona la campana e compare FUOCO!: tocchi e spari. Se tocchi troppo presto la pistola si inceppa.
// Ogni giro c'è un rivale diverso, sempre un po' più veloce. Alla fine il tuo tempo finisce su un manifesto WANTED.

const RIVALI = [
  { nome: 'Kid Cactus', cappello: '#3b2a1e', camicia: '#3f7f5a', fazzoletto: '#c0392b', base: 360 },
  { nome: 'Sally Sei Colpi', cappello: '#7a2f3a', camicia: '#d9a441', fazzoletto: '#2f5f8f', base: 340 },
  { nome: 'Doc Baffo', cappello: '#1f1f24', camicia: '#8a8f99', fazzoletto: '#6b2d5c', base: 320 },
  { nome: 'Bill Bisonte', cappello: '#5a3a22', camicia: '#9c4a2a', fazzoletto: '#e0b23c', base: 300 },
  { nome: 'Rosa del Deserto', cappello: '#d8c3a0', camicia: '#b8475d', fazzoletto: '#1f1f24', base: 285 },
  { nome: 'Zeb lo Smilzo', cappello: '#2b2b2b', camicia: '#46607a', fazzoletto: '#9c2a2a', base: 270 },
];

// ─── suoni (tutti sintetizzati) ───
let AC = null, vento = null;
const suonoOn = () => { try { return localStorage.getItem('fw-suono') !== '0'; } catch { return true; } };
function ac() { if (!suonoOn()) return null; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch { return null; } }
function rumore(a, sec = 2) { const b = a.createBuffer(1, a.sampleRate * sec, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
function avviaVento() {
  const a = ac(); if (!a || vento) return;
  const n = a.createBufferSource(); n.buffer = rumore(a, 3); n.loop = true;
  const bp = a.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 700; bp.Q.value = 1.2;
  const g = a.createGain(); g.gain.value = 0.035;
  const lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 0.13; lg.gain.value = 0.03; lfo.connect(lg).connect(g.gain);
  const lfo2 = a.createOscillator(), lg2 = a.createGain(); lfo2.frequency.value = 0.07; lg2.gain.value = 500; lfo2.connect(lg2).connect(bp.frequency);
  n.connect(bp).connect(g).connect(a.destination); n.start(); lfo.start(); lfo2.start(); vento = { n, lfo, lfo2, g };
}
function fermaVento() { if (!vento) return; try { const t = AC.currentTime; vento.g.gain.setTargetAtTime(0, t, 0.2); const v = vento; setTimeout(() => { try { v.n.stop(); v.lfo.stop(); v.lfo2.stop(); } catch {} }, 800); } catch {} vento = null; }
function tic(alto) { const a = ac(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter(); o.type = 'square'; o.frequency.value = alto ? 1900 : 1500; f.type = 'bandpass'; f.frequency.value = alto ? 2400 : 1800; g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.04); o.connect(f).connect(g).connect(a.destination); o.start(t); o.stop(t + 0.05); }
function campana() { const a = ac(); if (!a) return; const t = a.currentTime;
  [[392, 0.22, 2.4], [392 * 2.01, 0.12, 1.8], [392 * 2.76, 0.08, 1.2], [392 * 5.4, 0.05, 0.7], [196, 0.1, 2.6]].forEach(([f, v, d]) => { const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + 0.05); }); }
function sparo(lontano = false) { const a = ac(); if (!a) return; const t = a.currentTime;
  const n = a.createBufferSource(); n.buffer = rumore(a, 1); const f = a.createBiquadFilter(); f.type = lontano ? 'lowpass' : 'highpass'; f.frequency.value = lontano ? 1200 : 400;
  const g = a.createGain(); g.gain.setValueAtTime(lontano ? 0.35 : 0.9, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (lontano ? 0.35 : 0.25));
  const o = a.createOscillator(), og = a.createGain(); o.frequency.setValueAtTime(lontano ? 90 : 150, t); o.frequency.exponentialRampToValueAtTime(35, t + 0.2); og.gain.setValueAtTime(lontano ? 0.4 : 0.9, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
  // eco tra le case
  const dl = a.createDelay(); dl.delayTime.value = 0.22; const fb = a.createGain(); fb.gain.value = 0.32; const el = a.createBiquadFilter(); el.type = 'lowpass'; el.frequency.value = 900;
  n.connect(f).connect(g); o.connect(og); [g, og].forEach((x) => { x.connect(a.destination); x.connect(dl); }); dl.connect(el).connect(fb).connect(dl); el.connect(a.destination);
  n.start(t); n.stop(t + 0.4); o.start(t); o.stop(t + 0.3); }
function fischio() { const a = ac(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(2600, t + 0.05); o.frequency.exponentialRampToValueAtTime(700, t + 0.45); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.55); }
function inceppata() { const a = ac(); if (!a) return; const t = a.currentTime; [0, 0.13].forEach((d) => { const n = a.createBufferSource(); n.buffer = rumore(a, 0.1); const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 3; const g = a.createGain(); g.gain.setValueAtTime(0.5, t + d); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.04); n.connect(f).connect(g).connect(a.destination); n.start(t + d); n.stop(t + d + 0.06); }); }
function tonfo() { const a = ac(); if (!a) return; const t = a.currentTime + 0.35, o = a.createOscillator(), g = a.createGain(); o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.2); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3); o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.35); }
function fanfara() { const a = ac(); if (!a) return; const t = a.currentTime; [[392, 0], [523, 0.16], [659, 0.32], [784, 0.48], [659, 0.7], [784, 0.86]].forEach(([f, d]) => { const o = a.createOscillator(), g = a.createGain(); o.type = 'sawtooth'; const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t + d); g.gain.exponentialRampToValueAtTime(0.07, t + d + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.4); o.connect(lp).connect(g).connect(a.destination); o.start(t + d); o.stop(t + d + 0.45); }); }

// ─── disegni ───
const svgRivale = (r) => `<svg viewBox="0 0 120 230" class="fw-riv-svg">
  <ellipse cx="60" cy="224" rx="34" ry="5" fill="rgba(40,15,0,.35)"/>
  <path d="M44 150 L40 214 L52 214 L58 160 L62 160 L68 214 L80 214 L76 150 Z" fill="#2e3a52"/>
  <path d="M36 212 h18 v9 h-22 q-2 -5 4 -9z M66 212 h18 q6 4 4 9 h-22z" fill="#4a2a16"/>
  <path d="M38 82 Q60 74 82 82 L86 152 L34 152 Z" fill="${r.camicia}"/>
  <path d="M44 84 L52 150 L40 150 Z M76 84 L68 150 L80 150 Z" fill="rgba(0,0,0,.18)"/>
  <rect x="34" y="146" width="52" height="8" rx="2" fill="#5a3820"/><rect x="56" y="146" width="8" height="8" fill="#e0b84a"/>
  <path d="M80 150 q10 2 10 16 q-6 6 -12 0 z" fill="#4a2a16"/><rect x="82" y="148" width="5" height="12" rx="2" fill="#6b4a2e"/>
  <path d="M38 86 Q26 110 30 150 L38 150 Q38 116 44 96 Z" fill="${r.camicia}"/><circle cx="34" cy="152" r="5" fill="#d8a47a"/>
  <path class="fw-braccio" d="M82 86 Q94 110 90 148 L82 148 Q82 116 76 96 Z" fill="${r.camicia}"/><g class="fw-mano"><path class="fw-pist-riv" d="M84 150 h16 v3 h-10 l-2 6 h-4z" fill="#3a3f46"/><circle cx="86" cy="150" r="5" fill="#d8a47a"/></g>
  <path d="M46 78 L60 96 L74 78 Z" fill="${r.fazzoletto}"/>
  <rect x="53" y="64" width="14" height="14" fill="#c98f66"/>
  <ellipse cx="60" cy="54" rx="15" ry="17" fill="#d8a47a"/>
  <path d="M46 47 Q60 52 74 47 L74 50 Q60 55 46 50Z" fill="rgba(60,30,10,.35)"/><path d="M48 57 h9 M63 57 h9" stroke="#2a1a10" stroke-width="2.4" stroke-linecap="round"/><path d="M47 53 l9 1.5 M73 53 l-9 1.5" stroke="#5a3820" stroke-width="1.6" stroke-linecap="round"/><path d="M48 66 q12 10 24 0 v6 q-12 6 -24 0z" fill="rgba(90,60,40,.25)"/>
  <path d="M50 66 q10 6 20 0 q-4 4 -10 4 q-6 0 -10 -4z" fill="#3a2414"/>
  <g class="fw-cappello"><path d="M22 42 Q60 30 98 42 Q90 48 60 46 Q30 48 22 42 Z" fill="${r.cappello}"/><path d="M42 42 Q40 18 52 16 Q60 22 68 16 Q80 18 78 42 Z" fill="${r.cappello}"/><path d="M42 36 Q60 40 78 36 L78 41 Q60 45 42 41 Z" fill="rgba(0,0,0,.35)"/></g>
</svg>`;
const SVG_PISTOLA = `<svg viewBox="0 0 220 160" class="fw-pist-svg">
  <path d="M40 30 h120 q8 0 8 8 v10 h-128 z" fill="#5d6670"/><rect x="40" y="30" width="128" height="5" fill="#8b949e"/>
  <rect x="156" y="24" width="8" height="8" fill="#5d6670"/>
  <rect x="60" y="48" width="58" height="34" rx="8" fill="#6b747e"/><path d="M66 52 v26 M78 52 v26 M90 52 v26 M102 52 v26" stroke="#4a525b" stroke-width="3"/>
  <path d="M40 48 h30 l-6 22 q-4 40 -26 70 l-34 -8 q16 -34 16 -60 z" fill="#8a5a32"/><path d="M28 70 q10 4 20 0 M24 88 q10 4 20 0 M20 106 q10 4 18 0" stroke="#6b4223" stroke-width="2" fill="none"/>
  <path d="M70 82 q12 20 30 4" stroke="#5d6670" stroke-width="5" fill="none"/><path d="M84 82 l4 14" stroke="#2f363d" stroke-width="4" stroke-linecap="round"/>
  <path d="M10 96 q-6 30 20 50 q30 10 46 -14 q10 -16 4 -40 q-8 -10 -22 -6 q-10 -10 -24 -6 q-14 -2 -24 16z" fill="#d8a47a"/>
  <path d="M30 112 q12 4 24 -2 M28 126 q12 4 26 -2" stroke="#b5825d" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <path d="M60 92 q16 -4 24 6 q-8 6 -22 4z" fill="#d8a47a"/>
</svg>`;
const SVG_PAESE = `<svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMax slice" class="fw-paese">
  <path d="M-40 128 L-10 100 L20 106 L34 88 L66 92 L76 112 L240 112 L240 200 L-40 200Z" fill="#7a3b3a" opacity=".5"/>
  <path d="M120 112 L130 86 L160 82 L170 98 L196 94 L210 112Z" fill="#8c4440" opacity=".55"/>
  <g class="fw-avvoltoi" fill="none" stroke="#3a1a20" stroke-width="1.4" stroke-linecap="round"><path d="M60 40 q4 -4 8 0 q4 -4 8 0"/><path d="M128 30 q3 -3 6 0 q3 -3 6 0"/></g>
  <g class="fw-torre" transform="translate(0 -26)"><path d="M86 150 V62 h28 V150Z" fill="#3f2014"/><path d="M82 64 L100 40 L118 64Z" fill="#2e160c"/><rect x="84" y="62" width="32" height="4" fill="#2e160c"/>
    <circle cx="100" cy="82" r="10" fill="#f3e2bd" stroke="#2e160c" stroke-width="2.5"/>
    <g class="fw-lancetta-m"><line x1="100" y1="82" x2="100" y2="74" stroke="#2e160c" stroke-width="2" stroke-linecap="round"/></g><line x1="100" y1="82" x2="100.4" y2="76" stroke="#2e160c" stroke-width="1.6" stroke-linecap="round"/>
    <path class="fw-campana" d="M95 55 q5 -8 10 0 l2 6 h-14z" fill="#d4a43a"/></g>
  <g>
    <path d="M-30 200 V96 h56 v-8 h26 v8 h12 V200Z" fill="#4a2618"/>
    <rect x="6" y="76" width="50" height="14" rx="2" fill="#a0642f"/><text x="31" y="87" text-anchor="middle" font-family="Georgia,serif" font-weight="900" font-size="9" fill="#2a1408" letter-spacing="1">SALOON</text>
    <rect x="-20" y="108" width="12" height="15" fill="#f6b15a"/><rect x="6" y="108" width="12" height="15" fill="#f6b15a"/><rect x="32" y="108" width="12" height="15" fill="#f6b15a"/>
    <path d="M-30 130 h94 v4 h-94z" fill="#2e160c"/><path d="M-26 130 v-6 M-14 130 v-6 M-2 130 v-6 M10 130 v-6 M22 130 v-6 M34 130 v-6 M46 130 v-6 M58 130 v-6" stroke="#2e160c" stroke-width="1.6"/>
    <path d="M12 150 h26 v50 h-26z" fill="#2e160c"/><path d="M14 156 h10 v24 h-10z M26 156 h10 v24 h-10z" fill="#7a4422"/>
    <rect x="62" y="176" width="9" height="13" rx="2" fill="#6b3a1e"/><rect x="62" y="179" width="9" height="1.6" fill="#2e160c"/><rect x="62" y="185" width="9" height="1.6" fill="#2e160c"/>
    <path d="M150 200 V100 h60 V200Z" fill="#4a2618"/>
    <rect x="144" y="84" width="50" height="13" rx="2" fill="#a0642f"/><text x="169" y="94" text-anchor="middle" font-family="Georgia,serif" font-weight="900" font-size="8" fill="#2a1408" letter-spacing=".6">SCERIFFO</text>
    <rect x="158" y="112" width="13" height="16" fill="#f6b15a"/><path d="M158 120 h13 M164.5 112 v16" stroke="#4a2618" stroke-width="1.2"/>
    <path d="M186 140 h18 v60 h-18z" fill="#2e160c"/><path d="M178 112 l2.4 4.8 5.3 .8 -3.8 3.7 .9 5.3 -4.8 -2.5 -4.8 2.5 .9 -5.3 -3.8 -3.7 5.3 -.8z" fill="#e0b84a" transform="translate(13 0)"/>
    <path d="M130 200 v-26 q0 -4 3 -4 q3 0 3 4 v8 q0 -6 3 -6 q3 0 3 6 v10 h-6 v8z" fill="#3e5a2c"/>
    <path d="M120 186 h22 M122 186 v14 M140 186 v14" stroke="#5a3418" stroke-width="2.4"/>
  </g>
</svg>`;
const SVG_ROTOLO = `<svg viewBox="0 0 60 60" class="fw-rotolo"><g fill="none" stroke="#9b7a45" stroke-width="2.2" stroke-linecap="round"><circle cx="30" cy="30" r="24"/><path d="M8 26 q22 -18 44 2 M10 38 q20 14 42 -6 M22 8 q-8 22 6 44 M36 8 q12 20 -4 44 M14 16 q20 6 32 30 M44 14 q-22 8 -30 32"/></g></svg>`;

export function riflessiWest({ done, salva, chat, me, onClose }) {
  const ROUNDS = 5; let times = [], vinti = 0, state = 'idle', t0 = 0, timer = null, ticT = null, rivT = null, round = 0, rivMs = 0, rivaleSparato = false, alive = true;
  const root = document.createElement('div'); root.className = 'fw-root';
  root.innerHTML = `<div class="fw-cielo"></div><div class="fw-sole"></div>${SVG_PAESE}<div class="fw-strada"></div><div class="fw-polvere"></div>
    <div class="fw-rivale"></div><div class="fw-nome"></div><div class="fw-rotolo-box">${SVG_ROTOLO}</div>
    <div class="fw-pistola">${SVG_PISTOLA}<div class="fw-vampa"></div></div>
    <div class="fw-flash"></div><div class="fw-msg"></div><div class="fw-cartello"></div>
    <div class="fw-hud"><button class="fw-b fw-x">✕</button><div class="fw-tit"><b>Mezzogiorno di fuoco</b><small></small></div><button class="fw-b fw-audio">${suonoOn() ? '🔊' : '🔇'}</button></div>
    <div class="fw-colpi"></div>`;
  document.body.append(root); document.body.style.overflow = 'hidden';
  const $ = (s) => root.querySelector(s), msg = $('.fw-msg'), cart = $('.fw-cartello'), riv = $('.fw-rivale'), nome = $('.fw-nome'), sub = $('.fw-tit small');
  $('.fw-x').onclick = (e) => { e.stopPropagation(); chiudi(); };
  $('.fw-audio').onclick = (e) => { e.stopPropagation(); try { localStorage.setItem('fw-suono', suonoOn() ? '0' : '1'); } catch {} e.target.textContent = suonoOn() ? '🔊' : '🔇'; if (suonoOn()) avviaVento(); else fermaVento(); };
  sub.textContent = done ? `Oggi: ${done.score} ms · ora è allenamento` : '5 duelli, conta la media · il primo giro va in classifica';
  const colpi = () => { $('.fw-colpi').innerHTML = Array.from({ length: ROUNDS }, (_, i) => `<i class="${i < times.length ? (i < times.length ? 'usato' : '') : ''}"></i>`).join(''); };
  const scritta = (t, cls = '') => { msg.className = 'fw-msg ' + cls; msg.innerHTML = t; };
  const cartello = (t) => { cart.innerHTML = t; cart.classList.remove('su'); void cart.offsetWidth; cart.classList.toggle('su', !!t); };
  function nuovoRivale() {
    const r = RIVALI[round % RIVALI.length]; riv.className = 'fw-rivale entra'; riv.innerHTML = svgRivale(r); nome.textContent = r.nome; nome.className = 'fw-nome su';
    rivMs = Math.round(r.base + (Math.random() - 0.5) * 70); return r;
  }
  function inizio() { scritta('<span class="fw-big">Duello all\'alba… anzi, al tramonto</span><span class="fw-small">Tocca per entrare in strada</span>'); colpi(); nuovoRivale(); }
  function prepara() {
    clearTimeout(timer); clearInterval(ticT); clearTimeout(rivT); rivaleSparato = false; avviaVento();
    state = 'wait'; cartello(''); root.classList.remove('fuoco', 'colpito');
    if (riv.classList.contains('morto') || riv.classList.contains('vinto')) nuovoRivale(); else riv.className = 'fw-rivale';
    scritta('<span class="fw-big">Mano sulla fondina…</span><span class="fw-small">Aspetta la campana</span>', 'attesa');
    let k = 0; ticT = setInterval(() => { tic(k++ % 2); root.classList.toggle('tic', k % 2 === 0); }, 500);
    timer = setTimeout(() => {
      clearInterval(ticT); state = 'go'; t0 = performance.now(); campana(); root.classList.add('fuoco'); scritta('FUOCO!', 'fuoco'); navigator.vibrate?.(30);
      rivT = setTimeout(() => { if (state !== 'go') return; rivaleSparato = true; riv.classList.add('spara'); sparo(true); root.classList.add('colpito'); navigator.vibrate?.([40, 30, 40]); }, rivMs);
    }, 1600 + Math.random() * 2800);
  }
  function spara() {
    const ms = Math.round(performance.now() - t0); clearTimeout(rivT); times.push(ms); state = 'between'; colpi();
    const g = $('.fw-pistola'); g.classList.remove('bang'); void g.offsetWidth; g.classList.add('bang'); sparo(); fumo();
    const r = RIVALI[round % RIVALI.length], vinto = !rivaleSparato && ms < rivMs;
    if (vinto) { vinti++; setTimeout(() => { riv.classList.add('morto'); fischio(); tonfo(); }, 60); scritta(`Hai battuto ${r.nome}!`, 'ok'); }
    else { riv.classList.add('vinto'); scritta(`${r.nome} è stato più veloce`, 'ko'); }
    cartello(`<b>${ms} ms</b><small>${r.nome}: ${rivMs} ms</small>`);
    round++;
    if (times.length >= ROUNDS) { state = 'end'; setTimeout(fine, 1500); return; }
    setTimeout(() => { if (state === 'between') scritta(`<span class="fw-small">Duello ${times.length + 1} di ${ROUNDS} · tocca per continuare</span>`); }, 1100);
  }
  function fumo() { const g = $('.fw-pistola'); for (let i = 0; i < 6; i++) { const f = document.createElement('i'); f.className = 'fw-fumo'; f.style.setProperty('--dx', (Math.random() * 40 - 10) + 'px'); f.style.setProperty('--dy', (-40 - Math.random() * 50) + 'px'); f.style.animationDelay = i * 50 + 'ms'; g.append(f); setTimeout(() => f.remove(), 1600); } }
  function presto() { clearTimeout(timer); clearInterval(ticT); state = 'early'; inceppata(); const g = $('.fw-pistola'); g.classList.remove('jam'); void g.offsetWidth; g.classList.add('jam'); scritta('<span class="fw-big">Troppo presto!</span><span class="fw-small">La pistola si è inceppata 😅 · tocca per riprovare</span>', 'ko'); navigator.vibrate?.(60); }
  function fine() {
    const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length); fermaVento(); fanfara();
    if (!done) salva(avg, { tempi: times, vinti });
    const titolo = vinti >= 5 ? 'Il più veloce del West' : vinti >= 3 ? 'Pistolero temuto' : vinti >= 1 ? 'Pistolero in erba' : 'Ricercato per lentezza';
    const p = document.createElement('div'); p.className = 'fw-over';
    p.innerHTML = `<div class="fw-wanted"><div class="fw-w-t">WANTED</div><div class="fw-w-s">vivo o morto</div><div class="fw-w-f"><span>${me.avatar || '🤠'}</span></div>
      <div class="fw-w-n">${String(me.username || '').replace(/[<>&]/g, '')}</div><div class="fw-w-ti">${titolo}</div><div class="fw-w-ms">${avg} <small>ms</small></div>
      <div class="fw-w-d">Duelli vinti: ${vinti} su ${ROUNDS}</div><div class="fw-w-r">Ricompensa: ${'⭐'.repeat(Math.max(1, vinti))}</div></div>
      <div class="fw-azioni"><button class="fw-btn oro fw-appendi">📜 Appendi il manifesto in chat</button><button class="fw-btn fw-ancora">🔁 Altro duello (allenamento)</button><button class="fw-btn fw-esci">Esci</button></div>
      <p class="fw-nota">${done ? `In classifica resta il tuo primo risultato di oggi (${done.score} ms).` : 'Punteggio salvato in classifica! 🏆'}</p>`;
    root.append(p);
    p.querySelector('.fw-appendi').onclick = async (e) => { e.target.disabled = true; const ok = await chat(`🤠 WANTED · Riflessi\n${avg} ms · ${titolo}\nDuelli vinti ${vinti}/${ROUNDS}`); e.target.textContent = ok ? '✅ Appeso in chat!' : '⚠️ Riprova'; if (!ok) e.target.disabled = false; };
    p.querySelector('.fw-ancora').onclick = () => { p.remove(); done = done || { score: avg }; times = []; vinti = 0; round = 0; state = 'idle'; sub.textContent = `Oggi: ${done.score} ms · ora è allenamento`; inizio(); };
    p.querySelector('.fw-esci').onclick = chiudi;
  }
  root.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.fw-hud, .fw-over')) return; ac();
    if (state === 'idle' || state === 'between' || state === 'early') prepara();
    else if (state === 'wait') presto();
    else if (state === 'go') spara();
  });
  function chiudi() { alive = false; clearTimeout(timer); clearInterval(ticT); clearTimeout(rivT); fermaVento(); root.remove(); document.body.style.overflow = ''; onClose?.(); }
  inizio();
  return { chiudi };
}

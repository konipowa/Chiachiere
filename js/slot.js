// 🎰 Slot dei regali: una vecchia slot machine con la leva vera da tirare giù col dito.
// apriSlot({ h, me, sl, onVinto, onChiudi }) → la macchina scende sullo schermo; il primo rullo si ferma sul nome di chi ha vinto.
let AC = null;
function ac() { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch { return null; } }
export function tono(f, t0, v, d, tipo = 'square') {
  const a = ac(); if (!a) return; const t = a.currentTime + t0;
  const o = a.createOscillator(), g = a.createGain(); o.type = tipo; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + 0.05);
}
export function botto(t0, v = 0.3) { // colpo sordo meccanico
  const a = ac(); if (!a) return; const t = a.currentTime + t0, n = Math.floor(a.sampleRate * 0.08), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = v;
  s.connect(f).connect(g).connect(a.destination); s.start(t); tono(110, t0, v * 0.5, 0.12, 'sine');
}
const scatto = () => tono(1800 + Math.random() * 400, 0, 0.03, 0.02);
export const campanelle = () => [1047, 1319, 1568, 2093, 1568, 2093, 2637].forEach((f, i) => { tono(f, i * 0.11, 0.06, 0.35, 'triangle'); tono(f * 2, i * 0.11, 0.02, 0.2, 'sine'); });
export const monete = () => { for (let i = 0; i < 14; i++) tono(3000 + Math.random() * 1500, 0.9 + i * 0.07, 0.025, 0.12, 'sine'); };

// cella del rullo: { a, c, n } = faccina di una persona, { t, s } = simbolo con scritta sotto
// apriSlot: pool = 3 elenchi di celle che girano; tira() → { fine: [3 celle], vinto, grosso } oppure null (niente tiro)
export function apriSlot({ h, per, insegna = 'JACKPOT', sotto = 'slot dei regali', targa, classe = '', pool, tira, dopo, chiudibile = false, extra = null, onChiudi, dice = 'Tira giù la leva!' }) {
  const cella = (x) => h('div', { class: 'slm-c' }, x.a ? h('span', { class: 'slm-av', style: `background:${x.c || '#ddd'}` }, x.a) : h('span', { class: 'slm-ico' }, x.t), x.n || x.s ? h('small', {}, x.n || x.s) : null);
  const caso = (l) => l[Math.floor(Math.random() * l.length)];
  const reels = pool.map((l) => h('div', { class: 'slm-reel' }, h('div', { class: 'slm-strip' }, cella(caso(l)))));
  const lampadine = (n) => Array.from({ length: n }, (_, i) => h('i', { style: `--i:${i}` }));
  const palla = h('div', { class: 'slm-palla' }), asta = h('div', { class: 'slm-asta' }), mano = h('div', { class: 'slm-mano' }, '👇');
  const leva = h('div', { class: 'slm-leva' }, h('div', { class: 'slm-perno' }), asta, palla, mano);
  const scritta = h('div', { class: 'slm-dice' }, dice);
  const mac = h('div', { class: 'slm ' + classe },
    h('div', { class: 'slm-cima' }, h('div', { class: 'slm-arco' }, lampadine(16)), h('div', { class: 'slm-insegna' }, h('b', {}, insegna), h('span', {}, sotto))),
    h('div', { class: 'slm-corpo' },
      h('div', { class: 'slm-lati' }, lampadine(7)), h('div', { class: 'slm-lati dx' }, lampadine(7)),
      h('div', { class: 'slm-cornice' }, h('div', { class: 'slm-fin' }, reels, h('div', { class: 'slm-linea' }), h('div', { class: 'slm-vetro' }))),
      targa ? h('div', { class: 'slm-targa' }, h('span', {}, '★'), targa, h('span', {}, '★')) : null,
      h('div', { class: 'slm-pulsanti' }, h('i'), h('i'), h('i')),
      leva),
    h('div', { class: 'slm-vassoio' }, h('div', { class: 'slm-bocca' })));
  let chiuso = false;
  const chiudi = () => { if (chiuso) return; chiuso = true; ov.classList.remove('on'); setTimeout(() => { ov.remove(); onChiudi?.(); }, 300); };
  const ov = h('div', { class: 'slm-ov' + (chiudibile ? ' gioco' : '') }, chiudibile ? h('button', { class: 'topo-x slm-x', 'aria-label': 'Chiudi', onclick: chiudi }, '✕') : null,
    per ? h('div', { class: 'slm-per' }, per) : null, mac, scritta, extra);
  document.body.append(ov); requestAnimationFrame(() => ov.classList.add('on'));

  // 🕹️ la leva: si trascina giù col dito; oltre metà corsa parte, sennò torna su con la molla
  const CORSA = 150; let y = 0, tirando = false, partita = false, y0 = 0, ultimoScatto = 0;
  const posa = (v) => { y = Math.max(0, Math.min(CORSA, v)); leva.style.setProperty('--y', y); const k = Math.floor(y / 18); if (k !== ultimoScatto) { ultimoScatto = k; scatto(); } };
  palla.addEventListener('pointerdown', (e) => { if (partita) return; tirando = true; y0 = e.clientY - y; palla.setPointerCapture(e.pointerId); leva.classList.add('presa'); mano.remove(); ac(); });
  palla.addEventListener('pointermove', (e) => { if (tirando) posa(e.clientY - y0); });
  const lascia = () => { if (!tirando) return; tirando = false; leva.classList.remove('presa'); if (y > CORSA * 0.6) via(); else molla(); };
  palla.addEventListener('pointerup', lascia); palla.addEventListener('pointercancel', lascia);
  // chi tocca invece di trascinare: la leva scende da sola
  leva.addEventListener('click', () => { if (partita || tirando || y > 5) return; mano.remove(); ac(); partita = true; let t = 0; const iv = setInterval(() => { t += 16; posa(CORSA * Math.min(1, t / 260)); if (t >= 260) { clearInterval(iv); partita = false; via(); } }, 16); });
  function molla() { leva.classList.add('molla'); posa(0); setTimeout(() => leva.classList.remove('molla'), 450); }
  async function via() {
    if (partita) return; partita = true; navigator.vibrate?.(50); botto(0, 0.35); molla();
    mac.classList.remove('vinto', 'perso'); ov.classList.remove('vinto');
    scritta.textContent = 'Gira… gira…'; mac.classList.add('gira');
    const tic = setInterval(() => tono(900 + Math.random() * 200, 0, 0.015, 0.02), 70);
    // i rulli partono subito; intanto il server decide
    reels.forEach((r) => r.classList.add('va'));
    let res = null; try { res = await tira(); } catch { res = null; }
    if (!res) { clearInterval(tic); reels.forEach((r) => r.classList.remove('va')); mac.classList.remove('gira'); scritta.textContent = dice; partita = false; return; }
    const tempi = [1.5, 2.2, 3.0];
    reels.forEach((r, k) => {
      const st = r.firstChild, ora = st.lastChild, giro = Array.from({ length: 8 + k * 5 }, () => cella(caso(pool[k])));
      st.replaceChildren(ora, ...giro, cella(res.fine[k]));
      st.style.transition = 'none'; st.style.transform = 'translateY(0)'; void st.offsetHeight;
      const hC = ora.offsetHeight, n = st.children.length;
      st.style.transition = `transform ${tempi[k]}s cubic-bezier(.2,.65,.25,1.04)`; st.style.transform = `translateY(-${(n - 1) * hC}px)`;
      r.classList.remove('stop');
      setTimeout(() => { r.classList.remove('va'); r.classList.add('stop'); botto(0, 0.25); navigator.vibrate?.(25); if (k === 2) clearInterval(tic);
        // a rullo fermo tengo solo l'ultima cella, così la prossima tirata riparte da lì
        setTimeout(() => { st.style.transition = 'none'; st.replaceChildren(st.lastChild); st.style.transform = 'translateY(0)'; }, 320); }, tempi[k] * 1000);
    });
    setTimeout(() => {
      mac.classList.remove('gira');
      if (res.vinto) {
        mac.classList.add('vinto'); ov.classList.add('vinto'); scritta.textContent = res.testo || '🎉 Hai vinto!';
        campanelle(); if (res.grosso) monete(); navigator.vibrate?.(res.grosso ? [40, 60, 40, 60, 160] : [40, 60, 80]);
        const nm = res.grosso ? 18 : 5;
        for (let i = 0; i < nm; i++) { const m = h('i', { class: 'slm-moneta', style: `--x:${(Math.random() - 0.5) * 260}px;--h:${120 + Math.random() * 160}px;--r:${Math.random() * 900}deg;animation-delay:${0.3 + i * 0.06}s` }, '🪙'); mac.querySelector('.slm-vassoio').append(m); setTimeout(() => m.remove(), 3000); }
      } else { mac.classList.add('perso'); scritta.textContent = res.testo || 'Niente, riprova!'; tono(220, 0, 0.05, 0.25, 'triangle'); tono(165, 0.2, 0.05, 0.35, 'triangle'); }
      partita = false;
      dopo?.(ov, res);
    }, tempi[2] * 1000 + 350);
  }
  return { ov, chiudi, scritta };
}

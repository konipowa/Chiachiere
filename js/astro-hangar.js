// 🛠️ Hangar di Astro Assalto: il menu prima di decollare. Scegli la nave e l'arma, compri modifiche con gli ⭐ astrocrediti
// (si guadagnano giocando; le 🪙 monete del Borgo, valuta comune, si cambiano in astrocrediti),
// con una musichetta tranquilla in sottofondo. Acquisti e prezzi li decide il server (astro_mio / astro_compra / astro_equip).
import { NAVI, ABIL, ARMI, MOD } from './astro-dati.js?v=198';
import { naveSprite } from './astro.js?v=198';
import { audio } from './retro/core.js?v=198';

/* ---------- 🎵 musica chill: accordi lenti, arpeggio morbido, basso ---------- */
function musicaChill() {
  let AC; try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch { return { stop() {}, vol() {} }; }
  const master = AC.createGain(); master.gain.value = 0; const lp = AC.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500; lp.Q.value = 0.4;
  // un'eco leggera dà l'aria "spaziale"
  const eco = AC.createDelay(1); eco.delayTime.value = 0.43; const ecoG = AC.createGain(); ecoG.gain.value = 0.28;
  lp.connect(master); lp.connect(eco); eco.connect(ecoG); ecoG.connect(eco); ecoG.connect(master); master.connect(AC.destination);
  const F = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const ACC = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]]; // Fmaj7 · Em7 · Dm7 · Cmaj7
  const nota = (m, t, d, v, tipo, att = 0.02) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = tipo; o.frequency.value = F(m); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.setValueAtTime(v, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(lp); o.start(t); o.stop(t + d + 0.05); };
  const BATT = 60 / 72; let bar = 0, prossimo = 0, timer = null, vivo = true;
  const giro = () => {
    if (!vivo) return;
    if (AC.state === 'suspended') AC.resume();
    const t0 = Math.max(AC.currentTime + 0.05, prossimo), a = ACC[bar % 4];
    for (const m of a) nota(m, t0, BATT * 4.2, 0.045, 'sine', 0.9);                // tappeto
    nota(a[0] - 12, t0, BATT * 3.6, 0.09, 'triangle', 0.05);                        // basso
    const ord = bar % 2 ? [3, 2, 1, 2, 0, 1, 2, 3] : [0, 1, 2, 3, 2, 1, 3, 2];
    ord.forEach((i, k) => { if (k === 3 && bar % 4 === 1) return; nota(a[i] + 12, t0 + k * BATT / 2, BATT * 1.1, 0.05, 'triangle'); });
    if (bar % 4 === 3) nota(a[3] + 24, t0 + BATT * 3, BATT * 2, 0.03, 'sine', 0.2);  // una nota alta ogni tanto
    bar++; prossimo = t0 + BATT * 4; timer = setTimeout(giro, (prossimo - AC.currentTime - 0.3) * 1000);
  };
  const vol = (on) => master.gain.linearRampToValueAtTime(on ? 0.9 : 0, AC.currentTime + 0.6);
  giro(); vol(audio.on);
  return { vol, stop() { vivo = false; clearTimeout(timer); try { master.gain.linearRampToValueAtTime(0, AC.currentTime + 0.4); setTimeout(() => AC.close(), 600); } catch {} } };
}

export async function apriHangar({ sb, toast, errMsg, onGioca, onClose }) {
  const { data: mio, error } = await sb.rpc('astro_mio');
  if (error || !mio) { toast?.(errMsg ? errMsg(error) : 'Hangar non raggiungibile'); return onGioca({ nave: 'freccia', arma: 'blaster', mod: {} }); }
  let H = mio, scheda = 'navi', vista = H.nave; // vista = la nave che sto guardando (anche non comprata)
  const el = (t, c, ...k) => { const e = document.createElement(t); if (c) e.className = c; for (const x of k.flat()) if (x != null && x !== false) e.append(x.nodeType ? x : document.createTextNode(x)); return e; };
  const root = el('div', 'ah-root');
  const cv = el('canvas', 'ah-cv'); const monete = el('b'), bCambio = el('button', 'ah-cambio', '🪙→⭐'); const bMus = el('button', 'ah-ic', audio.on ? '🔊' : '🔇'), bX = el('button', 'ah-ic', '✕');
  const nome = el('div', 'ah-nome'), descr = el('div', 'ah-descr'), stat = el('div', 'ah-stat'), lista = el('div', 'ah-lista');
  const tabs = el('div', 'ah-tabs', [['navi', '🚀 Navi'], ['armi', '🔫 Armi'], ['mod', '🛠️ Modifiche']].map(([k, t]) => { const b = el('button', '', t); b.dataset.k = k; b.onclick = () => { scheda = k; disegna(); }; return b; }));
  const bVia = el('button', 'ah-via', '🚀 DECOLLA');
  root.append(el('div', 'ah-top', bX, el('div', 'ah-tit', 'HANGAR'), el('div', 'ah-mon', '⭐ ', monete), bCambio, bMus), el('div', 'ah-scena', cv, nome, descr), stat, tabs, lista, bVia);
  document.body.append(root); document.body.style.overflow = 'hidden'; requestAnimationFrame(() => root.classList.add('on'));
  const mus = musicaChill();
  // la musica parte davvero al primo tocco (i telefoni la bloccano prima)
  const primo = () => { root.removeEventListener('pointerdown', primo); mus.vol(audio.on); }; root.addEventListener('pointerdown', primo);
  bMus.onclick = () => { audio.on = !audio.on; localStorage.setItem('retro-audio', audio.on ? '1' : '0'); bMus.textContent = audio.on ? '🔊' : '🔇'; mus.vol(audio.on); };
  let vivo = true;
  const chiudi = (dopo) => { vivo = false; mus.stop(); root.classList.remove('on'); setTimeout(() => { root.remove(); document.body.style.overflow = ''; dopo?.(); }, 250); };
  bX.onclick = () => chiudi(onClose);
  bVia.onclick = () => { const cfg = { nave: H.nave, arma: H.arma, mod: H.mod || {} }; chiudi(() => onGioca(cfg)); };

  // 💱 cambio: le monete del Borgo (valuta comune) diventano astrocrediti
  bCambio.onclick = () => {
    const per = H.listino.per_moneta, box = el('div', 'ah-pop'), chiudiPop = () => box.remove();
    const scelta = (m) => { const b = el('button', 'ah-b compra', `${m.toLocaleString('it-IT')} 🪙 → ${(m * per).toLocaleString('it-IT')} ⭐`); if (H.monete < m) { b.classList.add('povero'); b.disabled = true; }
      b.onclick = async () => { const { data, error: e } = await sb.rpc('astro_cambia', { p_monete: m }); if (e) return toast?.(errMsg(e), 3500); H = data; chiudiPop(); disegna(); toast?.(`💱 Cambiate: +${(m * per).toLocaleString('it-IT')} ⭐`, 2500); }; return b; };
    const importi = [100, 500, 1000, 2500].filter((m) => m <= Math.max(H.monete, 100));
    box.append(el('div', 'ah-pop-c', el('b', '', '💱 Cambio valuta'), el('p', '', `Le monete del Borgo valgono in tutti i giochi. Qui 1 🪙 = ${per} ⭐ astrocrediti.`), el('p', 'ah-hai', `Hai ${H.monete.toLocaleString('it-IT')} 🪙 e ${H.crediti.toLocaleString('it-IT')} ⭐`),
      ...importi.map(scelta), H.monete > 0 && !importi.includes(H.monete) ? scelta(H.monete) : null, (() => { const b = el('button', 'ah-b', 'Chiudi'); b.onclick = chiudiPop; return b; })()));
    box.onclick = (e) => { if (e.target === box) chiudiPop(); }; root.append(box);
  };

  /* ---------- la nave in vetrina ---------- */
  const stelle = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), s: 0.3 + Math.random() * 1.5 }));
  let t = 0;
  function scena() {
    if (!vivo) return; requestAnimationFrame(scena); t++;
    const dpr = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (cv.width !== w * dpr) { cv.width = w * dpr; cv.height = h * dpr; }
    const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
    const N = NAVI[vista];
    x.fillStyle = '#fff'; for (const s of stelle) { const sx = ((s.x * w - t * s.s * 0.5) % w + w) % w; x.globalAlpha = 0.3 + s.s * 0.4; x.fillRect(sx, s.y * h, s.s * 2.2, s.s * 0.8); } x.globalAlpha = 1;
    const cx = w / 2, cy = h * 0.5 + Math.sin(t * 0.04) * 6, k = Math.min(3.2, w / 110);
    const g = x.createRadialGradient(cx, cy, 4, cx, cy, 120); g.addColorStop(0, N.col + '55'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    // fiamma del motore
    x.globalCompositeOperation = 'lighter'; const fl = (26 + Math.random() * 10) * k * 0.5; const fg = x.createRadialGradient(cx - 30 * k, cy, 1, cx - 30 * k, cy, fl); fg.addColorStop(0, '#fff'); fg.addColorStop(0.3, N.col); fg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = fg; x.fillRect(cx - 30 * k - fl, cy - fl, fl * 2, fl * 2); x.globalCompositeOperation = 'source-over';
    x.save(); x.translate(cx, cy); x.rotate(Math.sin(t * 0.025) * 0.05); x.drawImage(naveSprite(vista), -32 * k, -22 * k, 64 * k, 44 * k); x.restore();
    if (!H.navi.includes(vista)) { x.font = '900 26px system-ui'; x.textAlign = 'center'; x.fillText('🔒', cx + 44 * k * 0.6, cy - 16 * k); }
  }
  scena();

  /* ---------- schede ---------- */
  const barra = (t2, v, max, txt) => el('div', 'ah-bar', el('span', '', t2), (() => { const b = el('i'); const f = el('u'); f.style.width = `${Math.min(100, (v / max) * 100)}%`; b.append(f); return b; })(), el('em', '', txt));
  const prezzoBtn = (prezzo, fn) => { const b = el('button', 'ah-b compra', `${prezzo.toLocaleString('it-IT')} ⭐`); if (H.crediti < prezzo) b.classList.add('povero'); b.onclick = fn; return b; };
  async function compra(cosa, prezzo, nomeCosa) {
    if (H.crediti < prezzo) return toast?.(`Ti mancano ${(prezzo - H.crediti).toLocaleString('it-IT')} ⭐: li guadagni a ogni partita, o cambi le monete del Borgo con 🪙→⭐`, 4000);
    const { data, error: e } = await sb.rpc('astro_compra', { p_cosa: cosa }); if (e) return toast?.(errMsg(e), 3500);
    H = data; if (cosa.startsWith('nave:')) vista = H.nave; navigator.vibrate?.([30, 40, 60]); toast?.(`✅ ${nomeCosa}: fatto!`, 2500); disegna(); root.classList.add('festa'); setTimeout(() => root.classList.remove('festa'), 700);
  }
  async function usa(nave, arma) { const { data, error: e } = await sb.rpc('astro_equip', { p_nave: nave, p_arma: arma }); if (e) return toast?.(errMsg(e)); H = data; disegna(); }
  function disegna() {
    monete.textContent = H.crediti.toLocaleString('it-IT');
    const N = NAVI[vista], A = N.abil ? ABIL[N.abil] : null, m = H.mod || {};
    nome.textContent = `${N.n}${H.nave === vista ? ' · in uso' : ''}`; nome.style.color = N.col;
    descr.replaceChildren(el('span', '', N.desc), A ? el('div', 'ah-abil', el('b', '', `${A.ico} ${A.n}: `), A.desc) : null);
    stat.replaceChildren(barra('Danno', N.danno * (1 + 0.1 * (m.cannoni || 0)), 2, `×${(N.danno * (1 + 0.1 * (m.cannoni || 0))).toFixed(2)}`), barra('Robustezza', N.vite + (m.scafo || 0), 8, `${N.vite} vite${m.scafo ? ` + ${m.scafo} 🛡️` : ''}`), barra('Velocità', N.vel, 1.4, `×${N.vel.toFixed(2)}`));
    for (const b of tabs.children) b.classList.toggle('on', b.dataset.k === scheda);
    const L = H.listino, carte = [];
    if (scheda === 'navi') for (const [k, n] of Object.entries(NAVI)) {
      const mia = H.navi.includes(k), img = el('canvas', 'ah-mini'); img.width = 128; img.height = 88; img.getContext('2d').drawImage(naveSprite(k), 0, 0, 128, 88);
      const c = el('div', 'ah-carta' + (vista === k ? ' vista' : '') + (H.nave === k ? ' uso' : ''), img, el('b', '', n.n), el('small', '', `${n.vite} vite · danno ×${n.danno}`),
        H.nave === k ? el('span', 'ah-b inuso', '✓ In uso') : mia ? (() => { const b = el('button', 'ah-b', 'Usa'); b.onclick = (e) => { e.stopPropagation(); vista = k; usa(k, H.arma); }; return b; })() : prezzoBtn(L.nave[k], (e) => { e.stopPropagation(); compra('nave:' + k, L.nave[k], n.n); }));
      c.onclick = () => { vista = k; disegna(); }; carte.push(c);
    }
    if (scheda === 'armi') for (const [k, a] of Object.entries(ARMI)) {
      const mia = H.armi.includes(k);
      carte.push(el('div', 'ah-carta larga' + (H.arma === k ? ' uso' : ''), el('span', 'ah-ico', a.ico), el('b', '', a.n), el('small', '', a.desc),
        H.arma === k ? el('span', 'ah-b inuso', '✓ In uso') : mia ? (() => { const b = el('button', 'ah-b', 'Usa'); b.onclick = () => usa(H.nave, k); return b; })() : prezzoBtn(L.arma[k], () => compra('arma:' + k, L.arma[k], a.n))));
    }
    if (scheda === 'mod') for (const [k, d] of Object.entries(MOD)) {
      const lv = m[k] || 0, pr = L.mod[k][lv];
      carte.push(el('div', 'ah-carta larga', el('span', 'ah-ico', d.ico), el('b', '', d.n), el('div', 'ah-liv', Array.from({ length: d.max }, (_, i) => el('i', i < lv ? 'on' : ''))), el('small', '', d.desc),
        pr == null ? el('span', 'ah-b inuso', 'Al massimo') : prezzoBtn(pr, () => compra('mod:' + k, pr, `${d.n} livello ${lv + 1}`))));
    }
    lista.replaceChildren(...carte);
    bVia.textContent = `🚀 DECOLLA con ${NAVI[H.nave].n} + ${ARMI[H.arma].n}`;
  }
  disegna();
  return { chiudi };
}

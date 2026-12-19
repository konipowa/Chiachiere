// 🛠️ Hangar di Astro Assalto: il menu prima di decollare. Scegli la nave e l'arma, compri modifiche con gli ⭐ astrocrediti
// (si guadagnano giocando; le 🪙 monete del Borgo, valuta comune, si cambiano in astrocrediti),
// con una musichetta tranquilla in sottofondo. Acquisti e prezzi li decide il server (astro_mio / astro_compra / astro_equip).
import { NAVI, ABIL, ARMI, MOD } from './astro-dati.js?v=229';
import { MISSIONI, CAPO, CAPITOLI } from './astro-missioni.js?v=229';
import { naveSprite } from './astro.js?v=229';
import { audio } from './retro/core.js?v=229';
import { musicaMenu } from './astro-musica.js?v=229';

export async function apriHangar({ sb, toast, errMsg, onGioca, onClose }) {
  const { data: mio, error } = await sb.rpc('astro_mio');
  if (error || !mio) { toast?.(errMsg ? errMsg(error) : 'Hangar non raggiungibile'); return onGioca({ nave: 'freccia', arma: 'blaster', mod: {} }); }
  let H = mio, scheda = 'missioni', vista = H.nave;
  // 🏆 premi di fine capitolo appena arrivati (anche per chi li aveva già finiti prima dei capitoli)
  for (const p of mio.premi_nuovi || []) setTimeout(() => toast?.(`🏆 Capitolo ${p.capitolo} completato: +${p.gemme} 💎 e la nave ${NAVI[p.nave]?.n || p.nave}!`, 5000), 800); // vista = la nave che sto guardando (anche non comprata)
  const el = (t, c, ...k) => { const e = document.createElement(t); if (c) e.className = c; for (const x of k.flat()) if (x != null && x !== false) e.append(x.nodeType ? x : document.createTextNode(x)); return e; };
  const root = el('div', 'ah-root');
  const cv = el('canvas', 'ah-cv'); const monete = el('b'), bCambio = el('button', 'ah-cambio', '🪙→⭐'); const bMus = el('button', 'ah-ic', audio.on ? '🔊' : '🔇'), bX = el('button', 'ah-ic', '✕');
  const nome = el('div', 'ah-nome'), descr = el('div', 'ah-descr'), stat = el('div', 'ah-stat'), lista = el('div', 'ah-lista');
  const tabs = el('div', 'ah-tabs', [['missioni', '🎖️ Missioni'], ['navi', '🚀 Navi'], ['armi', '🔫 Armi'], ['mod', '🛠️ Pezzi']].map(([k, t]) => { const b = el('button', '', t); b.dataset.k = k; b.onclick = () => { scheda = k; disegna(); }; return b; }));
  const bVia = el('button', 'ah-via', '🚀 DECOLLA');
  root.append(el('div', 'ah-top', bX, el('div', 'ah-tit', 'HANGAR'), el('div', 'ah-mon', '⭐ ', monete), bCambio, bMus), el('div', 'ah-scena', cv, nome, descr), stat, tabs, lista, bVia);
  document.body.append(root); document.body.style.overflow = 'hidden'; requestAnimationFrame(() => root.classList.add('on'));
  const mus = musicaMenu(); // 🎶 allegra e orecchiabile (Kamy)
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
    const scelta = (m) => { const b = el('button', 'ah-b compra', `${m.toLocaleString('it-IT')} 🪙 → ${Math.floor(m * per).toLocaleString('it-IT')} ⭐`); if (H.monete < m) { b.classList.add('povero'); b.disabled = true; }
      b.onclick = async () => { const { data, error: e } = await sb.rpc('astro_cambia', { p_monete: m }); if (e) return toast?.(errMsg(e), 3500); H = data; chiudiPop(); disegna(); toast?.(`💱 Cambiate: +${Math.floor(m * per).toLocaleString('it-IT')} ⭐`, 2500); }; return b; };
    const importi = [1000, 5000, 10000, 25000].filter((m) => m <= Math.max(H.monete, 1000));
    box.append(el('div', 'ah-pop-c', el('b', '', '💱 Cambio valuta'), el('p', '', per < 1 ? `Le monete del Borgo valgono in tutti i giochi. Qui ${Math.round(1 / per)} 🪙 = 1 ⭐ astrocredito.` : `Le monete del Borgo valgono in tutti i giochi. Qui 1 🪙 = ${per} ⭐ astrocrediti.`), el('p', 'ah-hai', `Hai ${H.monete.toLocaleString('it-IT')} 🪙 e ${H.crediti.toLocaleString('it-IT')} ⭐`),
      ...importi.map(scelta), H.monete >= 10 && !importi.includes(H.monete - H.monete % 10) ? scelta(H.monete - H.monete % 10) : null, (() => { const b = el('button', 'ah-b', 'Chiudi'); b.onclick = chiudiPop; return b; })()));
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
    descr.replaceChildren(...[el('span', '', N.desc), A ? el('div', 'ah-abil', el('b', '', `${A.ico} ${A.n}: `), A.desc) : null].filter(Boolean));
    stat.replaceChildren(barra('Danno', N.danno * (1 + 0.1 * (m.cannoni || 0)), 2, `×${(N.danno * (1 + 0.1 * (m.cannoni || 0))).toFixed(2)}`), barra('Robustezza', N.vite + (m.scafo || 0), 8, `${N.vite} vite${m.scafo ? ` + ${m.scafo} 🛡️` : ''}`), barra('Velocità', N.vel, 1.4, `×${N.vel.toFixed(2)}`));
    for (const b of tabs.children) b.classList.toggle('on', b.dataset.k === scheda);
    const L = H.listino, carte = [];
    if (scheda === 'missioni') {
      const fatte = H.missioni || {};
      const caps = H.capitoli || [], tutte = Object.keys(fatte).length >= MISSIONI.length;
      carte.push(el('div', 'ah-capo', (() => { const d = el('div', 'ah-capo-f'); d.innerHTML = CAPO; return d; })(), el('div', '', el('b', '', caps.includes(3) ? 'Capitano Bora · Ammiraglio 🎖️' : 'Capitano Bora'), el('small', '', tutte ? 'Hai finito tutti i capitoli, Ammiraglio! Rigioca per le stelle che mancano.' : 'Ho un lavoro per te, marinaio. Finisci un capitolo e c\'è un bel premio.'))));
      for (const C of CAPITOLI) {
        const mis = MISSIONI.filter((m) => m.cap === C.n), primaAperta = MISSIONI.indexOf(mis[0]) === 0 || fatte[MISSIONI[MISSIONI.indexOf(mis[0]) - 1].id] != null;
        carte.push(el('div', 'ah-cap' + (caps.includes(C.n) ? ' fatto' : '') + (primaAperta ? '' : ' chiuso'), el('b', '', `${C.ico} Capitolo ${C.n} · ${C.titolo}`), el('small', '', caps.includes(C.n) ? `✅ Completato · premio ritirato: ${C.premio}` : primaAperta ? `🏆 Premio: ${C.premio}` : `🔒 Si apre finendo il Capitolo ${C.n - 1} · premio: ${C.premio}`)));
        mis.forEach((m) => {
          const i = MISSIONI.indexOf(m), aperta = i === 0 || fatte[MISSIONI[i - 1].id] != null, st = fatte[m.id] || 0;
          const b = el('button', 'ah-b' + (aperta ? ' parti' : ''), aperta ? (st ? '🔁 Rigioca' : '▶ Parti') : '🔒 Bloccata'); b.disabled = !aperta;
          b.onclick = () => { const cfg = { nave: H.nave, arma: H.arma, mod: H.mod || {}, missione: m.id }; chiudi(() => onGioca(cfg)); };
          carte.push(el('div', 'ah-carta larga ah-mis' + (aperta ? '' : ' chiusa') + (st ? ' fatta' : ''), el('span', 'ah-ico', aperta ? m.ico : '🔒'), el('b', '', `${i + 1}. ${m.n}`),
            el('div', 'ah-stelle', [1, 2, 3].map((k) => el('i', k <= st ? 'on' : '', '★'))), el('small', '', m.desc), el('em', 'ah-premio', st ? `fatta · rigiocando ⭐ ${Math.round(m.premio * 0.15)}+` : `premio ⭐ ${m.premio}`), b));
        });
      }
    }
    if (scheda === 'navi') for (const [k, n] of Object.entries(NAVI)) {
      const mia = H.navi.includes(k), img = el('canvas', 'ah-mini'); img.width = 128; img.height = 88; img.getContext('2d').drawImage(naveSprite(k), 0, 0, 128, 88);
      const c = el('div', 'ah-carta' + (vista === k ? ' vista' : '') + (H.nave === k ? ' uso' : ''), img, el('b', '', n.n), el('small', '', `${n.vite} vite · danno ×${n.danno}`),
        H.nave === k ? el('span', 'ah-b inuso', '✓ In uso') : mia ? (() => { const b = el('button', 'ah-b', 'Usa'); b.onclick = (e) => { e.stopPropagation(); vista = k; usa(k, H.arma); }; return b; })()
          : n.premio ? el('span', 'ah-b premio', `🏆 Capitolo ${n.premio}`) : prezzoBtn(L.nave[k], (e) => { e.stopPropagation(); compra('nave:' + k, L.nave[k], n.n); }));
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
    bVia.textContent = scheda === 'missioni' ? `♾️ Modalità libera · ${NAVI[H.nave].n} + ${ARMI[H.arma].n}` : `🚀 DECOLLA con ${NAVI[H.nave].n} + ${ARMI[H.arma].n}`;
  }
  disegna();
  return { chiudi };
}

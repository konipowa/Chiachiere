// 🎟️ Gratta e Vinci — idea di Kamy. Biglietti a gemme e quello del Rione (con le monete del Borgo).
// Il premio lo decide il server quando compri (gratta_compra), con le stesse proporzioni dei biglietti veri:
// si vince spesso poco, il premio grosso quasi mai, e in media torna indietro il 65-70%. Massimo 10 biglietti al giorno.
// Qui si gratta col dito (la monetina): sotto ci sono 9 importi, se ne trovi 3 uguali vinci quell'importo.
let D;
export function initGratta(deps) { D = deps; }

const BIGLIETTI = {
  caffe: { nome: 'Gratta il Caffè', ico: '☕', costo: 2, valuta: 'gemme', vince: '1 su 4', max: 200, tema: 'caffe', motto: 'Un caffè e via: trova 3 importi uguali!' },
  bora: { nome: 'Bora Fortunata', ico: '🌬️', costo: 5, valuta: 'gemme', vince: '1 su 3,5', max: 2000, tema: 'bora', motto: 'Se la bora tira dalla tua parte…' },
  tesoro: { nome: 'Tesoro di Trieste', ico: '💰', costo: 10, valuta: 'gemme', vince: '1 su 3', max: 25000, tema: 'tesoro', motto: 'Il biglietto dei sogni: 25.000 💎 in palio' },
  rione: { nome: 'Gratta del Rione', ico: '🏘️', costo: 100, valuta: 'monete', vince: '1 su 3', max: 50000, tema: 'rione', motto: 'Con le monete del tuo rione del Borgo' },
};
const val = (b, n) => `${n.toLocaleString('it-IT')} ${b.valuta === 'gemme' ? '💎' : '🪙'}`;

// ─── suono del grattare (rumore filtrato) e della vincita
let AC = null;
const ac = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch { return null; } };
let rumore = null, ultimoSuono = 0;
function graffio() {
  const a = ac(); if (!a || Date.now() - ultimoSuono < 60) return; ultimoSuono = Date.now();
  if (!rumore) { rumore = a.createBuffer(1, a.sampleRate * 0.12, a.sampleRate); const d = rumore.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); }
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = rumore; f.type = 'bandpass'; f.frequency.value = 2500 + Math.random() * 1500; f.Q.value = 0.8; g.gain.value = 0.12;
  s.connect(f).connect(g).connect(a.destination); s.start();
}
function fanfara(grande) { const a = ac(); if (!a) return; const t = a.currentTime; (grande ? [523, 659, 784, 1047, 784, 1047, 1319] : [659, 784, 988]).forEach((fr, k) => { const o = a.createOscillator(), g = a.createGain(), tt = t + k * 0.11; o.type = 'triangle'; o.frequency.value = fr; g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.12, tt + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.3); o.connect(g).connect(a.destination); o.start(tt); o.stop(tt + 0.32); }); }

export async function openGratta() {
  const { h, sb, S, toast, errMsg } = D;
  const root = h('div', { class: 'gv-root' }); document.body.append(root); document.body.style.overflow = 'hidden';
  const chiudi = () => { root.remove(); document.body.style.overflow = ''; D.loadGemme?.(); };
  let monete = null, oggi = 0;

  async function saldi() {
    // quanti biglietti oggi: me lo dice il server a ogni acquisto (rimasti); il limite lo controlla comunque lui
    const { data: r } = await sb.from('borgo_rioni').select('coins').eq('user_id', S.me.id).maybeSingle();
    monete = r ? r.coins : null; try { const x = JSON.parse(localStorage.getItem('gv-oggi') || '{}'); oggi = x.d === new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }) ? x.n : 0; } catch { oggi = 0; }
  }
  async function vetrina() {
    await saldi();
    const { data: sospesi } = await sb.rpc('gratta_da_grattare');
    const gemme = S.gemme?.saldo ?? 0;
    root.replaceChildren(
      h('div', { class: 'gv-top' }, h('button', { class: 'gv-x', onclick: chiudi }, '✕'), h('div', {}, h('b', {}, '🎟️ Gratta e Vinci'), h('small', {}, `💎 ${gemme.toLocaleString('it-IT')}${monete != null ? ` · 🪙 ${monete.toLocaleString('it-IT')}` : ''}`))),
      h('div', { class: 'gv-main' },
        (sospesi || []).length ? h('div', { class: 'gv-sospesi' }, h('b', {}, '✋ Hai biglietti da grattare'), (sospesi || []).map((t) => h('button', { class: 'gv-chip', onclick: () => biglietto(t.tipo, t) }, `${BIGLIETTI[t.tipo]?.ico || '🎟️'} ${BIGLIETTI[t.tipo]?.nome || t.tipo}`))) : '',
        Object.entries(BIGLIETTI).map(([k, b]) => { const no = b.valuta === 'monete' ? monete == null || monete < b.costo : gemme < b.costo;
          return h('button', { class: `gv-card gv-${b.tema}` + (no ? ' no' : ''), onclick: () => (oggi >= 10 ? toast('Per oggi basta così: massimo 10 biglietti al giorno 🙂') : no ? toast(b.valuta === 'monete' ? (monete == null ? 'Serve un rione nel Borgo per avere le monete 🏘️' : `Ti servono ${b.costo} 🪙`) : `Ti servono ${b.costo} 💎`) : biglietto(k)) },
            h('span', { class: 'gv-card-ico' }, b.ico), h('span', { class: 'gv-card-t' }, h('b', {}, b.nome), h('small', {}, b.motto), h('small', { class: 'gv-card-q' }, `Si vince ${b.vince} · fino a ${val(b, b.max)}`)),
            h('span', { class: 'gv-card-p' }, val(b, b.costo))); }),
        h('p', { class: 'gv-nota' }, `Oggi: ${oggi}/10 biglietti. Come i Gratta e Vinci veri, in media restituiscono un po' meno di quanto spendi: è un gioco, non un modo per fare gemme 😉`)));
  }

  async function biglietto(tipo, esistente = null) {
    const b = BIGLIETTI[tipo]; ac();
    let t = esistente;
    if (!t) { const { data, error } = await sb.rpc('gratta_compra', { p_tipo: tipo }); if (error) return toast(errMsg(error)); t = { ...data, tipo }; D.loadGemme?.();
      oggi = 10 - (data.rimasti ?? 10 - oggi - 1); try { localStorage.setItem('gv-oggi', JSON.stringify({ d: new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }), n: oggi })); } catch {} }
    let scoperto = false;
    const griglia = h('div', { class: 'gv-griglia' }, t.celle.map((v) => h('div', { class: 'gv-cella' }, h('b', {}, v.toLocaleString('it-IT')), h('small', {}, b.valuta === 'gemme' ? '💎' : '🪙'))));
    const tela = h('canvas', { class: 'gv-tela' }), moneta = h('div', { class: 'gv-moneta' }, '🪙');
    const zona = h('div', { class: 'gv-zona' }, griglia, tela, moneta);
    const esito = h('div', { class: 'gv-esito' }), azioni = h('div', { class: 'gv-azioni' });
    const tutto = h('button', { class: 'gv-btn', onclick: () => scopri() }, '✨ Gratta tutto');
    azioni.append(tutto);
    root.replaceChildren(
      h('div', { class: 'gv-top' }, h('button', { class: 'gv-x', onclick: () => (scoperto ? vetrina() : toast('Prima gratta il biglietto (o "Gratta tutto") 🙂')) }, '‹'), h('div', {}, h('b', {}, `${b.ico} ${b.nome}`), h('small', {}, 'Trova 3 importi uguali'))),
      h('div', { class: 'gv-main' }, h('div', { class: `gv-biglietto gv-${b.tema}` },
        h('div', { class: 'gv-testa' }, h('span', {}, b.ico), h('div', {}, h('b', {}, b.nome.toUpperCase()), h('small', {}, `Premio massimo ${val(b, b.max)}`))),
        zona, h('div', { class: 'gv-piede' }, 'Gratta con il dito. Se trovi 3 importi uguali, vinci quell\'importo.')), esito, azioni));
    // ─── la patina argentata da grattare
    requestAnimationFrame(() => {
      const r = zona.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
      tela.width = r.width * dpr; tela.height = r.height * dpr; const c = tela.getContext('2d', { willReadFrequently: true }); c.scale(dpr, dpr);
      const gr = c.createLinearGradient(0, 0, r.width, r.height); gr.addColorStop(0, '#d9dde3'); gr.addColorStop(0.45, '#aab1ba'); gr.addColorStop(0.55, '#eef1f4'); gr.addColorStop(1, '#9aa2ad');
      c.fillStyle = gr; c.fillRect(0, 0, r.width, r.height);
      for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(255,255,255,${Math.random() * 0.25})`; c.fillRect(Math.random() * r.width, Math.random() * r.height, 1.5, 1.5); }
      c.fillStyle = 'rgba(70,78,90,.55)'; c.font = '800 15px system-ui, sans-serif'; c.textAlign = 'center';
      for (let y = 26; y < r.height; y += 44) for (let x = (y / 44) % 2 ? 60 : 20; x < r.width + 40; x += 120) c.fillText('GRATTA QUI', x, y);
      c.globalCompositeOperation = 'destination-out';
      let giu = false, ultimo = null, controllo = 0;
      const punto = (e) => { const rr = tela.getBoundingClientRect(); return [e.clientX - rr.left, e.clientY - rr.top]; };
      const gratta = (e) => {
        const [x, y] = punto(e); moneta.style.transform = `translate(${x - 22}px, ${y - 22}px) rotate(${(x + y) % 40 - 20}deg)`; moneta.style.opacity = 1;
        if (!giu || scoperto) return;
        c.lineWidth = 34; c.lineCap = 'round'; c.beginPath(); c.moveTo(...(ultimo || [x, y])); c.lineTo(x, y); c.stroke(); ultimo = [x, y]; graffio();
        if (Date.now() - controllo > 350) { controllo = Date.now(); if (percentuale() > 0.6) scopri(); }
      };
      const percentuale = () => { const d = c.getImageData(0, 0, tela.width, tela.height).data; let vuoti = 0, tot = 0; for (let i = 3; i < d.length; i += 64) { tot++; if (d[i] === 0) vuoti++; } return vuoti / tot; };
      tela.addEventListener('pointerdown', (e) => { giu = true; ultimo = null; tela.setPointerCapture(e.pointerId); gratta(e); });
      tela.addEventListener('pointermove', gratta);
      const su = () => { giu = false; ultimo = null; moneta.style.opacity = 0; };
      tela.addEventListener('pointerup', su); tela.addEventListener('pointercancel', su);
    });
    async function scopri() {
      if (scoperto) return; scoperto = true; tutto.remove();
      tela.classList.add('via'); moneta.remove();
      const { data, error } = await sb.rpc('gratta_scopri', { p_id: t.id }); if (error) return toast(errMsg(error));
      const p = data?.premio || 0;
      // evidenzio i 3 importi vincenti
      if (p > 0) { let n = 0; griglia.querySelectorAll('.gv-cella').forEach((cl, i) => { if (t.celle[i] === p && n < 3) { cl.classList.add('vince'); n++; } }); }
      setTimeout(() => {
        esito.replaceChildren(p > 0 ? h('div', { class: 'gv-vinto' + (p >= b.costo * 10 ? ' grande' : '') }, h('small', {}, p === b.costo ? 'Biglietto rimborsato' : 'HAI VINTO'), h('b', {}, val(b, p)))
          : h('div', { class: 'gv-perso' }, h('b', {}, 'Non hai vinto…'), h('small', {}, 'Sarà per la prossima! 🍀')));
        if (p > 0) { fanfara(p >= b.costo * 10); navigator.vibrate?.(p >= b.costo * 10 ? [40, 60, 40, 60, 120] : [30, 40, 30]); coriandoli(p >= b.costo * 10 ? 40 : 16); }
        D.loadGemme?.();
        azioni.replaceChildren(oggi < 10 ? h('button', { class: 'gv-btn oro', onclick: () => biglietto(tipo) }, `🎟️ Un altro · ${val(b, b.costo)}`) : h('p', { class: 'gv-nota' }, 'Per oggi hai grattato 10 biglietti: ci vediamo domani 🙂'),
          h('button', { class: 'gv-btn', onclick: vetrina }, 'Torna ai biglietti'));
      }, 450);
    }
  }
  function coriandoli(n) { for (let k = 0; k < n; k++) { const s = h('span', { class: 'bo-fly' }, ['🎉', '✨', '💎', '🍀', '⭐'][k % 5]); s.style.left = innerWidth / 2 + 'px'; s.style.top = innerHeight * 0.45 + 'px'; s.style.zIndex = 200; s.style.setProperty('--dx', (Math.random() - 0.5) * 380 + 'px'); s.style.setProperty('--dy', -80 - Math.random() * 300 + 'px'); document.body.append(s); setTimeout(() => s.remove(), 1300); } }
  await vetrina();
}

// 🎟️ Gratta e Vinci — idea di Kamy. Biglietti a gemme e quello del Rione (con le monete del Borgo).
// Il premio lo decide il server quando compri (gratta_compra), con le stesse proporzioni dei biglietti veri:
// si vince spesso poco, il premio grosso quasi mai, e in media torna indietro il 65-70%. Massimo 10 biglietti al giorno.
// Ogni biglietto ha il suo giochino (lo schema lo prepara il server attorno al premio) e ogni casella ha la sua patina.
let D;
export function initGratta(deps) { D = deps; }

const BIGLIETTI = {
  caffe: { nome: 'Gratta il Caffè', ico: '☕', costo: 2, valuta: 'gemme', vince: '1 su 4', max: 200, tema: 'caffe', motto: 'Un caffè e via: trova 3 importi uguali!' },
  bora: { nome: 'Bora Fortunata', ico: '🌬️', costo: 5, valuta: 'gemme', vince: '1 su 3,5', max: 2000, tema: 'bora', motto: 'Se la bora tira dalla tua parte…' },
  tesoro: { nome: 'Tesoro di Trieste', ico: '💰', costo: 10, valuta: 'gemme', vince: '1 su 3', max: 25000, tema: 'tesoro', motto: 'Il biglietto dei sogni: 25.000 💎 in palio' },
  rione: { nome: 'Gratta del Rione', ico: '🏘️', costo: 100, valuta: 'monete', vince: '1 su 3', max: 50000, tema: 'rione', motto: 'Con le monete del tuo rione del Borgo' },
};
const TEMI = {
  caffe: { patina: ['#e9dcc9', '#b89a74', '#f6ecdd', '#a8865c'], seme: '☕', sotto: 'IL CAFFÈ CHE PORTA FORTUNA', serie: 'CF' },
  bora: { patina: ['#dfe8f2', '#9fb2c6', '#f2f6fa', '#8aa0b8'], seme: '⛵', sotto: 'SOFFIA LA FORTUNA SUL GOLFO', serie: 'BR' },
  tesoro: { patina: ['#fff1b8', '#d9a62e', '#fff8d6', '#b88412'], seme: '💎', sotto: 'IL GRANDE TESORO DI TRIESTE', serie: 'TS' },
  rione: { patina: ['#e5efe2', '#a3b99b', '#f3f8f1', '#8ea786'], seme: '🏠', sotto: 'LOTTERIA DEL TUO RIONE', serie: 'RN' },
};
const codice = (id, t) => `${TEMI[t].serie} ${String(parseInt(String(id).replace(/[^0-9a-f]/gi, '').slice(0, 7), 16) % 9999999).padStart(7, '0')}`;
const barre = (id) => { const h0 = parseInt(String(id).replace(/[^0-9a-f]/gi, '').slice(-8), 16) || 1; let x = h0, out = ''; for (let i = 0; i < 34; i++) { x = (x * 1103515245 + 12345) >>> 0; out += `<i style="width:${1 + (x % 3)}px"></i>`; } return out; };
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
function nota(fr, quando, dur = 0.25, vol = 0.12, tipo = 'triangle') { const a = ac(); if (!a) return; const t = a.currentTime + quando, o = a.createOscillator(), g = a.createGain(); o.type = tipo; o.frequency.value = fr; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02); }
const tic = () => nota(1400 + Math.random() * 300, 0, 0.06, 0.05, 'sine'); // casella scoperta
const ding = (forte) => { nota(988, 0, 0.3, forte ? 0.14 : 0.1); nota(1319, 0.09, 0.45, forte ? 0.14 : 0.1); }; // coppia / numero uguale
const tris = () => [784, 988, 1175, 1568].forEach((f, k) => nota(f, k * 0.08, 0.35, 0.12)); // tris!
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
          return h('button', { class: `gv-card gv-${b.tema}` + (no ? ' no' : ''), 'data-seme': TEMI[k].seme, onclick: () => (oggi >= 10 ? toast('Per oggi basta così: massimo 10 biglietti al giorno 🙂') : no ? toast(b.valuta === 'monete' ? (monete == null ? 'Serve un rione nel Borgo per avere le monete 🏘️' : `Ti servono ${b.costo} 🪙`) : `Ti servono ${b.costo} 💎`) : biglietto(k)) },
            h('span', { class: 'gv-card-ico' }, b.ico), h('span', { class: 'gv-card-t' }, h('b', {}, b.nome), h('small', {}, b.motto), h('small', { class: 'gv-card-q' }, `Si vince ${b.vince} · fino a ${val(b, b.max)}`)),
            h('span', { class: 'gv-card-p' }, val(b, b.costo))); }),
        h('p', { class: 'gv-nota' }, `Oggi: ${oggi}/10 biglietti. Come i Gratta e Vinci veri, in media restituiscono un po' meno di quanto spendi: è un gioco, non un modo per fare gemme 😉`)));
  }

  async function biglietto(tipo, esistente = null) {
    const b = BIGLIETTI[tipo]; ac();
    let t = esistente;
    if (!t) { const { data, error } = await sb.rpc('gratta_compra', { p_tipo: tipo }); if (error) return toast(errMsg(error)); t = { ...data, tipo }; D.loadGemme?.();
      oggi = 10 - (data.rimasti ?? 10 - oggi - 1); try { localStorage.setItem('gv-oggi', JSON.stringify({ d: new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' }), n: oggi })); } catch {} }
    const sc = t.schema || { gioco: 'tris', celle: t.celle || [] }; // i biglietti vecchi erano tutti "3 uguali"
    const u = b.valuta === 'gemme' ? '💎' : '🪙', num = (n) => Number(n).toLocaleString('it-IT');
    let finito = false;
    const celle = []; // { el, tela, info }
    const cella = (cls, info, ...dentro) => { const tela = h('canvas', { class: 'gv-pat' }); const el = h('div', { class: 'gv-c ' + cls }, ...dentro, tela); celle.push({ el, tela, info, fatto: false }); return el; };
    let regola, corpo;
    if (sc.gioco === 'numeri') {
      regola = 'Se un TUO NUMERO è uguale a un NUMERO VINCENTE, vinci il premio sotto!';
      corpo = h('div', { class: 'gv-campo' },
        h('div', { class: 'gv-et' }, 'NUMERI VINCENTI'),
        h('div', { class: 'gv-g2' }, sc.vincenti.map((n) => cella('vinc', { k: 'v', n }, h('b', {}, n)))),
        h('div', { class: 'gv-et' }, 'I TUOI NUMERI'),
        h('div', { class: 'gv-g3' }, sc.tuoi.map((x) => cella('tuo', { k: 't', n: x.n }, h('b', {}, x.n), h('small', {}, `${num(x.p)} ${u}`)))));
    } else if (sc.gioco === 'simbolo') {
      regola = 'Trova il 💎 in uno scrigno e vinci il premio scritto sotto!';
      corpo = h('div', { class: 'gv-campo' }, h('div', { class: 'gv-g3' }, sc.scrigni.map((x) => cella('scrigno', { s: x.s }, h('span', { class: 'gv-sim' }, x.s), h('small', {}, `${num(x.p)} ${u}`)))));
    } else if (sc.gioco === 'piazza') {
      regola = '3 casette uguali in fila (anche in diagonale) e vinci il PREMIO!';
      corpo = h('div', { class: 'gv-campo' }, h('div', { class: 'gv-g3' }, sc.case.map((c, i) => cella('casa', { i, c }, h('span', { class: 'gv-sim' }, c)))),
        cella('premio', { k: 'p' }, h('small', {}, 'PREMIO'), h('b', {}, `${num(sc.premio)} ${u}`)));
    } else {
      regola = 'Trova 3 importi uguali e vinci quell\'importo!';
      corpo = h('div', { class: 'gv-campo' }, h('div', { class: 'gv-g3' }, sc.celle.map((v) => cella('tazza', { v }, h('b', {}, num(v)), h('small', {}, u)))));
    }
    const zona = h('div', { class: 'gv-zona' }, corpo);
    const esito = h('div', { class: 'gv-esito' }), azioni = h('div', { class: 'gv-azioni' });
    const tutto = h('button', { class: 'gv-btn', onclick: () => grattaTutto() }, '✨ Gratta tutto');
    azioni.append(tutto);
    root.replaceChildren(
      h('div', { class: 'gv-top' }, h('button', { class: 'gv-x', onclick: () => (finito ? vetrina() : toast('Prima gratta il biglietto (o "Gratta tutto") 🙂')) }, '‹'), h('div', {}, h('b', {}, `${b.ico} ${b.nome}`), h('small', {}, `${celle.length} caselle da grattare`))),
      h('div', { class: 'gv-main' }, h('div', { class: `gv-biglietto gv-${b.tema}`, 'data-seme': TEMI[tipo].seme },
        h('div', { class: 'gv-testa' }, h('span', { class: 'gv-logo' }, b.ico), h('div', {}, h('small', { class: 'gv-sopra' }, TEMI[tipo].sotto), h('b', {}, b.nome), h('span', { class: 'gv-max' }, `FINO A ${val(b, b.max)}`)),
          h('span', { class: 'gv-prezzo' }, val(b, b.costo))),
        h('div', { class: 'gv-regola' }, `★ ${regola} ★`),
        zona,
        h('div', { class: 'gv-piede' }, (() => { const e = h('span', { class: 'gv-barre' }); e.innerHTML = barre(t.id); return e; })(), h('small', {}, codice(t.id, tipo)))), esito, azioni));

    // ─── ogni casella ha la sua patina
    const P = TEMI[tipo].patina;
    requestAnimationFrame(() => {
      const dpr = Math.min(2, devicePixelRatio || 1);
      for (const c of celle) {
        const r = c.el.getBoundingClientRect(); c.w = r.width; c.h = r.height;
        c.tela.width = r.width * dpr; c.tela.height = r.height * dpr; const x = c.ctx = c.tela.getContext('2d', { willReadFrequently: true }); x.scale(dpr, dpr);
        const gr = x.createLinearGradient(0, 0, r.width, r.height); gr.addColorStop(0, P[0]); gr.addColorStop(0.4, P[1]); gr.addColorStop(0.55, P[2]); gr.addColorStop(1, P[3]);
        x.fillStyle = gr; x.fillRect(0, 0, r.width, r.height);
        const n = (r.width * r.height) / 12;
        for (let i = 0; i < n; i++) { x.fillStyle = Math.random() < 0.7 ? `rgba(255,255,255,${Math.random() * 0.4})` : `rgba(0,0,0,${Math.random() * 0.1})`; x.fillRect(Math.random() * r.width, Math.random() * r.height, 1.3, 1.3); }
        x.globalAlpha = 0.42; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `${Math.min(r.width, r.height) * 0.42}px system-ui, sans-serif`; x.fillText(TEMI[tipo].seme, r.width / 2, r.height / 2);
        x.globalAlpha = 1; x.globalCompositeOperation = 'destination-out'; x.lineCap = 'round'; x.lineJoin = 'round';
      }
    });
    // ─── si gratta su tutto il biglietto: il dito passa da una casella all'altra
    let giu = false, ultimo = null, rects = [], controllo = 0;
    const misura = () => { rects = celle.map((c) => c.tela.getBoundingClientRect()); };
    const segno = (e) => {
      if (!giu || finito) return;
      const p = [e.clientX, e.clientY], a = ultimo || p; ultimo = p; let tocca = false;
      celle.forEach((c, i) => {
        if (c.fatto || !c.ctx) return; const r = rects[i], R = 16;
        if (Math.max(a[0], p[0]) < r.left - R || Math.min(a[0], p[0]) > r.right + R || Math.max(a[1], p[1]) < r.top - R || Math.min(a[1], p[1]) > r.bottom + R) return;
        c.ctx.lineWidth = 26; c.ctx.beginPath(); c.ctx.moveTo(a[0] - r.left, a[1] - r.top); c.ctx.lineTo(p[0] - r.left, p[1] - r.top); c.ctx.stroke(); c.toccata = true; tocca = true;
      });
      if (tocca) graffio();
      if (Date.now() - controllo > 180) { controllo = Date.now(); celle.forEach((c) => { if (c.toccata && !c.fatto) { c.toccata = false; if (quanto(c) > 0.45) rivela(c); } }); }
    };
    const quanto = (c) => { const d = c.ctx.getImageData(0, 0, c.tela.width, c.tela.height).data; let v = 0, tot = 0; for (let i = 3; i < d.length; i += 32) { tot++; if (d[i] === 0) v++; } return v / tot; };
    zona.addEventListener('pointerdown', (e) => { giu = true; ultimo = null; misura(); zona.setPointerCapture(e.pointerId); segno(e); });
    zona.addEventListener('pointermove', segno);
    const su = () => { giu = false; ultimo = null; celle.forEach((c) => { if (c.toccata && !c.fatto) { c.toccata = false; if (quanto(c) > 0.45) rivela(c); } }); };
    zona.addEventListener('pointerup', su); zona.addEventListener('pointercancel', su);

    // ─── casella scoperta: tic, e se fa coppia/tris suona
    const visti = celle.filter.bind(celle);
    function rivela(c) {
      if (c.fatto) return; c.fatto = true; c.el.classList.add('aperta'); tic();
      controlla(c);
      if (celle.every((x) => x.fatto)) fine();
    }
    const segna = (lista, cls) => lista.forEach((x) => { x.el.classList.remove('coppia'); x.el.classList.add(cls); });
    function controlla(c) {
      const i = c.info;
      if (sc.gioco === 'tris') {
        const uguali = visti((x) => x.fatto && x.info.v === i.v);
        if (uguali.length === 3) { segna(uguali, 'vince'); tris(); } else if (uguali.length === 2) { segna(uguali, 'coppia'); ding(); }
      } else if (sc.gioco === 'numeri') {
        const altri = visti((x) => x.fatto && x !== c && x.info.k !== i.k && x.info.n === i.n);
        if (altri.length) { segna([c, ...altri], 'vince'); ding(true); }
      } else if (sc.gioco === 'simbolo') {
        if (i.s === '💎') { segna([c], 'vince'); ding(true); }
      } else if (sc.gioco === 'piazza' && i.k !== 'p') {
        const L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]], casa = (k) => celle[k];
        let suono = 0;
        for (const l of L.filter((l) => l.includes(i.i))) {
          const cs = l.map(casa), aperte = cs.filter((x) => x.fatto), stesse = aperte.filter((x) => x.info.c === i.c);
          if (aperte.length === 3 && stesse.length === 3) { segna(cs, 'vince'); suono = 2; }
          else if (stesse.length === 2 && aperte.length === 2) { cs.filter((x) => x.fatto).forEach((x) => x.el.classList.contains('vince') || x.el.classList.add('coppia')); suono = Math.max(suono, 1); }
        }
        if (suono === 2) { tris(); const pr = celle.find((x) => x.info.k === 'p'); pr && pr.fatto && pr.el.classList.add('vince'); } else if (suono === 1) ding();
      } else if (sc.gioco === 'piazza') {
        if (celle.some((x) => x.el.classList.contains('vince'))) c.el.classList.add('vince');
      }
    }
    async function grattaTutto() {
      tutto.disabled = true; tutto.textContent = '✨ …';
      for (const c of celle) { if (finito) break; if (c.fatto) continue; rivela(c); await new Promise((r) => setTimeout(r, 230)); }
    }
    async function fine() {
      if (finito) return; finito = true; tutto.remove();
      const { data, error } = await sb.rpc('gratta_scopri', { p_id: t.id }); if (error) return toast(errMsg(error));
      const p = data?.premio || 0;
      setTimeout(() => {
        esito.replaceChildren(p > 0 ? h('div', { class: 'gv-vinto' + (p >= b.costo * 10 ? ' grande' : '') }, h('small', {}, p === b.costo ? 'Biglietto rimborsato' : 'HAI VINTO'), h('b', {}, val(b, p)))
          : h('div', { class: 'gv-perso' }, h('b', {}, 'Non hai vinto…'), h('small', {}, 'Sarà per la prossima! 🍀')));
        if (p > 0) { fanfara(p >= b.costo * 10); navigator.vibrate?.(p >= b.costo * 10 ? [40, 60, 40, 60, 120] : [30, 40, 30]); coriandoli(p >= b.costo * 10 ? 40 : 16); }
        D.loadGemme?.();
        azioni.replaceChildren(oggi < 10 ? h('button', { class: 'gv-btn oro', onclick: () => biglietto(tipo) }, `🎟️ Un altro · ${val(b, b.costo)}`) : h('p', { class: 'gv-nota' }, 'Per oggi hai grattato 10 biglietti: ci vediamo domani 🙂'),
          h('button', { class: 'gv-btn', onclick: vetrina }, 'Torna ai biglietti'));
        esito.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      }, 650);
    }
  }
  function coriandoli(n) { for (let k = 0; k < n; k++) { const s = h('span', { class: 'bo-fly' }, ['🎉', '✨', '💎', '🍀', '⭐'][k % 5]); s.style.left = innerWidth / 2 + 'px'; s.style.top = innerHeight * 0.45 + 'px'; s.style.zIndex = 200; s.style.setProperty('--dx', (Math.random() - 0.5) * 380 + 'px'); s.style.setProperty('--dy', -80 - Math.random() * 300 + 'px'); document.body.append(s); setTimeout(() => s.remove(), 1300); } }
  await vetrina();
}

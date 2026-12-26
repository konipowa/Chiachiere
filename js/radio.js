// 📻 La radio con la manopola (idea di Kamy, 26 dic 2026). Canali nella tabella `radio_canali` (si cambiano senza pubblicare),
// controllati ogni 6 ore dalla funzione `radio-controllo`. Abbonamento a gemme: `radio_accesso` + RPC `radio_attiva` (prova / giorno / settimana).
// L'audio va dalla radio al telefono: non passa da Supabase. Per zittire il resto dell'app: js/porta-audio.js.
import { zittisci, collegaRadio } from './porta-audio.js?v=254';
import { tour } from './tour.js?v=254';
let D = null, A = null, canali = [], acc = undefined, ora = -1, stato = 'spenta', tentativo = 0, sveglia = null, casa = null, fruscio = null, attesa = false;
const K = 'radio-canali', valida = () => !!acc && new Date(acc.fino) > new Date();
const leggi = () => { try { return JSON.parse(localStorage.getItem(K)) || []; } catch { return []; } };
export function initRadio(dip) { D = dip; }
export const radioStato = () => ({ stato, canale: canali[ora]?.nome || null, ora, n: canali.length, accesa: stato !== 'spenta' });

async function carica() {
  canali = canali.length ? canali : leggi();
  const [c, a] = await Promise.all([D.sb.from('radio_canali').select('id,nome,genere,emoji,colore,url,riserva,ok,attiva,tipo').eq('attiva', true).order('ordine'), D.sb.from('radio_accesso').select('fino,prova_at').maybeSingle()]);
  if (c.data?.length) { const id = canali[ora]?.id, prova = document.createElement('audio');
    const nuovi = c.data.filter((x) => (x.ok !== false && (!/^hls/.test(x.tipo || '') || prova.canPlayType('application/vnd.apple.mpegurl'))) || x.id === id);
    canali = nuovi; if (id) ora = canali.findIndex((x) => x.id === id); try { localStorage.setItem(K, JSON.stringify(canali)); } catch { /* pieno */ } }
  if (!a.error) acc = a.data || null; else if (acc === undefined) acc = null;
}

/* ---------- il suono ---------- */
function lettore() {
  if (A) return A; A = new Audio(); A.preload = 'none'; A.setAttribute('playsinline', '');
  A.addEventListener('playing', () => { if (stato !== 'spenta') { stato = 'suona'; clearTimeout(sveglia); frusciaBasta(); dipingi(); } });
  A.addEventListener('waiting', () => { if (stato === 'suona') { stato = 'cerca'; dipingi(); guardia(); } });
  A.addEventListener('error', () => { if (stato === 'cerca' || stato === 'suona') riserva(); });
  A.addEventListener('pause', () => { if (stato === 'suona' && !attesa) { stato = 'pausa'; dipingi(); } }); // telefonata, cuffie staccate
  collegaRadio({ el: A, pausa() { attesa = true; A.pause(); stato = 'pausa'; dipingi(); }, riprendi() { if (attesa && ora >= 0) { attesa = false; suona(); } } });
  return A;
}
function guardia() { clearTimeout(sveglia); sveglia = setTimeout(() => { if (stato === 'cerca') riserva(); }, 12000); }
function suona(url) {
  const c = canali[ora]; if (!c) return; const a = lettore(); if (!url) tentativo = 0; attesa = false;
  stato = 'cerca'; zittisci(true); a.src = url || c.url; a.play().catch((e) => { if (e.name === 'NotAllowedError') { stato = 'pausa'; frusciaBasta(); dipingi(); } });
  guardia(); dipingi();
  if ('mediaSession' in navigator) try {
    navigator.mediaSession.metadata = new MediaMetadata({ title: `${c.emoji} ${c.nome}`, artist: c.genere, album: 'Radio Chiacchiere', artwork: [{ src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }] });
    const S = (n, f) => { try { navigator.mediaSession.setActionHandler(n, f); } catch { /* non c'è */ } };
    S('play', () => suona()); S('pause', () => { A.pause(); stato = 'pausa'; dipingi(); }); S('stop', spegni);
    S('nexttrack', () => vai(ora + 1 >= canali.length ? 0 : ora + 1)); S('previoustrack', () => vai(ora <= 0 ? canali.length - 1 : ora - 1)); S('seekto', null);
  } catch { /* vecchi telefoni */ }
}
function riserva() {
  const c = canali[ora]; clearTimeout(sveglia); if (!c) return;
  if (!tentativo && c.riserva) { tentativo = 1; return suona(c.riserva); }
  stato = 'muta'; frusciaBasta(); A.pause(); dipingi();
}
export function spegni() {
  if (stato !== 'spenta') navigator.vibrate?.([12, 30, 12]);
  stato = 'spenta'; ora = -1; attesa = false; clearTimeout(sveglia); frusciaBasta();
  if (A) { A.pause(); A.removeAttribute('src'); A.load(); } zittisci(false);
  if ('mediaSession' in navigator) { navigator.mediaSession.metadata = null; navigator.mediaSession.playbackState = 'none'; }
  dipingi();
}
export function vai(n) { // -1 = spenta
  if (n < 0) return spegni(); if (!valida()) return nega();
  ora = Math.min(n, canali.length - 1); try { localStorage.setItem('radio-ultima', canali[ora].id); } catch { /* */ } suona();
}
// fruscio tra una stazione e l'altra
function fruscia() {
  if (fruscio) return; try {
    const C = globalThis.__acRadio ||= (() => { const c = new (window.AudioContext || window.webkitAudioContext)(); c.__radio = true; return c; })(); C.resume?.();
    const b = C.createBuffer(1, C.sampleRate, C.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (0.6 + 0.4 * Math.sin(i / 900));
    const s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 2200; f.Q.value = 0.5; g.gain.setValueAtTime(0.0001, C.currentTime); g.gain.linearRampToValueAtTime(0.07, C.currentTime + 0.08);
    s.connect(f); f.connect(g); g.connect(C.destination); s.start(); fruscio = { s, f, g, C };
  } catch { /* senza fruscio */ }
}
function frusciaBasta() { if (!fruscio) return; const { s, g, C } = fruscio; fruscio = null; g.gain.setTargetAtTime(0, C.currentTime, 0.12); s.stop(C.currentTime + 0.6); }

/* ---------- la radio grande ---------- */
const GIRO = 290; // gradi dal «clic» di spento all'ultima stazione
const passo = () => GIRO / Math.max(1, canali.length), gradi = (n) => -GIRO / 2 + (n + 1) * passo();
const quando = (d) => { const x = new Date(d), h = x.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }), g = Math.round((new Date(x).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 864e5); return g === 0 ? `oggi alle ${h}` : g === 1 ? `domani alle ${h}` : `${x.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })} alle ${h}`; };
let gir = null; // angolo mentre si gira
function dipingi() {
  D?.aggiornaBottone?.(); if ('mediaSession' in navigator && stato !== 'spenta') navigator.mediaSession.playbackState = stato === 'pausa' ? 'paused' : 'playing';
  if (!casa?.isConnected) return; const n = gir ? gir.n : ora, c = canali[n], q = (s) => casa.querySelector(s);
  q('.rd-man').style.transform = `rotate(${gir ? gir.a : gradi(n)}deg)`; casa.classList.toggle('accesa', n >= 0); casa.classList.toggle('suona', stato === 'suona' && !gir);
  casa.style.setProperty('--rc', c?.colore || '#8a7a64');
  const posto = gir ? (gir.a + GIRO / 2) / passo() - 1 : n; q('.rd-nastro').style.transform = `translateX(${-(posto + 1) * 92}px)`; q('.rd-nastro').style.transition = gir ? 'none' : '';
  casa.querySelectorAll('.rd-st').forEach((x, i) => x.classList.toggle('qui', i === n + 1));
  q('.rd-nome').textContent = c ? `${c.emoji} ${c.nome}` : 'Spenta';
  q('.rd-gen').textContent = !c ? (valida() ? 'Gira la manopola per accenderla' : 'Accendila qui sotto') : gir ? c.genere : stato === 'cerca' ? 'Sintonizzo…' : stato === 'muta' ? 'Non prende: prova un\'altra stazione' : stato === 'pausa' ? '⏸ In pausa: tocca qui per riprendere' : c.genere;
  const p = q('.rd-piede'); const chiave = `${valida()}|${acc?.fino}|${acc?.prova_at}`; if (p.dataset.k !== chiave) { p.dataset.k = chiave; p.replaceChildren(...piede()); }
}
function piede() {
  const { h } = D, compra = async (cosa) => {
    if (compra.busy) return; compra.busy = true; const { data, error } = await D.sb.rpc('radio_attiva', { p_cosa: cosa }); compra.busy = false;
    if (error) return D.toast(D.errMsg(error)); const prima = valida(); acc = { fino: data.fino, prova_at: acc?.prova_at || (cosa === 'prova' ? new Date().toISOString() : null) }; navigator.vibrate?.([20, 40, 20, 40, 60]);
    dipingi(); D.toast(prima ? '📻 Radio allungata!' : '📻 Radio attiva: gira la manopola!', 3500); if (!prima) casa?.querySelector('.rd-man')?.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.7)' }, { filter: 'brightness(1)' }], { duration: 700, iterations: 2 });
  };
  const b = (cosa, t, s, cls = '') => h('button', { class: 'rd-pz ' + cls, onclick: () => compra(cosa) }, h('b', {}, t), h('small', {}, s));
  const prezzi = h('div', { class: 'rd-prezzi' }, b('giorno', '20 💎', '24 ore'), b('settimana', '100 💎', '7 giorni'));
  if (valida()) return [h('p', { class: 'rd-fino' }, `✅ Attiva fino a ${quando(acc.fino)}`), h('details', { class: 'rd-piu' }, h('summary', {}, '➕ Allungala'), prezzi)];
  return [acc && !acc.prova_at || !acc ? b('prova', '🎁 Provala gratis', '24 ore, solo la prima volta', 'grat') : h('p', { class: 'rd-fino' }, 'La radio è scaduta: riaccendila quando vuoi'), prezzi];
}
function nega() {
  if (stato !== 'spenta') spegni(); D.toast('📻 Prima attiva la radio: il primo giorno è gratis!'.replace(acc?.prova_at ? ': il primo giorno è gratis!' : '§', acc?.prova_at ? ' con le gemme' : ''));
  casa?.querySelector('.rd-piede')?.animate([{ transform: 'none' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(8px)' }, { transform: 'none' }], { duration: 260, iterations: 2 });
}
function manopola(m) { // si gira col dito attorno al centro, a scatti
  const ang = (e) => { const r = m.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180 / Math.PI; };
  let ult = 0, giu = false, mosso = 0;
  m.addEventListener('pointerdown', (e) => { e.preventDefault(); giu = true; mosso = 0; ult = ang(e); try { m.setPointerCapture(e.pointerId); } catch { /* */ } });
  m.addEventListener('pointermove', (e) => {
    if (!giu) return; const a = ang(e); let d = a - ult; if (d > 180) d -= 360; if (d < -180) d += 360; ult = a; mosso += Math.abs(d); if (mosso < 4) return;
    gir ||= { a: gradi(ora), n: ora }; gir.a = Math.max(-GIRO / 2, Math.min(GIRO / 2, gir.a + d));
    const n = Math.max(-1, Math.min(canali.length - 1, Math.round((gir.a + GIRO / 2) / passo()) - 1));
    if (n !== gir.n) { gir.n = n; navigator.vibrate?.(n < 0 ? 25 : 8); if (n >= 0 && valida()) { fruscia(); zittisci(true); if (fruscio) fruscio.f.frequency.setTargetAtTime(1200 + Math.random() * 2600, fruscio.C.currentTime, 0.05); if (A && stato === 'suona') A.volume = 0.25; } else if (n < 0) frusciaBasta(); }
    dipingi();
  });
  const su = () => { if (!giu) return; giu = false; if (A) A.volume = 1; const g = gir; gir = null; if (!g) return; if (g.n === ora && stato === 'suona') { frusciaBasta(); return dipingi(); } if (g.n >= 0 && !valida()) frusciaBasta(); vai(g.n); dipingi(); };
  m.addEventListener('pointerup', su); m.addEventListener('pointercancel', su);
  m.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); vai(Math.max(-1, Math.min(canali.length - 1, ora + d))); } });
}
export async function apriRadio() {
  if (casa?.isConnected) return; const { h } = D; canali = canali.length ? canali : leggi();
  const chiudi = () => { const c = casa; casa = null; c?.classList.add('via'); setTimeout(() => c?.remove(), 220); };
  const nastro = () => h('div', { class: 'rd-nastro' }, h('button', { class: 'rd-st', onclick: () => vai(-1) }, h('i', {}), 'OFF'), canali.map((c, i) => h('button', { class: 'rd-st', onclick: () => vai(i) }, h('i', {}), c.nome)));
  const man = h('div', { class: 'rd-man', role: 'slider', tabindex: 0, 'aria-label': 'Manopola: gira per cambiare stazione' }, h('span', {}));
  casa = h('div', { class: 'rd', onclick: (e) => { if (e.target === e.currentTarget) chiudi(); } }, h('div', { class: 'rd-cassa' },
    h('div', { class: 'rd-testa' }, h('b', {}, '📻 Radio Chiacchiere'), h('button', { 'aria-label': 'Come funziona', onclick: () => spiega() }, '?'), h('button', { 'aria-label': 'Chiudi', onclick: chiudi }, '✕')),
    h('div', { class: 'rd-vetro' }, h('div', { class: 'rd-fin' }, nastro()), h('div', { class: 'rd-ago' }), h('button', { class: 'rd-disp', onclick: () => { if (stato === 'pausa' || stato === 'muta') suona(); } }, h('b', { class: 'rd-nome' }), h('small', { class: 'rd-gen' })), h('div', { class: 'rd-eq' }, Array.from({ length: 14 }, () => h('i', {})))),
    h('div', { class: 'rd-mezzo' }, h('div', { class: 'rd-tela' }), h('div', { class: 'rd-giro' }, h('div', { class: 'rd-tacche' }), h('em', { class: 'rd-off' }, 'OFF'), man)),
    h('div', { class: 'rd-frecce' }, h('button', { 'aria-label': 'Stazione prima', onclick: () => vai(ora < 0 ? canali.length - 1 : ora - 1) }, '‹'), h('button', { class: 'rd-spegni', onclick: () => { if (ora >= 0) return spegni(); const u = canali.findIndex((c) => c.id === localStorage.getItem('radio-ultima')); vai(Math.max(0, u)); } }, '⏻'), h('button', { 'aria-label': 'Stazione dopo', onclick: () => vai(ora + 1 >= canali.length ? 0 : ora + 1) }, '›')),
    h('div', { class: 'rd-piede' })));
  manopola(man); document.body.append(casa); dipingi();
  const io = casa; await carica().catch(() => {}); if (casa !== io) return;
  casa.querySelector('.rd-fin').replaceChildren(nastro()); casa.querySelector('.rd-piede').dataset.k = ''; dipingi(); if (stato !== 'spenta' && !valida()) spegni();
  if (!localStorage.getItem('radio-tutorial')) setTimeout(() => { if (casa === io) spiega(); }, 500);
}
function spiega() {
  try { localStorage.setItem('radio-tutorial', '1'); } catch { /* */ }
  tour([
    { dove: '.rd-cassa', testo: `📻 Questa è la radio! ${canali.length} stazioni vere: RTL, 105, Radio 80, Deejay e anche quelle di Trieste.` },
    { dove: '.rd-giro', testo: 'Metti il dito sulla manopola e girala: ogni scatto è una stazione. Quando la lasci, parte.' },
    { dove: '.rd-off', testo: 'Girala tutta a sinistra, fino a OFF, e la radio si spegne.' },
    { dove: '.rd-vetro', testo: 'Qui vedi che cosa stai ascoltando. Con la radio accesa musichette e suoni dei giochi stanno zitti; se la spegni torna tutto normale.' },
    { dove: '.rd-piede', testo: 'La radio si usa con le gemme: 20 per 24 ore o 100 per una settimana. Il primo giorno è gratis! Usa anche i tuoi giga, quindi meglio col Wi-Fi.' },
    { dove: '#tf-radio', testo: 'La manopolina è sempre qui in alto: puoi chiudere e continuare ad ascoltare mentre giochi o chatti.' },
  ].filter((p) => p.dove !== '#tf-radio' || document.getElementById('tf-radio')));
}
setInterval(() => { if (stato !== 'spenta' && acc && !valida()) { spegni(); D.toast('📻 Il tempo della radio è finito. Riaccendila quando vuoi!', 5000); if (casa) dipingi(); } }, 15000);

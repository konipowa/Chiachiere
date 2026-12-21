// 🐦 La mascotte: un piccolo cocàl (gabbiano) che parla con un fumetto al posto dei vecchi avvisi neri.
// Idea di Kamy (9 dicembre 2026): niente messaggi tecnici a tutti; se serve dire qualcosa, lo dice la mascotte,
// con una faccina che cambia (contenta, smorfia, occhiolino). Ogni tanto chiede un parere e i feedback arrivano a noi.
// DA FARE (idee/mascotte.md): nome definitivo, altre espressioni se Kamy le vuole.

// la faccina (SVG). espressione: 'felice' | 'smorfia' | 'occhiolino' | 'pensa'
export function faccina(espr = 'felice', size = 60) {
  const occhi = {
    felice: '<circle cx="22" cy="27" r="3.2" fill="#2b2b2b"/><circle cx="38" cy="27" r="3.2" fill="#2b2b2b"/><circle cx="23" cy="26" r="1" fill="#fff"/><circle cx="39" cy="26" r="1" fill="#fff"/>',
    smorfia: '<path d="M18 25 l7 3 M18 30 l7 -2" stroke="#2b2b2b" stroke-width="2.6" stroke-linecap="round"/><path d="M42 25 l-7 3 M42 30 l-7 -2" stroke="#2b2b2b" stroke-width="2.6" stroke-linecap="round"/>',
    occhiolino: '<circle cx="22" cy="27" r="3.2" fill="#2b2b2b"/><circle cx="23" cy="26" r="1" fill="#fff"/><path d="M34 27 q4 -4 8 0" stroke="#2b2b2b" stroke-width="2.6" fill="none" stroke-linecap="round"/>',
    pensa: '<circle cx="23" cy="25" r="3.2" fill="#2b2b2b"/><circle cx="39" cy="25" r="3.2" fill="#2b2b2b"/><circle cx="24" cy="24" r="1" fill="#fff"/><circle cx="40" cy="24" r="1" fill="#fff"/>',
    triste: '<ellipse cx="22" cy="28" rx="3.6" ry="4" fill="#2b2b2b"/><ellipse cx="38" cy="28" rx="3.6" ry="4" fill="#2b2b2b"/><circle cx="23.4" cy="26.4" r="1.4" fill="#fff"/><circle cx="39.4" cy="26.4" r="1.4" fill="#fff"/><path d="M16 22 l8 -3 M44 22 l-8 -3" stroke="#7d8a97" stroke-width="2.2" stroke-linecap="round"/><path d="M43 33 q-4 6 0 8 q4 -2 0 -8z" fill="#5bb8f0" stroke="#2f8fcb" stroke-width=".8"/>',
  }[espr] || '';
  const becco = {
    felice: '<path d="M24 35 q6 -4 12 0 q-6 9 -12 0z" fill="#f5a623" stroke="#c97d0e" stroke-width="1.2"/><path d="M26 37 q4 4 8 0" stroke="#c0392b" stroke-width="1.6" fill="none"/>',
    smorfia: '<path d="M24 37 q6 -3 12 0 q-6 6 -12 0z" fill="#f5a623" stroke="#c97d0e" stroke-width="1.2"/><path d="M25 42 q3 -2 5 0 q3 2 5 0" stroke="#7a4a00" stroke-width="1.4" fill="none"/>',
    occhiolino: '<path d="M24 35 q6 -4 12 0 q-6 9 -12 0z" fill="#f5a623" stroke="#c97d0e" stroke-width="1.2"/><path d="M26 37 q4 4 8 0" stroke="#c0392b" stroke-width="1.6" fill="none"/>',
    pensa: '<path d="M25 36 q6 -3 11 0 q-5 6 -11 0z" fill="#f5a623" stroke="#c97d0e" stroke-width="1.2"/>',
    triste: '<path d="M24 38 q6 -5 12 0 q-6 5 -12 0z" fill="#f5a623" stroke="#c97d0e" stroke-width="1.2"/><path d="M25 45 q5 -4 10 0" stroke="#7a4a00" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
  }[espr] || '';
  const guance = espr === 'smorfia' || espr === 'triste' ? '' : '<ellipse cx="16" cy="34" rx="3.5" ry="2.2" fill="#ffb3b3" opacity=".7"/><ellipse cx="44" cy="34" rx="3.5" ry="2.2" fill="#ffb3b3" opacity=".7"/>';
  return `<svg viewBox="0 0 60 60" width="${size}" height="${size}" aria-hidden="true">
    <path d="M10 22 q20 -26 40 0" fill="#d7dde4"/>
    <circle cx="30" cy="32" r="22" fill="#ffffff" stroke="#9aa7b4" stroke-width="2"/>
    <path d="M12 24 q18 -14 36 0" fill="none" stroke="#c9d1da" stroke-width="5" stroke-linecap="round"/>
    ${guance}${occhi}${becco}
    ${espr === 'pensa' ? '<text x="46" y="14" font-size="12">💭</text>' : ''}
  </svg>`;
}

// il fumetto: un solo alla volta, in basso. Tocca per chiuderlo.
let corrente = null, timer = null;
export function dice(msg, { espr = 'felice', ms = 2600, onclick = null } = {}) {
  if (!msg) return;
  chiudi(true);
  const el = document.createElement('div'); el.className = 'masc' + (onclick ? ' tocca' : ''); el.setAttribute('role', 'status');
  const fac = document.createElement('div'); fac.className = 'masc-fac'; fac.innerHTML = faccina(espr);
  const bub = document.createElement('div'); bub.className = 'masc-bub'; bub.textContent = msg;
  el.append(fac, bub); document.body.append(el);
  el.addEventListener('click', () => { if (onclick) { chiudi(); onclick(); } else chiudi(); });
  requestAnimationFrame(() => el.classList.add('su'));
  corrente = el; clearTimeout(timer); timer = setTimeout(() => chiudi(), ms);
  return el;
}
export function chiudi(subito = false) {
  clearTimeout(timer); const el = corrente; corrente = null; if (!el) return;
  if (subito) return el.remove();
  el.classList.remove('su'); el.classList.add('via'); setTimeout(() => el.remove(), 450);
}

// ---- gli avvisi: cosa dire, cosa tacere ----
// messaggi tecnici che a nessuno interessano: si sistemano da soli (la partita si ricarica)
const ZITTO = /mosso nel frattempo|già mosso|ricarico la partita|aggiorno la scacchiera|non è più in attesa|AbortError|aborted/i;
// problemi di rete: la mascotte fa la smorfia e rassicura
const RETE = /niente connessione|failed to fetch|networkerror|load failed|network|timeout|offline|connessione/i;
// roba da programmatori (inglese, codici del database): non la mostriamo così com'è
const TECNICO = /violates|constraint|permission denied|row-level|JWT|PGRST|function |column |relation |syntax|null value|undefined|TypeError|duplicate key|status code|\bRPC\b|\bSQL\b/i;
export function avviso(msg, ms) {
  const t = String(msg ?? '');
  if (!t.trim() || ZITTO.test(t)) return;
  if (RETE.test(t)) return dice(t.length < 60 && /riprova|connessione/i.test(t) && !/fetch/i.test(t) ? `${t} Ci riprovo io 🙂` : 'La connessione è un po\' lenta… aspetta un attimo, ci riprovo 🙂', { espr: 'smorfia', ms: 3200 });
  if (TECNICO.test(t)) { console.warn('avviso tecnico nascosto:', t); return dice('Ops, qualcosa non è andato. Riprova tra un attimo 🙈', { espr: 'smorfia', ms: 3000 }); }
  return dice(t, { espr: /^(⚠️|❌|🚫)|non puoi|non riesc|sbagliat|errore/i.test(t) ? 'pensa' : 'felice', ms: ms || Math.min(4200, 1800 + t.length * 35) });
}

// ---- ogni tanto: "c'è qualcosa che vorresti cambiare?" ----
const OGNI = 10 * 864e5; // al massimo ogni 10 giorni
export function forseChiediParere({ sb, S, h, ora = false }) {
  try {
    const k = 'masc-parere', ultimo = +localStorage.getItem(k) || 0;
    if (!ora && (Date.now() - ultimo < OGNI)) return;
    if (!ora && !localStorage.getItem('masc-prima')) { localStorage.setItem('masc-prima', Date.now()); localStorage.setItem(k, Date.now()); return; } // non al primo giorno
    if (!ora && document.querySelector('body > [class$="-root"], .sheet.open, .overlay.show, #overlay.show')) return; // mai sopra un gioco o un pannello
    localStorage.setItem(k, Date.now());
  } catch { if (!ora) return; }
  dice('C\'è qualcosa che vorresti cambiare nell\'app? Toccami e dimmelo! 💬', { espr: 'occhiolino', ms: 9000, onclick: () => apriParere({ sb, S, h }) });
}
export function apriParere({ sb, S, h }) {
  document.querySelector('.masc-chat')?.remove();
  const box = h('div', { class: 'masc-chat' });
  const fac = h('div', { class: 'masc-fac' }); fac.innerHTML = faccina('felice', 52);
  const msgs = h('div', { class: 'masc-msgs' }, h('div', { class: 'masc-m lui' }, 'Ciao! Cosa ti piacerebbe cambiare o aggiungere? Scrivimi pure, lo leggono quelli che fanno l\'app 🙂'));
  const ta = h('textarea', { rows: 3, maxlength: 2000, placeholder: 'Scrivi qui…' });
  const chiudiBox = () => { box.classList.add('via'); setTimeout(() => box.remove(), 500); };
  const invia = h('button', { class: 'btn', onclick: async () => {
    const t = ta.value.trim(); if (t.length < 3) { ta.focus(); return; }
    invia.disabled = true; ta.disabled = true;
    msgs.append(h('div', { class: 'masc-m io' }, t));
    const { error } = await sb.from('submissions').insert({ user_id: S.me.id, kind: 'idea', title: 'Parere dalla mascotte', description: t });
    fac.innerHTML = faccina(error ? 'smorfia' : 'occhiolino', 52);
    msgs.append(h('div', { class: 'masc-m lui' }, error ? 'Uffa, non sono riuscito a mandarlo. Riprova più tardi 🙈' : 'Grazie! L\'ho portato a chi fa l\'app 🪶'));
    if (!error) setTimeout(() => { box.classList.add('vola'); setTimeout(() => box.remove(), 900); }, 1600);
    else { invia.disabled = false; ta.disabled = false; }
  } }, 'Invia');
  box.append(h('div', { class: 'masc-chat-top' }, fac, h('b', {}, 'Cocàl'), h('button', { class: 'masc-x', 'aria-label': 'Chiudi', onclick: chiudiBox }, '✕')), msgs, ta, h('div', { class: 'masc-chat-azioni' }, h('button', { class: 'btn plain', onclick: chiudiBox }, 'Un\'altra volta'), invia));
  document.body.append(box);
  requestAnimationFrame(() => box.classList.add('su'));
  setTimeout(() => ta.focus(), 350);
}

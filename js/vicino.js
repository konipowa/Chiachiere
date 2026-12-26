// 📶 «Amici vicini»: due o più telefoni sulla stessa rete (anche l'hotspot di uno dei due, senza internet)
// si collegano direttamente con WebRTC. Per presentarsi si scambiano due QR: chi ospita mostra il suo,
// l'amico lo inquadra e mostra il proprio, chi ospita lo inquadra. Niente server, niente internet.
// Chi ospita tiene la partita (anche le carte segrete) e manda a ciascuno solo quello che può vedere.
// Partite per divertimento: niente punti, niente gemme.
import { mod, openBoard, closeBoard, BOTS } from './tavolo.js?v=254';

let D = null;
export const initVicino = (deps) => (D = deps);
const fill = (el, ...k) => el.replaceChildren(...k.flat().filter((x) => x != null && x !== false));
const COLORI = ['#e74c3c', '#2f80ed', '#27ae60', '#f2994a', '#9b51e0', '#e86fa0', '#16a3a3', '#8a6d3b'];

/* ───────── codici: la descrizione della connessione, compressa, va dentro il QR ───────── */
const b64 = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function comprimi(txt) {
  if (!window.CompressionStream) return 'T' + b64(new TextEncoder().encode(txt));
  const out = await new Response(new Blob([txt]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer();
  return 'Z' + b64(new Uint8Array(out));
}
async function decomprimi(s) {
  if (s[0] === 'T') return new TextDecoder().decode(unb64(s.slice(1)));
  return await new Response(new Blob([unb64(s.slice(1))]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
}
// tolgo dalla descrizione le righe che non servono, così il QR è più piccolo e si legge meglio
const asciuga = (sdp) => sdp.split('\r\n').filter((l) => l && !/^a=(extmap|rtcp|msid-semantic|ice-options|sctp-port:5000$)/.test(l)).join('\r\n') + '\r\n';
async function codice(tipo, desc) { return 'CQ1' + tipo + (await comprimi(JSON.stringify({ k: desc.type, s: asciuga(desc.sdp) }))); }
async function leggi(str, tipo) {
  str = (str || '').trim(); if (!str.startsWith('CQ1' + tipo)) throw new Error(tipo === 'O' ? 'Questo non è il QR di una partita' : 'Questo non è il QR di risposta');
  const j = JSON.parse(await decomprimi(str.slice(4))); return { type: j.k, sdp: j.s };
}
function aspettaCandidati(pc) {
  return new Promise((ok) => { if (pc.iceGatheringState === 'complete') return ok(); const t = setTimeout(ok, 3000);
    pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); ok(); } }); });
}

/* ───────── QR: disegno e lettura con la fotocamera ───────── */
let QR = null;
async function qrCanvas(testo, lato = 260) {
  QR = QR || (await import('./vendor/qrcode.mjs')).default;
  const q = QR(0, 'L'); q.addData(testo, 'Byte'); q.make();
  const n = q.getModuleCount(), m = 3, px = Math.max(2, Math.floor(lato / (n + m * 2))), c = document.createElement('canvas');
  c.width = c.height = px * (n + m * 2); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#111';
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + m) * px, (r + m) * px, px, px);
  c.className = 'vc-qr'; return c;
}
let jsqrPronto = null;
const caricaJsQR = () => (jsqrPronto = jsqrPronto || new Promise((ok, no) => { if (window.jsQR) return ok(); const s = document.createElement('script'); s.src = 'js/vendor/jsqr.js'; s.onload = ok; s.onerror = no; document.head.append(s); }));
// apre la fotocamera dentro «box» e chiama trovato(testo) quando legge un QR; restituisce la funzione per fermarla
async function scanner(box, trovato) {
  const video = D.h('video', { class: 'vc-video', playsinline: '', muted: '', autoplay: '' }), mirino = D.h('div', { class: 'vc-mirino' });
  fill(box, D.h('div', { class: 'vc-cam' }, video, mirino));
  let stream, fermo = false, t = null;
  try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false }); }
  catch { fill(box, D.h('p', { class: 'vc-err' }, '📷 Non riesco ad aprire la fotocamera. Controlla il permesso, oppure usa «Incolla il codice» qui sotto.')); return () => {}; }
  video.srcObject = stream; await video.play().catch(() => {});
  const det = 'BarcodeDetector' in window ? new window.BarcodeDetector({ formats: ['qr_code'] }) : null;
  if (!det) await caricaJsQR().catch(() => {});
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  const giro = async () => {
    if (fermo) return;
    try {
      if (video.readyState >= 2) {
        let txt = null;
        if (det) { const r = await det.detect(video); txt = r[0]?.rawValue; }
        else if (window.jsQR) { const w = Math.min(720, video.videoWidth), hh = Math.round(video.videoHeight * (w / video.videoWidth)); cv.width = w; cv.height = hh; cx.drawImage(video, 0, 0, w, hh); txt = window.jsQR(cx.getImageData(0, 0, w, hh).data, w, hh, { inversionAttempts: 'dontInvert' })?.data; }
        if (txt && txt.startsWith('CQ1')) { mirino.classList.add('ok'); navigator.vibrate?.(40); ferma(); trovato(txt); return; }
      }
    } catch {}
    t = setTimeout(giro, 160);
  };
  const ferma = () => { fermo = true; clearTimeout(t); stream?.getTracks().forEach((k) => k.stop()); };
  giro(); return ferma;
}
// riga «incolla il codice» per quando la fotocamera non va (o per mandarlo con un'altra app)
function incolla(etichetta, usa) {
  const ta = D.h('textarea', { class: 'vc-incolla', rows: 2, placeholder: 'Incolla qui il codice…' });
  return D.h('details', { class: 'vc-alt' }, D.h('summary', {}, etichetta), ta, D.h('button', { class: 'btn small', onclick: () => usa(ta.value) }, 'Usa il codice'));
}
function copiaCodice(txt) {
  return D.h('details', { class: 'vc-alt' }, D.h('summary', {}, '📋 La fotocamera non va? Manda il codice'),
    D.h('button', { class: 'btn small ghost', onclick: async () => { try { if (navigator.share) await navigator.share({ text: txt }); else { await navigator.clipboard.writeText(txt); D.toast('Codice copiato 📋'); } } catch {} } }, navigator.share ? '📤 Condividi il codice' : '📋 Copia il codice'));
}

/* ───────── schermo a tutta pagina ───────── */
function pagina(titolo, onClose) {
  const body = D.h('div', { class: 'vc-body' });
  const root = D.h('div', { class: 'vc-root' }, D.h('div', { class: 'vc-head' }, D.h('button', { class: 'topo-x', onclick: () => onClose() }, '✕'), D.h('b', {}, titolo)), body);
  document.body.append(root); return { root, body, chiudi: () => root.remove() };
}
const io = () => ({ username: D.S.me?.username || 'Io', avatar: D.S.me?.avatar || '😀', color: D.S.me?.color || COLORI[0] });

/* ═════════ CHI OSPITA ═════════ */
export async function ospita(kind) {
  const M = await mod(kind);
  const ospiti = []; // { id, pc, dc, nome, avatar, color, on }
  let bot = 0, level = localStorage.getItem('bot-level') || 'normale', ferma = null, local = null, inPartita = false, contatore = 0;
  const P = pagina(`📶 ${M.emoji} ${M.name} con amici vicini`, () => { if (inPartita) return; chiudiTutto(); });
  const chiudiTutto = () => { ferma?.(); ospiti.forEach((o) => { try { o.dc?.send(JSON.stringify({ t: 'fine' })); } catch {} o.pc.close(); }); P.chiudi(); };
  const manda = (o, m) => { try { if (o.dc?.readyState === 'open') o.dc.send(JSON.stringify(m)); } catch {} };
  const connessi = () => ospiti.filter((o) => o.on);

  // ogni cambiamento della partita: a ognuno lo stato, con solo le SUE carte segrete
  const cambio = () => { if (!local) return; for (const o of ospiti) manda(o, { t: 'stato', local: { kind, g: local.g, nomi: local.nomi, botAl: local.botAl || [], sec: { [o.id]: local.sec[o.id] || null }, io: o.id } }); };
  let view = null;
  const ricevi = async (o, m) => {
    if (m.t === 'ciao') { Object.assign(o, { nome: String(m.nome || 'Amico').slice(0, 16), avatar: m.avatar || '🙂', color: m.color }); disegna(); }
    else if (m.t === 'mossa') { const v = view?.esterna ? await view.esterna.mossa(o.id, m.p) : false; manda(o, { t: 'ok', id: m.id, v }); if (!v) cambio(); }
    else if (m.t === 'rpc') { const v = view?.esterna ? await view.esterna.rpc(o.id, m.name, m.args) : { data: null, error: { message: 'Partita non pronta' } }; manda(o, { t: 'ok', id: m.id, v }); }
  };

  async function nuovoOspite() {
    const o = { id: 'r:' + ++contatore, pc: new RTCPeerConnection({ iceServers: [] }), dc: null, on: false };
    o.dc = o.pc.createDataChannel('gioco', { ordered: true });
    o.dc.onopen = () => { o.on = true; navigator.vibrate?.([30, 50, 30]); disegna(); if (local) cambio(); };
    o.dc.onmessage = (e) => { try { ricevi(o, JSON.parse(e.data)); } catch {} };
    o.dc.onclose = () => { o.on = false; perso(o); };
    o.pc.onconnectionstatechange = () => { if (['failed', 'disconnected', 'closed'].includes(o.pc.connectionState) && o.on) { o.on = false; perso(o); } };
    await o.pc.setLocalDescription(await o.pc.createOffer()); await aspettaCandidati(o.pc);
    o.codice = await codice('O', o.pc.localDescription); ospiti.push(o); return o;
  }
  const perso = (o) => { if (local?.rete) { local.rete.avviso = `📴 ${o.nome || 'Un amico'} si è scollegato. Dal menu ⋯ puoi far giocare il computer al suo posto.`; view?.reload(); } disegna(); };

  // passo «aggiungi un amico»: mostro il mio QR, poi inquadro il suo
  async function aggiungi() {
    ferma?.();
    fill(P.body, D.h('div', { class: 'vc-step' }, D.h('div', { class: 'vc-spin' }), D.h('p', {}, 'Preparo il QR…')));
    const o = await nuovoOspite();
    const qr = await qrCanvas(o.codice);
    const dopo = D.h('div');
    fill(P.body,
      D.h('div', { class: 'vc-step' }, D.h('span', { class: 'vc-n' }, '1'), D.h('p', {}, 'L\'amico apre Chiacchiere, sceglie ', D.h('b', {}, '«📶 Unisciti a un amico»'), ' e inquadra questo QR')),
      qr, copiaCodice(o.codice),
      D.h('div', { class: 'vc-step' }, D.h('span', { class: 'vc-n' }, '2'), D.h('p', {}, 'Poi sul suo telefono compare un altro QR: inquadralo tu')),
      D.h('button', { class: 'btn block', onclick: () => apriScan() }, '📷 Inquadra il QR dell\'amico'), dopo,
      D.h('button', { class: 'btn block plain', onclick: () => { o.pc.close(); ospiti.splice(ospiti.indexOf(o), 1); disegna(); } }, '← Indietro'));
    const usa = async (txt) => {
      try { await o.pc.setRemoteDescription(await leggi(txt, 'A')); fill(P.body, D.h('div', { class: 'vc-step' }, D.h('div', { class: 'vc-spin' }), D.h('p', {}, 'Collego i telefoni…')));
        setTimeout(() => { if (!o.on) { fill(P.body, D.h('p', { class: 'vc-err' }, '😕 Non riesco a collegarmi. Controllate di essere sulla stessa rete Wi-Fi (o sull\'hotspot di uno dei due) e riprovate.'), D.h('button', { class: 'btn block', onclick: () => { o.pc.close(); ospiti.splice(ospiti.indexOf(o), 1); aggiungi(); } }, '🔁 Riprova')); } }, 12000);
      } catch (e) { D.toast(e.message || 'QR non valido', 3000); }
    };
    function apriScan() { fill(dopo, D.h('div')); scanner(dopo.firstChild, usa).then((f) => (ferma = f)); dopo.append(incolla('⌨️ Incolla il codice dell\'amico', usa)); }
  }

  function disegna() {
    if (inPartita) return;
    ferma?.(); ferma = null;
    const pronti = connessi(), tot = 1 + pronti.length + bot, me = io();
    const riga = (p, extra) => D.h('div', { class: 'vc-pl' + (p.on === false ? ' off' : '') }, D.avatarEl({ id: p.id, username: p.username, avatar: p.avatar, color: p.color }, 'sm'), D.h('span', {}, p.username), extra || null);
    fill(P.body,
      D.h('div', { class: 'vc-intro' }, D.h('div', { class: 'vc-big' }, M.emoji), D.h('p', {}, 'State sulla stessa rete Wi-Fi, oppure uno accende l\'hotspot e l\'altro si collega. ', D.h('b', {}, 'Non serve internet.'))),
      D.h('div', { class: 'vc-lista' },
        riga({ id: 'r:0', ...me }, D.h('small', {}, '⭐ ospiti tu')),
        ospiti.filter((o) => o.nome || o.on).map((o) => riga({ id: o.id, username: o.nome || 'Amico', avatar: o.avatar || '🙂', color: o.color, on: o.on }, D.h('small', {}, o.on ? '✅ collegato' : '📴 scollegato'))),
        Array.from({ length: bot }, (_, i) => riga({ id: BOTS[i].id, username: BOTS[i].username + ' 🤖', avatar: BOTS[i].avatar, color: BOTS[i].color }))),
      tot < M.max ? D.h('button', { class: 'btn block', onclick: aggiungi }, '➕ Aggiungi un amico') : null,
      !M.bot ? null : D.h('div', { class: 'row', style: 'gap:6px;justify-content:center;margin:8px 0' },
        D.h('button', { class: 'btn small ghost', disabled: !bot, onclick: () => { bot--; disegna(); } }, '− 🤖'),
        D.h('span', { class: 'muted small' }, `computer: ${bot}`),
        D.h('button', { class: 'btn small ghost', disabled: tot >= M.max, onclick: () => { bot++; disegna(); } }, '+ 🤖')),
      D.h('button', { class: 'btn block vc-via', disabled: tot < M.min || !pronti.length, onclick: inizia }, pronti.length ? (tot < M.min ? `Servono almeno ${M.min} giocatori` : `🎲 Si gioca! (${tot})`) : 'Aspetto almeno un amico…'),
      D.h('p', { class: 'muted small center' }, 'Partita per divertimento: niente punti né gemme.'));
  }

  async function inizia(opzioni) {
    const pronti = connessi(), me = io();
    const umani = ['r:0', ...pronti.map((o) => o.id)], players = [...umani, ...BOTS.slice(0, bot).map((b) => b.id)];
    const nomi = { 'r:0': { id: 'r:0', ...me } }; pronti.forEach((o, i) => (nomi[o.id] = { id: o.id, username: o.nome || 'Amico', avatar: o.avatar || '🙂', color: o.color || COLORI[(i + 1) % 8] }));
    const opts = Object.fromEntries((M.options || []).map((o) => [o.key, o.def]));
    local = { kind, modo: 'rete', level, sec: {}, nomi, io: 'r:0', botAl: [], g: { id: 'rete-' + Date.now(), kind, players, accepted: players, created_by: 'r:0', status: 'in_corso', turn: players[0], version: 1, turn_secs: null, winner: null, state: M.initialState(players, opzioni || opts) } };
    local.rete = { host: true, cambio, persi: () => ospiti.filter((o) => !o.on && players.includes(o.id) && !local.botAl.includes(o.id)).map((o) => o.id),
      rivincita: () => { closeBoard(); inPartita = false; local = null; P.root.style.display = ''; disegna(); ospiti.forEach((o) => manda(o, { t: 'attesa' })); },
      chiusa: () => { if (inPartita) { inPartita = false; P.root.style.display = ''; local = null; ospiti.forEach((o) => manda(o, { t: 'attesa' })); disegna(); } } };
    M.localStart?.(local);
    inPartita = true; P.root.style.display = 'none';
    view = await openBoard(null, local);
    cambio();
  }
  disegna();
}

/* ═════════ CHI SI UNISCE ═════════ */
export async function unisciti() {
  let pc = null, dc = null, ferma = null, local = null, view = null, attesi = new Map(), n = 0;
  const P = pagina('📶 Unisciti a un amico', () => { ferma?.(); pc?.close(); P.chiudi(); });
  const passo1 = () => {
    const cam = D.h('div');
    fill(P.body,
      D.h('div', { class: 'vc-intro' }, D.h('div', { class: 'vc-big' }, '📶'), D.h('p', {}, 'Mettetevi sulla stessa rete Wi-Fi (o sull\'hotspot di uno dei due). ', D.h('b', {}, 'Non serve internet'), ' e non serve avere il gioco.')),
      D.h('div', { class: 'vc-step' }, D.h('span', { class: 'vc-n' }, '1'), D.h('p', {}, 'Inquadra il QR sul telefono di chi ospita')), cam,
      incolla('⌨️ Incolla il codice', (t) => usa(t)));
    scanner(cam, usa).then((f) => (ferma = f));
  };
  async function usa(txt) {
    ferma?.();
    let offerta; try { offerta = await leggi(txt, 'O'); } catch (e) { D.toast(e.message, 3000); return passo1(); }
    fill(P.body, D.h('div', { class: 'vc-step' }, D.h('div', { class: 'vc-spin' }), D.h('p', {}, 'Preparo la risposta…')));
    pc = new RTCPeerConnection({ iceServers: [] });
    pc.ondatachannel = (e) => { dc = e.channel; dc.onopen = collegato; dc.onmessage = (ev) => { try { ricevi(JSON.parse(ev.data)); } catch {} }; dc.onclose = persa; };
    pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(pc.connectionState)) persa(); };
    await pc.setRemoteDescription(offerta); await pc.setLocalDescription(await pc.createAnswer()); await aspettaCandidati(pc);
    const cod = await codice('A', pc.localDescription), qr = await qrCanvas(cod);
    fill(P.body, D.h('div', { class: 'vc-step' }, D.h('span', { class: 'vc-n' }, '2'), D.h('p', {}, 'Adesso fai inquadrare questo QR a chi ospita')), qr, copiaCodice(cod),
      D.h('div', { class: 'vc-step' }, D.h('div', { class: 'vc-spin' }), D.h('p', { class: 'muted' }, 'Aspetto il collegamento…')));
  }
  function collegato() {
    navigator.vibrate?.([30, 50, 30]); const me = io();
    dc.send(JSON.stringify({ t: 'ciao', nome: me.username, avatar: me.avatar, color: me.color }));
    attesa();
  }
  const attesa = () => fill(P.body, D.h('div', { class: 'vc-intro' }, D.h('div', { class: 'vc-big ok' }, '✅'), D.h('h2', {}, 'Collegato!'), D.h('p', {}, 'Aspetta che chi ospita faccia partire la partita…')), D.h('div', { class: 'vc-spin' }));
  const manda = (m) => { try { dc?.send(JSON.stringify(m)); } catch {} };
  const chiedi = (m) => new Promise((ok) => { const id = ++n; attesi.set(id, ok); manda({ ...m, id }); setTimeout(() => { if (attesi.has(id)) { attesi.delete(id); ok(null); } }, 8000); });
  let coda = Promise.resolve();
  const ricevi = (m) => (coda = coda.then(() => gestisci(m)).catch(() => {}));
  async function gestisci(m) {
    if (m.t === 'ok') { const f = attesi.get(m.id); attesi.delete(m.id); f?.(m.v); return; }
    if (m.t === 'stato') {
      const nuovo = !local || local.g.id !== m.local.g.id;
      if (nuovo) {
        await mod(m.local.kind);
        local = { ...m.local, modo: 'rete', rete: { host: false, mossa: async (p) => !!(await chiedi({ t: 'mossa', p })), rpc: async (name, args) => (await chiedi({ t: 'rpc', name, args })) || { data: null, error: { message: 'Non ho risposta da chi ospita' } }, chiusa: () => { P.root.style.display = ''; } } };
        P.root.style.display = 'none'; view = await openBoard(null, local);
      } else { Object.assign(local, { g: m.local.g, sec: m.local.sec, nomi: m.local.nomi, botAl: m.local.botAl }); view?.reload(); }
      return;
    }
    if (m.t === 'attesa') { closeBoard(); local = null; P.root.style.display = ''; attesa(); }
    if (m.t === 'fine') persa();
  }
  function persa() {
    if (!P.root.isConnected) return;
    if (local) { local.rete.avviso = '📴 Collegamento perso con chi ospita.'; view?.reload(); }
    P.root.style.display = ''; fill(P.body, D.h('div', { class: 'vc-intro' }, D.h('div', { class: 'vc-big' }, '📴'), D.h('h2', {}, 'Collegamento perso'), D.h('p', {}, 'Controllate la rete e ricollegatevi.')),
      D.h('button', { class: 'btn block', onclick: () => { closeBoard(); local = null; pc?.close(); passo1(); } }, '🔁 Ricollegati'));
  }
  passo1();
}

import './porta-audio.js?v=263'; // sempre per primo: è l'interruttore di tutti i suoni
import { filtroRete } from './filtro-rete.js?v=263';
import { PAROLE } from './parole.js';
import { avviso, forseChiediParere, apriParere } from './mascotte.js?v=263';
import { initScacchi, chessChatCard, refreshChess, openChessGame, openChessLobby, myTurns, newBotGame, openBotGame } from './scacchi.js?v=263';
import { initBalilla, openTornei, openTorneo, torneoChatCard, refreshTorneo } from './balilla.js?v=263';
import { initMuro, openMuro } from './muro.js?v=263';
import { ICONE } from './icone-temi.js?v=263';
import { FX, FRAMES, TROFEI, TROFEO_FX, CAMPIONI, CAMPIONE_FX, TIER, fxSvg, TEMI, EMOJI, emojiEl, temaLayer } from './look.js?v=263';
import { agganciaOffline, mandaCoda, scaricaGiochi, scaricaApp, preparaDati, daMandare } from './offline.js?v=263';
import { initTavolo, refreshTavolo, openLobby, openBoard, boardChatCard, myBoardTurns, botSetup, passaSetup, GIOCHI_TAVOLO } from './tavolo.js?v=263';
import { initBiliardo, openPoolLobby, openPoolGame, poolChatCard, refreshPool, poolTurns } from './biliardo.js?v=263';
import { initPuzzle, openPuzzleMenu, openPuzzleDaily, puzzleChatCard, refreshPuzzle } from './puzzle.js?v=263';
import { initSudoku, openSudokuMenu, openSudokuDaily, sudokuChatCard, refreshSudoku } from './sudoku.js?v=263';
import { initPonti, openPontiMenu, openPontiDaily, pontiChatCard, refreshPonti, costellazioneSvg } from './ponti.js?v=263';
import { initPaese, openPaeseLobby, openPaese, paeseChatCard, refreshPaese } from './paese.js?v=263';
import { initSpese, openSpese } from './spese.js?v=263';
import { initListe, openListe } from './liste.js?v=263';
import { initTurni, openTurni } from './turni.js?v=263';
import { initChatPartita, attaccaChat } from './chatpartita.js?v=263';
import { momentoChatCard, initMomento, openMomento, caricaMomento, cardMomento, statoMuro } from './momento.js?v=263';
import { initRuota, openRuota } from './ruota.js?v=263';
import { initCalendario, openCalendario, openEvent, eventChatCard, refreshCalendario, nextEvent } from './calendario.js?v=263';
import { tour, tourAperto } from './tour.js?v=263';

/* ============ CONFIG ============ */
const VERSIONE = '263';
try { if (localStorage.getItem('dove')) localStorage.setItem('dove-prima', '1'); } catch {} // ha già usato l'app: serve ai tutorial delle novità
const GIOCO = window.SOLO_GIOCO || null; // 📲 app separata con un gioco solo (konipowa.github.io/giochi/…): niente Muro, chat, regali
const SUPABASE_URL = 'https://nznwxjxeralilqzohazd.supabase.co';
const SUPABASE_KEY = 'sb_publishable_daqp16bCptd0phA4K3guiQ_iuq2AzuV';
const EMAIL_DOMAIN = 'utenti.chiacchiere.app'; // indirizzi interni: nessuna email viene mai inviata
const AVATARS = ['😀','😎','🥰','🤪','😺','🐶','🦊','🐼','🐸','🦄','🐙','🌸','🌻','🍕','⚡','🎮','🎧','⚽'];
const COLORS = ['#ff7a59','#ffb347','#7bc67e','#4fb3d9','#8e7cc3','#e86fa0','#5d6d7e','#c9a26b'];
const REACTIONS = ['❤️','😂','😮','😢','🔥','👏'];

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
  // 👆 passkey (impronta / Face ID): in Supabase è ancora "sperimentale", va accesa qui e nel pannello (Authentication → Passkeys)
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, experimental: { passkey: true } },
  global: { fetch: filtroRete((...a) => fetch(...a)) }, // 🚦 niente richieste doppie, al massimo 6 insieme (js/filtro-rete.js)
});
agganciaOffline(sb, { solo: () => !!S.solo }); // 📴 senza internet i giochi salvano sul telefono (offline.js)

// iPhone ignora user-scalable=no: blocco a mano il pizzico sulla pagina
['gesturestart', 'gesturechange'].forEach((e) => document.addEventListener(e, (ev) => ev.preventDefault(), { passive: false }));
document.addEventListener('touchmove', (ev) => { if (ev.scale && ev.scale !== 1) ev.preventDefault(); }, { passive: false });

/* ============ STATO ============ */
const S = {
  user: null, me: null, circles: [], circleId: null, members: new Map(),
  ...(() => { try { // ☀️ la prima volta del giorno si parte dal Muro (benvenuto, sfide aperte, scrigno)
    const oggi = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());
    if (localStorage.getItem('primo-giorno') !== oggi) { localStorage.setItem('primo-giorno', oggi); if (!/[?&]apri=/.test(location.search)) return { tab: 'muro' }; }
    const r = JSON.parse(localStorage.getItem('dove') || 'null'); return r && Date.now() - r.t < 7 * 864e5 && ['oggi', 'muro', 'chat', 'giochi', 'amici', 'profilo'].includes(r.tab) ? { tab: r.tab, extraView: r.extraView, gameCat: r.gameCat, gameMode: r.gameMode } : { tab: 'muro' }; } catch { return { tab: 'muro' }; } })(),
  channel: null, unread: 0, unreadBy: {}, pending: 0, installEvt: null, feedTimer: null, sub: null,
};

/* ============ UTILITÀ ============ */
const $app = document.getElementById('app');
function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'text') el.textContent = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}
// gli avvisi li dice la mascotte (js/mascotte.js): i messaggi tecnici non si mostrano, quelli di rete diventano gentili
function toast(msg, ms) { avviso(msg, ms); }
const todayRome = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());
function dayLabel(d) {
  const t = todayRome();
  const y = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date(Date.now() - 864e5));
  if (d === t) return 'Oggi';
  if (d === y) return 'Ieri';
  return new Date(d + 'T12:00:00').toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
}
const timeOf = (iso) => new Date(iso).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
function slug(name) {
  return name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
}
const emailFor = (name) => `${slug(name)}@${EMAIL_DOMAIN}`;
function avatarEl(p, size = '') {
  const fx = p?.look?.fx, fr = p?.look?.frame, em = p?.look?.emoji, fxe = em && EMOJI[em] ? emojiEl(em) : fx && FX[fx] ? fxSvg(fx) : null;
  return h('div', { class: `avatar ${size}${fr && FRAMES[fr] ? ' fr fr-' + fr : ''}`, style: `background:${p?.color || '#ddd'}` }, fxe || p?.avatar || '🙂',
    p?.id && S.crowns?.has(p.id) ? h('span', { class: 'crown' }, '👑') : null);
}
const person = (id) => S.members.get(id) || S.altri?.get(id) || { username: 'Qualcuno', avatar: '🙂', color: '#ccc' };
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const inviteLink = (code) => `${location.origin}${location.pathname}?invito=${code}${S.me ? '&da=' + S.me.id : ''}`;
function errMsg(e) {
  const m = (e && (e.message || e.error_description)) || String(e);
  if (/Invalid login credentials/i.test(m)) return 'Nome o password sbagliati.';
  if (/already registered|already exists/i.test(m)) return 'Questo nome è già usato. Scegline un altro, oppure accedi.';
  if (/Password should be/i.test(m)) return 'La password deve avere almeno 6 caratteri.';
  if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Niente connessione. Riprova tra poco.';
  if (/Email not confirmed/i.test(m)) return 'Account in attesa di conferma: avvisa chi ti ha invitato.';
  return m;
}

/* ============ AVVIO ============ */
// ↩️ tasto indietro di Android: chiude il pannello aperto o mette in pausa il gioco, ma non fa mai uscire dall'app in mezzo a una partita
try { history.pushState({ chiacchiere: 1 }, ''); } catch {}
addEventListener('popstate', () => {
  let gestito = false;
  if (document.getElementById('overlay')) { closeSheet(); gestito = true; }
  else {
    const gioco = [...document.body.children].reverse().find((el) => /-root\b/.test(el.className || '') && el.isConnected);
    if (gioco) { const p = gioco.querySelector('[aria-label="Pausa"]'); if (p && !gioco.querySelector('.as-paused.on')) p.click(); gestito = true; }
  }
  if (gestito) try { history.pushState({ chiacchiere: 1 }, ''); } catch {}
});
// la cosa è proprio quella che si vede? (se sopra c'è un altro gioco, es. Mahjong mentre aspetti il turno, la notifica deve arrivare)
function inPrimoPiano(el) {
  if (!el || !el.isConnected) return false;
  const pts = [[innerWidth / 2, innerHeight / 2], [innerWidth / 2, innerHeight * 0.3], [innerWidth / 2, innerHeight * 0.7]];
  return pts.some(([x, y]) => { const t = document.elementFromPoint(x, y); return t && el.contains(t); });
}
// 📱 telefono spento e riacceso: i cambi arrivati mentre dormiva si perdono, quindi ricarico quello che è aperto
let nascostoDa = 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { nascostoDa = Date.now(); return; }
  if (!nascostoDa || !S.me) return; const via = Date.now() - nascostoDa; nascostoDa = 0; if (via < 2500) return;
  risveglio(via);
});
window.addEventListener('online', () => S.me && risveglio(120000));
// 🔄 versione nuova pubblicata? Se l'app era aperta da prima, si aggiorna da sola (mai in mezzo a un gioco o a un pannello)
async function controllaVersione() {
  if (GIOCO) return;
  try {
    const t = await (await fetch('sw.js?c=' + Date.now(), { cache: 'no-store' })).text();
    const n = +(t.match(/chiacchiere-v(\d+)/) || [])[1];
    if (!n || n <= +VERSIONE) return;
    if (document.querySelector('body > [class$="-root"], [data-apri], .sheet.open, .masc-chat') || document.activeElement?.matches?.('input, textarea')) return; // ci riprovo alla prossima
    location.reload();
  } catch {}
}
setInterval(() => { if (document.visibilityState === 'visible') controllaVersione(); }, 10 * 60e3);
function risveglio(via) {
  controllaVersione();
  document.querySelectorAll('[data-apri]').forEach((el) => {
    const [k, id] = (el.dataset.apri || '').split(':'); if (!id) return;
    try { if (k === 'tavolo') refreshTavolo(); else if (k === 'scacchi') refreshChess(id); else if (k === 'biliardo') refreshPool(id); else if (k === 'paese') refreshPaese(id); } catch {}
  });
  if (S.tab === 'chat' && S.circleId && document.getElementById('chat')) {
    const cid = S.circleId;
    sb.from('messages').select('*').eq('circle_id', cid).gt('created_at', new Date(Date.now() - via - 60000).toISOString()).order('created_at').limit(100).then(({ data }) => {
      if (cid !== S.circleId) return;
      (data || []).forEach((m) => { if (!document.querySelector(`#chat [data-id="${m.id}"]`)) appendMsg(m, true); });
    });
  }
}
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); S.installEvt = e; });
if ('serviceWorker' in navigator && !GIOCO) {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('./sw.js').then((reg) => reg.update()).catch(() => {});
  // quando arriva una versione nuova: ricarica da solo se non stai facendo niente, altrimenti avvisa
  // 🔕 il service worker chiede: "stai già guardando questa cosa?" → se sì niente notifica, solo una vibrazione
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.type !== 'stai-guardando') return;
    let yes = false;
    try {
      const u = new URL(e.data.url), apri = u.searchParams.get('apri') || '', cer = u.searchParams.get('cerchia');
      if (document.visibilityState === 'visible') {
        if (apri && apri !== 'chat' && inPrimoPiano(document.querySelector(`[data-apri="${CSS.escape(apri)}"]`))) yes = true;
        else if (apri === 'chat' && S.tab === 'chat' && cer === S.circleId && inPrimoPiano(document.getElementById('chat'))) yes = true;
      }
    } catch {}
    e.ports[0]?.postMessage(yes);
    if (yes) navigator.vibrate?.(e.data.turn ? [40, 60, 40] : 25);
  });
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController) return;
    const busy = document.getElementById('overlay') || document.querySelector('.topo-root') || document.querySelector('.chess-root') || document.querySelector('.bus-root') || document.querySelector('.wt-root') || document.querySelector('.rt-root') || document.querySelector('.as-root') || document.querySelector('.gr-root') || document.querySelector('.bg-root') || document.querySelector('.bo-root') || document.querySelector('.gf-ov') || /INPUT|TEXTAREA/.test(document.activeElement?.tagName || '');
    if (!busy) location.reload(); else toast('✨ Novità disponibili: riapri l\'app per vederle', 4000);
  });
}

(function readInvite() {
  const qs = new URLSearchParams(location.search);
  if (qs.get('apri')) localStorage.setItem('apri', qs.get('apri'));
  if (qs.get('verifica') || qs.get('reset')) { if (qs.get('verifica')) localStorage.setItem('verificaMail', qs.get('verifica')); if (qs.get('reset')) localStorage.setItem('resetPw', qs.get('reset')); history.replaceState(null, '', location.pathname); }
  if (qs.get('condividi')) { localStorage.setItem('apri', 'condividi'); history.replaceState(null, '', location.pathname); }
  if (qs.get('sondaggio')) localStorage.setItem('sondaggio', qs.get('sondaggio'));
  if (qs.get('argomento')) localStorage.setItem('argomento', qs.get('argomento'));
  if (qs.get('cerchia')) localStorage.setItem('cerchia', qs.get('cerchia'));
  if (qs.get('apri') || qs.get('cerchia')) history.replaceState(null, '', location.pathname + (qs.get('invito') ? '?invito=' + qs.get('invito') : ''));
  if (qs.get('da')) localStorage.setItem('invitoDa', qs.get('da'));
  if (qs.get('via')) localStorage.setItem('invitoVia', qs.get('via'));
  const code = qs.get('invito');
  if (code) {
    localStorage.setItem('invito', code.toUpperCase());
    history.replaceState(null, '', location.pathname);
  }
})();

sb.auth.onAuthStateChange((evt) => { if (evt === 'SIGNED_OUT') { try { chatCache.svuota(); } catch {} cleanup(); renderAuth(); } });

initScacchi({ sb, S, h, person, avatarEl, toast, errMsg, openSheet, closeSheet, askConfirm, inviteOutside: (...a) => inviteOutside(...a) });
initBalilla({ sb, S, h, person, avatarEl, toast, errMsg, openSheet, closeSheet, askConfirm });
initBiliardo({ sb, S, h, person, avatarEl, toast, errMsg, openSheet, closeSheet, askConfirm, inviteOutside: (...a) => inviteOutside(...a) });
initTavolo({ sb, S, h, person, avatarEl, toast, errMsg, openSheet, closeSheet, askConfirm, inviteOutside: (...a) => inviteOutside(...a),
  hoQR: (k) => ownedUntil('offline:' + k) !== undefined, ospitaQR: (k) => vicino().then((m) => m.ospita(k)), entraQR: () => vicino().then((m) => m.unisciti()), negozioTavolo: () => openNegozio('tavolo') });
/* ============ 📴 GIOCHI OFFLINE ============ */
// Si comprano nello shop (per sempre). Senza internet compaiono nella tendina della schermata di caricamento:
// contro il computer, passa il telefono, o con amici vicini (stessa rete o hotspot, collegati con due QR). Niente punti.
const GIOCHI_OFF = [['affari', 'Affari a Trieste', '🏠', 'linear-gradient(135deg,#6fcf97,#27ae60)'], ['carcarso', 'CarCarso', '🧩', 'linear-gradient(135deg,#a8d672,#c8553a)'],
  ['conquista', 'Conquista', '🗺️', 'linear-gradient(135deg,#5aa6d6,#2b6a8f)'], ['delitto', 'Delitto in Villa', '🔎', 'linear-gradient(135deg,#b0667f,#6a2a4a)'],
  ['ludo', 'Non t\'arrabbiare', '🎲', 'linear-gradient(135deg,#f6c26b,#f2994a)'], ['navale', 'Battaglia navale', '🚢', 'linear-gradient(135deg,#5b9bd0,#1f5a8a)'],
  ['dama', 'Dama', '⚪', 'linear-gradient(135deg,#c9a27a,#8a5a3a)'], ['forza', 'Quattro in fila', '🔴', 'linear-gradient(135deg,#f07a7a,#2f6fd8)'],
  ['trivial', 'Trivial Trieste', '❓', 'linear-gradient(135deg,#b58be0,#7a3fc4)'], ['domanda', 'Ma che domanda xe?', '🗯️', 'linear-gradient(135deg,#ff9a6b,#7a3fc4)'], ['pollaio', 'Pollaio de Trieste', '🐔', 'linear-gradient(135deg,#f2b84a,#d9534f)']];
const PREZZO_OFF = 150, PREZZO_TAVOLO = 600, SENZA_BOT = ['domanda']; // giochi di gruppo: il computer non ci gioca
// 🎮 giochi da soli, prezzo piccolo (Kamy, 22 dic): i punteggi fatti offline vanno al server appena torna internet.
// [id, nome, icona, sfondo, prezzo 💎, come si apre, file da tenere sul telefono]
const JS = (...f) => f.map((x) => `js/${x}.js?v=${VERSIONE}`);
const SOLO_OFF = [
  ['sudoku', 'Sudoku', '🔢', 'linear-gradient(135deg,#6cc3ee,#2f7fb8)', 60, () => openSudokuMenu(), () => JS('sudoku')],
  ['ponti', 'Ponti', '🌉', 'linear-gradient(135deg,#7cc4e0,#3b86ad)', 60, () => openPontiMenu(), () => JS('ponti')],
  ['puzzle', 'Puzzle', '🧩', 'linear-gradient(135deg,#ffb27a,#e8663d)', 60, () => openPuzzleMenu(), () => JS('puzzle')],
  ['parola-inf', 'Parola infinita', '♾️', 'linear-gradient(135deg,#b79bec,#7a55c8)', 60, () => openParolaInfinita(), () => [...JS('parola-infinita'), 'js/parole-tessere.json?v=1', 'js/diz-5.txt?v=1', 'js/diz-6.txt?v=1']],
  ['tessere', 'Parole a Tessere', '🔤', 'linear-gradient(135deg,#94cf7e,#4c9a48)', 60, () => openTessere(), () => JS('tessere')],
  ['mahjong', 'Tesserato', '🀄', 'linear-gradient(135deg,#3fae86,#145a43)', 80, () => openMahjong(), () => JS('mahjong', 'mahjong-viaggio')],
  ['travasi', 'Travasi', '🧪', 'linear-gradient(135deg,#6a5cff,#2a2550)', 80, () => openTravasi(), () => JS('travasi')],
  ['viti', 'Svitati!', '🔩', 'linear-gradient(135deg,#7d8fb3,#34405a)', 80, () => openViti(), () => JS('viti')],
  ['founder', 'Friend Founder', '🔎', 'linear-gradient(135deg,#f5a86b,#8f7ae0)', 80, () => openFounder(), () => JS('founder')],
  ['blocchi', 'Blocchi 8×8', '🟦', 'linear-gradient(135deg,#6a5cff,#1a1450)', 80, () => openBlocchi(), () => JS('blocchi')],
  ['bus', 'Ingorgo di Bus', '🚌', 'linear-gradient(135deg,#ffc94d,#e08a00)', 80, () => openBus(), () => JS('bus')],
  ['topolini', 'Topolini Golosi', '🐭', 'linear-gradient(135deg,#ff9fc0,#f08a4b)', 80, () => openTopolini(), async () => [...JS('topolini'), ...await import('./livelli-topolini.js?v=263').then(({ MOSAICI: M }) => [...new Set([...M.percorso, ...M.bonus].map((m) => `img/tw/${m.s[0]}.svg`))])]],
  ['palline', "Palline d'Acquario", '🐠', 'linear-gradient(135deg,#5cc4ea,#1779a8)', 100, () => openPalline(), () => [srcPalline(), 'giochi/palline/matter.min.js']],
  ['grotte', 'Le Grotte del Carso', '⛰️', 'linear-gradient(135deg,#6b4a2a,#1c120a)', 100, () => openGrotte(), () => JS('grotte')],
  ['ponzi', 'Ponzi da Sauro', '🦖', 'linear-gradient(135deg,#4a2a8a,#120622)', 100, () => openPonzi(), () => JS('ponzi')],
  ['retro', 'Retrò Chiacchiere', '🕹️', 'linear-gradient(135deg,#5a3a88,#0c0618)', 100, () => openRetro(), () => JS('retro/hub')],
  ['grotta', 'Grotta dei Proiettili', '🔫', 'linear-gradient(135deg,#7a4ac0,#1a1028)', 120, () => openGrotta(), () => JS('grotta')],
  ['astro', 'Astro Assalto', '🚀', 'linear-gradient(135deg,#5a3ab0,#0c0626)', 120, () => openAstro(), () => JS('astro', 'astro-hangar')],
  ['scacchi', 'Scacchi', '♟️', 'linear-gradient(135deg,#c9a26b,#6b4a2a)', 120, () => (localStorage.getItem('scacchi-bot-partita') ? openBotGame() : newBotGame()), () => JS('scacchi')],
  ['biliardo', 'Biliardo', '🎱', 'linear-gradient(135deg,#2f9e63,#12502f)', 120, () => openPoolLobby(), () => JS('biliardo')],
  ['colibri', 'Colibrì Coffee Road', '☕', 'linear-gradient(135deg,#c98f52,#6b3f1d)', 150, () => openColibri(), () => JS('colibri-giro3', 'colibri-rete')],
  ['castei', 'Bora sui Castei', '🏰', 'linear-gradient(135deg,#6ec6ff,#3b8f3f)', 150, () => openCastei(), () => [...JS('castei'), ...['female-a', 'female-b', 'female-c', 'male-a', 'male-b', 'male-c', 'worker'].map((x) => `modelli/mini/character-${x}.glb`), 'modelli/mini/Textures/colormap.png', ...['cavaliere', 'barbaro', 'maga', 'ladro'].map((x) => `modelli/medievali/${x}.glb`)]],
];
const TUTTI_OFF = [...GIOCHI_OFF, ...SOLO_OFF], soloOff = (k) => SOLO_OFF.find(([x]) => x === k);
const srcPalline = () => `giochi/palline/index.html?v=${VERSIONE}&chiacchiere=1&nick=${encodeURIComponent(S.me.username)}`;
const apriSoloOff = (k) => { soloOff(k)[5](); import('./muro-audio.js?v=263').then((m) => m.musicaGioco(k, { haGiaMusica: k === 'mahjong' && S.me?.look?.skin_mahjong === 'porcellana' })).catch(() => {}); };
// 📶 di nuovo online: mando al server i punteggi fatti senza internet
async function sincronizzaOffline() {
  if (!S.user || !S.me || S.solo || !daMandare()) return;
  try {
    const r = await mandaCoda({ salvaRecord, nome: (g) => gameCatalog().find((x) => x.prog === g || x.id === g || g.startsWith(x.id + '-'))?.name || g });
    if (r?.length) { toast(`📶 Di nuovo online: salvati i punteggi di ${r.slice(0, 3).join(', ')}${r.length > 3 ? ` e altri ${r.length - 3}` : ''} ✅`, 5000); checkTrofei(); }
  } catch {}
}
addEventListener('online', () => setTimeout(sincronizzaOffline, 2500));
/* ============ 📰 LE 5 NOTIZIE DEL GIORNO (idea di Andrea) ============ */
// Il server legge i feed di ANSA, Rai News, Corriere, Repubblica, Sky TG24, Sole 24 Ore 3 volte al giorno
// e tiene le 5 storie riprese da più testate. Qui le mostriamo: titolo, una riga e il link all'articolo vero.
const NOTIZIE_DALLE = Date.parse('2026-12-07T17:50:00+01:00');
const notizieOn = () => Date.now() >= NOTIZIE_DALLE || localStorage.getItem('notizie-anteprima') === '1';
async function caricaNotizie() {
  if (!notizieOn()) return; S.nzP = null;
  const { data } = await sb.from('notizie').select('*').order('edizione', { ascending: false }).order('pos').limit(30);
  const ed = data?.[0]?.edizione, ultima = ed ? data.filter((n) => n.edizione === ed) : [];
  S.notizie = ultima.filter((n) => (n.sezione || 'top') === 'top').sort((a, b) => a.pos - b.pos);
  S.notizieExtra = ultima.filter((n) => n.sezione === 'tech' || n.sezione === 'cultura');
  const b = document.getElementById('tf-news'); if (b) b.replaceWith(newsBtn());
}
const notizieNuove = () => S.notizie?.length && localStorage.getItem('notizie-viste') !== S.notizie[0].edizione;
const quando = (iso) => { const d = new Date(iso), oggi = new Date().toDateString() === d.toDateString(); return (oggi ? 'oggi' : d.toLocaleDateString('it-IT', { weekday: 'long' })) + ' alle ' + d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' }); };
function newsBtn() {
  if (!notizieOn() || !S.notizie?.length) return h('i', { id: 'tf-news', hidden: true });
  return h('button', { class: 'tf-news' + (notizieNuove() ? ' nuove' : ''), id: 'tf-news', 'aria-label': 'Le notizie di oggi', onclick: () => openNotizie() }, '📰', notizieNuove() ? h('span', { class: 'cdot' }) : null);
}
// 💬 «Di' la tua»: commenti della cerchia su ogni notizia
const fa = (iso) => { const m = Math.round((Date.now() - Date.parse(iso)) / 60000); return m < 1 ? 'ora' : m < 60 ? m + ' min' : m < 1440 ? Math.round(m / 60) + ' h' : Math.round(m / 1440) + ' g'; };
async function caricaCommenti() {
  const N = [...(S.notizie || []), ...(S.notizieExtra || [])]; if (!N.length || !S.circleId) return (S.nzCom = new Map());
  const { data } = await sb.from('notizie_commenti').select('id,url,user_id,testo,created_at').eq('circle_id', S.circleId).in('url', N.map((n) => n.url)).order('created_at');
  S.nzCom = new Map(); (data || []).forEach((c) => { if (!S.nzCom.has(c.url)) S.nzCom.set(c.url, []); S.nzCom.get(c.url).push(c); });
  S.nzComCerchia = S.circleId; return S.nzCom;
}
function threadNotizia(n, { compatto = false } = {}) {
  const box = h('div', { class: 'nzc' + (compatto ? ' compatto' : '') });
  const disegna = () => {
    const tutti = S.nzCom?.get(n.url) || [], lista = compatto ? tutti.slice(-3) : tutti;
    const inp = h('input', { class: 'nzc-in', placeholder: tutti.length ? 'Rispondi, di\' la tua…' : 'Sii il primo a dire la tua…', maxlength: 400, enterkeyhint: 'send', onkeydown: (e) => { if (e.key === 'Enter') manda(); } });
    const manda = async () => {
      const testo = inp.value.trim(); if (!testo) return inp.focus(); inp.disabled = true;
      const { data, error } = await sb.from('notizie_commenti').insert({ circle_id: S.circleId, url: n.url, titolo: n.titolo, testo }).select('id,url,user_id,testo,created_at').single();
      if (error) { inp.disabled = false; return toast(errMsg(error)); }
      if (!S.nzCom.has(n.url)) S.nzCom.set(n.url, []); S.nzCom.get(n.url).push(data); navigator.vibrate?.(8); disegna();
      document.querySelectorAll(`[data-nzc="${CSS.escape(n.url)}"]`).forEach((x) => x !== box && x.__ridisegna?.());
    };
    box.replaceChildren(...[
      compatto && tutti.length > 3 ? h('button', { class: 'nzc-tutti', onclick: () => diciNotizia(n) }, `💬 Vedi tutti i ${tutti.length} commenti`) : null,
      ...lista.map((c) => { const p = person(c.user_id); return h('div', { class: 'nzc-c' + (c.user_id === S.me.id ? ' mio' : '') }, avatarEl(p, 'sm'), h('div', { class: 'nzc-b' }, h('b', {}, p.username, h('small', {}, ' · ' + fa(c.created_at))), h('span', {}, c.testo))); }),
      !tutti.length && !compatto ? h('p', { class: 'nzc-vuoto' }, 'Ancora nessun commento nella cerchia.') : null,
      h('div', { class: 'nzc-scrivi' }, inp, h('button', { class: 'nzc-invia', onclick: manda, 'aria-label': 'Invia' }, '➤'))].filter(Boolean));
  };
  box.dataset.nzc = n.url; box.__ridisegna = disegna; disegna(); return box;
}
// 💬 «Di' la tua» dal Muro: si apre subito il pannello con i commenti di QUELLA notizia, pronti per scrivere
async function diciNotizia(n) {
  await commentiPer([n.url]);
  const t = threadNotizia(n);
  openSheet(h('div', { class: 'nz-dici-sheet' }, h('div', { class: 'row', style: 'align-items:flex-start;gap:10px' }, h('span', { style: 'font-size:1.8rem' }, n.emoji || '📰'),
      h('div', { style: 'flex:1' }, h('b', {}, n.titolo), h('div', { class: 'muted small' }, n.fonte || ''))),
    h('h3', { style: 'margin:14px 0 6px' }, '💬 Di\' la tua'), t,
    h('button', { class: 'btn block plain', style: 'margin-top:8px', onclick: () => { closeSheet(); openNotizie(n.sezione && n.sezione !== 'top' ? n.sezione + n.pos : n.pos); } }, '📰 Apri nel Notiziario')));
  setTimeout(() => t.querySelector('.nzc-in')?.focus(), 250);
}
// 📰 Notiziario Chiacchiere: le notizie di oggi e, scorrendo, quelle dei giorni prima (fino a un mese), con i commenti della cerchia
const giornoRoma = (iso) => new Date(iso).toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
async function commentiPer(urls) {
  if (!S.circleId || !urls.length) return; if (S.nzComCerchia !== S.circleId) { S.nzCom = new Map(); S.nzComCerchia = S.circleId; }
  const nuovi = urls.filter((u) => !S.nzCom.has(u)); if (!nuovi.length) return;
  const pezzi = []; for (let i = 0; i < nuovi.length; i += 30) pezzi.push(nuovi.slice(i, i + 30));
  const res = await Promise.all(pezzi.map((p) => sb.from('notizie_commenti').select('id,url,user_id,testo,created_at').eq('circle_id', S.circleId).in('url', p).order('created_at')));
  nuovi.forEach((u) => S.nzCom.set(u, [])); res.forEach(({ data }) => (data || []).forEach((c) => S.nzCom.get(c.url)?.push(c)));
}
async function openNotizie(da = 0) {
  if (!notizieOn()) return toast('Le notizie arrivano tra poco 📰');
  const box = h('div', { class: 'nz ntz' }, h('p', { class: 'muted center' }, 'Sfoglio il giornale…'));
  openSheet(box);
  const { data, error } = await sb.from('notizie').select('*').gte('edizione', new Date(Date.now() - 31 * 864e5).toISOString()).order('edizione', { ascending: false }).order('pos').limit(600);
  if (error) return fill(box, h('p', { class: 'muted center' }, errMsg(error)));
  // per ogni giorno tengo l'ultima edizione (le notizie si aggiornano 3 volte al giorno)
  const giorni = []; for (const n of data || []) { const g = giornoRoma(n.edizione); let d = giorni.find((x) => x.g === g); if (!d) giorni.push((d = { g, ed: n.edizione, N: [] })); if (n.edizione === d.ed) d.N.push(n); }
  if (!giorni.length) return fill(box, h('p', { class: 'muted center' }, 'Le notizie arrivano tra poco 📰'));
  if (S.notizie?.length) try { localStorage.setItem('notizie-viste', S.notizie[0].edizione); } catch {} document.getElementById('tf-news')?.replaceWith(newsBtn());
  await commentiPer(giorni.slice(0, 3).flatMap((d) => d.N.map((n) => n.url)));
  const oggiG = giornoRoma(new Date().toISOString()), ieriG = giornoRoma(new Date(Date.now() - 864e5).toISOString());
  const nomeG = (d) => d.g === oggiG ? 'Oggi' : d.g === ieriG ? 'Ieri' : new Date(d.ed).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
  const voceStoria = (n) => h('a', { class: 'ntz-storia', href: n.url, target: '_blank', rel: 'noopener noreferrer' }, n.immagine ? h('img', { src: n.immagine, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer', onerror: (e) => e.target.remove() }) : h('span', {}, '📅'),
    h('div', {}, h('b', {}, n.titolo), h('small', {}, 'Leggi su Wikipedia ↗')));
  const voce = (n) => {
    const ncom = () => (S.nzCom?.get(n.url) || []).length;
    const chiave = (n.sezione || 'top') === 'top' ? n.pos : n.sezione + n.pos;
    const det = h('details', { class: 'nz-dici', open: ncom() > 0 || String(da) === String(chiave) }, h('summary', {}, `💬 Di' la tua${ncom() ? ` · ${ncom()}` : ''}`));
    det.addEventListener('toggle', async () => { if (!det.open || det.querySelector('.nzc')) return; await commentiPer([n.url]); det.append(threadNotizia(n)); });
    if (det.open) det.append(threadNotizia(n));
    const foto = n.immagine ? h('div', { class: 'ntz-foto' }, h('img', { src: n.immagine, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer', onerror: (e) => e.target.parentNode.remove() }), h('span', {}, n.emoji || '📰')) : null;
    return h('article', { class: 'nz-voce ntz-voce' + (foto ? ' con-foto' : ''), 'data-pos': (n.sezione || 'top') === 'top' ? n.pos : n.sezione + n.pos }, foto,
      h('div', { class: 'ntz-corpo' }, h('div', { class: 'ntz-riga1' }, h('b', { class: 'nz-num' }, n.pos), foto ? null : h('span', { class: 'nz-cat' }, n.emoji || '📰')),
        h('h3', {}, n.titolo), n.sommario ? h('p', {}, n.sommario) : null,
        h('div', { class: 'nz-fonti' }, (n.fonti || [n.fonte]).map((f) => h('span', {}, f))),
        h('a', { class: 'nz-leggi', href: n.url, target: '_blank', rel: 'noopener noreferrer' }, `Leggi di più su ${n.fonte} ↗`), det));
  };
  // una scheda per categoria, si scorrono di lato; dentro ogni scheda i giorni, dal più recente
  const CAT = [['top', '📰 Le 5 del giorno'], ['tech', '🔬 Tecnologia'], ['cultura', '🎭 Cultura e scienza'], ['accadde', '📅 Accadde oggi']].filter(([k]) => giorni.some((d) => d.N.some((n) => (n.sezione || 'top') === k)));
  const pannello = ([k]) => h('div', { class: 'ntz-pan', 'data-cat': k }, giorni.map((d, i) => {
    const L = d.N.filter((n) => (n.sezione || 'top') === k).sort((a, b) => a.pos - b.pos); if (!L.length) return null;
    return h('section', { class: 'ntz-giorno', 'data-g': d.g }, h('div', { class: 'ntz-data' }, h('b', {}, nomeG(d)), h('small', {}, i === 0 ? `aggiornate ${quando(d.ed)}` : new Date(d.ed).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' }))),
      L.map((n) => (k === 'accadde' ? voceStoria(n) : voce(n))));
  }), h('p', { class: 'nz-piede' }, k === 'accadde' ? '📅 Dall\'enciclopedia Wikipedia, ogni giorno tre fatti di epoche diverse.' : k === 'tech' ? '🔬 Da ANSA, Il Post, Wired, HDblog.' : k === 'cultura' ? '🎭 Da ANSA e Il Post: cultura e scienza.' : '💡 Un\'idea di Andrea · le storie riprese da più giornali (ANSA, Rai News, Corriere, Repubblica, Sky TG24, Il Post, Il Sole 24 Ore).'));
  const pager = h('div', { class: 'ntz-pager' }, CAT.map(pannello));
  const tabs = h('div', { class: 'ntz-tabs' }, CAT.map(([k, l], i) => h('button', { class: 'ntz-tab' + (i ? '' : ' on'), 'data-cat': k, onclick: () => pager.scrollTo({ left: i * pager.clientWidth, behavior: 'smooth' }) }, l)));
  let ultima = 0;
  pager.addEventListener('scroll', () => { const i = Math.round(pager.scrollLeft / Math.max(1, pager.clientWidth)); if (i === ultima) return; ultima = i;
    tabs.querySelectorAll('.ntz-tab').forEach((t, j) => t.classList.toggle('on', j === i)); tabs.children[i]?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' }); navigator.vibrate?.(4); }, { passive: true });
  fill(box, h('div', { class: 'nz-testata' }, h('small', {}, new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })), h('h2', {}, 'Notiziario Chiacchiere'), h('div', { class: 'nz-riga' }), h('small', {}, '👈 scorri di lato per le categorie · in giù per i giorni prima 👇')),
    tabs, pager, h('button', { class: 'btn block plain', onclick: closeSheet }, 'Chiudi'));
  // i commenti dei giorni più vecchi li carico quando ci arrivi
  const io = new IntersectionObserver((en) => en.forEach((x) => { if (!x.isIntersecting) return; io.unobserve(x.target); const d = giorni.find((g) => g.g === x.target.dataset.g); if (d) commentiPer(d.N.map((n) => n.url)).then(() => x.target.querySelectorAll('.nzc').forEach((c) => c.__ridisegna?.())); }));
  box.querySelectorAll('.ntz-giorno').forEach((sx) => sx.dataset.g !== giorni[0].g && io.observe(sx));
  if (da) setTimeout(() => { const cat = /^[a-z]+/.exec(String(da))?.[0] || 'top', i = CAT.findIndex(([k]) => k === cat); if (i > 0) pager.scrollLeft = i * pager.clientWidth;
    pager.querySelector(`.ntz-pan[data-cat="${cat}"] .ntz-giorno .ntz-voce[data-pos="${da}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 250);
}
const vicino = () => import('./vicino.js?v=263').then((m) => { m.initVicino({ S, h, toast, avatarEl, openSheet, closeSheet }); return m; });
const offMiei = () => TUTTI_OFF.filter(([k]) => S.negozio ? ownedUntil('offline:' + k) !== undefined : (JSON.parse(localStorage.getItem('offline-giochi') || '[]')).includes(k));
const ordinaOff = (l) => [...l].sort((a, b) => !!b[4] - !!a[4]); // prima quelli da soli: nel tutorial si parte subito
// 🎓 «dove trovo i miei giochi offline?»: riapre la schermata di avvio col giro obbligato
async function tutorialOffline(k = null) {
  if (!S.solo) await loadGemme().catch(() => {}); salvaOffline(); scaricaOffline();
  const l = ordinaOff(offMiei()); if (!l.length || !window.Carica) return;
  if (!l.some(([x]) => x === k)) k = l[0][0];
  document.querySelector('.shop2')?.remove(); document.body.classList.remove('shop-sopra'); closeSheet(); document.body.style.overflow = '';
  window.Carica.ripeti(); window.Carica.offline(l, scegliOffline, k); window.Carica.pronto();
}
// mi tengo sul telefono chi sono e cosa ho comprato, per quando non c'è internet
function salvaOffline() {
  if (!S.me) return;
  try { localStorage.setItem('offline-io', JSON.stringify({ id: S.me.id, username: S.me.username, avatar: S.me.avatar, color: S.me.color, look: S.me.look }));
    if (S.members?.size) localStorage.setItem('offline-amici', JSON.stringify([...S.members.values()].slice(0, 40).map(({ id, username, avatar, color }) => ({ id, username, avatar, color }))));
    if (S.negozio) localStorage.setItem('offline-negozio', JSON.stringify([...S.negozio]));
    if (S.negozio) localStorage.setItem('offline-giochi', JSON.stringify(TUTTI_OFF.filter(([k]) => ownedUntil('offline:' + k) !== undefined).map(([k]) => k))); } catch {}
}
function openOfflineHub(kind) {
  if (soloOff(kind)) return apriSoloOff(kind);
  const [, nome, ico, bg] = GIOCHI_OFF.find(([k]) => k === kind) || [];
  const voce = (i, t, sub, f) => h('button', { class: 'off-voce', onclick: () => { closeSheet(); f(); } }, h('span', {}, i), h('div', {}, h('b', {}, t), h('small', {}, sub)));
  openSheet(h('div', { class: 'off-hub' }, h('div', { class: 'off-hub-top', style: `background:${bg}` }, h('span', {}, ico), h('h2', {}, nome), h('small', {}, '📴 si gioca anche senza internet · niente punti né gemme')),
    SENZA_BOT.includes(kind) ? null : voce('🤖', 'Contro il computer', 'Da solo, contro 1-4 avversari', () => botSetup(kind)),
    voce('📱', 'Passa il telefono', 'Più persone su questo telefono, a turno', () => passaSetup(kind)),
    voce('📶', 'Con amici vicini', 'Ognuno col suo telefono, stessa rete o hotspot', () => vicino().then((m) => m.ospita(kind))),
    h('button', { class: 'btn block plain', onclick: closeSheet }, 'Chiudi')));
}
const scegliOffline = (k) => (k === 'unisciti' ? vicino().then((m) => m.unisciti()) : k === 'pagina' ? null : k === 'un-telefono' ? apriUnTelefono() : openOfflineHub(k));
// 📱 gratis per tutti, anche senza internet: tutti i giochi da tavolo passandosi un telefono solo (Kamy, 26 dic)
// 🎓 tutorial per tutti, una volta sola (Kamy, 26 dic): schermata di avvio → ⋯ → giochi da tavolo. Non a chi si è appena iscritto o arriva da una notifica
function daMostrareTel() { try { return !GIOCO && !localStorage.getItem('un-telefono-tutorial') && !localStorage.getItem('tourDaFare') && !!localStorage.getItem('dove-prima') && !/[?&](apri|invito|condividi)=/.test(location.search); } catch { return false; } }
function apriUnTelefono() {
  setTimeout(() => { try { if (localStorage.getItem('un-telefono-giro') || !document.querySelector('.tel-griglia')) return; localStorage.setItem('un-telefono-giro', '1'); } catch { return; }
    tour([{ dove: '.tel-griglia', testo: '👆 Scegli un gioco, scrivi i nomi di chi c\'è e si comincia. Quando finisci il turno passi il telefono al prossimo.' }, { testo: '📱 Con internet lo trovi anche dentro ogni gioco da tavolo: premi «Siamo insieme: un telefono solo». Senza internet è nel cerchietto ⋯ all\'avvio.' }]); }, 700);
  openSheet(h('div', {}, h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, '📱 Un telefono, tutti al tavolo'), h('button', { class: 'btn plain', onclick: closeSheet }, '✕')),
    h('p', { class: 'muted small', style: 'margin:4px 0 12px' }, 'Vi passate il telefono a turno, anche senza internet. Gratis!'),
    h('div', { class: 'off-grid tel-griglia' }, GIOCHI_OFF.map(([k, nome, ico, bg]) => h('button', { class: 'off-g', style: `background:${bg}`, onclick: () => { closeSheet(); passaSetup(k).catch(() => toast('Questo gioco non è ancora sul telefono: apri Chiacchiere con internet per mezzo minuto', 4500)); } }, h('span', {}, ico), h('b', {}, nome))))));
}
function datiOffline() {
  try { if (!S.negozio) { const n = JSON.parse(localStorage.getItem('offline-negozio') || 'null'); if (n) S.negozio = new Map(n); }
    if (!S.members.size) S.members = new Map(JSON.parse(localStorage.getItem('offline-amici') || '[]').map((p) => [p.id, p])); } catch {}
}
// la pagina che si vede senza internet
function renderOffline(motivo) {
  let me = null; try { me = JSON.parse(localStorage.getItem('offline-io')); } catch {}
  S.me = S.me || me || { id: 'io', username: 'Io', avatar: '😀', color: '#7c5cff' };
  S.solo = true; S.tab = 'offline'; document.body.classList.add('senza-rete'); datiOffline();
  const attesa = daMandare();
  const lista = offMiei();
  $app.replaceChildren(h('div', { class: 'page no-nav off-page' },
    h('div', { class: 'off-head' }, h('div', { class: 'off-ico' }, '📴'), h('h1', {}, 'Sei offline'), h('p', { class: 'muted' }, motivo || 'Niente internet, ma si gioca lo stesso!'),
      h('p', { class: 'off-salva' }, attesa ? '💾 I punteggi fatti offline sono al sicuro: si salvano da soli appena torna internet' : '💾 I punteggi che fai qui si salvano da soli appena torna internet')),
    lista.length ? h('div', { class: 'off-grid' }, lista.map(([k, nome, ico, bg]) => h('button', { class: 'off-g', style: `background:${bg}`, onclick: () => openOfflineHub(k) }, h('span', {}, ico), h('b', {}, nome))))
      : h('div', { class: 'card center' }, h('p', {}, '🛍️ Non hai ancora giochi da soli per quando sei offline.'), h('p', { class: 'muted small' }, 'Quando torni online li trovi nello shop, nelle sezioni «📴 Offline» e «🎲 Tavolo».')),
    h('button', { class: 'off-uni off-tel', onclick: apriUnTelefono }, h('span', {}, '🎲'), h('div', {}, h('b', {}, 'Giochi da tavolo su un telefono'), h('small', {}, `Tutti e ${GIOCHI_OFF.length}, passandovi il telefono. Gratis!`))),
    h('button', { class: 'off-uni', onclick: () => scegliOffline('unisciti') }, h('span', {}, '📶'), h('div', {}, h('b', {}, 'Unisciti a un amico'), h('small', {}, 'Gioca col suo gioco, sulla stessa rete o hotspot'))),
    h('button', { class: 'btn block ghost', style: 'margin-top:14px', onclick: () => location.reload() }, '🔄 Riprova a collegarti')));
  window.Carica?.offline?.(ordinaOff(lista), scegliOffline);
  window.Carica?.pronto?.();
  // appena torna la rete si riparte da soli (se non si sta giocando)
  const inGioco = () => document.querySelector('.bg-root, .vc-root, .overlay, .game-wrap') || document.body.style.overflow === 'hidden';
  const torna = () => { if (!inGioco()) location.reload(); };
  addEventListener('online', torna, { once: true });
  const prova = setInterval(async () => { if (inGioco()) return; try { const r = await fetch(SUPABASE_URL + '/auth/v1/health', { headers: { apikey: SUPABASE_KEY }, cache: 'no-store' }); if (r.ok) { clearInterval(prova); location.reload(); } } catch {} }, 8000);
}
// appena c'è internet scarico in silenzio i giochi da tavolo, così poi vanno anche offline (anche per chi si unisce)
function prefetchOffline() {
  const go = () => { GIOCHI_TAVOLO.forEach((k, i) => setTimeout(() => import('./tavolo.js?v=263').then((t) => t.mod(k)).catch(() => {}), i * 400)); setTimeout(() => { vicino().catch(() => {}); import('./vendor/qrcode.mjs').catch(() => {}); fetch('js/vendor/jsqr.js').catch(() => {}); }, 4000); };
  setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(go, { timeout: 5000 }) : go()), 15000);
  setTimeout(() => scaricaApp(`js/app.js?v=${VERSIONE}`).then(scaricaOffline), 20000);
}
// i giochi da soli comprati: file, livelli e skin pronti sul telefono
async function scaricaOffline() {
  const miei = offMiei().map(([k]) => k).filter(soloOff); if (!miei.length || !navigator.onLine || !S.me || S.solo) return;
  salvaOffline();
  await preparaDati(S.me.id, miei).catch(() => {});
  await scaricaGiochi([...JS('muro-audio'), ...(await Promise.all(miei.map((k) => soloOff(k)[6]()))).flat()]);
}
initMuro({ apriRadio, vaiTavolo: () => { S.tab = 'giochi'; S.extraView = 'giochi'; S.gameCat = 'tavolo'; render(); }, giochiTavolo: () => GIOCHI_OFF, apriCoppa: (dopo) => apriCoppa(dopo), accessi: () => import('./richiami.js?v=263').then((m) => m.controllaRichiamo({ sb, h, eroe: () => salvaRecord('labirinto', 1).then(() => checkTrofei()), vaiSfida: () => { S.tab = 'giochi'; S.extraView = 'giochi'; S.gameCat = 'oggi'; render(); } })).catch(() => {}).then(() => import('./accessi.js?v=263')).then((m) => m.popupAccessi({ sb, h, toast })), unitOggi: (g, v) => GAMES[g]?.unit(v), diciNotizia: (n) => diciNotizia(n), momento: async () => { if (!S.momento || S.momento.cerchia !== S.circleId) await caricaMomento(); return statoMuro(); }, cardMomento: (shell) => cardMomento(shell), threadNotizia: (n, o) => threadNotizia(n, o), caricaCommenti: () => caricaCommenti(), notizie: async () => { if (!notizieOn()) return []; if (!S.notizie) { S.nzP = S.nzP || caricaNotizie(); await S.nzP; } return [...(S.notizie || []), ...(S.notizieExtra || []).filter((n, i, a) => a.findIndex((x) => x.sezione === n.sezione) === i)]; }, openNotizie: (i) => openNotizie(i), SKINS: () => SKINS, provaSkin: (sk) => provaSkin(sk), provaUsata: (sk) => provaUsata(sk), haSkin: (sk) => ownedUntil(`skin:${sk.gioco}-${sk.id}`) !== undefined, openNegozio: (t) => openNegozio(t), sb, S, h, person, avatarEl, toast, errMsg, todayRome: () => todayRome(), PAROLE, fill: (el, ...k) => el.replaceChildren(...k.flat().filter((x) => x != null && x !== false)), gameCatalog: () => gameCatalog(), playGame: (g) => playGame(g), dayLabel: (d) => dayLabel(d), render: () => render() });
// ⚡ giochi pesanti caricati solo quando li apri (l'avvio dell'app resta leggero)
const lazy = (path, init, open) => { let m = null; return async (...a) => { if (!m) { m = await import(path); m[init](LAZY_DEPS()); } return m[open](...a); }; };
const LAZY_DEPS = () => ({ sb, S, h, person, avatarEl, toast, errMsg, openSheet, closeSheet, askConfirm, skinAttiva: (g) => skinAttiva(g), loadGemme: () => loadGemme() });
const openBorgo = lazy('./borgo.js?v=263', 'initBorgo', 'openBorgo');
const openPoker = lazy('./poker.js?v=263', 'initPoker', 'openPoker');
const openTombola = lazy('./tombola.js?v=263', 'initTombola', 'openTombola');
const openCastei = lazy('./castei.js?v=263', 'initCastei', 'openCastei');
const openGratta = lazy('./gratta.js?v=263', 'initGratta', 'openGratta');
const openParolaInfinita = lazy('./parola-infinita.js?v=263', 'initParolaInfinita', 'openParolaInfinita');
initPuzzle({ sb, S, h, person, avatarEl, toast, errMsg, openSheet, closeSheet, askConfirm, todayRome, saveScore, skinAttiva: (g) => skinAttiva(g) });
initPaese({ sb, S, h, person, avatarEl, toast, errMsg, openSheet, closeSheet, askConfirm });
initCalendario({ sb, S, h, person, avatarEl, toast, errMsg, openSheet, closeSheet, askConfirm, compleanni: () => uscita('compleanni') });
initSpese({ sb, S, h, person, avatarEl, toast, errMsg, openSheet, closeSheet, askConfirm });
initListe({ sb, S, h, person, avatarEl, toast, errMsg, openSheet, closeSheet, askConfirm });
initTurni({ sb, S, h, person, avatarEl, toast, errMsg, openSheet, closeSheet, askConfirm });
initChatPartita({ sb, S, h, person, toast, errMsg });
// 💬 ogni volta che si apre una partita (tavolo, scacchi, biliardo) le attacco la sua chat
new MutationObserver((ms) => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && n.dataset?.apri) attaccaChat(n).catch(() => {}); }).observe(document.body, { childList: true });
initMomento({ sb, S, h, person, avatarEl, toast, errMsg, compressImage: (f) => compressImage(f), aggiorna: () => { if (S.tab === 'muro') render(); } });
initRuota({ sb, S, h, person, avatarEl, toast, errMsg, openSheet, closeSheet, askConfirm });
initPonti({ sb, S, h, person, avatarEl, toast, errMsg, openSheet, closeSheet, askConfirm, todayRome, saveScore, skinAttiva: (g) => skinAttiva(g) });
initSudoku({ sb, S, h, person, avatarEl, toast, errMsg, openSheet, closeSheet, askConfirm, todayRome, saveScore, skinAttiva: (g) => skinAttiva(g) });
boot();
/* ============ 📲 UN GIOCO SOLO, COME APP SEPARATA (Kamy, 22 dic 2026) ============ */
// La pagina giochi/<nome>/ (repo konipowa.github.io) carica questo file con window.SOLO_GIOCO = '<id>': stesso login, stessi livelli, si gioca anche senza rete.
const APP_SEPARATE = false; // ⏸️ 22 dic: installare è scomodo (dall'app non si riesce ad aprire Chrome): si riprende più avanti, il codice resta
const APP_GIOCHI = { mahjong: 'tesserato' }; // giochi che hanno già la loro app: id → cartella
async function bootGioco(k) {
  S.tab = 'gioco'; let me = null; try { me = JSON.parse(localStorage.getItem('offline-io')); } catch {}
  const entro = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('lento')), ms))]);
  if (navigator.onLine) try {
    const { data } = await entro(sb.auth.getSession(), 5000);
    if (data.session) {
      const { data: io, error } = await entro(sb.from('profiles').select('*').eq('id', data.session.user.id).single(), 5000); if (error) throw error;
      S.user = data.session.user; S.me = io;
      const { data: n, error: e2 } = await entro(sb.from('negozio').select('item,scade').eq('user_id', io.id), 5000); if (e2) throw e2;
      S.negozio = new Map(n.map((x) => [x.item, x.scade]));
    }
  } catch { S.user = S.me = S.negozio = null; }
  if (!S.me) { S.solo = true; S.me = me || { id: 'io', username: 'Io', avatar: '😀', color: '#7c5cff' }; document.body.classList.add('senza-rete'); }
  datiOffline();
  const [, nome, ico, bg] = TUTTI_OFF.find(([x]) => x === k), mio = offMiei().some(([x]) => x === k);
  const chiacchiere = () => { location.href = new URL('./', document.baseURI).href; };
  const gioca = () => { try { sessionStorage.removeItem('gioco-casa'); } catch {} openOfflineHub(k); };
  $app.replaceChildren(h('div', { class: 'ga-casa', style: `background:${bg}` }, h('img', { class: 'ga-ico', src: window.GIOCO_ICONA || '', alt: '' }), h('h1', {}, nome), h('small', {}, 'un gioco di Chiacchiere'),
    mio ? h('button', { class: 'ga-gioca', onclick: gioca }, '▶️ Gioca') : h('p', {}, 'Questo gioco si prende nel negozio di Chiacchiere, sezioni «📴 Offline» e «🎲 Tavolo».'),
    mio ? h('p', { class: 'ga-nota' }, S.solo ? '📴 Senza internet: i progressi si salvano da soli appena torna la rete' : '✅ Progressi salvati') : null,
    h('button', { class: 'ga-altro', onclick: chiacchiere }, '💬 Apri Chiacchiere')));
  document.getElementById('avvio')?.remove();
  if (!mio) return;
  if (!S.solo) { salvaOffline(); preparaDati(S.me.id, [k]).catch(() => {}); setTimeout(sincronizzaOffline, 1500); }
  // torna la rete: si ricarica (mai in mezzo a una partita), così i progressi partono
  const inGioco = () => document.body.style.overflow === 'hidden' || document.querySelector('.overlay, .game-wrap, body > [class*="-root"]');
  if (S.solo) setInterval(() => { if (navigator.onLine && localStorage.getItem('offline-io') && !inGioco()) fetch(SUPABASE_URL + '/auth/v1/health', { headers: { apikey: SUPABASE_KEY }, cache: 'no-store' }).then((r) => { if (r.ok && !inGioco()) { sessionStorage.setItem('gioco-casa', '1'); location.reload(); } }).catch(() => {}); }, 8000);
  if (!sessionStorage.getItem('gioco-casa')) gioca();
}
// apre la pagina che installa il gioco come app a parte. Dall'app installata bisogna passare dal browser vero: solo lui può installare
async function apriAppGioco(cart) {
  const c = await fetch(`/Oflinegamechiachiere/${cart}/manifest.webmanifest`, { cache: 'no-store' }).catch(() => null); if (!c?.ok) return toast('📲 L\'app separata arriva tra poco: intanto lo trovi qui nel negozio, in Offline', 4500);
  await loadGemme().catch(() => {}); salvaOffline();
  const id = Object.keys(APP_GIOCHI).find((k) => APP_GIOCHI[k] === cart); await preparaDati(S.me.id, [id]).catch(() => {}); // i livelli già sul telefono: se parte subito offline non ricomincia da 1
  const url = `${location.origin}/Oflinegamechiachiere/${cart}/`, nome = SOLO_OFF.find(([k]) => k === id)?.[1] || 'il gioco';
  if (!isStandalone()) { location.href = url; return; }
  // dentro l'app installata Android non lascia aprire Chrome con un link (provato il 22 dic: resta tutto dentro Chiacchiere). Due strade:
  // 1) una notifica: chi la tocca finisce nel Chrome vero  2) la pagina dentro l'app, menu ⋮ → «Apri in Chrome»
  let notifica = false;
  try { if (Notification.permission === 'granted') { const reg = await navigator.serviceWorker.ready;
    await reg.showNotification(`📲 Installa ${nome}`, { body: 'Tocca qui: si apre Chrome e lo metti sul telefono.', icon: new URL(`/Oflinegamechiachiere/${cart}/icona-192.png`, location.origin).href, badge: './icons/badge-96.png', tag: 'app-gioco', renotify: true, requireInteraction: true, vibrate: [60, 40, 60], data: { url, fuori: true } }); notifica = true; } } catch {}
  const amano = h('button', { class: notifica ? 'btn block ghost' : 'btn block', onclick: () => { closeSheet(); window.open(url + '?daapp=1', '_blank'); } }, '🌐 Apri la pagina qui');
  openSheet(h('div', { class: 'stack center' }, h('img', { src: `/Oflinegamechiachiere/${cart}/icona-192.png`, alt: '', style: 'width:92px;height:92px;border-radius:22px;margin:4px auto 0' }), h('h2', { style: 'margin:0' }, `Installa ${nome}`),
    notifica ? h('p', { style: 'font-weight:700' }, '🔔 Ti ho mandato una notifica: tira giù la tendina e toccala. Si apre Chrome e lo installi.') : null,
    h('p', { class: 'muted small' }, (notifica ? 'Non la vedi? Apri la pagina qui sotto, poi ' : 'Apri la pagina, poi ') + 'tocca i tre puntini ⋮ in alto e «Apri in Chrome».'),
    amano, h('button', { class: 'btn plain block', onclick: closeSheet }, 'Chiudi')));
}
async function boot() {
  if (GIOCO) { await null; return bootGioco(GIOCO); }
  try {
    if (localStorage.getItem('resetPw')) return renderReset(localStorage.getItem('resetPw'));
    const vt = localStorage.getItem('verificaMail');
    if (vt) { localStorage.removeItem('verificaMail'); recupero({ azione: 'verifica', token: vt }).then((r) => toast(r.errore ? '⚠️ ' + r.errore : r.gemme ? '✅ Mail confermata! +20 💎' : '✅ Mail confermata!', 4500)); }
    await null; // lascio finire di caricare il file: renderOffline usa cose definite più sotto
    if (!navigator.onLine && localStorage.getItem('offline-io')) return renderOffline();
    const { data } = await sb.auth.getSession();
    if (!data.session) return renderAuth();
    S.user = data.session.user;
    await afterLogin();
    try { sessionStorage.removeItem('ricaricata'); } catch {}
  } catch (e) {
    const msg = e?.message || '';
    // un file dell'app appena aggiornata non ancora arrivato: ricarico una volta sola
    if (/dynamically imported module|Importing a module script failed/i.test(msg) && !sessionStorage.getItem('ricaricata')) { sessionStorage.setItem('ricaricata', '1'); return location.reload(); }
    // pagina offline solo se internet manca davvero
    if (localStorage.getItem('offline-io') && (!navigator.onLine || (e instanceof TypeError && /^(Failed to fetch|NetworkError|Load failed)/i.test(msg)))) return renderOffline('La connessione non risponde: intanto si gioca offline.');
    $app.replaceChildren(h('div', { class: 'page no-nav center' }, h('p', { class: 'error' }, errMsg(e)),
      h('button', { class: 'btn', onclick: () => location.reload() }, 'Riprova')));
  }
}

/* ============ ACCESSO ============ */
// link d'invito di una cerchia che non c'è più: lo diciamo prima della registrazione
function renderDeletedCircle() {
  const choose = (crea) => {
    localStorage.removeItem('invito'); localStorage.removeItem('invitoDa');
    if (crea) localStorage.setItem('creaCerchia', '1'); else localStorage.removeItem('creaCerchia');
    renderAuth('new');
  };
  $app.replaceChildren(h('div', { class: 'page no-nav' },
    h('div', { class: 'center', style: 'margin:24px 0 18px' }, h('div', { class: 'logo-big' }, '💬'), h('h1', {}, 'Chiacchiere')),
    h('div', { class: 'card center' }, h('div', { style: 'font-size:2.6rem' }, '😕'),
      h('h2', { style: 'margin:6px 0' }, 'Questa cerchia è stata eliminata'),
      h('p', { class: 'muted' }, 'Chi l\'aveva creata l\'ha cancellata (o il link non è più valido). Vuoi crearne una tu e invitare i tuoi amici?'),
      h('button', { class: 'btn block', onclick: () => choose(true) }, '✨ Sì, creo una cerchia'),
      h('button', { class: 'btn plain block', style: 'margin-top:8px', onclick: () => choose(false) }, 'Più tardi')),
    h('p', { class: 'center' }, 'Hai già un account? ', h('button', { class: 'linkbtn', onclick: () => { localStorage.removeItem('invito'); renderAuth('login'); } }, 'Accedi'))));
}
// aspetta che non ci siano altri fogli aperti (es. la guida all'installazione) prima di aprirne uno
function whenNoSheet(fn) { const t = setInterval(() => { if (!document.getElementById('overlay')) { clearInterval(t); fn(); } }, 1200); }
function askCreateCircle(title) {
  openSheet(h('div', { class: 'center' }, h('div', { style: 'font-size:2.4rem' }, '😕'), h('h2', { style: 'margin:6px 0' }, title),
    h('p', { class: 'muted' }, 'Vuoi crearne una tu?'),
    h('button', { class: 'btn block', onclick: () => openSheet(h('div', {}, h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, 'Nuova cerchia'), h('button', { class: 'btn plain', onclick: closeSheet }, '✕')), circleForms())) }, '✨ Crea una cerchia'),
    h('button', { class: 'btn plain block', style: 'margin-top:8px', onclick: closeSheet }, 'Più tardi')));
}
async function recupero(body) {
  try { const { data, error } = await sb.functions.invoke('recupero', { body }); if (error) { try { return await error.context.json(); } catch { return { errore: 'Qualcosa non va, riprova' }; } } return data || {}; } catch { return { errore: 'Sei offline?' }; }
}
function renderReset(tok) {
  const p1 = h('input', { class: 'input', type: 'password', autocomplete: 'new-password', placeholder: 'almeno 6 caratteri' }), p2 = h('input', { class: 'input', type: 'password', autocomplete: 'new-password', placeholder: 'ripetila' });
  const err = h('p', { class: 'error' }), go = h('button', { class: 'btn block', type: 'submit' }, 'Salva la nuova password');
  const form = h('form', { class: 'card', onsubmit: async (ev) => {
    ev.preventDefault(); err.textContent = '';
    if (p1.value.length < 6) return (err.textContent = 'La password deve avere almeno 6 caratteri.');
    if (p1.value !== p2.value) return (err.textContent = 'Le due password non sono uguali.');
    go.disabled = true; go.textContent = 'Un attimo…';
    const r = await recupero({ azione: 'reimposta', token: tok, password: p1.value });
    if (r.errore) { err.textContent = r.errore; go.disabled = false; go.textContent = 'Salva la nuova password'; return; }
    localStorage.removeItem('resetPw');
    await sb.auth.signOut().catch(() => {});
    const { data, error } = await sb.auth.signInWithPassword({ email: emailFor(r.nome), password: p1.value });
    if (error) { localStorage.setItem('ultimoNome', r.nome); toast('Password cambiata! Ora accedi 🔐', 4000); return renderAuth('login'); }
    S.user = data.user; localStorage.setItem('ultimoNome', r.nome); toast('🔐 Password cambiata, bentornato!', 4000); await afterLogin();
  } }, h('div', { class: 'field' }, h('label', {}, 'Nuova password'), p1), h('div', { class: 'field' }, h('label', {}, 'Ripetila'), p2), err, go);
  $app.replaceChildren(h('div', { class: 'page no-nav' }, h('div', { class: 'center', style: 'margin:24px 0 18px' }, h('div', { class: 'logo-big' }, '🔐'), h('h1', {}, 'Nuova password'), h('p', { class: 'muted' }, 'Scegli la password nuova per entrare in Chiacchiere.')), form,
    h('p', { class: 'center' }, h('button', { class: 'linkbtn', onclick: () => { localStorage.removeItem('resetPw'); renderAuth('login'); } }, 'Annulla'))));
  setTimeout(() => window.Carica?.pronto(), 0);
}
function recuperoCard() {
  const box = h('div', { class: 'card rec-card', id: 'recupero' }, h('div', { class: 'muted small' }, '🔐 …'));
  (async () => {
    const [{ data: st }, att] = await Promise.all([sb.rpc('mio_recupero'), S.recAttivo ?? recupero({ azione: 'stato' }).then((r) => (S.recAttivo = !!r.attivo))]);
    const head = (sub) => h('div', { class: 'row', style: 'gap:10px;align-items:flex-start' }, h('span', { style: 'font-size:1.8rem' }, '🔐'), h('div', { style: 'flex:1' }, h('h2', { style: 'margin:0' }, 'Recupero password'), h('div', { class: 'muted small' }, sub)));
    if (!S.recAttivo && !st) { box.remove(); return; } // finché le mail non sono attive non lo mostriamo
    if (st?.verificata) { box.replaceChildren(head('Se dimentichi la password ti mandiamo il link a questa mail'), h('div', { class: 'rec-ok' }, '✓ ', h('b', {}, st.email), ' confermata'), h('button', { class: 'linkbtn small', onclick: () => modulo(st.email) }, 'Cambia mail')); return; }
    const modulo = (val = '') => {
      const inp = h('input', { class: 'input', type: 'email', inputmode: 'email', autocomplete: 'email', placeholder: 'la.tua@mail.it', value: val });
      const b = h('button', { class: 'btn block', style: 'margin-top:8px', onclick: async () => {
        if (!S.recAttivo) return toast('Il recupero via mail si attiva a breve: riprova tra un po\' 🙏', 4000);
        b.disabled = true; b.textContent = 'Invio…'; const r = await recupero({ azione: 'aggiungi', email: inp.value });
        if (r.errore) { b.disabled = false; b.textContent = st?.premiato ? 'Mandami la conferma' : 'Salva · +20 💎'; return toast('⚠️ ' + (r.errore === 'non_attivo' ? 'Il recupero via mail si attiva a breve' : r.errore), 4000); }
        box.replaceChildren(head('Ci sei quasi!'), h('div', { class: 'rec-wait' }, '📬 Ti ho mandato una mail a ', h('b', {}, inp.value.trim()), '. Tocca il link dentro per confermarla', st?.premiato ? '.' : ' e ricevere 20 💎.', h('div', { class: 'muted small' }, 'Non la trovi? Guarda nello spam.')));
      } }, st?.premiato ? 'Mandami la conferma' : 'Salva · +20 💎');
      box.replaceChildren(head(st?.premiato ? 'Così puoi recuperare la password se la dimentichi' : 'Aggiungi la tua mail: se dimentichi la password la recuperi, e ricevi 20 💎'), inp, b,
        st?.email && !st.verificata ? h('div', { class: 'muted small', style: 'margin-top:6px' }, `⏳ ${st.email} non è ancora confermata: rimandami la mail o scrivine un'altra`) : '');
    };
    modulo(st?.email || '');
  })();
  return box;
}
/* ============ 👆 IMPRONTA / FACE ID (passkey) ============ */
// la passkey si salva nel portachiavi del telefono (Google o iCloud): si entra con un tocco, senza nome e password.
// Attenzione: è legata all'indirizzo del sito (konipowa.github.io). Se un giorno si cambia dominio, vanno rifatte.
// 🔒 SPENTA finché Kamy non accende le passkey nel pannello di Supabase: poi metti true e pubblica
const IMPRONTA_ACCESA = false;
const improntaPossibile = () => IMPRONTA_ACCESA && !!(window.PublicKeyCredential && navigator.credentials?.get && navigator.credentials?.create);
const codiceErr = (e) => e?.code || e?.error_code || '';
const annullata = (e) => /NotAllowed|AbortError|abort|cancel|annull/i.test(`${e?.name || ''} ${e?.message || ''} ${e?.code || ''}`);
async function entraConImpronta(btn, err) {
  if (err) err.textContent = '';
  const testo = btn.textContent; btn.disabled = true; btn.textContent = 'Un attimo…';
  try {
    const { data, error } = await sb.auth.signInWithPasskey();
    if (error) throw error;
    S.user = data.user; localStorage.setItem('impronta', '1');
    await afterLogin();
    if (S.me?.username) localStorage.setItem('ultimoNome', S.me.username);
  } catch (e) {
    btn.disabled = false; btn.textContent = testo;
    if (annullata(e)) return;
    const c = codiceErr(e);
    const msg = c === 'passkey_disabled' ? 'L\'accesso con impronta arriva a breve: per ora entra con nome e password 🙏'
      : c === 'webauthn_credential_not_found' ? 'Questa impronta non è collegata a nessun profilo. Entra con nome e password e attivala dal Profilo.'
      : 'Non è andata: entra con nome e password, poi riprova dal Profilo.';
    if (err) err.textContent = msg; else toast(msg, 5000);
  }
}
async function attivaImpronta() {
  const { error } = await sb.auth.registerPasskey();
  if (error) {
    if (annullata(error)) return false;
    const c = codiceErr(error);
    toast(c === 'webauthn_credential_exists' ? 'L\'impronta di questo telefono è già attiva 👍' : c === 'passkey_disabled' ? 'L\'impronta arriva a breve 🙏' : 'Non è andata, riprova tra poco', 4000);
    return c === 'webauthn_credential_exists';
  }
  localStorage.setItem('impronta', '1');
  toast('👆 Fatto! La prossima volta entri con un tocco', 4000);
  return true;
}
function improntaCard() {
  const box = h('div', { class: 'card' });
  if (!improntaPossibile()) return '';
  const disegna = async () => {
    const { data, error } = await sb.auth.passkey.list();
    if (error) { box.remove(); return; } // non ancora accesa sul server (o vecchio telefono): non la mostriamo
    const head = (sub) => h('div', { class: 'row', style: 'gap:10px;align-items:flex-start' }, h('span', { style: 'font-size:1.8rem' }, '👆'),
      h('div', { style: 'flex:1' }, h('h2', { style: 'margin:0' }, 'Entra con impronta o Face ID'), h('div', { class: 'muted small' }, sub)));
    const attiva = (lbl, cls = 'btn block') => h('button', { class: cls, style: 'margin-top:10px', onclick: async (ev) => { ev.currentTarget.disabled = true; await attivaImpronta(); disegna(); } }, lbl);
    if (!data?.length) return box.replaceChildren(head('Così non devi più scrivere nome e password: entri con un tocco.'), attiva('Attiva su questo telefono'));
    box.replaceChildren(head('Attiva ✓ Entri con un tocco anche dopo che esci.'),
      h('div', { style: 'margin-top:8px' }, data.map((pk) => h('div', { class: 'impronta-riga' }, h('span', {}, '🔑'),
        h('div', { style: 'flex:1;min-width:0' }, h('b', {}, pk.friendly_name || 'Passkey'), h('div', { class: 'muted small' }, 'dal ' + new Date(pk.created_at).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' }))),
        h('button', { class: 'linkbtn small', onclick: async () => {
          if (!(await askConfirm('Togliere questa impronta?', 'Su quel telefono dovrai entrare di nuovo con nome e password.', 'Sì, togli'))) return;
          const { error: e2 } = await sb.auth.passkey.delete({ passkeyId: pk.id }); if (e2) return toast('Non è andata, riprova'); disegna();
        } }, 'Togli')))),
      attiva('➕ Aggiungi un altro telefono', 'btn ghost block'));
  };
  box.append(h('div', { class: 'muted small' }, '👆 …')); disegna();
  return box;
}
// proposta una volta sola: dopo il giro guidato (nuovi) o al primo ingresso dopo l'aggiornamento (chi c'è già)
async function forseOffriImpronta() {
  if (!improntaPossibile() || localStorage.getItem('improntaChiesta') || localStorage.getItem('impronta')) return;
  const { data, error } = await sb.auth.passkey.list();
  if (error) return; // non ancora accesa
  if (data?.length) { localStorage.setItem('improntaChiesta', '1'); return; }
  localStorage.setItem('improntaChiesta', '1');
  postaAgg('impronta', '👆', 'Entra con un tocco', 'Attiva l\'impronta o Face ID', { f: 'impronta' });
}
function foglioImpronta() {
    openSheet(h('div', { class: 'center' }, h('div', { style: 'font-size:3rem' }, '👆'),
      h('h2', { style: 'margin:6px 0' }, 'Entra con un tocco'),
      h('p', { class: 'muted' }, 'La prossima volta entri con l\'impronta o con Face ID, senza scrivere nome e password.'),
      h('button', { class: 'btn block', onclick: async () => { if (await attivaImpronta()) closeSheet(); } }, 'Attiva'),
      h('button', { class: 'btn plain block', style: 'margin-top:8px', onclick: closeSheet }, 'Più tardi (dal Profilo)')));
}

/* ============ 🧭 GIRO GUIDATO per chi è nuovo ============ */
function avviaTour(dopo) {
  localStorage.removeItem('tourDaFare');
  S.tab = 'muro'; render(); window.scrollTo(0, 0);
  tour([
    { dove: '[data-tab=muro]', testo: 'Ciao! Ti mostro dove sono le cose. 🌀 Questo è il Muro: le novità della tua cerchia.' },
    { dove: '[data-tab=chat]', testo: '💬 La Chat: qui scrivi agli amici della tua cerchia.' },
    { dove: '[data-tab=giochi]', testo: '🧩 In Extra ci sono tutti i giochi e le utilità.', premi: true },
    { dove: '#tf-gem', testo: '💎 Le tue gemme: le vinci giocando. Toccale per aprire il negozio.' },
    { dove: '.tf-bubble', testo: '👥 Qui cambi cerchia, o ne crei una nuova per il tuo gruppo.' },
    { dove: '[data-tab=profilo]', testo: improntaPossibile() ? '👤 Nel Profilo inviti gli amici (+50 💎 per ognuno) e attivi l\'impronta.' : '👤 Nel Profilo inviti gli amici: +50 💎 per ognuno che entra!' },
  ], { fine: () => setTimeout(dopo || forseOffriImpronta, 1200) });
}
function dopoIngresso() {
  if (localStorage.getItem('tourDaFare')) whenNoSheet(() => { if (!tourAperto()) avviaTour(); });
  else forseOffriImpronta();
}
async function renderAuth(mode) {
  if (GIOCO) return;
  setTimeout(() => window.Carica?.pronto(), 0);
  const invite = localStorage.getItem('invito');
  mode = mode || (invite ? 'new' : 'login');
  let circleName = null;
  if (invite) {
    const { data } = await sb.rpc('circle_name_by_code', { p_code: invite });
    circleName = data;
    if (!circleName) return renderDeletedCircle();
  }
  let avatar = AVATARS[Math.floor(Math.random() * 8)];
  const color = COLORS[Math.floor(Math.random() * COLORS.length)];
  const err = h('div', { class: 'error' });
  const pollBox = invite && localStorage.getItem('argomento') ? await topicPreviewCard(localStorage.getItem('argomento'), invite, mode)
    : invite && localStorage.getItem('sondaggio') ? await pollPreviewCard(localStorage.getItem('sondaggio'), invite, mode) : null;
  const name = h('input', { class: 'input', id: 'nome', autocomplete: 'username', autocapitalize: 'none', maxlength: 24, placeholder: 'es. Giulia' });
  const pass = h('input', { class: 'input', id: 'pass', type: 'password', autocomplete: mode === 'new' ? 'new-password' : 'current-password', placeholder: 'almeno 6 caratteri' });
  const show = h('button', { class: 'linkbtn small', type: 'button', onclick: () => { pass.type = pass.type === 'password' ? 'text' : 'password'; show.textContent = pass.type === 'password' ? 'Mostra password' : 'Nascondi password'; } }, 'Mostra password');
  const go = h('button', { class: 'btn block', type: 'submit' }, mode === 'new' ? 'Entra in Chiacchiere' : 'Accedi');
  const dimenticata = mode === 'login' ? h('button', { class: 'linkbtn small', type: 'button', style: 'display:block;margin:10px auto 0', onclick: async () => {
    const n = await askText('🔐 Password dimenticata?', 'Scrivi il tuo nome: se hai confermato una mail ti mandiamo il link per sceglierne una nuova.', name.value.trim(), 'Mandami il link');
    if (!n) return; const r = await recupero({ azione: 'dimenticata', nome: n });
    if (r.errore === 'non_attivo') return toast('Il recupero via mail arriva a breve! Per ora chiedi aiuto a chi ti ha invitato 🙏', 5000);
    toast(r.errore ? '⚠️ ' + r.errore : '📬 Se il tuo account ha una mail confermata, ti è appena arrivato il link (guarda anche nello spam)', 6000);
  } }, 'Password dimenticata?') : null;

  const avatarRow = mode === 'new' ? h('div', { class: 'field' }, h('label', {}, 'Scegli la tua faccina'),
    h('div', { class: 'emoji-grid' }, AVATARS.slice(0, 12).map((a) => {
      const b = h('button', { type: 'button', class: a === avatar ? 'on' : '', onclick: () => {
        avatar = a; b.parentNode.querySelectorAll('button').forEach((x) => x.classList.remove('on')); b.classList.add('on');
      } }, a);
      return b;
    }))) : null;

  const form = h('form', { class: 'card', onsubmit: async (ev) => {
    ev.preventDefault(); err.textContent = '';
    const n = name.value.trim(), p = pass.value;
    if (slug(n).length < 2) return (err.textContent = 'Scrivi un nome di almeno 2 lettere.');
    if (p.length < 6) return (err.textContent = 'La password deve avere almeno 6 caratteri.');
    go.disabled = true; go.textContent = 'Un attimo…';
    try {
      if (mode === 'new') {
        const { data, error } = await sb.auth.signUp({ email: emailFor(n), password: p, options: { data: { username: n, avatar, color } } });
        if (error) throw error;
        if (!data.session) {
          const r = await sb.auth.signInWithPassword({ email: emailFor(n), password: p });
          if (r.error) throw r.error;
          S.user = r.data.user;
        } else S.user = data.user;
        localStorage.setItem('ultimoNome', n);
        localStorage.setItem('mostraInstall', '1');
        localStorage.setItem('tourDaFare', '1'); localStorage.setItem('giroProfilo', '1');
      } else {
        const { data, error } = await sb.auth.signInWithPassword({ email: emailFor(n), password: p });
        if (error) throw error;
        S.user = data.user;
        localStorage.setItem('ultimoNome', n);
      }
      await afterLogin();
    } catch (e) {
      err.textContent = errMsg(e);
      go.disabled = false; go.textContent = mode === 'new' ? 'Entra in Chiacchiere' : 'Accedi';
    }
  } },
    h('div', { class: 'field' }, h('label', { for: 'nome' }, 'Il tuo nome'), name),
    h('div', { class: 'field' }, h('label', { for: 'pass' }, mode === 'new' ? 'Inventa una password' : 'Password'), pass, show),
    avatarRow, err, go, dimenticata,
  );
  if (mode === 'login') name.value = localStorage.getItem('ultimoNome') || '';
  const conImpronta = mode === 'login' && improntaPossibile() ? h('div', {},
    h('button', { class: 'btn impronta block', type: 'button', onclick: (ev) => entraConImpronta(ev.currentTarget, err) }, '👆 Entra con impronta o Face ID'),
    h('div', { class: 'oppure' }, 'oppure con nome e password')) : null;

  $app.replaceChildren(h('div', { class: 'page no-nav' },
    h('div', { class: 'center', style: 'margin:24px 0 18px' },
      h('div', { class: 'logo-big' }, '💬'),
      h('h1', {}, 'Chiacchiere'),
      circleName
        ? h('p', {}, 'Ti hanno invitato nella cerchia ', h('b', {}, `«${circleName}»`), ' 🎉')
        : h('p', { class: 'muted' }, 'Il social per i tuoi amici, con i giochi dentro.')),
    pollBox,
    isStandalone() ? null : h('button', { class: 'btn ghost block', style: 'margin-bottom:14px', onclick: () => showInstall(true) }, '📲 Installa l\'app sul telefono'),
    conImpronta,
    form,
    h('p', { class: 'center' }, mode === 'new' ? 'Hai già un account? ' : 'Prima volta qui? ',
      h('button', { class: 'linkbtn', onclick: () => renderAuth(mode === 'new' ? 'login' : 'new') }, mode === 'new' ? 'Accedi' : 'Crea il tuo profilo')),
  ));
  if (!isStandalone() && !localStorage.getItem('primaVisita')) {
    localStorage.setItem('primaVisita', '1');
    setTimeout(() => showInstall(true), 900);
  } else setTimeout(() => (mode === 'login' && name.value ? pass : name).focus(), 50);
}

// ⏱️ tempo online (20 dic 2026): un battito al minuto finché l'app è aperta e in primo piano
let tempoT = null, tempoDa = 0;
function avviaTempo() {
  if (tempoT) return;
  const manda = () => { if (!tempoDa) return; const sec = Math.round((Date.now() - tempoDa) / 1000); tempoDa = document.visibilityState === 'visible' ? Date.now() : 0; if (sec >= 5) sb.rpc('tempo_ping', { p_sec: Math.min(sec, 75) }).then(() => {}, () => {}); };
  if (document.visibilityState === 'visible') tempoDa = Date.now();
  tempoT = setInterval(manda, 60000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') tempoDa = Date.now(); else manda(); });
}
async function afterLogin() {
  const { data: me, error } = await sb.from('profiles').select('*').eq('id', S.user.id).single();
  if (error) throw error;
  S.me = me;
  avviaTempo(); setTimeout(sincronizzaOffline, 4000); if (!S.scaricato) { S.scaricato = true; prefetchOffline(); }
  const invite = localStorage.getItem('invito');
  if (invite) {
    const { data: cid, error: je } = await sb.rpc('join_circle', { p_code: invite, p_from: localStorage.getItem('invitoDa') || null, p_via: localStorage.getItem('invitoVia') || null });
    localStorage.removeItem('invito'); localStorage.removeItem('invitoDa'); localStorage.removeItem('invitoVia');
    if (je) S.cerchiaSparita = true; else { localStorage.setItem('cerchia', cid); toast('Sei entrato nella cerchia! 🎉'); }
  }
  await loadCircles();
  const crea = localStorage.getItem('creaCerchia'); localStorage.removeItem('creaCerchia');
  if (!S.circles.length) { renderNoCircle(); if (S.cerchiaSparita) toast('Quella cerchia è stata eliminata: creane una tu! ✨', 4000); S.cerchiaSparita = false; return; }
  await openCircle(localStorage.getItem('cerchia'));
  if (haNovita()) S.tab = 'muro'; // c'è un gioco nuovo da scoprire: si parte dal Muro
  // un gioco che esce a un'ora precisa: appena arriva l'ora, porta al Muro a scoprirlo
  allGames((id, name, ico, bg, desc, cat, mode, open, x = {}) => x).filter((x) => x.dalle && Date.parse(x.dalle) > Date.now() && Date.parse(x.dalle) - Date.now() < 864e5).forEach((x) => setTimeout(() => avvisoNovita(), Date.parse(x.dalle) - Date.now() + 1500));
  if (S.tab === 'chat') markRead();
  if (S.cerchiaSparita) { S.cerchiaSparita = false; askCreateCircle('Quella cerchia è stata eliminata'); return; }
  if (crea) { whenNoSheet(() => openSheet(h('div', {}, h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, '✨ Crea la tua cerchia'), h('button', { class: 'btn plain', onclick: closeSheet }, '✕')), circleForms()))); return; }
  if (localStorage.getItem('argomento')) {
    localStorage.removeItem('argomento');
    const pend = JSON.parse(localStorage.getItem('votoPendente') || 'null');
    localStorage.removeItem('votoPendente'); localStorage.removeItem('sondaggio');
    if (pend) { const { error } = await sb.from('poll_votes').upsert({ poll_id: pend.poll, user_id: S.me.id, option: pend.option }); if (!error) toast('Voto registrato! 🗳️', 3000); }
    S.tab = 'oggi'; render();
    return maybeShowInstall();
  }
  const pollId = localStorage.getItem('sondaggio');
  if (pollId) {
    localStorage.removeItem('sondaggio');
    const pend = JSON.parse(localStorage.getItem('votoPendente') || 'null');
    localStorage.removeItem('votoPendente');
    if (pend && pend.poll === pollId) {
      const { error } = await sb.from('poll_votes').upsert({ poll_id: pollId, user_id: S.me.id, option: pend.option });
      toast(error ? errMsg(error) : 'Voto registrato! 🗳️', 3000);
    }
    S.tab = 'giochi'; S.extraView = 'utilita'; render();
    return maybeShowInstall();
  }
  syncPush();
  setTimeout(dopoIngresso, 6000);
  setTimeout(checkGifts, 900);
  setTimeout(forseMomento, 3000);
  setTimeout(forseLotteria, 5000);
  loadCrowns(); loadGemme(); caricaNotizie(); setInterval(() => { if (!document.hidden) caricaNotizie(); }, 20 * 60e3); setTimeout(() => { if (!S.notizie && notizieOn()) caricaNotizie(); }, Math.max(0, NOTIZIE_DALLE - Date.now() + 2000)); setTimeout(() => checkTrofei(), 2500); setTimeout(compleanniOggi, 7000); setTimeout(ggPodioIeri, 4500);
  const apri = localStorage.getItem('apri');
  if (apri === 'regalo' || apri === 'posta') { localStorage.removeItem('apri'); setTimeout(() => checkGifts().then(openPosta), 1500); }
  if (apri && (APRI[apri] || apri.startsWith('gioco:') || apri.startsWith('castei:'))) { localStorage.removeItem('apri'); S.tab = 'giochi'; render(); setTimeout(() => runAction({ apri, reloaded: true }), 300); return; }
  if (apri === 'poker') { localStorage.removeItem('apri'); render(); openPoker(); return; }
  if (apri === 'tombola') { localStorage.removeItem('apri'); render(); openTombola(); return; }
  if (apri === 'castei') { localStorage.removeItem('apri'); render(); openCastei(); return; }
  if (apri === 'gratta') { localStorage.removeItem('apri'); render(); openGratta(); return; }
  if (apri === 'condividi') { localStorage.removeItem('apri'); render(); openShareInbox(); return; }
  if (apri === 'borgo') { localStorage.removeItem('apri'); S.tab = 'giochi'; render(); openBorgo(); return; }
  if (apri === 'grotta') { localStorage.removeItem('apri'); S.tab = 'giochi'; render(); openGrotta(); return; }
  if (apri === 'astro') { localStorage.removeItem('apri'); S.tab = 'giochi'; render(); openAstro(); return; }
  if (['chat', 'amici', 'oggi'].includes(apri)) {
    localStorage.removeItem('apri'); S.tab = apri; if (apri === 'chat') markRead(); render(); return;
  }
  if ((apri || '').startsWith('sfida:')) {
    localStorage.removeItem('apri'); S.tab = 'giochi'; render(); const k = apri.slice(6); if (k === 'scacchi') openChessLobby(); else if (k === 'biliardo') openPoolLobby(); else openLobby(k); return;
  }
  if ((apri || '').startsWith('scacchi:')) {
    localStorage.removeItem('apri'); S.tab = 'chat'; render(); openChessGame(apri.slice(8)); return;
  }
  if ((apri || '').startsWith('biliardo:')) {
    localStorage.removeItem('apri'); S.tab = 'chat'; render(); openPoolGame({ mode: 'online', id: apri.slice(9) }); return;
  }
  if ((apri || '').startsWith('evento:')) {
    localStorage.removeItem('apri'); S.tab = 'giochi'; render(); openCalendario(apri.slice(7)); return;
  }
  if ((apri || '').startsWith('paese:')) {
    localStorage.removeItem('apri'); S.tab = 'chat'; render(); openPaese(apri.slice(6)); return;
  }
  if ((apri || '').startsWith('tavolo:')) {
    localStorage.removeItem('apri'); S.tab = 'chat'; render(); openBoard(apri.slice(7)); return;
  }
  if ((apri || '').startsWith('torneo:')) {
    localStorage.removeItem('apri'); S.tab = 'chat'; render(); openTorneo(apri.slice(7)); return;
  }
  if (localStorage.getItem('apri') === 'santa') {
    localStorage.removeItem('apri'); S.tab = 'giochi'; S.extraView = 'utilita'; render(); openSanta();
  } else maybeShowInstall();
}

/* ---- cerchie e messaggi non letti ---- */
function othersUnread() { return Object.entries(S.unreadBy || {}).filter(([id]) => id !== S.circleId).reduce((t, [, n]) => t + n, 0); }
// 💬 barra fissa in alto: nome della cerchia piccolo a sinistra, fumetto a destra che apre la tendina delle cerchie
function pickerEl() {
  const c = circle(), n = othersUnread();
  return h('div', { class: 'topfix' },
    h('button', { class: 'tf-name', onclick: toggleCircleMenu }, c.name),
    newsBtn(),
    radioBtn(),
    postaBtn(),
    h('button', { class: 'tf-gem', id: 'tf-gem', 'aria-label': 'Gemmine e negozio', onclick: () => openNegozio() }, '💎', h('span', {}, S.gemme ? S.gemme.saldo : '…')),
    h('button', { class: 'tf-bubble', 'aria-label': 'Cambia cerchia', onclick: toggleCircleMenu }, h('img', { src: 'icons/badge-96.png', alt: '' }),
      n ? h('span', { class: 'cdot' }, n > 99 ? '99+' : n) : null));
}
function toggleCircleMenu() {
  const old = document.querySelector('.cmenu'); if (old) { old.remove(); return; }
  const close = () => { menu.remove(); document.removeEventListener('pointerdown', out, true); };
  const out = (e) => { if (!menu.contains(e.target) && !e.target.closest('.topfix')) close(); };
  const menu = h('div', { class: 'cmenu' },
    h('div', { class: 'cmenu-h' }, '👥 Le tue cerchie'),
    S.circles.map((x) => {
      const n = x.id === S.circleId ? 0 : S.unreadBy?.[x.id] || 0;
      return h('button', { class: 'cmenu-row' + (x.id === S.circleId ? ' cur' : ''), onclick: () => { close(); if (x.id !== S.circleId) { S.tab = n ? 'chat' : S.tab; openCircle(x.id); } } },
        h('span', { class: 'cmenu-av' }, x.name.slice(0, 1).toUpperCase()), h('b', {}, x.name),
        x.id === S.circleId ? h('i', {}, '✓') : n ? h('span', { class: 'cdot big' }, n > 99 ? '99+' : n) : null);
    }),
    h('button', { class: 'cmenu-row more', onclick: () => { close(); openCirclePicker(); } }, h('span', { class: 'cmenu-av' }, '＋'), h('b', {}, 'Crea o entra in una cerchia')));
  document.body.append(menu);
  setTimeout(() => document.addEventListener('pointerdown', out, true));
}
function updatePicker() { const el = document.querySelector('.topfix'); if (el) el.replaceWith(pickerEl()); }
function openCirclePicker() {
  openSheet(h('div', {}, h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, '👥 Le tue cerchie'), h('button', { class: 'btn plain', onclick: closeSheet }, '✕')),
    h('div', { class: 'stack', style: 'margin-top:12px' }, S.circles.map((x) => {
      const n = x.id === S.circleId ? 0 : S.unreadBy?.[x.id] || 0;
      return h('button', { class: 'cg-row' + (x.id === S.circleId ? ' cur' : ''), onclick: () => { closeSheet(); if (x.id !== S.circleId) { S.tab = n ? 'chat' : S.tab; openCircle(x.id); } } },
        h('b', { style: 'flex:1;text-align:left' }, x.name), x.id === S.circleId ? h('span', { class: 'muted small' }, 'sei qui ✓') : null,
        n ? h('span', { class: 'cdot big' }, n > 99 ? '99+' : n) : null, '›');
    })),
    h('button', { class: 'btn ghost block', style: 'margin-top:12px', onclick: () => openSheet(h('div', {}, h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, 'Altre cerchie'), h('button', { class: 'btn plain', onclick: closeSheet }, '✕')), circleForms())) }, '➕ Crea o entra in un\'altra cerchia')));
}
async function loadUnread() {
  const { data } = await sb.rpc('unread_counts');
  S.unreadBy = Object.fromEntries((data || []).map((r) => [r.circle_id, r.n]));
  if (S.tab === 'chat' && document.visibilityState === 'visible') markRead();
  else S.unread = S.unreadBy[S.circleId] || 0;
  updateBadge(); updatePicker();
}
function markRead() {
  S.unread = 0; if (S.unreadBy) S.unreadBy[S.circleId] = 0;
  if (S.circleId) sb.rpc('mark_read', { p_circle: S.circleId }).then(() => {});
}
function markReadSoon() { clearTimeout(S.readTimer); S.readTimer = setTimeout(markRead, 1500); }
// 💾 le chat salvate sul telefono: si aprono subito, poi arrivano solo le novità (idea di Kamy)
const CHAT_N = 100;
const chatKey = (cid) => `chat:${S.me?.id}:${cid}`;
const chatCache = {
  leggi(cid) { try { return JSON.parse(localStorage.getItem(chatKey(cid)) || 'null'); } catch { return null; } },
  scrivi(cid, righe) {
    const v = JSON.stringify(righe.slice(-CHAT_N));
    try { localStorage.setItem(chatKey(cid), v); } catch { // telefono pieno: tengo solo questa
      try { Object.keys(localStorage).filter((k) => k.startsWith('chat:') && k !== chatKey(cid)).forEach((k) => localStorage.removeItem(k)); localStorage.setItem(chatKey(cid), v); } catch {}
    }
  },
  aggiungi(m) { const r = this.leggi(m.circle_id); if (!r || r.some((x) => x.id === m.id)) return; r.push(m); this.scrivi(m.circle_id, r); },
  togli(id) { Object.keys(localStorage).filter((k) => k.startsWith('chat:')).forEach((k) => { try { const r = JSON.parse(localStorage.getItem(k)), f = r.filter((x) => x.id !== id); if (f.length !== r.length) localStorage.setItem(k, JSON.stringify(f)); } catch {} }); },
  svuota() { Object.keys(localStorage).filter((k) => k.startsWith('chat:')).forEach((k) => localStorage.removeItem(k)); },
  // all'avvio scarico in sottofondo le chat di tutte le mie cerchie
  async precarica() {
    for (const c of S.circles || []) {
      const { data } = await sb.from('messages').select('*').eq('circle_id', c.id).order('created_at', { ascending: false }).limit(CHAT_N);
      if (data && !(S.tab === 'chat' && c.id === S.circleId)) this.scrivi(c.id, data.reverse());
    }
  },
};
function watchAllCircles() {
  if (S.allChannel) sb.removeChannel(S.allChannel);
  S.allChannel = sb.channel('tutte-' + S.me.id)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (p) => {
      const m = p.new; chatCache.aggiungi(m);
      if (m.circle_id === S.circleId || m.user_id === S.me.id) return;
      S.unreadBy[m.circle_id] = (S.unreadBy[m.circle_id] || 0) + 1; updatePicker();
    })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'circles' }, (p) => {
      const gone = S.circles.find((c) => c.id === p.old?.id);
      if (!gone) return;
      toast(`😕 La cerchia «${gone.name}» è stata eliminata da chi l'aveva creata`, 4500);
      if (gone.id === S.circleId) afterCircleGone(); else loadCircles().then(updatePicker);
    }).subscribe();
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && S.me && S.circleId) loadUnread(); });

async function loadCircles() {
  const { data, error } = await sb.from('circle_members').select('circle_id, circles(id,name,invite_code,owner,momento)').eq('user_id', S.user.id);
  if (error) throw error;
  S.circles = data.map((r) => r.circles).filter(Boolean);
}

async function openCircle(id) {
  if (!S.circles.find((c) => c.id === id)) id = S.circles[0].id;
  S.circleId = id; localStorage.setItem('cerchia', id);
  const { data } = await sb.from('circle_members').select('user_id, profiles(id,username,avatar,color,title,look,compleanno)').eq('circle_id', id);
  S.members = new Map((data || []).filter((r) => r.profiles).map((r) => [r.user_id, r.profiles]));
  S.members.set(S.me.id, S.me);
  subscribe();
  render();
  loadUnread();
  if (!S.allChannel) { watchAllCircles(); setTimeout(() => chatCache.precarica(), 2500); }
  setTimeout(() => { if (S.me) forseChiediParere({ sb, S, h }); }, 45000); // ogni tanto la mascotte chiede un parere
}
const circle = () => S.circles.find((c) => c.id === S.circleId);
// 😏 invito nei giochi per chi non è ancora su Chiacchiere: link alla cerchia che poi apre direttamente quel gioco
async function inviteOutside(kind, gameName) {
  const link = inviteLink(circle().invite_code) + `&apri=sfida:${kind}`;
  segnaMissione('invita');
  const text = `${S.me.username} ti sfida a ${gameName} su Chiacchiere! Entra con questo link nella cerchia «${circle()?.name || 'amici'}» e giochiamo 😏`;
  if (navigator.share) { try { await navigator.share({ title: `Sfida a ${gameName}`, text, url: link }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(`${text}\n${link}`); toast('📋 Link copiato: incollalo su WhatsApp!'); } catch { openSheet(h('div', {}, h('h2', {}, '📨 Il tuo link'), h('p', { class: 'small', style: 'word-break:break-all' }, link), h('button', { class: 'btn block', onclick: closeSheet }, 'Fatto'))); }
}


function cleanup() {
  if (S.channel) sb.removeChannel(S.channel);
  if (S.allChannel) sb.removeChannel(S.allChannel);
  Object.assign(S, { user: null, me: null, circles: [], circleId: null, channel: null, allChannel: null, unread: 0, unreadBy: {} });
}

/* ============ NESSUNA CERCHIA ============ */
function renderNoCircle() {
  $app.replaceChildren(h('div', { class: 'page no-nav' },
    h('div', { class: 'center', style: 'margin:20px 0' }, avatarEl(S.me, 'big'), h('h1', { style: 'margin-top:12px' }, `Ciao ${S.me.username}!`),
      h('p', { class: 'muted' }, 'Una cerchia è il tuo gruppo di amici. Creane una o entra con un codice.')),
    circleForms(),
    h('p', { class: 'center' }, h('button', { class: 'linkbtn', onclick: () => sb.auth.signOut() }, 'Esci')),
  ));
}
function circleForms() {
  const nm = h('input', { class: 'input', placeholder: 'es. Gli amici del bar', maxlength: 40 });
  const cd = h('input', { class: 'input', placeholder: 'es. A1B2C3', maxlength: 6, autocapitalize: 'characters', style: 'text-transform:uppercase;letter-spacing:.15em' });
  return h('div', {},
    h('form', { class: 'card', onsubmit: async (e) => {
      e.preventDefault(); if (!nm.value.trim()) return;
      const { data, error } = await sb.rpc('create_circle', { p_name: nm.value.trim() });
      if (error) return toast(errMsg(error));
      await loadCircles(); closeSheet(); await openCircle(data); S.tab = 'profilo'; render();
      toast('Cerchia creata! Ora invita i tuoi amici 👇');
    } }, h('h2', {}, '✨ Crea una cerchia'), h('div', { class: 'field' }, nm), h('button', { class: 'btn block' }, 'Crea')),
    h('form', { class: 'card', onsubmit: async (e) => {
      e.preventDefault(); if (cd.value.trim().length < 4) return;
      const { data, error } = await sb.rpc('join_circle', { p_code: cd.value.trim() });
      if (error) return toast(errMsg(error));
      await loadCircles(); closeSheet(); await openCircle(data); toast('Sei dentro! 🎉');
    } }, h('h2', {}, '🔑 Ho un codice'), h('div', { class: 'field' }, cd), h('button', { class: 'btn ghost block' }, 'Entra')),
  );
}

/* ============ GUSCIO ============ */
const TABS = [['muro', '🌀', 'Muro'], ['oggi', '☀️', 'Oggi'], ['chat', '💬', 'Chat'], ['giochi', '🧩', 'Extra'], ['amici', '👥', 'Amici'], ['profilo', '👤', 'Profilo']];
const badgeCount = (id) => (id === 'chat' ? S.unread : id === 'amici' ? S.pending : 0);
function render() {
  if (GIOCO) return;
  if (!S.caricaOk) { S.caricaOk = true; setTimeout(() => { const l = offMiei(), tut = daMostrareTel(); if (l.length || tut) window.Carica?.offline?.(ordinaOff(l), scegliOffline, tut ? 'un-telefono' : null); window.Carica?.pronto(); }, 0); }
  sfondoChat();
  const c = circle();
  const picker = pickerEl();
  const content = h('div', { id: 'content' });
  const banner = !isStandalone() && !sessionStorage.getItem('noBanner')
    ? h('div', { class: 'install-bar' }, h('span', { style: 'flex:1' }, '📲 Usala come un\'app vera'),
        h('button', { class: 'btn small white', onclick: () => showInstall(true) }, 'Installa'),
        h('button', { class: 'btn plain small', 'aria-label': 'Chiudi', onclick: (e) => { sessionStorage.setItem('noBanner', '1'); e.target.closest('.install-bar').remove(); } }, '✕'))
    : null;
  S.muroStop?.(); S.muroStop = null; applyTema();
  try { localStorage.setItem('dove', JSON.stringify({ tab: S.tab, extraView: S.extraView, gameCat: S.gameCat, gameMode: S.gameMode, t: Date.now() })); } catch {}
  const page = h('div', { class: 'page' + (S.tab === 'chat' ? ' chat-page' : S.tab === 'muro' ? ' muro-page' : '') }, S.tab === 'muro' ? null : banner,
    content);
  document.querySelector('.topfix')?.remove(); document.querySelector('.cmenu')?.remove();
  const nav = h('nav', { class: 'nav' }, h('div', { class: 'nav-inner' }, TABS.map(([id, ico, lbl]) =>
    h('button', { class: S.tab === id ? 'on' : '', 'data-tab': id, onclick: () => { S.tab = id; if (id === 'chat') markRead(); if (id === 'giochi') { S.extraView = 'giochi'; S.gameCat = 'home'; S.gameQ = ''; } render(); window.scrollTo(0, 0); } },
      h('span', { class: 'ico' }, temaIco(id, ico)), lbl,
      badgeCount(id) ? h('span', { class: 'badge' }, badgeCount(id) > 9 ? '9+' : badgeCount(id)) : null))));
  $app.replaceChildren(picker, page, nav);
  ({ oggi: tabOggi, muro: (r) => openMuro(r).then((stop) => (S.muroStop = stop)).catch((e) => { console.warn(e); r.replaceChildren(h('p', { class: 'error center' }, 'Il Muro non si è caricato: riprova')); }), chat: tabChat, giochi: tabGiochi, amici: tabAmici, profilo: tabProfilo })[S.tab](content);
}

/* ============ TEMPO REALE ============ */
function subscribe() {
  if (S.channel) sb.removeChannel(S.channel);
  const cid = S.circleId;
  S.channel = sb.channel('cerchia-' + cid)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `circle_id=eq.${cid}` }, (p) => {
      if (S.tab === 'chat' && document.visibilityState === 'visible') { appendMsg(p.new, true); if (p.new.user_id !== S.me.id) markReadSoon(); }
      else { if (S.tab === 'chat') appendMsg(p.new, true); if (p.new.user_id !== S.me.id) { S.unread++; S.unreadBy[cid] = S.unread; updateBadge(); } }
    })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages' }, (p) => {
      document.querySelector(`#chat [data-id="${p.old?.id}"]`)?.remove(); if (p.old?.id) chatCache.togli(p.old.id);
    })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'posts', filter: `circle_id=eq.${cid}` }, refreshFeedSoon)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'reactions' }, refreshFeedSoon)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'comments' }, refreshFeedSoon)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'polls', filter: `circle_id=eq.${cid}` }, refreshPollsSoon)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'poll_votes' }, refreshPollsSoon)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'chess_games', filter: `circle_id=eq.${cid}` }, (p) => refreshChess(p.new.id))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'chess_cheers' }, (p) => refreshChess(p.new?.game_id || p.old?.game_id))
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'pool_games', filter: `circle_id=eq.${cid}` }, (p) => refreshPool(p.new.id))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'events', filter: `circle_id=eq.${cid}` }, (p) => refreshCalendario(p.new?.id || p.old?.id))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'event_rsvp' }, (p) => refreshCalendario(p.new?.event_id || p.old?.event_id))
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'lupus_games', filter: `circle_id=eq.${cid}` }, (p) => refreshPaese(p.new.id))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'lupus_actions' }, (p) => refreshPaese(p.new?.game_id || p.old?.game_id))
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'puzzle_results' }, (p) => { refreshPuzzle(p.new.msg_id); refreshSudoku(p.new.msg_id); refreshPonti(p.new.msg_id); })
    .on('postgres_changes', { event: '*', schema: 'public', table: 'pool_cheers' }, (p) => refreshPool(p.new?.game_id || p.old?.game_id))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'foos_tournaments', filter: `circle_id=eq.${cid}` }, (p) => refreshTorneo(p.new?.id || p.old?.id))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'foos_players' }, (p) => refreshTorneo(p.new?.tournament_id || p.old?.tournament_id))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'foos_teams' }, (p) => refreshTorneo(p.new?.tournament_id || p.old?.tournament_id))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'foos_matches' }, (p) => refreshTorneo(p.new?.tournament_id || p.old?.tournament_id))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'friendships' }, onSocialChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'circle_invites', filter: `invitee=eq.${S.me.id}` }, onSocialChange)
    .subscribe();
  loadPending();
}
function refreshPollsSoon() {
  clearTimeout(S.pollTimer);
  S.pollTimer = setTimeout(afterPollChange, 400);
}
function afterPollChange() {
  loadPolls(document.getElementById('polls'));
  const f = document.getElementById('feed'); if (f) loadFeed(f);
}
function onSocialChange() {
  loadPending();
  if (S.tab === 'amici') { const c = document.getElementById('content'); if (c && !c.contains(document.activeElement)) render(); }
}
function updateBadge() {
  TABS.forEach(([id], i) => {
    const b = document.querySelector(`.nav button:nth-child(${i + 1})`);
    if (!b) return;
    b.querySelector('.badge')?.remove();
    const n = badgeCount(id);
    if (n) b.append(h('span', { class: 'badge' }, n > 9 ? '9+' : n));
  });
}
async function loadPending() {
  const [f, i] = await Promise.all([
    sb.from('friendships').select('requester', { count: 'exact', head: true }).eq('addressee', S.me.id).eq('status', 'pending'),
    sb.from('circle_invites').select('id', { count: 'exact', head: true }).eq('invitee', S.me.id),
  ]);
  S.pending = (f.count || 0) + (i.count || 0);
  updateBadge();
}
function refreshFeedSoon() {
  if (S.tab !== 'oggi') return;
  clearTimeout(S.feedTimer);
  S.feedTimer = setTimeout(() => { const f = document.getElementById('feed'); if (f) loadFeed(f); }, 400);
}

/* ============ OGGI: ARGOMENTO DEL GIORNO ============ */
async function tabOggi(root) {
  const mi = h('div'); root.append(mi); missioniCard(mi);
  root.append(h('div', { id: 'feed' }, h('p', { class: 'muted center' }, 'Carico…')));
  loadFeed(document.getElementById('feed'));
}

async function loadFeed(feed) {
  if (!feed) return;
  // non ridisegnare mentre qualcuno sta scrivendo: riprova tra poco
  const ae = document.activeElement;
  if (ae && feed.contains(ae) && /INPUT|TEXTAREA/.test(ae.tagName) && ae.value) {
    clearTimeout(S.feedTimer); S.feedTimer = setTimeout(() => loadFeed(feed), 2500); return;
  }
  const { data, error } = await sb.from('posts')
    .select('id,user_id,body,image_path,day,created_at,poll_id,reactions(user_id,emoji),comments(count),polls(*,poll_votes(user_id,option))')
    .eq('circle_id', S.circleId).order('day', { ascending: false }).limit(30);
  if (error) { feed.replaceChildren(h('p', { class: 'error center' }, errMsg(error))); return; }
  const today = todayRome();
  const top = data.find((p) => p.day === today);
  const past = data.filter((p) => p.day !== today);
  const open = new Set([...feed.querySelectorAll('.comments[data-open]')].map((x) => x.dataset.post));
  feed.replaceChildren(...[
    top ? topicCard(top) : composerCard(),
    past.length ? h('div', { class: 'day-sep', style: 'text-transform:none' }, '🗓️ Gli argomenti dei giorni scorsi') : null,
    ...past.map((p) => pastCard(p, open.has(p.id)))].filter(Boolean));
}

function composerCard() {
  let photo = null;
  const ta = h('textarea', { class: 'input', placeholder: 'es. Stasera calcetto? Chi c\'è? ⚽', maxlength: 1000 });
  const preview = h('div');
  const file = h('input', { type: 'file', accept: 'image/*', style: 'display:none', onchange: async () => {
    const f = file.files[0]; if (!f) return;
    try { photo = await compressImage(f); } catch { return toast('Non riesco a leggere la foto.'); }
    preview.replaceChildren(h('div', { class: 'composer-photo' }, h('img', { src: URL.createObjectURL(photo), class: 'post-img' }),
      h('button', { class: 'btn small white', type: 'button', onclick: () => { photo = null; preview.replaceChildren(); file.value = ''; } }, '✕ Togli')));
  } });
  const opts = h('div', { class: 'stack', style: 'display:none;margin-top:10px' });
  const addOpt = () => { if (opts.querySelectorAll('input').length < 6) opts.insertBefore(h('input', { class: 'input', maxlength: 60, placeholder: `Risposta ${opts.querySelectorAll('input').length + 1}` }), opts.lastChild); };
  opts.append(h('button', { class: 'linkbtn', type: 'button', onclick: addOpt }, '➕ Aggiungi risposta'));
  const pollBtn = h('button', { class: 'btn ghost', type: 'button', onclick: () => {
    const show = opts.style.display === 'none';
    opts.style.display = show ? '' : 'none';
    pollBtn.textContent = show ? '📊 Togli sondaggio' : '📊 Sondaggio';
    if (show && !opts.querySelector('input')) { addOpt(); addOpt(); opts.querySelector('input').value = 'Ci sono! 🙋'; opts.querySelectorAll('input')[1].value = 'Stavolta no 😴'; }
  } }, '📊 Sondaggio');
  const send = h('button', { class: 'btn', onclick: async () => {
    const body = ta.value.trim();
    if (!body && !photo) return toast('Scrivi l\'argomento di oggi 🙂');
    const options = opts.style.display === 'none' ? [] : [...opts.querySelectorAll('input')].map((x) => x.value.trim()).filter(Boolean);
    if (opts.style.display !== 'none' && options.length < 2) return toast('Il sondaggio ha bisogno di almeno 2 risposte');
    send.disabled = true; send.textContent = 'Pubblico…';
    let pollId = null, image_path = null;
    try {
      if (photo) {
        image_path = `${S.me.id}/${Date.now()}.jpg`;
        const up = await sb.storage.from('foto').upload(image_path, photo, { contentType: 'image/jpeg' });
        if (up.error) throw up.error;
      }
      if (options.length) {
        const { data: pl, error: pe } = await sb.from('polls').insert({ circle_id: S.circleId, user_id: S.me.id, question: (body || 'Sondaggio di oggi').slice(0, 200), options }).select('id').single();
        if (pe) throw pe; pollId = pl.id;
      }
      const { error } = await sb.from('posts').insert({ circle_id: S.circleId, user_id: S.me.id, body: body || null, image_path, poll_id: pollId });
      if (error) {
        if (pollId) await sb.from('polls').delete().eq('id', pollId);
        if (image_path) sb.storage.from('foto').remove([image_path]);
        if (error.code === '23505') { toast('Qualcuno ti ha preceduto! Rispondi al suo argomento 👇', 3500); return loadFeed(document.getElementById('feed')); }
        throw error;
      }
      toast('Argomento lanciato! 🔥');
      sb.from('messages').insert({ circle_id: S.circleId, user_id: S.me.id, body: `🔥 Argomento di oggi: «${(body || 'foto').slice(0, 120)}» — dite la vostra in Oggi!` }).then(() => {});
      ta.value = ''; loadFeed(document.getElementById('feed'));
    } catch (e) { toast(errMsg(e)); send.disabled = false; send.textContent = 'Lancia'; }
  } }, '🔥 Lancia');
  return h('div', { class: 'card topic-new' },
    h('h2', {}, '🔥 L\'argomento di oggi'),
    h('p', { class: 'muted small' }, 'Oggi nessuno ha ancora scritto. Il primo decide di cosa si parla nella cerchia, e tutti gli altri rispondono sotto.'),
    ta, preview, opts,
    h('div', { class: 'row wrap', style: 'margin-top:10px' },
      h('button', { class: 'btn ghost', type: 'button', onclick: () => file.click() }, '📷'), file, pollBtn,
      h('div', { class: 'spacer' }), send));
}

function postBody(p) {
  const imgUrl = p.image_path ? sb.storage.from('foto').getPublicUrl(p.image_path).data.publicUrl : null;
  return [
    p.body ? h('div', { class: 'post-body' }, p.body) : null,
    imgUrl ? h('img', { class: 'post-img', src: imgUrl, loading: 'lazy', alt: '' }) : null,
    p.polls ? h('div', { class: 'topic-poll' }, pollCard(p.polls)) : null,
  ];
}
function reactBar(p, extra) {
  const myReact = p.reactions.find((r) => r.user_id === S.me.id)?.emoji;
  const counts = {}; p.reactions.forEach((r) => (counts[r.emoji] = (counts[r.emoji] || 0) + 1));
  return h('div', { class: 'reacts' },
    REACTIONS.map((e) => h('button', { class: 'react' + (myReact === e ? ' on' : ''), onclick: () => react(p.id, e, myReact) },
      e, counts[e] ? h('span', { class: 'n' }, counts[e]) : null)), extra);
}
function deleteBtn(p) {
  return p.user_id === S.me.id ? h('button', { class: 'btn plain small', 'aria-label': 'Elimina', onclick: async () => {
    if (!(await askConfirm('🗑️ Sei sicuro di volerlo cancellare?', 'Spariranno anche il sondaggio e tutte le risposte del dibattito.', 'Sì, cancella'))) return;
    const { error } = await sb.from('posts').delete().eq('id', p.id);
    if (error) return toast(errMsg(error));
    if (p.poll_id) sb.from('polls').delete().eq('id', p.poll_id).then(() => {});
    if (p.image_path) sb.storage.from('foto').remove([p.image_path]);
    toast('Argomento eliminato'); loadFeed(document.getElementById('feed'));
  } }, '🗑️') : null;
}

function topicCard(p) {
  const who = person(p.user_id);
  const n = p.comments?.[0]?.count || 0;
  const replies = h('div', { class: 'comments', 'data-post': p.id, 'data-open': '1' });
  loadComments(p.id, replies, 'Dì la tua…');
  return h('div', { class: 'card topic' },
    h('div', { class: 'topic-head' }, h('span', {}, '🔥 Argomento di oggi'), h('div', { class: 'spacer' }),
      h('button', { class: 'btn plain small', 'aria-label': 'Condividi', onclick: () => shareTopic(p) }, '📤'), deleteBtn(p)),
    h('div', { class: 'post-head' }, avatarEl(who),
      h('div', {}, h('div', { class: 'name' }, who.username), h('div', { class: 'muted small' }, `l'ha lanciato alle ${timeOf(p.created_at)}`))),
    ...postBody(p),
    reactBar(p),
    h('h3', { style: 'margin:16px 0 0' }, `💬 Il dibattito${n ? ` (${n})` : ''}`),
    replies);
}

function pastCard(p, commentsOpen) {
  const who = person(p.user_id);
  const n = p.comments?.[0]?.count || 0;
  const cbox = h('div', { class: 'comments', 'data-post': p.id, style: commentsOpen ? '' : 'display:none' });
  if (commentsOpen) { cbox.dataset.open = '1'; loadComments(p.id, cbox, 'Rispondi…'); }
  return h('div', { class: 'card' },
    h('div', { class: 'post-head' }, avatarEl(who),
      h('div', {}, h('div', { class: 'name' }, who.username), h('div', { class: 'muted small', style: 'text-transform:capitalize' }, dayLabel(p.day))),
      h('div', { class: 'spacer' }), h('button', { class: 'btn plain small', 'aria-label': 'Condividi', onclick: () => shareTopic(p) }, '📤'), deleteBtn(p)),
    ...postBody(p),
    reactBar(p, h('button', { class: 'react', onclick: () => {
      const show = cbox.style.display === 'none';
      cbox.style.display = show ? '' : 'none';
      if (show) { cbox.dataset.open = '1'; loadComments(p.id, cbox, 'Rispondi…'); } else delete cbox.dataset.open;
    } }, '💬', h('span', { class: 'n' }, n ? `${n} risposte` : 'Rispondi'))),
    cbox);
}

// 📤 Condividi su Chiacchiere: quello che arriva dal tasto "Condividi" del telefono (testo, link, foto)
// il service worker lo mette da parte nella cache 'chiacchiere-share'; qui si sceglie la cerchia e si manda in chat
async function openShareInbox() {
  let meta = null, files = [];
  try {
    const c = await caches.open('chiacchiere-share'); const r = await c.match('./share-inbox');
    if (r) { meta = await r.json(); for (let i = 0; i < (meta.files || 0); i++) { const f = await c.match(`./share-file-${i}`); if (f) files.push(await f.blob()); } }
  } catch {}
  if (!meta) return toast('Niente da condividere');
  const clear = () => caches.delete('chiacchiere-share').catch(() => {});
  const images = files.filter((f) => f.type.startsWith('image/')).slice(0, 4);
  const textStart = [meta.title, meta.text, meta.url].filter((x, i, a) => x && !a.slice(0, i).some((y) => y && y.includes(x))).join('\n');
  let target = S.circleId;
  const chips = h('div', { class: 'row wrap', style: 'gap:6px' });
  const drawChips = () => chips.replaceChildren(...S.circles.map((c) => h('button', { class: 'chip' + (c.id === target ? ' on' : ''), onclick: () => { target = c.id; drawChips(); } }, c.name)));
  drawChips();
  const txt = h('textarea', { class: 'input', rows: 3, maxlength: 2000, placeholder: 'Scrivi qualcosa (se vuoi)' }); txt.value = textStart;
  const go = h('button', { class: 'btn block', style: 'margin-top:12px', onclick: async () => {
    go.disabled = true; go.textContent = 'Invio…';
    try {
      const body = txt.value.trim();
      for (let i = 0; i < images.length; i++) {
        const blob = await compressImage(images[i]), path = `${S.me.id}/chat-${Date.now()}-${i}.jpg`;
        const up = await sb.storage.from('foto').upload(path, blob, { contentType: 'image/jpeg' }); if (up.error) throw up.error;
        const { error } = await sb.from('messages').insert({ circle_id: target, user_id: S.me.id, body: i === 0 ? body || null : null, image_path: path }); if (error) throw error;
      }
      if (!images.length) { if (!body) { go.disabled = false; go.textContent = '➤ Invia'; return toast('Scrivi qualcosa da mandare'); } const { error } = await sb.from('messages').insert({ circle_id: target, user_id: S.me.id, body }); if (error) throw error; }
      clear(); closeSheet(); toast('📤 Condiviso!');
      if (target !== S.circleId) await openCircle(target);
      S.tab = 'chat'; markRead(); render();
    } catch (e) { go.disabled = false; go.textContent = '➤ Invia'; toast(errMsg(e)); }
  } }, '➤ Invia');
  openSheet(h('div', {}, h('h2', { style: 'margin-top:0' }, '📤 Condividi su Chiacchiere'),
    images.length ? h('div', { class: 'share-imgs' }, images.map((b) => h('img', { src: URL.createObjectURL(b) }))) : null,
    files.length > images.length ? h('p', { class: 'muted small' }, 'Per ora si possono condividere solo foto, testi e link.') : null,
    h('div', { class: 'field' }, h('label', {}, 'In quale cerchia?'), chips),
    h('div', { class: 'field' }, h('label', {}, images.length ? 'Didascalia' : 'Messaggio'), txt), go,
    h('button', { class: 'btn plain block', style: 'margin-top:6px', onclick: () => { clear(); closeSheet(); } }, 'Annulla')));
}
function compressImage(f) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const max = 1280, k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src);
      c.toBlob((b) => (b ? res(b) : rej()), 'image/jpeg', 0.8);
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(f);
  });
}

async function react(postId, emoji, current) {
  const q = current === emoji
    ? sb.from('reactions').delete().eq('post_id', postId).eq('user_id', S.me.id)
    : sb.from('reactions').upsert({ post_id: postId, user_id: S.me.id, emoji });
  const { error } = await q;
  if (error) return toast(errMsg(error));
  loadFeed(document.getElementById('feed'));
}

async function loadComments(postId, box, placeholder = 'Scrivi…') {
  const { data } = await sb.from('comments').select('*').eq('post_id', postId).order('created_at');
  const inp = h('input', { class: 'input', placeholder, maxlength: 500, style: 'padding:10px 12px' });
  box.replaceChildren(...[
    ...(data || []).map((c) => {
      const w = person(c.user_id);
      const bubble = h('div', { class: 'bubble' }, h('b', {}, w.username, h('span', { class: 'muted', style: 'font-weight:400;margin-left:6px' }, timeOf(c.created_at))), c.body);
      onLongPress(bubble, () => messageMenu({ text: c.body, preview: c.body, mine: c.user_id === S.me.id, onDelete: async () => {
        const { error } = await sb.from('comments').delete().eq('id', c.id);
        if (error) return toast(errMsg(error));
        toast('Risposta eliminata'); loadComments(postId, box, placeholder);
      } }));
      return h('div', { class: 'comment' }, avatarEl(w, 'sm'), bubble);
    }),
    (data || []).length ? null : h('p', { class: 'muted small', style: 'margin:4px 0 10px' }, 'Ancora nessuna risposta. Inizia tu!'),
    h('form', { class: 'row', onsubmit: async (e) => {
      e.preventDefault(); const body = inp.value.trim(); if (!body) return;
      inp.value = ''; inp.blur();
      const { error } = await sb.from('comments').insert({ post_id: postId, user_id: S.me.id, body });
      if (error) { toast(errMsg(error)); inp.value = body; } else loadComments(postId, box, placeholder);
    } }, inp, h('button', { class: 'btn small' }, 'Invia'))].filter(Boolean));
}

/* ============ CHAT ============ */
const AUDIO_MAX = 120; // secondi
const AUDIO_DAYS = 30; // i vocali si cancellano da soli dopo 30 giorni
function pickAudioType() {
  if (!window.MediaRecorder) return null;
  return ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find((t) => MediaRecorder.isTypeSupported(t)) || '';
}
const fmtSecs = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// 🖼️ sfondo personalizzato della chat di una cerchia (lo vedono tutti i membri, sopra qualsiasi skin).
// La foto sta cifrata sul sito; la chiave è nel database e la leggono solo i membri della cerchia.
const sfondiCache = new Map();
async function sfondoChat() {
  const cid = S.circleId, attivo = S.tab === 'chat' && cid;
  const cur = document.getElementById('chat-sfondo');
  if (!attivo) { cur?.remove(); document.body.classList.remove('con-sfondo-chat'); return; }
  if (cur?.dataset.cid === cid) return;
  cur?.remove(); document.body.classList.remove('con-sfondo-chat');
  try {
    let url = sfondiCache.get(cid);
    if (url === undefined) {
      const { data: r } = await sb.from('circle_sfondi').select('file,chiave,versione').eq('circle_id', cid).maybeSingle();
      if (!r) { sfondiCache.set(cid, null); return; }
      const buf = new Uint8Array(await (await fetch(`img/sfondi/${r.file}?v=${r.versione}`)).arrayBuffer());
      const key = await crypto.subtle.importKey('raw', Uint8Array.from(atob(r.chiave), (c) => c.charCodeAt(0)), 'AES-GCM', false, ['decrypt']);
      const jpg = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: buf.slice(0, 12) }, key, buf.slice(12));
      url = URL.createObjectURL(new Blob([jpg], { type: 'image/jpeg' })); sfondiCache.set(cid, url);
    }
    if (!url || S.tab !== 'chat' || S.circleId !== cid || document.getElementById('chat-sfondo')) return;
    const el = h('div', { id: 'chat-sfondo' }); el.dataset.cid = cid; el.style.backgroundImage = `url(${url})`;
    document.body.prepend(el); document.body.classList.add('con-sfondo-chat');
  } catch { /* senza sfondo, pazienza */ }
}
async function tabChat(root) {
  const list = h('div', { class: 'chat', id: 'chat' }, h('p', { class: 'muted center' }, 'Carico i messaggi…'));
  const ta = h('textarea', { class: 'input', rows: 1, placeholder: 'Messaggio…', maxlength: 1000,
    oninput: () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 120) + 'px'; toggleBtns(); },
    onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey && !isIOS()) { e.preventDefault(); sendMsg(); } } });
  const sendBtn = h('button', { class: 'btn round', onclick: sendMsg, 'aria-label': 'Invia' }, '➤');
  const micBtn = h('button', { class: 'btn round', onclick: startRec, 'aria-label': 'Messaggio vocale' }, temaIco('mic', '🎤'));
  const toggleBtns = () => { const t = !!ta.value.trim(); sendBtn.style.display = t || pickAudioType() === null ? '' : 'none'; micBtn.style.display = t || pickAudioType() === null ? 'none' : ''; };
  async function sendMsg() {
    const body = ta.value.trim(); if (!body) return;
    ta.value = ''; ta.style.height = 'auto'; toggleBtns();
    const { data, error } = await sb.from('messages').insert({ circle_id: S.circleId, user_id: S.me.id, body }).select().single();
    if (error) { toast(errMsg(error)); ta.value = body; toggleBtns(); return; }
    appendMsg(data, true);
  }

  // --- registrazione vocale ---
  // --- foto ---
  const photoInput = h('input', { type: 'file', accept: 'image/*', style: 'display:none', onchange: () => { const f = photoInput.files[0]; photoInput.value = ''; if (f) pickPhoto(f); } });
  const photoBtn = h('button', { class: 'btn round ghost', 'aria-label': 'Manda una foto', onclick: () => photoInput.click() }, temaIco('cam', '📷'));
  async function pickPhoto(f) {
    let blob;
    try { blob = await compressImage(f); } catch { return toast('Non riesco a leggere la foto.'); }
    const url = URL.createObjectURL(blob);
    const cap = h('input', { class: 'input', maxlength: 1000, placeholder: 'Aggiungi una didascalia (se vuoi)' });
    const go = h('button', { class: 'btn block', style: 'margin-top:10px', onclick: async () => {
      go.disabled = true; go.textContent = 'Invio…';
      const path = `${S.me.id}/chat-${Date.now()}.jpg`;
      const up = await sb.storage.from('foto').upload(path, blob, { contentType: 'image/jpeg' });
      if (up.error) { go.disabled = false; go.textContent = '➤ Invia'; return toast(errMsg(up.error)); }
      const { data, error } = await sb.from('messages').insert({ circle_id: S.circleId, user_id: S.me.id, body: cap.value.trim() || null, image_path: path }).select().single();
      if (error) { sb.storage.from('foto').remove([path]); go.disabled = false; go.textContent = '➤ Invia'; return toast(errMsg(error)); }
      closeSheet(); URL.revokeObjectURL(url); appendMsg(data, true);
    } }, '➤ Invia');
    openSheet(h('div', {}, h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, '📷 Manda una foto'), h('button', { class: 'btn plain', onclick: closeSheet }, '✕')),
      h('img', { src: url, class: 'chat-photo-preview' }), cap, go));
    setTimeout(() => cap.focus(), 300);
  }
  // --- file ---
  const fileInput = h('input', { type: 'file', style: 'display:none', onchange: () => { const f = fileInput.files[0]; fileInput.value = ''; if (f) pickFile(f); } });
  const fileBtn = h('button', { class: 'btn round ghost', 'aria-label': 'Manda un file', onclick: () => fileInput.click() }, temaIco('clip', '📎'));
  async function pickFile(f) {
    if (f.size > FILE_MAX) return toast(`File troppo grande: massimo ${fmtSize(FILE_MAX)}`, 3500);
    if (f.type.startsWith('image/')) return pickPhoto(f);
    const cap = h('input', { class: 'input', maxlength: 1000, placeholder: 'Aggiungi un commento (se vuoi)' });
    const go = h('button', { class: 'btn block', style: 'margin-top:10px', onclick: async () => {
      go.disabled = true; go.textContent = 'Invio… 0%';
      const safe = f.name.normalize('NFD').replace(/[^\w.\-]+/g, '_').slice(-80) || 'file';
      const path = `${S.circleId}/${S.me.id}/${Date.now()}-${safe}`;
      const up = await sb.storage.from('file').upload(path, f, { contentType: f.type || 'application/octet-stream' });
      if (up.error) { go.disabled = false; go.textContent = '➤ Invia'; return toast(errMsg(up.error)); }
      const { data, error } = await sb.from('messages').insert({ circle_id: S.circleId, user_id: S.me.id, body: cap.value.trim() || null,
        file_path: path, file_name: f.name.slice(0, 200), file_size: f.size, file_mime: f.type || null }).select().single();
      if (error) { sb.storage.from('file').remove([path]); go.disabled = false; go.textContent = '➤ Invia'; return toast(errMsg(error)); }
      closeSheet(); appendMsg(data, true);
    } }, '➤ Invia');
    openSheet(h('div', {}, h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, '📎 Manda un file'), h('button', { class: 'btn plain', onclick: closeSheet }, '✕')),
      h('div', { class: 'file-row', style: 'margin:12px 0' }, h('div', { class: 'file-ico' }, fileIcon(f.name, f.type)), h('div', { style: 'flex:1;min-width:0' }, h('b', { class: 'file-name' }, f.name), h('div', { class: 'small muted' }, fmtSize(f.size)))),
      cap, h('p', { class: 'muted small', style: 'margin:8px 0 0' }, '⏳ I file restano sul server 60 giorni: chi li vuole tenere li salva sul telefono.'), go));
  }
  const normalBar = h('div', { class: 'inner' }, photoInput, fileInput, photoBtn, fileBtn, ta, sendBtn, micBtn);
  const recTime = h('span', { class: 'rec-time' }, '0:00');
  const recBar = h('div', { class: 'inner rec', style: 'display:none' },
    h('button', { class: 'btn round ghost', 'aria-label': 'Annulla', onclick: () => stopRec(false) }, '✕'),
    h('div', { class: 'rec-info' }, h('span', { class: 'rec-dot' }), recTime, h('span', { class: 'muted small' }, ' sto registrando…')),
    h('button', { class: 'btn round', 'aria-label': 'Invia vocale', onclick: () => stopRec(true) }, '➤'));
  let rec = null, chunks = [], stream = null, t0 = 0, tick = null, keep = false;
  async function startRec() {
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, sampleRate: 48000, echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
    catch { return toast('Serve il permesso del microfono 🎤', 3000); }
    const type = pickAudioType();
    // qualità: prima era 32 kbps (con l'AAC dell'iPhone si sentiva male); ora 96 kbps AAC o 64 kbps Opus, 2 minuti stanno sotto i 2 MB
    rec = new MediaRecorder(stream, { ...(type ? { mimeType: type } : {}), audioBitsPerSecond: /webm|ogg/.test(type) ? 64000 : 96000 });
    chunks = []; keep = false;
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      clearInterval(tick); recBar.style.display = 'none'; normalBar.style.display = '';
      const secs = Math.round((Date.now() - t0) / 1000);
      if (!keep) return;
      if (secs < 1) return toast('Troppo corto: tieni premuto un po\' di più');
      const blob = new Blob(chunks, { type: (rec.mimeType || 'audio/mp4').split(';')[0] });
      await sendAudio(blob, secs);
    };
    rec.start(); t0 = Date.now();
    normalBar.style.display = 'none'; recBar.style.display = ''; recTime.textContent = '0:00';
    tick = setInterval(() => {
      const s = (Date.now() - t0) / 1000; recTime.textContent = fmtSecs(s);
      if (s >= AUDIO_MAX) stopRec(true);
    }, 250);
  }
  function stopRec(send) { keep = send; if (rec && rec.state !== 'inactive') rec.stop(); }
  async function sendAudio(blob, secs) {
    if (blob.size > 2097152) return toast('Vocale troppo lungo');
    const ext = blob.type.includes('webm') ? 'webm' : 'm4a';
    const path = `${S.circleId}/${S.me.id}/${Date.now()}.${ext}`;
    toast('Invio il vocale…');
    const up = await sb.storage.from('audio').upload(path, blob, { contentType: blob.type });
    if (up.error) return toast(errMsg(up.error));
    const { data, error } = await sb.from('messages').insert({ circle_id: S.circleId, user_id: S.me.id, audio_path: path, audio_secs: secs }).select().single();
    if (error) { sb.storage.from('audio').remove([path]); return toast(errMsg(error)); }
    await voiceToPhone(path, blob);
    appendMsg(data, true);
  }

  root.append(list, h('div', { class: 'chat-input' }, normalBar, recBar));
  toggleBtns();
  // 📱 iPhone: foto, vocali e schede delle partite si caricano dopo e allungano la chat, che restava a metà.
  // Per qualche secondo resto incollato in fondo mentre la chat cresce, finché non tocchi tu lo schermo.
  const fondo = () => window.scrollTo(0, document.body.scrollHeight);
  let mano = false, ro = null;
  const incolla = () => {
    fondo(); requestAnimationFrame(fondo); if (ro || mano) return;
    ro = new ResizeObserver(() => { if (!mano && list.isConnected) fondo(); }); ro.observe(list);
    const ferma = () => { mano = true; ro?.disconnect(); };
    window.addEventListener('touchstart', ferma, { once: true, passive: true }); window.addEventListener('wheel', ferma, { once: true, passive: true });
    setTimeout(() => { ro?.disconnect(); window.removeEventListener('touchstart', ferma); window.removeEventListener('wheel', ferma); }, 5000);
  };
  const cid = S.circleId, copia = chatCache.leggi(cid);
  if (copia?.length) { list.replaceChildren(); copia.forEach((m) => appendMsg(m, false)); incolla(); } // subito dal telefono
  const { data, error } = await sb.from('messages').select('*').eq('circle_id', cid).order('created_at', { ascending: false }).limit(CHAT_N);
  if (cid !== S.circleId || !list.isConnected) return;
  if (error) { if (!copia?.length) list.replaceChildren(h('p', { class: 'error' }, errMsg(error))); return; }
  const nuovi = data.slice().reverse();
  if (copia?.length) {
    // allineo: tolgo quelli cancellati nel frattempo, aggiungo quelli nuovi in fondo
    const ids = new Set(nuovi.map((m) => m.id)), dal = nuovi[0]?.created_at || '';
    copia.forEach((m) => { if (!ids.has(m.id) && m.created_at >= dal) list.querySelector(`[data-id="${m.id}"]`)?.remove(); });
    const giu = window.innerHeight + window.scrollY >= document.body.scrollHeight - 80;
    nuovi.forEach((m) => appendMsg(m, false));
    if (giu) incolla();
  } else {
    list.replaceChildren();
    if (!nuovi.length) list.append(h('div', { class: 'empty', id: 'chat-empty' }, h('div', { class: 'big' }, '👋'), h('p', {}, 'Nessun messaggio. Rompi il ghiaccio!')));
    nuovi.forEach((m) => appendMsg(m, false));
    incolla();
  }
  chatCache.scrivi(cid, nuovi);
  cleanOldAudio();
}

/* --- vocali salvati sul telefono (Cache Storage) --- */
const VOICE_CACHE = 'vocali-chiacchiere';
const voiceKey = (path) => new Request(`${location.origin}/__vocali__/${path}`);
async function voiceFromPhone(path) {
  try { const c = await caches.open(VOICE_CACHE); const r = await c.match(voiceKey(path)); return r ? await r.blob() : null; } catch { return null; }
}
async function voiceToPhone(path, blob) {
  try { const c = await caches.open(VOICE_CACHE); await c.put(voiceKey(path), new Response(blob, { headers: { 'Content-Type': blob.type || 'audio/mp4' } })); } catch {}
}
async function getVoice(path) {
  const local = await voiceFromPhone(path);
  if (local) return local;
  const { data, error } = await sb.storage.from('audio').download(path);
  if (error) return null;
  voiceToPhone(path, data);
  return data;
}
// scarica in sottofondo i vocali che non sono ancora sul telefono
const voiceQueue = [];
let voiceBusy = false;
function queueVoice(m) {
  if (Date.now() - Date.parse(m.created_at) > AUDIO_DAYS * 864e5) return;
  voiceQueue.push(m.audio_path);
  if (!voiceBusy) drainVoices();
}
async function drainVoices() {
  voiceBusy = true;
  while (voiceQueue.length) {
    const p = voiceQueue.shift();
    if (!(await voiceFromPhone(p))) await getVoice(p);
  }
  voiceBusy = false;
}
if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});

function audioBubble(m) {
  const old = Date.now() - Date.parse(m.created_at) > AUDIO_DAYS * 864e5;
  const btn = h('button', { class: 'play', 'aria-label': 'Ascolta' }, '▶');
  const fill = h('span', { class: 'fill' });
  const dur = h('span', { class: 'dur' }, fmtSecs(m.audio_secs || 0));
  const wrap = h('div', { class: 'bubble voice' }, btn, h('span', { class: 'track' }, fill), dur);
  if (old) {
    btn.disabled = true; dur.textContent = '…';
    voiceFromPhone(m.audio_path).then((b) => { if (b) { btn.disabled = false; dur.textContent = fmtSecs(m.audio_secs || 0); } else dur.textContent = 'scaduto'; });
  } else queueVoice(m);
  let audio = null;
  btn.onclick = async () => {
    if (audio && !audio.paused) { audio.pause(); return; }
    if (!audio) {
      btn.textContent = '…';
      const blob = await getVoice(m.audio_path);
      if (!blob) { btn.textContent = '▶'; return toast('Vocale non disponibile'); }
      audio = new Audio(URL.createObjectURL(blob));
      audio.ontimeupdate = () => { const d = audio.duration && isFinite(audio.duration) ? audio.duration : (m.audio_secs || 1); fill.style.width = Math.min(100, (audio.currentTime / d) * 100) + '%'; dur.textContent = fmtSecs(audio.currentTime); };
      audio.onpause = () => (btn.textContent = '▶');
      audio.onplay = () => (btn.textContent = '❚❚');
      audio.onended = () => { fill.style.width = '0%'; dur.textContent = fmtSecs(m.audio_secs || 0); };
    }
    S.playing?.pause(); S.playing = audio;
    audio.play().catch(() => toast('Non riesco a riprodurlo su questo telefono'));
  };
  return wrap;
}

async function cleanOldAudio() {
  // ognuno cancella i propri vocali più vecchi di 30 giorni (tiene leggero lo spazio gratuito)
  const last = +localStorage.getItem('pulizia-audio') || 0;
  if (Date.now() - last < 864e5) return;
  localStorage.setItem('pulizia-audio', Date.now());
  const folder = `${S.circleId}/${S.me.id}`;
  const { data } = await sb.storage.from('audio').list(folder, { limit: 100, sortBy: { column: 'created_at', order: 'asc' } });
  const old = (data || []).filter((f) => Date.now() - Date.parse(f.created_at) > AUDIO_DAYS * 864e5).map((f) => `${folder}/${f.name}`);
  if (old.length) sb.storage.from('audio').remove(old);
}

// 🖋️ chi ha la skin Olivetti e indovina la parola: in chat compare il foglio battuto a macchina
function stelleChatCard(m, w) {
  const [r1, r2 = '', r3 = ''] = m.body.split('\n'), cielo = h('div', { class: 'pt-chat-cielo' }); cielo.innerHTML = costellazioneSvg(r3) || '';
  return h('div', { class: 'bubble pt-chat', onclick: () => openNegozio('skin') }, cielo, h('div', { class: 'pt-chat-t' }, h('b', {}, r1.replace('✨ Costellazione ', '')), h('small', {}, `scoperta da ${w.username} · ${r2}`)));
}
function westChatCard(m, w) {
  const [, riga2 = '', riga3 = ''] = m.body.split('\n'), [ms, titolo] = riga2.split(' · ');
  return h('div', { class: 'bubble fw-chat', onclick: () => openNegozio('skin') }, h('div', { class: 'fw-chat-p' }, h('b', {}, 'WANTED'), h('small', {}, 'vivo o morto'),
    h('div', { class: 'fw-chat-n' }, `${w.avatar || '🤠'} ${w.username}`), h('div', { class: 'ms' }, ms), h('small', {}, titolo || ''), h('div', { class: 'fw-chat-f' }, riga3 + ' · 🤠 Mezzogiorno di fuoco')));
}
function olvChatCard(m, w) {
  const n = m.body.match(/ (\d)\/6/)[1], righe = m.body.split('\n').filter((r) => /^[🟩🟨⬜]+$/u.test(r));
  return h('div', { class: 'bubble olv-chat', onclick: () => { openNegozio('skin'); } },
    h('div', { class: 'olv-chat-foglio' }, h('div', { class: 'olv-chat-t' }, 'PAROLA DEL GIORNO'),
      h('div', { class: 'olv-chat-g' }, righe.map((r) => h('div', {}, [...r].map((c) => h('i', { class: c === '🟩' ? 'g' : c === '🟨' ? 'y' : 'x' }))))),
      h('div', { class: 'olv-timbro small' }, `INDOVINATA ${n}/6`)),
    h('div', { class: 'olv-chat-f' }, `🖋️ battuta a macchina da ${w.username}`, h('span', {}, 'Vuoi anche tu la skin? 🛍️')));
}
// anche i vecchi messaggi "Chi mi batte?" (senza link) portano al gioco che nominano
function apriSfida(m) {
  if (m.apri) return m.apri;
  const b = m.body || '';
  // 🔗 tutto quello che i giochi e le utilità scrivono in chat ha il suo pulsante per andarci subito
  const fisso = CHAT_LINK.find(([re]) => re.test(b)); if (fisso) return fisso[1];
  if (!/Chi mi batte|Chi la prova/.test(b)) return null;
  const g = gameCatalog().find((x) => x.prog && (b.includes(x.name) || (x.id === 'tessere' && b.includes('Parole a Tessere'))));
  return g ? 'gioco:' + g.id : null;
}
const CHAT_LINK = [
  [/^🔤 Parola del giorno/, 'gioco:parola', '🔤 Gioca la parola di oggi'], [/^📊 Nuovo sondaggio/, 'sondaggi', '📊 Vai a votare'],
  [/^🎲 Estrazione «Chi paga\?»/, 'utilita', '🎲 Estrai anche tu'], [/^🎡 La ruota/, 'ruota', '🎡 Gira la ruota'],
  [/^🎅/, 'santa', '🎅 Apri il Babbo Natale segreto'], [/^(📝 Nuova lista|✅ Lista)/, 'liste', '📝 Apri le liste'],
  [/^🧹 Nuovo turno/, 'turni', '🧹 Vedi i turni'], [/^💸 /, 'spese', '💸 Vedi le spese'], [/^🔥 Argomento di oggi/, 'oggi', '🔥 Dì la tua'],
  [/^📚 /, 'storie', '📚 Leggi le storie'], [/^🤖♟️/, 'gioco:scacchi', '♟️ Gioca a scacchi'],
];
const etichettaLink = (m, mio) => (CHAT_LINK.find(([re]) => re.test(m.body || ''))?.[2]) || (mio ? '🎮 Gioca ancora' : '🎮 Raccogli la sfida');
function appendMsg(m, scroll) {
  const list = document.getElementById('chat'); if (!list) return;
  if (list.querySelector(`[data-id="${m.id}"]`)) return;
  document.getElementById('chat-empty')?.remove();
  const me = m.user_id === S.me.id, w = person(m.user_id);
  const imgUrl = m.image_path ? sb.storage.from('foto').getPublicUrl(m.image_path).data.publicUrl : null;
  const bubble = m.momento_id ? momentoChatCard(m) : m.board_id ? boardChatCard(m.board_id) : m.ponti ? pontiChatCard(m) : m.event_id ? eventChatCard(m.event_id) : m.lupus_id ? paeseChatCard(m.lupus_id) : m.file_path ? fileBubble(m) : m.sudoku ? sudokuChatCard(m) : m.puzzle ? puzzleChatCard(m) : m.game_id ? chessChatCard(m.game_id) : m.pool_id ? poolChatCard(m.pool_id) : m.foos_id ? torneoChatCard(m.foos_id) : m.audio_path ? audioBubble(m)
    : imgUrl ? h('div', { class: 'bubble photo' }, h('img', { src: imgUrl, loading: 'lazy', alt: 'foto', onclick: () => openPhoto(imgUrl),
        onload: () => { if (scroll) window.scrollTo({ top: document.body.scrollHeight }); } }), m.body ? h('div', { class: 'cap' }, m.body) : null)
    : /^🎱 TOMBOLA · /.test(m.body || '') ? h('div', { class: 'bubble tb-chat' }, h('div', { class: 'tb-chat-p' }, '🎱'), h('b', {}, 'Si gioca a Tombola!'), h('small', {}, (m.body.split('\n')[1] || '')), h('button', { class: 'btn small', onclick: () => openTombola() }, '🎫 Prendi la cartella'))
    : /^✨ Costellazione «/.test(m.body || '') ? stelleChatCard(m, w)
    : /^🤠 WANTED · Riflessi/.test(m.body || '') ? westChatCard(m, w)
    : /^🔤 Parola del giorno [1-6]\/6/.test(m.body || '') && m.body.includes('🖋️ battuta a macchina') ? olvChatCard(m, w)
    : apriSfida(m) ? h('div', { class: 'bubble sfida-rec', onclick: () => runAction({ apri: apriSfida(m) }) }, m.body, h('button', { class: 'sfida-rec-btn', onclick: (e) => { e.stopPropagation(); runAction({ apri: apriSfida(m) }); } }, etichettaLink(m, me)))
    : h('div', { class: 'bubble' }, m.body);
  const row = h('div', { class: 'msg' + (me ? ' me' : ''), 'data-id': m.id },
    me ? null : avatarEl(w, 'sm'),
    h('div', {}, me ? null : h('div', { class: 'who' }, w.title ? h('span', { class: ptCls(w.title) }, w.title) : null, w.username), bubble, h('div', { class: 'time' }, timeOf(m.created_at))));
  onLongPress(bubble, () => messageMenu({
    text: m.body, mine: me, audioPath: m.audio_path, imageUrl: imgUrl, preview: m.audio_path ? `🎤 Vocale (${fmtSecs(m.audio_secs || 0)})` : imgUrl ? `📷 Foto${m.body ? ': ' + m.body : ''}` : m.file_path ? `📎 ${m.file_name}` : m.body,
    onDelete: async () => {
      const { error } = await sb.from('messages').delete().eq('id', m.id);
      if (error) return toast(errMsg(error));
      if (m.audio_path) sb.storage.from('audio').remove([m.audio_path]);
      if (m.image_path) sb.storage.from('foto').remove([m.image_path]);
      if (m.puzzle?.path) sb.storage.from('foto').remove([m.puzzle.path]);
      if (m.file_path) sb.storage.from('file').remove([m.file_path]);
      row.remove(); toast('Messaggio eliminato');
    },
  }));
  list.append(row);
  if (scroll) window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
}

/* ============ GIOCHI ============ */
// crediti: senza autore = originale Chiacchiere; con autore = "creato da …" (giochi e app mandati dagli amici)
function credit(author, light) {
  return h('div', { class: 'credit' + (light ? ' light' : '') + (author ? ' by' : '') }, author ? `✨ creato da ${author}` : 'originale Chiacchiere');
}
const GAMES = {
  parola: { name: 'Parola del giorno', ico: '🔤', desc: 'Indovina la parola di 5 lettere in 6 tentativi.', unit: (s) => (s > 6 ? 'non trovata' : `${s}/6`) },
  riflessi: { name: 'Riflessi', ico: '⚡', desc: 'Tocca appena diventa verde. Chi è più veloce?', unit: (s) => `${s} ms` },
  ponti: { name: 'Ponti del giorno', ico: '🌉', desc: 'Collega le isole: lo stesso schema per tutti. Chi fa prima?', unit: (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` },
  sudoku: { name: 'Sudoku del giorno', ico: '🔢', desc: 'Livello medio, lo stesso schema per tutti. Chi lo risolve prima?', unit: (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` },
  puzzle: { name: 'Puzzle del giorno', ico: '🧩', desc: '24 pezzi, la stessa immagine per tutti. Chi lo finisce prima?', unit: (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` },
};
// 🎮 Catalogo dei giochi: ogni gioco ha genere (cat) e modalità (solo / multi / società)
const CATS = [
  ['home', '🏠', 'Home'], ['oggi', '🗓️', 'Sfide di oggi'], ['novita', '✨', 'Novità'], ['tutti', '🎮', 'Tutti i giochi'], ['arcade', '👾', 'Arcade'], ['puzzle', '🧠', 'Puzzle e parole'],
  ['tavolo', '🎲', 'Da tavolo'], ['societa', '🎭', 'Di società'], ['gestionali', '🏘️', 'Gestionali'], ['online', '⚔️', 'MMO e online'],
];
const MODES = [['tutti', 'Tutti'], ['solo', '👤 Da solo'], ['multi', '👥 Con gli amici']];
function gameCatalog() {
  const G = (id, name, ico, bg, desc, cat, mode, open, extra = {}) => ({ id, name, ico, bg, desc, cat, mode, open, ...extra });
  // i giochi con "dalle" compaiono solo da quell'ora (localStorage.anteprima = 1 per vederli prima)
  return allGames(G).filter((g) => !g.dalle || Date.now() >= Date.parse(g.dalle) || localStorage.getItem('anteprima'));
}
function allGames(G) {
  return [
    G('parola', 'Parola del giorno', '🔤', 'linear-gradient(135deg,#e6f7d9,#7cc576)', 'Indovina la parola di 5 lettere in 6 tentativi.', ['oggi', 'puzzle'], ['solo'], gameParola),
    G('parola-inf', 'Parola infinita', '♾️', 'linear-gradient(135deg,#efe3ff,#9b7be0)', 'La Parola del giorno senza fine: quante ne indovini di fila?', ['puzzle'], ['solo'], () => openParolaInfinita(), { prog: 'parola-inf-5', unit: (l) => `🔥 ${l}` }),
    G('riflessi', 'Riflessi', '⚡', 'linear-gradient(135deg,#fff3c4,#ffb627)', 'Tocca appena diventa verde. Chi è più veloce?', ['oggi', 'arcade'], ['solo'], gameRiflessi),
    G('ponti-oggi', 'Ponti del giorno', '🌉', 'linear-gradient(135deg,#d7f0fa,#5fb3d9)', 'Lo stesso schema per tutti: chi fa prima?', ['oggi'], ['solo'], openPontiDaily),
    G('sudoku-oggi', 'Sudoku del giorno', '🔢', 'linear-gradient(135deg,#e1f5fe,#81d4fa)', 'Livello medio, uguale per tutti.', ['oggi'], ['solo'], openSudokuDaily),
    G('puzzle-oggi', 'Puzzle del giorno', '🧩', 'linear-gradient(135deg,#ffe0b2,#ff8a65)', '24 pezzi, la stessa immagine per tutti.', ['oggi'], ['solo'], openPuzzleDaily),
    G('grotta', 'Grotta dei Proiettili', '🔫', 'radial-gradient(circle at 30% 30%,#7a4ac0,#1a1028)', 'Roguelike in pixel art: stanze sempre diverse, armi, boss e capriole.', ['arcade'], ['solo'], () => openGrotta(), { author: 'Kamy', prog: 'grotta', unit: (l) => `🏆 ${l.toLocaleString('it-IT')}` }),
    G('astro', 'Astro Assalto', '🚀', 'radial-gradient(circle at 30% 30%,#5a3ab0,#0c0626)', 'Sparatutto spaziale: guida la nave e abbatti la Nave Madre.', ['arcade'], ['solo'], () => openAstro(), { author: 'Ciuchino', prog: 'astro', unit: (l) => `🏆 ${l.toLocaleString('it-IT')}` }),
    G('grotte', 'Le Grotte del Carso', '⛰️', 'linear-gradient(135deg,#3a2a1a,#0a0604)', 'Avventura retrò: guida la spedizione sul Carso, esplora le grotte buie con arco e frecce, trova barca, ascia e chiave e riporta la Corona dal Monte Nuvoloso.', ['arcade'], ['solo'], () => openGrotte(), { author: 'Gabriele K.', prog: 'grotte', unit: (l) => `🏆 ${l.toLocaleString('it-IT')}`, nuovo: '2026-12-13T12:00:00+01:00' }),
    G('ponzi', 'Ponzi da Sauro', '🦖', 'linear-gradient(135deg,#1a0a3a,#000)', 'Platform pixel alla vecchia maniera: gira per la casa stanza dopo stanza, raccogli tutti gli oggetti, evita i guardiani e torna a letto. Musica: Per Elisa e Giochi proibiti.', ['arcade'], ['solo'], () => openPonzi(), { prog: 'ponzi', unit: (l) => `🏆 ${l.toLocaleString('it-IT')}`, nuovo: '2026-12-11T15:30:00+01:00' }),
    G('retro', 'Retrò Chiacchiere', '🕹️', 'linear-gradient(135deg,#2a1a40,#0c0618)', 'Sala giochi pixel: Mattoncini, Invasori, Capitan Bora e Rissa in Piazza.', ['arcade'], ['solo'], () => openRetro()),
    G('travasi', 'Travasi', '🧪', 'linear-gradient(135deg,#6a5cff,#2a2550)', 'Versa i liquidi da una provetta all\'altra finché ogni colore ha la sua. Livelli sempre risolvibili, sempre più tosti.', ['puzzle'], ['solo'], () => openTravasi(), { prog: 'travasi', unit: (l) => `Liv. ${l}`, nuovo: '2026-12-05T17:00:00+01:00', dalle: '2026-12-05T17:00:00+01:00' }),
    G('viti', 'Svitati!', '🔩', 'linear-gradient(135deg,#7d8fb3,#34405a)', 'Svita le viti colorate e mettile nella scatola giusta. Togli le placche nell\'ordine giusto, occhio alla cassetta!', ['puzzle'], ['solo'], () => openViti(), { prog: 'viti', unit: (l) => `Liv. ${l}`, nuovo: '2026-12-04T22:00:00+01:00', dalle: '2026-12-04T22:00:00+01:00' }),
    G('mahjong', 'Tesserato', '🀄', 'linear-gradient(135deg,#3fae86,#145a43)', 'Il solitario delle tessere stile Mahjong: togli le coppie uguali e libera il tavolo. Sempre risolvibile!', ['puzzle'], ['solo'], () => openMahjong(), { author: 'ikimus', prog: 'mahjong', unit: (l) => `Liv. ${l}`, nuovo: '2026-12-04T21:00:00+01:00', dalle: '2026-12-04T21:00:00+01:00' }),
    G('founder', 'Friend Founder', '🔎', 'linear-gradient(135deg,#ffd6a5,#ffadad 50%,#bdb2ff)', 'Sistema gli amici sulla griglia: uno per riga, colonna e colore, senza mai toccarsi. Ogni livello un amico diverso!', ['puzzle'], ['solo'], () => openFounder(), { prog: 'founder', unit: (l) => `Liv. ${l}`, nuovo: '2026-12-04T15:00:00+01:00', dalle: '2026-12-04T15:00:00+01:00' }),
    G('blocchi', 'Blocchi 8×8', '🟦', 'linear-gradient(135deg,#6a5cff,#1a1450)', 'Incastra i pezzi, completa righe e colonne e falle esplodere. Combo e "Perfetto!"', ['arcade', 'puzzle'], ['solo'], () => openBlocchi(), { prog: 'blocchi', unit: (l) => `🏆 ${l.toLocaleString('it-IT')}`, nuovo: '2026-12-04' }),
    G('colibri', 'Colibrì Coffee Road', '☕', 'linear-gradient(135deg,#f3dfb8,#b9824a)', 'Sei il caricatore delle macchinette del caffè: carica il furgone, fai il giro dei clienti, pulisci e fai gli incassi prima che finisca la mattina.', ['gestionali', 'arcade'], ['solo'], openColibri, { author: 'Kamy', prog: 'colibri', unit: (l) => `☕ ${l.toLocaleString('it-IT')}`, nuovo: '2026-12-19T18:00:00+01:00' }),
    G('palline', "Palline d'Acquario", '🐠', 'linear-gradient(135deg,#bfeaff,#79d8f2)', 'Fai cadere le palline e fondi quelle uguali.', ['arcade', 'puzzle'], ['solo'], openPalline, { author: 'Kamy', prog: 'palline', unit: (l) => `🏆 ${l.toLocaleString('it-IT')}` }),
    G('ponti', 'Ponti', '🌉', 'linear-gradient(135deg,#d7f0fa,#5fb3d9)', 'Collega le isole con 1 o 2 ponti senza incroci.', ['puzzle'], ['solo', 'multi'], openPontiMenu),
    G('sudoku', 'Sudoku', '🔢', 'linear-gradient(135deg,#e1f5fe,#81d4fa)', '4 livelli, note e aiuti. Sfida la cerchia!', ['puzzle'], ['solo', 'multi'], openSudokuMenu),
    G('puzzle', 'Puzzle', '🧩', 'linear-gradient(135deg,#ffe0b2,#ff8a65)', 'Pezzi da incastrare, disegni nuovi o le tue foto.', ['puzzle'], ['solo', 'multi'], openPuzzleMenu),
    G('tessere', 'Parole a Tessere', '🔤', 'linear-gradient(135deg,#e6f7d9,#7cc576)', 'Con le lettere date trova tutte le parole nascoste.', ['puzzle'], ['solo'], openTessere, { prog: 'parole', unit: (l) => `Liv. ${l}` }),
    G('bus', 'Ingorgo di Bus', '🚌', 'linear-gradient(135deg,#fff3c4,#ffb627)', 'Fai uscire i bus e carica i passeggeri giusti.', ['puzzle'], ['solo'], openBus, { prog: 'bus', unit: (l) => `Liv. ${l}` }),
    G('topolini', 'Topolini Golosi', '🐭', 'linear-gradient(135deg,#ffe0ec,#ffd1a8)', 'Libera i topolini e fagli mangiare il disegno.', ['puzzle'], ['solo'], openTopolini, { prog: 'topolini', unit: (l) => `Liv. ${l}` }),
    G('scacchi', 'Scacchi', '♟️', 'linear-gradient(135deg,#f3e3c3,#c9a26b)', 'Sfida gli amici o il computer a 4 livelli.', ['tavolo'], ['solo', 'multi'], openChessLobby, { badge: () => myTurns() }),
    G('biliardo', 'Biliardo', '🎱', 'linear-gradient(135deg,#bfe8cf,#2f9e63)', 'Palla 8 contro il computer o la cerchia, anche a squadre.', ['tavolo'], ['solo', 'multi'], openPoolLobby, { badge: () => poolTurns() }),
    ...[
      ['conquista', '🗺️', 'linear-gradient(135deg,#bfe0f5,#2b6a8f)', 'Conquista', 'Strategia a turni sulla mappa delle nostre parti: rinforzi, dadi e alleanze.', ['tavolo']],
      ['delitto', '🔎', 'linear-gradient(135deg,#f0d8e0,#6a2a4a)', 'Delitto in Villa', 'Giallo a deduzione: chi è stato, con che arma e dove?', ['tavolo', 'societa']],
      ['affari', '🏠', 'linear-gradient(135deg,#d8f5d0,#27ae60)', 'Affari a Trieste', 'Compra vie di Trieste, costruisci e incassa gli affitti.', ['tavolo', 'societa']],
      ['ludo', '🎲', 'linear-gradient(135deg,#fff0c8,#f2994a)', 'Non t\'arrabbiare', 'Il classico coi dadi: esci col 6 e porta a casa le pedine.', ['tavolo', 'societa']],
      ['trivial', '❓', 'linear-gradient(135deg,#d8ecff,#9b51e0)', 'Trivial Trieste', 'Domande a quiz sul tabellone: vinci i 6 spicchi e la domanda finale.', ['tavolo', 'societa']],
      ['domanda', '🗯️', 'linear-gradient(135deg,#ffe3d1,#ff7a59 55%,#7a3fc4)', 'Ma che domanda xe?', 'Il gioco da serata: tu vedi solo le risposte degli amici e devi capire qual era la domanda. Da 3 a 8, a turni dalla chat o tutti insieme su un telefono.', ['societa', 'tavolo'], { author: 'Kamy', nuovo: '2026-12-25T23:30:00+01:00' }],
      ['navale', '🚢', 'linear-gradient(135deg,#cfe8f7,#1f5a8a)', 'Battaglia navale', 'Schiera la flotta di nascosto e spara!', ['tavolo']],
      ['dama', '⚪', 'linear-gradient(135deg,#f5efe0,#8a5a3a)', 'Dama', 'La dama all\'italiana, con presa obbligatoria.', ['tavolo']],
      ['forza', '🔴', 'linear-gradient(135deg,#ffe0e0,#2f6fd8)', 'Quattro in fila', 'Fai cadere i gettoni: vince chi ne allinea 4.', ['tavolo']],
      ['pollaio', '🐔', 'linear-gradient(135deg,#fff3c0,#d9534f)', 'Pollaio de Trieste', 'Manda il tuo pennuto a mangiare: da solo prendi tutto, in tanti si tratta o si fa il duello col dado. Occhio alla volpe! Idea di sauro.', ['tavolo', 'societa'], { nuovo: '2026-12-13T23:00:00+01:00' }],
    ].map(([k, ico, bg, name, desc, cat, x = {}]) => G(k, name, ico, bg, desc, cat, ['solo', 'multi'], () => openLobby(k), { badge: () => myBoardTurns(k), ...x })),
    G('carcarso', 'CarCarso', '🧩', 'linear-gradient(135deg,#a8d672,#c8553a)', 'Il gioco delle tessere alla triestina: costruite il Carso con borghi, strade, osmize e vigneti, e piazzate i vostri muli. Da 2 a 5, anche contro il computer.', ['tavolo', 'societa'], ['solo', 'multi'], () => openLobby('carcarso'), { badge: () => myBoardTurns('carcarso'), nuovo: '2026-12-06T18:00:00+01:00' }),
    G('tombola', 'Tombola', '🎱', 'radial-gradient(circle at 30% 25%,#e8463a,#8a1220)', 'La tombola di casa, in diretta con la cerchia: prendi fino a 3 cartelle, il bot estrae e legge la smorfia, ambo, terno, quaterna, cinquina e tombola si vincono in gemme.', ['societa', 'tavolo'], ['multi'], () => openTombola(), { author: 'Giugiu💜', nuovo: '2026-12-06T17:00:00+01:00', dalle: '2026-12-06T17:00:00+01:00' }),
    G('castei', 'Bora sui Castei', '🏰', 'linear-gradient(135deg,#6ec6ff,#4fbf4f 60%,#c48a55)', 'San Giusto contro Muja: costruisci il tuo castello, mettici dentro 4 eroi triestini e sbriciola quello avversario a colpi di barili, gabbiani, ancore e raffiche di bora! Idea di michelangelo.', ['arcade'], ['solo'], () => openCastei(), { author: 'michelangelo', nuovo: '2026-12-08T20:30:00+01:00' }),
    G('lotteria', 'Lotteria della settimana', '🎟️', 'linear-gradient(135deg,#ffd23f,#ff6a00)', 'Un biglietto a settimana da 20 💎: domenica alle 21 si estraggono 5 fortunati. In palio una skin per sempre, gemme e skin per 7 giorni.', ['societa'], ['solo'], () => openLotteria(), { author: 'Giugiu💜', nuovo: '2026-12-13T12:00:00+01:00' }),
    G('slot', 'Tesoro di Miramare', '🎰', 'linear-gradient(135deg,#ff3b4f,#c81e2d 50%,#7a0a14)', '«Tesoro di Miramare»: 5 rulli, 10 linee, lo scrigno jolly e i giri gratis col simbolo che si espande. Con le gemme (10 giri al giorno) vinci fino a 2000 💎; con le monete del rione giochi quanto vuoi. Dopo ogni vincita puoi raddoppiare!', ['societa', 'arcade'], ['solo'], () => openSlot(), { author: 'Nico', nuovo: '2026-12-09T15:00:00+01:00' }),
    G('gratta', 'Gratta e Vinci', '🎟️', 'linear-gradient(135deg,#ffd76a,#f29f05 55%,#c2410c)', 'Biglietti da grattare col dito: con le gemme o con le monete del tuo rione. Trova 3 importi uguali e vinci! Le probabilità sono quelle dei biglietti veri, massimo 10 al giorno.', ['societa', 'arcade'], ['solo'], () => openGratta(), { author: 'Nico', nuovo: '2026-12-08T07:00:00+01:00' }),
    G('poker', 'Attizzatoio', '🃏', 'radial-gradient(circle at 30% 30%,#2e8b57,#0f4a2c)', 'Texas Hold\'em al tavolo della cerchia: si gioca con le monete del tuo rione del Borgo. Da 1 a 5 giocatori, con i bot se sei solo.', ['societa', 'tavolo'], ['solo', 'multi'], () => openPoker(), { author: 'ikimus' }),
    G('paese', 'Notte in paese', '🌙', 'linear-gradient(135deg,#3a3f6b,#151833)', 'Ruoli segreti: di notte si agisce, di giorno si vota. Dai 4 in su.', ['societa'], ['multi'], openPaeseLobby),
    G('borgo', 'Borgo Chiacchiere', '🏘️', 'linear-gradient(135deg,#bfe3f7,#f2c94c)', 'Il gestionale 3D: costruisci il tuo rione e completate insieme il borgo.', ['gestionali'], ['multi'], () => openBorgo()),
    G('valdoria', 'Valdorìa Online', '⚔️', 'linear-gradient(135deg,#e3d6ff,#b9a3f0)', 'Gioco di ruolo online a carte. La prima volta può metterci un minuto.', ['online'], ['multi'], () => window.open('https://valdoria-1.onrender.com', '_blank', 'noopener'), { author: 'Kamy', ext: true }),
  ];
}
// 🎯 missioni del giorno: 3 piccole cose, +10 💎 l'una. Tutte e 3 = un giorno per il trofeo «Missioni» (7, 14, 30 giorni: bonus).
const MISSIONI = {
  chat: ['💬', 'Scrivi un messaggio in chat', () => { S.tab = 'chat'; render(); }],
  notizia: ['🗞️', 'Di\' la tua su una notizia', () => openNotizie()],
  sfida_giorno: ['🗓️', 'Fai una sfida di oggi', () => { S.tab = 'giochi'; S.extraView = 'giochi'; S.gameCat = 'oggi'; render(); }],
  gioco_giorno: ['🎲', 'Gioca al gioco del giorno', () => { S.tab = 'giochi'; S.extraView = 'giochi'; S.gameCat = 'home'; render(); }],
  utilita: ['🧰', 'Prova un\'utilità', () => { S.tab = 'giochi'; S.extraView = 'utilita'; render(); }],
  skin: ['🎨', 'Prova gratis una skin', () => openNegozio('skin')],
  invita: ['👋', 'Manda il link d\'invito a un amico', () => apriSezione('cerchia', '.inv-social')],
  proposta: ['📮', 'Manda un\'idea o una proposta', () => openProposte()],
  cerchia: ['🏠', 'Crea una cerchia nuova', () => { S.tab = 'amici'; render(); }],
};
const missioneInfo = (id) => { if (id.startsWith('gioca:')) { const c = CATS.find((x) => x[0] === id.slice(6)); return [c?.[1] || '🎮', `Gioca a un gioco: ${c?.[2] || 'qualsiasi'}`, () => { S.tab = 'giochi'; S.extraView = 'giochi'; S.gameCat = id.slice(6); render(); }]; } return MISSIONI[id] || ['🎯', id, () => {}]; };
async function missioni(segna = null) {
  const { data, error } = await sb.rpc('missioni_oggi', { p_segna: segna }); if (error || !data) return null;
  if (data.gemme > 0) toast(`🎯 Missione fatta! +${data.gemme} 💎`, 3000);
  if (data.bonus > 0) setTimeout(() => toast(`🏆 ${data.giorni} giorni di missioni: +${data.bonus} 💎 bonus!`, 4500), 1500);
  if (data.gemme > 0 || data.bonus > 0) setTimeout(() => checkTrofei(), 2500);
  data.day = todayRome(); S.missioni = data; document.querySelectorAll('.mis-box').forEach((b) => disegnaMissioni(b)); return data;
}
// se le missioni non sono caricate (o sono di ieri, app rimasta aperta) chiedo comunque al server: decide lui se vale
const segnaMissione = (id) => { const m = S.missioni; if (!m || m.day !== todayRome() || (m.ids.includes(id) && !m.fatte.includes(id))) missioni(id); };
async function missioniCard(box) { box.classList.add('mis-box'); if (!S.missioni || S.missioni.day !== todayRome()) { await missioni(); if (S.missioni) S.missioni.day = todayRome(); } disegnaMissioni(box); }
function disegnaMissioni(box) {
  const m = S.missioni; if (!m?.ids) return box.replaceChildren();
  const n = m.fatte.length, tot = m.ids.length, giorni = m.giorni || 0, meta = giorni < 7 ? 7 : giorni < 14 ? 14 : 30;
  box.replaceChildren(h('div', { class: 'card mis' + (m.completo ? ' fatto' : '') },
    h('div', { class: 'mis-top' }, h('h2', {}, '🎯 Missioni di oggi'), h('span', { class: 'mis-n' }, `${n}/${tot}`)),
    m.ids.map((id) => { const [e, t, vai] = missioneInfo(id), ok = m.fatte.includes(id);
      return h('button', { class: 'mis-r' + (ok ? ' ok' : ''), onclick: () => { if (!ok) vai(); } }, h('span', { class: 'mis-e' }, ok ? '✅' : e), h('span', { class: 'mis-t' }, t), h('span', { class: 'mis-g' }, ok ? 'fatto' : '+10 💎')); }),
    h('div', { class: 'mis-bar' }, h('i', { style: `width:${Math.min(100, (giorni / meta) * 100)}%` })),
    h('small', { class: 'mis-sub' }, m.completo ? `🎉 Fatte tutte! Giorni completati: ${giorni}. ${giorni < 30 ? `Al trofeo dei ${meta} giorni ne mancano ${meta - giorni}.` : 'Trofeo d\'oro raggiunto 🥇'}`
      : `Fai tutte e 3 le missioni: ${giorni}/${meta} giorni per il trofeo 🎯 (bonus a 7, 14 e 30 giorni)`)));
}
function playGame(g) {
  try { const r = JSON.parse(localStorage.getItem('recent-games') || '[]').filter((x) => x !== g.id); r.unshift(g.id); localStorage.setItem('recent-games', JSON.stringify(r.slice(0, 10))); } catch {}
  sb.rpc('gioca', { p_circle: S.circleId, p_game: g.id }).then(() => {});
  (g.cat || []).forEach((c) => segnaMissione('gioca:' + c)); // 🎯 missione "gioca a un gioco di questa categoria"
  g.open();
  // 🎵 i giochi senza una musica loro suonano la stessa musichetta della loro card sul Muro (Kamy, 21 dic)
  import('./muro-audio.js?v=263').then((m) => m.musicaGioco(g.id, { haGiaMusica: g.id === 'mahjong' && S.me?.look?.skin_mahjong === 'porcellana' })).catch(() => {});
}
// avviso discreto in alto: non sposta mai nessuno da dove si trova (partite, chat…)
function avvisoNovita() {
  const v = new Set(JSON.parse(localStorage.getItem('muro-visti') || '[]')), g = gameCatalog().filter((x) => isNuovo(x) && !v.has('novita:' + x.id)).sort((a, b) => new Date(b.nuovo) - new Date(a.nuovo))[0]; if (!g) return;
  postaAgg('novita:' + g.id, g.ico, `Nuovo gioco: ${g.name}`, g.desc, { apri: 'gioco:' + g.id });
}
function haNovita() { if (GIOCO) return false; try { const v = new Set(JSON.parse(localStorage.getItem('muro-visti') || '[]')); return gameCatalog().some((g) => isNuovo(g) && !v.has('novita:' + g.id)); } catch { return false; } }
const isNuovo = (g) => g.nuovo && Date.now() - new Date(g.nuovo) < 21 * 864e5;
// ⭐ i miei giochi: quelli che uno si tiene in cima alla Home dei giochi (idea di Kamy, 23 dic). Salvati sull'account, copia sul telefono per averli subito
const PREF_MAX = 10;
const prefLetti = () => { if (!S.prefGiochi) { try { S.prefGiochi = JSON.parse(localStorage.getItem('giochi-pref-' + S.me.id) || '[]'); } catch { S.prefGiochi = []; } } return S.prefGiochi; };
const prefCopia = (l) => { S.prefGiochi = l; try { localStorage.setItem('giochi-pref-' + S.me.id, JSON.stringify(l)); } catch {} };
async function prefCarica() { // dal server una volta per apertura; true se è cambiato qualcosa
  if (S.prefOk) return false; S.prefOk = true;
  const prima = JSON.stringify(prefLetti()), { data, error } = await sb.from('giochi_preferiti').select('giochi').eq('user_id', S.me.id).maybeSingle();
  if (error) { S.prefOk = false; return false; }
  if (!S.prefToccati && data) prefCopia(data.giochi); return JSON.stringify(prefLetti()) !== prima;
}
let prefTimer = 0;
function prefCambia(id) {
  const l = [...prefLetti()], i = l.indexOf(id);
  if (i >= 0) l.splice(i, 1); else { if (l.length >= PREF_MAX) { toast(`Massimo ${PREF_MAX} giochi preferiti: togline uno prima 🙂`); return null; } l.push(id); }
  prefCopia(l); S.prefToccati = true; navigator.vibrate?.(10); clearTimeout(prefTimer);
  prefTimer = setTimeout(async () => { const { error } = await sb.from('giochi_preferiti').upsert({ user_id: S.me.id, giochi: prefLetti(), aggiornato: new Date().toISOString() }); if (error) toast('Preferiti salvati solo su questo telefono: riprova con internet'); }, 600);
  return i < 0;
}
function stellina(g) { // ☆/⭐ accanto a ogni gioco nelle liste
  const b = h('button', { class: 'gr-stella', onclick: (e) => { e.stopPropagation(); const si = prefCambia(g.id); if (si === null) return; segna(); toast(si ? `⭐ ${g.name} è tra i tuoi giochi` : `${g.name} tolto dai tuoi giochi`); } });
  const segna = () => { const on = prefLetti().includes(g.id); b.textContent = on ? '⭐' : '☆'; b.classList.toggle('on', on); b.setAttribute('aria-label', on ? 'Togli dai miei giochi' : 'Metti tra i miei giochi'); };
  segna(); return b;
}
function scegliPreferiti(fine) {
  const all = gameCatalog(), conta = h('p', { class: 'muted small', style: 'margin:0 0 10px' }), voci = [];
  const agg = () => { const l = prefLetti(); conta.textContent = `Tocca i giochi che vuoi in cima (${l.length} su ${PREF_MAX}). Escono nell'ordine in cui li scegli.`; voci.forEach(([g, el, n]) => { const i = l.indexOf(g.id); el.classList.toggle('on', i >= 0); n.textContent = i >= 0 ? i + 1 : ''; }); };
  const griglia = h('div', { class: 'gt-row pf-gr' }, all.map((g) => { const n = h('i', { class: 'pf-n' }), el = h('button', { class: 'gt pf-v', onclick: () => { if (prefCambia(g.id) !== null) agg(); } }, h('div', { class: 'gt-ico', style: `background:${g.bg}` }, g.ico, n), h('b', {}, g.name)); voci.push([g, el, n]); return el; }));
  agg();
  openSheet(h('div', {}, h('h2', { style: 'margin:0 0 4px' }, '⭐ I miei giochi'), conta, griglia, h('button', { class: 'btn block pf-ok', onclick: () => { closeSheet(); fine(); } }, '✓ Fatto')));
}
function mieiGiochi(box, all, infoOf) {
  const disegna = () => { const l = prefLetti().map((id) => all.find((g) => g.id === id)).filter(Boolean), apri = () => scegliPreferiti(disegna);
    box.replaceChildren(l.length
      ? h('div', { class: 'card ghome' }, h('div', { class: 'row', style: 'align-items:center' }, h('h3', { style: 'margin:0;flex:1' }, '⭐ I miei giochi'), h('button', { class: 'linkbtn small', onclick: apri }, 'Modifica ›')),
        h('div', { class: 'gt-row', style: 'margin-top:10px' }, l.map((g) => gameTile(g, infoOf(g))), l.length < 5 ? h('button', { class: 'gt', onclick: apri }, h('div', { class: 'gt-ico pf-piu' }, '＋'), h('b', {}, 'Aggiungi')) : null))
      : h('button', { class: 'card ghome pf-vuoto', onclick: apri }, h('span', {}, '⭐'), h('div', {}, h('b', {}, 'Scegli i tuoi giochi preferiti'), h('small', { class: 'muted' }, 'Li trovi sempre qui, in cima')), h('i', {}, '›'))); };
  disegna(); prefCarica().then((c) => c && box.isConnected && disegna());
}
function gameTile(g, info = {}) {
  return h('button', { class: 'gt', onclick: () => playGame(g) },
    h('div', { class: 'gt-ico', style: `background:${g.bg}` }, g.ico, info.badge ? h('i', { class: 'gt-badge' }, info.badge) : isNuovo(g) ? h('i', { class: 'gt-new' }, 'NUOVO') : null),
    h('b', {}, g.name), info.sub ? h('small', {}, info.sub) : null);
}
function gameRow(g, info = {}) {
  return h('div', { class: 'card gr-row', onclick: () => playGame(g) },
    h('div', { class: 'gico', style: `background:${g.bg}` }, g.ico),
    h('div', { style: 'flex:1;min-width:0' }, h('h3', { style: 'margin:0' }, g.name, isNuovo(g) ? h('span', { class: 'gt-new inline' }, 'NUOVO') : null), h('div', { class: 'muted small' }, g.desc),
      h('div', { class: 'gr-tags' }, g.mode.includes('solo') ? h('span', {}, '👤 da solo') : null, g.mode.includes('multi') ? h('span', {}, '👥 amici') : null, info.lead ? h('span', { class: 'lead' }, info.lead) : null), credit(g.author)),
    stellina(g),
    h('span', { class: 'btn small' + (g.ext ? ' ghost' : '') }, info.badge || (g.ext ? 'Apri ↗' : 'Gioca')));
}
async function tabGiochi(root) {
  const view = S.extraView || 'giochi';
  const seg = h('div', { class: 'seg three' }, [['giochi', '🎮 Giochi'], ['storie', '📚 Storie'], ['utilita', '🧰 Utilità']].map(([k, l]) =>
    h('button', { class: view === k ? 'on' : '', onclick: () => { S.extraView = k; render(); } }, l)));
  root.append(seg);
  if (view === 'utilita') return tabUtilita(root);
  if (view === 'storie') return tabStorie(root);
  const cat = S.gameCat || 'home', mode = S.gameMode || 'tutti', all = gameCatalog(), ids = [...S.members.keys()];
  const gcats = h('div', { class: 'gcats' }, CATS.map(([k, ico, l]) => h('button', { class: 'gcat' + (cat === k ? ' on' : ''), onclick: () => { S.gameCat = k; S.gameQ = ''; render(); } }, h('span', {}, ico), l)));
  // 🔎 cerca un gioco per nome (anche senza accenti, anche un pezzo di parola o di descrizione)
  const norm = (t) => (t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const ris = h('div', { class: 'g-ris' }), corpo = h('div', { class: 'g-corpo' });
  const cerca = h('input', { class: 'g-cerca', type: 'search', placeholder: '🔎 Cerca un gioco…', value: S.gameQ || '', enterkeyhint: 'search' });
  const filtra = () => {
    const q = norm(cerca.value.trim()); S.gameQ = cerca.value;
    corpo.hidden = !!q;
    if (!q) return ris.replaceChildren();
    const trovati = all.filter((g) => norm(g.name).includes(q) || norm(g.desc).includes(q) || (g.author && norm(g.author).includes(q)))
      .sort((a, b) => (norm(b.name).startsWith(q) ? 1 : 0) - (norm(a.name).startsWith(q) ? 1 : 0));
    ris.replaceChildren(trovati.length ? h('div', {}, h('p', { class: 'muted small', style: 'margin:2px 4px 8px' }, `${trovati.length} ${trovati.length === 1 ? 'gioco trovato' : 'giochi trovati'}`), trovati.map((g) => gameRow(g, {})))
      : h('p', { class: 'muted center' }, 'Nessun gioco con questo nome 🤔'));
  };
  cerca.addEventListener('input', filtra);
  root.append(cerca, gcats, ris, corpo); requestAnimationFrame(() => { const on = gcats.querySelector('.on'); if (on) gcats.scrollLeft = on.offsetLeft - 16; });
  if (S.gameQ) { filtra(); setTimeout(() => cerca.focus(), 0); }
  root = corpo;
  // dati comuni: record, turni in attesa
  const progKeys = all.filter((g) => g.prog).map((g) => g.prog);
  const [{ data: prog }, badges] = await Promise.all([
    sb.from('game_progress').select('user_id,game,level').in('game', progKeys).in('user_id', ids),
    Promise.all(all.map((g) => (g.badge ? g.badge().catch(() => 0) : 0))),
  ]);
  const info = (g, i) => {
    const rows = (prog || []).filter((p) => p.game === g.prog).sort((a, b) => b.level - a.level), mine = rows.find((p) => p.user_id === S.me.id), top = rows[0];
    return { badge: badges[i] ? `👉 ${badges[i]}` : mine && g.unit ? g.unit(mine.level) : null, sub: badges[i] ? 'tocca a te' : null, lead: top && g.unit ? `🏆 ${person(top.user_id).username} ${g.unit(top.level).replace('🏆 ', '')}` : null };
  };
  const infoOf = (g) => info(g, all.indexOf(g));
  if (cat === 'home') {
    const pf = h('div'); root.append(pf); mieiGiochi(pf, all, infoOf); // ⭐ prima di tutto i miei giochi
    const mp = h('div'); root.append(mp); miePartite(mp); // 🎲 le tue partite aperte, in cima
    // 🔥 i più giocati oggi nella cerchia; se sono meno di 5, si completa con quelli giocati di recente
    const { data: plays } = await sb.from('game_plays').select('game,n,user_id').eq('circle_id', S.circleId).eq('day', todayRome());
    const tot = {}; (plays || []).forEach((p) => (tot[p.game] = (tot[p.game] || 0) + p.n));
    const hot = Object.entries(tot).sort((a, b) => b[1] - a[1]).map(([id]) => all.find((g) => g.id === id)).filter(Boolean).slice(0, 5);
    let recent = []; try { recent = JSON.parse(localStorage.getItem('recent-games') || '[]').map((id) => all.find((g) => g.id === id)).filter((g) => g && !hot.includes(g)); } catch {}
    const SUGG = ['grotta', 'astro', 'scacchi', 'borgo', 'parola-inf', 'conquista'].map((id) => all.find((g) => g.id === id));
    const top = [...hot, ...recent, ...SUGG.filter((g) => !hot.includes(g) && !recent.includes(g))].slice(0, 5);
    root.append(ggCard());
    root.append(h('div', { class: 'card ghome' }, h('h3', { style: 'margin:0 0 10px' }, hot.length ? '🔥 I più giocati oggi' : recent.length ? '🕘 Giocati di recente' : '✨ Da provare'),
      top.length ? h('div', { class: 'gt-row' }, top.map((g) => { const i = infoOf(g); return gameTile(g, { ...i, sub: i.sub || (tot[g.id] ? `${tot[g.id]} partite oggi` : recent.includes(g) ? 'di recente' : 'da provare') }); }))
        : h('p', { class: 'muted small', style: 'margin:0' }, 'Ancora nessuna partita oggi: inizia tu!')));
    // sfide del giorno in breve
    const { data: sc } = await sb.from('game_scores').select('user_id,game').eq('day', todayRome()).eq('user_id', S.me.id);
    const doneK = new Set((sc || []).map((x) => x.game)), dKey = { parola: 'parola', riflessi: 'riflessi', 'ponti-oggi': 'ponti', 'sudoku-oggi': 'sudoku', 'puzzle-oggi': 'puzzle' };
    const daily = all.filter((g) => g.cat.includes('oggi'));
    root.append(h('div', { class: 'card ghome' }, h('div', { class: 'row', style: 'align-items:center' }, h('h3', { style: 'margin:0;flex:1' }, '🗓️ Sfide di oggi'), h('button', { class: 'linkbtn small', onclick: () => { S.gameCat = 'oggi'; render(); } }, 'Classifiche ›')),
      h('div', { class: 'gt-row', style: 'margin-top:10px' }, daily.map((g) => gameTile(g, { badge: doneK.has(dKey[g.id]) ? '✓' : null, sub: doneK.has(dKey[g.id]) ? 'fatto' : 'da fare' })))));
    // sfoglia per categoria
    root.append(h('div', { class: 'card ghome' }, h('h3', { style: 'margin:0 0 10px' }, '📚 Sfoglia'),
      h('div', { class: 'gbrowse' }, CATS.filter(([k]) => !['home', 'oggi', 'novita', 'tutti'].includes(k)).map(([k, ico, l]) => { const n = all.filter((g) => g.cat.includes(k)).length;
        return h('button', { class: 'gb-tile gb-' + k, onclick: () => { S.gameCat = k; render(); } }, h('span', {}, ico), h('b', {}, l), h('small', {}, `${n} ${n === 1 ? 'gioco' : 'giochi'}`)); }),
        h('button', { class: 'gb-tile gb-solo', onclick: () => { S.gameCat = 'tutti'; S.gameMode = 'solo'; render(); } }, h('span', {}, '👤'), h('b', {}, 'Da solo'), h('small', {}, 'anche contro il computer')),
        h('button', { class: 'gb-tile gb-multi', onclick: () => { S.gameCat = 'tutti'; S.gameMode = 'multi'; render(); } }, h('span', {}, '👥'), h('b', {}, 'Con gli amici'), h('small', {}, 'sfide e partite insieme')))));
    root.append(proposteCard());
    return;
  }
  if (cat === 'oggi') { root.append(ggCard()); return sfideOggi(root); }
  if (cat === 'novita') {
    const nuovi = all.filter((g) => g.nuovo && Date.now() - new Date(g.nuovo) < 45 * 864e5).sort((a, b) => new Date(b.nuovo) - new Date(a.nuovo));
    root.append(h('div', { class: 'card hero' }, h('h2', {}, '✨ Novità'), h('p', { style: 'margin:0' }, 'Gli ultimi giochi arrivati in Chiacchiere, dal più nuovo.')));
    if (!nuovi.length) root.append(h('p', { class: 'muted center' }, 'Niente di nuovo nell\'ultimo mese: arriva presto qualcosa!'));
    nuovi.forEach((g) => root.append(h('div', { class: 'g-nuovo' }, h('small', {}, '🆕 ' + new Date(g.nuovo).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })), gameRow(g, infoOf(g)))));
    root.append(proposteCard()); return;
  }
  root.append(h('div', { class: 'gmodes' }, MODES.map(([k, l]) => h('button', { class: 'chip' + (mode === k ? ' on' : ''), onclick: () => { S.gameMode = k; render(); } }, l))));
  const list = all.filter((g) => (cat === 'tutti' || g.cat.includes(cat)) && (mode === 'tutti' || g.mode.includes(mode)) && !(cat !== 'oggi' && g.cat.length === 1 && g.cat[0] === 'oggi'));
  if (!list.length) root.append(h('p', { class: 'muted center' }, 'Nessun gioco qui con questo filtro.'));
  list.forEach((g) => root.append(gameRow(g, infoOf(g))));
  root.append(proposteCard());
}
// 🎲 Le mie partite: tutte le partite aperte (tavolo, scacchi, biliardo), con "tocca a te", da quanto sono ferme,
// e i tasti per entrare, uscire o chiudere quelle ferme da più di 2 giorni.
const TAV_NOMI = { domanda: ['🗯️', 'Ma che domanda xe?'], trivial: ['❓', 'Trivial Trieste'], conquista: ['🗺️', 'Conquista'], affari: ['🏠', 'Affari a Trieste'], delitto: ['🔎', 'Delitto in Villa'], navale: ['🚢', 'Battaglia navale'], ludo: ['🎲', 'Non t\'arrabbiare'], dama: ['⚪', 'Dama'], forza: ['🔴', 'Quattro in fila'], carcarso: ['🏰', 'Carcarso'] , pollaio: ['🐔', 'Pollaio de Trieste']};
async function miePartite(box) {
  const me = S.me.id, ora = Date.now();
  const [b, c, p] = await Promise.all([
    sb.from('board_games').select('id,circle_id,kind,players,accepted,status,turn,state,updated_at,created_by').contains('players', [me]).in('status', ['invito', 'in_corso']).order('updated_at', { ascending: false }).limit(30),
    sb.from('chess_games').select('id,circle_id,white,black,accepted,status,moves,last_move_at,created_at').or(`white.cs.{${me}},black.cs.{${me}}`).in('status', ['invito', 'in_corso']).limit(20),
    sb.from('pool_games').select('id,circle_id,team1,team2,accepted,status,state,turn_started_at,created_at').or(`team1.cs.{${me}},team2.cs.{${me}}`).in('status', ['invito', 'in_corso']).limit(20)]);
  const L = [];
  (b.data || []).forEach((g) => { const [e, n] = TAV_NOMI[g.kind] || ['🎲', g.state?._nome || 'Gioco da tavolo']; const usciti = g.state?.abbandoni || [];
    if (usciti.includes(me)) return;
    L.push({ tipo: 'tavolo', id: g.id, cid: g.circle_id, e, n, altri: g.players.filter((x) => x !== me && !usciti.includes(x)), invito: g.status === 'invito' && !(g.accepted || []).includes(me), aspetta: g.status === 'invito', tocca: g.status === 'in_corso' ? g.turn : null, ultima: g.updated_at, raw: g }); });
  (c.data || []).forEach((g) => { const ply = (g.moves || []).length, team = ply % 2 === 0 ? g.white : g.black;
    L.push({ tipo: 'scacchi', id: g.id, cid: g.circle_id, e: '♟️', n: 'Scacchi', altri: [...g.white, ...g.black].filter((x) => x !== me), invito: g.status === 'invito' && !(g.accepted || []).includes(me), aspetta: g.status === 'invito', tocca: g.status === 'in_corso' ? team[Math.floor(ply / 2) % team.length] : null, ultima: g.last_move_at || g.created_at }); });
  (p.data || []).forEach((g) => { const t = g.state?.turn === 2 ? 2 : 1, team = t === 1 ? g.team1 : g.team2;
    L.push({ tipo: 'biliardo', id: g.id, cid: g.circle_id, e: '🎱', n: 'Biliardo', altri: [...g.team1, ...g.team2].filter((x) => x !== me), invito: g.status === 'invito' && !(g.accepted || []).includes(me), aspetta: g.status === 'invito', tocca: g.status === 'in_corso' ? team[(g.state?.v?.[t - 1] || 0) % team.length] : null, ultima: g.turn_started_at || g.created_at }); });
  if (!L.length) return box.replaceChildren();
  // giocatori di altre cerchie: prendo i loro nomi
  const mancano = [...new Set(L.flatMap((q) => [...q.altri, q.tocca]).filter((x) => x && !String(x).startsWith('bot:') && !S.members.has(x) && !S.altri?.has(x)))];
  if (mancano.length) { const { data } = await sb.from('profiles').select('id,username,avatar,color,title,look').in('id', mancano); S.altri ||= new Map(); (data || []).forEach((x) => S.altri.set(x.id, x)); }
  L.sort((x, y) => (y.tocca === me || y.invito) - (x.tocca === me || x.invito) || new Date(y.ultima) - new Date(x.ultima));
  const nome = (id) => (String(id).startsWith('bot:') ? '🤖' : person(id).username);
  const ferma = (q) => { const ore = (ora - new Date(q.ultima)) / 36e5; return ore >= 48 ? `ferma da ${Math.floor(ore / 24)} giorni` : ore >= 20 ? 'ferma da ieri' : null; };
  const apri = async (q) => { if (q.cid && q.cid !== S.circleId && S.circles.some((x) => x.id === q.cid)) await openCircle(q.cid); // la partita è in un'altra cerchia: ci passo
    if (q.tipo === 'tavolo') openBoard(q.id); else if (q.tipo === 'scacchi') openChessGame(q.id); else openPoolGame({ mode: 'online', id: q.id }); };
  const opzioni = (q) => {
    const vecchia = ora - new Date(q.ultima) > 48 * 3600e3;
    openSheet(h('div', {}, h('h2', {}, `${q.e} ${q.n}`), h('p', { class: 'muted' }, q.altri.length ? 'Con ' + q.altri.map(nome).join(', ') : ''),
      h('button', { class: 'btn block', onclick: () => { closeSheet(); apri(q); } }, '▶️ Entra nella partita'),
      q.tipo === 'tavolo' && q.raw.status === 'in_corso' ? h('button', { class: 'btn block ghost', style: 'margin-top:8px', onclick: () => { closeSheet(); apri(q); setTimeout(() => toast('Per uscire: tocca ⋯ in alto a destra → 🚪 Esci dalla partita', 4500), 600); } }, '🚪 Voglio uscire') : null,
      q.tipo !== 'tavolo' && q.tocca ? h('p', { class: 'muted small' }, 'Negli scacchi e nel biliardo per uscire si usa 🏳️ Abbandona dentro la partita.') : null,
      vecchia ? h('button', { class: 'btn block plain', style: 'margin-top:8px;color:#c0392b', onclick: async () => {
        closeSheet(); if (!(await askConfirm('Chiudere la partita ferma?', 'Nessuno muove da più di 2 giorni: si chiude per tutti, senza vincitore.', 'Chiudi partita'))) return;
        const { error } = await sb.rpc('partita_chiudi_ferma', { p_tipo: q.tipo, p_game: q.id }); if (error) return toast(errMsg(error)); toast('Partita chiusa 🗑️'); miePartite(box);
      } }, '🗑️ Chiudi la partita ferma') : h('p', { class: 'muted small', style: 'margin-top:8px' }, 'Le partite ferme da più di 2 giorni le può chiudere chiunque ci gioca.'),
      h('button', { class: 'btn block plain', style: 'margin-top:4px', onclick: closeSheet }, 'Chiudi')));
  };
  const miei = L.filter((q) => q.tocca === me || q.invito).length;
  box.replaceChildren(h('div', { class: 'mp' }, h('div', { class: 'mp-tit' }, h('b', {}, '🎲 Le tue partite'), h('small', {}, miei ? `👉 tocca a te in ${miei}` : `${L.length} aperte`)),
    h('div', { class: 'mp-lista' }, L.map((q) => { const mio = q.tocca === me, f = ferma(q);
      return h('div', { class: 'mp-c' + (mio || q.invito ? ' mio' : '') + (f && f !== 'ferma da ieri' ? ' vecchia' : ''), onclick: () => apri(q) },
        h('div', { class: 'mp-top' }, h('span', { class: 'mp-e' }, q.e), h('button', { class: 'mp-opz', 'aria-label': 'Opzioni', onclick: (e) => { e.stopPropagation(); opzioni(q); } }, '⋯')),
        h('b', {}, q.n), h('small', { class: 'mp-con' }, q.altri.length ? 'con ' + q.altri.slice(0, 3).map(nome).join(', ') + (q.altri.length > 3 ? '…' : '') : ''),
        h('span', { class: 'mp-st' }, q.invito ? '📩 Ti hanno invitato' : q.aspetta ? '⏳ Aspetta le risposte' : mio ? '👉 Tocca a te!' : `⏳ Tocca a ${nome(q.tocca)}`),
        f ? h('small', { class: 'mp-f' }, '💤 ' + f) : null);
    }))));
}
function proposteCard() {
  return h('div', { class: 'card game-card', onclick: openProposte }, h('div', { class: 'gico' }, '📮'),
    h('div', { style: 'flex:1' }, h('h3', { style: 'margin:0' }, 'Hai fatto un gioco o un\'app?'),
      h('div', { class: 'muted small' }, 'Mandacelo! Se funziona lo aggiungiamo a Chiacchiere per tutti. Anche solo un\'idea va bene.')),
    h('span', { class: 'btn small ghost' }, 'Proponi'));
}
// 🗓️ sfide del giorno con le classifiche complete
async function sfideOggi(root) {
  const today = todayRome(), ids = [...S.members.keys()];
  const { data } = await sb.from('game_scores').select('user_id,game,score').eq('day', today).in('user_id', ids);
  const scores = data || [];
  root.append(h('div', { class: 'card hero' }, h('h2', {}, '🗓️ Sfide di oggi'),
    h('p', { style: 'margin:0' }, 'Ogni giorno una sfida nuova, uguale per tutti. Il primo tentativo conta per la classifica!')));
  const open = { parola: gameParola, puzzle: openPuzzleDaily, sudoku: openSudokuDaily, ponti: openPontiDaily, riflessi: gameRiflessi };
  const gid = { parola: 'parola', puzzle: 'puzzle-oggi', sudoku: 'sudoku-oggi', ponti: 'ponti-oggi', riflessi: 'riflessi' };
  for (const [key, g] of Object.entries(GAMES)) {
    const mine = scores.find((s) => s.user_id === S.me.id && s.game === key);
    const board = scores.filter((s) => s.game === key).sort((a, b) => a.score - b.score);
    root.append(h('div', { class: 'card' },
      h('div', { class: 'game-card', onclick: () => playGame({ id: gid[key], open: open[key] }) },
        h('div', { class: 'gico' }, g.ico),
        h('div', { style: 'flex:1' }, h('h3', { style: 'margin:0' }, g.name), h('div', { class: 'muted small' }, g.desc), credit(g.author)),
        mine ? h('span', { class: 'done-tag' }, '✓ ' + g.unit(mine.score)) : h('span', { class: 'btn small' }, 'Gioca')),
      board.length ? h('div', { style: 'margin-top:12px' }, board.map((s, i) => {
        const w = person(s.user_id);
        return h('div', { class: 'rank' }, h('div', { class: 'pos' }, ['🥇', '🥈', '🥉'][i] || i + 1), avatarEl(w, 'sm'),
          h('div', { style: 'flex:1;font-weight:700' }, w.username), h('div', { class: 'muted' }, g.unit(s.score)));
      })) : h('p', { class: 'muted small', style: 'margin:10px 0 0' }, 'Nessuno ha ancora giocato oggi.')));
  }
}

/* ============ UTILITÀ ============ */
// uscita programmata delle utilità nuove (localStorage.anteprima = 1 per vederle prima)
const USCITE = { compleanni: '2026-12-06T15:00:00+01:00', spese: '2026-12-05T19:37:00+01:00', liste: '2026-12-06T12:24:00+01:00', ruota: '2026-12-06T15:00:00+01:00' };
// 🗂️ Planogramma: in prova, lo vedono solo Nico e Andrea (il collaudatore). Per aprirlo a tutti: togliere il controllo nella card.
const PLG_CHI = ['895ac390-572e-494f-996a-1c00b23acb95', '317b2167-24ee-49c1-b2d7-58f85389ce18'];
const uscita = (k) => !USCITE[k] || Date.now() >= Date.parse(USCITE[k]) || !!localStorage.getItem('anteprima');
function tabUtilita(root) {
  root.addEventListener('click', (e) => { const c = e.target.closest('.game-card'); if (c && !/Proponi|qualcos/.test(c.textContent)) segnaMissione('utilita'); });
  const polls = h('div', { id: 'polls' }, h('p', { class: 'muted small' }, 'Carico…'));
  const nextEv = h('div', { class: 'small muted' }, 'Eventi, chi partecipa e collegamento al calendario del telefono.');
  const calCard = h('div', { class: 'card game-card cal-entry', onclick: () => openCalendario() }, h('div', { class: 'gico', style: 'background:linear-gradient(135deg,#fff3e0,#ffb74d)' }, '📅'),
    h('div', { style: 'flex:1;min-width:0' }, h('h3', { style: 'margin:0' }, 'Calendario della cerchia'), nextEv, credit()),
    h('span', { class: 'btn small' }, 'Apri'));
  nextEvent().then((e) => { if (e) fill(nextEv, h('b', {}, '🔜 ' + e.title), ' · ' + new Date(e.starts_at).toLocaleString('it-IT', { weekday: 'short', day: 'numeric', month: 'short', ...(e.all_day ? {} : { hour: '2-digit', minute: '2-digit' }) })); });
  const spInfo = h('div', { class: 'muted small' }, 'Chi ha pagato cosa e chi deve quanto a chi. Conti separati per le gite.');
  sb.from('spese').select('payer,amount_cents,split').eq('circle_id', S.circleId).limit(1000).then(({ data }) => { if (!data?.length) return; let m = 0; for (const x of data) { if (x.payer === S.me.id) m += x.amount_cents; m -= x.split[S.me.id] || 0; }
    fill(spInfo, m > 0 ? h('b', { style: 'color:#1f9d55' }, `Ti devono ${(m / 100).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' })}`) : m < 0 ? h('b', { style: 'color:#d9534f' }, `Devi ${(-m / 100).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' })}`) : '👌 Sei in pari'); });
  const ntzInfo = h('div', { class: 'muted small' }, 'Le notizie di oggi e quelle dei giorni prima, con i commenti della cerchia.');
  if (S.notizie?.[0]) fill(ntzInfo, h('b', {}, (S.notizie[0].emoji || '📰') + ' ' + S.notizie[0].titolo));
  const ntzCard = !notizieOn() ? '' : h('div', { class: 'card game-card util-new', onclick: () => openNotizie() }, h('div', { class: 'gico', style: 'background:linear-gradient(135deg,#f7f1e3,#c9b48a)' }, '📰'),
    h('div', { style: 'flex:1;min-width:0' }, h('h3', { style: 'margin:0' }, 'Notiziario Chiacchiere'), ntzInfo, h('div', { class: 'credit by' }, '💡 idea di Andrea')),
    h('span', { class: 'btn small' }, 'Leggi'));
  root.append(ntzCard, calCard,
    !uscita('spese') ? '' : h('div', { class: 'card game-card util-new', onclick: openSpese }, h('div', { class: 'gico', style: 'background:linear-gradient(135deg,#d7f7e3,#4cc77f)' }, '💸'),
      h('div', { style: 'flex:1;min-width:0' }, h('h3', { style: 'margin:0' }, 'Spese di gruppo'), spInfo, credit()),
      h('span', { class: 'btn small' }, 'Apri')),
    h('div', { class: 'card game-card util-new', onclick: () => openTurni() }, h('div', { class: 'gico', style: 'background:linear-gradient(135deg,#e0f2ff,#7cc4f5)' }, '🧹'),
      h('div', { style: 'flex:1;min-width:0' }, h('h3', { style: 'margin:0' }, 'Turni'), h('div', { class: 'muted small' }, 'I piatti, il cane, chi guida: l\'app tiene il giro e avvisa chi è di turno.'), credit()),
      h('span', { class: 'btn small' }, 'Apri')),
    !uscita('liste') ? '' : h('div', { class: 'card game-card util-new', onclick: () => openListe() }, h('div', { class: 'gico', style: 'background:linear-gradient(135deg,#fff4c2,#ffcc4d)' }, '📝'),
      h('div', { style: 'flex:1;min-width:0' }, h('h3', { style: 'margin:0' }, 'Liste condivise'), h('div', { class: 'muted small' }, 'La spesa, chi porta cosa alla grigliata, la valigia: si spunta insieme in tempo reale.'), credit()),
      h('span', { class: 'btn small' }, 'Apri')),
    h('div', { class: 'card game-card util-new', onclick: () => apriCoppa(() => render()) }, h('div', { class: 'gico', style: 'background:linear-gradient(135deg,#ffd76a,#e0901a)' }, '🏆'),
      h('div', { style: 'flex:1;min-width:0' }, h('h3', { style: 'margin:0' }, 'Coppa della cerchia'), h('div', { class: 'muted small' }, 'Il capo crea la coppa, ogni giorno si vota uno della cerchia: chi ha più voti la vince.'), credit()),
      h('span', { class: 'btn small' }, 'Apri')),
    !PLG_CHI.includes(S.me?.id) ? '' : h('div', { class: 'card game-card util-new', onclick: () => import('./planogramma.js?v=263').then((m) => m.apriPlanogramma({ uid: S.me.id })) }, h('div', { class: 'gico', style: 'background:linear-gradient(135deg,#e8eef6,#1d3b5e)' }, '🗂️'),
      h('div', { style: 'flex:1;min-width:0' }, h('h3', { style: 'margin:0' }, 'Planogramma distributore'), h('div', { class: 'muted small' }, 'Il foglio dei ripiani con prodotti e prezzi: lo compili e lo scarichi in PDF.'), h('div', { class: 'credit' }, '🔒 in prova: lo vedete solo Nico e Andrea')),
      h('span', { class: 'btn small' }, 'Apri')),
    h('div', { class: 'card game-card', onclick: () => import('./audiolibri.js?v=263').then((m) => m.apriAudiolibri({ toast })) }, h('div', { class: 'gico', style: 'background:linear-gradient(135deg,#5b3fa8,#1e2b66)' }, '🎧'),
      h('div', { style: 'flex:1;min-width:0' }, h('h3', { style: 'margin:0' }, 'Audiolibri'), h('div', { class: 'muted small' }, 'Ascolta i tuoi audiolibri anche a schermo spento, col timer per addormentarti. Restano solo sul telefono.'), credit()),
      h('span', { class: 'btn small' }, 'Apri')),
    h('div', { class: 'card santa-card', onclick: openSanta }, h('div', { class: 'santa-card-ico' }, '🎅'),
      h('div', { style: 'flex:1' }, h('h3', { style: 'margin:0' }, 'Babbo Natale segreto'),
        h('div', { class: 'small' }, 'Estrazione segreta, budget e idee regalo su Amazon.'), credit(null, true)),
      h('span', { class: 'btn small white' }, 'Apri')),
    h('div', { class: 'card' }, h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, '📊 Sondaggi'),
      h('button', { class: 'btn small', onclick: newPoll }, '➕ Nuovo')),
      h('p', { class: 'muted small', style: 'margin:4px 0 0' }, 'Dove andiamo stasera? Pizza o sushi? Decidete insieme.'), credit(), h('div', { style: 'height:8px' }), polls),
    h('div', { class: 'card game-card', onclick: openFilesList }, h('div', { class: 'gico', style: 'background:linear-gradient(135deg,#e3f2fd,#90caf9)' }, '📁'),
      h('div', { style: 'flex:1' }, h('h3', { style: 'margin:0' }, 'File della cerchia'), h('div', { class: 'muted small' }, 'Tutti i documenti mandati in chat, in un posto solo.'), credit()),
      h('span', { class: 'btn small' }, 'Apri')),
    h('div', { class: 'card game-card', onclick: openTornei }, h('div', { class: 'gico', style: 'background:linear-gradient(135deg,#d6f5d6,#8fd18f)' }, '⚽'),
      h('div', { style: 'flex:1' }, h('h3', { style: 'margin:0' }, 'Torneo di calcio balilla'), h('div', { class: 'muted small' }, 'Iscrizioni, coppie portiere + attaccante, girone all\'italiana e finale.'), credit()),
      h('span', { class: 'btn small' }, 'Apri')),
    uscita('ruota') ? h('div', { class: 'card game-card util-new', onclick: openRuota }, h('div', { class: 'gico', style: 'background:conic-gradient(#ff6b6b,#ffd43b,#69db7c,#4dabf7,#b197fc,#ff6b6b)' }, '🎡'),
      h('div', { style: 'flex:1;min-width:0' }, h('h3', { style: 'margin:0' }, 'Ruota della decisione'), h('div', { class: 'muted small' }, 'Chi paga, chi guida, cosa si mangia, dove si va: decide la ruota!'), credit()),
      h('span', { class: 'btn small' }, 'Gira'))
    : h('div', { class: 'card game-card', onclick: chiPaga }, h('div', { class: 'gico' }, '🎲'),
      h('div', { style: 'flex:1' }, h('h3', { style: 'margin:0' }, 'Chi paga?'), h('div', { class: 'muted small' }, 'Estrae a sorte qualcuno della cerchia. Niente discussioni!'), credit()),
      h('span', { class: 'btn small' }, 'Estrai')),
    // 🎬 Diario Film: app esterna di Ciuchino, si apre nel suo sito
    h('div', { class: 'card game-card', onclick: () => window.open('https://diario-film.pages.dev/', '_blank', 'noopener') }, h('div', { class: 'gico', style: 'background:linear-gradient(135deg,#ffe0e6,#ff8fa3)' }, '🎬'),
      h('div', { style: 'flex:1' }, h('h3', { style: 'margin:0' }, 'Diario Film'), h('div', { class: 'muted small' }, 'Ma che film guardiamo oggi? Segna film e serie che hai visto, dai i voti e tieni la lista di quelli da vedere.'), credit('Ciuchino')),
      h('span', { class: 'btn small ghost' }, 'Apri ↗')),
    // 📄 PDF-Mix: app esterna di Ciuchino (tutto nel browser, i file non partono), si apre nel suo sito
    h('div', { class: 'card game-card util-new', onclick: () => window.open('https://pdf-mix.pages.dev/', '_blank', 'noopener') }, h('div', { class: 'gico', style: 'background:linear-gradient(135deg,#e3f0ff,#6fa8ff)' }, '📄'),
      h('div', { style: 'flex:1' }, h('h3', { style: 'margin:0' }, 'PDF-Mix'), h('div', { class: 'muted small' }, 'Unisci, riordina, ruota e firma i tuoi PDF, con la filigrana. Tutto sul telefono: i file non vengono caricati da nessuna parte.'), credit('Ciuchino')),
      h('span', { class: 'btn small ghost' }, 'Apri ↗')),
    h('div', { class: 'card game-card', onclick: openProposte }, h('div', { class: 'gico' }, '📮'),
      h('div', { style: 'flex:1' }, h('h3', { style: 'margin:0' }, 'Ti serve qualcos\'altro?'), h('div', { class: 'muted small' }, 'Proponi un\'utilità o mandaci la tua app: la aggiungiamo per tutti.')),
      h('span', { class: 'btn small ghost' }, 'Proponi')));
  loadPolls(polls);
}

async function loadPolls(box) {
  if (!box) return;
  const { data, error } = await sb.from('polls').select('*, poll_votes(user_id,option)').eq('circle_id', S.circleId).order('created_at', { ascending: false }).limit(20);
  if (error) return box.replaceChildren(h('p', { class: 'error' }, errMsg(error)));
  if (!data.length) return box.replaceChildren(h('p', { class: 'muted small', style: 'margin:0' }, 'Nessun sondaggio. Creane uno!'));
  box.replaceChildren(...data.map(pollCard));
}
function pollCard(p) {
  const votes = p.poll_votes || [], tot = votes.length;
  const mine = votes.find((v) => v.user_id === S.me.id)?.option;
  const author = person(p.user_id);
  return h('div', { class: 'poll' },
    h('div', { class: 'row' }, h('b', { style: 'flex:1' }, p.question), p.closed ? h('span', { class: 'muted small' }, '🔒 chiuso') : null),
    h('div', { class: 'muted small', style: 'margin-bottom:6px' }, `di ${author.username} · ${tot} ${tot === 1 ? 'voto' : 'voti'}`),
    p.options.map((o, i) => {
      const n = votes.filter((v) => v.option === i).length, pct = tot ? Math.round((n / tot) * 100) : 0;
      const voters = votes.filter((v) => v.option === i).map((v) => person(v.user_id).avatar).join('');
      return h('button', { class: 'poll-opt' + (mine === i ? ' on' : ''), disabled: p.closed, onclick: async () => {
        const { error } = await sb.from('poll_votes').upsert({ poll_id: p.id, user_id: S.me.id, option: i });
        if (error) return toast(errMsg(error));
        afterPollChange();
      } }, h('span', { class: 'bar', style: `width:${pct}%` }), h('span', { class: 'lbl' }, o), h('span', { class: 'cnt' }, voters, ` ${pct}%`));
    }),
    h('button', { class: 'linkbtn small', onclick: () => sharePoll(p) }, '📤 Condividi'),
    p.user_id === S.me.id && !p.closed ? h('button', { class: 'linkbtn small', onclick: async () => {
      await sb.from('polls').update({ closed: true }).eq('id', p.id); afterPollChange();
    } }, 'Chiudi sondaggio') : null);
}
async function shareTopic(p) {
  const link = `${inviteLink(circle().invite_code)}&argomento=${p.id}`;
  const who = person(p.user_id).username;
  const text = `🔥 L'argomento di oggi su Chiacchiere, lanciato da ${who}:\n«${(p.body || '📷 foto').slice(0, 200)}»\n${p.polls ? '📊 C\'è anche un sondaggio!\n' : ''}\nDì la tua 👇`;
  if (navigator.share) { try { await navigator.share({ title: 'Argomento di oggi', text, url: link }); } catch {} }
  else { await navigator.clipboard.writeText(`${text}\n${link}`); toast('Link copiato! Incollalo su WhatsApp 👍'); }
}

// anteprima dell'argomento per chi arriva dal link (anche senza account)
async function topicPreviewCard(postId, code, mode) {
  const { data } = await sb.rpc('topic_preview', { p_post: postId, p_code: code });
  const t = data?.[0];
  if (!t) return null;
  const img = t.image_path ? sb.storage.from('foto').getPublicUrl(t.image_path).data.publicUrl : null;
  const poll = t.poll_id ? await pollPreviewCard(t.poll_id, code, mode) : null;
  if (poll) poll.style.cssText = 'margin:12px 0 0;box-shadow:none;background:rgba(255,255,255,.96);color:var(--ink)';
  return h('div', { class: 'card topic', style: 'margin-bottom:14px' },
    h('div', { class: 'topic-head' }, h('span', {}, `🔥 Argomento ${dayLabel(t.day) === 'Oggi' ? 'di oggi' : 'del giorno'}`)),
    h('div', { class: 'post-head' }, avatarEl({ avatar: t.avatar, color: t.color }),
      h('div', {}, h('div', { class: 'name' }, t.author), h('div', { class: 'muted small' }, `in «${t.circle_name}»`))),
    t.body ? h('div', { class: 'post-body' }, t.body) : null,
    img ? h('img', { class: 'post-img', src: img, alt: '' }) : null,
    poll,
    h('p', { style: 'margin:12px 0 0;font-weight:700' }, `💬 ${t.replies} ${t.replies === 1 ? 'risposta' : 'risposte'} · ${t.reactions} reazioni — ` +
      (mode === 'new' ? 'crea il profilo qui sotto per leggerle e dire la tua!' : 'accedi per leggerle e dire la tua!')));
}

async function sharePoll(p) {
  const link = `${inviteLink(circle().invite_code)}&sondaggio=${p.id}`;
  const text = `📊 ${p.question}\n${p.options.map((o) => '▫️ ' + o).join('\n')}\n\nVota qui 👇`;
  if (navigator.share) { try { await navigator.share({ title: 'Sondaggio', text, url: link }); } catch {} }
  else { await navigator.clipboard.writeText(`${text}\n${link}`); toast('Link copiato! Incollalo su WhatsApp 👍'); }
}

// anteprima del sondaggio per chi arriva dal link (anche senza account)
async function pollPreviewCard(pollId, code, mode) {
  const { data } = await sb.rpc('poll_preview', { p_poll: pollId, p_code: code });
  const p = data?.[0];
  if (!p) return null;
  let chosen = JSON.parse(localStorage.getItem('votoPendente') || 'null')?.option;
  const opts = h('div');
  const draw = () => opts.replaceChildren(...p.options.map((o, i) => {
    const n = p.counts[i] || 0, tot = p.total + (chosen != null ? 1 : 0);
    const mineN = n + (chosen === i ? 1 : 0), pct = tot ? Math.round((mineN / tot) * 100) : 0;
    return h('button', { type: 'button', class: 'poll-opt' + (chosen === i ? ' on' : ''), disabled: p.closed, onclick: () => {
      chosen = i; localStorage.setItem('votoPendente', JSON.stringify({ poll: pollId, option: i })); draw();
    } }, h('span', { class: 'bar', style: `width:${pct}%` }), h('span', { class: 'lbl' }, o), h('span', { class: 'cnt' }, `${pct}%`));
  }));
  draw();
  return h('div', { class: 'card', style: 'margin-bottom:14px' },
    h('div', { class: 'muted small' }, `📊 Sondaggio di ${p.author} · ${p.total} ${p.total === 1 ? 'voto' : 'voti'}`),
    h('h2', { style: 'margin:6px 0 10px' }, p.question), opts,
    h('p', { class: 'small', style: 'margin:8px 0 0;font-weight:700;color:var(--brand-dark)' },
      p.closed ? 'Questo sondaggio è chiuso.' : mode === 'new' ? '👆 Scegli, poi crea il profilo qui sotto: il tuo voto conta subito!' : '👆 Scegli, poi accedi: il tuo voto conta subito!'));
}

function newPoll() {
  const q = h('input', { class: 'input', maxlength: 200, placeholder: 'es. Dove andiamo sabato?' });
  const opts = h('div', { class: 'stack' });
  const addOpt = (v = '') => { if (opts.children.length < 6) opts.append(h('input', { class: 'input', maxlength: 60, placeholder: `Opzione ${opts.children.length + 1}`, value: v })); };
  addOpt(); addOpt();
  const err = h('div', { class: 'error' });
  openSheet(h('form', { onsubmit: async (e) => {
    e.preventDefault();
    const options = [...opts.querySelectorAll('input')].map((x) => x.value.trim()).filter(Boolean);
    if (q.value.trim().length < 2) return (err.textContent = 'Scrivi la domanda.');
    if (options.length < 2) return (err.textContent = 'Servono almeno 2 opzioni.');
    const { error } = await sb.from('polls').insert({ circle_id: S.circleId, user_id: S.me.id, question: q.value.trim(), options });
    if (error) return (err.textContent = errMsg(error));
    closeSheet(); toast('Sondaggio creato! 📊');
    sb.from('messages').insert({ circle_id: S.circleId, user_id: S.me.id, body: `📊 Nuovo sondaggio: «${q.value.trim()}» — vota in Extra → Utilità!` }).then(() => {});
    loadPolls(document.getElementById('polls'));
  } },
    h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, '📊 Nuovo sondaggio'), h('button', { class: 'btn plain', type: 'button', onclick: closeSheet }, '✕')),
    h('div', { class: 'field', style: 'margin-top:12px' }, h('label', {}, 'Domanda'), q),
    h('div', { class: 'field' }, h('label', {}, 'Opzioni'), opts,
      h('button', { class: 'linkbtn', type: 'button', onclick: () => addOpt() }, '➕ Aggiungi opzione')),
    err, h('button', { class: 'btn block' }, 'Crea sondaggio')));
}

function chiPaga() {
  const people = [...S.members.values()];
  const chosen = new Set(people.map((p) => p.id));
  const stage = h('div', { class: 'wheel' }, '🎲');
  const list = h('div', { class: 'row wrap', style: 'justify-content:center;margin:12px 0' }, people.map((p) => {
    const b = h('button', { class: 'chip on', type: 'button', onclick: () => {
      chosen.has(p.id) ? chosen.delete(p.id) : chosen.add(p.id); b.classList.toggle('on');
    } }, `${p.avatar} ${p.username}`);
    return b;
  }));
  const go = h('button', { class: 'btn block', onclick: () => {
    const pool = people.filter((p) => chosen.has(p.id));
    if (pool.length < 2) return toast('Scegli almeno 2 persone');
    go.disabled = true; let i = 0, steps = 18 + Math.floor(Math.random() * pool.length);
    const tick = () => {
      const p = pool[i++ % pool.length];
      stage.replaceChildren(h('div', { style: 'font-size:64px' }, p.avatar), h('div', { style: 'font-size:1.3rem;font-weight:700' }, p.username));
      if (i < steps) return setTimeout(tick, 60 + i * 12);
      stage.classList.add('win'); go.disabled = false; go.textContent = 'Estrai di nuovo';
      share.style.display = '';
      share.onclick = async () => {
        const { error } = await sb.from('messages').insert({ circle_id: S.circleId, user_id: S.me.id, body: `🎲 Estrazione «Chi paga?»: tocca a ${p.username}! ${p.avatar}💸` });
        toast(error ? errMsg(error) : 'Mandato in chat 😈');
      };
    };
    stage.classList.remove('win'); share.style.display = 'none'; tick();
  } }, '🎲 Estrai');
  const share = h('button', { class: 'btn ghost block', style: 'margin-top:10px;display:none' }, '💬 Manda il verdetto in chat');
  openSheet(h('div', {}, h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, '🎲 Chi paga?'), h('button', { class: 'btn plain', onclick: closeSheet }, '✕')),
    h('p', { class: 'muted small' }, 'Tocca i nomi per togliere chi non c\'è.'), list, stage, go, share));
}

/* ============ BABBO NATALE SEGRETO ============ */
const fill = (el, ...kids) => el.replaceChildren(...kids.flat().filter((k) => k != null && k !== false));
const amazonLink = (q, lo, hi) => `https://www.amazon.it/s?k=${encodeURIComponent(q || 'idee regalo')}&rh=p_36%3A${lo * 100}-${hi * 100}`;
const daysTo = (d) => Math.ceil((Date.parse(d + 'T12:00:00') - Date.now()) / 864e5);

const AMZ_RE = /^https:\/\/([a-z0-9-]+\.)*(amazon\.[a-z.]+|amzn\.(eu|to|com|it))(\/|$)/i;
// pagina "condividi" di Amazon: il link è spesso dentro un testo, lo tiro fuori
const pickUrl = (t) => (String(t).match(/https:\/\/\S+/) || [''])[0].replace(/[)\].,]+$/, '');
function wishEditor(ev, me, onSaved) {
  const wish = h('textarea', { class: 'input', maxlength: 500, placeholder: 'es. Libri gialli, cose per il caffè, niente calzini 😅' });
  wish.value = me?.wishlist || '';
  const links = [0, 1].map((i) => { const x = h('input', { class: 'input', type: 'url', inputmode: 'url', placeholder: `🔗 Link Amazon ${i + 1} (facoltativo)` }); x.value = me?.wish_links?.[i] || ''; return x; });
  return h('div', { class: 'stack' },
    h('label', { style: 'margin-top:6px' }, '💭 Cosa ti piacerebbe ricevere?'),
    h('p', { class: 'muted small', style: 'margin:0' }, 'Indizi per chi ti farà il regalo. Tutto facoltativo.'),
    wish, ...links,
    h('p', { class: 'muted small', style: 'margin:0' }, 'Su Amazon apri il prodotto → tocca Condividi → Copia link, poi incollalo qui.'),
    h('button', { class: 'btn small', onclick: async () => {
      const urls = links.map((x) => pickUrl(x.value.trim())).filter(Boolean);
      const bad = urls.find((u) => !AMZ_RE.test(u));
      if (links.some((x) => x.value.trim() && !pickUrl(x.value.trim())) || bad) return toast('Incolla un link di Amazon (inizia con https://)', 3500);
      const { error } = await sb.from('santa_participants').update({ wishlist: wish.value.trim() || null, wish_links: urls }).eq('event_id', ev.id).eq('user_id', S.me.id);
      if (error) return toast(errMsg(error));
      toast('Desideri salvati 🎁'); onSaved?.();
    } }, 'Salva desideri'));
}

async function openSanta() {
  const box = h('div', {}, h('p', { class: 'muted center' }, 'Carico…'));
  openSheet(h('div', {}, h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, '🎅 Babbo Natale segreto'),
    h('button', { class: 'btn plain', onclick: closeSheet }, '✕')), box));
  await renderSanta(box);
}

async function renderSanta(box) {
  const { data: ev } = await sb.from('santa_events').select('*').eq('circle_id', S.circleId).maybeSingle();
  if (!ev) return fill(box, santaCreate(box));
  const [{ data: parts }, { data: mine }] = await Promise.all([
    sb.from('santa_participants').select('*').eq('event_id', ev.id).order('joined_at'),
    sb.from('santa_assignments').select('receiver').eq('event_id', ev.id).maybeSingle(),
  ]);
  const me = (parts || []).find((p) => p.user_id === S.me.id);
  const owner = ev.owner === S.me.id;
  const lo = Math.max(1, Math.round(ev.budget * 2 / 3)), hi = ev.budget;
  const info = h('div', { class: 'santa-info' },
    h('span', { class: 'pill' }, `💶 Budget ${ev.budget} €`),
    ev.exchange_date ? h('span', { class: 'pill' }, `📅 ${new Date(ev.exchange_date + 'T12:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}${daysTo(ev.exchange_date) >= 0 ? ` · tra ${daysTo(ev.exchange_date)} giorni` : ''}`) : null,
    h('span', { class: 'pill' }, `👑 ${person(ev.owner).username}`));
  const note = ev.note ? h('p', { class: 'santa-note' }, ev.note) : null;
  const avatars = h('div', { class: 'row wrap', style: 'gap:6px' }, (parts || []).map((p) => h('div', { class: 'santa-who' + (p.bought ? ' done' : '') }, avatarEl(person(p.user_id), 'sm'), person(p.user_id).username, p.bought && ev.status === 'estratto' ? ' 🎁' : '')));
  const inviteBtn = h('button', { class: 'btn ghost block', onclick: async () => {
    const link = inviteLink(circle().invite_code) + '&apri=santa';
    const text = `🎅 Facciamo il Babbo Natale segreto! Budget ${ev.budget} €. Entra e dimmi se partecipi:`;
    if (navigator.share) { try { await navigator.share({ title: 'Babbo Natale segreto', text, url: link }); } catch {} }
    else { await navigator.clipboard.writeText(`${text} ${link}`); toast('Link copiato! Incollalo su WhatsApp 👍'); }
  } }, '📤 Invita gli amici a partecipare');

  if (ev.status === 'aperto') {
    const part = me
      ? h('div', { class: 'stack' },
          h('div', { class: 'done-tag', style: 'display:inline-block' }, '✓ Partecipi'),
          wishEditor(ev, me, () => renderSanta(box)),
          h('div', { class: 'row' }, h('div', { class: 'spacer' }),
            h('button', { class: 'linkbtn small', onclick: async () => {
              if (!(await askConfirm('Non partecipi più?', 'Puoi sempre rientrare finché non si fa l\'estrazione.', 'Sì, mi ritiro'))) return openSanta();
              await sb.from('santa_participants').delete().eq('event_id', ev.id).eq('user_id', S.me.id); openSanta();
            } }, 'Mi ritiro')))
      : h('div', { class: 'card center', style: 'background:#fff7f0;box-shadow:none' },
          h('p', { style: 'font-weight:700;font-size:1.1rem' }, 'Partecipi anche tu? 🎄'),
          h('button', { class: 'btn block', onclick: async () => {
            const { error } = await sb.from('santa_participants').insert({ event_id: ev.id, user_id: S.me.id });
            if (error) return toast(errMsg(error));
            toast('Sei dentro! 🎅'); renderSanta(box);
          } }, '🎅 Sì, partecipo!'));
    const n = (parts || []).length;
    fill(box, h('div', { class: 'santa-hero' }, h('div', { class: 'santa-big' }, '🎄'), h('b', {}, 'Iscrizioni aperte'),
        h('div', { class: 'small' }, `${n} ${n === 1 ? 'partecipante' : 'partecipanti'} finora`)),
      info, note, avatars, h('div', { style: 'margin-top:14px' }, part),
      h('div', { style: 'margin-top:14px' }, inviteBtn),
      owner ? h('div', { class: 'stack', style: 'margin-top:14px' },
        h('button', { class: 'btn block', disabled: n < 3, onclick: async () => {
          if (!(await askConfirm('🎲 Fare l\'estrazione?', `Partecipano in ${n}. Dopo non si potrà più entrare né uscire.`, 'Estrai!'))) return openSanta();
          const { error } = await sb.rpc('santa_draw', { e: ev.id });
          if (error) { toast(errMsg(error)); return openSanta(); }
          sb.from('messages').insert({ circle_id: S.circleId, user_id: S.me.id, body: '🎅 Estrazione fatta! Andate in Extra → Utilità → Babbo Natale segreto per scoprire a chi fate il regalo 🤫' }).then(() => {});
          toast('Estrazione fatta! 🎉'); openSanta();
        } }, n < 3 ? `🎲 Estrai (servono almeno 3 persone)` : `🎲 Estrai gli abbinamenti (${n})`),
        h('button', { class: 'linkbtn small', onclick: async () => {
          if (!(await askConfirm('Annullare il Babbo Natale segreto?', 'Si cancellano iscrizioni e desideri.', 'Sì, annulla'))) return openSanta();
          await sb.from('santa_events').delete().eq('id', ev.id); toast('Evento annullato'); openSanta();
        } }, 'Annulla l\'evento')) : null);
    return;
  }

  // ESTRAZIONE FATTA
  const bought = (parts || []).filter((p) => p.bought).length;
  const progress = h('p', { class: 'muted small center', style: 'margin:10px 0 0' }, `🎁 ${bought} su ${(parts || []).length} hanno già il regalo`);
  if (!me || !mine) {
    fill(box, h('div', { class: 'santa-hero' }, h('div', { class: 'santa-big' }, '🎅'), h('b', {}, 'Estrazione già fatta'),
      h('div', { class: 'small' }, 'Quest\'anno non partecipi, ma puoi fare il tifo!')), info, avatars, progress);
    return;
  }
  const rec = person(mine.receiver);
  const recP = (parts || []).find((p) => p.user_id === mine.receiver);
  const recWish = recP?.wishlist;
  const recLinks = (recP?.wish_links || []).filter((u) => AMZ_RE.test(u));
  const q = h('input', { class: 'input', placeholder: 'Cosa cerchi? es. tazza, libro, gioco…', value: '' });
  q.value = recWish ? recWish.split(/[,.\n]/)[0].trim().slice(0, 40) : '';
  const go = (term) => window.open(amazonLink(term, lo, hi), '_blank', 'noopener');
  fill(box, 
    h('div', { class: 'santa-hero secret' }, h('div', { class: 'small' }, '🤫 Shhh… devi fare il regalo a'),
      avatarEl(rec, 'big'), h('div', { class: 'santa-name' }, rec.username)),
    recWish ? h('div', { class: 'santa-note' }, h('b', {}, `💭 ${rec.username} desidera: `), recWish) : null,
    recLinks.length ? h('div', { class: 'stack', style: 'margin-bottom:10px' }, recLinks.map((u, i) =>
      h('a', { class: 'btn block amz', href: u, target: '_blank', rel: 'noopener noreferrer' }, `🎁 Desiderio ${i + 1}: vedi su Amazon`))) : null,
    !recWish && !recLinks.length ? h('p', { class: 'muted small center' }, `${rec.username} non ha lasciato indizi (per ora): vai d'istinto!`) : null,
    info,
    h('div', { class: 'card', style: 'margin-top:14px;box-shadow:none;background:#fff7f0' },
      h('h3', {}, `🔎 Idee tra ${lo} € e ${hi} €`),
      h('form', { class: 'row', onsubmit: (e) => { e.preventDefault(); go(q.value.trim()); } }, q, h('button', { class: 'btn small' }, 'Cerca')),
      h('div', { class: 'row wrap', style: 'margin-top:10px;gap:6px' },
        ['idee regalo', 'regalo per lei', 'regalo per lui', 'gadget divertenti', 'gioco da tavolo', 'kit caffè'].map((t) =>
          h('button', { class: 'chip on', type: 'button', onclick: () => go(t) }, t))),
      h('p', { class: 'muted small', style: 'margin:10px 0 0' }, 'Si apre Amazon con i prezzi già filtrati.')),
    h('button', { class: 'btn block' + (me.bought ? ' ghost' : ''), style: 'margin-top:12px', onclick: async () => {
      const { error } = await sb.from('santa_participants').update({ bought: !me.bought }).eq('event_id', ev.id).eq('user_id', S.me.id);
      if (error) return toast(errMsg(error));
      toast(me.bought ? 'Ok, ancora da comprare' : 'Grande! Regalo pronto 🎁'); renderSanta(box);
    } }, me.bought ? '✓ Regalo comprato (tocca per annullare)' : '🎁 Ho comprato il regalo'),
    progress,
    h('details', { class: 'card', style: 'margin-top:14px;box-shadow:none;background:#fff7f0' },
      h('summary', { style: 'font-weight:700;cursor:pointer' }, '💭 I tuoi desideri (indizi per il tuo Babbo Natale)'),
      wishEditor(ev, me, () => renderSanta(box))));
}

function santaCreate(box) {
  let budget = 30;
  const budgets = h('div', { class: 'row wrap', style: 'gap:6px' }, [10, 20, 30, 50].map((b) => {
    const el = h('button', { type: 'button', class: 'chip' + (b === budget ? ' on' : ''), onclick: () => {
      budget = b; custom.value = ''; budgets.querySelectorAll('.chip').forEach((x) => x.classList.remove('on')); el.classList.add('on');
    } }, `${b} €`);
    return el;
  }));
  const custom = h('input', { class: 'input', type: 'number', min: 5, max: 500, placeholder: 'Altro importo €', style: 'margin-top:8px',
    oninput: () => { budgets.querySelectorAll('.chip').forEach((x) => x.classList.remove('on')); budget = +custom.value || 0; } });
  const date = h('input', { class: 'input', type: 'date', value: `${new Date().getFullYear()}-12-24` });
  const note = h('input', { class: 'input', maxlength: 300, placeholder: 'es. Scambio dei regali alla cena di Natale 🎄' });
  const err = h('div', { class: 'error' });
  return h('div', {},
    h('div', { class: 'santa-hero' }, h('div', { class: 'santa-big' }, '🎅🎁'),
      h('b', {}, 'Come funziona'),
      h('div', { class: 'small', style: 'text-align:left;margin-top:6px' },
        '1. Crei l\'evento e scegli il budget', h('br'), '2. Gli amici della cerchia dicono se partecipano', h('br'),
        '3. Fai l\'estrazione: ognuno scopre in segreto a chi fare il regalo', h('br'), '4. L\'app ti suggerisce idee su Amazon nel budget')),
    h('form', { style: 'margin-top:14px', onsubmit: async (e) => {
      e.preventDefault(); err.textContent = '';
      if (budget < 5 || budget > 500) return (err.textContent = 'Scegli un budget tra 5 e 500 €');
      const { data, error } = await sb.from('santa_events').insert({ circle_id: S.circleId, owner: S.me.id, budget, exchange_date: date.value || null, note: note.value.trim() || null }).select('id').single();
      if (error) return (err.textContent = errMsg(error));
      await sb.from('santa_participants').insert({ event_id: data.id, user_id: S.me.id });
      sb.from('messages').insert({ circle_id: S.circleId, user_id: S.me.id, body: `🎅 Ho organizzato il Babbo Natale segreto! Budget ${budget} €. Partecipate? Extra → Utilità → Babbo Natale segreto` }).then(() => {});
      toast('Evento creato! 🎄'); renderSanta(box);
    } },
      h('div', { class: 'field' }, h('label', {}, '💶 Budget a testa'), budgets, custom),
      h('div', { class: 'field' }, h('label', {}, '📅 Giorno dello scambio'), date),
      h('div', { class: 'field' }, h('label', {}, '📝 Nota (facoltativa)'), note),
      err, h('button', { class: 'btn block' }, '🎄 Crea il Babbo Natale segreto')));
}

/* --- Posta delle proposte --- */
const STATUS = { 'nuova': ['📨', 'Ricevuta'], 'in valutazione': ['🔍', 'La stiamo provando'], 'aggiunta': ['🎉', 'Aggiunta all\'app!'], 'non adatta': ['🙏', 'Non adatta per ora'] };
function fileToBase64(f) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(',')[1] || ''); r.onerror = rej; r.readAsDataURL(f); });
}
async function openProposte() {
  let kind = 'gioco';
  const err = h('div', { class: 'error' });
  const title = h('input', { class: 'input', maxlength: 80, placeholder: 'es. Briscola online' });
  const desc = h('textarea', { class: 'input', maxlength: 3000, placeholder: 'Com\'è fatto, come si gioca, cosa ti piacerebbe…' });
  const link = h('input', { class: 'input', type: 'url', maxlength: 500, placeholder: 'https://… (facoltativo)' });
  const files = h('input', { type: 'file', multiple: true, class: 'input', style: 'padding:10px' });
  const kinds = h('div', { class: 'row wrap' }, [['gioco', '🎮 Gioco'], ['app', '🧰 App / utilità'], ['idea', '💡 Idea']].map(([k, l]) => {
    const b = h('button', { type: 'button', class: 'btn small' + (k === kind ? '' : ' ghost'), onclick: () => {
      kind = k; kinds.querySelectorAll('button').forEach((x) => x.classList.add('ghost')); b.classList.remove('ghost');
    } }, l);
    return b;
  }));
  const mine = h('div', {}, h('p', { class: 'muted small' }, 'Carico…'));
  const send = h('button', { class: 'btn block', type: 'submit' }, '📮 Invia proposta');
  const form = h('form', { onsubmit: async (e) => {
    e.preventDefault(); err.textContent = '';
    const fl = [...files.files];
    if (title.value.trim().length < 2) return (err.textContent = 'Dai un nome alla tua proposta.');
    if (fl.length > 3) return (err.textContent = 'Massimo 3 file.');
    const big = fl.find((f) => f.size > 5 * 1024 * 1024);
    if (big) return (err.textContent = `«${big.name}» è più grande di 5 MB. Caricalo su Google Drive e metti il link.`);
    if (link.value && !/^https:\/\//i.test(link.value.trim())) return (err.textContent = 'Il link deve iniziare con https://');
    send.disabled = true; send.textContent = 'Invio…';
    try {
      const { data: sub, error } = await sb.from('submissions').insert({ user_id: S.me.id, kind, title: title.value.trim(),
        description: desc.value.trim() || null, link: link.value.trim() || null }).select('id').single();
      if (error) throw error;
      for (const f of fl) {
        const { error: fe } = await sb.from('submission_files').insert({ submission_id: sub.id, name: f.name, mime: f.type || null, size: f.size, data_base64: await fileToBase64(f) });
        if (fe) throw fe;
      }
      toast('Proposta inviata, grazie! 🙌');
      form.reset(); loadMine();
    } catch (ex) { err.textContent = errMsg(ex); }
    send.disabled = false; send.textContent = '📮 Invia proposta';
  } },
    h('div', { class: 'field' }, h('label', {}, 'Cosa ci mandi?'), kinds),
    h('div', { class: 'field' }, h('label', {}, 'Nome'), title),
    h('div', { class: 'field' }, h('label', {}, 'Descrizione'), desc),
    h('div', { class: 'field' }, h('label', {}, 'File'), files,
      h('p', { class: 'muted small', style: 'margin:6px 0 0' }, 'Fino a 3 file da 5 MB: HTML, ZIP, codice, immagini. Per un APK manda anche il codice sorgente, o un link.')),
    h('div', { class: 'field' }, h('label', {}, 'Link'), link),
    err, send);
  async function loadMine() {
    const { data } = await sb.from('submissions').select('id,kind,title,status,reply,created_at').order('created_at', { ascending: false });
    if (!data?.length) return mine.replaceChildren(h('p', { class: 'muted small' }, 'Non hai ancora mandato niente.'));
    mine.replaceChildren(...data.map((s) => h('div', { class: 'rank', style: 'align-items:flex-start' },
      h('div', { style: 'font-size:22px' }, STATUS[s.status][0]),
      h('div', { style: 'flex:1' }, h('b', {}, s.title), h('div', { class: 'muted small' }, STATUS[s.status][1]),
        s.reply ? h('div', { class: 'comment', style: 'margin-top:6px' }, h('div', { class: 'bubble' }, h('b', {}, 'Risposta'), s.reply)) : null))));
  }
  loadMine();
  openSheet(h('div', {}, h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, '📮 Proponi un gioco o un\'app'),
    h('button', { class: 'btn plain', onclick: closeSheet }, '✕')),
  h('p', { class: 'muted' }, 'Gli diamo un\'occhiata, lo proviamo e, se va, lo aggiungiamo a Chiacchiere per tutti.'),
  form, h('h3', { style: 'margin-top:22px' }, 'Le tue proposte'), mine));
}

async function openTessere() {
  const key = `parole-${S.me.id}`;
  const { data } = await sb.from('game_progress').select('level').eq('user_id', S.me.id).eq('game', 'parole').maybeSingle();
  const level = Math.max(+localStorage.getItem(key) || 1, data?.level || 1);
  const { startTessere } = await import('./tessere.js?v=263');
  startTessere({
    level,
    onWin: async (next) => {
      ggSegna('parole');
      localStorage.setItem(key, next);
      await salvaRecord('parole', next);
    },
    onClose: () => { if (S.tab === 'giochi') render(); },
  });
}

/* ============ 🎁 REGALI: chi propone un'idea realizzata riceve un pacco da scartare ============ */
let giftBusy = false, giftLast = 0;
async function checkGifts() { // 📬 dal 25 dic i regali non saltano più addosso: aspettano nella casella della posta
  if (GIOCO) return;
  if (giftBusy || !S.me || S.solo || Date.now() - giftLast < 20000) return;
  giftLast = Date.now();
  const { data } = await sb.from('gifts').select('*').order('created_at', { ascending: false }).limit(60);
  if (!data) return;
  S.regali = data; aggiornaPosta();
  if (S.tornaPosta) { S.tornaPosta = false; if (postaNuovi() && !document.getElementById('overlay') && document.body.style.overflow !== 'hidden') openPosta(); }
}
/* ============ 📬 CASELLA DELLA POSTA (idea di Kamy, 25 dic 2026) ============ */
// Dentro: i regali (tabella gifts) e gli avvisi dell'app (trofei, lotteria, Momento, novità, inviti a notifiche e impronta), salvati sul telefono.
const postaK = () => 'posta-' + S.me.id;
const postaLocale = () => { try { return JSON.parse(localStorage.getItem(postaK()) || '[]'); } catch { return []; } };
const postaScrivi = (l) => { try { localStorage.setItem(postaK(), JSON.stringify(l.slice(0, 30))); } catch {} };
function postaAgg(k, ico, t, sub, az) { // k uguale = non si ripete
  const l = postaLocale(); if (l.some((x) => x.k === k)) return;
  l.unshift({ k, ico, t, s: sub, az, at: Date.now() }); postaScrivi(l); aggiornaPosta();
}
const regaliChiusi = () => (S.regali || []).filter((g) => !g.opened_at);
const postaNuovi = () => regaliChiusi().length + postaLocale().filter((x) => !x.letto).length;
function postaBtn() {
  const n = S.me && !S.solo ? postaNuovi() : 0;
  return h('button', { class: 'tf-posta' + (n ? ' nuova' : ''), id: 'tf-posta', 'aria-label': n ? `Posta: ${n} cose nuove` : 'Posta', onclick: openPosta }, '📬', n ? h('span', { class: 'cdot' }, n > 9 ? '9+' : n) : null);
}
// 📻 manopolina della radio (idea di Kamy, 26 dic 2026): il motore è in js/radio.js, si carica solo quando serve
var radioM = null; // var: serve già mentre l'app si avvia
async function radioCarica() { if (!radioM) { radioM = await import('./radio.js?v=263'); radioM.initRadio({ sb, h, toast, errMsg, aggiornaBottone: () => document.getElementById('tf-radio')?.replaceWith(radioBtn()) }); } return radioM; }
function apriRadio() { return radioCarica().then((m) => m.apriRadio()).catch(() => toast('La radio ha bisogno di internet')); }
function radioBtn() {
  if (S.solo || !S.me) return h('i', { id: 'tf-radio', hidden: true });
  const r = radioM?.radioStato(), on = r?.accesa;
  return h('button', { class: 'tf-radio' + (on ? ' on' : ''), id: 'tf-radio', 'aria-label': on ? `Radio accesa: ${r.canale}` : 'Radio', onclick: apriRadio }, h('span', { style: `transform:rotate(${on ? -145 + (r.ora + 1) * 290 / r.n : -145}deg)` }));
}
function aggiornaPosta() { document.getElementById('tf-posta')?.replaceWith(postaBtn()); }
function openPosta() {
  const oraFa = (d) => { const m = Math.max(0, Math.round((Date.now() - new Date(d)) / 6e4)); return m < 1 ? 'adesso' : m < 60 ? `${m} min fa` : m < 1440 ? (m < 120 ? '1 ora fa' : `${Math.floor(m / 60)} ore fa`) : m < 2880 ? 'ieri' : `${Math.floor(m / 1440)} giorni fa`; };
  const chiusi = regaliChiusi(), loc = postaLocale(), aperti = (S.regali || []).filter((g) => g.opened_at && Date.now() - new Date(g.opened_at) < 30 * 864e5).slice(0, 15);
  const riga = (nuovo, ico, t, sub, quando, cls, fai) => ({ quando: +new Date(quando), nuovo, el: h('button', { class: `ps-riga ${cls}${nuovo ? ' nuova' : ''}`, onclick: fai }, h('span', { class: 'ps-ico' }, ico), h('span', { class: 'ps-txt' }, h('b', {}, t), h('small', {}, sub), h('i', {}, oraFa(quando))), nuovo ? h('em', {}, cls.includes('dono') ? 'Apri' : '●') : null) });
  const voci = [
    ...chiusi.map((g) => { const votato = g.action?.votato, nat = g.action?.natale;
      return riga(true, nat ? '🎄' : votato ? '🫵' : '🎁', nat ? 'Un pacco di Natale per te!' : votato ? 'Il più votato del giorno' : 'Hai ricevuto un regalo!', votato ? 'Guarda cosa dicono di te' : 'Toccalo per scartarlo', g.created_at, 'dono' + (nat ? ' nat' : ''), () => { closeSheet(); S.tornaPosta = true; setTimeout(() => showGift(g), 250); }); }),
    ...loc.map((x) => riga(!x.letto, x.ico, x.t, x.s, x.at, '', () => { postaScrivi(postaLocale().map((y) => (y.k === x.k ? { ...y, letto: 1 } : y))); aggiornaPosta(); closeSheet(); setTimeout(() => postaApri(x.az), 280); })),
    ...aperti.map((g) => { const v = riga(false, g.emoji || '🎁', g.title, 'Tocca per rileggerlo', g.opened_at, 'letto', () => { const giu = v.el.querySelector('small'); v.el.classList.toggle('esteso'); giu.textContent = v.el.classList.contains('esteso') ? g.message || '' : 'Tocca per rileggerlo'; }); return v; }),
  ].sort((a, b) => b.el.classList.contains('nat') - a.el.classList.contains('nat') || b.nuovo - a.nuovo || b.quando - a.quando);
  const nuoviLoc = loc.some((x) => !x.letto);
  openSheet(h('div', { class: 'posta' }, h('div', { class: 'row', style: 'align-items:center;margin-bottom:10px' }, h('h2', { style: 'margin:0;flex:1' }, '📬 La tua posta'),
    nuoviLoc ? h('button', { class: 'linkbtn small', onclick: () => { postaScrivi(postaLocale().map((y) => ({ ...y, letto: 1 }))); aggiornaPosta(); closeSheet(); setTimeout(openPosta, 260); } }, 'Segna letti') : null, h('button', { class: 'btn plain', onclick: closeSheet, 'aria-label': 'Chiudi' }, '✕')),
    voci.length ? voci.map((v) => v.el) : h('div', { class: 'ps-vuota' }, h('div', {}, '🐦'), h('b', {}, 'Niente posta per ora'), h('small', { class: 'muted' }, 'Regali e avvisi di Chiacchiere arrivano qui'))));
}
function postaApri(az) {
  if (az.f === 'trofei') return trofeiParty(az.nuovi);
  const f = { lotteria: openLotteria, impronta: foglioImpronta, notifiche: foglioNotifiche, gemme25: foglioGemme25, pushPerse: foglioPushPerse, momento: () => openMomento(), muro: () => { S.tab = 'muro'; render(); } }[az.f];
  if (f) f(); else runAction(az);
}
// 🎟️ Lotteria della settimana (idea di Giugiu💜, regole di Kamy): un biglietto a settimana da 20 💎, estrazione la domenica alle 21.
// Si estraggono 5 persone tra chi ha le NOTIFICHE attive (dal 20 dic, Kamy): chi ha il biglietto vince il premio, chi no riceve solo il "peccato!" (lo fa il server, lotteria_estrai).
// Agli altri si mostra solo la classifica dei nomi, senza premi e senza dire chi aveva il biglietto.
const dataLot = (d) => new Date(d).toLocaleString('it-IT', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Rome' });
function classificaLot(nomi) { return h('div', { class: 'lot-class' }, (nomi || []).map((n, i) => h('div', { class: 'lot-riga' }, h('span', {}, ['🥇', '🥈', '🥉', '4°', '5°'][i]), h('b', {}, n)))); }
// 🔔 per la lotteria servono le notifiche: le accendiamo SOLO per la lotteria (le altre restano come erano, o spente se non le avevi mai usate)
const SOLO_LOTTERIA_OFF = ['chat:*', 'gioco:*', 'sfide', 'turno', 'promemoria', 'momento', 'turni', 'eventi', 'amici', 'novita', 'muro', 'regali', 'richiami'];
function chiediNotificheLotteria() {
  return new Promise((fine) => {
    let fatto = false; const chiudi = (v) => { if (fatto) return; fatto = true; closeSheet(); fine(v); };
    openSheet(h('div', { class: 'stack center' }, h('div', { style: 'font-size:56px' }, '🔔'), h('h2', { style: 'margin:0' }, 'Attiva le notifiche'),
      h('p', {}, 'Alla lotteria vengono estratti solo quelli che hanno le notifiche attive, così ti avvisiamo subito se vinci.'),
      h('p', { class: 'muted small' }, 'Ti arriveranno solo quelle della lotteria (e qualche notizia importante). Le altre le puoi accendere quando vuoi dal menu 🔔.'),
      h('button', { class: 'btn block', onclick: async () => {
        const prima = localStorage.getItem('notifiche') === 'si';
        await enablePush();
        if (!(pushSupported() && Notification.permission === 'granted' && localStorage.getItem('notifiche') === 'si')) return; // il toast spiega cosa non va
        const off = await prefNotifiche(); if (!prima && !off.size) await salvaNotifiche(SOLO_LOTTERIA_OFF);
        chiudi(true); } }, '🔔 Attiva (solo lotteria)'),
      h('button', { class: 'btn plain block', onclick: () => chiudi(false) }, 'Non ora')));
  });
}
async function openLotteria() {
  const { data: st, error } = await sb.rpc('lotteria_stato'); if (error || !st) return toast(errMsg(error));
  const manca = () => { const ms = new Date(st.estrazione) - Date.now(); if (ms <= 0) return 'Estrazione in corso…'; const g = Math.floor(ms / 864e5), o = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60; return `Mancano ${g ? g + ' g ' : ''}${o} h ${m} min`; };
  const timer = h('div', { class: 'lot-timer' }, manca()); const iv = setInterval(() => { if (!timer.isConnected) return clearInterval(iv); timer.textContent = manca(); }, 30000);
  const compra = h('button', { class: 'btn block lot-compra', onclick: async () => {
    compra.disabled = true; let { data, error: e } = await sb.rpc('lotteria_compra');
    // 20 dic (Kamy): si estrae solo chi ha le notifiche. Se non le hai, te le facciamo attivare (solo per la lotteria) e poi compri.
    if (e && /NOTIFICHE/.test(e.message || '')) { const ok = await chiediNotificheLotteria(); if (!ok) { openLotteria(); return; } ({ error: e } = await sb.rpc('lotteria_compra')); if (e) return toast(errMsg(e)); if (S.gemme) S.gemme.saldo = (S.gemme.saldo || 0) - 20; toast('🎟️ Biglietto preso! In bocca al lupo'); return openLotteria(); }
    if (e) { compra.disabled = false; return toast(errMsg(e).replace('NOTIFICHE: ', '')); }
    if (S.gemme) S.gemme.saldo = (S.gemme.saldo || 0) - 20; navigator.vibrate?.([30, 40, 30]); giftConfetti(biglietto);
    biglietto.classList.add('preso'); compra.textContent = '✅ Hai il biglietto! In bocca al lupo'; venduti.textContent = `🎟️ ${data.venduti} biglietti presi questa settimana`;
  } }, st.ho ? '✅ Hai il biglietto! In bocca al lupo' : `🎟️ Compra il biglietto · ${st.costo} 💎`);
  if (st.ho) compra.disabled = true;
  const venduti = h('div', { class: 'muted small center' }, `🎟️ ${st.venduti} biglietti presi questa settimana`);
  const biglietto = h('div', { class: 'lot-big' + (st.ho ? ' preso' : '') }, h('div', { class: 'lot-big-t' }, 'LOTTERIA'), h('div', { class: 'lot-big-s' }, 'della settimana'),
    h('div', { class: 'lot-big-d' }, `Estrazione: ${dataLot(st.estrazione)}`), timer);
  openSheet(h('div', { class: 'stack' }, h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, '🎟️ Lotteria'), h('button', { class: 'btn plain', onclick: closeSheet }, '✕')),
    biglietto,
    h('div', { class: 'lot-premi' }, h('b', {}, 'In palio'), ...st.premi.map((p, i) => h('div', {}, `${['🥇', '🥈', '🥉', '4°', '5°'][i]} ${p}`))),
    h('p', { class: 'muted small', style: 'margin:0' }, 'Un biglietto a settimana. L\'estrazione pesca 5 persone tra tutti quelli dell\'app che hanno le 🔔 notifiche attive: se esci e hai il biglietto, il premio è tuo. Se esci e non ce l\'hai… peccato! 😱'),
    compra, venduti,
    st.ultima ? h('div', {}, h('b', {}, `🏆 Ultima estrazione (${dataLot(st.ultima.quando)})`), classificaLot(st.ultima.nomi)) : null));
}
// all'avvio: annuncio della lotteria (una volta) e, dopo ogni estrazione, la classifica dei nomi (una volta)
let lotFatto = false;
async function forseLotteria() {
  if (lotFatto || !S.me || giftBusy || document.querySelector('body > [class$="-root"], .sheet.open, .gf-ov, .slm-ov, .mi-ov')) return;
  lotFatto = true;
  const { data: st } = await sb.rpc('lotteria_stato'); if (!st) return;
  if (st.ultima && +(localStorage.getItem('lot-vista') || 0) < st.ultima.id) {
    localStorage.setItem('lot-vista', st.ultima.id); localStorage.setItem('lot-annuncio', '1');
    return postaAgg('lot:' + st.ultima.id, '🎟️', 'Estrazione della Lotteria!', 'Guarda i 5 fortunati usciti', { f: 'lotteria' });
  }
  if (!localStorage.getItem('lot-annuncio')) {
    localStorage.setItem('lot-annuncio', '1');
    postaAgg('lot-nuova', '🎟️', 'La Lotteria della settimana', `Un biglietto da ${st.costo} 💎, domenica alle 21 si estrae`, { f: 'lotteria' });
  }
}
// 📸 Il Momento: quando scatta e sei nell'app (ma non in un gioco), si apre da solo. Una volta sola per Momento, niente spam.
let momentoAt = 0;
async function forseMomento() {
  if (GIOCO) return;
  if (!S.me || !S.circleId || giftBusy || Date.now() - momentoAt < 60000) return;
  const occupato = () => document.querySelector('body > [class$="-root"], .sheet.open, .gf-ov, .slm-ov, .mi-ov, #overlay, .masc-chat') || /INPUT|TEXTAREA/.test(document.activeElement?.tagName || '');
  if (occupato()) return;
  momentoAt = Date.now();
  try {
    await caricaMomento(); const st = statoMuro(), mo = S.momento?.mo;
    if (!st || !mo || !['rispondi', 'scegli'].includes(st.tipo)) return;
    const k = `mo-auto:${mo.id}:${st.tipo}`;
    if (localStorage.getItem(k) || occupato() || document.hidden) return;
    localStorage.setItem(k, '1'); postaAgg(k, '📸', st.tipo === 'scegli' ? 'Tocca a te scegliere il Momento!' : 'È l\'ora del Momento!', 'Vai a vedere', { f: 'momento' });
  } catch {}
}
setInterval(() => { if (!document.hidden) forseMomento(); }, 2 * 60e3);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { if (S.me && haNovita()) avvisoNovita(); checkGifts(); setTimeout(forseMomento, 2500); if (Date.now() - (S.trofeiAt || 0) > 60000) checkTrofei(); } });
function giftConfetti(layer) {
  const cols = ['#ff5a7a', '#ffd23f', '#4cd964', '#3fd0ff', '#c56bff', '#ff9f3f'];
  for (let i = 0; i < 90; i++) {
    const c = document.createElement('i'); c.className = 'gf-conf';
    const a = Math.random() * Math.PI * 2, d = 140 + Math.random() * 260;
    c.style.cssText = `--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d - 120}px;--r:${Math.random() * 720 - 360}deg;background:${cols[i % cols.length]};animation-delay:${Math.random() * 0.15}s`;
    layer.append(c); setTimeout(() => c.remove(), 1900);
  }
}
// 🎯 dove portano i pulsanti dei regali e i link "?apri=": un solo elenco per tutti.
// Se un regalo chiede qualcosa che questa versione non conosce ancora, ricarico l'app aggiornata e ci arrivo da lì.
const ptCls = (t) => 'ptitle' + ({ Manutentore: ' manu', Ambasciatore: ' amba' }[t] || '');
/* ============ 👋 INVITI: condivisione sui social, premi e traguardi Ambasciatore ============ */
const SOCIAL = [
  ['whatsapp', 'WhatsApp', '💬', '#25d366', (t, u) => `https://wa.me/?text=${encodeURIComponent(t + ' ' + u)}`],
  ['telegram', 'Telegram', '✈️', '#2aabee', (t, u) => `https://t.me/share/url?url=${encodeURIComponent(u)}&text=${encodeURIComponent(t)}`],
  ['instagram', 'Instagram', '📸', 'linear-gradient(45deg,#feda75,#fa7e1e,#d62976,#962fbf,#4f5bd5)', null, 'Link copiato! Su Instagram aggiungilo alla storia con lo sticker «Link» 📸'],
  ['facebook', 'Facebook', '👍', '#1877f2', (t, u) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(u)}`],
  ['x', 'X', '✖️', '#111', (t, u) => `https://x.com/intent/post?text=${encodeURIComponent(t)}&url=${encodeURIComponent(u)}`],
  ['tiktok', 'TikTok', '🎵', 'linear-gradient(135deg,#25f4ee,#111 45%,#111 55%,#fe2c55)', null, 'Link copiato! Su TikTok mettilo in bio o in un commento 🎵'],
];
// 📤 risultato stile Wordle con il link d'invito dentro: chi lo apre si iscrive e finisce dritto nel gioco
async function condividiRisultato(testo, gioco) {
  const c = circle(); if (!c) return;
  segnaMissione('invita'); // anche il risultato condiviso contiene il link d'invito
  const u = `${inviteLink(c.invite_code)}&via=risultato&apri=gioco:${gioco}`, t = `${testo}\n\nRiesci a fare meglio? Sfidami su Chiacchiere 👉`;
  if (navigator.share) { try { await navigator.share({ text: `${t} ${u}` }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(`${t} ${u}`); toast('Copiato! Incollalo su WhatsApp, Instagram o dove vuoi 📋', 3500); } catch { toast('Non riesco a copiare: riprova', 3000); }
}
const TESTO_INVITO = 'Vieni su Chiacchiere, il nostro social con un sacco di giochi! 💬🎮 Entra da qui:';
function condividiInvito(link) {
  const vai = async (id, url, msg) => {
    const u = `${link}&via=${id}`; segnaMissione('invita');
    if (url) { window.open(url(TESTO_INVITO, u), '_blank', 'noopener'); return; }
    if (id === 'altro' && navigator.share) { try { await navigator.share({ title: 'Chiacchiere', text: TESTO_INVITO, url: u }); } catch {} return; }
    try { await navigator.clipboard.writeText(`${TESTO_INVITO} ${u}`); } catch {}
    toast(msg || 'Link copiato! Incollalo dove vuoi 👍', 3500);
  };
  return h('div', { class: 'inv-social' },
    h('div', { class: 'invito-premio' }, h('span', {}, '🎁'), h('div', {}, h('b', {}, '+50 💎 per ogni amico, +30 se torna'), h('small', {}, 'e lui riceve 30 💎 di benvenuto'))),
    h('div', { class: 'inv-grid' }, SOCIAL.map(([id, nome, ico, bg, url, msg]) => h('button', { class: 'inv-s', style: `--sb:${bg}`, onclick: () => vai(id, url, msg) }, h('span', {}, ico), h('small', {}, nome))),
      h('button', { class: 'inv-s', style: '--sb:#8a7aa8', onclick: () => vai(navigator.share ? 'altro' : 'link', null) }, h('span', {}, navigator.share ? '📤' : '🔗'), h('small', {}, navigator.share ? 'Altro' : 'Copia'))));
}
const TRAGUARDI = [[3, '🏅', '+100 💎', 'titolo «Ambasciatore»'], [5, '📣', '+200 💎', 'tema esclusivo «Social»'], [10, '🤳', '+500 💎', 'faccina «Influencer»']];
async function openInviti() {
  const box = h('div', { class: 'inv-pan' }, h('div', { class: 'center muted' }, 'Carico i tuoi inviti…'));
  openSheet(box);
  const { data, error } = await sb.rpc('miei_inviti');
  if (error) { box.replaceChildren(h('p', {}, errMsg(error))); return; }
  const amici = data.amici || [], tornati = amici.filter((a) => a.tornato).length, presi = new Set(data.traguardi || []);
  const next = TRAGUARDI.find(([n]) => tornati < n), prev = [...TRAGUARDI].reverse().find(([n]) => tornati >= n)?.[0] || 0;
  const pct = next ? ((tornati - prev) / (next[0] - prev)) * 100 : 100;
  const VIA = { ...Object.fromEntries(SOCIAL.map(([id, nome, ico]) => [id, ico + ' ' + nome])), risultato: '🏆 risultato condiviso', altro: '📤 condivisione', link: '🔗 link' };
  box.replaceChildren(
    h('div', { class: 'inv-top' }, h('div', { class: 'inv-num' }, h('b', {}, tornati), h('small', {}, tornati === 1 ? 'amico portato' : 'amici portati')),
      h('div', { class: 'inv-top-t' }, h('h2', {}, '👋 I miei inviti'), h('p', { class: 'muted small' }, amici.length > tornati ? `${amici.length - tornati} iscritti stanno per contare: basta che tornino a giocare un altro giorno` : 'Contano gli amici che si iscrivono col tuo link e tornano a giocare un altro giorno'))),
    next ? h('div', { class: 'inv-next' }, h('div', { class: 'row', style: 'justify-content:space-between' }, h('b', {}, `${next[1]} Prossimo: ${next[0]} amici`), h('span', { class: 'muted small' }, `${tornati}/${next[0]}`)),
      h('div', { class: 'inv-bar' }, h('i', { style: `width:${pct}%` })), h('div', { class: 'small' }, `Premio: ${next[2]} + ${next[3]}`)) : h('div', { class: 'inv-next fatto' }, h('b', {}, '🤳 Hai sbloccato tutti i premi! Sei un vero Influencer')),
    h('div', { class: 'inv-tappe' }, TRAGUARDI.map(([n, ico, gem, cosa]) => h('div', { class: 'inv-tappa' + (presi.has(n) ? ' ok' : '') }, h('span', { class: 'inv-tappa-i' }, presi.has(n) ? '✓' : ico), h('b', {}, `${n} amici`), h('small', {}, gem), h('small', {}, cosa)))),
    condividiInvito(inviteLink(circle().invite_code)),
    amici.length ? h('div', { class: 'inv-lista' }, h('div', { class: 'muted small', style: 'margin:12px 2px 6px;font-weight:800' }, 'CHI HAI PORTATO'),
      amici.map((a) => { const p = S.members.get(a.id) || S.altri?.get?.(a.id) || { username: a.nome || 'Amico', avatar: '🙂', color: '#ccc' };
        return h('div', { class: 'rank' }, avatarEl({ ...p, username: a.nome || p.username }, 'sm'), h('div', { style: 'flex:1;min-width:0' }, h('b', {}, a.nome || 'Amico'), h('div', { class: 'muted small' }, (VIA[a.via] || (a.via ? '🔗 link' : '🔗 link diretto')) + ' · ' + new Date(a.quando).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }))),
          h('span', { class: 'inv-stato' + (a.tornato ? ' ok' : '') }, a.tornato ? '✓ +80 💎' : '⏳ +50 💎')); }))
      : h('p', { class: 'muted small center', style: 'margin-top:12px' }, 'Ancora nessuno: scegli un social qui sopra e manda il tuo link! 🚀'),
    h('button', { class: 'btn block plain', style: 'margin-top:10px', onclick: closeSheet }, 'Chiudi'));
}
const APRI = {
  muro: () => { S.tab = 'muro'; render(); },
  coppa: () => { S.tab = 'muro'; render(); setTimeout(() => apriCoppa(), 900); },
  oggi: () => { S.tab = 'oggi'; render(); },
  storie: () => { S.tab = 'giochi'; S.extraView = 'storie'; render(); },
  santa: () => { S.tab = 'giochi'; S.extraView = 'utilita'; render(); openSanta(); },
  sondaggi: () => { S.tab = 'giochi'; S.extraView = 'utilita'; render(); setTimeout(() => document.getElementById('polls')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 600); },
  astro: () => openAstro(), retro: () => openRetro(), grotta: () => openGrotta(), borgo: () => openBorgo(), poker: () => openPoker(), tombola: () => openTombola(),
  calendario: () => openCalendario(), 'parola-inf': () => openParolaInfinita(),
  utilita: () => { S.tab = 'giochi'; S.extraView = 'utilita'; render(); }, notifiche: () => openNotifiche(), momento: () => openMomento(), turni: () => { S.tab = 'giochi'; S.extraView = 'utilita'; render(); openTurni(); }, ruota: () => { S.tab = 'giochi'; S.extraView = 'utilita'; render(); if (uscita('ruota')) openRuota(); }, liste: () => { S.tab = 'giochi'; S.extraView = 'utilita'; render(); if (uscita('liste')) openListe(); }, spese: () => { S.tab = 'giochi'; S.extraView = 'utilita'; render(); if (uscita('spese')) openSpese(); }, giochi: () => { S.tab = 'giochi'; S.extraView = 'giochi'; render(); },
  profilo: () => { S.tab = 'profilo'; render(); },
  notizie: () => { S.tab = 'muro'; render(); setTimeout(() => (S.notizie ? openNotizie() : caricaNotizie().then(() => openNotizie())), 600); },
  negozio: () => { S.tab = 'profilo'; render(); setTimeout(() => openNegozio(), 300); },
  buoni: () => { S.tab = 'profilo'; render(); setTimeout(() => openBuoni(), 300); },
  inviti: () => { S.tab = 'profilo'; render(); setTimeout(() => openInviti(), 300); },
  armadio: () => apriSezione('aspetto', '#armadio'),
};
function runAction(act) {
  if (!act) return; S.tornaPosta = false;
  if (act.url) { window.open(act.url, '_blank', 'noopener'); return; }
  const k = act.apri || '';
  if (APRI[k]) return APRI[k]();
  if (k.startsWith('tutorial-offline')) return tutorialOffline(k.split(':')[1]);
  if (k.startsWith('app-gioco:')) return apriAppGioco(k.slice(10));
  if (k.startsWith('gioco:')) { const g = gameCatalog().find((x) => x.id === k.slice(6)); if (g) return playGame(g); }
  if (k.startsWith('castei:')) return openCastei({ duello: k.slice(7) }); // 🏰 duello dal vivo (sfida in chat o notifica)
  if (!act.reloaded) { localStorage.setItem('apri', k); location.replace(location.pathname + '?apri=' + encodeURIComponent(k) + '&v=' + Date.now()); }
}
// 🫵 "sei il più probabile che…": niente pacco, subito faccina e coriandoli
function showVotato(g) {
  giftBusy = true; sb.rpc('open_gift', { p_id: g.id }).then(() => {});
  const stage = h('div', { class: 'gf-stage vt-stage' }, h('div', { class: 'gf-glow' }), h('div', { class: 'vt-faccia' }, g.emoji || '😂'), h('div', { class: 'vt-dito' }, '🫵'));
  const card = h('div', { class: 'gf-card on vt-card' }, h('h2', {}, g.title), g.message ? h('p', {}, g.message) : null,
    g.action?.voti ? h('div', { class: 'vt-voti' }, Array.from({ length: g.action.tot }, (_, i) => h('i', { class: i < g.action.voti ? 'on' : '' }))) : null,
    h('button', { class: 'btn block', onclick: () => { close(); S.tab = 'muro'; render(); } }, '🌀 Vai al Muro'),
    h('button', { class: 'btn plain block', style: 'margin-top:6px', onclick: close }, 'Ahah, ok 😅'));
  const ov = h('div', { class: 'gf-ov vt-ov' }, h('div', { class: 'gf-top' }, h('div', { class: 'gf-for' }, `Notizia per te, ${S.me.username}`), h('h2', {}, '🏆 Il più votato del giorno')), stage, card);
  document.body.append(ov); requestAnimationFrame(() => ov.classList.add('on'));
  [200, 900, 1700].forEach((t) => setTimeout(() => giftConfetti(stage), t)); navigator.vibrate?.([40, 60, 40, 60, 120]);
  function close() { ov.classList.remove('on'); setTimeout(() => { ov.remove(); giftBusy = false; giftLast = 0; checkGifts(); }, 300); }
}
// 🎰 Slot dei regali: quando esce una skin nuova estraiamo 3 fortunati (skin_estrai sul server).
// Chi vince tira la leva: il primo rullo gira sui nomi della community e si ferma su di lui.
function showSlot(g) {
  giftBusy = true;
  const sl = g.action.slot, me = { n: S.me.username, a: S.me.avatar, c: S.me.color };
  const persone = (sl.rullo || []).filter((x) => x.n !== me.n).slice(0, 9);
  const simboli = ['🍒', '💎', '7️⃣', '🍋', '🔔', '🍀', '⭐'].map((t) => ({ t }));
  import('./slot.js?v=263').then(({ apriSlot }) => {
    const m = apriSlot({ h, per: `Per te, ${S.me.username}`, targa: `Premio: ${sl.ico} ${sl.nome}`,
      pool: [persone.length ? persone : [me], simboli, ['1 ora', '1 giorno', '3 giorni'].map((s) => ({ t: '⏳', s }))],
      tira: async () => ({ fine: [me, { t: sl.ico, s: sl.nome }, { t: '📅', s: '7 giorni' }], vinto: true, grosso: true }),
      dopo: (ov) => {
        ov.querySelector('.slm-leva').style.pointerEvents = 'none';
        giftConfetti(ov); sb.rpc('open_gift', { p_id: g.id }).then(() => {});
        S.negozio?.set(`skin:${sl.skin}`, new Date(Date.now() + 7 * 864e5).toISOString());
        const [gi, ...rest] = sl.skin.split('-'); S.me.look = { ...(S.me.look || {}), ['skin_' + gi]: rest.join('-') };
        const act = g.action.apri ? g.action : null;
        setTimeout(() => {
          const card = h('div', { class: 'gf-card slm-card' }, h('h2', {}, g.title), g.message ? h('p', {}, g.message) : null,
            act ? h('button', { class: 'btn block', onclick: () => { m.chiudi(); setTimeout(() => runAction(act), 320); } }, act.label || 'Apri') : null,
            h('button', { class: 'btn plain block', style: 'margin-top:6px', onclick: () => m.chiudi() }, 'Grazie! 💛'));
          ov.append(card); requestAnimationFrame(() => card.classList.add('on'));
        }, 1900);
      },
      onChiudi: () => { giftBusy = false; giftLast = 0; checkGifts(); } });
  }, () => { giftBusy = false; });
}
// 🎰 Le due slot da giocare (separate dalla slot dei regali, che resta quella con la leva): «Tesoro di Miramare», 5 rulli e 10 linee.
// A gemme: 10 💎 a giro, max 10 giri al giorno, fino a 2000 💎, skin per 7 giorni. Del Rione: 20 🪙 a giro, senza limiti,
// vincite in monete + gemme dal Capitano (jackpot 100 💎), skin per 1 giorno. Tutto lo decide il server (slot_gira).
const SLOT_TIPI = {
  gemme: { tipo: 'gemme', nome: 'Slot a gemme', ico: '💎', costo: 10, linea: 1, valuta: '💎', max: 10, tetto: 2000, giorni: 7, classe: '',
    regola: '10 💎 a giro · massimo 10 giri al giorno', premio: 'Vinci fino a 2000 💎 · skin per 7 giorni con i giri gratis' },
  rione: { tipo: 'rione', nome: 'Slot del Rione', ico: '🏘️', costo: 20, linea: 2, valuta: '🪙', max: null, tetto: 3000, giorni: 1, capitano: true, classe: 'rione', puntate: [1, 2, 5, 10],
    regola: 'da 10 a 100 🪙 a giro (scegli tu) · tutte le volte che vuoi', premio: 'Vinci monete, gemme dal Capitano (jackpot 100 💎) · skin per 1 giorno' },
};
function openSlot() {
  const scheda = (k) => { const t = SLOT_TIPI[k]; return h('button', { class: 'card game-card slp-scelta ' + t.classe, style: 'width:100%;text-align:left;margin-top:10px', onclick: () => { closeSheet(); giocaSlot(k); } },
    h('div', { class: 'gico' }, t.ico), h('div', { style: 'flex:1' }, h('b', {}, t.nome), h('div', { class: 'small muted' }, t.regola), h('div', { class: 'small' }, t.premio))); };
  openSheet(h('div', {}, h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, '🏰 Tesoro di Miramare'), h('button', { class: 'btn plain', onclick: closeSheet }, '✕')),
    h('p', { class: 'muted small', style: 'margin:4px 0 0' }, '5 rulli, 10 linee, lo scrigno jolly e i giri gratis. Scegli con cosa giocare:'),
    scheda('gemme'), scheda('rione')));
}
async function giocaSlot(tipo) {
  const T = { ...SLOT_TIPI[tipo] };
  let saldo;
  if (tipo === 'rione') { const { data } = await sb.from('borgo_rioni').select('coins').eq('user_id', S.me.id).maybeSingle(); if (!data) return toast('Ti serve un rione nel Borgo per avere le monete 🏘️', 3500); saldo = data.coins; }
  else {
    saldo = S.gemme?.saldo ?? 0;
    const da = new Date(); da.setHours(0, 0, 0, 0);
    const { count } = await sb.from('slot_tiri').select('id', { count: 'exact', head: true }).eq('tipo', 'gemme').gte('created_at', da.toISOString());
    T.rimasti = Math.max(0, 10 - (count || 0));
  }
  const { apriMiramare } = await import('./miramare.js?v=263');
  apriMiramare({ h, T, saldo, sb, toast, errMsg, SKINS, confetti: (el) => giftConfetti(el),
    onSaldo: (v) => { if (tipo === 'gemme' && S.gemme) S.gemme.saldo = v; },
    onGemme: (n) => { if (S.gemme) S.gemme.saldo = (S.gemme.saldo || 0) + n; },
    onSkin: (sk, info) => { S.negozio?.set(`skin:${sk.gioco}-${sk.id}`, new Date(Date.now() + info.giorni * 864e5).toISOString()); if (!S.me.look?.['skin_' + sk.gioco]) S.me.look = { ...(S.me.look || {}), ['skin_' + sk.gioco]: sk.id }; },
    onChiudi: () => render() });
}
function showGift(g) {
  if (g.action?.votato) return showVotato(g);
  if (g.action?.slot) return showSlot(g);
  giftBusy = true;
  let taps = 0;
  const box = h('div', { class: 'gf-box' }, h('div', { class: 'gf-lid' }, h('i', { class: 'gf-bow' })), h('div', { class: 'gf-body' }));
  const dots = h('div', { class: 'gf-dots' }, h('i'), h('i'), h('i'));
  const hint = h('div', { class: 'gf-hint' }, 'Tocca il pacco 3 volte per aprirlo');
  const stage = h('div', { class: 'gf-stage' }, h('div', { class: 'gf-glow' }), box);
  const nat = g.action?.natale; // 🎄 pacco di Natale: rosso e verde, con la neve
  const ov = h('div', { class: 'gf-ov' + (nat ? ' natale' : '') }, nat ? h('div', { class: 'gf-neve' }, Array.from({ length: 26 }, (_, i) => h('i', { style: `left:${(i * 37) % 100}%;animation-delay:${-(i * 0.7) % 9}s;animation-duration:${6 + (i % 5)}s;font-size:${10 + (i % 4) * 5}px` }, '❄'))) : null,
    h('div', { class: 'gf-top' }, h('div', { class: 'gf-for' }, `Per te, ${S.me.username}`), h('h2', {}, nat ? '🎄 Buon Natale!' : 'Hai ricevuto un regalo!')),
    stage, dots, hint);
  document.body.append(ov);
  requestAnimationFrame(() => ov.classList.add('on'));
  box.onclick = async () => {
    if (taps >= 3) return;
    taps++;
    dots.children[taps - 1].classList.add('on');
    box.classList.remove('shake', 'big'); void box.offsetWidth; box.classList.add('shake'); if (taps === 2) box.classList.add('big');
    if (taps < 3) { navigator.vibrate?.(taps === 1 ? 120 : [80, 60, 200]); hint.textContent = taps === 1 ? 'Ancora…' : 'Un\'ultima volta!'; return; }
    navigator.vibrate?.([30, 40, 30]);
    box.classList.add('open'); giftConfetti(stage); hint.textContent = '';
    sb.rpc('open_gift', { p_id: g.id }).then(() => {});
    setTimeout(() => {
      const act = g.action && (g.action.apri || g.action.url) ? g.action : null;
      // 🏅 regalo-medaglione: esce dal pacco la nuova immagine del profilo, grande, dentro un medaglione d'oro che ruota piano
      const med = g.action?.medaglione && EMOJI[g.action.medaglione] ? h('div', { class: 'gf-med' }, h('div', { class: 'gf-med-in' }, avatarEl({ color: '#ffe3ee', avatar: S.me.avatar, look: { emoji: g.action.medaglione } }, 'big'))) : null;
      if (med) { S.me.look = { ...(S.me.look || {}), emoji: g.action.medaglione }; S.members.get(S.me.id) && (S.members.get(S.me.id).look = S.me.look); }
      const card = h('div', { class: 'gf-card' + (med ? ' con-med' : '') },
        med || h('div', { class: 'gf-emoji' }, g.emoji || '🎁'),
        h('h2', {}, g.title),
        g.message ? h('p', {}, g.message) : null,
        act ? h('button', { class: 'btn block', onclick: () => { close(); if (act.url) runAction(act); else setTimeout(async () => { if (act.indossa) { await loadGemme().catch(() => {}); const [gi, ...re] = act.indossa.split('-'); await saveLook({ ...(S.me.look || {}), ['skin_' + gi]: re.join('-') }); } runAction(act); }, 320); } }, act.label || 'Apri') : null,
        g.action?.sfondo && TEMI[g.action.sfondo] ? h('button', { class: 'btn ghost block', style: 'margin-top:8px', onclick: async (e) => { e.currentTarget.disabled = true; close(); await loadGemme().catch(() => {}); await saveLook({ ...(S.me.look || {}), tema: g.action.sfondo }); applyTema(); } }, `🎄 Metti lo sfondo «${TEMI[g.action.sfondo].name}»`) : null,
        h('button', { class: 'btn plain block', style: 'margin-top:6px', onclick: close }, 'Grazie! 💛'));
      ov.append(card); requestAnimationFrame(() => card.classList.add('on'));
    }, 650);
  };
  function close() { ov.classList.remove('on'); setTimeout(() => { ov.remove(); giftBusy = false; giftLast = 0; checkGifts(); }, 300); }
}

// 🎮 demo del pacchetto dal negozio: due personaggi in una stanza vuota, niente punti (resta aperto il negozio sotto)
async function provaDemoGrotta() {
  const { startGrotta } = await import('./grotta.js?v=263');
  startGrotta({ demo: true });
}
async function openGrotta() {
  const { startGrotta } = await import('./grotta.js?v=263');
  const { data } = await sb.from('game_progress').select('level').eq('user_id', S.me.id).eq('game', 'grotta').maybeSingle();
  let best = Math.max(data?.level || 0, +localStorage.getItem('grotta-best') || 0);
  startGrotta({
    best, pacchetto: ownedUntil(PACK_GROTTA) !== undefined, onCompra: () => openNegozio('pack'),
    onEnd: async (score, rec, floor) => {
      ggSegna('grotta', score);
      if (!rec) return;
      best = score; localStorage.setItem('grotta-best', score);
      await salvaRecord('grotta', score);
    },
    onClose: () => { if (S.tab === 'giochi') render(); },
  });
}

// 🏆 "Chi mi batte?" (idea di Edima): salvo il record e, se hai superato tutti nella cerchia, lo scrivo in chat
// con un bottone che porta dritto al gioco. Vale per tutti i giochi con la classifica.
const A_PUNTI = new Set(['astro', 'grotta', 'blocchi', 'palline']);
async function salvaRecord(prog, v) {
  const { data: mio, error: e1 } = await sb.from('game_progress').select('level').eq('user_id', S.me.id).eq('game', prog).maybeSingle(); if (e1) return { error: e1 };
  const prima = mio?.level || 0; if (v <= prima) return;
  const { error: e2 } = await sb.from('game_progress').upsert({ user_id: S.me.id, game: prog, level: v, updated_at: new Date().toISOString() }); if (e2) return { error: e2 };
  const g = gameCatalog().find((x) => x.prog === prog); if (S.solo || !navigator.onLine || !g || !S.circleId || !S.members) return;
  const altri = [...S.members.keys()].filter((id) => id !== S.me.id); if (!altri.length) return;
  const { data: top } = await sb.from('game_progress').select('level').eq('game', prog).in('user_id', altri).order('level', { ascending: false }).limit(1);
  const M = top?.[0]?.level || 0, punti = A_PUNTI.has(prog);
  if (v <= M) return;
  const sorpasso = prima <= M, salto = punti ? v >= prima * 1.2 : v % 10 === 0;
  if (!sorpasso && !salto) return;
  const quanto = prog === 'colibri' ? `${v.toLocaleString('it-IT')} chicchi` : punti ? `${v.toLocaleString('it-IT')} punti` : `livello ${v}`;
  sb.from('messages').insert({ circle_id: S.circleId, user_id: S.me.id, apri: 'gioco:' + g.id,
    body: `${g.ico} Nuovo record della cerchia a ${g.name}: ${quanto}! Chi mi batte? 🏆` }).then(() => {});
}
async function openAstro() {
  const { startAstro } = await import('./astro.js?v=263');
  const { data } = await sb.from('game_progress').select('level').eq('user_id', S.me.id).eq('game', 'astro').maybeSingle();
  let best = Math.max(data?.level || 0, +localStorage.getItem('astro-best') || 0);
  // ↩️ c'è una partita interrotta? (salvata sul telefono, o rimessa da Kamy sul server)
  let rip = null; try { const x = JSON.parse(localStorage.getItem('astro-salvata') || 'null'); if (x && Date.now() - x.t < 3 * 864e5) rip = x; } catch {}
  const { data: srv } = await sb.from('game_progress').select('game,level').eq('user_id', S.me.id).in('game', ['astro-ripresa', 'astro-ripresa-ondata']);
  const sp = Object.fromEntries((srv || []).map((r) => [r.game, r.level]));
  if (sp['astro-ripresa'] > 0) rip = { score: sp['astro-ripresa'], wave: sp['astro-ripresa-ondata'] || 20, lives: 3, bombs: 2, lvl: 4, srv: true };
  if (rip) {
    const scelta = await new Promise((ok) => openSheet(h('div', { class: 'stack', style: 'text-align:center' }, h('div', { style: 'font-size:2.6rem' }, '🚀'), h('h2', { style: 'margin:0' }, 'Riprendi la partita?'),
      h('p', { class: 'muted', style: 'margin:0' }, `Eri a ${rip.score.toLocaleString('it-IT')} punti, ondata ${rip.wave}. Riparti da lì, in pausa.`),
      h('button', { class: 'btn block', onclick: () => { ok(true); closeSheet(); } }, '↩️ Riprendi da lì'),
      h('button', { class: 'btn block ghost', onclick: () => { ok(false); closeSheet(); } }, '🆕 Nuova partita')), () => ok(null)));
    if (scelta === null) return;
    try { localStorage.removeItem('astro-salvata'); } catch {}
    if (rip.srv) sb.from('game_progress').upsert([{ user_id: S.me.id, game: 'astro-ripresa', level: 0, updated_at: new Date().toISOString() }]);
    if (!scelta) rip = null;
  }
  // 🛠️ prima si passa dall'hangar (nave, arma, modifiche); a fine partita si guadagnano ⭐ astrocrediti e si torna lì
  const { apriHangar } = await import('./astro-hangar.js?v=263');
  const gioca = (config, ripresa = null) => startAstro({
    best, author: 'Ciuchino', ripresa, config: { ...config, onMissione: async (id, stelle) => { const { data, error } = await sb.rpc('astro_missione', { p_id: id, p_stelle: stelle }); if (error) toast(errMsg(error)); return data; } },
    onEnd: async (score, rec, wave, extra = {}) => {
      ggSegna('astro', score);
      sb.rpc('astro_premia', { p_ondata: wave, p_boss: extra.boss || 0, p_nemici: extra.nemici || 0 }).then(({ data }) => { if (data?.crediti) toast(`⭐ +${data.crediti} astrocrediti (ne hai ${data.saldo.toLocaleString('it-IT')})`, 3500); });
      if (!rec) return;
      best = score; localStorage.setItem('astro-best', score);
      await salvaRecord('astro', score);
    },
    onClose: () => hangar(),
  });
  const hangar = () => apriHangar({ sb, toast, errMsg, onGioca: (cfg) => gioca(cfg), onClose: () => { if (S.tab === 'giochi') render(); } });
  if (rip) { const { data: mio } = await sb.rpc('astro_mio'); gioca({ nave: mio?.nave, arma: mio?.arma, mod: mio?.mod || {} }, rip); } else hangar();
}

// ⛰️ Le Grotte del Carso: avventura alla AD&D Intellivision (idea di Gabriele K.)
async function openGrotte() {
  const { startGrotte } = await import('./grotte.js?v=263');
  const { data } = await sb.from('game_progress').select('level').eq('user_id', S.me.id).eq('game', 'grotte').maybeSingle();
  let best = Math.max(data?.level || 0, +localStorage.getItem('grotte-best') || 0);
  startGrotte({ best,
    onEnd: async (punti) => { ggSegna('grotte', punti); if (punti <= best) return; best = punti; localStorage.setItem('grotte-best', punti); await salvaRecord('grotte', punti); },
    onClose: () => { if (S.tab === 'giochi') render(); } });
}
// 🦖 Ponzi da Sauro: platform alla Jet Set Willy 2 (record = punti)
// ☕ Colibrì Coffee Road (gioco di Kamy, collegato il 19 dic 2026): a fine giornata salva chicchi, giorni e obiettivi (per classifica e trofeo)
async function openColibri() {
  const [{ startColibriGiro }, { reteColibri }] = await Promise.all([import('./colibri-giro3.js?v=263'), import('./colibri-rete.js?v=263')]);
  // 19 dic sera: con la versione 3 si riparte tutti da capo (una volta sola), così tutti fanno il tutorial
  if (!localStorage.getItem('colibri-azzerata-1')) { localStorage.removeItem('colibri_giro_v1'); localStorage.setItem('colibri-azzerata-1', '1'); }
  // ☁️ copia della partita sul server (20 dic): se cambi telefono la ritrovi, e se c'è un bug si può guardare cos'ha la macchina
  const CH = 'colibri_giro_v1';
  if (!localStorage.getItem(CH)) { try { const { data } = await sb.from('colibri_partite').select('dati').eq('user_id', S.me.id).maybeSingle(); if (data?.dati) localStorage.setItem(CH, JSON.stringify(data.dati)); } catch {} }
  let ultima = localStorage.getItem(CH);
  const carica = () => { const x = localStorage.getItem(CH); if (!x || x === ultima) return; ultima = x; try { sb.from('colibri_partite').upsert({ user_id: S.me.id, dati: JSON.parse(x), aggiornato: new Date().toISOString() }).then(() => {}, () => {}); } catch {} };
  const copia = setInterval(carica, 20000);
  // 🎁 buoni regalo per Colibrì (22 dic): un regalo con action.colibri = 'regina' vale un'installazione gratuita della macchina più grande, una volta sola
  let buoni = []; try { const { data } = await sb.from('gifts').select('id,action').eq('user_id', S.me.id); buoni = (data || []).filter((x) => x.action?.colibri === 'regina').map((x) => x.id); } catch {}
  startColibriGiro({
    buoni,
    rete: S.circleId && S.me?.id ? reteColibri(sb, S.circleId, S.me) : null,
    onFineGiornata: async ({ giorno, chicchi: chicchiOggi, totale, obiettivi }) => {
      ggSegna('colibri', Math.max(1, chicchiOggi));
      await salvaRecord('colibri', totale);
      await salvaRecord('colibri-giorni', giorno);
      await salvaRecord('colibri-obiettivi', obiettivi);
      checkTrofei();
    },
    onClose: () => { clearInterval(copia); carica(); if (S.tab === 'giochi') render(); } });
}
async function openPonzi() {
  const { startPonzi } = await import('./ponzi.js?v=263');
  const { data } = await sb.from('game_progress').select('level').eq('user_id', S.me.id).eq('game', 'ponzi').maybeSingle();
  let best = Math.max(data?.level || 0, +localStorage.getItem('ponzi-best') || 0);
  // 🛠️ Ponzi Custom: dal titolo si va alle Case della comunità (gratis) o al costruttore (DLC)
  let partita = null;
  const extra = h('div', { class: 'pnz-extra solo-rete' },
    h('button', { class: 'pnz-e', onclick: () => apriCasePonzi(() => partita?.chiudi()) }, '🏠 Case della comunità'),
    h('button', { class: 'pnz-e', onclick: () => costruttorePonzi(() => partita?.chiudi()) }, ownedUntil(PACK_PONZI) !== undefined ? '🛠️ Costruisci' : '🔒 Costruisci'));
  partita = startPonzi({ best, extra,
    onEnd: async (punti, info) => { if (info?.custom) return; ggSegna('ponzi', punti); if (punti <= best) return; best = punti; localStorage.setItem('ponzi-best', punti); await salvaRecord('ponzi', punti); },
    onClose: () => { if (S.tab === 'giochi') render(); } });
}
// 🏆 Coppa della cerchia
function apriCoppa(dopo) { return import('./coppa.js?v=263').then((m) => m.apriCoppa({ sb, h, S, toast, errMsg, avatarEl, circle: S.circleId, dopo })); }
async function apriCasePonzi(primaChiudi) {
  const [{ apriComunita }, { startPonzi }] = await Promise.all([import('./ponzi-editor.js?v=263'), import('./ponzi.js?v=263')]);
  primaChiudi?.();
  apriComunita({ sb, toast, haDlc: ownedUntil(PACK_PONZI) !== undefined, onCostruisci: () => costruttorePonzi(),
    onGioca: (casa) => startPonzi({ casa, onClose: () => apriCasePonzi() }), onClose: () => { if (S.tab === 'giochi') render(); } });
}
async function costruttorePonzi(primaChiudi) {
  if (ownedUntil(PACK_PONZI) === undefined) { primaChiudi?.(); toast('🛠️ Per costruire le case serve il pacchetto Ponzi Custom'); return openNegozio('pack'); }
  const { apriCostruttore } = await import('./ponzi-editor.js?v=263');
  primaChiudi?.();
  apriCostruttore({ chiaveUtente: S.me.id, autore: S.me.username, sb, toast, errMsg, onClose: () => { if (S.tab === 'giochi') render(); } });
}

async function openMahjong() {
  // 🧳 prima la mappa del Viaggio (timbri, premi, colore delle tessere), poi il tavolo
  const [{ startMahjong }, { apriViaggio }] = await Promise.all([import('./mahjong.js?v=263'), import('./mahjong-viaggio.js?v=263')]);
  let salvataggio = Promise.resolve();
  const mappa = () => salvataggio.then(() => apriViaggio({ sb, toast, errMsg, onGioca: gioca, onClose: () => { if (S.tab === 'giochi') render(); } }));
  async function gioca(scelta) {
    const { data } = await sb.from('game_progress').select('level').eq('user_id', S.me.id).eq('game', 'mahjong').maybeSingle();
    let best = Math.max(data?.level || 0, +localStorage.getItem('mahjong-fatti') || 0);
    startMahjong({
      level: best + 1, skin: skinAttiva('mahjong'), dorso: scelta?.dorso,
      onWin: (lvl) => {
        if (lvl <= best) return; best = lvl; localStorage.setItem('mahjong-fatti', lvl);
        ggSegna('mahjong');
        salvataggio = salvaRecord('mahjong', lvl).then(() => checkTrofei()).catch(() => {});
      },
      onClose: mappa,
    });
  }
  mappa();
}

async function openTravasi() {
  const { startTravasi } = await import('./travasi.js?v=263');
  const { data } = await sb.from('game_progress').select('level').eq('user_id', S.me.id).eq('game', 'travasi').maybeSingle();
  const done = Math.max(data?.level || 0, +localStorage.getItem('travasi-fatti') || 0); let best = done;
  startTravasi({
    level: done + 1, skin: skinAttiva('travasi'),
    onWin: async (lvl) => {
      if (lvl <= best) return; best = lvl; localStorage.setItem('travasi-fatti', lvl);
      ggSegna('travasi');
      await salvaRecord('travasi', lvl);
      checkTrofei();
    },
    onClose: () => { if (S.tab === 'giochi') render(); },
  });
}
async function openViti() {
  const { startViti } = await import('./viti.js?v=263');
  const { data } = await sb.from('game_progress').select('level').eq('user_id', S.me.id).eq('game', 'viti').maybeSingle();
  const done = Math.max(data?.level || 0, +localStorage.getItem('viti-fatti') || 0); let best = done;
  startViti({ skin: skinAttiva('viti'),
    level: done + 1,
    onWin: async (lvl) => {
      if (lvl <= best) return; best = lvl; localStorage.setItem('viti-fatti', lvl);
      ggSegna('viti');
      await salvaRecord('viti', lvl);
      checkTrofei();
    },
    onClose: () => { if (S.tab === 'giochi') render(); },
  });
}
async function openFounder() {
  const { startFounder } = await import('./founder.js?v=263');
  const { data } = await sb.from('game_progress').select('level').eq('user_id', S.me.id).eq('game', 'founder').maybeSingle();
  const done = Math.max(data?.level || 0, +localStorage.getItem('founder-fatti') || 0);
  const people = [...S.members.values()].filter((p) => p.id !== S.me.id); let best = done;
  startFounder({
    skin: skinAttiva('founder'),
    level: done + 1, people, avatarEl,
    onWin: async (lvl) => {
      if (lvl <= best) return; best = lvl; localStorage.setItem('founder-fatti', lvl);
      ggSegna('founder');
      await salvaRecord('founder', lvl);
      checkTrofei();
    },
    onClose: () => { if (S.tab === 'giochi') render(); },
  });
}

async function openBlocchi() {
  const { startBlocchi } = await import('./blocchi.js?v=263');
  const { data } = await sb.from('game_progress').select('level').eq('user_id', S.me.id).eq('game', 'blocchi').maybeSingle();
  let best = Math.max(data?.level || 0, +localStorage.getItem('blocchi-best') || 0);
  startBlocchi({
    best, skin: skinAttiva('blocchi'),
    onEnd: async (score, rec) => {
      ggSegna('blocchi', score);
      if (!rec) return;
      best = score; localStorage.setItem('blocchi-best', score);
      await salvaRecord('blocchi', score);
      checkTrofei();
    },
    onClose: () => { if (S.tab === 'giochi') render(); },
  });
}

async function openRetro(gioco) {
  const { startRetro } = await import('./retro/hub.js?v=263');
  startRetro({ sb, S, toast, errMsg, onClose: () => { if (S.tab === 'giochi') render(); } }, { gioco });
}

async function openBus() {
  const key = `bus-${S.me.id}`;
  const { data } = await sb.from('game_progress').select('level').eq('user_id', S.me.id).eq('game', 'bus').maybeSingle();
  const level = Math.max(+localStorage.getItem(key) || 1, data?.level || 1);
  const { startBus } = await import('./bus.js?v=263');
  startBus({
    level, skin: skinAttiva('bus'),
    onWin: async (next) => {
      ggSegna('bus');
      localStorage.setItem(key, next);
      await salvaRecord('bus', next);
    },
    onClose: () => { if (S.tab === 'giochi') render(); },
  });
}

async function openTopolini() {
  const key = `topolini-${S.me.id}`;
  const { data } = await sb.from('game_progress').select('level').eq('user_id', S.me.id).eq('game', 'topolini').maybeSingle();
  const level = Math.max(+localStorage.getItem(key) || 1, data?.level || 1);
  const { startTopolini } = await import('./topolini.js?v=263');
  startTopolini({
    level, skin: skinAttiva('topolini'),
    onWin: async (next) => {
      ggSegna('topolini');
      localStorage.setItem(key, next);
      await salvaRecord('topolini', next);
    },
    onClose: () => { if (S.tab === 'giochi') render(); },
  });
}

// giochi e storie "esterni" girano in una finestra interna e ci mandano i risultati con postMessage
function openFrame({ src, title, bg, from, onMessage, onClose }) {
  const frame = h('iframe', { class: 'game-frame', src, allow: 'autoplay; accelerometer; gyroscope', title });
  const wrap = h('div', { class: 'game-wrap', style: bg ? `background:${bg}` : '' },
    h('div', { class: 'game-bar' }, h('button', { class: 'topo-x', 'aria-label': 'Chiudi', onclick: close }, '✕'),
      h('b', { style: 'flex:1;text-align:center' }, title), h('div', { style: 'width:44px' })),
    frame);
  document.body.append(wrap); document.body.style.overflow = 'hidden';
  const onMsg = (e) => {
    if (e.origin !== location.origin || e.source !== frame.contentWindow || e.data?.from !== from) return;
    onMessage?.(e.data, e.source);
  };
  window.addEventListener('message', onMsg);
  function close() {
    window.removeEventListener('message', onMsg);
    wrap.remove(); document.body.style.overflow = '';
    onClose?.();
    if (S.tab === 'giochi') render();
  }
}

// 🐠 Palline d'Acquario: a fine partita ci manda il punteggio
function openPalline() {
  let parziale = 0;
  openFrame({
    src: srcPalline(),
    title: "🐠 Palline d'Acquario", bg: '#06304f', from: 'palline',
    // se esci a metà partita, il punteggio fatto fin lì conta per il gioco del giorno
    // 19 dic: se esci a metà con un punteggio alto, il record vale lo stesso (anche senza aver perso)
    onClose: () => { S.palSync = null; document.body.classList.remove('shop-sopra'); if (parziale > 0) { ggSegna('palline', parziale); salvaRecord('palline', parziale); } },
    onMessage: async (d, src) => {
      if (d.type === 'parziale') { parziale = Math.floor(+d.score || 0); return; }
      // 🐠 skin a gemme (sezione Skin del negozio) e cambio monete Borgo ➜ Palline
      const manda = (m) => { try { src.postMessage({ from: 'chiacchiere', ...m }, location.origin); } catch {} };
      if (d.type === 'pronto') {
        S.palSync = () => manda({ type: 'negozio', owned: [...S.negozio.keys()].filter((k) => k.startsWith('palline:') && ownedUntil(k) !== undefined).map((k) => k.slice(8)) });
        return S.palSync();
      }
      if (d.type === 'cambio?') { const { data } = await sb.rpc('palline_cambio_stato'); return manda({ type: 'cambio', stato: data }); }
      if (d.type === 'cambia') {
        const { data, error } = await sb.rpc('palline_cambio', { p_n: Math.floor(+d.n || 0) });
        if (error) { toast(errMsg(error), 3000); const r2 = await sb.rpc('palline_cambio_stato'); return manda({ type: 'cambio', stato: r2.data }); }
        return manda({ type: 'cambio', stato: data, monete: Math.floor(+d.n) });
      }
      if (d.type === 'negozio') { document.body.classList.add('shop-sopra'); openNegozio('skin'); return; }
      if (d.type !== 'score') return;
      const sc = Math.floor(+d.score || 0); parziale = 0;
      if (sc <= 0) return;
      ggSegna('palline', sc);
      await salvaRecord('palline', sc);
    },
  });
}

/* ============ STORIE (audio-libri game di Kamy) ============ */
const STORIE = [
  { id: 'bora', titolo: 'Il Carico della Bora', sopra: 'Trieste, 1910', ico: '🌬️', bg: '#1d2430', finali: 17,
    desc: "Un'indagine del Detective Kamy tra il porto e le raffiche di bora." },
  { id: 'moretta', titolo: 'La Moretta', sopra: 'Venezia, novembre 1991', ico: '🎭', bg: '#1a1620', finali: 12,
    desc: "Tre morti, una maschera muta, una città che affonda nella nebbia. L'ispettrice Giulia Sartori dà la caccia a un'assassina." },
  { id: 'valdaria', titolo: 'Ritorno a Valdaria', sopra: 'Appennino emiliano, ottobre 1978', ico: '🏚️', bg: '#161a16', finali: 7,
    desc: 'Sette pazienti dimessi dal manicomio non sono mai arrivati a casa. Il giornalista Matteo Lanza sale lassù per un giorno.' },
  { id: 'viaggio1911', titolo: 'Il viaggio di Baciccia', sopra: 'Italia, 1911', ico: '🚂', bg: '#241d14', finali: 28,
    desc: 'Manarola, notte del XX Settembre: venti città da attraversare in treno con poche lire in tasca.' },
];
async function tabStorie(root) {
  const ids = [...S.members.keys()];
  const { data } = await sb.from('game_progress').select('user_id,game,level').like('game', 'storia-%').in('user_id', ids);
  root.append(h('div', { class: 'card hero' }, h('h2', {}, '📚 Storie da ascoltare'),
    h('p', { style: 'margin:0' }, 'Audio-libri game: ascolti la storia e decidi tu come va avanti. Ogni scelta può portare a un finale diverso.')));
  for (const st of STORIE) {
    const readers = (data || []).filter((r) => r.game === 'storia-' + st.id).sort((a, b) => b.level - a.level);
    const mine = readers.find((r) => r.user_id === S.me.id)?.level || 0;
    root.append(h('div', { class: 'card topo-list' },
      h('div', { class: 'game-card', onclick: () => openStoria(st) },
        h('div', { class: 'gico', style: 'background:linear-gradient(135deg,#efe3d0,#d8c4a6)' }, st.ico),
        h('div', { style: 'flex:1' }, h('h3', { style: 'margin:0' }, st.titolo),
          h('div', { class: 'muted small' }, st.sopra), credit('Kamy')),
        h('span', { class: 'btn small' }, mine ? `${mine}/${st.finali}` : 'Ascolta')),
      h('p', { class: 'small', style: 'margin:10px 0 0' }, st.desc),
      readers.length ? h('div', { class: 'row wrap', style: 'gap:6px;margin-top:10px' }, readers.map((r) => {
        const w = person(r.user_id);
        return h('span', { class: 'santa-who' }, avatarEl(w, 'sm'), `${w.username} · ${r.level}/${st.finali} finali`);
      })) : h('p', { class: 'muted small', style: 'margin:8px 0 0' }, 'Nessuno della cerchia l\'ha ancora finita.')));
  }
}
function openStoria(st) {
  openFrame({
    src: `giochi/storie/${st.id}/index.html?v=${VERSIONE}&chiacchiere=1`,
    title: `${st.ico} ${st.titolo}`, bg: st.bg, from: 'storia',
    onMessage: async (d) => {
      if (d.type !== 'finale' || !d.nuovo) return;
      const game = 'storia-' + st.id, n = Math.max(1, Math.floor(+d.trovati || 1)), tot = Math.floor(+d.totali || st.finali);
      const { data: mine } = await sb.from('game_progress').select('level').eq('user_id', S.me.id).eq('game', game).maybeSingle();
      if (mine && mine.level >= n) return;
      await sb.from('game_progress').upsert({ user_id: S.me.id, game, level: n, updated_at: new Date().toISOString() });
      sb.from('messages').insert({ circle_id: S.circleId, user_id: S.me.id,
        body: n >= tot ? `📚 Ho scoperto TUTTI i ${tot} finali di «${st.titolo}»! 🏆` : `📚 Ho trovato un nuovo finale di «${st.titolo}» (${n} su ${tot}). Chi la prova?` }).then(() => {});
    },
  });
}

async function saveScore(game, score, detail) {
  const { error } = await sb.from('game_scores').insert({ user_id: S.me.id, game, score, detail });
  if (error && error.code !== '23505') toast(errMsg(error));
}

/* --- Parola del giorno --- */
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function wordOfDay(day) {
  const list = [...PAROLE]; const r = rng(20261126);
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  const n = Math.round((Date.parse(day + 'T12:00:00Z') - Date.parse('2026-11-26T12:00:00Z')) / 864e5);
  return list[((n % list.length) + list.length) % list.length];
}
function evaluate(guess, sol) {
  const res = Array(5).fill('x'), left = {};
  for (let i = 0; i < 5; i++) { if (guess[i] === sol[i]) res[i] = 'g'; else left[sol[i]] = (left[sol[i]] || 0) + 1; }
  for (let i = 0; i < 5; i++) if (res[i] !== 'g' && left[guess[i]]) { res[i] = 'y'; left[guess[i]]--; }
  return res;
}
// 🎨 skin dei giochi comprate nel negozio (look.skin_<gioco> = id)
// 🔊 suoni della macchina da scrivere, sintetizzati (niente file da scaricare)
const olvSuono = (() => { let ac = null;
  const ctx = () => { try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch { return null; } };
  const on = () => localStorage.getItem('olv-suono') !== '0';
  const rumore = (dur, freq, q, vol, t0 = 0) => { const a = ctx(); if (!a) return; const n = Math.floor(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 6);
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); src.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
    src.connect(f).connect(g).connect(a.destination); src.start(a.currentTime + t0); };
  return {
    on, toggle() { localStorage.setItem('olv-suono', on() ? '0' : '1'); return on(); },
    tasto() { if (!on()) return; rumore(0.05, 1800 + Math.random() * 600, 1.2, 0.9); rumore(0.03, 400, 0.8, 0.5, 0.012); },
    spazio() { if (!on()) return; rumore(0.06, 900, 1, 0.6); },
    ding() { if (!on()) return; const a = ctx(); if (!a) return; const o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = 2350; g.gain.setValueAtTime(0.25, a.currentTime + 0.05); g.gain.exponentialRampToValueAtTime(0.001, a.currentTime + 1.2);
      o.connect(g).connect(a.destination); o.start(a.currentTime + 0.05); o.stop(a.currentTime + 1.25); rumore(0.35, 600, 0.6, 0.35, 0.25); },
    carrello() { if (!on()) return; const a = ctx(); if (!a) return; for (let i = 0; i < 14; i++) rumore(0.02, 2400 - i * 60, 3, 0.25, i * 0.018); rumore(0.08, 300, 0.7, 0.9, 0.27); },
    rullo() { if (!on()) return; for (let i = 0; i < 9; i++) rumore(0.025, 1200, 2, 0.35, i * 0.045); },
  }; })();
const skinAttiva = (g) => { if (S.prova?.g === g && Date.now() < S.prova.until) return S.prova.id; const id = S.me?.look?.['skin_' + g]; return id && ownedUntil(`skin:${g}-${id}`) !== undefined ? id : null; };
// 🎁 prova gratis: ogni skin si può usare gratis per 20 minuti, una volta sola
// la prova è segnata sul server (tabella skin_prove, una riga per skin): cambiare telefono o svuotare i dati non la ridà
const provaUsata = (sk) => { const k = `${sk.gioco}-${sk.id}`; if (S.prove?.has(k)) return true; try { return !!localStorage.getItem('prova-' + k); } catch { return false; } };
async function provaSkin(sk) {
  if (ownedUntil(`skin:${sk.gioco}-${sk.id}`) !== undefined) { const g = gameCatalog().find((x) => x.id === sk.gioco); if (g) playGame(g); return; }
  const giaUsata = () => { toast('Hai già usato la prova gratis di questa skin: la trovi nel negozio 🛍️', 3500); openNegozio('skin'); };
  if (provaUsata(sk)) return giaUsata();
  const k = `${sk.gioco}-${sk.id}`, { error } = await sb.from('skin_prove').insert({ skin: k });
  if (error) { if (error.code === '23505') { (S.prove ||= new Set()).add(k); return giaUsata(); } return toast(errMsg(error)); }
  (S.prove ||= new Set()).add(k); try { localStorage.setItem('prova-' + k, String(Date.now())); } catch {}
  S.prova = { g: sk.gioco, id: sk.id, until: Date.now() + 20 * 60e3 };
  clearTimeout(S.provaT); S.provaT = setTimeout(() => { S.prova = null; toast(`🎁 La prova di «${sk.nome}» è finita: ti è piaciuta? La trovi nel negozio`, 6000); }, 20 * 60e3);
  toast(`🎁 «${sk.nome}» gratis per 20 minuti: buon divertimento!`, 4000);
  const g = gameCatalog().find((x) => x.id === sk.gioco); if (g) setTimeout(() => playGame(g), 300);
}
function gameParola() {
  const olv = skinAttiva('parola') === 'olivetti', dal = !olv && daltoniciOn(); // 👁️ daltonici: arancione e azzurro al posto di verde e giallo (l'Olivetti usa già cerchi e sottolineature)
  let battuta = -1; // indice dell'ultima lettera battuta (per l'animazione del martelletto)
  const day = todayRome(), sol = wordOfDay(day), key = `parola-${day}-${S.me.id}`;
  let guesses = JSON.parse(localStorage.getItem(key) || '[]'), cur = '';
  const won = () => guesses.includes(sol), over = () => won() || guesses.length >= 6;
  const boardEl = h('div', { class: 'board' + (dal ? ' dal' : '') }), kbEl = h('div', { class: 'kb' + (dal ? ' dal' : '') }), msg = h('div', { class: 'center', style: 'min-height:28px;font-weight:700' });
  function draw() {
    boardEl.replaceChildren(...Array.from({ length: 6 }, (_, r) => {
      const g = guesses[r], ev = g ? evaluate(g, sol) : null, txt = g || (r === guesses.length ? cur : '');
      return h('div', { class: 'r' + (olv && ev && r === guesses.length - 1 && justSent ? ' carrello nuova' : '') }, Array.from({ length: 5 }, (_, i) => h('div', { class: 'tile' + (ev ? ' ' + ev[i] : txt[i] ? ' filled' : '') + (olv && !g && r === guesses.length && i === battuta ? ' battuta' : ''), style: olv && ev ? `--d:${i * 120}ms;--rot:${((i * 37 + r * 11) % 9) - 4}deg` : '' }, txt[i] || '')));
    }));
    justSent = false;
    const st = {};
    guesses.forEach((g) => evaluate(g, sol).forEach((v, i) => { const c = g[i], o = st[c]; if (v === 'g' || (v === 'y' && o !== 'g') || !o) st[c] = v; }));
    kbEl.replaceChildren(...['qwertyuiop', 'asdfghjkl', '⌫zxcvbnm⏎'].map((row) => h('div', { class: 'kr' }, [...row].map((k) =>
      h('button', { class: 'key' + (k === '⌫' || k === '⏎' ? ' wide' : '') + (st[k] ? ' ' + st[k] : ''), onclick: () => press(k) }, k === '⏎' ? 'Invio' : k)))));
    if (over()) {
      kbEl.style.display = 'none';
      const n = won() ? guesses.length : 7;
      const grid = guesses.map((g) => evaluate(g, sol).map((v) => (dal ? { g: '🟧', y: '🟦', x: '⬜' } : { g: '🟩', y: '🟨', x: '⬜' })[v]).join('')).join('\n');
      if (olv && !foglioMostrato) { foglioMostrato = true; setTimeout(() => foglioFinale(n), 900); }
      msg.replaceChildren(h('div', {}, won() ? `Bravo! L'hai trovata in ${n} ${n === 1 ? 'tentativo' : 'tentativi'} 🎉` : `Peccato! La parola era: ${sol.toUpperCase()}`),
        h('button', { class: 'btn ghost', style: 'margin-top:10px', onclick: async () => {
          const { error } = await sb.from('messages').insert({ circle_id: S.circleId, user_id: S.me.id, body: `🔤 Parola del giorno ${won() ? n : 'X'}/6\n${grid}` + (olv ? `\n🖋️ battuta a macchina da ${S.me.username}` : '') });
          toast(error ? errMsg(error) : 'Risultato mandato in chat! 💬');
        } }, '💬 Manda il risultato in chat'),
        h('button', { class: 'btn condividi-fuori', style: 'margin-top:8px', onclick: () => condividiRisultato(`🔤 Parola del giorno · ${new Date().toLocaleDateString('it-IT', { day: 'numeric', month: 'short' })}\n${won() ? n : 'X'}/6\n${grid}`, 'parola') }, '📤 Sfida chi non è su Chiacchiere'));
    }
  }
  let justSent = false, foglioMostrato = over();
  function foglioFinale(n) { // il foglio esce dal rullo e si posa sulla scrivania col timbro
    const box = boardEl.closest('.olv'); if (!box) return;
    const f = h('div', { class: 'olv-foglio' }, h('div', { class: 'olv-foglio-t' }, 'PAROLA DEL GIORNO'), h('div', { class: 'olv-foglio-d' }, new Date().toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })),
      h('div', { class: 'olv-foglio-p' }, sol.toUpperCase()), h('div', { class: 'olv-foglio-n' }, won() ? `${n}/6` : 'X/6'),
      h('div', { class: 'olv-timbro' + (won() ? '' : ' no') }, won() ? 'INDOVINATA ✓' : 'NON TROVATA'), h('button', { class: 'olv-foglio-x', onclick: () => f.remove() }, 'Riponi il foglio'));
    box.append(f); navigator.vibrate?.([8, 60, 8, 60, 30]); olvSuono.rullo();
  }
  async function press(k) {
    if (over()) return;
    if (k === '⌫' || k === 'Backspace') { cur = cur.slice(0, -1); battuta = -1; if (olv) olvSuono.spazio(); }
    else if (k === '⏎' || k === 'Enter') {
      if (cur.length < 5) { boardEl.children[guesses.length]?.classList.add('shake'); setTimeout(() => boardEl.children[guesses.length]?.classList.remove('shake'), 400); msg.textContent = 'Servono 5 lettere'; return; }
      guesses.push(cur); cur = ''; battuta = -1; justSent = true; localStorage.setItem(key, JSON.stringify(guesses)); if (olv) { navigator.vibrate?.([5, 50, 25]); olvSuono.carrello(); }
      if (over()) saveScore('parola', won() ? guesses.length : 7, { tentativi: guesses.length });
    } else if (/^[a-z]$/i.test(k) && cur.length < 5) { cur += k.toLowerCase(); battuta = cur.length - 1; if (olv) { navigator.vibrate?.(cur.length === 5 ? [6, 40, 20] : 6); olvSuono.tasto(); if (cur.length === 5) olvSuono.ding(); } }
    msg.textContent = ''; draw();
  }
  const onKey = (e) => { if (e.ctrlKey || e.metaKey) return; press(e.key); };
  document.addEventListener('keydown', onKey);
  draw();
  if (olv && !guesses.length && !over()) setTimeout(() => olvSuono.rullo(), 250);
  openSheet(h('div', { class: olv ? 'olv' : '' }, h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, olv ? '🖋️ Parola del giorno' : '🔤 Parola del giorno'),
    olv ? h('button', { class: 'btn plain olv-audio', 'aria-label': 'Suono', onclick: (e) => { e.currentTarget.textContent = olvSuono.toggle() ? '🔊' : '🔇'; olvSuono.tasto(); } }, olvSuono.on() ? '🔊' : '🔇') : null,
    h('button', { class: 'btn plain', onclick: closeSheet }, '✕')),
  olv ? h('p', { class: 'muted small olv-leg' }, h('span', { class: 'lg g' }, 'A'), ' giusta · ', h('span', { class: 'lg y' }, 'A'), ' c\'è, altro posto · ', h('span', { class: 'lg x' }, 'A'), ' non c\'è')
    : h('p', { class: 'muted small' }, dal ? '🟧 lettera giusta al posto giusto · 🟦 c\'è ma in un altro posto · ⬜ non c\'è' : '🟩 lettera giusta al posto giusto · 🟨 c\'è ma in un altro posto · ⬜ non c\'è'),
  olv ? h('div', { class: 'olv-macchina' }, h('div', { class: 'olv-rullo' }, h('i'), h('i')), h('div', { class: 'olv-carta' + (guesses.length || over() ? '' : ' entra') }, boardEl), h('div', { class: 'olv-corpo' }, h('span', {}, 'olivetti'), h('small', {}, 'Lettera 22'))) : boardEl, msg, kbEl,
  h('button', { class: 'btn ghost block', style: 'margin-top:14px', onclick: () => { closeSheet(); setTimeout(() => openParolaInfinita(), 250); } }, '♾️ Parola infinita')), () => { document.removeEventListener('keydown', onKey); if (S.tab === 'giochi') render(); });
}

/* --- Riflessi --- */
async function gameRiflessi() {
  const { data: done } = await sb.from('game_scores').select('score').eq('user_id', S.me.id).eq('game', 'riflessi').eq('day', todayRome()).maybeSingle();
  if (skinAttiva('riflessi') === 'west') {
    const { riflessiWest } = await import('./farwest.js?v=263');
    riflessiWest({ done, me: S.me, salva: (avg, det) => saveScore('riflessi', avg, det),
      chat: async (body) => { const { error } = await sb.from('messages').insert({ circle_id: S.circleId, user_id: S.me.id, body }); if (error) toast(errMsg(error)); return !error; },
      onClose: () => { if (S.tab === 'giochi') render(); } });
    return;
  }
  const ROUNDS = 5; let times = [], state = 'idle', t0 = 0, timer = null;
  // 👁️ daltonici: niente rosso/verde ma blu scuro con ✋ e giallo acceso con ⚡ (si capisce anche dalla forma)
  const dal = daltoniciOn(), pad = h('div', { class: 'reflex-pad' + (dal ? ' dal' : '') }), info = h('p', { class: 'center muted' });
  const set = (cls, txt) => { pad.className = 'reflex-pad ' + cls + (dal ? ' dal' : ''); pad.textContent = txt; };
  function next() {
    state = 'wait'; set('wait', dal ? '✋\nAspetta…' : 'Aspetta il verde…'); pad.style.whiteSpace = 'pre-line';
    timer = setTimeout(() => { state = 'go'; t0 = performance.now(); set('go', dal ? '👆\nTOCCA!' : 'TOCCA!'); }, 1200 + Math.random() * 2500);
  }
  function finish() {
    const avg = Math.round(times.reduce((a, b) => a + b, 0) / times.length);
    state = 'end'; set('', `Media: ${avg} ms\nTocca per rigiocare`);
    pad.style.whiteSpace = 'pre-line';
    if (!done) { saveScore('riflessi', avg, { tempi: times }); info.textContent = 'Punteggio salvato in classifica! 🏆'; }
    else info.textContent = `Allenamento: in classifica resta il tuo primo risultato (${done.score} ms).`;
  }
  pad.addEventListener('pointerdown', () => {
    if (state === 'idle' || state === 'end') { times = []; info.textContent = `Tentativo 1 di ${ROUNDS}`; next(); }
    else if (state === 'wait') { clearTimeout(timer); state = 'early'; set('', 'Troppo presto! 😅\nTocca per riprovare'); pad.style.whiteSpace = 'pre-line'; }
    else if (state === 'early') next();
    else if (state === 'go') {
      times.push(Math.round(performance.now() - t0));
      if (times.length >= ROUNDS) return finish();
      state = 'between'; set('', `${times.at(-1)} ms\nTocca per continuare`); pad.style.whiteSpace = 'pre-line';
      info.textContent = `Tentativo ${times.length + 1} di ${ROUNDS}`;
    } else if (state === 'between') next();
  });
  set('', 'Tocca per iniziare');
  info.textContent = done ? `Oggi hai già fatto ${done.score} ms: ora è solo allenamento.` : `${ROUNDS} tentativi, conta la media. Il primo giro va in classifica!`;
  openSheet(h('div', {}, h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, '⚡ Riflessi'),
    h('button', { class: 'btn plain', onclick: closeSheet }, '✕')), info, pad),
  () => { clearTimeout(timer); if (S.tab === 'giochi') render(); });
}

/* ============ AMICI ============ */
// 👥 chi c'è in quale cerchia: tutte le tue cerchie con i membri (tocchi una cerchia e ci entri)
async function cerchieCard() {
  const box = h('div', { class: 'card' }, h('h2', {}, '👥 Le tue cerchie'), h('p', { class: 'muted small' }, 'Carico…'));
  const ids = S.circles.map((c) => c.id);
  sb.from('circle_members').select('circle_id,user_id,profiles(id,username,avatar,color,title,look)').in('circle_id', ids).then(({ data }) => {
    const per = new Map(ids.map((id) => [id, []])); (data || []).forEach((r) => r.profiles && per.get(r.circle_id)?.push(r.profiles));
    box.replaceChildren(h('h2', {}, '👥 Le tue cerchie'), h('p', { class: 'muted small', style: 'margin-top:-4px' }, 'Chi c\'è in ogni gruppo. Tocca un gruppo per entrarci.'),
      ...S.circles.map((c) => { const L = (per.get(c.id) || []).sort((a, b) => (a.id === S.me.id) - (b.id === S.me.id) || a.username.localeCompare(b.username));
        return h('div', { class: 'cc-cerchia' + (c.id === S.circleId ? ' on' : ''), onclick: () => { if (c.id !== S.circleId) { S.tab = 'chat'; openCircle(c.id); } } },
          h('div', { class: 'cc-tit' }, h('b', {}, c.name), h('small', {}, `${L.length} ${L.length === 1 ? 'persona' : 'persone'}${c.id === S.circleId ? ' · sei qui' : ''}`)),
          h('div', { class: 'cc-membri' }, L.map((m) => h('span', { class: 'cc-m' }, avatarEl(m, 'sm'), m.id === S.me.id ? 'Tu' : m.username, m.id === c.owner ? ' 👑' : ''))),
          // si vede solo la prima fila; la freccetta apre tutti (con 100 persone sarebbe un muro di nomi)
          L.length > 4 ? h('button', { class: 'cc-tutti', onclick: (e) => { e.stopPropagation(); const card = e.currentTarget.parentElement, aperto = card.classList.toggle('aperto'); e.currentTarget.textContent = aperto ? '▴ chiudi' : `▾ vedi tutti e ${L.length}`; } }, `▾ vedi tutti e ${L.length}`) : null);
      }));
  });
  return box;
}
async function tabAmici(root) {
  const me = S.me.id;
  if (S.circles.length > 1) root.append(await cerchieCard());
  const [fr, inv] = await Promise.all([
    sb.from('friendships').select('requester,addressee,status'),
    sb.from('circle_invites').select('id,circle_id,inviter,circles(name)').eq('invitee', me),
  ]);
  const rel = fr.data || [];
  const otherOf = (r) => (r.requester === me ? r.addressee : r.requester);
  const ids = [...new Set([...rel.map(otherOf), ...(inv.data || []).map((i) => i.inviter)])];
  const people = new Map();
  if (ids.length) {
    const { data } = await sb.from('profiles').select('id,username,avatar,color,title,look').in('id', ids);
    (data || []).forEach((p) => people.set(p.id, p));
  }
  const pp = (id) => people.get(id) || person(id);
  const statusOf = (id) => {
    const r = rel.find((x) => otherOf(x) === id);
    if (!r) return 'none';
    if (r.status === 'accepted') return 'friend';
    return r.requester === me ? 'sent' : 'received';
  };
  const c = circle();

  // ricerca
  const results = h('div');
  let tmr;
  const q = h('input', { class: 'input', type: 'search', placeholder: 'Cerca una persona per nome…', autocapitalize: 'none',
    oninput: () => { clearTimeout(tmr); tmr = setTimeout(search, 300); } });
  async function search() {
    const term = q.value.trim();
    if (term.length < 2) return results.replaceChildren();
    const { data, error } = await sb.rpc('search_profiles', { q: term });
    if (error) return results.replaceChildren(h('p', { class: 'error' }, errMsg(error)));
    if (!data.length) return results.replaceChildren(h('p', { class: 'muted small', style: 'margin:10px 0 0' }, 'Nessuno con questo nome.'));
    data.forEach((p) => people.set(p.id, p));
    results.replaceChildren(...data.map((p) => personRow(p, actionFor(p.id))));
  }
  function actionFor(id) {
    const st = statusOf(id);
    if (st === 'friend') return h('span', { class: 'done-tag' }, '✓ Amici');
    if (st === 'sent') return h('span', { class: 'muted small' }, 'Richiesta inviata');
    if (st === 'received') return h('button', { class: 'btn small', onclick: () => respond(id, true) }, 'Accetta');
    return h('button', { class: 'btn small ghost', onclick: async (e) => {
      e.target.disabled = true;
      const { data, error } = await sb.rpc('send_friend_request', { target: id });
      if (error) { e.target.disabled = false; return toast(errMsg(error)); }
      toast(data === 'accepted' ? 'Ora siete amici! 🎉' : 'Richiesta inviata 👍'); render();
    } }, '➕ Amico');
  }
  async function respond(id, ok) {
    const { error } = await sb.rpc('respond_friend_request', { other: id, accept: ok });
    if (error) return toast(errMsg(error));
    toast(ok ? 'Ora siete amici! 🎉' : 'Richiesta rifiutata'); loadPending(); render();
  }
  const personRow = (p, action) => h('div', { class: 'rank' }, avatarEl(p, 'sm'), h('div', { style: 'flex:1;font-weight:700' }, p.username), action);

  const received = rel.filter((r) => r.status === 'pending' && r.addressee === me);
  const friends = rel.filter((r) => r.status === 'accepted').map(otherOf);
  const invites = inv.data || [];

  root.append(h('div', { class: 'card' }, h('h2', {}, '🔎 Trova persone'),
    h('p', { class: 'muted small' }, 'Si vede solo il nome. Nessuno entra nelle tue cerchie senza un tuo invito.'), q, results));
  // 🌍 chi usa l'app
  const everyone = h('div', {}, h('p', { class: 'muted small' }, 'Carico…'));
  root.append(h('div', { class: 'card' }, h('h2', {}, '🌍 Chi usa Chiacchiere'), everyone));
  sb.rpc('app_users').then(({ data }) => {
    const list = (data || []).filter((p) => statusOf(p.id) !== 'friend');
    list.forEach((p) => people.set(p.id, p));
    list.sort((a, b) => (statusOf(b.id) === 'received') - (statusOf(a.id) === 'received'));
    fill(everyone, list.length ? list.map((p) => personRow(p, actionFor(p.id)))
      : h('p', { class: 'muted small', style: 'margin:0' }, 'Sei già amico di tutti quelli che usano l\'app! 🎉 Invita qualcun altro con il link.'));
  });

  if (invites.length || received.length) {
    root.append(h('div', { class: 'card', style: 'border-color:var(--brand)' }, h('h2', {}, '📬 Per te'),
      invites.map((i) => h('div', { class: 'rank' }, avatarEl(pp(i.inviter), 'sm'),
        h('div', { style: 'flex:1' }, h('b', {}, pp(i.inviter).username), ' ti invita in ', h('b', {}, `«${i.circles?.name || 'una cerchia'}»`)),
        h('button', { class: 'btn small', onclick: async () => {
          const { data, error } = await sb.rpc('respond_circle_invite', { inv: i.id, accept: true });
          if (error) return toast(errMsg(error));
          await loadCircles(); loadPending(); toast('Sei entrato nella cerchia! 🎉'); S.tab = 'oggi'; openCircle(data);
        } }, 'Entra'),
        h('button', { class: 'btn small plain', 'aria-label': 'Rifiuta', onclick: async () => {
          await sb.rpc('respond_circle_invite', { inv: i.id, accept: false }); loadPending(); render();
        } }, '✕'))),
      received.map((r) => h('div', { class: 'rank' }, avatarEl(pp(r.requester), 'sm'),
        h('div', { style: 'flex:1' }, h('b', {}, pp(r.requester).username), ' vuole essere tuo amico'),
        h('button', { class: 'btn small', onclick: () => respond(r.requester, true) }, 'Accetta'),
        h('button', { class: 'btn small plain', 'aria-label': 'Rifiuta', onclick: () => respond(r.requester, false) }, '✕')))));
  }

  root.append(h('div', { class: 'card' }, h('h2', {}, `💛 I tuoi amici (${friends.length})`),
    friends.length ? friends.map((id) => {
      const inCircle = S.members.has(id);
      return personRow(pp(id), inCircle ? h('span', { class: 'muted small' }, `già in «${c.name}»`)
        : h('button', { class: 'btn small ghost', onclick: async (e) => {
          e.target.disabled = true;
          const { error } = await sb.rpc('invite_to_circle', { c: S.circleId, target: id });
          if (error) { e.target.disabled = false; return toast(errMsg(error)); }
          e.target.textContent = 'Invitato ✓'; toast(`Invito mandato per «${c.name}»`);
        } }, `Invita in «${c.name}»`));
    }) : h('p', { class: 'muted small', style: 'margin:0' }, 'Ancora nessuno. Cerca un nome qui sopra!')));
}

// aggiungere alla cerchia le persone che usano già l'app (prima gli amici)
async function addFromApp(c) {
  const list = h('div', { class: 'stack', style: 'margin-top:10px' }, h('p', { class: 'muted small' }, 'Carico…'));
  const q = h('input', { class: 'input', type: 'search', placeholder: 'Filtra per nome…', autocapitalize: 'none', oninput: () => draw() });
  openSheet(h('div', {}, h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, `➕ Aggiungi a «${c.name}»`), h('button', { class: 'btn plain', onclick: closeSheet }, '✕')),
    h('p', { class: 'muted small' }, 'Gli arriva un invito: entra appena lo accetta, e diventate anche amici.'), q, list));
  const [{ data: users }, { data: fr }, { data: sent }] = await Promise.all([
    sb.rpc('app_users'), sb.from('friendships').select('requester,addressee,status').eq('status', 'accepted'),
    sb.from('circle_invites').select('invitee').eq('circle_id', c.id)]);
  const friends = new Set((fr || []).map((r) => (r.requester === S.me.id ? r.addressee : r.requester)));
  const invited = new Set((sent || []).map((r) => r.invitee));
  const all = (users || []).filter((p) => !S.members.has(p.id)).sort((a, b) => friends.has(b.id) - friends.has(a.id) || a.username.localeCompare(b.username));
  function draw() {
    const t = q.value.trim().toLowerCase();
    const show = all.filter((p) => !t || p.username.toLowerCase().includes(t));
    fill(list, show.length ? show.map((p) => h('div', { class: 'rank' }, avatarEl(p, 'sm'),
      h('div', { style: 'flex:1' }, h('b', {}, p.username), friends.has(p.id) ? h('div', { class: 'small muted' }, '💛 amico') : null),
      invited.has(p.id) ? h('span', { class: 'muted small' }, 'Invitato ✓') : h('button', { class: 'btn small', onclick: async (e) => {
        e.target.disabled = true;
        const { error } = await sb.rpc('invite_to_circle', { c: c.id, target: p.id });
        if (error) { e.target.disabled = false; return toast(errMsg(error)); }
        invited.add(p.id); draw(); toast(`Invito mandato a ${p.username} 📬`);
      } }, '➕ Invita')))
      : h('p', { class: 'muted small center' }, all.length ? 'Nessuno con questo nome.' : 'Sono già tutti nella cerchia! Per gli altri usa il link 📤'));
  }
  draw();
}

/* ============ PROFILO ============ */
/* ============ 🏆 TROFEI, PREMI E CAMPIONI ============ */
async function loadCrowns() {
  const { data } = await sb.from('campioni').select('week,cat,user_id').order('week', { ascending: false }).limit(30);
  const w = data?.[0]?.week, camp = (data || []).filter((x) => x.week === w);
  // i campioni sono di tutta l'app: carico anche chi non è nella cerchia aperta, così non compare "Qualcuno"
  S.altri ??= new Map();
  const manca = [...new Set(camp.map((x) => x.user_id))].filter((id) => !S.members.has(id) && !S.altri.has(id));
  if (manca.length) { const { data: pp } = await sb.from('profiles').select('id,username,avatar,color,look,title').in('id', manca); (pp || []).forEach((x) => S.altri.set(x.id, x)); }
  S.campioni = camp; S.campWeek = w;
  S.crowns = new Set(S.campioni.map((x) => x.user_id));
  if (S.crowns.size && ['chat', 'profilo', 'oggi'].includes(S.tab)) render();
}
async function checkTrofei(party = true) {
  if (S.solo) return;
  S.trofeiAt = Date.now();
  const { data, error } = await sb.rpc('trofei_stato');
  if (error || !data) return;
  S.trofei = data;
  if (S.tab === 'profilo' && !document.querySelector('.overlay')) render();
  if (party && data.nuovi?.length) { const tr = data.nuovi.filter((x) => x.trofeo), n = data.nuovi.map((x) => (x.trofeo ? x.trofeo + x.tier : x.premio)).join(); postaAgg('tr:' + n, '🏆', tr.length > 1 ? `${tr.length} nuovi trofei!` : tr.length ? `Nuovo trofeo: ${trofeoDef(tr[0].trofeo)?.[2] || ''}` : 'Nuovo premio!', 'Tocca per vedere cosa hai vinto', { f: 'trofei', nuovi: data.nuovi }); }
}
const trofeoDef = (id) => TROFEI.find((t) => t[0] === id);
function trofeiParty(nuovi) {
  const tr = nuovi.filter((x) => x.trofeo).sort((a, b) => b.tier - a.tier), pr = nuovi.filter((x) => x.premio);
  const best = tr[0], d = best && trofeoDef(best.trofeo);
  const fxNew = pr.map((x) => x.premio).find((x) => x.startsWith('fx:'))?.slice(3), frNew = pr.map((x) => x.premio).find((x) => x.startsWith('frame:'))?.slice(6);
  const wrap = h('div', { class: 'tr-party', onclick: (e) => { if (e.target === wrap) wrap.remove(); } });
  const wear = async (look) => { await saveLook({ ...(S.me.look || {}), ...look }); wrap.remove(); };
  wrap.append(h('div', { class: 'card' },
    d ? [h('span', { class: 'big-ico' }, d[1]), h('h2', { style: 'margin:6px 0 2px' }, tr.length > 1 ? `${tr.length} nuovi trofei!` : `Trofeo ${['', 'di bronzo', "d'argento", "d'oro"][best.tier]}!`),
      h('p', { style: 'margin:0 0 8px' }, tr.map((x) => `${['', '🥉', '🥈', '🥇'][x.tier]} ${trofeoDef(x.trofeo)?.[2] || x.trofeo}`).join(' · '))] : h('h2', {}, '🎁 Nuovo premio!'),
    fxNew ? h('div', { style: 'margin:10px 0' }, h('div', { class: 'row', style: 'justify-content:center;gap:12px' }, avatarEl({ ...S.me, look: { ...(S.me.look || {}), fx: fxNew } }, 'big'),
      h('div', { style: 'text-align:left' }, h('b', {}, 'Avatar animato sbloccato!'), h('div', { class: 'muted small' }, FX[fxNew].name))),
      h('button', { class: 'btn block', style: 'margin-top:10px', onclick: () => wear({ fx: fxNew }) }, '✨ Indossalo')) : null,
    frNew ? h('div', { style: 'margin:10px 0' }, h('div', { class: 'row', style: 'justify-content:center;gap:12px' }, avatarEl({ ...S.me, look: { ...(S.me.look || {}), frame: frNew } }, 'big'),
      h('div', { style: 'text-align:left' }, h('b', {}, 'Nuova cornice!'), h('div', { class: 'muted small' }, FRAMES[frNew].name))),
      h('button', { class: 'btn block', style: 'margin-top:10px', onclick: () => wear({ frame: frNew }) }, '🖼️ Mettila')) : null,
    h('button', { class: 'btn plain block', style: 'margin-top:6px', onclick: () => { wrap.remove(); S.profSez = 'trofei'; S.tab = 'profilo'; render(); setTimeout(() => document.getElementById('trofei')?.scrollIntoView({ behavior: 'smooth' }), 250); } }, '🏆 Vedi la bacheca')));
  document.body.append(wrap); navigator.vibrate?.([20, 60, 20, 60, 40]);
  for (let i = 0; i < 30; i++) { const e = h('span', { class: 'bo-fly' }, ['🎉', '✨', '🏆', '⭐', '🎊'][i % 5]); e.style.left = innerWidth / 2 + 'px'; e.style.top = innerHeight * 0.45 + 'px'; e.style.zIndex = 10000; e.style.setProperty('--dx', (Math.random() - 0.5) * 340 + 'px'); e.style.setProperty('--dy', -60 - Math.random() * 300 + 'px'); e.style.animationDelay = i * 25 + 'ms'; document.body.append(e); setTimeout(() => e.remove(), 1700); }
}
async function saveLook(look) {
  const clean = Object.fromEntries(Object.entries(look).filter(([, v]) => v));
  const { data, error } = await sb.from('profiles').update({ look: clean }).eq('id', S.me.id).select('look').single();
  if (error) return toast(errMsg(error));
  S.me.look = data.look; S.members.set(S.me.id, S.me);
  toast(Object.keys(clean).length ? '✨ Ecco il tuo nuovo look!' : 'Look tolto'); render();
}
function trofeoSheet(t) {
  const [id, ico, name, unit, th] = t, v = +(S.trofei?.valori?.[id] || 0), tier = S.trofei?.trofei?.[id] || 0, fx = TROFEO_FX[id];
  if (id === 'labirinto') return openSheet(h('div', { class: 'stack center' }, h('div', { style: 'font-size:56px' }, ico), h('h2', { style: 'margin:0' }, name), h('p', {}, tier ? '🥇 È tuo. Tu sai perché.' : '🤫 Come si ottiene? Non te lo dico.'), h('button', { class: 'btn plain block', onclick: closeSheet }, 'Ok')));
  openSheet(h('div', {}, h('div', { class: 'row' }, h('span', { style: 'font-size:2.6rem' }, ico), h('div', { style: 'flex:1' }, h('h2', { style: 'margin:0' }, name), h('div', { class: 'muted small' }, tier ? `Hai il ${TIER[tier]} ${['', '🥉', '🥈', '🥇'][tier]}` : 'Ancora da conquistare')), h('button', { class: 'btn plain', onclick: closeSheet }, '✕')),
    h('p', {}, `Ora: ${v.toLocaleString('it-IT')} ${unit}`),
    th.map((x, i) => h('div', { class: 'row', style: 'gap:8px;margin:6px 0' }, h('span', {}, ['🥉', '🥈', '🥇'][i]), h('div', { style: 'flex:1' }, h('div', { class: 'small', style: 'font-weight:700' }, `${TIER[i + 1]}: ${x.toLocaleString('it-IT')} ${unit}`), h('div', { class: 'tr-bar' }, h('div', { class: 'bo-bar' }, h('i', { style: `width:${Math.min(100, (v / x) * 100)}%` })))), v >= x ? '✅' : '')),
    fx ? h('div', { class: 'row', style: 'gap:10px;margin-top:12px;background:#fff8e1;border-radius:14px;padding:10px' }, avatarEl({ ...S.me, look: { fx } }, ''), h('div', { class: 'small' }, h('b', {}, 'Premio dell\'oro: '), `l'avatar animato «${FX[fx].name}». Lo vince subito anche il campione della settimana!`)) : null));
}
function trofeiCards() {
  const st = S.trofei, mine = new Set(st?.premi || []), look = S.me.look || {};
  const tierN = (n) => Object.values(st?.trofei || {}).filter((x) => x >= n).length;
  const trofei = h('div', { class: 'card', id: 'trofei' }, h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, '🏆 Trofei'), h('span', { class: 'muted small' }, `🥇 ${tierN(3)} · 🥈 ${tierN(2) - tierN(3)} · 🥉 ${tierN(1) - tierN(2)}`)),
    st ? h('div', { class: 'tr-grid' }, TROFEI.map((t) => { const tier = st.trofei?.[t[0]] || 0, v = +(st.valori?.[t[0]] || 0), next = t[4][Math.min(2, tier)];
      return h('button', { class: 'tr t' + tier, onclick: () => trofeoSheet(t) }, h('span', { class: 'ti' }, t[1]), h('small', {}, t[2]), tier < 3 ? h('div', { class: 'tb' }, h('i', { style: `width:${Math.min(100, (v / next) * 100)}%` })) : null, tier ? h('span', { class: 'tm' }, ['', '🥉', '🥈', '🥇'][tier]) : null); }))
      : h('p', { class: 'muted small' }, 'Carico i tuoi trofei…'));
  const fxIds = Object.keys(FX), frIds = Object.keys(FRAMES);
  const fxBtn = (id) => { const own = mine.has('fx:' + id), on = look.fx === id, how = Object.entries(TROFEO_FX).find(([, f]) => f === id)?.[0];
    return h('button', { class: (on ? 'on' : '') + (own ? '' : ' no'), onclick: () => (own ? saveLook({ ...look, fx: on ? null : id }) : toast(`🔒 Si vince col trofeo d'oro «${trofeoDef(how)?.[2] || ''}»${Object.values(CAMPIONE_FX).includes(id) ? ' o diventando campione della settimana' : ''}`, 3500)) },
      avatarEl({ color: S.me.color, avatar: S.me.avatar, look: { fx: id } }, ''), h('small', {}, own ? FX[id].name : '🔒 ' + FX[id].name)); };
  const frBtn = (id) => { const own = mine.has('frame:' + id), on = look.frame === id;
    return h('button', { class: (on ? 'on' : '') + (own ? '' : ' no'), onclick: () => (own ? saveLook({ ...look, frame: on ? null : id }) : toast(`🔒 Serve: ${FRAMES[id].how}`, 3000)) },
      avatarEl({ color: S.me.color, avatar: S.me.avatar, look: { frame: id } }, ''), h('small', {}, own ? FRAMES[id].name : '🔒 ' + FRAMES[id].how)); };
  const armadio = h('div', { class: 'card', id: 'armadio' }, h('h2', {}, '👕 Armadio'),
    h('p', { class: 'muted small', style: 'margin-top:-4px' }, 'Gli avatar animati si vincono col trofeo d\'oro di un gioco o diventando campione della settimana. Le cornici arrivano collezionando trofei.'),
    h('label', {}, 'Avatar animati'), h('div', { class: 'ward' }, fxIds.map(fxBtn)),
    h('label', { style: 'margin-top:12px' }, 'Cornici'), h('div', { class: 'ward' }, frIds.map(frBtn)));
  const camp = S.campioni?.length ? h('div', { class: 'card' }, h('h2', {}, '👑 Campioni della settimana'),
    h('p', { class: 'muted small', style: 'margin-top:-4px' }, `Settimana dal ${new Date(S.campWeek).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}. Ogni lunedì si ricomincia: il migliore di ogni gioco vince l'avatar animato e la corona per 7 giorni.`),
    S.campioni.map((c) => { const p = S.members.get(c.user_id) || { username: 'Un amico', avatar: '🙂', color: '#ccc' };
      return h('div', { class: 'camp-row' }, h('span', { style: 'font-size:1.4rem' }, CAMPIONI[c.cat]?.[0] || '🏆'), h('div', { style: 'flex:1' }, h('b', {}, CAMPIONI[c.cat]?.[1] || c.cat), h('div', { class: 'muted small' }, p.username)), avatarEl({ ...p, id: null }, 'sm')); }))
    : h('div', { class: 'card' }, h('h2', {}, '👑 Campioni della settimana'), h('p', { class: 'muted small' }, 'Ogni lunedì il migliore della settimana di ogni gioco vince un avatar animato e la corona sul profilo. Gioca per essere il primo!'));
  if (!st && !S.trofeiLoading) { S.trofeiLoading = true; checkTrofei().finally(() => (S.trofeiLoading = false)); }
  const coppe = h('div'); import('./coppa.js?v=263').then((m) => m.bachecaCoppe({ sb, h, uid: S.me.id })).then((b) => coppe.replaceWith(b)).catch(() => {});
  return [trofei, coppe, camp, armadio];
}

// 👤 Profilo a scatole: in cima chi sei e il tasto per invitare; sotto le scatole che si aprono una alla volta
function sezione(id, ico, titolo, sotto, ...corpo) {
  const aperta = S.profSez === id;
  const box = h('div', { class: 'sez' + (aperta ? ' aperta' : ''), id: 'sez-' + id },
    h('button', { class: 'sez-testa', 'aria-expanded': aperta ? 'true' : 'false', onclick: () => {
      S.profSez = S.profSez === id ? null : id; try { localStorage.setItem('profSez', S.profSez || ''); } catch {}
      document.querySelectorAll('.sez').forEach((x) => { const on = x.id === 'sez-' + S.profSez; x.classList.toggle('aperta', on); x.querySelector('.sez-testa').setAttribute('aria-expanded', on ? 'true' : 'false'); });
      if (S.profSez) setTimeout(() => document.getElementById('sez-' + S.profSez)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
    } }, h('span', { class: 'sez-ico' }, ico), h('span', { class: 'sez-tit' }, h('b', {}, titolo), h('small', {}, sotto)), h('span', { class: 'sez-freccia' }, '›')),
    h('div', { class: 'sez-corpo' }, ...corpo));
  return box;
}
const apriSezione = (id, sel) => { S.profSez = id; S.tab = 'profilo'; render(); if (sel) setTimeout(() => document.querySelector(sel)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300); };
// 👁️ un solo interruttore per tutti i giochi che hanno i simboli al posto dei soli colori
const daltoniciOn = () => { try { return localStorage.getItem('daltonici') === '1'; } catch { return false; } };
function daltoniciCard() {
  const on = daltoniciOn();
  return h('div', { class: 'card' }, h('button', { class: 'sw-riga', 'aria-pressed': on ? 'true' : 'false', onclick: (ev) => {
    const ora = !daltoniciOn(); try { localStorage.setItem('daltonici', ora ? '1' : '0'); } catch {}
    ev.currentTarget.setAttribute('aria-pressed', ora ? 'true' : 'false'); ev.currentTarget.querySelector('.switch').classList.toggle('on', ora);
    toast(ora ? '👁️ Modalità daltonici accesa' : 'Modalità daltonici spenta'); } },
    h('span', { style: 'font-size:1.6rem' }, '👁️'), h('span', { style: 'flex:1;text-align:left' }, h('b', {}, 'Modalità daltonici'), h('div', { class: 'muted small' }, 'Colori facili da distinguere, simboli e disegni. Per ora in Pollaio, Riflessi e Parola.')),
    h('span', { class: 'switch' + (on ? ' on' : '') }, h('i'))));
}
// 🧭 il Profilo è cambiato: mini giro per chi lo usava già (una volta sola)
let giroProfiloAspetta = false;
function forseGiroProfilo() {
  try { if (giroProfiloAspetta || localStorage.getItem('giroProfilo') || localStorage.getItem('tourDaFare')) return; } catch { return; }
  giroProfiloAspetta = true;
  // aspetta che non ci siano fogli aperti; se si esce dal Profilo prima, si riprova la prossima volta
  const prova = (n) => setTimeout(() => {
    if (S.tab !== 'profilo') { giroProfiloAspetta = false; return; }
    if ((document.getElementById('overlay') || tourAperto()) && n < 30) return prova(n + 1);
    giroProfiloAspetta = false; if (document.getElementById('overlay') || tourAperto()) return;
    try { localStorage.setItem('giroProfilo', '1'); } catch {}
    tour([
      { dove: '.prof-testa', testo: '✨ Il Profilo è cambiato! In cima trovi te e il tasto per invitare gli amici.' },
      { dove: '#sez-cerchia .sez-testa', testo: '📦 Il resto è in scatole: tocca un titolo per aprirla, ritoccalo per chiuderla.' },
      { dove: '#sez-impostazioni .sez-testa', testo: '⚙️ Qui ci sono notifiche, password, modalità daltonici e le altre impostazioni.' },
    ]); }, 900);
  prova(0);
}
function tabProfilo(root) {
  const c = circle();
  if (S.profSez === undefined) { try { S.profSez = localStorage.getItem('profSez') || null; } catch { S.profSez = null; } }
  let av = S.me.avatar, col = S.me.color;
  const prev = avatarEl(S.me, 'big');
  const save = h('button', { class: 'btn block', style: 'margin-top:14px;display:none', onclick: async () => {
    const { error } = await sb.from('profiles').update({ avatar: av, color: col }).eq('id', S.me.id);
    if (error) return toast(errMsg(error));
    Object.assign(S.me, { avatar: av, color: col }); S.members.set(S.me.id, S.me); toast('Salvato!'); render();
  } }, 'Salva');
  const refresh = () => { if (!S.me.look?.fx) prev.firstChild.textContent = av; prev.style.background = col; save.style.display = ''; };
  const link = inviteLink(c.invite_code);
  const [trofei, campioni, armadio] = trofeiCards();
  root.append(
    h('div', { class: 'card prof-testa' }, h('div', { class: 'row' }, prev, h('div', {}, S.me.title ? h('span', { class: ptCls(S.me.title), style: 'font-size:.75rem' }, S.me.title) : null, h('h2', { style: 'margin:0' }, S.me.username), h('div', { class: 'muted small' }, 'Questo è il tuo nome per accedere'), h('button', { class: 'btn small ghost', style: 'margin-top:6px', onclick: cambiaNome }, '✏️ Cambia nome'))),
      h('button', { class: 'btn block', style: 'margin-top:14px', onclick: () => apriSezione('cerchia', '.inv-social') }, '🎁 Invita un amico · +50 💎')),
    sezione('cerchia', '👥', c.name, `${S.members.size} ${S.members.size === 1 ? 'persona' : 'persone'} · invita, chi c'è, altre cerchie`,
    h('div', { class: 'card' }, h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, `👥 ${c.name}`), c.owner === S.me.id ? h('button', { class: 'btn small ghost', onclick: () => rinominaCerchia(c) }, '✏️ Rinomina') : null),
      h('p', { class: 'muted' }, 'Manda questo link ai tuoi amici: lo aprono, scelgono nome e password, e sono dentro.'),
      h('div', { class: 'invito-premio' }, h('span', {}, '🎁'), h('div', {}, h('b', {}, '+50 💎 per ogni amico'), h('small', {}, 'che si iscrive per la prima volta col tuo link'))),
      h('div', { class: 'invite-code' }, c.invite_code),
      condividiInvito(link),
      h('button', { class: 'btn ghost block', style: 'margin-top:8px', onclick: () => openInviti() }, '👋 I miei inviti e i premi'),
      h('button', { class: 'btn ghost block', style: 'margin-top:8px', onclick: () => addFromApp(c) }, '➕ Aggiungi chi usa già l\'app'),
      h('div', { style: 'margin-top:14px' }, [...S.members.values()].map((m) => h('div', { class: 'rank' }, avatarEl(m, 'sm'),
        h('div', { style: 'flex:1;font-weight:700' }, m.username), m.id === c.owner ? h('span', { class: 'muted small' }, '👑 capocerchia') : null))),
      c.owner === S.me.id ? impostazioniCerchia(c) : null,
      c.owner === S.me.id ? holdButton('🗑️ Tieni premuto per cancellare la cerchia', async () => {
        const { error } = await sb.rpc('delete_circle', { p_circle: c.id });
        if (error) return toast(errMsg(error));
        toast(`Cerchia «${c.name}» cancellata`); afterCircleGone();
      }) : h('button', { class: 'btn plain block', style: 'margin-top:12px', onclick: async () => {
        if (!(await askConfirm('🚪 Uscire dalla cerchia?', `Non vedrai più chat e post di «${c.name}». Potrai rientrare con un nuovo invito.`, 'Sì, esco'))) return;
        const { error } = await sb.rpc('leave_circle', { p_circle: c.id });
        if (error) return toast(errMsg(error));
        toast('Sei uscito dalla cerchia'); afterCircleGone();
      } }, '🚪 Esci dalla cerchia')),
      h('div', { class: 'card' }, h('button', { class: 'btn ghost block', onclick: () => openSheet(h('div', {}, h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, 'Altre cerchie'), h('button', { class: 'btn plain', onclick: closeSheet }, '✕')), circleForms())) }, '➕ Crea o entra in un\'altra cerchia'))),
    sezione('aspetto', '🎨', 'Il tuo aspetto', 'Faccina, colore, cornici ed effetti',
      h('div', { class: 'card' }, h('label', {}, 'Faccina'),
        h('div', { class: 'emoji-grid' }, AVATARS.map((a) => { const b = h('button', { class: a === av ? 'on' : '', onclick: () => { av = a; b.parentNode.querySelectorAll('button').forEach((x) => x.classList.remove('on')); b.classList.add('on'); refresh(); } }, a); return b; })),
        h('label', { style: 'margin-top:14px' }, 'Colore'),
        h('div', { class: 'colors' }, COLORS.map((x) => { const b = h('button', { class: x === col ? 'on' : '', style: `background:${x}`, 'aria-label': 'colore', onclick: () => { col = x; b.parentNode.querySelectorAll('button').forEach((y) => y.classList.remove('on')); b.classList.add('on'); refresh(); } }); return b; })),
        save),
      armadio),
    sezione('trofei', '🏆', 'Gemme e trofei', `${S.gemme?.saldo ?? 0} 💎 · trofei e campioni della settimana`, gemmeCard(), trofei, campioni),
    sezione('impostazioni', '⚙️', 'Impostazioni', 'Notifiche, password, daltonici, compleanno…',
      notifCard(), daltoniciCard(), improntaCard(), recuperoCard(), uscita('compleanni') ? compleannoCard() : '',
      h('div', { class: 'card stack' },
        !isStandalone() ? h('button', { class: 'btn ghost block', onclick: () => showInstall(true) }, '📲 Metti l\'app nella schermata Home') : null,
        h('button', { class: 'btn ghost block', onclick: cambiaPassword }, '🔑 Cambia password'))),
    sezione('aiuto', '💬', 'Aiuto e idee', 'Rivedi il giro dell\'app, scrivi al Cocàl',
      h('div', { class: 'card stack' },
        h('button', { class: 'btn ghost block', onclick: () => { S.tab = 'muro'; render(); setTimeout(() => avviaTour(), 600); } }, '🧭 Rivedi il giro dell\'app'),
        h('button', { class: 'btn ghost block', onclick: () => apriParere({ sb, S, h }) }, '🐦 Dì la tua al Cocàl (idee e problemi)'))),
    h('p', { class: 'center credit', style: 'margin-top:18px' }, `Chiacchiere · versione ${VERSIONE}`),
    h('button', { class: 'btn plain block', onclick: async () => { if (await askConfirm('👋 Vuoi uscire?', 'Per rientrare ti serviranno il tuo nome e la password.', 'Sì, esci')) { await unsubscribePush(false); sb.auth.signOut(); } } }, 'Esci'),
  );
  forseGiroProfilo();
}

// bottone "tieni premuto": si riempie in 2,5 secondi, se lasci prima non succede niente
function holdButton(label, onDone, ms = 2500) {
  const bar = h('span', { class: 'hold-bar' });
  const txt = h('span', { class: 'hold-txt' }, label);
  const b = h('button', { class: 'hold-btn', type: 'button' }, bar, txt);
  let t0 = 0, raf = 0, done = false;
  const tick = () => {
    const k = Math.min(1, (performance.now() - t0) / ms);
    bar.style.width = k * 100 + '%';
    if (k >= 1) { done = true; txt.textContent = 'Cancellata…'; navigator.vibrate?.(60); onDone(); return; }
    raf = requestAnimationFrame(tick);
  };
  const start = (e) => { if (done) return; e.preventDefault(); t0 = performance.now(); txt.textContent = 'Continua a tenere premuto…'; navigator.vibrate?.(15); raf = requestAnimationFrame(tick); };
  const stop = () => { if (done) return; cancelAnimationFrame(raf); bar.style.transition = 'width .25s'; bar.style.width = '0%'; setTimeout(() => (bar.style.transition = ''), 260); txt.textContent = label; };
  b.addEventListener('pointerdown', start); b.addEventListener('pointerup', stop); b.addEventListener('pointerleave', stop); b.addEventListener('pointercancel', stop);
  b.addEventListener('contextmenu', (e) => e.preventDefault());
  return b;
}
async function afterCircleGone() {
  localStorage.removeItem('cerchia');
  await loadCircles();
  if (!S.circles.length) { if (S.channel) sb.removeChannel(S.channel); S.channel = null; return renderNoCircle(); }
  S.tab = 'oggi'; openCircle(S.circles[0].id);
}

/* ============ NOTIFICHE PUSH ============ */
const PUSH_URL = `${SUPABASE_URL}/functions/v1/notifiche`;
const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
function b64ToBytes(b64) {
  const pad = '='.repeat((4 - (b64.length % 4)) % 4), raw = atob((b64 + pad).replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}
async function saveSub(sub, vecchio = null) { // torna { era } = il server la conosceva già
  const j = sub.toJSON(), { data, error } = await sb.rpc('push_salva', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth, p_vecchio: vecchio });
  if (error) throw error; return data;
}
async function iscriviPush(reg) { const { publicKey } = await (await fetch(PUSH_URL + '?chiave=pubblica')).json(); return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(publicKey) }); }
let pushInCorso = null; // un tocco alla volta: con la rete lenta i tocchi ripetuti creavano tante iscrizioni (26 dic)
function enablePush() { return pushInCorso ||= attivaPush().finally(() => { pushInCorso = null; }); }
async function attivaPush() {
  if (!pushSupported()) return toast(isIOS() ? 'Prima metti Chiacchiere nella Home, poi attiva le notifiche da lì 📲' : 'Questo browser non supporta le notifiche', 4000);
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return toast('Notifiche non permesse. Puoi attivarle dalle impostazioni del telefono.', 4000);
  toast('🔔 Attivo le notifiche…', 2500);
  try {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription(), vecchio = null;
    if (sub && localStorage.getItem('notifiche') !== 'si') { vecchio = sub.endpoint; await sub.unsubscribe().catch(() => {}); sub = null; } // riattivo da zero: quella vecchia può essere morta
    sub ||= await iscriviPush(reg);
    await rinnovaSeMorta(reg, sub, vecchio);
    localStorage.setItem('notifiche', 'si');
    toast('🔔 Notifiche attive!'); if (S.tab === 'profilo') render();
  } catch (e) { toast('Non riesco ad attivarle: ' + errMsg(e), 4000); }
}
// il telefono crede di essere iscritto ma il server l'ha tolto (iscrizione scaduta): la butto e ne faccio una nuova
async function rinnovaSeMorta(reg, sub, vecchio = null) {
  const r = await saveSub(sub, vecchio); if (r?.era || localStorage.getItem('notifiche') !== 'si') return;
  const old = sub.endpoint; await sub.unsubscribe(); await saveSub(await iscriviPush(reg), old);
}
async function syncPush() {
  // se sono già permesse, ricollega questo telefono all'utente (anche dopo un cambio di account) e controlla che l'iscrizione sia viva
  try {
    if (!pushSupported() || Notification.permission !== 'granted') return maybeAskPush();
    const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
    if (sub) await rinnovaSeMorta(reg, sub);
    else if (localStorage.getItem('notifiche') === 'si') await saveSub(await iscriviPush(reg));
    else maybeAskPush();
  } catch (e) { console.warn('notifiche', e); maybeAskPush(); }
}
// 🔕 le avevi attivate ma nessun tuo telefono risulta più iscritto: te lo dico nella posta (al massimo una volta a settimana)
async function pushPerse() {
  if (localStorage.getItem('notifiche') === 'no') return; // spente apposta
  const { count, error } = await sb.from('push_subscriptions').select('endpoint', { count: 'exact', head: true }).eq('user_id', S.me.id);
  if (error || count) return;
  postaAgg('push-perse:' + Math.floor(Date.now() / 6048e5), '🔕', 'Le tue notifiche si sono spente', 'Tocca per riaccenderle', { f: 'pushPerse' });
}
function foglioPushPerse() {
  const bloccate = pushSupported() && Notification.permission === 'denied', iosNoHome = isIOS() && !isStandalone();
  openSheet(h('div', { class: 'center gem-ask' }, h('span', { class: 'big' }, '🔕'), h('h2', { style: 'margin:6px 0' }, 'Le tue notifiche si sono spente'),
    h('p', { class: 'muted' }, iosNoHome ? 'Su iPhone arrivano solo se apri Chiacchiere dall\'icona nella schermata Home. Se non c\'è: Condividi → Aggiungi alla Home, aprila da lì e riaccendile.'
      : bloccate ? 'Il telefono le sta bloccando. Vai nelle impostazioni del telefono → Notifiche → Chiacchiere, permettile e poi riapri l\'app.'
      : 'Capita quando si reinstalla l\'app o si cambia telefono. Basta un tocco per farle tornare.'),
    iosNoHome || bloccate ? null : h('button', { class: 'btn block', onclick: () => { closeSheet(); enablePush(); } }, '🔔 Riaccendi le notifiche'),
    h('button', { class: 'btn plain block', style: 'margin-top:6px', onclick: closeSheet }, iosNoHome || bloccate ? 'Ho capito' : 'Più tardi'),
    h('button', { class: 'linkbtn small', style: 'margin-top:8px', onclick: () => { localStorage.setItem('notifiche', 'no'); closeSheet(); toast('Va bene, non te lo chiedo più. Le trovi nel Profilo.'); } }, 'Non le voglio')));
}
async function unsubscribePush(apposta = true) {
  try {
    const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
    if (sub) { await sb.from('push_subscriptions').delete().eq('endpoint', sub.endpoint); await sub.unsubscribe(); }
    if (apposta) localStorage.setItem('notifiche', 'no'); else localStorage.removeItem('notifiche'); // 'no' = spente apposta: non lo ripropongo
  } catch {}
}
function maybeAskPush() {
  // 💎 propone le notifiche in cambio di 25 gemmine: all'apertura, al massimo una volta ogni 2 giorni, finché non le attivi
  if (!S.gemme) return; if (S.gemme.notifiche) return void pushPerse().catch(() => {});
  if (pushSupported() && Notification.permission === 'granted' && localStorage.getItem('notifiche') === 'si') return;
  if (Date.now() - Number(localStorage.getItem('chiestoNotifiche2') || 0) < 2 * 864e5) return;
  if (document.body.style.overflow === 'hidden') return setTimeout(maybeAskPush, 60000); // dentro un gioco: lo chiedo dopo
  const denied = pushSupported() && Notification.permission === 'denied', iosNoHome = isIOS() && !isStandalone();
  if (!pushSupported() && !iosNoHome) return;
  localStorage.setItem('chiestoNotifiche2', String(Date.now()));
  postaAgg('gemme25:' + new Date().toDateString(), '🔔', 'Attiva le notifiche: +25 💎', 'Tocca e prendi le gemme', { f: 'gemme25' });
}
function foglioGemme25() {
  const denied = pushSupported() && Notification.permission === 'denied', iosNoHome = isIOS() && !isStandalone();
  openSheet(h('div', { class: 'center gem-ask' }, h('span', { class: 'big' }, '🔔'), h('h2', { style: 'margin:6px 0' }, 'Attiva le notifiche!'),
    h('div', { class: 'reward' }, '+25 💎'),
    h('p', { class: 'muted' }, iosNoHome ? 'Su iPhone prima metti Chiacchiere nella schermata Home (Condividi → Aggiungi alla Home), aprila da lì e attiva le notifiche: ricevi 25 gemmine da spendere nel negozio.'
      : denied ? 'Le notifiche sono bloccate su questo telefono: sbloccale dalle impostazioni (Notifiche → Chiacchiere) e ricevi 25 gemmine da spendere nel negozio.'
      : 'Ti avvisiamo quando ti scrivono, quando tocca a te in un gioco e quando arriva un regalo. In cambio ricevi subito 25 gemmine da spendere nel negozio!'),
    iosNoHome || denied ? null : h('button', { class: 'btn block', onclick: () => { closeSheet(); enablePush(); } }, '🔔 Attiva e prendi 25 💎'),
    h('button', { class: 'btn plain block', style: 'margin-top:6px', onclick: closeSheet }, iosNoHome || denied ? 'Ho capito' : 'Più tardi')));
}

/* ============ 💎 GEMMINE E NEGOZIO ============ */
async function loadGemme() {
  const [{ data: g }, { data: n }, { data: pv }] = await Promise.all([sb.from('gemme').select('saldo,notifiche').eq('user_id', S.me.id).maybeSingle(), sb.from('negozio').select('item,scade').eq('user_id', S.me.id), sb.from('skin_prove').select('skin').eq('user_id', S.me.id)]);
  S.gemme = g || { saldo: 0, notifiche: false }; S.negozio = new Map((n || []).map((x) => [x.item, x.scade]));
  if (pv) { S.prove = new Set(pv.map((x) => x.skin)); // le prove fatte prima (segnate solo sul telefono) vanno anche sul server
    SKINS.forEach((sk) => { const k = `${sk.gioco}-${sk.id}`; try { if (!S.prove.has(k) && localStorage.getItem('prova-' + k)) { S.prove.add(k); sb.from('skin_prove').insert({ skin: k }).then(() => {}); } } catch {} }); }
  paintGem(); applyTema();
  if (!S.gemSub) S.gemSub = sb.channel('gemme-' + S.me.id).on('postgres_changes', { event: '*', schema: 'public', table: 'gemme', filter: `user_id=eq.${S.me.id}` }, (p) => {
    const prima = S.gemme?.saldo ?? 0; S.gemme = { ...S.gemme, ...p.new }; paintGem();
    if (p.new.saldo > prima) gemFly(p.new.saldo - prima);
    if (document.querySelector('.shop2')) openNegozio(S.shopTab);
  }).subscribe();
  setTimeout(maybeAskPush, 1800); setTimeout(invitoNotifiche, 4000);
}
function paintGem() { const b = document.getElementById('tf-gem'); if (b) b.lastChild.textContent = S.gemme?.saldo ?? '…'; }
function gemFly(n) {
  const b = document.getElementById('tf-gem'), r = b?.getBoundingClientRect() || { left: innerWidth - 120, bottom: 50, width: 60 };
  const e = h('div', { class: 'gem-fly' }, `+${n} 💎`); e.style.left = r.left + r.width / 2 - 24 + 'px'; e.style.top = r.bottom + 4 + 'px'; document.body.append(e); setTimeout(() => e.remove(), 1500);
  b?.classList.remove('bump'); void b?.offsetWidth; b?.classList.add('bump'); navigator.vibrate?.(12);
}
const ownedUntil = (item) => { // chi ha il pacco «offline:tavolo» ha tutti i giochi da tavolo, anche quelli che arriveranno
  if (item !== 'offline:tavolo' && S.negozio?.has('offline:tavolo') && GIOCHI_OFF.some(([k]) => item === 'offline:' + k)) return null;
  if (!S.negozio?.has(item)) return undefined; const sc = S.negozio.get(item); return sc === null ? null : new Date(sc) > new Date() ? sc : undefined; };
// le icone dei pulsanti cambiano insieme al tema (navetta al posto del microfono, astronauta per Extra…)
// tema attivo: finché gemme/negozio non sono caricati usa quello salvato sul telefono (niente secondo di attesa all'avvio)
function temaAttivo() {
  if (S.negozio && S.me) { const id = S.me.look?.tema, sc = id && ownedUntil('tema:' + id); const ok = id && TEMI[id] && sc !== undefined;
    try { localStorage.setItem('tema-cache', ok ? JSON.stringify({ id, sc }) : ''); } catch {} return ok ? id : null; }
  try { const c = JSON.parse(localStorage.getItem('tema-cache') || 'null'); if (c && TEMI[c.id] && (c.sc === null || new Date(c.sc) > new Date())) return c.id; } catch {}
  return null;
}
function temaIcoRaw(k, def) {
  const id = temaAttivo(); if (!id) return def;
  const svg = ICONE[id]?.[k]; if (svg) { const e = h('span', { class: 'ti-svg' }); e.innerHTML = svg; return e; }
  return TEMI[id]?.icone?.[k] || def;
}
// l'icona resta "viva": se il tema arriva dopo (gemme/negozio caricati in ritardo) si aggiorna da sola
function temaIco(k, def) {
  if (k === 'giochi') k = 'extra';
  const w = h('span', { class: 'ti-wrap' }, temaIcoRaw(k, def)); w.dataset.ti = k; w.dataset.def = def; return w;
}
function refreshIcone() {
  document.querySelectorAll('.ti-wrap[data-ti]').forEach((w) => w.replaceChildren(temaIcoRaw(w.dataset.ti, w.dataset.def)));
}
function applyTema() {
  refreshIcone();
  if (S.negozio && S.me) salvaOffline();
  if (S.negozio && S.me) { const sk = S.me.look?.carica; try { localStorage.setItem('carica-skin', sk && ownedUntil('carica:' + sk) !== undefined ? sk : 'logo'); } catch {} }
  const id = temaAttivo(), ok = !!id, cur = document.getElementById('tema-bg');
  if (!ok) { cur?.remove(); document.body.classList.remove('con-tema', 'tema-scuro'); return; }
  if (cur?.dataset.id === id) return;
  cur?.remove(); const el = temaLayer(id); el.id = 'tema-bg'; el.dataset.id = id; document.body.prepend(el);
  document.body.classList.add('con-tema'); document.body.classList.toggle('tema-scuro', !!TEMI[id].dark);
}
const fino = (sc) => sc === null ? 'per sempre' : `fino a ${new Date(sc).toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' })}`;
/* ============ 🛍️ NEGOZIO (a schermo intero, stile vetrina) ============ */
const RARITA = { comune: ['Comune', '#8fa3bf'], raro: ['Raro', '#3d8bff'], epico: ['Epico', '#9b5cf6'], leggendario: ['Leggendario', '#f2b01e'] };
const rarDi = (a) => a.esclusivo ? 'leggendario' : rarita(a.cat, a.cat === 'emoji' || a.solo ? a.sempre : a.prezzo);
function rarita(cat, prezzo) {
  if (cat === 'temi') return prezzo >= 80 ? 'leggendario' : prezzo >= 60 ? 'epico' : prezzo >= 50 ? 'raro' : 'comune';
  if (cat === 'skin') return prezzo >= 150 ? 'leggendario' : 'epico';
  if (cat === 'pal') return prezzo >= 150 ? 'leggendario' : prezzo >= 100 ? 'epico' : prezzo >= 60 ? 'raro' : 'comune';
  if (cat === 'emoji') return prezzo >= 3000 ? 'leggendario' : prezzo >= 2000 ? 'epico' : 'raro';
  return prezzo >= 1000 ? 'leggendario' : prezzo >= 600 ? 'epico' : prezzo >= 300 ? 'raro' : 'comune';
}
const SKINS = [
  { gioco: 'parola', id: 'olivetti', nome: 'Olivetti Lettera 22', ico: '🖋️', gnome: 'Parola del giorno', prezzo: 90, sempre: 1500,
    desc: 'Parola del giorno battuta a macchina: foglio nel rullo, martelletto a ogni lettera, timbri e matita per i risultati, e alla fine il foglio esce col timbro. Nei risultati in chat compare «battuta a macchina da te». Per 7 giorni o per sempre.' },
  { gioco: 'riflessi', id: 'west', nome: 'Mezzogiorno di fuoco', ico: '🤠', gnome: 'Riflessi', prezzo: 80, sempre: 1200,
    desc: 'Riflessi diventa un duello nel Far West al tramonto: aspetti la campana, al «FUOCO!» spari. Sei rivali sempre più veloci, la pistola che s\'inceppa se tocchi troppo presto, cappelli che volano, vento e balle di fieno. Alla fine il tuo tempo finisce su un manifesto WANTED da appendere in chat. Per 7 giorni o per sempre.' },
  { gioco: 'puzzle', id: 'mosaico', nome: 'Mosaico di Aquileia', ico: '🏛️', gnome: 'Puzzle', prezzo: 70, sempre: 1050,
    desc: 'Il Puzzle diventa un mosaico romano: al posto dei pezzi ci sono pietruzze lucide come gemme, ognuna di forma diversa, da incastrare su un pavimento di basilica con la cornice a onde. Ogni pietra messa fa «tac» e brilla, e alla fine una luce dorata passa sopra il mosaico finito.' },
  { gioco: 'topolini', id: 'candy', nome: 'Candy', ico: '🍬', gnome: 'Topolini Golosi', prezzo: 70, sempre: 1050,
    desc: 'Topolini Golosi diventa una pasticceria: i disegni non sono più fatti di cubetti ma sono caramelle gommose intere, lucide e morbide, con i dettagli veri del disegno. I topolini non tolgono un quadratino: danno un morso, con il segno dei dentini, e tornano alla tana con le guance piene. Si gioca come sempre, cambia tutto quello che vedi.' },
  { gioco: 'viti', id: 'officina', nome: 'Officina del nonno', ico: '🔧', gnome: 'Svitati!', prezzo: 70, sempre: 1050,
    desc: 'Svitati! si sposta nell\'officina del nonno: le placche diventano lamiere di una vecchia Vespa, con i graffi e i rivetti, su un pannello forato sotto una lampada che dondola. Quando una lamiera resta appesa a una vite sola si mette a pendolare finché si ferma storta. Le scatole sono barattoli di latta, la cassetta è di legno, e senti il cacciavite che cigola, le viti che tintinnano nella latta e la lamiera che cade. Alla fine la Vespa parte col rombo del motore. Per 7 giorni o per sempre.' },
  { gioco: 'founder', id: 'carso', nome: 'Caccia al tesoro sul Carso', ico: '⛏️', gnome: 'Friend Founder', prezzo: 70, sempre: 1050,
    desc: 'Friend Founder diventa una caccia al tesoro sul Carso: ogni zona è un campo col suo terreno (prato, erba secca, sommacco rosso, erica, pietra carsica, stagno, terra rossa, trifoglio, ghiaia, ciclamini), i confini sono muretti a secco e ogni casella è una zolla. Segni coi sassi, metti i picchetti col nastro rosso, e quando trovi l\'amico scavi una buca con le zolle che volano e le monete antiche. Se sbagli… sbuca una vipera! Sotto c\'è il paesaggio col golfo, il pino e il sommacco. Per 7 giorni o per sempre.' },
  { gioco: 'travasi', id: 'alchimista', nome: 'Bottega dell\'alchimista', ico: '⚗️', gnome: 'Travasi', prezzo: 70, sempre: 1050,
    desc: 'Travasi diventa la bottega di un alchimista: le provette sono ampolle di vetro con l\'etichetta di pergamena e un segno alchemico, su mensole di legno davanti a un muro di pietra, alla luce delle candele che tremolano. Le pozioni fumano, e quando completi un\'ampolla si chiude col tappo di sughero tra scintille colorate e un suono di magia. Per 7 giorni o per sempre.' },
  { gioco: 'blocchi', id: 'porto', nome: 'Porto de Trieste', ico: '🚢', gnome: 'Blocchi', prezzo: 70, sempre: 1050,
    desc: 'Blocchi si sposta al Porto di Trieste: i pezzi diventano container colorati e la griglia è il molo, al tramonto, con la Lanterna che lampeggia e i gabbiani in cielo. Quando completi una riga o una colonna scende la gru a portale, aggancia i container e se li porta via verso la nave; con le combo suona la sirena. Per 7 giorni o per sempre.' },
  { gioco: 'sudoku', id: 'caffe', nome: 'Capo in B', ico: '☕', gnome: 'Sudoku', prezzo: 70, sempre: 1050,
    desc: 'Il Sudoku si fa al caffè, come una volta: lo schema è stampato su «La Ciacola», il giornale sul tavolino di marmo. I numeri si scrivono a penna (si sente il tratto), le note a matita, gli errori si cerchiano in rosso. Accanto c\'è il tuo capo in B che cala mentre riempi lo schema… e con tre errori si rovescia sul giornale! Alla fine arriva il timbro «Risolto». Per 7 giorni o per sempre.' },
  { gioco: 'ponti', id: 'stelle', nome: 'Costellazioni', ico: '✨', gnome: 'Ponti', prezzo: 70, sempre: 1050,
    desc: 'Ponti diventa un cielo stellato: le isole sono stelle, i ponti fili di luce dorata. Ogni filo suona una nota di carillon, le stelle complete si accendono, e alla fine scopri il nome della tua costellazione e puoi mostrarla in chat. Per 7 giorni o per sempre.' },
  { gioco: 'bus', id: 'trieste', nome: 'Trieste in bus', ico: '🚋', gnome: 'Ingorgo di Bus', prezzo: 80, sempre: 1200,
    desc: 'Ingorgo di Bus si sposta a Trieste: si aspetta sulle Rive col mare e il Molo Audace, i mezzi partono dai masegni di piazza Unità. Bus coi numeri delle linee, specchietti e condizionatore, e il Tram de Opcina col pantografo e la campanella. Lampioni in ghisa, bitte, gabbiani, vespe… e ogni tanto arriva la BORA che spazza foglie e pagine del Piccolo e fa sventolare le sciarpe. Freno ad aria, clacson e din-din del tram. Per 7 giorni o per sempre.' },
  { gioco: 'mahjong', id: 'porcellana', nome: 'Porcellana e Sakura', ico: '🏺', gnome: 'Tesserato', prezzo: 80, sempre: 1200,
    desc: 'Tesserato diventa elegante: tavolo di marmo bianco con le venature d\'oro, tessere di porcellana col bordo dorato e il filo blu, petali di ciliegio che cadono piano. In sottofondo una melodia di koto giapponese (la puoi spegnere). E quando fai una coppia le tessere si crepano e si frantumano in schegge, col suono della ceramica che si rompe. Per 7 giorni o per sempre.' },
  { gioco: 'borgo', id: 'premium', nome: 'Borgo Premium', ico: '🏰', gnome: 'Borgo', prezzo: 150, sempre: 2500,
    desc: 'Il tuo rione diventa da gioco gestionale di lusso: case e botteghe rifatte con tetti di tegole, persiane, fioriere, balconi, tende a strisce e insegne. Il borgo intorno a te si arricchisce di siepi, acciottolato, alberi da frutto e lampioni in ferro battuto. La merce raccolta vola nel contatore. Gli amici vedono le tue case premium. Per 7 giorni o per sempre.' },
].filter((x) => !x.nascosta); // nascosta = pronta ma non ancora in vendita
// 🌊 pacchetti espansione (Kamy, 17 dic 2026): si comprano una volta sola e aggiungono contenuti a un gioco
const PACK_GROTTA = 'pack:grotta-timavo', PACK_PONZI = 'pack:ponzi-custom';
const PACCHETTI = [{ id: 'ponzi-custom', nome: 'Ponzi Custom', ico: '🛠️', gnome: 'Ponzi da Sauro', prezzo: 1500,
  desc: 'Costruisci le tue case per Sauro! Un editor con muri, piattaforme, nastri, scale, pericoli, oggetti, letto e guardiani con il loro percorso. Fino a 100 stanze collegate tra loro. Le case restano sul tuo telefono (e le puoi salvare su file). Quando finisci una casa puoi pubblicarla col tuo nome: la controlliamo noi e poi la giocano tutti nelle Case della comunità. Giocare le case degli altri è gratis per tutti; il pacchetto serve per costruirle. Si compra una volta sola.' },
  { id: 'grotta-timavo', nome: 'Il Timavo', ico: '🌊', gnome: 'Grotta dei Proiettili', prezzo: 1500,
  desc: 'Espansione per la Grotta dei Proiettili: si scende nel fiume sotterraneo del Timavo. Due personaggi nuovi: la Speleologa (Lanterna che stordisce i nemici vicini, vede i tesori sulla mappa) e il Palombaro (Bolla che assorbe i colpi, un cuore in più). Tre armi nuove da trovare: Fiocina, Bora in bottiglia e Fionda del Carso. Un piano nuovo, «Il fiume sotterraneo», col gambero cieco, e un boss nuovo: il Proteo gigante, che non vede e ti trova dal rumore degli spari. Si compra una volta sola, tuo per sempre.' }];
// 🐠 Palline d'Acquario (19 dic 2026): skin, sfondi e musiche si comprano qui con le gemme; i potenziamenti costano 5 💎 l'uno
const PAL_LISTA = [["skin", "frutta", "Frutta", 45, "Omaggio al gioco originale.", ["#e34b5c", "#ff9f1c", "#e8e04a", "#f4d35e", "#2e8b57"]], ["skin", "neon", "Neon", 75, "Brillano al buio.", ["#39ff14", "#b026ff", "#ff00c8", "#2979ff", "#c77dff"]], ["skin", "pastello", "Pastello", 60, "Morbide e tranquille.", ["#cdeac0", "#e4c6f7", "#ffc2d9", "#c3cdf5", "#d9c2f0"]], ["skin", "ossa", "Ossario", 105, "Per le partite notturne.", ["#d8d2c4", "#6d6154", "#5c5049", "#c4beb2", "#2a2420"]], ["skin", "ninja", "Occhi del Ninja", 200, "Undici occhi: tomoe, anelli e venature. Include musica e sfondo.", ["#c2352f", "#8e2f6b", "#6f3f9e", "#e8e4f0", "#ffd76e"]], ["skin", "cosmico", "Cosmico", 80, "Stelle dentro e casco da astronauta.", ["#6b3fa0", "#4b3f9e", "#2f2f7a", "#2a2560", "#151238"]], ["skin", "pixel", "Pixel Art", 60, "Frutta a blocchi, stile cabinato.", ["#e8433c", "#ffc23d", "#5aa832", "#d84a8c", "#2e8b57"]], ["skin", "steampunk", "Steampunk", 90, "Ottone, ingranaggi e cilindro.", ["#d4a437", "#a5682a", "#7d5a3c", "#6e5a4a", "#4a3726"]], ["skin", "cyber", "Cyberpunk", 100, "Circuiti che pulsano nel buio.", ["#00e5ff", "#14465e", "#0a3348", "#8ff6ff", "#05121d"]], ["skin", "floreale", "Floreale", 70, "Petali e foglie, dal roseo al verde.", ["#f2b6c6", "#d97a9c", "#b9d98c", "#8fc25a", "#5f9436"]], ["skin", "neonglow", "Neon Glow", 105, "Nere, schizzate di vernice fluo.", ["#39ff14", "#00e5ff", "#ff2079", "#fff700", "#b026ff"]], ["skin", "graffiti", "Graffiti", 90, "Muro di cemento e bombolette.", ["#ff3b5c", "#ffd54a", "#3ba2d4", "#7bd44a", "#c084fc"]], ["skin", "vetrata", "Vetrata", 110, "Vetri colorati con piombatura.", ["#e03a3a", "#f0a020", "#f5e04a", "#3aa84a", "#2a7ad0"]], ["skin", "galattico", "Galattico", 120, "Nebulose e galassie dentro la sfera.", ["#cd3cb4", "#3c5ae1", "#241b58", "#ff965a", "#ffffff"]], ["skin", "reperto", "Reperto Antico", 115, "Pietra incisa con geroglifici.", ["#d8c9a3", "#bdaa7f", "#c0b085", "#ab9a70", "#96855c"]], ["bg", "tramonto", "Tramonto", 50, "Cielo caldo e nuvole lente.", []], ["bg", "spazio", "Spazio", 85, "Stelle e nebulose.", []], ["bg", "abisso", "Abisso", 95, "Buio, con qualcosa che si muove.", []], ["bg", "foresta", "Foresta", 60, "Luce fra gli alberi e foglie che cadono.", []], ["bg", "neve", "Nevicata", 65, "Cielo freddo e fiocchi lenti.", []], ["bg", "lava", "Caverna", 90, "Roccia scura e bagliori di lava.", []], ["bg", "synth", "Synthwave", 100, "Griglia al neon e sole all orizzonte.", []], ["music", "pioggia", "Pioggia lenta", 50, "Note sparse e pad caldo.", []], ["music", "ritmo", "Ritmo", 65, "Basso e pulsazione, piu sveglia.", []], ["music", "horror", "Horror", 70, "Droni bassi e note storte.", []], ["music", "retro", "Retro 8-bit", 55, "Melodia quadrata da cabinato.", []], ["music", "carillon", "Carillon", 50, "Scatola musicale, ninna nanna.", []], ["music", "epico", "Epico", 70, "Tamburi e quinte, da impresa.", []], ["music", "lounge", "Lounge", 70, "Basso che cammina e accordi morbidi.", []]];
const PAL_ICO = {"tramonto": "🌅", "spazio": "🌌", "abisso": "🦑", "foresta": "🌲", "neve": "❄️", "lava": "🌋", "synth": "🌆", "pioggia": "🌧️", "ritmo": "🥁", "horror": "👻", "retro": "👾", "carillon": "🎠", "epico": "⚔️", "lounge": "🎷"};
const PAL_TIPO = { skin: ['🟡', 'Skin', 'Cambia il disegno delle palline.'], bg: ['🖼️', 'Sfondo', 'Cambia lo sfondo dell\'acquario.'], music: ['🎵', 'Musica', 'Cambia la musica del gioco.'] };
const CAR_ICO = { logo: '🧩', arcobaleno: '🌈', bolle: '🫧', notte: '🌙', bora: '🪁', memory: '🃏', serpente: '🐍', gabbiano: '🕊️' };
const listaOff = (L) => L.map(([k, nome, ico, bg, pz]) => ({ cat: 'offline', id: k, item: 'offline:' + k, nome, ico, bg, prezzo: pz || PREZZO_OFF, sempre: pz || PREZZO_OFF, solo: 'sempre', own: ownedUntil('offline:' + k), nuovo: true, sub: pz ? '📴 si gioca senza internet' : '📶 col QR, anche offline',
    desc: pz ? `${nome} anche in treno, in grotta o senza giga! Giochi da dove eri rimasto e i punteggi fatti offline si salvano da soli appena torna internet. Dopo l'acquisto tieni l'app aperta mezzo minuto con internet, così il gioco si scarica. Poi lo trovi nella schermata di avvio, nel cerchietto ⋯. Tuo per sempre.` : `${nome} anche senza internet: ${SENZA_BOT.includes(k) ? '' : 'contro il computer, '}passando il telefono tra amici, e ognuno dal suo telefono: gli amici inquadrano il QR e sono dentro, sulla stessa rete o con l'hotspot (basta che abbiano l'app, il gioco serve solo a te). Partite per divertimento: niente punti né gemme. Tuo per sempre.` }));
function shopArticoli(cat) {
  const look = S.me.look || {};
  if (cat === 'temi') return Object.entries(TEMI).map(([id, t]) => ({ cat, id, item: 'tema:' + id, nome: t.name, ico: t.ico, prezzo: t.sett, sempre: t.sett ? t.sett * 15 : null, own: ownedUntil('tema:' + id), on: look.tema === id, esclusivo: t.esclusivo || t.dono, dono: t.dono,
    desc: t.dono ? 'Piazza Unità la notte di Natale: neve, luminarie, il Faro acceso e ogni tanto il Cocàl che passa con la slitta. Con 9 icone disegnate apposta. Regalato a chi c\'era al Natale 2026: non si compra. Tuo per sempre.' : t.esclusivo ? 'Tema esclusivo: non si compra, si guadagna portando 5 amici su Chiacchiere. Cuoricini, like, notifiche e fumetti che salgono, con le icone a tema. Tuo per sempre.' : 'Sfondo animato per tutta l\'app' + (t.icone ? ', con icone e tasti a tema' : '') + '. Per 7 giorni (ricomprandolo si allunga) o per sempre. Lo vedi solo tu.', extra: t.icone ? Object.values(t.icone).slice(0, 5).join(' ') : null }));
  if (cat === 'emoji') return Object.entries(EMOJI).filter(([id, x]) => !x.regalo || ownedUntil('emoji:' + id) !== undefined).map(([id, x]) => ({ cat, id, item: 'emoji:' + id, nome: x.name, prezzo: x.sett, sempre: x.sempre, own: ownedUntil('emoji:' + id), on: look.emoji === id, esclusivo: x.esclusivo,
    desc: x.regalo ? 'Disegnata apposta per te, come regalo: non è nel negozio. Tua per sempre.' : x.esclusivo ? 'Faccina esclusiva con l\'aura dorata: non si compra, si guadagna portando 10 amici su Chiacchiere. La vedono tutti, in chat e in classifica. Tua per sempre.' : 'Faccina animata al posto della tua: la vedono tutti, in chat e in classifica. Per 7 giorni o per sempre.' }));
  if (cat === 'skin') return [...shopArticoli('pal'), ...SKINS.map((x) => ({ cat, id: x.id, gioco: x.gioco, item: `skin:${x.gioco}-${x.id}`, nome: x.nome, ico: x.ico, prezzo: x.prezzo, sempre: x.sempre, own: ownedUntil(`skin:${x.gioco}-${x.id}`), on: look['skin_' + x.gioco] === x.id, nuovo: true,
    desc: x.desc, sub: '🎮 ' + x.gnome }))];
  if (cat === 'pal') return PAL_LISTA.map(([tipo, k, nome, g, d, cols]) => ({ cat, id: tipo + ':' + k, tipo, nome, cols, ico: PAL_ICO[k] || PAL_TIPO[tipo][0], prezzo: g, sempre: g, solo: 'sempre', own: ownedUntil(`palline:${tipo}:${k}`), item: `palline:${tipo}:${k}`, nuovo: true,
    sub: `🎮 Palline d'Acquario${tipo === 'skin' ? '' : ' · ' + PAL_TIPO[tipo][1].toLowerCase()}`, desc: d + ' ' + PAL_TIPO[tipo][2] + ' Tua per sempre: la trovi nel negozio dentro il gioco, pronta da usare.' }));
  if (cat === 'pack') return PACCHETTI.map((x) => ({ cat, id: x.id, item: 'pack:' + x.id, nome: x.nome, ico: x.ico, prezzo: x.prezzo, sempre: x.prezzo, solo: 'sempre', own: ownedUntil('pack:' + x.id) === null ? null : undefined, nuovo: true, sub: '🎮 ' + x.gnome + ' · espansione', desc: x.desc }));
  if (cat === 'tavolo') return [{ cat: 'offline', id: 'tavolo', item: 'offline:tavolo', nome: 'Tutti i giochi da tavolo', ico: '🎲', bg: 'linear-gradient(135deg,#ffd35c,#ff7a59 50%,#7a3fc4)', prezzo: PREZZO_TAVOLO, sempre: PREZZO_TAVOLO, solo: 'sempre', own: ownedUntil('offline:tavolo'), nuovo: true, primo: true, sub: `📶 ${GIOCHI_OFF.length} giochi col QR`,
    desc: `Tutti i ${GIOCHI_OFF.length} giochi da tavolo col QR, e anche quelli che arriveranno: ognuno gioca dal suo telefono, senza internet. Presi uno per uno costerebbero ${GIOCHI_OFF.length * PREZZO_OFF} 💎. Paghi solo tu che ospiti: gli amici inquadrano il QR ed entrano gratis. Tuo per sempre.` }, ...listaOff(GIOCHI_OFF)];
  if (cat === 'offline') return listaOff(SOLO_OFF);
  const SK = window.Carica?.SKIN || {};
  return Object.entries(SK).map(([id, x]) => ({ cat, id, item: 'carica:' + id, nome: x.nome, ico: CAR_ICO[id], prezzo: x.prezzo, sempre: x.prezzo, solo: 'sempre', bg: x.bg, gioco: !!x.gioco,
    own: id === 'logo' ? null : ownedUntil('carica:' + id), on: (look.carica || 'logo') === id, nuovo: id !== 'logo',
    desc: (x.gioco ? 'Schermata di caricamento con minigioco: giocaci mentre l\'app si apre o quando sei offline.' : 'Schermata di caricamento animata.') + ' È tua per sempre.' }));
}
function shopPrev(a, big) {
  const p = h('div', { class: 'sh-prev' + (big ? ' big' : '') });
  if (a.cat === 'temi') p.append(temaLayer(a.id));
  else if (a.cat === 'offline') { p.classList.add('sh-prev-off'); p.style.background = a.bg; p.append(h('span', { class: 'off-pe' }, a.ico), h('span', { class: 'off-pb' }, '📴'), h('span', { class: 'off-pw' }, soloOff(a.id) ? '💾' : '📶')); }
  else if (a.cat === 'pal') { p.classList.add('sh-prev-pal', 'pal-' + a.tipo); p.append(a.cols?.length ? h('span', { class: 'pal-pall' }, a.cols.map((c, i) => h('i', { style: `background:radial-gradient(circle at 35% 30%,#fff8,${c} 45%);--d:${i * .25}s` }))) : h('span', { class: 'pal-ico' }, a.ico), h('span', { class: 'pal-pesce' }, '🐠')); }
  else if (a.cat === 'pack' && a.id === 'ponzi-custom') { p.classList.add('sh-prev-skin', 'sh-prev-img'); p.append(h('img', { src: 'img/pack-ponzi-custom.jpg', alt: '', loading: 'lazy' })); }
  else if (a.cat === 'pack') { p.classList.add('sh-prev-pack'); p.append(h('div', { class: 'pk-acqua' }), h('span', { class: 'pk-pg a' }, '🔦'), h('span', { class: 'pk-pg b' }, '🫧'), h('span', { class: 'pk-tit' }, 'IL TIMAVO'), h('span', { class: 'pk-demo' }, '▶ DEMO')); }
  else if (a.cat === 'emoji') { p.classList.add('sh-prev-emo'); p.append(avatarEl({ color: S.me.color, avatar: S.me.avatar, look: { emoji: a.id } }, 'big')); }
  else if (a.cat === 'skin' && a.gioco === 'mahjong') { p.classList.add('sh-prev-skin', 'sh-prev-img'); p.append(h('img', { src: 'img/skin-mahjong-porcellana.jpg', alt: '', loading: 'lazy' })); }
  else if (a.cat === 'skin' && a.gioco === 'bus') { p.classList.add('sh-prev-skin', 'sh-prev-img'); p.append(h('img', { src: 'img/skin-bus-trieste.jpg', alt: '', loading: 'lazy' })); }
  else if (a.cat === 'skin' && a.gioco === 'ponti') { p.classList.add('sh-prev-skin', 'sh-prev-img'); p.append(h('img', { src: 'img/skin-ponti-stelle.jpg', alt: '', loading: 'lazy' })); }
  else if (a.cat === 'skin' && a.gioco === 'riflessi') { p.classList.add('sh-prev-skin', 'sh-prev-img'); p.append(h('img', { src: 'img/skin-riflessi-west.jpg', alt: '', loading: 'lazy' })); }
  else if (a.cat === 'skin' && a.gioco === 'topolini') { p.classList.add('sh-prev-skin', 'sh-prev-img'); p.append(h('img', { src: 'img/skin-topolini-candy.jpg', alt: '', loading: 'lazy' })); }
  else if (a.cat === 'skin' && a.gioco === 'viti') { p.classList.add('sh-prev-skin', 'sh-prev-img'); p.append(h('img', { src: 'img/skin-viti-officina.jpg', alt: '', loading: 'lazy' })); }
  else if (a.cat === 'skin' && a.gioco === 'founder') { p.classList.add('sh-prev-skin', 'sh-prev-img'); p.append(h('img', { src: 'img/skin-founder-carso.jpg', alt: '', loading: 'lazy' })); }
  else if (a.cat === 'skin' && a.gioco === 'travasi') { p.classList.add('sh-prev-skin', 'sh-prev-img'); p.append(h('img', { src: 'img/skin-travasi-alchimista.jpg', alt: '', loading: 'lazy' })); }
  else if (a.cat === 'skin' && a.gioco === 'blocchi') { p.classList.add('sh-prev-skin', 'sh-prev-img'); p.append(h('img', { src: 'img/skin-blocchi-porto.jpg', alt: '', loading: 'lazy' })); }
  else if (a.cat === 'skin' && a.gioco === 'sudoku') { p.classList.add('sh-prev-skin', 'sh-prev-img'); p.append(h('img', { src: 'img/skin-sudoku-caffe.jpg', alt: '', loading: 'lazy' })); }
  else if (a.cat === 'skin' && a.gioco === 'puzzle') { p.classList.add('sh-prev-skin', 'sh-prev-img'); p.append(h('img', { src: 'img/skin-puzzle-mosaico.jpg', alt: '', loading: 'lazy' })); }
  else if (a.cat === 'skin' && a.gioco === 'borgo') { p.classList.add('sh-prev-skin', 'sh-prev-img'); p.append(h('img', { src: 'img/skin-borgo-premium.jpg', alt: '', loading: 'lazy' })); }
  else if (a.cat === 'skin') { p.classList.add('sh-prev-skin', 'skin-' + a.id); p.append(h('div', { class: 'olv-mini' }, h('div', { class: 'olv-mini-r' }), h('div', { class: 'olv-mini-c' }, h('b', {}, 'P'), h('b', { class: 'g' }, 'A'), h('b', { class: 'y' }, 'R'), h('b', {}, 'O'), h('b', { class: 'x' }, 'L')), h('div', { class: 'olv-mini-k' }, h('i'), h('i'), h('i'), h('i'), h('i')))); }
  else { p.style.background = a.bg; p.classList.add('sh-prev-car'); p.append(h('span', {}, a.ico)); }
  return p;
}
function openNegozio(tab = S.shopTab || 'temi') {
  if (S.solo) return toast('📴 Il negozio si apre quando torna internet', 3000);
  S.shopTab = tab === 'come' ? 'temi' : tab;
  let root = document.querySelector('.shop2');
  if (!root) { root = h('div', { class: 'shop2' }); document.body.append(root); document.body.style.overflow = 'hidden'; }
  const saldo = S.gemme?.saldo ?? 0, cat = S.shopTab;
  const chiudi = () => { root.remove(); document.body.classList.remove('shop-sopra'); if (!document.querySelector('.overlay, .game-wrap')) document.body.style.overflow = ''; };
  const ridisegna = () => openNegozio(S.shopTab);
  const tutti = ['skin', 'temi', 'emoji', 'carica'].flatMap(shopArticoli);
  // in vetrina: il più prezioso che non hai ancora (cambia ogni giorno)
  const nonMiei = tutti.filter((a) => a.own === undefined && !a.esclusivo);
  const vetrina = nonMiei.length ? nonMiei.sort((x, y) => (y.sempre || y.prezzo) - (x.sempre || x.prezzo)).slice(0, 5)[new Date().getDate() % Math.min(5, nonMiei.length)] : null;
  const lista = shopArticoli(cat), mie = lista.filter((a) => a.own !== undefined || a.id === 'logo').length;
  const card = (a) => {
    const r = rarDi(a), mia = a.own !== undefined || a.id === 'logo';
    const prezzo = a.solo === 'sempre' ? a.sempre : a.prezzo, manca = prezzo - saldo;
    return h('button', { class: `sh-card r-${r}` + (a.on && mia ? ' on' : '') + (mia ? ' mia' : ''), style: `--r:${RARITA[r][1]}`, onclick: () => dettaglio(a) },
      shopPrev(a), h('span', { class: 'sh-rar' }, RARITA[r][0]),
      a.on && mia ? h('span', { class: 'sh-rib on' }, '✓ In uso') : a.esclusivo && !mia ? h('span', { class: 'sh-rib escl' }, 'ESCLUSIVO') : mia ? h('span', { class: 'sh-rib' }, a.own === null || a.id === 'logo' ? '★ Tuo' : '✓ Tuo') : a.nuovo ? h('span', { class: 'sh-rib nuovo' }, 'NUOVO') : null,
      h('div', { class: 'sh-nome' }, (a.ico ? a.ico + ' ' : '') + a.nome),
      h('div', { class: 'sh-sub' }, a.sub ? a.sub : a.cat === 'carica' ? (a.gioco ? '🎮 con minigioco' : '✨ animazione') : a.cat === 'temi' ? (a.extra ? '🎨 + icone a tema' : '🎨 sfondo animato') : '😺 faccina animata'),
      a.esclusivo && !mia ? h('div', { class: 'sh-cta escl' }, '🔒 ' + a.esclusivo)
      : mia && a.cat !== 'emoji' ? h('div', { class: 'sh-cta ok' }, a.cat === 'offline' || a.cat === 'pack' ? '▶️ Gioca' : a.on ? 'In uso' : 'Usa')
        : h('div', { class: 'sh-cta' + (manca > 0 ? ' poveri' : '') }, h('span', {}, '💎'), (a.cat === 'emoji' && !mia ? a.prezzo : prezzo).toLocaleString('it-IT'), a.cat === 'emoji' && !mia ? h('small', {}, '/7gg') : null));
  };
  const dettaglio = (a) => {
    const mia = a.own !== undefined || a.id === 'logo', r = rarDi(a);
    const box = h('div', { class: 'sh-det-in', style: `--r:${RARITA[r][1]}` });
    const m = h('div', { class: 'sh-det', onclick: (e) => { if (e.target === m) m.remove(); } }, box);
    const compra = async (sempre, prezzo, b) => {
      if (saldo < prezzo) { b.classList.remove('scuoti'); void b.offsetWidth; b.classList.add('scuoti'); toast(`Ti mancano ${prezzo - saldo} 💎: gioca per guadagnarne!`, 3000); return; }
      if (!b.dataset.ok) { b.dataset.ok = '1'; b.classList.add('conferma'); b.firstChild.textContent = `Confermi? ${prezzo.toLocaleString('it-IT')} 💎`; setTimeout(() => { if (b.isConnected && b.dataset.ok) { delete b.dataset.ok; b.classList.remove('conferma'); b.firstChild.textContent = b.dataset.txt; } }, 3500); return; }
      b.disabled = true;
      const { data, error } = await sb.rpc('negozio_compra', { p_item: a.item, p_sempre: sempre });
      if (error) { b.disabled = false; return toast(errMsg(error), 3500); }
      S.gemme.saldo = data.saldo; S.negozio.set(a.item, data.scade ?? null); paintGem(); navigator.vibrate?.([15, 40, 25]);
      m.remove(); festa(a);
      if (a.cat === 'offline') { salvaOffline(); scaricaOffline(); ridisegna(); checkTrofei(); if (localStorage.getItem('offline-tutorial') !== '1') setTimeout(() => tutorialOffline(a.id), 2200); return; }
      if (a.cat === 'pack' || a.cat === 'pal') { if (a.cat === 'pal') S.palSync?.(); ridisegna(); checkTrofei(); return; }
      const [k, id] = a.cat === 'skin' ? ['skin_' + a.gioco, a.id] : a.item.split(':'); await saveLook({ ...(S.me.look || {}), [k]: id, ...(k === 'emoji' ? { fx: null } : {}) });
      ridisegna(); checkTrofei();
    };
    const usa = async () => { const look = S.me.look || {}, k = a.cat === 'skin' ? 'skin_' + a.gioco : a.cat === 'temi' ? 'tema' : a.cat === 'emoji' ? 'emoji' : 'carica';
      const val = a.id === 'logo' ? null : a.on ? null : a.id; await saveLook({ ...look, [k]: val, ...(k === 'emoji' && val ? { fx: null } : {}) }); m.remove(); ridisegna(); };
    const bott = (txt, cls, fn) => { const b = h('button', { class: 'sh-buy ' + cls }, h('span', {}, txt)); b.dataset.txt = txt; b.onclick = () => fn(b); return b; };
    const prezzi = [];
    const perSempre = () => { if (a.own !== null && a.sempre) prezzi.push(bott(`Per sempre · ${a.sempre.toLocaleString('it-IT')} 💎`, 'lux', (b) => compra(true, a.sempre, b))); };
    if (a.cat === 'skin' && a.own !== null) { prezzi.push(bott(mia ? `+7 giorni · ${a.prezzo} 💎` : `Prendila 7 giorni · ${a.prezzo} 💎`, 'alt', (b) => compra(false, a.prezzo, b))); perSempre(); }
    if (a.dono) { if (!mia) prezzi.push(h('p', { class: 'muted small center' }, '🔒 Era il regalo del Natale 2026: adesso non si può avere. Chissà, magari un prossimo Natale…')); }
    else if (a.esclusivo) { if (!mia) prezzi.push(bott(`👋 ${a.esclusivo} per sbloccarlo`, 'lux', () => { m.remove(); chiudi(); openInviti(); })); }
    else if (a.cat === 'temi' && a.own !== null) { prezzi.push(bott(mia ? `+7 giorni · ${a.prezzo} 💎` : `Prendilo 7 giorni · ${a.prezzo} 💎`, 'alt', (b) => compra(false, a.prezzo, b))); perSempre(); }
    if (a.cat === 'emoji' && a.own !== null && !a.esclusivo) { prezzi.push(bott(`7 giorni · ${a.prezzo} 💎`, 'alt', (b) => compra(false, a.prezzo, b))); prezzi.push(bott(`Per sempre · ${a.sempre.toLocaleString('it-IT')} 💎`, 'lux', (b) => compra(true, a.sempre, b))); }
    if (a.cat === 'offline' && !mia) prezzi.push(bott(`Tuo per sempre · ${a.sempre.toLocaleString('it-IT')} 💎`, 'lux', (b) => compra(true, a.sempre, b)));
    if (a.cat === 'pal' && !mia) prezzi.push(bott(`Tua per sempre · ${a.sempre.toLocaleString('it-IT')} 💎`, 'lux', (b) => compra(true, a.sempre, b)));
    if (a.cat === 'pack' && !mia) prezzi.push(bott(`Tuo per sempre · ${a.sempre.toLocaleString('it-IT')} 💎`, 'lux', (b) => compra(true, a.sempre, b)));
    if (a.cat === 'carica' && !mia) prezzi.push(bott(`Tuo per sempre · ${a.sempre.toLocaleString('it-IT')} 💎`, 'lux', (b) => compra(true, a.sempre, b)));
    box.append(...[
      h('button', { class: 'sh-det-x', onclick: () => m.remove() }, '✕'),
      shopPrev(a, true), h('span', { class: 'sh-rar big' }, RARITA[r][0]),
      h('h2', {}, (a.ico ? a.ico + ' ' : '') + a.nome), h('p', {}, a.desc),
      a.extra ? h('div', { class: 'sh-extra' }, a.extra) : null,
      a.cat === 'pack' && !mia ? h('button', { class: 'sh-buy alt', onclick: () => a.id === 'ponzi-custom' ? (m.remove(), chiudi(), apriCasePonzi()) : provaDemoGrotta() }, h('span', {}, a.id === 'ponzi-custom' ? '🏠 Gioca le case della comunità (gratis)' : '🎮 Prova la demo (gratis)')) : null,
      a.cat === 'pack' && mia ? h('button', { class: 'sh-buy ok', onclick: () => { m.remove(); chiudi(); a.id === 'ponzi-custom' ? costruttorePonzi() : openGrotta(); } }, h('span', {}, a.id === 'ponzi-custom' ? '🛠️ Costruisci adesso' : '▶️ Gioca adesso')) : null,
      mia && a.cat !== 'carica' && a.cat !== 'offline' && a.cat !== 'pack' ? h('div', { class: 'sh-scade' }, a.own === null ? '★ Tuo per sempre' : `✓ Tuo ${fino(a.own)}`) : null,
      a.cat === 'carica' ? h('button', { class: 'sh-buy alt', onclick: () => window.Carica?.apri(a.id) }, h('span', {}, '👀 Provalo adesso')) : null,
      mia && a.cat === 'offline' ? h('button', { class: 'sh-buy ok', onclick: () => { m.remove(); chiudi(); if (a.id === 'tavolo') { S.tab = 'giochi'; S.extraView = 'giochi'; S.gameCat = 'tavolo'; render(); } else openOfflineHub(a.id); } }, h('span', {}, '▶️ Gioca adesso')) : null,
      APP_SEPARATE && mia && a.cat === 'offline' && APP_GIOCHI[a.id] ? h('button', { class: 'sh-buy alt', onclick: () => apriAppGioco(APP_GIOCHI[a.id]) }, h('span', {}, '📲 Mettilo sul telefono come app')) : null,
      mia && a.cat !== 'offline' && a.cat !== 'pack' && !(a.cat === 'carica' && a.on) ? h('button', { class: 'sh-buy ' + (a.on ? 'alt' : 'ok'), onclick: usa }, h('span', {}, a.on ? (a.cat === 'emoji' ? 'Togli' : 'Togli') : a.cat === 'emoji' ? 'Mettila' : 'Usa')) : null,
      ...prezzi,
      h('div', { class: 'sh-saldo-mini' }, `Hai ${saldo.toLocaleString('it-IT')} 💎`)].filter(Boolean));
    root.append(m);
  };
  const festa = (a) => {
    const f = h('div', { class: 'sh-festa' }, h('div', { class: 'sh-festa-in' }, shopPrev(a, true), h('h2', {}, 'È tuo! 🎉'), h('p', {}, a.nome)));
    root.append(f); setTimeout(() => f.classList.add('via'), 1600); setTimeout(() => f.remove(), 2100);
    for (let k = 0; k < 30; k++) { const s = h('span', { class: 'bo-fly' }, ['💎', '✨', '⭐', '🎉', a.ico || '🛍️'][k % 5]); s.style.left = innerWidth / 2 + 'px'; s.style.top = innerHeight * 0.45 + 'px'; s.style.zIndex = 200; s.style.setProperty('--dx', (Math.random() - 0.5) * 380 + 'px'); s.style.setProperty('--dy', -60 - Math.random() * 320 + 'px'); s.style.animationDelay = k * 22 + 'ms'; document.body.append(s); setTimeout(() => s.remove(), 1800); }
  };
  const come = () => {
    const m = h('div', { class: 'sh-det', onclick: (e) => { if (e.target === m) m.remove(); } }, h('div', { class: 'sh-det-in', style: '--r:#7c5cff' },
      h('button', { class: 'sh-det-x', onclick: () => m.remove() }, '✕'), h('div', { style: 'font-size:3rem' }, '💎'), h('h2', {}, 'Come guadagno gemmine'),
      h('ul', { class: 'sh-come' }, h('li', {}, '🎮 Ogni partita: +1 (fino a 3 per gioco e 15 al giorno)'), h('li', {}, '🗓️ Ogni sfida del giorno finita: +3'), h('li', {}, '🏆 Trofei: +5 bronzo, +10 argento, +25 oro'), h('li', {}, '👑 Campione della settimana: +30 per gioco'), h('li', {}, '🔔 Attivare le notifiche: +25 (una volta)'), h('li', {}, '👋 Invitare un amico che si iscrive col tuo link: +50')),
      S.gemme && !S.gemme.notifiche ? h('button', { class: 'sh-buy', onclick: () => { m.remove(); chiudi(); enablePush(); } }, h('span', {}, '🔔 Attiva le notifiche: +25 💎')) : null));
    root.append(m);
  };
  const TABS = [['skin', '🎮', 'Skin'], ['tavolo', '🎲', 'Tavolo'], ['pack', '🌊', 'Pack'], ['offline', '📴', 'Offline'], ['temi', '🎨', 'Temi'], ['emoji', '😺', 'Emoji'], ['carica', '⏳', 'Avvio']];
  const scroll = root.querySelector('.sh-body')?.scrollTop || 0;
  root.replaceChildren(
    h('div', { class: 'sh-top' }, h('button', { class: 'sh-back', onclick: chiudi }, '✕'), h('div', { class: 'sh-tit' }, '🛍️ Negozio'),
      h('button', { class: 'sh-gem', onclick: come }, h('span', { class: 'sh-gem-ico' }, '💎'), h('b', {}, saldo.toLocaleString('it-IT')), h('span', { class: 'sh-plus' }, '+'))),
    h('div', { class: 'sh-body' },
      vetrina ? h('button', { class: 'sh-hero', style: `--r:${RARITA[rarDi(vetrina)][1]}`, onclick: () => dettaglio(vetrina) },
        shopPrev(vetrina, true), h('div', { class: 'sh-hero-t' }, h('span', { class: 'sh-hero-tag' }, '⭐ In vetrina oggi'), h('b', {}, (vetrina.ico ? vetrina.ico + ' ' : '') + vetrina.nome),
          h('span', { class: 'sh-hero-p' }, (vetrina.cat === 'emoji' ? 'da 💎 ' : '💎 ') + (vetrina.solo ? vetrina.sempre : vetrina.prezzo).toLocaleString('it-IT')), h('span', { class: 'sh-hero-sub' }, vetrina.cat === 'temi' ? 'Tema animato' : vetrina.cat === 'emoji' ? 'Emoji animata' : 'Schermata di caricamento'))) : null,
      h('div', { class: 'sh-tabs' }, TABS.map(([k, i, l]) => h('button', { class: 'sh-tab' + (cat === k ? ' on' : ''), onclick: () => { S.shopTab = k; ridisegna(); root.querySelector('.sh-body').scrollTop = 0; } }, h('span', {}, i), l))),
      h('div', { class: 'sh-coll' }, h('div', { class: 'sh-coll-t' }, h('b', {}, cat === 'skin' ? 'Skin dei giochi' : cat === 'pack' ? 'Pacchetti espansione' : cat === 'offline' ? 'Giochi offline' : cat === 'tavolo' ? 'Giochi da tavolo col QR' : cat === 'temi' ? 'Temi animati' : cat === 'emoji' ? 'Emoji animate' : 'Schermate di caricamento'), h('span', {}, `${mie}/${lista.length}`)),
        h('div', { class: 'sh-bar' }, h('i', { style: `width:${Math.round((mie / lista.length) * 100)}%` })),
        h('small', {}, cat === 'pack' ? 'Contenuti nuovi per i giochi: si comprano una volta sola. Prima puoi provare la demo gratis!' : cat === 'offline' ? 'Giochi da soli, senza internet, tuoi per sempre. I punteggi si salvano quando torni online!' : cat === 'tavolo' ? '📱 Passarsi un telefono solo è GRATIS in tutti i giochi. Qui prendi il QR: ognuno gioca dal suo telefono, anche senza internet. Paga solo chi ospita!' : cat === 'skin' ? 'Cambiano la grafica del gioco per 7 giorni o per sempre. Quelle di Palline d\'Acquario sono per sempre. Ne arrivano di nuove!' : cat === 'carica' ? '🏆 Collezionale tutte per il trofeo Collezionista' : cat === 'temi' ? 'Durano 7 giorni: ricomprali per allungarli' : 'Per 7 giorni… o per sempre, se te lo puoi permettere 😏')),
      cat === 'offline' || cat === 'tavolo' ? h('button', { class: 'sh-gratis', onclick: () => { chiudi(); apriUnTelefono(); } }, h('span', {}, '📱'), h('div', {}, h('b', {}, 'Giochi da tavolo su un telefono'), h('small', {}, 'Tutti, anche senza internet')), h('em', {}, 'GRATIS')) : null,
      h('div', { class: 'sh-grid' }, lista.sort((x, y) => !!y.primo - !!x.primo || (x.solo ? x.sempre : x.prezzo) - (y.solo ? y.sempre : y.prezzo)).map(card)),
      h('button', { class: 'sh-come-btn', onclick: come }, '💡 Come guadagno gemmine?')));
  const body = root.querySelector('.sh-body'); if (body) body.scrollTop = scroll;
}
function gemmeCard() {
  return h('div', { class: 'card' }, h('div', { class: 'row' }, h('span', { style: 'font-size:2rem' }, '💎'), h('div', { style: 'flex:1' }, h('h2', { style: 'margin:0' }, `${S.gemme?.saldo ?? 0} gemmine`), h('div', { class: 'muted small' }, 'Si guadagnano giocando, con i trofei e le sfide del giorno')),
    h('button', { class: 'btn', onclick: () => openNegozio() }, '🛍️ Negozio')));
}
function notifCard() {
  const on = pushSupported() && Notification.permission === 'granted' && localStorage.getItem('notifiche') === 'si';
  const blocked = pushSupported() && Notification.permission === 'denied';
  return h('div', { class: 'card' }, h('h2', {}, '🔔 Notifiche'),
    on ? h('p', { class: 'muted', style: 'margin:0' }, 'Attive su questo telefono ✓')
      : blocked ? h('p', { class: 'muted', style: 'margin:0' }, 'Bloccate: per riattivarle vai nelle impostazioni del telefono → notifiche → Chiacchiere.')
      : isIOS() && !isStandalone() ? h('p', { class: 'muted', style: 'margin:0' }, 'Su iPhone funzionano solo con l\'app nella schermata Home: installala e poi attivale da qui.')
      : h('div', {}, h('p', { class: 'muted' }, 'Ricevi un avviso quando ti sfidano, quando tocca a te, per i messaggi e per i regali. Scegli tu quali.'),
          h('button', { class: 'btn block', onclick: enablePush }, '🔔 Attiva le notifiche')),
    h('button', { class: 'btn block ghost', style: 'margin-top:8px', onclick: () => openNotifiche() }, '⚙️ Scegli quali notifiche ricevere'),
    on ? h('button', { class: 'linkbtn small', onclick: async () => { await unsubscribePush(); toast('Notifiche disattivate'); render(); } }, 'Disattiva tutte su questo telefono') : null);
}

// 🔔 il menu: per ogni tipo di avviso un interruttore. Salvo l'elenco di quelli SPENTI (notifiche_pref.off): il server li salta.
const NOTIF_GIOCHI = [['scacchi', '♟️ Scacchi'], ['biliardo', '🎱 Biliardo'], ['affari', '🏠 Affari a Trieste'], ['conquista', '🗺️ Conquista'], ['delitto', '🔎 Delitto in Villa'], ['carcarso', '🏰 Carcarso'],
  ['dama', '⚪ Dama'], ['forza', '🔴 Quattro in fila'], ['navale', '🚢 Battaglia navale'], ['ludo', '🎲 Non t\'arrabbiare'], ['trivial', '❓ Trivial Trieste'], ['domanda', '🗯️ Ma che domanda xe?'], ['castei', '🏰 Bora sui Castei (duelli)'], ['paese', '🌙 Il Paese'], ['tombola', '🎱 Tombola'], ['calcetto', '⚽ Calcio balilla']];
const NOTIF_ALTRE = [['richiami', '😢 Il Cocàl ti cerca', 'se salti le sfide del giorno'], ['lotteria', '🎟️ Lotteria e notizie importanti', 'serve per essere estratti alla lotteria'], ['momento', '📸 Il Momento del giorno'], ['turni', '🧹 Turni (piatti, cane…)'], ['eventi', '📅 Eventi del calendario'], ['amici', '👥 Amici e inviti nelle cerchie'], ['novita', '✨ Novità di Chiacchiere'], ['muro', '🌀 Il Muro: un avviso la sera, solo se c\'è qualcosa di nuovo'], ['regali', '🎁 Regali']];
const IMPORTANTI_OFF = ['chat:*', 'novita', 'momento', 'promemoria'];
async function prefNotifiche() { if (S.notifOff) return S.notifOff; const { data } = await sb.from('notifiche_pref').select('off').eq('user_id', S.me.id).maybeSingle(); return (S.notifOff = new Set(data?.off || [])); }
async function salvaNotifiche(off) { S.notifOff = new Set(off); const { error } = await sb.from('notifiche_pref').upsert({ user_id: S.me.id, off: [...off], updated_at: new Date().toISOString() }); if (error) toast(errMsg(error)); }
async function openNotifiche() {
  const box = h('div', { class: 'nt' }, h('p', { class: 'muted center' }, 'Carico…')); openSheet(box);
  const off = new Set(await prefNotifiche());
  const attive = pushSupported() && Notification.permission === 'granted' && localStorage.getItem('notifiche') === 'si';
  const sw = (key, label, sub = null) => { const acceso = () => !off.has(key) && !(key.startsWith('chat:') && off.has('chat:*'));
    const el = h('button', { class: 'nt-r' + (acceso() ? ' on' : ''), onclick: async () => {
      if (key.startsWith('chat:') && off.has('chat:*')) { off.delete('chat:*'); S.circles.forEach((c) => { if ('chat:' + c.id !== key) off.add('chat:' + c.id); }); }
      else if (off.has(key)) off.delete(key); else off.add(key);
      await salvaNotifiche(off); disegna(); } }, h('span', { class: 'nt-l' }, h('b', {}, label), sub ? h('small', {}, sub) : null), h('i', { class: 'nt-sw' }));
    return el; };
  const uguale = (a) => a.length === off.size && a.every((x) => off.has(x));
  const preset = (nome, sub, lista) => h('button', { class: 'nt-p' + (uguale(lista) ? ' on' : ''), onclick: async () => { off.clear(); lista.forEach((x) => off.add(x)); await salvaNotifiche(off); disegna(); toast('Fatto 👍'); } }, h('b', {}, nome), h('small', {}, sub));
  function disegna() {
    box.replaceChildren(
      h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, '🔔 Le tue notifiche'), h('button', { class: 'btn plain', onclick: closeSheet }, '✕')),
      attive ? null : h('div', { class: 'nt-avv' }, isIOS() && !isStandalone() ? '📲 Su iPhone le notifiche arrivano solo con Chiacchiere nella schermata Home (Condividi → Aggiungi alla Home).' : '🔕 Su questo telefono le notifiche sono spente.',
        isIOS() && !isStandalone() ? null : h('button', { class: 'btn small', style: 'margin-left:auto', onclick: async () => { await enablePush(); openNotifiche(); } }, 'Attiva')),
      h('div', { class: 'nt-ps' }, preset('🔔 Tutte', 'non perdi niente', []), preset('⭐ Solo le importanti', 'sfide, tuo turno, regali, inviti', IMPORTANTI_OFF)),
      h('h3', { class: 'nt-h' }, '🎲 Giochi'),
      sw('sfide', '⚔️ Quando ti sfidano', 'inviti a scacchi, biliardo, giochi da tavolo'), sw('turno', '👉 Quando tocca a te', 'e quando finisce una partita'), sw('promemoria', '💤 Promemoria partite ferme', 'circa una volta al giorno, se tocca a te'),
      h('details', { class: 'nt-det' }, h('summary', {}, 'Scegli gioco per gioco'), NOTIF_GIOCHI.map(([k, l]) => sw('gioco:' + k, l))),
      h('h3', { class: 'nt-h' }, '💬 Chat dei gruppi'),
      ...S.circles.map((c) => sw('chat:' + c.id, c.name, 'messaggi e dibattiti')),
      h('h3', { class: 'nt-h' }, '✨ Altro'), ...NOTIF_ALTRE.map(([k, l, sub]) => sw(k, l, sub)),
      h('p', { class: 'muted small center', style: 'margin-top:10px' }, 'Le scelte valgono su tutti i tuoi telefoni.'));
  }
  disegna();
}
// 👋 a chi usa l'app ma non ha le notifiche: un invito gentile (al massimo una volta ogni 5 giorni), con l'opzione "solo le importanti"
function invitoNotifiche() {
  if (!S.gemme?.notifiche) return; // chi non le ha mai attivate riceve già la proposta con le 25 gemmine
  if (pushSupported() && Notification.permission === 'granted' && localStorage.getItem('notifiche') === 'si') return;
  if (pushSupported() && Notification.permission === 'denied') return;
  if (Date.now() - Number(localStorage.getItem('invitoNotifiche') || 0) < 5 * 864e5) return;
  if (document.body.style.overflow === 'hidden' || document.querySelector('body > [class$="-root"], body > [class*="-root "]')) return setTimeout(invitoNotifiche, 60000); // mai sopra un gioco
  const iosNoHome = isIOS() && !isStandalone(); if (!pushSupported() && !iosNoHome) return;
  localStorage.setItem('invitoNotifiche', String(Date.now()));
  postaAgg('notifiche:' + new Date().toDateString(), '🔔', 'Non hai le notifiche attive', 'Puoi scegliere solo quelle importanti', { f: 'notifiche' });
}
function foglioNotifiche() {
  const iosNoHome = isIOS() && !isStandalone();
  openSheet(h('div', { class: 'center gem-ask' }, h('span', { class: 'big' }, '🔔'), h('h2', { style: 'margin:6px 0' }, 'Vedo che non hai le notifiche attive'),
    h('p', { class: 'muted' }, 'Se ti disturbano troppo, lo sai che puoi scegliere solo quelle importanti? Per esempio quando qualcuno ti sfida e quando tocca a te in una partita: niente chat, niente altro.'),
    iosNoHome ? h('p', { class: 'muted small' }, '📲 Su iPhone prima metti Chiacchiere nella schermata Home (Condividi → Aggiungi alla Home) e aprila da lì.') : h('button', { class: 'btn block', onclick: async () => { closeSheet(); await salvaNotifiche(new Set(IMPORTANTI_OFF)); enablePush(); } }, '⭐ Attiva solo le importanti'),
    h('button', { class: 'btn ghost block', style: 'margin-top:6px', onclick: () => { closeSheet(); setTimeout(openNotifiche, 300); } }, '⚙️ Scelgo io quali'),
    h('button', { class: 'btn plain block', style: 'margin-top:4px', onclick: closeSheet }, 'No grazie')));
}

/* ============ PRESSIONE LUNGA SUI MESSAGGI ============ */
function onLongPress(el, fn) {
  let timer = null, x = 0, y = 0;
  const cancel = () => { clearTimeout(timer); timer = null; el.classList.remove('pressing'); };
  el.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return; // il tasto ▶ dei vocali resta normale
    x = e.clientX; y = e.clientY; el.classList.add('pressing');
    timer = setTimeout(() => { cancel(); navigator.vibrate?.(15); fn(); }, 450);
  });
  el.addEventListener('pointermove', (e) => { if (timer && Math.hypot(e.clientX - x, e.clientY - y) > 10) cancel(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => el.addEventListener(ev, cancel));
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.classList.add('pressable');
}
/* ---- file condivisi ---- */
const FILE_MAX = 25 * 1024 * 1024;
function fmtSize(b) { return b >= 1048576 ? `${(b / 1048576).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(b / 1024))} KB`; }
function fileIcon(name = '', mime = '') {
  const ext = (name.split('.').pop() || '').toLowerCase();
  if (mime.startsWith('image/')) return '🖼️';
  if (mime.startsWith('video/') || ['mp4', 'mov', 'avi', 'mkv'].includes(ext)) return '🎬';
  if (mime.startsWith('audio/') || ['mp3', 'wav', 'm4a', 'ogg'].includes(ext)) return '🎵';
  if (ext === 'pdf') return '📕';
  if (['doc', 'docx', 'odt', 'rtf', 'txt', 'pages'].includes(ext)) return '📝';
  if (['xls', 'xlsx', 'ods', 'csv', 'numbers'].includes(ext)) return '📊';
  if (['ppt', 'pptx', 'odp', 'key'].includes(ext)) return '📽️';
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) return '🗜️';
  if (['apk'].includes(ext)) return '🤖';
  return '📄';
}
function fileBubble(m) {
  if (m.file_gone) return h('div', { class: 'bubble file gone' },
    h('div', { class: 'file-row' }, h('div', { class: 'file-ico' }, '⌛'),
      h('div', { style: 'flex:1;min-width:0' }, h('b', { class: 'file-name' }, m.file_name), h('div', { class: 'small file-sub' }, 'File scaduto: dopo 60 giorni si toglie dal server'))),
    m.body ? h('div', { class: 'cap' }, m.body) : null);
  return h('div', { class: 'bubble file', onclick: () => openFile(m) },
    h('div', { class: 'file-row' }, h('div', { class: 'file-ico' }, fileIcon(m.file_name, m.file_mime)),
      h('div', { style: 'flex:1;min-width:0' }, h('b', { class: 'file-name' }, m.file_name), h('div', { class: 'small file-sub' }, `${fmtSize(m.file_size || 0)} · tocca per aprire`))),
    m.body ? h('div', { class: 'cap' }, m.body) : null);
}
async function openFile(m) {
  const box = h('div', { class: 'center' }, h('p', { class: 'muted' }, 'Scarico il file…'));
  openSheet(h('div', {}, h('div', { class: 'file-row', style: 'margin-bottom:12px' }, h('div', { class: 'file-ico' }, fileIcon(m.file_name, m.file_mime)),
    h('div', { style: 'flex:1;min-width:0' }, h('b', { class: 'file-name' }, m.file_name), h('div', { class: 'small muted' }, `${fmtSize(m.file_size || 0)} · da ${person(m.user_id).username}`))), box));
  const { data, error } = await sb.storage.from('file').download(m.file_path);
  if (error || !data) return fill(box, h('p', { class: 'error' }, 'Non riesco a scaricarlo: forse è stato cancellato.'));
  const file = new File([data], m.file_name, { type: m.file_mime || data.type || 'application/octet-stream' });
  const url = URL.createObjectURL(file);
  const canShare = navigator.canShare?.({ files: [file] });
  fill(box,
    canShare ? h('button', { class: 'btn block', onclick: async () => { try { await navigator.share({ files: [file] }); } catch (e) { if (e?.name !== 'AbortError') toast('Non riesco ad aprirlo'); } } }, '📤 Apri o salva') : null,
    h('a', { class: 'btn block ' + (canShare ? 'ghost' : ''), style: 'margin-top:8px', href: url, download: m.file_name }, '⬇️ Scarica'),
    /^(image\/|application\/pdf|text\/|video\/|audio\/)/.test(file.type) ? h('a', { class: 'btn plain block', style: 'margin-top:8px', href: url, target: '_blank', rel: 'noopener' }, '👁 Guarda qui') : null);
}
async function openFilesList() {
  const box = h('div', {}, h('p', { class: 'muted center' }, 'Carico…'));
  openSheet(h('div', {}, h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, '📁 File della cerchia'), h('button', { class: 'btn plain', onclick: closeSheet }, '✕')), box));
  const [{ data }, { data: spazio }] = await Promise.all([
    sb.from('messages').select('id,user_id,file_path,file_name,file_size,file_mime,body,created_at,file_gone').eq('circle_id', S.circleId).not('file_path', 'is', null).eq('file_gone', false).order('created_at', { ascending: false }).limit(100),
    sb.rpc('spazio_usato')]);
  const list = data || [];
  const used = spazio?.totale || 0, pct = Math.min(100, used / (1024 * 1024 * 1024) * 100);
  box.before(h('div', { class: 'card', style: 'margin-top:10px' },
    h('div', { class: 'small' }, `💾 Spazio usato da tutta l'app: ${fmtSize(used)} su 1 GB`),
    h('div', { class: 'space-bar' }, h('i', { style: `width:${Math.max(1, pct)}%;background:${pct > 80 ? '#e53935' : pct > 50 ? '#ff9800' : '#4caf50'}` })),
    h('div', { class: 'small muted' }, '🧹 Ogni notte si fa pulizia: i file più vecchi di 60 giorni e i vocali più vecchi di un mese (sul telefono restano).')));
  fill(box, list.length ? h('div', { class: 'stack', style: 'margin-top:10px' }, list.map((m) => h('button', { class: 'cg-row', onclick: () => openFile(m) },
    h('div', { class: 'file-ico' }, fileIcon(m.file_name, m.file_mime)),
    h('div', { style: 'flex:1;min-width:0;text-align:left' }, h('b', { class: 'file-name' }, m.file_name),
      h('div', { class: 'small muted' }, `${fmtSize(m.file_size || 0)} · ${person(m.user_id).username} · ${new Date(m.created_at).toLocaleDateString('it-IT')}`)), '›')))
    : h('p', { class: 'muted center', style: 'margin-top:12px' }, 'Ancora nessun file. In chat tocca 📎 per mandarne uno.'));
}

// foto a tutto schermo
function openPhoto(url) {
  const v = h('div', { class: 'photo-view', onclick: () => v.remove() }, h('img', { src: url, alt: 'foto' }), h('button', { class: 'topo-x', 'aria-label': 'Chiudi' }, '✕'));
  document.body.append(v);
}
function messageMenu({ text, preview, mine, onDelete, audioPath, imageUrl }) {
  const canShare = !!navigator.share;
  const share = canShare && (text || audioPath || imageUrl) ? h('button', { class: 'menu-btn', onclick: async () => {
    closeSheet();
    try {
      if (imageUrl) {
        const blob = await (await fetch(imageUrl)).blob();
        const file = new File([blob], 'foto-chiacchiere.jpg', { type: 'image/jpeg' });
        if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], ...(text ? { text } : {}) });
        else await navigator.share({ url: imageUrl });
      } else if (audioPath) {
        const blob = await getVoice(audioPath);
        if (!blob) return toast('Vocale non disponibile');
        const file = new File([blob], `vocale-chiacchiere.${blob.type.includes('webm') ? 'webm' : 'm4a'}`, { type: blob.type || 'audio/mp4' });
        if (!navigator.canShare?.({ files: [file] })) return toast('Questo telefono non permette di condividere i vocali');
        await navigator.share({ files: [file] });
      } else await navigator.share({ text });
    } catch (e) { if (e?.name !== 'AbortError') toast('Condivisione non riuscita'); }
  } }, '📤', h('span', {}, 'Condividi')) : null;
  const copy = text ? h('button', { class: 'menu-btn', onclick: async () => {
    closeSheet();
    try { await navigator.clipboard.writeText(text); toast('Copiato 📋'); }
    catch { toast('Non riesco a copiare su questo telefono'); }
  } }, '📋', h('span', {}, 'Copia')) : null;
  const del = mine ? h('button', { class: 'menu-btn danger', onclick: async () => {
    closeSheet();
    if (await askConfirm('🗑️ Eliminare il messaggio?', 'Sparisce per tutti. Non si può annullare.', 'Sì, elimina')) onDelete();
  } }, '🗑️', h('span', {}, 'Elimina')) : null;
  if (!copy && !del && !share) return;
  openSheet(h('div', {},
    h('div', { class: 'menu-preview' }, preview || ''),
    h('div', { class: 'menu-list' }, copy, share, del),
    h('button', { class: 'btn plain block', style: 'margin-top:6px', onclick: closeSheet }, 'Annulla')));
}

/* ============ FOGLIO / INSTALLAZIONE ============ */
// 🎂 compleanno (solo giorno e mese): compare nel calendario della cerchia
const MESI_C = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
function compleannoCard() {
  const [mm, dd] = (S.me.compleanno || '-').split('-');
  const g = h('select', {}, h('option', { value: '' }, 'Giorno'), ...Array.from({ length: 31 }, (_, i) => h('option', { value: String(i + 1).padStart(2, '0') }, i + 1)));
  const m = h('select', {}, h('option', { value: '' }, 'Mese'), ...MESI_C.map((x, i) => h('option', { value: String(i + 1).padStart(2, '0') }, x)));
  g.value = dd || ''; m.value = mm || '';
  const salva = async () => {
    const v = g.value && m.value ? `${m.value}-${g.value}` : null;
    if (v && new Date(2024, +m.value - 1, +g.value).getDate() !== +g.value) return toast('Quel giorno non esiste 😅');
    const { error } = await sb.from('profiles').update({ compleanno: v }).eq('id', S.me.id);
    if (error) return toast(errMsg(error));
    S.me.compleanno = v; S.members.set(S.me.id, { ...S.members.get(S.me.id), compleanno: v }); toast(v ? '🎂 Compleanno salvato: la cerchia lo vedrà nel calendario!' : 'Compleanno tolto');
  };
  g.onchange = salva; m.onchange = salva;
  return h('div', { class: 'card' }, h('h2', { style: 'margin:0 0 4px' }, '🎂 Il tuo compleanno'), h('p', { class: 'muted small', style: 'margin:0 0 10px' }, 'Solo giorno e mese, niente anno. Compare nel calendario della cerchia e quel giorno tutti ricevono un promemoria per farti gli auguri.'),
    h('div', { class: 'row', style: 'gap:8px' }, g, m));
}
/* ============ 🎲 GIOCO DEL GIORNO ============ */
const GG_PREMI = [['🥇', 100, 7], ['🥈', 60, 3], ['🥉', 30, 1]];
const ggUnita = (tipo, v) => tipo === 'record' ? `${Number(v).toLocaleString('it-IT')} punti` : `${v} ${v === 1 ? 'livello' : 'livelli'}`;
function ggSegna(game, valore = 1) {
  sb.rpc('gioco_giorno_segna', { p_game: game, p_valore: valore }).then(({ data }) => {
    if (data == null) return; S.ggCache = null;
    const g = gameCatalog().find((x) => x.id === game || x.prog === game);
    toast((S.ggCache?.d?.game === game ? S.ggCache.d.tipo === 'record' : valore > 1 || ['grotta', 'astro', 'blocchi', 'palline', 'grotte', 'ponzi'].includes(game)) ? `🎲 Gioco del giorno: il tuo migliore di oggi è ${Number(data).toLocaleString('it-IT')}` : `🎲 Gioco del giorno: ${data} ${data === 1 ? 'livello' : 'livelli'} oggi!`, 2600);
  }).catch(() => {});
}
async function ggStato() { if (S.ggCache && Date.now() - S.ggCache.t < 30e3) return S.ggCache.d; const { data } = await sb.rpc('gioco_giorno_stato'); if (data) S.ggCache = { t: Date.now(), d: data }; return data; }
const ggGioco = (id) => gameCatalog().find((x) => x.id === id || x.prog === id);
function ggCard() {
  const box = h('div', { class: 'card gg-card' }, h('div', { class: 'muted small' }, '🎲 …'));
  ggStato().then((st) => {
    if (!st) { box.remove(); return; }
    const g = ggGioco(st.game); if (!g) { box.remove(); return; }
    const fine = new Date(); fine.setHours(24, 0, 0, 0); const ore = Math.max(0, Math.floor((fine - Date.now()) / 3600e3)), min = Math.floor(((fine - Date.now()) % 3600e3) / 60e3);
    const regola = st.tipo === 'record' ? 'Fai il punteggio più alto di oggi' : 'Supera più livelli nuovi che puoi oggi';
    const top = (st.top || []).slice(0, 3), meIn = top.some((r) => r.user_id === S.me.id);
    box.replaceChildren(
      h('div', { class: 'gg-head' }, h('span', { class: 'gg-tag' }, '🎲 GIOCO DEL GIORNO'), h('span', { class: 'gg-tempo' }, `⏳ ${ore}h ${min}m`)),
      h('div', { class: 'gg-gioco' }, h('div', { class: 'gg-ico', style: `background:${g.bg}` }, g.ico), h('div', {}, h('h2', {}, g.name), h('p', {}, regola + ' in tutta Chiacchiere!'))),
      top.length ? h('div', { class: 'gg-podio' }, top.map((r, i) => h('div', { class: 'gg-riga' + (r.user_id === S.me.id ? ' io' : '') }, h('span', { class: 'gg-med' }, GG_PREMI[i][0]), avatarEl({ id: r.user_id, username: r.username, avatar: r.avatar, color: r.color }, 'sm'), h('b', {}, r.username), h('span', { class: 'gg-v' }, ggUnita(st.tipo, r.valore)))))
        : h('p', { class: 'muted small center', style: 'margin:8px 0' }, 'Nessuno ha ancora giocato oggi: il podio è tutto libero!'),
      st.mio && !meIn ? h('div', { class: 'gg-mio' }, `Tu sei ${st.pos}° con ${ggUnita(st.tipo, st.mio)} · ${st.partecipanti} in gara`) : st.partecipanti ? h('div', { class: 'gg-mio' }, `${st.partecipanti} in gara`) : '',
      h('div', { class: 'gg-premi' }, GG_PREMI.map(([m, gem, gg]) => h('span', {}, `${m} ${gem}💎 + 🎟️ ${gg}g`))),
      h('button', { class: 'btn block gg-gioca', onclick: () => playGame(g) }, `▶ Gioca a ${g.name}`));
  });
  return box;
}
async function ggPodioIeri() {
  const st = await ggStato().catch(() => null); const ieri = st?.ieri; if (!ieri?.podio?.length) return;
  const k = 'gg-podio-' + ieri.day; try { if (localStorage.getItem(k)) return; } catch {}
  if (document.body.style.overflow === 'hidden' || document.querySelector('.overlay, .shop2, .chess-root')) return setTimeout(ggPodioIeri, 20000);
  try { localStorage.setItem(k, '1'); } catch {}
  const g = ggGioco(ieri.game), tipo = ieri.tipo || (['grotta', 'astro', 'blocchi', 'palline', 'grotte', 'ponzi'].includes(ieri.game) ? 'record' : 'livelli'), P = ieri.podio;
  const posto = (i, cls) => P[i] ? h('div', { class: 'gg-p ' + cls }, avatarEl({ id: P[i].user_id, username: P[i].username, avatar: P[i].avatar, color: P[i].color }, 'big'), h('b', {}, P[i].username), h('small', {}, ggUnita(tipo, P[i].valore)), h('div', { class: 'gg-gradino' }, GG_PREMI[i][0])) : h('div', { class: 'gg-p ' + cls });
  const ioVinto = P.findIndex((r) => r.user_id === S.me.id);
  openSheet(h('div', { class: 'center gg-pod-sheet' }, h('div', { class: 'gg-tag' }, '🎲 PODIO DI IERI'), h('h2', { style: 'margin:6px 0 2px' }, `${g?.ico || '🎮'} ${g?.name || ieri.game}`),
    h('div', { class: 'gg-podio3' }, posto(1, 'p2'), posto(0, 'p1'), posto(2, 'p3')),
    ioVinto >= 0 ? h('p', { class: 'gg-vinto' }, `Sei sul podio! Ti sono arrivate ${GG_PREMI[ioVinto][1]} 💎 e un buono skin da ${GG_PREMI[ioVinto][2]} ${GG_PREMI[ioVinto][2] === 1 ? 'giorno' : 'giorni'} 🎟️`) : h('p', { class: 'muted' }, 'Oggi si ricomincia con un altro gioco: tocca a te salire sul podio!'),
    ioVinto >= 0 ? h('button', { class: 'btn block', onclick: () => { closeSheet(); openBuoni(); } }, '🎟️ Usa il buono') : h('button', { class: 'btn block', onclick: () => { closeSheet(); S.tab = 'giochi'; render(); } }, '🎲 Vedi il gioco di oggi'),
    h('button', { class: 'btn plain block', style: 'margin-top:6px', onclick: closeSheet }, 'Chiudi')));
  confettiPioggia();
}
async function openBuoni() {
  const { data } = await sb.from('buoni_skin').select('*').eq('user_id', S.me.id).is('usato_at', null).gt('scade', new Date().toISOString()).order('created_at');
  const buoni = data || [];
  if (!buoni.length) { openSheet(h('div', { class: 'center' }, h('div', { style: 'font-size:3rem' }, '🎟️'), h('h2', {}, 'Nessun buono'), h('p', { class: 'muted' }, 'I buoni skin si vincono salendo sul podio del Gioco del giorno.'), h('button', { class: 'btn block', onclick: closeSheet }, 'Ok'))); return; }
  const b = buoni[0];
  openSheet(h('div', { class: 'gg-buono' }, h('div', { class: 'gg-ticket' }, h('b', {}, '🎟️ Buono skin'), h('div', { class: 'gg-tgiorni' }, `${b.giorni} ${b.giorni === 1 ? 'giorno' : 'giorni'}`), h('small', {}, `${b.motivo || ''} · da usare entro il ${new Date(b.scade).toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })}`)),
    buoni.length > 1 ? h('p', { class: 'muted small center' }, `Hai ${buoni.length} buoni: ne usi uno alla volta`) : '',
    h('h3', { style: 'margin:10px 0 6px' }, 'Scegli la skin da attivare'),
    h('div', { class: 'gg-skins' }, SKINS.map((sk) => { const it = `skin:${sk.gioco}-${sk.id}`, own = ownedUntil(it); return h('button', { class: 'gg-skin', disabled: own === null, onclick: async (e) => {
      e.currentTarget.disabled = true; const { error } = await sb.rpc('usa_buono', { p_id: b.id, p_item: it });
      if (error) { toast(errMsg(error)); e.currentTarget.disabled = false; return; }
      await loadGemme(); try { await sb.from('profiles').update({ look: { ...(S.me.look || {}), ['skin_' + sk.gioco]: sk.id } }).eq('id', S.me.id); S.me.look = { ...(S.me.look || {}), ['skin_' + sk.gioco]: sk.id }; } catch {}
      closeSheet(); toast(`🎟️ «${sk.nome}» attiva per ${b.giorni} ${b.giorni === 1 ? 'giorno' : 'giorni'}!`, 4000); confettiPioggia();
    } }, h('span', { class: 'gg-sico' }, sk.ico), h('b', {}, sk.nome), h('small', {}, own === null ? 'ce l\'hai per sempre' : sk.gnome)); })),
    h('button', { class: 'btn plain block', style: 'margin-top:8px', onclick: closeSheet }, 'Dopo')));
}
function compleanniOggi() {
  if (!uscita('compleanni')) return;
  const oggi = new Date(), k = `${String(oggi.getMonth() + 1).padStart(2, '0')}-${String(oggi.getDate()).padStart(2, '0')}`;
  const fest = [...S.members.values()].filter((p) => p.compleanno === k);
  for (const p of fest) {
    const chiave = `auguri-${p.id}-${oggi.getFullYear()}`; if (localStorage.getItem(chiave)) continue;
    if (document.body.style.overflow === 'hidden' || document.querySelector('.overlay, .shop2, .chess-root')) return setTimeout(compleanniOggi, 20000); // non disturbo chi sta giocando o ha già un popup
    localStorage.setItem(chiave, '1');
    if (p.id === S.me.id) { openSheet(h('div', { class: 'center' }, h('div', { style: 'font-size:4rem' }, '🎂'), h('h2', {}, `Buon compleanno, ${p.username}!`), h('p', { class: 'muted' }, 'Da tutta la cerchia 🎉'), h('button', { class: 'btn block', onclick: closeSheet }, 'Grazie! 🥳'))); confettiPioggia(); return; }
    openSheet(h('div', { class: 'center' }, avatarEl(p, 'big'), h('h2', {}, `🎂 Oggi è il compleanno di ${p.username}!`), h('p', { class: 'muted' }, 'Fagli gli auguri in chat, gli farà piacere.'),
      h('button', { class: 'btn block', onclick: async () => { await sb.from('messages').insert({ circle_id: S.circleId, user_id: S.me.id, body: `🎂🎉 Tanti auguri ${p.username}! 🥳` }); closeSheet(); toast('🎉 Auguri mandati!'); } }, '🎉 Manda gli auguri'),
      h('button', { class: 'btn plain block', onclick: closeSheet }, 'Dopo')));
    return;
  }
}
function confettiPioggia() { for (let k = 0; k < 30; k++) { const s = h('span', { class: 'bo-fly' }, ['🎉', '🎂', '🎈', '✨', '🎊'][k % 5]); s.style.left = innerWidth / 2 + 'px'; s.style.top = innerHeight * 0.45 + 'px'; s.style.zIndex = 200; s.style.setProperty('--dx', (Math.random() - 0.5) * 380 + 'px'); s.style.setProperty('--dy', -60 - Math.random() * 320 + 'px'); s.style.animationDelay = k * 25 + 'ms'; document.body.append(s); setTimeout(() => s.remove(), 1800); } }
function askText(title, text, value = '', okLabel = 'Salva', max = 40) {
  return new Promise((resolve) => {
    let done = false;
    const inp = h('input', { type: 'text', value, maxlength: String(max), autocomplete: 'off' });
    const finish = (v) => { if (done) return; done = true; resolve(v); closeSheet(); };
    openSheet(h('form', { class: 'center', onsubmit: (e) => { e.preventDefault(); finish(inp.value.trim()); } },
      h('h2', {}, title), text ? h('p', { class: 'muted' }, text) : null, inp,
      h('button', { class: 'btn block', type: 'submit', style: 'margin-top:10px' }, okLabel),
      h('button', { class: 'btn plain block', type: 'button', style: 'margin-top:6px', onclick: () => finish(null) }, 'Annulla')),
    () => { if (!done) { done = true; resolve(null); } });
    setTimeout(() => { inp.focus(); inp.select(); }, 150);
  });
}
async function cambiaNome() {
  const n = await askText('✏️ Cambia nome', 'Il nuovo nome vale anche per entrare: la password resta la stessa.', S.me.username, 'Cambia nome', 24);
  if (!n || n === S.me.username) return;
  if (slug(n).length < 2) return toast('Scrivi un nome di almeno 2 lettere.');
  const { data, error } = await sb.rpc('cambia_nome', { p_nome: n, p_slug: slug(n) });
  if (error) return toast(errMsg(error), 3500);
  S.me.username = data; S.members.set(S.me.id, S.me); localStorage.setItem('ultimoNome', data);
  await sb.auth.refreshSession().catch(() => {});
  toast(`Ora ti chiami ${data} 👋`); render();
}
// ⚙️ Impostazioni della cerchia (solo il capocerchia): accendere/spegnere il Momento, passare la corona a un altro
function impostazioniCerchia(c) {
  const sw = h('input', { type: 'checkbox' }); sw.checked = !!c.momento;
  sw.onchange = async () => { const { error } = await sb.rpc('cerchia_momento', { p_circle: c.id, p_on: sw.checked }); if (error) { sw.checked = !sw.checked; return toast(errMsg(error)); } c.momento = sw.checked; toast(sw.checked ? '📸 Momento acceso: domani si parte!' : '🔕 Momento spento per questa cerchia'); };
  const altri = [...S.members.values()].filter((m) => m.id !== S.me.id);
  return h('div', { class: 'cc-imp' }, h('h3', {}, '⚙️ Impostazioni della cerchia'),
    h('label', { class: 'cc-sw' }, h('div', {}, h('b', {}, '📸 Il Momento del giorno'), h('small', { class: 'muted' }, 'Ogni giorno una foto a tema per tutti, alla stessa ora.')), sw),
    altri.length ? h('button', { class: 'btn ghost block', style: 'margin-top:8px', onclick: () => {
      openSheet(h('div', { class: 'stack' }, h('h2', { style: 'margin:0' }, '👑 Nuovo capocerchia'), h('p', { class: 'muted', style: 'margin:0' }, 'Scegli a chi passare la corona. Dopo sarà lui a gestire la cerchia.'),
        ...altri.map((m) => h('button', { class: 'rank', style: 'width:100%;border:none;background:none;text-align:left', onclick: async () => {
          closeSheet();
          if (!(await askConfirm('👑 Passare la corona?', `${m.username} diventa capocerchia di «${c.name}». Tu resti nella cerchia.`, 'Sì, passala'))) return;
          const { error } = await sb.rpc('cerchia_nuovo_capo', { p_circle: c.id, p_user: m.id }); if (error) return toast(errMsg(error));
          c.owner = m.id; toast(`👑 Adesso il capocerchia è ${m.username}`); render();
        } }, avatarEl(m, 'sm'), h('b', { style: 'flex:1' }, m.username)))));
    } }, '👑 Cambia capocerchia') : null);
}
async function rinominaCerchia(c) {
  const n = await askText('✏️ Nome del gruppo', null, c.name, 'Salva', 40);
  if (!n || n === c.name) return;
  const { data, error } = await sb.rpc('rinomina_cerchia', { p_circle: c.id, p_name: n });
  if (error) return toast(errMsg(error), 3500);
  c.name = data; const x = S.circles?.find?.((y) => y.id === c.id); if (x) x.name = data;
  toast('Nome del gruppo cambiato ✅'); render();
}
function askConfirm(title, text, okLabel = 'Sì') {
  return new Promise((resolve) => {
    let done = false;
    const finish = (v) => { if (done) return; done = true; resolve(v); closeSheet(); };
    openSheet(h('div', { class: 'center' },
      h('h2', {}, title), text ? h('p', { class: 'muted' }, text) : null,
      h('button', { class: 'btn block', style: 'background:#d9534f;margin-top:6px', onclick: () => finish(true) }, okLabel),
      h('button', { class: 'btn plain block', style: 'margin-top:6px', onclick: () => finish(false) }, 'Annulla')),
    () => { if (!done) { done = true; resolve(false); } });
  });
}
try { history.scrollRestoration = 'manual'; } catch {} // iPhone: non ripristinare a caso la posizione
let sheetClose = null;
function openSheet(content, onClose) {
  closeSheet();
  const ov = h('div', { class: 'overlay', id: 'overlay', onclick: (e) => { if (e.target === ov) closeSheet(); } }, h('div', { class: 'sheet' }, content));
  document.body.append(ov); document.body.style.overflow = 'hidden'; sheetClose = onClose;
  trascinaPerChiudere(ov.firstChild);
}
// 👇 tutti i pannelli si chiudono anche tirandoli giù dalla cima (la maniglia), come un menu a tendina
// 🔑 cambiare la propria password (serve anche dopo una password provvisoria data da Kamy)
function cambiaPassword() {
  const a = h('input', { type: 'password', placeholder: 'Nuova password (almeno 6 caratteri)', autocomplete: 'new-password' });
  const b = h('input', { type: 'password', placeholder: 'Ripetila', autocomplete: 'new-password' });
  const ok = h('button', { class: 'btn block', onclick: async () => {
    if (a.value.length < 6) return toast('Almeno 6 caratteri'); if (a.value !== b.value) return toast('Le due password non sono uguali');
    ok.disabled = true; const { error } = await sb.auth.updateUser({ password: a.value }); ok.disabled = false;
    if (error) return toast(errMsg(error)); closeSheet(); toast('🔑 Password cambiata! Usa questa la prossima volta che entri', 4000);
  } }, 'Salva la nuova password');
  openSheet(h('div', { class: 'stack' }, h('h2', { style: 'margin:0' }, '🔑 Cambia password'), h('p', { class: 'muted small', style: 'margin:0' }, 'Scegline una che ricordi: senza email non si può recuperare.'), a, b, ok));
}
function trascinaPerChiudere(sh) {
  let y0 = 0, x0 = 0, dy = 0, attivo = false, deciso = false;
  const inCima = (t) => { for (let el = t; el && el !== sh.parentNode; el = el.parentElement) if (el.scrollTop > 0) return false; return true; };
  sh.addEventListener('touchstart', (e) => {
    const t = e.target; attivo = false; deciso = false; dy = 0;
    if (e.touches.length !== 1 || t.closest('input,textarea,select,canvas,[data-nodrag]') || !inCima(t)) return;
    if (e.touches[0].clientY - sh.getBoundingClientRect().top > 72) return; // si prende dalla cima del pannello (la maniglia), non dal contenuto
    y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; attivo = true;
  }, { passive: true });
  sh.addEventListener('touchmove', (e) => {
    if (!attivo) return; const ddy = e.touches[0].clientY - y0, ddx = e.touches[0].clientX - x0;
    if (!deciso) { if (Math.abs(ddy) < 8 && Math.abs(ddx) < 8) return; deciso = true; if (ddy <= 0 || Math.abs(ddx) > Math.abs(ddy)) { attivo = false; return; } }
    dy = Math.max(0, ddy); e.preventDefault(); sh.style.transition = 'none'; sh.style.transform = `translateY(${dy}px)`;
  }, { passive: false });
  const fine = () => {
    if (!attivo || !deciso) return; attivo = false; sh.style.transition = 'transform .22s ease-out';
    if (dy > 110) { sh.style.transform = 'translateY(100%)'; setTimeout(() => { if (sh.isConnected) closeSheet(); }, 200); } else sh.style.transform = '';
  };
  sh.addEventListener('touchend', fine); sh.addEventListener('touchcancel', fine);
}
function closeSheet() {
  const ov = document.getElementById('overlay'); if (!ov) return;
  ov.remove(); document.body.style.overflow = '';
  const f = sheetClose; sheetClose = null; f && f();
}

function maybeShowInstall() {
  if (isStandalone()) return;
  const first = localStorage.getItem('mostraInstall') === '1';
  const last = +localStorage.getItem('installVisto') || 0;
  if (first || Date.now() - last > 3 * 864e5) { localStorage.removeItem('mostraInstall'); setTimeout(() => showInstall(false), 700); }
}
function showInstall(manual) {
  localStorage.setItem('installVisto', Date.now());
  const remind = S.me ? h('div', { class: 'card', style: 'background:var(--brand-soft);border:none' },
    h('b', {}, '🔑 Ricordati:'), h('p', { style: 'margin:4px 0 0' }, 'quando apri l\'app dalla Home, entra con il nome ', h('b', {}, S.me.username), ' e la tua password.'))
    : localStorage.getItem('invito') ? h('div', { class: 'card', style: 'background:var(--brand-soft);border:none' },
      h('b', {}, '🔑 Il tuo codice invito:'), h('div', { class: 'invite-code', style: 'margin-top:6px;background:#fff' }, localStorage.getItem('invito')),
      h('p', { class: 'small', style: 'margin:6px 0 0' }, 'Se l\'app dalla Home non ti fa entrare subito nella cerchia, usa questo codice.')) : null;
  let body;
  if (isIOS()) {
    body = h('div', {},
      h('h2', {}, '📲 Metti Chiacchiere nella Home'),
      h('p', { class: 'muted' }, 'Così la apri come un\'app vera, con un tocco.'),
      h('ol', { class: 'steps' },
        h('li', {}, h('span', {}, 'Tocca il tasto ', h('span', { class: 'ios-ico' }, '⬆️'), ' Condividi (in basso, o dentro ', h('b', {}, '⋯'), ')')),
        h('li', {}, h('span', {}, 'Scorri e tocca ', h('b', {}, '«Aggiungi alla schermata Home»'), ' ', h('span', { class: 'ios-ico' }, '➕'))),
        h('li', {}, h('span', {}, 'Tocca ', h('b', {}, '«Aggiungi»'), ' in alto a destra. Fatto!'))),
      remind,
      h('p', { class: 'muted small' }, 'Non trovi il tasto? Apri il link con Safari.'),
      h('button', { class: 'btn block', onclick: closeSheet }, 'Ho capito'),
      h('div', { class: 'arrow-down' }, '👇'));
  } else if (S.installEvt) {
    body = h('div', {}, h('h2', {}, '📲 Installa Chiacchiere'), h('p', { class: 'muted' }, 'Avrai l\'icona sul telefono, come un\'app vera.'), remind,
      h('button', { class: 'btn block', onclick: async () => { S.installEvt.prompt(); await S.installEvt.userChoice; S.installEvt = null; closeSheet(); } }, 'Installa'),
      h('button', { class: 'btn plain block', onclick: closeSheet }, 'Più tardi'));
  } else {
    body = h('div', {}, h('h2', {}, '📲 Installa Chiacchiere'),
      h('p', {}, 'Apri il menu del browser (', h('b', {}, '⋮'), ' in alto a destra) e tocca ', h('b', {}, '«Installa app»'), ' o ', h('b', {}, '«Aggiungi a schermata Home»'), '.'), remind,
      h('button', { class: 'btn block', onclick: closeSheet }, 'Ho capito'));
  }
  openSheet(body);
}
try { applyTema(); } catch {} // sfondo del tema subito, dalla cache

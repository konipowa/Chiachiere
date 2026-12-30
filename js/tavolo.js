import { cercaAmici } from './cercamici.js?v=263';
import { lotto, perId, condivisa } from './lotti.js?v=263';
// 🎲 Base comune dei giochi da tavolo della cerchia: inviti, turni, tempo per turno, scheda in chat.
// Ogni gioco è un modulo a parte (conquista.js, affari.js, delitto.js…) con:
// { kind, name, emoji, min, max, desc, options?, initialState(players, opts), view(el, ctx), skip?(state, ctx), status?(g) }
let D = null;
const fill = (el, ...kids) => el.replaceChildren(...kids.flat().filter((k) => k != null && k !== false));
export const initTavolo = (deps) => (D = deps);

const MODS = { domanda: () => import('./domanda.js?v=263'), trivial: () => import('./trivial.js?v=263'), conquista: () => import('./conquista.js?v=263'), affari: () => import('./affari.js?v=263'), delitto: () => import('./delitto.js?v=263'), forza: () => import('./forza.js?v=263'), dama: () => import('./dama.js?v=263'), navale: () => import('./navale.js?v=263'), ludo: () => import('./ludo.js?v=263'), carcarso: () => import('./carcarso.js?v=263'), pollaio: () => import('./pollaio.js?v=263') };
const cache = {};
export async function mod(kind) { if (!cache[kind]) cache[kind] = (await MODS[kind]()).default; return cache[kind]; }
export const TEMPI = [[null, 'Senza tempo'], [60, '1 min'], [120, '2 min'], [300, '5 min'], [3600, '1 ora'], [43200, '12 ore'], [86400, '24 ore']];
// ⏳ quanto tempo hanno gli altri per accettare (o entrare nella stanza libera)
export const SCADE = [[null, 'Senza limite'], [5, '5 min'], [15, '15 min'], [60, '1 ora'], [720, '12 ore']];
const tempoLabel = (s) => (TEMPI.find(([v]) => v === s)?.[1] || (s ? `${Math.round(s / 60)} min` : 'Senza tempo'));
const names = (ids) => ids.map((id) => D.person(id).username).join(', ');
function left(deadline) {
  if (!deadline) return null;
  const ms = new Date(deadline) - Date.now();
  if (ms <= 0) return 'scaduto';
  const m = Math.floor(ms / 60000);
  return m >= 120 ? `${Math.floor(m / 60)} h` : m >= 1 ? `${m} min` : `${Math.ceil(ms / 1000)} s`;
}

/* ---------------- lobby di un gioco ---------------- */
// una domanda sola per tutti i giochi da tavolo (prima 2 per gioco = 22 insieme a ogni apertura della pagina)
const mieiTurni = condivisa(async () => { const me = D.S.me.id, { data } = await D.sb.from('board_games').select('kind,status,turn,accepted').eq('circle_id', D.S.circleId).in('status', ['in_corso', 'invito']).contains('players', [me]);
  const n = {}; (data || []).forEach((g) => { if (g.status === 'in_corso' ? g.turn === me : !g.accepted.includes(me)) n[g.kind] = (n[g.kind] || 0) + 1; }); return n; });
export async function myBoardTurns(kind) { return D.S.circleId ? (await mieiTurni(D.S.circleId))[kind] || 0 : 0; }
export async function openLobby(kind) {
  const M = await mod(kind);
  const body = D.h('div', {}, D.h('p', { class: 'muted' }, 'Carico…'));
  D.openSheet(D.h('div', {}, D.h('div', { class: 'row' }, D.h('h2', { style: 'margin:0;flex:1' }, `${M.emoji} ${M.name}`), D.h('button', { class: 'btn plain', onclick: D.closeSheet }, '✕')),
    D.h('p', { class: 'muted small', style: 'margin:4px 0 12px' }, M.desc), body));
  const { data } = await D.sb.from('board_games').select('*').eq('circle_id', D.S.circleId).eq('kind', kind).in('status', ['invito', 'in_corso', 'finita']).order('updated_at', { ascending: false }).limit(20);
  const me = D.S.me.id, rows = (data || []);
  const row = (g) => {
    const mine = g.players.includes(me), must = g.status === 'invito' && mine && !g.accepted.includes(me), myTurn = g.status === 'in_corso' && g.turn === me;
    return D.h('button', { class: 'bg-row' + (myTurn || must ? ' me' : ''), onclick: () => { D.closeSheet(); openBoard(g.id); } },
      D.h('div', { class: 'bg-avs' }, g.players.slice(0, 4).map((id) => D.avatarEl(D.person(id), 'sm'))),
      D.h('div', { style: 'flex:1;min-width:0' }, D.h('b', {}, names(g.players)),
        D.h('div', { class: 'muted small' }, g.status === 'invito' ? `⏳ In attesa (${g.accepted.length}/${g.players.length})` : g.status === 'finita' ? (g.winner ? `🏆 ${D.person(g.winner).username}` : 'Finita') : myTurn ? '👉 Tocca a te!' : `Tocca a ${D.person(g.turn)?.username || '…'}`, ' · ', tempoLabel(g.turn_secs))),
      must ? D.h('span', { class: 'badge' }, '!') : myTurn ? D.h('span', { class: 'badge' }, '👉') : null);
  };
  const live = rows.filter((g) => g.status !== 'finita'), done = rows.filter((g) => g.status === 'finita').slice(0, 5);
  fill(body,
    D.h('button', { class: 'btn block', onclick: () => newBoard(kind) }, '🎲 Nuova partita con gli amici'),
    D.h('button', { class: 'btn block ghost', style: 'margin-top:8px', onclick: () => passaSetup(kind) }, '📱 Siamo insieme: un telefono solo'), // gratis per tutti i giochi (Kamy, 26 dic)
    D.h('div', { class: 'bg-qr' }, D.h('button', { class: 'btn ghost', onclick: () => { D.closeSheet(); if (D.hoQR(kind)) D.ospitaQR(kind); else D.negozioTavolo(); } }, D.hoQR(kind) ? '📶 Ospita col QR' : '📶 Ospita col QR 💎'), D.h('button', { class: 'btn ghost', onclick: () => { D.closeSheet(); D.entraQR(); } }, '📷 Entra da un amico')),
    M.bot ? D.h('button', { class: 'btn block ghost', style: 'margin-top:8px', onclick: () => botSetup(kind) }, botSaved(kind) ? '🤖 Riprendi la partita col computer' : '🤖 Gioca contro il computer') : null,
    live.length ? D.h('div', { class: 'bg-list' }, D.h('div', { class: 'muted small', style: 'font-weight:700;margin:14px 0 6px' }, 'In corso'), live.map(row)) : D.h('p', { class: 'muted small center', style: 'margin-top:14px' }, 'Nessuna partita in corso: creane una!'),
    done.length ? D.h('div', { class: 'bg-list' }, D.h('div', { class: 'muted small', style: 'font-weight:700;margin:14px 0 6px' }, 'Finite di recente'), done.map(row)) : null);
}
export async function newBoard(kind, { tutorial = false } = {}) {
  const M = await mod(kind);
  const me = D.S.me.id, others = [...D.S.members.keys()].filter((id) => id !== me); let picker = null;
  let chosen = [me], secs = null, opts = Object.fromEntries((M.options || []).map((o) => [o.key, o.def]));
  let libera = false, scade = 60, muro = true; // 📣 stanza libera: entra chi vuole della cerchia
  const body = D.h('div');
  const chip = (label, on, onclick) => D.h('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), onclick }, label);
  function draw() {
    picker?.aggiorna();
    fill(body,
      D.h('div', { class: 'bg-modo' },
        chip('👥 Scelgo io chi gioca', !libera, () => { libera = false; scade = 60; draw(); }),
        chip('📣 Libera in chat: entra chi vuole', libera, () => { libera = true; scade = 15; chosen = [me]; draw(); })),
      D.h('button', { type: 'button', class: 'bg-come', onclick: () => guida() }, '❓ Come funziona la stanza libera'),
      libera ? D.h('div', { class: 'field' }, D.h('p', { class: 'muted small', style: 'margin:4px 0' }, `La partita compare in chat${muro ? ' e nel Muro' : ''}: chi vuole tocca «🙋 Entro!». Si parte quando siete in ${M.max} o allo scadere del tempo (servono almeno ${M.min} giocatori).`),
        D.h('label', { class: 'bg-check' }, D.h('input', { type: 'checkbox', checked: muro, onchange: (e) => { muro = e.target.checked; draw(); } }), ' 📣 Mettila anche nel Muro, in cima per tutta la cerchia')) :
      D.h('div', { class: 'field' }, D.h('label', {}, `Chi gioca? (da ${M.min} a ${M.max}, l'ordine è quello di scelta)`),
        D.h('div', { class: 'row wrap', style: 'gap:6px;margin-bottom:6px' }, chosen.map((id) => chip(`${D.person(id).avatar} ${id === me ? 'Io' : D.person(id).username}`, true, () => { if (id !== me) { chosen.splice(chosen.indexOf(id), 1); draw(); } }))),
        (picker ||= cercaAmici({ h: D.h, persone: others.map((id) => D.person(id)).map((p, k) => ({ ...p, id: others[k] })),
          stato: (id) => { const i = chosen.indexOf(id); return { on: i > 0, testo: i > 0 ? ` (${i + 1}°)` : '' }; },
          tocca: (id) => { const i = chosen.indexOf(id); if (i > 0) chosen.splice(i, 1); else if (chosen.length < M.max) chosen.push(id); else D.toast(`Massimo ${M.max} giocatori`); draw(); },
          extra: () => [chip('📨 Invita chi non c\'è', false, () => D.inviteOutside(kind, `${M.emoji} ${M.name}`))] })).el,
        D.h('div', { class: 'muted small', style: 'margin-top:4px' }, 'Chi entra col tuo link arriva nella cerchia e compare qui tra i giocatori.')),
      D.h('div', { class: 'bg-sels' },
        selRow(libera ? '⏳ La stanza resta aperta' : '⏳ Tempo per accettare', scade, SCADE, (v) => { scade = v; draw(); }, scade ? (libera ? 'poi si parte con chi è entrato' : 'poi si parte con chi ha accettato') : 'si aspetta tutti'),
        selRow('⏱️ Tempo per turno', secs, TEMPI, (v) => { secs = v; draw(); }, secs ? 'chi non gioca in tempo può essere saltato' : 'ognuno gioca quando può'),
        (M.options || []).map((o) => selRow(o.label, opts[o.key], o.choices, (v) => { opts[o.key] = v; draw(); }))),
      libera ? D.h('button', { class: 'btn block bg-apri', onclick: create }, '📣 Apri la stanza') :
      D.h('button', { class: 'btn block', disabled: chosen.length < M.min, onclick: create }, chosen.length < M.min ? `Scegli almeno ${M.min - chosen.length} ${M.min - chosen.length === 1 ? 'giocatore' : 'giocatori'}` : '🎲 Invia gli inviti'));
  }
  let creo = false; // con la rete lenta un secondo tocco creava la partita due volte (27 dic)
  async function create() {
    if (creo) return; creo = true; try { await creaDavvero(); } finally { creo = false; }
  }
  async function creaDavvero() {
    D.toast('🎲 Preparo la partita…', 2000);
    // nella stanza libera i giocatori non si sanno ancora: lo stato iniziale lo prepara il primo telefono quando si parte
    const base = { _nome: `${M.emoji} ${M.name}`, _opts: opts }, state = libera ? { ...base, _rifare: true } : { ...M.initialState(chosen, opts), ...base };
    const { data: id, error } = await D.sb.rpc('bg_create', { p_circle: D.S.circleId, p_kind: kind, p_players: libera ? [me] : chosen, p_turn_secs: secs, p_state: state, p_aperta: libera, p_scade_min: scade, p_min: M.min, p_max: M.max, p_muro: libera && muro });
    if (error) return D.toast(D.errMsg(error));
    await D.sb.from('messages').insert({ circle_id: D.S.circleId, user_id: me, body: libera ? `${M.emoji} ${M.name}: stanza aperta, chi gioca? 🙋` : `${M.emoji} ${M.name}: nuova partita!`, board_id: id });
    D.closeSheet(); openBoard(id);
  }
  // 🧭 la guida alla stanza libera: parte da sola la prima volta, poi col pulsante «❓»
  async function guida() {
    const { tour } = await import('./tour.js?v=263');
    if (!libera) { libera = true; scade = 15; chosen = [me]; draw(); }
    tour([
      { testo: `🎲 Vuoi giocare a ${M.name} in compagnia ma non sai chi è libero? Apri una stanza libera: entra chi vuole!` },
      { dove: '.bg-modo .chip.on', testo: '📣 Scegli «Libera in chat»: la partita compare in chat e chiunque della cerchia può entrare con «🙋 Entro!».' },
      { dove: '.bg-check', testo: '📣 Lascia la spunta e la tua sfida va anche nel Muro, in cima per tutta la cerchia: così la vedono tutti.' },
      { dove: '.bg-sels .bg-selrow', testo: '⏳ Quanto resta aperta la stanza: allo scadere si parte con chi è entrato. Se siete già abbastanza, puoi partire prima.' },
      { dove: '.bg-sels .bg-selrow:nth-child(2)', testo: '⏱️ Il tempo per turno: con 1 o 2 minuti nessuno vi tiene fermi. E se qualcuno blocca, dal menu ⋯ potete votare per buttarlo fuori 🗳️' },
      { dove: '.bg-apri', testo: '✅ Tocca qui e la stanza è aperta. Buon divertimento!' },
    ], { fine: () => { try { localStorage.setItem('guida-stanza', '1'); } catch {} } });
  }
  draw();
  D.openSheet(D.h('div', {}, D.h('div', { class: 'row' }, D.h('h2', { style: 'margin:0;flex:1' }, `${M.emoji} Nuova partita`), D.h('button', { class: 'btn plain', onclick: D.closeSheet }, '✕')), body));
  if (tutorial || !localStorage.getItem('guida-stanza')) setTimeout(guida, 450);
}

// menu a tendina piccolo: etichetta a sinistra, scelta a destra
const selRow = (label, value, choices, onchange, note) => D.h('div', { class: 'bg-selrow' }, D.h('div', { class: 'bg-sel-l' }, D.h('b', {}, label), note ? D.h('small', {}, note) : null),
  D.h('select', { class: 'bg-select', onchange: (e) => onchange(choices[+e.target.value][0]) }, choices.map(([v, l], i) => D.h('option', { value: i, selected: v === value }, l))));

/* ---------------- contro il computer ---------------- */
// Le partite col computer girano tutte sul telefono: stesso modulo del gioco, ma lo stato sta in memoria (e in localStorage).
export const BOTS = [{ id: 'bot:1', username: 'Bepi', avatar: '🤖', color: '#5d6d7e' }, { id: 'bot:2', username: 'Nives', avatar: '👾', color: '#8e7cc3' },
  { id: 'bot:3', username: 'Toni', avatar: '🦾', color: '#c9a26b' }, { id: 'bot:4', username: 'Mariuccia', avatar: '🧠', color: '#e86fa0' }, { id: 'bot:5', username: 'Ugo', avatar: '🎩', color: '#7bc67e' }];
const isBot = (id) => typeof id === 'string' && id.startsWith('bot:');
const botPerson = (id) => { const b = BOTS.find((x) => x.id === id); return b ? { ...b, username: b.username + ' 🤖' } : null; };
const LS = (kind, modo) => (modo === 'passa' ? 'passa-game-' : 'bot-game-') + kind;
const botSaved = (kind) => { try { const x = JSON.parse(localStorage.getItem(LS(kind))); return x?.g?.status === 'in_corso' ? x : null; } catch { return null; } };
export async function botSetup(kind) {
  const M = await mod(kind), saved = botSaved(kind);
  let n = Math.max(1, M.min - 1), opts = Object.fromEntries((M.options || []).map((o) => [o.key, o.def])), level = localStorage.getItem('bot-level') || 'normale';
  const body = D.h('div');
  const chip = (l, on, f) => D.h('button', { class: 'chip' + (on ? ' on' : ''), onclick: f }, l);
  const draw = () => fill(body,
    saved ? D.h('button', { class: 'btn block', onclick: () => { D.closeSheet(); openBoard(null, saved); } }, '▶️ Riprendi la partita di prima') : null,
    M.max > 2 ? D.h('div', { class: 'field' }, D.h('label', {}, '🤖 Quanti avversari'), D.h('div', { class: 'row wrap', style: 'gap:6px' }, Array.from({ length: M.max - 1 }, (_, i) => i + 1).filter((k) => k + 1 >= M.min).map((k) => chip(`${k}`, n === k, () => { n = k; draw(); })))) : null,
    D.h('div', { class: 'field' }, D.h('label', {}, '🧠 Bravura del computer'), D.h('div', { class: 'row wrap', style: 'gap:6px' }, [['facile', '😊 Facile'], ['normale', '🙂 Normale'], ['difficile', '😈 Difficile']].map(([v, l]) => chip(l, level === v, () => { level = v; draw(); })))),
    (M.options || []).length ? D.h('div', { class: 'bg-sels' }, M.options.map((o) => selRow(o.label, opts[o.key], o.choices, (v) => { opts[o.key] = v; draw(); }))) : null,
    D.h('button', { class: saved ? 'btn block ghost' : 'btn block', onclick: () => {
      localStorage.setItem('bot-level', level);
      const players = [D.S.me.id, ...BOTS.slice(0, n).map((b) => b.id)];
      const local = { kind, level, sec: {}, g: { id: 'bot-' + Date.now(), kind, players, accepted: players, created_by: D.S.me.id, status: 'in_corso', turn: players[0], version: 1, turn_secs: null, winner: null, state: M.initialState(players, opts) } };
      M.localStart?.(local);
      D.closeSheet(); openBoard(null, local);
    } }, saved ? '🆕 Nuova partita' : '🎲 Si gioca!'));
  draw();
  D.openSheet(D.h('div', {}, D.h('div', { class: 'row' }, D.h('h2', { style: 'margin:0;flex:1' }, `🤖 ${M.name} col computer`), D.h('button', { class: 'btn plain', onclick: D.closeSheet }, '✕')), body));
}

/* ---------------- la partita ---------------- */
let view = null;
// 📱 il telefono si è riacceso: ricarico la partita aperta (gli aggiornamenti persi mentre dormiva non arrivano da soli)
export function refreshTavolo() { view?.reload?.(); }
export function closeBoard() { if (!view) return; view.stop(); view.root.remove(); document.body.style.overflow = ''; view = null; }
export async function openBoard(id, local = null) {
  closeBoard();
  if (local) id = local.g.id;
  const person = (pid) => local?.nomi?.[pid] || botPerson(pid) || D.person(pid);
  // chi gioca il computer: i bot, e chi in «amici vicini» ha perso la connessione ed è stato sostituito
  const botQui = (pid) => isBot(pid) || (local?.botAl || []).includes(pid);
  const ospite = !!(local?.rete && !local.rete.host);
  const root = D.h('div', { class: 'bg-root', 'data-apri': 'tavolo:' + id });
  document.body.append(root); document.body.style.overflow = 'hidden';
  let g = null, M = null, secret = null, ticker = null, alive = true, uiState = {}, voti = [], rifacendo = false;
  let me = local?.io || D.S.me.id, copertina = false;
  const ch = local ? null : D.sb.channel('bg-' + id + Math.random())
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'board_games', filter: `id=eq.${id}` }, (p) => { if (g && p.new?.version != null && p.new.version <= g.version && p.new.status === g.status) return; load(); }) // la mia mossa l'ho già caricata
    .on('postgres_changes', { event: '*', schema: 'public', table: 'board_secrets', filter: `game_id=eq.${id}` }, () => load())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'board_voti', filter: `game_id=eq.${id}` }, () => load());
  ch?.subscribe();
  // rete di sicurezza: se la connessione in tempo reale cade (iPhone, cambio wifi…) ogni 20 secondi ricontrollo chi tocca
  const guardia = local ? null : setInterval(async () => { if (!alive || document.visibilityState !== 'visible' || g?.status !== 'in_corso' || g.turn === me) return; const { data: v } = await D.sb.from('board_games').select('version,status').eq('id', id).maybeSingle(); if (alive && v && (v.version !== g.version || v.status !== g.status)) load(); }, 20000);
  let botBusy = false;
  view = { id, root, stop: () => { alive = false; clearInterval(ticker); clearInterval(guardia); if (ch) D.sb.removeChannel(ch); local?.rete?.chiusa?.(); }, reload: () => load(),
    // «amici vicini»: chi ospita riceve mosse e richieste dagli altri telefoni e le esegue qui
    esterna: {
      mossa: async (actor, p) => { if (!g || p.version !== g.version || g.status !== 'in_corso') return false; return await move(p.state, p.nextTurn, p.extra || {}); },
      rpc: (actor, name, args) => rpcFor(actor)(name, args),
    } };
  const head = D.h('div', { class: 'bg-head' }), main = D.h('div', { class: 'bg-main' });
  fill(root, head, main);
  const save = () => { if (local.rete) return; try { const { rete, ...dati } = local; localStorage.setItem(LS(local.kind, local.modo), JSON.stringify(dati)); } catch {} };
  let prevTurn;
  const turnBuzz = () => { if (g && prevTurn !== undefined && g.turn === me && prevTurn !== me && g.status === 'in_corso') navigator.vibrate?.([40, 60, 40]); prevTurn = g?.turn; };
  // mai due caricamenti insieme: se ne arrivano altri mentre carico, ne faccio uno solo alla fine
  let caricando = null, ancora = false;
  function load() { if (local) return carica(); if (caricando) { ancora = true; return caricando; } caricando = (async () => { do { ancora = false; await carica(); } while (ancora && alive); })().finally(() => { caricando = null; }); return caricando; }
  async function carica() {
    if (local) {
      g = local.g; M = M || (await mod(g.kind)); if (!alive) return;
      // passa il telefono: «io» è chi deve giocare adesso; tra un giocatore e l'altro copro lo schermo
      if (local.modo === 'passa' && g.status === 'in_corso') { const chi = M.attore?.(g) || g.turn; if (!botQui(chi) && chi !== me) { me = chi; uiState = {}; ctx.ui = uiState; copertina = local.g.players.filter((x) => !botQui(x)).length > 1; } }
      secret = local.sec[me] || null;
      render(); if (ospite) return; save();
      local.rete?.cambio?.();
      if (g.status === 'in_corso' && botQui(g.turn) && M.bot && !botBusy) {
        botBusy = true;
        setTimeout(async () => { if (!alive) return; try { await M.bot(makeCtx(g.turn), local.level); } catch (e) { console.error('bot', e); } botBusy = false; if (alive && botQui(g.turn) && g.status === 'in_corso') load(); }, window.__botDelay ?? 700 + Math.random() * 500);
      }
      return;
    }
    const [{ data }, { data: sec }, { data: vt }] = await Promise.all([D.sb.from('board_games').select('*').eq('id', id).maybeSingle(), D.sb.from('board_secrets').select('data').eq('game_id', id).eq('user_id', me).maybeSingle(),
      D.sb.from('board_voti').select('*').eq('game_id', id)]);
    if (!alive) return;
    if (!data) { fill(main, D.h('p', { class: 'center muted' }, 'Partita non trovata')); return; }
    g = data; secret = sec?.data || null; M = M || (await mod(g.kind));
    voti = (vt || []).filter((v) => Date.now() - new Date(v.creato) < 120e3);
    // 🔄 si parte con una squadra diversa da quella di partenza: il primo telefono rifà il tavolo per chi gioca davvero
    if (g.status === 'in_corso' && g.state?._rifare && g.players.includes(me) && !rifacendo) {
      rifacendo = true;
      const { _nome, _opts } = g.state, nuovo = { ...M.initialState(g.players, _opts || {}), _nome, _opts };
      const { error } = await D.sb.rpc('bg_rifai', { p_game: id, p_version: g.version, p_state: nuovo });
      rifacendo = false; if (error) D.toast(D.errMsg(error)); return carica();
    }
    render();
  }
  async function move(state, nextTurn, extra = {}) {
    if (ospite) { const ok = await local.rete.mossa({ state: JSON.parse(JSON.stringify(state)), nextTurn, extra, version: g.version }); if (!ok) D.toast('La mossa non è arrivata: riprova'); return ok; }
    if (local) {
      Object.assign(g, { state: JSON.parse(JSON.stringify(state)), turn: extra.status === 'finita' ? null : nextTurn, status: extra.status || 'in_corso', winner: extra.winner || null, result: extra.result || null }); g.version++;
      if (extra.status === 'finita') try { localStorage.removeItem(LS(local.kind, local.modo)); } catch {}
      await load(); return true;
    }
    const { error } = await D.sb.rpc('bg_move', { p_game: id, p_version: g.version, p_state: state, p_turn: nextTurn, p_status: extra.status || 'in_corso', p_winner: extra.winner || null, p_result: extra.result || null });
    if (error) { D.toast(D.errMsg(error)); await load(); return false; }
    if (extra.status === 'finita' && !local) D.sb.from('messages').insert({ circle_id: g.circle_id, user_id: me, body: `${M.emoji} ${M.name}: ${extra.winner ? `ha vinto ${D.person(extra.winner).username}! 🏆` : 'partita finita'}`, board_id: id }).then(() => {});
    await load(); return true;
  }
  // rpc: online va al server; col computer la esegue il modulo del gioco (M.local) sullo stato in memoria
  const rpcFor = (actor) => async (name, args) => {
    if (!local) return D.sb.rpc(name, args);
    if (ospite) return local.rete.rpc(name, args);
    try { const data = await M.local[name](local, actor, args, (x) => person(x).username); await load(); return { data, error: null }; } catch (e) { return { data: null, error: { message: e.message } }; }
  };
  const makeCtx = (actor) => ({ ...ctx, me: actor, get g() { return g; }, get secret() { return local ? local.sec[actor] || null : secret; }, ui: actor === me ? uiState : {}, rpc: rpcFor(actor), myTurn: () => g.status === 'in_corso' && g.turn === actor, bot: true });
  const ctx = {
    get g() { return g; }, get me() { return me; }, get secret() { return secret; }, ui: uiState, person, avatarEl: D.avatarEl, h: D.h, toast: D.toast, sb: D.sb, errMsg: D.errMsg, openSheet: D.openSheet, closeSheet: D.closeSheet, askConfirm: D.askConfirm,
    move, reload: load, rerender: () => render(), rpc: (n, a) => rpcFor(me)(n, a), local: !!local,
    myTurn: () => g.status === 'in_corso' && g.turn === me,
    nextAfter: (pid, out = []) => { const P = g.players.filter((x) => !out.includes(x) && !(g.state.abbandoni || []).includes(x)); if (!P.length) return null; const i = g.players.indexOf(pid); for (let k = 1; k <= g.players.length; k++) { const c = g.players[(i + k) % g.players.length]; if (P.includes(c)) return c; } return P[0]; },
  };
  function render() {
    turnBuzz();
    if (!g || !M) return;
    const st = g.status, must = st === 'invito' && g.players.includes(me) && !g.accepted.includes(me);
    const aperta = st === 'invito' && g.aperta, dentro = g.players.includes(me), mio = g.created_by === me;
    const vivi = g.players.filter((p) => !(g.state.abbandoni || []).includes(p));
    const expired = st === 'in_corso' && g.turn_deadline && new Date(g.turn_deadline) < Date.now() && g.turn !== me && g.players.includes(me);
    fill(head,
      D.h('button', { class: 'topo-x', 'aria-label': 'Chiudi', onclick: closeBoard }, '✕'),
      D.h('div', { class: 'bg-title' }, D.h('b', {}, `${M.emoji} ${M.name}`), D.h('span', {}, local ? (local.modo === 'passa' ? '📱 passa il telefono' : local.rete ? '📶 amici vicini · senza punti' : '🤖 contro il computer') : tempoLabel(g.turn_secs))),
      D.h('button', { class: 'bg-menu', onclick: menu }, '⋯'));
    const players = D.h('div', { class: 'bg-players' }, g.players.map((pid, i) => {
      const P = person(pid), on = st === 'in_corso' && g.turn === pid, vuoto = !!g.state._rifare, out = (g.state.abbandoni || []).includes(pid) || (!vuoto && M.isOut?.(g.state, pid));
      return D.h('div', { class: 'bg-pl' + (on ? ' on' : '') + (out ? ' out' : ''), style: M.color && !vuoto ? `--pc:${M.color(g.state, pid, i)}` : '' },
        D.avatarEl(P, 'sm'), D.h('span', {}, P.username), (!vuoto && M.badge?.(g.state, pid, i)) || null,
        on && g.turn_deadline ? D.h('small', { class: 'bg-left' }, `⏱️ ${left(g.turn_deadline)}`) : null,
        st === 'invito' ? D.h('small', {}, g.accepted.includes(pid) ? '✅' : '⏳') : null);
    }));
    const area = D.h('div', { class: 'bg-area' });
    fill(main,
      players,
      must ? D.h('div', { class: 'card bg-invite' }, D.h('b', {}, `${person(g.created_by).username} ti invita a giocare!`),
        D.h('div', { class: 'row', style: 'gap:8px;margin-top:8px' },
          D.h('button', { class: 'btn', onclick: async () => { const { error } = await D.sb.rpc('bg_respond', { p_game: id, p_accept: true }); if (error) D.toast(D.errMsg(error)); load(); } }, '✅ Gioco!'),
          D.h('button', { class: 'btn plain', onclick: async () => { await D.sb.rpc('bg_respond', { p_game: id, p_accept: false }); load(); } }, 'No, grazie'))) : null,
      aperta && !dentro ? D.h('div', { class: 'card bg-invite' }, D.h('b', {}, `📣 Stanza aperta di ${person(g.created_by).username}`),
        D.h('div', { class: 'muted small' }, `${g.players.length}/${g.max_players || M.max} giocatori${g.invito_scade ? ` · si parte tra ${left(g.invito_scade)}` : ''}`),
        D.h('button', { class: 'btn', style: 'margin-top:8px', onclick: async () => { const { error } = await D.sb.rpc('bg_entra', { p_game: id }); if (error) D.toast(D.errMsg(error)); load(); } }, '🙋 Entro!')) : null,
      st === 'invito' && !must && dentro ? D.h('div', { class: 'bg-wait' }, aperta ? `📣 Stanza aperta: ${g.players.length}/${g.max_players || M.max} giocatori` : `⏳ Aspettiamo che accettino (${g.accepted.length}/${g.players.length})`,
        g.invito_scade ? D.h('div', { class: 'small' }, `⏳ si parte tra ${left(g.invito_scade)} con chi c'è (minimo ${g.min_players})`) : null,
        mio && g.accepted.length >= g.min_players ? D.h('button', { class: 'btn small', style: 'margin-top:6px', onclick: async () => { const { error } = await D.sb.rpc('bg_avvia', { p_game: id }); if (error) D.toast(D.errMsg(error)); load(); } }, `▶️ Si parte adesso in ${g.accepted.length}`) : null,
        aperta && !mio ? D.h('button', { class: 'btn small plain', style: 'margin-top:6px', onclick: async () => { const { error } = await D.sb.rpc('bg_esci_stanza', { p_game: id }); if (error) D.toast(D.errMsg(error)); else D.toast('Sei uscito dalla stanza 👋'); load(); } }, '🚪 Esco dalla stanza') : null) : null,
      st === 'in_corso' && g.state._rifare ? D.h('div', { class: 'bg-wait' }, '🎲 Preparo il tavolo…') : null,
      votoBox(vivi),
      st === 'annullata' || st === 'rifiutata' ? D.h('div', { class: 'bg-wait' }, st === 'annullata' ? 'Partita annullata' : 'Qualcuno ha rifiutato l\'invito') : null,
      expired ? D.h('button', { class: 'btn block ghost', style: 'margin:6px 0', onclick: async () => {
        const res = M.skip ? M.skip(g.state, ctx) : { state: g.state, turn: ctx.nextAfter(g.turn) };
        const st2 = { ...res.state, log: [...(res.state.log || []), `⏰ ${person(g.turn).username} non ha giocato in tempo: turno saltato.`] };
        await move(st2, res.turn);
      } }, `⏰ ${person(g.turn).username} è in ritardo: salta il suo turno`) : null,
      st === 'finita' ? D.h('div', { class: 'bg-end' }, g.winner ? (g.winner === me ? '🏆 Hai vinto tu!' : `🏆 Ha vinto ${person(g.winner).username}!`) : '🏁 Partita finita',
        local && !local.rete ? D.h('button', { class: 'btn small', style: 'margin-left:8px', onclick: () => { closeBoard(); (local.modo === 'passa' ? passaSetup : botSetup)(local.kind); } }, '🔁 Rivincita') : null,
        local?.rete?.host && local.rete.rivincita ? D.h('button', { class: 'btn small', style: 'margin-left:8px', onclick: () => local.rete.rivincita() }, '🔁 Rivincita') : null) : null,
      local?.rete?.avviso ? D.h('div', { class: 'bg-wait' }, local.rete.avviso) : null,
      area);
    if (g.state._rifare) return; // stanza libera: il tavolo si prepara quando si parte
    try { M.view(area, ctx); } catch (e) { console.error(e); fill(area, D.h('p', { class: 'muted' }, 'Errore nel disegnare la partita: ' + e.message)); }
    if (copertina) {
      const P = person(me);
      root.append(D.h('div', { class: 'bg-passa', onclick: (e) => { copertina = false; e.currentTarget.remove(); } },
        D.h('div', { class: 'bg-passa-in' }, D.h('div', { class: 'bg-passa-tel' }, '📱'), D.avatarEl(P, 'big'),
          D.h('h2', {}, `Tocca a ${P.username}`), D.h('p', {}, 'Passa il telefono: gli altri non guardano! 🙈'),
          D.h('button', { class: 'btn block' }, `Sono ${P.username}, vai!`))));
    }
  }
  // 🚪 uscire (chi = me) o far uscire chi ha perso il voto (chi = un altro)
  async function esci(chi = me) {
    const fuori0 = chi !== me;
    let n = JSON.parse(JSON.stringify(g.state));
    n.abbandoni = [...(n.abbandoni || []), chi];
    n.log = [...(n.log || []), fuori0 ? `🗳️ ${person(chi).username} è stato buttato fuori col voto.` : `🚪 ${person(me).username} è uscito dalla partita.`];
    let consigliato; // es. Affari: le sue vie tornano alla banca, e se c'era un'asta decide lei a chi tocca
    if (M.abbandona) { const r = M.abbandona(n, chi, g); if (r?.state) { n = r.state; consigliato = r.turn; } else if (r) n = r; }
    const vivi = g.players.filter((p) => !n.abbandoni.includes(p) && !M.isOut?.(n, p));
    let turn = g.turn, finita = vivi.length <= 1;
    if (!finita && consigliato && !n.abbandoni.includes(consigliato)) turn = consigliato;
    else if (!finita && g.turn === chi) {
      const fuori = g.players.filter((p) => M.isOut?.(n, p));
      let res = null; try { res = M.skip ? M.skip(n, { ...ctx, get g() { return { ...g, state: n }; } }) : null; } catch { res = null; }
      if (res?.state) n = res.state;
      turn = res?.turn && !n.abbandoni.includes(res.turn) ? res.turn : ctx.nextAfter(chi, fuori);
    }
    const args = { p_game: id, p_version: g.version, p_state: n, p_turn: finita ? null : turn, p_finita: finita, p_winner: finita ? vivi[0] || null : null };
    const { error } = await D.sb.rpc(fuori0 ? 'bg_caccia' : 'bg_leave', fuori0 ? { ...args, p_target: chi } : args);
    if (error) { D.toast(D.errMsg(error)); return load(); }
    D.sb.from('messages').insert({ circle_id: g.circle_id, user_id: me, body: `${M.emoji} ${M.name}: ${person(chi).username} ${fuori0 ? 'è stato buttato fuori col voto 🗳️' : 'è uscito dalla partita'}${finita && vivi[0] ? `, vince ${person(vivi[0]).username}! 🏆` : '.'}`, board_id: id }).then(() => {});
    if (fuori0) { D.toast(`🗳️ ${person(chi).username} è fuori: si continua!`); return load(); }
    D.toast('Sei uscito dalla partita 👋'); closeBoard();
  }
  // «amici vicini» nei giochi senza computer: chi si è scollegato esce e gli altri continuano
  function viaLocale(chi) {
    let n = JSON.parse(JSON.stringify(g.state)); if ((n.abbandoni || []).includes(chi)) return; n.abbandoni = [...(n.abbandoni || []), chi]; n.log = [...(n.log || []), `🚪 ${person(chi).username} non c'è più: si continua.`];
    const r = M.abbandona?.(n, chi, g); if (r?.state) n = r.state; const vivi = g.players.filter((p) => !n.abbandoni.includes(p));
    return vivi.length < 2 ? move(n, null, { status: 'finita', winner: vivi[0] || null }) : move(n, r?.turn || (g.turn === chi ? ctx.nextAfter(chi) : g.turn));
  }
  // 🗳️ votazione per buttare fuori chi blocca: dura 2 minuti, serve più della metà degli altri
  async function vota(target, si = true) {
    const { data, error } = await D.sb.rpc('bg_vota_fuori', { p_game: id, p_target: target, p_si: si });
    if (error) { D.toast(D.errMsg(error)); return load(); }
    if (data?.fuori) return esci(target);
    if (si && voti.every((v) => v.target !== target)) D.sb.from('messages').insert({ circle_id: g.circle_id, user_id: me, body: `${M.emoji} ${M.name}: 🗳️ votazione per buttare fuori ${person(target).username} (2 minuti)`, board_id: id }).then(() => {});
    load();
  }
  function votoBox(vivi) {
    if (local || g.status !== 'in_corso') return null;
    const bersagli = [...new Set(voti.map((v) => v.target))].filter((t) => vivi.includes(t));
    return bersagli.map((t) => {
      const vt = voti.filter((v) => v.target === t), si = vt.filter((v) => v.si && vivi.includes(v.voter)).length, serve = Math.floor((vivi.length - 1) / 2) + 1;
      const mioVoto = vt.find((v) => v.voter === me), fine = new Date(Math.min(...vt.map((v) => +new Date(v.creato)))) .getTime() + 120e3;
      const resta = Math.max(0, Math.ceil((fine - Date.now()) / 1000));
      return D.h('div', { class: 'bg-voto' + (t === me ? ' io' : '') },
        D.h('b', {}, t === me ? '🗳️ Stanno votando per buttarti fuori: gioca la tua mossa!' : `🗳️ Buttare fuori ${person(t).username}?`),
        D.h('div', { class: 'small bg-voto-t', 'data-fine': fine, 'data-testo': `👍 ${si} su ${serve} che servono` }, `👍 ${si} su ${serve} che servono · ⏱️ ${Math.floor(resta / 60)}:${String(resta % 60).padStart(2, '0')}`),
        t !== me && vivi.includes(me) ? D.h('div', { class: 'row', style: 'gap:6px;margin-top:6px' },
          D.h('button', { class: 'btn small' + (mioVoto?.si ? '' : ' ghost'), onclick: () => vota(t, true) }, '👍 Sì, fuori'),
          D.h('button', { class: 'btn small' + (mioVoto && !mioVoto.si ? '' : ' ghost'), onclick: () => vota(t, false) }, '👎 No, aspettiamo')) : null);
    });
  }
  function menu() {
    const mine = g.created_by === me;
    D.openSheet(D.h('div', {}, D.h('h2', {}, `${M.emoji} ${M.name}`),
      M.rules ? D.h('div', { class: 'bg-rules' }, M.rules.map((r) => D.h('p', {}, r))) : null,
      g.state.log?.length ? D.h('details', { class: 'bg-log' }, D.h('summary', {}, `📜 Cronaca (${g.state.log.length})`), D.h('div', {}, g.state.log.slice().reverse().slice(0, 80).map((l) => D.h('p', {}, l)))) : null,
      local && !local.rete ? D.h('button', { class: 'btn block ghost', onclick: () => { D.closeSheet(); closeBoard(); try { localStorage.removeItem(LS(local.kind, local.modo)); } catch {} (local.modo === 'passa' ? passaSetup : botSetup)(local.kind); } }, local.modo === 'passa' ? '🆕 Nuova partita' : '🆕 Ricomincia col computer') : null,
      local?.rete?.host ? D.h('div', {}, (local.rete.persi?.() || []).filter((p) => !(g.state.abbandoni || []).includes(p)).map((pid) => M.bot ? D.h('button', { class: 'btn block ghost', onclick: () => { local.botAl = [...(local.botAl || []), pid]; D.closeSheet(); load(); } }, `🤖 Fai giocare il computer al posto di ${person(pid).username}`)
        : D.h('button', { class: 'btn block ghost', onclick: () => { D.closeSheet(); viaLocale(pid); } }, `🚪 Continuate senza ${person(pid).username}`))) : null,
      // 🗳️ votare per buttare fuori chi blocca la partita
      !local && g.status === 'in_corso' && g.players.includes(me) && !(g.state.abbandoni || []).includes(me) ? D.h('details', { class: 'bg-log' }, D.h('summary', {}, '🗳️ Vota per buttare fuori qualcuno'),
        D.h('p', { class: 'muted small' }, 'Se qualcuno blocca la partita: il voto dura 2 minuti e serve più della metà degli altri. In due, si può solo se è fermo al suo turno da almeno 3 minuti.'),
        g.players.filter((p) => p !== me && !(g.state.abbandoni || []).includes(p) && !M.isOut?.(g.state, p)).map((p) => D.h('button', { class: 'btn block ghost', style: 'margin-top:6px', onclick: () => { D.closeSheet(); vota(p, true); } }, `🗳️ Fuori ${person(p).username}`))) : null,
      // 🚪 chiunque può uscire: la partita continua senza di lui (o finisce, se resta uno solo)
      !local && g.status === 'in_corso' && g.players.includes(me) && !(g.state.abbandoni || []).includes(me) ? D.h('button', { class: 'btn block ghost', onclick: async () => {
        const altri = g.players.filter((p) => p !== me && !(g.state.abbandoni || []).includes(p) && !M.isOut?.(g.state, p));
        if (!(await D.askConfirm('🚪 Esci dalla partita?', altri.length >= 2 ? 'Gli altri continuano senza di te.' + (M.abbandonaTesto ? ' ' + M.abbandonaTesto : '') : `Restate in due: la partita finisce e vince ${person(altri[0]).username}.`, 'Sì, esco'))) return;
        D.closeSheet(); await esci();
      } }, '🚪 Esci dalla partita') : null,
      // 🗑️ partita ferma da almeno 2 giorni: la può chiudere chiunque ci gioca
      !local && ['invito', 'in_corso'].includes(g.status) && g.players.includes(me) && Date.now() - new Date(g.updated_at) > 48 * 3600e3 ? D.h('button', { class: 'btn block plain', style: 'color:#c0392b', onclick: async () => {
        if (!(await D.askConfirm('Chiudere la partita ferma?', 'Nessuno muove da più di 2 giorni: si chiude per tutti, senza vincitore.', 'Chiudi partita'))) return;
        const { error } = await D.sb.rpc('partita_chiudi_ferma', { p_tipo: 'tavolo', p_game: id }); if (error) D.toast(D.errMsg(error)); D.closeSheet(); load();
      } }, '🗑️ Chiudi la partita ferma') : null,
      !local && mine && ['invito', 'in_corso'].includes(g.status) ? D.h('button', { class: 'btn block plain', style: 'color:#c0392b', onclick: async () => {
        if (!(await D.askConfirm('Annullare la partita?', 'Finisce per tutti.', 'Annulla partita'))) return;
        const { error } = await D.sb.rpc('bg_cancel', { p_game: id }); if (error) D.toast(D.errMsg(error)); D.closeSheet(); load();
      } }, '🗑️ Annulla la partita') : null,
      D.h('button', { class: 'btn block', style: 'margin-top:8px', onclick: D.closeSheet }, 'Chiudi')));
  }
  ticker = setInterval(() => {
    if (g?.status === 'invito' && g.invito_scade) render();
    root.querySelectorAll('.bg-voto-t').forEach((e) => { const r = Math.max(0, Math.ceil((+e.dataset.fine - Date.now()) / 1000)); e.textContent = `${e.dataset.testo} · ⏱️ ${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`; if (!r) { voti = voti.filter((v) => Date.now() - new Date(v.creato) < 120e3); render(); } });
    if (g?.turn_deadline) { const el = head.parentElement?.querySelector('.bg-pl.on .bg-left'); if (el) el.textContent = `⏱️ ${left(g.turn_deadline)}`; } }, 1000);
  fill(main, D.h('p', { class: 'center muted', style: 'margin-top:40px' }, 'Carico la partita…'));
  load();
  return view;
}

/* ---------------- passa il telefono ---------------- */
// Più persone sullo stesso telefono, a turno (anche senza internet). Niente punti né gemme: si gioca e basta.
const COLORI_P = ['#e74c3c', '#2f80ed', '#27ae60', '#f2994a', '#9b51e0', '#e86fa0', '#16a3a3', '#8a6d3b'];
const AVATAR_P = ['😀', '😎', '🤠', '🥳', '🤓', '😺', '🐸', '👽'];
export async function passaSetup(kind) {
  const M = await mod(kind), saved = (() => { try { const x = JSON.parse(localStorage.getItem(LS(kind, 'passa'))); return x?.g?.status === 'in_corso' ? x : null; } catch { return null; } })();
  let umani = Math.max(2, M.min), bot = 0, opts = Object.fromEntries((M.options || []).map((o) => [o.key, o.def])), level = localStorage.getItem('bot-level') || 'normale';
  const nomi = (() => { try { return JSON.parse(localStorage.getItem('passa-nomi')) || []; } catch { return []; } })();
  if (!nomi[0]) nomi[0] = D.S.me?.username || 'Giocatore 1';
  const body = D.h('div');
  const chip = (l, on, f) => D.h('button', { class: 'chip' + (on ? ' on' : ''), onclick: f }, l);
  const draw = () => fill(body,
    saved ? D.h('button', { class: 'btn block', onclick: () => { D.closeSheet(); openBoard(null, saved); } }, '▶️ Riprendi la partita di prima') : null,
    D.h('div', { class: 'field' }, D.h('label', {}, '👥 Quante persone giocano su questo telefono'), D.h('div', { class: 'row wrap', style: 'gap:6px' },
      Array.from({ length: M.max - 1 }, (_, i) => i + 2).filter((k) => M.bot || k >= M.min).map((k) => chip(`${k}`, umani === k, () => { umani = k; bot = Math.min(bot, M.max - k); draw(); })))),
    D.h('div', { class: 'bg-nomi' }, Array.from({ length: umani }, (_, i) => D.h('label', { class: 'bg-nome', style: `--pc:${COLORI_P[i]}` }, D.h('span', {}, AVATAR_P[i]),
      D.h('input', { value: nomi[i] || '', placeholder: `Giocatore ${i + 1}`, maxlength: 14, oninput: (e) => { nomi[i] = e.target.value; } })))),
    M.bot && M.max - umani > 0 ? D.h('div', { class: 'field' }, D.h('label', {}, '🤖 Aggiungi il computer'), D.h('div', { class: 'row wrap', style: 'gap:6px' },
      Array.from({ length: M.max - umani + 1 }, (_, i) => i).map((k) => chip(k ? `+${k}` : 'No', bot === k, () => { bot = k; draw(); })))) : null,
    bot ? D.h('div', { class: 'field' }, D.h('label', {}, '🧠 Bravura del computer'), D.h('div', { class: 'row wrap', style: 'gap:6px' }, [['facile', '😊 Facile'], ['normale', '🙂 Normale'], ['difficile', '😈 Difficile']].map(([v, l]) => chip(l, level === v, () => { level = v; draw(); })))) : null,
    (M.options || []).length ? D.h('div', { class: 'bg-sels' }, M.options.map((o) => selRow(o.label, opts[o.key], o.choices, (v) => { opts[o.key] = v; draw(); }))) : null,
    D.h('button', { class: saved ? 'btn block ghost' : 'btn block', onclick: () => {
      try { localStorage.setItem('passa-nomi', JSON.stringify(nomi.slice(0, 8))); localStorage.setItem('bot-level', level); } catch {}
      const umaniId = Array.from({ length: umani }, (_, i) => 'p:' + (i + 1));
      const players = [...umaniId, ...BOTS.slice(0, bot).map((b) => b.id)];
      const nm = Object.fromEntries(umaniId.map((pid, i) => [pid, { id: pid, username: (nomi[i] || '').trim() || `Giocatore ${i + 1}`, avatar: AVATAR_P[i], color: COLORI_P[i] }]));
      const local = { kind, modo: 'passa', level, sec: {}, nomi: nm, io: 'p:1', g: { id: 'passa-' + Date.now(), kind, players, accepted: players, created_by: 'p:1', status: 'in_corso', turn: players[0], version: 1, turn_secs: null, winner: null, state: M.initialState(players, opts) } };
      M.localStart?.(local);
      D.closeSheet(); openBoard(null, local);
    } }, saved ? '🆕 Nuova partita' : '🎲 Si gioca!'));
  draw();
  D.openSheet(D.h('div', {}, D.h('div', { class: 'row' }, D.h('h2', { style: 'margin:0;flex:1' }, `📱 ${M.name}: passa il telefono`), D.h('button', { class: 'btn plain', onclick: D.closeSheet }, '✕')),
    D.h('p', { class: 'muted small' }, 'Giocate tutti su questo telefono, a turno. Partita per divertimento: niente punti né gemme.'), body));
}
export const GIOCHI_TAVOLO = Object.keys(MODS);

/* ---------------- scheda in chat ---------------- */
export async function entraStanza(id) { const { error } = await D.sb.rpc('bg_entra', { p_game: id }); if (error) { D.toast(D.errMsg(error)); return false; } openBoard(id); return true; }
const partita = lotto((ids) => D.sb.from('board_games').select('id,kind,status,players,accepted,aperta,max_players,invito_scade,turn,turn_secs,winner').in('id', ids).then(perId));
export function boardChatCard(id) {
  const box = D.h('div', { class: 'chess-card' }, D.h('p', { class: 'muted small' }, '🎲 Carico la partita…'));
  (async () => {
    const g = await partita(id);
    if (!g) return fill(box, D.h('p', { class: 'muted small' }, '🎲 Partita non più disponibile'));
    const M = await mod(g.kind), me = D.S.me.id, must = g.status === 'invito' && g.players.includes(me) && !g.accepted.includes(me);
    const aperta = g.status === 'invito' && g.aperta, dentro = g.players.includes(me);
    const stato = aperta ? `📣 Stanza aperta: ${g.players.length}/${g.max_players || M.max}${g.invito_scade ? ` · si parte tra ${left(g.invito_scade)}` : ''}` : g.status === 'invito' ? `⏳ Inviti: ${g.accepted.length}/${g.players.length}${g.invito_scade ? ` · scade tra ${left(g.invito_scade)}` : ''}` : g.status === 'in_corso' ? (g.turn === me ? '👉 Tocca a te!' : `Tocca a ${D.person(g.turn)?.username}`) : g.status === 'finita' ? (g.winner ? `🏆 Ha vinto ${D.person(g.winner).username}` : '🏁 Finita') : 'Chiusa';
    fill(box,
      D.h('div', { class: 'cc-head' }, D.h('b', {}, `${M.emoji} ${M.name}`), D.h('span', { class: 'muted small' }, tempoLabel(g.turn_secs))),
      D.h('div', { class: 'bg-card-avs' }, g.players.map((pid) => D.avatarEl(D.person(pid), 'sm'))),
      D.h('div', { class: 'cc-status' + ((g.status === 'in_corso' && g.turn === me) || must ? ' me' : '') }, stato),
      D.h('div', { class: 'row wrap', style: 'margin-top:8px;gap:6px' },
        must ? D.h('button', { class: 'btn small', onclick: async () => { const { error } = await D.sb.rpc('bg_respond', { p_game: id, p_accept: true }); if (error) D.toast(D.errMsg(error)); openBoard(id); } }, '✅ Gioco!') : null,
        aperta && !dentro ? D.h('button', { class: 'btn small', onclick: async () => { const { error } = await D.sb.rpc('bg_entra', { p_game: id }); if (error) D.toast(D.errMsg(error)); openBoard(id); } }, '🙋 Entro!') : null,
        D.h('button', { class: 'btn small ghost', onclick: () => openBoard(id) }, g.status === 'in_corso' ? 'Apri la partita' : 'Guarda')));
  })();
  return box;
}

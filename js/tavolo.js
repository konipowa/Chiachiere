// 🎲 Base comune dei giochi da tavolo della cerchia: inviti, turni, tempo per turno, scheda in chat.
// Ogni gioco è un modulo a parte (conquista.js, affari.js, delitto.js…) con:
// { kind, name, emoji, min, max, desc, options?, initialState(players, opts), view(el, ctx), skip?(state, ctx), status?(g) }
let D = null;
const fill = (el, ...kids) => el.replaceChildren(...kids.flat().filter((k) => k != null && k !== false));
export const initTavolo = (deps) => (D = deps);

const MODS = { conquista: () => import('./conquista.js?v=58'), affari: () => import('./affari.js?v=58'), delitto: () => import('./delitto.js?v=58'), forza: () => import('./forza.js?v=58'), dama: () => import('./dama.js?v=58'), navale: () => import('./navale.js?v=58'), ludo: () => import('./ludo.js?v=58') };
const cache = {};
export async function mod(kind) { if (!cache[kind]) cache[kind] = (await MODS[kind]()).default; return cache[kind]; }
export const TEMPI = [[null, 'Senza tempo'], [300, '5 min'], [3600, '1 ora'], [43200, '12 ore'], [86400, '24 ore']];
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
export async function myBoardTurns(kind) {
  if (!D.S.circleId) return 0;
  const { count } = await D.sb.from('board_games').select('id', { count: 'exact', head: true }).eq('circle_id', D.S.circleId).eq('kind', kind).eq('status', 'in_corso').eq('turn', D.S.me.id);
  const { data: inv } = await D.sb.from('board_games').select('accepted').eq('circle_id', D.S.circleId).eq('kind', kind).eq('status', 'invito').contains('players', [D.S.me.id]);
  return (count || 0) + (inv || []).filter((g) => !g.accepted.includes(D.S.me.id)).length;
}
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
    D.h('button', { class: 'btn block', onclick: () => newBoard(kind) }, '🎲 Nuova partita'),
    live.length ? D.h('div', { class: 'bg-list' }, D.h('div', { class: 'muted small', style: 'font-weight:700;margin:14px 0 6px' }, 'In corso'), live.map(row)) : D.h('p', { class: 'muted small center', style: 'margin-top:14px' }, 'Nessuna partita in corso: creane una!'),
    done.length ? D.h('div', { class: 'bg-list' }, D.h('div', { class: 'muted small', style: 'font-weight:700;margin:14px 0 6px' }, 'Finite di recente'), done.map(row)) : null);
}
export async function newBoard(kind) {
  const M = await mod(kind);
  const me = D.S.me.id, others = [...D.S.members.keys()].filter((id) => id !== me);
  let chosen = [me], secs = null, opts = Object.fromEntries((M.options || []).map((o) => [o.key, o.def]));
  const body = D.h('div');
  const chip = (label, on, onclick) => D.h('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), onclick }, label);
  function draw() {
    fill(body,
      D.h('div', { class: 'field' }, D.h('label', {}, `Chi gioca? (da ${M.min} a ${M.max}, l'ordine è quello di scelta)`),
        D.h('div', { class: 'row wrap', style: 'gap:6px' }, chip(`${D.person(me).avatar} Io`, true, () => {}),
          others.map((id) => { const p = D.person(id), i = chosen.indexOf(id); return chip(`${p.avatar} ${p.username}${i > 0 ? ` (${i + 1}°)` : ''}`, i > 0, () => { if (i > 0) chosen.splice(i, 1); else if (chosen.length < M.max) chosen.push(id); else D.toast(`Massimo ${M.max} giocatori`); draw(); }); }))),
      D.h('div', { class: 'field' }, D.h('label', {}, '⏱️ Tempo per ogni turno'),
        D.h('div', { class: 'row wrap', style: 'gap:6px' }, TEMPI.map(([v, l]) => chip(l, secs === v, () => { secs = v; draw(); }))),
        D.h('div', { class: 'muted small', style: 'margin-top:4px' }, secs ? 'Se qualcuno non gioca in tempo, gli altri possono saltargli il turno.' : 'Ognuno gioca quando può: arriva la notifica quando tocca a te.')),
      (M.options || []).map((o) => D.h('div', { class: 'field' }, D.h('label', {}, o.label),
        D.h('div', { class: 'row wrap', style: 'gap:6px' }, o.choices.map(([v, l]) => chip(l, opts[o.key] === v, () => { opts[o.key] = v; draw(); }))))),
      D.h('button', { class: 'btn block', disabled: chosen.length < M.min, onclick: create }, chosen.length < M.min ? `Scegli almeno ${M.min - chosen.length} ${M.min - chosen.length === 1 ? 'giocatore' : 'giocatori'}` : '🎲 Invia gli inviti'));
  }
  async function create() {
    const state = { ...M.initialState(chosen, opts), _nome: `${M.emoji} ${M.name}` };
    const { data: id, error } = await D.sb.rpc('bg_create', { p_circle: D.S.circleId, p_kind: kind, p_players: chosen, p_turn_secs: secs, p_state: state });
    if (error) return D.toast(D.errMsg(error));
    await D.sb.from('messages').insert({ circle_id: D.S.circleId, user_id: me, body: `${M.emoji} ${M.name}: nuova partita!`, board_id: id });
    D.closeSheet(); openBoard(id);
  }
  draw();
  D.openSheet(D.h('div', {}, D.h('div', { class: 'row' }, D.h('h2', { style: 'margin:0;flex:1' }, `${M.emoji} Nuova partita`), D.h('button', { class: 'btn plain', onclick: D.closeSheet }, '✕')), body));
}

/* ---------------- la partita ---------------- */
let view = null;
export function closeBoard() { if (!view) return; view.stop(); view.root.remove(); document.body.style.overflow = ''; view = null; }
export async function openBoard(id) {
  closeBoard();
  const root = D.h('div', { class: 'bg-root' });
  document.body.append(root); document.body.style.overflow = 'hidden';
  let g = null, M = null, secret = null, ticker = null, alive = true, uiState = {};
  const me = D.S.me.id;
  const ch = D.sb.channel('bg-' + id + Math.random())
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'board_games', filter: `id=eq.${id}` }, () => load())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'board_secrets', filter: `game_id=eq.${id}` }, () => load())
    .subscribe();
  view = { id, root, stop: () => { alive = false; clearInterval(ticker); D.sb.removeChannel(ch); }, reload: () => load() };
  const head = D.h('div', { class: 'bg-head' }), main = D.h('div', { class: 'bg-main' });
  fill(root, head, main);
  async function load() {
    const [{ data }, { data: sec }] = await Promise.all([D.sb.from('board_games').select('*').eq('id', id).maybeSingle(), D.sb.from('board_secrets').select('data').eq('game_id', id).eq('user_id', me).maybeSingle()]);
    if (!alive) return;
    if (!data) { fill(main, D.h('p', { class: 'center muted' }, 'Partita non trovata')); return; }
    g = data; secret = sec?.data || null; M = M || (await mod(g.kind));
    render();
  }
  async function move(state, nextTurn, extra = {}) {
    const { error } = await D.sb.rpc('bg_move', { p_game: id, p_version: g.version, p_state: state, p_turn: nextTurn, p_status: extra.status || 'in_corso', p_winner: extra.winner || null, p_result: extra.result || null });
    if (error) { D.toast(D.errMsg(error)); await load(); return false; }
    if (extra.status === 'finita') D.sb.from('messages').insert({ circle_id: g.circle_id, user_id: me, body: `${M.emoji} ${M.name}: ${extra.winner ? `ha vinto ${D.person(extra.winner).username}! 🏆` : 'partita finita'}`, board_id: id }).then(() => {});
    await load(); return true;
  }
  const ctx = {
    get g() { return g; }, me, get secret() { return secret; }, ui: uiState, person: D.person, avatarEl: D.avatarEl, h: D.h, toast: D.toast, sb: D.sb, errMsg: D.errMsg, openSheet: D.openSheet, closeSheet: D.closeSheet, askConfirm: D.askConfirm,
    move, reload: load, rerender: () => render(),
    myTurn: () => g.status === 'in_corso' && g.turn === me,
    nextAfter: (pid, out = []) => { const P = g.players.filter((x) => !out.includes(x) && !(g.state.abbandoni || []).includes(x)); if (!P.length) return null; const i = g.players.indexOf(pid); for (let k = 1; k <= g.players.length; k++) { const c = g.players[(i + k) % g.players.length]; if (P.includes(c)) return c; } return P[0]; },
  };
  function render() {
    if (!g || !M) return;
    const st = g.status, must = st === 'invito' && g.players.includes(me) && !g.accepted.includes(me);
    const expired = st === 'in_corso' && g.turn_deadline && new Date(g.turn_deadline) < Date.now() && g.turn !== me && g.players.includes(me);
    fill(head,
      D.h('button', { class: 'topo-x', 'aria-label': 'Chiudi', onclick: closeBoard }, '✕'),
      D.h('div', { class: 'bg-title' }, D.h('b', {}, `${M.emoji} ${M.name}`), D.h('span', {}, tempoLabel(g.turn_secs))),
      D.h('button', { class: 'bg-menu', onclick: menu }, '⋯'));
    const players = D.h('div', { class: 'bg-players' }, g.players.map((pid, i) => {
      const P = D.person(pid), on = st === 'in_corso' && g.turn === pid, out = (g.state.abbandoni || []).includes(pid) || (M.isOut?.(g.state, pid));
      return D.h('div', { class: 'bg-pl' + (on ? ' on' : '') + (out ? ' out' : ''), style: M.color ? `--pc:${M.color(g.state, pid, i)}` : '' },
        D.avatarEl(P, 'sm'), D.h('span', {}, P.username), M.badge?.(g.state, pid, i) || null,
        on && g.turn_deadline ? D.h('small', { class: 'bg-left' }, `⏱️ ${left(g.turn_deadline)}`) : null,
        st === 'invito' ? D.h('small', {}, g.accepted.includes(pid) ? '✅' : '⏳') : null);
    }));
    const area = D.h('div', { class: 'bg-area' });
    fill(main,
      players,
      must ? D.h('div', { class: 'card bg-invite' }, D.h('b', {}, `${D.person(g.created_by).username} ti invita a giocare!`),
        D.h('div', { class: 'row', style: 'gap:8px;margin-top:8px' },
          D.h('button', { class: 'btn', onclick: async () => { const { error } = await D.sb.rpc('bg_respond', { p_game: id, p_accept: true }); if (error) D.toast(D.errMsg(error)); load(); } }, '✅ Gioco!'),
          D.h('button', { class: 'btn plain', onclick: async () => { await D.sb.rpc('bg_respond', { p_game: id, p_accept: false }); load(); } }, 'No, grazie'))) : null,
      st === 'invito' && !must ? D.h('div', { class: 'bg-wait' }, `⏳ Aspettiamo che accettino tutti (${g.accepted.length}/${g.players.length})`) : null,
      st === 'annullata' || st === 'rifiutata' ? D.h('div', { class: 'bg-wait' }, st === 'annullata' ? 'Partita annullata' : 'Qualcuno ha rifiutato l\'invito') : null,
      expired ? D.h('button', { class: 'btn block ghost', style: 'margin:6px 0', onclick: async () => {
        const res = M.skip ? M.skip(g.state, ctx) : { state: g.state, turn: ctx.nextAfter(g.turn) };
        const st2 = { ...res.state, log: [...(res.state.log || []), `⏰ ${D.person(g.turn).username} non ha giocato in tempo: turno saltato.`] };
        await move(st2, res.turn);
      } }, `⏰ ${D.person(g.turn).username} è in ritardo: salta il suo turno`) : null,
      st === 'finita' ? D.h('div', { class: 'bg-end' }, g.winner ? `🏆 Ha vinto ${D.person(g.winner).username}!` : '🏁 Partita finita') : null,
      area);
    try { M.view(area, ctx); } catch (e) { console.error(e); fill(area, D.h('p', { class: 'muted' }, 'Errore nel disegnare la partita: ' + e.message)); }
  }
  function menu() {
    const mine = g.created_by === me;
    D.openSheet(D.h('div', {}, D.h('h2', {}, `${M.emoji} ${M.name}`),
      M.rules ? D.h('div', { class: 'bg-rules' }, M.rules.map((r) => D.h('p', {}, r))) : null,
      g.state.log?.length ? D.h('details', { class: 'bg-log' }, D.h('summary', {}, `📜 Cronaca (${g.state.log.length})`), D.h('div', {}, g.state.log.slice().reverse().slice(0, 80).map((l) => D.h('p', {}, l)))) : null,
      mine && ['invito', 'in_corso'].includes(g.status) ? D.h('button', { class: 'btn block plain', style: 'color:#c0392b', onclick: async () => {
        if (!(await D.askConfirm('Annullare la partita?', 'Finisce per tutti.', 'Annulla partita'))) return;
        const { error } = await D.sb.rpc('bg_cancel', { p_game: id }); if (error) D.toast(D.errMsg(error)); D.closeSheet(); load();
      } }, '🗑️ Annulla la partita') : null,
      D.h('button', { class: 'btn block', style: 'margin-top:8px', onclick: D.closeSheet }, 'Chiudi')));
  }
  ticker = setInterval(() => { if (g?.turn_deadline) { const el = head.parentElement?.querySelector('.bg-pl.on .bg-left'); if (el) el.textContent = `⏱️ ${left(g.turn_deadline)}`; } }, 1000);
  fill(main, D.h('p', { class: 'center muted', style: 'margin-top:40px' }, 'Carico la partita…'));
  load();
}

/* ---------------- scheda in chat ---------------- */
export function boardChatCard(id) {
  const box = D.h('div', { class: 'chess-card' }, D.h('p', { class: 'muted small' }, '🎲 Carico la partita…'));
  (async () => {
    const { data: g } = await D.sb.from('board_games').select('*').eq('id', id).maybeSingle();
    if (!g) return fill(box, D.h('p', { class: 'muted small' }, '🎲 Partita non più disponibile'));
    const M = await mod(g.kind), me = D.S.me.id, must = g.status === 'invito' && g.players.includes(me) && !g.accepted.includes(me);
    const stato = g.status === 'invito' ? `⏳ Inviti: ${g.accepted.length}/${g.players.length}` : g.status === 'in_corso' ? (g.turn === me ? '👉 Tocca a te!' : `Tocca a ${D.person(g.turn)?.username}`) : g.status === 'finita' ? (g.winner ? `🏆 Ha vinto ${D.person(g.winner).username}` : '🏁 Finita') : 'Chiusa';
    fill(box,
      D.h('div', { class: 'cc-head' }, D.h('b', {}, `${M.emoji} ${M.name}`), D.h('span', { class: 'muted small' }, tempoLabel(g.turn_secs))),
      D.h('div', { class: 'bg-card-avs' }, g.players.map((pid) => D.avatarEl(D.person(pid), 'sm'))),
      D.h('div', { class: 'cc-status' + ((g.status === 'in_corso' && g.turn === me) || must ? ' me' : '') }, stato),
      D.h('div', { class: 'row wrap', style: 'margin-top:8px;gap:6px' },
        must ? D.h('button', { class: 'btn small', onclick: async () => { const { error } = await D.sb.rpc('bg_respond', { p_game: id, p_accept: true }); if (error) return D.toast(D.errMsg(error)); openBoard(id); } }, '✅ Gioco!') : null,
        D.h('button', { class: 'btn small ghost', onclick: () => openBoard(id) }, g.status === 'in_corso' ? 'Apri la partita' : 'Guarda')));
  })();
  return box;
}

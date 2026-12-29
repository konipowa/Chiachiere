import { cercaAmici } from './cercamici.js?v=259';
import { lotto, perId } from './lotti.js?v=259';
// ♟️ Scacchi di Chiacchiere: sfide 1 contro 1 o a squadre (una mossa a testa), tifosi, tempi.
// Le regole le controlla chess.js; il server controlla turni, orologi e risultato.
import { Chess } from './vendor/chess.js';

let D; // dipendenze passate dall'app (sb, S, h, person, avatarEl, toast, errMsg, openSheet, closeSheet, askConfirm, circle)
export function initScacchi(deps) { D = deps; }

const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
const VS15 = '︎'; // forza il simbolo "testo" (niente emoji colorata su iPhone)
const NOMI_FINE = {
  scaccomatto: 'scacco matto', abbandono: 'abbandono', tempo: 'tempo scaduto', stallo: 'stallo',
  ripetizione: 'triplice ripetizione', materiale: 'materiale insufficiente', cinquanta: 'regola delle 50 mosse',
  accordo: 'patta d\'accordo', rifiutata: 'sfida rifiutata', annullata: 'sfida annullata',
};
export const TEMPI = [
  { id: '3+2', label: '⚡ 3+2', base: 180, inc: 2 },
  { id: '5+3', label: '🐇 5+3', base: 300, inc: 3 },
  { id: '10+0', label: '🕐 10 min', base: 600, inc: 0 },
  { id: '30+0', label: '🐢 30 min', base: 1800, inc: 0 },
  { id: 'libero', label: '✉️ Senza tempo', base: 0, inc: 0 },
];
const tempoLabel = (g) => (g.base_secs ? `${Math.round(g.base_secs / 60)}+${g.inc_secs}` : 'senza tempo');

/* ---------------- utilità ---------------- */
const fill = (el, ...kids) => el.replaceChildren(...kids.flat().filter(Boolean));
const names = (ids) => (ids.length ? ids.map((id) => D.person(id).username).join(' + ') : '🙋 posto libero');
const sideOf = (g, uid) => (g.white.includes(uid) ? 'w' : g.black.includes(uid) ? 'b' : null);
const plyOf = (g) => g.moves.length;
const toMove = (g) => (plyOf(g) % 2 === 0 ? 'w' : 'b');
function nextPlayer(g) {
  const ply = plyOf(g), team = ply % 2 === 0 ? g.white : g.black;
  return team[Math.floor(ply / 2) % team.length];
}
function rebuild(g) {
  const c = new Chess();
  for (const m of g.moves) { try { c.move(m.san); } catch { return new Chess(g.fen); } }
  return c;
}
function clockMs(g, side, now = Date.now()) {
  if (!g.base_secs) return null;
  let ms = side === 'w' ? g.white_ms : g.black_ms;
  if (g.status === 'in_corso' && toMove(g) === side && g.last_move_at) ms -= now - Date.parse(g.last_move_at);
  return Math.max(0, ms ?? g.base_secs * 1000);
}
const fmtClock = (ms) => {
  if (ms == null) return '';
  const s = Math.ceil(ms / 1000);
  return s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `0:${String(s).padStart(2, '0')}`;
};
function statusText(g, me) {
  if (g.status === 'invito' && g.aperta) return `📣 Sfida aperta: aspetta un avversario${g.invito_scade ? ` (fino alle ${new Date(g.invito_scade).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })})` : ''}`;
  if (g.status === 'invito') {
    const missing = [...g.white, ...g.black].filter((u) => !g.accepted.includes(u));
    return `In attesa di ${names(missing)}`;
  }
  if (g.status === 'rifiutata') return g.reason === 'annullata' ? 'Sfida annullata' : 'Sfida rifiutata';
  if (g.status === 'finita') {
    const why = NOMI_FINE[g.reason] || g.reason || '';
    if (g.result === '1/2-1/2') return `½–½ Patta · ${why}`;
    const win = g.result === '1-0' ? g.white : g.black;
    return `🏆 Vince ${names(win)} (${g.result === '1-0' ? 'Bianco' : 'Nero'}) · ${why}`;
  }
  const np = nextPlayer(g);
  return np === me ? '👉 Tocca a te!' : `Tocca a ${D.person(np).username} (${toMove(g) === 'w' ? 'Bianco' : 'Nero'})`;
}

/* ---------------- scacchiera ---------------- */
const pieceEl = (p) => D.h('div', { class: `pz ${p.color}${p.type}` });
function boardEl(chess, { flip = false, mini = false, interactive = false, lastMove = null, onMove, hint = null } = {}) {
  const el = D.h('div', { class: 'cb' + (mini ? ' mini' : '') });
  let sel = null, targets = [];
  const files = 'abcdefgh';
  function draw() {
    const cells = [];
    const inCheck = chess.inCheck() ? chess.turn() : null;
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const rank = flip ? r + 1 : 8 - r, file = flip ? 7 - f : f;
      const sq = files[file] + rank, p = chess.get(sq);
      const light = (file + rank) % 2 === 1;
      const cls = ['sq', light ? 'l' : 'd'];
      if (lastMove && (sq === lastMove.from || sq === lastMove.to)) cls.push('last');
      if (hint && (sq === hint.from || sq === hint.to)) cls.push('hint');
      if (sel === sq) cls.push('sel');
      if (targets.includes(sq)) cls.push(p ? 'cap' : 'dot');
      if (p && p.type === 'k' && p.color === inCheck) cls.push('check');
      const cell = D.h('div', { class: cls.join(' '), 'data-sq': sq },
        p ? pieceEl(p) : null,
        !mini && f === 0 ? D.h('i', { class: 'rk' }, rank) : null,
        !mini && r === 7 ? D.h('i', { class: 'fl' }, files[file]) : null);
      if (interactive) cell.onclick = () => tap(sq);
      cells.push(cell);
    }
    el.replaceChildren(...cells);
  }
  async function tap(sq) {
    const p = chess.get(sq);
    if (sel && targets.includes(sq)) {
      const opts = chess.moves({ square: sel, verbose: true }).filter((m) => m.to === sq);
      let promo;
      if (opts.some((m) => m.promotion)) promo = await askPromotion(chess.turn());
      if (opts.some((m) => m.promotion) && !promo) return;
      const from = sel; sel = null; targets = [];
      onMove?.({ from, to: sq, promotion: promo });
      return;
    }
    if (p && p.color === chess.turn()) {
      sel = sq; targets = chess.moves({ square: sq, verbose: true }).map((m) => m.to);
      navigator.vibrate?.(5);
    } else { sel = null; targets = []; }
    draw();
  }
  el.redraw = (lm) => { if (lm !== undefined) lastMove = lm; sel = null; targets = []; draw(); };
  // fa scivolare il pezzo da una casa all'altra
  el.animate = (from, to) => {
    const pc = el.querySelector(`[data-sq="${to}"] .pz`), a = el.querySelector(`[data-sq="${from}"]`), b = el.querySelector(`[data-sq="${to}"]`);
    if (!pc || !a || !b) return;
    const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    pc.style.transition = 'none'; pc.style.transform = `translate(${ra.left - rb.left}px, ${ra.top - rb.top}px)`; pc.style.zIndex = 5;
    requestAnimationFrame(() => requestAnimationFrame(() => { pc.style.transition = 'transform .24s cubic-bezier(.3,.7,.4,1)'; pc.style.transform = ''; setTimeout(() => (pc.style.zIndex = ''), 260); }));
  };
  draw();
  return el;
}
function askPromotion(color) {
  return new Promise((res) => {
    let done = false;
    D.openSheet(D.h('div', { class: 'center' }, D.h('h2', {}, 'Promozione: scegli il pezzo'),
      D.h('div', { class: 'promo' }, ['q', 'r', 'b', 'n'].map((t) => D.h('button', { onclick: () => { done = true; D.closeSheet(); res(t); } }, pieceEl({ color, type: t }))))),
    () => { if (!done) res(null); });
  });
}

/* ---------------- rivedere le mosse ---------------- */
let movesOpen = localStorage.getItem('scacchi-mosse-aperte') === '1';
// barra ⏮ ◀ ▶ ⏭ + elenco mosse a tendina (numero | bianco | nero)
function movesPanel({ hist, ply, onGo, extraNav = null, moveExtra = null }) {
  const total = hist.length, live = ply === total;
  const cur = ply ? hist[ply - 1] : null;
  const nb = (txt, to, label) => D.h('button', { class: 'cg-nb', 'aria-label': label, disabled: to < 0 || to > total || to === ply, onclick: () => onGo(to) }, txt);
  const nav = D.h('div', { class: 'cg-nav' + (live ? '' : ' review') },
    nb('⏮', 0, 'Inizio'), nb('◀', ply - 1, 'Indietro'),
    D.h('div', { class: 'cg-navlbl' }, cur ? D.h('b', {}, `${Math.ceil(ply / 2)}${ply % 2 ? '.' : '…'} ${cur.san}`) : D.h('b', {}, 'Inizio'),
      D.h('span', {}, live ? (total ? 'ultima mossa' : 'nessuna mossa') : `mossa ${ply} di ${total}`)),
    nb('▶', ply + 1, 'Avanti'), nb('⏭', total, 'Ultima'));
  const rows = [];
  for (let i = 0; i < total; i += 2) {
    const cell = (k) => hist[k] ? D.h('button', { class: 'mvc' + (k + 1 === ply ? ' on' : ''), onclick: () => onGo(k + 1) }, hist[k].san, moveExtra?.(k)) : D.h('span');
    rows.push(D.h('div', { class: 'mvrow' }, D.h('span', { class: 'mvn' }, `${i / 2 + 1}.`), cell(i), cell(i + 1)));
  }
  const det = D.h('details', { class: 'cg-moves', ...(movesOpen ? { open: '' } : {}) },
    D.h('summary', {}, D.h('span', {}, `📜 Mosse (${total})`), D.h('span', { class: 'muted small' }, movesOpen ? 'chiudi' : 'apri')),
    D.h('div', { class: 'mvtable' }, rows));
  det.addEventListener('toggle', () => { movesOpen = det.open; localStorage.setItem('scacchi-mosse-aperte', movesOpen ? '1' : '0'); det.querySelector('summary .small').textContent = movesOpen ? 'chiudi' : 'apri'; if (movesOpen) det.querySelector('.mvc.on')?.scrollIntoView({ block: 'nearest' }); });
  return D.h('div', { class: 'cg-review' },
    !live ? D.h('button', { class: 'cg-live', onclick: () => onGo(total) }, '🔙 Stai rivedendo · torna alla partita') : null,
    nav, extraNav, total ? det : null);
}
const fenAt = (hist, ply) => (ply ? hist[ply - 1].after : hist[0]?.before || new Chess().fen());

/* ---------------- card in chat ---------------- */
const liveCards = new Map(); // gameId -> Set(elementi)
// 🙋 entrare in una sfida aperta (dalla chat o dal Muro)
export async function entraScacchi(id) { const { error } = await D.sb.rpc('chess_entra', { p_game: id }); if (error) { D.toast(D.errMsg(error)); return false; } D.toast('Si gioca! ♟️'); openChessGame(id); return true; }
export function chessChatCard(gameId) {
  const box = D.h('div', { class: 'chess-card', 'data-chess': gameId }, D.h('p', { class: 'muted small' }, '♟️ Carico la partita…'));
  if (!liveCards.has(gameId)) liveCards.set(gameId, new Set());
  liveCards.get(gameId).add(box);
  fillCard(box, gameId);
  return box;
}
const partita = lotto(async (ids) => { const [g, ch] = await Promise.all([D.sb.from('chess_games').select('*').in('id', ids), D.sb.from('chess_cheers').select('game_id,target').in('game_id', ids)]); const m = perId(g); m.forEach((x) => { x._tifo = []; }); (ch.data || []).forEach((c) => m.get(c.game_id)?._tifo.push(c)); return m; });
async function fillCard(box, gameId, fresca = false) {
  const g = await partita(gameId, fresca), ch = g?._tifo;
  if (!g) return box.replaceChildren(D.h('p', { class: 'muted small' }, '♟️ Partita non più disponibile'));
  const me = D.S.me.id, side = sideOf(g, me), chess = rebuild(g);
  const last = chess.history({ verbose: true }).at(-1);
  const tifoW = (ch || []).filter((c) => c.target === 'w').length, tifoB = (ch || []).filter((c) => c.target === 'b').length;
  const iMustAnswer = g.status === 'invito' && side && !g.accepted.includes(me);
  box.replaceChildren(
    D.h('div', { class: 'cc-head' }, D.h('b', {}, '♟️ Scacchi'), D.h('span', { class: 'muted small' }, `${g.white.length > 1 || g.black.length > 1 ? 'a squadre · ' : ''}${tempoLabel(g)}`)),
    D.h('div', { class: 'cc-body' },
      boardEl(chess, { flip: side === 'b', mini: true, lastMove: last }),
      D.h('div', { class: 'cc-side' },
        D.h('div', { class: 'cc-team' }, '⚪ ', names(g.white)),
        D.h('div', { class: 'cc-team' }, '⚫ ', names(g.black)),
        D.h('div', { class: 'cc-status' + (g.status === 'in_corso' && nextPlayer(g) === me ? ' me' : '') }, statusText(g, me)),
        g.moves.length ? D.h('div', { class: 'muted small' }, `${Math.ceil(g.moves.length / 2)}ª mossa${last ? ' · ' + last.san : ''}`) : null,
        tifoW + tifoB ? D.h('div', { class: 'small' }, `📣 ⚪${tifoW} · ⚫${tifoB}`) : null)),
    D.h('div', { class: 'row wrap', style: 'margin-top:8px;gap:6px' },
      g.status === 'invito' && g.aperta && !side ? D.h('button', { class: 'btn small', onclick: () => entraScacchi(g.id) }, '🙋 Entro!') : null,
      iMustAnswer ? D.h('button', { class: 'btn small', onclick: async () => {
        const { error } = await D.sb.rpc('chess_respond', { p_game: g.id, p_accept: true });
        if (error) return D.toast(D.errMsg(error));
        D.toast('Sfida accettata! ♟️'); openChessGame(g.id);
      } }, '✅ Accetto') : null,
      iMustAnswer ? D.h('button', { class: 'btn small plain', onclick: async () => {
        await D.sb.rpc('chess_respond', { p_game: g.id, p_accept: false }); refreshChess(g.id);
      } }, 'Rifiuto') : null,
      g.status !== 'rifiutata' ? D.h('button', { class: 'btn small ghost', onclick: () => openChessGame(g.id) },
        g.status === 'in_corso' && nextPlayer(g) === me ? '👉 Muovi' : g.status === 'finita' ? 'Rivedi' : side ? 'Apri' : '👀 Guarda e fai il tifo') : null));
}
export function refreshChess(gameId) {
  const set = liveCards.get(gameId);
  if (set) for (const el of [...set]) { if (!el.isConnected) set.delete(el); else fillCard(el, gameId, true); }
  if (view && view.id === gameId) view.reload();
}

/* ---------------- schermata della partita ---------------- */
let view = null;
export async function openChessGame(gameId) {
  closeView();
  const root = D.h('div', { class: 'chess-root', 'data-apri': 'scacchi:' + gameId });
  document.body.append(root); document.body.style.overflow = 'hidden';
  let g = null, chess = null, board = null, cheers = [], ticker = null, claimed = false, busy = false, viewPly = null, shownPly = -1;
  const me = D.S.me.id;

  async function reload() {
    const [{ data }, { data: ch }] = await Promise.all([
      D.sb.from('chess_games').select('*').eq('id', gameId).maybeSingle(),
      D.sb.from('chess_cheers').select('user_id,target').eq('game_id', gameId),
    ]);
    if (!data) { D.toast('Partita non trovata'); return closeView(); }
    g = data; cheers = ch || []; chess = rebuild(g); claimed = false;
    render();
  }
  const myCheer = (t) => cheers.some((c) => c.user_id === me && c.target === t);
  const cheerCount = (t) => cheers.filter((c) => c.target === t).length;
  async function toggleCheer(t) {
    const q = myCheer(t)
      ? D.sb.from('chess_cheers').delete().eq('game_id', gameId).eq('user_id', me).eq('target', t)
      : D.sb.from('chess_cheers').insert({ game_id: gameId, user_id: me, target: t });
    const { error } = await q;
    if (error) return D.toast(D.errMsg(error));
    reload();
  }

  async function doMove(mv) {
    if (busy) return;
    const ply = g.moves.length;
    let res;
    try { res = chess.move(mv); } catch { return board.redraw(); }
    shownPly = ply + 1;
    const end = chess.isCheckmate() ? 'scaccomatto' : chess.isStalemate() ? 'stallo' : chess.isThreefoldRepetition() ? 'ripetizione'
      : chess.isInsufficientMaterial() ? 'materiale' : chess.isDrawByFiftyMoves() ? 'cinquanta' : null;
    board.redraw({ from: res.from, to: res.to }); board.animate(res.from, res.to);
    busy = true;
    const { data, error } = await D.sb.rpc('chess_move', { p_game: gameId, p_ply: ply, p_san: res.san, p_fen: chess.fen(), p_end: end });
    busy = false;
    if (error) { D.toast(D.errMsg(error), 3000); return reload(); }
    if (data === 'tempo') D.toast('⏰ Tempo scaduto!');
    navigator.vibrate?.(10);
    reload();
  }

  function playerRow(side, flipTop) {
    const team = side === 'w' ? g.white : g.black;
    const active = g.status === 'in_corso' && toMove(g) === side;
    const np = g.status === 'in_corso' ? nextPlayer(g) : null;
    return D.h('div', { class: 'cg-player' + (active ? ' active' : '') },
      D.h('div', { class: 'cg-names' }, D.h('span', { class: 'cg-col' }, side === 'w' ? '⚪' : '⚫'),
        team.map((u) => D.h('span', { class: 'cg-who' + (u === np ? ' turn' : '') }, D.avatarEl(D.person(u), 'sm'), D.person(u).username))),
      D.h('div', { class: 'cg-tifo' },
        D.h('button', { class: 'chip' + (myCheer(side) ? ' on' : ''), onclick: () => toggleCheer(side) }, `📣 ${cheerCount(side)}`)),
      g.base_secs ? D.h('div', { class: 'cg-clock' + (active ? ' run' : ''), 'data-clock': side }, fmtClock(clockMs(g, side))) : null);
  }

  function render() {
    const side = sideOf(g, me);
    const flip = side === 'b';
    const hist = chess.history({ verbose: true }), total = hist.length;
    if (viewPly != null && viewPly >= total) viewPly = null;
    const ply = viewPly ?? total, live = ply === total;
    const myTurn = g.status === 'in_corso' && nextPlayer(g) === me;
    const shown = live ? chess : new Chess(fenAt(hist, ply));
    const last = ply ? hist[ply - 1] : null;
    board = boardEl(shown, { flip, interactive: myTurn && live, lastMove: last ? { from: last.from, to: last.to } : null, onMove: doMove });
    const cheerNav = ply ? D.h('div', { class: 'cg-clap' }, D.h('span', { class: 'muted small' }, `mossa di ${D.person(g.moves[ply - 1]?.by).username}`),
      D.h('button', { class: 'chip' + (myCheer('m' + (ply - 1)) ? ' on' : ''), onclick: () => toggleCheer('m' + (ply - 1)) }, `👏 ${cheerCount('m' + (ply - 1)) || 'Applaudi'}`)) : null;
    const moves = total ? movesPanel({ hist, ply, onGo: (p) => { viewPly = p >= total ? null : p; render(); }, extraNav: cheerNav,
      moveExtra: (k) => (cheerCount('m' + k) ? D.h('small', {}, ` 👏${cheerCount('m' + k)}`) : null) }) : null;
    const iMustAnswer = g.status === 'invito' && side && !g.accepted.includes(me);
    const drawOfferForMe = g.status === 'in_corso' && g.draw_offer && side && g.draw_offer !== side;
    fill(root,
      D.h('div', { class: 'cg-top' }, D.h('button', { class: 'topo-x', 'aria-label': 'Chiudi', onclick: closeView }, '✕'),
        D.h('div', { class: 'cg-title' }, D.h('b', {}, '♟️ Scacchi'), D.h('span', {}, `${g.white.length > 1 || g.black.length > 1 ? 'a squadre · ' : ''}${tempoLabel(g)}`)),
        D.h('div', { style: 'width:44px' })),
      D.h('div', { class: 'cg-main' },
        playerRow(flip ? 'w' : 'b'),
        board,
        playerRow(flip ? 'b' : 'w'),
        D.h('div', { class: 'cg-status' + (myTurn ? ' me' : '') }, statusText(g, me)),
        drawOfferForMe ? D.h('div', { class: 'card center', style: 'margin:8px 0' }, D.h('b', {}, '🤝 Ti propongono la patta'),
          D.h('div', { class: 'row', style: 'justify-content:center;margin-top:8px' },
            D.h('button', { class: 'btn small', onclick: async () => { await D.sb.rpc('chess_draw', { p_game: gameId, p_action: 'accetto' }); reload(); } }, 'Accetto'),
            D.h('button', { class: 'btn small plain', onclick: async () => { await D.sb.rpc('chess_draw', { p_game: gameId, p_action: 'rifiuto' }); reload(); } }, 'No, continuiamo'))) : null,
        g.status === 'invito' && g.aperta && !side ? D.h('button', { class: 'btn block', style: 'margin:8px 0', onclick: () => entraScacchi(gameId) }, '🙋 Entro e gioco!') : null,
        iMustAnswer ? D.h('div', { class: 'row', style: 'justify-content:center;margin:8px 0' },
          D.h('button', { class: 'btn', onclick: async () => { const { error } = await D.sb.rpc('chess_respond', { p_game: gameId, p_accept: true }); if (error) D.toast(D.errMsg(error)); reload(); } }, '✅ Accetto la sfida'),
          D.h('button', { class: 'btn plain', onclick: async () => { await D.sb.rpc('chess_respond', { p_game: gameId, p_accept: false }); closeView(); } }, 'Rifiuto')) : null,
        g.status === 'invito' && g.created_by === me ? D.h('button', { class: 'linkbtn small', onclick: async () => { await D.sb.rpc('chess_cancel', { p_game: gameId }); closeView(); } }, 'Annulla la sfida') : null,
        g.status === 'in_corso' && side ? D.h('div', { class: 'row', style: 'justify-content:center;gap:8px;margin:8px 0' },
          g.draw_offer === side ? D.h('span', { class: 'muted small' }, '🤝 Patta proposta, in attesa…')
            : D.h('button', { class: 'btn small ghost', onclick: async () => { await D.sb.rpc('chess_draw', { p_game: gameId, p_action: 'offro' }); D.toast('Patta proposta 🤝'); reload(); } }, '🤝 Proponi patta'),
          D.h('button', { class: 'btn small ghost', onclick: async () => {
            if (!(await D.askConfirm('🏳️ Abbandoni la partita?', 'Vince la squadra avversaria.', 'Sì, abbandono'))) return;
            const { error } = await D.sb.rpc('chess_resign', { p_game: gameId }); if (error) D.toast(D.errMsg(error)); reload();
          } }, '🏳️ Abbandona')) : null,
        moves,
        !side ? D.h('p', { class: 'muted small center' }, '👀 Stai guardando da tifoso: tocca 📣 per tifare una squadra') : null));
    if (last && ply === shownPly + 1) board.animate(last.from, last.to);
    shownPly = ply;
  }

  function tick() {
    if (!g || g.status !== 'in_corso' || !g.base_secs) return;
    for (const el of root.querySelectorAll('[data-clock]')) {
      const ms = clockMs(g, el.dataset.clock);
      el.textContent = fmtClock(ms);
      el.classList.toggle('low', ms < 20000);
      if (ms <= 0 && !claimed) { claimed = true; D.sb.rpc('chess_claim_time', { p_game: gameId }).then(reload); }
    }
  }
  view = { id: gameId, reload, root };
  ticker = setInterval(tick, 250);
  view.stop = () => clearInterval(ticker);
  await reload();
}
function closeView() {
  if (!view) return;
  view.stop?.(); view.root.remove(); view = null;
  document.body.style.overflow = '';
}

/* ---------------- contro il computer ---------------- */
let worker = null, wid = 0;
const pending = new Map();
let BOT_LV = null;
async function botLevels() { if (!BOT_LV) BOT_LV = (await import('./scacchi-bot.js')).LIVELLI_BOT; return BOT_LV; }
function botMove(fen, level) {
  return new Promise((res) => {
    const id = ++wid;
    const fallback = async () => { const { bestMove } = await import('./scacchi-bot.js'); setTimeout(() => res(bestMove(fen, level)), 30); };
    try {
      if (!worker) {
        worker = new Worker(new URL('./scacchi-bot.js', import.meta.url), { type: 'module' });
        worker.onmessage = (e) => { const r = pending.get(e.data.id); pending.delete(e.data.id); r?.(e.data.move); };
        worker.onerror = () => { worker = null; const ps = [...pending.values()]; pending.clear(); ps.forEach((f) => f(null, true)); };
      }
      pending.set(id, (m, failed) => (failed ? fallback() : res(m)));
      worker.postMessage({ fen, level, id });
    } catch { fallback(); }
  });
}
const BOT_KEY = 'scacchi-bot-partita';
export async function newBotGame() {
  const lv = await botLevels();
  let level = +localStorage.getItem('scacchi-bot-livello') || 2, color = 'w';
  const body = D.h('div');
  const chip = (label, on, onclick) => D.h('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), onclick }, label);
  const vinte = JSON.parse(localStorage.getItem('scacchi-bot-vinte') || '{}');
  function draw() {
    body.replaceChildren(
      D.h('div', { class: 'field' }, D.h('label', {}, 'Quanto è bravo il computer?'),
        D.h('div', { class: 'bot-levels' }, lv.map((l) => D.h('button', { class: 'bot-lv' + (level === l.id ? ' on' : ''), onclick: () => { level = l.id; draw(); } },
          D.h('span', { class: 'bot-emo' }, l.emoji), D.h('b', {}, l.nome), vinte[l.id] ? D.h('small', {}, `🏆 ${vinte[l.id]}`) : D.h('small', {}, ' '))))),
      D.h('div', { class: 'field' }, D.h('label', {}, 'Con che colore giochi?'),
        D.h('div', { class: 'row wrap', style: 'gap:6px' }, [['w', '⚪ Bianco'], ['b', '⚫ Nero'], ['random', '🎲 A caso']].map(([k, l]) => chip(l, color === k, () => { color = k; draw(); })))),
      D.h('button', { class: 'btn block', onclick: () => {
        localStorage.setItem('scacchi-bot-livello', level);
        const c = color === 'random' ? (Math.random() < 0.5 ? 'w' : 'b') : color;
        localStorage.setItem(BOT_KEY, JSON.stringify({ level, color: c, sans: [], hints: 0 }));
        D.closeSheet(); openBotGame();
      } }, '▶️ Gioca'));
  }
  draw();
  D.openSheet(D.h('div', {}, D.h('div', { class: 'row' }, D.h('h2', { style: 'margin:0;flex:1' }, '🤖 Contro il computer'),
    D.h('button', { class: 'btn plain', onclick: D.closeSheet }, '✕')), body));
}
export async function openBotGame() {
  const st = JSON.parse(localStorage.getItem(BOT_KEY) || 'null');
  if (!st) return newBotGame();
  const lv = (await botLevels()).find((l) => l.id === st.level) || BOT_LV[1];
  closeView();
  const root = D.h('div', { class: 'chess-root' });
  document.body.append(root); document.body.style.overflow = 'hidden';
  const chess = new Chess();
  for (const s2 of st.sans) { try { chess.move(s2); } catch { break; } }
  let viewPly = null, shownPly = chess.history().length, thinking = false, hint = null, board = null, alive = true;
  const save = () => localStorage.setItem(BOT_KEY, JSON.stringify({ ...st, sans: chess.history() }));
  const me = D.S.me;
  const endText = () => {
    if (chess.isCheckmate()) return chess.turn() === st.color ? '🤖 Scacco matto: ha vinto il computer' : '🏆 Scacco matto! Hai vinto!';
    if (chess.isStalemate()) return '½–½ Patta per stallo';
    if (chess.isThreefoldRepetition()) return '½–½ Patta per ripetizione';
    if (chess.isInsufficientMaterial()) return '½–½ Patta: materiale insufficiente';
    if (chess.isDraw()) return '½–½ Patta';
    return null;
  };
  async function botTurn() {
    if (!alive || chess.isGameOver() || chess.turn() === st.color) return;
    thinking = true; render();
    const t0 = Date.now();
    const m = await botMove(chess.fen(), st.level);
    await new Promise((r) => setTimeout(r, Math.max(0, 450 - (Date.now() - t0))));
    if (!alive || !m) return;
    chess.move(m); save(); thinking = false; viewPly = null; navigator.vibrate?.(8);
    render(); finishIfOver();
  }
  function finishIfOver() {
    const t = endText(); if (!t) return;
    const won = chess.isCheckmate() && chess.turn() !== st.color;
    if (won) { const v = JSON.parse(localStorage.getItem('scacchi-bot-vinte') || '{}'); v[st.level] = (v[st.level] || 0) + 1; localStorage.setItem('scacchi-bot-vinte', JSON.stringify(v)); }
    setTimeout(() => D.openSheet(D.h('div', { class: 'center' }, D.h('div', { style: 'font-size:54px' }, won ? '🏆' : chess.isCheckmate() ? '🤖' : '🤝'), D.h('h2', {}, t),
      D.h('p', { class: 'muted' }, `Livello ${lv.emoji} ${lv.nome} · ${Math.ceil(chess.history().length / 2)} mosse${st.hints ? ` · 💡 ${st.hints} aiuti` : ''}`),
      won && D.S.circleId ? D.h('button', { class: 'btn block ghost', onclick: async () => {
        const { error } = await D.sb.from('messages').insert({ circle_id: D.S.circleId, user_id: me.id, body: `🤖♟️ Ho battuto il computer a scacchi (livello ${lv.emoji} ${lv.nome}) in ${Math.ceil(chess.history().length / 2)} mosse${st.hints ? '' : ' senza aiuti'}! Chi ci prova?` });
        D.closeSheet(); D.toast(error ? D.errMsg(error) : 'Scritto in chat! 💬');
      } }, '💬 Vantati in chat') : null,
      D.h('button', { class: 'btn block', style: 'margin-top:8px', onclick: () => { D.closeSheet(); localStorage.removeItem(BOT_KEY); closeView(); newBotGame(); } }, '🔁 Nuova partita'),
      D.h('button', { class: 'btn plain block', style: 'margin-top:6px', onclick: D.closeSheet }, 'Rivedi la partita'))), 700);
  }
  function onMove(mv) {
    if (thinking || chess.turn() !== st.color) return;
    let res; try { res = chess.move(mv); } catch { return board.redraw(); }
    hint = null; shownPly = chess.history().length; save();
    board.redraw({ from: res.from, to: res.to }); board.animate(res.from, res.to);
    navigator.vibrate?.(10);
    setTimeout(() => { render(); if (!endText()) botTurn(); else finishIfOver(); }, 260);
  }
  function render() {
    const flip = st.color === 'b';
    const hist = chess.history({ verbose: true }), total = hist.length;
    const ply = viewPly ?? total, live = ply === total;
    const shown = live ? chess : new Chess(fenAt(hist, ply));
    const last = ply ? hist[ply - 1] : null, over = chess.isGameOver();
    board = boardEl(shown, { flip, interactive: live && !over && !thinking && chess.turn() === st.color, lastMove: last ? { from: last.from, to: last.to } : null, onMove, hint: live ? hint : null });
    const row = (isBot) => {
      const active = !over && (chess.turn() === st.color) !== isBot;
      return D.h('div', { class: 'cg-player' + (active ? ' active' : '') },
        D.h('div', { class: 'cg-names' }, D.h('span', { class: 'cg-col' }, (isBot ? st.color !== 'w' : st.color === 'w') ? '⚪' : '⚫'),
          isBot ? D.h('span', { class: 'cg-who' }, D.h('span', { class: 'bot-av' }, '🤖'), `Computer ${lv.emoji} ${lv.nome}`)
            : D.h('span', { class: 'cg-who' }, D.avatarEl(me, 'sm'), me.username)),
        isBot && thinking ? D.h('span', { class: 'bot-think' }, D.h('i'), D.h('i'), D.h('i')) : null);
    };
    const t = endText();
    fill(root,
      D.h('div', { class: 'cg-top' }, D.h('button', { class: 'topo-x', 'aria-label': 'Chiudi', onclick: () => { alive = false; closeView(); } }, '✕'),
        D.h('div', { class: 'cg-title' }, D.h('b', {}, '🤖 Scacchi'), D.h('span', {}, `contro il computer · ${lv.nome}`)),
        D.h('div', { style: 'width:44px' })),
      D.h('div', { class: 'cg-main' },
        row(true), board, row(false),
        D.h('div', { class: 'cg-status' + (!t && !thinking && chess.turn() === st.color ? ' me' : '') },
          t || (thinking ? '🤖 Il computer sta pensando…' : chess.turn() === st.color ? (chess.inCheck() ? '⚠️ Sei sotto scacco! Tocca a te' : '👉 Tocca a te!') : '…')),
        D.h('div', { class: 'row', style: 'justify-content:center;gap:8px;margin:8px 0;flex-wrap:wrap' },
          D.h('button', { class: 'btn small ghost', disabled: thinking || total < 1, onclick: () => {
            // torna indietro fino alla tua ultima mossa
            chess.undo(); if (chess.turn() !== st.color && chess.history().length) chess.undo();
            hint = null; viewPly = null; shownPly = chess.history().length; save(); render(); botTurn();
          } }, '↶ Annulla mossa'),
          !over ? D.h('button', { class: 'btn small ghost', disabled: thinking || chess.turn() !== st.color, onclick: async () => {
            thinking = true; render();
            const m = await botMove(chess.fen(), 3); thinking = false;
            if (m) { hint = { from: m.from, to: m.to }; st.hints = (st.hints || 0) + 1; save(); }
            viewPly = null; render();
          } }, '💡 Suggerimento') : null,
          D.h('button', { class: 'btn small ghost', onclick: async () => {
            if (!over && total > 1 && !(await D.askConfirm('Nuova partita?', 'Questa partita si chiude.', 'Sì'))) return;
            alive = false; localStorage.removeItem(BOT_KEY); closeView(); newBotGame();
          } }, over ? '🔁 Nuova partita' : '🏳️ Nuova partita')),
        total ? movesPanel({ hist, ply, onGo: (p) => { viewPly = p >= total ? null : p; render(); } }) : null));
    if (last && ply === shownPly + 1) board.animate(last.from, last.to);
    shownPly = ply;
  }
  view = { id: 'bot', reload: () => {}, root, stop: () => { alive = false; } };
  render();
  if (chess.isGameOver()) finishIfOver(); else botTurn();
}

/* ---------------- elenco partite e nuova sfida ---------------- */
export async function openChessLobby() {
  const box = D.h('div', {}, D.h('p', { class: 'muted center' }, 'Carico…'));
  D.openSheet(D.h('div', {}, D.h('div', { class: 'row' }, D.h('h2', { style: 'margin:0;flex:1' }, '♟️ Scacchi'),
    D.h('button', { class: 'btn plain', onclick: D.closeSheet }, '✕')), box));
  const { data } = await D.sb.from('chess_games').select('*').eq('circle_id', D.S.circleId).neq('status', 'rifiutata').order('created_at', { ascending: false }).limit(30);
  const me = D.S.me.id;
  const games = data || [];
  const live = games.filter((g) => g.status !== 'finita'), done = games.filter((g) => g.status === 'finita').slice(0, 8);
  const row = (g) => D.h('button', { class: 'cg-row', onclick: () => { D.closeSheet(); openChessGame(g.id); } },
    D.h('div', { style: 'flex:1;text-align:left' }, D.h('b', {}, `⚪ ${names(g.white)}  vs  ⚫ ${names(g.black)}`),
      D.h('div', { class: 'small ' + (g.status === 'in_corso' && nextPlayer(g) === me ? 'turn' : 'muted') }, statusText(g, me))), '›');
  fill(box,
    D.h('div', { class: 'row', style: 'gap:8px' },
      D.h('button', { class: 'btn', style: 'flex:1', onclick: () => newChallenge() }, '⚔️ Sfida un amico'),
      D.h('button', { class: 'btn ghost', style: 'flex:1', onclick: () => { D.closeSheet(); localStorage.getItem(BOT_KEY) ? openBotGame() : newBotGame(); } }, localStorage.getItem(BOT_KEY) ? '🤖 Riprendi col computer' : '🤖 Contro il computer')),
    D.h('h3', { style: 'margin-top:18px' }, 'In corso e inviti'),
    live.length ? D.h('div', { class: 'stack' }, live.map(row)) : D.h('p', { class: 'muted small' }, 'Nessuna partita aperta. Sfida qualcuno!'),
    done.length ? D.h('h3', { style: 'margin-top:18px' }, 'Finite di recente') : null,
    done.length ? D.h('div', { class: 'stack' }, done.map(row)) : null);
}

export function newChallenge() {
  const me = D.S.me.id;
  const others = [...D.S.members.values()].filter((p) => p.id !== me); let picker = null;
  if (!others.length) return D.toast('Nella cerchia non c\'è ancora nessuno da sfidare: invita qualcuno! 📤', 3500);
  let mode = '1v1', opp = null, color = 'random', tempo = TEMPI[2], scade = 60, muro = true;
  const teams = { w: [me], b: [] };
  const err = D.h('div', { class: 'error' });
  const body = D.h('div');
  const chip = (label, on, onclick) => D.h('button', { type: 'button', class: 'chip' + (on ? ' on' : ''), onclick }, label);
  function draw() {
    picker?.aggiorna();
    fill(body,
      D.h('div', { class: 'seg', style: 'margin-bottom:12px' },
        D.h('button', { class: mode === '1v1' ? 'on' : '', onclick: () => { mode = '1v1'; draw(); } }, '👤 1 contro 1'),
        D.h('button', { class: mode === 'team' ? 'on' : '', onclick: () => { mode = 'team'; draw(); } }, '👥 A squadre'),
        D.h('button', { class: mode === 'libera' ? 'on' : '', onclick: () => { mode = 'libera'; draw(); } }, '📣 Libera')),
      mode === 'libera' ? D.h('div', { class: 'field' }, D.h('p', { class: 'muted small', style: 'margin:0 0 6px' }, 'La sfida va in chat: il primo che tocca «🙋 Entro!» gioca contro di te.'),
        D.h('label', { class: 'bg-check' }, D.h('input', { type: 'checkbox', checked: muro, onchange: (e) => { muro = e.target.checked; } }), ' 📣 Mettila anche nel Muro, in cima per tutta la cerchia'),
        D.h('label', { style: 'margin-top:8px' }, '⏳ Quanto resta aperta'),
        D.h('div', { class: 'row wrap', style: 'gap:6px' }, [[15, '15 min'], [60, '1 ora'], [720, '12 ore'], [null, 'Senza limite']].map(([v, l]) => chip(l, scade === v, () => { scade = v; draw(); })))) :
      mode === '1v1' ? D.h('div', { class: 'field' }, D.h('label', {}, 'Chi sfidi?'),
        (picker ||= cercaAmici({ h: D.h, persone: others, stato: (id) => ({ on: opp === id }), tocca: (id) => { opp = id; draw(); }, extra: () => [chip('📨 Invita chi non c\'è', false, () => D.inviteOutside('scacchi', '♟️ Scacchi'))] })).el)
      : D.h('div', { class: 'field' }, D.h('label', {}, 'Forma le squadre'),
          D.h('p', { class: 'muted small', style: 'margin:0 0 6px' }, 'Tocca un nome per spostarlo: Bianco → Nero → fuori. Ogni squadra gioca una mossa a testa, a turno.'),
          D.h('div', { class: 'teams' },
            ['w', 'b'].map((s) => D.h('div', { class: 'team-box' }, D.h('b', {}, s === 'w' ? '⚪ Bianco' : '⚫ Nero'),
              teams[s].map((u) => D.h('div', { class: 'small' }, `${D.person(u).avatar} ${D.person(u).username}${u === me ? ' (tu)' : ''}`))))),
          D.h('div', { class: 'row wrap', style: 'gap:6px;margin-top:8px' }, [D.S.me, ...others].map((p) => {
            const where = teams.w.includes(p.id) ? 'w' : teams.b.includes(p.id) ? 'b' : null;
            return chip(`${where === 'w' ? '⚪' : where === 'b' ? '⚫' : '➕'} ${p.username}`, !!where, () => {
              teams.w = teams.w.filter((x) => x !== p.id); teams.b = teams.b.filter((x) => x !== p.id);
              if (!where) teams.w.push(p.id); else if (where === 'w') teams.b.push(p.id);
              draw();
            });
          }))),
      mode !== 'team' ? D.h('div', { class: 'field' }, D.h('label', {}, 'Con che colore giochi?'),
        D.h('div', { class: 'row wrap', style: 'gap:6px' }, [['w', '⚪ Bianco'], ['b', '⚫ Nero'], ['random', '🎲 A caso']].map(([k, l]) => chip(l, color === k, () => { color = k; draw(); })))) : null,
      D.h('div', { class: 'field' }, D.h('label', {}, 'Tempo'),
        D.h('select', { class: 'bg-select', style: 'max-width:100%', onchange: (e) => { tempo = TEMPI[+e.target.value]; draw(); } }, TEMPI.map((t, i) => D.h('option', { value: i, selected: tempo.id === t.id }, t.label))),
        D.h('p', { class: 'muted small', style: 'margin:6px 0 0' }, tempo.base ? `${tempo.base / 60} minuti a testa${tempo.inc ? ` + ${tempo.inc} secondi a mossa` : ''}.` : 'Nessun orologio: ognuno muove quando può, anche il giorno dopo.')),
      err,
      D.h('button', { class: 'btn block', onclick: send }, mode === 'libera' ? '📣 Apri la sfida' : '⚔️ Lancia la sfida'));
  }
  async function send() {
    err.textContent = '';
    let white, black;
    if (mode === 'libera') {
      const { data, error } = await D.sb.rpc('chess_crea_aperta', { p_circle: D.S.circleId, p_base: tempo.base, p_inc: tempo.inc, p_colore: color === 'w' ? 'bianco' : color === 'b' ? 'nero' : 'caso', p_scade_min: scade, p_muro: muro });
      if (error) return (err.textContent = D.errMsg(error));
      D.closeSheet(); D.toast('Sfida aperta! È in chat ♟️'); return openChessGame(data);
    }
    if (mode === '1v1') {
      if (!opp) return (err.textContent = 'Scegli chi sfidare.');
      const meWhite = color === 'w' || (color === 'random' && Math.random() < 0.5);
      white = meWhite ? [me] : [opp]; black = meWhite ? [opp] : [me];
    } else {
      if (!teams.w.length || !teams.b.length) return (err.textContent = 'Servono giocatori in entrambe le squadre.');
      if (![...teams.w, ...teams.b].includes(me)) return (err.textContent = 'Devi giocare anche tu.');
      if (teams.w.length > 4 || teams.b.length > 4) return (err.textContent = 'Massimo 4 per squadra.');
      white = teams.w; black = teams.b;
    }
    if (D.creoSfida) return; D.creoSfida = true; // un secondo tocco creava due partite
    const { data, error } = await D.sb.rpc('chess_create', { p_circle: D.S.circleId, p_white: white, p_black: black, p_base: tempo.base, p_inc: tempo.inc }).then((r) => r, (e) => ({ error: e })); D.creoSfida = false;
    if (error) return (err.textContent = D.errMsg(error));
    D.closeSheet(); D.toast('Sfida lanciata! È anche in chat ♟️'); openChessGame(data);
  }
  draw();
  D.openSheet(D.h('div', {}, D.h('div', { class: 'row' }, D.h('h2', { style: 'margin:0;flex:1' }, '⚔️ Nuova sfida'),
    D.h('button', { class: 'btn plain', onclick: D.closeSheet }, '✕')), body));
}

// quante partite aspettano una mia mossa (per la card dei giochi)
export async function myTurns() {
  const { data } = await D.sb.from('chess_games').select('*').eq('circle_id', D.S.circleId).in('status', ['in_corso', 'invito']);
  const me = D.S.me.id;
  return (data || []).filter((g) => (g.status === 'in_corso' && nextPlayer(g) === me) || (g.status === 'invito' && sideOf(g, me) && !g.accepted.includes(me))).length;
}

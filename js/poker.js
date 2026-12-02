// 🃏 Attizzatoio — Texas Hold'em della cerchia (idea e regole di ikimus).
// La logica sta tutta nella funzione "poker" sul server: qui si disegna il tavolo e si mandano le azioni.
let D = null;
export function initPoker(deps) { D = deps; }
const fill = (el, ...k) => el.replaceChildren(...k.flat().filter((x) => x != null && x !== false));
const RANK = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'], SUIT = ['♠', '♥', '♦', '♣'];
const CAT = ['Carta alta', 'Coppia', 'Doppia coppia', 'Tris', 'Scala', 'Colore', 'Full', 'Poker', 'Scala colore', 'Scala reale'];
// stessa valutazione del server, per dire "Hai: Coppia" mentre giochi
function catOf(cards) {
  const ranks = cards.map((c) => c % 13), suits = cards.map((c) => Math.floor(c / 13)), cnt = Array(13).fill(0); ranks.forEach((r) => cnt[r]++);
  const sc = [0, 0, 0, 0]; suits.forEach((s) => sc[s]++); const fs = sc.findIndex((n) => n >= 5);
  const sh = (m) => { for (let hi = 12; hi >= 4; hi--) { let ok = true; for (let k = 0; k < 5; k++) if (!(m & (1 << (hi - k)))) { ok = false; break; } if (ok) return hi; } return (m & 0b1000000001111) === 0b1000000001111 ? 3 : -1; };
  if (fs >= 0) { let m = 0; cards.forEach((c) => { if (Math.floor(c / 13) === fs) m |= 1 << (c % 13); }); const h = sh(m); if (h >= 0) return h === 12 ? 9 : 8; }
  const v = cnt.filter((n) => n), q = v.includes(4), t = v.filter((n) => n === 3).length, p = v.filter((n) => n === 2).length;
  if (q) return 7; if (t && (p || t > 1)) return 6; if (fs >= 0) return 5;
  let m = 0; ranks.forEach((r) => (m |= 1 << r)); if (sh(m) >= 0) return 4;
  return t ? 3 : p >= 2 ? 2 : p ? 1 : 0;
}
function card(c, cls = '') {
  if (c == null) return D.h('span', { class: 'pk-card back ' + cls });
  const red = [1, 2].includes(Math.floor(c / 13));
  return D.h('span', { class: `pk-card ${red ? 'red' : ''} ${cls}` }, D.h('b', {}, RANK[c % 13]), D.h('i', {}, SUIT[Math.floor(c / 13)]), D.h('em', {}, SUIT[Math.floor(c / 13)]));
}
const chips = (n) => n.toLocaleString('it-IT');

export async function openPoker() {
  const circle = D.S.circleId, me = D.S.me.id;
  const root = D.h('div', { class: 'pk-root', 'data-apri': 'poker' });
  document.body.append(root); document.body.style.overflow = 'hidden';
  let s = null, holes = null, holesHand = -1, coins = null, alive = true, busy = false, lastHand = -1, raiseTo = 0;
  const ch = D.sb.channel('poker-' + circle + Math.random())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'poker_tables', filter: `circle_id=eq.${circle}` }, (p) => { if (p.new?.state) { s = p.new.state; afterState(); } })
    .subscribe();
  const close = () => { alive = false; clearInterval(tk); clearInterval(clock); D.sb.removeChannel(ch); root.remove(); document.body.style.overflow = ''; };
  async function call(body) {
    const { data, error } = await D.sb.functions.invoke('poker', { body: { circle, ...body } });
    if (error) { let m = 'Errore'; try { m = (await error.context.json()).error || m; } catch {} if (body.action !== 'tick') D.toast(m); return null; }
    return data;
  }
  async function load() {
    const [{ data }, { data: shop }] = await Promise.all([
      D.sb.from('poker_tables').select('state').eq('circle_id', circle).maybeSingle(),
      D.sb.from('borgo_shops').select('coins').eq('circle_id', circle).eq('user_id', me).maybeSingle(),
    ]);
    s = data?.state?.seats ? data.state : { phase: 'attesa', seats: [null, null, null, null, null], board: [], log: [], show: {}, winners: [] };
    coins = shop ? shop.coins : null;
    afterState();
  }
  async function afterState() {
    if (!alive) return;
    const mine = s.seats.findIndex((x) => x && x.id === me && !x.gone);
    if (mine >= 0 && s.hand !== holesHand) {
      const { data } = await D.sb.from('poker_holes').select('hand,cards').eq('circle_id', circle).eq('player', me).maybeSingle();
      holes = data && data.hand === s.hand ? data.cards : null; holesHand = data?.hand ?? -1;
    }
    if (s.hand !== lastHand && lastHand >= 0 && mine >= 0) navigator.vibrate?.(15);
    if (s.turn != null && s.seats[s.turn]?.id === me && root.dataset.myturn !== String(s.hand) + s.phase + s.cur) { root.dataset.myturn = String(s.hand) + s.phase + s.cur; navigator.vibrate?.([30, 50, 30]); }
    lastHand = s.hand;
    render();
  }
  // qualcuno deve "far girare" il tavolo: chi lo sta guardando chiede al server di avanzare quando serve
  const tk = setInterval(() => {
    if (!alive || !s || busy || document.hidden) return;
    const t = Date.now(), turnSeat = s.turn != null ? s.seats[s.turn] : null, humans = s.seats.some((x) => x && !x.id.startsWith('bot:'));
    const need = (['attesa', 'fine'].includes(s.phase) && humans && (!s.next_at || t >= Date.parse(s.next_at)) && s.seats.filter((x) => x && x.stack > 0).length >= 2)
      || (turnSeat && turnSeat.id.startsWith('bot:') && t >= Date.parse(s.bot_at || 0))
      || (turnSeat && t > Date.parse(s.deadline || 0) + 1000) || (s.turn != null && !turnSeat);
    if (need) { busy = true; call({ action: 'tick' }).finally(() => (busy = false)); }
  }, 900);
  const clock = setInterval(() => { const bar = root.querySelector('.pk-timer i'); if (bar && s?.deadline) { const left = Math.max(0, Date.parse(s.deadline) - Date.now()); bar.style.width = `${(left / 40000) * 100}%`; bar.classList.toggle('low', left < 10000); } }, 250);

  function sitSheet() {
    if (coins == null) return D.toast('Prima fonda il tuo rione in Borgo Chiacchiere: le fiches sono le sue monete');
    const max = Math.min(500, coins); if (max < 20) return D.toast('Nel rione hai meno di 20 🪙');
    let v = Math.min(200, max);
    const lbl = D.h('b', { class: 'pk-buy' }, `${v} 🪙`);
    D.openSheet(D.h('div', {}, D.h('h2', { style: 'margin-top:0' }, '🪑 Siediti al tavolo'),
      D.h('p', { class: 'muted small' }, `Le fiches arrivano dalle monete del tuo rione (ne hai ${chips(coins)}). Quando ti alzi, quello che hai torna nel rione. Massimo 500 per volta.`),
      lbl, D.h('input', { type: 'range', min: 20, max, step: 10, value: v, class: 'pk-range', oninput: (e) => { v = +e.target.value; lbl.textContent = `${v} 🪙`; } }),
      D.h('button', { class: 'btn block', style: 'margin-top:12px', onclick: async (e) => { e.target.disabled = true; D.closeSheet(); if (await call({ action: 'join', buyin: v })) { D.toast('🃏 Ti sei seduto!'); load(); } } }, 'Siediti')));
  }
  async function act(move, amount = 0) { if (busy) return; busy = true; await call({ action: 'act', move, amount }); busy = false; }
  function raiseSheet(x) {
    const pot = s.seats.reduce((a, y) => a + (y ? y.put : 0), 0), min = Math.min(x.bet + x.stack, s.cur + s.minr), max = x.bet + x.stack;
    raiseTo = Math.max(min, Math.min(max, raiseTo || min));
    const lbl = D.h('b', { class: 'pk-buy' }, `${raiseTo}`);
    const rng = D.h('input', { type: 'range', min, max, step: 5, value: raiseTo, class: 'pk-range', oninput: (e) => { raiseTo = +e.target.value; lbl.textContent = raiseTo === max ? `${raiseTo} (all-in)` : `${raiseTo}`; } });
    const quick = (l, v) => D.h('button', { class: 'chip', onclick: () => { raiseTo = Math.max(min, Math.min(max, Math.round(v / 5) * 5)); rng.value = raiseTo; lbl.textContent = `${raiseTo}`; } }, l);
    D.openSheet(D.h('div', {}, D.h('h2', { style: 'margin-top:0' }, s.cur ? '⬆️ Rilancia a…' : '🪙 Punta…'), lbl, rng,
      D.h('div', { class: 'row wrap', style: 'gap:6px;margin-top:8px' }, quick('Minimo', min), quick('½ piatto', s.cur + pot / 2), quick('Piatto', s.cur + pot), quick('All-in', max)),
      D.h('button', { class: 'btn block', style: 'margin-top:12px', onclick: () => { D.closeSheet(); act(raiseTo >= max ? 'allin' : 'raise', raiseTo); } }, 'Conferma')));
  }

  function render() {
    if (!alive) return;
    const mine = s.seats.findIndex((x) => x && x.id === me && !x.gone), my = mine >= 0 ? s.seats[mine] : null;
    const base = mine >= 0 ? mine : 0, POS = [[50, 88], [7, 56], [24, 10], [76, 10], [93, 56]];
    const pot = s.seats.reduce((a, x) => a + (x ? x.put : 0), 0), inHand = ['preflop', 'flop', 'turn', 'river'].includes(s.phase);
    const winners = new Set((s.winners || []).map((w) => w.seat));
    const seatEl = (i) => {
      const x = s.seats[i], [px, py] = POS[(i - base + 5) % 5];
      if (!x) return D.h('div', { class: 'pk-seat empty', style: `left:${px}%;top:${py}%` }, mine < 0 ? D.h('button', { class: 'pk-sit', onclick: sitSheet }, '🪑') : D.h('span', { class: 'pk-free' }, 'libero'));
      const turn = s.turn === i, shown = s.show?.[i], isMe = i === mine;
      return D.h('div', { class: `pk-seat${turn ? ' turn' : ''}${x.folded && inHand ? ' folded' : ''}${winners.has(i) && s.phase === 'fine' ? ' win' : ''}${isMe ? ' me' : ''}`, style: `left:${px}%;top:${py}%` },
        !isMe && inHand && !x.folded && !x.waiting ? D.h('div', { class: 'pk-mini' }, card(null, 'sm'), card(null, 'sm')) : null,
        shown && !isMe ? D.h('div', { class: 'pk-mini show' }, shown.map((c) => card(c, 'sm'))) : null,
        D.h('div', { class: 'pk-av' }, x.avatar, s.dealer === i ? D.h('i', { class: 'pk-dealer' }, 'D') : null),
        D.h('div', { class: 'pk-name' }, x.name), D.h('div', { class: 'pk-stack' }, `🪙 ${chips(x.stack)}`),
        x.allin && inHand ? D.h('div', { class: 'pk-tag' }, 'ALL-IN') : x.waiting ? D.h('div', { class: 'pk-tag w' }, 'prossima mano') : null,
        winners.has(i) && s.phase === 'fine' ? D.h('div', { class: 'pk-tag win' }, `+${(s.winners.find((w) => w.seat === i) || {}).amount}${(s.winners.find((w) => w.seat === i) || {}).hand ? ' · ' + s.winners.find((w) => w.seat === i).hand : ''}`) : null,
        x.bet ? D.h('div', { class: 'pk-bet', style: `--bx:${(50 - px) * 1.7}px;--by:${(50 - py) * 1.6}px` }, D.h('span', { class: 'pk-chip' }), x.bet) : null);
    };
    const board = D.h('div', { class: 'pk-board' }, [0, 1, 2, 3, 4].map((k) => (s.board?.[k] != null ? card(s.board[k], 'deal') : D.h('span', { class: 'pk-card slot' }))));
    const myTurn = inHand && s.turn === mine && my;
    const toCall = my ? s.cur - my.bet : 0;
    const mineCards = my && holes && holesHand === s.hand && !my.waiting ? holes : null;
    const cat = mineCards ? CAT[catOf([...mineCards, ...(s.board || [])])] : null;
    fill(root,
      D.h('div', { class: 'pk-top' }, D.h('button', { class: 'pk-x', onclick: close }, '✕'),
        D.h('div', { class: 'pk-title' }, D.h('b', {}, '🃏 Attizzatoio'), D.h('span', {}, `Texas Hold'em · bui 5/10${s.hand ? ' · mano ' + s.hand : ''}`)),
        D.h('div', { class: 'pk-coins' }, coins != null ? `🏘️ ${chips(coins)}` : '')),
      D.h('div', { class: 'pk-felt' },
        D.h('div', { class: 'pk-center' }, board, pot ? D.h('div', { class: 'pk-pot' }, D.h('span', { class: 'pk-chip' }), ` Piatto ${chips(pot)}`) : D.h('div', { class: 'pk-pot dim' }, s.phase === 'attesa' ? (s.seats.filter(Boolean).length < 2 ? 'Aspettiamo i giocatori…' : 'Si comincia…') : '')),
        s.seats.map((_, i) => seatEl(i))),
      D.h('div', { class: 'pk-me' },
        mineCards ? D.h('div', { class: 'pk-hand' }, mineCards.map((c) => card(c, 'big')), D.h('div', { class: 'pk-cat' }, my.folded ? 'Hai lasciato' : cat)) : null,
        myTurn ? D.h('div', { class: 'pk-timer' }, D.h('i')) : null,
        myTurn ? D.h('div', { class: 'pk-actions' },
          D.h('button', { class: 'pk-btn fold', onclick: () => act('fold') }, 'Lascia'),
          toCall > 0 ? D.h('button', { class: 'pk-btn call', onclick: () => act('call') }, toCall >= my.stack ? `All-in ${my.stack}` : `Vedi ${toCall}`) : D.h('button', { class: 'pk-btn call', onclick: () => act('check') }, 'Passa'),
          my.stack > toCall ? D.h('button', { class: 'pk-btn raise', onclick: () => raiseSheet(my) }, s.cur ? 'Rilancia' : 'Punta') : null)
          : inHand && my && !my.folded && !my.waiting ? D.h('div', { class: 'pk-wait' }, s.turn != null && s.seats[s.turn] ? `⏳ Tocca a ${s.seats[s.turn].name}` : '') : null,
        D.h('div', { class: 'pk-bottom' },
          my ? D.h('button', { class: 'btn small ghost', onclick: async () => { if (inHand && !my.folded && !(await D.askConfirm('Alzarti adesso?', 'Lasci la mano in corso: quello che hai già puntato resta nel piatto.', 'Alzati'))) return; await call({ action: 'leave' }); load(); } }, `🚪 Alzati (${chips(my.stack)} al rione)`)
            : D.h('button', { class: 'btn small', onclick: sitSheet }, '🪑 Siediti al tavolo'),
          D.h('button', { class: 'btn small plain', onclick: rules }, '📖 Regole')),
        D.h('div', { class: 'pk-log' }, (s.log || []).slice(-4).reverse().map((l) => D.h('div', {}, l)))));
  }
  function rules() {
    D.openSheet(D.h('div', {}, D.h('h2', { style: 'margin-top:0' }, '📖 Attizzatoio'), D.h('p', { class: 'muted small' }, 'Idea e regole di ikimus.'),
      ['Ognuno riceve 2 carte coperte; poi escono 5 carte comuni: flop (3), turn (1) e river (1). Si punta prima e dopo ogni uscita.',
        'Vince la miglior combinazione di 5 carte tra le tue 2 e le 5 sul tavolo.',
        'Dalla più forte: Scala reale, Scala colore, Poker, Full, Colore, Scala, Tris, Doppia coppia, Coppia, Carta alta.',
        'Lascia = abbandoni la mano · Passa = non punti (se nessuno ha puntato) · Vedi = pareggi · Rilancia = alzi la puntata · All-in = tutto.',
        'Bui fissi 5 e 10. Hai 40 secondi per giocare, poi passi o lasci da solo; due volte di fila e ti alzi.',
        'Le fiches sono le monete del tuo rione in Borgo Chiacchiere (da 20 a 500 per volta). Quando ti alzi tornano nel rione.',
        'Massimo 5 al tavolo. Se sei da solo arrivano Bepi e Nives (bot, 100 fiches): se ne vanno quando siete almeno in 3.']
        .map((t) => D.h('p', { style: 'margin:6px 0' }, '• ' + t)),
      D.h('button', { class: 'btn block', onclick: D.closeSheet }, 'Ho capito')));
  }
  fill(root, D.h('div', { class: 'pk-loading' }, '🃏 Mescolo le carte…'));
  load();
}

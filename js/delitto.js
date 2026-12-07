// 🔎 Delitto in Villa: giallo a deduzione. Nella busta ci sono colpevole, arma e stanza: scoprili prima degli altri.
// Le carte in mano e la busta stanno sul server (board_secrets): ognuno vede solo le sue.
import { pawnSVG } from './pezzi.js?v=141';

const SOSPETTI = ['Conte Bora', 'Signora Molo', 'Dottor Carso', 'Contessa Miramare', 'Capitano Barcola', 'Zia Opicina'];
const SCOL = { 'Conte Bora': '#3fa0ff', 'Signora Molo': '#ffffff', 'Dottor Carso': '#2e9e5b', 'Contessa Miramare': '#e8396a', 'Capitano Barcola': '#f2c94c', 'Zia Opicina': '#9b51e0' };
const SICO = { 'Conte Bora': '🎩', 'Signora Molo': '👒', 'Dottor Carso': '🩺', 'Contessa Miramare': '💃', 'Capitano Barcola': '⚓', 'Zia Opicina': '🧶' };
const ARMI = ['Candelabro', 'Pugnale', 'Corda', 'Chiave inglese', 'Veleno', 'Remo'];
const AICO = { Candelabro: '🕯️', Pugnale: '🗡️', Corda: '🪢', 'Chiave inglese': '🔧', Veleno: '🧪', Remo: '🛶' };
const STANZE = ['Serra', 'Biblioteca', 'Terrazza sul mare', 'Cucina', 'Salone', 'Sala da biliardo', 'Cantina', 'Studio', 'Sala da ballo'];
const RICO = { Serra: '🌿', Biblioteca: '📚', 'Terrazza sul mare': '🌊', Cucina: '🍳', Salone: '🛋️', 'Sala da biliardo': '🎱', Cantina: '🍷', Studio: '🖋️', 'Sala da ballo': '🎻' };
const RBG = { Serra: '#d8f0cf', Biblioteca: '#ead8c4', 'Terrazza sul mare': '#cfe8f7', Cucina: '#f7e6c8', Salone: '#f2d8d8', 'Sala da biliardo': '#cde8d6', Cantina: '#e0d0e8', Studio: '#e8e0cc', 'Sala da ballo': '#f5d8ec' };
// villa 3x3: ci si sposta nelle stanze vicine; gli angoli sono collegati da passaggi segreti
const ADJ = STANZE.map((_, i) => {
  const r = Math.floor(i / 3), c = i % 3, out = [];
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const rr = r + a, cc = c + b; if (rr >= 0 && rr < 3 && cc >= 0 && cc < 3) out.push(rr * 3 + cc); }
  if (i === 0) out.push(8); if (i === 8) out.push(0); if (i === 2) out.push(6); if (i === 6) out.push(2);
  return out;
});
const ico = (c) => SICO[c] || AICO[c] || RICO[c] || '❓';
const clone = (s) => JSON.parse(JSON.stringify(s));

// ── contro il computer: busta e carte stanno in memoria sul telefono (L.sec), con le stesse regole del server
const shuf = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const LOCAL = {
  delitto_suggest(L, me, { p_sospetto, p_arma, p_stanza }, nm) {
    const g = L.g, st = g.state; if (g.turn !== me) throw new Error('Non è il tuo turno');
    const n = g.players.length, idx = g.players.indexOf(me); let found = null;
    for (let k = 1; k < n; k++) { const pl = g.players[(idx + k) % n], hand = L.sec[pl].carte; if ([p_sospetto, p_arma, p_stanza].some((c) => hand.includes(c))) { found = pl; break; } }
    st.ipotesi = { da: me, sospetto: p_sospetto, arma: p_arma, stanza: p_stanza, smentisce: found, mostrata: false };
    st.fase = found ? 'smentita' : 'dopo';
    st.log.push(`${nm(me)} ipotizza: ${p_sospetto} con ${p_arma} in ${p_stanza}. ` + (found ? `${nm(found)} deve mostrare una carta.` : 'Nessuno può smentire!'));
    st.pedine = { ...(st.pedine || {}), [p_sospetto]: p_stanza };
    if (!found) (L.sec[me].nessuno = L.sec[me].nessuno || []).push([p_sospetto, p_arma, p_stanza]);
    g.turn = found || me; g.version++;
    return found || 'nessuno';
  },
  delitto_show(L, me, { p_carta }, nm) {
    const g = L.g, st = g.state, ip = st.ipotesi;
    if (st.fase !== 'smentita' || ip.smentisce !== me) throw new Error('Non tocca a te mostrare');
    if (![ip.sospetto, ip.arma, ip.stanza].includes(p_carta) || !L.sec[me].carte.includes(p_carta)) throw new Error('Non puoi mostrare quella carta');
    L.sec[ip.da].visti.push({ carta: p_carta, da: me });
    st.fase = 'dopo'; ip.mostrata = true; st.log.push(`${nm(me)} ha mostrato una carta a ${nm(ip.da)}.`);
    g.turn = ip.da; g.version++;
  },
  delitto_accuse(L, me, { p_sospetto, p_arma, p_stanza, p_next }, nm) {
    const g = L.g, st = g.state, env = L.sec.__busta; if (g.turn !== me) throw new Error('Non è il tuo turno');
    const ok = env.sospetto === p_sospetto && env.arma === p_arma && env.stanza === p_stanza;
    st.log.push(`${nm(me)} accusa: ${p_sospetto} con ${p_arma} in ${p_stanza}${ok ? '. ESATTO! 🎉' : '. Sbagliato: eliminato.'}`);
    g.version++;
    if (ok) { st.soluzione = env; Object.assign(g, { status: 'finita', winner: me, result: 'risolto', turn: null }); return { ok: true, soluzione: env }; }
    st.eliminati = [...(st.eliminati || []), me];
    const alive = g.players.filter((p) => !st.eliminati.includes(p));
    if (alive.length <= 1) { st.soluzione = env; Object.assign(g, { status: 'finita', winner: alive[0] || null, result: alive.length ? 'ultimo' : 'irrisolto', turn: null }); }
    else { st.fase = 'muovi'; g.turn = p_next; }
    return { ok: false };
  },
};
function localStart(L) {
  const sus = shuf(SOSPETTI), arm = shuf(ARMI), sta = shuf(STANZE);
  L.sec.__busta = { sospetto: sus[0], arma: arm[0], stanza: sta[0] };
  const rest = shuf([...sus.slice(1), ...arm.slice(1), ...sta.slice(1)]), n = L.g.players.length;
  L.g.players.forEach((p, i) => (L.sec[p] = { carte: rest.filter((_, k) => k % n === i), visti: [] }));
}
// 🤖 investigatore: esclude le carte viste; con "difficile" sfrutta anche le ipotesi che nessuno ha smentito
function candidates(sec, level) {
  const known = new Set([...sec.carte, ...sec.visti.map((v) => v.carta)]);
  const left = { s: SOSPETTI.filter((c) => !known.has(c)), w: ARMI.filter((c) => !known.has(c)), r: STANZE.filter((c) => !known.has(c)) };
  if (level === 'difficile') for (const [a, b, c] of sec.nessuno || []) { if (!sec.carte.includes(a)) left.s = [a]; if (!sec.carte.includes(b)) left.w = [b]; if (!sec.carte.includes(c)) left.r = [c]; }
  return left;
}
async function botTurn(ctx, level) {
  const g = ctx.g, s = g.state, me = ctx.me, sec = ctx.secret, nm = (p) => ctx.person(p).username;
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const left = candidates(sec, level), solved = left.s.length === 1 && left.w.length === 1 && left.r.length === 1;
  const accuse = () => ctx.rpc('delitto_accuse', { p_version: g.version, p_sospetto: left.s[0], p_arma: left.w[0], p_stanza: left.r[0], p_next: ctx.nextAfter(me, [...(s.eliminati || []), me]) || me });
  if (s.fase === 'smentita' && s.ipotesi?.smentisce === me) return ctx.rpc('delitto_show', { p_carta: pick([s.ipotesi.sospetto, s.ipotesi.arma, s.ipotesi.stanza].filter((c) => sec.carte.includes(c))) });
  if (s.fase === 'muovi') {
    if (solved) return accuse();
    const opts = ADJ[s.pos[me]], good = opts.filter((i) => left.r.includes(STANZE[i]));
    const to = level === 'facile' ? pick(opts) : pick(good.length ? good : opts);
    const n = clone(s); n.pos[me] = to; n.fase = 'ipotesi'; delete n.ipotesi; n.log.push(`${nm(me)} entra in ${STANZE[to]}.`);
    return ctx.move(n, me);
  }
  if (s.fase === 'ipotesi') {
    const sus = level === 'facile' ? pick(SOSPETTI) : pick(left.s), arm = level === 'facile' ? pick(ARMI) : pick(left.w);
    return ctx.rpc('delitto_suggest', { p_version: g.version, p_sospetto: sus, p_arma: arm, p_stanza: STANZE[s.pos[me]] });
  }
  if (s.fase === 'dopo') {
    if (solved) return accuse();
    const n = clone(s); n.fase = 'muovi'; return ctx.move(n, ctx.nextAfter(me, n.eliminati));
  }
}

export default {
  kind: 'delitto', name: 'Delitto in Villa', emoji: '🔎', min: 3, max: 6,
  desc: 'Giallo a deduzione: chi è stato, con che arma e in quale stanza? Fai ipotesi, guarda le carte che ti mostrano e accusa per primo.',
  rules: ['Nella busta segreta ci sono un colpevole, un\'arma e una stanza. Le altre carte sono distribuite ai giocatori.', 'Nel tuo turno ti sposti in una stanza vicina (gli angoli hanno passaggi segreti) e fai un\'ipotesi: un sospettato con un\'arma, in quella stanza.',
    'Il primo giocatore dopo di te che ha una di quelle carte deve mostrartene una, solo a te. Se nessuno può, è un indizio fortissimo!', 'Quando sei sicuro, accusa: se indovini vinci; se sbagli sei fuori (ma continui a mostrare le carte).',
    'Usa il taccuino per segnare cosa hai scoperto: le tue carte e quelle che ti mostrano si segnano da sole.'],
  isOut: (s, pid) => (s.eliminati || []).includes(pid),
  local: LOCAL, localStart, bot: botTurn,
  // chi deve toccare il telefono adesso (per «passa il telefono»): anche chi smentisce un'ipotesi
  attore: (g) => (g.state.fase === 'smentita' && g.state.ipotesi?.smentisce) || g.turn,
  initialState(players) {
    const pos = Object.fromEntries(players.map((p) => [p, Math.floor(Math.random() * 9)]));
    return { mazzo: { sospetti: SOSPETTI, armi: ARMI, stanze: STANZE }, pos, pedine: {}, fase: 'muovi', eliminati: [], log: ['Un delitto nella villa! Le carte sono state distribuite.'] };
  },
  skip(state, ctx) {
    const s = clone(state), g = ctx.g;
    if (s.fase === 'smentita') { s.fase = 'dopo'; s.ipotesi.saltata = true; return { state: s, turn: s.ipotesi.da }; }
    s.fase = 'muovi'; return { state: s, turn: ctx.nextAfter(g.turn, s.eliminati) };
  },
  view(el, ctx) {
    const { h } = ctx, g = ctx.g, s = g.state, me = ctx.me, ui = ctx.ui, myTurn = ctx.myTurn(), sec = ctx.secret || { carte: [], visti: [] };
    const nm = (p) => ctx.person(p).username, out = (s.eliminati || []).includes(me);
    const hand = sec.carte || [], visti = sec.visti || [];
    // ---- la villa ----
    const myRoom = s.pos?.[me];
    const canGo = myTurn && s.fase === 'muovi' ? new Set(ADJ[myRoom]) : new Set();
    const villa = h('div', { class: 'dl-villa' }, STANZE.map((r, i) => {
      const here = g.players.filter((p) => s.pos[p] === i), peds = Object.entries(s.pedine || {}).filter(([, room]) => room === r).map(([sus]) => sus);
      const sel = ui.room === i, go = canGo.has(i);
      return h('button', { class: 'dl-room' + (go ? ' go' : '') + (sel ? ' sel' : '') + (s.ipotesi?.stanza === r && s.fase !== 'muovi' ? ' hot' : ''), style: `--rb:${RBG[r]}`, onclick: () => { if (go) { ui.room = i; ctx.rerender(); } } },
        h('span', { class: 'dl-ri' }, RICO[r]), h('b', {}, r),
        [0, 2, 6, 8].includes(i) ? h('i', { class: 'dl-pass' }, '🕳️') : null,
        h('div', { class: 'dl-peds' }, peds.map((p) => { const e = h('span', { class: 'dl-ped2', title: p }); e.innerHTML = pawnSVG(SCOL[p]); return e; })),
        h('div', { class: 'dl-toks' }, here.map((p) => ctx.avatarEl(ctx.person(p), 'sm'))));
    }));
    // ---- pannello ----
    const panel = h('div', { class: 'cq-panel' });
    const ip = s.ipotesi;
    if (ip && s.fase !== 'muovi') panel.append(h('div', { class: 'dl-ip' }, h('div', { class: 'muted small' }, `Ipotesi di ${nm(ip.da)}`),
      h('div', { class: 'dl-trio' }, [ip.sospetto, ip.arma, ip.stanza].map((c) => h('span', { class: 'dl-card' + (hand.includes(c) ? ' mine' : '') }, h('i', {}, ico(c)), c))),
      h('div', { class: 'small', style: 'margin-top:4px' }, ip.smentisce ? (ip.mostrata ? `✅ ${nm(ip.smentisce)} ha mostrato una carta a ${nm(ip.da)}` : ip.saltata ? '⏰ Tempo scaduto: nessuna carta mostrata' : `⏳ ${nm(ip.smentisce)} deve mostrare una carta`) : '😮 Nessuno ha potuto smentire!')));
    if (g.status === 'in_corso' && !myTurn) panel.append(h('div', { class: 'cq-phase' }, s.fase === 'smentita' ? `⏳ ${nm(g.turn)} sta scegliendo la carta da mostrare` : `⏳ Tocca a ${nm(g.turn)}`));
    if (myTurn && s.fase === 'muovi') {
      panel.append(h('div', { class: 'cq-phase me' }, ui.room == null ? `🚶 Sei in ${STANZE[myRoom]}: scegli dove andare (stanze evidenziate)` : `🚶 Vai in ${STANZE[ui.room]}?`),
        h('div', { class: 'row', style: 'gap:6px;justify-content:center;flex-wrap:wrap' },
          ui.room != null ? h('button', { class: 'btn', onclick: async () => { const n = clone(s); n.pos[me] = ui.room; n.fase = 'ipotesi'; delete n.ipotesi; n.log.push(`${nm(me)} entra in ${STANZE[ui.room]}.`); ui.room = null; await ctx.move(n, me); } }, `✅ Entra in ${STANZE[ui.room]}`) : null,
          h('button', { class: 'btn ghost', onclick: accuse }, '⚖️ Accuso!')));
    }
    if (myTurn && s.fase === 'ipotesi') {
      ui.sus = ui.sus || null; ui.arm = ui.arm || null;
      panel.append(h('div', { class: 'cq-phase me' }, `🧐 Ipotesi in ${STANZE[myRoom]}: chi è stato e con cosa?`),
        h('div', { class: 'dl-pick' }, SOSPETTI.map((c) => h('button', { class: 'dl-opt' + (ui.sus === c ? ' on' : '') + (hand.includes(c) ? ' mine' : ''), onclick: () => { ui.sus = c; ctx.rerender(); } }, h('i', {}, SICO[c]), c))),
        h('div', { class: 'dl-pick' }, ARMI.map((c) => h('button', { class: 'dl-opt' + (ui.arm === c ? ' on' : '') + (hand.includes(c) ? ' mine' : ''), onclick: () => { ui.arm = c; ctx.rerender(); } }, h('i', {}, AICO[c]), c))),
        h('button', { class: 'btn block', disabled: !ui.sus || !ui.arm, onclick: async () => {
          const { error } = await ctx.rpc('delitto_suggest', { p_game: g.id, p_version: g.version, p_sospetto: ui.sus, p_arma: ui.arm, p_stanza: STANZE[myRoom] });
          if (error) ctx.toast(ctx.errMsg(error)); ui.sus = ui.arm = null; ctx.reload();
        } }, ui.sus && ui.arm ? `🔎 "${ui.sus} con ${ui.arm.toLowerCase()} in ${STANZE[myRoom].toLowerCase()}"` : 'Scegli sospettato e arma'));
    }
    if (myTurn && s.fase === 'smentita' && ip?.smentisce === me) {
      const can = [ip.sospetto, ip.arma, ip.stanza].filter((c) => hand.includes(c));
      panel.append(h('div', { class: 'cq-phase me' }, `🤫 Mostra una carta a ${nm(ip.da)} (la vedrà solo lui)`),
        h('div', { class: 'dl-trio' }, can.map((c) => h('button', { class: 'dl-card big', onclick: async () => {
          const { error } = await ctx.rpc('delitto_show', { p_game: g.id, p_carta: c }); if (error) ctx.toast(ctx.errMsg(error)); ctx.reload();
        } }, h('i', {}, ico(c)), c))));
    }
    if (myTurn && s.fase === 'dopo') {
      const shown = ip?.mostrata && ip.da === me ? visti[visti.length - 1] : null;
      if (shown) panel.append(h('div', { class: 'dl-shown' }, h('div', { class: 'muted small' }, `${nm(shown.da)} ti ha mostrato:`), h('span', { class: 'dl-card big' }, h('i', {}, ico(shown.carta)), shown.carta)));
      panel.append(h('div', { class: 'row', style: 'gap:6px;justify-content:center;margin-top:8px' },
        h('button', { class: 'btn ghost', onclick: accuse }, '⚖️ Accuso!'),
        h('button', { class: 'btn', onclick: async () => { const n = clone(s); n.fase = 'muovi'; await ctx.move(n, ctx.nextAfter(me, n.eliminati)); } }, '⏭️ Fine turno')));
    }
    if (out && g.status === 'in_corso') panel.append(h('div', { class: 'muted small center' }, '❌ Hai sbagliato l\'accusa: sei fuori, ma continui a mostrare le tue carte.'));
    if (s.soluzione) panel.append(h('div', { class: 'dl-sol' }, h('b', {}, '📂 La soluzione'), h('div', { class: 'dl-trio' }, ['sospetto', 'arma', 'stanza'].map((k) => h('span', { class: 'dl-card' }, h('i', {}, ico(s.soluzione[k])), s.soluzione[k])))));
    // ---- le mie carte e il taccuino ----
    const mine = h('div', { class: 'dl-hand' }, h('div', { class: 'muted small', style: 'font-weight:700' }, '🃏 Le tue carte'), h('div', { class: 'dl-trio' }, hand.map((c) => h('span', { class: 'dl-card mine' }, h('i', {}, ico(c)), c))));
    const key = `taccuino-${g.id}`, notes = JSON.parse(localStorage.getItem(key) || '{}');
    const seen = new Set(visti.map((v) => v.carta));
    const mark = (c) => hand.includes(c) ? 'mia' : seen.has(c) ? 'vista' : notes[c] || '';
    const row = (c) => { const m = mark(c); return h('button', { class: 'dl-note ' + m, onclick: () => { if (hand.includes(c) || seen.has(c)) return; notes[c] = { '': 'no', no: 'forse', forse: 'si', si: '' }[notes[c] || '']; localStorage.setItem(key, JSON.stringify(notes)); ctx.rerender(); } },
      h('i', {}, ico(c)), h('span', {}, c), h('b', {}, { mia: '🃏', vista: '❌', no: '❌', forse: '❓', si: '⭐', '': '' }[m]), seen.has(c) ? h('small', {}, nm(visti.find((v) => v.carta === c).da)) : null); };
    const pad = h('details', { class: 'dl-pad', ...(ui.padOpen ? { open: '' } : {}) }, h('summary', {}, '📒 Il tuo taccuino'),
      h('div', { class: 'muted small' }, 'Tocca per segnare: ❌ escluso · ❓ forse · ⭐ sospetto. Le tue carte e quelle viste si segnano da sole.'),
      h('div', { class: 'dl-cols' }, h('div', {}, h('h4', {}, 'Chi'), SOSPETTI.map(row)), h('div', {}, h('h4', {}, 'Con cosa'), ARMI.map(row)), h('div', {}, h('h4', {}, 'Dove'), STANZE.map(row))));
    pad.addEventListener('toggle', () => (ui.padOpen = pad.open));
    const log = h('div', { class: 'cq-log' }, (s.log || []).slice(-4).reverse().map((l) => h('div', {}, l)));
    el.replaceChildren(villa, panel, hand.length ? mine : '', pad, log);

    function accuse() {
      let a = { s: null, w: null, r: null };
      const body = h('div');
      const draw = () => body.replaceChildren(
        h('p', { class: 'muted small' }, 'Attenzione: se sbagli sei fuori dalla partita!'),
        h('div', { class: 'dl-pick' }, SOSPETTI.map((c) => h('button', { class: 'dl-opt' + (a.s === c ? ' on' : ''), onclick: () => { a.s = c; draw(); } }, h('i', {}, SICO[c]), c))),
        h('div', { class: 'dl-pick' }, ARMI.map((c) => h('button', { class: 'dl-opt' + (a.w === c ? ' on' : ''), onclick: () => { a.w = c; draw(); } }, h('i', {}, AICO[c]), c))),
        h('div', { class: 'dl-pick' }, STANZE.map((c) => h('button', { class: 'dl-opt' + (a.r === c ? ' on' : ''), onclick: () => { a.r = c; draw(); } }, h('i', {}, RICO[c]), c))),
        h('button', { class: 'btn block', style: 'background:#c0392b', disabled: !(a.s && a.w && a.r), onclick: async () => {
          const next = ctx.nextAfter(me, [...(s.eliminati || []), me]);
          const { data, error } = await ctx.rpc('delitto_accuse', { p_game: g.id, p_version: g.version, p_sospetto: a.s, p_arma: a.w, p_stanza: a.r, p_next: next || me });
          ctx.closeSheet(); if (error) return ctx.toast(ctx.errMsg(error));
          ctx.toast(data?.ok ? '🎉 Caso risolto! Hai vinto!' : '❌ Sbagliato… sei fuori dalla partita', 4000); ctx.reload();
        } }, '⚖️ Accuso!'));
      draw();
      ctx.openSheet(h('div', {}, h('h2', {}, '⚖️ L\'accusa'), body));
    }
  },
};

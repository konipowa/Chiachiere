// 🗯️ «Ma che domanda xe?»: party game per la cerchia (proposto da Kamy il 25 dic 2026). Da 3 a 8, a turni o tutti su un telefono.
// Giro: uno indovina e sceglie la categoria; gli altri vedono una domanda e rispondono; lui vede le risposte e scopre 5 domande UNA alla volta,
// mettendole sul termometro da «gelo» (0) a «fogo» (4) senza poterle più spostare. Prende i punti dello scalino dov'è finita quella vera.
// Regola nostra: se indovina bene (3 o 4) prende 1 punto anche chi ha risposto, così conviene dare risposte sincere e non bugie.
import { CAT, DOMANDE } from './domanda-dati.js?v=256';
import { carte } from './muro-audio.js?v=256';
const clone = (x) => JSON.parse(JSON.stringify(x)), rnd = (n) => Math.floor(Math.random() * n);
const SCALA = [['🧊', 'Gelo', 0], ['🌬️', 'Fresco', 1], ['🌤️', 'Tiepido', 2], ['☀️', 'Caldo', 3], ['🔥', 'Fogo!', 4]];
const fuori = (s) => s.abbandoni || [];
const chiRisponde = (s, players) => players.filter((p) => p !== s.capo && !fuori(s).includes(p));
const mancano = (s, players) => chiRisponde(s, players).filter((p) => !(p in s.risp));
const dopo = (s, players, chi) => { const i = players.indexOf(chi); for (let k = 1; k <= players.length; k++) { const c = players[(i + k) % players.length]; if (!fuori(s).includes(c)) return c; } return chi; };
const testoD = (cat, i) => DOMANDE[cat][i];

function preparaGiro(s, cat, players) {
  const tot = DOMANDE[cat].length; let usate = s.usate[cat] || []; if (tot - usate.length < 5) usate = [];
  const libere = Array.from({ length: tot }, (_, i) => i).filter((i) => !usate.includes(i)), carte = [];
  while (carte.length < 5) carte.push(libere.splice(rnd(libere.length), 1)[0]);
  const n = clone(s); n.usate[cat] = [...usate, carte[0]]; // solo quella vera si brucia: le altre possono tornare
  n.cat = cat; n.vera = carte[0]; n.carte = carte.sort(() => Math.random() - 0.5); n.risp = {}; n.fase = 'rispondi';
  return { n, turno: mancano(n, players)[0] || n.capo };
}
function chiudiGiro(s, players, posti) { // posti: indice dello scalino → domanda
  const n = clone(s), p = posti ? posti.indexOf(n.vera) : 0, punti = Math.max(0, p);
  n.punti[n.capo] = (n.punti[n.capo] || 0) + punti;
  const bene = punti >= 3 && posti; if (bene) for (const q of chiRisponde(n, players)) if (n.risp[q]) n.punti[q] = (n.punti[q] || 0) + 1;
  n.ultima = { n: n.giro, capo: n.capo, cat: n.cat, vera: n.vera, posti: posti || null, risp: n.risp, punti, bene };
  n.storia = [...(n.storia || []), { capo: n.capo, cat: n.cat, vera: n.vera, risp: n.risp, punti }];
  n.giro++; n.fase = 'categoria'; n.risp = {}; n.carte = null; n.vera = null; n.cat = null;
  const fine = n.giro > n.tot; if (!fine) n.capo = dopo(n, players, n.capo);
  return { n, fine };
}
function passaOltre(ctx, r, nome) {
  const { n, fine } = r, P = ctx.g.players.filter((p) => !fuori(n).includes(p));
  n.log.push(nome);
  if (!fine) return ctx.move(n, n.capo);
  n.fase = 'fine'; const max = Math.max(...P.map((p) => n.punti[p] || 0)), primi = P.filter((p) => (n.punti[p] || 0) === max);
  n.log.push(primi.length > 1 ? `🤝 Pari in testa a ${max} punti: ${primi.map((p) => ctx.person(p).username).join(', ')}!` : `🏆 Vince ${ctx.person(primi[0]).username} con ${max} punti!`);
  return ctx.move(n, null, { status: 'finita', winner: primi.length === 1 ? primi[0] : null, result: primi.length > 1 ? 'pari' : 'punti' });
}

/* ---------- il mazzo vero: mescolare, pescare, girare la carta in mano ---------- */
const FERMO = matchMedia('(prefers-reduced-motion: reduce)').matches, dormi = (ms) => new Promise((ok) => setTimeout(ok, ms));
async function muovi(el, passi, o) { // anima e lascia l'elemento dov'è arrivato
  if (FERMO) o = { ...o, duration: 1, delay: 0 };
  const a = el.animate(passi, { fill: 'both', easing: 'cubic-bezier(.3,.7,.3,1)', ...o });
  await a.finished.catch(() => {}); try { a.commitStyles(); a.cancel(); } catch { /* non più in pagina */ }
}
const suonaCarte = (tipo, n) => { if (!FERMO && !document.hidden) try { carte(tipo, n); } catch { /* senza audio si gioca lo stesso */ } };
const suona = suonaCarte;
const base = (i) => `translate(${(-i * 0.5).toFixed(1)}px, ${(-i * 1.2).toFixed(1)}px) rotate(0deg)`;
const retro = (h, C) => h('div', { class: 'dq-r' }, h('span', {}, C.ico), h('b', {}, '?!'));
const mazzo = (h, C, n) => h('div', { class: 'dq-mazzo' }, Array.from({ length: n }, (_, i) => h('div', { class: 'dq-m', style: `transform:${base(i)};z-index:${i}` }, retro(h, C))));
// mescolata all'americana: taglio il mazzo in due e le due metà si infilano una carta alla volta
async function mescola(m, giri = 2, zitto = false) { // zitto: la mescolata in attesa, che si ripete
  const suona = zitto ? () => {} : suonaCarte;
  let ord = [...m.children]; const n = ord.length, L = m.offsetWidth * 0.62;
  for (let g = 0; g < giri; g++) {
    const meta = Math.ceil(n / 2), sx = ord.slice(0, meta), dx = ord.slice(meta), via = (l, j) => `translate(${l * L}px, ${-j * 1.2}px) rotate(${l * 9}deg)`;
    suona('taglio'); await Promise.all([...sx.map((c, j) => muovi(c, [{ transform: c.style.transform }, { transform: via(-1, j) }], { duration: 300 })), ...dx.map((c, j) => muovi(c, [{ transform: c.style.transform }, { transform: `translate(${L * 0.5}px, ${-34 - j}px) rotate(5deg)` }, { transform: via(1, j) }], { duration: 340 }))]);
    const nuovo = []; for (let j = 0; j < meta; j++) { nuovo.push(sx[j]); if (dx[j]) nuovo.push(dx[j]); }
    nuovo.forEach((c, k) => { c.style.zIndex = k; });
    navigator.vibrate?.(Array.from({ length: 9 }, (_, i) => (i % 2 ? 30 : 6)));
    suona('mescola', n); await Promise.all(nuovo.map((c, k) => { const l = sx.includes(c) ? -1 : 1; return muovi(c, [{ transform: c.style.transform }, { transform: `translate(${l * L * 0.42}px, ${-24 - k}px) rotate(${l * -5}deg)`, offset: 0.55 }, { transform: base(k) }], { duration: 270, delay: k * 42, easing: 'ease-in-out' }); }));
    ord = nuovo;
  }
  suona('pareggia'); await muovi(m, [{ transform: 'none' }, { transform: 'translateY(-9px) scale(1.04)' }, { transform: 'none' }], { duration: 200 });
}
// le 5 carte di chi indovina: si aprono sul tavolo coperte, si scambiano di posto e tornano mazzo
async function scambia(m) {
  const c = [...m.children], n = c.length, passo = m.offsetWidth * 0.68, su = (p) => `translate(${(p - (n - 1) / 2) * passo}px, ${Math.abs(p - (n - 1) / 2) * 5}px) rotate(${(p - (n - 1) / 2) * 4}deg)`, posto = c.map((_, i) => i);
  suona('apri', n); await Promise.all(c.map((x, i) => muovi(x, [{ transform: x.style.transform }, { transform: su(i) }], { duration: 420, delay: i * 45 })));
  for (let g = 0; g < 5; g++) {
    const a = rnd(n); let b = rnd(n - 1); if (b >= a) b++; const pa = posto[a], pb = posto[b], arco = (x, da, al, v) => { x.style.zIndex = v > 0 ? 9 : 0; const mid = (da + al) / 2 - (n - 1) / 2; return muovi(x, [{ transform: su(da) }, { transform: `translate(${mid * passo}px, ${v * -38}px) rotate(${v * 7}deg) scale(${1 + v * 0.07})` }, { transform: su(al) }], { duration: 250, easing: 'ease-in-out' }); };
    navigator.vibrate?.(6); suona('scambia'); await Promise.all([arco(c[a], pa, pb, 1), arco(c[b], pb, pa, -1)]); posto[a] = pb; posto[b] = pa; c.forEach((x, i) => { x.style.zIndex = posto[i]; });
  }
  suona('apri', n); await Promise.all(c.map((x, i) => muovi(x, [{ transform: su(posto[i]) }, { transform: base(posto[i]) }], { duration: 330, delay: posto[i] * 30 })));
}
const MANO_D = '<svg class="dq-sm die" viewBox="0 0 130 175" preserveAspectRatio="none" aria-hidden="true"><path d="M40 175 L43 144 Q22 124 19 96 Q18 78 34 76 L100 90 Q122 96 125 116 Q126 134 98 147 L98 175Z" fill="#f0b05c"/><path d="M34 159 Q68 153 103 159 L106 176 L31 176Z" fill="var(--pc,#ff7a59)"/><path d="M34 161 Q68 155 103 161" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="2.600"/></svg>';
const MANO_A = '<svg class="dq-sm" viewBox="0 0 130 175" preserveAspectRatio="none" aria-hidden="true"><g fill="#000" opacity=".16"><rect x="10" y="80" width="13" height="10" rx="5"/><rect x="9" y="92" width="14.500" height="10.500" rx="5"/><rect x="9" y="104" width="14" height="10" rx="5"/><path d="M125 134 Q112 131 110 119 Q108 111 100 107 Q95 102 100 97 Q105 95 112 101 Z"/></g><g fill="#ffcf7d" stroke="#d99a45" stroke-width="1.100"><rect x="8" y="78" width="13" height="10" rx="5"/><rect x="6.500" y="90" width="15" height="10.500" rx="5.200"/><rect x="7" y="102.500" width="14" height="10" rx="5"/><rect x="9" y="114" width="12" height="9" rx="4.500"/><path d="M127 126 Q127 110 117 101 L108 94 Q102 90 98.500 94.500 Q96 99 101 103 L107 108 Q112 113 112 122 Q112 131 119 133 Q126 133 127 126Z"/></g><path d="M100.500 94.500 Q103.500 92.500 107 95.500 L103.500 99.500 Q99.500 97.500 100.500 94.500Z" fill="#ffeccb"/></svg>';
function inMano(ctx, C, testo, sotto, coperta) {
  const { h } = ctx, el = h('div', { class: 'dq-mano' + (coperta ? ' coperta' : ''), style: `--pc:${ctx.person(ctx.me).color || '#ff7a59'}` });
  el.insertAdjacentHTML('beforeend', MANO_D);
  el.append(h('div', { class: 'dq-c' }, h('div', { class: 'dq-ci' }, retro(h, C), h('div', { class: 'dq-f' }, h('small', {}, `${C.ico} ${C.nome}`), h('b', {}, testo), h('i', {}, sotto)))));
  el.insertAdjacentHTML('beforeend', MANO_A); return el;
}
// il tavolo: mazzo al centro; col tap la prima carta vola in mano e si gira
function tavolo(ctx, C, { n, testo, sotto, chiave, mischia, piccolo }) {
  const { h } = ctx, u = ctx.ui, st = u['t' + chiave] ||= {}, m = mazzo(h, C, n), t = h('div', { class: 'dq-tav' + (piccolo ? ' pic' : '') + (st.pescata ? ' mano' : ''), style: `--dc:${C.col}` }), dito = h('p', { class: 'dq-dito' }, '👆 Tocca il mazzo e pesca');
  const b = h('button', { class: 'dq-mb', 'aria-label': 'Pesca una carta dal mazzo', onclick: async () => {
    if (u.anima || st.pescata || !n) return; u.anima = true; navigator.vibrate?.(14); dito.remove(); b.classList.remove('pronto');
    suona('pesca'); const sopra = m.lastElementChild, da = sopra.getBoundingClientRect(), mn = inMano(ctx, C, testo, sotto, true), c = mn.querySelector('.dq-c'), ci = mn.querySelector('.dq-ci'); t.append(mn);
    const a = c.getBoundingClientRect(), dx = da.left + da.width / 2 - a.left - a.width / 2, dy = da.top + da.height / 2 - a.top - a.height / 2, k = da.width / a.width; sopra.style.visibility = 'hidden'; t.classList.add('mano');
    const mani = [...mn.querySelectorAll('.dq-sm')]; mani.forEach((x) => muovi(x, [{ transform: 'translateY(130%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 430, delay: 160 }));
    await muovi(c, [{ transform: `translate(${dx}px, ${dy}px) scale(${k})` }, { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 46}px) scale(${(k + 1) / 2}) rotate(-7deg)`, offset: 0.45 }, { transform: 'translate(0px, 0px) scale(1) rotate(0deg)' }], { duration: 560 });
    navigator.vibrate?.(10); suona('gira'); await muovi(ci, [{ transform: 'rotateY(0deg) scale(1)' }, { transform: 'rotateY(90deg) scale(1.09)' }, { transform: 'rotateY(180deg) scale(1)' }], { duration: 620, easing: 'ease-in-out' });
    st.pescata = true; u.anima = false; ctx.rerender();
  } }, m);
  t.append(b); if (st.pescata) { m.lastElementChild?.remove(); t.append(inMano(ctx, C, testo, sotto)); } else if (st.pronto || !mischia) { b.classList.add('pronto'); t.append(dito); }
  else if (!u.anima) { u.anima = true; (async () => {
    await dormi(60); while (t.isConnected && document.querySelector('.bg-passa')) await dormi(120); // aspetto che si tolga «passa il telefono»
    if (t.isConnected) { await dormi(200); await mischia(m); st.pronto = true; } u.anima = false; if (t.isConnected) ctx.rerender();
  })(); }
  return { el: t, pescata: !!st.pescata, async posa(dest) { // la carta in mano vola sullo scalino
    const mn = t.querySelector('.dq-mano'), c = mn?.querySelector('.dq-c'); if (!c) return; const a = c.getBoundingClientRect(), d = dest.getBoundingClientRect();
    mn.querySelectorAll('.dq-sm').forEach((x) => muovi(x, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(24%)', opacity: 0 }], { duration: 170 })); mn.style.zIndex = 9; t.classList.add('vola'); suona('posa');
    await muovi(c, [{ transform: 'none', opacity: 1 }, { transform: `translate(${(d.left + d.width / 2 - a.left - a.width / 2) * 0.6}px, ${(d.top + d.height / 2 - a.top - a.height / 2) * 0.5}px) scale(.62) rotate(5deg)`, opacity: 1, offset: 0.55 }, { transform: `translate(${d.left + d.width / 2 - a.left - a.width / 2}px, ${d.top + d.height / 2 - a.top - a.height / 2}px) scale(.24) rotate(0deg)`, opacity: 0.2 }], { duration: 430 });
  } };
}

/* ---------- pezzi della schermata ---------- */
const fumetto = (ctx, p, t) => ctx.h('div', { class: 'dq-fum' }, ctx.avatarEl(ctx.person(p), 'sm'), ctx.h('div', {}, ctx.h('small', {}, ctx.person(p).username), ctx.h('b', {}, t || '😶 (niente)')));
const nomeR = (ctx, s, v) => (typeof v === 'string' && v.startsWith('@') ? ctx.person(v.slice(1)).username : v); // risposta «uno di voi»: salvo l'id
function risultato(ctx, u) {
  const { h } = ctx, C = CAT[u.cat], frase = !u.posti ? 'Turno saltato' : ['Gelo totale! 🧊', 'Freschetto… 🌬️', 'Mah, tiepido 🌤️', 'Bravo, caldo! ☀️', 'FOGO! Preciso! 🔥'][u.punti];
  return h('div', { class: 'dq-ris' + (u.punti === 4 ? ' fogo' : '') }, h('small', {}, `Giro ${u.n} · indovinava ${ctx.person(u.capo).username}`), h('h3', {}, frase),
    h('div', { class: 'dq-vera', style: `--dc:${C.col}` }, h('span', {}, C.ico), h('b', {}, testoD(u.cat, u.vera))),
    h('div', { class: 'dq-fums' }, Object.entries(u.risp).filter(([, v]) => v).map(([p, v]) => fumetto(ctx, p, nomeR(ctx, null, v)))),
    h('div', { class: 'dq-pt' }, `+${u.punti} a ${ctx.person(u.capo).username}`, u.bene ? h('i', {}, '+1 a chi ha risposto') : null));
}
function classifica(ctx, s) {
  const P = [...ctx.g.players].sort((a, b) => (s.punti[b] || 0) - (s.punti[a] || 0));
  return ctx.h('div', { class: 'dq-clas' }, P.map((p, i) => ctx.h('div', {}, ctx.h('i', {}, ['🥇', '🥈', '🥉'][i] || `${i + 1}`), ctx.avatarEl(ctx.person(p), 'sm'), ctx.h('b', {}, ctx.person(p).username), ctx.h('span', {}, `${s.punti[p] || 0} pt`))));
}

const visto = new Map();
function view(el, ctx) {
  const { h } = ctx, g = ctx.g, s = g.state, me = ctx.me, io = g.players.includes(me) && !fuori(s).includes(me), nm = (p) => ctx.person(p).username, box = h('div', { class: 'dq' });
  if (ctx.ui.anima && g.status === 'in_corso' && el.firstElementChild?.classList.contains('dq')) return; // le carte si stanno muovendo: ridisegno appena si fermano
  // suoni per chi guarda: risposta arrivata, com'è andata, vittoria (la prima volta che apro la partita sto zitto)
  { const v = visto.get(g.id), ora = { giro: s.ultima?.n || 0, nr: s.fase === 'rispondi' ? Object.keys(s.risp).length : 0, fine: g.status === 'finita' }; visto.set(g.id, ora);
    if (v) { if (ora.fine && !v.fine) setTimeout(() => suona('vittoria'), v.giro !== ora.giro ? 1500 : 0); if (ora.giro !== v.giro && s.ultima?.posti) suona('esito', s.ultima.punti); else if (!ctx.local && ora.nr > v.nr) suona('pop'); } }
  el.replaceChildren(box); const C = s.cat ? CAT[s.cat] : null;
  if (g.status === 'finita' || s.fase === 'fine') {
    if (s.ultima) box.append(risultato(ctx, s.ultima));
    box.append(classifica(ctx, s), h('details', { class: 'dq-storia' }, h('summary', {}, '📖 Rileggi tutte le risposte'), (s.storia || []).map((x) => h('div', {}, h('b', {}, `${CAT[x.cat].ico} ${testoD(x.cat, x.vera)}`), h('p', {}, Object.entries(x.risp).filter(([, v]) => v).map(([p, v]) => `${nm(p)}: ${nomeR(ctx, s, v)}`).join(' · ') || 'Nessuna risposta')))));
    return;
  }
  if (g.status !== 'in_corso') { box.append(h('div', { class: 'dq-att' }, h('div', { class: 'dq-faccia' }, '🗯️'), h('p', {}, 'Appena siete pronti si comincia!'))); return; }
  const capoIo = s.capo === me;
  box.append(h('div', { class: 'dq-giro' }, h('span', {}, `Giro ${s.giro} di ${s.tot}`), C ? h('span', { class: 'dq-cat', style: `--dc:${C.col}` }, `${C.ico} ${C.nome}`) : null));
  if (s.fase === 'categoria') {
    if (s.ultima) box.append(risultato(ctx, s.ultima));
    if (!capoIo) { box.append(h('div', { class: 'dq-att' }, ctx.avatarEl(ctx.person(s.capo), 'big'), h('p', {}, `Adesso indovina ${nm(s.capo)}: sta scegliendo la categoria…`)), classifica(ctx, s)); return; }
    box.append(h('h3', { class: 'dq-tit' }, '🕵️ Indovini tu! Scegli un mazzo'), h('div', { class: 'dq-cats' }, Object.entries(CAT).map(([k, c]) => h('button', { style: `--dc:${c.col}`, onclick: async (e) => {
      if (ctx.ui.busy) return; ctx.ui.busy = true; const bt = e.currentTarget; bt.classList.add('ok'); bt.parentNode.classList.add('scelto'); suona('pesca'); navigator.vibrate?.(12); await dormi(FERMO ? 0 : 420);
      const { n, turno } = preparaGiro(ctx.g.state, k, ctx.g.players); n.log.push(`${nm(me)} sceglie ${c.ico} ${c.nome}.`); await ctx.move(n, turno); ctx.ui.busy = false;
    } }, mazzo(h, c, 5), h('b', {}, c.nome)))));
    return;
  }
  if (s.fase === 'rispondi') {
    const manca = mancano(s, g.players), dato = Object.keys(s.risp).length, tot = chiRisponde(s, g.players).length;
    if (capoIo) { box.append(h('div', { class: 'dq-att' }, h('div', { class: 'dq-faccia pic' }, '🙈'), h('h3', {}, 'Non guardare!'), h('p', {}, `Gli altri stanno leggendo la domanda e rispondono (${dato} su ${tot}). Poi tocca a te capire cos'era.`)));
      const m = mazzo(h, C, 14); box.append(h('div', { class: 'dq-tav', style: `--dc:${C.col}` }, h('div', { class: 'dq-mb' }, m))); if (!FERMO) (async () => { await dormi(700); while (m.isConnected) { if (!document.hidden && !document.querySelector('.bg-passa')) await mescola(m, 1, true); await dormi(1500); } })(); return; }
    const tocca = io && manca.includes(me), T = tocca ? tavolo(ctx, C, { n: 14, testo: testoD(s.cat, s.vera), sotto: `Shhh! ${nm(s.capo)} non la deve sapere`, chiave: 'r' + s.giro, mischia: (m) => mescola(m, 2) }) : null;
    if (T) { box.append(T.el); if (!T.pescata) { box.append(h('p', { class: 'dq-nota' }, `Indovina ${nm(s.capo)}: pesca la domanda senza fargliela vedere!`)); return; } }
    else box.append(h('div', { class: 'dq-carta', style: `--dc:${C.col}` }, h('small', {}, 'La domanda è'), h('b', {}, testoD(s.cat, s.vera)), h('i', {}, `Shhh! ${nm(s.capo)} non la deve sapere`)));
    if (!io || !manca.includes(me)) {
      box.append(!io ? '' : h('div', { class: 'dq-fums' }, fumetto(ctx, me, nomeR(ctx, s, s.risp[me]))), h('p', { class: 'dq-nota' }, `⏳ ${manca.length > 1 ? 'Mancano' : 'Manca'} ${manca.map(nm).join(', ')}`)); return;
    }
    if (ctx.local && ctx.g.turn !== me) return;
    const manda = async (t) => { t = String(t ?? '').trim().slice(0, 60); if (!t || ctx.ui.busy) return; ctx.ui.busy = true; navigator.vibrate?.(12); ctx.ui.bozza = ''; const { error } = await ctx.rpc('domanda_rispondi', { p_game: ctx.g.id, p_testo: t }); ctx.ui.busy = false; if (error) ctx.toast(ctx.errMsg(error)); if (!ctx.local) ctx.reload(); };
    if (C.tipo === 'gente') box.append(h('div', { class: 'dq-opz gente' }, g.players.filter((p) => !fuori(s).includes(p)).map((p) => h('button', { onclick: () => manda('@' + p) }, ctx.avatarEl(ctx.person(p), 'sm'), nm(p)))));
    else if (C.tipo === 'numeri') box.append(h('div', { class: 'dq-opz num' }, Array.from({ length: 11 }, (_, i) => h('button', { onclick: () => manda(i) }, i))));
    else { const inp = h('input', { maxlength: 60, placeholder: 'Scrivi la tua risposta…', value: ctx.ui.bozza || '', enterkeyhint: 'send', oninput: (e) => { ctx.ui.bozza = e.target.value; }, onkeydown: (e) => { if (e.key === 'Enter') manda(inp.value); } });
      box.append(h('div', { class: 'dq-scrivi' }, inp, h('button', { class: 'btn', onclick: () => manda(inp.value) }, 'Rispondo'))); if (ctx.ui.fuoco) { inp.focus(); inp.setSelectionRange(99, 99); } inp.onfocus = () => { ctx.ui.fuoco = true; }; inp.onblur = () => { if (inp.isConnected) ctx.ui.fuoco = false; }; }
    box.append(h('p', { class: 'dq-nota' }, `${C.aiuto}. Rispondi sincero: se ${nm(s.capo)} indovina bene prendi un punto anche tu!`));
    return;
  }
  // fase «ordina»: le domande si scoprono una alla volta e si mettono sul termometro
  const risp = Object.entries(s.risp).filter(([, v]) => v);
  box.append(h('div', { class: 'dq-fums fitte' }, risp.length ? risp.map(([p, v]) => fumetto(ctx, p, nomeR(ctx, s, v))) : h('p', { class: 'dq-nota' }, 'Nessuno ha risposto: vai a fortuna!')));
  if (!capoIo) { box.append(h('div', { class: 'dq-carta', style: `--dc:${C.col}` }, h('small', {}, 'La domanda vera'), h('b', {}, testoD(s.cat, s.vera))), h('p', { class: 'dq-nota' }, `🕵️ ${nm(s.capo)} sta cercando di capire qual era…`)); return; }
  const chiave = `domanda-${g.id}`; // le domande già messe restano messe anche se si ricarica la pagina
  if (!ctx.ui['p' + s.giro]) { let v = null; try { v = JSON.parse(localStorage.getItem(chiave)); } catch {} ctx.ui['p' + s.giro] = v?.giro === s.giro && v.vera === s.vera ? v.posti : [null, null, null, null, null]; }
  const posti = ctx.ui['p' + s.giro], fatte = posti.filter((x) => x != null).length, ora = s.carte[fatte];
  const svela = async () => { const r = chiudiGiro(ctx.g.state, ctx.g.players, posti); if (await passaOltre(ctx, r, `${nm(me)} fa ${r.n.ultima.punti} punti: la domanda era «${testoD(r.n.ultima.cat, r.n.ultima.vera)}»`)) try { localStorage.removeItem(chiave); } catch {} };
  if (fatte >= 5 && !ctx.ui.busy) box.append(h('button', { class: 'btn block', onclick: async () => { if (ctx.ui.busy) return; ctx.ui.busy = true; await svela(); ctx.ui.busy = false; } }, '🥁 Vediamo com\'è andata'));
  const T = fatte < 5 ? tavolo(ctx, C, { n: 5 - fatte, testo: testoD(s.cat, ora), sotto: `Carta ${fatte + 1} di 5`, chiave: `o${s.giro}-${fatte}`, mischia: fatte ? null : scambia, piccolo: true }) : null; if (T) box.append(T.el);
  box.append(h('div', { class: 'dq-term' + (ctx.ui.svelo ? ' svelo' : fatte >= 5 ? ' attesa' : T?.pescata ? '' : ' ferma') }, SCALA.map(([ico, nome, pt]) => h('button', { class: `s${pt}` + (posti[pt] != null ? ' piena' : '') + (ctx.ui.svelo && posti[pt] === s.vera ? ' vera' : ''), disabled: posti[pt] != null || !T?.pescata, onclick: async (e) => {
    const u = ctx.ui; if (u.busy || u.anima || posti[pt] != null) return; u.anima = true; await T.posa(e.currentTarget); u.anima = false; posti[pt] = ora; navigator.vibrate?.(15); try { localStorage.setItem(chiave, JSON.stringify({ giro: s.giro, vera: s.vera, posti })); } catch {}
    if (posti.filter((x) => x != null).length < 5) return ctx.rerender();
    ctx.ui.busy = true; ctx.rerender(); suona('rullo'); await dormi(1000);
    const p = posti.indexOf(s.vera); ctx.ui.svelo = true; ctx.rerender(); suona('esito', p); navigator.vibrate?.(p >= 3 ? [30, 40, 30, 40, 80] : 40); await dormi(2100);
    visto.set(g.id, { ...visto.get(g.id), giro: s.giro }); await svela(); ctx.ui.busy = false;
  } }, h('span', {}, ico), h('div', {}, posti[pt] != null ? h('b', {}, testoD(s.cat, posti[pt])) : h('em', {}, nome)), h('i', {}, `${pt}`))).reverse()),
  h('p', { class: 'dq-nota' }, ctx.ui.svelo ? `La domanda vera era questa: +${posti.indexOf(s.vera)}!` : fatte >= 5 ? '🥁 Vediamo…' : T.pescata ? 'Può essere questa? Tocca lo scalino dove metterla: poi non si sposta più.' : 'Pesca la prossima carta dal mazzo.'));
}

const G = {
  kind: 'domanda', name: 'Ma che domanda xe?', emoji: '🗯️', min: 3, max: 8, passaSempre: true,
  desc: 'Tu vedi solo le risposte dei tuoi amici: riesci a capire qual era la domanda? Da 3 a 8, a turni o tutti su un telefono.',
  options: [{ key: 'giri', label: '🔁 Quante volte indovina ognuno', def: 1, choices: [[1, '1 volta'], [2, '2 volte'], [3, '3 volte']] }],
  rules: ['🕵️ A ogni giro uno indovina: sceglie la categoria e non vede la domanda.', '🗯️ Gli altri leggono tutti la stessa domanda e rispondono sinceri.', '🌡️ Chi indovina legge le risposte e scopre 5 domande, una alla volta: ognuna va sul termometro, da 🧊 Gelo (0) a 🔥 Fogo (4). Una volta messa non si sposta!', '⭐ Prende i punti dello scalino dov\'è finita la domanda vera.', '🤝 Se fa 3 o 4 punti, prende 1 punto anche chi ha risposto: dire bugie non conviene.', '🏆 Alla fine vince chi ha più punti.'],
  initialState: (players, o = {}) => ({ fase: 'categoria', giro: 1, tot: players.length * (o.giri || 1), capo: players[0], cat: null, carte: null, vera: null, risp: {}, punti: Object.fromEntries(players.map((p) => [p, 0])), usate: {}, storia: [], log: ['Si comincia: occhio alle domande!'] }),
  view,
  badge: (s, p) => { const e = document.createElement('small'); e.textContent = `${s.punti?.[p] || 0} pt`; return e; },
  skip(s, ctx) { // tempo scaduto
    const P = ctx.g.players;
    if (s.fase === 'categoria') { const k = Object.keys(CAT), r = preparaGiro(s, k[rnd(k.length)], P); return { state: r.n, turn: r.turno }; }
    if (s.fase === 'rispondi') { const n = clone(s); if (ctx.g.turn !== n.capo) n.risp[ctx.g.turn] = ''; const m = mancano(n, P)[0]; if (!m) n.fase = 'ordina'; return { state: n, turn: m || n.capo }; }
    const { n, fine } = chiudiGiro(s, P, null); if (fine) { n.tot++; n.capo = dopo(n, P, n.capo); } return { state: n, turn: n.capo };
  },
  abbandona(n, chi, g) {
    const P = g.players;
    if (n.capo === chi) { n.capo = g.turn && g.turn !== chi ? g.turn : dopo(n, P, chi); n.fase = 'categoria'; n.risp = {}; n.carte = n.vera = n.cat = null; return { state: n, turn: n.capo }; }
    if (n.fase === 'rispondi') { delete n.risp[chi]; const m = mancano(n, P)[0]; if (!m) n.fase = 'ordina'; return { state: n, turn: g.turn === chi ? m || n.capo : g.turn }; }
    return { state: n };
  },
  // tutti su un telefono: la risposta la registra lo stato in memoria
  local: {
    async domanda_rispondi(local, actor, { p_testo }) {
      const g = local.g, s = g.state; if (s.fase !== 'rispondi' || actor === s.capo || actor in s.risp) throw new Error('Non tocca a te');
      s.risp[actor] = p_testo; const m = mancano(s, g.players)[0]; if (!m) s.fase = 'ordina'; g.turn = m || s.capo; g.version++;
    },
  },
};
export default G;

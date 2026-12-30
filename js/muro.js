// 🌀 Il Muro: si scorre in verticale come i video, una schermata alla volta.
// Mescola le cose vere della cerchia (record, trofei, campioni, foto, sfide di oggi, borgo)
// con contenuti che non finiscono mai (quiz lampo, anagrammi, "chi è più probabile che…").
import { CHI } from './muro-dati.js?v=266';
import { cardCoppaAttiva, cardCoppaFinita } from './coppa.js?v=266';
import { cardAstroAggiornato, cardTesseratoAggiornato, cardGrottaTimavo, cardPonziCustom, cardTopoliniCandy, cardColibri } from './muro-astro.js?v=266';
import { TAPPE, DORSI } from './mahjong-viaggio.js?v=266';
import { nuovaDomanda, PAROLE_LAMPO } from './muro-lampo.js?v=266';
import { suono, musicaPer, fermaMusica, sblocca, setMuto, eMuto, acceso } from './muro-audio.js?v=266';
import { TROFEI, CAMPIONI, FX, CAMPIONE_FX } from './look.js?v=266';
let D = null;
let fissi = null;
const VIDEO = { domanda: ['domanda', 'Vedi solo le risposte degli amici: qual era la domanda?'] }; // giochi col filmato: img/<nome>.mp4 e .jpg
const conFilm = (k = '') => k.startsWith('novita:') && !!VIDEO[k.split(':')[1]];
const NOTIZIA = /^(nz|notizie|dici):/; // 📰 sulle notizie silenzio: possono essere brutte (Kamy, 26 dic)
const musicaCard = (k = '') => (conFilm(k) || NOTIZIA.test(k) ? fermaMusica() : musicaPer(k)); // il filmato ha la sua colonna sonora
export function initMuro(deps) { D = deps; }

const SCENE = {
  mahjong: ['radial-gradient(circle at 50% 30%,#3fae86,#0b3a2b 75%)', ['🀄', '🌸', '🎋', '🀄'], 'drift'],
  travasi: ['linear-gradient(160deg,#6a5cff,#2a2550)', ['🧪', '💧', '✨', '⚗️'], 'up'],
  viti: ['linear-gradient(160deg,#7d8fb3,#34405a)', ['🔩', '🪛', '⚙️', '🧰'], 'drift'],
  founder: ['linear-gradient(160deg,#ffd6a5,#ffadad 50%,#bdb2ff)', ['🔎', '✕', '😀', '🙂', '😎'], 'drift'],
  blocchi: ['radial-gradient(circle at 50% 20%,#6a5cff,#1a1450 70%)', ['🟥', '🟧', '🟨', '🟩', '🟦', '🟪'], 'down'],
  palline: ['linear-gradient(180deg,#bfeaff,#2f8fc4)', ['🫧', '🫧', '🫧', '🍊', '🍒', '🍋', '🫐', '🐠'], 'up'],
  astro: ['radial-gradient(circle at 50% 30%,#3b2a8a,#0c0626 70%)', ['⭐', '✨', '☄️', '🛸', '⭐'], 'down'],
  grotta: ['radial-gradient(circle at 50% 40%,#5a3a8a,#140a20 75%)', ['🦇', '🦇', '💎', '🔥', '🕸️'], 'drift'],
  topolini: ['linear-gradient(180deg,#ffe0ec,#ffb58a)', ['🧀', '🐭', '🧀', '🍰', '🐭'], 'side'],
  bus: ['linear-gradient(180deg,#fff3c4,#ffb627)', ['🚌', '🚏', '🚌', '🧳'], 'side'],
  parole: ['linear-gradient(180deg,#e6f7d9,#5fae55)', ['🔤', '🅰️', '🅱️', '🔠', '✏️'], 'down'],
  'parola-inf-5': ['linear-gradient(180deg,#efe3ff,#7b5bd0)', ['♾️', '🔤', '✨', '🔠'], 'down'],
  borgo: ['linear-gradient(180deg,#9fd8f7 0%,#d7eefa 52%,#4aa3d8 53%,#1f6aa0 100%)', ['⛵', '🐦', '☁️', '🏘️', '⛵'], 'side'],
  trofeo: ['radial-gradient(circle at 50% 40%,#fff6c9,#f2994a 80%)', ['✨', '⭐', '🎉', '🏆'], 'up'],
  campione: ['radial-gradient(circle at 50% 40%,#fff1b8,#c78b10 85%)', ['👑', '✨', '⭐', '🎊'], 'up'],
  quiz: ['linear-gradient(160deg,#8e7cc3,#4fb3d9)', ['❓', '💡', '✨', '🧠'], 'drift'],
  ana: ['linear-gradient(160deg,#ff9a76,#ffcf71)', ['🔤', '✏️', '🔠'], 'drift'],
  chi: ['linear-gradient(160deg,#ff6fa8,#ffb347)', ['🤔', '👀', '😂', '🫵'], 'drift'],
  oggi: ['linear-gradient(160deg,#7cc576,#3a9ad0)', ['✅', '🗓️', '⭐', '🧩', '🔢'], 'up'],
  foto: ['#111', [], 'up'],
  argomento: ['linear-gradient(160deg,#ff7a59,#ffb347)', ['🔥', '💬', '🗣️'], 'up'],
};
const PROG = [['travasi', '🧪', 'Travasi', 'travasi', (l) => `livello ${l}`], ['viti', '🔩', 'Svitati!', 'viti', (l) => `livello ${l}`], ['mahjong', '🀄', 'Tesserato', 'mahjong', (l) => `livello ${l}`], ['founder', '🔎', 'Friend Founder', 'founder', (l) => `livello ${l}`], ['blocchi', '🟦', 'Blocchi 8×8', 'blocchi', (l) => `${l.toLocaleString('it-IT')} punti`], ['palline', '🐠', "Palline d'acquario", 'palline', (l) => `${l.toLocaleString('it-IT')} punti`], ['astro', '🚀', 'Astro Assalto', 'astro', (l) => `${l.toLocaleString('it-IT')} punti`],
  ['grotta', '🔫', 'Grotta dei Proiettili', 'grotta', (l) => `${l.toLocaleString('it-IT')} punti`], ['topolini', '🐭', 'Topolini Golosi', 'topolini', (l) => `livello ${l}`],
  ['bus', '🚌', 'Ingorgo di Bus', 'bus', (l) => `livello ${l}`], ['parole', '🔤', 'Parole a Tessere', 'tessere', (l) => `livello ${l}`], ['parola-inf-5', '♾️', 'Parola infinita', 'parola-inf', (l) => `${l} parole di fila`]];
const DAILY = [['parola', '🔤', 'Parola', 'parola'], ['sudoku', '🔢', 'Sudoku', 'sudoku-oggi'], ['puzzle', '🧩', 'Puzzle', 'puzzle-oggi'], ['ponti', '🌉', 'Ponti', 'ponti-oggi'], ['riflessi', '⚡', 'Riflessi', 'riflessi']];
const REACT = ['❤️', '🔥', '😂', '👏'];
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const seeded = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296); };

export async function openMuro(root) {
  const { h, S, sb } = D, me = S.me.id, circle = S.circleId, ids = [...S.members.keys()], others = ids.filter((x) => x !== me);
  const wall = h('div', { class: 'muro' }), sentinel = h('div', { class: 'mc-sent' });
  // 🎵 audio del Muro: il primo tocco sblocca i suoni; il tasto 🔊/🔇 li spegne (Kamy, 21 dic)
  const audioBtn = h('button', { class: 'mc-audio', 'aria-label': 'Suoni del Muro', onclick: (e) => { e.stopPropagation(); setMuto(!eMuto()); audioBtn.textContent = eMuto() ? '🔇' : '🔊'; dispatchEvent(new Event('muro-audio')); if (!eMuto()) musicaCard(wall.querySelector('.mc.live')?.dataset.k); } }, eMuto() ? '🔇' : '🔊');
  root.append(wall, audioBtn);
  // il telefono dà il permesso di suonare solo quando il dito si ALZA da un tocco (non mentre scorri): provo a ogni tocco finché suona davvero (26 dic)
  const TOCCHI = ['pointerup', 'touchend', 'click'];
  const sveglia = (e) => { if (eMuto() || !wall.isConnected || e.target.closest?.('.mc-audio')) return; if (acceso()) { TOCCHI.forEach((t) => document.removeEventListener(t, sveglia, true)); return; } sblocca(); musicaCard(wall.querySelector('.mc.live')?.dataset.k); setTimeout(() => dispatchEvent(new Event('muro-audio')), 150); };
  TOCCHI.forEach((t) => document.addEventListener(t, sveglia, { capture: true, passive: true }));
  setTimeout(() => D.accessi?.(), 700); // 📅 pop-up del calendario degli accessi, davanti al Muro
  wall.append(h('div', { class: 'mc mc-load' }, h('div', { class: 'mc-in' }, h('div', { class: 'mc-spin' }, '🌀'), h('p', {}, 'Preparo il Muro…'))));
  const react = new Map(); // card -> [{user_id, emoji}]
  const keys = [];
  const today = D.todayRome();

  // ───── dati veri della cerchia
  const since = new Date(Date.now() - 14 * 864e5).toISOString();
  // questi cambiano piano: se torno sul Muro entro un minuto uso quelli di prima (erano 8 richieste a ogni apertura)
  const chiaveM = `${circle}|${me}|${today}|${ids.length}`;
  if (fissi?.k !== chiaveM || Date.now() - fissi.t > 60e3) { const f = { k: chiaveM, t: Date.now(), p: Promise.all([
    sb.from('game_progress').select('user_id,game,level,updated_at').in('game', PROG.map((p) => p[0])).in('user_id', ids).then((r) => r.data || []),
    sb.from('game_scores').select('user_id,game,score').eq('day', today).in('user_id', ids).then((r) => r.data || []),
    sb.from('trofei').select('user_id,trofeo,tier,earned_at').in('user_id', ids).gte('earned_at', since).order('earned_at', { ascending: false }).limit(20).then((r) => r.data || []),
    sb.from('posts').select('id,user_id,body,image_path,day').eq('circle_id', circle).order('day', { ascending: false }).limit(15).then((r) => r.data || []),
    sb.from('borgo_rioni').select('user_id,name,lots').in('user_id', ids).then((r) => r.data || []),
    sb.from('borgo_buildings').select('user_id,kind,level').in('user_id', ids).then((r) => r.data || []),
    sb.from('game_plays').select('game,user_id,n').or(`user_id.eq.${me},circle_id.eq.${circle}`).then((r) => r.data || []),
    sb.from('muro_react').select('card,user_id').eq('circle_id', circle).limit(3000).then((r) => r.data || []),
  ]) }; fissi = f; f.p.then((x) => { if (!x.some((y) => y.length) && fissi === f) fissi = null; }, () => { if (fissi === f) fissi = null; }); } // senza rete non ricordo il vuoto
  const [[prog, scores, trof, posts, rioni, blds, plays, popolari], votes, NZ, sfide] = await Promise.all([fissi.p,
    sb.from('muro_voti').select('card,user_id,choice').eq('circle_id', circle).like('card', `chi:${today}:%`).then((r) => r.data || []),
    Promise.resolve(D.notizie?.()).catch(() => []).then((x) => x || []),
    // 📣 sfide aperte pubblicate nel Muro: prima di tutto, in ordine di pubblicazione
    Promise.all([sb.from('board_games').select('id,kind,created_by,players,max_players,min_players,invito_scade,state,created_at').eq('circle_id', circle).eq('status', 'invito').eq('aperta', true).eq('nel_muro', true).then((r) => r.data || []),
      sb.from('chess_games').select('*').eq('circle_id', circle).eq('status', 'invito').eq('aperta', true).eq('nel_muro', true).then((r) => (r.data || []).map(daScacchi))])
      .then(([a, b]) => [...a, ...b].sort((x, y) => new Date(x.created_at) - new Date(y.created_at))),
  ]);
  const real = [];
  let scrignoAperto = false, scrignoMesso = false;
  try { const { data: mv } = await sb.rpc('muro_visto'); scrignoAperto = !!mv?.scrigno_aperto; } catch {}
  // 👑 campioni
  (S.campioni || []).forEach((c) => real.push({ w: 90, k: `camp:${S.campWeek}:${c.cat}`, make: () => cardCampione(c) }));
  // 🏆 trofei appena vinti
  trof.filter((t) => t.tier >= 2 || t.user_id !== me).forEach((t) => real.push({ w: 70 + t.tier * 5, k: `tr:${t.user_id}:${t.trofeo}:${t.tier}`, make: () => cardTrofeo(t) }));
  // 🥇 primi in classifica (il record attuale è una card: se qualcuno lo batte, la card è nuova)
  PROG.forEach((p) => { const rows = prog.filter((r) => r.game === p[0] && r.level > 0).sort((a, b) => b.level - a.level); if (rows.length) real.push({ w: 60 + (Date.now() - new Date(rows[0].updated_at) < 3 * 864e5 ? 25 : 0), k: `top:${p[0]}:${rows[0].user_id}:${rows[0].level}`, make: () => cardTop(p, rows) }); });
  // 📸 foto e argomenti
  posts.forEach((p, i) => real.push({ w: 75 - i * 4, k: `post:${p.id}`, make: () => (p.image_path ? cardFoto(p) : cardArgomento(p)) }));
  // 🗓️ sfide di oggi
  if (scores.length) real.push({ w: 80, k: `oggi:${today}`, make: () => cardOggi(scores) });
  // 🥊 «la batti?»: un amico ha già fatto la sfida di oggi e io no
  { const fatti = new Set(scores.filter((x) => x.user_id === me).map((x) => x.game)), usati = new Set();
    shuffle(scores.filter((x) => x.user_id !== me && !fatti.has(x.game))).forEach((x) => { if (usati.has(x.game) || usati.size >= 3) return; usati.add(x.game); real.push({ w: 88, k: `batti:${today}:${x.game}:${x.user_id}`, make: () => cardBatti(x) }); }); }
  // 🏘️ il rione più grande
  if (rioni.length) real.push({ w: 50, k: `borgo:${today}`, make: () => cardBorgo(rioni, blds) });
  const visti = new Set(JSON.parse(localStorage.getItem('muro-visti') || '[]'));
  D.gameCatalog().filter((g) => VIDEO[g.id] && g.nuovo && Date.now() - new Date(g.nuovo) < 14 * 864e5 && visti.has(`novita:${g.id}`)).forEach((g) => real.push({ w: 110, k: `novita:${g.id}`, make: () => cardNovita(g) })); // il filmato resta in giro due settimane
  real.forEach((r) => { if (visti.has(r.k)) r.w -= 60; }); // le novità prima, quello che hai già visto dopo
  // 🔥 le card più votate tornano più spesso a chi non le ha ancora votate (chi l'ha già fatto le vede meno)
  const nVoti = new Map(), mieVoti = new Set();
  popolari.forEach((x) => { nVoti.set(x.card, (nVoti.get(x.card) || 0) + 1); if (x.user_id === me) mieVoti.add(x.card); });
  real.forEach((r) => { const n = nVoti.get(r.k) || 0; if (!n) return; if (mieVoti.has(r.k)) r.w -= 15; else r.w += Math.min(50, 10 + n * 10); });
  real.sort((a, b) => b.w - a.w + (Math.random() - 0.5) * 20);
  // ✨ giochi nuovi: escono per primi finché non li hai visti
  const novita = D.gameCatalog().filter((g) => g.nuovo && Date.now() - new Date(g.nuovo) < 21 * 864e5 && !visti.has(`novita:${g.id}`)).sort((a, b) => new Date(b.nuovo) - new Date(a.nuovo)).map((g) => ({ w: 999, k: `novita:${g.id}`, make: () => (g.id === 'colibri' ? cardColibri({ h, shell, D }) : cardNovita(g)) }));
  // 🛠️ giochi aggiornati: come le novità, in cima per 14 giorni finché non li hai visti
  const AGG = [{ k: 'agg:topolini-candy', da: '2026-12-17', make: () => cardTopoliniCandy({ h, shell, D }) }, { k: 'agg:ponzi-custom', da: '2026-12-17', make: () => cardPonziCustom({ h, shell, D }) }, { k: 'agg:grotta-timavo', da: '2026-12-17', make: () => cardGrottaTimavo({ h, shell, D }) }, { k: 'agg:astro-missioni', da: '2026-12-15', make: () => cardAstroAggiornato({ h, shell, D }) },
    { k: 'agg:tesserato-viaggio', da: '2026-12-15', make: () => cardTesseratoAggiornato({ h, shell, D, TAPPE, DORSI }) },
    { k: 'agg:stanze-libere', da: '2026-12-15', make: () => cardStanzeLibere() },
    { k: 'agg:radio', da: '2026-12-26', make: () => cardRadio() },
    { k: 'agg:un-telefono', da: '2026-12-26', make: () => cardUnTelefono() },
    { k: 'agg:colibri-bug', da: '2026-12-29', make: () => cardColibriBug() }]; // l'ultima esce per prima
  AGG.filter((a) => Date.now() - new Date(a.da) < 14 * 864e5 && !visti.has(a.k)).forEach((a) => novita.unshift({ w: 999, k: a.k, make: a.make }));
  // alterna i tipi: un giro prende il migliore di ogni tipo, così non escono tre campioni di fila
  const byType = new Map(); real.forEach((r) => { const t = r.k.split(':')[0]; if (!byType.has(t)) byType.set(t, []); byType.get(t).push(r); });
  const mixed = []; while ([...byType.values()].some((l) => l.length)) for (const l of byType.values()) if (l.length) mixed.push(l.shift());
  // 📰 le notizie di oggi: subito dopo le novità, finché non hai visto questa edizione
  // 📸 il Momento del giorno: in cima se devi ancora rispondere (o scegliere il tema), più giù se l'hai già fatto
  const moSt = await D.momento?.().catch(() => null);
  if (moSt) { const c = { w: 0, k: 'momento:' + moSt.tipo, make: () => D.cardMomento(shell) }; if (moSt.prima) novita.unshift(c); else mixed.splice(Math.min(3, mixed.length), 0, c); }
  // 🏆 la coppa della cerchia: in cima se devi ancora votare oggi; il risultato finale in cima finché non l'hai visto
  const cpSt = await sb.rpc('coppa_stato', { p_circle: circle }).then((r) => r.data).catch(() => null);
  if (cpSt?.attiva) { const c = { w: 0, k: `coppa:${cpSt.attiva.id}:${cpSt.attiva.giorno}`, make: () => cardCoppaAttiva({ h, shell, D, st: cpSt, apri: () => D.apriCoppa(() => D.render()) }) }; if (!cpSt.attiva.mio_voto) novita.unshift(c); else mixed.splice(Math.min(4, mixed.length), 0, c); }
  if (cpSt?.finita) { const k = `coppa-fine:${cpSt.finita.id}`, c = { w: 0, k, make: () => cardCoppaFinita({ h, shell, D, st: cpSt, who }) }; if (!visti.has(k)) novita.unshift(c); else mixed.splice(Math.min(6, mixed.length), 0, c); }
  // una notizia per pagina, con la foto come sfondo
  const nzTop = NZ.filter((n) => (n.sezione || 'top') === 'top').length; const nzCards = NZ.map((n) => ({ w: 0, k: `nz:${n.edizione}:${n.sezione || 'top'}${n.pos}`, make: () => cardNotizia(n, nzTop) }));
  // sparse a caso nel muro (prima quelle non ancora viste); tutte insieme stanno nel Notiziario, in Extra → Utilità
  [...nzCards].sort((a, b) => visti.has(a.k) - visti.has(b.k)).forEach((c, i) => mixed.splice(Math.min(2 + i * 5 + Math.floor(Math.random() * 4), mixed.length), 0, c));
  // 💬 «Di' la tua»: tre notizie da commentare, sparse nel muro (prima quelle già commentate dalla cerchia)
  if (NZ.length && D.threadNotizia) {
    await D.caricaCommenti?.();
    const com = (n) => (D.S.nzCom?.get(n.url) || []).length;
    NZ.filter((n) => (n.sezione || 'top') === 'top').sort((a, b) => com(b) - com(a) || a.pos - b.pos).slice(0, 2).forEach((n, i) => mixed.splice(Math.min(9 + i * 10, mixed.length), 0, { w: 0, k: `dici:${n.url}`, make: () => cardDici(n) }));
  }
  const benv = localStorage.getItem('muro-benv') !== today ? [{ w: 99999, k: `benv:${today}`, make: () => { try { localStorage.setItem('muro-benv', today); } catch {} return cardBenvenuto(); } }] : [];
  real.splice(0, real.length, ...benv, ...sfide.map((b) => ({ w: 9999, k: `sfida:${b.id}`, make: () => cardSfida(b) })), ...novita, ...mixed);

  // ───── contenuti infiniti
  // ⚡ domande e parole lampo: tante, e ricordo quelle già viste così non si ripetono
  const leggiSet = (k) => { try { return new Set(JSON.parse(localStorage.getItem(k) || '[]')); } catch { return new Set(); } };
  const salvaSet = (k, st, max) => { try { localStorage.setItem(k, JSON.stringify([...st].slice(-max))); } catch {} };
  const qVisti = leggiSet('muro-domande-viste');
  const words = [...new Set([...(Array.isArray(D.PAROLE) ? D.PAROLE : String(D.PAROLE).trim().split(/\s+/)).filter((w) => /^[a-z]{5}$/.test(w)), ...PAROLE_LAMPO])]; const seenW = leggiSet('muro-parole-viste'), wordSet = new Set(words);
  const r0 = seeded('chi' + today + circle), chiToday = [0, 1, 2].map(() => CHI[Math.floor(r0() * CHI.length)]).filter((x, i, a) => a.indexOf(x) === i);
  // 🎮 giochi da provare: prima quelli che non hai mai aperto, poi gli altri a rotazione
  const played = new Set(plays.filter((p) => p.user_id === me).map((p) => p.game)), skip = new Set(['valdoria']);
  const cat = D.gameCatalog().filter((g) => !skip.has(g.id));
  const gOrder = [...shuffle(cat.filter((g) => !played.has(g.id))), ...shuffle(cat.filter((g) => played.has(g.id)))]; let gq = 0;
  let gi = 0;
  // ✨ pubblicità delle skin: una ogni tanto, a rotazione
  const skinOrd = shuffle((D.SKINS?.() || []).map((sk, i) => (sk.nascosta ? -1 : i)).filter((i) => i >= 0)); let sq = 0;
  const gen = () => {
    if (gi > 0 && gi % 7 === 3 && skinOrd.length) { gi++; const sk = D.SKINS()[skinOrd[sq++ % skinOrd.length]]; return { k: `skin:${sk.gioco}-${sk.id}`, make: () => cardSkin(sk) }; }
    const kind = ['quiz', 'gioco', 'ana', 'quiz', others.length && gi < chiToday.length * 5 ? 'chi' : 'gioco'][gi++ % 5];
    if (kind === 'gioco' && gOrder.length) { const g = gOrder[gq++ % gOrder.length]; return { k: `gioco:${g.id}`, make: () => cardGioco(g) }; }
    if (kind === 'chi') { const i = Math.floor(gi / 4) % chiToday.length; return { k: `chi:${today}:${i}`, make: () => cardChi(chiToday[i], i) }; }
    if (kind === 'quiz') { const d = nuovaDomanda(qVisti); salvaSet('muro-domande-viste', qVisti, 450); return { k: `quiz:${d.id}`, make: () => cardQuiz(d) }; }
    if (seenW.size >= words.length - 5) seenW.clear();
    let w; do w = rnd(words); while (seenW.has(w)); seenW.add(w); salvaSet('muro-parole-viste', seenW, words.length); return { k: `ana:${w}`, make: () => cardAna(w) };
  };
  const queue = []; real.forEach((r, i) => { queue.push(r); if (i % 2 === 1) queue.push(gen()); });
  // ↩️ riprendi dalla schermata dove avevi lasciato (se è passato poco)
  try {
    const pos = JSON.parse(localStorage.getItem('muro-pos') || 'null');
    if (pos && pos.circle === circle && Date.now() - pos.t < 12 * 3600e3) {
      const k = pos.k, [t, a, b] = k.split(':'); let card = null;
      const ri = queue.findIndex((c) => c.k === k); if (ri >= 0) card = queue.splice(ri, 1)[0];
      else if (t === 'ana' && a) card = { k, make: () => cardAna(a) };
      else if (t === 'chi' && a === today && chiToday[+b]) card = { k, make: () => cardChi(chiToday[+b], +b) };
      else if (t === 'gioco') { const g = cat.find((x) => x.id === a); if (g) card = { k, make: () => cardGioco(g) }; }
      if (card) queue.unshift(card);
    }
  } catch {}
  if (queue.length < 6) while (queue.length < 6) queue.push(gen());

  // ───── reazioni
  async function loadReact(ks) {
    if (!ks.length) return;
    const { data } = await sb.from('muro_react').select('card,user_id,emoji').eq('circle_id', circle).in('card', ks);
    ks.forEach((k) => react.set(k, (data || []).filter((r) => r.card === k)));
    ks.forEach(paintReact);
  }
  function paintReact(k) {
    wall.querySelectorAll(`[data-k="${CSS.escape(k)}"] .mc-side`).forEach((side) => {
      const rs = react.get(k) || [], mine = rs.find((r) => r.user_id === me)?.emoji;
      D.fill(side, REACT.map((e) => { const n = rs.filter((r) => r.emoji === e).length;
        return h('button', { class: 'mc-r' + (mine === e ? ' on' : ''), onclick: (ev) => toggleReact(k, e, ev.currentTarget) }, h('span', {}, e), h('small', {}, n || '')); }));
    });
  }
  async function toggleReact(k, e, btn) {
    const rs = react.get(k) || [], mine = rs.find((r) => r.user_id === me);
    navigator.vibrate?.(10); btn.classList.add('pop'); setTimeout(() => btn.classList.remove('pop'), 400);
    if (mine?.emoji === e) { react.set(k, rs.filter((r) => r !== mine)); paintReact(k); await sb.from('muro_react').delete().match({ circle_id: circle, card: k, user_id: me }); return; }
    react.set(k, [...rs.filter((r) => r !== mine), { user_id: me, emoji: e }]); paintReact(k); burst(btn, e);
    const { error } = await sb.from('muro_react').upsert({ circle_id: circle, card: k, user_id: me, emoji: e });
    if (error) D.toast(D.errMsg(error));
  }
  function burst(el, e) { const r = el.getBoundingClientRect(); for (let i = 0; i < 7; i++) { const s = h('span', { class: 'bo-fly' }, e); s.style.left = r.left + r.width / 2 + 'px'; s.style.top = r.top + 'px'; s.style.setProperty('--dx', (Math.random() - 0.5) * 120 + 'px'); s.style.setProperty('--dy', -50 - Math.random() * 120 + 'px'); s.style.animationDelay = i * 30 + 'ms'; document.body.append(s); setTimeout(() => s.remove(), 1300); } }
  // doppio tocco = ❤️
  let lastTap = 0;

  // decorazioni solo ai bordi della card: niente emoji sopra a testi e bottoni
  const bordo = (sp) => { const r = Math.random(); if (r < 0.35) { sp.style.left = 2 + Math.random() * 12 + '%'; sp.style.top = 14 + Math.random() * 70 + '%'; } else if (r < 0.55) { sp.style.left = 84 + Math.random() * 10 + '%'; sp.style.top = 12 + Math.random() * 30 + '%'; } else if (r < 0.8) { sp.style.left = 8 + Math.random() * 80 + '%'; sp.style.top = 9 + Math.random() * 7 + '%'; } else { sp.style.left = 8 + Math.random() * 62 + '%'; sp.style.top = 80 + Math.random() * 6 + '%'; } return sp; };
  // ───── guscio della card
  function shell(scene, k, ...content) {
    const [bg, parts, mode] = SCENE[scene] || SCENE.quiz;
    const pbox = h('div', { class: 'mc-parts m-' + mode });
    for (let i = 0; i < Math.min(14, parts.length * 3); i++) { const s = h('span', {}, parts[i % parts.length]); bordo(s); s.style.fontSize = 14 + Math.random() * 18 + 'px'; s.style.animationDuration = 6 + Math.random() * 8 + 's'; s.style.animationDelay = -Math.random() * 10 + 's'; s.style.opacity = 0.22 + Math.random() * 0.3; pbox.append(s); }
    const el = h('section', { class: 'mc sc-' + scene, 'data-k': k, style: `background:${bg}` }, pbox, h('div', { class: 'mc-in' }, ...content), h('div', { class: 'mc-side' }));
    el.addEventListener('pointerup', (ev) => { if (ev.target.closest('button,input,a,.mc-side')) return; const t = Date.now(); if (t - lastTap < 320) { const rs = react.get(k) || []; if (rs.find((r) => r.user_id === me)?.emoji !== '❤️') toggleReact(k, '❤️', el.querySelector('.mc-r')); heart(ev.clientX, ev.clientY); } lastTap = t; });
    return el;
  }
  function heart(x, y) { const s = h('span', { class: 'mc-heart' }, '❤️'); s.style.left = x + 'px'; s.style.top = y + 'px'; document.body.append(s); setTimeout(() => s.remove(), 900); }
  const P = (id) => D.person(id);
  const who = (id, size = 'xl', rays = false) => h('div', { class: 'mc-who' + (rays ? ' rays' : '') }, rays ? h('div', { class: 'mc-rays' }) : null, D.avatarEl({ ...P(id), id }, size));
  const tag = (t) => h('div', { class: 'mc-tag' }, t);
  const play = (gid, label = '🎮 Gioca') => { const g = D.gameCatalog().find((x) => x.id === gid); return g ? h('button', { class: 'btn mc-btn', onclick: () => D.playGame(g) }, label) : null; };

  function cardCampione(c) {
    const [ico, name] = CAMPIONI[c.cat] || ['🏆', c.cat], fx = CAMPIONE_FX[c.cat];
    return shell('campione', `camp:${S.campWeek}:${c.cat}`, tag('👑 Campione della settimana'), who(c.user_id, 'xl', true),
      h('h1', {}, P(c.user_id).username), h('p', { class: 'mc-big' }, `${ico} ${name}`),
      h('p', { class: 'mc-sub' }, fx ? `Ha vinto l'avatar animato «${FX[fx]?.name}» e la corona per tutta la settimana.` : 'Ha vinto la corona per tutta la settimana.'));
  }
  function cardTrofeo(t) {
    const d = TROFEI.find((x) => x[0] === t.trofeo) || [t.trofeo, '🏆', t.trofeo];
    return shell('trofeo', `tr:${t.user_id}:${t.trofeo}:${t.tier}`, tag(['', '🥉 Trofeo di bronzo', '🥈 Trofeo d\'argento', '🥇 Trofeo d\'oro'][t.tier]),
      h('div', { class: 'mc-trophy t' + t.tier }, h('div', { class: 'mc-rays' }), h('span', {}, d[1])), h('h1', {}, d[2]),
      h('div', { class: 'row', style: 'justify-content:center;gap:10px;align-items:center' }, D.avatarEl({ ...P(t.user_id), id: t.user_id }, ''), h('b', { class: 'mc-name' }, t.user_id === me ? 'Tu!' : P(t.user_id).username)),
      h('p', { class: 'mc-sub' }, `${new Date(t.earned_at).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })}`));
  }
  function cardTop(p, rows) {
    const [game, ico, name, gid, unit] = p, top = rows[0];
    return shell(game, `top:${game}:${top.user_id}:${top.level}`, tag(`${ico} ${name}`), h('div', { class: 'mc-medal' }, '🥇 1° in classifica'), who(top.user_id, 'xl', true),
      h('h1', {}, top.user_id === me ? 'Sei tu!' : P(top.user_id).username), h('p', { class: 'mc-big' }, unit(top.level)),
      rows.length > 1 ? h('div', { class: 'mc-podio' }, rows.slice(1, 3).map((r, i) => h('div', {}, h('span', {}, ['🥈', '🥉'][i]), D.avatarEl({ ...P(r.user_id), id: r.user_id }, 'sm'), h('small', {}, P(r.user_id).username), h('small', { class: 'mc-dim' }, unit(r.level))))) : null,
      play(gid, top.user_id === me ? '🎮 Difendi il record' : '🎮 Batti il record'));
  }
  function cardFoto(p) {
    const url = sb.storage.from('foto').getPublicUrl(p.image_path).data.publicUrl;
    const el = shell('foto', `post:${p.id}`, h('div', { class: 'mc-foot' }, h('div', { class: 'row', style: 'gap:8px;align-items:center' }, D.avatarEl({ ...P(p.user_id), id: p.user_id }, 'sm'), h('b', {}, P(p.user_id).username), h('small', { class: 'mc-dim' }, D.dayLabel(p.day))), p.body ? h('p', {}, p.body) : null,
      h('button', { class: 'btn small white', onclick: () => { D.S.tab = 'oggi'; D.render(); } }, '💬 Rispondi in Oggi')));
    el.prepend(h('img', { class: 'mc-photo-bg', src: url, alt: '' }), h('img', { class: 'mc-photo', src: url, alt: '', loading: 'lazy' }));
    return el;
  }
  function cardArgomento(p) {
    return shell('argomento', `post:${p.id}`, tag(p.day === today ? '🔥 L\'argomento di oggi' : '🔥 ' + D.dayLabel(p.day)), who(p.user_id, 'big'),
      h('p', { class: 'mc-quote' }, `«${(p.body || '').slice(0, 220)}»`), h('small', { class: 'mc-dim' }, P(p.user_id).username),
      h('button', { class: 'btn mc-btn', onclick: () => { D.S.tab = 'oggi'; D.render(); } }, '💬 Dì la tua'));
  }
  function cardOggi(sc) {
    return shell('oggi', `oggi:${today}`, tag('🗓️ Le sfide di oggi'), h('h1', {}, 'Chi le ha già fatte?'),
      h('div', { class: 'mc-daily' }, DAILY.map(([g, ico, name, gid]) => { const done = sc.filter((s) => s.game === g), mine = done.some((s) => s.user_id === me);
        return h('div', { class: 'mc-drow' }, h('span', { class: 'mc-dico' }, ico), h('b', {}, name), h('div', { class: 'mc-avs' }, done.slice(0, 5).map((s) => D.avatarEl({ ...P(s.user_id), id: s.user_id }, 'sm'))),
          mine ? h('span', { class: 'mc-ok' }, '✓') : h('button', { class: 'btn small', onclick: () => D.playGame(D.gameCatalog().find((x) => x.id === gid)) }, 'Gioca')); })));
  }
  function cardBorgo(rs, bs) {
    const DEC = ['albero', 'lampione', 'panchina', 'aiuola', 'fontanella', 'strada'];
    const score = (u) => bs.filter((b) => b.user_id === u && !DEC.includes(b.kind)).reduce((a, b) => a + b.level, 0) + 3 * (rs.find((r) => r.user_id === u)?.lots?.length || 4);
    const top = [...rs].sort((a, b) => score(b.user_id) - score(a.user_id))[0], n = bs.filter((b) => b.user_id === top.user_id && !DEC.includes(b.kind)).length;
    return shell('borgo', `borgo:${today}`, tag('🏘️ Borgo Chiacchiere'), h('div', { class: 'mc-medal' }, '🏆 Il rione più grande'), who(top.user_id, 'xl', true),
      h('h1', {}, top.name), h('p', { class: 'mc-big' }, `${n} edifici · ${top.lots?.length || 4} lotti`), h('small', { class: 'mc-dim' }, `di ${P(top.user_id).username}`), play('borgo', '🏗️ Vai al tuo rione'));
  }
  function cardGioco(g) {
    const n = plays.filter((p) => p.game === g.id && p.user_id !== me), friends = [...new Set(n.map((p) => p.user_id))], tot = n.reduce((a, p) => a + p.n, 0), mai = !played.has(g.id);
    const el = shell('quiz', `gioco:${g.id}`, tag(mai ? '✨ Non l\'hai ancora provato' : '🎮 Ti va una partita?'), h('div', { class: 'mc-gico', style: `background:${g.bg}` }, g.ico),
      h('h1', {}, mai ? `Hai mai provato ${g.name}?` : g.name), h('p', { class: 'mc-sub', style: 'font-size:1.05rem' }, g.desc),
      friends.length ? h('div', { class: 'row', style: 'gap:6px;align-items:center;justify-content:center' }, h('div', { class: 'mc-avs', style: 'flex:0' }, friends.slice(0, 5).map((u) => D.avatarEl({ ...P(u), id: u }, 'sm'))), h('small', {}, `${friends.length === 1 ? P(friends[0]).username + ' ci ha' : friends.length + ' amici ci hanno'} giocato ${tot} ${tot === 1 ? 'volta' : 'volte'}`))
        : h('small', { class: 'mc-dim' }, 'Nessuno della cerchia l\'ha ancora provato: sii il primo!'),
      g.author ? h('small', { class: 'mc-dim' }, `Gioco di ${g.author}`) : null,
      h('button', { class: 'btn mc-btn', onclick: () => D.playGame(g) }, mai ? '▶ Provalo ora' : '▶ Gioca'));
    el.style.background = g.bg; el.classList.add('sc-gioco');
    const pb = el.querySelector('.mc-parts'); pb.className = 'mc-parts m-drift'; pb.replaceChildren(...Array.from({ length: 12 }, (_, i) => { const s2 = h('span', {}, i % 3 ? g.ico : '✨'); bordo(s2); s2.style.fontSize = 16 + Math.random() * 20 + 'px'; s2.style.animationDuration = 4 + Math.random() * 5 + 's'; s2.style.animationDelay = -Math.random() * 6 + 's'; s2.style.opacity = 0.25 + Math.random() * 0.35; return s2; }));
    return el;
  }
  function cardSkin(sk) {
    const mia = D.haSkin(sk), usata = D.provaUsata(sk), img = { parola: null, borgo: 'img/skin-borgo-premium.jpg', riflessi: 'img/skin-riflessi-west.jpg', ponti: 'img/skin-ponti-stelle.jpg', bus: 'img/skin-bus-trieste.jpg', mahjong: 'img/skin-mahjong-porcellana.jpg', puzzle: 'img/skin-puzzle-mosaico.jpg' }[sk.gioco];
    const prev = img ? h('div', { class: 'mc-skin-prev' }, h('img', { src: img, alt: '' }), h('i', { class: 'mc-shine' }))
      : h('div', { class: 'mc-skin-prev mc-skin-olv' }, h('div', { class: 'mc-olv-foglio' }, h('b', {}, 'C I A O !'), h('span', {}, 'battuto a macchina'), h('em', {}, '🖋️')), h('i', { class: 'mc-shine' }));
    const el = shell('quiz', `skin:${sk.gioco}-${sk.id}`, h('div', { class: 'mc-novita mc-skin-tag' }, `✨ SKIN · ${sk.gnome.toUpperCase()}`), prev,
      h('h1', {}, `${sk.ico} ${sk.nome}`), h('p', { class: 'mc-sub', style: 'font-size:.9rem;margin:0' }, sk.desc.split('. ')[0] + '.'),
      h('div', { class: 'mc-skin-prezzo' }, `${sk.prezzo} 💎 a settimana · ${sk.sempre?.toLocaleString('it-IT')} 💎 per sempre`),
      mia ? h('button', { class: 'btn mc-btn', onclick: () => D.provaSkin(sk) }, '▶ Ce l\'hai: gioca') : !usata ? h('button', { class: 'btn mc-btn mc-pulse mc-prova', onclick: () => D.provaSkin(sk) }, '🎁 Provala gratis 20 minuti') : null,
      mia ? null : h('button', { class: 'btn mc-btn mc-ghost', onclick: () => D.openNegozio('skin') }, '🛍️ Vedi nel negozio'));
    el.classList.add('sc-gioco', 'sc-skin'); el.style.background = { parola: 'linear-gradient(160deg,#3a3f46,#1c1f24)', borgo: 'linear-gradient(160deg,#7d4a22,#3e2410)', riflessi: 'linear-gradient(160deg,#e0603a,#3b1d4a)', ponti: 'linear-gradient(160deg,#3a2d78,#0d0b26)', bus: 'linear-gradient(160deg,#1f5fa8,#0c2340)', mahjong: 'linear-gradient(160deg,#c06c84,#3d2a3a)' }[sk.gioco] || 'linear-gradient(160deg,#5a3dff,#1d1440)';
    const pb = el.querySelector('.mc-parts'); pb.className = 'mc-parts m-up';
    pb.replaceChildren(...Array.from({ length: 14 }, (_, i) => { const s2 = h('span', {}, ['✨', sk.ico, '⭐', '💎'][i % 4]); bordo(s2); s2.style.fontSize = 14 + Math.random() * 18 + 'px'; s2.style.animationDelay = -Math.random() * 8 + 's'; return s2; }));
    el.prepend(h('div', { class: 'mc-rays' }));
    return el;
  }
  function cardDici(n) {
    const el = shell('quiz', `dici:${n.url}`, tag('💬 Di\' la tua'),
      h('div', { class: 'mc-dici-n' }, h('span', { class: 'mc-dici-e' }, n.emoji || '📰'), h('h2', {}, n.titolo), h('small', {}, `${n.fonte}${(n.fonti || []).length > 1 ? ` e altri ${n.fonti.length - 1} giornali` : ''} · `, h('a', { href: n.url, target: '_blank', rel: 'noopener noreferrer' }, 'leggi ↗'))),
      D.threadNotizia(n, { compatto: true }));
    el.classList.add('sc-dici'); el.style.background = 'linear-gradient(170deg,#2b2418 0%,#4a3b26 55%,#6b5636 100%)';
    el.querySelector('.mc-parts')?.remove();
    return el;
  }
  function cardNotizia(n, tot) {
    const giorno = new Date(n.edizione).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
    const ncom = (D.S.nzCom?.get(n.url) || []).length;
    const el = shell('foto', `nz:${n.edizione}:${n.sezione || 'top'}${n.pos}`,
      h('div', { class: 'mc-nzf-top' }, h('span', { class: 'mc-nzf-badge' }, n.sezione === 'tech' ? '🔬 Tecnologia' : n.sezione === 'cultura' ? '🎭 Cultura e scienza' : `📰 Notizia ${n.pos} di ${tot}`), h('small', {}, giorno)),
      h('div', { class: 'mc-nzf-giu' },
        h('span', { class: 'mc-nzf-e' }, n.emoji || '📰'),
        h('h2', { class: 'mc-nzf-t' }, n.titolo),
        n.sommario ? h('p', { class: 'mc-nzf-s' }, n.sommario) : null,
        h('div', { class: 'mc-nzf-fonti' }, (n.fonti?.length ? n.fonti : [n.fonte]).slice(0, 4).map((f) => h('span', {}, f))),
        h('div', { class: 'mc-nzf-btn' },
          h('a', { class: 'btn mc-btn', href: n.url, target: '_blank', rel: 'noopener noreferrer' }, `Leggi di più ↗`),
          h('button', { class: 'btn mc-btn mc-ghost', onclick: () => D.diciNotizia(n) }, `💬 Di' la tua${ncom ? ' · ' + ncom : ''}`)),
        h('button', { class: 'mc-nzf-cred', onclick: () => D.openNotizie() }, '📰 Tutte le notizie nel Notiziario Chiacchiere ›')));
    el.classList.add('sc-nzf'); el.querySelector('.mc-parts')?.remove();
    el.style.background = { '🌍': '#3b2a2a', '🏛️': '#2a3346', '💶': '#23402f', '🚨': '#3d1f24', '⚽': '#1f4a2c', '🌦️': '#25415a', '⛪': '#3d3320', '🩺': '#1f4045', '🔬': '#2c2450' }[n.emoji] || '#2b2418';
    if (n.immagine) { const im = h('img', { class: 'mc-nzf-img', src: n.immagine, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer', decoding: 'async' }); im.onerror = () => { im.remove(); el.classList.add('senza-foto'); }; el.prepend(im, h('div', { class: 'mc-nzf-velo' })); }
    else el.classList.add('senza-foto');
    return el;
  }
  function cardNotizie(N) {
    const ora = new Date(N[0].edizione).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
    const el = shell('quiz', `notizie:${N[0].edizione}`, h('div', { class: 'mc-nz-testata' }, h('small', {}, new Date().toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' })), h('b', {}, '📰 Le 5 notizie di oggi')),
      h('div', { class: 'mc-nz-lista' }, N.map((n) => h('button', { class: 'mc-nz', onclick: () => D.openNotizie(n.pos) }, h('span', { class: 'mc-nz-e' }, n.emoji || '📰'), h('span', { class: 'mc-nz-t' }, n.titolo), h('small', {}, n.fonte)))),
      h('button', { class: 'btn mc-btn', onclick: () => D.openNotizie() }, '📰 Leggi le notizie'), h('small', { class: 'mc-dim' }, `aggiornate alle ${ora} · 💡 idea di Andrea`));
    el.classList.add('sc-notizie'); el.style.background = 'linear-gradient(180deg,#2b2418 0,#3a3122 calc(56px + env(safe-area-inset-top)),#f7f1e3 calc(56px + env(safe-area-inset-top)),#e9dfc8)';
    el.querySelector('.mc-parts')?.remove();
    return el;
  }
  // 🎬 giochi nuovi col filmato: parte muto quando la card è sullo schermo, col tasto si sente l'audio
  function film(nome) {
    const v = h('video', { src: `./img/${nome}.mp4`, poster: `./img/${nome}.jpg`, preload: 'none' }); v.muted = v.loop = v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
    let vista = false;
    const segna = () => { b.textContent = v.muted ? '🔇 Tocca per l\'audio' : '🔊'; };
    const parti = async (conAudio) => { v.muted = !conAudio; try { await v.play(); } catch { if (conAudio && vista) { v.muted = true; await v.play().catch(() => {}); } } segna(); if (vista && !v.muted) fermaMusica(); };
    const b = h('button', { 'aria-label': 'Audio del video', onclick: (e) => { e.stopPropagation(); if (v.muted) { v.currentTime = 0; parti(true); } else { v.muted = true; segna(); } } }, '🔇');
    segna(); // segue il tasto 🔊 del Muro: se i suoni sono accesi e il telefono lo permette, il filmato si sente da solo
    const segui = () => { if (!v.isConnected) return removeEventListener('muro-audio', segui); if (vista) { const si = !eMuto() && acceso() && !globalThis.__radioOn; if (si === v.muted) parti(si); } };
    addEventListener('muro-audio', segui);
    new IntersectionObserver(([x]) => { vista = x.isIntersecting; if (vista) { v.currentTime = 0; parti(!eMuto() && acceso() && !globalThis.__radioOn); } else { v.pause(); v.muted = true; segna(); } }, { threshold: 0.6 }).observe(v);
    return h('div', { class: 'mc-film' }, v, b);
  }
  function cardColibriBug() {
    const el = shell('gioco', 'agg:colibri-bug', h('div', { class: 'mc-novita' }, '🛠️ BUG CORRETTO'), h('div', { class: 'mc-gico mc-gnew', style: 'background:linear-gradient(135deg,#f3dfb8,#b9824a)' }, '☕', h('i', { class: 'mc-shine' })),
      h('h1', {}, 'Colibrì Coffee Road'), h('p', { class: 'mc-sub' }, 'Ora anche chi è appena arrivato può giocare: ogni ditta parte vicino ai suoi clienti.'), h('p', { class: 'mc-sub' }, h('b', {}, '🎁 100 chicchi in regalo per tutti!')), h('small', { class: 'mc-dim' }, 'Li trovi aprendo il gioco'),
      play('colibri', '🚐 Prendi il regalo'));
    el.style.background = 'linear-gradient(165deg,#3b2413,#8a5a33 55%,#e0b070)'; return el;
  }
  function cardUnTelefono() {
    const el = shell('gioco', 'agg:un-telefono', h('div', { class: 'mc-novita' }, '🎁 GRATIS PER TUTTI'),
      h('div', { class: 'mc-tel1' }, h('div', { class: 'mc-tel1-t' }, h('b', {}, '📱')), D.giochiTavolo().map(([, nome, ico], i, l) => h('span', { title: nome, style: `--a:${i * 360 / l.length}deg` }, h('i', {}, ico)))),
      h('h1', {}, 'Un telefono, tutti al tavolo'), h('p', { class: 'mc-sub' }, `Tutti i ${D.giochiTavolo().length} giochi da tavolo si giocano passandosi un telefono solo. Al bar, in osmiza, sul divano.`), h('small', { class: 'mc-dim' }, 'Apri un gioco → «📱 Siamo insieme» · 💡 idea di Kamy'),
      h('button', { class: 'btn mc-btn mc-pulse', onclick: () => D.vaiTavolo() }, '🎲 Scegli il gioco'));
    el.style.background = 'linear-gradient(165deg,#16463a,#2f8f6b 55%,#ffd35c 130%)'; return el;
  }
  function cardRadio() {
    const el = shell('gioco', 'agg:radio', h('div', { class: 'mc-novita' }, '📻 LA RADIO!'), h('div', { class: 'mc-rad' }, h('span', {})), h('h1', {}, 'Radio Chiacchiere'),
      h('p', { class: 'mc-sub' }, 'Gira la manopola e ascolta le radio vere mentre giochi e chatti.'), h('small', { class: 'mc-dim' }, '🎁 Il primo giorno è gratis · 💡 idea di Kamy'),
      h('button', { class: 'btn mc-btn mc-pulse', onclick: () => D.apriRadio() }, '📻 Accendila'));
    el.style.background = 'linear-gradient(160deg,#5b2f16,#c4622d 55%,#ffb35c)'; return el;
  }
  function cardNovita(g) {
    const el = shell('quiz', `novita:${g.id}`, h('div', { class: 'mc-novita' }, '✨ NOVITÀ ✨'), VIDEO[g.id] ? film(VIDEO[g.id][0]) : h('div', { class: 'mc-gico mc-gnew', style: `background:${g.bg}` }, g.ico, h('i', { class: 'mc-shine' })),
      h('h1', {}, g.name), h('p', { class: 'mc-sub', style: 'font-size:1.05rem' }, VIDEO[g.id] ? VIDEO[g.id][1] : g.desc), VIDEO[g.id] ? null : h('small', { class: 'mc-dim' }, 'Appena arrivato in Chiacchiere: provalo per primo!'),
      h('button', { class: 'btn mc-btn mc-pulse', onclick: () => D.playGame(g) }, '▶ Provalo subito'));
    el.style.background = `radial-gradient(circle at 50% 35%, rgba(255,255,255,.25), transparent 55%), ${g.bg}`; el.classList.add('sc-gioco', 'sc-novita'); if (VIDEO[g.id]) el.classList.add('sc-film');
    const pb = el.querySelector('.mc-parts'); pb.className = 'mc-parts m-up';
    pb.replaceChildren(...Array.from({ length: 18 }, (_, i) => { const s2 = h('span', {}, ['✨', '🎉', '⭐', g.ico, '🎊'][i % 5]); bordo(s2); s2.style.fontSize = 14 + Math.random() * 18 + 'px'; s2.style.animationDuration = 5 + Math.random() * 5 + 's'; s2.style.animationDelay = -Math.random() * 8 + 's'; s2.style.opacity = 0.3 + Math.random() * 0.35; return s2; }));
    el.prepend(h('div', { class: 'mc-rays mc-rays-big' }));
    return el;
  }
  function cardQuiz({ id, q, ans, ok, big }) {
    const box = h('div', { class: 'mc-ans' });
    const order = ans.map((_, i) => i);
    order.forEach((i) => box.append(h('button', { class: 'mc-a', onclick: (e) => {
      if (box.dataset.done) return; box.dataset.done = 1;
      box.querySelectorAll('.mc-a').forEach((b, j) => { if (order[j] === ok) b.classList.add('ok'); });
      if (i === ok) { e.currentTarget.classList.add('ok'); streak(1); navigator.vibrate?.(15); burst(e.currentTarget, '✨'); suono('giusto'); } else { e.currentTarget.classList.add('no'); streak(0); navigator.vibrate?.([30, 40, 30]); suono('sbagliato'); }
      fill(note, streakTxt());
    } }, ans[i])));
    const note = h('p', { class: 'mc-sub' }, streakTxt());
    return shell('quiz', `quiz:${id}`, tag('⚡ Quiz lampo'), h('h2', { class: 'mc-q' }, q), big ? h('div', { class: 'mc-bandiera' }, big) : null, box, note);
  }
  function cardAna(w) {
    let letters = shuffle([...w]); while (letters.join('') === w) letters = shuffle([...w]);
    const pick = [], slots = h('div', { class: 'mc-slots' }), tiles = h('div', { class: 'mc-tiles' }), note = h('p', { class: 'mc-sub' }, 'Tocca le lettere nell\'ordine giusto');
    const draw = () => {
      D.fill(slots, [...w].map((_, i) => h('span', { class: 'mc-slot' + (pick[i] != null ? ' on' : '') }, pick[i] != null ? letters[pick[i]].toUpperCase() : '')));
      D.fill(tiles, letters.map((c, i) => h('button', { class: 'mc-tile', disabled: pick.includes(i) || slots.dataset.done, onclick: () => { pick.push(i); navigator.vibrate?.(6); suono('tocco'); check(); draw(); } }, c.toUpperCase())));
    };
    const check = () => {
      if (pick.length < w.length) return;
      const guess = pick.map((i) => letters[i]).join('');
      if (guess === w || wordSet.has(guess)) { slots.dataset.done = 1; slots.classList.add('win'); streak(1); fill(note, `🎉 Giusto: ${guess.toUpperCase()}! ${streakTxt()}`); navigator.vibrate?.(20); suono('giusto'); }
      else { slots.classList.add('shake'); setTimeout(() => { slots.classList.remove('shake'); pick.length = 0; draw(); }, 450); navigator.vibrate?.([30, 40, 30]); suono('sbagliato'); }
    };
    draw();
    const sz = Math.max(24, Math.min(52, Math.floor((Math.min(innerWidth - 96, 380) - (w.length - 1) * 6) / w.length)));
    slots.style.setProperty('--sz', sz + 'px'); tiles.style.setProperty('--sz', sz + 'px');
    return shell('ana', `ana:${w}`, tag('🔠 Anagramma'), h('h2', { class: 'mc-q' }, 'Riordina la parola'), slots, tiles, note,
      h('div', { class: 'row', style: 'gap:8px;justify-content:center' }, h('button', { class: 'btn small white', onclick: () => { if (slots.dataset.done) return; pick.length = 0; draw(); } }, '↺ Ricomincia'),
        h('button', { class: 'btn small white', onclick: () => { if (slots.dataset.done) return; slots.dataset.done = 1; streak(0); pick.length = 0; [...w].forEach((c) => { const i = letters.findIndex((x, j) => x === c && !pick.includes(j)); pick.push(i); }); draw(); fill(note, `Era ${w.toUpperCase()} 🙃`); } }, '🏳️ Arrenditi')));
  }
  function cardChi(text, i) {
    const k = `chi:${today}:${i}`, box = h('div', { class: 'mc-chi' });
    const paint = () => {
      const vs = votes.filter((v) => v.card === k), mine = vs.find((v) => v.user_id === me);
      box.classList.toggle('molti', !mine && ids.length > 9);
      if (!mine) return D.fill(box, shuffle(ids).map((u) => h('button', { class: 'mc-pick', onclick: async (e) => {
        const bt = e.currentTarget; bt.disabled = true; // dopo l'await currentTarget non c'è più
        const { error } = await sb.from('muro_voti').insert({ circle_id: circle, card: k, user_id: me, choice: u, testo: text });
        if (error) { bt.disabled = false; return D.toast(D.errMsg(error)); }
        votes.push({ card: k, user_id: me, choice: u }); burst(bt, '🫵'); navigator.vibrate?.(15); paint();
      } }, D.avatarEl({ ...P(u), id: u }, ''), h('small', {}, u === me ? 'Io' : P(u).username))));
      const tot = vs.length, by = ids.map((u) => [u, vs.filter((v) => v.choice === u).length]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]);
      D.fill(box, h('div', { class: 'mc-res' }, by.map(([u, n]) => h('div', { class: 'mc-bar' + (u === mine.choice ? ' mine' : '') }, D.avatarEl({ ...P(u), id: u }, 'sm'), h('div', { class: 'mc-bt' }, h('i', { style: `width:${(n / tot) * 100}%` }), h('b', {}, `${P(u).username} · ${n}`))))),
        h('p', { class: 'mc-sub' }, `${tot} vot${tot === 1 ? 'o' : 'i'} · alle 21:30 il più votato riceve la notizia 🎉`));
    };
    paint();
    return shell('chi', k, tag('🫵 Chi è più probabile che…'), h('h2', { class: 'mc-q' }, `…${text}?`), box);
  }
  const SK = 'muro-serie';
  function streak(ok) { const s = JSON.parse(localStorage.getItem(SK) || '{"n":0,"best":0}'); s.n = ok ? s.n + 1 : 0; s.best = Math.max(s.best, s.n); localStorage.setItem(SK, JSON.stringify(s)); }
  function streakTxt() { const s = JSON.parse(localStorage.getItem(SK) || '{"n":0,"best":0}'); return s.n ? `🔥 Serie: ${s.n} di fila (record ${s.best})` : s.best ? `Il tuo record: ${s.best} di fila` : ''; }
  const fill = (el, t) => { el.textContent = t; };

  // 🥊 card «la batti?»
  function cardBatti(x) {
    const d = DAILY.find((g) => g[0] === x.game); if (!d) return null;
    return shell('oggi', `batti:${today}:${x.game}:${x.user_id}`, tag('🥊 Sfida un amico'), who(x.user_id, 'xl', true),
      h('h1', {}, `${P(x.user_id).username} ha fatto ${D.unitOggi?.(x.game, x.score) || x.score}`), h('p', { class: 'mc-sub' }, `a ${d[1]} ${d[2]} di oggi. La batti?`),
      h('small', { class: 'mc-dim' }, 'Il primo tentativo conta per la classifica del giorno'), play(d[3], `${d[1]} Accetto la sfida!`));
  }
  // 📣 tutorial: come si apre una stanza libera
  function cardStanzeLibere() {
    const passo = (n, t) => h('div', { class: 'msl-p' }, h('i', {}, n), h('span', {}, t));
    return shell('gioco', 'agg:stanze-libere', h('div', { class: 'mc-novita' }, '📣 STANZE LIBERE'),
      h('h1', {}, 'Giocate in compagnia!'),
      h('div', { class: 'msl' }, passo(1, 'Apri un gioco da tavolo (Extra → Giochi da tavolo)'), passo(2, '«Nuova partita» → «📣 Libera in chat»'), passo(3, 'La sfida va in chat e qui nel Muro: entra chi vuole'), passo(4, '⏱️ Tempo per turno e 🗳️ voto per buttare fuori chi blocca')),
      h('button', { class: 'btn mc-btn mc-pulse', onclick: () => import('./tavolo.js?v=266').then((m) => m.newBoard('carcarso', { tutorial: true })) }, '🧭 Mostrami come'));
  }
  // ☀️ benvenuto: la prima volta al giorno, in cima, cosa c'è di nuovo
  function cardBenvenuto() {
    const ora = +new Intl.DateTimeFormat('it-IT', { timeZone: 'Europe/Rome', hour: 'numeric', hour12: false }).format(new Date());
    const saluto = ora < 13 ? '☀️ Buongiorno' : ora < 18 ? '🌤️ Buon pomeriggio' : '🌙 Buonasera';
    const amici = new Set(scores.filter((x) => x.user_id !== me).map((x) => x.user_id)).size;
    const righe = [sfide.length ? `📣 ${sfide.length} ${sfide.length === 1 ? 'sfida aperta' : 'sfide aperte'}: entra e gioca!` : null,
      amici ? `🥊 ${amici} ${amici === 1 ? 'amico ha' : 'amici hanno'} già fatto le sfide di oggi` : null,
      novita.length ? `✨ ${novita.length} ${novita.length === 1 ? 'novità' : 'novità'} da scoprire` : null,
      scrignoAperto ? null : '🎁 Guarda 10 card e apri lo scrigno di monete'].filter(Boolean);
    const el = shell('quiz', `benv:${today}`, h('div', { class: 'mbv-sole' }, saluto.split(' ')[0]), h('h1', {}, `${saluto.split(' ').slice(1).join(' ')}, ${D.S.me.username}!`),
      h('p', { class: 'mc-sub' }, 'Ecco cosa c\'è oggi nel Muro:'), h('div', { class: 'mbv' }, righe.map((t, i) => { const e = h('div', { class: 'mbv-r' }, t); e.style.animationDelay = 0.3 + i * 0.25 + 's'; return e; })),
      h('small', { class: 'mc-dim mbv-giu' }, '👇 Scorri in su per vedere tutto'));
    el.style.background = 'linear-gradient(170deg, #ffd27a, #ff8a5c 45%, #a8458f)'; el.classList.add('sc-benv');
    return el;
  }
  // 🎁 lo scrigno: dopo 10 card guardate oggi, una volta al giorno
  function cardScrigno() {
    const msg = h('p', { class: 'mc-sub' }, 'Hai guardato 10 card oggi: lo scrigno è tuo!'), ico = h('div', { class: 'msc-ico' }, '🎁');
    const b = h('button', { class: 'btn mc-btn mc-pulse', onclick: async () => {
      b.disabled = true; ico.classList.add('apri');
      const { data, error } = await sb.rpc('muro_scrigno');
      if (error) { msg.textContent = D.errMsg(error); return; }
      scrignoAperto = true; suono('monete'); ico.textContent = data >= 150 ? '🍀' : '💰'; msg.textContent = `+${data} monete del Borgo! ${data >= 150 ? 'Che fortuna!' : 'Torna domani per un altro scrigno.'}`; b.remove();
      for (let i = 0; i < 24; i++) { const c = h('span', { class: 'bo-fly' }, '🪙'); c.style.left = innerWidth / 2 + 'px'; c.style.top = innerHeight * 0.4 + 'px'; c.style.zIndex = 9001; c.style.setProperty('--dx', (Math.random() - 0.5) * 300 + 'px'); c.style.setProperty('--dy', -60 - Math.random() * 260 + 'px'); c.style.animationDelay = i * 25 + 'ms'; document.body.append(c); setTimeout(() => c.remove(), 1600); }
    } }, '🔓 Apri lo scrigno');
    const el = shell('quiz', `scrigno:${today}`, h('div', { class: 'mc-novita' }, '🎁 SCRIGNO DEL MURO'), ico, h('h1', {}, 'Un premio per te!'), msg, b);
    el.style.background = 'radial-gradient(circle at 50% 35%, #ffe58a, #e9a91a 45%, #7a4a00)'; el.classList.add('sc-scrigno');
    return el;
  }
  // ♟️ le sfide a scacchi aperte hanno un'altra tabella: le trasformo nella stessa forma
  function daScacchi(c) { return { ...c, scacchi: true, players: [...(c.white || []), ...(c.black || [])], max_players: 2, state: { _nome: '♟️ Scacchi' } }; }
  // 📣 sfida aperta: chi passa di qui può entrare nella partita
  const tempoA = (t) => { const ms = new Date(t) - Date.now(); if (ms <= 0) return 'adesso'; const m = Math.floor(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)} h` : m >= 1 ? `${m} min` : `${Math.ceil(ms / 1000)} s`; };
  function cardSfida(b) {
    const box = h('div', { class: 'ms-box' });
    const el = shell('quiz', `sfida:${b.id}`, h('div', { class: 'ms-tag' }, '📣 SFIDA APERTA'), box);
    el.classList.add('sc-sfida'); el.style.background = 'radial-gradient(circle at 50% 30%, #ff9f43, #e8543f 45%, #6a1f3a)';
    el.prepend(h('div', { class: 'mc-rays mc-rays-big' }));
    const disegna = (g) => {
      const dentro = g.players.includes(me), pieni = g.players.length >= (g.max_players || 99), [emo, ...nome] = (g.state?._nome || '🎲 Partita').split(' ');
      box.replaceChildren(
        h('div', { class: 'ms-gico' }, emo), h('h1', {}, nome.join(' ')),
        h('p', { class: 'mc-sub' }, g.created_by === me ? 'La tua sfida è nel Muro di tutta la cerchia!' : `${P(g.created_by).username} cerca avversari: ci stai?`),
        h('div', { class: 'ms-avs' }, g.players.map((id) => D.avatarEl({ ...P(id), id }, '')), Array.from({ length: Math.max(0, (g.max_players || g.players.length + 1) - g.players.length) }, () => h('span', { class: 'ms-posto' }, '?'))),
        h('small', { class: 'mc-dim ms-tempo', 'data-scade': g.invito_scade || '' }, `${g.players.length}/${g.max_players || '∞'} giocatori${g.invito_scade ? ` · si parte tra ${tempoA(g.invito_scade)}` : ''}`),
        dentro ? h('button', { class: 'btn mc-btn', onclick: () => (g.scacchi ? import('./scacchi.js?v=266').then((m) => m.openChessGame(g.id)) : import('./tavolo.js?v=266').then((m) => m.openBoard(g.id))) }, g.created_by === me ? '🎲 Apri la sfida' : '✅ Sei dentro: apri') :
        h('button', { class: 'btn mc-btn mc-pulse', disabled: pieni, onclick: async (e) => { e.target.disabled = true; const ok = await (g.scacchi ? import('./scacchi.js?v=266').then((m) => m.entraScacchi(g.id)) : import('./tavolo.js?v=266').then((m) => m.entraStanza(g.id))); if (!ok) e.target.disabled = false; } }, pieni ? 'Piena' : '🙋 Accetto la sfida!'));
    };
    disegna(b); el._sfida = disegna;
    return el;
  }
  const togliSfida = (id) => { const el = wall.querySelector(`[data-k="sfida:${id}"]`); if (!el) return; el.classList.add('ms-via'); setTimeout(() => el.remove(), 450); };
  const sfideCh = sb.channel('muro-sfide-' + circle + Math.random()).on('postgres_changes', { event: '*', schema: 'public', table: 'board_games', filter: `circle_id=eq.${circle}` }, (p) => sfidaCambiata(p.new))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'chess_games', filter: `circle_id=eq.${circle}` }, (p) => p.new?.id && sfidaCambiata(daScacchi(p.new))).subscribe();
  function sfidaCambiata(b) {
    if (!b?.id) return;
    const el = wall.querySelector(`[data-k="sfida:${b.id}"]`);
    if (b.status !== 'invito' || !b.nel_muro) return togliSfida(b.id);
    if (el) return el._sfida?.(b);
    // 🆕 sfida appena pubblicata: compare come prossima card, subito dopo quella che stai guardando (e dopo le altre sfide nuove)
    const nuova = cardSfida(b), qui = wall.querySelector('.mc.live');
    let dopo = qui; while (dopo?.nextElementSibling?.dataset?.k?.startsWith('sfida:')) dopo = dopo.nextElementSibling;
    wall.insertBefore(nuova, dopo ? dopo.nextElementSibling : wall.firstChild); io.observe(nuova); loadReact([`sfida:${b.id}`]);
  }
  const sfideT = setInterval(() => wall.querySelectorAll('.ms-tempo[data-scade]').forEach((e) => { if (e.dataset.scade) e.textContent = e.textContent.replace(/si parte tra .*/, `si parte tra ${tempoA(e.dataset.scade)}`); }), 1000);

  // ───── montaggio e scroll infinito
  let saveT = 0;
  function contaScrigno(k, qui) {
    if (scrignoAperto || scrignoMesso || k.startsWith('scrigno:')) return;
    let c; try { c = JSON.parse(localStorage.getItem('muro-oggi') || 'null'); } catch {} if (!c || c.d !== today) c = { d: today, ks: [] };
    if (!c.ks.includes(k)) c.ks.push(k); try { localStorage.setItem('muro-oggi', JSON.stringify(c)); } catch {}
    if (c.ks.length < 10) return;
    scrignoMesso = true; const sc = cardScrigno(); wall.insertBefore(sc, qui.nextElementSibling); io.observe(sc);
  }
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    e.target.classList.toggle('live', e.intersectionRatio >= 0.35);
    if (e.isIntersecting && e.intersectionRatio > 0.6) { const k = e.target.dataset.k; if (!k) return; musicaCard(k); visti.add(k); contaScrigno(k, e.target); clearTimeout(saveT);
      saveT = setTimeout(() => { try { localStorage.setItem('muro-pos', JSON.stringify({ circle, k, t: Date.now() })); localStorage.setItem('muro-visti', JSON.stringify([...visti].slice(-300))); } catch {} }, 400); }
  }), { root: wall, threshold: [0.35, 0.65] });
  function add(n) {
    const batch = queue.splice(0, n); while (batch.length < n) batch.push(gen());
    const ks = [];
    batch.forEach((c) => { try { const el = c.make(); wall.insertBefore(el, sentinel); io.observe(el); ks.push(c.k); keys.push(c.k); } catch (e) { console.warn('muro', e); } });
    loadReact(ks);
  }
  wall.replaceChildren(sentinel);
  add(6);
  new IntersectionObserver((es) => { if (es[0].isIntersecting) add(4); }, { root: wall, rootMargin: '0px 0px 200% 0px' }).observe(sentinel);
  // aggiornamenti in diretta delle reazioni
  const ch = sb.channel('muro-' + circle + Math.random()).on('postgres_changes', { event: '*', schema: 'public', table: 'muro_react', filter: `circle_id=eq.${circle}` }, (p) => {
    const r = p.new?.card ? p.new : p.old; if (!r?.card || !react.has(r.card)) return;
    clearTimeout(ch.t); ch.t = setTimeout(() => loadReact([r.card]), 300);
  }).subscribe();
  return () => { sb.removeChannel(ch); sb.removeChannel(sfideCh); clearInterval(sfideT); io.disconnect(); fermaMusica(); audioBtn.remove(); TOCCHI.forEach((t) => document.removeEventListener(t, sveglia, true)); };
}

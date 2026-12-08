// 📸 Il Momento del giorno.
// Ogni giorno, a turno, uno della cerchia fa il "regista": sceglie il tema (es. «il tuo caffè») e l'ora.
// A quell'ora arriva la notifica a tutti: c'è un'ora per rispondere con una foto, o scrivendo se proprio non si può.
// Le risposte (e i commenti) degli altri le vede solo chi ha risposto. Dopo l'ora si può ancora rispondere, ma "in ritardo".
// Se il regista non sceglie entro le 17, decide l'app. Tutto il ritmo lo tiene il database (momenti_tick, ogni 5 minuti).
let D, view = null, timer = null;
export function initMomento(deps) { D = deps; }
const SUGGERITI = [['☕', 'Il tuo caffè (o quello che stai bevendo)'], ['🪟', 'Cosa vedi dalla finestra'], ['👟', 'Le tue scarpe di oggi'], ['🍝', 'Cosa c\'è nel piatto'],
  ['☁️', 'Il cielo sopra di te adesso'], ['🎧', 'Cosa stai ascoltando'], ['🔴', 'Qualcosa di rosso vicino a te'], ['🐾', 'Un animale (il tuo o uno che incroci)'],
  ['🤪', 'Un selfie con la smorfia'], ['🔑', 'Cosa hai in tasca o in borsa'], ['🌅', 'La luce di questo momento'], ['🧦', 'I tuoi calzini']];
const oggi = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
const hhmm = (iso) => new Date(iso).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });

// lo stato di oggi per la cerchia attiva: { mo, mia, quanti }
export async function caricaMomento() {
  const { S, sb } = D; if (!S.circleId || !S.me) return (S.momento = null);
  const { data: mo } = await sb.from('momenti').select('*').eq('circle_id', S.circleId).eq('giorno', oggi()).maybeSingle();
  if (!mo) return (S.momento = null);
  const [{ data: mia }, { data: quanti }] = await Promise.all([
    sb.from('momento_risposte').select('*').eq('momento_id', mo.id).eq('user_id', S.me.id).maybeSingle(),
    sb.rpc('momento_quanti', { m: mo.id })]);
  S.momento = { mo, mia: mia || null, quanti: quanti || 0, cerchia: S.circleId };
  return S.momento;
}
const partito = (mo) => mo?.lanciato && Date.parse(mo.lancia_alle) <= Date.now();
const restano = (mo) => Math.max(0, Math.round((new Date(mo.scade_alle) - Date.now()) / 60000));

// la scheda del Muro (o null se oggi non c'è niente da mostrare)
export function statoMuro() {
  const st = D.S.momento; if (!st || st.cerchia !== D.S.circleId) return null;
  const { mo, mia } = st, regista = mo.regista === D.S.me.id;
  if (!mo.lancia_alle && regista) return { tipo: 'scegli', prima: true };
  if (partito(mo) && !mia) return { tipo: 'rispondi', prima: true };
  if (partito(mo) && mia) return { tipo: 'visto', prima: false };
  return null;
}
export function cardMomento(shell) {
  const { h, S } = D, st = S.momento, s = statoMuro(); if (!s) return null;
  const { mo } = st, apri = h('button', { class: 'btn mc-btn mc-pulse', onclick: () => openMomento() });
  let el;
  if (s.tipo === 'scegli') {
    apri.textContent = '🎬 Scegli il tema';
    el = shell('quiz', `momento:${mo.id}:scegli`, h('div', { class: 'mc-tag' }, '📸 Il Momento di oggi'), h('div', { class: 'mo-big' }, '🎬'), h('h2', { class: 'mc-q' }, 'Oggi il regista sei tu!'),
      h('p', { class: 'mc-sub' }, 'Scegli cosa devono fotografare tutti e a che ora. Se non scegli entro le 17, decide l\'app.'), apri);
  } else if (s.tipo === 'rispondi') {
    const m = restano(mo);
    apri.textContent = '📸 Rispondi';
    el = shell('quiz', `momento:${mo.id}`, h('div', { class: 'mc-tag' }, m ? `📸 Il Momento · ⏳ ancora ${m} min` : '📸 Il Momento · ⏰ in ritardo'), h('div', { class: 'mo-big' }, mo.emoji || '📸'),
      h('h2', { class: 'mc-q' }, mo.tema), h('p', { class: 'mc-sub' }, st.quanti ? `🔒 ${st.quanti} ${st.quanti === 1 ? 'ha' : 'hanno'} già risposto: rispondi per vedere le foto` : 'Rispondi per primo! Le foto degli altri le vedi dopo aver risposto.'), apri);
  } else {
    apri.textContent = '👀 Guarda il Momento'; apri.classList.remove('mc-pulse');
    el = shell('quiz', `momento:${mo.id}:visto`, h('div', { class: 'mc-tag' }, `📸 Il Momento · ${st.quanti} ${st.quanti === 1 ? 'risposta' : 'risposte'}`), h('div', { class: 'mo-big' }, mo.emoji || '📸'),
      h('h2', { class: 'mc-q' }, mo.tema), h('p', { class: 'mc-sub' }, 'Guarda cosa hanno mandato gli altri e commenta.'), apri);
  }
  el.querySelector('.mc-parts')?.remove(); el.classList.add('sc-momento'); el.style.background = 'linear-gradient(165deg,#1d2b53 0%,#7e2553 60%,#ff7a59 100%)';
  return el;
}

export async function openMomento() {
  close();
  const { h, S, sb } = D;
  const root = h('div', { class: 'chess-root mo-root' }); document.body.append(root); document.body.style.overflow = 'hidden';
  const top = h('div', { class: 'cg-top' }), main = h('div', { class: 'mo-main' });
  root.append(top, main);
  top.replaceChildren(h('button', { class: 'topo-x', 'aria-label': 'Chiudi', onclick: close }, '✕'), h('div', { class: 'cg-title' }, h('b', {}, '📸 Il Momento'), h('span', {}, S.circles.find((c) => c.id === S.circleId)?.name || '')), h('span', { style: 'width:42px' }));
  main.append(h('p', { class: 'muted center' }, 'Carico…'));
  let ch = null; view = { root, stop: () => { if (ch) sb.removeChannel(ch); } };
  await caricaMomento();
  const st = S.momento;
  if (!st) return main.replaceChildren(h('div', { class: 'mo-vuoto' }, h('div', { class: 'mo-big' }, '📸'), h('b', {}, 'Il Momento di oggi non c\'è ancora'), h('p', {}, 'Ogni giorno, dalle 9, uno della cerchia sceglie il tema e l\'ora: arriva una notifica a tutti.')));
  const { mo } = st, nome = (id) => (id === S.me.id ? 'Tu' : D.person(id).username);
  if (!mo.lancia_alle) return mo.regista === S.me.id ? scegli() : main.replaceChildren(h('div', { class: 'mo-vuoto' }, h('div', { class: 'mo-big' }, '🎬'),
    h('b', {}, `Oggi il regista è ${nome(mo.regista)}`), h('p', {}, 'Sta scegliendo il tema e l\'ora. Quando parte ti arriva la notifica (se non sceglie entro le 17, decide l\'app).')));
  if (!partito(mo)) return main.replaceChildren(h('div', { class: 'mo-vuoto' }, h('div', { class: 'mo-big' }, '⏳'),
    h('b', {}, mo.regista === S.me.id ? `Hai scelto: ${mo.emoji} ${mo.tema}` : `Il Momento parte alle ${hhmm(mo.lancia_alle)}`),
    h('p', {}, mo.regista === S.me.id ? `Parte alle ${hhmm(mo.lancia_alle)}: gli altri lo scoprono solo allora 🤫` : 'Il tema è una sorpresa: lo scopri quando arriva la notifica.')));
  return st.mia ? mostra() : rispondi();

  // 🎰 da domani (9/12) la scelta del tema è una giostra da far girare col dito (idea di Kamy); oggi resta la vecchia per non fare confusione
  function scegli() { return mo.giorno >= '2026-12-09' || localStorage.getItem('mo-giostra') ? scegliGiostra() : scegliVecchio(); }
  function scegliVecchio() {
    let emoji = '📸';
    const tema = h('input', { type: 'text', maxlength: '80', placeholder: 'Scrivi tu il tema… (es. la tua tazza preferita)' });
    tema.oninput = () => { emoji = '📸'; };
    const ora = new Date(), min = ora.getHours() * 60 + ora.getMinutes();
    const ore = [['🚀 Adesso', 0], ['⏱️ Tra un\'ora', 60], ...[[13, 0], [18, 0], [20, 0], [21, 0]].map(([hh, mm]) => [`🕐 Alle ${hh}:00`, hh * 60 + mm - min]).filter(([, d]) => d > 15)];
    let tra = ore[0][1];
    const scelte = h('div', { class: 'mo-ore' });
    const ridOre = () => scelte.replaceChildren(...ore.map(([l, d]) => h('button', { type: 'button', class: 'mo-ora' + (d === tra ? ' on' : ''), onclick: () => { tra = d; ridOre(); } }, l)));
    ridOre();
    main.replaceChildren(h('div', { class: 'mo-card' }, h('div', { class: 'mo-big' }, '🎬'), h('h2', {}, 'Oggi il regista sei tu'),
      h('p', { class: 'muted' }, 'Cosa devono fotografare tutti? Scegline uno o scrivilo tu. Meglio cose che si possono fare ovunque!'),
      h('div', { class: 'mo-sugg' }, SUGGERITI.map(([e, t]) => h('button', { type: 'button', class: 'mo-chip', onclick: () => { tema.value = t; emoji = e; } }, e + ' ' + t))),
      tema, h('label', {}, 'Quando parte?'), scelte,
      h('button', { class: 'btn block mo-go', onclick: async (ev) => {
        const t = tema.value.trim(), b = ev.currentTarget; if (t.length < 2) return tema.focus();
        b.disabled = true;
        const { error } = await sb.rpc('momento_scegli', { m: mo.id, p_tema: t, p_emoji: emoji, p_tra_minuti: tra });
        if (error) { b.disabled = false; return D.toast(D.errMsg(error)); }
        D.toast(tra ? '🎬 Fatto! Parte all\'ora scelta: è una sorpresa per tutti 🤫' : '🚀 Lanciato! Tra poco arriva la notifica a tutti'); openMomento();
      } }, '🎬 Lancia il Momento')));
  }

  function scegliGiostra() {
    const N = SUGGERITI.length, passo = 360 / N, LARGO = 132, R = Math.round(LARGO / 2 / Math.tan(Math.PI / N)) + 8;
    let ang = 0, vel = 0, giu = false, ultX = 0, ultT = 0, anim = null, idx = 0;
    const carte = SUGGERITI.map(([e, t], i) => h('div', { class: 'mo-gc', style: `transform: rotateY(${i * passo}deg) translateZ(${R}px)` }, h('span', {}, e), h('b', {}, t)));
    const cil = h('div', { class: 'mo-cil' }, ...carte), giostra = h('div', { class: 'mo-giostra' }, cil, h('i', { class: 'mo-gfreccia' }));
    const tema = h('input', { type: 'text', maxlength: '80', placeholder: 'Scrivi qui il tuo tema…' });
    // suono: un "tic" a ogni scatto, come i rulli delle slot
    let AC = null; const tic = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const o = AC.createOscillator(), g = AC.createGain(), t0 = AC.currentTime; o.type = 'square'; o.frequency.value = 1800; g.gain.setValueAtTime(0.04, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.03); o.connect(g).connect(AC.destination); o.start(t0); o.stop(t0 + 0.04); } catch {} navigator.vibrate?.(4); };
    const disegna = () => {
      cil.style.transform = `translateZ(${-R}px) rotateY(${-ang}deg)`;
      const n = ((Math.round(ang / passo) % N) + N) % N;
      if (n !== idx) { idx = n; tic(); }
      carte.forEach((c, i) => { let d = Math.abs(((i * passo - ang) % 360 + 540) % 360 - 180); c.style.opacity = String(Math.max(0.12, 1 - d / 110)); c.classList.toggle('on', i === idx); });
    };
    const ferma = () => { cancelAnimationFrame(anim); anim = null; };
    const gira = () => { ferma(); const passa = () => {
      if (Math.abs(vel) > 0.35) { ang += vel; vel *= 0.955; disegna(); anim = requestAnimationFrame(passa); return; }
      const meta = Math.round(ang / passo) * passo; ang += (meta - ang) * 0.22; disegna();
      if (Math.abs(meta - ang) > 0.05) anim = requestAnimationFrame(passa); else { ang = meta; disegna(); anim = null; }
    }; anim = requestAnimationFrame(passa); };
    giostra.addEventListener('pointerdown', (e) => { giu = true; ferma(); vel = 0; ultX = e.clientX; ultT = performance.now(); giostra.setPointerCapture(e.pointerId); });
    giostra.addEventListener('pointermove', (e) => { if (!giu) return; const dx = e.clientX - ultX, now = performance.now(); ang -= dx * 0.32; vel = (-dx * 0.32) / Math.max(1, now - ultT) * 16; ultX = e.clientX; ultT = now; disegna(); });
    const su = () => { if (!giu) return; giu = false; gira(); };
    giostra.addEventListener('pointerup', su); giostra.addEventListener('pointercancel', su);
    const ora = new Date(), min = ora.getHours() * 60 + ora.getMinutes();
    const ore = [['🚀 Adesso', 0], ['⏱️ Tra un\'ora', 60], ...[[13, 0], [18, 0], [20, 0], [21, 0]].map(([hh, mm]) => [`🕐 Alle ${hh}:00`, hh * 60 + mm - min]).filter(([, d]) => d > 15)];
    let tra = ore[0][1];
    const scelte = h('div', { class: 'mo-ore' });
    const ridOre = () => scelte.replaceChildren(...ore.map(([l, d]) => h('button', { type: 'button', class: 'mo-ora' + (d === tra ? ' on' : ''), onclick: () => { tra = d; ridOre(); } }, l)));
    ridOre();
    main.replaceChildren(h('div', { class: 'mo-card' }, h('h2', {}, '🎬 Oggi il regista sei tu'),
      h('p', { class: 'muted' }, 'Fai girare la giostra col dito e fermati sul tema che vuoi.'),
      giostra,
      h('button', { type: 'button', class: 'mo-chip mo-spin', onclick: () => { vel = (Math.random() < 0.5 ? -1 : 1) * (18 + Math.random() * 16); gira(); } }, '🎰 Gira a caso'),
      h('label', { class: 'mo-perso' }, '✏️ Vuoi personalizzare?'), tema,
      h('label', {}, 'Quando parte?'), scelte,
      h('button', { class: 'btn block mo-go', onclick: async (ev) => {
        const mio = tema.value.trim(), [e0, t0] = SUGGERITI[idx], t = mio || t0, emoji = mio ? '📸' : e0, b = ev.currentTarget;
        if (mio && mio.length < 2) return tema.focus();
        b.disabled = true;
        const { error } = await sb.rpc('momento_scegli', { m: mo.id, p_tema: t, p_emoji: emoji, p_tra_minuti: tra });
        if (error) { b.disabled = false; return D.toast(D.errMsg(error)); }
        D.toast(tra ? `🎬 Fatto! «${t}» parte all'ora scelta: è una sorpresa per tutti 🤫` : '🚀 Lanciato! Tra poco arriva la notifica a tutti', 4000);
        await caricaMomento(); close(); D.aggiorna?.(); // si chiude da sola
      } }, '🎬 Lancia il Momento')));
    disegna();
  }

  function rispondi() {
    let foto = null;
    const prev = h('div', { class: 'mo-prev' }, h('span', {}, '📷'), h('small', {}, 'Nessuna foto'));
    const pick = (cattura) => { const f = h('input', { type: 'file', accept: 'image/*', ...(cattura ? { capture: 'environment' } : {}) }); f.onchange = async () => {
      const file = f.files?.[0]; if (!file) return; try { foto = await D.compressImage(file); } catch { return D.toast('Non riesco a leggere questa foto'); }
      prev.replaceChildren(h('img', { src: URL.createObjectURL(foto), alt: '' }), h('button', { class: 'mo-togli', onclick: () => { foto = null; prev.replaceChildren(h('span', {}, '📷'), h('small', {}, 'Nessuna foto')); } }, '✕')); }; f.click(); };
    const txt = h('textarea', { class: 'mo-txt', maxlength: '280', rows: 3, placeholder: 'Scrivi due parole… (o solo questo, se la foto proprio non si può)' });
    const m = restano(mo);
    const invia = h('button', { class: 'btn block mo-go', onclick: async () => {
      const testo = txt.value.trim(); if (!foto && !testo) return D.toast('Manda una foto o scrivi qualcosa 🙂');
      invia.disabled = true; invia.textContent = 'Invio…';
      let foto_path = null;
      if (foto) { foto_path = `${mo.id}/${S.me.id}.jpg`; const up = await sb.storage.from('momenti').upload(foto_path, foto, { contentType: 'image/jpeg', upsert: true }); if (up.error) { invia.disabled = false; invia.textContent = '📤 Invia'; return D.toast(D.errMsg(up.error)); } }
      const anteprima = foto ? await miniatura(foto).catch(() => null) : null; // 16 px: la vede sfocata chi non ha risposto
      const { error } = await sb.from('momento_risposte').insert({ momento_id: mo.id, circle_id: mo.circle_id, foto_path, testo: testo || null, anteprima });
      if (error) { invia.disabled = false; invia.textContent = '📤 Invia'; return D.toast(D.errMsg(error)); }
      navigator.vibrate?.([10, 30, 10]); await caricaMomento(); D.aggiornaMuro?.(); mostra(true);
    } }, '📤 Invia');
    main.replaceChildren(h('div', { class: 'mo-card' },
      h('div', { class: 'mo-tempo' + (m ? '' : ' tardi') }, m ? `⏳ Ancora ${m} minuti` : '⏰ Tempo scaduto: puoi rispondere lo stesso, in ritardo'),
      h('div', { class: 'mo-big' }, mo.emoji || '📸'), h('h2', {}, mo.tema), h('small', { class: 'muted' }, mo.scelto_da_app ? 'Tema scelto dall\'app' : `Tema scelto da ${nome(mo.regista)}`),
      prev, h('div', { class: 'mo-btns' }, h('button', { class: 'btn', onclick: () => pick(true) }, '📷 Scatta'), h('button', { class: 'btn ghost', onclick: () => pick(false) }, '🖼️ Galleria')),
      txt, invia,
      h('p', { class: 'mo-lock' }, st.quanti ? `🔒 ${st.quanti} ${st.quanti === 1 ? 'amico ha' : 'amici hanno'} già risposto. Le loro foto le vedi appena mandi la tua.` : '🔒 Le risposte degli altri le vedi solo dopo aver risposto.')));
  }

  async function mostra(appena = false) {
    const [{ data: rs }, { data: cs }] = await Promise.all([
      sb.from('momento_risposte').select('*').eq('momento_id', mo.id).order('created_at'),
      sb.from('momento_commenti').select('*').eq('momento_id', mo.id).order('created_at')]);
    const risposte = rs || [], commenti = cs || [];
    const paths = risposte.filter((r) => r.foto_path).map((r) => r.foto_path);
    const urls = new Map(); if (paths.length) { const { data } = await sb.storage.from('momenti').createSignedUrls(paths, 3600); (data || []).forEach((x) => x.signedUrl && urls.set(x.path, x.signedUrl)); }
    const tile = (r) => h('figure', { class: 'mo-tile' + (r.foto_path ? '' : ' solo-testo') + (r.user_id === S.me.id ? ' mia' : '') },
      r.foto_path ? h('img', { src: urls.get(r.foto_path) || '', alt: '', loading: 'lazy', onclick: (e) => grande(e.target.src, r) }) : h('blockquote', {}, `“${r.testo}”`),
      h('figcaption', {}, D.avatarEl({ ...D.person(r.user_id), id: r.user_id }, 'sm'), h('b', {}, nome(r.user_id)), r.in_ritardo ? h('span', { class: 'mo-rit' }, '⏰ in ritardo') : h('small', {}, hhmm(r.created_at))),
      r.foto_path && r.testo ? h('p', {}, r.testo) : null);
    const lista = h('div', { class: 'mo-com' }, commenti.map((c) => h('div', { class: 'nzc-c' + (c.user_id === S.me.id ? ' mio' : '') }, D.avatarEl({ ...D.person(c.user_id), id: c.user_id }, 'sm'), h('div', { class: 'nzc-b' }, h('b', {}, nome(c.user_id), h('small', {}, ' · ' + hhmm(c.created_at))), h('span', {}, c.testo)))));
    const inp = h('input', { class: 'nzc-in', maxlength: '300', placeholder: 'Commenta il Momento…', enterkeyhint: 'send', onkeydown: (e) => { if (e.key === 'Enter') manda(); } });
    const manda = async () => { const t = inp.value.trim(); if (!t) return; inp.value = ''; const { error } = await sb.from('momento_commenti').insert({ momento_id: mo.id, circle_id: mo.circle_id, testo: t }); if (error) D.toast(D.errMsg(error)); };
    const mancano = Math.max(0, (S.members?.size || 0) - risposte.length);
    main.replaceChildren(h('div', { class: 'mo-testa' }, h('span', {}, mo.emoji || '📸'), h('div', {}, h('b', {}, mo.tema), h('small', {}, `${risposte.length} ${risposte.length === 1 ? 'risposta' : 'risposte'}${mancano ? ` · mancano ${mancano}` : ' · ci sono tutti! 🎉'}`))),
      appena ? h('div', { class: 'mo-ok' }, '✅ Mandata! Ecco cosa hanno fatto gli altri 👇') : '',
      h('div', { class: 'mo-collage n' + Math.min(risposte.length, 5) }, risposte.map(tile)),
      h('h3', { class: 'mo-h3' }, '💬 Commenti'), commenti.length ? lista : h('p', { class: 'muted small' }, 'Ancora nessun commento: rompi il ghiaccio!'),
      h('div', { class: 'nzc-scrivi' }, inp, h('button', { class: 'nzc-invia', 'aria-label': 'Invia', onclick: manda }, '➤')),
      h('p', { class: 'mo-lock' }, '🔒 Foto e commenti li vede solo chi ha risposto.'));
    if (!ch) ch = sb.channel('momento-' + mo.id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'momento_risposte', filter: `momento_id=eq.${mo.id}` }, () => mostra())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'momento_commenti', filter: `momento_id=eq.${mo.id}` }, () => mostra()).subscribe();
  }
  function grande(src, r) {
    if (!src) return; const ov = h('div', { class: 'mo-zoom', onclick: () => ov.remove() }, h('img', { src, alt: '' }), h('div', {}, h('b', {}, nome(r.user_id)), r.testo ? ' · ' + r.testo : '')); document.body.append(ov);
  }
}
export function closeMomento() { close(); }
function close() { clearInterval(timer); if (!view) return; view.stop(); view.root.remove(); view = null; document.body.style.overflow = ''; }

// miniatura minuscola (16 px) della foto: ingrandita e sfocata fa vedere "che c'è qualcosa" senza svelare niente
async function miniatura(blob) {
  const img = await createImageBitmap(blob), c = document.createElement('canvas'), k = 16 / Math.max(img.width, img.height);
  c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.6);
}
// 💬 la scheda del Momento in chat. Chi ha risposto vede tutto; chi no vede foto sfocate e commenti a metà, con un invito
const INVITI = ['Le foto le vede solo chi partecipa 👀', 'Chi risponde sblocca tutto, chi no resta col naso appiccicato al vetro 🙈', 'Un\'ora, una foto: la prossima volta non fartelo scappare 📸', 'Anche una foto storta vale: l\'importante è esserci 😄'];
export function momentoChatCard(msg) {
  const { h, sb, S } = D;
  const el = h('div', { class: 'bubble mo-chat' }, h('div', { class: 'mo-chat-top' }, h('span', { class: 'mo-chat-e' }, '🎬'), h('div', {}, h('small', {}, 'MOMENTO DEL GIORNO'), h('b', {}, msg.body?.replace(/^\S+ Momento: /, '') || '…'))));
  (async () => {
    const { data: x } = await sb.rpc('momento_chat', { m: msg.momento_id }); if (!x || !Array.isArray(x.chi)) return;
    const oggiQui = x.giorno === oggi(), finito = !x.scade_alle || Date.parse(x.scade_alle) < Date.now();
    el.querySelector('.mo-chat-e').textContent = x.emoji || '📸';
    const urls = new Map();
    if (x.io) { const paths = x.chi.map((r) => r.foto).filter(Boolean); if (paths.length) { const { data } = await sb.storage.from('momenti').createSignedUrls(paths, 3600); (data || []).forEach((u) => u.signedUrl && urls.set(u.path, u.signedUrl)); } }
    const tess = x.chi.slice(0, 6).map((r) => {
      const chi = D.person(r.u), av = D.avatarEl(chi), nome = h('small', { class: 'mo-chat-n' }, chi?.username || '…');
      let fondo;
      if (r.foto && x.io && urls.get(r.foto)) fondo = h('img', { src: urls.get(r.foto), alt: '', loading: 'lazy' });
      else if (r.foto) fondo = h('div', { class: 'mo-chat-sfoc', style: r.anteprima ? `background-image:url(${r.anteprima})` : '' });
      else fondo = h('div', { class: 'mo-chat-solotesto' }, '💬');
      const testo = r.testo ? h('div', { class: 'mo-chat-t' }, r.testo, r.tagliato ? h('span', { class: 'mo-chat-coperto' }, ' ░░░░░ ░░░ ░░░░') : '') : null;
      return h('div', { class: 'mo-chat-tile' + (x.io ? '' : ' chiuso') }, fondo, av, nome, testo);
    });
    const n = x.chi.length;
    el.append(n ? h('div', { class: 'mo-chat-grid' }, ...tess) : h('p', { class: 'mo-chat-vuoto' }, 'Ancora nessuna risposta: sii il primo! 🏁'),
      n > 6 ? h('small', { class: 'mo-chat-altri' }, `+ altri ${n - 6}`) : '');
    const apri = () => { if (oggiQui && msg.circle_id === S.circleId) openMomento(); };
    if (x.io) { if (oggiQui) el.append(h('button', { class: 'mo-chat-btn', onclick: apri }, '👀 Guarda tutto il Momento')); }
    else if (oggiQui) el.append(h('div', { class: 'mo-chat-invito' }, h('b', {}, finito ? '⏰ Il tempo è scaduto, ma puoi ancora rispondere (in ritardo)' : '🙈 Rispondi per sbloccare le foto di tutti!'), h('button', { class: 'mo-chat-btn', onclick: apri }, '📸 Rispondi ora')));
    else el.append(h('div', { class: 'mo-chat-invito' }, h('b', {}, `🙈 Te lo sei perso! ${INVITI[(msg.id || '').charCodeAt(0) % INVITI.length]}`), h('small', {}, 'La prossima volta rispondi entro un\'ora quando arriva la notifica.')));
  })();
  return el;
}

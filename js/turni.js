// 🧹 Turni della cerchia — i piatti, il cane, chi guida sabato.
// Nel giro ci sono amici della cerchia (ricevono la notifica "tocca a te") e anche persone senza l'app, scritte col nome.
// Il turno passa da solo ogni giorno o ogni settimana, oppure quando chi è di turno preme "✅ Fatto".
// Gli avvisi li manda il database (turni_tick, ogni 5 minuti): all'ora scelta, o subito quando il turno passa.
let D, view = null;
export function initTurni(deps) { D = deps; }
const EMOJI = ['🧽', '🧹', '🐕', '🚗', '🗑️', '🛒', '🧺', '🍳', '🪴', '🐈', '🚿', '🎲'];
const GIRI = [['fatto', '✅ Quando uno ha fatto'], ['giorno', '📅 Ogni giorno'], ['settimana', '🗓️ Ogni settimana']];
const MODELLI = [['🧽', 'Piatti'], ['🗑️', 'Spazzatura'], ['🐕', 'Portare fuori il cane'], ['🚗', 'Chi guida'], ['🛒', 'Spesa'], ['🧺', 'Lavatrice']];

export async function openTurni() {
  close();
  const { h, S, sb } = D;
  const root = h('div', { class: 'chess-root tn-root' }); document.body.append(root); document.body.style.overflow = 'hidden';
  const top = h('div', { class: 'cg-top' }), main = h('div', { class: 'tn-main' });
  root.append(top, main);
  let turni = [], ch = null;
  const oggi = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Rome' });
  const chi = (p) => (p?.u ? (p.u === S.me.id ? 'Tu' : D.person(p.u).username) : p?.n || '?');
  const avatar = (p, cls = '') => (p?.u ? D.avatarEl({ ...D.person(p.u), id: p.u }, cls) : h('span', { class: 'tn-iniz ' + cls }, (p?.n || '?').trim().charAt(0).toUpperCase()));
  const adesso = (t) => t.persone[t.indice % t.persone.length];
  const log = (t, azione, c) => sb.from('turni_log').insert({ turno_id: t.id, circle_id: t.circle_id, azione, chi: c }).then(() => {});

  async function load() {
    const { data, error } = await sb.from('turni').select('*').eq('circle_id', S.circleId).eq('archiviato', false).order('created_at');
    if (error) return main.replaceChildren(h('p', { class: 'muted' }, D.errMsg(error)));
    turni = data || []; draw();
  }
  function header() {
    top.replaceChildren(h('button', { class: 'topo-x', 'aria-label': 'Chiudi', onclick: close }, '✕'),
      h('div', { class: 'cg-title' }, h('b', {}, '🧹 Turni'), h('span', {}, S.circles.find((c) => c.id === S.circleId)?.name || '')), h('span', { style: 'width:42px' }));
  }
  function draw() {
    header();
    const miei = turni.filter((t) => adesso(t)?.u === S.me.id && t.fatto_il !== oggi());
    main.replaceChildren(
      miei.length ? h('div', { class: 'tn-avviso' }, `👉 Oggi tocca a te: ${miei.map((t) => t.emoji + ' ' + t.nome).join(', ')}`) : '',
      turni.length ? h('div', { class: 'tn-cards' }, turni.map(card)) : h('div', { class: 'card tn-vuoto' }, h('div', { style: 'font-size:3rem' }, '🧹'), h('b', {}, 'Nessun turno ancora'),
        h('p', { class: 'muted small' }, 'I piatti, la spazzatura, il cane, chi guida: l\'app tiene il giro e avvisa chi è di turno.')),
      h('button', { class: 'btn block tn-new', onclick: () => modifica() }, '➕ Nuovo turno'));
  }
  function card(t) {
    const n = t.persone.length, ora = adesso(t), mio = ora?.u === S.me.id, fatto = t.fatto_il === oggi();
    const prossimi = Array.from({ length: Math.min(n - 1, 4) }, (_, i) => t.persone[(t.indice + 1 + i) % n]);
    const quando = t.giro === 'giorno' ? 'oggi' : t.giro === 'settimana' ? 'questa settimana' : 'adesso';
    return h('div', { class: 'tn-card' + (mio ? ' mio' : '') + (fatto ? ' fatto' : '') },
      h('div', { class: 'tn-head' }, h('span', { class: 'tn-emo' }, t.emoji), h('div', { class: 'tn-tit' }, h('b', {}, t.nome),
        h('small', {}, (GIRI.find((g) => g[0] === t.giro)?.[1] || '').replace(/^\S+ /, '') + (t.giro === 'fatto' ? '' : ` · avviso alle ${t.ora_avviso.slice(0, 5)}`))),
        h('button', { class: 'tn-opz', 'aria-label': 'Modifica', onclick: () => modifica(t) }, '⋯')),
      h('div', { class: 'tn-ora' }, avatar(ora, 'tn-big'), h('div', {}, h('small', {}, mio ? `Tocca a te ${quando}` : `${quando[0].toUpperCase() + quando.slice(1)} tocca a`), h('b', {}, mio ? '👉 Tu!' : chi(ora)),
        fatto ? h('span', { class: 'tn-ok' }, '✅ Fatto oggi') : null)),
      h('div', { class: 'tn-poi' }, h('small', {}, 'Poi:'), prossimi.map((p) => h('span', { class: 'tn-chip' }, avatar(p, 'sm'), chi(p)))),
      h('div', { class: 'tn-btns' },
        fatto && t.giro !== 'fatto' ? null : h('button', { class: 'btn tn-fatto', onclick: () => segnaFatto(t) }, t.giro === 'fatto' ? '✅ Fatto: passa al prossimo' : '✅ Fatto'),
        h('button', { class: 'btn ghost tn-scambia', onclick: () => scambia(t) }, '🔄 Scambia')));
  }
  async function segnaFatto(t) {
    const prima = adesso(t), patch = t.giro === 'fatto' ? { indice: (t.indice + 1) % t.persone.length, fatto_il: null } : { fatto_il: oggi() };
    Object.assign(t, patch); draw(); navigator.vibrate?.([8, 20, 8]); festa();
    const { error } = await sb.from('turni').update(patch).eq('id', t.id); if (error) { D.toast(D.errMsg(error)); return load(); }
    log(t, 'fatto', chi(prima));
    if (t.giro === 'fatto') D.toast(`Bravo! Ora tocca a ${chi(adesso(t))} ${t.emoji}`);
  }
  function scambia(t) {
    const n = t.persone.length, i0 = t.indice % n;
    D.openSheet(h('div', {}, h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, `🔄 Scambia · ${t.emoji} ${t.nome}`), h('button', { class: 'btn plain', onclick: D.closeSheet }, '✕')),
      h('p', { class: 'muted small' }, `Adesso tocca a ${chi(t.persone[i0])}. Con chi fa cambio? Si scambiano di posto nel giro.`),
      h('div', { class: 'tn-scegli' }, t.persone.map((p, i) => i === i0 ? null : h('button', { class: 'tn-chip big', onclick: async () => {
        const per = [...t.persone]; [per[i0], per[i]] = [per[i], per[i0]];
        D.closeSheet(); t.persone = per; t.fatto_il = null; draw();
        const { error } = await sb.from('turni').update({ persone: per, fatto_il: null, avvisato_indice: null }).eq('id', t.id); // avvisato_indice vuoto: il database avvisa chi è di turno ora
        if (error) { D.toast(D.errMsg(error)); return load(); }
        log(t, 'scambio', `${chi(per[i])} ↔ ${chi(per[i0])}`); D.toast(`Fatto: ora tocca a ${chi(per[i0])}`);
      } }, avatar(p, 'sm'), chi(p))))));
  }
  function modifica(t = null) {
    const membri = [...(S.members?.keys?.() || [])];
    let emoji = t?.emoji || '🧽', giro = t?.giro || 'fatto', per = t ? t.persone.map((p) => ({ ...p })) : [];
    const nome = h('input', { type: 'text', maxlength: '60', placeholder: 'Es. Piatti, Spazzatura, Chi guida…', value: t?.nome || '' });
    const ora = h('input', { type: 'time', value: (t?.ora_avviso || '09:00').slice(0, 5) });
    const emo = h('div', { class: 'tn-emoji' }), giri = h('div', { class: 'tn-giri' }), lista = h('div', { class: 'tn-per' }), amici = h('div', { class: 'tn-amici' }), oraBox = h('div', {}, h('label', {}, '🔔 A che ora avviso chi è di turno?'), ora);
    const esterno = h('input', { type: 'text', maxlength: '30', placeholder: 'Nome di chi non ha l\'app (es. Nonna)' });
    const rid = () => {
      emo.replaceChildren(...EMOJI.map((e) => h('button', { type: 'button', class: 'tn-e' + (e === emoji ? ' on' : ''), onclick: () => { emoji = e; rid(); } }, e)));
      giri.replaceChildren(...GIRI.map(([k, l]) => h('button', { type: 'button', class: 'tn-g' + (k === giro ? ' on' : ''), onclick: () => { giro = k; rid(); } }, l)));
      oraBox.hidden = giro === 'fatto';
      lista.replaceChildren(...(per.length ? per.map((p, i) => h('div', { class: 'tn-riga' }, h('b', {}, i + 1), avatar(p, 'sm'), h('span', {}, chi(p)),
        h('button', { type: 'button', class: 'tn-mini', disabled: !i, 'aria-label': 'Su', onclick: () => { [per[i - 1], per[i]] = [per[i], per[i - 1]]; rid(); } }, '↑'),
        h('button', { type: 'button', class: 'tn-mini', 'aria-label': 'Togli', onclick: () => { per.splice(i, 1); rid(); } }, '✕'))) : [h('p', { class: 'muted small', style: 'margin:4px 0' }, 'Tocca gli amici qui sotto nell\'ordine del giro.')]));
      amici.replaceChildren(...membri.filter((u) => !per.some((p) => p.u === u)).map((u) => h('button', { type: 'button', class: 'tn-chip', onclick: () => { per.push({ u }); rid(); } }, avatar({ u }, 'sm'), u === S.me.id ? 'Io' : D.person(u).username, ' ＋')));
    };
    rid();
    const salva = async (e) => {
      e.preventDefault(); const nm = nome.value.trim();
      if (!nm) return nome.focus(); if (per.length < 2) return D.toast('Servono almeno 2 persone nel giro');
      const riga = { nome: nm, emoji, giro, ora_avviso: ora.value || '09:00', persone: per };
      if (t) {
        const cambiato = JSON.stringify(per) !== JSON.stringify(t.persone);
        const { error } = await sb.from('turni').update({ ...riga, ...(cambiato ? { indice: Math.min(t.indice, per.length - 1), avvisato_indice: null } : {}) }).eq('id', t.id);
        if (error) return D.toast(D.errMsg(error)); log(t, 'modificato', null);
      } else {
        const { data, error } = await sb.from('turni').insert({ ...riga, circle_id: S.circleId }).select().single();
        if (error) return D.toast(D.errMsg(error)); log(data, 'creato', null);
        sb.from('messages').insert({ circle_id: S.circleId, user_id: S.me.id, body: `🧹 Nuovo turno: ${emoji} «${nm}». Si comincia con ${chi(per[0])}! (Extra → Utilità → Turni)` }).then(() => {});
      }
      D.closeSheet(); load();
    };
    D.openSheet(h('form', { class: 'tn-form', onsubmit: salva },
      h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, t ? `${t.emoji} Modifica turno` : '🧹 Nuovo turno'), h('button', { type: 'button', class: 'btn plain', onclick: D.closeSheet }, '✕')),
      t ? '' : h('div', { class: 'tn-modelli' }, MODELLI.map(([e, n]) => h('button', { type: 'button', class: 'tn-chip', onclick: () => { emoji = e; nome.value = n; rid(); } }, e + ' ' + n))),
      h('label', {}, 'Cosa'), nome, emo,
      h('label', {}, '👥 Chi c\'è nel giro (in ordine)'), lista, amici,
      h('div', { class: 'row', style: 'gap:6px;margin-top:6px' }, esterno, h('button', { type: 'button', class: 'btn small', onclick: () => { const n = esterno.value.trim(); if (!n) return; per.push({ n }); esterno.value = ''; rid(); } }, '＋')),
      h('p', { class: 'muted small', style: 'margin:4px 0 0' }, 'Chi non ha l\'app non riceve la notifica, ma il turno si vede lo stesso.'),
      h('label', {}, '🔁 Quando passa il turno?'), giri, oraBox,
      h('button', { class: 'btn block', style: 'margin-top:14px' }, t ? '💾 Salva' : 'Crea il turno'),
      t ? h('button', { type: 'button', class: 'btn ghost block', style: 'margin-top:8px', onclick: async () => {
        D.closeSheet(); if (!(await D.askConfirm('Archiviare il turno?', 'Sparisce dall\'elenco per tutti e non manda più avvisi.', 'Archivia'))) return;
        await sb.from('turni').update({ archiviato: true }).eq('id', t.id); D.toast('Turno archiviato'); load(); } }, '📦 Archivia turno') : ''));
  }
  function festa() { for (let k = 0; k < 16; k++) { const s = h('span', { class: 'bo-fly' }, ['✅', '✨', '🧽', '⭐'][k % 4]); s.style.left = innerWidth / 2 + 'px'; s.style.top = innerHeight * 0.45 + 'px'; s.style.zIndex = 100; s.style.setProperty('--dx', (Math.random() - 0.5) * 260 + 'px'); s.style.setProperty('--dy', -60 - Math.random() * 220 + 'px'); document.body.append(s); setTimeout(() => s.remove(), 1200); } }
  ch = sb.channel('turni-' + S.circleId).on('postgres_changes', { event: '*', schema: 'public', table: 'turni', filter: `circle_id=eq.${S.circleId}` }, () => load()).subscribe();
  view = { root, stop: () => sb.removeChannel(ch) };
  header(); main.append(h('p', { class: 'muted' }, 'Carico…')); await load();
}
export function closeTurni() { close(); }
function close() { if (!view) return; view.stop(); view.root.remove(); view = null; document.body.style.overflow = ''; }

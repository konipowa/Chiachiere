// 📝 Liste condivise della cerchia — la spesa, "chi porta cosa" alla grigliata, la valigia…
// Si aggiornano in tempo reale: quando uno spunta, gli altri lo vedono subito.
// "Lo porto io" assegna una voce a te (utile per le feste). Le voci fatte scivolano in fondo.
let D, view = null;
export function initListe(deps) { D = deps; }
const MODELLI = [
  { emoji: '🛒', title: 'Spesa', voci: [] },
  { emoji: '🍖', title: 'Grigliata: chi porta cosa', voci: ['Carne', 'Salsicce', 'Pane', 'Carbonella', 'Bibite', 'Birra', 'Piatti e bicchieri', 'Dolce'] },
  { emoji: '🎉', title: 'Festa', voci: ['Torta', 'Candeline', 'Bibite', 'Patatine', 'Musica', 'Regalo'] },
  { emoji: '🧳', title: 'Cose da portare in gita', voci: ['Documenti', 'Caricatore', 'Costume', 'Crema solare', 'Asciugamano'] },
  { emoji: '🎬', title: 'Film da vedere', voci: [] },
  { emoji: '📝', title: 'Lista', voci: [] },
];

export async function openListe(focusId = null) {
  close();
  const { h, S, sb } = D;
  const root = h('div', { class: 'chess-root ls-root' }); document.body.append(root); document.body.style.overflow = 'hidden';
  const top = h('div', { class: 'cg-top' }), main = h('div', { class: 'ls-main' });
  root.append(top, main);
  let liste = [], voci = [], aperta = focusId, ch = null;
  const nome = (id) => (id === S.me.id ? 'Tu' : D.person(id).username);

  async function load() {
    const [{ data: l }, { data: v }] = await Promise.all([
      sb.from('liste').select('*').eq('circle_id', S.circleId).eq('archiviata', false).order('created_at', { ascending: false }),
      sb.from('lista_voci').select('*').eq('circle_id', S.circleId).order('created_at'),
    ]);
    liste = l || []; voci = v || []; draw();
  }
  function draw() { if (aperta && liste.some((x) => x.id === aperta)) drawLista(); else { aperta = null; drawElenco(); } }
  function header(titolo, sub, back, extra) {
    top.replaceChildren(h('button', { class: 'topo-x', 'aria-label': back ? 'Indietro' : 'Chiudi', onclick: back || close }, back ? '‹' : '✕'),
      h('div', { class: 'cg-title' }, h('b', {}, titolo), h('span', {}, sub)), extra || h('span', { style: 'width:42px' }));
  }
  function drawElenco() {
    header('📝 Liste', S.circles.find((c) => c.id === S.circleId)?.name || '');
    const cards = liste.map((l) => {
      const vs = voci.filter((v) => v.lista_id === l.id), fatte = vs.filter((v) => v.fatto).length, pct = vs.length ? Math.round((fatte / vs.length) * 100) : 0;
      const miei = vs.filter((v) => v.porta === S.me.id && !v.fatto).length;
      return h('button', { class: 'ls-card' + (vs.length && fatte === vs.length ? ' finita' : ''), onclick: () => { aperta = l.id; draw(); } },
        h('span', { class: 'ls-card-emo' }, l.emoji),
        h('div', { class: 'ls-card-t' }, h('b', {}, l.title), h('small', {}, vs.length ? `${fatte}/${vs.length} fatte` + (miei ? ` · ${miei} da portare tu` : '') : 'Vuota: aggiungi le prime voci'),
          h('div', { class: 'ls-bar' }, h('i', { style: `width:${pct}%` }))),
        h('span', { class: 'ls-card-go' }, vs.length && fatte === vs.length ? '✅' : '›'));
    });
    main.replaceChildren(
      h('button', { class: 'btn block ls-new', onclick: nuova }, '➕ Nuova lista'),
      cards.length ? h('div', { class: 'ls-cards' }, cards) : h('div', { class: 'card ls-vuoto' }, h('div', { style: 'font-size:3rem' }, '📝'), h('b', {}, 'Nessuna lista ancora'), h('p', { class: 'muted small' }, 'La spesa, chi porta cosa alla grigliata, la valigia per la gita… tutti la vedono e la spuntano insieme.')));
  }
  function drawLista() {
    const l = liste.find((x) => x.id === aperta), vs = voci.filter((v) => v.lista_id === l.id);
    const prev = main.querySelector('.ls-add input'), keep = prev?.value || '', focus = prev && document.activeElement === prev;
    const da = vs.filter((v) => !v.fatto), fatte = vs.filter((v) => v.fatto);
    header(`${l.emoji} ${l.title}`, `${fatte.length}/${vs.length} fatte`, () => { aperta = null; draw(); },
      h('button', { class: 'topo-x', 'aria-label': 'Opzioni', onclick: () => opzioni(l) }, '⋯'));
    const inp = h('input', { type: 'text', placeholder: 'Aggiungi… (es. 2 kg di salsicce)', maxlength: '120', enterkeyhint: 'done' }); inp.value = keep; if (focus) setTimeout(() => inp.focus(), 0);
    const form = h('form', { class: 'ls-add', onsubmit: async (e) => { e.preventDefault(); const t = inp.value.trim(); if (!t) return; inp.value = '';
      const tmp = { id: 'tmp' + Date.now(), lista_id: l.id, circle_id: S.circleId, testo: t, fatto: false, porta: null, created_by: S.me.id, created_at: new Date().toISOString() };
      voci.push(tmp); drawLista(); main.querySelector('.ls-add input')?.focus();
      const { data, error } = await sb.from('lista_voci').insert({ lista_id: l.id, circle_id: S.circleId, testo: t }).select().single();
      if (error) { voci = voci.filter((v) => v !== tmp); drawLista(); return D.toast(D.errMsg(error)); }
      Object.assign(tmp, data); } }, inp, h('button', { class: 'btn round', 'aria-label': 'Aggiungi' }, '+'));
    main.replaceChildren(form,
      vs.length ? '' : h('p', { class: 'muted small', style: 'text-align:center;margin:20px 0' }, 'Scrivi qui sopra e premi invio: ogni voce compare a tutti.'),
      h('div', { class: 'ls-voci' }, da.map(voce)),
      fatte.length ? h('div', { class: 'ls-sep' }, h('span', {}, `✓ Fatte (${fatte.length})`), h('button', { class: 'linkbtn small', onclick: () => pulisci(l) }, 'Togli le fatte')) : '',
      h('div', { class: 'ls-voci fatte' }, fatte.map(voce)));
  }
  function voce(v) {
    const porta = v.porta ? D.person(v.porta) : null;
    const el = h('div', { class: 'ls-voce' + (v.fatto ? ' fatto' : '') },
      h('button', { class: 'ls-chk', 'aria-label': v.fatto ? 'Togli la spunta' : 'Spunta', onclick: () => spunta(v, el) }, v.fatto ? '✓' : ''),
      h('div', { class: 'ls-voce-t', onclick: () => spunta(v, el) }, h('span', {}, v.testo), v.fatto && v.fatto_da ? h('small', {}, `fatto da ${nome(v.fatto_da)}`) : porta ? h('small', { class: 'porta' }, `${v.porta === S.me.id ? 'Lo porti tu' : 'Lo porta ' + porta.username}`) : null),
      v.fatto ? '' : h('button', { class: 'ls-porta' + (v.porta ? ' on' : ''), title: 'Lo porto io', onclick: () => portoIo(v) }, porta ? D.avatarEl(porta, 'sm') : '🙋'),
      h('button', { class: 'ls-del', 'aria-label': 'Elimina', onclick: () => elimina(v) }, '✕'));
    return el;
  }
  async function spunta(v, el) {
    v.fatto = !v.fatto; v.fatto_da = v.fatto ? S.me.id : null; navigator.vibrate?.(v.fatto ? [8, 20, 8] : 5);
    el.classList.toggle('fatto', v.fatto); el.classList.add('scatto'); setTimeout(drawLista, 320);
    const { error } = await sb.from('lista_voci').update({ fatto: v.fatto, fatto_da: v.fatto_da }).eq('id', v.id);
    if (error) D.toast(D.errMsg(error));
    const l = liste.find((x) => x.id === v.lista_id), vs = voci.filter((x) => x.lista_id === v.lista_id);
    if (v.fatto && vs.length > 1 && vs.every((x) => x.fatto)) { festa(); sb.from('messages').insert({ circle_id: S.circleId, user_id: S.me.id, body: `✅ Lista «${l.title}» completata!` }).then(() => {}); }
  }
  async function portoIo(v) {
    v.porta = v.porta === S.me.id ? null : S.me.id; drawLista(); navigator.vibrate?.(6);
    const { error } = await sb.from('lista_voci').update({ porta: v.porta }).eq('id', v.id); if (error) D.toast(D.errMsg(error));
  }
  async function elimina(v) { voci = voci.filter((x) => x !== v); drawLista(); const { error } = await sb.from('lista_voci').delete().eq('id', v.id); if (error) D.toast(D.errMsg(error)); }
  async function pulisci(l) { const ids = voci.filter((v) => v.lista_id === l.id && v.fatto).map((v) => v.id); voci = voci.filter((v) => !ids.includes(v.id)); drawLista(); await sb.from('lista_voci').delete().in('id', ids); }
  function festa() { for (let k = 0; k < 22; k++) { const s = h('span', { class: 'bo-fly' }, ['✅', '🎉', '✨', '⭐'][k % 4]); s.style.left = innerWidth / 2 + 'px'; s.style.top = innerHeight * 0.4 + 'px'; s.style.zIndex = 100; s.style.setProperty('--dx', (Math.random() - 0.5) * 340 + 'px'); s.style.setProperty('--dy', -60 - Math.random() * 280 + 'px'); s.style.animationDelay = k * 25 + 'ms'; document.body.append(s); setTimeout(() => s.remove(), 1700); } }
  function nuova() {
    let scelto = MODELLI[0];
    const titolo = h('input', { type: 'text', maxlength: '60', value: scelto.title });
    const grid = h('div', { class: 'ls-modelli' });
    const drawM = () => grid.replaceChildren(...MODELLI.map((m) => h('button', { type: 'button', class: 'ls-mod' + (m === scelto ? ' on' : ''), onclick: () => { scelto = m; titolo.value = m.title; drawM(); } }, h('span', {}, m.emoji), m.title.split(':')[0])));
    drawM();
    D.openSheet(h('form', { onsubmit: async (e) => { e.preventDefault(); const t = titolo.value.trim(); if (!t) return;
      const { data, error } = await sb.from('liste').insert({ circle_id: S.circleId, title: t, emoji: scelto.emoji }).select().single();
      if (error) return D.toast(D.errMsg(error));
      if (scelto.voci.length) await sb.from('lista_voci').insert(scelto.voci.map((x) => ({ lista_id: data.id, circle_id: S.circleId, testo: x })));
      sb.from('messages').insert({ circle_id: S.circleId, user_id: S.me.id, body: `📝 Nuova lista: ${scelto.emoji} «${t}». Aggiungete e spuntate in Extra → Utilità → Liste!` }).then(() => {});
      D.closeSheet(); aperta = data.id; load(); } },
      h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, '📝 Nuova lista'), h('button', { type: 'button', class: 'btn plain', onclick: D.closeSheet }, '✕')),
      h('label', {}, 'Che lista è?'), grid, h('label', {}, 'Nome'), titolo,
      h('button', { class: 'btn block', style: 'margin-top:12px' }, 'Crea lista')));
  }
  function opzioni(l) {
    const t = h('input', { type: 'text', maxlength: '60', value: l.title });
    D.openSheet(h('div', {}, h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, `${l.emoji} ${l.title}`), h('button', { class: 'btn plain', onclick: D.closeSheet }, '✕')),
      h('label', {}, 'Rinomina'), t,
      h('button', { class: 'btn block', style: 'margin-top:8px', onclick: async () => { if (!t.value.trim()) return; await sb.from('liste').update({ title: t.value.trim() }).eq('id', l.id); D.closeSheet(); load(); } }, '💾 Salva nome'),
      h('button', { class: 'btn ghost block', style: 'margin-top:8px', onclick: async () => { await sb.from('lista_voci').update({ fatto: false, fatto_da: null }).eq('lista_id', l.id); D.closeSheet(); load(); } }, '🔄 Togli tutte le spunte (per riusarla)'),
      h('button', { class: 'btn ghost block', style: 'margin-top:8px', onclick: async () => { await sb.from('liste').update({ archiviata: true }).eq('id', l.id); D.closeSheet(); aperta = null; load(); D.toast('Lista archiviata'); } }, '📦 Archivia'),
      l.created_by === S.me.id ? h('button', { class: 'btn ghost block', style: 'margin-top:8px;color:#d9534f', onclick: async () => { D.closeSheet(); if (!(await D.askConfirm('Eliminare la lista?', 'Sparisce per tutti, con tutte le voci.', 'Elimina'))) return; await sb.from('liste').delete().eq('id', l.id); aperta = null; load(); } }, '🗑️ Elimina') : ''));
  }
  ch = sb.channel('liste-' + S.circleId).on('postgres_changes', { event: '*', schema: 'public', table: 'lista_voci', filter: `circle_id=eq.${S.circleId}` }, (p) => {
    if (p.eventType === 'DELETE') voci = voci.filter((v) => v.id !== p.old.id);
    else { const i = voci.findIndex((v) => v.id === p.new.id); if (i >= 0) voci[i] = p.new; else if (!voci.some((v) => v.id.startsWith?.('tmp') && v.testo === p.new.testo)) voci.push(p.new); }
    draw();
  }).subscribe();
  view = { root, stop: () => sb.removeChannel(ch) };
  header('📝 Liste', ''); main.append(h('p', { class: 'muted' }, 'Carico…')); await load();
}
function close() { if (!view) return; view.stop(); view.root.remove(); view = null; document.body.style.overflow = ''; }

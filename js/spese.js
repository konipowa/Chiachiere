// 💸 Spese di gruppo — chi ha pagato cosa, chi deve quanto a chi (stile Splitwise), per cerchia.
// Ogni spesa ha un "conto" (es. Generale, Gita a Grado) così le gite non si mischiano.
// I saldi si calcolano qui: chi paga va in credito, chi partecipa va in debito per la sua quota.
// "Chi deve a chi" usa il minimo numero di pagamenti. Saldare = registrare un rimborso.
let D, view = null;
export function initSpese(deps) { D = deps; }
const CAT = [['🍕', 'Cena'], ['🍺', 'Bar'], ['🛒', 'Spesa'], ['⛽', 'Benzina'], ['🎟️', 'Biglietti'], ['🏠', 'Casa'], ['🎁', 'Regalo'], ['🚕', 'Viaggio'], ['✨', 'Altro']];
const eur = (c) => (c / 100).toLocaleString('it-IT', { style: 'currency', currency: 'EUR' });
const parseEur = (s) => { const v = Math.round(parseFloat(String(s).replace(/\s/g, '').replace(',', '.')) * 100); return Number.isFinite(v) ? v : NaN; };
function dividi(tot, ids) { // in parti uguali, i centesimi avanzati ai primi
  const base = Math.floor(tot / ids.length), resto = tot - base * ids.length, out = {};
  ids.forEach((id, i) => (out[id] = base + (i < resto ? 1 : 0))); return out;
}
export function saldi(spese) {
  const b = new Map();
  for (const s of spese) {
    b.set(s.payer, (b.get(s.payer) || 0) + s.amount_cents);
    for (const [u, c] of Object.entries(s.split)) b.set(u, (b.get(u) || 0) - c);
  }
  return b;
}
export function chiDeve(b) { // minimo numero di pagamenti (greedy sui più grandi)
  const cred = [...b].filter(([, v]) => v > 0).map(([u, v]) => [u, v]).sort((a, c) => c[1] - a[1]);
  const deb = [...b].filter(([, v]) => v < 0).map(([u, v]) => [u, -v]).sort((a, c) => c[1] - a[1]);
  const out = []; let i = 0, j = 0;
  while (i < deb.length && j < cred.length) {
    const x = Math.min(deb[i][1], cred[j][1]); if (x > 0) out.push({ da: deb[i][0], a: cred[j][0], c: x });
    deb[i][1] -= x; cred[j][1] -= x; if (!deb[i][1]) i++; if (!cred[j][1]) j++;
  }
  return out;
}

export async function openSpese() {
  close();
  const { h, S, sb } = D;
  const root = h('div', { class: 'chess-root sp-root' }); document.body.append(root); document.body.style.overflow = 'hidden';
  const main = h('div', { class: 'sp-main' });
  let tutte = [], conto = localStorage.getItem('sp-conto-' + S.circleId) || 'Generale', ch = null;
  const membri = () => [...S.members.values()];
  root.append(h('div', { class: 'cg-top' }, h('button', { class: 'topo-x', 'aria-label': 'Chiudi', onclick: close }, '✕'),
    h('div', { class: 'cg-title' }, h('b', {}, '💸 Spese di gruppo'), h('span', {}, S.circles.find((c) => c.id === S.circleId)?.name || '')),
    h('button', { class: 'topo-x', 'aria-label': 'Nuovo conto', title: 'Nuovo conto (es. una gita)', onclick: nuovoConto }, '🗂️')), main);

  async function load() {
    const { data, error } = await sb.from('spese').select('*').eq('circle_id', S.circleId).order('created_at', { ascending: false }).limit(1000);
    if (error) { main.replaceChildren(h('p', { class: 'error' }, D.errMsg(error))); return; }
    tutte = data;
    // chi non è più nella cerchia (o in un'altra) deve comunque avere nome e faccina
    S.altri ??= new Map();
    const ids = [...new Set(data.flatMap((x) => [x.payer, ...Object.keys(x.split)]))].filter((id) => !S.members.has(id) && !S.altri.has(id));
    if (ids.length) { const { data: pp } = await sb.from('profiles').select('id,username,avatar,color,look').in('id', ids); (pp || []).forEach((x) => S.altri.set(x.id, x)); }
    draw();
  }
  const conti = () => [...new Set(['Generale', ...tutte.map((s) => s.conto), conto])];
  function draw() {
    const spese = tutte.filter((s) => s.conto === conto), b = saldi(spese), mio = b.get(S.me.id) || 0, debiti = chiDeve(b);
    const totale = spese.filter((s) => s.kind === 'spesa').reduce((n, s) => n + s.amount_cents, 0);
    const tab = h('div', { class: 'sp-conti' }, conti().map((c) => h('button', { class: 'sp-conto' + (c === conto ? ' on' : ''), onclick: () => { conto = c; localStorage.setItem('sp-conto-' + S.circleId, c); draw(); } }, c === 'Generale' ? '💼 Generale' : '🗂️ ' + c)));
    const hero = h('div', { class: 'sp-hero ' + (mio > 0 ? 'cred' : mio < 0 ? 'deb' : 'pari') },
      h('small', {}, mio > 0 ? 'Ti devono' : mio < 0 ? 'Devi' : 'Sei in pari'), h('b', { class: 'sp-big' }, mio ? eur(Math.abs(mio)) : '👌'),
      h('div', { class: 'sp-hero-sub' }, `Totale speso nel conto: ${eur(totale)} · ${spese.filter((s) => s.kind === 'spesa').length} spese`));
    const pag = debiti.length ? h('div', { class: 'card sp-debiti' }, h('h3', {}, '🔁 Chi deve a chi'),
      ...debiti.map((d) => { const io = d.da === S.me.id || d.a === S.me.id;
        return h('div', { class: 'sp-deb' + (io ? ' io' : '') }, D.avatarEl(D.person(d.da), 'sm'), h('div', { class: 'sp-deb-t' }, h('b', {}, nome(d.da)), h('span', {}, d.da === S.me.id ? ' dai a ' : ' dà a '), h('b', {}, d.a === S.me.id ? 'te' : nome(d.a))),
          h('b', { class: 'sp-deb-c' }, eur(d.c)), D.avatarEl(D.person(d.a), 'sm'),
          io ? h('button', { class: 'btn small', onclick: () => salda(d) }, d.da === S.me.id ? 'Ho pagato' : 'Ricevuto') : null); }))
      : spese.length ? h('div', { class: 'card sp-pari' }, '🎉 Tutti in pari! Nessuno deve niente a nessuno.') : null;
    const lista = spese.length ? h('div', { class: 'sp-lista' }, ...giorni(spese)) : h('div', { class: 'card sp-vuoto' }, h('div', { style: 'font-size:3rem' }, '🧾'), h('b', {}, 'Ancora nessuna spesa'), h('p', { class: 'muted small' }, 'Pizza, benzina, biglietti… segna chi ha pagato e l\'app calcola chi deve quanto a chi.'));
    main.replaceChildren(tab, hero, h('button', { class: 'btn block sp-add', onclick: () => modifica() }, '➕ Aggiungi una spesa'), pag || '', lista);
  }
  function giorni(spese) {
    const out = []; let last = '';
    for (const s of spese) {
      const d = new Date(s.created_at).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
      if (d !== last) { out.push(h('div', { class: 'sp-giorno' }, d)); last = d; }
      const mia = s.split[S.me.id] || 0, pagata = s.payer === S.me.id;
      const tua = s.kind === 'rimborso' ? '' : pagata ? `ti devono ${eur(s.amount_cents - mia)}` : mia ? `la tua parte ${eur(mia)}` : 'non partecipi';
      out.push(h('button', { class: 'sp-voce' + (s.kind === 'rimborso' ? ' rimb' : ''), onclick: () => dettaglio(s) },
        h('span', { class: 'sp-emo' }, s.kind === 'rimborso' ? '💶' : s.emoji),
        h('div', { class: 'sp-voce-t' }, h('b', {}, s.kind === 'rimborso' ? `${nome(s.payer)} ha dato a ${nome(Object.keys(s.split)[0])}` : s.title), h('small', {}, s.kind === 'rimborso' ? 'Rimborso' : `Ha pagato ${nome(s.payer)} · diviso in ${Object.keys(s.split).length}`)),
        h('div', { class: 'sp-voce-c' }, h('b', {}, eur(s.amount_cents)), tua ? h('small', { class: pagata ? 'cred' : mia ? 'deb' : '' }, tua) : null)));
    }
    return out;
  }
  const nome = (id) => (id === S.me.id ? 'Tu' : D.person(id).username);
  function dettaglio(s) {
    D.openSheet(h('div', {}, h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, `${s.kind === 'rimborso' ? '💶' : s.emoji} ${s.kind === 'rimborso' ? 'Rimborso' : s.title}`), h('button', { class: 'btn plain', onclick: D.closeSheet }, '✕')),
      h('p', { class: 'muted' }, `${eur(s.amount_cents)} · pagato da ${nome(s.payer)} · ${new Date(s.created_at).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`),
      h('div', { class: 'stack' }, Object.entries(s.split).map(([u, c]) => h('div', { class: 'row sp-quota' }, D.avatarEl(D.person(u), 'sm'), h('b', { style: 'flex:1' }, nome(u)), h('span', {}, eur(c))))),
      s.created_by === S.me.id ? h('div', { class: 'row', style: 'gap:8px;margin-top:14px' },
        s.kind === 'spesa' ? h('button', { class: 'btn ghost', style: 'flex:1', onclick: () => { D.closeSheet(); modifica(s); } }, '✏️ Modifica') : null,
        h('button', { class: 'btn ghost', style: 'flex:1;color:#d9534f', onclick: async () => { D.closeSheet(); if (!(await D.askConfirm('Eliminare?', 'La spesa sparisce per tutti e i conti si ricalcolano.', 'Elimina'))) return; const { error } = await sb.from('spese').delete().eq('id', s.id); if (error) return D.toast(D.errMsg(error)); load(); } }, '🗑️ Elimina')) : h('p', { class: 'muted small' }, 'Solo chi l\'ha inserita può modificarla.')));
  }
  function modifica(s = null) {
    let emoji = s?.emoji || '🍕', payer = s?.payer || S.me.id, chi = new Set(s ? Object.keys(s.split) : membri().map((m) => m.id)), esatti = false;
    const quote = new Map(s ? Object.entries(s.split) : []);
    const titolo = h('input', { type: 'text', placeholder: 'Cosa? (es. Pizza da Mario)', maxlength: '80', value: s?.title || '' });
    const importo = h('input', { type: 'text', inputmode: 'decimal', placeholder: '0,00', class: 'sp-imp', value: s ? (s.amount_cents / 100).toFixed(2).replace('.', ',') : '' });
    const box = h('div', { class: 'sp-form' });
    const draw2 = () => {
      const tot = parseEur(importo.value) || 0, ids = membri().map((m) => m.id).filter((id) => chi.has(id));
      const parti = esatti ? null : ids.length ? dividi(tot, ids) : {};
      const somma = esatti ? ids.reduce((n, id) => n + (parseEur(quote.get(id)) || 0), 0) : tot;
      box.replaceChildren(
        h('label', {}, 'Categoria'), h('div', { class: 'sp-cat' }, CAT.map(([e, n]) => h('button', { class: 'sp-cat-b' + (e === emoji ? ' on' : ''), type: 'button', onclick: () => { emoji = e; if (!titolo.value || CAT.some((c) => c[1] === titolo.value)) titolo.value = n; draw2(); } }, h('span', {}, e), n))),
        h('label', {}, 'Chi ha pagato?'), h('div', { class: 'sp-chi' }, membri().map((m) => h('button', { class: 'sp-chi-b' + (m.id === payer ? ' on' : ''), type: 'button', onclick: () => { payer = m.id; draw2(); } }, D.avatarEl(m, 'sm'), h('span', {}, m.id === S.me.id ? 'Io' : m.username)))),
        h('div', { class: 'row', style: 'align-items:center;margin-top:12px' }, h('label', { style: 'margin:0;flex:1' }, 'Tra chi si divide?'),
          h('div', { class: 'sp-modo' }, h('button', { type: 'button', class: !esatti ? 'on' : '', onclick: () => { esatti = false; draw2(); } }, 'In parti uguali'), h('button', { type: 'button', class: esatti ? 'on' : '', onclick: () => { esatti = true; if (!quote.size && parti) for (const [k, v] of Object.entries(parti)) quote.set(k, (v / 100).toFixed(2).replace('.', ',')); draw2(); } }, 'Importi esatti'))),
        h('div', { class: 'stack sp-part' }, membri().map((m) => { const on = chi.has(m.id);
          return h('div', { class: 'sp-part-r' + (on ? ' on' : '') }, h('button', { type: 'button', class: 'sp-check', onclick: () => { on ? chi.delete(m.id) : chi.add(m.id); draw2(); } }, on ? '✓' : ''), D.avatarEl(m, 'sm'), h('b', { style: 'flex:1' }, m.id === S.me.id ? 'Io' : m.username),
            on ? (esatti ? (() => { const i = h('input', { type: 'text', inputmode: 'decimal', class: 'sp-q', value: quote.get(m.id) || '', placeholder: '0,00' }); i.oninput = () => { quote.set(m.id, i.value); const c = box.querySelector('.sp-conta'); const sm = ids.reduce((n, id) => n + (parseEur(quote.get(id)) || 0), 0); if (c) { c.textContent = contaTxt(sm, parseEur(importo.value) || 0); c.className = 'sp-conta' + (sm === (parseEur(importo.value) || 0) ? ' ok' : ' no'); } }; return i; })() : h('span', { class: 'sp-q-v' }, eur(parti[m.id] || 0))) : h('span', { class: 'muted small' }, 'escluso')); })),
        esatti ? h('div', { class: 'sp-conta' + (somma === tot ? ' ok' : ' no') }, contaTxt(somma, tot)) : null,
        h('button', { class: 'btn block', style: 'margin-top:14px', onclick: salva }, s ? '💾 Salva' : '➕ Aggiungi spesa'));
    };
    const contaTxt = (sm, tot) => (sm === tot ? `✓ Le quote fanno ${eur(tot)}` : sm < tot ? `Mancano ${eur(tot - sm)}` : `Hai messo ${eur(sm - tot)} in più`);
    importo.oninput = () => { if (!esatti) draw2(); };
    async function salva() {
      const tot = parseEur(importo.value), ids = membri().map((m) => m.id).filter((id) => chi.has(id));
      if (!titolo.value.trim()) return D.toast('Scrivi cosa avete comprato');
      if (!(tot > 0)) return D.toast('Scrivi quanto è costato');
      if (!ids.length) return D.toast('Scegli almeno una persona');
      const split = esatti ? Object.fromEntries(ids.map((id) => [id, parseEur(quote.get(id)) || 0]).filter(([, c]) => c > 0)) : dividi(tot, ids);
      if (Object.values(split).reduce((a, c) => a + c, 0) !== tot) return D.toast('Le quote non fanno il totale');
      const row = { circle_id: S.circleId, conto, payer, title: titolo.value.trim(), emoji, amount_cents: tot, split, kind: 'spesa' };
      const { error } = s ? await sb.from('spese').update(row).eq('id', s.id) : await sb.from('spese').insert(row);
      if (error) return D.toast(D.errMsg(error));
      D.closeSheet(); navigator.vibrate?.([10, 30, 15]);
      if (!s) sb.from('messages').insert({ circle_id: S.circleId, user_id: S.me.id, body: `💸 ${emoji} «${row.title}» ${eur(tot)}, pagato da ${payer === S.me.id ? S.me.username : D.person(payer).username}, diviso in ${Object.keys(split).length}${conto !== 'Generale' ? ` · conto ${conto}` : ''}. Conti aggiornati in Extra → Utilità → Spese!` }).then(() => {});
      load();
    }
    D.openSheet(h('div', {}, h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, s ? '✏️ Modifica spesa' : '💸 Nuova spesa'), h('button', { class: 'btn plain', onclick: D.closeSheet }, '✕')),
      h('div', { class: 'sp-imp-box' }, h('span', {}, '€'), importo), titolo, box));
    draw2(); setTimeout(() => importo.focus(), 200);
  }
  async function salda(d) {
    const ok = await D.askConfirm(d.da === S.me.id ? `Hai dato ${eur(d.c)} a ${nome(d.a)}?` : `${nome(d.da)} ti ha dato ${eur(d.c)}?`, 'Registro il pagamento e i conti tornano in pari.', 'Sì, registra');
    if (!ok) return;
    const { error } = await sb.from('spese').insert({ circle_id: S.circleId, conto, payer: d.da, title: 'Rimborso', emoji: '💶', amount_cents: d.c, split: { [d.a]: d.c }, kind: 'rimborso' });
    if (error) return D.toast(D.errMsg(error));
    D.toast('💶 Pagamento registrato!'); navigator.vibrate?.([10, 30, 15]); load();
  }
  function nuovoConto() {
    const i = h('input', { type: 'text', placeholder: 'es. Gita a Grado', maxlength: '30' });
    D.openSheet(h('form', { onsubmit: (e) => { e.preventDefault(); const v = i.value.trim(); if (!v) return; conto = v; localStorage.setItem('sp-conto-' + S.circleId, v); D.closeSheet(); draw(); } },
      h('h2', {}, '🗂️ Nuovo conto'), h('p', { class: 'muted small' }, 'Un conto separato per una gita o una vacanza: le spese non si mischiano con quelle di tutti i giorni.'), i,
      h('button', { class: 'btn block', style: 'margin-top:10px' }, 'Crea')));
    setTimeout(() => i.focus(), 200);
  }
  ch = sb.channel('spese-' + S.circleId).on('postgres_changes', { event: '*', schema: 'public', table: 'spese', filter: `circle_id=eq.${S.circleId}` }, () => load()).subscribe();
  view = { root, stop: () => sb.removeChannel(ch) };
  main.append(h('p', { class: 'muted' }, 'Carico…')); await load();
}
function close() { if (!view) return; view.stop(); view.root.remove(); view = null; document.body.style.overflow = ''; }

// 🔍 Scegli gli amici da invitare in un gioco: barra di ricerca (trova per lettere, prima chi inizia così)
// e a sinistra il tasto «Sfoglia» che apre la lista di tutti. Chi hai già scelto resta sempre in vista.
// cercaAmici({ h, persone: [{ id, username, avatar }], stato: (id) => ({ on, testo }), tocca: (id) => void, extra: () => [chip...] })
// → { el, aggiorna } : el è sempre lo stesso nodo (così il testo scritto non si perde quando il gioco ridisegna).
const norm = (s) => (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function cercaAmici({ h, persone, stato, tocca, extra }) {
  let q = '', sfoglia = persone.length <= 6; // con pochi amici la lista è già aperta
  const input = h('input', { type: 'search', class: 'ca-q', placeholder: '🔍 Scrivi un nome…', autocomplete: 'off', enterkeyhint: 'search' });
  const bSf = h('button', { type: 'button', class: 'ca-sf' }, '📖 Sfoglia');
  const lista = h('div', { class: 'ca-lista' });
  const el = h('div', { class: 'ca' }, h('div', { class: 'ca-barra' }, bSf, input), lista);
  input.addEventListener('input', () => { q = input.value.trim(); aggiorna(); });
  bSf.onclick = () => { sfoglia = !sfoglia; if (sfoglia) { q = ''; input.value = ''; } aggiorna(); };
  const chip = (p) => { const st = stato(p.id) || {}; return h('button', { type: 'button', class: 'chip' + (st.on ? ' on' : ''), onclick: () => { tocca(p.id); aggiorna(); } }, `${p.avatar || '🙂'} ${p.username}${st.testo || ''}`); };
  function aggiorna() {
    bSf.classList.toggle('on', sfoglia && !q);
    const ord = [...persone].sort((a, b) => norm(a.username).localeCompare(norm(b.username)));
    let mostra, nota = null;
    if (q) {
      const n = norm(q), inizio = ord.filter((p) => norm(p.username).startsWith(n)), dentro = ord.filter((p) => !norm(p.username).startsWith(n) && norm(p.username).includes(n));
      mostra = [...inizio, ...dentro];
      if (!mostra.length) nota = h('div', { class: 'muted small' }, `Nessuno con «${q}» in questa cerchia.`);
    } else if (sfoglia) mostra = ord;
    else { mostra = ord.filter((p) => stato(p.id)?.on); nota = h('div', { class: 'muted small' }, mostra.length ? '' : 'Scrivi le prime lettere del nome, oppure tocca «Sfoglia» per vederli tutti.'); }
    // chi è già scelto ma non compare nella ricerca resta visibile in cima
    const scelti = q ? ord.filter((p) => stato(p.id)?.on && !mostra.includes(p)) : [];
    lista.replaceChildren(...[...scelti, ...mostra].map(chip), ...(extra?.() || []), ...(nota ? [nota] : []));
  }
  aggiorna();
  return { el, aggiorna };
}

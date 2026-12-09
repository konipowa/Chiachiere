// 💬 La chat della partita (idea di Kamy): una chat che vive solo finché dura la partita
// (il server la cancella un'ora dopo la fine). Manda le notifiche agli altri giocatori,
// così chi si è perso si può "stuzzicare". Si attacca da sola a tavolo, scacchi e biliardo.
let D;
export function initChatPartita(deps) { D = deps; }

const FRASI = ['Dai, muoviti! 😤', 'Tocca a te! 👉', 'Bella mossa 👏', 'Che culo! 🍀', 'Ahahah 😂', 'Te go fregà! 😎', 'GG 🤝'];
const UUID = /^[0-9a-f-]{36}$/;

export async function attaccaChat(root) {
  const { h, sb, S } = D;
  const [gioco, partita] = (root.dataset.apri || '').split(':');
  if (!['tavolo', 'scacchi', 'biliardo'].includes(gioco) || !UUID.test(partita || '') || root.querySelector('.cp-btn')) return;
  const [{ data: giocatori }, { data: cerchia }] = await Promise.all([sb.rpc('partita_giocatori', { p_gioco: gioco, p: partita }), sb.rpc('partita_cerchia', { p_gioco: gioco, p: partita })]);
  if (!cerchia || !root.isConnected) return;
  const gioca = (giocatori || []).includes(S.me.id);
  const chiaveLetto = 'cp-letto-' + partita;
  let msgs = [], aperto = false, pannello = null;
  const badge = h('em', { class: 'cp-badge' }), anteprima = h('div', { class: 'cp-ante' });
  const btn = h('button', { class: 'cp-btn', title: 'Chat della partita', onclick: () => (aperto ? chiudi() : apri()) }, '💬', badge);
  root.append(btn, anteprima);
  // ✋ il bottone si può trascinare dove non dà fastidio (es. sul Trivial copriva le domande); la posizione si ricorda
  const posa = (x, y) => {
    const w = btn.offsetWidth || 52, hh = btn.offsetHeight || 52;
    x = Math.max(4, Math.min(innerWidth - w - 4, x)); y = Math.max(4, Math.min(innerHeight - hh - 4, y));
    Object.assign(btn.style, { left: x + 'px', top: y + 'px', bottom: 'auto' });
    const destra = x + w / 2 > innerWidth / 2;
    Object.assign(anteprima.style, destra ? { left: 'auto', right: innerWidth - x + 8 + 'px' } : { right: 'auto', left: x + w + 8 + 'px' }, { top: y + 'px', bottom: 'auto' });
    anteprima.classList.toggle('dx', destra);
    return [x / innerWidth, y / innerHeight];
  };
  try { const p = JSON.parse(localStorage.getItem('cp-pos') || 'null'); if (p) requestAnimationFrame(() => posa(p[0] * innerWidth, p[1] * innerHeight)); } catch {}
  let trascina = null, spostato = false;
  btn.addEventListener('pointerdown', (e) => { const r = btn.getBoundingClientRect(); trascina = { dx: e.clientX - r.left, dy: e.clientY - r.top, x0: e.clientX, y0: e.clientY }; spostato = false; btn.setPointerCapture(e.pointerId); });
  btn.addEventListener('pointermove', (e) => {
    if (!trascina) return;
    if (!spostato && Math.hypot(e.clientX - trascina.x0, e.clientY - trascina.y0) < 8) return;
    spostato = true; btn.classList.add('presa'); posa(e.clientX - trascina.dx, e.clientY - trascina.dy);
  });
  const lascia = (e) => { if (!trascina) return; trascina = null; btn.classList.remove('presa');
    if (spostato) { const r = btn.getBoundingClientRect(); try { localStorage.setItem('cp-pos', JSON.stringify(posa(r.left, r.top))); } catch {} } };
  btn.addEventListener('pointerup', lascia); btn.addEventListener('pointercancel', lascia);
  btn.addEventListener('click', (e) => { if (spostato) { e.stopImmediatePropagation(); spostato = false; } }, true);
  const nonLetti = () => { const t = +localStorage.getItem(chiaveLetto) || 0; return msgs.filter((m) => m.user_id !== S.me.id && Date.parse(m.created_at) > t).length; };
  const aggiornaBadge = () => { const n = aperto ? 0 : nonLetti(); badge.textContent = n ? String(n) : ''; badge.style.display = n ? '' : 'none'; btn.classList.toggle('nuovo', n > 0); };
  const riga = (m) => { const p = D.person(m.user_id), mio = m.user_id === S.me.id;
    return h('div', { class: 'cp-msg' + (mio ? ' mio' : '') }, mio ? null : h('b', {}, p?.username || '…'), h('span', {}, m.testo)); };
  let lista = null;
  function apri() {
    aperto = true; localStorage.setItem(chiaveLetto, String(Date.now())); aggiornaBadge(); anteprima.classList.remove('su');
    lista = h('div', { class: 'cp-lista' }, ...(msgs.length ? msgs.map(riga) : [h('p', { class: 'cp-vuoto' }, 'Nessun messaggio. Stuzzica gli altri! 😏')]));
    const input = h('input', { type: 'text', maxlength: '300', placeholder: gioca ? 'Scrivi qualcosa…' : 'Solo chi gioca può scrivere', disabled: !gioca });
    const manda = async (t) => { t = (t || '').trim(); if (!t || !gioca) return; input.value = '';
      const { error } = await sb.from('partita_chat').insert({ gioco, partita, circle_id: cerchia, testo: t }); if (error) D.toast(D.errMsg(error)); };
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') manda(input.value); });
    pannello = h('div', { class: 'cp-pannello' },
      h('div', { class: 'cp-testa' }, h('b', {}, '💬 Chat della partita'), h('small', {}, 'sparisce quando finisce la partita'), h('button', { class: 'cp-x', onclick: chiudi }, '✕')),
      lista,
      gioca ? h('div', { class: 'cp-frasi' }, ...FRASI.map((f) => h('button', { onclick: () => manda(f) }, f))) : null,
      h('div', { class: 'cp-scrivi' }, input, h('button', { class: 'cp-invia', disabled: !gioca, onclick: () => manda(input.value) }, '➤')));
    root.append(pannello); requestAnimationFrame(() => { lista.scrollTop = lista.scrollHeight; });
  }
  function chiudi() { aperto = false; pannello?.remove(); pannello = null; lista = null; localStorage.setItem(chiaveLetto, String(Date.now())); aggiornaBadge(); }
  // messaggi: quelli già scritti, poi in diretta
  const { data } = await sb.from('partita_chat').select('*').eq('partita', partita).order('created_at').limit(80);
  msgs = data || []; aggiornaBadge();
  const ch = sb.channel('cp-' + partita).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'partita_chat', filter: `partita=eq.${partita}` }, (p) => {
    const m = p.new; if (msgs.some((x) => x.id === m.id)) return; msgs.push(m);
    if (aperto && lista) { lista.querySelector('.cp-vuoto')?.remove(); lista.append(riga(m)); lista.scrollTop = lista.scrollHeight; localStorage.setItem(chiaveLetto, String(Date.now())); }
    else if (m.user_id !== S.me.id) { // fumetto veloce vicino al bottone
      anteprima.textContent = `${D.person(m.user_id)?.username || '…'}: ${m.testo}`; anteprima.classList.remove('su'); void anteprima.offsetWidth; anteprima.classList.add('su');
      clearTimeout(anteprima._t); anteprima._t = setTimeout(() => anteprima.classList.remove('su'), 3500); navigator.vibrate?.(30);
    }
    aggiornaBadge();
  }).subscribe();
  // quando la partita si chiude, stacco tutto
  const oss = new MutationObserver(() => { if (!root.isConnected) { sb.removeChannel(ch); oss.disconnect(); } });
  oss.observe(document.body, { childList: true });
}

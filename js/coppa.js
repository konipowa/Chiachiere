// 🏆 Coppa della cerchia (proposta il 18 dic 2026, decisa con Kamy il 19): il capo la crea con un nome e i giorni,
// ogni giorno ognuno vota uno della cerchia (non se stesso) con un perché facoltativo; la classifica resta segreta
// fino alla fine, poi vince chi ha più voti (pari merito = vincono tutti) e la coppa va nella bacheca del profilo.
const NOMI = ['Coppa del Più Simpatico', 'Re della Bora', 'Coppa del Chiacchierone', 'Il Re del Muro', 'Coppa del Buonumore', 'Campione di Barcola'];

// il foglio per votare / creare (si apre dal Muro, da Extra e dalle notifiche)
export async function apriCoppa({ sb, h, S, toast, errMsg, avatarEl, circle, dopo }) {
  const { data: st, error } = await sb.rpc('coppa_stato', { p_circle: circle });
  if (error || !st) return toast(error ? errMsg(error) : 'Non sei in questa cerchia');
  const fondo = h('div', { class: 'cp-fondo', onclick: (e) => { if (e.target === fondo) chiudi(); } });
  const chiudi = () => { fondo.remove(); dopo?.(); };
  const box = h('div', { class: 'cp-box' }); fondo.append(box); document.body.append(fondo);
  const x = () => h('button', { class: 'cp-x', onclick: chiudi, 'aria-label': 'Chiudi' }, '✕');
  const membri = [...S.members.values()].filter((m) => m.id !== S.me.id);

  if (st.attiva) {
    const a = st.attiva; let scelto = a.mio_voto || null;
    const perche = h('input', { class: 'cp-perche', maxlength: 120, placeholder: 'Perché? (facoltativo, si legge alla fine)', value: a.mio_perche || '' });
    const lista = h('div', { class: 'cp-membri' }, membri.map((m) => h('button', { class: 'cp-membro' + (m.id === scelto ? ' on' : ''), onclick: (e) => { scelto = m.id; lista.querySelectorAll('.on').forEach((b) => b.classList.remove('on')); e.currentTarget.classList.add('on'); vota.disabled = false; } },
      avatarEl(m, 'lg'), h('small', {}, m.username))));
    const vota = h('button', { class: 'cp-vota', disabled: !scelto, onclick: async () => {
      vota.disabled = true; const { error } = await sb.rpc('coppa_vota', { p_coppa: a.id, p_votato: scelto, p_perche: perche.value });
      if (error) { vota.disabled = false; return toast(errMsg(error)); }
      toast(a.mio_voto ? '🔁 Voto cambiato' : '🗳️ Voto dato! Domani puoi votare di nuovo'); chiudi();
    } }, a.mio_voto ? '🔁 Cambia il voto di oggi' : '🗳️ Vota');
    const resta = a.giorni - a.giorno;
    box.append(x(), h('div', { class: 'cp-coppa' }, '🏆'), h('div', { class: 'cp-nome' }, a.nome),
      h('div', { class: 'cp-info' }, `Giorno ${a.giorno} di ${a.giorni} · ${resta ? `mancano ${resta} ${resta === 1 ? 'giorno' : 'giorni'}` : 'ultimo giorno!'} · oggi hanno votato ${a.votanti_oggi} di ${a.membri}`),
      h('p', { class: 'cp-sub' }, a.mio_voto ? 'Oggi hai già votato: puoi cambiare idea fino a mezzanotte.' : 'Chi si merita la coppa oggi? Un voto al giorno, la classifica è segreta fino alla fine 🤫'),
      lista, perche, vota);
    return;
  }
  if (!st.capo) {
    box.append(x(), h('div', { class: 'cp-coppa spenta' }, '🏆'), h('div', { class: 'cp-nome' }, 'Nessuna coppa in corso'), h('p', { class: 'cp-sub' }, 'La coppa la crea il capo della cerchia: chiediglielo! 😉'));
    return;
  }
  // il capo crea la coppa
  let giorni = 7;
  const nome = h('input', { class: 'cp-perche', maxlength: 40, placeholder: 'Nome della coppa', value: NOMI[Math.floor(Math.random() * NOMI.length)] });
  const nG = h('b', {}, '7 giorni');
  const cursore = h('input', { type: 'range', min: 3, max: 30, value: 7, class: 'cp-giorni', oninput: (e) => { giorni = +e.target.value; nG.textContent = `${giorni} giorni`; } });
  box.append(x(), h('div', { class: 'cp-coppa' }, '🏆'), h('div', { class: 'cp-nome' }, 'Crea la coppa della cerchia'),
    h('p', { class: 'cp-sub' }, 'Ogni giorno tutti votano uno della cerchia. La classifica resta segreta; alla fine vince chi ha più voti.'),
    nome, h('div', { class: 'cp-suggeriti' }, NOMI.map((n) => h('button', { onclick: () => { nome.value = n; } }, n))),
    h('div', { class: 'cp-riga' }, h('span', {}, 'Durata:'), nG), cursore,
    h('button', { class: 'cp-vota', onclick: async (e) => {
      e.currentTarget.disabled = true; const { error } = await sb.rpc('coppa_crea', { p_circle: circle, p_nome: nome.value, p_giorni: giorni });
      if (error) { e.currentTarget.disabled = false; return toast(errMsg(error)); }
      toast('🏆 Coppa creata! Ho avvisato tutta la cerchia'); chiudi();
    } }, '🏆 Crea la coppa'));
}

// card del Muro: la coppa in corso (senza classifica)
export function cardCoppaAttiva({ h, shell, D, st, apri }) {
  const a = st.attiva, resta = a.giorni - a.giorno;
  const el = shell('quiz', `coppa:${a.id}:${a.mio_voto ? 'votato' : 'da'}`,
    h('div', { class: 'cp-card-coppa' }, '🏆'),
    h('div', { class: 'mc-tag' }, `🗳️ GIORNO ${a.giorno} DI ${a.giorni}`),
    h('h2', { class: 'mc-big' }, a.nome),
    h('p', { class: 'mc-sub' }, a.mio_voto ? `Oggi hai votato ${D.person(a.mio_voto)?.username || ''}. Puoi cambiare idea fino a mezzanotte.` : 'Chi si merita la coppa oggi? La classifica è segreta fino alla fine 🤫'),
    h('small', { class: 'mc-dim' }, `oggi hanno votato ${a.votanti_oggi} di ${a.membri} · ${resta ? `mancano ${resta} ${resta === 1 ? 'giorno' : 'giorni'}` : 'ultimo giorno!'}`),
    h('button', { class: 'btn mc-btn' + (a.mio_voto ? '' : ' mc-pulse'), onclick: apri }, a.mio_voto ? '🔁 Cambia voto' : '🗳️ Vota adesso'));
  el.style.background = 'radial-gradient(circle at 50% 25%, #ffe9a8, #f6b73c 45%, #9a5b12)'; el.classList.add('sc-coppa');
  return el;
}

// card del Muro: la coppa finita, con vincitori, classifica svelata e i perché
export function cardCoppaFinita({ h, shell, D, st, who }) {
  const f = st.finita, r = f.risultati || {}, nome = (id) => D.person(id)?.username || 'Un amico';
  const vinc = f.vincitori || [];
  const el = shell('quiz', `coppa-fine:${f.id}`,
    h('div', { class: 'mc-tag' }, '🏆 ABBIAMO UN VINCITORE'),
    h('h2', { class: 'mc-big' }, f.nome),
    vinc.length ? h('div', { class: 'cp-vinc' }, vinc.map((id) => h('div', { class: 'cp-v' }, who(id, 'xl', true), h('b', {}, nome(id))))) : h('p', { class: 'mc-sub' }, 'Nessuno ha votato… la coppa resta sullo scaffale.'),
    vinc.length ? h('p', { class: 'mc-sub' }, `${vinc.length > 1 ? 'Pari merito! Vincono' : 'Vince'} con ${(r.classifica || [])[0]?.voti || 0} voti · ${r.votanti || 0} votanti`) : null,
    (r.classifica || []).length ? h('div', { class: 'cp-classifica' }, r.classifica.slice(0, 5).map((c, i, L) => { const pos = L.filter((x) => x.voti > c.voti).length; return h('div', { class: 'cp-cl' }, h('span', {}, ['🥇', '🥈', '🥉', '4°', '5°'][pos]), h('span', {}, nome(c.u)), h('b', {}, `${c.voti} ${c.voti === 1 ? 'voto' : 'voti'}`)); })) : null,
    (r.perche || []).length ? h('div', { class: 'cp-perches' }, [...r.perche].sort(() => Math.random() - 0.5).slice(0, 4).map((p) => h('div', { class: 'cp-pq' }, `«${p.testo}»`, h('small', {}, ` → ${nome(p.u)}`)))) : null);
  el.style.background = 'radial-gradient(circle at 50% 20%, #fff3c4, #f6b73c 50%, #7a4510)'; el.classList.add('sc-coppa');
  // coriandoli
  for (let i = 0; i < 18; i++) { const s = h('span', { class: 'cp-cor' }, ['🎉', '✨', '🏆', '⭐', '🎊'][i % 5]); s.style.left = Math.random() * 100 + '%'; s.style.animationDelay = Math.random() * 3 + 's'; el.append(s); }
  return el;
}

// la bacheca delle coppe vinte (profilo)
export async function bachecaCoppe({ sb, h, uid }) {
  const box = h('div', { class: 'card', id: 'coppe' }, h('h2', {}, '🏆 Coppe vinte'), h('p', { class: 'muted small' }, 'Carico…'));
  const { data } = await sb.from('coppe').select('id,nome,fine,circle_id').contains('vincitori', [uid]).order('fine', { ascending: false });
  box.replaceChildren(h('h2', {}, '🏆 Coppe vinte'), data?.length
    ? h('div', { class: 'cp-bacheca' }, data.map((c) => h('div', { class: 'cp-b' }, h('span', {}, '🏆'), h('b', {}, c.nome), h('small', {}, new Date(c.fine + 'T12:00:00').toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' })))))
    : h('p', { class: 'muted small' }, 'Ancora nessuna coppa. Quando il capo della cerchia ne crea una, ogni giorno si vota: chi ha più voti la vince!'));
  return box;
}

// 📅 Calendario degli accessi (idea di Andrea, il manutentore — 18 dic 2026). Parte il 20 dicembre alle 14:00.
// Si apre come pop-up davanti al Muro al primo accesso del giorno: tocchi, ritiri il premio, chiudi con la X e sei nel Muro.
// Conta gli accessi del mese (non la data): se salti un giorno non perdi niente. In più la serie di giorni di fila.
let mostratoOggi = null;

export async function popupAccessi({ sb, h, toast, forza = false }) {
  const oggi = new Date().toLocaleDateString('sv', { timeZone: 'Europe/Rome' });
  if (!forza && mostratoOggi === oggi) return;
  const { data: st, error } = await sb.rpc('accessi_stato');
  if (error || !st || !st.attivo) return;
  if (!forza && st.preso_oggi) return;
  mostratoOggi = oggi;
  const mese = new Date(st.mese + 'T12:00:00').toLocaleDateString('it-IT', { month: 'long' });
  const ico = (p) => (p.grande ? '🏆' : p.skin ? '🎨' : (p.gemme || 0) >= 50 ? '💰' : '💎');
  const testo = (p) => (p.grande ? `${p.gemme} 💎 + skin` : p.skin ? `skin ${p.skin} gg` : `${p.gemme}`);
  const root = h('div', { class: 'acc-fondo', onclick: (e) => { if (e.target === root) chiudi(); } });
  const chiudi = () => { root.classList.add('via'); setTimeout(() => root.remove(), 250); };
  function disegna(st, appena) {
    const prossimo = st.presi + (st.preso_oggi ? 0 : 1); // numero dell'accesso di oggi
    const celle = st.premi.map((p, i) => {
      const n = i + 1, preso = n <= st.presi, oggiQui = !st.preso_oggi && n === prossimo, ritirato = appena && n === st.presi;
      return h('div', { class: 'acc-cella' + (preso ? ' presa' : '') + (oggiQui ? ' oggi' : '') + (p.grande ? ' grande' : p.skin || p.gemme >= 50 ? ' speciale' : '') + (ritirato ? ' appena' : '') },
        h('small', {}, n), h('span', { class: 'acc-ico' }, preso ? '✓' : ico(p)), h('b', {}, testo(p)));
    });
    const serieTxt = st.serie >= 1 ? `🔥 ${st.serie} ${st.serie === 1 ? 'giorno' : 'giorni'} di fila` : '🔥 Torna domani per iniziare la serie';
    const fra7 = 7 - (st.serie % 7);
    root.replaceChildren(h('div', { class: 'acc-box' },
      h('button', { class: 'acc-x', onclick: chiudi, 'aria-label': 'Chiudi' }, '✕'),
      h('div', { class: 'acc-tit' }, '📅 Calendario degli accessi'),
      h('div', { class: 'acc-sub' }, `${mese.charAt(0).toUpperCase() + mese.slice(1)} · ${st.presi} di ${st.giorni_mese} accessi`),
      h('div', { class: 'acc-serie' }, h('b', {}, serieTxt), h('small', {}, st.serie >= 3 ? `+5 💎 a ogni accesso · scrigno da 100 💎 fra ${fra7} ${fra7 === 1 ? 'giorno' : 'giorni'}` : `Da 3 giorni di fila +5 💎 · a 7 giorni uno scrigno da 100 💎`)),
      h('div', { class: 'acc-griglia' }, celle),
      st.preso_oggi
        ? h('div', { class: 'acc-fatto' }, appena ? appena : '✅ Premio di oggi già ritirato. Ci vediamo domani!')
        : h('button', { class: 'acc-ritira', onclick: ritira }, `🎁 Ritira il premio di oggi`),
      h('small', { class: 'acc-nota' }, 'Se salti un giorno non perdi i premi: conta quante volte entri nel mese. Completa il mese per il premio grande 🏆')));
  }
  async function ritira(e) {
    e.currentTarget.disabled = true;
    const { data: p, error } = await sb.rpc('accessi_ritira');
    if (error) { toast(error.message); e.currentTarget.disabled = false; return; }
    const pezzi = []; const g = (p.gemme || 0) + (p.bonus || 0); if (g) pezzi.push(`+${g} 💎`);
    if (p.skin_item) pezzi.push(`una skin per ${p.skin} giorni (già attiva!)`);
    let msg = '🎉 ' + pezzi.join(' e ');
    if (p.bonus === 100) msg += ' · 7 giorni di fila: scrigno aperto!'; else if (p.bonus) msg += ` · serie di ${p.serie} giorni`;
    const { data: st2 } = await sb.rpc('accessi_stato');
    disegna(st2 || st, msg);
    root.querySelector('.acc-cella.appena')?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], { duration: 600, easing: 'ease-out' });
  }
  disegna(st);
  document.body.append(root);
}

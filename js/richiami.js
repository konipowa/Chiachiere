// 😢 Richiami (21 dic 2026, idea di Kamy): cosa vede chi apre l'app dopo una notifica del Cocàl.
// Le regole di chi riceve cosa stanno sul server (richiami_scegli). Qui: il fumettone «manigoldo», quello triste, o il labirinto.
import { faccina } from './mascotte.js?v=254';
const MANIGOLDO = [
  ['Il segreto è che…', 'ieri non hai fatto la sfida, manigoldo! 😤'],
  ['Ho visto tutto.', 'Ieri niente sfida. Malandrino che non sei altro! 👀'],
  ['Vuoi sapere la chiacchiera?', 'Dicono che ieri hai saltato la sfida. E hanno ragione, birbante!'],
];
export async function controllaRichiamo({ sb, h, vaiSfida, eroe }) {
  const { data: r } = await sb.rpc('richiami_apri');
  if (!r?.tipo) return;
  if (r.tipo === 'labirinto') { const { apriLabirinto } = await import('./labirinto.js?v=254'); if (await apriLabirinto({ h })) eroe?.(); return; }
  await fumettone({ h, vaiSfida, r });
}
export function fumettone({ h, vaiSfida, r }) {
  return new Promise((ok) => {
    const tr = r.tipo === 'triste', [t, d] = tr ? [`${r.catena} giorni di fila…`, 'e oggi mi lasci così? Hai tempo fino a mezzanotte!'] : MANIGOLDO[Math.floor(Math.random() * MANIGOLDO.length)];
    const fac = h('div', { class: 'ric-fac' }); fac.innerHTML = faccina(tr ? 'triste' : 'smorfia', 130);
    const chiudi = (vai) => { root.classList.add('via'); setTimeout(() => { root.remove(); if (vai) vaiSfida?.(); ok(); }, 220); };
    const root = h('div', { class: 'ric-fondo', role: 'dialog' }, h('div', { class: 'ric-card' }, fac, h('h2', {}, t), h('p', {}, d),
      h('button', { class: 'btn block', onclick: () => chiudi(true) }, tr ? '🔥 Salvo la catena' : '🙏 Rimedio subito'), h('button', { class: 'btn plain block', onclick: () => chiudi(false) }, 'Dopo')));
    document.body.append(root);
  });
}

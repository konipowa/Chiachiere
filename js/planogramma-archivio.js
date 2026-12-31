// 📁 Archivio dei planogrammi (Kamy, 30 dic 2026): ogni PDF fatto si salva qui, in cartelle numero macchina → data.
// - Si salva il FOGLIO (pochi KB), non il file: il PDF si rifà uguale quando serve e il foglio si può riaprire.
// - Doppia copia: sul telefono (localStorage `planogrammi-arch-<utente>`) e nella tabella `planogrammi` (ognuno vede solo i suoi).
//   Senza rete resta sul telefono (`su: false`) e parte da solo la volta dopo.
// - Niente si cancella: «Togli» mette `tolto`. NON aggiungere questa tabella alle pulizie automatiche.
export const oggi = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const dataIt = (x) => (/^\d{4}-\d\d-\d\d$/.test(x || '') ? x.split('-').reverse().join('/') : '');
const MESI = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
export const pulisci = (m) => String(m || '').trim().replace(/\s+/g, ' ').slice(0, 60);
const cartella = (m) => pulisci(m).toUpperCase(); // «v12» e «V12» sono la stessa macchina
const nuovoId = () => crypto.randomUUID?.() || '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, (c) => (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +c / 4).toString(16));

export function archivio(uid, sb) {
  const K = 'planogrammi-arch-' + uid; let L = [], inCorso = null;
  try { L = JSON.parse(localStorage.getItem(K)) || []; } catch { }
  const tieni = () => { try { localStorage.setItem(K, JSON.stringify(L)); return true; } catch { return false; } };
  const allinea = () => inCorso ||= (async () => {
    if (!sb) return false;
    try {
      const via = L.filter((r) => !r.su).map((r) => ({ r, v: r.v || 0 }));
      for (let i = 0; i < via.length; i += 20) {
        const p = via.slice(i, i + 20), { error } = await sb.from('planogrammi').upsert(p.map(({ r }) => ({ id: r.id, user_id: uid, macchina: r.macchina, data: r.data, foglio: r.foglio, tolto: !!r.tolto, creato: r.creato })), { onConflict: 'id' });
        if (error) throw error;
        for (const { r, v } of p) if ((r.v || 0) === v) r.su = true; // se intanto è cambiato di nuovo, riparte la prossima volta
        tieni();
      }
      for (;;) {
        const da = L.reduce((t, r) => (r.agg > t ? r.agg : t), '1970-01-01T00:00:00Z');
        const { data, error } = await sb.from('planogrammi').select('id,macchina,data,foglio,tolto,creato,aggiornato').eq('user_id', uid).gt('aggiornato', da).order('aggiornato').limit(200);
        if (error) throw error;
        for (const x of data) { const q = L.find((r) => r.id === x.id), n = { id: x.id, macchina: x.macchina, data: x.data, foglio: x.foglio, tolto: x.tolto, creato: x.creato }; if (!q) L.push({ ...n, su: true, agg: x.aggiornato }); else { q.agg = x.aggiornato; if (q.su) Object.assign(q, n); } }
        tieni(); if (data.length < 200) break;
      }
      return true;
    } catch { return false; }
  })().finally(() => { inCorso = null; });
  const cambia = (r, x) => { Object.assign(r, x, { su: false, v: (r.v || 0) + 1 }); };
  return {
    allinea, trova: (id) => L.find((r) => r.id === id && !r.tolto), tutti: () => L.filter((r) => !r.tolto), daMandare: () => L.filter((r) => !r.su).length,
    // stesso foglio, stessa macchina e stessa data = si aggiorna quello; altrimenti è un planogramma nuovo
    async salva(S) {
      const foglio = JSON.parse(JSON.stringify(S)), macchina = pulisci(S.macchina) || null; delete foglio.arch; delete foglio.dataAuto;
      let r = L.find((x) => x.id === S.arch && !x.tolto && cartella(x.macchina) === cartella(macchina) && x.data === S.data);
      if (r) cambia(r, { foglio, macchina }); else { r = { id: nuovoId(), macchina, data: S.data, foglio, creato: new Date().toISOString(), su: false }; L.push(r); }
      const qui = tieni(), su = await Promise.race([allinea().then(() => !!r.su), new Promise((ok) => setTimeout(() => ok(false), 6000))]);
      return { id: r.id, qui, su };
    },
    sposta(r, macchina, data) { macchina = pulisci(macchina) || null; cambia(r, { macchina, data, foglio: { ...r.foglio, macchina: macchina || '', data } }); tieni(); return allinea(); },
    togli(r) { cambia(r, { tolto: true }); tieni(); return allinea(); },
    rimetti(r) { cambia(r, { tolto: false }); tieni(); return allinea(); },
  };
}

const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const CSS_ARCH = `
.plg-arch{position:fixed;inset:0;z-index:8;background:#dfe5ec;overflow-y:auto;padding:calc(10px + var(--safe-t,0px)) 12px 40px}
.plg-arch h2{display:flex;justify-content:space-between;align-items:center;margin:0 0 10px;font-size:18px;color:#0d1420}
.plg-arch .cerca{display:grid;grid-template-columns:1fr auto;gap:8px;margin-bottom:6px}
.plg-arch input{min-width:0;width:100%;border:1.5px solid #9aa6b6;border-radius:9px;padding:9px 10px;background:#fff;color:#0d1420;font:inherit}
.plg-arch small{color:#465263;font-size:13px}
.plg-arch details{background:#fff;border:1.5px solid #9aa6b6;border-radius:11px;margin-top:9px;overflow:hidden}
.plg-arch summary{padding:12px;font-weight:700;cursor:pointer;color:#0d1420}
.plg-arch summary small{font-weight:400}
.plg-arch details.senza{border-color:#c77a12}
.plg-arch details details{margin:0 10px 10px;border-color:#c3ccd8}
.plg-arch details details summary{padding:10px}
.plg-voce{border-top:1px solid #d8dee6;padding:10px}
.plg-voce .bot,.plg-avv .bot{display:flex;flex-wrap:wrap;gap:7px;margin-top:8px}
.plg-voce .bot button{padding:7px 10px;font-size:14.5px}
.plg-voce .mod{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:9px}
.plg-voce .mod label,.plg-avv label{font-size:13px;font-weight:600;color:#465263}
.plg-avv{position:fixed;inset:0;z-index:9;background:rgba(13,20,32,.55);display:grid;place-items:center;padding:18px}
.plg-avv>div{background:#fff;border-radius:14px;padding:16px;max-width:400px;width:100%}
.plg-avv h2{margin:0 0 6px;font-size:18px;color:#0d1420}.plg-avv p{margin:0 0 10px;color:#2b3644}
.plg-avv input{display:block;width:100%;margin-top:3px;border:1.5px solid #9aa6b6;border-radius:8px;padding:10px;background:#fff;color:#0d1420;font:inherit}
.plg-avv .bot button{flex:1 1 100%}
`;

// Manca il numero macchina: si può scrivere subito, oppure va in «Senza descrizione». Risponde col numero, '' (senza) o null (annulla).
export function chiediMacchina(root, senzaData) {
  return new Promise((ok) => {
    const el = document.createElement('div'); el.className = 'plg-avv';
    el.innerHTML = `<div role="dialog" aria-modal="true"><h2>⚠️ Manca il numero macchina</h2><p>${senzaData ? 'Non hai messo nemmeno la data: uso quella di oggi. ' : ''}Scrivi il numero qui sotto, oppure lo salvo nella cartella «Senza descrizione».</p>
      <label>Numero macchina<input maxlength="60" autocomplete="off"></label><div class="bot"><button class="pieno" data-r="si">Salva con questo numero</button><button data-r="no">Salva in «Senza descrizione»</button><button data-r="x">Annulla</button></div></div>`;
    root.append(el); const I = el.querySelector('input');
    el.addEventListener('click', (e) => { const r = e.target.dataset.r; if (!r) return; const v = pulisci(I.value); if (r === 'si' && !v) { I.placeholder = 'Scrivi il numero'; return I.focus(); } el.remove(); ok(r === 'x' ? null : r === 'si' ? v : ''); });
  });
}

// «Nuovo» con un foglio non ancora in archivio: 'salva', 'butta' o null (annulla)
export function chiediNuovo(root) {
  return new Promise((ok) => {
    const el = document.createElement('div'); el.className = 'plg-avv';
    el.innerHTML = `<div role="dialog" aria-modal="true"><h2>📄 Foglio nuovo</h2><p>Questo planogramma ha modifiche che non sono in archivio. Cosa faccio?</p><div class="bot"><button class="pieno" data-r="salva">Salvalo in archivio e fanne uno nuovo</button><button data-r="butta" class="rosso">Fanne uno nuovo senza salvare</button><button data-r="x">Annulla</button></div></div>`;
    root.append(el); el.addEventListener('click', (e) => { const r = e.target.dataset.r; if (!r) return; el.remove(); ok(r === 'x' ? null : r); });
  });
}

// La schermata con le cartelle. azioni: apri(r), base(r), pdf(r)
export function schermataArchivio(root, A, { apri, base, pdf }) {
  const el = document.createElement('div'); el.className = 'plg-arch';
  el.innerHTML = `<h2>📁 Archivio <button data-x aria-label="Chiudi archivio">✕</button></h2><div class="cerca"><input type="search" data-q placeholder="Macchina, data o titolo" autocomplete="off" aria-label="Cerca"><button data-pul>Tutti</button></div>
    <label><small>Oppure scegli il giorno</small><input type="date" data-g></label><p><small data-stato></small></p><div data-lista></div>`;
  root.append(el); const $ = (q) => el.querySelector(q), Q = $('[data-q]'), G = $('[data-g]'), Li = $('[data-lista]'), St = $('[data-stato]'); let aperto = null, tolto = null;
  const testo = (r) => { const [a, m, g] = r.data.split('-'); return `${cartella(r.macchina) || 'SENZA DESCRIZIONE'} ${g}/${m}/${a} ${+g}/${+m}/${a} ${g}-${m}-${a} ${+g} ${MESI[m - 1]} ${a} ${r.foglio.titolo || ''}`.toUpperCase(); }; // anche il titolo: Andrea ci scrive il cliente
  const perNome = new Intl.Collator('it', { numeric: true }).compare;
  function lista() {
    const q = Q.value.trim().toUpperCase().split(/\s+/).filter(Boolean), g = G.value, tutti = A.tutti(), V = tutti.filter((r) => (!g || r.data === g) && q.every((p) => testo(r).includes(p))), filtro = q.length || g;
    const giu = new Set([...Li.querySelectorAll('details[open]')].map((d) => d.dataset.k)), C = {};
    for (const r of V) ((C[cartella(r.macchina)] ||= {})[r.data] ||= []).push(r);
    const voce = (r) => `<div class="plg-voce"><div><b>${esc(r.foglio.titolo || 'Planogramma')}</b><br><small>${r.foglio.ripiani.length} ripiani · ${r.foglio.ripiani.flat().filter((c) => c.n).length} prodotti · salvato alle ${new Date(r.creato).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}${r.su ? '' : ' · 📵 solo sul telefono'}</small></div>
      <div class="bot"><button class="pieno" data-a="pdf" data-i="${r.id}">PDF</button><button data-a="apri" data-i="${r.id}">Apri</button><button data-a="base" data-i="${r.id}">Copia con data nuova</button><button data-a="mod" data-i="${r.id}">Sposta</button><button data-a="togli" data-i="${r.id}" class="rosso">Togli</button></div>
      ${aperto === r.id ? `<div class="mod"><label>Numero macchina<input data-m value="${esc(r.macchina || '')}" maxlength="60" autocomplete="off"></label><label>Data<input type="date" data-d value="${r.data}"></label></div><div class="bot"><button class="pieno" data-a="ok" data-i="${r.id}">Metti qui</button></div>` : ''}</div>`;
    Li.innerHTML = Object.keys(C).sort((a, b) => (!a ? -1 : !b ? 1 : perNome(a, b))).map((m) => { const D = C[m], n = Object.values(D).flat().length;
      return `<details data-k="m${esc(m)}" class="${m ? '' : 'senza'}"${filtro || giu.has('m' + m) ? ' open' : ''}><summary>${m ? '📁 Macchina ' + esc(m) : '⚠️ Senza descrizione'} <small>· ${n}</small></summary>${Object.keys(D).sort().reverse().map((d) => `<details data-k="d${esc(m)}|${d}"${filtro || giu.has(`d${m}|${d}`) ? ' open' : ''}><summary>📅 ${dataIt(d)} <small>· ${D[d].length}</small></summary>${D[d].sort((a, b) => (a.creato < b.creato ? 1 : -1)).map(voce).join('')}</details>`).join('')}</details>`; }).join('')
      || `<p style="text-align:center;margin-top:30px">${tutti.length ? 'Nessun planogramma trovato.' : 'L\'archivio è vuoto. Ogni PDF che scarichi finisce qui da solo.'}</p>`;
  }
  const stato = (su) => { const n = A.daMandare(); St.innerHTML = (n ? `📵 ${n} ancora da mandare online: parte da solo appena c'è rete.` : su === false ? '📵 Senza rete: vedi la copia sul telefono.' : '✅ Tutto salvato, sul telefono e online.') + (tolto ? ' <button data-rim>↩ Rimetti quello tolto</button>' : ''); };
  Q.oninput = G.onchange = () => { aperto = null; lista(); };
  el.addEventListener('click', async (e) => {
    const t = e.target, a = t.dataset.a; if ('x' in t.dataset) return el.remove();
    if ('pul' in t.dataset) { Q.value = G.value = ''; Li.innerHTML = ''; return lista(); }
    if ('rim' in t.dataset) { const p = A.rimetti(tolto); tolto = null; lista(); return stato(await p); }
    if (!a) return; const r = A.trova(t.dataset.i); if (!r) return lista();
    if (a === 'pdf') return pdf(r);
    if (a === 'apri' || a === 'base') { el.remove(); return a === 'apri' ? apri(r) : base(r); }
    if (a === 'mod') { aperto = aperto === r.id ? null : r.id; return lista(); }
    if (a === 'togli') { if (!t.dataset.ok) { t.dataset.ok = 1; t.textContent = 'Sicuro?'; return; } const p = A.togli(r); tolto = r; lista(); stato(); return stato(await p); }
    if (a === 'ok') { const V = t.closest('.plg-voce'), p = A.sposta(r, V.querySelector('[data-m]').value, V.querySelector('[data-d]').value || r.data); aperto = null; lista(); return stato(await p); }
  });
  lista(); St.textContent = 'Controllo…'; A.allinea().then((su) => { if (el.isConnected) { if (!aperto) lista(); stato(su); } });
}

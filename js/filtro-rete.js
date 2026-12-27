// 🚦 Filtro unico per tutte le richieste al database (idea di Kamy, 27 dic 2026). Passa di qui OGNI chiamata di supabase-js.
// 1) Se una richiesta IDENTICA (stesso indirizzo, stesso contenuto, stesso utente) è già in viaggio, la seconda non parte: aspetta la risposta della prima.
//    «Identica» vuol dire tutto uguale: invitare Anna e invitare Luca sono due richieste diverse e passano entrambe.
// 2) Al massimo SEI insieme per telefono: le altre fanno la fila, e le azioni (mosse, acquisti…) passano davanti alle letture.
// I messaggi in chat non si accorpano: scrivere «ok» due volte di fila è legittimo.
const LETTURE = /\/rpc\/(\w+_stato|missioni_oggi|borgo_prezzi|borgo_orders|app_users|tempo_ping|muro_visto|mark_read)$/;
export function filtroRete(vera, { insieme = 6, sblocca = 8000 } = {}) {
  const viaggio = new Map(), coda = []; let attive = 0; const conta = { partite: 0, risparmiate: 0, inCoda: 0 };
  const libera = () => { while (attive < insieme && coda.length) { const i = coda.findIndex((c) => c.azione); coda.splice(Math.max(0, i), 1)[0].via(); } };
  const parti = (azione, fn) => new Promise((ok, no) => {
    const via = () => { attive++; conta.partite++; let fatto = false; const fine = () => { if (fatto) return; fatto = true; attive--; libera(); };
      const t = setTimeout(fine, sblocca); // una richiesta impiantata non deve tenere ferme le altre
      fn().then(ok, no).finally(() => { clearTimeout(t); fine(); }); };
    if (attive < insieme) via(); else { conta.inCoda++; coda.push({ azione, via }); }
  });
  const filtro = (indirizzo, opz = {}) => {
    const url = typeof indirizzo === 'string' ? indirizzo : indirizzo?.url || String(indirizzo), m = (opz.method || 'GET').toUpperCase();
    if (!url.includes('/rest/v1/') || typeof indirizzo === 'object' && !(indirizzo instanceof URL)) return vera(indirizzo, opz);
    const percorso = url.split('?')[0], leggo = m === 'GET' || m === 'HEAD', azione = !leggo && !LETTURE.test(percorso), partenza = () => parti(azione, () => vera(indirizzo, opz));
    const corpo = opz.body ?? '';
    if (opz.signal || typeof corpo !== 'string' || (m === 'POST' && percorso.endsWith('/rest/v1/messages'))) { if (azione) scorda(); return partenza().finally(() => azione && scorda()); }
    const H = new Headers(opz.headers), chiave = [m, url, H.get('authorization'), H.get('accept'), H.get('prefer'), H.get('range'), corpo].join('\n');
    const gia = viaggio.get(chiave); if (gia) { conta.risparmiate++; return gia.p.then((r) => r.clone()); }
    if (azione) scorda(); // dopo un'azione le letture partite prima sono vecchie: chi legge adesso ne fa una nuova
    const v = { leggo, p: null }; v.p = partenza().finally(() => { if (viaggio.get(chiave) === v) viaggio.delete(chiave); if (azione) scorda(); });
    viaggio.set(chiave, v); return v.p.then((r) => r.clone());
  };
  function scorda() { for (const [k, v] of viaggio) if (v.leggo) viaggio.delete(k); }
  filtro.conta = conta; return filtro;
}

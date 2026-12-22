// 📴 Un finto «supabase» piccolissimo: capisce solo le richieste che fanno i giochi e le passa a rispondi().
const MANCA = { message: '📴 Per questo serve internet', code: 'OFFLINE' };
export function createClient(rispondi) {
  const fine = (q) => {
    let r = rispondi(q);
    if (!r) r = q.op === 'select' && !q.rpc ? { data: [], error: null } : { data: null, error: MANCA };
    if (Array.isArray(r.data) && q.uno) r = { ...r, data: r.data[0] ?? null };
    return { status: r.error ? 503 : 200, count: null, ...r };
  };
  const catena = (q) => {
    const p = new Proxy({}, { get(_, k) {
      if (k === 'then') return (ok, no) => new Promise((s) => s(fine(q))).then(ok, no);
      if (k === 'catch') return (no) => new Promise((s) => s(fine(q))).catch(no);
      if (k === 'finally') return (f) => new Promise((s) => s(fine(q))).finally(f);
      if (k === Symbol.toStringTag) return 'Offline';
      return (...a) => {
        if (['insert', 'upsert', 'update', 'delete'].includes(k)) { q.op = k; q.dati = a[0]; } else if (k === 'eq' || k === 'in') q.filtri[a[0]] = a[1]; else if (k === 'single' || k === 'maybeSingle') q.uno = true;
        return p;
      };
    } });
    return p;
  };
  return { from: (t) => catena({ t, op: 'select', filtri: {} }), rpc: (t, dati = {}) => catena({ t, rpc: true, dati, filtri: {} }) };
}

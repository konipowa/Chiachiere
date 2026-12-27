// 🧺 Richieste in un colpo solo (27 dic 2026): le schede delle partite in chat chiedevano ognuna la sua riga, e il server gratuito
// con 20-30 richieste insieme si impiantava. Qui le raccolgo per 30 ms e ne faccio UNA con tutti gli id. Le partite finite non cambiano: le ricordo.
const CHIUSE = ['finita', 'annullata', 'rifiutata'];
export function lotto(prendi, { ricorda = (r) => CHIUSE.includes(r?.status) } = {}) {
  let attesa = new Map(), t = null; const memoria = new Map();
  const via = async () => {
    const giro = attesa; attesa = new Map(); t = null; const ids = [...giro.keys()];
    for (let i = 0; i < ids.length; i += 60) {
      const pezzo = ids.slice(i, i + 60);
      try { const righe = await prendi(pezzo); for (const id of pezzo) { const r = righe.get(id) || null; if (r && ricorda(r)) memoria.set(id, r); giro.get(id).forEach((f) => f(r)); } }
      catch { pezzo.forEach((id) => giro.get(id).forEach((f) => f(null))); }
    }
  };
  return (id, fresca = false) => {
    if (!fresca && memoria.has(id)) return Promise.resolve(memoria.get(id));
    return new Promise((ok) => { if (!attesa.has(id)) attesa.set(id, []); attesa.get(id).push(ok); t ||= setTimeout(via, 30); });
  };
}
export const perId = ({ data, error }) => { if (error) throw error; return new Map((data || []).map((r) => [r.id, r])); };
// la stessa domanda fatta da più parti nello stesso momento: una richiesta sola, valida qualche secondo
export function condivisa(fn, ms = 4000) { let p = null, k = null, quando = 0; return (chiave) => { if (!p || k !== chiave || Date.now() - quando > ms) { k = chiave; quando = Date.now(); p = fn(chiave).catch((e) => { p = null; throw e; }); } return p; }; }

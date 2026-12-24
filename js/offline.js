// 📴 OFFLINE (Kamy, 21-22 dic 2026): i giochi da soli funzionano senza internet e i punteggi si salvano sul telefono.
// Appena torna la rete la «coda» va al server: per i record vale solo il migliore, quindi non si perde e non si abbassa mai niente.
import { createClient } from './offline-client.js?v=248';
const leggi = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const scrivi = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const oggi = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());
const io = () => leggi('offline-io', null)?.id || 'io';
const kCoda = () => 'offline-coda-' + io(), kProg = () => 'offline-prog-' + io(), kRpc = (n) => `offline-rpc-${n}-` + io();
const vuota = () => ({ rec: {}, esatti: {}, gg: {}, astro: [], miss: [], retro: [], sfide: [], colibri: false });
const coda = () => ({ ...vuota(), ...leggi(kCoda(), {}) });
const inCoda = (f) => { const c = coda(); f(c); scrivi(kCoda(), c); };
export const daMandare = () => { const c = coda(); return Object.keys(c.rec).length + Object.keys(c.esatti).length + Object.keys(c.gg).length + c.astro.length + c.miss.length + c.retro.length + c.sfide.length + (c.colibri ? 1 : 0); };

/* ---------- risposte finte quando manca la rete ---------- */
// ritorna undefined = «questa cosa non la so gestire offline»
const SI = { data: null, error: null };
function rispondi(q) {
  const { t, rpc, op, dati, filtri } = q, P = leggi(kProg(), {});
  if (rpc) {
    if (t === 'gioco_giorno_segna') { // giochi a record: il migliore; giochi a livelli: quante volte
      inCoda((c) => { const d = oggi(); if (c.gg.giorno !== d) c.gg = { giorno: d, v: {} }; const x = c.gg.v[dati.p_game] ||= { max: 0, n: 0 }; x.max = Math.max(x.max, dati.p_valore || 1); x.n = Math.min(40, x.n + 1); });
      return SI;
    }
    if (t === 'astro_premia') { inCoda((c) => { if (c.astro.length < 30) c.astro.push(dati); }); return SI; }
    if (t === 'astro_missione') {
      inCoda((c) => { if (c.miss.length < 60) c.miss.push(dati); });
      const m = leggi(kRpc('astro_mio'), null); if (m) { m.missioni = { ...(m.missioni || {}), [dati.p_id]: Math.max(m.missioni?.[dati.p_id] || 0, dati.p_stelle) }; scrivi(kRpc('astro_mio'), m); }
      return { data: { offline: true }, error: null };
    }
    if (t === 'tesserato_viaggio') { const l = P.mahjong || 0; return { data: { livello: l, timbri: Math.min(10, Math.floor(l / 10)), nuovi: 0, premio: 0, dorso: leggi(kRpc(t), null)?.dorso }, error: null }; }
    if (t === 'tesserato_dorso') { scrivi(kRpc('tesserato_viaggio'), { ...(leggi(kRpc('tesserato_viaggio'), {})), dorso: dati.p_dorso }); return SI; }
    if (t === 'astro_mio' || t === 'castei_mio') { const d = leggi(kRpc(t), null); if (d) { d.premi_nuovi = []; if (t === 'castei_mio' && !Object.keys(d.eroi || {}).length) d.eroi = null; // non ha ancora scelto il primo eroe: offline gioca con la squadra base
      return { data: d, error: null }; } }
    return undefined;
  }
  if (t === 'game_progress') {
    if (op === 'select') {
      if (filtri.user_id && filtri.user_id !== io()) return { data: [], error: null };
      const g = filtri.game == null ? Object.keys(P) : [].concat(filtri.game);
      return { data: g.filter((k) => P[k] != null).map((k) => ({ user_id: io(), game: k, level: P[k] })), error: null };
    }
    if (op === 'upsert') {
      for (const r of [].concat(dati)) {
        const ripresa = r.game.startsWith('astro-ripresa'); // questi valori si azzerano, non sono record
        P[r.game] = ripresa ? r.level : Math.max(P[r.game] || 0, r.level);
        inCoda((c) => { if (ripresa) c.esatti[r.game] = r.level; else c.rec[r.game] = Math.max(c.rec[r.game] || 0, r.level); });
      }
      scrivi(kProg(), P); return SI;
    }
  }
  if (t === 'retro_scores') {
    if (op === 'insert') { inCoda((c) => { if (c.retro.length < 20) c.retro.push(dati); }); return { data: { id: -1 }, error: null }; }
    if (op === 'select') return { data: coda().retro.filter((r) => r.game === filtri.game).map((r) => ({ ...r, id: -1, user_id: io() })).sort((a, b) => b.score - a.score), error: null };
  }
  if (t === 'game_scores' && op === 'insert') { inCoda((c) => c.sfide.push({ giorno: oggi(), dati })); return SI; }
  if (t === 'colibri_partite' && op === 'upsert') { inCoda((c) => { c.colibri = true; }); return SI; }
  return undefined;
}

/* ---------- aggancio al client vero ---------- */
let D = null;
export function agganciaOffline(sb, deps) {
  D = { sb, ...deps };
  const from = sb.from.bind(sb), rpc = sb.rpc.bind(sb), finto = createClient(rispondi, () => D.solo());
  const senza = () => D.solo() || !navigator.onLine;
  const nota = new Set(['game_progress', 'retro_scores', 'game_scores', 'colibri_partite']);
  const rpcNote = new Set(['gioco_giorno_segna', 'astro_premia', 'astro_missione', 'tesserato_viaggio', 'tesserato_dorso', 'astro_mio', 'castei_mio']);
  D.from = from; D.rpc = rpc;
  sb.from = (t) => (D.solo() ? finto.from(t) : nota.has(t) && !navigator.onLine ? finto.from(t) : from(t));
  sb.rpc = (n, a, o) => {
    if (D.solo() || (rpcNote.has(n) && senza())) return finto.rpc(n, a);
    const r = rpc(n, a, o);
    if (n === 'astro_mio' || n === 'castei_mio' || n === 'tesserato_viaggio') return r.then((x) => { if (x.data && !x.error) scrivi(kRpc(n), x.data); return x; });
    return r;
  };
}

/* ---------- di nuovo online ---------- */
let staMandando = false;
const rete = (e) => e && (!e.code || /^PGRST3|^42501|^5\d\d|^57/.test(e.code) || /JWT|fetch|network|load failed/i.test(e.message || '')); // manca la rete: riprovo dopo; altri errori: non ha senso riprovare
export async function mandaCoda({ salvaRecord, nome }) {
  if (staMandando || D.solo() || !navigator.onLine || !daMandare()) return 0;
  staMandando = true; const fatti = new Set();
  try {
    const togli = (f) => inCoda(f);
    for (const [g, v] of Object.entries(coda().rec)) {
      const { error } = await salvaRecord(g, v) || {}; if (error) { if (rete(error)) return fatti.size; continue; } // un record non si butta mai: riprovo la prossima volta
      togli((c) => { if (c.rec[g] <= v) delete c.rec[g]; }); if (!/^colibri-|labirinto/.test(g)) fatti.add(nome(g));
    }
    for (const [g, v] of Object.entries(coda().esatti)) { const { error } = await D.from('game_progress').upsert({ user_id: io(), game: g, level: v, updated_at: new Date().toISOString() }); if (rete(error)) return fatti.size; togli((c) => { delete c.esatti[g]; }); }
    for (const m of coda().miss) { const { error } = await D.rpc('astro_missione', m); if (rete(error)) return fatti.size; togli((c) => c.miss.shift()); fatti.add(nome('astro')); }
    for (const m of coda().astro) { const { error } = await D.rpc('astro_premia', m); if (rete(error)) return fatti.size; togli((c) => c.astro.shift()); fatti.add(nome('astro')); }
    for (const m of coda().retro) { const { error } = await D.from('retro_scores').insert(m); if (rete(error)) return fatti.size; togli((c) => c.retro.shift()); fatti.add(nome('retro')); }
    for (const m of coda().sfide) { if (m.giorno === oggi()) { const { error } = await D.from('game_scores').insert(m.dati); if (rete(error)) return fatti.size; fatti.add('sfida di oggi'); } togli((c) => c.sfide.shift()); }
    if (coda().colibri) { const x = leggi('colibri_giro_v1', null); if (x) { const { error } = await D.from('colibri_partite').upsert({ user_id: io(), dati: x, aggiornato: new Date().toISOString() }); if (rete(error)) return fatti.size; } togli((c) => { c.colibri = false; }); }
    // gioco del giorno: conta solo se l'hai fatto oggi (decide il server se è il gioco giusto)
    const gg = coda().gg; if (gg.giorno === oggi()) for (const [g, x] of Object.entries(gg.v)) {
      for (let i = 0; i < (x.max > 1 ? 1 : x.n); i++) { const { data, error } = await D.rpc('gioco_giorno_segna', { p_game: g, p_valore: x.max }); if (rete(error)) return fatti.size; togli((c) => { if (c.gg.v?.[g]) c.gg.v[g].n--; }); if (data == null) break; }
      togli((c) => { if (c.gg.v) delete c.gg.v[g]; });
    }
    togli((c) => { c.gg = {}; });
    return fatti.size ? [...fatti] : 0;
  } finally { staMandando = false; }
}

/* ---------- scarico i giochi comprati ---------- */
const visti = new Set();
async function scaricaModulo(url) { // un file e tutti quelli che importa
  if (visti.has(url)) return; visti.add(url);
  try {
    const r = await fetch(url); if (!r.ok) { visti.delete(url); return; }
    const t = await r.text(), figli = new Set();
    for (const m of t.matchAll(/(?:from|import|import\s*\()\s*['"](\.{1,2}\/[^'"]+\.m?js(?:\?v=\d+)?)['"]/g)) figli.add(new URL(m[1], url).href);
    for (const m of t.matchAll(/new URL\(\s*['"](\.{1,2}\/[^'"]+)['"]/g)) figli.add(new URL(m[1], url).href);
    for (const f of figli) if (!/\/app\.js/.test(f)) await scaricaModulo(f);
  } catch { visti.delete(url); }
}
export async function scaricaGiochi(file) { for (const f of file) { const u = new URL(f, document.baseURI).href; if (/\.m?js(\?|$)/.test(u)) await scaricaModulo(u); else if (!visti.has(u)) { visti.add(u); await fetch(u).then((r) => { if (!r.ok) visti.delete(u); }, () => visti.delete(u)); } } }
// l'app stessa: solo i file che servono per partire (senza questi, dopo un aggiornamento, offline restava la pagina bianca)
const base = new Set();
export async function scaricaApp(f) {
  const url = new URL(f, document.baseURI).href; if (base.has(url)) return; base.add(url);
  try { const t = await (await fetch(url)).text(); for (const m of t.matchAll(/^\s*(?:import|export)\b[^;]*?['"](\.{1,2}\/[^'"]+)['"];?/gm)) if (!/import\s*\(/.test(m[0])) await scaricaApp(new URL(m[1], url).href); } catch { base.delete(url); }
}
// i miei livelli e gli hangar, pronti per quando manca internet
export async function preparaDati(uid, giochi) {
  const { data } = await D.from('game_progress').select('game,level').eq('user_id', uid);
  if (data) { const P = Object.fromEntries(data.map((r) => [r.game, r.level])), c = coda(); for (const [g, v] of Object.entries(c.rec)) P[g] = Math.max(P[g] || 0, v); scrivi(kProg(), P); }
  if (giochi.includes('astro')) await D.sb.rpc('astro_mio');
  if (giochi.includes('castei')) await D.sb.rpc('castei_mio');
}

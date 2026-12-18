// 🎧 Audiolibri (Kamy, 17 dic 2026): lettore di audiolibri SOLO LOCALE, per studiare ascoltando anche a schermo spento.
// - Si carica un .epub che dentro ha audiolibro.json (capitoli con l'inizio in secondi) + UN SOLO file audio (.m4b, AAC).
//   (formato cambiato il 17 dic: su iPhone le web app non passano alla traccia dopo a schermo spento, un file unico sì)
// - Il file NON va da nessuna parte: si legge dal telefono e si salva nell'IndexedDB del dispositivo, a pezzi da 8 MB.
// - Un solo <audio> e un solo file: capitoli, avanti e indietro sono salti di tempo (currentTime).
// DA FARE: provare a lungo su iPhone (web app dalla Home) a schermo spento; su iOS il volume non si può abbassare via codice,
// quindi lì il timer si ferma senza sfumare.
import { inflateSync, Inflate } from '../lib/fflate-inflate.min.mjs';

const DBN = 'chiacchiere-audiolibri';
const el = (t, a = {}, ...c) => { const e = document.createElement(t); for (const [k, v] of Object.entries(a)) { if (k.startsWith('on')) e[k] = v; else if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (v != null && v !== false) e.setAttribute(k, v); } e.append(...c.flat().filter((x) => x != null && x !== false)); return e; };
const mb = (n) => (n / 1048576 >= 100 ? Math.round(n / 1048576) : (n / 1048576).toFixed(1)).toString().replace('.', ',') + ' MB';
const ora = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
const PEZZO = 8 * 1048576;

// ---------- IndexedDB ----------
let dbP = null;
function db() {
  return dbP ||= new Promise((ok, ko) => {
    const r = indexedDB.open(DBN, 1);
    r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('libri', { keyPath: 'id' }); d.createObjectStore('audio'); d.createObjectStore('testi'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
  });
}
async function tx(store, mode, fn) {
  const d = await db();
  return new Promise((ok, ko) => { const t = d.transaction(store, mode), s = t.objectStore(store); let out; const r = fn(s); if (r) r.onsuccess = () => { out = r.result; }; t.oncomplete = () => ok(out); t.onerror = () => ko(t.error); t.onabort = () => ko(t.error || new Error('Spazio finito sul telefono')); });
}
const libri = () => tx('libri', 'readonly', (s) => s.getAll());
const prendiPezzo = (id, k) => tx('audio', 'readonly', (s) => s.get(id + '/' + k));
const prendiTesto = (id, i) => tx('testi', 'readonly', (s) => s.get(id + '/' + i));
// tutto il libro come un solo Blob (i pezzi restano su disco, non in memoria)
async function blobLibro(lib) { const p = []; for (let k = 0; k < lib.pezzi; k++) { const b = await prendiPezzo(lib.id, k); if (!b) return null; p.push(b); } return new Blob(p, { type: lib.tipo || 'audio/mp4' }); }
async function eliminaLibro(lib) {
  await tx('audio', 'readwrite', (s) => { for (let k = 0; k < (lib.pezzi || 0); k++) s.delete(lib.id + '/' + k); for (const t of lib.tracce || []) s.delete(lib.id + '/' + t.file); });
  await tx('testi', 'readwrite', (s) => { for (let i = 0; i < (lib.capitoli || lib.tracce || []).length; i++) s.delete(lib.id + '/' + i); });
  await tx('libri', 'readwrite', (s) => s.delete(lib.id));
  try { localStorage.removeItem('al-stato-' + lib.id); } catch {}
}
const stato = (id) => { try { return JSON.parse(localStorage.getItem('al-stato-' + id)) || {}; } catch { return {}; } };
const salvaStato = (id, st) => { try { localStorage.setItem('al-stato-' + id, JSON.stringify(st)); } catch {} };

// ---------- ZIP: si legge solo l'indice in fondo al file, poi un pezzo alla volta (niente 250 MB in memoria) ----------
async function indiceZip(file) {
  const coda = Math.min(file.size, 66000), b = new DataView(await file.slice(file.size - coda).arrayBuffer());
  let e = -1; for (let i = coda - 22; i >= 0; i--) if (b.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('Questo file non è un EPUB valido');
  let n = b.getUint16(e + 10, true), dim = b.getUint32(e + 12, true), off = b.getUint32(e + 16, true);
  if (off === 0xffffffff || n === 0xffff) { // ZIP64 (file enormi): leggo il record esteso
    const l = e - 20; if (l < 0 || b.getUint32(l, true) !== 0x07064b50) throw new Error('Formato ZIP non supportato');
    const r64 = Number(b.getBigUint64(l + 8, true)), z = new DataView(await file.slice(r64, r64 + 56).arrayBuffer());
    n = Number(z.getBigUint64(32, true)); dim = Number(z.getBigUint64(40, true)); off = Number(z.getBigUint64(48, true));
  }
  const cd = new DataView(await file.slice(off, off + dim).arrayBuffer()), dec = new TextDecoder(), voci = new Map();
  for (let p = 0, k = 0; k < n && p + 46 <= cd.byteLength; k++) {
    if (cd.getUint32(p, true) !== 0x02014b50) break;
    const metodo = cd.getUint16(p + 10, true); let comp = cd.getUint32(p + 20, true), size = cd.getUint32(p + 24, true);
    const ln = cd.getUint16(p + 28, true), le = cd.getUint16(p + 30, true), lc = cd.getUint16(p + 32, true); let loc = cd.getUint32(p + 42, true);
    const nome = dec.decode(new Uint8Array(cd.buffer, p + 46, ln));
    if (comp === 0xffffffff || size === 0xffffffff || loc === 0xffffffff) { // campi ZIP64 nell'extra
      let q = p + 46 + ln; const fine = q + le;
      while (q + 4 <= fine) { const id = cd.getUint16(q, true), sz = cd.getUint16(q + 2, true); if (id === 1) { let r = q + 4; if (size === 0xffffffff) { size = Number(cd.getBigUint64(r, true)); r += 8; } if (comp === 0xffffffff) { comp = Number(cd.getBigUint64(r, true)); r += 8; } if (loc === 0xffffffff) loc = Number(cd.getBigUint64(r, true)); } q += 4 + sz; }
    }
    voci.set(nome, { nome, metodo, comp, size, loc });
    p += 46 + ln + le + lc;
  }
  return voci;
}
async function datiVoce(file, v, tipo = '') {
  const h = new DataView(await file.slice(v.loc, v.loc + 30).arrayBuffer());
  if (h.getUint32(0, true) !== 0x04034b50) throw new Error('File rovinato: ' + v.nome);
  const ini = v.loc + 30 + h.getUint16(26, true) + h.getUint16(28, true), pezzo = file.slice(ini, ini + v.comp);
  const buf = new Uint8Array(await pezzo.arrayBuffer());
  if (v.metodo === 0) return new Blob([buf], { type: tipo });
  if (v.metodo === 8) return new Blob([inflateSync(buf, { out: new Uint8Array(v.size) })], { type: tipo });
  throw new Error('Compressione non supportata: ' + v.nome);
}
const testoVoce = async (file, v) => (await datiVoce(file, v)).text();
// copia una voce grande (l'audio) nell'IndexedDB a pezzi, senza tenerla tutta in memoria
async function copiaVoce(file, v, id, avanza) {
  const h = new DataView(await file.slice(v.loc, v.loc + 30).arrayBuffer());
  if (h.getUint32(0, true) !== 0x04034b50) throw new Error('File rovinato: ' + v.nome);
  const ini = v.loc + 30 + h.getUint16(26, true) + h.getUint16(28, true);
  let k = 0, fatti = 0;
  const metti = async (dati) => { await tx('audio', 'readwrite', (s) => s.put(new Blob([dati]), id + '/' + k)); k++; fatti += dati.byteLength; avanza(fatti, v.size); };
  if (v.metodo === 0) { for (let o = 0; o < v.comp; o += PEZZO) await metti(await file.slice(ini + o, ini + Math.min(v.comp, o + PEZZO)).arrayBuffer()); return k; }
  if (v.metodo !== 8) throw new Error('Compressione non supportata: ' + v.nome);
  // compresso: lo scompatto a flusso e salvo a pezzi
  let coda = [], lung = 0; const da = []; const inf = new Inflate((c) => { coda.push(c); lung += c.length; });
  for (let o = 0; o < v.comp; o += PEZZO) {
    inf.push(new Uint8Array(await file.slice(ini + o, ini + Math.min(v.comp, o + PEZZO)).arrayBuffer()), o + PEZZO >= v.comp);
    if (lung >= PEZZO || o + PEZZO >= v.comp) { const b = new Uint8Array(lung); let q = 0; for (const c of coda) { b.set(c, q); q += c.length; } coda = []; lung = 0; if (b.length) await metti(b); }
  }
  return k;
}
// dal pezzo XHTML tengo solo titoli e paragrafi, in testo semplice
function soloTesto(xhtml) {
  const d = new DOMParser().parseFromString(xhtml, 'application/xhtml+xml'); let b = d.body;
  if (!b || d.querySelector('parsererror')) b = new DOMParser().parseFromString(xhtml, 'text/html').body;
  return [...b.querySelectorAll('h1,h2,h3,h4,p,li')].map((x) => ({ t: x.tagName.toLowerCase(), s: x.textContent.replace(/\s+/g, ' ').trim() })).filter((x) => x.s);
}

// ---------- importazione ----------
async function importa(file, avanza) {
  if (!/\.epub$/i.test(file.name)) throw new Error('Si possono caricare solo file .epub');
  const voci = await indiceZip(file);
  const jv = voci.get('audiolibro.json');
  const audioV = (nome) => nome && voci.get(nome.replace(/^\.?\//, ''));
  if (!jv) throw new Error('Questo EPUB non ha l\'audio: serve la versione «audiolibro».');
  let info; try { info = JSON.parse(await testoVoce(file, jv)); } catch { throw new Error('Il file audiolibro.json dentro l\'EPUB è rovinato'); }
  const av = audioV(info.audio) || audioV(info.file) || [...voci.values()].find((v) => /\.(m4b|m4a|aac|mp4|mp3)$/i.test(v.nome));
  if (!av) throw new Error('Questo EPUB non ha l\'audio: serve la versione «audiolibro» con il file .m4b dentro.');
  const capitoli = (info.capitoli || []).map((c, i) => ({ titolo: c.titolo || c.sezione || `Capitolo ${i + 1}`, parte: c.parte || '', inizio: Math.max(0, +c.inizio || 0) })).sort((a, b) => a.inizio - b.inizio);
  if (!capitoli.length) capitoli.push({ titolo: info.titolo || 'Inizio', parte: '', inizio: 0 });
  const titolo = (info.titolo || file.name.replace(/(\.audiolibro)?\.epub$/i, '')).trim();
  const id = titolo.toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) || 'libro';
  // spazio: chiedo che il telefono non cancelli i dati e controllo che ci stia
  try { await navigator.storage?.persist?.(); } catch {}
  try { const e = await navigator.storage?.estimate?.(); if (e?.quota && e.quota - e.usage < av.size * 1.05) throw new Error(`Non c'è abbastanza spazio: servono ${mb(av.size)}, liberi ${mb(e.quota - e.usage)}`); } catch (e) { if (/spazio/.test(e.message)) throw e; }
  const vecchio = (await libri()).find((l) => l.id === id); if (vecchio) await eliminaLibro(vecchio);
  const pezzi = await copiaVoce(file, av, id, avanza);
  // il testo (facoltativo): pagine XHTML abbinate ai capitoli dal numero nel nome (p01s01.xhtml) oppure in ordine se sono tante quante
  const pagine = [...voci.keys()].filter((k) => /\.x?html?$/i.test(k) && !/(^|\/)(nav|indice|toc|cover)[^/]*$/i.test(k)).sort();
  const cifre = (s) => (String(s).split('/').pop().match(/\d+/g) || []).join('');
  let conTesto = 0;
  for (let i = 0; i < capitoli.length; i++) {
    const c = info.capitoli?.[i] || {}, rif = c.file || c.testo || c.id;
    const pg = (rif && pagine.find((k) => cifre(k) === cifre(rif) || k.endsWith(rif))) || (pagine.length === capitoli.length ? pagine[i] : null);
    if (pg) { try { const tt = soloTesto(await testoVoce(file, voci.get(pg))); if (tt.length) { await tx('testi', 'readwrite', (s) => s.put(tt, id + '/' + i)); conTesto++; } } catch {} }
  }
  const tipo = /\.mp3$/i.test(av.nome) ? 'audio/mpeg' : 'audio/mp4';
  const lib = { id, titolo, capitoli, pezzi, tipo, byte: av.size, durata: +info.durata || 0, testo: conTesto > 0, aggiunto: Date.now() };
  await tx('libri', 'readwrite', (s) => s.put(lib));
  return lib;
}

// ---------- il lettore: UN solo <audio>, UN solo file; i capitoli sono salti di tempo ----------
const P = { audio: null, lib: null, url: null, st: null, timer: null, ultimoSalva: 0, seekDopo: null, ui: null, puoVolume: null, cap: -1, caricando: false };
const capDi = (t) => { const C = P.lib.capitoli; let i = 0; while (i + 1 < C.length && C[i + 1].inizio <= t + 0.25) i++; return i; };
const fineCap = (i) => P.lib.capitoli[i + 1]?.inizio ?? (P.audio?.duration || P.lib.durata || Infinity);
function audio() {
  if (P.audio) return P.audio;
  const a = P.audio = new Audio(); a.preload = 'auto'; a.setAttribute('playsinline', ''); a.setAttribute('webkit-playsinline', '');
  a.addEventListener('loadedmetadata', () => { P.caricando = false; if (P.seekDopo != null) { try { a.currentTime = P.seekDopo; } catch {} P.seekDopo = null; } a.playbackRate = P.st?.velocita || 1; if (!P.lib.durata && isFinite(a.duration)) P.lib.durata = a.duration; aggiorna(); });
  a.addEventListener('timeupdate', () => { controllaTimer(); controllaCapitolo(); if (Date.now() - P.ultimoSalva > 4000) salvaPos(); posizioneMS(); aggiorna(true); });
  a.addEventListener('play', () => { aggiorna(); if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing'; });
  a.addEventListener('pause', () => { salvaPos(); aggiorna(); if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused'; });
  a.addEventListener('ended', () => { segnaFatto(P.lib.capitoli.length - 1); P.st.t = 0; P.st.finito = true; salvaStato(P.lib.id, P.st); messaggio('📚 Libro finito! Bravo'); fermaTimer(); aggiorna(); });
  a.addEventListener('error', () => { P.rotto = true; aggiorna(); });
  addEventListener('pagehide', salvaPos);
  // tornando in primo piano: controllo il timer (in background iOS ferma i setTimeout) e che l'audio sia ancora sano
  document.addEventListener('visibilitychange', () => { if (document.hidden) salvaPos(); else { controllaTimer(true); if (P.lib && (P.rotto || a.error || (a.readyState === 0 && !P.caricando))) ricarica(); } });
  // su iOS il volume è fisso (lo decide il telefono): se non cambia, il timer si ferma senza sfumare
  try { a.volume = 0.5; P.puoVolume = a.volume === 0.5; a.volume = 1; } catch { P.puoVolume = false; }
  comandiMS();
  return a;
}
function salvaPos() {
  if (!P.lib || !P.audio || P.caricando || P.rotto) return; P.ultimoSalva = Date.now();
  const t = P.audio.currentTime; if (!(t > 0) && P.st.t > 0 && P.audio.readyState === 0) return; // audio perso: non sovrascrivo il punto buono
  P.st.t = t; salvaStato(P.lib.id, P.st);
}
function segnaFatto(i) { P.st.fatte ||= []; if (!P.st.fatte.includes(i)) P.st.fatte.push(i); }
function controllaCapitolo() {
  if (!P.lib || P.caricando) return; const t = P.audio.currentTime, i = capDi(t);
  if (t >= fineCap(i) - 3) segnaFatto(i);
  if (i !== P.cap) {
    if (P.cap >= 0 && i === P.cap + 1) { segnaFatto(P.cap); if (P.timer?.fineCapitolo) { P.audio.pause(); P.audio.currentTime = P.lib.capitoli[i].inizio; fermaTimer(); messaggio('🌙 Buonanotte: capitolo finito'); } }
    P.cap = i; metadatiMS(); aggiorna();
  }
}
// apre (o riapre) il file del libro nel solo <audio>
async function apriFile(t, suona) {
  const a = audio(), b = await blobLibro(P.lib);
  if (!b) return messaggio('Audio mancante: ricarica il libro');
  const vecchio = P.url; P.url = URL.createObjectURL(b); P.caricando = true; P.rotto = false; P.seekDopo = t > 0.5 ? t : null;
  a.src = P.url; a.playbackRate = P.st.velocita || 1; P.cap = capDi(t || 0);
  if (vecchio) setTimeout(() => URL.revokeObjectURL(vecchio), 3000);
  metadatiMS(); aggiorna();
  if (suona) { try { await a.play(); } catch {} }
}
// dopo una pausa lunga a schermo spento iOS può «perdere» l'audio: lo riapro dal punto salvato
function ricarica(suona = false) { if (P.lib) apriFile(stato(P.lib.id).t || P.st.t || 0, suona); }
function suona() { const a = audio(); if (P.rotto || a.error || a.readyState === 0 && !P.caricando) return ricarica(true); a.play().catch(() => ricarica(true)); }
function vaiCap(i, suonare) { const C = P.lib.capitoli; i = Math.max(0, Math.min(C.length - 1, i)); P.audio.currentTime = C[i].inizio + 0.05; P.cap = -1; controllaCapitolo(); salvaPos(); posizioneMS(); if (suonare) suona(); aggiorna(); }
// ---------- timer di spegnimento: setInterval + timeupdate + ritorno in primo piano ----------
function avviaTimer(min) { fermaTimer(); P.timer = min === 'fine' ? { fineCapitolo: true } : { fine: Date.now() + min * 60000 }; if (P.timer.fine) P.timer.iv = setInterval(() => controllaTimer(), 1000); aggiorna(); }
function fermaTimer() { if (P.timer?.iv) clearInterval(P.timer.iv); P.timer = null; if (P.audio && P.puoVolume) P.audio.volume = 1; aggiorna(); }
function controllaTimer(ritorno) {
  if (!P.timer?.fine || !P.audio) return; const resta = (P.timer.fine - Date.now()) / 1000;
  if (resta <= 0) {
    const a = P.audio, oltre = -resta;
    // se il telefono ha continuato a suonare dopo la scadenza (timer fermo in background), torno al punto in cui doveva fermarsi
    if (!a.paused && oltre > 2) { try { a.currentTime = Math.max(0, a.currentTime - oltre * a.playbackRate); } catch {} }
    a.pause(); fermaTimer(); messaggio(ritorno && oltre > 2 ? '🌙 Il timer era finito: riparti da dove ti eri addormentato' : '🌙 Buonanotte: timer finito'); salvaPos(); return;
  }
  if (resta < 10 && P.puoVolume) P.audio.volume = Math.max(0.05, resta / 10); // sfuma negli ultimi 10 secondi
}
// ---------- schermata di blocco (Media Session) ----------
let copertina = null;
function disegnaCopertina(titolo) {
  try { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 512, 512); g.addColorStop(0, '#3b2a6b'); g.addColorStop(1, '#0f1a3a'); x.fillStyle = g; x.fillRect(0, 0, 512, 512);
    x.font = '200px serif'; x.textAlign = 'center'; x.fillText('🎧', 256, 270); x.fillStyle = '#ffd98a'; x.font = 'bold 38px system-ui, sans-serif';
    const parole = titolo.split(' '); let r = '', y = 370; for (const p of parole) { if (x.measureText(r + p).width > 440) { x.fillText(r.trim(), 256, y); y += 46; r = ''; } r += p + ' '; } x.fillText(r.trim(), 256, y);
    copertina = c.toDataURL('image/png'); } catch { copertina = null; }
}
function metadatiMS() {
  if (!('mediaSession' in navigator) || !P.lib) return; const c = P.lib.capitoli[Math.max(0, P.cap)] || P.lib.capitoli[0];
  try { navigator.mediaSession.metadata = new MediaMetadata({ title: c.titolo, artist: c.parte || P.lib.titolo, album: P.lib.titolo, artwork: copertina ? [{ src: copertina, sizes: '512x512', type: 'image/png' }] : [] }); } catch {}
}
function posizioneMS() { const a = P.audio; if (!('mediaSession' in navigator) || !a?.duration || !isFinite(a.duration)) return; try { navigator.mediaSession.setPositionState({ duration: a.duration, playbackRate: a.playbackRate, position: Math.min(a.currentTime, a.duration) }); } catch {} }
function comandiMS() {
  if (!('mediaSession' in navigator)) return; const ms = navigator.mediaSession, set = (k, f) => { try { ms.setActionHandler(k, f); } catch {} };
  set('play', () => suona()); set('pause', () => P.audio.pause());
  set('seekbackward', (d) => salta(-(d?.seekOffset || 15))); set('seekforward', (d) => salta(d?.seekOffset || 30));
  set('previoustrack', () => precedente()); set('nexttrack', () => vaiCap(capDi(P.audio.currentTime) + 1, !P.audio.paused));
  set('seekto', (d) => { if (d.seekTime != null) P.audio.currentTime = d.seekTime; controllaCapitolo(); posizioneMS(); });
}
function salta(s) { const a = P.audio; if (!a) return; a.currentTime = Math.max(0, Math.min((a.duration || 1e9) - 0.5, a.currentTime + s)); controllaCapitolo(); salvaPos(); posizioneMS(); aggiorna(); }
function precedente() { const i = capDi(P.audio.currentTime); vaiCap(P.audio.currentTime - P.lib.capitoli[i].inizio > 5 ? i : i - 1, !P.audio.paused); }
let toastF = null; const messaggio = (t) => toastF?.(t);
function aggiorna(leggero) { P.ui?.(leggero); }

// ---------- schermate ----------
export async function apriAudiolibri({ toast }) {
  toastF = toast;
  const root = el('div', { class: 'al-root' }); document.body.append(root);
  const chiudi = () => { P.ui = null; root.remove(); };
  async function elenco() {
    P.ui = null;
    const L = (await libri()).sort((a, b) => b.aggiunto - a.aggiunto);
    const input = el('input', { type: 'file', accept: '.epub,application/epub+zip', style: 'display:none', onchange: (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) carica(f); } });
    const persist = await navigator.storage?.persisted?.().catch(() => null);
    root.replaceChildren(
      el('header', { class: 'al-top' }, el('button', { class: 'al-tondo', onclick: chiudi, 'aria-label': 'Chiudi' }, '✕'), el('b', {}, '🎧 Audiolibri'), el('span')),
      el('p', { class: 'al-sub' }, 'Ascolta i tuoi audiolibri anche a schermo spento. Il libro resta solo su questo telefono: non viene caricato da nessuna parte.'),
      el('button', { class: 'al-carica', onclick: () => input.click() }, '📥 Carica audiolibro'), input,
      el('small', { class: 'al-nota' }, 'Solo file .epub «audiolibro» (con il file audio dentro). Da WhatsApp: salva il file in «File», poi sceglilo qui.'),
      el('div', { class: 'al-lista' }, L.length ? L.map((lib) => {
        if (!lib.capitoli) return el('button', { class: 'al-libro', onclick: async () => { await eliminaLibro(lib); elenco(); } }, el('div', { class: 'al-cop' }, '⚠️'), el('div', { class: 'al-info' }, el('b', {}, lib.titolo), el('small', {}, 'Formato vecchio: tocca per toglierlo e ricaricalo nella versione nuova (.m4b)')));
        const st = stato(lib.id), fatte = (st.fatte || []).length, pct = st.finito ? 100 : Math.round((fatte / lib.capitoli.length) * 100), attivo = P.lib?.id === lib.id;
        return el('button', { class: 'al-libro' + (attivo ? ' attivo' : ''), onclick: () => lettore(lib) },
          el('div', { class: 'al-cop' }, '🎧'),
          el('div', { class: 'al-info' }, el('b', {}, lib.titolo), el('small', {}, `${lib.capitoli.length} capitoli · ${lib.durata ? ora(lib.durata) + ' · ' : ''}${mb(lib.byte)}`),
            el('div', { class: 'al-barra' }, el('i', { style: `width:${pct}%` })), el('small', {}, attivo && !P.audio?.paused ? '▶ in ascolto' : fatte ? `${pct}% ascoltato` : 'da iniziare')));
      }) : el('p', { class: 'al-vuoto' }, 'Nessun audiolibro sul telefono.')),
      persist === false ? el('small', { class: 'al-nota' }, 'ℹ️ Il telefono potrebbe cancellare i libri se resta senza spazio. Se succede, ricaricali dal file.') : null,
      el('div', { class: 'al-firma' }, 'originale Chiacchiere'));
  }
  async function carica(file) {
    const barra = el('i'), testo = el('small', {}, 'Leggo il file…');
    root.replaceChildren(el('header', { class: 'al-top' }, el('span'), el('b', {}, '📥 Carico l\'audiolibro'), el('span')),
      el('div', { class: 'al-import' }, el('div', { class: 'al-cop grande' }, '🎧'), el('b', {}, file.name), el('div', { class: 'al-barra grande' }, barra), testo,
        el('small', { class: 'al-nota' }, 'Tieni Chiacchiere aperta finché non finisce. Il file resta solo sul telefono.')));
    try {
      const lib = await importa(file, (fatti, tot) => { barra.style.width = Math.round((fatti / tot) * 100) + '%'; testo.textContent = `Copio l'audio nel telefono: ${mb(fatti)} di ${mb(tot)}`; });
      if (P.lib?.id === lib.id) { P.audio?.pause(); P.lib = null; } // stesso libro ricaricato: si riparte pulito
      toast(`📚 «${lib.titolo}» è pronto!`); lettore(lib);
    } catch (e) { toast(e.message || 'Non riesco a leggere il file'); root.replaceChildren(); await elenco(); root.querySelector('.al-sub')?.after(el('div', { class: 'al-errore' }, '⚠️ ' + (e.message || 'Non riesco a leggere il file'))); }
  }

  async function lettore(lib) {
    if (P.lib?.id !== lib.id) { // libro nuovo: riparto dal punto salvato
      if (P.audio) P.audio.pause();
      P.lib = lib; P.st = { velocita: 1, fatte: [], t: 0, ...stato(lib.id) }; if (P.st.finito) { P.st.finito = false; P.st.t = 0; } disegnaCopertina(lib.titolo); fermaTimer();
      await apriFile(P.st.t || 0, false);
    }
    const a = audio();
    const parte = el('div', { class: 'al-parte' }), sez = el('div', { class: 'al-sez' }), num = el('div', { class: 'al-num' });
    const cur = el('input', { type: 'range', class: 'al-cursore', min: 0, max: 1000, value: 0 }), tA = el('span'), tB = el('span');
    // la barra è del capitolo in corso
    const capCorr = () => { const i = capDi(a.currentTime), ini = lib.capitoli[i].inizio, fin = fineCap(i); return { ini, d: isFinite(fin) ? fin - ini : 0 }; };
    let trascina = false; cur.oninput = () => { trascina = true; tA.textContent = ora((cur.value / 1000) * capCorr().d); };
    cur.onchange = () => { trascina = false; const { ini, d } = capCorr(); if (d) a.currentTime = ini + Math.min(d - 0.5, (cur.value / 1000) * d); controllaCapitolo(); salvaPos(); };
    const bPlay = el('button', { class: 'al-play', onclick: () => (a.paused ? suona() : a.pause()) });
    const bVel = el('button', { class: 'al-chip', onclick: () => { const V = [0.8, 1, 1.1, 1.25, 1.5, 1.75, 2], v = V[(V.indexOf(P.st.velocita || 1) + 1) % V.length]; P.st.velocita = v; a.playbackRate = v; salvaStato(lib.id, P.st); aggiorna(); posizioneMS(); } });
    const bTimer = el('button', { class: 'al-chip', onclick: () => sceltaTimer() });
    const bTesto = lib.testo ? el('button', { class: 'al-chip', onclick: () => testo() }, '📖 Testo') : null;
    const lista = el('div', { class: 'al-indice' });
    function disegnaIndice() {
      let ultima = null; const out = [];
      lib.capitoli.forEach((c, i) => {
        if (c.parte !== ultima) { ultima = c.parte; out.push(el('div', { class: 'al-titparte' }, c.parte || 'Capitoli')); }
        const fatta = (P.st.fatte || []).includes(i), qui = i === P.cap, dur = fineCap(i) - c.inizio;
        out.push(el('button', { class: 'al-voce' + (qui ? ' qui' : '') + (fatta ? ' fatta' : ''), onclick: () => vaiCap(i, true) },
          el('span', { class: 'al-segno' }, qui ? (a.paused ? '⏸' : '🔊') : fatta ? '✓' : String(i + 1)), el('span', { class: 'al-vtit' }, c.titolo), el('small', {}, isFinite(dur) ? ora(dur) : '')));
      });
      lista.replaceChildren(...out);
      lista.querySelector('.qui')?.scrollIntoView({ block: 'center' });
    }
    const timerInfo = () => !P.timer ? '🌙 Timer' : P.timer.fineCapitolo ? '🌙 fine capitolo' : `🌙 ${ora((P.timer.fine - Date.now()) / 1000)}`;
    let ultimaI = -1;
    P.ui = (leggero) => {
      const i = Math.max(0, P.cap), c = lib.capitoli[i]; if (!c) return;
      if (!leggero || ultimaI !== i) { parte.textContent = c.parte; sez.textContent = c.titolo; num.textContent = `Capitolo ${i + 1} di ${lib.capitoli.length}`; disegnaIndice(); ultimaI = i; }
      const ini = c.inizio, fin = fineCap(i), d = isFinite(fin) ? fin - ini : 0, dentro = Math.max(0, (P.caricando ? (P.st.t || 0) : a.currentTime) - ini);
      if (!trascina) { cur.value = d ? Math.round((dentro / d) * 1000) : 0; tA.textContent = ora(dentro); } tB.textContent = '-' + ora(d - dentro);
      bPlay.textContent = a.paused ? '▶' : '⏸'; bPlay.classList.toggle('pausa', !a.paused);
      bVel.textContent = `⚡ ${String(P.st.velocita || 1).replace('.', ',')}x`; bTimer.textContent = timerInfo(); bTimer.classList.toggle('on', !!P.timer);
    };
    function sceltaTimer() {
      const m = el('div', { class: 'al-foglio', onclick: (e) => { if (e.target === m) m.remove(); } }, el('div', { class: 'al-box' },
        el('b', {}, '🌙 Timer di spegnimento'), el('small', {}, P.puoVolume ? 'Negli ultimi 10 secondi il volume si abbassa piano piano.' : 'Allo scadere l\'audio si ferma.'),
        ...[15, 30, 45, 60].map((n) => el('button', { class: 'al-opz', onclick: () => { avviaTimer(n); m.remove(); } }, `${n} minuti`)),
        el('button', { class: 'al-opz', onclick: () => { avviaTimer('fine'); m.remove(); } }, 'A fine capitolo'),
        P.timer ? el('button', { class: 'al-opz spegni', onclick: () => { fermaTimer(); m.remove(); } }, 'Spegni il timer') : null));
      root.append(m);
    }
    async function testo() {
      const pezzi = await prendiTesto(lib.id, Math.max(0, P.cap));
      const m = el('div', { class: 'al-foglio', onclick: (e) => { if (e.target === m) m.remove(); } }, el('div', { class: 'al-box al-testo' },
        el('button', { class: 'al-tondo chiudi', onclick: () => m.remove() }, '✕'),
        ...(pezzi || [{ t: 'p', s: 'Testo non disponibile per questo capitolo.' }]).map((p) => el(p.t === 'p' || p.t === 'li' ? 'p' : 'h3', {}, p.s))));
      root.append(m);
    }
    function elimina() {
      const m = el('div', { class: 'al-foglio', onclick: (e) => { if (e.target === m) m.remove(); } }, el('div', { class: 'al-box' },
        el('b', {}, '🗑️ Togliere il libro dal telefono?'), el('small', {}, `«${lib.titolo}» occupa ${mb(lib.byte)}. Si perde anche il punto dove eri arrivato. Per riascoltarlo dovrai ricaricare il file.`),
        el('button', { class: 'al-opz spegni', onclick: async () => { if (P.lib?.id === lib.id) { a.pause(); a.removeAttribute('src'); a.load(); P.lib = null; fermaTimer(); } await eliminaLibro(lib); m.remove(); toast('🗑️ Libro eliminato dal telefono'); elenco(); } }, `Sì, libera ${mb(lib.byte)}`),
        el('button', { class: 'al-opz', onclick: () => m.remove() }, 'No, lo tengo')));
      root.append(m);
    }
    root.replaceChildren(
      el('header', { class: 'al-top' }, el('button', { class: 'al-tondo', onclick: () => elenco(), 'aria-label': 'Indietro' }, '←'), el('b', { class: 'al-titlib' }, lib.titolo), el('button', { class: 'al-tondo', onclick: elimina, 'aria-label': 'Elimina' }, '🗑️')),
      el('div', { class: 'al-player' }, num, parte, sez,
        el('div', { class: 'al-tempo' }, cur, el('div', { class: 'al-tt' }, tA, tB)),
        el('div', { class: 'al-com' },
          el('button', { class: 'al-b', onclick: () => precedente(), 'aria-label': 'Capitolo precedente' }, '⏮'),
          el('button', { class: 'al-b', onclick: () => salta(-15), 'aria-label': 'Indietro 15 secondi' }, el('span', {}, '↺'), el('small', {}, '15')),
          bPlay,
          el('button', { class: 'al-b', onclick: () => salta(30), 'aria-label': 'Avanti 30 secondi' }, el('span', {}, '↻'), el('small', {}, '30')),
          el('button', { class: 'al-b', onclick: () => vaiCap(capDi(a.currentTime) + 1, !a.paused), 'aria-label': 'Capitolo successivo' }, '⏭')),
        el('div', { class: 'al-chips' }, bVel, bTimer, bTesto)),
      lista, el('div', { class: 'al-firma' }, 'originale Chiacchiere'));
    aggiorna();
    clearInterval(P.uiIv); P.uiIv = setInterval(() => { if (!root.isConnected) return clearInterval(P.uiIv); if (P.timer?.fine) bTimer.textContent = timerInfo(); }, 1000);
  }

  // se c'è un libro in ascolto, si apre direttamente il lettore
  if (P.lib) lettore(P.lib); else elenco();
  return { chiudi };
}

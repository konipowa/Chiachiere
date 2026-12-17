// 🎧 Audiolibri (Kamy, 17 dic 2026): lettore di audiolibri SOLO LOCALE, per studiare ascoltando anche a schermo spento.
// - Si carica un .epub che dentro ha audiolibro.json + audio/*.mp3 (il pacchetto lo prepara Bottega Dream).
// - Il file NON va da nessuna parte: si legge dal telefono e si salva nell'IndexedDB del dispositivo, una traccia alla volta.
// - Un solo elemento <audio> riutilizzato per tutto il libro (su iOS è il modo sicuro per passare da solo alla sezione dopo).
// DA FARE: provare a lungo su iPhone (web app dalla Home) a schermo spento; su iOS il volume non si può abbassare via codice,
// quindi lì il timer si ferma senza sfumare.
import { inflateSync } from '../lib/fflate-inflate.min.mjs';

const DBN = 'chiacchiere-audiolibri';
const el = (t, a = {}, ...c) => { const e = document.createElement(t); for (const [k, v] of Object.entries(a)) { if (k.startsWith('on')) e[k] = v; else if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v; else if (v != null && v !== false) e.setAttribute(k, v); } e.append(...c.flat().filter((x) => x != null && x !== false)); return e; };
const mb = (n) => (n / 1048576 >= 100 ? Math.round(n / 1048576) : (n / 1048576).toFixed(1)).toString().replace('.', ',') + ' MB';
const ora = (s) => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
const durataTot = (lib) => lib.tracce.reduce((a, t) => a + (+t.durata || 0), 0);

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
const prendiAudio = (id, f) => tx('audio', 'readonly', (s) => s.get(id + '/' + f));
const prendiTesto = (id, f) => tx('testi', 'readonly', (s) => s.get(id + '/' + f));
async function eliminaLibro(lib) {
  await tx('audio', 'readwrite', (s) => { for (const t of lib.tracce) s.delete(lib.id + '/' + t.file); });
  await tx('testi', 'readwrite', (s) => { for (const t of lib.tracce) s.delete(lib.id + '/' + t.file); });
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
  if (!jv || ![...voci.keys()].some((k) => k.startsWith('audio/'))) throw new Error('Questo EPUB non ha l\'audio: serve la versione «audiolibro» con le tracce MP3.');
  let info; try { info = JSON.parse(await testoVoce(file, jv)); } catch { throw new Error('Il file audiolibro.json dentro l\'EPUB è rovinato'); }
  const tracce = (info.tracce || []).filter((t) => t && t.file);
  if (!tracce.length) throw new Error('L\'audiolibro non ha tracce');
  const nomeAudio = (f) => [`audio/${f}.mp3`, `audio/${f}`, `audio/${f}.m4a`].find((n) => voci.has(n));
  const mancanti = tracce.filter((t) => !nomeAudio(t.file)); if (mancanti.length) throw new Error(`Mancano ${mancanti.length} tracce audio (es. ${mancanti[0].file})`);
  const titolo = (info.titolo || file.name.replace(/(\.audiolibro)?\.epub$/i, '')).trim();
  const id = titolo.toLowerCase().normalize('NFD').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 60) || 'libro';
  // spazio: chiedo che il telefono non cancelli i dati e controllo che ci stia
  try { await navigator.storage?.persist?.(); } catch {}
  const audioTot = tracce.reduce((a, t) => a + voci.get(nomeAudio(t.file)).size, 0);
  try { const e = await navigator.storage?.estimate?.(); if (e?.quota && e.quota - e.usage < audioTot * 1.05) throw new Error(`Non c'è abbastanza spazio: servono ${mb(audioTot)}, liberi ${mb(e.quota - e.usage)}`); } catch (e) { if (/spazio/.test(e.message)) throw e; }
  const vecchio = (await libri()).find((l) => l.id === id); if (vecchio) await eliminaLibro(vecchio);
  // il testo (facoltativo): abbino le pagine XHTML alle tracce dal numero nel nome (01-01 ↔ p01s01.xhtml)
  const pagine = [...voci.keys()].filter((k) => /\.x?html?$/i.test(k) && !/(^|\/)(nav|indice|toc|cover)[^/]*$/i.test(k)).sort();
  const cifre = (s) => (s.split('/').pop().match(/\d+/g) || []).join('');
  let byte = 0, conTesto = 0;
  for (let i = 0; i < tracce.length; i++) {
    const t = tracce[i], v = voci.get(nomeAudio(t.file));
    const blob = await datiVoce(file, v, 'audio/mpeg');
    await tx('audio', 'readwrite', (s) => s.put(blob, id + '/' + t.file));
    byte += blob.size;
    const pg = pagine.find((k) => cifre(k) === cifre(t.file)) || (pagine.length === tracce.length ? pagine[i] : null);
    if (pg) { try { const tt = soloTesto(await testoVoce(file, voci.get(pg))); if (tt.length) { await tx('testi', 'readwrite', (s) => s.put(tt, id + '/' + t.file)); conTesto++; } } catch {} }
    avanza(i + 1, tracce.length, byte);
  }
  const lib = { id, titolo, tracce: tracce.map((t) => ({ file: t.file, parte: t.parte || '', sezione: t.sezione || t.file, durata: +t.durata || 0 })), byte, testo: conTesto > 0, aggiunto: Date.now() };
  await tx('libri', 'readwrite', (s) => s.put(lib));
  return lib;
}

// ---------- il lettore (uno solo per tutta l'app: la musica continua anche se chiudi la schermata) ----------
const P = { audio: null, lib: null, i: 0, url: null, prossimo: null, st: null, timer: null, ultimoSalva: 0, seekDopo: null, ui: null, puoVolume: null };
function audio() {
  if (P.audio) return P.audio;
  const a = P.audio = new Audio(); a.preload = 'auto'; a.setAttribute('playsinline', ''); a.setAttribute('webkit-playsinline', '');
  a.addEventListener('loadedmetadata', () => { P.caricando = false; if (P.seekDopo != null) { try { a.currentTime = P.seekDopo; } catch {} P.seekDopo = null; } a.playbackRate = P.st?.velocita || 1; aggiorna(); });
  a.addEventListener('timeupdate', () => { controllaTimer(); if (Date.now() - P.ultimoSalva > 4000) salvaPos(); posizioneMS(); aggiorna(true); });
  a.addEventListener('play', () => { aggiorna(); if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing'; });
  a.addEventListener('pause', () => { salvaPos(); aggiorna(); if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused'; });
  a.addEventListener('ended', finita);
  a.addEventListener('error', () => { aggiorna(); });
  addEventListener('pagehide', salvaPos); document.addEventListener('visibilitychange', () => { if (document.hidden) salvaPos(); });
  // su iOS il volume è fisso (lo decide il telefono): se non cambia, il timer si ferma senza sfumare
  try { a.volume = 0.5; P.puoVolume = a.volume === 0.5; a.volume = 1; } catch { P.puoVolume = false; }
  comandiMS();
  return a;
}
function salvaPos() {
  if (!P.lib || !P.audio) return; P.ultimoSalva = Date.now();
  if (P.caricando) { P.st.i = P.i; P.st.t = P.seekDopo || 0; return salvaStato(P.lib.id, P.st); } // traccia nuova non ancora pronta: il tempo vecchio non vale
  P.st.i = P.i; P.st.t = P.audio.currentTime || 0;
  const d = P.lib.tracce[P.i].durata || P.audio.duration; if (d && P.st.t > d - 8) segnaFatta(P.i);
  salvaStato(P.lib.id, P.st);
}
function segnaFatta(i) { P.st.fatte ||= []; if (!P.st.fatte.includes(i)) P.st.fatte.push(i); }
async function urlTraccia(i) { const b = await prendiAudio(P.lib.id, P.lib.tracce[i].file); return b ? URL.createObjectURL(b) : null; }
// carica la traccia i (e prepara già la successiva, così a schermo spento il passaggio è immediato)
async function vai(i, t = 0, suona = true) {
  const a = audio(); i = Math.max(0, Math.min(P.lib.tracce.length - 1, i));
  let url = P.prossimo?.i === i ? P.prossimo.url : null; if (P.prossimo && P.prossimo.i !== i) URL.revokeObjectURL(P.prossimo.url); P.prossimo = null;
  if (!url) url = await urlTraccia(i);
  if (!url) return messaggio('Traccia mancante: ricarica il libro');
  const vecchio = P.url; P.url = url; P.i = i; P.seekDopo = t > 1 ? t : null; P.caricando = true;
  a.src = url; a.playbackRate = P.st.velocita || 1;
  if (vecchio) setTimeout(() => URL.revokeObjectURL(vecchio), 3000);
  metadatiMS(); salvaPos(); aggiorna();
  if (suona) { try { await a.play(); } catch {} }
  prepara();
}
async function prepara() { const n = P.i + 1; if (n >= P.lib.tracce.length || P.prossimo?.i === n) return; const url = await urlTraccia(n); if (url) { if (P.prossimo) URL.revokeObjectURL(P.prossimo.url); P.prossimo = { i: n, url }; } }
function finita() {
  segnaFatta(P.i); salvaStato(P.lib.id, P.st);
  if (P.timer?.fineSezione) { fermaTimer(); messaggio('🌙 Buonanotte: sezione finita'); if (P.i + 1 < P.lib.tracce.length) vai(P.i + 1, 0, false); return aggiorna(); } // pronta la sezione dopo, ferma
  if (P.i + 1 >= P.lib.tracce.length) { messaggio('📚 Libro finito! Bravo'); return aggiorna(); }
  // passaggio SINCRONO: stesso <audio>, URL già pronto → iOS continua anche a schermo spento
  const a = P.audio, n = P.i + 1;
  if (P.prossimo?.i === n) { const vecchio = P.url; P.url = P.prossimo.url; P.prossimo = null; P.i = n; P.seekDopo = null; P.caricando = true; a.src = P.url; a.playbackRate = P.st.velocita || 1; a.play().catch(() => {}); metadatiMS(); salvaPos(); aggiorna(); setTimeout(() => URL.revokeObjectURL(vecchio), 3000); prepara(); }
  else vai(n, 0, true);
}
// ---------- timer di spegnimento ----------
function avviaTimer(min) { fermaTimer(); P.timer = min === 'fine' ? { fineSezione: true } : { fine: Date.now() + min * 60000 }; if (P.timer.fine) P.timer.iv = setInterval(controllaTimer, 1000); aggiorna(); }
function fermaTimer() { if (P.timer?.iv) clearInterval(P.timer.iv); P.timer = null; if (P.audio) P.audio.volume = 1; aggiorna(); }
function controllaTimer() {
  if (!P.timer?.fine || !P.audio) return; const resta = (P.timer.fine - Date.now()) / 1000;
  if (resta <= 0) { P.audio.pause(); fermaTimer(); messaggio('🌙 Buonanotte: timer finito'); return; }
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
  if (!('mediaSession' in navigator) || !P.lib) return; const t = P.lib.tracce[P.i];
  try { navigator.mediaSession.metadata = new MediaMetadata({ title: t.sezione, artist: t.parte || P.lib.titolo, album: P.lib.titolo, artwork: copertina ? [{ src: copertina, sizes: '512x512', type: 'image/png' }] : [] }); } catch {}
}
function posizioneMS() { const a = P.audio; if (!('mediaSession' in navigator) || !a?.duration || !isFinite(a.duration)) return; try { navigator.mediaSession.setPositionState({ duration: a.duration, playbackRate: a.playbackRate, position: Math.min(a.currentTime, a.duration) }); } catch {} }
function comandiMS() {
  if (!('mediaSession' in navigator)) return; const ms = navigator.mediaSession, set = (k, f) => { try { ms.setActionHandler(k, f); } catch {} };
  set('play', () => P.audio.play()); set('pause', () => P.audio.pause());
  set('seekbackward', (d) => salta(-(d?.seekOffset || 15))); set('seekforward', (d) => salta(d?.seekOffset || 30));
  set('previoustrack', () => precedente()); set('nexttrack', () => vai(P.i + 1, 0, !P.audio.paused));
  set('seekto', (d) => { if (d.seekTime != null) P.audio.currentTime = d.seekTime; posizioneMS(); });
}
function salta(s) { const a = P.audio; if (!a) return; a.currentTime = Math.max(0, Math.min((a.duration || 1e9) - 0.5, a.currentTime + s)); salvaPos(); posizioneMS(); aggiorna(); }
function precedente() { if (P.audio.currentTime > 5) { P.audio.currentTime = 0; aggiorna(); } else vai(P.i - 1, 0, !P.audio.paused); }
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
      el('small', { class: 'al-nota' }, 'Solo file .epub con l\'audio dentro. Da WhatsApp: salva il file in «File», poi sceglilo qui.'),
      el('div', { class: 'al-lista' }, L.length ? L.map((lib) => {
        const st = stato(lib.id), fatte = (st.fatte || []).length, pct = Math.round((fatte / lib.tracce.length) * 100), attivo = P.lib?.id === lib.id;
        return el('button', { class: 'al-libro' + (attivo ? ' attivo' : ''), onclick: () => lettore(lib) },
          el('div', { class: 'al-cop' }, '🎧'),
          el('div', { class: 'al-info' }, el('b', {}, lib.titolo), el('small', {}, `${lib.tracce.length} sezioni · ${ora(durataTot(lib))} · ${mb(lib.byte)}`),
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
      const lib = await importa(file, (n, tot, byte) => { barra.style.width = Math.round((n / tot) * 100) + '%'; testo.textContent = `Traccia ${n} di ${tot} · ${mb(byte)}`; });
      if (P.lib?.id === lib.id) { P.audio?.pause(); P.lib = null; } // stesso libro ricaricato: si riparte pulito
      toast(`📚 «${lib.titolo}» è pronto!`); lettore(lib);
    } catch (e) { toast(e.message || 'Non riesco a leggere il file'); root.replaceChildren(); await elenco(); root.querySelector('.al-sub')?.after(el('div', { class: 'al-errore' }, '⚠️ ' + (e.message || 'Non riesco a leggere il file'))); }
  }

  async function lettore(lib) {
    if (P.lib?.id !== lib.id) { // libro nuovo: riparto dal punto salvato
      if (P.audio) { P.caricando = true; P.audio.pause(); } if (P.prossimo) { URL.revokeObjectURL(P.prossimo.url); P.prossimo = null; }
      P.lib = lib; P.st = { velocita: 1, fatte: [], i: 0, t: 0, ...stato(lib.id) }; disegnaCopertina(lib.titolo); fermaTimer();
      await vai(P.st.i || 0, P.st.t || 0, false);
    }
    const a = audio();
    const parte = el('div', { class: 'al-parte' }), sez = el('div', { class: 'al-sez' }), num = el('div', { class: 'al-num' });
    const cur = el('input', { type: 'range', class: 'al-cursore', min: 0, max: 1000, value: 0 }), tA = el('span'), tB = el('span');
    let trascina = false; cur.oninput = () => { trascina = true; tA.textContent = ora((cur.value / 1000) * (a.duration || 0)); }; cur.onchange = () => { trascina = false; if (a.duration) a.currentTime = (cur.value / 1000) * a.duration; salvaPos(); };
    const bPlay = el('button', { class: 'al-play', onclick: () => (a.paused ? a.play().catch(() => messaggio('Tocca di nuovo ▶')) : a.pause()) });
    const bVel = el('button', { class: 'al-chip', onclick: () => { const V = [0.8, 1, 1.1, 1.25, 1.5, 1.75, 2], v = V[(V.indexOf(P.st.velocita || 1) + 1) % V.length]; P.st.velocita = v; a.playbackRate = v; salvaStato(lib.id, P.st); aggiorna(); posizioneMS(); } });
    const bTimer = el('button', { class: 'al-chip', onclick: () => sceltaTimer() });
    const bTesto = lib.testo ? el('button', { class: 'al-chip', onclick: () => testo() }, '📖 Testo') : null;
    const lista = el('div', { class: 'al-indice' });
    function disegnaIndice() {
      let ultima = null; const out = [];
      lib.tracce.forEach((t, i) => {
        if (t.parte !== ultima) { ultima = t.parte; out.push(el('div', { class: 'al-titparte' }, t.parte || 'Sezioni')); }
        const fatta = (P.st.fatte || []).includes(i), qui = i === P.i;
        out.push(el('button', { class: 'al-voce' + (qui ? ' qui' : '') + (fatta ? ' fatta' : ''), onclick: () => vai(i, 0, true) },
          el('span', { class: 'al-segno' }, qui ? (a.paused ? '⏸' : '🔊') : fatta ? '✓' : String(i + 1)), el('span', { class: 'al-vtit' }, t.sezione), el('small', {}, t.durata ? ora(t.durata) : '')));
      });
      lista.replaceChildren(...out);
      lista.querySelector('.qui')?.scrollIntoView({ block: 'center' });
    }
    const timerInfo = () => !P.timer ? '🌙 Timer' : P.timer.fineSezione ? '🌙 fine sezione' : `🌙 ${ora((P.timer.fine - Date.now()) / 1000)}`;
    let ultimaI = -1;
    P.ui = (leggero) => {
      const t = lib.tracce[P.i]; if (!t) return;
      if (!leggero || ultimaI !== P.i) { parte.textContent = t.parte; sez.textContent = t.sezione; num.textContent = `Sezione ${P.i + 1} di ${lib.tracce.length}`; if (ultimaI !== P.i || !leggero) disegnaIndice(); ultimaI = P.i; }
      const d = a.duration || t.durata || 0; if (!trascina) { cur.value = d ? Math.round((a.currentTime / d) * 1000) : 0; tA.textContent = ora(a.currentTime); } tB.textContent = '-' + ora(d - a.currentTime);
      bPlay.textContent = a.paused ? '▶' : '⏸'; bPlay.classList.toggle('pausa', !a.paused);
      bVel.textContent = `⚡ ${String(P.st.velocita || 1).replace('.', ',')}x`; bTimer.textContent = timerInfo(); bTimer.classList.toggle('on', !!P.timer);
    };
    function sceltaTimer() {
      const m = el('div', { class: 'al-foglio', onclick: (e) => { if (e.target === m) m.remove(); } }, el('div', { class: 'al-box' },
        el('b', {}, '🌙 Timer di spegnimento'), el('small', {}, P.puoVolume ? 'Negli ultimi 10 secondi il volume si abbassa piano piano.' : 'Allo scadere l\'audio si ferma.'),
        ...[15, 30, 45, 60].map((n) => el('button', { class: 'al-opz', onclick: () => { avviaTimer(n); m.remove(); } }, `${n} minuti`)),
        el('button', { class: 'al-opz', onclick: () => { avviaTimer('fine'); m.remove(); } }, 'A fine sezione'),
        P.timer ? el('button', { class: 'al-opz spegni', onclick: () => { fermaTimer(); m.remove(); } }, 'Spegni il timer') : null));
      root.append(m);
    }
    async function testo() {
      const pezzi = await prendiTesto(lib.id, lib.tracce[P.i].file);
      const m = el('div', { class: 'al-foglio', onclick: (e) => { if (e.target === m) m.remove(); } }, el('div', { class: 'al-box al-testo' },
        el('button', { class: 'al-tondo chiudi', onclick: () => m.remove() }, '✕'),
        ...(pezzi || [{ t: 'p', s: 'Testo non disponibile per questa sezione.' }]).map((p) => el(p.t === 'p' || p.t === 'li' ? 'p' : 'h3', {}, p.s))));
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
          el('button', { class: 'al-b', onclick: () => precedente(), 'aria-label': 'Sezione precedente' }, '⏮'),
          el('button', { class: 'al-b', onclick: () => salta(-15), 'aria-label': 'Indietro 15 secondi' }, el('span', {}, '↺'), el('small', {}, '15')),
          bPlay,
          el('button', { class: 'al-b', onclick: () => salta(30), 'aria-label': 'Avanti 30 secondi' }, el('span', {}, '↻'), el('small', {}, '30')),
          el('button', { class: 'al-b', onclick: () => vai(P.i + 1, 0, !a.paused), 'aria-label': 'Sezione successiva' }, '⏭')),
        el('div', { class: 'al-chips' }, bVel, bTimer, bTesto)),
      lista, el('div', { class: 'al-firma' }, 'originale Chiacchiere'));
    aggiorna();
    clearInterval(P.uiIv); P.uiIv = setInterval(() => { if (!root.isConnected) return clearInterval(P.uiIv); if (P.timer?.fine) bTimer.textContent = timerInfo(); }, 1000);
  }

  // se c'è un libro in ascolto, si apre direttamente il lettore
  if (P.lib) lettore(P.lib); else elenco();
  return { chiudi };
}

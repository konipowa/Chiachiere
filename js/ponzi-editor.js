// 🛠️ Ponzi Custom (Kamy, 17 dic 2026): DLC per costruire le proprie case di Ponzi da Sauro.
// - fino a 100 stanze collegate su una mappa 10×10 (esci a destra → entri nella stanza a destra)
// - le case private restano sul telefono (più un file di backup); per pubblicarne una bisogna prima finirla
// - le case pubbliche passano da noi: le controlliamo e le mettiamo su GitHub (giochi/ponzi-case/), il server tiene solo la lista d'attesa
import { startPonzi, disegnaStanza, COLORI, TIPI_GUARDIANI, GUARD, SAURO, COLORE_GUARDIANO } from './ponzi.js?v=220';

const MAX = 100, LATO = 10, W = 256, H = 128;
const VUOTA = () => [...Array(15)].map(() => ' '.repeat(32)).concat(['#'.repeat(32)]);
const ATTREZZI = [['#', '🧱', 'Muro'], ['-', '▬', 'Piattaforma'], ['>', '⏩', 'Nastro →'], ['<', '⏪', 'Nastro ←'], ['/', '◢', 'Scala ↗'], ['\\', '◣', 'Scala ↘'],
  ['X', '🔥', 'Pericolo'], ['*', '⭐', 'Oggetto'], ['B', '🛏️', 'Letto (arrivo)'], ['S', '🦖', 'Partenza'], ['G', '👾', 'Guardiano'], [' ', '🧽', 'Gomma']];
const el = (t, a = {}, ...c) => { const e = document.createElement(t); for (const [k, v] of Object.entries(a)) { if (k.startsWith('on')) e[k] = v; else if (k === 'class') e.className = v; else if (v != null && v !== false) e.setAttribute(k, v); } e.append(...c.flat().filter((x) => x != null && x !== false)); return e; };
// impronta del contenuto: se cambi qualcosa dopo averla finita, bisogna riprovarla
export function impronta(casa) { const s = JSON.stringify([casa.stanze, casa.start]); let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); }
const conta = (casa, ch) => Object.values(casa.stanze).reduce((n, s) => n + (s.rows.join('').split(ch).length - 1), 0);
export function controlla(casa) {
  const n = Object.keys(casa.stanze).length;
  if (!n) return 'Non c\'è nessuna stanza';
  if (!casa.start || !casa.stanze[casa.start.k]) return 'Metti la partenza 🦖 in una stanza';
  if (!conta(casa, 'B')) return 'Metti almeno un letto 🛏️: è l\'arrivo';
  if (!conta(casa, '*')) return 'Metti almeno un oggetto ⭐ da raccogliere';
  return null;
}
// miniatura di una stanza (per la mappa e le liste)
export function miniatura(st, scala = 0.25) {
  const big = el('canvas', { width: W, height: H }); const c = big.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); disegnaStanza(c, st, 8);
  const sm = el('canvas', { width: Math.round(W * scala), height: Math.round(H * scala) }); const s = sm.getContext('2d'); s.imageSmoothingEnabled = true; s.drawImage(big, 0, 0, sm.width, sm.height); return sm;
}

export function apriCostruttore({ chiaveUtente, autore, sb, toast, errMsg, onClose }) {
  const KEY = 'pz-case-' + chiaveUtente;
  let case_ = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } })();
  const salva = () => { try { localStorage.setItem(KEY, JSON.stringify(case_)); } catch { toast('Spazio pieno sul telefono: salva la casa su file 💾'); } };
  const root = el('div', { class: 'pze-root' }); document.body.append(root);
  const chiudi = () => { root.remove(); onClose?.(); };

  // ---------- le mie case ----------
  function elenco() {
    const nuova = () => {
      const c = { id: 'c' + Date.now().toString(36), nome: 'La mia casa', stanze: { s1: { n: 'Prima stanza', pos: [0, 0], rows: VUOTA(), pal: COLORI[0], g: [] } }, start: null };
      case_.unshift(c); salva(); mappa(c);
    };
    const importa = el('input', { type: 'file', accept: '.json,application/json', style: 'display:none', onchange: async (e) => {
      try { const c = JSON.parse(await e.target.files[0].text()); if (!c.stanze || !Object.keys(c.stanze).length) throw 0; if (Object.keys(c.stanze).length > MAX) throw 0;
        c.id = 'c' + Date.now().toString(36); delete c.pubblicata; case_.unshift(c); salva(); elenco(); toast('Casa caricata 📥'); } catch { toast('Questo file non è una casa di Ponzi'); } } });
    root.replaceChildren(
      el('header', { class: 'pze-top' }, el('button', { class: 'pze-x', onclick: chiudi }, '✕'), el('b', {}, '🛠️ Ponzi Custom'), el('span')),
      el('p', { class: 'pze-sub' }, 'Costruisci la tua casa per Sauro: fino a 100 stanze. Resta sul tuo telefono; se la finisci puoi pubblicarla col tuo nome.'),
      el('div', { class: 'pze-bott' }, el('button', { class: 'btn', onclick: nuova }, '➕ Nuova casa'), el('button', { class: 'btn plain', onclick: () => importa.click() }, '📥 Carica da file'), importa),
      el('div', { class: 'pze-lista' }, case_.length ? case_.map((c) => {
        const n = Object.keys(c.stanze).length, prima = c.stanze[c.start?.k] || Object.values(c.stanze)[0];
        const stato = c.pubblicata ? '🌍 inviata' : c.provata === impronta(c) ? '✅ finita' : '✏️ da finire';
        return el('button', { class: 'pze-casa', onclick: () => mappa(c) }, miniatura(prima, 0.3), el('div', {}, el('b', {}, c.nome), el('small', {}, `${n} ${n === 1 ? 'stanza' : 'stanze'} · ${conta(c, '*')} oggetti · ${stato}`)));
      }) : el('p', { class: 'pze-vuoto' }, 'Ancora nessuna casa. Toccando «Nuova casa» parti da una stanza vuota.')));
  }

  // ---------- la mappa delle stanze ----------
  function mappa(casa) {
    const occ = {}; for (const [k, s] of Object.entries(casa.stanze)) occ[s.pos.join(',')] = k;
    const n = Object.keys(casa.stanze).length;
    const griglia = el('div', { class: 'pze-mappa' });
    for (let y = 0; y < LATO; y++) for (let x = 0; x < LATO; x++) {
      const k = occ[`${x},${y}`];
      if (k) { const st = casa.stanze[k], b = el('button', { class: 'pze-cella piena' + (casa.start?.k === k ? ' start' : ''), title: st.n, onclick: () => stanza(casa, k) }, miniatura(st, 0.14)); griglia.append(b); continue; }
      const vicino = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => occ[`${x + dx},${y + dy}`]);
      griglia.append(vicino && n < MAX ? el('button', { class: 'pze-cella piu', onclick: () => {
        const id = 's' + Date.now().toString(36); casa.stanze[id] = { n: 'Stanza ' + (n + 1), pos: [x, y], rows: VUOTA(), pal: COLORI[(n) % COLORI.length], g: [] }; salva(); stanza(casa, id);
      } }, '+') : el('div', { class: 'pze-cella' }));
    }
    const err = controlla(casa), finita = casa.provata === impronta(casa);
    const nome = el('input', { class: 'pze-nome', value: casa.nome, maxlength: 40, onchange: (e) => { casa.nome = e.target.value.trim().slice(0, 40) || 'La mia casa'; salva(); } });
    root.replaceChildren(
      el('header', { class: 'pze-top' }, el('button', { class: 'pze-x', onclick: () => elenco() }, '←'), nome, el('span', { class: 'pze-cont' }, `${n}/${MAX}`)),
      el('p', { class: 'pze-sub' }, 'Tocca una stanza per modificarla, tocca + per aggiungerne una accanto. Le stanze vicine sono collegate: esci da un lato ed entri in quella dopo.'),
      griglia,
      el('p', { class: 'pze-stato ' + (err ? 'no' : finita ? 'ok' : '') }, err ? '⚠️ ' + err : finita ? '✅ Casa finita: puoi pubblicarla' : '▶ Provala e finiscila: serve per pubblicarla'),
      el('div', { class: 'pze-bott' },
        el('button', { class: 'btn', disabled: !!err, onclick: () => prova(casa) }, '▶ Prova la casa'),
        el('button', { class: 'btn plain', onclick: () => esporta(casa) }, '💾 Salva su file'),
        el('button', { class: 'btn plain', disabled: !finita || !!casa.pubblicata, onclick: () => pubblica(casa) }, casa.pubblicata ? '🌍 Già inviata' : '🌍 Pubblica'),
        el('button', { class: 'btn plain pze-rosso', onclick: () => { if (!confirm(`Elimini «${casa.nome}» dal telefono?`)) return; case_ = case_.filter((c) => c !== casa); salva(); elenco(); } }, '🗑️ Elimina')));
  }
  function esporta(casa) {
    const { id, provata, pubblicata, ...dati } = casa;
    const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify(dati)], { type: 'application/json' })), download: `ponzi-${casa.nome.replace(/[^\p{L}\p{N} _-]/gu, '').trim().replace(/\s+/g, '-') || 'casa'}.json` });
    document.body.append(a); a.click(); a.remove(); toast('💾 File salvato: tienilo per non perdere la casa');
  }
  function prova(casa) {
    root.style.display = 'none';
    startPonzi({ casa: { nome: casa.nome, autore, stanze: casa.stanze, start: casa.start }, prova: true,
      onEnd: (p, info) => { if (info.vinto) { casa.provata = impronta(casa); salva(); toast('✅ Casa finita! Adesso puoi pubblicarla'); } },
      onClose: () => { root.style.display = ''; mappa(casa); } });
  }
  async function pubblica(casa) {
    if (casa.provata !== impronta(casa)) return toast('Prima finiscila con «Prova la casa»');
    if (!confirm(`Pubblichi «${casa.nome}» con il nome ${autore}?\nLa controlliamo noi e poi la trovano tutti nelle Case della comunità.`)) return;
    const { error } = await sb.rpc('ponzi_proponi', { p_nome: casa.nome, p_casa: { stanze: casa.stanze, start: casa.start } });
    if (error) return toast(errMsg(error));
    casa.pubblicata = Date.now(); salva(); mappa(casa); toast('🌍 Inviata! Quando l\'abbiamo controllata la trovi nelle Case della comunità');
  }

  // ---------- una stanza ----------
  function stanza(casa, k) {
    const st = casa.stanze[k]; let att = '#', sel = null, giu = false, frame = 0, raf = 0;
    const cv = el('canvas', { width: W, height: H, class: 'pze-cv' }), c = cv.getContext('2d');
    const cella = (e) => { const r = cv.getBoundingClientRect(); return [Math.floor(((e.clientX - r.left) / r.width) * 32), Math.floor(((e.clientY - r.top) / r.height) * 16)]; };
    const metti = (col, row, ch) => { if (col < 0 || row < 0 || col > 31 || row > 15) return; const r = st.rows[row]; if (r[col] === ch) return; st.rows[row] = r.slice(0, col) + ch + r.slice(col + 1); salva(); };
    const guardianoIn = (col, row) => st.g.findIndex(([, , x, y]) => col * 8 >= x - 4 && col * 8 <= x + 8 && row * 8 >= y - 4 && row * 8 <= y + 14);
    function tocca(e, primo) {
      const [col, row] = cella(e);
      if (att === 'S') { if (primo) { casa.start = { k, x: col * 8, y: Math.max(0, row * 8 - 8) }; salva(); } return; }
      if (att === 'G') {
        if (!primo) return; const i = guardianoIn(col, row);
        if (i >= 0) sel = i; else { st.g.push(['gabbiano', 'h', col * 8, Math.max(0, row * 8 - 8), Math.max(0, col * 8 - 32), Math.min(W - 8, col * 8 + 32), 0.6]); sel = st.g.length - 1; salva(); }
        pannelloG(); return;
      }
      metti(col, row, att);
    }
    cv.onpointerdown = (e) => { e.preventDefault(); cv.setPointerCapture(e.pointerId); giu = true; tocca(e, true); };
    cv.onpointermove = (e) => { if (giu) tocca(e, false); };
    cv.onpointerup = cv.onpointercancel = () => { giu = false; };
    const sprite = (m, x, y, col, flip) => { c.fillStyle = col; m.forEach((row, r) => row.forEach((on, i) => { if (on) c.fillRect(x + (flip ? 7 - i : i), y + r, 1, 1); })); };
    function disegna() {
      if (!cv.isConnected) return cancelAnimationFrame(raf);
      frame++; c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(255,255,255,.06)'; for (let x = 0; x < 32; x++) c.fillRect(x * 8, 0, 1, H); for (let y = 0; y < 16; y++) c.fillRect(0, y * 8, W, 1);
      disegnaStanza(c, st, frame);
      st.g.forEach(([tipo, dir, x, y, a, b], i) => {
        c.strokeStyle = i === sel ? '#ffd23f' : 'rgba(255,255,255,.35)'; c.setLineDash([2, 2]); c.beginPath();
        if (dir === 'h') { c.moveTo(a + 4, y + 8); c.lineTo(b + 4, y + 8); } else { c.moveTo(x + 4, a + 8); c.lineTo(x + 4, b + 8); } c.stroke(); c.setLineDash([]);
        sprite(GUARD[tipo][(frame >> 3) % 2], x, y, COLORE_GUARDIANO(tipo));
        if (i === sel) { c.strokeStyle = '#ffd23f'; c.strokeRect(x - 1.5, y - 0.5, 11, 17); }
      });
      if (casa.start?.k === k) sprite(SAURO[(frame >> 4) % 2], casa.start.x, casa.start.y, '#7dff8a');
      // frecce dove la stanza è collegata
      c.fillStyle = 'rgba(255,210,63,.8)'; c.font = 'bold 8px monospace'; c.textAlign = 'center';
      const occ = new Set(Object.values(casa.stanze).map((s) => s.pos.join(','))), [px, py] = st.pos;
      if (occ.has(`${px - 1},${py}`)) c.fillText('◀', 4, H / 2); if (occ.has(`${px + 1},${py}`)) c.fillText('▶', W - 4, H / 2);
      if (occ.has(`${px},${py - 1}`)) c.fillText('▲', W / 2, 8); if (occ.has(`${px},${py + 1}`)) c.fillText('▼', W / 2, H - 1);
      raf = requestAnimationFrame(disegna);
    }
    const pal = el('div', { class: 'pze-attr' }, ATTREZZI.map(([ch, ico, nome]) => el('button', { class: 'pze-a' + (ch === att ? ' on' : ''), title: nome, onclick: (e) => { att = ch; sel = null; pal.querySelectorAll('.on').forEach((b) => b.classList.remove('on')); e.currentTarget.classList.add('on'); nomeAtt.textContent = nome; pannelloG(); } }, el('span', {}, ico), el('small', {}, nome.replace(' (arrivo)', '').replace('Nastro ', 'Nastro').replace('Scala ', 'Scala')))));
    const nomeAtt = el('div', { class: 'pze-nomeatt' }, 'Muro');
    const pg = el('div', { class: 'pze-g' });
    function pannelloG() {
      const g = st.g[sel]; if (sel == null || !g || att !== 'G') { pg.replaceChildren(att === 'G' ? el('small', {}, 'Tocca la stanza per mettere un guardiano, tocca un guardiano per cambiarlo') : ''); return; }
      const cambia = (f) => () => { f(g); if (g[1] === 'h') { g[4] = Math.max(0, Math.min(g[4], g[2])); g[5] = Math.min(W - 8, Math.max(g[5], g[2])); } else { g[4] = Math.max(0, Math.min(g[4], g[3])); g[5] = Math.min(H - 16, Math.max(g[5], g[3])); } salva(); pannelloG(); };
      pg.replaceChildren(
        el('button', { class: 'btn plain', onclick: cambia((g) => { g[0] = TIPI_GUARDIANI[(TIPI_GUARDIANI.indexOf(g[0]) + 1) % TIPI_GUARDIANI.length]; }) }, '🔁 ' + g[0]),
        el('button', { class: 'btn plain', onclick: cambia((g) => { g[1] = g[1] === 'h' ? 'v' : 'h'; const c0 = g[1] === 'h' ? g[2] : g[3]; g[4] = c0 - 24; g[5] = c0 + 24; }) }, g[1] === 'h' ? '↔' : '↕'),
        el('button', { class: 'btn plain', onclick: cambia((g) => { const c0 = g[1] === 'h' ? g[2] : g[3]; g[4] = Math.min(c0, g[4] + 8); g[5] = Math.max(c0, g[5] - 8); }) }, '➖ strada'),
        el('button', { class: 'btn plain', onclick: cambia((g) => { g[4] -= 8; g[5] += 8; }) }, '➕ strada'),
        el('button', { class: 'btn plain', onclick: cambia((g) => { g[6] = g[6] >= 1.2 ? 0.3 : +(g[6] + 0.3).toFixed(1); }) }, '⚡ ' + g[6]),
        el('button', { class: 'btn plain pze-rosso', onclick: () => { st.g.splice(sel, 1); sel = null; salva(); pannelloG(); } }, '🗑️'));
    }
    const colori = el('div', { class: 'pze-colori' }, COLORI.map((p) => el('button', { class: 'pze-col' + (st.pal?.[0] === p[0] ? ' on' : ''), style: `background:linear-gradient(135deg,${p[0]} 50%,${p[1]} 50%)`, onclick: (e) => { st.pal = p; salva(); colori.querySelectorAll('.on').forEach((b) => b.classList.remove('on')); e.currentTarget.classList.add('on'); } })));
    const occN = Object.keys(casa.stanze).length;
    root.replaceChildren(
      el('header', { class: 'pze-top' }, el('button', { class: 'pze-x', onclick: () => { cancelAnimationFrame(raf); mappa(casa); } }, '←'),
        el('input', { class: 'pze-nome', value: st.n, maxlength: 24, onchange: (e) => { st.n = e.target.value.trim().slice(0, 24) || 'Stanza'; salva(); } }), el('span')),
      cv, nomeAtt, pal, pg,
      el('div', { class: 'pze-riga' }, el('small', {}, 'Colori'), colori),
      el('div', { class: 'pze-bott' },
        el('button', { class: 'btn plain', onclick: () => { if (!confirm('Svuoto la stanza?')) return; st.rows = VUOTA(); st.g = []; sel = null; salva(); pannelloG(); } }, '🧹 Svuota'),
        occN > 1 ? el('button', { class: 'btn plain pze-rosso', onclick: () => { if (!confirm(`Elimini «${st.n}»?`)) return; delete casa.stanze[k]; if (casa.start?.k === k) casa.start = null; salva(); cancelAnimationFrame(raf); mappa(casa); } }, '🗑️ Elimina stanza') : null));
    pannelloG(); raf = requestAnimationFrame(disegna);
  }

  elenco();
  return { chiudi };
}

// 🏠 Case della comunità: la lista sta su GitHub (giochi/ponzi-case/indice.json), qui solo il conteggio delle partite
export async function apriComunita({ sb, toast, onGioca, onCostruisci, haDlc, onClose }) {
  const root = el('div', { class: 'pze-root' }); document.body.append(root);
  const chiudi = () => { root.remove(); onClose?.(); };
  root.append(el('header', { class: 'pze-top' }, el('button', { class: 'pze-x', onclick: chiudi }, '✕'), el('b', {}, '🏠 Case della comunità'), el('span')), el('p', { class: 'pze-sub' }, 'Carico le case…'));
  let lista = [], conti = {};
  try { lista = await (await fetch('giochi/ponzi-case/indice.json?t=' + Math.floor(Date.now() / 3e5))).json(); } catch { lista = []; }
  try { const { data } = await sb.rpc('ponzi_conteggi'); conti = data || {}; } catch {}
  lista.sort((a, b) => (conti[b.id] || 0) - (conti[a.id] || 0) || (b.data || '').localeCompare(a.data || ''));
  root.replaceChildren(
    el('header', { class: 'pze-top' }, el('button', { class: 'pze-x', onclick: chiudi }, '✕'), el('b', {}, '🏠 Case della comunità'), el('span')),
    el('p', { class: 'pze-sub' }, 'Case costruite dai giocatori: giocarle è gratis per tutti.'),
    el('button', { class: 'btn pze-costr', onclick: () => { chiudi(); onCostruisci(); } }, haDlc ? '🛠️ Costruisci la tua casa' : '🛠️ Costruisci la tua casa · Ponzi Custom'),
    el('div', { class: 'pze-lista' }, lista.length ? lista.map((c) => el('button', { class: 'pze-casa', onclick: async () => {
      try { const casa = await (await fetch(`giochi/ponzi-case/${c.id}.json`)).json(); sb.rpc('ponzi_giocata', { p_casa: c.id }).then(() => {}); chiudi(); onGioca({ ...casa, nome: c.nome, autore: c.autore }); }
      catch { toast('Non riesco ad aprire questa casa, riprova'); } } },
      el('div', { class: 'pze-ico' }, '🏠'), el('div', {}, el('b', {}, c.nome), el('small', {}, `di ${c.autore} · ${c.stanze} stanze · ${c.oggetti} oggetti`), el('small', {}, `▶ ${conti[c.id] || 0} ${conti[c.id] === 1 ? 'giocatore' : 'giocatori'}`))))
      : el('p', { class: 'pze-vuoto' }, 'Ancora nessuna casa pubblicata. Costruisci la prima!')));
}

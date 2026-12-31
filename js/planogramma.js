// 🗂️ Planogramma del distributore (Kamy, 30 dic 2026): il foglio A4 bianco coi ripiani e le caselle (prodotto + prezzo),
// da compilare e scaricare in PDF uguale a come si vede. IN PROVA: lo vedono solo Nico e Andrea (PLG_CHI in app.js).
// - Ogni ripiano ha al massimo 10 posti; una casella può essere larga 2, 3, 4… posti (campo `l`): «Unisci» e «Dividi».
// - Un solo disegno (`disegna`) per lo schermo (SVG) e per il PDF (jsPDF in js/vendor, caricato solo quando serve).
// - I dati restano SOLO sul telefono: localStorage `planogramma-<id utente>`. Niente server.
// DA FARE: più planogrammi (uno per macchina/cliente), salvataggio in rete, sfumatura azzurrina dello sfondo come nel modello.
import { archivio, schermataArchivio, chiediMacchina, chiediNuovo, CSS_ARCH, oggi, dataIt, pulisci } from './planogramma-archivio.js?v=269';
const G = {};
(function (G) {
  const W = 794, H = 1123, M = 34;
  const CB = ['#7a6cae', '#5a86a8', '#f0983e'];   // colori del numero
  const CP = ['#1d3b5e', '#2e8a93'];              // colori del prezzo
  const tinta = (v, L) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : L[v || 0] || L[0]); // v: indice (i primi 5 colori) oppure colore libero
  const sopra = (x) => { const n = parseInt(x.slice(1), 16); return ((n >> 16) * 299 + (n >> 8 & 255) * 587 + (n & 255) * 114) / 1000 > 180 ? NERO : '#ffffff'; }; // scritta scura sui colori chiari
  // 🔢 Numeri di selezione: k = «dal», k2 = «al» (solo caselle unite). Vuoti = automatici: contano i POSTI, quindi dopo una casella 1–2 viene 3.
  // Il secondo automatico non si mostra se il numero dopo lo contraddice (ripiani numerati a mano in altro modo).
  const numeri = (r) => { let pos = 0; const N = r.map((c) => { const l = c.l || 1, a = String(c.k || pos + 1); pos += l; return { a, b: '', l }; });
    N.forEach((n, j) => { if (n.l < 2) return; const auto = /^\d+$/.test(n.a) ? +n.a + n.l - 1 : null, dopo = N[j + 1]; n.b = r[j].k2 ? String(r[j].k2) : auto != null && !(dopo && /^\d+$/.test(dopo.a) && +dopo.a > +n.a && +dopo.a <= auto) ? String(auto) : ''; if (n.b === n.a) n.b = ''; });
    return N; };
  const BLU = '#1d3b5e', BORDO = '#7d8a9c', NERO = '#0d1420';

  function aCapo(B, testo, size, maxw) {
    const righe = [];
    for (const pezzo of String(testo || '').split('\n')) {
      let riga = '';
      for (const p of pezzo.split(/\s+/).filter(Boolean)) {
        const prova = riga ? riga + ' ' + p : p;
        if (riga && B.tw(prova, size, true) > maxw) { righe.push(riga); riga = p; }
        else riga = prova;
      }
      if (riga) righe.push(riga);
    }
    return righe;
  }

  function disegna(B, S, sel) {
    B.rect(0, 0, W, H, '#ffffff');

    // Intestazione
    const titolo = String(S.titolo || '').toUpperCase();
    let ts = 23; const tmax = 515;
    const tl = B.tw(titolo, ts, true); if (tl > tmax) ts = ts * tmax / tl;
    B.text(titolo, M, 72, ts, true, NERO, 'left');
    let ss = 16.5; const sl = B.tw(S.sotto || '', ss, false); if (sl > tmax) ss = ss * tmax / sl;
    B.text(S.sotto || '', M, 98, ss, false, NERO, 'left');
    B.rrect(566, 38, 194, 78, 8, null, '#c3ccd8', 1.2);
    B.rect(564, 46, 4, 62, '#ffffff');
    B.line(566, 50, 566, 104, BORDO, 1.3);
    const info = ['Macchina: ' + (S.macchina || ''), 'Data: ' + dataIt(S.data), 'Ripiani: ' + S.ripiani.length, 'Stato: ' + (S.stato || '')];
    info.forEach((t, i) => {
      let z = 13; const l = B.tw(t, z, i < 1); if (l > 170) z = z * 170 / l;
      B.text(t, 580, 57 + i * 16.5, z, i < 1, NERO, 'left');
    });
    B.hit(M, 40, W - 2 * M, 80, 'testa');
    if (sel && sel.t === 'testa') B.sel(M - 6, 36, W - 2 * M + 12, 86);

    // Ripiani
    const alto = 140, basso = H - 64, n = S.ripiani.length;
    const passo = Math.min(156, (basso - alto) / n);
    const hc = Math.max(40, passo - 52);
    S.ripiani.forEach((r, i) => {
      const y0 = alto + i * passo;
      const et = 'RIPIANO ' + (i + 1);
      B.tab(M, y0, B.tw(et, 13, true) + 36, 22, BLU);
      B.text(et, M + 10, y0 + 16, 13, true, '#ffffff', 'left');
      B.line(M, y0 + 22, W - M, y0 + 22, BLU, 1.6);
      B.hit(M, y0 - 4, W - 2 * M, 30, 'r' + i);
      if (sel && sel.t === 'r' && sel.i === i) B.sel(M - 5, y0 - 5, W - 2 * M + 10, passo - 10);

      // ogni casella occupa "l" posti: una casella unita è larga come 2, 3, 4... caselle piccole
      const U = r.reduce((q, c) => q + (c.l || 1), 0), gap = 10, uw = (W - 2 * M - gap * (U - 1)) / U, y = y0 + 34;
      let pos = 0; const N = numeri(r);
      r.forEach((c, j) => {
        const l = c.l || 1, w = l * uw + (l - 1) * gap, x = M + pos * (uw + gap), cx = x + w / 2;
        pos += l;
        B.rrect(x, y, w, hc, 8, '#ffffff', null, 0);
        const bh = 20, due = N[j].b, maxT = w * (due ? 0.42 : 0.7), ct = tinta(c.b, CB);
        const etichetta = (num, destra) => { let ns = 12, bw = Math.max(Math.min(22, w * 0.45), B.tw(num, ns, true) + 10); if (bw > maxT) { ns = ns * (maxT - 8) / (bw - 10); bw = maxT; }
          const ex = destra ? x + w - bw : x; B.rrect(ex, y, bw, bh, 7, ct, null, 0);
          B.rect(destra ? ex : ex + bw - 7, y, 7, 7, ct); B.rect(destra ? ex + bw - 7 : ex, y + bh - 7, 7, 7, ct); return () => B.text(num, ex + bw / 2, y + 14.5, ns, true, sopra(ct), 'center'); };
        const scrivi = [etichetta(N[j].a, false)]; if (due) scrivi.push(etichetta(due, true)); // casella unita: il numero finale a destra, stesso colore
        B.rrect(x, y, w, hc, 8, null, BORDO, 1.4); scrivi.forEach((f) => f());

        // prezzo
        const ph = Math.min(22, hc * 0.3), py = y + hc - ph - Math.min(12, hc * 0.12);
        const et2 = c.p ? '€ ' + c.p : '€';
        let ps = Math.min(13.5, ph * 0.62); let pw = B.tw(et2, ps, true) + 16;
        if (pw > w - 6) { ps = ps * (w - 22) / (pw - 16); pw = w - 6; }
        B.rrect(cx - pw / 2, py, pw, ph, 6, tinta(c.c, CP), null, 0);
        B.text(et2, cx, py + ph / 2 + ps * 0.36, ps, true, sopra(tinta(c.c, CP)), 'center');

        // nome
        let z = w < 84 ? 13 : 14.5, righe;
        const maxw = w - 10, spazio = py - (y + 8);
        for (;;) {
          righe = aCapo(B, c.n, z, maxw);
          const larga = righe.some(t => B.tw(t, z, true) > maxw);
          if ((!larga && righe.length * z * 1.2 <= spazio) || z <= 6) break;
          z -= 0.5;
        }
        const lh = z * 1.2, cy = (y + 8 + py) / 2;
        righe.forEach((t, q) => B.text(t, cx, cy - (righe.length - 1) * lh / 2 + q * lh + z * 0.36, z, true, NERO, 'center'));

        B.hit(x, y, w, hc, 'c' + i + '_' + j);
        if (sel && sel.t === 'c' && sel.i === i && sel.j === j) B.sel(x - 3, y - 3, w + 6, hc + 6);
      });
    });

    // Note
    const yn = alto + n * passo + 6;
    const note = aCapo(B, 'NOTE: ' + (S.nota || ''), 12.5, W - 2 * M).slice(0, 3);
    note.forEach((t, q) => B.text(t, M, yn + q * 16, 12.5, false, NERO, 'left'));
    B.hit(M, yn - 14, W - 2 * M, 16 * Math.max(1, note.length) + 6, 'testa');
  }

  // ---- Schermo: SVG ----
  function penSVG() {
    const cv = document.createElement('canvas').getContext('2d');
    const e = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    const F = 'Helvetica, Arial, "Liberation Sans", sans-serif';
    const o = [];
    return {
      o,
      tw(t, z, b) { cv.font = (b ? 'bold ' : '') + z + 'px ' + F; return cv.measureText(t).width; },
      rect(x, y, w, h, f) { o.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}"/>`); },
      rrect(x, y, w, h, r, f, s, sw) { o.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f || 'none'}"${s ? ` stroke="${s}" stroke-width="${sw}"` : ''}/>`); },
      line(a, b, c, d, s, sw) { o.push(`<line x1="${a}" y1="${b}" x2="${c}" y2="${d}" stroke="${s}" stroke-width="${sw}"/>`); },
      tab(x, y, w, h, f) { o.push(`<polygon points="${x},${y} ${x + w - 14},${y} ${x + w},${y + h} ${x},${y + h}" fill="${f}"/>`); },
      text(t, x, y, z, b, f, al) { o.push(`<text x="${x}" y="${y}" font-size="${z}" font-weight="${b ? 700 : 400}" fill="${f}" text-anchor="${al === 'center' ? 'middle' : 'start'}" font-family='${F}'>${e(t)}</text>`); },
      hit(x, y, w, h, k) { o.push(`<rect class="tocco" data-k="${k}" x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent"/>`); },
      sel(x, y, w, h) { o.push(`<rect class="scelta" x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="none" stroke="#e11d74" stroke-width="3" stroke-dasharray="8 5" pointer-events="none"/>`); }
    };
  }
  function svg(S, sel) {
    const B = penSVG(); disegna(B, S, sel);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Planogramma">${B.o.join('')}</svg>`;
  }

  // ---- PDF: jsPDF, foglio A4. Con a5 = true (Andrea, 31 dic 2026) il planogramma è grande A5, girato di lato nella metà alta dell'A4: si stampa e si taglia ----
  function pdf(jsPDF, S, a5 = false) {
    const d = new jsPDF({ unit: 'pt', format: 'a4' });
    if (a5) { const q = Math.SQRT1_2; d.internal.write(`q 0 ${(-q).toFixed(6)} ${q.toFixed(6)} 0 0 ${d.internal.pageSize.getHeight().toFixed(2)} cm`); }
    const k = d.internal.pageSize.getWidth() / W;
    const font = (z, b) => { d.setFont('helvetica', b ? 'bold' : 'normal'); d.setFontSize(z * k); };
    const B = {
      tw(t, z, b) { font(z, b); return d.getTextWidth(t) / k; },
      rect(x, y, w, h, f) { d.setFillColor(f); d.rect(x * k, y * k, w * k, h * k, 'F'); },
      rrect(x, y, w, h, r, f, s, sw) {
        if (f) d.setFillColor(f);
        if (s) { d.setDrawColor(s); d.setLineWidth(sw * k); }
        d.roundedRect(x * k, y * k, w * k, h * k, r * k, r * k, f && s ? 'FD' : f ? 'F' : 'S');
      },
      line(a, b, c, e, s, sw) { d.setDrawColor(s); d.setLineWidth(sw * k); d.line(a * k, b * k, c * k, e * k); },
      tab(x, y, w, h, f) {
        d.setFillColor(f); d.rect(x * k, y * k, (w - 14) * k, h * k, 'F');
        d.triangle((x + w - 14.2) * k, y * k, (x + w) * k, (y + h) * k, (x + w - 14.2) * k, (y + h) * k, 'F');
      },
      text(t, x, y, z, b, f, al) { font(z, b); d.setTextColor(f); d.text(String(t), x * k, y * k, { align: al }); },
      hit() { }, sel() { }
    };
    disegna(B, S, null);
    if (a5) d.internal.write('Q');
    return d;
  }

  G.Planogramma = { tinta, numeri, svg, pdf, disegna, W, H };
})(G);
const Planogramma = G.Planogramma;

// ---------- Schermata ----------
const CSS = `
.plg-root{position:fixed;inset:0;z-index:45;background:#dfe5ec;color:#0d1420;overflow-y:auto;color-scheme:light;font:16px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding-top:var(--safe-t,0px)}
.plg-root *{box-sizing:border-box}
.plg-root button{cursor:pointer;border:1.5px solid #9aa6b6;background:#fff;color:#0d1420;border-radius:9px;padding:8px 12px;font:inherit;font-weight:600}
.plg-root button.pieno{background:#1d3b5e;border-color:#1d3b5e;color:#fff}
.plg-root button.rosso{border-color:#c0392b;color:#c0392b}
.plg-barra{position:sticky;top:0;z-index:5;display:flex;flex-wrap:wrap;gap:8px;padding:10px;background:#fff;border-bottom:1.5px solid #9aa6b6;align-items:center}
.plg-barra b{flex:1 1 100%;font-size:17px;display:flex;justify-content:space-between;align-items:center}
.plg-aiuto{margin:10px 12px 0;font-size:13.5px;color:#465263;text-align:center}
.plg-avviso{margin:8px 12px 0;padding:8px 12px;border-radius:9px;background:#fff;border:1.5px solid #2e8a93;font-size:14.5px;text-align:center}
.plg-avviso:empty{display:none}
.plg-foglio{max-width:794px;margin:12px auto 24px;padding:0 10px}
.plg-foglio svg{display:block;width:100%;height:auto;background:#fff;border:1.5px solid #7d8a9c;box-shadow:0 3px 14px rgba(20,40,70,.22)}
.plg-foglio .tocco{cursor:pointer}
.plg-foglio .scelta{scroll-margin-top:170px}
.plg-pan{position:fixed;left:0;right:0;bottom:0;z-index:6;background:#fff;border-top:2px solid #1d3b5e;box-shadow:0 -4px 16px rgba(20,40,70,.25);padding:10px 12px calc(14px + env(safe-area-inset-bottom,0px));max-height:62vh;overflow:auto}
.plg-pan[hidden]{display:none}
.plg-pan h2{margin:0 0 8px;font-size:16px;display:flex;justify-content:space-between;align-items:center;color:#0d1420}
.plg-pan label{display:block;font-size:13px;font-weight:600;color:#465263;margin-bottom:8px}
.plg-pan input,.plg-pan textarea{display:block;width:100%;margin-top:3px;border:1.5px solid #9aa6b6;border-radius:8px;padding:8px 10px;background:#fff;font:inherit;font-weight:400;color:#0d1420}
.plg-pan .due{display:grid;grid-template-columns:2fr 1fr;gap:8px}
.plg-pan .due.tre{grid-template-columns:72px 2fr 1fr}
.plg-pan .riga input{width:84px;margin:0}
.plg-pan .riga{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:8px}
.plg-pan .riga span{font-size:13px;font-weight:600;color:#465263}
.plg-root button.col{width:36px;height:36px;padding:0;border-radius:50%;border:3px solid #fff;outline:1.5px solid #9aa6b6}
.plg-root button.col.si{outline:3px solid #0d1420}
.plg-root button.arco{background:conic-gradient(#f33,#fc3,#3c3,#3cc,#36f,#c3c,#f33)}
.plg-tav{border:1.5px solid #9aa6b6;border-radius:12px;padding:10px;margin-bottom:10px}
.plg-quad{position:relative;height:130px;border-radius:9px;touch-action:none;cursor:crosshair;background-image:linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,transparent)}
.plg-hue{position:relative;height:30px;border-radius:15px;margin:12px 0;touch-action:none;cursor:pointer;background:linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)}
.plg-quad i,.plg-hue i{position:absolute;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 1.5px #0d1420;pointer-events:none}
.plg-hue i{top:50%}
`;
const CB = ['#7a6cae', '#5a86a8', '#f0983e'], CP = ['#1d3b5e', '#2e8a93'];
const s = (n, p, b = 0, c = 0, l = 1) => ({ n, p, b, c, l });
const FOGLIO_NUOVO = () => ({ v: 2,
  titolo: 'Planogramma distributore automatico', sotto: 'Configurazione Prodotto e Prezzo - Layout Aggiornato',
  macchina: '', data: '', stato: 'Aggiornato - Approvato', nota: 'Configurazione aggiornata layout distributore automatico snack & drink',
  ripiani: Array.from({ length: 6 }, () => Array.from({ length: 10 }, () => s('', ''))) }); // si parte dal foglio vuoto (Andrea, 30 dic)
const MAXC = 10, MAXR = 10;
const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Fogli fatti prima del 31 dic 2026: il numero automatico contava le caselle, ora conta i posti. Dove cambierebbe lo si fissa, così un PDF rifatto è uguale a quello stampato.
const sistema = (S) => { if (S.v !== 2) { for (const r of S.ripiani) { let pos = 0; if (r.some((c) => c.k)) r.forEach((c, j) => { if (!c.k && pos !== j) c.k = String(j + 1); pos += c.l || 1; }); } S.v = 2; } return S; };
const stampato = (S) => { if (S.v !== 2) { for (const r of S.ripiani) { let pos = 0; r.forEach((c, j) => { if (!c.k && pos !== j) c.k = String(j + 1); pos += c.l || 1; }); } S.v = 2; } return S; }; // dall'archivio: sempre com'era
const posti = (r) => r.reduce((q, c) => q + (c.l || 1), 0);
const fmt = (v) => { v = String(v).trim().replace('€', '').trim().replace('.', ','); if (!v) return ''; const x = parseFloat(v.replace(',', '.')); return isNaN(x) ? v : x.toFixed(2).replace('.', ','); };
let jsP = null;
const caricaPdf = () => jsP ||= new Promise((ok, ko) => { if (window.jspdf) return ok(window.jspdf.jsPDF); const t = document.createElement('script'); t.src = new URL('./vendor/jspdf.umd.min.js', import.meta.url).href; t.onload = () => ok(window.jspdf.jsPDF); t.onerror = () => { jsP = null; ko(new Error('rete')); }; document.head.append(t); });

let root = null;
export function chiudiPlanogramma() { if (root) { root.remove(); root = null; document.body.style.overflow = ''; } }
export function apriPlanogramma({ uid = 'io', sb = null } = {}) {
  chiudiPlanogramma();
  const CHIAVE = 'planogramma-' + uid;
  let S, sel = null; const storia = [];
  try { S = JSON.parse(localStorage.getItem(CHIAVE)); } catch { }
  if (!S || !Array.isArray(S.ripiani) || !S.ripiani.length) S = FOGLIO_NUOVO();
  sistema(S);
  if ('codice' in S) { if (S.codice && S.codice !== 'VEND-02') S.macchina ||= S.codice; delete S.codice; } // fogli di prima: «Codice» è diventato «Macchina»
  const AR = archivio(uid, sb); AR.allinea(); caricaPdf().catch(() => { }); // il PDF pronto subito: su iPhone «Condividi» vuole il tocco fresco
  const KF = 'planogramma-a5-' + uid; let a5 = false; try { a5 = localStorage.getItem(KF) === '1'; } catch { } // grandezza di stampa, ricordata sul telefono
  const fmtTesto = () => (a5 ? '🖨️ A5' : '🖨️ A4');
  root = document.createElement('div'); root.className = 'plg-root'; document.body.style.overflow = 'hidden';
  root.innerHTML = `<style>${CSS}${CSS_ARCH}</style>
  <div class="plg-barra"><b>🗂️ Planogramma <button data-b="x" aria-label="Chiudi">✕</button></b>
    <button class="pieno" data-b="pdf">Scarica PDF</button><button data-b="fmt" aria-label="Grandezza di stampa">${fmtTesto()}</button><button data-b="nuovo">📄 Nuovo</button><button data-b="arch">📁 Archivio</button><button data-b="rip">+ Ripiano</button><button data-b="testa">Intestazione</button><button data-b="ann">↩ Annulla</button><button data-b="svu">Svuota</button></div>
  <p class="plg-aiuto">Tocca una casella per cambiarla o unirla a quella vicina. Tocca la scritta «RIPIANO» per aggiungere caselle o spostare il ripiano.</p>
  <div class="plg-avviso" role="status"></div><div class="plg-foglio"></div><div class="plg-pan" hidden></div>`;
  document.body.append(root);
  const $ = (q) => root.querySelector(q), F = $('.plg-foglio'), P = $('.plg-pan'), A = $('.plg-avviso');
  let tA; const avviso = (t) => { A.textContent = t; clearTimeout(tA); if (t) tA = setTimeout(() => { A.textContent = ''; }, 6000); };
  const salva = () => { try { localStorage.setItem(CHIAVE, JSON.stringify(S)); } catch { } };
  const ricorda = () => { storia.push(JSON.stringify(S)); if (storia.length > 30) storia.shift(); };
  const foglio = () => { F.innerHTML = Planogramma.svg(S, sel); };
  const tutto = () => { salva(); foglio(); pannello(); };
  const scegli = (n) => { sel = n; tav = null; foglio(); pannello(); const q = F.querySelector('.scelta'); if (q) setTimeout(() => q.scrollIntoView({ block: 'start', behavior: 'smooth' }), 30); };

  F.addEventListener('click', (e) => {
    const k = e.target.dataset && e.target.dataset.k; if (!k) return scegli(null);
    if (k === 'testa') scegli({ t: 'testa' });
    else if (k[0] === 'r') scegli({ t: 'r', i: +k.slice(1) });
    else { const [i, j] = k.slice(1).split('_').map(Number); scegli({ t: 'c', i, j }); }
  });

  // 🎨 Colori liberi: i soliti pronti, quelli già usati nel foglio e la tavolozza (tinta sulla barra, tonalità nel quadrato)
  let tav = null, hsv = [0, 0, 0];
  const aHex = ([h, q, v]) => '#' + [5, 3, 1].map((n) => { const k = (n + h / 60) % 6; return Math.round(255 * (v - v * q * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, '0'); }).join('');
  const aHsv = (x) => { const [r, g, b] = [1, 3, 5].map((n) => parseInt(x.slice(n, n + 2), 16) / 255), M = Math.max(r, g, b), d = M - Math.min(r, g, b); return [d ? 60 * (M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) : 0, M ? d / M : 0, M]; };
  const rigaColori = (f, nome, L, v) => { const ora = Planogramma.tinta(v, L), usati = [...new Set(S.ripiani.flat().map((c) => c[f]).filter((x) => typeof x === 'string'))].filter((x) => !L.includes(x)).slice(-5);
    return `<div class="riga"><span>${nome}</span>${[...L, ...usati].map((x) => `<button class="col${ora === x ? ' si' : ''}" data-a="col" data-c="${f}" data-x="${x}" style="background:${x}" aria-label="${nome} ${x}"></button>`).join('')}<button class="col arco${tav === f ? ' si' : ''}" data-a="tav" data-c="${f}" aria-label="${nome}: tutti i colori"></button></div>`; };
  const tavolozza = (v, L) => { hsv = aHsv(Planogramma.tinta(v, L)); return `<div class="plg-tav"><div class="plg-quad" data-g="q" style="background-color:hsl(${hsv[0]} 100% 50%)"><i style="left:${hsv[1] * 100}%;top:${(1 - hsv[2]) * 100}%"></i></div><div class="plg-hue" data-g="h"><i style="left:${hsv[0] / 3.6}%"></i></div><button data-a="tav" data-c="${tav}">Colore ok</button></div>`; };
const aMano = (...C) => C.some((c) => c.k || c.k2), intero = (x) => (/^\d+$/.test(x) ? +x : null);
  const metti = (c, a, b) => { delete c.k; delete c.k2; if (a) c.k = String(a); if (b && (c.l || 1) > 1) c.k2 = String(b); };
  // «Sposta» muove i prodotti: i numeri restano al loro posto sulla macchina (se le larghezze sono diverse si ricontano da sinistra)
  const scambia = (r, a, b) => { const N = Planogramma.numeri(r), A0 = r[a], B0 = r[b], mano = aMano(A0, B0), la = A0.l || 1, lb = B0.l || 1, da = intero(N[a].a); r[a] = B0; r[b] = A0; if (!mano) return;
    if (la === lb || da == null) { metti(r[a], N[a].a, N[a].b); metti(r[b], N[b].a, N[b].b); } else { metti(r[a], da, da + lb - 1); metti(r[b], da + lb, da + lb + la - 1); } };
  // unisce la casella j con quella dopo: tiene il primo numero della sinistra e l'ultimo della destra; prodotto e colori sono di «tiene»
  const unisci = (r, j, tiene) => { const N = Planogramma.numeri(r), mano = aMano(r[j], r[j + 1]), c = r[tiene]; c.l = (r[j].l || 1) + (r[j + 1].l || 1); r.splice(tiene === j ? j + 1 : j, 1); if (mano) metti(c, N[j].a, N[j + 1].b || N[j + 1].a); };
  const dividi = (r, j) => { const n = Planogramma.numeri(r)[j], mano = aMano(r[j]), a = intero(n.a), b = intero(n.b), l = --r[j].l, nuova = s('', ''); r.splice(j + 1, 0, nuova); if (!mano) return; metti(r[j], n.a, b != null && l > 1 ? b - 1 : ''); metti(nuova, n.b || (a != null ? a + l : '')); };
  let tiro = null;
  const muovi = (e) => { if (!tiro || sel?.t !== 'c') return; const b = tiro.getBoundingClientRect(), x = Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)), y = Math.max(0, Math.min(1, (e.clientY - b.top) / b.height)), T = tiro.parentElement, Q = T.querySelector('.plg-quad');
    if (tiro.dataset.g === 'h') { hsv[0] = x * 359.9; if (hsv[1] < .05) hsv[1] = .7; if (hsv[2] < .15) hsv[2] = .75; } else { hsv[1] = x; hsv[2] = 1 - y; } // da grigio o nero la barra non farebbe vedere niente
    Q.style.backgroundColor = `hsl(${hsv[0]} 100% 50%)`; Q.firstChild.style.cssText = `left:${hsv[1] * 100}%;top:${(1 - hsv[2]) * 100}%`; T.querySelector('.plg-hue i').style.left = hsv[0] / 3.6 + '%';
    S.ripiani[sel.i][sel.j][tav] = aHex(hsv); foglio(); };
  P.addEventListener('pointerdown', (e) => { const g = e.target.closest('[data-g]'); if (!g) return; e.preventDefault(); ricorda(); tiro = g; try { g.setPointerCapture(e.pointerId); } catch { } muovi(e); });
  P.addEventListener('pointermove', muovi);
  for (const t of ['pointerup', 'pointercancel']) P.addEventListener(t, () => { if (tiro) { tiro = null; salva(); } });

  function pannello() {
    if (!sel) { P.hidden = true; P.innerHTML = ''; F.style.paddingBottom = ''; return; }
    const chiudi = '<button data-a="chiudi" class="pieno">Fatto</button>';
    if (sel.t === 'c') {
      const r = S.ripiani[sel.i], c = r && r[sel.j]; if (!c) { sel = null; return pannello(); }
      const larga = (c.l || 1) > 1, nn = Planogramma.numeri(r)[sel.j];
      P.innerHTML = `<h2>Ripiano ${sel.i + 1} · Casella ${sel.j + 1}${(c.l || 1) > 1 ? ' (larga ' + c.l + ')' : ''} ${chiudi}</h2>
      ${larga ? `<div class="due"><label>Dal numero<input data-f="k" value="${esc(nn.a)}" inputmode="numeric" maxlength="5" autocomplete="off"></label><label>Al numero<input data-f="k2" value="${esc(nn.b)}" inputmode="numeric" maxlength="5" autocomplete="off"></label></div>` : ''}
      <div class="due${larga ? '' : ' tre'}">${larga ? '' : `<label>Numero<input data-f="k" value="${esc(nn.a)}" inputmode="numeric" maxlength="5" autocomplete="off"></label>`}<label>Prodotto<input data-f="n" value="${esc(c.n)}" placeholder="Nome prodotto" autocomplete="off"></label>
      <label>Prezzo €<input data-f="p" value="${esc(c.p)}" inputmode="decimal" placeholder="0,00" autocomplete="off"></label></div>
      ${rigaColori('b', 'Colore numero', CB, c.b)}${tav === 'b' ? tavolozza(c.b, CB) : ''}
      ${rigaColori('c', 'Colore prezzo', CP, c.c)}${tav === 'c' ? tavolozza(c.c, CP) : ''}
      <div class="riga"><button data-a="usx">⇤ Unisci a sinistra</button><button data-a="udx">Unisci a destra ⇥</button>${(c.l || 1) > 1 ? '<button data-a="div">Dividi</button>' : ''}</div>
      <div class="riga"><button data-a="sx">← Sposta</button><button data-a="dx">Sposta →</button><button data-a="piu">+ Casella accanto</button><button data-a="via" class="rosso">Togli casella</button></div>`;
    } else if (sel.t === 'r') {
      if (!S.ripiani[sel.i]) { sel = null; return pannello(); }
      P.innerHTML = `<h2>Ripiano ${sel.i + 1} ${chiudi}</h2>
      <div class="riga"><button data-a="rpiu">+ Casella</button><button data-a="rmeno">− Casella</button><button data-a="su">↑ Sposta su</button><button data-a="giu">↓ Sposta giù</button><button data-a="rvia" class="rosso">Togli ripiano</button></div>
      <div class="riga"><span>Numeri di selezione, a partire da</span><input data-r1 value="${esc(S.ripiani[sel.i][0].k || 1)}" inputmode="numeric" maxlength="4" aria-label="Primo numero del ripiano" autocomplete="off"><button data-a="num">Numera il ripiano</button></div>`;
    } else {
      P.innerHTML = `<h2>Intestazione e note ${chiudi}</h2>
      <label>Numero macchina<input data-t="macchina" value="${esc(S.macchina || '')}" maxlength="60" placeholder="Serve per la cartella dell'archivio" autocomplete="off"></label>
      <label>Titolo<input data-t="titolo" value="${esc(S.titolo)}"></label>
      <label>Sottotitolo<input data-t="sotto" value="${esc(S.sotto)}"></label>
      <div class="due"><label>Stato<input data-t="stato" value="${esc(S.stato)}"></label><label>Data<input type="date" data-t="data" value="${esc(S.data || '')}"></label></div>
      <label>Note<textarea data-t="nota" rows="2">${esc(S.nota)}</textarea></label>`;
    }
    P.hidden = false; F.style.paddingBottom = (P.offsetHeight + 20) + 'px';
  }
  P.addEventListener('input', (e) => {
    const d = e.target.dataset;
    if (d.f && sel && sel.t === 'c') { const c = S.ripiani[sel.i][sel.j]; const n = d.f === 'k' || d.f === 'k2'; c[d.f] = n ? e.target.value.trim() : e.target.value; if (n && !c[d.f]) delete c[d.f]; salva(); foglio(); } // numero vuoto = torna quello automatico
    if (d.t) { S[d.t] = e.target.value; salva(); foglio(); }
  });
  P.addEventListener('change', (e) => { if (e.target.dataset.f === 'p' && sel && sel.t === 'c') { e.target.value = S.ripiani[sel.i][sel.j].p = fmt(e.target.value); salva(); foglio(); } });
  P.addEventListener('focusin', (e) => { const d = e.target.dataset; if ((d.f || d.t) && !d.r) { ricorda(); d.r = 1; } });
  P.addEventListener('click', (e) => {
    const a = e.target.dataset.a; if (!a) return;
    if (a === 'chiudi') return scegli(null);
    const R = S.ripiani, i = sel.i, j = sel.j, r = R[i];
    if (a === 'tav') { tav = tav === e.target.dataset.c ? null : e.target.dataset.c; return pannello(); }
    if (a === 'col') { ricorda(); r[j][e.target.dataset.c] = e.target.dataset.x; }
    else if (a === 'num') { const da = parseInt(P.querySelector('[data-r1]').value, 10); if (!(da >= 0)) return avviso('Scrivi il primo numero del ripiano, per esempio 11.'); ricorda(); let q = da; r.forEach((c) => { const l = c.l || 1; metti(c, String(q), l > 1 ? q + l - 1 : ''); q += l; }); avviso(`Ripiano numerato da ${da} a ${q - 1}.`); }
    else if (a === 'sx') { if (j < 1) return; ricorda(); scambia(r, j - 1, j); sel.j--; }
    else if (a === 'dx') { if (j >= r.length - 1) return; ricorda(); scambia(r, j, j + 1); sel.j++; }
    else if (a === 'udx') { if (j >= r.length - 1) return avviso('Non c\'è una casella a destra.'); ricorda(); unisci(r, j, j); }
    else if (a === 'usx') { if (j < 1) return avviso('Non c\'è una casella a sinistra.'); ricorda(); unisci(r, j - 1, j); sel.j--; }
    else if (a === 'div') { if ((r[j].l || 1) < 2) return; ricorda(); dividi(r, j); }
    else if (a === 'piu' || a === 'rpiu') { if (posti(r) >= MAXC) return avviso('Il ripiano è pieno: massimo ' + MAXC + ' posti. Dividi una casella larga per farne una nuova.'); ricorda(); if (a === 'piu') { r.splice(j + 1, 0, s('', '')); sel.j++; } else r.push(s('', '')); }
    else if (a === 'via') { ricorda(); if (r.length > 1) { r.splice(j, 1); sel.j = Math.min(j, r.length - 1); } else r[0] = s('', '', 0, 0, r[0].l || 1); }
    else if (a === 'rmeno') { if (r.length < 2) return; ricorda(); r.pop(); }
    else if (a === 'su') { if (i < 1) return; ricorda(); [R[i - 1], R[i]] = [R[i], R[i - 1]]; sel.i--; }
    else if (a === 'giu') { if (i >= R.length - 1) return; ricorda(); [R[i + 1], R[i]] = [R[i], R[i + 1]]; sel.i++; }
    else if (a === 'rvia') { if (R.length < 2) return avviso('Deve restare almeno un ripiano.'); ricorda(); R.splice(i, 1); sel = null; }
    tutto();
  });

  // C'è qualcosa scritto che non è (o non è più) uguale a quello in archivio?
  const daSalvare = () => { const nudo = (o) => { const { arch, dataAuto, v, ...x } = JSON.parse(JSON.stringify(o)); return JSON.stringify(Object.keys(x).sort().map((k) => [k, x[k]])); }, r = S.arch && AR.trova(S.arch);
    return r ? nudo(S) !== nudo(r.foglio) : nudo(S) !== nudo(FOGLIO_NUOVO()); };
  // Mette il foglio in archivio: chiede il numero macchina se manca, usa oggi se manca la data. Torna null se si annulla.
  async function archivia() {
    if (S.dataAuto && S.dataAuto === S.data && S.data !== oggi()) S.data = ''; // la data messa da sola ieri non vale per oggi
    let senza = false;
    if (!pulisci(S.macchina)) { const m = await chiediMacchina(root, !S.data); if (m === null) return null; if (m) S.macchina = m; else senza = true; }
    if (!S.data) S.data = S.dataAuto = oggi();
    tutto(); const S0 = S, salvato = AR.salva(S).then((x) => { S0.arch = x.id; salva(); return x; });
    return { salvato, dove: senza ? '«Senza descrizione»' : 'Macchina ' + pulisci(S.macchina), giorno: dataIt(S.data) };
  }
  let tS;
  $('.plg-barra').addEventListener('click', async (e) => {
    const b = e.target.dataset.b, B = e.target; if (!b) return;
    if (b === 'x') return chiudiPlanogramma();
    if (b === 'rip') { if (S.ripiani.length >= MAXR) return avviso('Massimo ' + MAXR + ' ripiani.'); ricorda(); S.ripiani.push(Array.from({ length: 10 }, () => s('', ''))); sel = { t: 'r', i: S.ripiani.length - 1 }; return tutto(); }
    if (b === 'arch') return schermataArchivio(root, AR, {
      apri: (r) => { ricorda(); S = { ...stampato(JSON.parse(JSON.stringify(r.foglio))), macchina: r.macchina || '', data: r.data, arch: r.id }; sel = null; tutto(); avviso('Planogramma aperto. Dopo le modifiche premi «Scarica PDF» per salvarlo.'); },
      base: (r) => { ricorda(); S = { ...stampato(JSON.parse(JSON.stringify(r.foglio))), macchina: r.macchina || '', data: '' }; sel = null; tutto(); avviso('Copia pronta: prende la data di oggi, se non ne metti un\'altra.'); },
      pdf: (r) => daiPdf({ ...stampato(JSON.parse(JSON.stringify(r.foglio))), macchina: r.macchina || '', data: r.data }) });
    if (b === 'testa') return scegli({ t: 'testa' });
    if (b === 'ann') { const v = storia.pop(); if (!v) return avviso('Niente da annullare.'); S = JSON.parse(v); sel = null; return tutto(); }
    if (b === 'svu') {
      if (B.dataset.ok) { clearTimeout(tS); delete B.dataset.ok; B.textContent = 'Svuota'; ricorda(); S.ripiani.forEach((r) => r.forEach((c) => { c.n = ''; c.p = ''; })); sel = null; return tutto(); }
      B.dataset.ok = 1; B.textContent = 'Sicuro? Tocca ancora'; tS = setTimeout(() => { delete B.dataset.ok; B.textContent = 'Svuota'; }, 3000); return;
    }
    if (b === 'fmt') { a5 = !a5; try { localStorage.setItem(KF, a5 ? '1' : '0'); } catch { } B.textContent = fmtTesto(); return avviso(a5 ? '🖨️ A5: il planogramma esce piccolo, nella metà alta di un foglio A4. Stampa al 100% e taglia a metà.' : '🖨️ A4: il planogramma esce a foglio intero.'); }
    if (b === 'nuovo') {
      if (daSalvare()) {
        const r = await chiediNuovo(root); if (!r) return;
        if (r === 'salva') { const p = await archivia(); if (!p) return; const x = await p.salvato; if (!x.qui && !x.su) return avviso('⚠️ Non sono riuscito a salvarlo in archivio: non ho creato il foglio nuovo.'); }
      }
      ricorda(); S = FOGLIO_NUOVO(); sel = null; tutto(); scrollTo(0, 0); return avviso('📄 Foglio nuovo pronto. Se hai sbagliato, tocca «↩ Annulla».');
    }
    if (b === 'pdf') {
      const p = await archivia(); if (!p) return; const { salvato, dove, giorno } = p;
      await daiPdf(S); const x = await salvato;
      avviso(!x.qui && !x.su ? '⚠️ PDF fatto, ma NON sono riuscito a salvarlo in archivio: riprova con la rete.' : `📁 Salvato in ${dove}, ${giorno}${x.su ? '.' : ' (per ora sul telefono: va online appena c\'è rete).'}`);
    }
  });
  async function daiPdf(S) {
    let J; try { J = await caricaPdf(); } catch { return avviso('Non riesco a preparare il PDF: manca la connessione. Riprova.'); }
    const nome = ('Planogramma ' + (pulisci(S.macchina) || 'senza descrizione') + ' ' + dataIt(S.data).replace(/\//g, '-') + (a5 ? ' A5' : '')).replace(/[^\p{L}\p{N} ._-]/gu, '').trim() + '.pdf', blob = Planogramma.pdf(J, S, a5).output('blob');
    try {
      const file = new File([blob], nome, { type: 'application/pdf' });
      if (matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: nome }); return; }
    } catch (err) { if (err && err.name === 'AbortError') return; }
    const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = nome; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 20000);
  }
  foglio(); pannello();
}

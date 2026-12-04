// 🧪 Travasi — versa i liquidi da una provetta all'altra finché ogni provetta ha un solo colore.
// Si versa solo sopra lo stesso colore (o in una provetta vuota), e solo se c'è posto.
// Livelli generati e verificati da un risolutore: si possono sempre finire. Più si sale, più colori,
// meno margine e, dal livello 12, strati nascosti "?" che si scoprono quando arrivano in cima.
const CAP = 4;
const PAL = ['#ff4d5e', '#ff9a3c', '#ffd43b', '#9be15d', '#2fbf71', '#22c7c7', '#4cb3ff', '#3f5bd8', '#9b5cf6', '#ff73c6', '#9a6b4f', '#7d8aa3'];
const NOMI = ['Rosso', 'Arancio', 'Giallo', 'Lime', 'Verde', 'Turchese', 'Celeste', 'Blu', 'Viola', 'Rosa', 'Cacao', 'Ardesia'];
function rng(seed) { let h = 2166136261; for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h += 0x6d2b79f5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const top = (t) => t[t.length - 1];
const runLen = (t) => { let n = 0; for (let i = t.length - 1; i >= 0 && t[i] === t[t.length - 1]; i--) n++; return n; };
const done = (t) => t.length === 0 || (t.length === CAP && runLen(t) === CAP);
function canPour(a, b) { return a.length && b.length < CAP && (!b.length || top(b) === top(a)); }
function pour(a, b) { const n = Math.min(runLen(a), CAP - b.length), c = top(a); for (let i = 0; i < n; i++) { a.pop(); b.push(c); } return n; }

// risolutore: DFS con memoria; restituisce numero di stati visitati (= difficoltà) e se è risolvibile
export function risolvi(tubes, limite = 60000) {
  const seen = new Set(); let nodi = 0;
  const key = (ts) => ts.map((t) => t.join(',')).sort().join('|');
  const dfs = (ts) => {
    if (ts.every(done)) return true;
    if (++nodi > limite) return false;
    const k = key(ts); if (seen.has(k)) return false; seen.add(k);
    const mosse = [];
    for (let i = 0; i < ts.length; i++) for (let j = 0; j < ts.length; j++) {
      if (i === j || !canPour(ts[i], ts[j])) continue;
      const a = ts[i], b = ts[j];
      if (!b.length && runLen(a) === a.length) continue; // inutile: sposto una provetta già uniforme in una vuota
      const fill = Math.min(runLen(a), CAP - b.length), pulisce = runLen(a) <= CAP - b.length;
      mosse.push([i, j, (b.length ? 2 : 0) + (pulisce ? 1 : 0) + (b.length + fill === CAP ? 2 : 0)]);
    }
    mosse.sort((x, y) => y[2] - x[2]);
    for (const [i, j] of mosse) { const n = ts.map((t) => t.slice()); pour(n[i], n[j]); if (dfs(n)) return true; }
    return false;
  };
  const ok = dfs(tubes.map((t) => t.slice()));
  return { ok, nodi };
}
export function genera(L) {
  const nC = Math.min(12, 3 + Math.floor((L - 1) / 4)), vuote = 2;
  const R = rng('travasi-' + L); let best = null;
  for (let k = 0; k < 14; k++) {
    const bag = []; for (let c = 0; c < nC; c++) for (let i = 0; i < CAP; i++) bag.push(c);
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    const tubes = []; for (let c = 0; c < nC; c++) tubes.push(bag.slice(c * CAP, c * CAP + CAP));
    if (tubes.some((t) => runLen(t) >= 3)) continue; // niente provette quasi pronte
    for (let e = 0; e < vuote; e++) tubes.push([]);
    const r = risolvi(tubes, L < 10 ? 20000 : 60000);
    if (!r.ok) continue;
    if (!best || r.nodi > best.nodi) best = { tubes, nodi: r.nodi };
    if (L < 5 && best) break;
  }
  if (!best) { const tubes = []; for (let c = 0; c < nC; c++) tubes.push([c, c, c, c]); const t0 = tubes[0], t1 = tubes[1] || tubes[0]; [t0[3], t1[3]] = [t1[3], t0[3]]; for (let e = 0; e < 2; e++) tubes.push([]); best = { tubes, nodi: 1 }; }
  // strati nascosti: dal livello 12, sempre più fitti
  const nasc = L < 12 ? 0 : Math.min(0.9, 0.25 + (L - 12) * 0.03);
  const R2 = rng('travasi-n-' + L);
  const hidden = best.tubes.map((t) => t.map((_, i) => i < t.length - 1 && R2() < nasc));
  return { tubes: best.tubes, hidden, nC };
}

export function startTravasi({ level, onWin, onClose }) {
  let L = level, T, Hd, sel = -1, hist, moves, undos, extra, won, busy = false;
  const root = document.createElement('div'); root.className = 'tv-root';
  document.body.append(root); document.body.style.overflow = 'hidden';
  const SAVE = 'travasi-partita';

  function setup(lv, fresh) {
    L = lv; const g = genera(L);
    let sv = null; try { sv = JSON.parse(localStorage.getItem(SAVE)); } catch {}
    if (!fresh && sv && sv.L === L) ({ T, Hd, moves, undos, extra } = sv); else { T = g.tubes.map((t) => t.slice()); Hd = g.hidden.map((h) => h.slice()); moves = 0; undos = 5; extra = false; }
    hist = []; sel = -1; won = false; draw();
    if (L === 1 && !localStorage.getItem('travasi-regole')) { localStorage.setItem('travasi-regole', '1'); regole(); }
    if (L === 12 && !localStorage.getItem('travasi-nascosti')) { localStorage.setItem('travasi-nascosti', '1'); avviso('❓ Strati nascosti', 'Da qui alcuni strati sono coperti: scopri il colore quando arriva in cima alla provetta.'); }
  }
  const save = () => { try { if (won) localStorage.removeItem(SAVE); else localStorage.setItem(SAVE, JSON.stringify({ L, T, Hd, moves, undos, extra })); } catch {} };

  function draw() {
    root.replaceChildren(
      el('div', 'tv-hud', [btn('tv-b', '✕', close), el('div', 'tv-title', [el('b', '', 'Travasi'), el('small', '', `Livello ${L} · ${T.reduce((n, t) => n + t.length, 0) / CAP - T.filter((t) => t.length && done(t)).length} colori da sistemare`)]), el('div', 'tv-mosse', `${moves} mosse`)]),
      shelf(),
      el('div', 'tv-tools', [btn('tv-tool', `↩️ Annulla (${undos})`, undo, !hist.length || !undos), btn('tv-tool', extra ? '✅ Provetta extra' : '🧪 +1 provetta', addTube, extra), btn('tv-tool', '🔄 Ricomincia', () => { setup(L, true); save(); }), btn('tv-tool', '❔', regole)]),
    );
  }
  function shelf() {
    const n = T.length, perRow = n <= 7 ? n : Math.ceil(n / 2), wrap = el('div', 'tv-shelf');
    wrap.style.setProperty('--per', perRow);
    T.forEach((t, i) => {
      const tb = el('div', 'tv-tube' + (i === sel ? ' su' : '') + (done(t) && t.length ? ' finita' : '')); tb.dataset.i = i;
      const liq = el('div', 'tv-liq');
      t.forEach((c, k) => { const s = el('div', 'tv-strato' + (Hd[i]?.[k] ? ' nascosto' : '')); s.style.setProperty('--c', PAL[c]); if (k === t.length - 1) s.classList.add('cima'); if (Hd[i]?.[k]) s.append(el('span', '', '?')); liq.append(s); });
      tb.append(el('div', 'tv-vetro'), liq, el('div', 'tv-luce'));
      if (done(t) && t.length) tb.append(el('div', 'tv-tappo'));
      tb.onclick = () => tocca(i);
      wrap.append(tb);
    });
    return wrap;
  }
  function tocca(i) {
    if (won || busy) return;
    if (sel < 0) { if (!T[i].length || (done(T[i]))) { nudge(i); return; } sel = i; navigator.vibrate?.(5); setSel(); return; }
    if (sel === i) { sel = -1; setSel(); return; }
    if (!canPour(T[sel], T[i])) { nudge(i); const j = sel; sel = T[i].length && !done(T[i]) ? i : -1; if (sel !== j) setSel(); navigator.vibrate?.(20); return; }
    versa(sel, i);
  }
  function setSel() { root.querySelectorAll('.tv-tube').forEach((t, k) => t.classList.toggle('su', k === sel)); }
  function nudge(i) { const t = root.querySelector(`.tv-tube[data-i="${i}"]`); t?.classList.remove('no'); void t?.offsetWidth; t?.classList.add('no'); }
  function versa(a, b) {
    busy = true; const from = root.querySelector(`.tv-tube[data-i="${a}"]`), to = root.querySelector(`.tv-tube[data-i="${b}"]`);
    const fr = from.getBoundingClientRect(), tr = to.getBoundingClientRect(), dir = tr.left > fr.left ? 1 : -1;
    const dx = tr.left - fr.left - dir * fr.width * 0.55, dy = tr.top - fr.top - fr.height * 0.42;
    from.style.zIndex = 5; from.classList.remove('su');
    from.animate([{ transform: 'translate(0,-14px) rotate(0)' }, { transform: `translate(${dx}px,${dy}px) rotate(${dir * 62}deg)` }], { duration: 300, easing: 'ease-in-out', fill: 'forwards' });
    const c = top(T[a]);
    hist.push({ T: T.map((t) => t.slice()), Hd: Hd.map((h) => h.slice()) });
    setTimeout(() => {
      // getto di liquido
      const s = el('div', 'tv-getto'); s.style.setProperty('--c', PAL[c]); const r2 = to.getBoundingClientRect();
      Object.assign(s.style, { left: r2.left + r2.width / 2 - 3 + 'px', top: r2.top - 18 + 'px', height: r2.height * 0.9 + 'px' }); document.body.append(s);
      const n = pour(T[a], T[b]); moves++;
      // il nuovo strato in cima della provetta di partenza si scopre
      Hd[a] = Hd[a].slice(0, T[a].length); if (T[a].length) Hd[a][T[a].length - 1] = false;
      Hd[b] = Hd[b].slice(0, T[b].length - n).concat(Array(n).fill(false));
      navigator.vibrate?.(8);
      setTimeout(() => {
        s.remove();
        from.animate([{ transform: `translate(${dx}px,${dy}px) rotate(${dir * 62}deg)` }, { transform: 'translate(0,0) rotate(0)' }], { duration: 260, easing: 'ease-in-out' }).onfinish = () => {
          sel = -1; busy = false; draw(); save();
          if (done(T[b]) && T[b].length) { const t = root.querySelector(`.tv-tube[data-i="${b}"]`); t?.classList.add('chiusa'); scintille(t); navigator.vibrate?.([10, 30, 20]); }
          if (T.every(done)) vinto(); else if (!mosseDisponibili()) bloccato();
        };
      }, 380);
    }, 300);
  }
  function mosseDisponibili() { for (let i = 0; i < T.length; i++) for (let j = 0; j < T.length; j++) if (i !== j && canPour(T[i], T[j]) && !(done(T[i]))) return true; return false; }
  function undo() { if (!hist.length || !undos || busy || won) return; const h = hist.pop(); T = h.T; Hd = h.Hd; undos--; moves++; sel = -1; draw(); save(); }
  function addTube() { if (extra || won) return; extra = true; T.push([]); Hd.push([]); draw(); save(); navigator.vibrate?.(10); }
  function bloccato() {
    setTimeout(() => avviso('😵 Nessuna mossa', undos && hist.length ? 'Non puoi più versare niente. Usa "Annulla" o la provetta extra, oppure ricomincia.' : 'Non puoi più versare niente: ricomincia il livello' + (extra ? '.' : ' o usa la provetta extra.')), 300);
  }
  function scintille(t) { if (!t) return; const r = t.getBoundingClientRect(); for (let k = 0; k < 10; k++) { const s = el('span', 'bo-fly', ['✨', '⭐', '💧'][k % 3]); s.style.left = r.left + r.width / 2 + 'px'; s.style.top = r.top + 'px'; s.style.zIndex = 100; s.style.setProperty('--dx', (Math.random() - 0.5) * 120 + 'px'); s.style.setProperty('--dy', -40 - Math.random() * 90 + 'px'); s.style.animationDelay = k * 20 + 'ms'; document.body.append(s); setTimeout(() => s.remove(), 1500); } }
  function vinto() {
    won = true; save(); onWin?.(L, moves);
    const usati = 5 - undos, stars = extra ? 1 : usati > 2 ? 2 : 3;
    setTimeout(() => {
      root.querySelectorAll('.tv-tube').forEach((t, k) => { t.style.animationDelay = k * 60 + 'ms'; t.classList.add('festa'); });
      for (let k = 0; k < 24; k++) { const s = el('span', 'bo-fly', ['🧪', '✨', '⭐', '🎉'][k % 4]); s.style.left = innerWidth / 2 + 'px'; s.style.top = innerHeight * 0.45 + 'px'; s.style.zIndex = 100; s.style.setProperty('--dx', (Math.random() - 0.5) * 360 + 'px'); s.style.setProperty('--dy', -60 - Math.random() * 300 + 'px'); s.style.animationDelay = k * 25 + 'ms'; document.body.append(s); setTimeout(() => s.remove(), 1700); }
    }, 300);
    setTimeout(() => {
      const p = el('div', 'tv-over', [el('div', 'tv-card', [el('div', 'tv-stars', '⭐'.repeat(stars) + '☆'.repeat(3 - stars)), el('h2', '', `Livello ${L} completato!`), el('p', '', `${moves} mosse${extra ? ', con la provetta extra' : ''}.`),
        btn('btn block', `▶ Livello ${L + 1}`, () => { p.remove(); setup(L + 1, true); save(); }), btn('btn plain block', 'Esci', close)])]);
      root.append(p);
    }, 1300);
  }
  function avviso(t, txt) { const p = el('div', 'tv-over', [el('div', 'tv-card', [el('h2', '', t), el('p', '', txt), btn('btn block', 'Ok', () => p.remove())])]); p.onclick = (e) => { if (e.target === p) p.remove(); }; root.append(p); }
  function regole() { avviso('🧪 Come si gioca', 'Tocca una provetta e poi un\'altra per versare. Puoi versare solo sopra lo stesso colore o in una provetta vuota, finché c\'è posto. Sistema ogni colore in una provetta tutta sua!'); }
  function close() { save(); root.remove(); document.body.style.overflow = ''; onClose?.(); }
  function el(tag, cls, kids) { const e = document.createElement(['b', 'small', 'p', 'h2', 'span'].includes(tag) ? tag : 'div'); if (cls) e.className = cls; if (typeof kids === 'string') e.textContent = kids; else if (kids) e.append(...kids.filter(Boolean)); return e; }
  function btn(cls, txt, fn, dis) { const b = document.createElement('button'); b.className = cls; b.textContent = txt; b.onclick = fn; if (dis) b.disabled = true; return b; }
  setup(L);
  window.__tv = { get T() { return T; }, tocca, get won() { return won; }, get busy() { return busy; } };
}

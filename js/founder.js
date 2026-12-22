// 🔎 Friend Founder — rompicapo stile "Queens/Meowdoku": in ogni livello trovi dove si nascondono N copie di un amico
// (scelto a caso tra quelli della cerchia): una per riga, una per colonna, una per zona colorata,
// e due copie non si toccano mai, neanche in diagonale. Hai 3 vite ❤️: ogni casella sbagliata ne costa una.
// Modalità "Amico" (tocca = cerchi l'amico lì) o "Segna ✕" (tocca = segna/togli una ✕). Trascinando segni tante ✕.
// 🚩 "Forse" (idea di Andrea): una bandierina per segnarti dove potrebbe essere l'amico. Non costa vite, è solo un promemoria.
import { generate, sizeFor } from './founder-gen.js?v=245';
import * as CS from './founder-carso.js?v=245'; // ⛏️ skin «Caccia al tesoro sul Carso»

const PAL = ['#ffb4a2', '#ffd97d', '#b5e48c', '#90dbf4', '#cdb4db', '#f4acb7', '#a3c4f3', '#ffcf9f', '#98f5e1', '#e9c46a'];
const FINTI = [
  { id: 'f1', username: 'Bepi', avatar: '🧔', color: '#f6c177' }, { id: 'f2', username: 'Nives', avatar: '👩‍🦰', color: '#f7a8c4' },
  { id: 'f3', username: 'Toni', avatar: '👨‍🍳', color: '#9ad0f5' }, { id: 'f4', username: 'Marisa', avatar: '👵', color: '#c3b1e1' },
  { id: 'f5', username: 'Gigi', avatar: '🤠', color: '#a8e6a1' }, { id: 'f6', username: 'Lola', avatar: '🐶', color: '#ffd89b' },
];
const VITE = 3, LINE = '#3a2c4a';
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const CUORE = '<svg viewBox="0 0 24 22"><path d="M12 21C5 15.5 1 12 1 7a5.5 5.5 0 0 1 11-1 5.5 5.5 0 0 1 11 1c0 5-4 8.5-11 14z"/><path class="lu" d="M6 5.5a3 3 0 0 1 3-1" /></svg>';

export function startFounder({ level, people, avatarEl, onWin, onClose, skin = null }) {
  const CARSO = skin === 'carso';
  const pool = people?.length ? people : FINTI, SAVE = 'founder-partita';
  // grid: 0 vuota · 1 ✕ segnata da te · 2 amico trovato · 3 ✕ automatica (casella esclusa) · 4 errore (✕ rossa) · 5 🚩 forse qui
  let L = level, G, N, grid, hist, who, secs, hints, vite, won, lost, timer, modo = 'amico', drag = null;
  const root = document.createElement('div'); root.className = 'ff-root' + (CARSO ? ' ff-carso' : '');
  if (CARSO) { const tx = CS.texture(); tx.terreni.forEach((u, k) => root.style.setProperty('--tx' + k, `url(${u})`)); root.style.setProperty('--muro', `url(${tx.muro})`); root.style.setProperty('--paesaggio', CS.paesaggio()); setTimeout(() => CS.suoni.bora(), 600); }
  document.body.append(root); document.body.style.overflow = 'hidden';

  function setup(lvl, fresh = false) {
    L = lvl; N = sizeFor(L); G = generate(N, 'founder-' + L);
    let sv = null; try { sv = JSON.parse(localStorage.getItem(SAVE)); } catch {}
    if (!fresh && sv && sv.v === 2 && sv.L === L && sv.grid?.length === N * N) { grid = sv.grid; secs = sv.secs || 0; hints = sv.hints || 0; vite = sv.vite ?? VITE; who = pool.find((p) => p.id === sv.who) || rnd(pool); }
    else { grid = Array(N * N).fill(0); secs = 0; hints = 0; vite = VITE; if (fresh || !who) { const altri = pool.filter((p) => p.id !== who?.id); who = rnd(altri.length ? altri : pool); } }
    hist = []; won = false; lost = vite <= 0; draw(); save();
    clearInterval(timer); timer = setInterval(() => { if (!won && !lost && !document.hidden) { secs++; const t = root.querySelector('.ff-time'); if (t) t.lastChild.textContent = fmt(secs); if (secs % 5 === 0) save(); } }, 1000);
    if (lost) setTimeout(perso, 300);
  }
  const save = () => { try { localStorage.setItem(SAVE, JSON.stringify({ v: 2, L, grid, secs, hints, vite, who: who.id })); } catch {} };
  const face = () => { const a = avatarEl({ ...who, id: null }, ''); a.classList.add('ff-face'); return a; };
  const giusto = (i) => G.sol[(i / N) | 0] === i % N;
  const trovati = () => grid.filter((v) => v === 2).length;

  // ── disegno ──
  function draw() {
    root.replaceChildren(
      el('div', 'ff-hud', [btn('ff-b', '✕', close), el('div', 'ff-title', [el('b', '', CARSO ? '⛏️ Caccia al tesoro' : 'Friend Founder'), el('small', '', `Livello ${L}`)]), el('div', 'ff-time', [el('span', '', '⏱ '), el('span', '', fmt(secs))])]),
      el('div', 'ff-who', [face(), el('div', 'ff-who-t', [el('b', '', `Trova ${N} volte ${who.username}`), progress()]), viteEl()]),
      boardEl(),
      el('div', 'ff-modo', [modoBtn('amico', [face(), el('span', '', 'Cerca')]), modoBtn('segna', [el('span', 'ff-xi', CARSO ? '' : '✕', CARSO ? 'ca-sasso' : null), el('span', '', CARSO ? 'Sasso' : 'Segna')]), modoBtn('forse', [el('span', 'ff-xi', CARSO ? '' : '🚩', CARSO ? 'ca-picchetto' : null), el('span', '', CARSO ? 'Picchetto' : 'Forse')])]),
      el('div', 'ff-tools', [btn('ff-tool', '↩️ Annulla', undo, !hist.length), btn('ff-tool', MAXH === Infinity ? '💡 Aiuto' : `💡 Aiuto ${Math.max(0, MAXH - hints)}/${MAXH}`, hint, hints >= MAXH), btn('ff-tool', '❔ Regole', regole)]),
    );
  }
  function progress() { const p = el('div', 'ff-prog'); for (let k = 0; k < N; k++) p.append(el('i', k < trovati() ? 'on' : '')); return p; }
  function viteEl() { const v = el('div', 'ff-vite'); v.title = `${vite} vite`; for (let k = 0; k < VITE; k++) { const c = el('span', 'ff-cuore' + (k < vite ? '' : ' vuoto')); c.innerHTML = CUORE; v.append(c); } return v; }
  function modoBtn(m, kids) { const b = btn('ff-modo-b' + (modo === m ? ' on' : ''), '', () => { modo = m; root.querySelectorAll('.ff-modo-b').forEach((x) => x.classList.toggle('on', x === b)); navigator.vibrate?.(5); }); b.replaceChildren(...kids); return b; }
  function boardEl() {
    const b = el('div', 'ff-board'); b.style.setProperty('--n', N);
    for (let i = 0; i < N * N; i++) {
      const c = el('div', 'ff-c'); c.dataset.i = i; styleCell(c, i); fill(c, i);
      if (won) { const x = i % N, y = (i / N) | 0; c.style.animationDelay = (x + y) * 45 + 'ms'; c.classList.add('win'); }
      b.append(c);
    }
    b.addEventListener('pointerdown', (e) => {
      const c = e.target.closest('.ff-c'); if (!c || won || lost) return; e.preventDefault();
      const i = +c.dataset.i; drag = { start: i, moved: false, mode: modo === 'forse' ? null : grid[i] === 0 ? 'mark' : grid[i] === 1 ? 'erase' : null, seen: new Set([i]) };
      b.setPointerCapture(e.pointerId);
    });
    b.addEventListener('pointermove', (e) => {
      if (!drag?.mode) return; const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('.ff-c'); if (!t) return;
      const i = +t.dataset.i; if (drag.seen.has(i)) return;
      if (!drag.moved) { drag.moved = true; push(); segna(drag.start, drag.mode); }
      drag.seen.add(i); segna(i, drag.mode); navigator.vibrate?.(3);
    });
    b.addEventListener('pointerup', () => { const d = drag; drag = null; if (!d || won || lost) return; if (d.moved) { save(); syncTools(); } else tocca(d.start); });
    b.addEventListener('pointercancel', () => { drag = null; });
    return b;
  }
  // bordi delle zone disegnati con ombre interne: tutte le caselle restano identiche (niente quadrati deformati)
  function styleCell(c, i) {
    if (CARSO) { // ⛏️ zolla del terreno della sua zona; muretti a secco sui confini
      const x = i % N, y = (i / N) | 0, g = G.reg[i], t = g % 10; c.dataset.t = t; c.style.setProperty('--z', CS.BASE[t]);
      c.style.backgroundImage = `var(--tx${t})`; c.style.backgroundPosition = `${(i * 37) % 128}px ${(i * 53) % 128}px`;
      c.style.setProperty('--bt', y > 0 && G.reg[i - N] !== g ? 1 : 0); c.style.setProperty('--bb', y < N - 1 && G.reg[i + N] !== g ? 1 : 0);
      c.style.setProperty('--bl', x > 0 && G.reg[i - 1] !== g ? 1 : 0); c.style.setProperty('--br', x < N - 1 && G.reg[i + 1] !== g ? 1 : 0);
      return;
    }
    const x = i % N, y = (i / N) | 0, g = G.reg[i], w = 'calc(var(--cs) * .07)', sh = [];
    if (y > 0 && G.reg[i - N] !== g) sh.push(`inset 0 ${w} 0 ${LINE}`);
    if (y < N - 1 && G.reg[i + N] !== g) sh.push(`inset 0 calc(-1 * ${w}) 0 ${LINE}`);
    if (x > 0 && G.reg[i - 1] !== g) sh.push(`inset ${w} 0 0 ${LINE}`);
    if (x < N - 1 && G.reg[i + 1] !== g) sh.push(`inset calc(-1 * ${w}) 0 0 ${LINE}`);
    sh.push('inset 0 0 0 .5px rgba(58,44,74,.22)');
    c.style.setProperty('--z', PAL[g % PAL.length]); c.style.boxShadow = sh.join(',');
    const r = '14px'; if (!x && !y) c.style.borderTopLeftRadius = r; if (x === N - 1 && !y) c.style.borderTopRightRadius = r; if (!x && y === N - 1) c.style.borderBottomLeftRadius = r; if (x === N - 1 && y === N - 1) c.style.borderBottomRightRadius = r;
  }
  function fill(c, i) {
    c.replaceChildren();
    if (CARSO) { c.classList.toggle('auto', grid[i] === 3); c.classList.toggle('err', grid[i] === 4); c.classList.toggle('ok', grid[i] === 2);
      if (grid[i] === 1 || grid[i] === 3) c.append(el('span', 'ca-sasso'));
      if (grid[i] === 4) c.append(el('span', 'ca-buca vuota'), el('span', 'ff-x rossa', '✕'));
      if (grid[i] === 2) { const b = el('span', 'ca-buca'); b.append(el('span', 'ca-forziere'), face()); c.append(b); }
      if (grid[i] === 5) c.append(el('span', 'ca-picchetto'));
      return; } c.classList.toggle('auto', grid[i] === 3); c.classList.toggle('err', grid[i] === 4); c.classList.toggle('ok', grid[i] === 2);
    if (grid[i] === 1 || grid[i] === 3) c.append(el('span', 'ff-x', '✕'));
    if (grid[i] === 4) c.append(el('span', 'ff-x rossa', '✕'));
    if (grid[i] === 2) c.append(face());
    if (grid[i] === 5) c.append(el('span', 'ff-flag', '🚩'));
  }
  const cell = (i) => root.querySelector(`.ff-c[data-i="${i}"]`);
  const paint = (i) => { const c = cell(i); if (c) fill(c, i); };
  function segna(i, mode) { if (mode === 'mark' && grid[i] === 0) { grid[i] = 1; if (CARSO) CS.suoni.sasso(); } else if (mode === 'erase' && grid[i] === 1) grid[i] = 0; else return; paint(i); }
  function syncTools() { const u = root.querySelector('.ff-tools .ff-tool'); if (u) u.disabled = !hist.length; }

  // ── mosse ──
  function tocca(i) {
    if (modo === 'forse') { if (![0, 1, 5].includes(grid[i])) return; if (CARSO) CS.suoni.picchetto(); push(); grid[i] = grid[i] === 5 ? 0 : 5; paint(i); navigator.vibrate?.(5); save(); syncTools(); return; }
    if (modo === 'segna') { if (grid[i] > 1 && grid[i] !== 5) return; if (CARSO && grid[i] !== 1) CS.suoni.sasso(); push(); grid[i] = grid[i] === 1 ? 0 : 1; paint(i); navigator.vibrate?.(5); save(); syncTools(); return; }
    if (grid[i] >= 2 && grid[i] !== 5) { const c = cell(i); c?.classList.remove('nudge'); void c?.offsetWidth; c?.classList.add('nudge'); return; }
    if (giusto(i)) trovato(i); else sbagliato(i);
  }
  function escluse(i) { // caselle che non possono più avere l'amico: stessa riga, colonna, zona e vicine
    const x = i % N, y = (i / N) | 0, out = [];
    for (let j = 0; j < N * N; j++) { if (j === i) continue; const xj = j % N, yj = (j / N) | 0;
      if (xj === x || yj === y || G.reg[j] === G.reg[i] || (Math.abs(xj - x) <= 1 && Math.abs(yj - y) <= 1)) out.push(j); }
    return out.sort((a, b) => dist(a, i) - dist(b, i));
  }
  const dist = (a, b) => Math.hypot(a % N - b % N, ((a / N) | 0) - ((b / N) | 0));
  function trovato(i) {
    push(); grid[i] = 2; paint(i); navigator.vibrate?.([12, 30, 18]);
    const c = cell(i); c.classList.add('found'); anello(c);
    if (CARSO) { CS.suoni.pala(); CS.suoni.monete(); zolle(c); }
    escluse(i).forEach((j) => { if (grid[j] === 0 || grid[j] === 1 || grid[j] === 5) { grid[j] = 3; const cj = cell(j); if (cj) { fill(cj, j); cj.style.setProperty('--d', dist(i, j) * 40 + 'ms'); cj.classList.add('sweep'); } } });
    root.querySelector('.ff-prog')?.replaceWith(progress()); syncTools(); save();
    if (trovati() === N) vinto();
  }
  function sbagliato(i) {
    const c = cell(i); if (!c) return;
    // l'amico "sbuca", fa no con la testa e scappa; resta una ✕ rossa e si rompe un cuore
    const f = CARSO ? el('span', 'ca-vipera', '🐍') : face(); f.classList.add('ff-nope'); c.replaceChildren(f, el('span', 'ff-bolla', CARSO ? 'Sss… una vipera!' : 'Non qui!'));
    if (CARSO) { CS.suoni.pala(); CS.suoni.vipera(); }
    c.classList.add('wrong'); root.querySelector('.ff-board')?.classList.add('shake');
    navigator.vibrate?.([40, 40, 60]);
    vite--; grid[i] = 4; save();
    const cuori = root.querySelectorAll('.ff-cuore'), k = cuori[vite];
    if (k) { k.classList.add('rotto'); for (let p = 0; p < 6; p++) { const s = el('span', 'ff-scheggia'); s.style.setProperty('--a', p * 60 + 'deg'); k.append(s); } }
    setTimeout(() => { root.querySelector('.ff-board')?.classList.remove('shake'); c.classList.remove('wrong'); fill(c, i); k?.classList.replace('rotto', 'vuoto'); k?.querySelectorAll('.ff-scheggia').forEach((s) => s.remove()); if (vite <= 0) perso(); }, 900);
  }
  function flashMsg(t) { const m = el('div', 'ff-msg', t); root.append(m); setTimeout(() => m.remove(), 1800); }
  // ⛏️ zolle di terra che volano via quando scavi
  function zolle(c) { for (let k = 0; k < 8; k++) { const z = el('span', 'ca-zolla'); z.style.setProperty('--a', k * 45 + (Math.random() * 20 - 10) + 'deg'); z.style.setProperty('--d', 0.6 + Math.random() * 0.5); c.append(z); setTimeout(() => z.remove(), 750); } }
  function anello(c) { const a = el('span', 'ff-anello'); c.append(a); for (let k = 0; k < 6; k++) { const s = el('span', 'ff-spark', CARSO ? '🪙' : '✦'); s.style.setProperty('--a', k * 60 + 'deg'); c.append(s); setTimeout(() => s.remove(), 700); } setTimeout(() => a.remove(), 700); }
  function push() { hist.push(grid.slice()); if (hist.length > 200) hist.shift(); }
  function undo() { // annulla solo le ✕ e gli amici: gli errori (e le vite perse) restano
    if (!hist.length || won || lost) return; const prev = hist.pop();
    grid = prev.map((v, i) => (grid[i] === 4 ? 4 : v)); draw(); save();
  }
  const MAXH = Date.now() >= Date.parse('2026-12-04T22:30:00+01:00') ? 3 : Infinity; // massimo 3 aiuti per livello
  function hint() {
    if (won || lost) return;
    if (hints >= MAXH) { const b = [...root.querySelectorAll('.ff-tool')].find((x) => x.textContent.includes('Aiuto')); b?.classList.remove('nudge'); void b?.offsetWidth; b?.classList.add('nudge'); flashMsg('Aiuti finiti per questo livello 💡'); return; }
    const free = G.sol.map((col, r) => r * N + col).filter((i) => grid[i] !== 2);
    // preferisco una zona dove hai già sbagliato o la zona più piccola
    free.sort((a, b) => G.reg.filter((g) => g === G.reg[a]).length - G.reg.filter((g) => g === G.reg[b]).length);
    const i = free[0]; hints++;
    const c = cell(i); c?.classList.add('hint'); const t = el('span', 'ff-tip', '💡 Eccolo!'); c?.append(t);
    const hb = [...root.querySelectorAll('.ff-tool')].find((x) => x.textContent.includes('Aiuto')); if (hb && MAXH !== Infinity) { hb.textContent = `💡 Aiuto ${Math.max(0, MAXH - hints)}/${MAXH}`; hb.disabled = hints >= MAXH; }
    setTimeout(() => { c?.classList.remove('hint'); t.remove(); trovato(i); }, 650);
  }

  // ── fine livello ──
  function vinto() {
    won = true; clearInterval(timer); localStorage.removeItem(SAVE);
    setTimeout(() => { draw(); navigator.vibrate?.([20, 50, 20, 50, 60]); coriandoli(); }, 450);
    const stars = Math.max(1, vite - (hints ? 1 : 0));
    onWin?.(L, secs, hints);
    setTimeout(() => {
      const p = el('div', 'ff-over', [el('div', 'ff-card', [el('div', 'ff-stars', '⭐'.repeat(stars) + '☆'.repeat(3 - stars)), el('h2', '', `Livello ${L} completato!`),
        el('div', 'ff-who big', [face()]), el('p', '', `Hai trovato ${who.username} ${N} volte in ${fmt(secs)}${vite < VITE ? `, con ${VITE - vite} error${VITE - vite === 1 ? 'e' : 'i'}` : ' senza errori'}${hints ? ` e ${hints} aiut${hints === 1 ? 'o' : 'i'}` : ''}!`),
        btn('btn block', `▶ Livello ${L + 1}`, () => { p.remove(); setup(L + 1, true); }), btn('btn plain block', 'Esci', close)])]);
      root.append(p);
    }, 1500);
  }
  function perso() {
    lost = true; clearInterval(timer); save();
    const p = el('div', 'ff-over', [el('div', 'ff-card', [el('div', 'ff-broken', '💔'), el('h2', '', 'Vite finite!'),
      el('p', '', `${who.username} si è nascosto troppo bene. Hai trovato ${trovati()} su ${N}: riprova, la griglia è la stessa.`),
      btn('btn block', '🔄 Riprova il livello', () => { p.remove(); localStorage.removeItem(SAVE); setup(L); }), btn('btn plain block', 'Esci', close)])]);
    root.append(p);
  }
  function regole() {
    const p = el('div', 'ff-over', [el('div', 'ff-card ff-reg', [el('h2', '', '❔ Come si gioca'),
      el('p', '', `Devi trovare dove si nasconde ${who.username}: ce n'è uno in ogni riga, uno in ogni colonna e uno in ogni zona colorata.`),
      el('p', '', 'Due non si toccano mai, nemmeno in diagonale.'),
      el('p', '', `Con "Cerca" tocchi una casella: se c'è, lo trovi e le caselle impossibili si segnano da sole. Se sbagli perdi una vita ❤️ (ne hai ${VITE}).`),
      el('p', '', 'Con "Segna" metti le tue ✕ per ragionare. Trascina il dito per segnarne tante.'),
      el('p', '', 'Con "Forse" metti una 🚩 dove pensi che potrebbe essere l\'amico: è solo un promemoria, non costa vite.'),
      btn('btn block', 'Ho capito', () => p.remove())])]);
    p.onclick = (e) => { if (e.target === p) p.remove(); }; root.append(p);
  }
  function coriandoli() {
    for (let k = 0; k < 28; k++) { const s = el('span', 'bo-fly', (CARSO ? ['🪙', '💰', '✨', '🏺', '🪙'] : ['🎉', '✨', '⭐', who.avatar?.length <= 4 ? who.avatar : '😀', '🎊'])[k % 5]); s.style.left = innerWidth / 2 + 'px'; s.style.top = innerHeight * 0.45 + 'px'; s.style.zIndex = 100; s.style.setProperty('--dx', (Math.random() - 0.5) * 360 + 'px'); s.style.setProperty('--dy', -60 - Math.random() * 300 + 'px'); s.style.animationDelay = k * 25 + 'ms'; document.body.append(s); setTimeout(() => s.remove(), 1700); }
  }
  function close() { clearInterval(timer); if (!won) save(); root.remove(); document.body.style.overflow = ''; onClose?.(); }
  function el(tag, cls, kids, cls2) { const e = document.createElement(['b', 'small', 'p', 'h2', 'span', 'i'].includes(tag) ? tag : 'div'); if (cls) e.className = cls; if (cls2) e.classList.add(cls2); if (typeof kids === 'string') e.textContent = kids; else if (kids) e.append(...kids.filter(Boolean)); return e; }
  function btn(cls, txt, fn, dis) { const b = document.createElement('button'); b.className = cls; b.textContent = txt; b.onclick = fn; if (dis) b.disabled = true; return b; }
  setup(L);
  if (!localStorage.getItem('ff-regole-viste')) { localStorage.setItem('ff-regole-viste', '1'); regole(); }
  window.__ff = { get G() { return G; }, get grid() { return grid; }, get vite() { return vite; }, tocca }; // per i test automatici
}

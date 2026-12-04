// 🔎 Friend Founder — rompicapo logico stile "Queens": in ogni livello devi sistemare N copie di un amico
// (scelto a caso tra quelli della cerchia): una per riga, una per colonna, una per zona colorata,
// e due copie non si toccano mai, neanche in diagonale. Tocca una casella: ✕ → amico → vuota.
// Trascina il dito sulle caselle vuote per segnare tante ✕ in un colpo.
import { generate, sizeFor } from './founder-gen.js?v=88';

const PAL = ['#ffd6a5', '#caffbf', '#9bf6ff', '#bdb2ff', '#ffc6ff', '#fdffb6', '#a0c4ff', '#ffadad', '#b9fbc0'];
const FINTI = [
  { id: 'f1', username: 'Bepi', avatar: '🧔', color: '#f6c177' }, { id: 'f2', username: 'Nives', avatar: '👩‍🦰', color: '#f7a8c4' },
  { id: 'f3', username: 'Toni', avatar: '👨‍🍳', color: '#9ad0f5' }, { id: 'f4', username: 'Marisa', avatar: '👵', color: '#c3b1e1' },
  { id: 'f5', username: 'Gigi', avatar: '🤠', color: '#a8e6a1' }, { id: 'f6', username: 'Lola', avatar: '🐶', color: '#ffd89b' },
];
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function startFounder({ level, people, avatarEl, onWin, onClose }) {
  const pool = people?.length ? people : FINTI, SAVE = 'founder-partita';
  let L = level, G, N, grid, hist, who, secs, hints, won, timer, dragMode = null, dragged = new Set();
  const root = document.createElement('div'); root.className = 'ff-root';
  document.body.append(root); document.body.style.overflow = 'hidden';

  function setup(lvl, fresh = false) {
    L = lvl; N = sizeFor(L); G = generate(N, 'founder-' + L);
    let sv = null; try { sv = JSON.parse(localStorage.getItem(SAVE)); } catch {}
    if (!fresh && sv && sv.L === L && sv.grid?.length === N * N) { grid = sv.grid; secs = sv.secs || 0; hints = sv.hints || 0; who = pool.find((p) => p.id === sv.who) || rnd(pool); }
    else { grid = Array(N * N).fill(0); secs = 0; hints = 0; const altri = pool.filter((p) => p.id !== who?.id); who = rnd(altri.length ? altri : pool); }
    hist = []; won = false; draw(); save();
    clearInterval(timer); timer = setInterval(() => { if (!won && !document.hidden) { secs++; const t = root.querySelector('.ff-time'); if (t) t.textContent = '⏱ ' + fmt(secs); if (secs % 5 === 0) save(); } }, 1000);
  }
  const save = () => { try { localStorage.setItem(SAVE, JSON.stringify({ L, grid, secs, hints, who: who.id })); } catch {} };
  const face = (sz) => { const a = avatarEl({ ...who, id: null }, ''); a.classList.add('ff-face'); if (sz) a.style.setProperty('--fs', sz); return a; };

  function conflicts() {
    const bad = new Set(), q = []; grid.forEach((v, i) => v === 2 && q.push(i));
    for (let a = 0; a < q.length; a++) for (let b = a + 1; b < q.length; b++) {
      const i = q[a], j = q[b], xi = i % N, yi = (i / N) | 0, xj = j % N, yj = (j / N) | 0;
      if (xi === xj || yi === yj || G.reg[i] === G.reg[j] || (Math.abs(xi - xj) <= 1 && Math.abs(yi - yj) <= 1)) { bad.add(i); bad.add(j); }
    }
    return bad;
  }
  function draw() {
    const bad = conflicts(), placed = grid.filter((v) => v === 2).length;
    root.replaceChildren(
      el('div', 'ff-hud', [btn('ff-b', '✕', close), el('div', 'ff-title', [el('b', '', 'Friend Founder'), el('small', '', `Livello ${L} · ${N}×${N}`)]), el('div', 'ff-time', '⏱ ' + fmt(secs))]),
      el('div', 'ff-who', [face(), el('div', '', [el('b', '', `Sistema ${N} volte ${who.username}`), el('small', '', `${placed}/${N} sistemati`)])]),
      boardEl(bad),
      el('p', 'ff-rules', `Una per riga, una per colonna e una per colore. Non possono toccarsi, nemmeno in diagonale. Tocca una casella: ✕ → ${who.username} → vuota. Trascina per segnare tante ✕.`),
      el('div', 'ff-tools', [btn('ff-tool', '↩️ Annulla', undo, !hist.length), btn('ff-tool', '💡 Aiuto', hint), btn('ff-tool', '🔄 Ricomincia', () => { if (!grid.some((v) => v)) return; push(); grid.fill(0); draw(); save(); })]),
    );
  }
  function boardEl(bad) {
    const b = el('div', 'ff-board'); b.style.setProperty('--n', N);
    for (let i = 0; i < N * N; i++) {
      const x = i % N, y = (i / N) | 0, g = G.reg[i], c = el('div', 'ff-c');
      c.style.background = PAL[g % PAL.length]; c.dataset.i = i;
      if (y === 0 || G.reg[i - N] !== g) c.classList.add('bt'); if (x === 0 || G.reg[i - 1] !== g) c.classList.add('bl');
      if (y === N - 1 || G.reg[i + N] !== g) c.classList.add('bb'); if (x === N - 1 || G.reg[i + 1] !== g) c.classList.add('br');
      if (grid[i] === 1) c.append(el('span', 'ff-x', '✕'));
      if (grid[i] === 2) { c.append(face()); if (bad.has(i)) c.classList.add('bad'); }
      if (won) c.style.animationDelay = (x + y) * 45 + 'ms', c.classList.add('win');
      b.append(c);
    }
    b.addEventListener('pointerdown', (e) => {
      const c = e.target.closest('.ff-c'); if (!c || won) return; e.preventDefault();
      const i = +c.dataset.i; dragMode = grid[i] === 0 ? 'mark' : grid[i] === 1 ? 'erase' : null; dragged = new Set([i]); b.setPointerCapture(e.pointerId);
      b.dataset.start = i; b.dataset.moved = '';
    });
    b.addEventListener('pointermove', (e) => {
      if (!dragMode || won) return; const t = document.elementFromPoint(e.clientX, e.clientY)?.closest('.ff-c'); if (!t) return;
      const i = +t.dataset.i; if (dragged.has(i)) return;
      if (!b.dataset.moved) { b.dataset.moved = '1'; push(); const s = +b.dataset.start; if (dragMode === 'mark' && grid[s] === 0) grid[s] = 1; else if (dragMode === 'erase' && grid[s] === 1) grid[s] = 0; paint(s); }
      dragged.add(i); if (dragMode === 'mark' && grid[i] === 0) grid[i] = 1; else if (dragMode === 'erase' && grid[i] === 1) grid[i] = 0; paint(i); navigator.vibrate?.(3);
    });
    const end = (e) => {
      if (won) return; const moved = b.dataset.moved; const s = +b.dataset.start; dragMode = null;
      if (!moved && b.dataset.start !== '') { push(); grid[s] = (grid[s] + 1) % 3; navigator.vibrate?.(grid[s] === 2 ? 12 : 5); after(); }
      else if (moved) { save(); }
      b.dataset.start = '';
    };
    b.addEventListener('pointerup', end); b.addEventListener('pointercancel', () => { dragMode = null; b.dataset.start = ''; });
    return b;
  }
  function paint(i) { const c = root.querySelector(`.ff-c[data-i="${i}"]`); if (!c) return; c.replaceChildren(); if (grid[i] === 1) c.append(el('span', 'ff-x', '✕')); if (grid[i] === 2) c.append(face()); }
  function after() { draw(); save(); check(); }
  function push() { hist.push(grid.slice()); if (hist.length > 200) hist.shift(); }
  function undo() { if (!hist.length) return; grid = hist.pop(); draw(); save(); }
  function hint() {
    if (won) return;
    // prima tolgo un amico messo male, poi metto quello giusto in una zona vuota
    const wrong = grid.findIndex((v, i) => v === 2 && G.sol[(i / N) | 0] !== i % N);
    push(); hints++;
    if (wrong >= 0) { grid[wrong] = 1; flash(wrong, 'Qui non va 🙈'); after(); return; }
    const free = G.sol.map((c, r) => r * N + c).filter((i) => grid[i] !== 2);
    const i = free[Math.floor(Math.random() * free.length)]; grid[i] = 2; after(); flash(i, '💡');
  }
  function flash(i, txt) { const c = root.querySelector(`.ff-c[data-i="${i}"]`); if (!c) return; c.classList.add('hint'); const t = el('span', 'ff-tip', txt); c.append(t); setTimeout(() => { c.classList.remove('hint'); t.remove(); }, 1400); }
  function check() {
    const q = grid.map((v, i) => (v === 2 ? i : -1)).filter((i) => i >= 0);
    if (q.length !== N || conflicts().size) return;
    won = true; clearInterval(timer); localStorage.removeItem(SAVE); draw(); navigator.vibrate?.([20, 50, 20, 50, 60]);
    for (let k = 0; k < 28; k++) { const s = el('span', 'bo-fly', ['🎉', '✨', '⭐', who.avatar || '😀', '🎊'][k % 5]); s.style.left = innerWidth / 2 + 'px'; s.style.top = innerHeight * 0.45 + 'px'; s.style.zIndex = 100; s.style.setProperty('--dx', (Math.random() - 0.5) * 360 + 'px'); s.style.setProperty('--dy', -60 - Math.random() * 300 + 'px'); s.style.animationDelay = k * 25 + 'ms'; document.body.append(s); setTimeout(() => s.remove(), 1700); }
    const stars = hints ? 1 : secs <= N * 12 ? 3 : 2;
    onWin?.(L, secs, hints);
    setTimeout(() => {
      const p = el('div', 'ff-over', [el('div', 'ff-card', [el('div', 'ff-stars', '⭐'.repeat(stars) + '☆'.repeat(3 - stars)), el('h2', '', `Livello ${L} completato!`),
        el('div', 'ff-who big', [face('64px')]), el('p', '', `${N} ${who.username} sistemati in ${fmt(secs)}${hints ? ` con ${hints} aiut${hints === 1 ? 'o' : 'i'}` : ' senza aiuti'}!`),
        btn('btn block', `▶ Livello ${L + 1}`, () => { p.remove(); setup(L + 1, true); }), btn('btn plain block', 'Esci', close)])]);
      root.append(p);
    }, 1100);
  }
  function close() { clearInterval(timer); save(); root.remove(); document.body.style.overflow = ''; onClose?.(); }
  function el(tag, cls, kids) { const e = document.createElement(tag === 'b' || tag === 'small' || tag === 'p' || tag === 'h2' || tag === 'span' ? tag : 'div'); if (cls) e.className = cls; if (typeof kids === 'string') e.textContent = kids; else if (kids) e.append(...kids.filter(Boolean)); return e; }
  function btn(cls, txt, fn, dis) { const b = document.createElement('button'); b.className = cls; b.textContent = txt; b.onclick = fn; if (dis) b.disabled = true; return b; }
  setup(L);
  window.__ff = { get G() { return G; }, get grid() { return grid; } }; // per i test automatici
}

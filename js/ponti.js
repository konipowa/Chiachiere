// 🌉 Ponti (Hashi) di Chiacchiere: collega le isole con ponti (1 o 2) finché ogni isola ha il suo numero,
// senza incroci e con tutte le isole collegate tra loro. Schemi generati, ponte del giorno e sfide in chat.
let D;
export function initPonti(deps) { D = deps; }
const fill = (el, ...kids) => el.replaceChildren(...kids.flat(Infinity).filter((k) => k != null && k !== false));
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function rng(seed) { let s = seed | 0; return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const LIVELLI = {
  facile: { l: '🙂 Facile', n: 7, isole: 10 }, medio: { l: '😎 Medio', n: 9, isole: 16 },
  difficile: { l: '🤓 Difficile', n: 11, isole: 24 }, esperto: { l: '🧠 Esperto', n: 13, isole: 34 },
};
const AIUTO_SEC = 30;
const DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]];

/* =============== GENERATORE =============== */
export function generate(seed, level = 'medio') {
  const L = LIVELLI[level] || LIVELLI.medio, N = L.n, rand = rng(seed);
  for (let tentativo = 0; tentativo < 40; tentativo++) {
    const grid = Array.from({ length: N }, () => new Array(N).fill(0)); // 0 vuoto, 1 isola, 2 ponte orizz., 3 ponte vert.
    const isl = [], bridges = []; // bridges: [a, b, n]
    const at = new Map();
    const add = (r, c) => { grid[r][c] = 1; at.set(r * N + c, isl.length); isl.push([r, c]); };
    add(Math.floor(rand() * N), Math.floor(rand() * N));
    const free = (r, c) => r >= 0 && c >= 0 && r < N && c < N && grid[r][c] === 0;
    const lonely = (r, c) => DIRS.every(([dr, dc]) => { const rr = r + dr, cc = c + dc; return rr < 0 || cc < 0 || rr >= N || cc >= N || grid[rr][cc] !== 1; });
    let guard = 0;
    while (isl.length < L.isole && guard++ < 4000) {
      const i = Math.floor(rand() * isl.length), [r, c] = isl[i], [dr, dc] = DIRS[Math.floor(rand() * 4)];
      const len = 2 + Math.floor(rand() * Math.max(1, Math.min(5, N / 2)));
      let ok = true;
      for (let k = 1; k < len; k++) if (!free(r + dr * k, c + dc * k)) { ok = false; break; }
      const tr = r + dr * len, tc = c + dc * len;
      if (!ok || !free(tr, tc) || !lonely(tr, tc)) continue;
      for (let k = 1; k < len; k++) grid[r + dr * k][c + dc * k] = dr ? 3 : 2;
      add(tr, tc);
      bridges.push([i, isl.length - 1, rand() < 0.35 ? 2 : 1]);
    }
    if (isl.length < L.isole * 0.8) continue;
    // qualche ponte in più tra isole che si vedono, per creare giri
    for (let i = 0; i < isl.length; i++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
      const [r, c] = isl[i]; let k = 1;
      while (free(r + dr * k, c + dc * k)) k++;
      const rr = r + dr * k, cc = c + dc * k;
      if (k > 1 && rr < N && cc < N && grid[rr][cc] === 1 && rand() < 0.3) {
        const j = at.get(rr * N + cc);
        if (bridges.some(([a, b]) => (a === i && b === j) || (a === j && b === i))) continue;
        for (let s = 1; s < k; s++) grid[r + dr * s][c + dc * s] = dr ? 3 : 2;
        bridges.push([i, j, rand() < 0.3 ? 2 : 1]);
      }
    }
    const num = isl.map(() => 0);
    for (const [a, b, n] of bridges) { num[a] += n; num[b] += n; }
    return { N, isl: isl.map(([r, c], i) => [r, c, num[i]]), sol: bridges };
  }
  throw new Error('generazione fallita');
}
const dayHash = (day) => { let h = 11; for (const ch of day) h = (h * 33 + ch.charCodeAt(0)) | 0; return h; };

/* =============== MENU =============== */
export function openPontiMenu() {
  let level = 'medio';
  const lv = D.h('div', { class: 'row wrap', style: 'gap:6px;margin:8px 0' });
  const drawLv = () => fill(lv, Object.entries(LIVELLI).map(([k, v]) => D.h('button', { class: 'chip' + (level === k ? ' on' : ''), onclick: () => { level = k; drawLv(); } }, v.l)));
  drawLv();
  const saved = loadSave('libero');
  D.openSheet(D.h('div', {}, D.h('div', { class: 'row' }, D.h('h2', { style: 'margin:0;flex:1' }, '🌉 Ponti'), D.h('button', { class: 'btn plain', onclick: D.closeSheet }, '✕')),
    D.h('details', { class: 'card', style: 'margin-top:10px' }, D.h('summary', { style: 'font-weight:800' }, '📖 Come si gioca'),
      D.h('p', { class: 'small' }, 'Ogni isola ha un numero: è quanti ponti devono partire da lei. Collega le isole in orizzontale o in verticale, con 1 o 2 ponti. I ponti non si incrociano e alla fine tutte le isole devono essere collegate tra loro.'),
      D.h('p', { class: 'small' }, '👆 Tocca un\'isola e poi un\'altra sulla stessa riga o colonna: 1 ponte, tocca di nuovo: 2 ponti, ancora: nessuno. Puoi anche toccare direttamente un ponte.')),
    D.h('button', { class: 'card game-card', style: 'width:100%;text-align:left', onclick: () => { D.closeSheet(); openPontiDaily(); } },
      D.h('div', { class: 'gico' }, '📅'), D.h('div', { style: 'flex:1' }, D.h('b', {}, 'Ponti del giorno'), D.h('div', { class: 'small muted' }, 'Livello medio, uguale per tutti: classifica nelle Sfide di oggi'))),
    saved ? D.h('button', { class: 'btn ghost block', onclick: () => { D.closeSheet(); play(saved.spec, saved); } }, `▶️ Riprendi la partita (${LIVELLI[saved.spec.level]?.l || ''})`) : null,
    D.h('div', { class: 'card' }, D.h('b', {}, 'Nuovo schema'), lv,
      D.h('div', { class: 'row', style: 'gap:8px' },
        D.h('button', { class: 'btn ghost', style: 'flex:1', onclick: () => { D.closeSheet(); play({ seed: Math.floor(Math.random() * 2e9), level, key: 'libero' }); } }, '▶️ Gioca'),
        D.h('button', { class: 'btn', style: 'flex:1', onclick: () => challenge(level) }, '⚔️ Sfida la cerchia')))));
}
async function challenge(level) {
  const ponti = { seed: Math.floor(Math.random() * 2e9), level };
  const { data, error } = await D.sb.from('messages').insert({ circle_id: D.S.circleId, user_id: D.S.me.id, body: `🌉 Ponti ${LIVELLI[level].l.split(' ')[1].toLowerCase()}: chi lo risolve prima?`, ponti }).select().single();
  if (error) return D.toast(D.errMsg(error));
  D.closeSheet(); D.toast('Sfida in chat! Ora tocca a te 🌉');
  play({ ...ponti, msgId: data.id, key: 'sfida-' + data.id });
}
export async function openPontiDaily() {
  const day = D.todayRome();
  const { data: done } = await D.sb.from('game_scores').select('score').eq('user_id', D.S.me.id).eq('game', 'ponti').eq('day', day).maybeSingle();
  const key = 'giorno-' + day;
  play({ seed: dayHash(day), level: 'medio', daily: day, already: done?.score, key }, loadSave(key));
}

/* =============== SCHEDA IN CHAT =============== */
const cards = new Map();
export function pontiChatCard(m) {
  const box = D.h('div', { class: 'chess-card' });
  if (!cards.has(m.id)) cards.set(m.id, new Set());
  cards.get(m.id).add(box); fillCard(box, m);
  return box;
}
function miniSvg(p) {
  const s = 108 / p.N, ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 108 108'); svg.setAttribute('class', 'pt-mini');
  for (const [r, c, n] of p.isl) {
    const ci = document.createElementNS(ns, 'circle'); ci.setAttribute('cx', (c + 0.5) * s); ci.setAttribute('cy', (r + 0.5) * s); ci.setAttribute('r', s * 0.42); ci.setAttribute('fill', '#6cc35a'); ci.setAttribute('stroke', '#f1d48e'); ci.setAttribute('stroke-width', 1.6);
    const tx = document.createElementNS(ns, 'text'); tx.setAttribute('x', (c + 0.5) * s); tx.setAttribute('y', (r + 0.5) * s + s * 0.18); tx.setAttribute('text-anchor', 'middle'); tx.setAttribute('font-size', s * 0.55); tx.setAttribute('font-weight', 800); tx.setAttribute('fill', '#fff'); tx.textContent = n;
    svg.append(ci, tx);
  }
  return svg;
}
async function fillCard(box, m) {
  const pz = m.ponti;
  const { data } = await D.sb.from('puzzle_results').select('user_id,secs').eq('msg_id', m.id).order('secs').limit(20);
  const res = data || [], mine = res.find((x) => x.user_id === D.S.me.id);
  fill(box, D.h('div', { class: 'cc-head' }, D.h('b', {}, '🌉 Ponti'), D.h('span', { class: 'muted small' }, LIVELLI[pz.level]?.l)),
    D.h('div', { class: 'pool-card-body' }, miniSvg(generate(pz.seed, pz.level)),
      D.h('div', { class: 'cc-side' }, res.length ? res.slice(0, 3).map((x, i) => D.h('div', { class: 'small' }, `${['🥇', '🥈', '🥉'][i]} ${D.person(x.user_id).username} · ${fmt(x.secs)}`))
        : D.h('div', { class: 'small muted' }, 'Nessuno l\'ha ancora risolto: sii il primo!'),
        res.length > 3 ? D.h('div', { class: 'small muted' }, `e altri ${res.length - 3}`) : null)),
    D.h('button', { class: 'btn small ' + (mine ? 'ghost' : ''), style: 'margin-top:8px', onclick: () => { const key = 'sfida-' + m.id; play({ ...pz, msgId: m.id, already: mine?.secs, key }, loadSave(key)); } },
      mine ? `🔁 Rigioca (il tuo: ${fmt(mine.secs)})` : '🌉 Gioca'));
}
export function refreshPonti(msgId) {
  const set = cards.get(msgId); if (!set) return;
  for (const el of [...set]) { if (!el.isConnected) { set.delete(el); continue; } D.sb.from('messages').select('*').eq('id', msgId).maybeSingle().then(({ data }) => data && fillCard(el, data)); }
}

/* =============== SALVATAGGI =============== */
function loadSave(key) { try { const s = JSON.parse(localStorage.getItem('ponti-' + key)); return s && !s.done ? s : null; } catch { return null; } }
function writeSave(key, data) { try { localStorage.setItem('ponti-' + key, JSON.stringify(data)); } catch {} }

/* =============== IL GIOCO =============== */
let view = null;
function play(spec, saved = null) {
  closeView();
  const root = D.h('div', { class: 'chess-root pt-root' });
  document.body.append(root); document.body.style.overflow = 'hidden';
  const P = generate(spec.seed, spec.level), N = P.N, isl = P.isl;
  const idx = new Map(isl.map(([r, c], i) => [r * N + c, i]));
  let br = new Map(saved?.br || []); // "a-b" (a<b) -> 1|2
  let sel = -1, elapsed = saved?.elapsed || 0, penalty = saved?.penalty || 0, hints = saved?.hints || 0, done = false;
  const undo = [];
  const key = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const timerEl = D.h('b', { class: 'pz-timer' }, fmt(elapsed));
  const info = D.h('div', { class: 'sd-info' }), tools = D.h('div', { class: 'sd-tools' });
  const ns = 'http://www.w3.org/2000/svg', svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `0 0 ${N * 10} ${N * 10}`); svg.setAttribute('class', 'pt-board');
  fill(root, D.h('div', { class: 'cg-top' }, D.h('button', { class: 'topo-x', 'aria-label': 'Chiudi', onclick: closeView }, '✕'),
    D.h('div', { class: 'cg-title' }, D.h('b', {}, spec.daily ? '🌉 Ponti del giorno' : '🌉 Ponti'), D.h('span', {}, LIVELLI[spec.level]?.l)),
    D.h('div', { class: 'pz-score' }, timerEl)),
    D.h('div', { class: 'pt-main' }, info, D.h('div', { class: 'pt-wrap' }, svg), tools));
  const save = () => writeSave(spec.key, { spec, br: [...br], elapsed, penalty, hints, done });

  // isola più vicina in una direzione
  function neighbor(i, dr, dc) {
    let [r, c] = isl[i]; r += dr; c += dc;
    while (r >= 0 && c >= 0 && r < N && c < N) { const j = idx.get(r * N + c); if (j != null) return j; r += dr; c += dc; }
    return -1;
  }
  const seg = (a, b) => { const [r1, c1] = isl[a], [r2, c2] = isl[b]; return r1 === r2 ? { h: true, r: r1, a: Math.min(c1, c2), b: Math.max(c1, c2) } : { h: false, c: c1, a: Math.min(r1, r2), b: Math.max(r1, r2) }; };
  function crosses(a, b) {
    const s = seg(a, b);
    for (const [k, n] of br) {
      if (!n) continue;
      const [x, y] = k.split('-').map(Number); if ((x === a && y === b) || (x === b && y === a)) continue;
      const t = seg(x, y);
      if (s.h === t.h) continue;
      const H = s.h ? s : t, V = s.h ? t : s;
      if (V.c > H.a && V.c < H.b && H.r > V.a && H.r < V.b) return true;
    }
    return false;
  }
  function cycle(a, b) {
    if (done) return;
    const [r1, c1] = isl[a], [r2, c2] = isl[b];
    if (r1 !== r2 && c1 !== c2) return D.toast('Solo in orizzontale o in verticale');
    const dr = Math.sign(r2 - r1), dc = Math.sign(c2 - c1);
    if (neighbor(a, dr, dc) !== b) return D.toast('C\'è un\'altra isola in mezzo');
    const k = key(a, b), cur = br.get(k) || 0, nx = (cur + 1) % 3;
    if (nx > 0 && cur === 0 && crosses(a, b)) { navigator.vibrate?.([20, 30, 20]); return D.toast('I ponti non si possono incrociare'); }
    undo.push([k, cur]);
    if (nx) br.set(k, nx); else br.delete(k);
    navigator.vibrate?.(8); save(); draw(); check();
  }
  const countOf = (i) => { let s = 0; for (const [k, n] of br) { const [a, b] = k.split('-').map(Number); if (a === i || b === i) s += n; } return s; };
  function connected() {
    const adj = isl.map(() => []);
    for (const [k] of br) { const [a, b] = k.split('-').map(Number); adj[a].push(b); adj[b].push(a); }
    const seen = new Set([0]), st = [0];
    while (st.length) { const x = st.pop(); for (const y of adj[x]) if (!seen.has(y)) { seen.add(y); st.push(y); } }
    return seen.size === isl.length;
  }
  function check() {
    if (isl.some(([, , n], i) => countOf(i) !== n)) return;
    if (!connected()) return D.toast('Tutti i numeri giusti… ma le isole devono essere tutte collegate tra loro!', 3500);
    done = true; clearInterval(tick); save(); finish();
  }
  function hint() {
    if (done) return;
    // un ponte della soluzione che manca o è diverso
    const wrong = P.sol.find(([a, b, n]) => (br.get(key(a, b)) || 0) !== n);
    if (!wrong) {
      const extra = [...br.keys()].find((k) => !P.sol.some(([a, b]) => key(a, b) === k));
      if (extra) { undo.push([extra, br.get(extra)]); br.delete(extra); D.toast('💡 Tolto un ponte di troppo'); }
    } else {
      const [a, b, n] = wrong, k = key(a, b);
      // se incrocia qualcosa, togli prima i ponti che lo bloccano
      for (const [kk] of [...br]) { const [x, y] = kk.split('-').map(Number); const t = seg(x, y), s = seg(a, b);
        if (s.h !== t.h) { const H = s.h ? s : t, V = s.h ? t : s; if (V.c > H.a && V.c < H.b && H.r > V.a && H.r < V.b) br.delete(kk); } }
      undo.push([k, br.get(k) || 0]); br.set(k, n); sel = -1;
    }
    hints++; penalty += AIUTO_SEC; D.toast(`💡 Aiuto: +${AIUTO_SEC} secondi`); save(); draw(); check();
  }
  function defs() {
    const d = document.createElementNS(ns, 'defs');
    d.innerHTML = `
      <radialGradient id="pt-sand" cx="40%" cy="35%" r="70%"><stop offset="0" stop-color="#fff1c4"/><stop offset="1" stop-color="#e8c47c"/></radialGradient>
      <radialGradient id="pt-grass" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="#8ed96b"/><stop offset="1" stop-color="#3f9a45"/></radialGradient>
      <radialGradient id="pt-done" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="#ffe27a"/><stop offset="1" stop-color="#e0a92a"/></radialGradient>
      <radialGradient id="pt-red" cx="40%" cy="30%" r="75%"><stop offset="0" stop-color="#ff9a8a"/><stop offset="1" stop-color="#d0463a"/></radialGradient>
      <pattern id="pt-wood-h" width="1.6" height="10" patternUnits="userSpaceOnUse"><rect width="1.6" height="10" fill="#b97a43"/><rect width="1.25" height="10" fill="#d49a5c"/><rect x="0.15" width="0.4" height="10" fill="#e6b47a" opacity=".6"/></pattern>
      <pattern id="pt-wood-v" width="10" height="1.6" patternUnits="userSpaceOnUse"><rect width="10" height="1.6" fill="#b97a43"/><rect width="10" height="1.25" fill="#d49a5c"/><rect y="0.15" width="10" height="0.4" fill="#e6b47a" opacity=".6"/></pattern>`;
    return d;
  }
  function draw() {
    const S = 10, ctr = (i) => [(isl[i][1] + 0.5) * S, (isl[i][0] + 0.5) * S];
    const el = (t, a, ...ch) => { const e = document.createElementNS(ns, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); e.append(...ch); return e; };
    const kids = [defs()];
    // mare: onde leggere, sempre uguali per lo stesso schema
    let rnd = (spec.seed || 7) % 9973 + 11; const r01 = () => ((rnd = (rnd * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < N * 1.6; k++) { const x = r01() * N * S, y = r01() * N * S;
      kids.push(el('path', { d: `M${x} ${y} q1.2 -1 2.4 0 t2.4 0`, fill: 'none', stroke: '#ffffff', 'stroke-width': 0.35, 'stroke-linecap': 'round', opacity: 0.35 })); }
    for (const [k, n] of br) {
      const [a, b] = k.split('-').map(Number), [x1, y1] = ctr(a), [x2, y2] = ctr(b), hz = y1 === y2;
      const g = el('g', { class: 'pt-br' }), w = n === 2 ? 1.5 : 2.1;
      for (const o of n === 2 ? [-1.25, 1.25] : [0]) {
        const x = Math.min(x1, x2) + (hz ? 0 : o) - (hz ? 0 : w / 2), y = Math.min(y1, y2) + (hz ? o : 0) - (hz ? w / 2 : 0);
        const L = hz ? Math.abs(x2 - x1) : Math.abs(y2 - y1), rw = hz ? L : w, rh = hz ? w : L;
        g.append(el('rect', { x: x + (hz ? 0 : 0.35), y: y + (hz ? 0.35 : 0), width: rw, height: rh, fill: 'rgba(8,50,80,.25)' }), // ombra sull'acqua
          el('rect', { x, y, width: rw, height: rh, fill: `url(#pt-wood-${hz ? 'h' : 'v'})` }),
          el('line', hz ? { x1: x, y1: y, x2: x + L, y2: y } : { x1: x, y1: y, x2: x, y2: y + L }, ),
          el('line', hz ? { x1: x, y1: y + w, x2: x + L, y2: y + w } : { x1: x + w, y1: y, x2: x + w, y2: y + L }));
      }
      g.querySelectorAll('line').forEach((l) => { l.setAttribute('stroke', '#5b3a1e'); l.setAttribute('stroke-width', 0.28); });
      const hit = el('line', { x1, y1, x2, y2, stroke: 'transparent', 'stroke-width': 5 });
      hit.addEventListener('click', () => cycle(a, b));
      g.append(hit); kids.push(g);
    }
    if (sel >= 0) for (const [dr, dc] of DIRS) { const j = neighbor(sel, dr, dc); if (j >= 0) { const [x1, y1] = ctr(sel), [x2, y2] = ctr(j); kids.push(el('line', { x1, y1, x2, y2, stroke: '#fff6c9', 'stroke-width': 0.7, 'stroke-dasharray': '1.4 1.2', 'stroke-linecap': 'round', class: 'pt-guide' })); } }
    isl.forEach(([, , n], i) => {
      const [x, y] = ctr(i), cnt = countOf(i), ok = cnt === n, over = cnt > n, me = i === sel;
      const g = el('g', { class: 'pt-isl' + (me ? ' sel' : '') + (ok ? ' ok' : '') });
      if (me) g.append(el('circle', { cx: x, cy: y, r: 4.9, fill: 'none', stroke: '#ffd54a', 'stroke-width': 0.8, class: 'pt-ring' }));
      g.append(el('ellipse', { cx: x + 0.5, cy: y + 0.9, rx: 4.3, ry: 4, fill: 'rgba(8,50,80,.32)' }),
        el('circle', { cx: x, cy: y, r: 4.25, fill: 'url(#pt-sand)', stroke: '#c9a25a', 'stroke-width': 0.3 }),
        el('circle', { cx: x, cy: y - 0.25, r: 3.35, fill: `url(#pt-${over ? 'red' : ok ? 'done' : 'grass'})` }),
        el('ellipse', { cx: x - 1.1, cy: y - 1.6, rx: 1.5, ry: 0.7, fill: '#fff', opacity: 0.28 }));
      const t = el('text', { x, y: y + 1.35, 'text-anchor': 'middle', 'font-size': 4.1, 'font-weight': 900, fill: '#fff', stroke: over ? '#7a1f1f' : ok ? '#8a6a12' : '#1d5a2c', 'stroke-width': 0.9, 'paint-order': 'stroke', 'font-family': 'system-ui, sans-serif' });
      t.textContent = n; g.append(t);
      if (ok) g.append(el('circle', { cx: x + 2.9, cy: y - 2.9, r: 1.15, fill: '#2e9e5b', stroke: '#fff', 'stroke-width': 0.35 }), el('path', { d: `M${x + 2.35} ${y - 2.9} l0.45 0.45 l0.8 -0.85`, fill: 'none', stroke: '#fff', 'stroke-width': 0.35, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      g.append(el('circle', { cx: x, cy: y, r: 5, fill: 'transparent' }));
      g.addEventListener('click', () => {
        if (sel === -1) { sel = i; draw(); return; }
        if (sel === i) { sel = -1; draw(); return; }
        const a = sel; sel = -1; cycle(a, i); draw();
      });
      kids.push(g);
    });
    svg.replaceChildren(...kids);
    const ok = isl.filter(([, , n], i) => countOf(i) === n).length;
    info.textContent = done ? '🎉 Risolto!' : `Isole a posto: ${ok}/${isl.length}${hints ? ` · 💡 ${hints}` : ''}${penalty ? ` · +${penalty}s` : ''}`;
    fill(tools,
      D.h('button', { class: 'sd-tool', onclick: () => { const u = undo.pop(); if (!u) return; if (u[1]) br.set(u[0], u[1]); else br.delete(u[0]); sel = -1; save(); draw(); } }, '↶', D.h('span', {}, 'Annulla')),
      D.h('button', { class: 'sd-tool', onclick: async () => { if (!br.size || !(await D.askConfirm('Ricominciare?', 'Si tolgono tutti i ponti (il tempo continua).', 'Sì'))) return; br = new Map(); undo.length = 0; sel = -1; save(); draw(); } }, '🧹', D.h('span', {}, 'Ricomincia')),
      D.h('button', { class: 'sd-tool', onclick: hint }, '💡', D.h('span', {}, 'Aiuto')));
  }
  let last = Date.now();
  const tick = setInterval(() => {
    if (done || document.visibilityState !== 'visible') { last = Date.now(); return; }
    elapsed += (Date.now() - last) / 1000; last = Date.now();
    timerEl.textContent = fmt(Math.floor(elapsed + penalty));
    if (Math.floor(elapsed) % 5 === 0) save();
  }, 500);
  async function finish() {
    const secs = Math.max(1, Math.round(elapsed + penalty));
    timerEl.textContent = fmt(secs); draw(); svg.classList.add('win');
    let note = '';
    if (spec.daily) {
      if (spec.already == null) { await D.saveScore('ponti', secs, { aiuti: hints }); note = 'Tempo salvato nelle Sfide di oggi! 🏆'; }
      else note = `Per la classifica vale il primo tentativo (${fmt(spec.already)})`;
    } else if (spec.msgId) {
      if (spec.already == null) { const { error } = await D.sb.from('puzzle_results').insert({ msg_id: spec.msgId, user_id: D.S.me.id, secs }); note = error ? D.errMsg(error) : 'Tempo salvato nella sfida in chat! 🏆'; }
      else note = `In classifica resta il tuo primo tempo (${fmt(spec.already)})`;
    }
    setTimeout(() => D.openSheet(D.h('div', { class: 'center' }, D.h('div', { style: 'font-size:3rem' }, '🌉'), D.h('h2', { style: 'margin:4px 0' }, 'Tutte le isole collegate!'),
      D.h('p', {}, `${LIVELLI[spec.level]?.l} in `, D.h('b', {}, fmt(secs)), hints ? ` (con ${hints} aiuti)` : ''), note ? D.h('p', { class: 'muted small' }, note) : null,
      D.h('button', { class: 'btn block', onclick: () => { D.closeSheet(); closeView(); openPontiMenu(); } }, '🌉 Un altro schema'),
      D.h('button', { class: 'btn plain block', style: 'margin-top:6px', onclick: D.closeSheet }, 'Chiudi'))), 700);
  }
  view = { root, stop: () => { clearInterval(tick); if (!done) save(); } };
  draw();
  if (spec.already != null && !saved) D.toast(spec.daily ? 'L\'hai già fatto oggi: questo giro non conta per la classifica' : 'Rigiochi: in classifica resta il primo tempo', 3500);
}
function closeView() {
  if (!view) return;
  view.stop(); view.root.remove(); view = null; document.body.style.overflow = '';
}

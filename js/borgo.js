// 🏘️ Borgo Chiacchiere 3D: ognuno ha UN solo rione, lo stesso in tutte le chat, fatto di lotti 3×3 che si comprano
// uno alla volta attaccati agli altri (come un puzzle, fino a 4×4 lotti). Ogni chat è una piazza: lì attorno compaiono
// i rioni dei suoi membri, con il cantiere comune, i monumenti, il mercato tra amici e gli ordini del giorno.
// Tutti i calcoli (monete, produzione, tempi) sono sul server: qui si disegna e basta.
let D = null, THREE = null;
const fill = (el, ...k) => el.replaceChildren(...k.flat().filter((x) => x != null && x !== false));
const GOODS = { pane: { ico: '🥖', name: 'pane', col: '#e8b86d' }, caffe: { ico: '☕', name: 'caffè', col: '#8d5a3b' }, pesce: { ico: '🐟', name: 'pesce', col: '#4a90c8' },
  vino: { ico: '🍷', name: 'vino', col: '#8e2a4a' }, fiori: { ico: '💐', name: 'fiori', col: '#e86fb4' }, formaggio: { ico: '🧀', name: 'formaggio', col: '#f2c94c' } };
const BASE = { pane: 2, caffe: 3, pesce: 4, vino: 5, fiori: 3, formaggio: 4 };
// specchio del catalogo sul server (borgo_catalog): serve solo per mostrare prezzi e tempi
const CAT = {
  forno: { name: 'Forno', ico: '🥖', good: 'pane', cost: 150, secs: 120, wall: '#f3dcb2' },
  torrefazione: { name: 'Torrefazione', ico: '☕', good: 'caffe', cost: 150, secs: 120, wall: '#e9cfb4' },
  pescheria: { name: 'Pescheria', ico: '🐟', good: 'pesce', cost: 180, secs: 150, wall: '#d6e6ef' },
  cantina: { name: 'Cantina', ico: '🍷', good: 'vino', cost: 220, secs: 180, wall: '#ead2c6' },
  fioraio: { name: 'Fioraio', ico: '💐', good: 'fiori', cost: 160, secs: 120, wall: '#f6dde8' },
  caseificio: { name: 'Caseificio', ico: '🧀', good: 'formaggio', cost: 200, secs: 150, wall: '#f6ecc4' },
  casa: { name: 'Casa', ico: '🏠', cost: 80, secs: 60, max: 5, desc: '+5% di produzione a tutte le tue botteghe per ogni livello' },
  albero: { name: 'Albero', ico: '🌳', cost: 10, decor: 1 }, lampione: { name: 'Lampione', ico: '🏮', cost: 15, decor: 1 },
  panchina: { name: 'Panchina', ico: '🪑', cost: 15, decor: 1 }, aiuola: { name: 'Aiuola', ico: '🌷', cost: 20, decor: 1 },
  fontanella: { name: 'Fontanella', ico: '⛲', cost: 60, decor: 1 }, strada: { name: 'Strada', ico: '🛣️', cost: 5, decor: 1 },
};
const SHOPS = Object.keys(CAT).filter((k) => CAT[k].good);
const MONUMENTI = ['fontana', 'molo', 'faro', 'festa', 'mercato', 'teatro', 'funicolare', 'porticciolo', 'barcolana'];
const S = 14; // passo tra un rione e l'altro (un rione intero è 12×12 caselle)
const LOTS0 = [[0, 0], [1, 0], [0, 1], [1, 1]];
const lotCost = (n) => 150 + 100 * Math.max(0, n - 4);
const SLOTS = [[0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1], [0, -2], [2, 0], [0, 2], [-2, 0], [1, -2], [2, -1], [2, 1], [1, 2], [-1, 2], [-2, 1], [-2, -1], [-1, -2], [2, -2], [2, 2], [-2, 2], [-2, -2]];
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const durOf = (b) => (CAT[b.kind]?.secs || 0) * b.level * 1000;
const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return s >= 3600 ? `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export function initBorgo(deps) { D = deps; }

// i prezzi cambiano una volta al giorno: li chiedo una volta sola, tutti insieme
let prezzi = null;
async function prezziOggi() { const oggi = new Date().toLocaleDateString('sv', { timeZone: 'Europe/Rome' }); if (prezzi?.oggi !== oggi) { const { data } = await D.sb.rpc('borgo_prezzi', { p_beni: Object.keys(GOODS) }); if (!data) return null; prezzi = { oggi, data }; } return prezzi.data; }

export async function openBorgo() {
  const circle = D.S.circleId, me = D.S.me.id;
  const root = D.h('div', { class: 'bo-root' });
  document.body.append(root); document.body.style.overflow = 'hidden';
  fill(root, D.h('div', { class: 'bo-loading' }, D.h('div', { class: 'bo-spin' }, '🏘️'), 'Arrivo al borgo…'));
  let town = null, shops = [], blds = [], offers = [], orders = [], prices = {}, alive = true, skipFonda = false, panelKey = null, buildKind = null, ghostCell = null, ghostRot = 0, dayMode = 0, lotMode = false, myBest = 1;
  const members = () => [...D.S.members.keys()];
  const ch = D.sb.channel('borgo-' + circle + Math.random());
  ['borgo_towns', 'borgo_offers'].forEach((t) => ch.on('postgres_changes', { event: '*', schema: 'public', table: t, filter: `circle_id=eq.${circle}` }, () => soon()));
  ['borgo_rioni', 'borgo_buildings'].forEach((t) => ch.on('postgres_changes', { event: '*', schema: 'public', table: t }, (p) => { const u = p.new?.user_id || p.old?.user_id; if (!u || D.S.members.has(u)) soon(); }));
  ch.subscribe();
  let soonT = null; const soon = () => { clearTimeout(soonT); soonT = setTimeout(load, Date.now() - ultimo < 1500 ? 1500 : 250); }; let ultimo = 0; // dopo una mia azione ho già ricaricato: non subito un'altra volta
  let W = null; // il mondo 3D
  const close = () => { alive = false; W?.dispose(); D.sb.removeChannel(ch); if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); root.remove(); document.body.style.overflow = ''; };
  const rpc = async (fn, args, ok) => { const { data, error } = await D.sb.rpc(fn, args); if (error) { D.toast(D.errMsg(error)); return null; } if (ok) D.toast(typeof ok === 'function' ? ok(data) : ok); await load(); return data ?? true; };
  async function load() {
    clearTimeout(soonT); ultimo = Date.now();
    const { data: t, error } = await D.sb.rpc('borgo_town', { p_circle: circle });
    if (error) return D.toast(D.errMsg(error));
    const [{ data: s }, { data: b }, { data: o }, { data: ord }, ...pr] = await Promise.all([
      D.sb.from('borgo_rioni').select('*').in('user_id', members()),
      D.sb.from('borgo_buildings').select('*').in('user_id', members()),
      D.sb.from('borgo_offers').select('*').eq('circle_id', circle).eq('status', 'aperta').order('created_at', { ascending: false }),
      D.sb.rpc('borgo_orders', { p_circle: circle }),
      D.sb.from('borgo_towns').select('level'),
      prezziOggi(),
    ]);
    const tl = pr.shift(); myBest = Math.max(1, ...(tl.data || []).map((x) => x.level));
    if (!alive) return;
    const lvPrima = town?.level; if (PREMIUM && lvPrima && t.level > lvPrima) setTimeout(() => festaLivello(t), 400);
    town = t; shops = (s || []).sort((a, c) => (a.user_id < c.user_id ? -1 : 1)); blds = b || []; offers = o || []; orders = ord || [];
    Object.keys(GOODS).forEach((g, i) => (prices[g] = pr[0]?.[g] || BASE[g]));
    if (!W) await setup();
    W?.sync(); hud();
    if (panelKey) openPanel(panelKey);
    if (!myShop() && !panelKey && !skipFonda) openPanel('fonda');
  }
  const prem = (uid) => (uid === me ? D.skinAttiva?.('borgo') === 'premium' : D.person(uid)?.look?.skin_borgo === 'premium');
  const PREMIUM = prem(me); if (PREMIUM) root.classList.add('bo-premium');
  const myShop = () => shops.find((x) => x.user_id === me);
  const lotsOf = (uid) => shops.find((x) => x.user_id === uid)?.lots || LOTS0;
  const hasLot = (uid, x, y) => lotsOf(uid).some(([a, b]) => a === Math.floor(x / 3) && b === Math.floor(y / 3));
  const buyableLots = () => { const own = lotsOf(me), has = (a, b) => own.some(([x, y]) => x === a && y === b), out = [];
    for (let a = -1; a <= 2; a++) for (let b = -1; b <= 2; b++) if (!has(a, b) && (has(a - 1, b) || has(a + 1, b) || has(a, b - 1) || has(a, b + 1))) out.push([a, b]);
    return out; };
  const maxCase = () => 2 + lotsOf(me).length;
  const qtyOf = (g) => myShop()?.stock?.[g] || 0;
  const slotOf = (uid) => { const i = shops.findIndex((x) => x.user_id === uid); return i < 0 ? null : SLOTS[i % SLOTS.length]; };
  const bonus = (uid) => (1 + 0.1 * ((uid === me ? Math.max(myBest, town.level) : town.level) - 1)) * (1 + 0.05 * blds.filter((b) => b.user_id === uid && b.kind === 'casa' && new Date(b.ready_at) <= Date.now()).reduce((a, b) => a + b.level, 0));
  const readyOf = (b) => { const c = CAT[b.kind]; if (!c?.good) return 0; const from = Math.max(+new Date(b.last_collect), +new Date(b.ready_at)); if (from > Date.now()) return 0; return Math.max(0, Math.min(60 * b.level, Math.floor((8 * b.level * bonus(b.user_id) * (Date.now() - from)) / 3600000))); };
  const myReady = () => blds.filter((b) => b.user_id === me).reduce((a, b) => a + readyOf(b), 0);

  // ───────────── HUD ─────────────
  const hudTop = D.h('div', { class: 'bo-hud-top' }), hudGoods = D.h('div', { class: 'bo-hud-goods' }), dock = D.h('div', { class: 'bo-dock' }), side = D.h('div', { class: 'bo-side' });
  const drawer = D.h('div', { class: 'bo-drawer' }), stage = D.h('div', { class: 'bo-stage' });
  function hud() {
    const s = myShop(), pr = town.project, need = pr.need || {}, got = pr.got || {};
    const tot = Object.values(need).reduce((a, b) => a + b, 0), done = Object.keys(need).reduce((a, k) => a + Math.min(got[k] || 0, need[k]), 0), pct = tot ? done / tot : 0;
    fill(hudTop, D.h('button', { class: 'bo-round', onclick: close, 'aria-label': 'Chiudi' }, '✕'),
      PREMIUM ? D.h('button', { class: 'bo-townbox', onclick: () => openPanel('cantiere') }, D.h('div', { class: 'bo-lvstar' }, D.h('b', {}, town.level)), D.h('div', { class: 'bo-tb-t' }, D.h('b', {}, 'Borgo'), D.h('span', {}, `${pr.icon} ${pr.name}`), D.h('div', { class: 'bo-prog' }, D.h('i', { style: `width:${Math.round(pct * 100)}%` }), D.h('em', {}, `${Math.round(pct * 100)}%`))))
        : D.h('button', { class: 'bo-townbox', onclick: () => openPanel('cantiere') }, D.h('b', {}, `🏘️ Borgo · livello ${town.level}`), D.h('span', {}, `${pr.icon} ${pr.name}`), D.h('div', { class: 'bo-prog' }, D.h('i', { style: `width:${Math.round(pct * 100)}%` }))),
      s ? D.h('div', { class: 'bo-coins' }, '🪙 ', D.h('b', {}, s.coins.toLocaleString('it-IT'))) : null,
      D.h('button', { class: 'bo-round', onclick: toggleFull, 'aria-label': 'Schermo intero' }, document.fullscreenElement ? '🗗' : '⛶'));
    fill(hudGoods, s ? Object.keys(GOODS).filter((g) => qtyOf(g)).map((g) => D.h('span', { class: 'bo-chip', 'data-g': g }, GOODS[g].ico, ' ', qtyOf(g))) : null);
    if (lotMode) {
      const n = lotsOf(me).length, c = lotCost(n);
      fill(dock, D.h('div', { class: 'bo-buildbar' },
        D.h('div', { class: 'bo-bb-t' }, D.h('b', {}, `🧩 Nuovo lotto · ${c} 🪙`), D.h('span', {}, n >= 16 ? 'Il rione è già al massimo!' : 'Tocca un lotto col cartello 🪧 attaccato al tuo terreno')),
        D.h('button', { class: 'bo-round', onclick: endLots }, '✕')));
    } else if (buildKind) {
      const c = CAT[buildKind], free = ghostCell && !blds.some((b) => b.user_id === me && b.x === ghostCell[0] && b.y === ghostCell[1]);
      fill(dock, D.h('div', { class: 'bo-buildbar' },
        D.h('div', { class: 'bo-bb-t' }, D.h('b', {}, `${c.ico} ${c.name}`), D.h('span', {}, ghostCell ? (free ? 'Posto libero ✓' : 'Casella occupata') : 'Tocca una casella del tuo rione')),
        D.h('button', { class: 'bo-round', onclick: () => { ghostRot = (ghostRot + 1) % 4; W?.ghost(); } }, '↻'),
        D.h('button', { class: 'btn small', disabled: !free || (s?.coins || 0) < c.cost, onclick: async () => { const k = buildKind, [x, y] = ghostCell; endBuild(); const id = await rpc('borgo_build', { p_circle: circle, p_kind: k, p_x: x, p_y: y, p_rot: ghostRot }, c.decor ? `${c.ico} Fatto!` : '🏗️ Cantiere aperto!'); if (id && !c.decor) navigator.vibrate?.(20); } }, `Costruisci · ${c.cost} 🪙`),
        D.h('button', { class: 'bo-round', onclick: endBuild }, '✕')));
    } else {
      const r = myReady();
      fill(dock, [['rione', '🏡', 'Rione'], ['costruisci', '🏗️', 'Costruisci'], ['raccogli', '🧺', r ? `+${r}` : 'Raccogli'], ['cantiere', '🚧', 'Cantiere'], ['mercato', '🛒', 'Mercato'], ['ordini', '📋', 'Ordini'], ['borgo', '📜', 'Borgo']].map(([k, i, l]) =>
        D.h('button', { class: 'bo-dbtn' + (panelKey === k ? ' on' : '') + (k === 'raccogli' && r ? ' hot' : ''), disabled: !s && ['costruisci', 'raccogli'].includes(k), onclick: (e) => dockAct(k, e) }, D.h('span', {}, i), D.h('small', {}, l),
          k === 'ordini' && orders.some((o) => !town.orders_done?.[o.id] && canDo(o)) ? D.h('i', { class: 'bo-dot' }) : null)));
    }
    fill(side, D.h('button', { class: 'bo-round', onclick: () => W?.rotate(1) }, '⟲'), D.h('button', { class: 'bo-round', onclick: () => W?.rotate(-1) }, '⟳'),
      D.h('button', { class: 'bo-round', onclick: () => W?.zoomBy(1.3) }, '＋'), D.h('button', { class: 'bo-round', onclick: () => W?.zoomBy(1 / 1.3) }, '－'),
      D.h('button', { class: 'bo-round', title: 'Giorno/notte', onclick: () => { dayMode = (dayMode + 1) % 3; W?.relight(); D.toast(['🕰️ Ora reale', '☀️ Sempre giorno', '🌙 Sempre notte'][dayMode]); } }, '🌗'));
  }
  function dockAct(k, e) {
    if (k === 'rione') { if (!myShop()) return openPanel('fonda'); closePanel(); return W?.focusMine(); }
    if (k === 'raccogli') return collect(e.currentTarget);
    if (k === 'costruisci') return openPanel('costruisci');
    panelKey === k ? closePanel() : openPanel(k);
  }
  async function collect(from) {
    if (!myReady()) return D.toast('⏳ Le botteghe stanno ancora producendo');
    const got = await rpc('borgo_raccogli', {});
    if (got && typeof got === 'object') { const ent = Object.entries(got); if (ent.length) { D.toast('🧺 ' + ent.map(([g, n]) => `+${n} ${GOODS[g].ico}`).join('  ')); ent.forEach(([g, n]) => flyGoods(from, GOODS[g].ico, n, g)); } }
  }
  async function toggleFull() {
    try { if (document.fullscreenElement) await document.exitFullscreen(); else await root.requestFullscreen({ navigationUI: 'hide' }); screen.orientation?.lock?.('any')?.catch?.(() => {}); } catch { D.toast('Schermo intero non disponibile qui: aggiungi l\'app alla Home'); }
    setTimeout(() => { hud(); W?.resize(); }, 200);
  }
  window.__bo = { lots: () => lotsOf(me), buyable: () => buyableLots(), signs: () => W?.debugSigns() }; // per i test automatici
  function startLots() { closePanel(); lotMode = true; buildKind = null; W?.focusMine(1.05); W?.sync(); hud(); }
  function endLots() { lotMode = false; W?.sync(); hud(); }
  let buying = false;
  async function buyLot([a, b]) {
    if (buying) return; // niente doppi acquisti se tocchi due volte
    if (lotsOf(me).some(([x, y]) => x === a && y === b)) return D.toast('Questo lotto è già tuo 🙂');
    buying = true; try { await buyLot2([a, b]); } finally { buying = false; }
  }
  async function buyLot2([a, b]) {
    const c = lotCost(lotsOf(me).length);
    if ((myShop()?.coins || 0) < c) return D.toast(`Servono ${c} 🪙 per questo lotto`);
    if (!(await D.askConfirm('🧩 Comprare questo lotto?', `Un nuovo pezzo di terreno 3×3 per il tuo rione: ${c} 🪙`, `Compra · ${c} 🪙`))) return;
    if (await rpc('borgo_lotto', { p_lx: a, p_ly: b }, '🧩 Il rione si allarga!')) { navigator.vibrate?.([15, 40, 15]); if (PREMIUM) bannerLotto(lotsOf(me).length + 1); else confetti(); if (!buyableLots().length || (myShop()?.coins || 0) < lotCost(lotsOf(me).length)) endLots(); }
  }
  function confetti(cx = innerWidth / 2, cy = innerHeight * 0.55, n = 26, ico = ['🎉', '✨', '🌱', '🧩', '🪙']) { for (let i = 0; i < n; i++) { const e = D.h('span', { class: 'bo-fly' }, ico[i % ico.length]); e.style.left = cx + 'px'; e.style.top = cy + 'px'; e.style.setProperty('--dx', (Math.random() - 0.5) * 320 + 'px'); e.style.setProperty('--dy', -80 - Math.random() * 260 + 'px'); e.style.animationDelay = i * 25 + 'ms'; document.body.append(e); setTimeout(() => e.remove(), 1600); } }
  function bannerLotto(n) {
    const el = D.h('div', { class: 'bo-pban' }, D.h('div', { class: 'bo-pban-i' }, '🧩'), D.h('b', {}, 'Nuovo lotto!'), D.h('span', {}, `Il tuo rione ora ha ${n} lotti`));
    root.append(el); setTimeout(() => el.classList.add('via'), 1900); setTimeout(() => el.remove(), 2400);
  }
  function festaLivello(t) {
    const ov = D.h('div', { class: 'bo-festa' }), cv = D.h('canvas'), x = cv.getContext('2d'), W2 = (cv.width = innerWidth * 2), H2 = (cv.height = innerHeight * 2);
    const card = D.h('div', { class: 'bo-festa-c' }, D.h('div', { class: 'bo-festa-s' }, D.h('b', {}, t.level)), D.h('h2', {}, 'Il borgo sale di livello!'), D.h('p', {}, `Ora produce il ${10 * (t.level - 1)}% in più per tutti`), t.project ? D.h('div', { class: 'bo-festa-p' }, `Prossimo cantiere: ${t.project.icon} ${t.project.name}`) : null, D.h('button', { class: 'btn', onclick: () => chiudi() }, 'Evviva!'));
    ov.append(cv, card); root.append(ov); navigator.vibrate?.([30, 60, 30, 60, 60]);
    const parts = [], cols = ['#ffd23f', '#ff6fa8', '#6fd3ff', '#9dff6a', '#ff8a3d', '#ffffff', '#c58bff'];
    let alive2 = true, t0 = performance.now(), next = 0;
    const scoppio = () => { const cx = W2 * (0.15 + Math.random() * 0.7), cy = H2 * (0.12 + Math.random() * 0.35), c = cols[(Math.random() * cols.length) | 0], n = 46;
      for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, sp = 5 + Math.random() * 7; parts.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, l: 1, c: Math.random() < 0.2 ? '#fff' : c }); } };
    const loop = (now) => { if (!alive2) return; if (now > next && now - t0 < 4200) { scoppio(); next = now + 280 + Math.random() * 350; }
      x.globalCompositeOperation = 'destination-out'; x.fillStyle = 'rgba(0,0,0,.24)'; x.fillRect(0, 0, W2, H2); x.globalCompositeOperation = 'lighter';
      for (const p of parts) { if (p.l <= 0) continue; p.x += p.vx; p.y += p.vy; p.vy += 0.16; p.vx *= 0.985; p.l -= 0.012; x.globalAlpha = Math.max(0, p.l); x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, 4.5, 0, 7); x.fill(); }
      x.globalAlpha = 1; for (let i = parts.length - 1; i >= 0; i--) if (parts[i].l <= 0) parts.splice(i, 1);
      requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    const chiudi = () => { if (!alive2) return; alive2 = false; ov.classList.add('via'); setTimeout(() => ov.remove(), 400); };
    setTimeout(chiudi, 9000);
  }
  try { if (localStorage.getItem('bo-test')) window.__bo = { festa: () => festaLivello({ ...town, level: town.level + 1 }), lotto: () => bannerLotto(5), fine: () => W?.testFine() }; } catch {}
  function startBuild(kind) { closePanel(); lotMode = false; buildKind = kind; ghostCell = null; ghostRot = 0; W?.focusMine(); W?.ghost(); hud(); }
  function endBuild() { buildKind = null; ghostCell = null; W?.ghost(); hud(); }

  // ───────────── Pannelli ─────────────
  function closePanel() { panelKey = null; drawer.classList.remove('open'); hud(); }
  function openPanel(k) {
    panelKey = k;
    const body = D.h('div', { class: 'bo-dbody' });
    const titles = { fonda: '🏡 Fonda il tuo rione', costruisci: '🏗️ Costruisci nel tuo rione', cantiere: '🚧 Cantiere del borgo', mercato: '🛒 Mercato', ordini: '📋 Ordini di oggi', borgo: '📜 Il borgo', rione: '🏡 Il mio rione' };
    fill(drawer, D.h('div', { class: 'bo-dhead' }, D.h('b', {}, titles[k]), k === 'fonda' ? null : D.h('button', { class: 'bo-round sm', onclick: closePanel }, '✕')), body);
    ({ fonda: viewFonda, costruisci: viewCatalog, cantiere: viewSite, mercato: viewMarket, ordini: viewOrders, borgo: viewTown })[k](body);
    drawer.classList.add('open'); hud();
  }
  const canDo = (o) => Object.entries(o.need).every(([g, q]) => qtyOf(g) >= q);
  const goodChip = (g, q, extra = '') => D.h('span', { class: 'bo-good', style: `--gc:${GOODS[g].col}` }, GOODS[g].ico, ` ${q}`, extra);

  function viewFonda(body) {
    let kind = 'forno', name = '';
    const draw = () => fill(body, D.h('p', { class: 'muted small' }, 'Ognuno ha un solo rione, lo stesso in tutte le chat: parti da un terreno 6×6 e poi lo allarghi un lotto alla volta, come un puzzle. Le botteghe producono anche ad app chiusa. Scegli la prima bottega: conviene che tra amici ce ne siano di diverse, così vi scambiate la merce!'),
      D.h('div', { class: 'bo-kinds' }, SHOPS.map((k) => { const C = CAT[k], n = blds.filter((b) => b.kind === k).length; return D.h('button', { class: 'bo-kind' + (kind === k ? ' on' : ''), style: `--gc:${GOODS[C.good].col}`, onclick: () => { kind = k; draw(); } }, D.h('span', {}, C.ico), D.h('b', {}, C.name), D.h('small', {}, n ? `${n} nel borgo` : 'nessuno ancora!')); })),
      D.h('div', { class: 'field' }, D.h('label', {}, 'Nome del rione'), D.h('input', { value: name, maxlength: 30, placeholder: `Rione di ${D.S.me.username}`, oninput: (e) => (name = e.target.value) })),
      D.h('button', { class: 'btn block', onclick: async () => { if (await rpc('borgo_open', { p_circle: circle, p_kind: kind, p_name: (name.trim() || `Rione di ${D.S.me.username}`).slice(0, 30) }, '🎉 Rione fondato! Hai 300 🪙 per iniziare')) { closePanel(); setTimeout(() => W?.focusMine(), 300); } } }, '🏡 Fonda il rione'),
      D.h('button', { class: 'btn block plain', style: 'margin-top:6px', onclick: () => { skipFonda = true; panelKey = null; drawer.classList.remove('open'); hud(); } }, 'Prima faccio un giro'));
    draw();
  }
  function viewCatalog(body) {
    const s = myShop(), mine = blds.filter((b) => b.user_id === me), case_ = mine.filter((b) => b.kind === 'casa').length, mc = maxCase();
    const card = (k) => { const c = CAT[k], ok = s.coins >= c.cost && !(k === 'casa' && case_ >= mc);
      return D.h('button', { class: 'bo-cat' + (ok ? '' : ' no'), style: c.good ? `--gc:${GOODS[c.good].col}` : '', onclick: () => (ok ? startBuild(k) : D.toast(k === 'casa' && case_ >= mc ? `Massimo ${mc} case: allarga il terreno per costruirne altre` : `Servono ${c.cost} 🪙`)) },
        D.h('span', { class: 'bo-cat-i' }, c.ico), D.h('b', {}, c.name), D.h('small', {}, c.good ? `${GOODS[c.good].ico} ${8 * 1}/ora` : c.desc ? '+5% produzione' : 'abbellisce'), D.h('em', {}, `🪙 ${c.cost}`), c.secs ? D.h('i', {}, `⏱ ${mmss(c.secs * 1000)}`) : null); };
    const nl = lotsOf(me).length, lc = lotCost(nl), canLot = buyableLots().length > 0;
    fill(body, D.h('div', { class: 'muted small', style: 'margin-bottom:6px' }, `Hai ${mine.length}/${nl * 9} caselle occupate. Scegli cosa costruire, poi tocca una casella libera del tuo rione.`),
      D.h('button', { class: 'bo-lotcard' + (canLot && s.coins >= lc ? '' : ' no'), onclick: () => (canLot ? startLots() : D.toast('Il rione è già grande al massimo!')) },
        D.h('span', {}, '🧩'), D.h('div', {}, D.h('b', {}, 'Allarga il terreno'), D.h('small', {}, canLot ? `Lotto ${nl + 1}/16 · 3×3 caselle · ${lc} 🪙` : 'Rione completo: 16/16 lotti')), D.h('i', {}, '›')),
      D.h('div', { class: 'bo-sec' }, '🏪 Botteghe'), D.h('div', { class: 'bo-cats' }, SHOPS.map(card)),
      D.h('div', { class: 'bo-sec' }, '🏠 Abitazioni'), D.h('div', { class: 'bo-cats' }, card('casa')),
      D.h('div', { class: 'bo-sec' }, '🌳 Decorazioni'), D.h('div', { class: 'bo-cats' }, Object.keys(CAT).filter((k) => CAT[k].decor).map(card)));
  }
  function viewSite(body) {
    const pr = town.project;
    fill(body, D.h('div', { class: 'bo-card' },
      D.h('div', { class: 'bo-site-h' }, D.h('span', {}, pr.icon), D.h('div', {}, D.h('b', {}, pr.name), D.h('div', { class: 'muted small' }, `Completandolo il borgo sale al livello ${town.level + 1} (+10% di produzione per tutti), il monumento appare in piazza e ognuno riceve ${pr.reward} 🪙`))),
      Object.entries(pr.need).map(([g, q]) => {
        const got = pr.got?.[g] || 0, mine = qtyOf(g), left = q - got, give = Math.min(mine, left);
        return D.h('div', { class: 'bo-need' }, D.h('div', { class: 'row' }, D.h('b', { style: 'flex:1' }, `${GOODS[g].ico} ${GOODS[g].name}`), D.h('span', { class: 'small' }, `${got}/${q}`)),
          D.h('div', { class: 'bo-bar' }, D.h('i', { style: `width:${(got / q) * 100}%; background:${GOODS[g].col}` })),
          left > 0 ? D.h('div', { class: 'row', style: 'gap:6px;margin-top:6px;align-items:center' }, D.h('span', { class: 'muted small', style: 'flex:1' }, mine ? `Ne hai ${mine}` : 'Non ne hai: compralo al mercato o da un amico'),
            D.h('button', { class: 'btn small', disabled: !give || !myShop(), onclick: () => rpc('borgo_contribute', { p_circle: circle, p_good: g, p_qty: give }, (r) => (r === 'completato' ? '🎉 Cantiere completato!' : `👏 Hai portato ${give} ${GOODS[g].ico}`)) }, give ? `Porta ${give}` : 'Porta')) : D.h('div', { class: 'small', style: 'color:#27ae60;font-weight:700' }, '✅ Completo'));
      })),
      D.h('div', { class: 'bo-card' }, D.h('b', {}, '🙌 Chi ha aiutato di più'), shops.slice().sort((a, b) => b.contributed - a.contributed).slice(0, 5).map((x, i) => D.h('div', { class: 'rank' }, D.h('div', { class: 'pos' }, ['🥇', '🥈', '🥉'][i] || i + 1), D.avatarEl(D.person(x.user_id), 'sm'), D.h('div', { style: 'flex:1;font-weight:700' }, D.person(x.user_id).username), D.h('div', { class: 'muted' }, `${x.contributed} merci`)))));
  }
  function viewMarket(body) {
    const qty = {}, s = myShop();
    const row = (g) => {
      const p = prices[g], buyP = Math.ceil(p * 1.6), mine = qtyOf(g), trend = p > BASE[g] ? '📈' : p < BASE[g] ? '📉' : '';
      qty[g] = qty[g] || Math.max(1, Math.min(10, mine || 10));
      const q = D.h('input', { type: 'number', min: 1, value: qty[g], class: 'bo-qty', oninput: (e) => (qty[g] = Math.max(1, +e.target.value || 1)) });
      return D.h('div', { class: 'bo-mrow' }, D.h('span', { class: 'bo-mico' }, GOODS[g].ico), D.h('div', { style: 'flex:1;min-width:0' }, D.h('b', {}, GOODS[g].name, ' ', trend), D.h('div', { class: 'muted small' }, `vendi ${p} · compri ${buyP} · hai ${mine}`)), q,
        D.h('button', { class: 'btn small', disabled: !mine, onclick: () => rpc('borgo_sell', { p_good: g, p_qty: Math.min(qty[g], mine) }, (n) => `💰 +${n} 🪙`) }, 'Vendi'),
        D.h('button', { class: 'btn small ghost', disabled: !s, onclick: () => rpc('borgo_buy', { p_good: g, p_qty: qty[g] }, (n) => `🛒 −${n} 🪙`) }, 'Compra'));
    };
    fill(body, D.h('div', { class: 'bo-card' }, D.h('div', { class: 'muted small' }, 'I prezzi cambiano ogni giorno: vendi quando sono alti! Comprare costa di più che tra amici.'), Object.keys(GOODS).map(row)),
      D.h('div', { class: 'bo-card' }, D.h('b', {}, '🤝 Vetrina degli amici'),
        offers.length ? offers.map((o) => D.h('div', { class: 'bo-mrow' }, D.h('span', { class: 'bo-mico' }, GOODS[o.good].ico), D.h('div', { style: 'flex:1' }, D.h('b', {}, `${o.qty} ${GOODS[o.good].name}`), D.h('div', { class: 'muted small' }, `da ${D.person(o.seller).username} · ${o.price} 🪙 (${(o.price / o.qty).toFixed(1)} l'uno)`)),
          D.h('button', { class: 'btn small' + (o.seller === me ? ' plain' : ''), disabled: !s, onclick: () => rpc('borgo_offer_take', { p_offer: o.id }, o.seller === me ? 'Offerta ritirata' : '🤝 Affare fatto!') }, o.seller === me ? 'Ritira' : 'Compra'))) : D.h('p', { class: 'muted small' }, 'Nessuna offerta in vetrina.'),
        D.h('button', { class: 'btn small block ghost', style: 'margin-top:8px', onclick: newOffer }, '➕ Metti in vetrina la tua merce')));
  }
  function newOffer() {
    const mineGoods = Object.keys(GOODS).filter((g) => qtyOf(g));
    if (!mineGoods.length) return D.toast('Non hai merce da offrire');
    let g = mineGoods[0], q = Math.min(10, qtyOf(g)), p = Math.round(prices[g] * 1.2 * q);
    const box = D.h('div');
    const draw = () => fill(box, D.h('h2', {}, '🤝 Nuova offerta'),
      D.h('div', { class: 'row wrap', style: 'gap:6px' }, mineGoods.map((x) => D.h('button', { class: 'chip' + (x === g ? ' on' : ''), onclick: () => { g = x; q = Math.min(q, qtyOf(x)); p = Math.round(prices[x] * 1.2 * q); draw(); } }, `${GOODS[x].ico} ${qtyOf(x)}`))),
      D.h('div', { class: 'field' }, D.h('label', {}, `Quantità (max ${qtyOf(g)})`), D.h('input', { type: 'number', min: 1, max: qtyOf(g), value: q, oninput: (e) => (q = Math.max(1, Math.min(qtyOf(g), +e.target.value || 1))) })),
      D.h('div', { class: 'field' }, D.h('label', {}, `Prezzo totale (al mercato oggi: ${prices[g] * q} in vendita, ${Math.ceil(prices[g] * 1.6) * q} per comprarlo)`), D.h('input', { type: 'number', min: 1, value: p, oninput: (e) => (p = Math.max(1, +e.target.value || 1)) })),
      D.h('button', { class: 'btn block', onclick: async () => { D.closeSheet(); await rpc('borgo_offer', { p_circle: circle, p_good: g, p_qty: q, p_price: p }, '🛍️ In vetrina!'); } }, 'Metti in vetrina'));
    draw(); D.openSheet(box);
  }
  function viewOrders(body) {
    fill(body, D.h('div', { class: 'muted small', style: 'margin:0 4px 8px' }, 'Ordini per tutto il borgo: li prende il primo che li consegna. Domani ne arrivano di nuovi!'),
      orders.map((o) => {
        const done = town.orders_done?.[o.id], ok = canDo(o);
        return D.h('div', { class: 'bo-card bo-order' + (done ? ' done' : '') }, D.h('div', { class: 'row' }, D.h('b', { style: 'flex:1' }, o.chi), D.h('span', { class: 'bo-pay' }, `+${o.pay} 🪙`)),
          D.h('div', { class: 'bo-goods' }, Object.entries(o.need).map(([g, q]) => goodChip(g, q, qtyOf(g) >= q ? ' ✓' : ` (hai ${qtyOf(g)})`))),
          done ? D.h('div', { class: 'small', style: 'margin-top:6px;font-weight:700' }, `✅ Consegnato da ${D.person(done).username}`)
            : D.h('button', { class: 'btn small', style: 'margin-top:8px', disabled: !ok, onclick: () => rpc('borgo_fulfill', { p_circle: circle, p_order: o.id }, (n) => `📦 Consegnato! +${n} 🪙`) }, ok ? '📦 Consegna' : 'Ti manca merce'));
      }));
  }
  function viewTown(body) {
    const score = (uid) => blds.filter((b) => b.user_id === uid && !CAT[b.kind]?.decor).reduce((a, b) => a + b.level, 0);
    fill(body, D.h('div', { class: 'bo-card' }, D.h('b', {}, '🏆 I rioni del borgo'),
      shops.slice().sort((a, b) => score(b.user_id) - score(a.user_id) || b.coins - a.coins).map((x, i) => D.h('button', { class: 'rank bo-rrow', onclick: () => { closePanel(); W?.focusUser(x.user_id); } }, D.h('div', { class: 'pos' }, ['🥇', '🥈', '🥉'][i] || i + 1), D.avatarEl(D.person(x.user_id), 'sm'),
        D.h('div', { style: 'flex:1;min-width:0;text-align:left' }, D.h('b', {}, x.name), D.h('div', { class: 'muted small' }, `${D.person(x.user_id).username} · ${blds.filter((b) => b.user_id === x.user_id && CAT[b.kind]?.good).map((b) => CAT[b.kind].ico).join('')} · ${x.orders} ordini`)), D.h('div', { class: 'muted' }, `⭐ ${score(x.user_id)}`)))),
      D.h('div', { class: 'bo-card' }, D.h('b', {}, '📜 Cronaca del borgo'), (town.log || []).slice().reverse().slice(0, 30).map((l) => D.h('div', { class: 'small bo-logl' }, l))));
  }
  function buildingInfo(b) {
    const c = CAT[b.kind] || { name: b.kind, ico: '🏠' }, mine = b.user_id === me, owner = D.person(b.user_id), sh = shops.find((x) => x.user_id === b.user_id);
    const left = +new Date(b.ready_at) - Date.now(), building = left > 0, max = c.max || 10;
    const cost = (c.cost || 0) * b.level * b.level, r = readyOf(b);
    const box = D.h('div', { class: 'bo-info' + (PREMIUM ? ' bo-pinfo' : '') },
      D.h('div', { class: 'bo-info-h' }, D.h('span', {}, c.ico), D.h('div', {}, D.h('h2', {}, c.name, c.decor ? '' : ` · liv. ${b.level}`), D.h('div', { class: 'muted small' }, `${sh?.name || 'Rione'} · di ${owner.username}`))),
      building ? D.h('div', { class: 'bo-card' }, D.h('b', {}, '🏗️ Cantiere in corso'), D.h('div', { class: 'bo-bar' }, D.h('i', { style: `width:${Math.round((1 - left / Math.max(1, durOf(b))) * 100)}%` })), D.h('div', { class: 'small' }, `Pronto tra ${mmss(left)}`)) : null,
      c.good && !building ? D.h('div', { class: 'bo-card' }, D.h('b', {}, `${GOODS[c.good].ico} Produce ${GOODS[c.good].name}`), D.h('div', { class: 'small' }, `${Math.round(8 * b.level * bonus(b.user_id))}/ora · magazzino ${60 * b.level}`),
        mine ? D.h('div', { class: 'bo-bar' }, D.h('i', { style: `width:${(r / (60 * b.level)) * 100}%` })) : null, mine ? D.h('div', { class: 'small' }, `Pronti da raccogliere: ${r}`) : null) : null,
      b.kind === 'casa' && !building ? D.h('div', { class: 'bo-card small' }, `🏠 Ci abitano ${b.level * 2} persone: +${b.level * 5}% di produzione alle botteghe del rione.`) : null,
      mine && !c.decor && !building ? D.h('div', { class: 'bo-card' }, b.level >= max ? D.h('b', {}, '⭐ Livello massimo') : [D.h('b', {}, `⬆️ Livello ${b.level + 1}`),
        D.h('div', { class: 'muted small' }, c.good ? `${Math.round(8 * (b.level + 1) * bonus(me))}/ora e magazzino da ${60 * (b.level + 1)} · cantiere di ${mmss(c.secs * (b.level + 1) * 1000)}` : `+5% di produzione · cantiere di ${mmss(c.secs * (b.level + 1) * 1000)}`),
        D.h('button', { class: 'btn small', style: 'margin-top:8px', disabled: (sh?.coins || 0) < cost, onclick: async () => { D.closeSheet(); if (await rpc('borgo_upgrade_b', { p_id: b.id }, (l) => `🏗️ Lavori per il livello ${l}!`)) navigator.vibrate?.(20); } }, `Migliora · 🪙 ${cost.toLocaleString('it-IT')}`)]) : null,
      mine && c.good && r ? D.h('button', { class: 'btn block', onclick: () => { D.closeSheet(); collect(null); } }, `🧺 Raccogli tutto`) : null,
      mine ? D.h('div', { class: 'row', style: 'gap:8px;margin-top:8px' },
        D.h('button', { class: 'btn small ghost', style: 'flex:1', onclick: async () => { D.closeSheet(); await rpc('borgo_rotate', { p_id: b.id }); } }, '↻ Ruota'),
        D.h('button', { class: 'btn small plain', style: 'flex:1;color:#c0392b', onclick: async () => { D.closeSheet(); if (await D.askConfirm(`Demolire ${c.name.toLowerCase()}?`, `Ti restituisco ${Math.floor(((c.cost || 0) * b.level) / 2)} 🪙`, '🧨 Demolisci')) rpc('borgo_demolish', { p_id: b.id }, (n) => `🧨 Demolito: +${n} 🪙`); } }, '🧨 Demolisci')) : null,
      D.h('button', { class: 'btn block plain', style: 'margin-top:8px', onclick: D.closeSheet }, 'Chiudi'));
    D.openSheet(box);
  }
  function flyGoods(from, ico, n, g) {
    const r = from?.getBoundingClientRect?.() || { left: innerWidth / 2, top: innerHeight / 2, width: 0 };
    if (PREMIUM) { // la merce vola ad arco fino al suo contatore, che fa "pop"
      setTimeout(() => { const chip = hudGoods.querySelector(`[data-g="${g}"]`) || hudGoods, tr = chip.getBoundingClientRect(), x0 = r.left + r.width / 2, y0 = r.top;
        for (let i = 0; i < Math.min(10, n); i++) { const e = D.h('span', { class: 'bo-fly2' }, ico); e.style.left = x0 + 'px'; e.style.top = y0 + 'px'; document.body.append(e);
          const sx = (Math.random() - 0.5) * 140, sy = -50 - Math.random() * 90, tx = tr.left + tr.width / 2 - x0, ty = tr.top + tr.height / 2 - y0;
          const an = e.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: 0 }, { transform: `translate(calc(-50% + ${sx}px), calc(-50% + ${sy}px)) scale(1.25)`, opacity: 1, offset: 0.35 }, { transform: `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(.55)`, opacity: 0.9 }], { duration: 950, delay: i * 55, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'forwards' });
          an.onfinish = () => { e.remove(); const c2 = hudGoods.querySelector(`[data-g="${g}"]`); if (c2) { c2.classList.remove('bo-pop'); void c2.offsetWidth; c2.classList.add('bo-pop'); } }; }
      }, 60);
      navigator.vibrate?.([10, 30, 10]); return;
    }
    for (let i = 0; i < Math.min(12, n); i++) {
      const e = D.h('span', { class: 'bo-fly' }, ico);
      e.style.left = r.left + r.width / 2 + 'px'; e.style.top = r.top + 'px';
      e.style.setProperty('--dx', (Math.random() - 0.5) * 160 + 'px'); e.style.setProperty('--dy', -60 - Math.random() * 120 + 'px'); e.style.animationDelay = i * 40 + 'ms';
      document.body.append(e); setTimeout(() => e.remove(), 1400);
    }
    navigator.vibrate?.([10, 30, 10]);
  }

  // ───────────── Mondo 3D ─────────────
  async function setup() {
    fill(root, stage, hudTop, hudGoods, side, dock, drawer);
    try { THREE = THREE || (await import('./vendor/three.module.min.js')); W = makeWorld(stage); }
    catch (e) { console.warn(e); fill(stage, D.h('div', { class: 'bo-no3d' }, '🏘️', D.h('p', {}, 'Il tuo telefono non riesce a disegnare il borgo in 3D, ma puoi giocare lo stesso dai pulsanti qui sotto.'))); W = null; }
  }

  function makeWorld(host) {
    const T = THREE;
    const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.outputColorSpace = T.SRGBColorSpace; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = PREMIUM ? 1.16 : 1.05;
    host.append(renderer.domElement);
    const scene = new T.Scene(); scene.fog = new T.Fog(PREMIUM ? 0xbfe4f5 : 0x9fd8f7, PREMIUM ? 90 : 70, 180);
    const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
    const hemi = PREMIUM ? new T.HemisphereLight(0xfff0dc, 0x7fae5a, 1.45) : new T.HemisphereLight(0xeaf6ff, 0x8aa86a, 1.3); scene.add(hemi);
    const sun = new T.DirectionalLight(PREMIUM ? 0xffe0b0 : 0xfff1d6, PREMIUM ? 2.6 : 2.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; scene.add(sun, sun.target);
    const moon = new T.DirectionalLight(0x8fb0ff, 0); moon.position.set(-30, 40, 20); scene.add(moon);
    // materiali condivisi
    const mats = new Map(); const mat = (c, o = {}) => { const k = c + JSON.stringify(o); if (!mats.has(k)) { const m = new T.MeshStandardMaterial({ color: c, roughness: PREMIUM ? 0.7 : 0.82, metalness: 0, flatShading: true, ...o }); if (PREMIUM) m.color.offsetHSL(0.005, 0.12, 0.01); mats.set(k, m); } return mats.get(k); };
    const winMat = new T.MeshStandardMaterial({ color: 0x6b8fb0, emissive: 0xffc861, emissiveIntensity: 0, roughness: 0.3 });
    const lampMat = new T.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffd27a, emissiveIntensity: 0.2 });
    const G = { box: new T.BoxGeometry(1, 1, 1), roof: new T.ConeGeometry(0.7071, 1, 4, 1).rotateY(Math.PI / 4), cyl: new T.CylinderGeometry(1, 1, 1, 10), ball: new T.IcosahedronGeometry(1, 0), cone: new T.ConeGeometry(1, 1, 7), sph: new T.SphereGeometry(1, 10, 8) };
    const mesh = (g, m, sx, sy, sz, x = 0, y = 0, z = 0, shadow = true) => { const o = new T.Mesh(G[g], m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); o.castShadow = shadow; o.receiveShadow = true; return o; };
    const box = (w, h, d, c, x = 0, y = 0, z = 0) => mesh('box', typeof c === 'string' || typeof c === 'number' ? mat(c) : c, w, h, d, x, y + h / 2, z);
    const cyl = (r, h, c, x = 0, y = 0, z = 0) => mesh('cyl', typeof c === 'object' ? c : mat(c), r, h, r, x, y + h / 2, z);
    const roof = (w, h, d, c, y) => mesh('roof', mat(c), w, h, d, 0, y + h / 2, 0);
    const label = (text, o = {}) => {
      const cv = document.createElement('canvas'), x = cv.getContext('2d'), fs = 44; x.font = `800 ${fs}px system-ui, sans-serif`;
      const w = Math.ceil(x.measureText(text).width) + 40; cv.width = w; cv.height = fs + 28;
      x.font = `800 ${fs}px system-ui, sans-serif`; x.fillStyle = o.bg || 'rgba(255,255,255,.92)'; x.beginPath(); x.roundRect ? x.roundRect(2, 2, w - 4, cv.height - 4, 26) : x.rect(2, 2, w - 4, cv.height - 4); x.fill();
      if (o.border) { x.strokeStyle = o.border; x.lineWidth = 5; x.stroke(); }
      x.fillStyle = o.color || '#3b2a1a'; x.textBaseline = 'middle'; x.fillText(text, 20, cv.height / 2 + 2);
      const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
      const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, depthTest: o.depth ?? true, transparent: true })); const sc = o.size || 0.55; sp.scale.set((sc * w) / cv.height, sc, 1); sp.renderOrder = 5; return sp;
    };

    let glowTex = null;
    const glowSprite = (sz) => { if (!glowTex) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,230,160,1)'); g.addColorStop(0.35, 'rgba(255,200,110,.45)'); g.addColorStop(1, 'rgba(255,190,90,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); glowTex = new T.CanvasTexture(c); }
      const sp = new T.Sprite(new T.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); sp.scale.set(sz, sz, 1); sp.userData.keepTex = 1; return sp; };
    // ── terreno, mare, cielo
    const world = new T.Group(); scene.add(world);
    const dyn = new T.Group(); world.add(dyn); // ricostruito a ogni sync
    const sea = new T.Mesh(new T.PlaneGeometry(260, 260, 70, 70).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0x2f86c4, roughness: 0.35, metalness: 0.1, flatShading: true, transparent: true, opacity: 0.94 }));
    sea.position.y = -0.45; sea.receiveShadow = true; scene.add(sea);
    const seaPos = sea.geometry.attributes.position, seaBase = Float32Array.from(seaPos.array);
    const clouds = new T.Group(); scene.add(clouds);
    for (let i = 0; i < 7; i++) { const c = new T.Group(); for (let j = 0; j < 3; j++) { const p = mesh('ball', mat('#ffffff', { roughness: 1, transparent: true, opacity: 0.82 }), 1.6 + Math.random(), 0.9, 1.2 + Math.random(), j * 1.5 - 1.5, Math.random() * 0.4, Math.random() - 0.5, false); c.add(p); } c.scale.setScalar(0.5 + Math.random() * 0.25); c.position.set(Math.random() * 160 - 80, 22 + Math.random() * 6, Math.random() * 160 - 80); c.userData.v = 0.4 + Math.random() * 0.5; clouds.add(c); }
    const stars = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(Array.from({ length: 600 }, (_, i) => (i % 3 === 1 ? 40 + Math.random() * 40 : (Math.random() - 0.5) * 300)), 3)), new T.PointsMaterial({ color: 0xffffff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0 }));
    scene.add(stars);
    const boats = new T.Group(); scene.add(boats);
    const boat = (col) => { const g = new T.Group(); g.add(box(1.4, 0.3, 0.5, '#f4f1ea', 0, 0, 0), box(1.2, 0.08, 0.44, '#8a5a34', 0, 0.3, 0)); g.add(cyl(0.03, 1.6, '#6b4a2a', 0, 0.3, 0)); const sg = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([0, 0.45, 0, 0, 1.9, 0, 0.75, 0.45, 0], 3)); sg.computeVertexNormals(); const sail = new T.Mesh(sg, mat(col, { side: T.DoubleSide })); sail.castShadow = true; g.add(sail); return g; };
    for (let i = 0; i < 3; i++) { const b = boat(['#ffffff', '#ff8a3d', '#4fb3d9'][i]); b.userData = { r: 0, a: i * 2.1, v: 0.025 + i * 0.008 }; boats.add(b); }

    // ── animazioni e stato
    const anims = []; // funzioni (t, dt) chiamate a ogni frame
    const picks = []; // oggetti toccabili
    let half = 12, ghost = null, gridLines = null, seen = new Set(), first = true;
    const view = { tx: 0, tz: 0, az: Math.PI / 4, zoom: 1, el: 0.62 }, goal = { ...view };
    const cellPos = (slot, x, y) => [slot[0] * S + x - 2.5, slot[1] * S + y - 2.5];
    const lotPos = (slot, lx, ly) => [slot[0] * S + lx * 3 - 1.5, slot[1] * S + ly * 3 - 1.5];
    const seenLots = new Set();
    const rioneCenter = (uid) => { const s2 = slotOf(uid); if (!s2) return null; const L = lotsOf(uid), xs = L.map((l) => l[0]), ys = L.map((l) => l[1]); return [s2[0] * S + ((Math.min(...xs) + Math.max(...xs) + 1) * 3) / 2 - 3, s2[1] * S + ((Math.min(...ys) + Math.max(...ys) + 1) * 3) / 2 - 3]; };
    function dropIn(g, x, z) { const t0 = performance.now(); g.position.y = 4; anims.push(Object.assign(() => { const k = Math.min(1, (performance.now() - t0) / 650); g.position.y = k < 1 ? 4 * (1 - k * k) : 0; if (k >= 1 && !g.userData.landed) { g.userData.landed = 1; dust(x, z); dust(x + 1, z - 1); if (PREMIUM) { onda(x, z); const [sx, sy] = aSchermo(g, 0.3); confetti(sx, sy, 24, ['🧩', '✨', '🌼', '🌳', '⭐']); } } }, { dyn: 1 })); }

    function shopModel(kind, lvl, seed, lux = false) {
      if (lux) return luxShopModel(kind, lvl, seed);
      const c = CAT[kind], gc = GOODS[c.good].col, g = new T.Group();
      const floors = Math.min(5, 1 + Math.floor((lvl - 1) / 2)), fh = 0.42, w = 0.74 + Math.min(lvl, 10) * 0.01, H = 0.12 + floors * fh;
      g.add(box(0.9, 0.12, 0.9, '#cdbf9f'));
      g.add(box(w, floors * fh, w, c.wall, 0, 0.12, 0));
      for (let f = 0; f < floors; f++) { const y = 0.12 + f * fh + 0.17; if (f) g.add(mesh('box', winMat, 0.14, 0.16, 0.02, -0.18, y + 0.08, w / 2 + 0.005), mesh('box', winMat, 0.14, 0.16, 0.02, 0.18, y + 0.08, w / 2 + 0.005)); g.add(mesh('box', winMat, 0.02, 0.16, 0.14, w / 2 + 0.005, y + 0.08, 0), mesh('box', winMat, 0.02, 0.16, 0.14, -w / 2 - 0.005, y + 0.08, 0)); }
      g.add(box(0.18, 0.26, 0.03, '#5b3a22', -0.17, 0.12, w / 2), mesh('box', winMat, 0.26, 0.2, 0.02, 0.15, 0.36, w / 2 + 0.006));
      const aw = box(w + 0.06, 0.04, 0.24, gc, 0, 0.44, w / 2 + 0.1); aw.rotation.x = 0.35; g.add(aw);
      for (let i = 0; i < 4; i++) g.add(box(0.06, 0.05, 0.02, '#ffffff', -w / 2 + 0.12 + i * (w / 4), 0.4, w / 2 + 0.215));
      g.add(roof(w + 0.18, 0.34 + lvl * 0.01, w + 0.18, lvl >= 10 ? '#e0b030' : '#c4553a', H));
      const sign = label(c.ico, { size: 0.32, bg: 'rgba(255,255,255,.95)', border: gc }); sign.position.set(0, H + 0.62, 0); g.add(sign);
      if (lvl >= 5) { g.add(cyl(0.015, 0.5, '#555', w / 2 - 0.06, H, -w / 2 + 0.06), box(0.22, 0.13, 0.01, gc, w / 2 + 0.05, H + 0.36, -w / 2 + 0.06)); }
      const ext = { forno: () => smoke(g, 0.22, H + 0.1, -0.18, '#c97f4c'), torrefazione: () => smoke(g, -0.22, H + 0.1, -0.2, '#7a5236'),
        cantina: () => { for (let i = 0; i < 2; i++) { const b = cyl(0.1, 0.2, '#7a4a2a', w / 2 + 0.06, 0.12, -0.2 + i * 0.22); b.rotation.z = Math.PI / 2; b.position.y = 0.22; g.add(b); } },
        pescheria: () => { g.add(box(0.26, 0.1, 0.18, '#4a90c8', 0.2, 0.12, w / 2 + 0.2), box(0.2, 0.03, 0.12, '#cfe6f3', 0.2, 0.22, w / 2 + 0.2)); },
        fioraio: () => { for (let i = 0; i < 4; i++) { g.add(cyl(0.05, 0.08, '#b05a32', -0.3 + i * 0.2, 0.12, w / 2 + 0.24), mesh('ball', mat(['#ff6fa8', '#ffd23f', '#b06fff', '#ff6a3d'][i]), 0.06, 0.06, 0.06, -0.3 + i * 0.2, 0.26, w / 2 + 0.24)); } },
        caseificio: () => { g.add(cyl(0.12, 0.07, '#f2c94c', 0.22, 0.12, w / 2 + 0.2), cyl(0.09, 0.06, '#f6d76c', 0.22, 0.19, w / 2 + 0.2)); } };
      ext[kind]?.(); if (lux) luxShop(g, w, H, gc); return { g, H };
    }
    // ✨ dettagli del Borgo Premium
    const FIORI = ['#ff6fa8', '#ffd23f', '#ff6a3d', '#ffffff', '#b06fff'];
    function fioriera(g, x, y, z, seed, rotY = 0) { const f = new T.Group(); f.add(box(0.26, 0.06, 0.08, '#8a5a34'), box(0.24, 0.03, 0.06, '#5d8a3a', 0, 0.06, 0)); for (let i = 0; i < 4; i++) f.add(mesh('ball', mat(FIORI[(seed + i) % 5]), 0.035, 0.035, 0.035, -0.09 + i * 0.06, 0.1, 0, false)); f.position.set(x, y, z); f.rotation.y = rotY; g.add(f); }
    const lineaMat = new T.MeshBasicMaterial({ color: 0x3a2414, side: T.BackSide });
    function contorno(g) { // contorno scuro sottile "a cartone" sui volumi principali
      const add = []; g.traverse((o) => { if (!o.isMesh || !o.userData.ol) return; o.geometry.boundingBox || o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox, sz = new T.Vector3(); bb.getSize(sz); const ctr = new T.Vector3(); bb.getCenter(ctr);
        const l = new T.Mesh(o.geometry, lineaMat), t = 0.014, s = o.scale; l.scale.set(s.x * (1 + (2 * t) / Math.max(0.01, sz.x * s.x)), s.y * (1 + (2 * t) / Math.max(0.01, sz.y * s.y)), s.z * (1 + (2 * t) / Math.max(0.01, sz.z * s.z)));
        l.position.copy(o.position); l.rotation.copy(o.rotation); const off = ctr.clone().multiply(s).sub(ctr.clone().multiply(l.scale)).applyEuler(o.rotation); l.position.add(off); add.push([o.parent, l]); });
      add.forEach(([p, l]) => p.add(l));
    }
    function luxHouse(g, w, floors, fh, H, seed) {
      const d = (w * 0.9) / 2;
      for (let f = 0; f < floors; f++) for (const sx of [-0.15, 0.15]) fioriera(g, sx, 0.1 + f * fh + 0.1, d + 0.05, seed + f);
      g.add(box(w + 0.2, 0.05, 0.06, '#7a2e20', 0, H + 0.27, 0)); // colmo del tetto
      g.add(box(0.1, 0.22, 0.1, '#9b3d2f', 0.17, H + 0.06, -0.12), box(0.13, 0.03, 0.13, '#5a2a20', 0.17, H + 0.28, -0.12));
      smoke(g, 0.17, H + 0.32, -0.12, '#9b3d2f', true);
      g.add(box(0.2, 0.02, 0.1, '#e0d3b8', 0, 0.1, d + 0.08)); // scalino
      if (seed % 2) { g.add(cyl(0.07, 0.1, '#b05a32', -0.3, 0.1, d + 0.12), mesh('ball', mat('#4c9b55'), 0.1, 0.12, 0.1, -0.3, 0.27, d + 0.12)); }
    }
    function luxShop(g, w, H, gc) {
      const d = w / 2;
      for (const sx of [-1, 1]) { const lp = new T.Group(); lp.add(box(0.03, 0.12, 0.03, '#2f3a40', 0, 0, 0), mesh('box', lampMat, 0.06, 0.08, 0.06, 0, -0.06, 0, false)); const gl = glowSprite(0.7); gl.position.y = -0.05; lp.add(gl); anims.push((t) => { gl.material.opacity = night * 0.85; }); lp.position.set(sx * (w / 2 - 0.02), 0.42, d + 0.07); g.add(lp); }
      g.add(box(w + 0.1, 0.05, w + 0.1, '#f2c94c', 0, H - 0.03, 0)); // cornice dorata sotto il tetto
      for (const sx of [-0.33, 0.33]) g.add(cyl(0.06, 0.09, '#b05a32', sx, 0.12, d + 0.3), mesh('ball', mat(sx < 0 ? '#ff6fa8' : '#ffd23f'), 0.08, 0.08, 0.08, sx, 0.27, d + 0.3));
      g.add(box(0.5, 0.02, 0.3, gc, 0, 0.12, d + 0.32)); // tappetino davanti alla porta
    }
    function smoke(g, x, y, z, col, soloFumo = false) {
      if (!soloFumo)
      g.add(box(0.12, 0.3, 0.12, col, x, y - 0.1, z));
      const puffs = []; for (let i = 0; i < 4; i++) { const p = mesh('ball', mat('#e8e8e8', { transparent: true, opacity: 0.7, roughness: 1 }), 0.08, 0.08, 0.08, x, y + 0.25, z, false); p.userData.o = i / 4; puffs.push(p); g.add(p); }
      anims.push((t) => puffs.forEach((p) => { const k = (t * 0.25 + p.userData.o) % 1; p.position.y = y + 0.25 + k * 0.9; p.position.x = x + Math.sin(k * 4 + p.userData.o * 9) * 0.08; const s = 0.06 + k * 0.14; p.scale.set(s, s, s); p.material.opacity = 0.7 * (1 - k); }));
    }
    const PALETTE = ['#f2d0a4', '#e8a87c', '#f6e7b4', '#d4e2c8', '#c9d8ea', '#efc2c2', '#f4d7b8', '#e2cfe8'];
    function houseModel(lvl, seed, lux = false) {
      if (lux) return luxHouseModel(lvl, seed);
      const g = new T.Group(), col = PALETTE[seed % PALETTE.length], floors = Math.min(5, lvl), fh = 0.38, w = 0.64, H = 0.1 + floors * fh;
      g.add(box(0.8, 0.1, 0.8, '#cdbf9f'), box(w, floors * fh, w * 0.9, col, 0, 0.1, 0));
      for (let f = 0; f < floors; f++) { const y = 0.1 + f * fh + 0.14; for (const sx of [-0.15, 0.15]) { g.add(mesh('box', winMat, 0.12, 0.15, 0.02, sx, y + 0.075, (w * 0.9) / 2 + 0.006)); g.add(box(0.04, 0.15, 0.02, '#3f7a4a', sx - 0.09, y, (w * 0.9) / 2 + 0.01), box(0.04, 0.15, 0.02, '#3f7a4a', sx + 0.09, y, (w * 0.9) / 2 + 0.01)); } g.add(mesh('box', winMat, 0.02, 0.15, 0.12, w / 2 + 0.006, y + 0.075, 0)); }
      if (floors > 1) g.add(box(w * 0.6, 0.03, 0.12, '#ffffff', 0, 0.1 + fh, (w * 0.9) / 2 + 0.06));
      g.add(box(0.14, 0.2, 0.02, '#6b3f22', 0, 0.1, (w * 0.9) / 2 + 0.005), roof(w + 0.14, 0.3, w * 0.9 + 0.14, '#b94a32', H));
      if (seed % 3 === 0 && !lux) g.add(box(0.08, 0.2, 0.08, '#a8453a', 0.16, H + 0.05, -0.1));
      if (lux) luxHouse(g, w, floors, fh, H, seed);
      return { g, H };
    }
    // ═══ Borgo Premium: modelli dedicati, forme arrotondate e dettagli ═══
    const rbCache = new Map();
    function rbGeo(w, h, d, r) {
      const k = [w, h, d, r].map((v) => v.toFixed(3)).join(); if (rbCache.has(k)) return rbCache.get(k);
      const b = Math.max(0.002, Math.min(r, w / 2 - 0.002, h / 2 - 0.002, d / 2 - 0.002)), sw = w - 2 * b, sh = h - 2 * b, cr = Math.min(b * 0.8, sw / 2 - 0.001, sh / 2 - 0.001);
      const s = new T.Shape(), x0 = -sw / 2, y0 = -sh / 2;
      if (cr > 0.002) { s.moveTo(x0 + cr, y0); s.lineTo(x0 + sw - cr, y0); s.quadraticCurveTo(x0 + sw, y0, x0 + sw, y0 + cr); s.lineTo(x0 + sw, y0 + sh - cr); s.quadraticCurveTo(x0 + sw, y0 + sh, x0 + sw - cr, y0 + sh); s.lineTo(x0 + cr, y0 + sh); s.quadraticCurveTo(x0, y0 + sh, x0, y0 + sh - cr); s.lineTo(x0, y0 + cr); s.quadraticCurveTo(x0, y0, x0 + cr, y0); }
      else { s.moveTo(x0, y0); s.lineTo(x0 + sw, y0); s.lineTo(x0 + sw, y0 + sh); s.lineTo(x0, y0 + sh); s.closePath(); }
      const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 3 });
      g.center(); g.computeVertexNormals(); rbCache.set(k, g); return g;
    }
    const sm = (c) => mat(c, { flatShading: false });
    // scatola arrotondata: (x, y, z) = centro alla base, come box()
    const rb = (w, h, d, c, x = 0, y = 0, z = 0, r = 0.02, sh = true) => { const o = new T.Mesh(rbGeo(w, h, d, r), typeof c === 'object' ? c : sm(c)); o.position.set(x, y + h / 2, z); o.castShadow = sh; o.receiveShadow = true; return o; };
    const sfera = (r, c, x, y, z, sy = 1) => { const o = new T.Mesh(G.sph, typeof c === 'object' ? c : sm(c)); o.scale.set(r, r * sy, r); o.position.set(x, y, z); o.castShadow = r > 0.08; o.receiveShadow = true; return o; };
    const tono = (hex, dl, ds = 0) => '#' + new T.Color(hex).offsetHSL(0, ds, dl).getHexString();
    G.half = new T.CylinderGeometry(1, 1, 1, 16, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2); // mezzo cilindro: arco
    G.tronco = new T.CylinderGeometry(0.65, 1, 1, 9); G.cono = new T.ConeGeometry(1, 1, 12); G.tondo = new T.CylinderGeometry(1, 1, 1, 18);
    const prismi = new Map();
    function prisma(W, D, h) { // timpano triangolare: base D lungo z, punta in alto, spessore W lungo x
      const k = [W, D, h].map((v) => v.toFixed(3)).join(); if (prismi.has(k)) return prismi.get(k);
      const s = new T.Shape(); s.moveTo(-D / 2, 0); s.lineTo(D / 2, 0); s.lineTo(0, h); s.closePath();
      const g = new T.ExtrudeGeometry(s, { depth: W, bevelEnabled: false }); g.translate(0, 0, -W / 2); g.rotateY(Math.PI / 2); g.computeVertexNormals(); prismi.set(k, g); return g;
    }
    const PLASTER = ['#f6dfb4', '#f3c79f', '#f8eecb', '#e0ecd0', '#d6e4f3', '#f4d2cf', '#f7e0c4', '#e9dbf0'];
    const TEGOLE = ['#d0583a', '#bf4a30', '#5d82b0', '#a95c3a', '#cf7040', '#7b6fb0'];
    const IMPOSTE = ['#3f8a52', '#2f78a0', '#8c4f2c', '#6b9a3c', '#b0473c'];
    function tettoLux(g, w, d, y, hgt, col, wall) {
      const W = w + 0.16, D = d + 0.16, a = Math.atan2(hgt, D / 2), L = Math.hypot(D / 2, hgt) + 0.05, rows = 4, hf = hgt * (d / D); y -= hgt - hf; // il tetto poggia sul muro, la gronda sporge appena sotto
      const riemp = new T.Mesh(prisma(w, d, hf), sm(wall)); riemp.position.y = y + hgt - hf; riemp.castShadow = true; riemp.receiveShadow = true; riemp.userData.ol = 1; g.add(riemp);
      for (const s of [-1, 1]) for (let r = 0; r < rows; r++) {
        const dist = (r + 0.5) * (L / rows), o = new T.Mesh(rbGeo(W, 0.05, L / rows + 0.035, 0.018), sm(tono(col, r % 2 ? -0.03 : 0.02)));
        o.position.set(0, y + hgt - Math.sin(a) * dist + 0.02, s * Math.cos(a) * dist); o.rotation.x = s * (a + 0.07); o.castShadow = true; o.receiveShadow = true; if (r === rows - 1) o.userData.ol = 1; g.add(o);
        const gm = mat(tono(col, -0.1)), nn = Math.round(W / 0.085); for (let q = 1; q < nn; q++) { const gr = new T.Mesh(G.box, gm); gr.scale.set(0.012, 0.012, L / rows + 0.02); gr.position.set(-W / 2 + q * (W / nn) + (r % 2) * (W / nn / 2) * (q < nn - 1 ? 1 : 0), 0.026, 0); o.add(gr); }
      }
      const cap = new T.Mesh(G.tondo, sm(tono(col, -0.12))); cap.scale.set(0.04, W - 0.02, 0.04); cap.rotation.z = Math.PI / 2; cap.position.set(0, y + hgt + 0.035, 0); cap.castShadow = true; g.add(cap);
      for (const sx of [-1, 1]) { const ob = new T.Mesh(G.tondo, sm('#fff7e6')); ob.scale.set(0.055, 0.02, 0.055); ob.rotation.z = Math.PI / 2; ob.position.set(sx * (w / 2 + 0.008), y + hgt - hf * 0.62, 0); g.add(ob); const og = new T.Mesh(G.tondo, winMat); og.scale.set(0.038, 0.024, 0.038); og.rotation.z = Math.PI / 2; og.position.copy(ob.position); g.add(og); }
    }
    function finestra(g, x, y, z, rotY, imp, fiori, seed) { // y = davanzale
      const f = new T.Group();
      f.add(rb(0.16, 0.21, 0.03, '#fffaf0', 0, 0, 0, 0.012, false));
      f.add(mesh('box', winMat, 0.115, 0.165, 0.012, 0, 0.105, 0.012, false));
      f.add(mesh('box', mat('#fffaf0'), 0.012, 0.165, 0.008, 0, 0.105, 0.02, false), mesh('box', mat('#fffaf0'), 0.115, 0.012, 0.008, 0, 0.12, 0.02, false));
      f.add(rb(0.2, 0.025, 0.06, '#ece2cc', 0, -0.02, 0.02, 0.01, false));
      for (const sx of [-1, 1]) { const im = new T.Group(); im.add(rb(0.07, 0.205, 0.016, imp, 0, 0, 0, 0.006, false)); for (let i = 0; i < 4; i++) im.add(mesh('box', mat(tono(imp, -0.08)), 0.056, 0.008, 0.006, 0, 0.035 + i * 0.045, 0.009, false)); im.position.set(sx * 0.12, 0.002, 0.012); im.rotation.y = sx * 0.35; f.add(im); }
      if (fiori) { f.add(rb(0.17, 0.045, 0.055, '#9a6236', 0, -0.075, 0.045, 0.01, false), mesh('box', mat('#4f8a36'), 0.15, 0.02, 0.04, 0, -0.02, 0.045, false)); for (let i = 0; i < 5; i++) f.add(sfera(0.024, FIORI[(seed + i) % 5], -0.064 + i * 0.032, -0.005 + (i % 2) * 0.012, 0.05)); }
      f.position.set(x, y, z); f.rotation.y = rotY; g.add(f);
    }
    function porta(g, x, y, z, col) {
      const p = new T.Group();
      p.add(rb(0.22, 0.27, 0.03, '#e9dfc9', 0, 0, 0, 0.012, false)); const ar = new T.Mesh(G.half, sm('#e9dfc9')); ar.scale.set(0.11, 0.11, 0.03); ar.position.set(0, 0.27, 0); p.add(ar);
      p.add(rb(0.15, 0.25, 0.03, col, 0, 0, 0.012, 0.01, false)); const at = new T.Mesh(G.half, sm(col)); at.scale.set(0.075, 0.075, 0.03); at.position.set(0, 0.25, 0.012); p.add(at);
      for (const sx of [-0.035, 0.035]) p.add(mesh('box', mat(tono(col, -0.07)), 0.05, 0.18, 0.008, sx, 0.13, 0.03, false));
      p.add(sfera(0.014, mat('#f2c94c', { metalness: 0.6, roughness: 0.3 }), 0.05, 0.13, 0.035));
      p.add(rb(0.28, 0.035, 0.11, '#d9cdb2', 0, -0.035, 0.05, 0.012, false));
      const lt = new T.Group(); lt.add(mesh('box', mat('#2f3a40'), 0.012, 0.012, 0.06, 0, 0, -0.03, false), mesh('box', lampMat, 0.04, 0.055, 0.04, 0, -0.035, 0, false), mesh('cone', mat('#2f3a40'), 0.035, 0.03, 0.035, 0, 0.005, 0, false));
      const gl = glowSprite(0.55); gl.position.y = -0.03; lt.add(gl); anims.push(() => { gl.material.opacity = night * 0.8; }); lt.position.set(0.16, 0.3, 0.06); p.add(lt);
      p.position.set(x, y, z); g.add(p);
    }
    function camino(g, x, y, z) { g.add(rb(0.11, 0.3, 0.11, '#b5553f', x, y, z, 0.012), rb(0.14, 0.04, 0.14, '#6a3226', x, y + 0.3, z, 0.01)); for (let i = 0; i < 3; i++) g.add(mesh('box', mat('#8e3f2e'), 0.112, 0.008, 0.112, x, y + 0.08 + i * 0.08, z, false)); smoke(g, x, y + 0.34, z, '#000', true); }
    function luxHouseModel(lvl, seed) {
      const g = new T.Group(), floors = Math.min(5, lvl), fh = 0.36, w = 0.66, d = 0.56, H = 0.12 + floors * fh, fz = d / 2;
      const wall = PLASTER[seed % PLASTER.length], tet = TEGOLE[(seed >>> 3) % TEGOLE.length], imp = IMPOSTE[(seed >>> 6) % IMPOSTE.length];
      g.add(rb(0.88, 0.1, 0.84, '#d6c9ad', 0, 0, 0, 0.035));
      for (let i = 0; i < 7; i++) g.add(rb(0.11, 0.05, 0.05, i % 2 ? '#c9bb9e' : '#ddd1b8', -0.36 + i * 0.12, 0.02, 0.405, 0.015, false));
      const body = rb(w, floors * fh, d, wall, 0, 0.1, 0, 0.03); body.userData.ol = 1; g.add(body);
      g.add(rb(w + 0.035, 0.11, d + 0.035, '#c8b99b', 0, 0.1, 0, 0.02, false));
      for (let f = 1; f < floors; f++) g.add(rb(w + 0.03, 0.028, d + 0.03, '#fff3dc', 0, 0.1 + f * fh - 0.014, 0, 0.01, false));
      for (const sx of [-1, 1]) for (let i = 0; i < floors * 3; i++) g.add(rb(i % 2 ? 0.075 : 0.105, fh / 3 - 0.018, 0.04, '#f3ebd9', sx * (w / 2 - 0.03), 0.11 + i * (fh / 3), fz + 0.004, 0.008, false));
      g.add(rb(0.04, floors * fh, 0.075, '#f3ebd9', w / 2 + 0.004, 0.1, fz - 0.03, 0.008, false), rb(0.04, floors * fh, 0.075, '#f3ebd9', -w / 2 - 0.004, 0.1, fz - 0.03, 0.008, false));
      for (let f = 0; f < floors; f++) {
        const y = 0.1 + f * fh + 0.1;
        if (f === 0) { porta(g, 0, 0.1, fz + 0.005, ['#7a4426', '#2f6f8f', '#8c2f2f', '#3f7a4a'][seed % 4]); finestra(g, 0.21, y + 0.01, fz + 0.005, 0, imp, false, seed); finestra(g, -0.21, y + 0.01, fz + 0.005, 0, imp, false, seed); }
        else for (const sx of [-0.15, 0.15]) finestra(g, sx, y, fz + 0.005, 0, imp, true, seed + f);
        finestra(g, w / 2 + 0.005, y, 0, Math.PI / 2, imp, f > 0, seed + 3 + f); finestra(g, -w / 2 - 0.005, y, 0, -Math.PI / 2, imp, false, seed);
      }
      if (floors > 1) { const by = 0.1 + fh; g.add(rb(0.52, 0.035, 0.13, '#efe6d2', 0, by - 0.035, fz + 0.06, 0.012)); for (let i = 0; i < 9; i++) g.add(mesh('box', mat('#2f3a40'), 0.008, 0.09, 0.008, -0.24 + i * 0.06, by + 0.045, fz + 0.115, false)); g.add(rb(0.52, 0.016, 0.016, '#2f3a40', 0, by + 0.09, fz + 0.115, 0.006, false)); }
      tettoLux(g, w, d, H, 0.3, tet, wall);
      camino(g, 0.18, H + 0.05, -0.1);
      if (seed % 2) g.add(rb(0.09, 0.08, 0.09, '#c7663e', -0.36, 0.1, fz + 0.12, 0.015), sfera(0.075, '#4f9e48', -0.36, 0.25, fz + 0.12, 1.1), sfera(0.03, '#ff6fa8', -0.33, 0.3, fz + 0.16));
      else g.add(rb(0.07, 0.36, 0.07, '#9a6a3a', -0.37, 0.1, fz + 0.1, 0.01), sfera(0.09, '#6fbf5a', -0.37, 0.52, fz + 0.1, 1.3)); // rampicante
      return { g, H };
    }
    function luxShopModel(kind, lvl, seed) {
      const c = CAT[kind], gc = GOODS[c.good].col, g = new T.Group();
      const floors = Math.min(5, 1 + Math.floor((lvl - 1) / 2)), fh = 0.42, w = 0.76, d = 0.66, H = 0.12 + floors * fh, fz = d / 2;
      const imp = IMPOSTE[(seed >>> 4) % IMPOSTE.length];
      g.add(rb(0.92, 0.12, 0.92, '#d6c9ad', 0, 0, 0, 0.035));
      for (let i = 0; i < 8; i++) g.add(rb(0.1, 0.05, 0.05, i % 2 ? '#c9bb9e' : '#ddd1b8', -0.39 + i * 0.112, 0.03, 0.445, 0.015, false));
      const body = rb(w, floors * fh, d, c.wall, 0, 0.12, 0, 0.03); body.userData.ol = 1; g.add(body);
      for (let f = 1; f < floors; f++) g.add(rb(w + 0.03, 0.03, d + 0.03, '#fff3dc', 0, 0.12 + f * fh - 0.015, 0, 0.01, false));
      // vetrina di legno con merce esposta
      g.add(rb(w - 0.06, 0.34, 0.04, '#6b3f22', 0, 0.12, fz, 0.012));
      g.add(mesh('box', winMat, 0.34, 0.22, 0.012, 0.13, 0.29, fz + 0.022, false));
      for (let i = 0; i < 4; i++) g.add(sfera(0.032, gc, 0.02 + i * 0.075, 0.215, fz + 0.035));
      g.add(rb(0.38, 0.025, 0.05, '#4d2c16', 0.13, 0.17, fz + 0.03, 0.008, false));
      g.add(rb(0.12, 0.26, 0.02, '#4d2c16', -0.21, 0.12, fz + 0.022, 0.01, false), mesh('box', winMat, 0.07, 0.1, 0.01, -0.21, 0.32, fz + 0.034, false), sfera(0.013, mat('#f2c94c', { metalness: 0.6, roughness: 0.3 }), -0.17, 0.25, fz + 0.04));
      g.add(rb(0.22, 0.03, 0.1, '#d9cdb2', -0.21, 0.12, fz + 0.07, 0.01, false));
      // tenda a strisce con smerlo
      const n = 7, sw = (w + 0.1) / n, aw = new T.Group();
      for (let i = 0; i < n; i++) { const cc = i % 2 ? '#fffaf0' : gc; aw.add(rb(sw + 0.002, 0.022, 0.28, cc, -(w + 0.1) / 2 + sw * (i + 0.5), 0, 0, 0.006, true)); const sc = new T.Mesh(G.half, sm(cc)); sc.scale.set(sw / 2, sw / 2.2, 0.016); sc.rotation.z = Math.PI; sc.position.set(-(w + 0.1) / 2 + sw * (i + 0.5), 0.01, 0.14); aw.add(sc); }
      aw.position.set(0, 0.5, fz + 0.13); aw.rotation.x = 0.42; g.add(aw);
      for (const sx of [-1, 1]) g.add(mesh('box', mat('#2f3a40'), 0.012, 0.012, 0.24, sx * (w / 2 + 0.03), 0.52, fz + 0.1, false));
      for (let f = 1; f < floors; f++) { const y = 0.12 + f * fh + 0.12; for (const sx of [-0.18, 0.18]) finestra(g, sx, y, fz + 0.005, 0, imp, true, seed + f + (sx > 0 ? 2 : 0)); }
      for (let f = 0; f < floors; f++) { const y = 0.12 + f * fh + 0.12; finestra(g, w / 2 + 0.005, y, 0, Math.PI / 2, imp, f > 0, seed + f); finestra(g, -w / 2 - 0.005, y, 0, -Math.PI / 2, imp, false, seed + f); }
      // insegna a bandiera
      const ins = new T.Group(); ins.add(mesh('box', mat('#2f3a40'), 0.2, 0.014, 0.014, 0.1, 0, 0, false), mesh('box', mat('#2f3a40'), 0.006, 0.05, 0.006, 0.06, -0.03, 0, false), mesh('box', mat('#2f3a40'), 0.006, 0.05, 0.006, 0.16, -0.03, 0, false));
      const tab = new T.Group(); tab.add(rb(0.02, 0.17, 0.2, '#f2c94c', 0, -0.17, 0, 0.01, false), rb(0.026, 0.13, 0.16, gc, 0, -0.15, 0, 0.01, false)); tab.position.x = 0.11; ins.add(tab);
      anims.push((t) => { tab.rotation.x = Math.sin(t * 1.7 + seed) * 0.08; });
      ins.position.set(w / 2, 0.74, fz - 0.08); g.add(ins);
      // lanterne
      for (const sx of [-1, 1]) { const lp = new T.Group(); lp.add(mesh('box', mat('#2f3a40'), 0.012, 0.012, 0.07, 0, 0, -0.035, false), mesh('box', lampMat, 0.05, 0.07, 0.05, 0, -0.045, 0, false), mesh('cone', mat('#2f3a40'), 0.045, 0.04, 0.045, 0, 0.01, 0, false)); const gl = glowSprite(0.7); gl.position.y = -0.04; lp.add(gl); anims.push(() => { gl.material.opacity = night * 0.85; }); lp.position.set(sx * (w / 2 - 0.01), 0.44, fz + 0.07); g.add(lp); }
      tettoLux(g, w, d, H, 0.34 + Math.min(lvl, 10) * 0.008, lvl >= 10 ? '#e0b030' : TEGOLE[seed % 3], c.wall);
      if (kind === 'forno' || kind === 'torrefazione') camino(g, -0.2, H + 0.05, -0.15);
      if (lvl >= 5) { g.add(cyl(0.012, 0.5, '#555', w / 2 - 0.08, H + 0.1, -d / 2 + 0.08)); const fl = rb(0.2, 0.12, 0.012, gc, w / 2 + 0.03, H + 0.44, -d / 2 + 0.08, 0.004, false); g.add(fl); anims.push((t) => { fl.rotation.y = Math.sin(t * 3 + seed) * 0.3; }); }
      // davanti alla bottega
      const fr = fz + 0.27;
      const extra = {
        pescheria: () => { g.add(rb(0.3, 0.12, 0.18, '#3d84bd', 0.22, 0.12, fr, 0.02), rb(0.26, 0.03, 0.14, '#dff1fb', 0.22, 0.24, fr, 0.01)); for (let i = 0; i < 3; i++) g.add(sfera(0.03, '#9fb6c8', 0.14 + i * 0.08, 0.28, fr, 0.5)); },
        fioraio: () => { for (let i = 0; i < 4; i++) g.add(rb(0.09, 0.09, 0.09, '#c7663e', -0.3 + i * 0.2, 0.12, fr, 0.015), sfera(0.06, FIORI[i], -0.3 + i * 0.2, 0.28, fr), sfera(0.035, '#4f9e48', -0.27 + i * 0.2, 0.24, fr + 0.02)); },
        caseificio: () => { const fo = new T.Mesh(G.tondo, sm('#f2c94c')); fo.scale.set(0.12, 0.08, 0.12); fo.position.set(0.24, 0.16, fr); g.add(fo); const f2 = fo.clone(); f2.scale.set(0.09, 0.07, 0.09); f2.position.y = 0.235; g.add(f2); },
        cantina: () => { for (let i = 0; i < 2; i++) { const b = new T.Mesh(G.tondo, sm('#8a5230')); b.scale.set(0.1, 0.22, 0.1); b.rotation.z = Math.PI / 2; b.position.set(0.26, 0.22, fr - 0.1 + i * 0.22); g.add(b); for (const dx of [-0.07, 0.07]) { const r = new T.Mesh(G.tondo, sm('#3a3a3a')); r.scale.set(0.103, 0.015, 0.103); r.rotation.z = Math.PI / 2; r.position.set(0.26 + dx, 0.22, fr - 0.1 + i * 0.22); g.add(r); } } },
      };
      if (extra[kind]) extra[kind]();
      else { for (const sx of [0.18, 0.34]) { g.add(rb(0.14, 0.1, 0.12, '#b07a44', sx, 0.12, fr, 0.012)); for (let i = 0; i < 3; i++) g.add(sfera(0.028, gc, sx - 0.04 + i * 0.04, 0.245, fr)); } }
      for (const sx of [-0.4]) g.add(rb(0.09, 0.09, 0.09, '#c7663e', sx, 0.12, fr, 0.015), sfera(0.07, '#4f9e48', sx, 0.27, fr, 1.2));
      const sign = label(c.ico, { size: 0.32, bg: 'rgba(255,255,255,.95)', border: gc }); sign.position.set(0, H + 0.72, 0); g.add(sign);
      return { g, H };
    }
    function luxTree(g, seed) {
      const pine = seed % 3 === 0;
      const tr = new T.Mesh(G.tronco, sm('#8a5a3a')); tr.scale.set(0.055, 0.38, 0.055); tr.position.y = 0.19; tr.castShadow = true; g.add(tr);
      if (pine) { [[0.34, 0.42, 0.44, '#3c8c4d'], [0.27, 0.36, 0.66, '#48a058'], [0.19, 0.3, 0.86, '#58b466']].forEach(([r, h, y, c]) => { const o = new T.Mesh(G.cono, sm(c)); o.scale.set(r, h, r); o.position.y = y; o.castShadow = true; o.receiveShadow = true; g.add(o); }); }
      else {
        const verdi = ['#4f9f46', '#62b552', '#57aa4b', '#72c25e'];
        [[0, 0.62, 0, 0.3], [0.17, 0.55, 0.07, 0.2], [-0.16, 0.56, -0.05, 0.21], [0.03, 0.8, -0.02, 0.21], [-0.05, 0.6, 0.17, 0.18], [0.08, 0.66, -0.16, 0.18]].forEach(([x, y, z, r], i) => g.add(sfera(r, verdi[(i + seed) % 4], x, y, z, 0.92)));
        if (seed % 4 === 1) for (let i = 0; i < 6; i++) { const a = i * 1.1 + seed, hh = 0.5 + (i % 3) * 0.12; g.add(sfera(0.03, seed % 8 === 1 ? '#ffb3cf' : '#e8453c', Math.cos(a) * 0.27, hh, Math.sin(a) * 0.27)); }
      }
      const s = 0.85 + (seed % 5) * 0.08; g.scale.setScalar(s); const ph = (seed % 97) / 15;
      anims.push((t) => { g.rotation.z = Math.sin(t * 1.3 + ph) * 0.03; g.rotation.x = Math.cos(t * 1.1 + ph) * 0.02; });
      return { g, H: 0.95 };
    }
    function cespuglio(g, x, z, seed, k = 1, y0 = 0.1) { const v = ['#4f9f46', '#62b552', '#72c25e']; g.add(sfera(0.13 * k, v[seed % 3], x, y0 + 0.07 * k, z, 0.85), sfera(0.09 * k, v[(seed + 1) % 3], x + 0.1 * k, y0 + 0.05 * k, z + 0.04 * k, 0.85)); if (seed % 3 === 0) g.add(sfera(0.022 * k, FIORI[seed % 5], x + 0.03, y0 + 0.17 * k, z + 0.06)); }
    function luxLampione(g, seed) {
      g.add(rb(0.14, 0.08, 0.14, '#2f3a40', 0, 0, 0, 0.02)); const p = new T.Mesh(G.tondo, sm('#2f3a40')); p.scale.set(0.03, 0.9, 0.03); p.position.y = 0.5; p.castShadow = true; g.add(p);
      g.add(rb(0.12, 0.03, 0.12, '#2f3a40', 0, 0.92, 0, 0.01), mesh('box', lampMat, 0.09, 0.13, 0.09, 0, 1.01, 0, false));
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(mesh('box', mat('#2f3a40'), 0.012, 0.13, 0.012, x * 0.047, 1.01, z * 0.047, false));
      const cp = new T.Mesh(G.cono, sm('#2f3a40')); cp.scale.set(0.09, 0.07, 0.09); cp.position.y = 1.11; g.add(cp); g.add(sfera(0.02, '#f2c94c', 0, 1.16, 0));
      const gl = glowSprite(1.4); gl.position.y = 1.02; g.add(gl); anims.push((t) => { gl.material.opacity = night * (0.75 + Math.sin(t * 7 + seed) * 0.08); });
      return { g, H: 1.2 };
    }
    // texture dipinte a mano: prato e acciottolato
    const texCache = new Map();
    function texPrato() {
      if (texCache.has('prato')) return texCache.get('prato');
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 420; i++) { const v = 226 + Math.floor(Math.random() * 29); x.fillStyle = `rgb(${v},${Math.min(255, v + 8)},${v - 12})`; const px = Math.random() * 128, py = Math.random() * 128; x.beginPath(); x.ellipse(px, py, 2 + Math.random() * 3, 1 + Math.random() * 2, Math.random() * 3, 0, 7); x.fill(); }
      const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; texCache.set('prato', t); return t;
    }
    function texSassi() {
      if (texCache.has('sassi')) return texCache.get('sassi');
      const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#b9a581'; x.fillRect(0, 0, 128, 128);
      for (let r = 0; r < 6; r++) for (let k = 0; k < 6; k++) { const px = k * 22 + (r % 2) * 11 + 11, py = r * 22 + 11, v = 228 + Math.floor(Math.random() * 24); x.fillStyle = `rgb(${v},${v - 18},${v - 50})`; x.beginPath(); x.ellipse(px % 128, py, 9 + Math.random() * 1.5, 8.5, Math.random(), 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.25)'; x.beginPath(); x.ellipse((px % 128) - 2, py - 3, 5, 3, 0, 0, 7); x.fill(); }
      const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; texCache.set('sassi', t); return t;
    }
    const texMats = new Map();
    function matTex(kind, col, rx, rz) { const k = kind + col + rx.toFixed(1) + rz.toFixed(1); if (!texMats.has(k)) { const t = (kind === 'prato' ? texPrato() : texSassi()).clone(); t.needsUpdate = true; t.repeat.set(rx, rz); const m = new T.MeshStandardMaterial({ color: col, map: t, roughness: 0.9 }); texMats.set(k, m); } return texMats.get(k); }
    function decorModel(kind, seed) {
      const g = new T.Group();
      if (kind === 'strada') { g.add(box(1, 0.05, 1, '#d6cab4', 0, 0, 0)); for (let i = 0; i < 6; i++) g.add(box(0.12, 0.012, 0.12, '#c2b49a', ((seed >>> i) % 7) / 8 - 0.4, 0.05, ((seed >>> (i + 3)) % 7) / 8 - 0.4)); return { g, H: 0.05, flat: true }; }
      if (kind === 'albero' && PREMIUM) return luxTree(g, seed);
      if (kind === 'lampione' && PREMIUM) return luxLampione(g, seed);
      if (kind === 'albero') { if (false) { const ph = seed % 7; anims.push((t) => { g.rotation.z = Math.sin(t * 1.4 + ph) * 0.035; g.rotation.x = Math.cos(t * 1.1 + ph) * 0.025; }); } const pine = seed % 3 === 0; g.add(cyl(0.05, 0.3, '#7a5236')); if (pine) { g.add(mesh('cone', mat('#3f8a4a'), 0.3, 0.5, 0.3, 0, 0.5, 0), mesh('cone', mat('#4c9b55'), 0.22, 0.4, 0.22, 0, 0.78, 0)); } else { g.add(mesh('ball', mat('#5aa856'), 0.32, 0.3, 0.32, 0, 0.5, 0), mesh('ball', mat('#6cba62'), 0.22, 0.2, 0.22, 0.12, 0.7, 0.05)); } const s = 0.85 + (seed % 5) * 0.08; g.scale.setScalar(s); const ph = (seed % 97) / 15; anims.push((t) => { g.rotation.z = Math.sin(t * 1.3 + ph) * 0.035; g.rotation.x = Math.cos(t * 1.1 + ph) * 0.02; }); return { g, H: 0.9 }; }
      if (kind === 'lampione') { g.add(cyl(0.035, 0.95, '#2f3a40'), box(0.1, 0.04, 0.1, '#2f3a40', 0, 0.95, 0), mesh('sph', lampMat, 0.08, 0.1, 0.08, 0, 1.05, 0, false)); const gl = glowSprite(1.3); gl.position.y = 1.05; g.add(gl); anims.push((t) => { gl.material.opacity = night * (0.75 + Math.sin(t * 7 + seed) * 0.08); }); return { g, H: 1.1 }; }
      if (kind === 'panchina') { g.add(box(0.6, 0.04, 0.2, '#9a6a3a', 0, 0.18, 0), box(0.6, 0.16, 0.03, '#9a6a3a', 0, 0.24, -0.09), box(0.04, 0.18, 0.18, '#3a3a3a', -0.25, 0, 0), box(0.04, 0.18, 0.18, '#3a3a3a', 0.25, 0, 0)); return { g, H: 0.4 }; }
      if (kind === 'aiuola') { g.add(box(0.8, 0.12, 0.8, '#c9b59a'), box(0.7, 0.04, 0.7, '#6b4a2a', 0, 0.12, 0)); const cols = ['#ff6fa8', '#ffd23f', '#ff6a3d', '#b06fff', '#ffffff']; for (let i = 0; i < 9; i++) g.add(mesh('ball', mat(cols[(seed + i) % 5]), 0.07, 0.07, 0.07, -0.22 + (i % 3) * 0.22, 0.22, -0.22 + Math.floor(i / 3) * 0.22)); return { g, H: 0.3 }; }
      if (kind === 'fontanella') { g.add(cyl(0.38, 0.18, '#d8cbb2'), cyl(0.31, 0.02, mat('#5fb4e6', { roughness: 0.2 }), 0, 0.16, 0), cyl(0.06, 0.4, '#d8cbb2', 0, 0.18, 0)); const w = mesh('sph', mat('#a8dcff', { transparent: true, opacity: 0.8, roughness: 0.1 }), 0.09, 0.09, 0.09, 0, 0.62, 0, false); g.add(w); anims.push((t) => { const s = 0.08 + Math.sin(t * 6) * 0.015; w.scale.set(s, s * 1.4, s); }); return { g, H: 0.7 }; }
      return { g: new T.Group(), H: 0 };
    }
    // ✨ momenti speciali del Borgo Premium
    const aSchermo = (obj, dy = 0) => { const v = new T.Vector3(); obj.getWorldPosition(v); v.y += dy; v.project(cam); const rc = renderer.domElement.getBoundingClientRect(); return [rc.left + ((v.x + 1) / 2) * rc.width, rc.top + ((1 - v.y) / 2) * rc.height]; };
    function stelline(par, x, y, z, n = 14, col = '#ffd23f') {
      const ms = []; for (let i = 0; i < n; i++) { const m = new T.Mesh(G.ball, new T.MeshBasicMaterial({ color: i % 3 ? col : '#ffffff', transparent: true })); const a = Math.random() * 6.28, sp = 0.6 + Math.random() * 1.2; m.userData.v = [Math.cos(a) * sp, 1.4 + Math.random() * 1.6, Math.sin(a) * sp]; m.position.set(x, y, z); m.scale.setScalar(0.04 + Math.random() * 0.04); par.add(m); ms.push(m); }
      const t0 = performance.now(); anims.push(Object.assign(() => { const k = (performance.now() - t0) / 1300; ms.forEach((m) => { if (k > 1) { m.visible = false; return; } const [vx, vy, vz] = m.userData.v; m.position.set(x + vx * k, y + vy * k - 2.2 * k * k, z + vz * k); m.material.opacity = 1 - k; m.rotation.x += 0.2; }); }, { dyn: 1 }));
    }
    function fineCantiere(g, scf, r, tag) {
      // l'impalcatura si smonta: ogni asse vola via ruotando e cade
      const t0 = performance.now(), pezzi = [...scf.children];
      pezzi.forEach((p) => { const a = Math.atan2(p.position.z, p.position.x) + (Math.random() - 0.5); p.userData.v = [Math.cos(a) * (0.8 + Math.random()), 1 + Math.random() * 1.8, Math.sin(a) * (0.8 + Math.random())]; p.userData.r = [(Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9]; p.userData.p0 = p.position.clone(); p.material = p.material.clone(); p.material.transparent = true; });
      tag.visible = false; r.g.scale.y = 1;
      anims.push(Object.assign(() => { const k = (performance.now() - t0) / 1000, k2 = Math.min(1, k / 1.2);
        pezzi.forEach((p) => { const [vx, vy, vz] = p.userData.v, p0 = p.userData.p0; p.position.set(p0.x + vx * k2, Math.max(0, p0.y + vy * k2 - 4.5 * k2 * k2), p0.z + vz * k2); p.rotation.x = p.userData.r[0] * k2; p.rotation.z = p.userData.r[1] * k2; p.material.opacity = 1 - Math.max(0, (k2 - 0.6) / 0.4); });
        const b = Math.min(1, k / 0.6), e = b < 1 ? 1 + Math.sin(b * Math.PI) * 0.22 : 1; r.g.scale.set(e, 1 / Math.sqrt(e) * (b < 1 ? 1 + Math.sin(b * Math.PI * 2) * 0.08 : 1), e); }, { dyn: 1 }));
      dust(g.position.x, g.position.z); dust(g.position.x + 0.6, g.position.z - 0.4); stelline(dyn, g.position.x, r.H * 0.6, g.position.z, 22);
      const [sx, sy] = aSchermo(g, r.H + 0.3); confetti(sx, sy, 34);
      const bd = label('✨ Completato!', { size: 0.5, bg: '#fff6d6', border: '#f2b51c', depth: false }); bd.position.set(0, r.H + 1, 0); g.add(bd); const bs = bd.scale.clone(), t1 = performance.now();
      anims.push(Object.assign(() => { const k = (performance.now() - t1) / 1800, j = Math.min(1, k / 0.25); bd.scale.set(bs.x * (0.3 + 0.7 * j + Math.sin(j * Math.PI) * 0.25), bs.y * (0.3 + 0.7 * j + Math.sin(j * Math.PI) * 0.25), 1); bd.position.y = r.H + 1 + k * 0.4; bd.material.opacity = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1; }, { dyn: 1 }));
      navigator.vibrate?.([20, 50, 30]);
    }
    function onda(x, z) { // onda dorata quando un lotto si posa
      const m = new T.Mesh(new T.RingGeometry(0.8, 1.05, 48).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffd23f, transparent: true, depthWrite: false })); m.position.set(x, 0.16, z); dyn.add(m);
      const t0 = performance.now(); anims.push(Object.assign(() => { const k = (performance.now() - t0) / 900; if (k > 1) { m.visible = false; return; } m.scale.setScalar(1 + k * 2.4); m.material.opacity = 0.9 * (1 - k); }, { dyn: 1 }));
      stelline(dyn, x, 0.3, z, 18);
    }
    function scaffold(g, H, w = 0.9) {
      const sc = new T.Group(), pm = mat('#c98a3c'), plank = mat('#d9b27a');
      for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) sc.add(mesh('box', pm, 0.035, H + 0.2, 0.035, (x * w) / 2, (H + 0.2) / 2, (z * w) / 2));
      for (let y = 0.35; y < H + 0.2; y += 0.35) { sc.add(mesh('box', plank, w, 0.03, 0.08, 0, y, w / 2), mesh('box', plank, w, 0.03, 0.08, 0, y, -w / 2), mesh('box', plank, 0.08, 0.03, w, w / 2, y, 0), mesh('box', plank, 0.08, 0.03, w, -w / 2, y, 0)); }
      const x1 = mesh('box', pm, 0.02, Math.hypot(w, 0.7), 0.02, 0, 0.35, w / 2 + 0.01); x1.rotation.z = Math.atan2(w, 0.7); sc.add(x1);
      g.add(sc); return sc;
    }
    function crane(g, H) {
      const c = new T.Group(), y = mat('#f2b632');
      c.add(mesh('box', y, 0.1, H + 1.4, 0.1, 0, (H + 1.4) / 2, 0)); const arm = new T.Group(); arm.position.y = H + 1.4; arm.add(mesh('box', y, 2.2, 0.08, 0.08, 0.6, 0, 0), mesh('box', mat('#777'), 0.3, 0.2, 0.2, -0.4, -0.05, 0));
      const hook = mesh('box', mat('#555'), 0.015, 0.8, 0.015, 1.4, -0.4, 0); arm.add(hook, mesh('box', mat('#8a5a34'), 0.25, 0.12, 0.25, 1.4, -0.85, 0)); c.add(arm); g.add(c);
      anims.push((t) => { arm.rotation.y = Math.sin(t * 0.3) * 1.2; }); return c;
    }
    function monument(kind, g) {
      const st = '#e3d6bd';
      if (kind === 'fontana') { g.add(cyl(1.3, 0.3, st), cyl(1.15, 0.05, mat('#5fb4e6', { roughness: 0.15 }), 0, 0.26, 0), cyl(0.5, 0.5, st, 0, 0.3, 0), cyl(0.15, 0.6, st, 0, 0.8, 0), mesh('sph', mat('#e3d6bd'), 0.3, 0.12, 0.3, 0, 1.4, 0)); const jets = []; for (let i = 0; i < 6; i++) { const j = mesh('sph', mat('#bfe6ff', { transparent: true, opacity: 0.75 }), 0.06, 0.06, 0.06, 0, 1.5, 0, false); jets.push(j); g.add(j); } anims.push((t) => jets.forEach((j, i) => { const k = (t * 0.8 + i / 6) % 1, a = (i / 6) * Math.PI * 2; j.position.set(Math.cos(a) * k * 0.9, 1.5 + k * 0.4 - k * k * 1.3, Math.sin(a) * k * 0.9); })); }
      else if (kind === 'faro') { for (let i = 0; i < 5; i++) g.add(mesh('cyl', mat(i % 2 ? '#d33c3c' : '#ffffff'), 0.42 - i * 0.04, 0.6, 0.42 - i * 0.04, 0, 0.3 + i * 0.6, 0)); g.add(cyl(0.3, 0.4, lampMat, 0, 3, 0), mesh('cone', mat('#333'), 0.38, 0.3, 0.38, 0, 3.55, 0)); const beam = new T.Mesh(new T.ConeGeometry(1.2, 9, 16, 1, true).rotateZ(Math.PI / 2).translate(4.5, 0, 0), new T.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide })); beam.position.y = 3.2; g.add(beam); anims.push((t) => { beam.rotation.y = t * 0.8; beam.material.opacity = night * 0.22; }); }
      else if (kind === 'molo') { g.add(box(1.4, 0.12, 6, '#9a6a3a', 0, 0.05, 3)); for (let i = 0; i < 6; i++) g.add(cyl(0.08, 0.9, '#6b4a2a', -0.6, -0.6, 0.5 + i), cyl(0.08, 0.9, '#6b4a2a', 0.6, -0.6, 0.5 + i)); g.add(cyl(0.1, 0.25, '#333', 0.5, 0.17, 5.6)); }
      else if (kind === 'festa') { const cols = ['#ff4d6d', '#ffd23f', '#4fb3d9', '#6fcf97']; const P = [[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4]]; P.forEach(([x, z]) => g.add(cyl(0.05, 2, '#6b4a2a', x, 0, z))); for (let s = 0; s < 4; s++) { const [a, b] = [P[s], P[(s + 1) % 4]]; for (let i = 1; i < 8; i++) { const k = i / 8, f = mesh('cone', mat(cols[i % 4], { side: T.DoubleSide }), 0.12, 0.2, 0.02, a[0] + (b[0] - a[0]) * k, 1.85 - Math.sin(k * Math.PI) * 0.35, a[1] + (b[1] - a[1]) * k); f.rotation.x = Math.PI; g.add(f); const bulb = mesh('sph', lampMat, 0.04, 0.04, 0.04, f.position.x, f.position.y + 0.12, f.position.z, false); g.add(bulb); } } g.add(box(1.2, 0.5, 0.6, '#b0473a', 0, 0, 0), box(1.3, 0.05, 0.7, '#ffffff', 0, 0.5, 0)); }
      else if (kind === 'mercato') { for (const [x, z] of [[-1.3, -1], [1.3, -1], [1.3, 1], [-1.3, 1], [0, -1], [0, 1]]) g.add(cyl(0.09, 1.4, '#efe6d2', x, 0, z)); g.add(box(3, 0.12, 2.4, '#b94a32', 0, 1.4, 0), roof(3.2, 0.5, 2.6, '#c4553a', 1.5)); ['#e8b86d', '#4a90c8', '#e86fb4'].forEach((c, i) => g.add(box(0.7, 0.4, 0.5, '#9a6a3a', -0.9 + i * 0.9, 0, 0), box(0.6, 0.08, 0.4, c, -0.9 + i * 0.9, 0.4, 0))); }
      else if (kind === 'teatro') { const sh = new T.Mesh(new T.CylinderGeometry(1.6, 1.6, 1.6, 16, 1, true, -Math.PI / 2, Math.PI), mat('#f1e3c8', { side: T.DoubleSide })); sh.position.y = 0.8; sh.castShadow = true; g.add(sh); for (let i = 0; i < 3; i++) { const r = new T.Mesh(new T.CylinderGeometry(1.4 - i * 0.3, 1.4 - i * 0.3, 0.15, 16, 1, false, -Math.PI / 2, Math.PI), mat('#c9b59a')); r.position.y = 0.075 + i * 0.15; g.add(r); } g.add(box(1.8, 0.3, 0.9, '#8a5a34', 0, 0, -0.7), box(1.9, 1.3, 0.08, '#a8323a', 0, 0.3, -1.1)); }
      else if (kind === 'funicolare') { g.add(box(0.5, 2.5, 0.5, '#8a8a8a', -1.4, 0, 0), box(0.5, 1, 0.5, '#8a8a8a', 1.4, 0, 0)); const cab = box(0.4, 0.35, 0.3, '#d33c3c'); g.add(cab); const cable = mesh('box', mat('#333'), 2.9, 0.02, 0.02, 0, 1.75, 0, false); cable.rotation.z = Math.atan2(1.5, 2.8); g.add(cable); anims.push((t) => { const k = (Math.sin(t * 0.4) + 1) / 2; cab.position.set(-1.4 + k * 2.8, 1.8 - k * 1.5 - 0.45, 0); }); }
      else if (kind === 'porticciolo') { g.add(box(4, 0.1, 0.8, '#9a6a3a', 0, 0.05, 0.6)); for (let i = 0; i < 3; i++) { const b = boat(['#ff8a3d', '#ffffff', '#6fcf97'][i]); b.scale.setScalar(0.7); b.position.set(-1.3 + i * 1.3, -0.4, 1.9); b.rotation.y = Math.PI / 2; g.add(b); anims.push((t) => { b.position.y = -0.4 + Math.sin(t * 1.5 + i) * 0.05; b.rotation.z = Math.sin(t + i) * 0.05; }); } }
      else if (kind === 'barcolana') { for (let i = 0; i < 10; i++) { const b = boat(i % 2 ? '#ffffff' : ['#ff8a3d', '#4fb3d9', '#ffd23f', '#e86fb4', '#6fcf97'][i % 5]); b.scale.setScalar(0.6); g.add(b); const r = 4 + (i % 3) * 1.5, a0 = i * 0.63; anims.push((t) => { const a = a0 + t * 0.04; b.position.set(Math.cos(a) * r * 1.6, -0.45 + Math.sin(t * 2 + i) * 0.04, Math.sin(a) * r * 0.6 + 6); b.rotation.y = -a; }); } g.add(cyl(0.3, 1.2, '#ffd23f', 0, 0, 0), mesh('cone', mat('#ffd23f'), 0.35, 0.4, 0.35, 0, 1.4, 0)); }
      else g.add(cyl(0.5, 2, st));
    }

    // ── sincronizza il mondo coi dati
    function sync() {
      anims.length = 0; dyn.traverse((o) => { if (o.isSprite) { if (!o.userData.keepTex) o.material.map?.dispose(); o.material.dispose(); } }); dyn.clear(); picks.length = 0;
      const rings = Math.max(1, ...shops.map((_, i) => Math.max(Math.abs(SLOTS[i % SLOTS.length][0]), Math.abs(SLOTS[i % SLOTS.length][1]))));
      half = rings * S + S / 2 + 1; ensureLife(rings);
      // isola: sabbia, prato e vialetti
      dyn.add(box(half * 2 + 3, 0.6, half * 2 + 3, '#ecd9a8', 0, -0.85, 0), box(half * 2, 0.8, half * 2, '#d9c69e', 0, -0.8, 0));
      const lawn = box(half * 2 - 0.6, 0.02, half * 2 - 0.6, PREMIUM ? matTex('prato', '#84c850', (half * 2) / 2.5, (half * 2) / 2.5) : '#9fcf6c', 0, -0.02, 0); dyn.add(lawn);
      // piazza
      dyn.add(box(7.2, 0.06, 7.2, PREMIUM ? matTex('sassi', '#ffffff', 7, 7) : '#d8c9a8', 0, 0, 0)); if (!PREMIUM) for (let i = 0; i < 4; i++) dyn.add(box(7.2, 0.065, 0.08, '#c4b28c', 0, 0, -3 + i * 2), box(0.08, 0.065, 7.2, '#c4b28c', -3 + i * 2, 0, 0));
      // contorno della piazza: alberi, panchine e lampioni
      for (let k = 0; k < 4; k++) for (const d of [-1, 1]) {
        const ang = (k * Math.PI) / 2, [ex, ez] = [Math.cos(ang), Math.sin(ang)], [px, pz] = [-ez, ex];
        const tr = decorModel('albero', 11 + k * 3 + d); tr.g.position.set(ex * 4.6 + px * d * 2.6, 0, ez * 4.6 + pz * d * 2.6); dyn.add(tr.g);
        const lp = decorModel('lampione', 5 + k + d); lp.g.position.set(ex * 4.1 + px * d * 4.1, 0, ez * 4.1 + pz * d * 4.1); dyn.add(lp.g);
        if (d > 0) { const bn = decorModel('panchina', k); bn.g.position.set(ex * 4.3, 0.03, ez * 4.3); bn.g.rotation.y = -ang - Math.PI / 2; dyn.add(bn.g); }
      }
      // vialetti tra i rioni
      for (let k = -rings; k <= rings; k++) { const vl = half * 2 - 1, viaX = PREMIUM ? matTex('sassi', '#ffffff', vl / 0.9, 1.4 / 0.9) : '#e9d9b2', viaZ = PREMIUM ? matTex('sassi', '#ffffff', 1.4 / 0.9, vl / 0.9) : '#e9d9b2'; dyn.add(box(vl, 0.04, 1.4, viaX, 0, 0, k * S + S / 2), box(1.4, 0.04, vl, viaZ, k * S + S / 2, 0, 0)); dyn.add(box(vl, 0.04, 1.4, viaX, 0, 0, k * S - S / 2), box(1.4, 0.04, vl, viaZ, k * S - S / 2, 0, 0)); }
      // cantiere comune in piazza
      const L = town.level, pr = town.project, need = pr.need || {}, got = pr.got || {};
      const tot = Object.values(need).reduce((a, b) => a + b, 0), done = Object.keys(need).reduce((a, k) => a + Math.min(got[k] || 0, need[k]), 0), pct = tot ? done / tot : 0;
      const site = new T.Group(); site.userData.site = true; dyn.add(site); picks.push(site);
      site.add(box(3.2, 0.08, 3.2, '#b59a6a', 0, 0.06, 0));
      const hgt = 0.3 + pct * 2.4; site.add(box(2, hgt, 2, '#e8dcc0', 0, 0.1, 0)); scaffold(site, hgt + 0.2, 2.3); const cr = crane(site, 2.6); cr.position.set(1.4, 0, -1.4);
      for (let i = 0; i < 3; i++) site.add(box(0.5, 0.3, 0.4, '#9a6a3a', -1.4 + i * 0.3, 0.1, 1.35));
      const sl = label(`${pr.icon} ${Math.round(pct * 100)}%`, { size: 0.7, border: '#f2994a', depth: false }); sl.position.set(0, hgt + 1.3, 0); site.add(sl);
      anims.push(Object.assign((t) => { sl.position.y = hgt + 1.3 + Math.sin(t * 2) * 0.08; }, { dyn: 1 }));
      // monumenti completati
      const spots = { fontana: [-2.45, -2.45], festa: [2.45, 2.45], mercato: [2.45, -2.45], teatro: [-2.45, 2.45] };
      for (let i = 0; i < Math.min(L - 1, MONUMENTI.length); i++) {
        const k = MONUMENTI[i], m = new T.Group(); monument(k, m); m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
        if (k === 'funicolare') { m.position.set(-half + 1.6, 0, 0); m.rotation.y = Math.PI / 2; }
        else if (['molo', 'porticciolo', 'barcolana', 'faro'].includes(k)) { const off = { molo: -4, porticciolo: 4, faro: half - 1.5, barcolana: 0 }[k]; m.position.set(k === 'faro' ? half - 1.2 : off, 0, k === 'faro' ? half - 1.2 : half); if (k === 'barcolana') m.position.set(0, 0, half + 2); }
        else { const [x, z] = spots[k] || [0, 0]; m.scale.setScalar(0.6); m.position.set(x, 0.05, z); }
        m.userData.monument = i; dyn.add(m); picks.push(m);
      }
      // rioni: ogni lotto 3×3 è una tessera di prato con il bordo; attorno al mio, i lotti in vendita
      shops.forEach((sh, i) => {
        const slot = SLOTS[i % SLOTS.length], [cx, cz] = [slot[0] * S, slot[1] * S], mine = sh.user_id === me, P = D.person(sh.user_id), lots = sh.lots || LOTS0;
        const owned = (a, b) => lots.some(([x, y]) => x === a && y === b);
        lots.forEach(([lx, ly]) => {
          const [x, z] = lotPos(slot, lx, ly), key = sh.user_id + ':' + lx + ',' + ly, tile = new T.Group();
          const P2 = prem(sh.user_id); const plot = box(2.98, 0.1, 2.98, P2 ? matTex('prato', mine ? '#7ccb45' : '#74c040', 1.3, 1.3) : mine ? '#92cf5c' : '#8cc95a', 0, 0, 0); plot.userData.plot = sh.user_id; tile.add(plot); picks.push(plot);
          // bordo di pietra solo sui lati che non toccano altri lotti del rione
          const edge = mine ? '#f2c94c' : '#c9b48a';
          if (P2) { // siepe arrotondata con cancelletto di legno
            const sp = mine ? '#3f9440' : '#4a9a3e', hd = (W, D, x, z) => tile.add(rb(W, 0.2, D, sp, x, 0.05, z, 0.07));
            if (!owned(lx, ly - 1)) hd(3.06, 0.16, 0, -1.47); if (!owned(lx, ly + 1)) { hd(1.2, 0.16, -0.93, 1.47); hd(1.2, 0.16, 0.93, 1.47); for (const sx of [-0.33, 0.33]) tile.add(rb(0.07, 0.3, 0.07, mine ? '#f2c94c' : '#e8dcc0', sx, 0.05, 1.47, 0.02)); for (let q = 0; q < 4; q++) tile.add(rb(0.04, 0.17, 0.025, '#c08a52', -0.22 + q * 0.145, 0.07, 1.47, 0.008, false)); tile.add(rb(0.6, 0.03, 0.025, '#c08a52', 0, 0.17, 1.47, 0.008, false)); }
            if (!owned(lx - 1, ly)) hd(0.16, 3.06, -1.47, 0); if (!owned(lx + 1, ly)) hd(0.16, 3.06, 1.47, 0);
          } else {
          if (!owned(lx, ly - 1)) tile.add(box(3.1, 0.13, 0.1, edge, 0, 0, -1.52)); if (!owned(lx, ly + 1)) tile.add(box(3.1, 0.13, 0.1, edge, 0, 0, 1.52));
          if (!owned(lx - 1, ly)) tile.add(box(0.1, 0.13, 3.1, edge, -1.52, 0, 0)); if (!owned(lx + 1, ly)) tile.add(box(0.1, 0.13, 3.1, edge, 1.52, 0, 0)); }
          if (P2) { for (let k = 0; k < 7; k++) { const hh = hash(key + 'f' + k); tile.add(sfera(0.035, FIORI[hh % 5], ((hh % 100) / 100) * 2.5 - 1.25, 0.12, (((hh >>> 8) % 100) / 100) * 2.5 - 1.25)); } for (let k = 0; k < 3; k++) { const hh = hash(key + 'c' + k); cespuglio(tile, ((hh % 100) / 100) * 2.4 - 1.2, (((hh >>> 8) % 100) / 100) * 2.4 - 1.2, hh, 0.8); } }
          else for (let k = 0; k < 5; k++) { const hh = hash(key + k); tile.add(mesh('cone', mat(hh % 2 ? '#7fbf4f' : '#a5d86a'), 0.05, 0.12, 0.05, ((hh % 100) / 100) * 2.6 - 1.3, 0.16, (((hh >>> 8) % 100) / 100) * 2.6 - 1.3, false)); }
          tile.position.set(x, 0, z); dyn.add(tile);
          if (!seenLots.has(key)) { if (!first) dropIn(tile, x, z); seenLots.add(key); }
        });
        if (mine) buyableLots().forEach(([lx, ly]) => {
          const [x, z] = lotPos(slot, lx, ly), g = new T.Group(); g.position.set(x, 0, z); g.userData.lot = [lx, ly];
          const wild = box(2.9, 0.05, 2.9, lotMode ? '#c8e89a' : '#a9cf7a', 0, 0, 0); g.add(wild);
          for (let k = 0; k < 4; k++) { const hh = hash(`w${lx},${ly},${k}`); const t = hh % 3 ? mesh('cone', mat('#6fae45'), 0.08, 0.25, 0.08, ((hh % 100) / 100) * 2.4 - 1.2, 0.1, (((hh >>> 8) % 100) / 100) * 2.4 - 1.2, false) : mesh('ball', mat('#9a9a8a'), 0.16, 0.1, 0.13, ((hh % 100) / 100) * 2.4 - 1.2, 0.05, (((hh >>> 8) % 100) / 100) * 2.4 - 1.2); g.add(t); }
          // cartello "vendesi"
          const sign = new T.Group(); sign.add(cyl(0.035, 0.7, '#7a5236', 0, 0, 0), box(0.6, 0.34, 0.04, '#f6e7b4', 0, 0.55, 0), box(0.64, 0.04, 0.05, '#c98a3c', 0, 0.88, 0)); sign.position.set(0, 0.03, 0); sign.rotation.y = Math.PI / 4; g.add(sign);
          if (lotMode) {
            const glow = new T.Mesh(new T.PlaneGeometry(2.9, 2.9).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.35, depthWrite: false })); glow.position.y = 0.09; g.add(glow);
            const pl = label(`🪧 ${lotCost(lots.length)} 🪙`, { size: 0.42, border: '#f2c94c', depth: false }); pl.position.y = 1.5; g.add(pl);
            anims.push(Object.assign((t) => { glow.material.opacity = 0.22 + Math.sin(t * 4 + lx + ly) * 0.14; pl.position.y = 1.5 + Math.sin(t * 3 + lx) * 0.07; }, { dyn: 1 }));
          } else anims.push(Object.assign((t) => { sign.rotation.z = Math.sin(t * 1.3 + lx * 2 + ly) * 0.04; }, { dyn: 1 }));
          dyn.add(g); picks.push(g);
        });
        const mx = Math.min(...lots.map((l) => l[0])), my = Math.min(...lots.filter((l) => l[0] === mx).map((l) => l[1]));
        const [fx, fz] = lotPos(slot, mx, my); const corner = [fx - 1.55, fz - 1.55];
        const lb = label(`${mine ? '⭐ ' : ''}${sh.name}${sh.name.toLowerCase().includes(P.username.toLowerCase()) ? '' : ' · ' + P.username}`, { size: 0.42, border: mine ? '#f2c94c' : null, depth: false }); lb.position.set(corner[0], 1.75, corner[1]); lb.center.set(0.5, 0); dyn.add(lb);
        const flag = new T.Group(); flag.add(cyl(0.03, 1.6, '#555')); const fl = box(0.5, 0.3, 0.02, P.color || '#ff8a3d', 0.25, 1.25, 0); flag.add(fl); flag.position.set(corner[0], 0, corner[1]); dyn.add(flag);
        anims.push(Object.assign((t) => { fl.rotation.y = Math.sin(t * 3 + i) * 0.25; fl.scale.x = 1 + Math.sin(t * 5 + i) * 0.06; }, { dyn: 1 }));
      });
      // boschetti nei terreni ancora liberi
      SLOTS.slice(shops.length).filter(([a, b]) => Math.max(Math.abs(a), Math.abs(b)) <= rings).forEach(([a, b2]) => {
        for (let k = 0; k < 16; k++) { const hh = hash(`${a},${b2},${k}`), t = decorModel(hh % 5 ? 'albero' : 'aiuola', hh); if (hh % 5 === 0) t.g.scale.setScalar(0.7); t.g.position.set(a * S + ((hh % 50) / 50) * 10 - 5, 0, b2 * S + (((hh >>> 8) % 50) / 50) * 10 - 5); dyn.add(t.g); }
        const sign = label('🌱 Terreno libero', { size: 0.32, bg: 'rgba(255,255,255,.75)', depth: false }); sign.position.set(a * S, 0.6, b2 * S); dyn.add(sign);
      });
      for (const b of blds) {
        const slot = slotOf(b.user_id); if (!slot) continue;
        const [x, z] = cellPos(slot, b.x, b.y), c = CAT[b.kind]; if (!c) continue;
        const seed = hash(b.id), lux = prem(b.user_id), r = c.good ? shopModel(b.kind, b.level, seed, lux) : b.kind === 'casa' ? houseModel(b.level, seed + hash(b.user_id), lux) : decorModel(b.kind, seed);
        if (lux) contorno(r.g);
        const g = new T.Group(); g.add(r.g); g.position.set(x, 0.05, z); g.rotation.y = (b.rot || 0) * (Math.PI / 2); g.userData.b = b;
        r.g.traverse((o) => { if (o.isMesh && r.flat) o.castShadow = false; });
        const left = +new Date(b.ready_at) - Date.now();
        if (left > 0 && !c.decor) {
          const dur = Math.max(1, durOf(b)); const scf = scaffold(g, r.H + 0.1); const tag = label('⏳ ' + mmss(left), { size: 0.38, bg: 'rgba(255,248,230,.95)', border: '#f2994a', depth: false }); tag.position.y = r.H + 0.9; g.add(tag);
          let lastS = -1; const upd = Object.assign((t) => { const l = +new Date(b.ready_at) - Date.now(), k = Math.min(1, Math.max(0.08, 1 - l / dur)); r.g.scale.y = k; const s = Math.ceil(l / 1000); if (s !== lastS) { lastS = s; tag.material.map.dispose(); tag.material.dispose(); const n = label(l > 0 ? '⏳ ' + mmss(l) : '✨ Pronto!', { size: 0.38, bg: 'rgba(255,248,230,.95)', border: '#f2994a', depth: false }); tag.material = n.material; tag.scale.copy(n.scale); if (l <= 0 && !upd.fired) { upd.fired = 1; if (PREMIUM) { fineCantiere(g, scf, r, tag); setTimeout(load, 2200); } else setTimeout(load, 600); } } }, { dyn: 1 });
          anims.push(upd);
        } else if (b.user_id === me && c.good) {
          const n = readyOf(b);
          if (n >= 3) { const bub = label(`${GOODS[c.good].ico} ${n}`, { size: 0.34, bg: '#ffffff', border: n >= 60 * b.level ? '#e74c3c' : '#27ae60', depth: false }); bub.position.set(x, r.H + 1.25, z); bub.userData.collect = 1; dyn.add(bub); picks.push(bub); const bs = bub.scale.clone();
            anims.push(Object.assign(PREMIUM ? (t) => { const k = (t * 1.1 + x * 0.37) % 1, j = k < 0.45 ? Math.sin((k / 0.45) * Math.PI) : 0, sq = k >= 0.45 && k < 0.55 ? Math.sin(((k - 0.45) / 0.1) * Math.PI) : 0; bub.position.y = r.H + 1.15 + j * 0.28; bub.scale.set(bs.x * (1 + sq * 0.12), bs.y * (1 - sq * 0.14 + j * 0.04), 1); } : (t) => { bub.position.y = r.H + 1.25 + Math.sin(t * 3 + x) * 0.08; }, { dyn: 1 })); }
        }
        if (!seen.has(b.id + ':' + b.level)) { if (!first) { g.scale.setScalar(0.01); const t0 = performance.now(); const grow = Object.assign(() => { const k = Math.min(1, (performance.now() - t0) / 700), e = 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2); g.scale.setScalar(Math.max(0.01, e)); }, { dyn: 1 }); anims.push(grow); dust(x, z); } seen.add(b.id + ':' + b.level); }
        dyn.add(g); picks.push(g);
      }
      sun.shadow.camera.left = sun.shadow.camera.bottom = -half - 4; sun.shadow.camera.right = sun.shadow.camera.top = half + 4; sun.shadow.camera.far = 200; sun.shadow.camera.updateProjectionMatrix();
      ghostDraw();
      if (first) { first = false; const c = rioneCenter(me); if (c) { goal.tx = view.tx = c[0]; goal.tz = view.tz = c[1]; goal.zoom = view.zoom = 1.15; } else { goal.zoom = view.zoom = 0.9; } }
    }
    function dust(x, z) {
      const ps = []; for (let i = 0; i < 10; i++) { const p = mesh('ball', mat('#e9dcc4', { transparent: true, opacity: 0.8 }), 0.1, 0.1, 0.1, x, 0.2, z, false); p.userData.v = [(Math.random() - 0.5) * 2, Math.random() * 1.5, (Math.random() - 0.5) * 2]; ps.push(p); dyn.add(p); }
      const t0 = performance.now(); anims.push(Object.assign(() => { const k = (performance.now() - t0) / 900; ps.forEach((p) => { if (k > 1) { p.visible = false; return; } p.position.set(x + p.userData.v[0] * k, 0.2 + p.userData.v[1] * k, z + p.userData.v[2] * k); p.material.opacity = 0.8 * (1 - k); }); }, { dyn: 1 }));
    }
    function ghostDraw() {
      if (ghost) { ghost.parent?.remove(ghost); ghost = null; }
      if (gridLines) { gridLines.parent?.remove(gridLines); gridLines = null; }
      const slot = slotOf(me); if (!buildKind || !slot) return;
      const pts = []; for (const [lx, ly] of lotsOf(me)) { const [ox, oz] = [lx * 3 - 3, ly * 3 - 3]; for (let i = 0; i <= 3; i++) pts.push(ox, 0, oz + i, ox + 3, 0, oz + i, ox + i, 0, oz, ox + i, 0, oz + 3); }
      gridLines = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(pts, 3)), new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }));
      gridLines.position.set(slot[0] * S, 0.12, slot[1] * S); scene.add(gridLines);
      if (!ghostCell) return;
      const c = CAT[buildKind], free = !blds.some((b) => b.user_id === me && b.x === ghostCell[0] && b.y === ghostCell[1]);
      const r = c.good ? shopModel(buildKind, 1, 1) : buildKind === 'casa' ? houseModel(1, hash(me)) : decorModel(buildKind, 7);
      ghost = new T.Group(); ghost.add(r.g);
      const tint = new T.MeshBasicMaterial({ color: free ? 0x6fcf97 : 0xe74c3c, transparent: true, opacity: 0.55, depthWrite: false });
      r.g.traverse((o) => { if (o.isMesh) { o.material = tint; o.castShadow = false; } if (o.isSprite) o.visible = false; });
      ghost.add(new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0.13, 0), tint));
      const [x, z] = cellPos(slot, ghostCell[0], ghostCell[1]); ghost.position.set(x, 0.05, z); ghost.rotation.y = ghostRot * (Math.PI / 2); scene.add(ghost);
      const t0 = performance.now(); ghost.userData.t0 = t0;
    }

    // ── vita nel borgo: gente a spasso, gabbiani, farfalle di giorno e lucciole di notte
    const life = new T.Group(); scene.add(life);
    const folk = [], birds = [], flies = []; let lifeRings = -1, bugs = null;
    function ensureLife(rings) {
      if (rings === lifeRings) return; lifeRings = rings; life.clear(); folk.length = birds.length = flies.length = 0;
      const shirts = ['#e74c3c', '#3498db', '#f1c40f', '#9b59b6', '#1abc9c', '#e67e22', '#ecf0f1', '#2c3e50'], skins = ['#f3c9a0', '#d9a273', '#a86b3c', '#f6d9bd'];
      const lines = []; for (let k = -rings - 1; k <= rings; k++) lines.push(k * S + S / 2);
      const n = Math.min(16, 5 + rings * 4);
      for (let i = 0; i < n; i++) {
        const p = new T.Group(), body = cyl(0.11, 0.32, shirts[i % 8], 0, 0.18, 0), legs = cyl(0.08, 0.18, '#34495e'), head = mesh('sph', mat(skins[i % 4]), 0.1, 0.1, 0.1, 0, 0.6, 0);
        p.add(legs, body, head); if (i % 3 === 0) p.add(mesh('cyl', mat(['#8e5a2b', '#2c3e50', '#c0392b'][i % 3]), 0.13, 0.04, 0.13, 0, 0.7, 0));
        if (i % 4 === 1) { const dog = new T.Group(); dog.add(box(0.22, 0.1, 0.1, '#b07a45', 0, 0.07, 0), box(0.09, 0.09, 0.09, '#b07a45', 0.14, 0.16, 0)); dog.position.set(0.35, 0, 0.15); p.add(dog); }
        const hz = i % 2 === 0, c = lines[(i * 7) % lines.length] + (i % 2 ? 0.35 : -0.35);
        p.userData = { hz, c, pos: ((i * 37) % 100) / 100 * (2 * (rings * S + S / 2)) - (rings * S + S / 2), v: (0.5 + (i % 5) * 0.12) * (i % 3 ? 1 : -1), lim: rings * S + S / 2 - 0.5, ph: i };
        p.traverse((o) => { if (o.isMesh) o.castShadow = true; }); life.add(p); folk.push(p);
      }
      for (let i = 0; i < 6; i++) {
        const b = new T.Group(), wm = mat('#ffffff', { side: T.DoubleSide }); const wg = new T.PlaneGeometry(0.55, 0.16);
        const l = new T.Mesh(wg, wm), r = new T.Mesh(wg, wm); l.position.x = -0.28; r.position.x = 0.28; l.rotation.x = r.rotation.x = -Math.PI / 2;
        const lp = new T.Group(), rp = new T.Group(); lp.add(l); rp.add(r); b.add(lp, rp, mesh('sph', mat('#f4f4f4'), 0.09, 0.07, 0.16, 0, 0, 0, false));
        b.userData = { lp, rp, r: rings * S * 0.6 + 6 + i * 2.5, a: i * 1.3, v: 0.12 + i * 0.03, y: 7 + i * 0.8 }; life.add(b); birds.push(b);
      }
      for (let i = 0; i < 10; i++) {
        const f = new T.Group(), col = ['#ffd23f', '#ff8ad8', '#8ad8ff', '#ffffff', '#ff9f43'][i % 5], wm = mat(col, { side: T.DoubleSide });
        const w1 = new T.Mesh(new T.PlaneGeometry(0.14, 0.1), wm), w2 = w1.clone(); w1.position.x = -0.07; w2.position.x = 0.07;
        const a1 = new T.Group(), a2 = new T.Group(); a1.add(w1); a2.add(w2); f.add(a1, a2);
        const hh = hash('f' + i); f.userData = { a1, a2, cx: ((hh % 1000) / 1000 - 0.5) * 2 * (rings * S + 4), cz: (((hh >>> 10) % 1000) / 1000 - 0.5) * 2 * (rings * S + 4), ph: i * 0.7 }; life.add(f); flies.push(f);
      }
      const pts = []; for (let i = 0; i < 90; i++) { const hh = hash('l' + i); pts.push(((hh % 1000) / 1000 - 0.5) * 2 * (rings * S + 6), 0.4 + ((hh >>> 12) % 10) / 10, (((hh >>> 4) % 1000) / 1000 - 0.5) * 2 * (rings * S + 6)); }
      bugs = new T.Points(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(pts, 3)), new T.PointsMaterial({ color: 0xd8ff7a, size: 4, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false }));
      life.add(bugs);
    }
    function lifeFrame(t, dt) {
      for (const p of folk) { const u = p.userData; u.pos += u.v * dt; if (Math.abs(u.pos) > u.lim) { u.v = -u.v; u.pos = Math.sign(u.pos) * u.lim; }
        if (u.hz) p.position.set(u.pos, Math.abs(Math.sin(t * 9 + u.ph)) * 0.04, u.c); else p.position.set(u.c, Math.abs(Math.sin(t * 9 + u.ph)) * 0.04, u.pos);
        p.rotation.y = u.hz ? (u.v > 0 ? Math.PI / 2 : -Math.PI / 2) : (u.v > 0 ? 0 : Math.PI); p.visible = night < 0.85 || u.ph % 3 === 0; }
      for (const b of birds) { const u = b.userData, a = u.a + t * u.v; b.position.set(Math.cos(a) * u.r, u.y + Math.sin(t * 0.7 + u.a) * 0.6, Math.sin(a) * u.r); b.rotation.y = -a; const fl = Math.sin(t * 8 + u.a) * 0.6; u.lp.rotation.z = fl; u.rp.rotation.z = -fl; b.visible = night < 0.7; }
      for (const f of flies) { const u = f.userData, k = t * 0.5 + u.ph; f.position.set(u.cx + Math.sin(k) * 1.6 + Math.sin(k * 2.7) * 0.4, 0.5 + Math.abs(Math.sin(k * 3)) * 0.5, u.cz + Math.cos(k * 0.8) * 1.6); f.rotation.y = k; const w = Math.sin(t * 22 + u.ph) * 1.1; u.a1.rotation.y = w; u.a2.rotation.y = -w; f.visible = night < 0.4; }
      if (bugs) bugs.material.opacity = Math.max(0, night - 0.35) * (0.6 + Math.sin(t * 3) * 0.4);
    }

    // ── camera e controlli
    function resize() { const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight; renderer.setSize(w, h, false); const vh = 18, a = w / h; cam.left = (-vh * a) / 2; cam.right = (vh * a) / 2; cam.top = vh / 2; cam.bottom = -vh / 2; cam.updateProjectionMatrix(); }
    const ro = new ResizeObserver(resize); ro.observe(host); resize();
    const cv = renderer.domElement, ptrs = new Map(); let down = null, moved = 0, dragging = false, last2 = null;
    const upp = () => (cam.top - cam.bottom) / cam.zoom / (cv.clientHeight || 1);
    function pan(dx, dy) { const u = upp(), ca = Math.cos(view.az), sa = Math.sin(view.az), k = 1 / Math.sin(view.el); goal.tx += -ca * dx * u - sa * dy * u * k; goal.tz += sa * dx * u - ca * dy * u * k; clampT(); view.tx = goal.tx; view.tz = goal.tz; }
    const clampT = () => { goal.tx = Math.max(-half - 4, Math.min(half + 4, goal.tx)); goal.tz = Math.max(-half - 4, Math.min(half + 6, goal.tz)); };
    cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ptrs.size === 1) { down = { x: e.clientX, y: e.clientY, t: performance.now() }; moved = 0; dragging = false; } else { down = null; last2 = null; } });
    cv.addEventListener('pointermove', (e) => {
      const p = ptrs.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
      // il dito trema sempre un po': la mappa si sposta solo se ti allontani di più di 12 pixel dal punto toccato
      if (ptrs.size === 1) { moved = down ? Math.hypot(e.clientX - down.x, e.clientY - down.y) : 99; if (!dragging && moved > 12) { dragging = true; pan(e.clientX - down.x, e.clientY - down.y); } else if (dragging) pan(dx, dy); }
      else if (ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a.x - b.x, a.y - b.y), ang = Math.atan2(b.y - a.y, b.x - a.x);
        if (last2) { goal.zoom = view.zoom = Math.max(0.45, Math.min(4, view.zoom * (d / last2.d))); const da = ang - last2.a; if (Math.abs(da) < 0.5) { goal.az = view.az = view.az - da; } } last2 = { d, a: ang }; }
    });
    const up = (e) => { if (down && !dragging && ptrs.size === 1) tap(down.x, down.y); ptrs.delete(e.pointerId); if (ptrs.size < 2) last2 = null; if (!ptrs.size) down = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', (e) => { ptrs.delete(e.pointerId); down = null; last2 = null; });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); goal.zoom = Math.max(0.45, Math.min(4, goal.zoom * (e.deltaY < 0 ? 1.12 : 1 / 1.12))); }, { passive: false });
    const ray = new T.Raycaster(), ndc = new T.Vector2();
    function tap(px, py) {
      const r = cv.getBoundingClientRect(); ndc.set(((px - r.left) / r.width) * 2 - 1, -((py - r.top) / r.height) * 2 + 1); ray.setFromCamera(ndc, cam);
      if (buildKind) { // piazzamento sul piano del terreno
        const slot = slotOf(me), o = ray.ray.origin, d = ray.ray.direction, t = (0.1 - o.y) / d.y, hx = o.x + d.x * t, hz = o.z + d.z * t;
        const gx = Math.floor(hx - slot[0] * S + 3), gy = Math.floor(hz - slot[1] * S + 3);
        if (hasLot(me, gx, gy)) { ghostCell = [gx, gy]; navigator.vibrate?.(8); } else D.toast('Tocca dentro il tuo rione (la griglia bianca)');
        ghostDraw(); hud(); return;
      }
      const hits = ray.intersectObjects(picks, true);
      if (lotMode && !hits.some((h) => { let o = h.object; while (o && !o.userData.lot) o = o.parent; return o; })) {
        // nessun lotto colpito in pieno: prendo il cartello più vicino al dito (entro 50 pixel)
        const r = cv.getBoundingClientRect(); let best = null, bd = 50;
        picks.filter((p) => p.userData.lot).forEach((p) => { const v = new T.Vector3(); p.getWorldPosition(v); v.y = 0.5; v.project(cam); const d = Math.hypot(r.left + ((v.x + 1) / 2) * r.width - px, r.top + ((1 - v.y) / 2) * r.height - py); if (d < bd) { bd = d; best = p; } });
        if (best) { navigator.vibrate?.(8); return buyLot(best.userData.lot); }
      }
      for (const h of hits) {
        let o = h.object; while (o && !o.userData.b && !o.userData.collect && !o.userData.site && !o.userData.lot && o.userData.plot == null && o.userData.monument == null) o = o.parent;
        if (!o) continue;
        if (o.userData.lot) { navigator.vibrate?.(8); if (!lotMode) { startLots(); return; } return buyLot(o.userData.lot); }
        if (lotMode && o.userData.plot !== me) continue;
        if (o.userData.collect) return collect(null);
        if (o.userData.b) { navigator.vibrate?.(8); return buildingInfo(o.userData.b); }
        if (o.userData.site) return openPanel('cantiere');
        if (o.userData.monument != null) return D.toast(`${['⛲', '⚓', '🗼', '🎉', '🏪', '🎭', '🚡', '⛵', '🏆'][o.userData.monument]} Monumento del borgo: costruito tutti insieme!`);
        if (o.userData.plot != null) { if (o.userData.plot === me) return D.toast('🏗️ Premi «Costruisci» per aggiungere edifici'); const sh = shops.find((x) => x.user_id === o.userData.plot); return D.toast(`🏡 ${sh?.name} di ${D.person(o.userData.plot).username}`); }
      }
    }
    // ── ciclo giorno/notte
    let night = 0; const sky = new T.Color(), cDay = new T.Color(0x9fd8f7), cDusk = new T.Color(0xf6a76b), cNight = new T.Color(0x14284a);
    function daylight() {
      const d = new Date(), h = d.getHours() + d.getMinutes() / 60;
      let day = dayMode === 1 ? 1 : dayMode === 2 ? 0 : h < 5.5 || h > 21 ? 0 : h < 8 ? (h - 5.5) / 2.5 : h > 18.5 ? (21 - h) / 2.5 : 1;
      night = 1 - day; const dusk = Math.max(0, 1 - Math.abs(day - 0.45) * 3);
      sky.copy(cNight).lerp(cDay, day).lerp(cDusk, dusk * 0.6); scene.background = sky; scene.fog.color.copy(sky);
      hemi.intensity = 0.45 + day * 0.95; sun.intensity = day * 2.3; moon.intensity = night * 1.1;
      const sa = dayMode ? 0.9 : ((h - 6) / 12) * Math.PI; sun.position.set(view.tx + Math.cos(sa) * 40, 10 + Math.max(0.2, Math.sin(sa)) * 45, view.tz + 25); sun.target.position.set(view.tx, 0, view.tz);
      sun.color.setHSL(0.1, 0.6, 0.6 + day * 0.3);
      winMat.emissiveIntensity = night * 1.6; lampMat.emissiveIntensity = 0.2 + night * 2.5; stars.material.opacity = Math.max(0, night - 0.3);
      sea.material.color.setHex(night > 0.5 ? 0x2a5f94 : 0x2f86c4);
      renderer.toneMappingExposure = 0.85 + day * 0.1;
    }
    // ── loop
    let raf = 0, tPrev = performance.now(), dl = 0, t = 0;
    function frame() {
      raf = requestAnimationFrame(frame); if (document.hidden) return;
      const now = performance.now(), dt = Math.min(0.05, (now - tPrev) / 1000); tPrev = now; t += dt;
      for (const k of ['tx', 'tz', 'zoom']) view[k] += (goal[k] - view[k]) * Math.min(1, dt * 6);
      let da = goal.az - view.az; view.az += da * Math.min(1, dt * 6);
      const off = new T.Vector3(Math.sin(view.az) * Math.cos(view.el), Math.sin(view.el), Math.cos(view.az) * Math.cos(view.el)).multiplyScalar(80);
      cam.position.set(view.tx + off.x, off.y, view.tz + off.z); cam.lookAt(view.tx, 0, view.tz); cam.zoom = view.zoom; cam.updateProjectionMatrix();
      if ((dl -= dt) <= 0) { dl = 1; daylight(); }
      for (let i = 0; i < seaPos.count; i++) { const x = seaBase[i * 3], z = seaBase[i * 3 + 2]; seaPos.array[i * 3 + 1] = Math.sin(x * 0.35 + t * 1.2) * 0.12 + Math.cos(z * 0.3 + t * 0.9) * 0.1; }
      seaPos.needsUpdate = true;
      clouds.children.forEach((c) => { c.position.x += c.userData.v * dt; if (c.position.x > 80) c.position.x = -80; });
      boats.children.forEach((b, i) => { const a = b.userData.a + t * b.userData.v, R = half + 6 + i * 3; b.position.set(Math.cos(a) * R, -0.42 + Math.sin(t * 2 + i) * 0.05, Math.sin(a) * R); b.rotation.y = -a; b.rotation.z = Math.sin(t * 1.3 + i) * 0.06; });
      if (ghost) { const k = (Math.sin(now / 200) + 1) / 2; ghost.position.y = 0.05 + k * 0.08; }
      for (const f of anims) f(t, dt);
      lifeFrame(t, dt);
      renderer.render(scene, cam);
    }
    frame();
    const focus = (uid, z = 1.6) => { const c = rioneCenter(uid); if (!c) return; goal.tx = c[0]; goal.tz = c[1]; goal.zoom = z; };
    return {
      sync, resize, ghost: ghostDraw, relight: () => { dl = 0; },
      testFine: () => { const g = picks.find((p) => p.userData.b?.user_id === me && p.userData.b?.kind === 'casa'); if (!g) return 'nessuna'; const r = { g: g.children[0], H: 0.9 }; const scf = scaffold(g, r.H + 0.1); const tag = new T.Object3D(); fineCantiere(g, scf, r, tag); return 'ok'; },
      debugSigns: () => { const r = cv.getBoundingClientRect(); return picks.filter((p) => p.userData.lot).map((p) => { const v = new T.Vector3(); p.getWorldPosition(v); v.y = 0.6; v.project(cam); return { lot: p.userData.lot, x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height }; }); },
      focusMine: (z = 1.3) => (slotOf(me) ? focus(me, z) : D.toast('Prima fonda il tuo rione')), focusUser: (u) => focus(u, 1.6),
      rotate: (dir) => { goal.az += (dir * Math.PI) / 2; }, zoomBy: (k) => { goal.zoom = Math.max(0.45, Math.min(4, goal.zoom * k)); },
      dispose: () => { cancelAnimationFrame(raf); ro.disconnect(); renderer.dispose(); renderer.forceContextLoss?.(); },
    };
  }

  const tick = setInterval(() => { if (!alive) return clearInterval(tick); if (!buildKind) hud(); }, 15000);
  const tickSync = setInterval(() => { if (!alive) return clearInterval(tickSync); if (W && !buildKind) W.sync(); }, 60000);
  document.addEventListener('fullscreenchange', () => alive && setTimeout(() => { hud(); W?.resize(); }, 100));
  load();
}

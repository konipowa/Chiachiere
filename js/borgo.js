// 🏘️ Borgo Chiacchiere: il gestionale della cerchia. Ognuno ha una bottega che produce anche ad app chiusa;
// insieme si completano i cantieri del borgo (che fanno produrre di più a tutti), si vende al mercato, si scambia e si evadono gli ordini.
let D = null;
const fill = (el, ...k) => el.replaceChildren(...k.flat().filter((x) => x != null && x !== false));
const GOODS = { pane: { ico: '🥖', name: 'pane', shop: 'Forno', col: '#e8b86d' }, caffe: { ico: '☕', name: 'caffè', shop: 'Torrefazione', col: '#8d5a3b' }, pesce: { ico: '🐟', name: 'pesce', shop: 'Pescheria', col: '#4a90c8' },
  vino: { ico: '🍷', name: 'vino', shop: 'Cantina', col: '#8e2a4a' }, fiori: { ico: '💐', name: 'fiori', shop: 'Fioraio', col: '#e86fb4' }, formaggio: { ico: '🧀', name: 'formaggio', shop: 'Caseificio', col: '#f2c94c' } };
const BASE = { pane: 2, caffe: 3, pesce: 4, vino: 5, fiori: 3, formaggio: 4 };
const rate = (lvl, town) => 8 * lvl * (1 + 0.1 * (town - 1));
const cap = (lvl) => 60 * lvl;
export function initBorgo(deps) { D = deps; }

export async function openBorgo() {
  const circle = D.S.circleId, me = D.S.me.id;
  const root = D.h('div', { class: 'bo-root' });
  document.body.append(root); document.body.style.overflow = 'hidden';
  let town = null, shops = [], offers = [], orders = [], prices = {}, tab = localStorage.getItem('borgo-tab') || 'bottega', alive = true, tick = null;
  const ch = D.sb.channel('borgo-' + circle + Math.random())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'borgo_towns', filter: `circle_id=eq.${circle}` }, () => load())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'borgo_shops', filter: `circle_id=eq.${circle}` }, () => load())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'borgo_offers', filter: `circle_id=eq.${circle}` }, () => load())
    .subscribe();
  const close = () => { alive = false; clearInterval(tick); D.sb.removeChannel(ch); root.remove(); document.body.style.overflow = ''; };
  const rpc = async (fn, args, ok) => { const { data, error } = await D.sb.rpc(fn, args); if (error) { D.toast(D.errMsg(error)); return null; } if (ok) D.toast(typeof ok === 'function' ? ok(data) : ok); await load(); return data ?? true; };
  async function load() {
    const { data: t, error } = await D.sb.rpc('borgo_town', { p_circle: circle });
    if (error) return D.toast(D.errMsg(error));
    const [{ data: s }, { data: o }, { data: ord }, ...pr] = await Promise.all([
      D.sb.from('borgo_shops').select('*').eq('circle_id', circle),
      D.sb.from('borgo_offers').select('*').eq('circle_id', circle).eq('status', 'aperta').order('created_at', { ascending: false }),
      D.sb.rpc('borgo_orders', { p_circle: circle }),
      ...Object.keys(GOODS).map((g) => D.sb.rpc('borgo_price', { g })),
    ]);
    if (!alive) return;
    town = t; shops = s || []; offers = o || []; orders = ord || [];
    Object.keys(GOODS).forEach((g, i) => (prices[g] = pr[i].data || BASE[g]));
    render();
  }
  const myShop = () => shops.find((x) => x.user_id === me);
  const ready = (s) => { if (!s) return 0; const have = s.stock?.[s.kind] || 0; return Math.max(0, Math.min(Math.floor((rate(s.level, town.level) * (Date.now() - new Date(s.last_collect)) / 3600000)), cap(s.level) - have)); };
  const qtyOf = (g) => myShop()?.stock?.[g] || 0;

  function scene() {
    const pr = town.project, need = pr.need || {}, got = pr.got || {};
    const tot = Object.values(need).reduce((a, b) => a + b, 0), done = Object.keys(need).reduce((a, k) => a + Math.min(got[k] || 0, need[k]), 0), pct = tot ? done / tot : 0;
    const houses = shops.map((s, i) => {
      const P = D.person(s.user_id), G = GOODS[s.kind];
      return D.h('button', { class: 'bo-house' + (s.user_id === me ? ' me' : ''), style: `--hc:${G.col}; --hh:${56 + Math.min(s.level, 10) * 4}px`, onclick: () => houseInfo(s) },
        D.h('span', { class: 'bo-roof' }), D.h('span', { class: 'bo-sign' }, G.ico), D.h('span', { class: 'bo-door' }),
        D.h('span', { class: 'bo-win l' }), D.h('span', { class: 'bo-win r' }),
        D.h('small', {}, P.username), D.h('em', {}, `Lv ${s.level}`), ready(s) >= cap(s.level) * 0.9 && s.user_id === me ? D.h('i', { class: 'bo-full' }, '!') : null);
    });
    return D.h('div', { class: 'bo-scene' },
      D.h('div', { class: 'bo-sky' }, D.h('span', { class: 'bo-sun' }), D.h('span', { class: 'bo-cloud a' }), D.h('span', { class: 'bo-cloud b' }), D.h('span', { class: 'bo-gull' }, '〰')),
      D.h('div', { class: 'bo-sea' }),
      D.h('div', { class: 'bo-site', onclick: () => setTab('cantiere') }, D.h('span', { class: 'bo-site-ico' }, pr.icon), D.h('span', { class: 'bo-scaff' }),
        D.h('div', { class: 'bo-prog' }, D.h('i', { style: `width:${Math.round(pct * 100)}%` })), D.h('small', {}, `${Math.round(pct * 100)}%`)),
      D.h('div', { class: 'bo-street' }, houses.length ? houses : D.h('div', { class: 'muted small', style: 'padding:20px' }, 'Nessuna bottega ancora: apri la prima!')),
      D.h('div', { class: 'bo-lvl' }, `🏘️ Borgo livello ${town.level}`, D.h('small', {}, ` · produzione +${(town.level - 1) * 10}%`)));
  }
  function render() {
    const s = myShop();
    const head = D.h('div', { class: 'bo-head' }, D.h('button', { class: 'topo-x', onclick: close }, '✕'), D.h('div', { class: 'bg-title' }, D.h('b', {}, '🏘️ Borgo Chiacchiere'), D.h('span', {}, D.S.circles?.find?.((c) => c.id === circle)?.name || 'il borgo della cerchia')),
      s ? D.h('div', { class: 'bo-coins' }, '🪙 ', D.h('b', {}, s.coins.toLocaleString('it-IT'))) : D.h('div', { style: 'width:44px' }));
    if (!s) return fill(root, head, scene(), openShopView());
    const tabs = D.h('div', { class: 'bo-tabs' }, [['bottega', '🏪', 'Bottega'], ['cantiere', '🏗️', 'Cantiere'], ['mercato', '🧺', 'Mercato'], ['ordini', '📋', 'Ordini'], ['borgo', '📜', 'Borgo']].map(([k, i, l]) =>
      D.h('button', { class: tab === k ? 'on' : '', onclick: () => setTab(k) }, D.h('span', {}, i), l, k === 'ordini' && orders.some((o) => !town.orders_done?.[o.id] && canDo(o)) ? D.h('i', { class: 'bo-dot' }) : null)));
    const body = D.h('div', { class: 'bo-body' });
    fill(root, head, scene(), tabs, body);
    ({ bottega: viewShop, cantiere: viewSite, mercato: viewMarket, ordini: viewOrders, borgo: viewTown })[tab](body, s);
  }
  const setTab = (t) => { tab = t; localStorage.setItem('borgo-tab', t); render(); };
  const canDo = (o) => Object.entries(o.need).every(([g, q]) => qtyOf(g) >= q);
  const goodChip = (g, q, extra = '') => D.h('span', { class: 'bo-good', style: `--gc:${GOODS[g].col}` }, GOODS[g].ico, ` ${q}`, extra);

  function openShopView() {
    let kind = 'pane', name = '';
    const box = D.h('div', { class: 'bo-body' });
    const draw = () => fill(box, D.h('h3', {}, '🏪 Apri la tua bottega nel borgo'), D.h('p', { class: 'muted small' }, 'Produce merce anche quando l\'app è chiusa. Scegli cosa vendere: conviene che nella cerchia ci siano botteghe diverse, così vi scambiate la merce!'),
      D.h('div', { class: 'bo-kinds' }, Object.entries(GOODS).map(([k, G]) => { const n = shops.filter((x) => x.kind === k).length; return D.h('button', { class: 'bo-kind' + (kind === k ? ' on' : ''), style: `--gc:${G.col}`, onclick: () => { kind = k; draw(); } }, D.h('span', {}, G.ico), D.h('b', {}, G.shop), D.h('small', {}, n ? `${n} nel borgo` : 'nessuno ancora!')); })),
      D.h('div', { class: 'field' }, D.h('label', {}, 'Nome della bottega'), D.h('input', { value: name, placeholder: `${GOODS[kind].shop} di ${D.S.me.username}`, oninput: (e) => (name = e.target.value) })),
      D.h('button', { class: 'btn block', onclick: () => rpc('borgo_open', { p_circle: circle, p_kind: kind, p_name: (name.trim() || `${GOODS[kind].shop} di ${D.S.me.username}`).slice(0, 30) }, '🎉 Bottega aperta!') }, '🔑 Apri la bottega'));
    draw(); return box;
  }
  function viewShop(body, s) {
    const G = GOODS[s.kind], have = s.stock?.[s.kind] || 0, r = ready(s), full = have + r >= cap(s.level), up = 100 * s.level * s.level;
    const prodRate = rate(s.level, town.level);
    fill(body,
      D.h('div', { class: 'bo-prod', style: `--gc:${G.col}` },
        D.h('div', { class: 'bo-prod-ico' }, G.ico),
        D.h('div', { style: 'flex:1' }, D.h('b', {}, s.name), D.h('div', { class: 'muted small' }, `${G.shop} · livello ${s.level} · ${Math.round(prodRate)} ${G.name}/ora`),
          D.h('div', { class: 'bo-bar' }, D.h('i', { style: `width:${Math.min(100, ((have + r) / cap(s.level)) * 100)}%` })),
          D.h('div', { class: 'small' }, `In magazzino ${have} · pronti ${r} · posto per ${cap(s.level)}`, full ? D.h('b', { style: 'color:#c0392b' }, ' · magazzino pieno!') : null))),
      D.h('button', { class: 'btn block bo-collect', disabled: !r, onclick: async (e) => { const n = await rpc('borgo_collect', { p_circle: circle }); if (n) flyGoods(e.target, G.ico, n); } }, r ? `🧺 Raccogli ${r} ${G.ico}` : '⏳ La bottega sta producendo…'),
      D.h('div', { class: 'bo-card' }, D.h('b', {}, '⬆️ Ingrandisci la bottega'), D.h('div', { class: 'muted small' }, `Livello ${s.level + 1}: ${Math.round(rate(s.level + 1, town.level))}/ora e magazzino da ${cap(s.level + 1)}`),
        D.h('button', { class: 'btn small', style: 'margin-top:8px', disabled: s.coins < up, onclick: () => rpc('borgo_upgrade', { p_circle: circle }, (l) => `🏗️ Bottega al livello ${l}!`) }, `🪙 ${up.toLocaleString('it-IT')}`)),
      D.h('div', { class: 'bo-card' }, D.h('b', {}, '📦 La tua merce'), D.h('div', { class: 'bo-goods' }, Object.keys(GOODS).filter((g) => qtyOf(g)).map((g) => goodChip(g, qtyOf(g))), !Object.keys(GOODS).some((g) => qtyOf(g)) ? D.h('span', { class: 'muted small' }, 'Ancora niente: raccogli la produzione!') : null)));
  }
  function viewSite(body, s) {
    const pr = town.project;
    fill(body, D.h('div', { class: 'bo-card' },
      D.h('div', { class: 'bo-site-h' }, D.h('span', {}, pr.icon), D.h('div', {}, D.h('b', {}, pr.name), D.h('div', { class: 'muted small' }, `Completandolo il borgo sale al livello ${town.level + 1} (+10% di produzione per tutti) e ognuno riceve ${pr.reward} 🪙`))),
      Object.entries(pr.need).map(([g, q]) => {
        const got = pr.got?.[g] || 0, mine = qtyOf(g), left = q - got, give = Math.min(mine, left);
        return D.h('div', { class: 'bo-need' }, D.h('div', { class: 'row' }, D.h('b', { style: 'flex:1' }, `${GOODS[g].ico} ${GOODS[g].name}`), D.h('span', { class: 'small' }, `${got}/${q}`)),
          D.h('div', { class: 'bo-bar' }, D.h('i', { style: `width:${(got / q) * 100}%; background:${GOODS[g].col}` })),
          left > 0 ? D.h('div', { class: 'row', style: 'gap:6px;margin-top:6px;align-items:center' }, D.h('span', { class: 'muted small', style: 'flex:1' }, mine ? `Ne hai ${mine}` : `Non ne hai: compralo al mercato o da un amico`),
            D.h('button', { class: 'btn small', disabled: !give, onclick: () => rpc('borgo_contribute', { p_circle: circle, p_good: g, p_qty: give }, (r) => (r === 'completato' ? '🎉 Cantiere completato!' : `👏 Hai portato ${give} ${GOODS[g].ico}`)) }, give ? `Porta ${give}` : 'Porta')) : D.h('div', { class: 'small', style: 'color:#27ae60;font-weight:700' }, '✅ Completo'));
      })),
      D.h('div', { class: 'bo-card' }, D.h('b', {}, '🙌 Chi ha aiutato di più'), shops.slice().sort((a, b) => b.contributed - a.contributed).slice(0, 5).map((x, i) => D.h('div', { class: 'rank' }, D.h('div', { class: 'pos' }, ['🥇', '🥈', '🥉'][i] || i + 1), D.avatarEl(D.person(x.user_id), 'sm'), D.h('div', { style: 'flex:1;font-weight:700' }, D.person(x.user_id).username), D.h('div', { class: 'muted' }, `${x.contributed} merci`)))));
  }
  function viewMarket(body, s) {
    const qty = {};
    const row = (g) => {
      const p = prices[g], buyP = Math.ceil(p * 1.6), mine = qtyOf(g), trend = p > BASE[g] ? '📈' : p < BASE[g] ? '📉' : '';
      qty[g] = qty[g] || Math.max(1, Math.min(10, mine || 10));
      const q = D.h('input', { type: 'number', min: 1, value: qty[g], class: 'bo-qty', oninput: (e) => (qty[g] = Math.max(1, +e.target.value || 1)) });
      return D.h('div', { class: 'bo-mrow' }, D.h('span', { class: 'bo-mico' }, GOODS[g].ico), D.h('div', { style: 'flex:1;min-width:0' }, D.h('b', {}, GOODS[g].name, ' ', trend), D.h('div', { class: 'muted small' }, `vendi ${p} · compri ${buyP} · hai ${mine}`)), q,
        D.h('button', { class: 'btn small', disabled: !mine, onclick: () => rpc('borgo_sell', { p_circle: circle, p_good: g, p_qty: Math.min(qty[g], mine) }, (n) => `💰 +${n} 🪙`) }, 'Vendi'),
        D.h('button', { class: 'btn small ghost', onclick: () => rpc('borgo_buy', { p_circle: circle, p_good: g, p_qty: qty[g] }, (n) => `🛒 −${n} 🪙`) }, 'Compra'));
    };
    fill(body, D.h('div', { class: 'bo-card' }, D.h('b', {}, '🧺 Mercato di oggi'), D.h('div', { class: 'muted small' }, 'I prezzi cambiano ogni giorno: vendi quando sono alti! Comprare costa di più che tra amici.'), Object.keys(GOODS).map(row)),
      D.h('div', { class: 'bo-card' }, D.h('b', {}, '🤝 Vetrina degli amici'),
        offers.length ? offers.map((o) => D.h('div', { class: 'bo-mrow' }, D.h('span', { class: 'bo-mico' }, GOODS[o.good].ico), D.h('div', { style: 'flex:1' }, D.h('b', {}, `${o.qty} ${GOODS[o.good].name}`), D.h('div', { class: 'muted small' }, `da ${D.person(o.seller).username} · ${o.price} 🪙 (${(o.price / o.qty).toFixed(1)} l'uno)`)),
          D.h('button', { class: 'btn small' + (o.seller === me ? ' plain' : ''), onclick: () => rpc('borgo_offer_take', { p_offer: o.id }, o.seller === me ? 'Offerta ritirata' : '🤝 Affare fatto!') }, o.seller === me ? 'Ritira' : 'Compra'))) : D.h('p', { class: 'muted small' }, 'Nessuna offerta in vetrina.'),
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
    fill(body, D.h('div', { class: 'muted small', style: 'margin:0 4px 8px' }, '📋 Ordini di oggi per tutto il borgo: li prende il primo che li consegna. Domani ne arrivano di nuovi!'),
      orders.map((o) => {
        const done = town.orders_done?.[o.id], ok = canDo(o);
        return D.h('div', { class: 'bo-card bo-order' + (done ? ' done' : '') }, D.h('div', { class: 'row' }, D.h('b', { style: 'flex:1' }, o.chi), D.h('span', { class: 'bo-pay' }, `+${o.pay} 🪙`)),
          D.h('div', { class: 'bo-goods' }, Object.entries(o.need).map(([g, q]) => goodChip(g, q, qtyOf(g) >= q ? ' ✓' : ` (hai ${qtyOf(g)})`))),
          done ? D.h('div', { class: 'small', style: 'margin-top:6px;font-weight:700' }, `✅ Consegnato da ${D.person(done).username}`)
            : D.h('button', { class: 'btn small', style: 'margin-top:8px', disabled: !ok, onclick: () => rpc('borgo_fulfill', { p_circle: circle, p_order: o.id }, (n) => `📦 Consegnato! +${n} 🪙`) }, ok ? '📦 Consegna' : 'Ti manca merce'));
      }));
  }
  function viewTown(body) {
    fill(body, D.h('div', { class: 'bo-card' }, D.h('b', {}, '🏆 Le botteghe del borgo'),
      shops.slice().sort((a, b) => b.level - a.level || b.coins - a.coins).map((x, i) => D.h('div', { class: 'rank' }, D.h('div', { class: 'pos' }, ['🥇', '🥈', '🥉'][i] || i + 1), D.avatarEl(D.person(x.user_id), 'sm'),
        D.h('div', { style: 'flex:1;min-width:0' }, D.h('b', {}, x.name), D.h('div', { class: 'muted small' }, `${GOODS[x.kind].ico} ${D.person(x.user_id).username} · livello ${x.level} · ${x.orders} ordini`)), D.h('div', { class: 'muted' }, `🪙 ${x.coins}`)))),
      D.h('div', { class: 'bo-card' }, D.h('b', {}, '📜 Cronaca del borgo'), (town.log || []).slice().reverse().slice(0, 30).map((l) => D.h('div', { class: 'small bo-logl' }, l))));
  }
  function houseInfo(s) {
    const G = GOODS[s.kind];
    D.openSheet(D.h('div', { class: 'center' }, D.h('div', { style: 'font-size:52px' }, G.ico), D.h('h2', {}, s.name), D.h('p', { class: 'muted' }, `${G.shop} di ${D.person(s.user_id).username} · livello ${s.level}`),
      D.h('div', { class: 'bo-goods', style: 'justify-content:center' }, Object.keys(GOODS).filter((g) => s.stock?.[g]).map((g) => goodChip(g, s.stock[g]))),
      D.h('button', { class: 'btn block plain', style: 'margin-top:12px', onclick: D.closeSheet }, 'Chiudi')));
  }
  function flyGoods(from, ico, n) {
    const r = from.getBoundingClientRect();
    for (let i = 0; i < Math.min(12, n); i++) {
      const e = D.h('span', { class: 'bo-fly' }, ico);
      e.style.left = r.left + r.width / 2 + 'px'; e.style.top = r.top + 'px';
      e.style.setProperty('--dx', (Math.random() - 0.5) * 160 + 'px'); e.style.setProperty('--dy', -60 - Math.random() * 120 + 'px'); e.style.animationDelay = i * 40 + 'ms';
      document.body.append(e); setTimeout(() => e.remove(), 1200);
    }
    navigator.vibrate?.([10, 30, 10]);
  }
  fill(root, D.h('p', { class: 'center muted', style: 'margin-top:40vh' }, '🏘️ Arrivo al borgo…'));
  tick = setInterval(() => { if (tab === 'bottega' && myShop() && !document.querySelector('.overlay')) render(); }, 30000);
  load();
}

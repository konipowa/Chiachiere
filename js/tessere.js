// 🔤 Parole a Tessere (originale Chiacchiere, ispirato ai "word tiles"): con le lettere date forma le parole nascoste.
// 400 livelli con parole italiane comuni; le altre parole vere valgono come bonus (monete per gli aiuti).
let DATA = null, VALID = null;
async function loadData() {
  if (DATA) return;
  const r = await fetch(new URL('./parole-tessere.json?v=153', import.meta.url));
  DATA = await r.json(); VALID = new Set(DATA.valide);
}
const COIN_KEY = 'tessere-monete', AIUTO = 3;

export async function startTessere({ level: startLevel = 1, onWin, onClose }) {
  const root = document.createElement('div');
  root.className = 'wt-root';
  root.innerHTML = `<div class="wt-top"><button class="topo-x" aria-label="Chiudi">✕</button><div class="wt-title"><b>🔤 Parole a Tessere</b><span>Carico le parole…</span></div><div class="wt-coins">🪙 <b>0</b></div></div>
    <div class="wt-rows"></div><div class="wt-msg"></div><div class="wt-word"></div><div class="wt-pool"></div>
    <div class="wt-tools"><button data-a="shuffle">🔀<span>Mescola</span></button><button data-a="del">⌫<span>Cancella</span></button><button data-a="ok" class="wt-ok">✔<span>Invia</span></button><button data-a="hint">💡<span>Aiuto (${AIUTO}🪙)</span></button></div>`;
  document.body.append(root); document.body.style.overflow = 'hidden';
  const $ = (s) => root.querySelector(s);
  const close = () => { root.remove(); document.body.style.overflow = ''; onClose?.(); };
  $('.topo-x').onclick = close;
  try { await loadData(); } catch { $('.wt-title span').textContent = 'Non riesco a caricare le parole'; return; }

  let level, lv, found, revealed, pool, pick, bonus, done;
  let coins = +localStorage.getItem(COIN_KEY) || 5;
  const saveCoins = () => { localStorage.setItem(COIN_KEY, coins); $('.wt-coins b').textContent = coins; };
  const stateKey = () => `tessere-stato-${level}`;
  function load(n) {
    level = n; lv = DATA.livelli[(n - 1) % DATA.livelli.length];
    const st = JSON.parse(localStorage.getItem(stateKey()) || 'null') || {};
    found = new Set(st.found || []); revealed = st.revealed || {}; bonus = new Set(st.bonus || []); done = false;
    pool = lv.l.split(''); pick = [];
    $('.wt-title span').textContent = `Livello ${n}${n > DATA.livelli.length ? ' · bis' : ''}`;
    saveCoins(); render(); msg('');
  }
  const save = () => localStorage.setItem(stateKey(), JSON.stringify({ found: [...found], revealed, bonus: [...bonus] }));
  function msg(t, cls = '') { const m = $('.wt-msg'); m.textContent = t; m.className = 'wt-msg ' + cls; }
  function render() {
    const maxLen = Math.max(...lv.w.map((w) => w.length));
    root.style.setProperty('--wt', `${Math.min(44, (Math.min(window.innerWidth, 520) - 40) / maxLen - 6)}px`);
    $('.wt-rows').replaceChildren(...lv.w.map((w) => {
      const row = document.createElement('div'); row.className = 'wt-row' + (found.has(w) ? ' found' : '');
      row.dataset.w = w;
      [...w].forEach((ch, i) => {
        const t = document.createElement('span'); t.className = 'wt-cell';
        if (found.has(w) || (revealed[w] || []).includes(i)) { t.textContent = ch.toUpperCase(); t.classList.add(found.has(w) ? 'on' : 'hint'); }
        row.append(t);
      });
      return row;
    }));
    $('.wt-word').replaceChildren(...pick.map((i) => { const s = document.createElement('span'); s.textContent = pool[i].toUpperCase(); return s; }));
    $('.wt-word').classList.toggle('empty', !pick.length);
    $('.wt-pool').replaceChildren(...pool.map((ch, i) => {
      const b = document.createElement('button'); b.className = 'wt-tile' + (pick.includes(i) ? ' used' : ''); b.textContent = ch.toUpperCase();
      b.onclick = () => { if (done) return; if (pick.includes(i)) { pick = pick.slice(0, pick.indexOf(i)); } else { pick.push(i); navigator.vibrate?.(5); } msg(''); render(); if (pick.length === pool.length) submit(); };
      return b;
    }));
    $('.wt-pool').style.gridTemplateColumns = `repeat(${pool.length <= 4 ? pool.length : Math.ceil(pool.length / 2)}, var(--wt2))`;
  }
  function submit() {
    const w = pick.map((i) => pool[i]).join('');
    if (w.length < 3) { msg('Almeno 3 lettere', 'err'); return; }
    pick = [];
    if (lv.w.includes(w)) {
      if (found.has(w)) { msg('Già trovata 😉'); render(); return; }
      found.add(w); delete revealed[w]; save(); navigator.vibrate?.(15); msg(`✨ ${w.toUpperCase()}!`, 'ok'); render();
      root.querySelector(`.wt-row[data-w="${w}"]`)?.classList.add('pop');
      if (lv.w.every((x) => found.has(x))) setTimeout(win, 700);
      return;
    }
    if (VALID.has(w)) {
      if (bonus.has(w)) msg(`${w.toUpperCase()}: bonus già preso`);
      else { bonus.add(w); coins++; saveCoins(); save(); msg(`🪙 Parola bonus: ${w.toUpperCase()} (+1)`, 'ok'); }
    } else { msg(`"${w.toUpperCase()}" non la conosco 🤔`, 'err'); $('.wt-word').classList.add('shake'); setTimeout(() => $('.wt-word').classList.remove('shake'), 400); }
    render();
  }
  function hint() {
    if (done) return;
    if (coins < AIUTO) return msg(`Servono ${AIUTO} 🪙: trova parole bonus per guadagnarle!`, 'err');
    const w = lv.w.find((x) => !found.has(x));
    if (!w) return;
    const rev = revealed[w] || [], next = [...w].findIndex((_, i) => !rev.includes(i));
    if (next < 0) return;
    revealed[w] = [...rev, next]; coins -= AIUTO; saveCoins();
    if (revealed[w].length === w.length) { found.add(w); delete revealed[w]; }
    save(); render();
    if (lv.w.every((x) => found.has(x))) setTimeout(win, 700);
  }
  function win() {
    if (done) return;
    done = true; localStorage.removeItem(stateKey()); coins += 2; saveCoins();
    onWin?.(level + 1);
    const el = document.createElement('div'); el.className = 'bus-sheet';
    el.innerHTML = `<div class="bus-card"><h2>🎉 Livello ${level} completato!</h2><p>+2 🪙${bonus.size ? ` · parole bonus: ${bonus.size}` : ''}</p><div class="bus-btns"><button class="btn block">▶️ Livello ${level + 1}</button></div></div>`;
    el.querySelector('button').onclick = () => { el.remove(); load(level + 1); };
    root.append(el);
  }
  root.querySelectorAll('.wt-tools button').forEach((b) => (b.onclick = () => {
    const a = b.dataset.a;
    if (a === 'shuffle') { for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; } pick = []; render(); }
    if (a === 'del') { pick.pop(); render(); }
    if (a === 'ok') submit();
    if (a === 'hint') hint();
  }));
  const onResize = () => render();
  window.addEventListener('resize', onResize);
  const oldClose = close;
  $('.topo-x').onclick = () => { window.removeEventListener('resize', onResize); oldClose(); };
  load(startLevel);
}

// ♾️ Parola infinita: la Parola del giorno senza fine.
// Da indovinare: parole comuni (vocabolario di Tessere), 5 o 6 lettere. Come tentativi vale qualsiasi parola italiana
// del dizionario completo (plurali, verbi coniugati…). Si va avanti finché non si sbaglia: conta la serie di fila.
let D = null, VOC = null;
export function initParolaInfinita(deps) { D = deps; }
const h = (...a) => D.h(...a);

async function vocabolario() {
  if (VOC) return VOC;
  const [{ valide }, d5, d6] = await Promise.all([fetch('js/parole-tessere.json?v=1').then((r) => r.json()), fetch('js/diz-5.txt?v=1').then((r) => r.text()), fetch('js/diz-6.txt?v=1').then((r) => r.text())]);
  const ok = valide.filter((w) => /^[a-z]+$/.test(w));
  const set = new Set([...ok, ...d5.split(' '), ...d6.split(' ')]);
  // da indovinare: solo le più comuni (il file è in ordine di frequenza), così non escono parole assurde
  const pool = (n) => ok.filter((w) => w.length === n).slice(0, n === 5 ? 1400 : 1600);
  VOC = { set, 5: pool(5), 6: pool(6) };
  return VOC;
}
function evaluate(guess, sol) {
  const n = sol.length, res = Array(n).fill('x'), left = {};
  for (let i = 0; i < n; i++) { if (guess[i] === sol[i]) res[i] = 'g'; else left[sol[i]] = (left[sol[i]] || 0) + 1; }
  for (let i = 0; i < n; i++) if (res[i] !== 'g' && left[guess[i]]) { res[i] = 'y'; left[guess[i]]--; }
  return res;
}
// modalità difficile: le verdi restano al loro posto, le gialle vanno usate
function hardCheck(guess, guesses, sol) {
  for (const g of guesses) {
    const ev = evaluate(g, sol);
    for (let i = 0; i < g.length; i++) if (ev[i] === 'g' && guess[i] !== g[i]) return `La ${i + 1}ª lettera deve essere ${g[i].toUpperCase()}`;
    const need = {}; ev.forEach((v, i) => { if (v !== 'x') need[g[i]] = (need[g[i]] || 0) + 1; });
    for (const [c, k] of Object.entries(need)) if ([...guess].filter((x) => x === c).length < k) return `Devi usare la ${c.toUpperCase()}`;
  }
  return null;
}
const LS = (n) => `parola-inf-${n}`;
const load = (n) => { try { return JSON.parse(localStorage.getItem(LS(n))) || {}; } catch { return {}; } };
const store = (n, st) => { try { localStorage.setItem(LS(n), JSON.stringify(st)); } catch {} };

export async function openParolaInfinita(n = Number(localStorage.getItem('parola-inf-len')) || 5) {
  const V = await vocabolario();
  localStorage.setItem('parola-inf-len', n);
  let st = load(n); // { sol, guesses, streak, best }
  const fresh = () => { st.sol = V[n][Math.floor(Math.random() * V[n].length)]; st.guesses = []; store(n, st); };
  st.streak = st.streak || 0; st.best = st.best || 0;
  if (st.done && st.sol && !(st.guesses || []).includes(st.sol)) st.streak = 0;
  if (!st.sol || st.done) { st.done = false; fresh(); }
  let cur = '';
  const won = () => st.guesses.includes(st.sol), over = () => won() || st.guesses.length >= 6;
  const head = h('div', { class: 'pi-head' }), dal = (() => { try { return localStorage.getItem('daltonici') === '1'; } catch { return false; } })(), boardEl = h('div', { class: 'board pi-board' + (dal ? ' dal' : ''), style: `--n:${n}` }), kbEl = h('div', { class: 'kb' + (dal ? ' dal' : '') }), msg = h('div', { class: 'center', style: 'min-height:28px;font-weight:700' });
  function draw() {
    head.replaceChildren(h('span', { class: 'pi-streak' }, '🔥 ', h('b', {}, st.streak), ' di fila'), h('span', { class: 'muted small' }, `record ${st.best}`),
      h('div', { class: 'pi-len' }, [5, 6].map((k) => h('button', { class: 'chip' + (k === n ? ' on' : ''), onclick: () => { if (k !== n) { D.closeSheet(); setTimeout(() => openParolaInfinita(k), 250); } } }, `${k} lettere`))));
    boardEl.replaceChildren(...Array.from({ length: 6 }, (_, r) => {
      const g = st.guesses[r], ev = g ? evaluate(g, st.sol) : null, txt = g || (r === st.guesses.length ? cur : '');
      return h('div', { class: 'r' }, Array.from({ length: n }, (_, i) => h('div', { class: 'tile' + (ev ? ' ' + ev[i] : txt[i] ? ' filled' : '') }, txt[i] || '')));
    }));
    const kst = {};
    st.guesses.forEach((g) => evaluate(g, st.sol).forEach((v, i) => { const c = g[i], o = kst[c]; if (v === 'g' || (v === 'y' && o !== 'g') || !o) kst[c] = v; }));
    kbEl.replaceChildren(...['qwertyuiop', 'asdfghjkl', '⌫zxcvbnm⏎'].map((row) => h('div', { class: 'kr' }, [...row].map((k) =>
      h('button', { class: 'key' + (k === '⌫' || k === '⏎' ? ' wide' : '') + (kst[k] ? ' ' + kst[k] : ''), onclick: () => press(k) }, k === '⏎' ? 'Invio' : k)))));
    kbEl.style.display = over() ? 'none' : '';
    if (over()) msg.replaceChildren(
      h('div', {}, won() ? `✅ Giusta! Serie: ${st.streak} 🔥` : `💥 Era ${st.sol.toUpperCase()}. Serie finita a ${st.streak}`),
      h('button', { class: 'btn', style: 'margin-top:10px', onclick: next }, won() ? '➡️ Prossima parola' : '🔁 Ricomincia'));
  }
  function next() { if (!won()) st.streak = 0; st.done = false; fresh(); cur = ''; msg.textContent = ''; draw(); }
  function shake(t) { const row = boardEl.children[st.guesses.length]; row?.classList.add('shake'); setTimeout(() => row?.classList.remove('shake'), 400); msg.textContent = t; }
  function press(k) {
    if (over()) { if (k === 'Enter') next(); return; }
    if (k === '⌫' || k === 'Backspace') cur = cur.slice(0, -1);
    else if (k === '⏎' || k === 'Enter') {
      if (cur.length < n) return shake(`Servono ${n} lettere`);
      if (!V.set.has(cur)) return shake('Non la conosco: prova un\'altra parola');
      st.guesses.push(cur); cur = ''; msg.textContent = '';
      if (won()) {
        st.streak++; navigator.vibrate?.([20, 40, 20]);
        if (st.streak > st.best) { st.best = st.streak; D.sb.from('game_progress').upsert({ user_id: D.S.me.id, game: `parola-inf-${n}`, level: st.best, updated_at: new Date().toISOString() }).then(() => {}); }
      }
      if (over()) st.done = true;
      store(n, st);
    } else if (/^[a-z]$/i.test(k) && cur.length < n) cur += k.toLowerCase();
    if (!/^(Enter|⏎)$/.test(k)) msg.textContent = '';
    draw();
  }
  const onKey = (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; press(e.key); };
  document.addEventListener('keydown', onKey);
  draw();
  D.openSheet(h('div', {}, h('div', { class: 'row' }, h('h2', { style: 'margin:0;flex:1' }, '♾️ Parola infinita'), h('button', { class: 'btn plain', onclick: D.closeSheet }, '✕')),
    h('p', { class: 'muted small' }, 'Come la Parola del giorno, ma senza fine: indovini e ne arriva subito un\'altra. Quante ne fai di fila senza sbagliare?'),
    head, boardEl, msg, kbEl), () => document.removeEventListener('keydown', onKey));
}

// 🧳 Tesserato — «Il Viaggio» (Kamy, 15 dic 2026)
// 100 livelli in 10 tappe da 10. Ogni tappa ha un tavolo a forma del suo posto, uno sfondo e un colore di tessere da sbloccare.
// Il 10° livello di ogni tappa è il «finale»: chi lo passa prende il timbro sul passaporto e un premio in monete del Borgo.
// Dopo il 100 si continua come prima, all'infinito. Chi era già avanti riceve tutto insieme («pacco del viaggiatore»).

// forma = lo strato di base (X = tessera). Gli strati sopra li costruisce il gioco.
export const TAPPE = [
  { ico: '⛵', nome: 'Barcola', desc: 'Le vele della Barcolana', bg: 'radial-gradient(ellipse at 50% 20%, #5fb8e8, #1f6fa8 60%, #0d3b63)',
    forma: ['....X.....', '....XX....', '....XXX...', '....XXXX..', '....XXXXX.', '....XXXXXX', '....X.....', 'XXXXXXXXXX', '.XXXXXXXX.', '..XXXXXX..'] },
  { ico: '⚓', nome: 'Molo Audace', desc: 'L\'àncora sul molo', bg: 'radial-gradient(ellipse at 50% 20%, #6aa9c9, #2f6b8a 60%, #163a4d)',
    forma: ['...XXXX...', '...X..X...', '...XXXX...', '....XX....', '.XXXXXXXX.', '....XX....', '....XX....', 'X...XX...X', 'XX..XX..XX', '.XXXXXXXX.', '..XXXXXX..'] },
  { ico: '🏛️', nome: 'Piazza Unità', desc: 'Il palazzo sul mare', bg: 'radial-gradient(ellipse at 50% 20%, #e9c98a, #b88a45 60%, #6b4a1f)',
    forma: ['....XX....', '..XXXXXX..', 'XXXXXXXXXX', 'X.X.XX.X.X', 'X.X.XX.X.X', 'X.X.XX.X.X', 'XXXXXXXXXX', 'XXXXXXXXXX'] },
  { ico: '🌉', nome: 'Ponte Rosso', desc: 'Il ponte sul Canal Grande', bg: 'radial-gradient(ellipse at 50% 20%, #e98a7a, #a8433a 60%, #5a1d18)',
    forma: ['..XXXXXX..', '.XXXXXXXX.', 'XXX....XXX', 'XX......XX', 'XX......XX', 'XX......XX', '..........', 'XXX.XX.XXX', '.XXXXXXXX.'] },
  { ico: '🏰', nome: 'San Giusto', desc: 'Il castello sul colle', bg: 'radial-gradient(ellipse at 50% 20%, #b9b2a4, #7d7468 60%, #3d3832)',
    forma: ['X.X.XX.X.X', 'XXXXXXXXXX', 'XXXXXXXXXX', 'XXX.XX.XXX', 'XXXXXXXXXX', 'XXXX..XXXX', 'XXXX..XXXX', 'XXXXXXXXXX'] },
  { ico: '🗼', nome: 'Faro della Vittoria', desc: 'La luce che guarda il golfo', bg: 'radial-gradient(ellipse at 50% 15%, #b99be0, #6b3fa0 60%, #2e1650)',
    forma: ['....XX....', '...XXXX...', '..XXXXXX..', '...XXXX...', '...XXXX...', '...XXXX...', '..XXXXXX..', '..XXXXXX..', '.XXXXXXXX.', 'XXXXXXXXXX'] },
  { ico: '🏯', nome: 'Miramare', desc: 'Il castello bianco sull\'acqua', bg: 'radial-gradient(ellipse at 50% 20%, #7fe0d6, #1fa5a0 60%, #0b4f4c)',
    forma: ['XX........', 'XX..X.X.X.', 'XXXXXXXXXX', 'XXXXXXXXXX', 'XXXXXXXXXX', 'XXXXXXXXXX', 'XXXXXXXXXX', 'XXXXXXXXXX', '.XX.XX.XX.'] },
  { ico: '🦇', nome: 'Grotta Gigante', desc: 'La sala sotto il Carso', bg: 'radial-gradient(ellipse at 50% 30%, #5a5a70, #2a2a33 60%, #0d0d12)',
    forma: ['..XXXXXX..', '.XXXXXXXX.', 'XXXXXXXXXX', 'XXX.XX.XXX', 'XX......XX', 'XX..XX..XX', 'XX.XXXX.XX', 'XXXXXXXXXX', 'XXXXXXXXXX'] },
  { ico: '🏞️', nome: 'Val Rosandra', desc: 'Le rocce e la cascata', bg: 'radial-gradient(ellipse at 50% 20%, #a8d47a, #4f7a2a 60%, #223a10)',
    forma: ['...X......', '..XXX..X..', '.XXXXXXXX.', 'XXXXXXXXXX', 'XXXX.XXXXX', 'XXXX.XXXXX', 'XXXXXXXXXX', 'XXXXXXXXXX', '.XXXXXXXX.'] },
  { ico: '🚋', nome: 'Tram de Opcina', desc: 'L\'ultima salita, col tram', bg: 'radial-gradient(ellipse at 50% 20%, #f0a0bd, #d6517d 60%, #6a1f3a)',
    forma: ['....XX....', '...XXXX...', 'XXXXXXXXXX', 'X.XX.XX.XX', 'X.XX.XX.XX', 'XXXXXXXXXX', 'XXXXXXXXXX', 'XXXXXXXXXX', '.XX....XX.'] },
];
// i colori del fianco delle tessere: il primo c'è sempre, gli altri si sbloccano col timbro della tappa
export const DORSI = [
  { id: 'classico', nome: 'Verde classico', col: '#2b8f6b' },
  { id: 'barcola', nome: 'Azzurro Barcola', col: '#2b7fc4' }, { id: 'molo', nome: 'Blu Molo', col: '#1d3f8f' },
  { id: 'unita', nome: 'Oro Unità', col: '#c79a2b' }, { id: 'ponte', nome: 'Rosso Ponte', col: '#b8342f' },
  { id: 'giusto', nome: 'Pietra San Giusto', col: '#7d7468' }, { id: 'faro', nome: 'Viola Vittoria', col: '#6b3fa0' },
  { id: 'miramare', nome: 'Turchese Miramare', col: '#1fa5a0' }, { id: 'grotta', nome: 'Nero Grotta', col: '#2a2a33' },
  { id: 'carso', nome: 'Verde Carso', col: '#4f7a2a' }, { id: 'bora', nome: 'Rosa Bora', col: '#d6517d' },
];
export const premioTappa = (n) => 100 + 50 * (n - 1); // monete del Borgo (deve combaciare con tesserato_viaggio sul server)
export const tappaDi = (L) => (L >= 1 && L <= 100 ? { t: Math.ceil(L / 10), k: ((L - 1) % 10) + 1 } : null);
export const dorsoCol = (id) => (DORSI.find((d) => d.id === id) || DORSI[0]).col;

/* ---------- 🗺️ la mappa del viaggio ---------- */
export async function apriViaggio({ sb, toast, errMsg, onGioca, onClose }) {
  const { data: V, error } = await sb.rpc('tesserato_viaggio');
  if (error || !V) { toast?.(errMsg ? errMsg(error) : 'Mappa non raggiungibile'); return onGioca(null); }
  const el = (t, c, ...k) => { const e = document.createElement(t); if (c) e.className = c; for (const x of k.flat()) if (x != null && x !== false) e.append(x.nodeType ? x : document.createTextNode(x)); return e; };
  let dorso = V.dorso || 'classico';
  const prossimo = V.livello + 1, cur = Math.min(10, Math.ceil(prossimo / 10)), finito = V.livello >= 100;
  const root = el('div', 'mv-root'); root.style.setProperty('--mv-bg', TAPPE[Math.min(9, cur - 1)].bg);
  const bX = el('button', 'mv-x', '✕'); bX.onclick = () => chiudi(onClose);
  const testa = el('div', 'mv-testa', bX, el('div', 'mv-tit', el('b', '', '🧳 Il Viaggio'), el('small', '', `${V.timbri} timbri su 10 · livello ${prossimo}`)));
  const strada = el('div', 'mv-strada');
  TAPPE.forEach((T, i) => {
    const n = i + 1, fatta = n <= V.timbri, qui = !fatta && n === cur, chiusa = !fatta && !qui;
    const dentro = qui ? Math.max(0, V.livello - (n - 1) * 10) : fatta ? 10 : 0;
    const card = el('div', 'mv-tappa' + (fatta ? ' fatta' : '') + (qui ? ' qui' : '') + (chiusa ? ' chiusa' : '') + (i % 2 ? ' dx' : ' sx'),
      el('div', 'mv-pin', el('span', '', chiusa ? '🔒' : T.ico), el('i', '', n)),
      el('div', 'mv-info', el('b', '', T.nome), el('small', '', `${T.desc} · livelli ${(n - 1) * 10 + 1}-${n * 10}`),
        el('div', 'mv-barra', el('i', '', '')), el('em', '', fatta ? '✅ Tappa completata' : qui ? `${dentro} di 10 livelli` : `🎁 ${premioTappa(n)} 🪙 + tessere ${DORSI[n].nome}`)),
      fatta ? el('div', 'mv-timbro', el('span', '', T.ico), el('small', '', T.nome.toUpperCase())) : null);
    card.querySelector('.mv-barra i').style.width = dentro * 10 + '%';
    card.style.setProperty('--c', T.bg);
    strada.append(card);
  });
  // 🎨 il colore delle tessere
  const dorsi = el('div', 'mv-dorsi');
  const disegnaDorsi = () => dorsi.replaceChildren(el('b', '', '🎨 Colore delle tessere'), el('div', 'mv-dl', DORSI.map((d, i) => {
    const libero = i === 0 || i <= V.timbri, b = el('button', 'mv-d' + (d.id === dorso ? ' on' : '') + (libero ? '' : ' no'), el('i', ''), el('small', '', libero ? d.nome : `🔒 tappa ${i}`));
    b.querySelector('i').style.setProperty('--d', d.col); b.disabled = !libero;
    b.onclick = async () => { dorso = d.id; disegnaDorsi(); const { error: e } = await sb.rpc('tesserato_dorso', { p_dorso: d.id }); if (e) toast?.(errMsg ? errMsg(e) : 'Non salvato'); };
    return b;
  })));
  disegnaDorsi();
  const bGo = el('button', 'mv-go', finito ? `♾️ Gioca livello ${prossimo}` : `▶ Gioca livello ${prossimo} · ${TAPPE[cur - 1].ico} ${TAPPE[cur - 1].nome}`);
  bGo.onclick = () => chiudi(() => onGioca({ dorso }));
  root.append(testa, el('div', 'mv-scroll', strada, finito ? el('div', 'mv-oltre', '🏆 Hai finito il viaggio! Da qui i livelli continuano all\'infinito.') : null, dorsi), bGo);
  document.body.append(root); document.body.style.overflow = 'hidden'; requestAnimationFrame(() => root.classList.add('on'));
  setTimeout(() => strada.children[Math.min(9, cur - 1)]?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 350);
  function chiudi(dopo) { root.classList.remove('on'); setTimeout(() => { root.remove(); document.body.style.overflow = ''; dopo?.(); }, 220); }

  // 🎁 timbri nuovi: il pacco del viaggiatore (anche per chi era già avanti)
  if (V.nuovi > 0) setTimeout(() => pacco(V), 500);
  function pacco(v) {
    const da = v.timbri - v.nuovi + 1, lista = TAPPE.slice(da - 1, v.timbri);
    const pop = el('div', 'mv-pop', el('div', 'mv-pop-c',
      el('div', 'mv-pop-ico', v.nuovi > 1 ? '📦' : '🛂'),
      el('h2', '', v.nuovi > 1 ? 'Il pacco del viaggiatore!' : 'Nuovo timbro!'),
      el('p', '', v.nuovi > 1 ? `Hai già fatto ${v.nuovi} tappe: ecco i tuoi timbri e i tuoi premi!` : `Hai finito la tappa ${TAPPE[da - 1].nome}!`),
      el('div', 'mv-pop-t', lista.map((T, i) => { const s = el('div', 'mv-timbro mini', el('span', '', T.ico), el('small', '', T.nome.toUpperCase())); s.style.animationDelay = 0.3 + i * 0.25 + 's'; return s; })),
      v.premio ? el('div', 'mv-pop-p', `🪙 +${v.premio.toLocaleString('it-IT')} monete del Borgo`) : null,
      el('small', '', `🎨 Nuov${lista.length > 1 ? 'i colori' : 'o colore'} per le tessere: ${lista.map((_, i) => DORSI[da + i].nome).join(', ')}`),
      (() => { const b = el('button', 'mv-go', 'Evviva! 🎉'); b.onclick = () => pop.remove(); return b; })()));
    root.append(pop);
  }
}

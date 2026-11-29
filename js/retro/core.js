// 🕹️ Retrò Chiacchiere: il "cabinato" comune a tutti i giochi.
// Schermo a bassa risoluzione ingrandito a pixel, croce direzionale + A/B/START, suoni a 8 bit,
// schermata del titolo, pausa e classifica arcade con le 3 iniziali.
export const FONT = '"Press Start 2P", monospace';
let D = null;
export const setDeps = (deps) => (D = deps);

let fontP = null;
export function loadFont() {
  if (!fontP) {
    try {
      const f = new FontFace('Press Start 2P', `url(${new URL('../../fonts/press-start-2p.woff2', import.meta.url)})`);
      fontP = f.load().then((ff) => document.fonts.add(ff)).catch(() => {});
    } catch { fontP = Promise.resolve(); }
  }
  return fontP;
}

/* ---------- disegno ---------- */
export function txt(ctx, s, x, y, { c = '#fff', size = 8, a = 'left', sh = '#000' } = {}) {
  ctx.font = `${size}px ${FONT}`; ctx.textAlign = a; ctx.textBaseline = 'top';
  s = String(s);
  if (sh) { ctx.fillStyle = sh; ctx.fillText(s, Math.round(x) + 1, Math.round(y) + 1); }
  ctx.fillStyle = c; ctx.fillText(s, Math.round(x), Math.round(y));
}
const sprCache = new Map();
// sprite da righe di testo: ogni carattere è un colore della tavolozza, '.' è trasparente
export function spr(rows, pal) {
  const key = rows.join('|') + JSON.stringify(pal);
  let c = sprCache.get(key);
  if (c) return c;
  c = document.createElement('canvas'); c.width = rows[0].length; c.height = rows.length;
  const x = c.getContext('2d');
  rows.forEach((r, j) => [...r].forEach((ch, i) => { if (pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i, j, 1, 1); } }));
  sprCache.set(key, c);
  return c;
}
export function draw(ctx, s, x, y, flip = false) {
  if (!flip) return ctx.drawImage(s, Math.round(x), Math.round(y));
  ctx.save(); ctx.translate(Math.round(x) + s.width, Math.round(y)); ctx.scale(-1, 1); ctx.drawImage(s, 0, 0); ctx.restore();
}

/* ---------- suoni a 8 bit ---------- */
let ac = null;
export const audio = { on: localStorage.getItem('retro-audio') !== '0' };
function ctxA() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } } if (ac.state === 'suspended') ac.resume(); return ac; }
export function beep(f = 440, d = 0.08, type = 'square', vol = 0.05, slide = 0, delay = 0) {
  if (!audio.on) return; const a = ctxA(); if (!a) return;
  const t = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + d);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + 0.02);
}
export function noise(d = 0.2, vol = 0.08, delay = 0) {
  if (!audio.on) return; const a = ctxA(); if (!a) return;
  const len = Math.floor(a.sampleRate * d), buf = a.createBuffer(1, len, a.sampleRate), data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = a.createBufferSource(), g = a.createGain(); s.buffer = buf; g.gain.value = vol;
  s.connect(g).connect(a.destination); s.start(a.currentTime + delay);
}
export const sfx = {
  shoot: () => beep(880, 0.08, 'square', 0.035, -600),
  boom: () => noise(0.3, 0.09),
  hit: () => { noise(0.08, 0.07); beep(160, 0.08, 'square', 0.04, -80); },
  jump: () => beep(300, 0.14, 'square', 0.04, 500),
  coin: () => { beep(988, 0.06, 'square', 0.035); beep(1319, 0.14, 'square', 0.035, 0, 0.06); },
  move: () => beep(220, 0.03, 'square', 0.025),
  turn: () => beep(440, 0.04, 'square', 0.03),
  drop: () => beep(110, 0.08, 'triangle', 0.08, -40),
  line: () => [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.08, 'square', 0.035, 0, i * 0.05)),
  start: () => [262, 330, 392, 523, 392, 523].forEach((f, i) => beep(f, 0.1, 'square', 0.035, 0, i * 0.08)),
  over: () => [392, 330, 262, 196].forEach((f, i) => beep(f, 0.22, 'triangle', 0.08, 0, i * 0.2)),
  select: () => beep(660, 0.05, 'square', 0.03),
  power: () => [523, 784, 1047, 1568].forEach((f, i) => beep(f, 0.07, 'square', 0.03, 0, i * 0.04)),
};

/* ---------- comandi ---------- */
function makeInput() {
  const held = { left: 0, right: 0, up: 0, down: 0, a: 0, b: 0, start: 0 }, pressed = new Set(), src = {};
  const set = (k, on, who = 'k') => {
    src[k] = src[k] || new Set();
    if (on) { if (!src[k].size) pressed.add(k); src[k].add(who); } else src[k].delete(who);
    held[k] = src[k].size ? 1 : 0;
  };
  return { held, pressed, set, hit: (k) => pressed.has(k), endFrame: () => pressed.clear(), reset: () => { for (const k in held) { held[k] = 0; src[k]?.clear(); } pressed.clear(); } };
}
const KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down', z: 'a', ' ': 'a', x: 'b', Enter: 'start', p: 'start' };

/* ---------- classifica ---------- */
export async function topScores(game, n = 10) {
  const { data } = await D.sb.from('retro_scores').select('id,initials,score,user_id,extra,created_at').eq('game', game).order('score', { ascending: false }).order('created_at').limit(n);
  return data || [];
}
const defaultInitials = () => {
  const saved = localStorage.getItem('retro-iniziali');
  if (saved && /^[A-Z0-9 ]{3}$/.test(saved)) return saved;
  const n = (D?.S?.me?.username || 'AAA').toUpperCase().normalize('NFD').replace(/[^A-Z0-9]/g, '');
  return (n + 'AAA').slice(0, 3);
};
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 ';

/* ---------- il cabinato ---------- */
export function cabinet(root, game, { onExit }) {
  const { w, h } = game;
  root.replaceChildren();
  root.insertAdjacentHTML('beforeend', `
    <div class="rt-top"><button class="rt-x" aria-label="Torna al menu">◀ MENU</button><div class="rt-name">${game.name}</div><button class="rt-snd" aria-label="Audio">${audio.on ? '🔊' : '🔇'}</button></div>
    <div class="rt-bezel" style="--rt-c:${game.color || '#e94560'}"><div class="rt-screen"><canvas width="${w}" height="${h}"></canvas><div class="rt-scan"></div></div><div class="rt-brand">CHIACCHIERE<span>·</span>${game.brand || 'RETRÒ'}</div></div>
    <div class="rt-pad">
      <div class="rt-dpad"><span class="u"></span><span class="r"></span><span class="d"></span><span class="l"></span><i></i></div>
      <div class="rt-mid"><button data-k="start">START</button></div>
      <div class="rt-ab"><div><button data-k="b" class="rt-b">B</button><small>${game.buttons?.b || ''}</small></div><div><button data-k="a" class="rt-a">A</button><small>${game.buttons?.a || ''}</small></div></div>
    </div>`);
  const canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const input = makeInput();
  // dimensione: il più grande possibile, a scala intera quando si può
  const fit = () => {
    const scr = root.querySelector('.rt-screen');
    const maxW = Math.min(root.clientWidth - 36, 560), maxH = root.clientHeight - root.querySelector('.rt-top').offsetHeight - root.querySelector('.rt-pad').offsetHeight - 58;
    let s = Math.min(maxW / w, maxH / h);
    if (s >= 2) s = Math.floor(s * 2) / 2;
    canvas.style.width = `${Math.floor(w * s)}px`; canvas.style.height = `${Math.floor(h * s)}px`;
    scr.style.width = canvas.style.width;
  };
  // croce direzionale: si può scivolare col dito
  const dpad = root.querySelector('.rt-dpad');
  const dirs = ['left', 'right', 'up', 'down'];
  const dpadAt = (e) => {
    const r = dpad.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    const on = new Set();
    if (Math.hypot(x, y) > r.width * 0.12) {
      const ang = Math.atan2(y, x), oct = Math.round(ang / (Math.PI / 4));
      // 8 direzioni: le diagonali premono due tasti
      const map = { 0: ['right'], 1: ['right', 'down'], 2: ['down'], 3: ['down', 'left'], 4: ['left'], '-4': ['left'], '-3': ['left', 'up'], '-2': ['up'], '-1': ['up', 'right'] };
      (map[oct] || []).forEach((k) => on.add(k));
    }
    dirs.forEach((k) => input.set(k, on.has(k), 'pad'));
    dpad.dataset.dir = [...on].join(' ');
  };
  dpad.addEventListener('pointerdown', (e) => { e.preventDefault(); dpad.setPointerCapture(e.pointerId); dpadAt(e); navigator.vibrate?.(4); });
  dpad.addEventListener('pointermove', (e) => { if (dpad.hasPointerCapture(e.pointerId)) dpadAt(e); });
  const dEnd = () => { dirs.forEach((k) => input.set(k, false, 'pad')); dpad.dataset.dir = ''; };
  dpad.addEventListener('pointerup', dEnd); dpad.addEventListener('pointercancel', dEnd);
  root.querySelectorAll('[data-k]').forEach((b) => {
    const k = b.dataset.k;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); input.set(k, true, 'btn' + e.pointerId); b.classList.add('on'); navigator.vibrate?.(5); });
    const up = (e) => { input.set(k, false, 'btn' + e.pointerId); b.classList.remove('on'); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
  });
  root.addEventListener('contextmenu', (e) => e.preventDefault());
  const kd = (e) => { const k = KEYS[e.key] || KEYS[e.key.toLowerCase?.()]; if (e.key === 'Escape') return exit(); if (k) { e.preventDefault(); if (!e.repeat) input.set(k, true); } };
  const ku = (e) => { const k = KEYS[e.key] || KEYS[e.key.toLowerCase?.()]; if (k) input.set(k, false); };
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  addEventListener('resize', fit);
  root.querySelector('.rt-snd').onclick = (e) => { audio.on = !audio.on; localStorage.setItem('retro-audio', audio.on ? '1' : '0'); e.target.textContent = audio.on ? '🔊' : '🔇'; };
  root.querySelector('.rt-x').onclick = () => exit();

  let mode = 'title', g = null, over = null, frame = 0, best = null, paused = false;
  const cab = { w, h, ctx, input, sfx, txt, get frame() { return frame; },
    gameOver: (score, extra) => startOver(score, extra), shake: 0 };
  topScores(game.id, 1).then((l) => (best = l[0] || null)).catch(() => {});

  function startGame() { input.reset(); g = game.create(cab); mode = 'play'; paused = false; sfx.start(); }
  async function startOver(score, extra) {
    mode = 'over'; sfx.over();
    over = { score, extra, phase: 'wait', t: 0, list: null, ini: [...defaultInitials()], cur: 0, myId: null };
    try { over.list = await topScores(game.id, 10); } catch { over.list = []; }
    const q = score > 0 && (over.list.length < 10 || score > over.list[over.list.length - 1].score);
    over.phase = q ? 'name' : 'table'; over.t = 0;
  }
  async function saveInitials() {
    const ini = over.ini.join('');
    localStorage.setItem('retro-iniziali', ini);
    over.phase = 'saving';
    const { data, error } = await D.sb.from('retro_scores').insert({ game: game.id, initials: ini, score: over.score, extra: over.extra || null }).select('id').single();
    if (error) D.toast?.(D.errMsg ? D.errMsg(error) : 'Record non salvato');
    over.myId = data?.id;
    try { over.list = await topScores(game.id, 10); } catch {}
    best = over.list[0] || best;
    over.phase = 'table'; over.t = 0; sfx.power();
  }

  function step() {
    frame++;
    if (input.hit('start') && mode === 'play') { paused = !paused; sfx.select(); }
    if (mode === 'title') { if (input.hit('a') || input.hit('start')) startGame(); return; }
    if (mode === 'play') { if (!paused) g.step(input); return; }
    if (mode === 'over' && over) {
      over.t++;
      if (over.phase === 'name') {
        const c = over.cur, L = ALPHA.length;
        if (input.hit('up')) { over.ini[c] = ALPHA[(ALPHA.indexOf(over.ini[c]) + 1) % L]; sfx.move(); }
        if (input.hit('down')) { over.ini[c] = ALPHA[(ALPHA.indexOf(over.ini[c]) - 1 + L) % L]; sfx.move(); }
        if (input.hit('left') || input.hit('b')) { over.cur = Math.max(0, c - 1); sfx.select(); }
        if (input.hit('right')) { over.cur = Math.min(2, c + 1); sfx.select(); }
        if (input.hit('a') || input.hit('start')) { sfx.select(); if (c < 2) over.cur++; else saveInitials(); }
      } else if (over.phase === 'table' && over.t > 30) {
        if (input.hit('a') || input.hit('start')) startGame();
        else if (input.hit('b')) exit();
      }
    }
  }
  function render() {
    if (mode === 'play') { g.draw(ctx, cab); if (paused) { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, w, h); txt(ctx, 'PAUSA', w / 2, h / 2 - 8, { a: 'center', size: 12, c: '#ffd23f' }); txt(ctx, 'START PER RIPRENDERE', w / 2, h / 2 + 12, { a: 'center', size: 6 }); } return; }
    // sfondo comune per titolo e classifica: cielo stellato a 8 bit
    ctx.fillStyle = '#0b0b1e'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { const x = (i * 97) % w, y = (i * 53 + frame * (0.2 + (i % 3) * 0.2)) % h; ctx.fillStyle = i % 5 ? '#334' : '#99a'; ctx.fillRect(x, y, 1, 1); }
    const blink = Math.floor(frame / 30) % 2 === 0;
    if (mode === 'title') {
      game.drawTitle?.(ctx, cab);
      const ty = Math.round(h * 0.12), one = game.name.length * 12 <= w - 12;
      const lines = one ? [game.name] : game.name.split(' ');
      lines.forEach((wd, i) => txt(ctx, wd.toUpperCase(), w / 2, ty + i * 18, { a: 'center', size: 12, c: game.color || '#ffd23f', sh: '#000' }));
      const hy = Math.max(h * 0.4, ty + lines.length * 18 + 10);
      (game.help || []).forEach((l, i) => txt(ctx, l, w / 2, hy + i * 11, { a: 'center', size: 6, c: '#cfd3ff' }));
      if (best) txt(ctx, `RECORD ${best.initials} ${String(best.score).padStart(6, '0')}`, w / 2, h - 44, { a: 'center', size: 6, c: '#ffd23f' });
      if (blink) txt(ctx, 'PREMI A PER GIOCARE', w / 2, h - 26, { a: 'center', size: 7 });
      return;
    }
    if (!over) return;
    txt(ctx, 'GAME OVER', w / 2, 14, { a: 'center', size: 14, c: '#ff4d6d' });
    txt(ctx, `PUNTI ${String(over.score).padStart(6, '0')}`, w / 2, 36, { a: 'center', size: 8, c: '#ffd23f' });
    if (over.phase === 'wait' || over.phase === 'saving') { txt(ctx, 'UN ATTIMO...', w / 2, h / 2, { a: 'center', size: 7 }); return; }
    if (over.phase === 'name') {
      txt(ctx, 'NUOVO RECORD!', w / 2, 62, { a: 'center', size: 8, c: blink ? '#7cf' : '#fff' });
      txt(ctx, 'SCRIVI LE TUE INIZIALI', w / 2, 80, { a: 'center', size: 6, c: '#cfd3ff' });
      const cx = w / 2 - 30;
      over.ini.forEach((ch, i) => {
        const x = cx + i * 22, on = i === over.cur;
        if (on) { ctx.fillStyle = '#ffd23f'; for (let k = 0; k < 4; k++) { ctx.fillRect(x + 8 - k, 99 + k, k * 2 + 1, 1); ctx.fillRect(x + 8 - k, 137 - k, k * 2 + 1, 1); } }
        txt(ctx, ch === ' ' ? '_' : ch, x + 8, 110, { a: 'center', size: 16, c: on && blink ? '#ffd23f' : '#fff' });
      });
      txt(ctx, 'SU/GIU CAMBIA', w / 2, 152, { a: 'center', size: 6, c: '#8890c0' });
      txt(ctx, 'A CONFERMA', w / 2, 164, { a: 'center', size: 6, c: '#8890c0' });
      return;
    }
    txt(ctx, 'I MIGLIORI', w / 2, 56, { a: 'center', size: 8, c: '#7cf' });
    const top = 72, step2 = Math.min(13, (h - top - 40) / 10);
    for (let i = 0; i < 10; i++) {
      const r = over.list[i], y = top + i * step2, mine = r && over.myId === r.id;
      const col = mine ? (blink ? '#ffd23f' : '#fff') : ['#ffd23f', '#d0d0d0', '#e0a060'][i] || '#cfd3ff';
      txt(ctx, `${String(i + 1).padStart(2, ' ')}.`, w * 0.14, y, { size: 7, c: col });
      txt(ctx, r ? r.initials : '---', w * 0.38, y, { size: 7, c: col });
      txt(ctx, r ? String(r.score).padStart(6, '0') : '------', w * 0.88, y, { size: 7, c: col, a: 'right' });
    }
    if (over.t > 30 && blink) txt(ctx, 'A GIOCA ANCORA', w / 2, h - 28, { a: 'center', size: 7 });
    txt(ctx, 'B MENU', w / 2, h - 14, { a: 'center', size: 6, c: '#8890c0' });
  }
  // ciclo fisso a 60 passi al secondo
  let last = performance.now(), acc = 0, raf = 0, alive = true;
  const tick = (t) => {
    if (!alive) return;
    acc += Math.min(100, t - last); last = t;
    while (acc >= 1000 / 60) { step(); input.endFrame(); acc -= 1000 / 60; }
    ctx.save();
    if (cab.shake > 0) { ctx.translate(Math.round((Math.random() - 0.5) * cab.shake), Math.round((Math.random() - 0.5) * cab.shake)); cab.shake *= 0.85; if (cab.shake < 0.5) cab.shake = 0; }
    render(); ctx.restore();
    raf = requestAnimationFrame(tick);
  };
  const vis = () => { if (document.hidden && mode === 'play') paused = true; };
  document.addEventListener('visibilitychange', vis);
  function exit() {
    alive = false; cancelAnimationFrame(raf);
    removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('resize', fit);
    document.removeEventListener('visibilitychange', vis);
    g?.destroy?.();
    onExit?.();
  }
  requestAnimationFrame(() => { fit(); raf = requestAnimationFrame(tick); });
  return cab;
}

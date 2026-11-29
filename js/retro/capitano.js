// 🦸 Capitan Bora: platform a scorrimento, salta, spara col raggio e trova la porta.
import { txt, sfx, spr, draw } from './core.js';

const T = 8, ROWS = 20;
const SOLID = new Set(['#', '=']);
const HERO_PAL = { k: '#1a1a2e', s: '#f6c79a', c: '#3f6fd8', g: '#9ff', r: '#e83a4a', b: '#2a3a8a', w: '#fff', y: '#ffd23f', n: '#6b3a1a' };
const H = {
  stand: ['...ccccc..', '..ccccccc.', '..cgggggc.', '..cgkgkgc.', '...sssss..', '...sksks..', '...rrrrr..', '..rrbbbb..', '.rrbbybbb.', '.s.bbbbb.s', '...bbbbb..', '...cc.cc..', '...cc.cc..', '..nnn.nnn.', '..nnn.nnn.'],
  run1: ['...ccccc..', '..ccccccc.', '..cgggggc.', '..cgkgkgc.', '...sssss..', '...sksks..', 'r..rrrrr..', '.rrbbbbb..', '..rbbybbbs', '.s.bbbbb..', '...bbbbb..', '..cc...cc.', '.cc....cc.', 'nnn.....nn', 'nn.......n'],
  run2: ['...ccccc..', '..ccccccc.', '..cgggggc.', '..cgkgkgc.', '...sssss..', '...sksks..', '.r.rrrrr..', '..rbbbbb..', '..rbbybbb.', '..sbbbbbs.', '...bbbbb..', '....ccc...', '....cc....', '...nnn....', '...nnn....'],
  jump: ['...ccccc..', '..ccccccc.', '..cgggggc.', '..cgkgkgc.', 's..sssss.s', '.s.sksks.s', 'rr.rrrrr.s', '..rbbbbbb.', '...bbybb..', '...bbbbb..', '...bbbbb..', '..cc..cc..', '.cc....cc.', '.nn....nn.', '..........'],
};
const HS = Object.fromEntries(Object.entries(H).map(([k, v]) => [k, spr(v, HERO_PAL)]));
const EN = {
  s: [spr(['....gg..', '...g..g.', '..yyyy..', '.yyyyyy.', 'yyykyyyy', 'yyyyyyyy', 'gggggggg', '.gggggg.'], { g: '#7ac943', y: '#c7f06a', k: '#1a1a2e' }),
    spr(['...gg...', '..g..g..', '..yyyy..', '.yyyyyy.', 'yyykyyyy', 'yyyyyyyy', 'ggggggg.', '.gggggg.'], { g: '#7ac943', y: '#c7f06a', k: '#1a1a2e' })],
  b: [spr(['ww.......ww', '.www...www.', '..wwwkwww..', '...wwwwwo..', '....www....'], { w: '#f2f2f2', k: '#1a1a2e', o: '#ff9f3f' }),
    spr(['...........', '...........', 'wwwwwkwwww.', '.wwwwwwwwo.', '...wwww....'], { w: '#f2f2f2', k: '#1a1a2e', o: '#ff9f3f' })],
  r: [spr(['.x.x.x..', 'xxxxxxx.', 'xbxbxbxx', 'xxxxxxxk', 'bbbbbbbs', '.bbbbbb.', '.s....s.'], { x: '#7a5230', b: '#a8743f', k: '#000', s: '#f6c79a' }),
    spr(['x.x.x...', 'xxxxxxx.', 'xbxbxbxx', 'xxxxxxxk', 'bbbbbbbs', '.bbbbbb.', '..s..s..'], { x: '#7a5230', b: '#a8743f', k: '#000', s: '#f6c79a' })],
};
const ITEM = {
  c: { pts: 100, s: spr(['r.....r', 'rr.w.rr', '.rwwwr.', '.rwwwr.', 'rr.w.rr', 'r.....r'], { r: '#ff6bd6', w: '#fff' }) },
  g: { pts: 200, s: spr(['.pppp.', 'pppppp', 'wwwwww', '.yyyy.', '.yyyy.', '..yy..', '..yy..'], { p: '#ff9ccf', w: '#fff3c4', y: '#e0a05a' }) },
  d: { pts: 500, s: spr(['.cccc.', 'cwcccc', 'cccccc', '.cccc.', '..cc..'], { c: '#3fd0ff', w: '#fff' }) },
  a: { pts: 0, s: spr(['.yyyy.', 'ykkkky', 'yk.kky', 'ykkkky', '.yyyy.'], { y: '#ffd23f', k: '#c05000' }) },
  1: { pts: 0, s: spr(['.rr.rr.', 'rrrrrrr', 'rwrrrrr', '.rrrrr.', '..rrr..', '...r...'], { r: '#ff4d6d', w: '#fff' }) },
};

// costruttore di livelli: terreno, piattaforme, oggetti e nemici
function build(W, fn) {
  const g = Array.from({ length: ROWS }, () => Array(W).fill('.'));
  const put = (x, y, c) => { if (x >= 0 && x < W && y >= 0 && y < ROWS) g[y][x] = c; };
  const api = {
    ground: (x1, x2, top) => { for (let x = x1; x <= x2; x++) for (let y = top; y < ROWS; y++) put(x, y, '#'); },
    water: (x1, x2) => { for (let x = x1; x <= x2; x++) for (let y = 18; y < ROWS; y++) put(x, y, '~'); },
    plat: (x1, x2, y, c = '-') => { for (let x = x1; x <= x2; x++) put(x, y, c); },
    row: (x, y, s) => [...s].forEach((c, i) => c !== ' ' && put(x + i, y, c)),
    put,
  };
  fn(api);
  return g.map((r) => r.join(''));
}
const LEVELS = [
  { name: 'IL MOLO', sky: ['#7ec8f0', '#b9e6ff'], hills: '#5a8fb0', ground: ['#c9a86a', '#8a6a3a', '#5fbf4a'], wind: 0, time: 200,
    map: build(130, (L) => {
      L.ground(0, 20, 16); L.put(3, 15, 'P'); L.row(8, 13, 'c c c');
      L.plat(14, 17, 12); L.row(14, 11, 'g'); L.put(18, 15, 's');
      L.water(21, 24); L.ground(25, 40, 15); L.row(26, 12, 'ccc'); L.put(33, 14, 's'); L.plat(30, 33, 11, '='); L.put(31, 10, 'a');
      L.ground(36, 40, 13); L.put(39, 12, 'r');
      L.water(41, 45); L.plat(42, 44, 12); L.row(42, 10, 'ddd'.slice(0, 1));
      L.ground(46, 60, 16); L.plat(48, 51, 13); L.plat(53, 56, 10); L.row(53, 9, 'c c'); L.put(56, 15, 's'); L.put(58, 15, 'F');
      L.put(52, 6, 'b');
      L.ground(61, 64, 14); L.ground(65, 68, 12); L.row(66, 11, 'g');
      L.water(69, 72); L.ground(73, 90, 16); L.put(80, 15, 'r'); L.put(85, 15, 's');
      L.plat(76, 79, 12, '='); L.plat(82, 86, 9, '='); L.row(83, 8, '1');
      L.put(88, 7, 'b'); L.water(91, 95); L.plat(92, 94, 13);
      L.ground(96, 129, 16); L.row(100, 15, 'c c c c'); L.put(104, 15, 's'); L.put(110, 6, 'b');
      L.plat(108, 112, 12, '='); L.row(109, 11, 'ddd'.slice(0, 2));
      L.put(124, 15, 'E');
    }) },
  { name: 'IL CARSO', sky: ['#f6b26b', '#ffe0a8'], hills: '#9a7a5a', ground: ['#b8b0a0', '#7a7266', '#8ab04a'], wind: 0, time: 220,
    map: build(140, (L) => {
      L.ground(0, 14, 16); L.put(2, 15, 'P'); L.put(10, 15, 'r');
      L.ground(15, 22, 13); L.row(16, 12, 'c c'); L.ground(23, 26, 10); L.put(24, 9, 'g');
      L.plat(27, 30, 10); L.ground(31, 40, 14); L.put(35, 13, 's'); L.row(32, 10, 'a');
      for (let x = 41; x <= 47; x++) L.put(x, 19, '^'); L.plat(43, 45, 12, '='); L.ground(48, 60, 15); L.put(52, 14, 'r'); L.put(57, 14, 'r'); L.put(55, 5, 'b');
      L.plat(50, 53, 11); L.plat(55, 58, 8); L.row(55, 7, 'dd'); L.put(60, 14, 'F');
      L.ground(61, 63, 12); L.ground(64, 66, 9); L.ground(67, 69, 6); L.row(68, 5, '1'); L.ground(70, 74, 9);
      for (let x = 75; x <= 81; x++) L.put(x, 19, '^'); L.plat(77, 79, 10);
      L.ground(82, 100, 14); L.put(86, 13, 's'); L.put(90, 13, 'r'); L.put(95, 13, 's'); L.put(92, 5, 'b');
      L.plat(85, 88, 10, '='); L.plat(91, 94, 7, '='); L.row(91, 6, 'g g');
      L.water(101, 105); L.plat(102, 104, 11); L.ground(106, 139, 15); L.row(110, 14, 'c c c c c'); L.put(115, 14, 'r'); L.put(120, 14, 's'); L.put(125, 4, 'b');
      L.plat(118, 122, 10, '='); L.row(119, 9, 'ddd');
      L.put(134, 14, 'E');
    }) },
  { name: 'LA BORA', sky: ['#4a5a7a', '#8a9ab8'], hills: '#3a4a5a', ground: ['#9aa0a8', '#5a606a', '#6a9a4a'], wind: -0.35, time: 240,
    map: build(150, (L) => {
      L.ground(0, 16, 16); L.put(3, 15, 'P'); L.row(8, 14, 'c c'); L.put(13, 15, 's');
      L.water(17, 19); L.ground(20, 30, 15); L.put(25, 14, 'r'); L.plat(22, 25, 11); L.row(22, 10, 'aa'.slice(0, 1));
      L.water(31, 34); L.plat(32, 33, 12, '='); L.ground(35, 50, 14); L.put(40, 13, 's'); L.put(46, 13, 'r'); L.put(44, 4, 'b');
      L.plat(38, 42, 10); L.row(39, 9, 'g d'); L.put(49, 13, 'F');
      for (let x = 51; x <= 56; x++) L.put(x, 19, '^'); L.plat(52, 55, 12);
      L.ground(57, 60, 12); L.ground(61, 64, 9); L.row(62, 8, '1'); L.ground(65, 80, 14); L.put(70, 13, 'r'); L.put(75, 13, 'r'); L.put(72, 5, 'b');
      L.plat(68, 71, 10, '='); L.plat(74, 77, 7, '='); L.row(74, 6, 'ddd');
      L.water(81, 85); L.plat(82, 84, 12); L.ground(86, 100, 15); L.put(90, 14, 's'); L.put(96, 14, 'r'); L.put(99, 14, 'F');
      L.ground(101, 103, 12); L.water(104, 107); L.plat(105, 106, 10, '='); L.ground(108, 149, 15);
      L.row(112, 14, 'c c c c c c'); L.put(118, 14, 'r'); L.put(124, 14, 's'); L.put(128, 14, 'r'); L.put(120, 4, 'b'); L.put(132, 5, 'b');
      L.plat(126, 130, 10, '='); L.row(127, 9, 'gdg');
      L.put(144, 14, 'E');
    }) },
];

export default {
  id: 'capitano', name: 'Capitan Bora', color: '#ff9f3f', w: 176, h: 160, brand: 'CAPITAN BORA',
  buttons: { a: 'SALTA', b: 'RAGGIO' },
  help: ['<> CORRI   A SALTA', 'B SPARA COL RAGGIO', 'SALTA IN TESTA AI NEMICI', 'TROVA LA PORTA!'],
  drawTitle(ctx, cab) {
    const fr = Math.floor(cab.frame / 8) % 2 ? HS.run1 : HS.run2;
    const x = ((cab.frame * 0.8) % (cab.w + 40)) - 20;
    draw(ctx, fr, x, cab.h - 18); ctx.fillStyle = '#5fbf4a'; ctx.fillRect(0, cab.h - 3, cab.w, 1); ctx.fillStyle = '#8a6a3a'; ctx.fillRect(0, cab.h - 2, cab.w, 2);
  },
  create(cab) {
    const { w, h } = cab;
    let li = 0, map, W, ents, items, shots, parts, hero, camX, score = 0, lives = 3, ammo = 5, time, timeF, msg, msgT, state, stT, spawn, gust = 0;
    const tile = (x, y) => (y < 0 ? '.' : y >= ROWS ? '.' : x < 0 || x >= W ? '#' : map[y][x]);
    const solidAt = (px, py) => SOLID.has(tile(Math.floor(px / T), Math.floor(py / T)));
    function loadLevel(i, keepSpawn = false) {
      const L = LEVELS[i % LEVELS.length]; li = i;
      map = L.map.map((r) => [...r]); W = map[0].length; ents = []; items = []; shots = []; parts = [];
      let start = { x: 16, y: 100 };
      for (let y = 0; y < ROWS; y++) for (let x = 0; x < W; x++) {
        const c = map[y][x];
        if (c === 'P') { start = { x: x * T, y: y * T - 7 }; map[y][x] = '.'; }
        else if ('sbr'.includes(c)) { ents.push({ k: c, x: x * T, y: c === 'b' ? y * T : y * T + 1, x0: x * T, y0: y * T, vx: c === 'b' ? 0.7 : -(c === 's' ? 0.35 : 0.55), vy: 0, alive: true, t: Math.random() * 100 }); map[y][x] = '.'; }
        else if (ITEM[c]) { items.push({ k: c, x: x * T + 1, y: y * T + 1, taken: false }); map[y][x] = '.'; }
        else if (c === 'F') { items.push({ k: 'F', x: x * T, y: y * T - 8, taken: false }); map[y][x] = '.'; }
        else if (c === 'E') { items.push({ k: 'E', x: x * T - 2, y: y * T - 9, taken: false }); map[y][x] = '.'; }
      }
      if (!keepSpawn) spawn = start;
      time = L.time; timeF = 0;
      respawn();
      msg = `${i + 1}-${LEVELS[i % 3].name}`; msgT = 120; state = 'play';
    }
    function respawn() { hero = { x: spawn.x, y: spawn.y, vx: 0, vy: 0, on: false, face: 1, inv: 60, anim: 0, hold: 0, coyote: 0, jumpBuf: 0 }; camX = Math.max(0, hero.x - w / 2); }
    const L = () => LEVELS[li % LEVELS.length];
    const burst = (x, y, c, n = 10) => { for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - 0.5) * 2.5, vy: -Math.random() * 2.5, l: 25 + Math.random() * 15, c }); };
    const popText = (x, y, s, c = '#ffd23f') => parts.push({ x, y, vx: 0, vy: -0.4, l: 50, txt: s, c });
    function die() {
      if (state !== 'play') return;
      state = 'dead'; stT = 0; lives--; sfx.boom(); cab.shake = 5; hero.vy = -4; hero.vx = 0;
    }
    function move(o, wd, hh, oneway = false) {
      // asse x
      o.x += o.vx;
      if (o.vx > 0 && (solidAt(o.x + wd, o.y + 1) || solidAt(o.x + wd, o.y + hh - 1))) { o.x = Math.floor((o.x + wd) / T) * T - wd - 0.01; o.hitX = true; }
      else if (o.vx < 0 && (solidAt(o.x, o.y + 1) || solidAt(o.x, o.y + hh - 1))) { o.x = Math.floor(o.x / T) * T + T; o.hitX = true; }
      else o.hitX = false;
      // asse y
      const prevBottom = o.y + hh;
      o.y += o.vy; o.on = false;
      if (o.vy > 0) {
        const by = o.y + hh, l = o.x + 1, r = o.x + wd - 1;
        const plank = (px) => tile(Math.floor(px / T), Math.floor(by / T)) === '-' && prevBottom <= Math.floor(by / T) * T + 0.5;
        if (solidAt(l, by) || solidAt(r, by) || (oneway && (plank(l) || plank(r)))) { o.y = Math.floor(by / T) * T - hh; o.vy = 0; o.on = true; }
      } else if (o.vy < 0 && (solidAt(o.x + 1, o.y) || solidAt(o.x + wd - 1, o.y))) { o.y = Math.floor(o.y / T) * T + T; o.vy = 0; }
    }
    loadLevel(0);
    return {
      step(inp) {
        parts.forEach((p) => { p.x += p.vx; p.y += p.vy; if (!p.txt) p.vy += 0.12; p.l--; }); parts = parts.filter((p) => p.l > 0);
        if (msgT) msgT--;
        if (state === 'dead') {
          hero.vy += 0.25; hero.y += hero.vy;
          if (++stT > 100) { if (lives < 0) { state = 'over'; cab.gameOver(score, `livello ${li + 1}`); } else respawn(), (state = 'play'), (time = Math.max(time, 60)); }
          return;
        }
        if (state === 'clear') {
          // bonus del tempo che scorre
          if (time > 0) { const k = Math.min(time, 3); time -= k; score += k * 10; if (cab.frame % 3 === 0) sfx.move(); }
          else if (++stT > 60) { if (li + 1 >= LEVELS.length * 2) { state = 'over'; cab.gameOver(score, 'tutto finito!'); } else { loadLevel(li + 1); } }
          return;
        }
        if (state !== 'play') return;
        if (++timeF >= 60) { timeF = 0; time--; if (time <= 0) die(); if (time === 30) sfx.turn(); }
        // eroe
        const acc = hero.on ? 0.25 : 0.15, max = 1.5;
        if (inp.held.left) { hero.vx = Math.max(-max, hero.vx - acc); hero.face = -1; }
        else if (inp.held.right) { hero.vx = Math.min(max, hero.vx + acc); hero.face = 1; }
        else hero.vx *= hero.on ? 0.7 : 0.94;
        if (Math.abs(hero.vx) < 0.05) hero.vx = 0;
        // la bora soffia a raffiche
        const wind = L().wind; if (wind) { gust = 0.5 + 0.5 * Math.sin(cab.frame / 70); hero.vx += wind * gust * 0.12; }
        hero.coyote = hero.on ? 6 : Math.max(0, hero.coyote - 1);
        hero.jumpBuf = inp.hit('a') || inp.hit('up') ? 7 : Math.max(0, hero.jumpBuf - 1);
        if (hero.jumpBuf && hero.coyote) { hero.vy = -3.9; hero.coyote = 0; hero.jumpBuf = 0; sfx.jump(); }
        const holding = inp.held.a || inp.held.up;
        hero.vy = Math.min(4, hero.vy + (hero.vy < 0 && holding ? 0.13 : 0.26));
        move(hero, 8, 15, true);
        hero.x = Math.max(0, Math.min(W * T - 10, hero.x));
        if (hero.y > ROWS * T + 10) { die(); return; }
        // punte e acqua
        const feet = tile(Math.floor((hero.x + 5) / T), Math.floor((hero.y + 15) / T));
        if (feet === '^' || feet === '~') { if (feet === '~') burst(hero.x + 4, ROWS * T - 14, '#7ec8f0', 14); die(); return; }
        if (hero.inv) hero.inv--;
        hero.anim += Math.abs(hero.vx) * 0.12;
        // raggio
        if (inp.hit('b')) {
          if (ammo > 0) { ammo--; shots.push({ x: hero.x + (hero.face > 0 ? 9 : -4), y: hero.y + 8, vx: 3.4 * hero.face, l: 60 }); sfx.shoot(); }
          else { sfx.drop(); popText(hero.x, hero.y - 6, 'VUOTO', '#ff4d6d'); }
        }
        shots.forEach((s) => { s.x += s.vx; s.l--; if (solidAt(s.x, s.y)) { s.l = 0; burst(s.x, s.y, '#ffd23f', 4); } });
        // nemici
        for (const e of ents) {
          if (!e.alive) { e.vy += 0.25; e.y += e.vy; continue; }
          e.t++;
          if (e.k === 'b') { e.x += e.vx; e.y = e.y0 + Math.sin(e.t / 14) * 10; if (Math.abs(e.x - e.x0) > 44) e.vx = -e.vx; }
          else {
            e.vy = Math.min(4, e.vy + 0.25);
            move(e, 8, 7);
            const ahead = e.x + (e.vx > 0 ? 9 : -1);
            if (e.hitX || (e.on && !solidAt(ahead, e.y + 9) && tile(Math.floor(ahead / T), Math.floor((e.y + 9) / T)) !== '-')) e.vx = -e.vx;
          }
          for (const s of shots) if (s.l > 0 && s.x > e.x - 2 && s.x < e.x + 10 && s.y > e.y - 2 && s.y < e.y + 9) {
            s.l = 0; e.alive = false; e.vy = -2; const pts = { s: 100, b: 200, r: 300 }[e.k]; score += pts; popText(e.x, e.y - 6, pts); sfx.hit(); burst(e.x + 4, e.y + 4, '#fff', 8);
          }
          if (!e.alive) continue;
          const ew = e.k === 'b' ? 11 : 8;
          if (hero.x + 8 > e.x && hero.x < e.x + ew && hero.y + 15 > e.y && hero.y < e.y + 7) {
            const stomp = hero.vy > 0.5 && hero.y + 15 - e.y < 7 && e.k !== 'r';
            if (stomp) { e.alive = false; e.vy = -1; hero.vy = inp.held.a ? -4.2 : -2.8; const pts = { s: 100, b: 200 }[e.k]; score += pts; popText(e.x, e.y - 6, pts); sfx.coin(); cab.shake = 2; }
            else if (!hero.inv) { die(); return; }
          }
        }
        shots = shots.filter((s) => s.l > 0);
        // oggetti
        for (const it of items) {
          if (it.taken) continue;
          const iw = it.k === 'E' ? 12 : 7, ih = it.k === 'E' ? 17 : 7;
          if (hero.x + 8 > it.x && hero.x < it.x + iw && hero.y + 15 > it.y && hero.y < it.y + ih) {
            if (it.k === 'E') { state = 'clear'; stT = 0; score += 1000; popText(it.x, it.y - 8, 1000); sfx.start(); msg = 'LIVELLO FINITO!'; msgT = 999; return; }
            if (it.k === 'F') { if (spawn.x !== it.x) { spawn = { x: it.x, y: it.y - 1 }; sfx.power(); popText(it.x - 8, it.y - 8, 'CHECK', '#4cd964'); } continue; }
            it.taken = true;
            if (it.k === 'a') { ammo += 5; popText(it.x, it.y - 6, '+5', '#ffd23f'); sfx.power(); }
            else if (it.k === '1') { lives++; popText(it.x, it.y - 6, '1UP', '#ff4d6d'); sfx.power(); }
            else { score += ITEM[it.k].pts; popText(it.x, it.y - 6, ITEM[it.k].pts); sfx.coin(); }
          }
        }
        // telecamera
        const tx = hero.x + hero.face * 16 - w / 2;
        camX += (tx - camX) * 0.1; camX = Math.max(0, Math.min(W * T - w, camX));
      },
      draw(ctx) {
        const lv = L(), cx = Math.round(camX), oy = h - ROWS * T;
        // cielo a strisce
        const bands = 8;
        for (let i = 0; i < bands; i++) { ctx.fillStyle = i < bands / 2 ? lv.sky[0] : lv.sky[1]; if (i % 2 && i !== bands / 2) ctx.fillStyle = i < bands / 2 ? lv.sky[0] : lv.sky[1]; ctx.fillRect(0, (i * h) / bands, w, h / bands + 1); }
        ctx.fillStyle = lv.sky[1]; for (let y = h / 2; y < h; y += 4) ctx.fillRect(0, y, w, 2);
        // nuvole (con la bora corrono)
        ctx.fillStyle = 'rgba(255,255,255,.8)';
        for (let i = 0; i < 5; i++) { const x = ((i * 70 - cx * 0.15 + (lv.wind ? -cab.frame * 0.8 : -cab.frame * 0.05)) % (w + 60) + w + 60) % (w + 60) - 40, y = 14 + (i * 23) % 40; ctx.fillRect(x, y, 26, 6); ctx.fillRect(x + 5, y - 4, 14, 4); }
        // colline / città in lontananza
        ctx.fillStyle = lv.hills;
        for (let x = 0; x < w; x++) { const wx = x + cx * 0.3; let hh = 30 + Math.sin(wx / 23) * 8 + Math.sin(wx / 9) * 3; if (li % 3 === 0) hh = 26 + (Math.floor(wx / 11) % 4) * 6; ctx.fillRect(x, h - 20 - hh, 1, hh + 20); }
        if (li % 3 === 0) { const fx = Math.round(150 - cx * 0.3) % 600; ctx.fillStyle = '#fff'; ctx.fillRect(fx, h - 90, 6, 40); ctx.fillStyle = '#e8c060'; ctx.fillRect(fx - 1, h - 96, 8, 6); }
        // mappa
        const x0 = Math.floor(cx / T), x1 = x0 + Math.ceil(w / T) + 1;
        for (let y = 0; y < ROWS; y++) for (let x = x0; x < x1 && x < W; x++) {
          const c = map[y][x], px = x * T - cx, py = y * T + oy;
          if (c === '#') {
            ctx.fillStyle = lv.ground[1]; ctx.fillRect(px, py, T, T);
            ctx.fillStyle = lv.ground[0]; ctx.fillRect(px + ((x * 3 + y) % 5), py + ((x + y * 2) % 5), 2, 2);
            if (!SOLID.has(tile(x, y - 1))) { ctx.fillStyle = lv.ground[2]; ctx.fillRect(px, py, T, 3); ctx.fillRect(px + (x % 3) * 2, py + 3, 2, 1); }
          } else if (c === '=') {
            ctx.fillStyle = '#7a3a2a'; ctx.fillRect(px, py, T, T); ctx.fillStyle = '#b8583a'; ctx.fillRect(px, py, T - 1, 3); ctx.fillRect(px + (y % 2 ? 0 : 4), py + 4, 3, 3); ctx.fillRect(px + (y % 2 ? 4 : 0) + 1, py + 4, 2, 3);
          } else if (c === '-') {
            ctx.fillStyle = '#8a5a2a'; ctx.fillRect(px, py, T, 3); ctx.fillStyle = '#c08040'; ctx.fillRect(px, py, T, 1); ctx.fillStyle = '#5a3a1a'; ctx.fillRect(px + 3, py + 3, 1, 3);
          } else if (c === '^') {
            ctx.fillStyle = '#d0d0e0'; for (let k = 0; k < 4; k++) ctx.fillRect(px + 3 - k * 0 + (k % 2), py + 4 - k + 3, 2, k + 1);
            ctx.fillStyle = '#9090a8'; ctx.fillRect(px, py + 7, T, 1); ctx.fillStyle = '#e0e0f0'; ctx.fillRect(px + 1, py + 4, 1, 3); ctx.fillRect(px + 5, py + 4, 1, 3); ctx.fillRect(px + 3, py + 2, 1, 5);
          } else if (c === '~') {
            ctx.fillStyle = '#2a6ab0'; ctx.fillRect(px, py, T, T); ctx.fillStyle = '#7ec8f0'; if (tile(x, y - 1) !== '~') ctx.fillRect(px + ((cab.frame >> 3) + x) % 4, py, 4, 1);
          }
        }
        // oggetti
        for (const it of items) {
          if (it.taken) continue;
          const px = it.x - cx, py = it.y + oy;
          if (px < -20 || px > w + 20) continue;
          if (it.k === 'E') { ctx.fillStyle = '#5a3a1a'; ctx.fillRect(px, py, 12, 17); ctx.fillStyle = '#c08040'; ctx.fillRect(px + 1, py + 1, 10, 16); ctx.fillStyle = '#ffd23f'; ctx.fillRect(px + 8, py + 8, 2, 2); txt(ctx, 'ESCI', px + 6, py - 8, { size: 5, a: 'center', c: Math.floor(cab.frame / 20) % 2 ? '#fff' : '#ffd23f' }); }
          else if (it.k === 'F') { const on = spawn.x === it.x; ctx.fillStyle = '#ddd'; ctx.fillRect(px + 1, py, 1, 16); ctx.fillStyle = on ? '#4cd964' : '#ff4d6d'; ctx.fillRect(px + 2, py + (cab.frame >> 4) % 2, 6, 4); }
          else draw(ctx, ITEM[it.k].s, px, py + Math.round(Math.sin(cab.frame / 12 + it.x) * 1.5));
        }
        for (const e of ents) {
          const px = e.x - cx, py = e.y + oy; if (px < -20 || px > w + 20 || py > h + 10) continue;
          const s = EN[e.k][Math.floor(e.t / (e.k === 'b' ? 10 : 15)) % 2];
          if (!e.alive) { ctx.save(); ctx.translate(Math.round(px) + s.width / 2, Math.round(py) + s.height / 2); ctx.scale(1, -1); ctx.drawImage(s, -s.width / 2, -s.height / 2); ctx.restore(); }
          else draw(ctx, s, px, py + (e.k === 'b' ? 0 : 0), e.vx > 0);
        }
        for (const s of shots) { ctx.fillStyle = '#ffd23f'; ctx.fillRect(s.x - cx - 2, s.y + oy - 1, 5, 2); ctx.fillStyle = '#fff'; ctx.fillRect(s.x - cx, s.y + oy - 1, 2, 2); }
        // eroe
        if (state !== 'over' && !(hero.inv && Math.floor(hero.inv / 3) % 2)) {
          const fr = !hero.on || state === 'dead' ? HS.jump : Math.abs(hero.vx) > 0.2 ? (Math.floor(hero.anim) % 2 ? HS.run1 : HS.run2) : HS.stand;
          draw(ctx, fr, hero.x - cx - 1, hero.y + oy, hero.face < 0);
        }
        for (const p of parts) { if (p.txt) txt(ctx, p.txt, p.x - cx, p.y + oy, { size: 5, c: p.c }); else { ctx.fillStyle = p.c; ctx.fillRect(p.x - cx, p.y + oy, 1, 1); } }
        // foglie al vento
        if (lv.wind) { ctx.fillStyle = '#9ac05a'; for (let i = 0; i < 10; i++) { const x = ((i * 53 - cab.frame * (2 + (i % 3))) % w + w) % w, y = (i * 29 + Math.sin(cab.frame / 10 + i) * 6) % h; ctx.fillRect(x, y, 2, 1); } }
        // barra in alto
        ctx.fillStyle = 'rgba(0,0,20,.55)'; ctx.fillRect(0, 0, w, 11);
        txt(ctx, String(score).padStart(6, '0'), 3, 2, { size: 6, c: '#ffd23f' });
        draw(ctx, ITEM[1].s, 58, 2); txt(ctx, `${Math.max(0, lives)}`, 67, 2, { size: 6, c: '#ff6b8a' });
        txt(ctx, `RAG ${ammo}`, 92, 2, { size: 6, c: '#3fd0ff' });
        txt(ctx, `T${String(Math.max(0, time)).padStart(3, '0')}`, w - 3, 2, { size: 6, a: 'right', c: time < 30 ? '#ff4d6d' : '#fff' });
        if (msgT && Math.floor(msgT / 12) % 2 === 0) txt(ctx, msg, w / 2, 40, { a: 'center', size: 8, c: '#fff' });
        if (state === 'clear') txt(ctx, `BONUS TEMPO`, w / 2, 56, { a: 'center', size: 6, c: '#ffd23f' });
      },
    };
  },
};

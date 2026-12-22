// 🔫 Grotta dei Proiettili: roguelike sparatutto dall'alto in pixel art.
// Piani generati a caso (stanze di combattimento, tesoro, negozio, boss), schivata con capriola,
// 3 personaggi con abilità diverse, tante armi e oggetti. Si scende finché si sopravvive.
import { txt, spr, beep, noise, audio, loadFont } from './retro/core.js?v=242';

const T = 16, RW = 15, RH = 11, TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a), ri = (a, b) => Math.floor(rnd(a, b + 1)), pick = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* ======================= SPRITE ======================= */
const K = '#1a1220';
const CHARS = {
  marinaio: { name: 'Il Marinaio', hp: 6, armor: 0, speed: 1.15, ability: 'Ancora', abDesc: 'Un colpo d\'onda: cancella i proiettili vicini e respinge i nemici', passive: 'Ricarica più veloce', cd: 540,
    pal: { k: K, w: '#f4f4f4', b: '#2f5fd8', s: '#f2c49a', p: '#24304a', r: '#e83a4a', o: '#3a2418' },
    f: [['...wwwww....', '..wbbbbbw...', '..wwwwwww...', '...ssssk....', '...sskks....', '...sssss....', '..wbwbwbw...', '.swbwbwbws..', '.swbwbwbws..', '..wbwbwbw...', '...ppppp....', '...pp.pp....', '...pp.pp....', '..oo...oo...'],
      ['...wwwww....', '..wbbbbbw...', '..wwwwwww...', '...ssssk....', '...sskks....', '...sssss....', '..wbwbwbw...', '.swbwbwbws..', '.swbwbwbws..', '..wbwbwbw...', '...ppppp....', '..pp...pp...', '..pp....p...', '.oo.....oo..']] },
  pilota: { name: 'La Pilota', hp: 6, armor: 0, speed: 1.35, ability: 'Turbo', abDesc: 'Rallenta il tempo per 4 secondi: tutto va piano, tranne te', passive: 'Capriola più lunga', cd: 660,
    pal: { k: K, h: '#7a4a24', g: '#7ff0ff', s: '#f6d1b1', r: '#d8343a', y: '#ffd23f', p: '#3a2a20', o: '#2a1a10' },
    f: [['...hhhhh....', '..hhhhhhh...', '..hggkggh...', '...sssss....', '...sskss....', 'h..sssss....', '..rrrrrrr...', '.srrryrrrs..', '.srrrrrrrs..', '..rrrrrrr...', '...ppppp....', '...pp.pp....', '...pp.pp....', '..oo...oo...'],
      ['...hhhhh....', '..hhhhhhh...', '..hggkggh...', '...sssss....', '...sskss....', '.h.sssss....', '..rrrrrrr...', '.srrryrrrs..', '.srrrrrrrs..', '..rrrrrrr...', '...ppppp....', '..pp...pp...', '..pp....p...', '.oo.....oo..']] },
  fabbro: { name: 'Il Fabbro', hp: 8, armor: 1, speed: 1.0, ability: 'Torretta', abDesc: 'Piazza una torretta che spara da sola ai nemici per 8 secondi', passive: 'Un cuore e un\'armatura in più', cd: 720,
    pal: { k: K, s: '#c98d5f', b: '#4a2a18', a: '#8a5a3a', g: '#6a6a7a', p: '#2a2a3a', o: '#1a1010' },
    f: [['...........', '...sssss...', '..sssssss..', '..ssksskss.', '..sssssss..', '...bbbbb...', '..sbbbbbs..', 'sssaaaaasss', 'ss.aagaa.ss', 's..aaaaa..s', '...ppppp...', '...pp.pp...', '...pp.pp...', '..oo...oo..'],
      ['...........', '...sssss...', '..sssssss..', '..ssksskss.', '..sssssss..', '...bbbbb...', '..sbbbbbs..', 'sssaaaaasss', 'ss.aagaa.ss', 's..aaaaa..s', '...ppppp...', '..pp...pp..', '..pp....p..', '.oo.....oo.']] },
};
// 🌊 pacchetto «Il Timavo» (Kamy, 17 dic 2026): due personaggi, tre armi, il piano del fiume sotterraneo, il gambero cieco e il Proteo gigante
Object.assign(CHARS, {
  speleologa: { pack: true, name: 'La Speleologa', hp: 6, armor: 0, speed: 1.2, ability: 'Lanterna', abDesc: 'Un lampo di luce che stordisce i nemici vicini per 3 secondi', passive: 'Vede i tesori sulla mappa e porta più luce', cd: 600, ico: '🔦',
    pal: { k: K, y: '#ffd23f', l: '#fff6a0', s: '#f2c49a', o: '#e8742a', d: '#8a3a10', p: '#5a3a28', b: '#2a1a10', h: '#6a3a1a' },
    f: [['....yyyy....', '...yyyyly...', '..yyyyyyyy..', '...hsskss...', '...hsssss...', '....ssss....', '..ooooooo...', '.sodooodos..', '.sooooooos..', '..ooddooo...', '...ppppp....', '...pp.pp....', '...pp.pp....', '..bb...bb...'],
      ['....yyyy....', '...yyyyly...', '..yyyyyyyy..', '...hsskss...', '...hsssss...', '....ssss....', '..ooooooo...', '.sodooodos..', '.sooooooos..', '..ooddooo...', '...ppppp....', '..pp...pp...', '..pp....p...', '.bb.....bb..']] },
  palombaro: { pack: true, name: 'Il Palombaro', hp: 8, armor: 0, speed: 0.95, ability: 'Bolla', abDesc: 'Si chiude in una bolla che assorbe tutti i colpi per 5 secondi', passive: 'Un cuore in più, ma più lento', cd: 780, ico: '🫧',
    pal: { k: K, c: '#c87a3a', C: '#8a4a1a', g: '#7ff0ff', w: '#e8f4ff', u: '#4a5a6a', U: '#33404c', y: '#ffd23f', b: '#2a2a2a' },
    f: [['...cccccc...', '..cCggggCc..', '..cgwggggc..', '..cggkgkgc..', '..cCggggCc..', '...cccccc...', '..uuyuuyuu..', '.uuuuuuuuuu.', '.uUuuuuuuUu.', '..uuuuuuuu..', '...uuuuuu...', '...uu..uu...', '...uu..uu...', '..bbb..bbb..'],
      ['...cccccc...', '..cCggggCc..', '..cgwggggc..', '..cggkgkgc..', '..cCggggCc..', '...cccccc...', '..uuyuuyuu..', '.uuuuuuuuuu.', '.uUuuuuuuUu.', '..uuuuuuuu..', '...uuuuuu...', '..uu....uu..', '..uu.....u..', '.bbb....bbb.']] },
});
const E = {
  gambero: { hp: 10, sp: 0.5, r: 5, shoot: 0, pat: 'cieco', coin: 0.45, pack: true, pal: { w: '#f2e8e8', p: '#e8a8b4', k: K },
    f: [['k.........k.', '.w.......w..', '..wwwppwwwp.', '.wpwwwwwwwpp', '..wwwppwwww.', '.w.w.w.w.w..'], ['k.........k.', '.w.......w..', '..wwwppwwwp.', '.wpwwwwwwwpp', '..wwwppwwww.', '..w.w.w.w.w.']] },
  manichino: { hp: 40, sp: 0, r: 6, shoot: 0, pat: 'fermo', coin: 0, pal: { s: '#d8b060', d: '#a07830', k: K, r: '#c0392b' },
    f: [['...ssss...', '..sskkss..', '..ssssss..', '...srrs...', 'dddssssddd', '...ssss...', '...ssss...', '....dd....', '....dd....', '...dddd...']] },
  granchio: { hp: 14, sp: 0.45, r: 6, shoot: 110, pat: 'spread3', coin: 0.5, pal: { r: '#e8503a', d: '#a02a1a', k: K, w: '#fff' },
    f: [['r..........r', 'rr........rr', '.r.w....w.r.', '..rkrrrrkr..', '.rrrrrrrrrr.', 'rrddrrrrddrr', '.r.r....r.r.', 'r..r....r..r'], ['.r........r.', 'rr........rr', 'r..w....w..r', '..rkrrrrkr..', '.rrrrrrrrrr.', 'rrddrrrrddrr', 'r..r....r..r', '..r......r..']] },
  pipistrello: { hp: 8, sp: 1.0, r: 5, shoot: 0, pat: 'dive', coin: 0.3, pal: { p: '#7a4ac0', d: '#4a2a80', r: '#ff5f7a' },
    f: [['p............p', 'pp....pp....pp', 'ppp..pppp..ppp', '.pppprpprpppp.', '..ppppppppp..', '....d..d.....'], ['..............', '.....pppp.....', '..pppprpprppp.', 'pppppppppppppp', 'p..pp....pp..p', '....d..d......']] },
  slime: { hp: 20, sp: 0.35, r: 6, shoot: 150, pat: 'ring6', coin: 0.4, split: true, pal: { g: '#4cd964', d: '#2a9a44', w: '#e0ffe8', k: K },
    f: [['....gggg....', '..gggggggg..', '.gwwgggggggg', 'ggwkggggkggg', 'gggggggggggg', 'dddddddddddd'], ['............', '....gggg....', '.gggggggggg.', 'gwwkggggkggg', 'gggggggggggg', 'dddddddddddd']] },
  bombetta: { hp: 6, sp: 1.15, r: 5, shoot: 0, pat: 'kamikaze', coin: 0.3, pal: { k: '#2a2a35', w: '#fff', y: '#ffd23f', r: '#ff4d3a', o: '#555' },
    f: [['.....y....', '....ry....', '...ookk...', '..kkkkkk..', '.kwkkkkwk.', '.kkkkkkkk.', '..kkkkkk..', '..o....o..'], ['....y.....', '....yr....', '...ookk...', '..kkkkkk..', '.kwkkkkwk.', '.kkkkkkkk.', '..kkkkkk..', '...o..o...']] },
  scheletro: { hp: 16, sp: 0.5, r: 5, shoot: 80, pat: 'aim', coin: 0.5, pal: { w: '#e8e4d8', d: '#a8a498', k: K, b: '#7a4a24' },
    f: [['..wwww....', '.wkwwkw...', '.wwwwww...', '..wkkw....', '...ww..b..', '.wwwwww.b.', 'w.wddw.wb.', '..wwww..b.', '..w..w....', '.ww..ww...'], ['..wwww....', '.wkwwkw...', '.wwwwww...', '..wkkw....', '...ww..b..', '.wwwwww.b.', 'w.wddw.wb.', '..wwww..b.', '..w..w....', '..w..w....']] },
  torretta: { hp: 30, sp: 0, r: 6, shoot: 90, pat: 'cross', coin: 0.6, pal: { g: '#7a7a8a', d: '#4a4a5a', r: '#ff4d6d', k: K },
    f: [['...gggggg...', '..gddddddg..', '.gdgggggggd.', 'gggggrrggggg', 'gdgggrrgggdg', '.gdgggggggd.', '..gddddddg..', '...gggggg...']] },
  fantasma: { hp: 18, sp: 0.6, r: 6, shoot: 120, pat: 'ring10', coin: 0.6, ghost: true, pal: { w: '#e8f0ff', b: '#a8c0ff', k: K },
    f: [['...wwwwww...', '..wwwwwwww..', '.wwkwwwwkww.', '.wwkwwwwkww.', '.wwwwkkwwww.', '.wwwwwwwwww.', '.wwwwwwwwww.', '.bwwbwwbwwb.', '.b..b..b..b.'], ['...wwwwww...', '..wwwwwwww..', '.wwkwwwwkww.', '.wwkwwwwkww.', '.wwwwkkwwww.', '.wwwwwwwwww.', '.wwwwwwwwww.', 'wbwwbwwbwwb.', '..b..b..b...']] },
};
const BOSSES = [
  { id: 'regranchio', name: 'IL RE GRANCHIO', hp: 260, sp: 0.5, scale: 3, enemy: 'granchio', pal: { r: '#ff6040', d: '#b02a1a', k: K, w: '#fff', y: '#ffd23f' },
    f: [['....y.y.y...', '....yyyyy...', 'r...........r', 'rr.........rr', '.r.w.....w.r.', '..rkrrrrrkr..', '.rrrrrrrrrrr.', 'rrddrrrrrddrr', '.r.r.....r.r.', 'r..r.....r..r']] },
  { id: 'medusa', name: 'LA MEDUSA', hp: 320, sp: 0.6, scale: 3, enemy: 'pipistrello', pal: { p: '#ff7ad0', l: '#ffc0ea', k: K, d: '#c040a0' },
    f: [['...pppppp...', '.pppllpppppp', 'ppllpppppppp', 'ppkppppppkpp', 'pppppppppppp', '.pppppppppp.', '.d.d.d.d.d..', 'd..d..d..d..', '.d..d.d..d..', 'd...d...d...']] },
  { id: 'guardiano', name: 'IL GUARDIANO', hp: 400, sp: 0.35, scale: 3, enemy: 'torretta', pal: { g: '#8a8a9a', d: '#5a5a6a', r: '#3fd0ff', k: K },
    f: [['...gggggg...', '..gggggggg..', '..grrggrrg..', '..gggggggg..', 'dgggggggggd.', 'gggddddddggg', 'gg.gggggg.gg', 'gg.gggggg.gg', '...gg..gg...', '..ddd..ddd..']] },
];
const PROTEO = { id: 'proteo', name: 'IL PROTEO GIGANTE', hp: 380, sp: 0.4, scale: 3, enemy: 'gambero', pack: true, pal: { p: '#f6c8c0', d: '#d89088', r: '#ff4d6d', k: K },
  f: [['r.r...............', '.rrppppppp........', 'rrpppppppppppp....', '.rppkpppppppppppp.', 'rrpppppppppppppppp', '.rrpppppppppppddd.', 'r.r.dd..dd..dd....', '....d...d...d.....']] };
const FIUME = { name: 'IL FIUME SOTTERRANEO', floor: ['#1a2c3a', '#16263a'], wall: ['#2f5a6a', '#10202a'], pool: ['gambero', 'gambero', 'pipistrello', 'slime', 'fantasma'], acqua: true };
const FLOORS = [
  { name: 'LA GROTTA', floor: ['#3a3048', '#342a40'], wall: ['#5a4a6a', '#2a2036'], pool: ['granchio', 'pipistrello', 'slime', 'bombetta'] },
  { name: 'LA MINIERA', floor: ['#4a3a2a', '#3e3022'], wall: ['#7a5a3a', '#3a2818'], pool: ['granchio', 'scheletro', 'torretta', 'bombetta', 'pipistrello'] },
  { name: 'L\'ABISSO', floor: ['#1e2a3a', '#1a2432'], wall: ['#3a5a7a', '#14202e'], pool: ['fantasma', 'scheletro', 'slime', 'torretta', 'pipistrello'] },
];
const W8 = {
  pistola: { name: 'Pistola', clip: 8, max: Infinity, rate: 15, reload: 50, sp: 3.6, dmg: 5, spread: 0.04, col: '#ffd23f', len: 7 },
  mitra: { name: 'Mitraglietta', clip: 30, max: 300, rate: 5, reload: 70, sp: 4, dmg: 3, spread: 0.14, col: '#ffb13f', len: 9 },
  pompa: { name: 'Fucile a pompa', clip: 6, max: 60, rate: 42, reload: 80, sp: 3.4, dmg: 4, n: 6, spread: 0.32, life: 26, col: '#ff9f3f', len: 10 },
  laser: { name: 'Fucile laser', clip: 12, max: 120, rate: 16, reload: 60, sp: 6.5, dmg: 7, pierce: true, col: '#ff3d7a', len: 10, beam: true },
  razzi: { name: 'Lanciarazzi', clip: 3, max: 24, rate: 45, reload: 90, sp: 2.4, dmg: 20, explode: 26, col: '#ff6b4a', len: 11, rocket: true },
  bolle: { name: 'Sparabolle', clip: 20, max: 200, rate: 9, reload: 60, sp: 1.9, dmg: 4, bounce: 3, col: '#7ff0ff', len: 8, bubble: true },
  balestra: { name: 'Balestra', clip: 1, max: 40, rate: 20, reload: 34, sp: 5.5, dmg: 24, pierce: true, col: '#e8d8b0', len: 9, bolt: true },
  stelle: { name: 'Cannone a stelle', clip: 16, max: 160, rate: 11, reload: 55, sp: 3, dmg: 5, homing: 0.12, col: '#ffe05a', len: 9, star: true },
  ventaglio: { name: 'Ventaglio', clip: 10, max: 100, rate: 22, reload: 60, sp: 3.5, dmg: 5, n: 3, spread: 0.26, col: '#6dff9a', len: 8 },
  fiocina: { pack: true, name: 'Fiocina', clip: 3, max: 45, rate: 26, reload: 55, sp: 5.2, dmg: 16, pierce: true, harpoon: true, col: '#c8d8e8', len: 11 },
  bora: { pack: true, name: 'Bora in bottiglia', clip: 14, max: 140, rate: 16, reload: 55, sp: 3.2, dmg: 2, n: 5, spread: 0.35, life: 24, wind: true, col: '#e8f8ff', len: 8 },
  fionda: { pack: true, name: 'Fionda del Carso', clip: 6, max: 90, rate: 17, reload: 45, sp: 3.6, dmg: 8, bounce: 2, stone: true, col: '#b8b0a0', len: 7 },
};
const ITEMS = {
  polvere: { name: 'Polvere da sparo', desc: '+25% danni', ico: '💥' },
  grilletto: { name: 'Grilletto leggero', desc: 'Spari più veloce', ico: '⚡' },
  scarpe: { name: 'Scarpe di Bora', desc: 'Corri più veloce', ico: '👟' },
  cuore: { name: 'Cuore di pietra', desc: '+1 cuore', ico: '❤️' },
  gomma: { name: 'Colpi gommosi', desc: 'I proiettili rimbalzano', ico: '🟣' },
  calamita: { name: 'Calamita', desc: 'Attira le conchiglie', ico: '🧲' },
  caricatore: { name: 'Caricatore grande', desc: '+50% colpi per caricatore', ico: '📦' },
  armatura: { name: 'Corazza', desc: '+1 armatura', ico: '🛡️' },
  fortuna: { name: 'Quadrifoglio', desc: 'Più conchiglie dai nemici', ico: '🍀' },
};
const SPRC = {};
const S = (key, rows, pal) => SPRC[key] || (SPRC[key] = spr(rows, pal));
const GUN_PACK = { fiocina: ['c.........', 'cdddddddcc', 'dkd.....c.', '.k........'], bora: ['..ccc...', '.cwwwc..', 'dcwwwcdd', 'dkdcccc.', '.k......'], fionda: ['d...d', '.d.d.', '..d..', '..k..', '..k..'] };
function gunSprite(id) {
  const w = W8[id], c = w.col;
  if (GUN_PACK[id]) return S('gun-' + id, GUN_PACK[id], { d: '#6a4a2a', c, k: '#2a2a35', w: '#ffffff' });
  return S('gun-' + id, w.rocket ? ['.dddddddddd.', 'dccccccccccd', 'dkk.ddddd...', '.k.........'] : w.beam ? ['.dddddddd..', 'dddcccccccc', 'dkd.dddd...', '.k.........'] : w.n ? ['.dddddddd', 'dddddcccc', 'dkd......', '.k.......'] : w.bolt ? ['c.......c', '.ccccccc.', 'dddddddkk', 'c.......c'] : ['.ddddd.', 'dddddcc', 'dkd....', '.k.....'], { d: '#4a4a5a', c, k: '#2a2a35' });
}

/* ======================= SUONI ======================= */
const sfx = {
  shot: (id) => { const f = { pistola: 900, mitra: 1200, pompa: 300, laser: 1800, razzi: 200, bolle: 700, balestra: 500, stelle: 1400, ventaglio: 1000, fiocina: 380, bora: 160, fionda: 620 }[id] || 900; if (id === 'bora') noise(0.18, 0.04); if (id === 'pompa') noise(0.12, 0.05); beep(f, 0.05, id === 'laser' ? 'sawtooth' : 'square', 0.02, -f * 0.5); },
  hit: () => beep(220, 0.04, 'square', 0.02, -80),
  kill: () => { noise(0.12, 0.05); beep(330, 0.08, 'square', 0.025, -200); },
  hurt: () => { noise(0.25, 0.1); beep(160, 0.3, 'sawtooth', 0.05, -100); },
  roll: () => beep(260, 0.12, 'triangle', 0.03, 180),
  coin: () => { beep(1318, 0.05, 'square', 0.02); beep(1760, 0.08, 'square', 0.02, 0, 0.05); },
  door: () => { noise(0.2, 0.05); beep(90, 0.2, 'square', 0.04); },
  power: () => [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.08, 'square', 0.03, 0, i * 0.06)),
  boom: () => { noise(0.45, 0.12); beep(70, 0.4, 'sawtooth', 0.05, -30); },
  reload: () => { beep(500, 0.03, 'square', 0.02); beep(700, 0.03, 'square', 0.02, 0, 0.12); },
  empty: () => beep(120, 0.05, 'square', 0.02),
  boss: () => [196, 185, 175, 165].forEach((f, i) => beep(f, 0.3, 'sawtooth', 0.04, 0, i * 0.25)),
  ability: () => { beep(200, 0.4, 'sine', 0.06, 600); noise(0.3, 0.05); },
};

/* ======================= GENERAZIONE DEL PIANO ======================= */
function genFloor(level) {
  const n = 8 + Math.min(level, 6) * 1;
  const rooms = new Map(), key = (x, y) => `${x},${y}`;
  rooms.set(key(0, 0), { gx: 0, gy: 0 });
  const D4 = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  let guard = 0;
  while (rooms.size < n && guard++ < 2000) {
    const base = pick([...rooms.values()]), [dx, dy] = pick(D4), k = key(base.gx + dx, base.gy + dy);
    if (rooms.has(k)) continue;
    const nb = D4.filter(([a, b]) => rooms.has(key(base.gx + dx + a, base.gy + dy + b))).length;
    if (nb > 1 && Math.random() < 0.7) continue; // niente grovigli: tende a fare corridoi
    rooms.set(k, { gx: base.gx + dx, gy: base.gy + dy });
  }
  // distanze dalla partenza
  const dists = new Map([[key(0, 0), 0]]), q = [[0, 0]];
  while (q.length) { const [x, y] = q.shift(); for (const [a, b] of D4) { const k = key(x + a, y + b); if (rooms.has(k) && !dists.has(k)) { dists.set(k, dists.get(key(x, y)) + 1); q.push([x + a, y + b]); } } }
  const list = [...rooms.values()];
  list.forEach((r) => { r.d = dists.get(key(r.gx, r.gy)); r.type = 'combat'; r.doors = D4.map(([a, b]) => rooms.has(key(r.gx + a, r.gy + b))); });
  list[0].type = 'start';
  const far = list.slice().sort((a, b) => b.d - a.d);
  far[0].type = 'boss';
  const ends = far.filter((r) => r.type === 'combat' && r.doors.filter(Boolean).length === 1);
  const treasure = ends[0] || far.find((r) => r.type === 'combat'); if (treasure) treasure.type = 'treasure';
  const shop = ends[1] || far.filter((r) => r.type === 'combat')[Math.floor(far.length / 2)]; if (shop) shop.type = 'shop';
  list.forEach((r) => { r.tiles = buildRoom(r); r.cleared = r.type !== 'combat' && r.type !== 'boss'; r.visited = false; r.pickups = []; r.waves = r.type === 'combat' ? (Math.random() < 0.35 + level * 0.05 ? 2 : 1) : 0; });
  return { rooms, list, key, level };
}
function buildRoom(r) {
  const t = Array.from({ length: RH }, (_, y) => Array.from({ length: RW }, (_, x) => (x === 0 || y === 0 || x === RW - 1 || y === RH - 1 ? '#' : '.')));
  // porte: su, destra, giù, sinistra
  if (r.doors[0]) t[0][7] = 'd'; if (r.doors[1]) t[5][14] = 'd'; if (r.doors[2]) t[10][7] = 'd'; if (r.doors[3]) t[5][0] = 'd';
  if (r.type === 'combat') {
    const layout = ri(0, 4);
    const sym = (x, y, c) => { for (const [a, b] of [[x, y], [RW - 1 - x, y], [x, RH - 1 - y], [RW - 1 - x, RH - 1 - y]]) t[b][a] = c; };
    if (layout === 1) { sym(4, 3, 'P'); }
    if (layout === 2) { sym(3, 3, 'P'); sym(4, 3, 'P'); sym(3, 4, 'P'); }
    if (layout === 3) { for (let x = 5; x <= 9; x++) if (x !== 7) { t[3][x] = 'C'; t[7][x] = 'C'; } }
    if (layout === 4) { sym(2, 2, 'P'); sym(5, 4, 'C'); }
    if (layout === 0) for (let i = 0; i < 5; i++) { const x = ri(2, 6), y = ri(2, 4); if (x !== 7) sym(x, y, Math.random() < 0.5 ? 'C' : 'P'); }
    // corridoi a croce sempre liberi
    for (let x = 1; x < RW - 1; x++) if (t[5][x] !== '#') t[5][x] = '.';
    for (let y = 1; y < RH - 1; y++) t[y][7] = '.';
  }
  return t;
}

/* ======================= GIOCO ======================= */
export async function startGrotta({ best = 0, onEnd, onClose, pacchetto = false, demo = false, onCompra = null }) {
  const PACK = pacchetto || demo; // 🌊 con il pacchetto (o nella demo del negozio) ci sono i contenuti nuovi
  const FL = PACK ? [...FLOORS, FIUME] : FLOORS, BS = PACK ? [...BOSSES, PROTEO] : BOSSES;
  const armiOk = () => Object.keys(W8).filter((g) => PACK || !W8[g].pack);
  await loadFont();
  const root = document.createElement('div');
  root.className = 'gr-root';
  root.innerHTML = `<canvas></canvas>
    <div class="gr-btns"><button class="gr-ab" aria-label="Abilità"><span></span><i></i></button><button class="gr-roll" aria-label="Capriola">🤸</button></div>
    <button class="gr-x" aria-label="Chiudi">✕</button><button class="gr-pause" aria-label="Pausa">⏸</button><button class="gr-swap" aria-label="Cambia arma">🔁</button>
    <div class="gr-ov"></div><div class="gr-paused"><b>PAUSA</b><button class="gr-resume">RIPRENDI</button></div>`;
  document.body.append(root); document.body.style.overflow = 'hidden';
  const cv = root.querySelector('canvas'), ctx = cv.getContext('2d');
  let W = 256, H = 400, ox = 8, oy = 30, portrait = true;
  function resize() {
    const sw = root.clientWidth, sh = root.clientHeight; portrait = sh >= sw;
    if (portrait) { W = 256; H = Math.round((256 * sh) / sw); ox = 8; oy = 34; }
    else { H = 212; W = Math.round((212 * sh ? (212 * sw) / sh : 400)); ox = Math.round((W - RW * T) / 2); oy = 30; }
    cv.width = W; cv.height = H; ctx.imageSmoothingEnabled = false;
  }
  resize(); addEventListener('resize', resize);

  let G = null, raf = 0, alive = true, last = performance.now(), acc = 0;
  const stick = { L: null, R: null };
  const keys = new Set(); let mouse = null, mouseDown = false;

  /* ---------- partita ---------- */
  function newRun(charId) {
    const C = CHARS[charId];
    G = { char: charId, C, floor: 0, score: 0, kills: 0, coins: 0, bosses: 0, t: 0, slow: 0, shake: 0, fade: 0, msg: null, items: [],
      p: { x: 0, y: 0, vx: 0, vy: 0, face: 1, aim: 0, hp: C.hp, max: C.hp, armor: C.armor, inv: 0, roll: 0, rollCd: 0, rx: 0, ry: 0, anim: 0, cd: 0, cdMax: C.cd,
        guns: [mkGun('pistola')], gi: 0, fireT: 0, dmg: 1, rate: 1, spd: C.speed, clipMul: 1, bounce: 0, magnet: false, luck: 1 },
      bullets: [], ebul: [], foes: [], parts: [], texts: [], turrets: [], over: false };
    if (charId === 'pilota') G.p.guns.push(mkGun('mitra'));
    if (charId === 'fabbro') G.p.guns.push(mkGun('pompa'));
    if (charId === 'marinaio') G.p.guns.push(mkGun('bolle'));
    if (charId === 'speleologa') G.p.guns.push(mkGun('fionda'));
    if (charId === 'palombaro') G.p.guns.push(mkGun('fiocina'));
    if (demo) { G.demo = true; ['fiocina', 'bora', 'fionda'].forEach((g) => { if (!G.p.guns.some((x) => x.id === g)) G.p.guns.push(mkGun(g)); }); G.p.gi = G.p.guns.findIndex((x) => x.id === (charId === 'speleologa' ? 'fionda' : 'fiocina')); return demoRoom(); }
    newFloor();
    hud();
  }
  function mkGun(id) { const w = W8[id]; return { id, clip: w.clip, ammo: w.max === Infinity ? Infinity : w.max, reload: 0 }; }
  // 🎪 demo del negozio: una stanza sola, senza porte, con tre manichini da prendere a colpi; non si muore e non si fanno punti
  function demoRoom() {
    const r = { gx: 0, gy: 0, d: 0, type: 'start', doors: [false, false, false, false] };
    r.tiles = buildRoom(r); r.cleared = true; r.visited = true; r.pickups = []; r.waves = 0;
    G.floor = 1; G.theme = FIUME; G.map = { rooms: new Map([['0,0', r]]), list: [r], key: (x, y) => `${x},${y}`, level: 1 }; G.room = r; G.foes = [];
    const p = G.p; p.x = ox + 7 * T + 8; p.y = oy + 7 * T + 8; G.demoT = 0;
    G.msg = { t: 'DEMO', sub: 'prova le abilità e le armi nuove', life: 200 }; hud();
  }
  function bossDelPiano() { return BS[(G.floor - 1) % BS.length]; }
  function newFloor() {
    G.floor++;
    G.map = genFloor(G.floor);
    G.theme = FL[(G.floor - 1) % FL.length];
    enterRoom(G.map.list[0], null);
    G.msg = { t: `PIANO ${G.floor}`, sub: G.theme.name, life: 150 };
  }
  const roomAt = (gx, gy) => G.map.rooms.get(G.map.key(gx, gy));
  function enterRoom(r, fromDir) {
    G.room = r; G.bullets = []; G.ebul = []; G.foes = []; G.turrets = G.turrets.filter(() => false); G.fade = 14;
    const p = G.p, cx = ox + 7 * T + 8, cy = oy + 5 * T + 8;
    // entra dalla porta opposta
    if (fromDir === 0) { p.x = cx; p.y = oy + (RH - 2) * T + 4; }
    else if (fromDir === 1) { p.x = ox + T + 10; p.y = cy; }
    else if (fromDir === 2) { p.x = cx; p.y = oy + T + 12; }
    else if (fromDir === 3) { p.x = ox + (RW - 2) * T + 6; p.y = cy; }
    else { p.x = cx; p.y = cy + 20; }
    p.roll = 0;
    if (!r.visited) {
      r.visited = true;
      if (r.type === 'treasure') r.pickups.push({ k: 'chest', x: cx, y: cy, w: 'random' });
      if (r.type === 'shop') shopStock(r);
    }
    if (!r.cleared) { r.wave = 0; r.spawnT = 40; if (r.type === 'boss') { r.spawnT = 90; G.msg = { t: bossDelPiano().name, sub: 'il boss del piano', life: 120 }; sfx.boss(); } else sfx.door(); }
  }
  function shopStock(r) {
    const cx = ox + 7 * T + 8, y = oy + 4 * T + 8;
    const goods = [{ k: 'heart', price: 12 }, { k: 'ammo', price: 15 }, { k: 'armor', price: 20 }, { k: 'item', it: pick(Object.keys(ITEMS)), price: 35 }, { k: 'gun', gun: pick(armiOk().filter((g) => g !== 'pistola')), price: 40 }];
    goods.sort(() => Math.random() - 0.5).slice(0, 3).forEach((g, i) => r.pickups.push({ ...g, x: cx + (i - 1) * 40, y, shop: true, hold: 0 }));
  }
  function spawnWave(r) {
    const th = G.theme, n = r.type === 'boss' ? 0 : ri(3, 4 + Math.min(3, G.floor));
    if (r.type === 'boss') { const B = bossDelPiano(), lvl = Math.floor((G.floor - 1) / BS.length); spawnFoe('boss', ox + 7 * T + 8, oy + 3 * T, B, lvl); return; }
    for (let i = 0; i < n; i++) {
      let x, y, tries = 0;
      do { x = ri(2, RW - 3); y = ri(2, RH - 3); tries++; } while ((r.tiles[y][x] !== '.' || Math.hypot(ox + x * T + 8 - G.p.x, oy + y * T + 8 - G.p.y) < 70) && tries < 60);
      spawnFoe(pick(th.pool), ox + x * T + 8, oy + y * T + 8);
    }
  }
  function spawnFoe(type, x, y, B, lvl = 0, small = false) {
    const scale = 1 + (G.floor - 1) * 0.18;
    if (type === 'boss') { G.foes.push({ type: 'boss', B, x, y, hp: B.hp * (1 + lvl * 0.5) * (1 + (G.floor - 1) * 0.1), max: B.hp * (1 + lvl * 0.5) * (1 + (G.floor - 1) * 0.1), r: 18, t: 0, sp: B.sp, spawn: 50, phase: 0, flash: 0, boss: true, vx: 0, vy: 0 }); return; }
    const d = E[type];
    G.foes.push({ type, d, x, y, hp: d.hp * scale * (small ? 0.4 : 1), max: d.hp * scale, r: d.r * (small ? 0.7 : 1), t: ri(0, 60), sp: d.sp, spawn: 40, flash: 0, small, vx: 0, vy: 0 });
  }

  /* ---------- tessere e collisioni ---------- */
  const tileAt = (px, py) => { const tx = Math.floor((px - ox) / T), ty = Math.floor((py - oy) / T); if (!(tx >= 0 && ty >= 0 && tx < RW && ty < RH)) return '#'; return G.room.tiles[ty][tx]; };
  const solid = (c, isPlayer) => c === '#' || c === 'P' || c === 'C' || (c === 'd' && !G.room.cleared) || (c === 'd' && !isPlayer);
  function moveBody(o, dx, dy, r, isPlayer = false, ghost = false) {
    if (ghost) { o.x = clamp(o.x + dx, ox + T + r, ox + (RW - 1) * T - r); o.y = clamp(o.y + dy, oy + T + r, oy + (RH - 1) * T - r); return; }
    const free = (x, y) => !solid(tileAt(x - r, y - r), isPlayer) && !solid(tileAt(x + r, y - r), isPlayer) && !solid(tileAt(x - r, y + r), isPlayer) && !solid(tileAt(x + r, y + r), isPlayer);
    if (free(o.x + dx, o.y)) o.x += dx; else o.hitX = true;
    if (free(o.x, o.y + dy)) o.y += dy; else o.hitY = true;
  }
  function damageTile(px, py) {
    const tx = Math.floor((px - ox) / T), ty = Math.floor((py - oy) / T);
    if (G.room.tiles[ty]?.[tx] === 'C') { G.room.tiles[ty][tx] = '.'; burst(ox + tx * T + 8, oy + ty * T + 8, 10, '#a8743f'); sfx.hit(); if (Math.random() < 0.3) drop(ox + tx * T + 8, oy + ty * T + 8, 'coin'); }
  }

  /* ---------- effetti ---------- */
  function burst(x, y, n, c, sp = 1.6) { for (let i = 0; i < n && G.parts.length < 400; i++) { const a = rnd(0, TAU), v = rnd(0.3, sp); G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: ri(12, 26), c }); } }
  const pop = (x, y, t, c = '#ffd23f') => G.texts.push({ x, y, t, c, l: 50 });
  function drop(x, y, k) { G.room.pickups.push({ k, x: x + rnd(-4, 4), y: y + rnd(-4, 4), vy: -1.5, t: 0 }); }

  /* ---------- sparo ---------- */
  const gun = () => G.p.guns[G.p.gi];
  function shoot() {
    const p = G.p, g = gun(), w = W8[g.id];
    if (g.reload > 0 || p.roll) return;
    if (p.fireT > 0) return;
    if (g.clip <= 0) { startReload(); return; }
    p.fireT = Math.max(3, Math.round(w.rate / p.rate));
    g.clip--;
    const n = w.n || 1;
    for (let i = 0; i < n; i++) {
      const sd = w.spread || 0, a = p.aim + (n > 1 ? (i / (n - 1) - 0.5) * sd * 2 : 0) + rnd(-sd, sd) * (n > 1 ? 0.3 : 1);
      const sp = w.sp * (n > 1 ? rnd(0.85, 1.1) : 1);
      G.bullets.push({ x: p.x + Math.cos(p.aim) * 10, y: p.y - 2 + Math.sin(p.aim) * 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, dmg: w.dmg * p.dmg, w, life: w.life || 120, bounce: (w.bounce || 0) + p.bounce, hits: new Set() });
    }
    sfx.shot(g.id); G.shake = Math.max(G.shake, w.rocket || n > 1 ? 2 : 0.6);
    G.rumore = 50; G.rumoreX = p.x; G.rumoreY = p.y; // i ciechi del fiume sentono gli spari
    if (g.clip <= 0 && g.ammo !== 0) startReload();
  }
  function startReload() {
    const p = G.p, g = gun(), w = W8[g.id];
    if (g.reload > 0) return;
    const full = Math.round(w.clip * p.clipMul);
    if (g.clip >= full) return;
    if (g.ammo !== Infinity && g.ammo <= 0) { if (G.t % 20 === 0) { sfx.empty(); pop(p.x, p.y - 16, 'VUOTO!', '#ff4d6d'); } return; }
    g.reload = Math.round(w.reload * (G.char === 'marinaio' ? 0.65 : 1));
    sfx.reload();
  }
  function finishReload(g) {
    const w = W8[g.id], full = Math.round(w.clip * G.p.clipMul), need = full - g.clip;
    if (g.ammo === Infinity) g.clip = full; else { const take = Math.min(need, g.ammo); g.clip += take; g.ammo -= take; }
  }
  function swapGun() { if (!G || G.over || G.p.guns.length < 2) return; G.p.gi = (G.p.gi + 1) % G.p.guns.length; G.p.fireT = 10; sfx.reload(); pop(G.p.x, G.p.y - 18, W8[gun().id].name.toUpperCase(), '#fff'); hud(); }
  function doRoll() {
    const p = G.p;
    if (!G || G.over || p.roll || p.rollCd > 0) return;
    let dx = p.vx, dy = p.vy; if (Math.hypot(dx, dy) < 0.1) { dx = Math.cos(p.aim); dy = Math.sin(p.aim); }
    const m = Math.hypot(dx, dy) || 1; p.rx = dx / m; p.ry = dy / m;
    p.roll = G.char === 'pilota' ? 26 : 20; sfx.roll();
  }
  function useAbility() {
    const p = G.p;
    if (!G || G.over || p.cd > 0) return;
    p.cd = p.cdMax; sfx.ability();
    if (G.char === 'marinaio') {
      G.ebul = G.ebul.filter((b) => { if (Math.hypot(b.x - p.x, b.y - p.y) < 80) { burst(b.x, b.y, 3, '#7ff0ff', 1); return false; } return true; });
      for (const f of G.foes) { const d = Math.hypot(f.x - p.x, f.y - p.y); if (d < 70) { const a = Math.atan2(f.y - p.y, f.x - p.x); if (!f.boss) f.vx += Math.cos(a) * 4; if (!f.boss) f.vy += Math.sin(a) * 4; hurtFoe(f, 12, true); } }
      G.rings = [{ x: p.x, y: p.y, r: 4, l: 1 }]; G.shake = 6;
    }
    if (G.char === 'pilota') { G.slow = 240; }
    if (G.char === 'fabbro') { G.turrets.push({ x: p.x, y: p.y + 6, t: 480, fire: 0, aim: 0 }); }
    if (G.char === 'speleologa') { // 🔦 lampo di luce: stordisce chi è vicino
      G.lampo = 18; G.rings = [{ x: p.x, y: p.y, r: 4, l: 1, max: 100, luce: true }];
      for (const f of G.foes) if (Math.hypot(f.x - p.x, f.y - p.y) < 100 + f.r) { f.stun = f.boss ? 70 : 180; burst(f.x, f.y - 8, 6, '#fff6a0', 1); }
    }
    if (G.char === 'palombaro') { p.bolla = 300; burst(p.x, p.y - 6, 18, '#7ff0ff', 1.6); } // 🫧 bolla che assorbe i colpi
  }

  /* ---------- nemici ---------- */
  function hurtFoe(f, dmg, silent) {
    if (f.dead || f.spawn > 0) return;
    f.hp -= dmg * (f.confuso > 0 ? 2 : 1); f.flash = 4;
    if (!silent) sfx.hit();
    if (f.hp > 0) return;
    f.dead = true; G.kills++; sfx.kill();
    if (G.demo) { burst(f.x, f.y, 14, '#d8b060', 1.6); return; }
    burst(f.x, f.y, f.boss ? 60 : 14, f.boss ? '#ff6b8a' : '#ffffff', f.boss ? 3 : 1.6);
    const pts = f.boss ? 2000 : 10; G.score += pts;
    if (f.boss) {
      G.bosses++; G.shake = 12; sfx.boom(); G.ebul = [];
      const cx = ox + 7 * T + 8, cy = oy + 5 * T + 8;
      G.room.pickups.push({ k: 'chest', x: cx - 24, y: cy, w: 'random' }, { k: 'hatch', x: cx + 24, y: cy }, { k: 'heart', x: cx, y: cy + 20, free: true });
      G.msg = { t: 'BOSS SCONFITTO!', sub: 'scendi dalla botola', life: 160 };
      return;
    }
    if (f.d.split && !f.small) for (let i = 0; i < 2; i++) spawnFoe(f.type, f.x + (i ? 6 : -6), f.y, null, 0, true), (G.foes[G.foes.length - 1].spawn = 0);
    if (f.type === 'bombetta') explodeAt(f.x, f.y, 26, true);
    if (Math.random() < f.d.coin * G.p.luck) drop(f.x, f.y, 'coin');
    if (Math.random() < 0.04) drop(f.x, f.y, 'heart');
    if (Math.random() < 0.05) drop(f.x, f.y, 'ammo');
  }
  function explodeAt(x, y, r, hostile) {
    burst(x, y, 30, '#ffb13f', 2.6); burst(x, y, 12, '#ff4d3a', 1.8); G.shake = Math.max(G.shake, 6); sfx.boom();
    G.rings = [...(G.rings || []), { x, y, r: 4, l: 1, max: r, boom: true }];
    for (const f of G.foes) if (!hostile && Math.hypot(f.x - x, f.y - y) < r + f.r) hurtFoe(f, 20, true);
    if (hostile && Math.hypot(G.p.x - x, G.p.y - y) < r) hurtPlayer();
    for (let a = 0; a < TAU; a += 0.6) damageTile(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6);
  }
  function eShot(x, y, a, sp = 1.4, big = false, col = 0) { G.ebul.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, big, col }); }
  const aimP = (f) => Math.atan2(G.p.y - f.y, G.p.x - f.x);
  function foeAI(f, k) {
    if (f.spawn > 0) { f.spawn -= k; return; }
    f.t += k;
    if (f.flash) f.flash--;
    const p = G.p, d = Math.hypot(p.x - f.x, p.y - f.y), a = aimP(f);
    // spinte (onda d'urto)
    if (Math.abs(f.vx) + Math.abs(f.vy) > 0.05) { moveBody(f, f.vx * k, f.vy * k, f.r * 0.7, false, f.d?.ghost); f.vx *= 0.85; f.vy *= 0.85; }
    if (f.stun > 0) { f.stun -= k; return; } // stordito dalla Lanterna
    if (f.boss) return bossAI(f, k, d, a);
    const D = f.d;
    if (D.pat === 'fermo') return;
    if (D.pat === 'cieco') { // 🦐 il gambero cieco non vede: corre verso dove ha sentito sparare, se no gira a caso
      const ud = G.rumore > 0, ta = ud ? Math.atan2(G.rumoreY - f.y, G.rumoreX - f.x) : f.t * 0.02 + f.x;
      const sp = ud ? D.sp * 2.4 : D.sp * 0.6; f.hitX = f.hitY = false; moveBody(f, Math.cos(ta) * sp * k, Math.sin(ta) * sp * k, f.r * 0.8); f.face = Math.cos(ta) < 0 ? -1 : 1; return;
    }
    let mx = 0, my = 0;
    if (D.pat === 'dive') { // pipistrello: svolazza e si tuffa; dopo mezzo secondo addosso si ferma mezzo secondo
      if (f.rest > 0) { f.rest -= k; }
      else {
        const w = Math.sin(f.t * 0.08) * 1.2; mx = Math.cos(a) * D.sp + Math.cos(a + Math.PI / 2) * w; my = Math.sin(a) * D.sp + Math.sin(a + Math.PI / 2) * w;
        if (f.t % 140 > 120) { mx *= 2.4; my *= 2.4; }
        if (d < f.r + 12) { f.stick = (f.stick || 0) + k; if (f.stick >= 30) { f.stick = 0; f.rest = 30; } } else f.stick = 0;
      }
    } else if (D.pat === 'kamikaze') { mx = Math.cos(a) * D.sp; my = Math.sin(a) * D.sp; if (d < 14) { f.hp = 0; hurtFoe(f, 999, true); return; } }
    else {
      const want = D.pat === 'aim' ? 70 : D.pat === 'cross' ? 999 : 40;
      if (D.sp && d > want) { mx = Math.cos(a) * D.sp; my = Math.sin(a) * D.sp; }
      else if (D.sp && d < want - 25) { mx = -Math.cos(a) * D.sp * 0.6; my = -Math.sin(a) * D.sp * 0.6; }
      mx += Math.cos(f.t * 0.03 + f.x) * D.sp * 0.5; my += Math.sin(f.t * 0.027 + f.y) * D.sp * 0.5;
    }
    f.hitX = f.hitY = false;
    moveBody(f, mx * k, my * k, f.r * 0.8, false, D.ghost);
    f.face = p.x < f.x ? -1 : 1;
    if (D.shoot && f.t % D.shoot < k && d < 220) {
      const sp = 1.1 + G.floor * 0.08;
      if (D.pat === 'spread3') for (let i = -1; i <= 1; i++) eShot(f.x, f.y, a + i * 0.3, sp);
      if (D.pat === 'aim') { eShot(f.x, f.y, a, sp * 1.4); if (G.floor > 2) setTimeout(() => G && !f.dead && eShot(f.x, f.y, aimP(f), sp * 1.4), 160); }
      if (D.pat === 'ring6') for (let i = 0; i < (f.small ? 4 : 6); i++) eShot(f.x, f.y, (i / 6) * TAU + f.t * 0.1, sp * 0.8, false, 2);
      if (D.pat === 'ring10') for (let i = 0; i < 10; i++) eShot(f.x, f.y, (i / 10) * TAU + f.t * 0.05, sp * 0.7, false, 3);
      if (D.pat === 'cross') { const off = Math.floor(f.t / D.shoot) % 2 ? Math.PI / 4 : 0; for (let i = 0; i < 4; i++) eShot(f.x, f.y, off + (i * Math.PI) / 2, sp); }
    }
  }
  function bossAI(f, k, d, a) {
    const B = f.B, hp = f.hp / f.max, fast = hp < 0.5 ? 0.7 : 1;
    const cx = ox + 7 * T + 8, cy = oy + 4 * T + 8;
    if (B.id === 'regranchio') {
      const ph = Math.floor(f.t / 200) % 3;
      if (ph === 2 && f.t % 200 < 60) { if (f.t % 200 < k) f.dash = a; moveBody(f, Math.cos(f.dash) * 2.6 * k, Math.sin(f.dash) * 2.6 * k, 12); }
      else moveBody(f, Math.cos(a) * B.sp * k, Math.sin(a) * B.sp * k, 12);
      if (ph === 0 && f.t % Math.round(45 * fast) < k) for (let i = -3; i <= 3; i++) eShot(f.x, f.y, a + i * 0.18, 1.5, true);
      if (ph === 1 && f.t % Math.round(70 * fast) < k) for (let i = 0; i < 16; i++) eShot(f.x, f.y, (i / 16) * TAU, 1.2, true, 1);
      if (hp < 0.5 && f.t % 300 < k) for (let i = 0; i < 2; i++) spawnFoe('granchio', f.x + rnd(-20, 20), f.y + 10);
    }
    if (B.id === 'medusa') {
      f.x += ((cx + Math.sin(f.t * 0.012) * 70) - f.x) * 0.03 * k; f.y += ((cy - 10 + Math.sin(f.t * 0.02) * 20) - f.y) * 0.03 * k;
      if (f.t % 6 < k) eShot(f.x, f.y + 8, f.t * 0.13, 1.05, false, 3);
      if (hp < 0.6 && f.t % 6 < k) eShot(f.x, f.y + 8, -f.t * 0.13 + Math.PI, 1.05, false, 3);
      if (f.t % Math.round(110 * fast) < k) for (let i = -2; i <= 2; i++) eShot(f.x, f.y, a + i * 0.12, 1.8, true);
      if (f.t % 360 < k) for (let i = 0; i < 3; i++) spawnFoe('pipistrello', f.x + (i - 1) * 20, f.y + 10);
    }
    if (B.id === 'guardiano') {
      f.x += ((cx + Math.sin(f.t * 0.008) * 50) - f.x) * 0.02 * k;
      const ph = Math.floor(f.t / 240) % 3;
      if (ph === 0 && f.t % Math.round(60 * fast) < k) { G.shake = 4; for (let i = 0; i < 24; i++) eShot(f.x, f.y + 10, (i / 24) * TAU + f.t, 1.1, true, 2); }
      if (ph === 1 && f.t % 4 < k) { const sweep = Math.PI / 2 + Math.sin(f.t * 0.03) * 1.1; eShot(f.x, f.y + 10, sweep, 2.2, false, 1); }
      if (ph === 2 && f.t % Math.round(14 * fast) < k) eShot(ox + rnd(T * 1.5, (RW - 1.5) * T), oy + T, Math.PI / 2 + rnd(-0.1, 0.1), 1.3, true);
    }
    if (B.id === 'proteo') { // 🦎 il Proteo è cieco: segue il rumore degli spari; se arriva e tu non ci sei, resta confuso e prende il doppio dei danni
      if (f.confuso > 0) { f.confuso -= k; if (f.t % 30 < k) pop(f.x, f.y - 34, '?', '#7ff0ff'); }
      else if (G.rumore > 0 && !f.caccia) { f.caccia = { x: G.rumoreX, y: G.rumoreY }; }
      if (f.caccia && !(f.confuso > 0)) {
        const ca = Math.atan2(f.caccia.y - f.y, f.caccia.x - f.x), cd = Math.hypot(f.caccia.x - f.x, f.caccia.y - f.y);
        moveBody(f, Math.cos(ca) * 1.9 / fast * k, Math.sin(ca) * 1.9 / fast * k, 14);
        if (cd < 10 || f.hitX || f.hitY) { f.caccia = null; for (let i = 0; i < 14; i++) eShot(f.x, f.y, (i / 14) * TAU, 1.1, true, 3); f.hitX = f.hitY = false;
          if (Math.hypot(G.p.x - f.x, G.p.y - f.y) > 40) { f.confuso = 100; G.msg = { t: 'IL PROTEO È CONFUSO', sub: 'colpiscilo adesso!', life: 60 }; } }
      } else if (!(f.confuso > 0)) { f.x += Math.cos(f.t * 0.01) * 0.3 * k; f.y += Math.sin(f.t * 0.013) * 0.2 * k; }
      if (f.t % Math.round(150 * fast) < k) for (let i = -2; i <= 2; i++) eShot(f.x, f.y, a + i * 0.22, 1.3, false, 3);
      if (hp < 0.5 && f.t % 320 < k) for (let i = 0; i < 2; i++) spawnFoe('gambero', f.x + rnd(-24, 24), f.y + 10);
    }
    if (f.flash) f.flash--;
  }

  /* ---------- giocatore ---------- */
  function hurtPlayer() {
    const p = G.p;
    if (G.demo) return;
    if (p.bolla > 0) { if (G.t % 10 === 0) pop(p.x, p.y - 18, 'BOLLA!', '#7ff0ff'); return; }
    if (p.inv > 0 || (p.roll && p.roll > 4) || G.over) return;
    if (p.armor > 0) { p.armor--; pop(p.x, p.y - 16, 'CORAZZA!', '#7ff0ff'); }
    else p.hp--;
    p.inv = 75; G.shake = 7; sfx.hurt(); burst(p.x, p.y, 14, '#ff4d6d', 2);
    G.ebul = G.ebul.filter((b) => Math.hypot(b.x - p.x, b.y - p.y) > 40);
    if (p.hp <= 0) { G.over = true; G.overT = 0; burst(p.x, p.y, 40, '#ff4d6d', 3); }
    hud();
  }
  function pickup(it) {
    const p = G.p;
    if (it.k === 'coin') { G.coins++; G.score += 5; sfx.coin(); return true; }
    if (it.k === 'heart') { if (p.hp >= p.max && !it.free) return false; p.hp = Math.min(p.max, p.hp + 2); sfx.power(); pop(it.x, it.y - 8, '+1 CUORE', '#ff6b8a'); return true; }
    if (it.k === 'ammo') { for (const g of p.guns) if (g.ammo !== Infinity) g.ammo = Math.min(W8[g.id].max, g.ammo + Math.ceil(W8[g.id].max * 0.5)); sfx.reload(); pop(it.x, it.y - 8, 'MUNIZIONI', '#ffd23f'); return true; }
    if (it.k === 'armor') { p.armor++; sfx.power(); pop(it.x, it.y - 8, '+CORAZZA', '#7ff0ff'); return true; }
    if (it.k === 'gun') { giveGun(it.gun); return true; }
    if (it.k === 'item') { giveItem(it.it); return true; }
    if (it.k === 'chest') {
      sfx.power(); burst(it.x, it.y, 24, '#ffd23f', 2);
      const own = p.guns.map((g) => g.id), newGuns = armiOk().filter((g) => !own.includes(g));
      if (newGuns.length && Math.random() < 0.55) giveGun(pick(newGuns)); else giveItem(pick(Object.keys(ITEMS)));
      return true;
    }
    if (it.k === 'hatch') { G.score += 500; newFloor(); hud(); return 'floor'; }
    return false;
  }
  function giveGun(id) {
    const p = G.p, own = p.guns.find((g) => g.id === id);
    if (own) { own.ammo = W8[id].max; pop(p.x, p.y - 18, 'MUNIZIONI PIENE', '#ffd23f'); }
    else { p.guns.push(mkGun(id)); p.gi = p.guns.length - 1; G.msg = { t: W8[id].name.toUpperCase(), sub: 'nuova arma!', life: 110 }; }
    sfx.power(); hud();
  }
  function giveItem(id) {
    const p = G.p; G.items.push(id);
    if (id === 'polvere') p.dmg *= 1.25; if (id === 'grilletto') p.rate *= 1.25; if (id === 'scarpe') p.spd *= 1.15;
    if (id === 'cuore') { p.max += 2; p.hp += 2; } if (id === 'gomma') p.bounce++; if (id === 'calamita') p.magnet = true;
    if (id === 'caricatore') p.clipMul *= 1.5; if (id === 'armatura') p.armor++; if (id === 'fortuna') p.luck *= 1.5;
    G.msg = { t: ITEMS[id].name.toUpperCase(), sub: ITEMS[id].desc, life: 120 }; sfx.power(); hud();
  }

  /* ---------- aggiornamento ---------- */
  function update() {
    G.t++;
    const p = G.p, r = G.room;
    if (G.fade > 0) G.fade--;
    if (G.msg && --G.msg.life <= 0) G.msg = null;
    G.shake *= 0.85;
    if (G.slow > 0) G.slow--;
    const k = G.slow > 0 ? 0.4 : 1; // tempo dei nemici
    if (G.over) { if (++G.overT === 90) endRun(); updateFx(); return; }
    // input movimento
    let mx = 0, my = 0;
    if (stick.L) { mx = stick.L.dx; my = stick.L.dy; }
    mx += (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0); my += (keys.has('s') ? 1 : 0) - (keys.has('w') ? 1 : 0);
    const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; }
    // mira
    let firing = false;
    if (stick.R && Math.hypot(stick.R.dx, stick.R.dy) > 0.25) { p.aim = Math.atan2(stick.R.dy, stick.R.dx); firing = true; }
    else if (mouse) { p.aim = Math.atan2(mouse.y - p.y, mouse.x - p.x); firing = mouseDown; }
    else if (m > 0.2 && !G.foes.length) p.aim = Math.atan2(my, mx);
    // aiuto alla mira: aggancia il nemico vicino alla direzione
    if (firing && stick.R) {
      let bestA = null, bd = 0.35;
      for (const f of G.foes) { if (f.spawn > 0) continue; const fa = Math.atan2(f.y - p.y, f.x - p.x); let dd = Math.abs(((fa - p.aim + Math.PI * 3) % TAU) - Math.PI); if (dd < bd) { bd = dd; bestA = fa; } }
      if (bestA != null) p.aim = bestA;
    }
    if (keys.has('fire')) firing = true;
    p.face = Math.cos(p.aim) < 0 ? -1 : 1;
    if (p.roll) {
      const sp = 2.6; moveBody(p, p.rx * sp, p.ry * sp, 4, true); p.roll--; if (!p.roll) p.rollCd = 12;
    } else {
      if (p.rollCd > 0) p.rollCd--;
      p.vx = mx; p.vy = my;
      moveBody(p, mx * p.spd, my * p.spd, 4, true);
      if (m > 0.1) p.anim += 0.15 * m;
    }
    if (p.inv > 0) p.inv--;
    if (p.cd > 0) p.cd--;
    if (p.bolla > 0) p.bolla--; if (G.rumore > 0) G.rumore--; if (G.lampo > 0) G.lampo--;
    if (G.demo) { // tre manichini sempre in piedi, e le munizioni non finiscono
      if (G.foes.length < 3 && ++G.demoT % 90 === 0) { const sp = [[4, 3], [10, 3], [7, 2]].find(([x, y]) => !G.foes.some((f) => Math.abs(f.x - (ox + x * T + 8)) < 8)); if (sp) spawnFoe('manichino', ox + sp[0] * T + 8, oy + sp[1] * T + 8); }
      for (const gg of p.guns) if (gg.ammo !== Infinity) gg.ammo = W8[gg.id].max;
    }
    if (p.fireT > 0) p.fireT--;
    const g = gun();
    if (g.reload > 0 && --g.reload === 0) finishReload(g);
    if (firing) shoot();
    // uscire dalle porte (solo a stanza pulita)
    if (r.cleared) {
      const dirs = [[0, p.y < oy + 6], [1, p.x > ox + RW * T - 6], [2, p.y > oy + RH * T - 6], [3, p.x < ox + 6]];
      for (const [dir, out] of dirs) if (out && r.doors[dir]) {
        const [a, b] = [[0, -1], [1, 0], [0, 1], [-1, 0]][dir];
        const nr = roomAt(r.gx + a, r.gy + b); if (nr) { enterRoom(nr, dir); hud(); return; }
      }
    }
    // ondate
    if (!r.cleared) {
      if (r.spawnT > 0 && --r.spawnT === 0) { spawnWave(r); r.wave++; }
      else if (r.spawnT <= 0 && !G.foes.length) {
        if (r.type === 'combat' && r.wave < r.waves) r.spawnT = 40;
        else { r.cleared = true; sfx.door(); G.score += 50 * G.floor; if (Math.random() < 0.45) drop(ox + 7 * T + 8, oy + 5 * T + 8, pick(['coin', 'coin', 'heart', 'ammo'])); pop(ox + 7 * T + 8, oy + 5 * T - 8, 'STANZA PULITA', '#6dff9a'); }
      }
    }
    // proiettili del giocatore
    for (const b of G.bullets) {
      if (b.w.homing && G.foes.length) { let tg = null, bd = 1e9; for (const f of G.foes) { const dd = Math.hypot(f.x - b.x, f.y - b.y); if (dd < bd) { bd = dd; tg = f; } } if (tg) { const ta = Math.atan2(tg.y - b.y, tg.x - b.x), sp = Math.hypot(b.vx, b.vy); let ca = Math.atan2(b.vy, b.vx); ca += clamp(((ta - ca + Math.PI * 3) % TAU) - Math.PI, -b.w.homing, b.w.homing); b.vx = Math.cos(ca) * sp; b.vy = Math.sin(ca) * sp; } }
      if (b.w.bubble) { b.vx *= 0.995; b.vy *= 0.995; }
      if (b.w.wind) { b.vx *= 0.96; b.vy *= 0.96; for (const e of G.ebul) if (!e.dead && Math.hypot(e.x - b.x, e.y - b.y) < 7) { e.dead = true; burst(e.x, e.y, 3, '#e8f8ff', 0.8); } }
      if (Number.isNaN(b.x + b.vx + b.y + b.vy)) { b.dead = true; continue; }
      const nx = b.x + b.vx, ny = b.y + b.vy;
      const c = tileAt(nx, ny);
      if (solid(c)) {
        damageTile(nx, ny);
        if (b.w.rocket) { explodeAt(b.x, b.y, b.w.explode, false); b.dead = true; continue; }
        if (b.bounce > 0) { b.bounce--; if (solid(tileAt(nx, b.y))) b.vx = -b.vx; else b.vy = -b.vy; }
        else { b.dead = true; burst(b.x, b.y, 3, b.w.col, 0.8); continue; }
      } else { b.x = nx; b.y = ny; }
      if (--b.life <= 0) { b.dead = true; continue; }
      for (const f of G.foes) {
        if (f.dead || f.spawn > 0 || b.hits.has(f)) continue;
        if (Math.hypot(f.x - b.x, f.y - b.y) < f.r + 3) {
          if (b.w.rocket) { explodeAt(b.x, b.y, b.w.explode, false); b.dead = true; break; }
          hurtFoe(f, b.dmg); b.hits.add(f);
          if (!f.boss) { f.vx += b.vx * (b.w.wind ? 0.6 : 0.15); f.vy += b.vy * (b.w.wind ? 0.6 : 0.15); }
          if (b.w.harpoon && !f.boss) { f.vx -= b.vx * 0.9; f.vy -= b.vy * 0.9; } // la fiocina tira il nemico verso di te
          if (!b.w.pierce) { b.dead = true; burst(b.x, b.y, 4, b.w.col, 1); break; }
        }
      }
    }
    G.bullets = G.bullets.filter((b) => !b.dead);
    // torrette del fabbro
    for (const tu of G.turrets) {
      tu.t--; if (--tu.fire <= 0 && G.foes.length) {
        let tg = null, bd = 1e9; for (const f of G.foes) { if (f.spawn > 0) continue; const dd = Math.hypot(f.x - tu.x, f.y - tu.y); if (dd < bd) { bd = dd; tg = f; } }
        if (tg) { tu.aim = Math.atan2(tg.y - tu.y, tg.x - tu.x); tu.fire = 12; G.bullets.push({ x: tu.x, y: tu.y - 4, vx: Math.cos(tu.aim) * 4, vy: Math.sin(tu.aim) * 4, dmg: 4 * p.dmg, w: W8.pistola, life: 90, bounce: 0, hits: new Set() }); beep(1100, 0.03, 'square', 0.012, -400); }
      }
    }
    G.turrets = G.turrets.filter((t) => t.t > 0);
    // nemici
    for (const f of G.foes) {
      foeAI(f, k);
      if (!f.dead && f.spawn <= 0 && Math.hypot(f.x - p.x, f.y - p.y) < f.r + 4) hurtPlayer();
    }
    G.foes = G.foes.filter((f) => !f.dead);
    // proiettili nemici
    for (const b of G.ebul) {
      b.x += b.vx * k; b.y += b.vy * k;
      if (solid(tileAt(b.x, b.y)) && tileAt(b.x, b.y) !== 'd') { b.dead = true; burst(b.x, b.y, 2, '#ff7aa8', 0.6); continue; }
      if (b.x < ox || b.y < oy || b.x > ox + RW * T || b.y > oy + RH * T) { b.dead = true; continue; }
      if (p.bolla > 0 && Math.hypot(b.x - p.x, b.y - (p.y - 6)) < 13) { b.dead = true; burst(b.x, b.y, 3, '#7ff0ff', 0.8); continue; }
      if (Math.abs(b.x - p.x) < (b.big ? 5 : 3.5) && Math.abs(b.y - (p.y - 1)) < (b.big ? 5 : 3.5)) { b.dead = true; hurtPlayer(); }
    }
    G.ebul = G.ebul.filter((b) => !b.dead);
    // oggetti per terra
    for (const it of r.pickups) {
      it.t = (it.t || 0) + 1;
      if (it.vy) { it.y += it.vy; it.vy += 0.15; if (it.vy > 0 && it.t > 12) it.vy = 0; }
      const dd = Math.hypot(it.x - p.x, it.y - p.y);
      if (it.k === 'coin' && p.magnet && dd < 70) { it.x += (p.x - it.x) * 0.08; it.y += (p.y - it.y) * 0.08; }
      if (it.k === 'hatch' && G.foes.length) continue;
      if (dd < 11) {
        if (it.shop) {
          if (G.coins < it.price) { if (G.t % 40 === 0) pop(it.x, it.y - 14, 'SERVONO ' + it.price, '#ff4d6d'); continue; }
          it.hold++; if (it.hold < 40) continue;
          G.coins -= it.price;
        }
        const res = pickup(it);
        if (res === 'floor') return;
        if (res) it.gone = true;
      } else if (it.shop) it.hold = 0;
    }
    r.pickups = r.pickups.filter((i) => !i.gone);
    updateFx();
    if (G.t % 10 === 0) hud();
  }
  function updateFx() {
    for (const q of G.parts) { q.x += q.vx; q.y += q.vy; q.vx *= 0.9; q.vy *= 0.9; q.l--; }
    G.parts = G.parts.filter((q) => q.l > 0);
    for (const t of G.texts) { t.y -= 0.4; t.l--; }
    G.texts = G.texts.filter((t) => t.l > 0);
    if (G.rings) { for (const r of G.rings) { r.r += ((r.max || 80) - r.r) * 0.2; r.l -= 0.06; } G.rings = G.rings.filter((r) => r.l > 0); }
  }

  /* ---------- disegno ---------- */
  function drawSpr(s, x, y, flip, scale = 1, flash = false) {
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (flip) ctx.scale(-1, 1);
    if (flash) ctx.filter = 'brightness(3)';
    ctx.drawImage(s, Math.round((-s.width * scale) / 2), Math.round(-s.height * scale), s.width * scale, s.height * scale);
    ctx.restore();
  }
  const shadow = (x, y, w) => { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(Math.round(x - w / 2), Math.round(y - 1), w, 2); ctx.fillRect(Math.round(x - w / 2 + 1), Math.round(y - 2), w - 2, 4); };
  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0c0812'; ctx.fillRect(0, 0, W, H);
    if (!G) return;
    const sx = Math.round((Math.random() - 0.5) * G.shake), sy = Math.round((Math.random() - 0.5) * G.shake);
    ctx.setTransform(1, 0, 0, 1, sx, sy);
    const th = G.theme, r = G.room;
    // pavimento e muri (vista 3/4: il muro ha la faccia davanti)
    for (let y = 0; y < RH; y++) for (let x = 0; x < RW; x++) {
      const c = r.tiles[y][x], px = ox + x * T, py = oy + y * T;
      if (c === '#' || (c === 'd' && !r.cleared)) {
        ctx.fillStyle = th.wall[1]; ctx.fillRect(px, py, T, T);
        const below = r.tiles[y + 1]?.[x];
        if (y < RH - 1 && below && below !== '#') { ctx.fillStyle = th.wall[0]; ctx.fillRect(px, py + 6, T, 10); ctx.fillStyle = 'rgba(0,0,0,.25)'; for (let b = 0; b < 2; b++) ctx.fillRect(px, py + 10 + b * 4, T, 1); ctx.fillRect(px + ((y + b4(x)) % 2) * 8, py + 6, 1, 4); }
        if (c === 'd') { ctx.fillStyle = '#c89040'; for (let i = 2; i < 16; i += 4) ctx.fillRect(px + i, py + 2, 2, 12); }
      } else {
        ctx.fillStyle = (x + y) % 2 ? th.floor[0] : th.floor[1]; ctx.fillRect(px, py, T, T);
        if ((x * 7 + y * 13) % 5 === 0) { ctx.fillStyle = 'rgba(255,255,255,.04)'; ctx.fillRect(px + 3, py + 4, 4, 2); }
        if ((x * 5 + y * 3) % 7 === 0) { ctx.fillStyle = 'rgba(0,0,0,.15)'; ctx.fillRect(px + 9, py + 10, 3, 3); }
        if (c === 'P') { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(px + 1, py + 12, 15, 4); ctx.fillStyle = th.wall[0]; ctx.fillRect(px + 2, py - 4, 12, 16); ctx.fillStyle = th.wall[1]; ctx.fillRect(px + 2, py - 4, 12, 4); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fillRect(px + 3, py, 2, 10); }
        if (c === 'C') { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(px + 2, py + 12, 14, 3); ctx.fillStyle = '#8a5a2a'; ctx.fillRect(px + 2, py + 1, 12, 12); ctx.fillStyle = '#b8783a'; ctx.fillRect(px + 2, py + 1, 12, 3); ctx.fillStyle = '#5a3a1a'; ctx.fillRect(px + 2, py + 6, 12, 1); ctx.fillRect(px + 7, py + 1, 1, 12); }
      }
    }
    if (th.acqua) { ctx.strokeStyle = 'rgba(127,220,255,.12)'; ctx.lineWidth = 1; for (let i = 0; i < 9; i++) { const yy = oy + 20 + i * 18 + Math.sin(G.t * 0.03 + i) * 2; ctx.beginPath(); for (let xx = ox + T; xx < ox + (RW - 1) * T; xx += 6) ctx.lineTo(xx, yy + Math.sin(xx * 0.1 + G.t * 0.05 + i) * 1.5); ctx.stroke(); } }
    // torce sui muri
    for (const tx of [3, 11]) { const px = ox + tx * T + 8, py = oy + 8, fl = 1 + Math.sin(G.t * 0.3 + tx) * 0.5; ctx.fillStyle = '#5a3a1a'; ctx.fillRect(px - 1, py, 2, 5); ctx.fillStyle = '#ffb13f'; ctx.fillRect(px - 2, py - 3 - fl, 4, 4); ctx.fillStyle = '#fff3a0'; ctx.fillRect(px - 1, py - 2 - fl, 2, 2); }
    // oggetti per terra
    for (const it of r.pickups) {
      const bob = Math.round(Math.sin(it.t * 0.1) * 1.5);
      if (it.k === 'coin') { shadow(it.x, it.y + 3, 5); ctx.fillStyle = '#ffd23f'; ctx.fillRect(it.x - 2, it.y - 3 + bob, 5, 5); ctx.fillStyle = '#fff3a0'; ctx.fillRect(it.x - 1, it.y - 2 + bob, 2, 2); }
      if (it.k === 'heart') { shadow(it.x, it.y + 4, 7); drawHeart(it.x - 4, it.y - 5 + bob, 2); }
      if (it.k === 'ammo') { shadow(it.x, it.y + 4, 9); ctx.fillStyle = '#4a6a3a'; ctx.fillRect(it.x - 5, it.y - 5 + bob, 10, 8); ctx.fillStyle = '#ffd23f'; ctx.fillRect(it.x - 3, it.y - 3 + bob, 6, 2); }
      if (it.k === 'armor') { shadow(it.x, it.y + 4, 8); ctx.fillStyle = '#7ff0ff'; ctx.fillRect(it.x - 4, it.y - 6 + bob, 8, 7); ctx.fillRect(it.x - 3, it.y + 1 + bob, 6, 2); ctx.fillStyle = '#3a8aaa'; ctx.fillRect(it.x - 1, it.y - 5 + bob, 2, 6); }
      if (it.k === 'chest') { shadow(it.x, it.y + 6, 16); ctx.fillStyle = '#7a4a1a'; ctx.fillRect(it.x - 8, it.y - 6, 16, 11); ctx.fillStyle = '#b8783a'; ctx.fillRect(it.x - 8, it.y - 8, 16, 5); ctx.fillStyle = '#ffd23f'; ctx.fillRect(it.x - 8, it.y - 4, 16, 1); ctx.fillRect(it.x - 1, it.y - 5, 3, 4); if (G.t % 40 < 20) { ctx.fillStyle = '#fff'; ctx.fillRect(it.x + 5, it.y - 10, 1, 1); } }
      if (it.k === 'hatch') { ctx.fillStyle = G.foes.length ? '#2a2030' : '#000'; ctx.fillRect(it.x - 9, it.y - 7, 18, 14); ctx.fillStyle = '#6a4a2a'; ctx.fillRect(it.x - 9, it.y - 7, 18, 2); if (!G.foes.length && G.t % 30 < 15) txt(ctx, 'GIU', it.x, it.y - 16, { a: 'center', size: 6, c: '#ffd23f' }); }
      if (it.k === 'gun') { shadow(it.x, it.y + 4, 12); ctx.drawImage(gunSprite(it.gun), it.x - 6, it.y - 6 + bob); }
      if (it.k === 'item') { shadow(it.x, it.y + 4, 10); ctx.font = '10px system-ui'; ctx.textAlign = 'center'; ctx.fillText(ITEMS[it.it].ico, it.x, it.y + 1 + bob); }
      if (it.shop) {
        ctx.fillStyle = '#4a3a2a'; ctx.fillRect(it.x - 9, it.y + 4, 18, 4);
        txt(ctx, `${it.price}`, it.x, it.y + 10, { a: 'center', size: 6, c: G.coins >= it.price ? '#ffd23f' : '#ff6b6b' });
        if (it.hold > 0) { ctx.fillStyle = '#fff'; ctx.fillRect(it.x - 8, it.y - 14, (16 * it.hold) / 40, 2); }
      }
    }
    // ombre e sprite in ordine di profondità
    const list = [];
    for (const f of G.foes) list.push({ y: f.y, f });
    for (const tu of G.turrets) list.push({ y: tu.y, tu });
    if (!G.over) list.push({ y: G.p.y, p: true });
    list.sort((a, b) => a.y - b.y);
    for (const o of list) {
      if (o.f) {
        const f = o.f;
        if (f.spawn > 0) { const k = f.spawn / 40; ctx.fillStyle = `rgba(255,80,120,${0.6 - k * 0.4})`; ctx.fillRect(f.x - 6 * (1 - k) - 1, f.y - 1, 12 * (1 - k) + 2, 2); if (G.t % 4 < 2) { ctx.fillStyle = '#ff7aa8'; ctx.fillRect(f.x - 1, f.y - 12 * k - 4, 2, 4); } continue; }
        if (f.boss) { const B = f.B, s = S('boss-' + B.id, B.f[0], B.pal), ond = B.id === 'proteo' ? Math.sin(f.t * 0.12) * 2 : 0; shadow(f.x, f.y + 1, 30); drawSpr(s, f.x, f.y + 2 + ond, B.id === 'proteo' ? (f.caccia ? f.caccia.x : G.p.x) > f.x : f.x > G.p.x, B.scale, f.flash > 0); if (f.stun > 0 || f.confuso > 0) txt(ctx, f.confuso > 0 ? '?' : '*', f.x, f.y - 40, { a: 'center', size: 8, c: '#7ff0ff' }); continue; }
        const D = f.d, fi = Math.floor(f.t / 14) % D.f.length, fr = D.f[fi], s = S('e-' + f.type + fi, fr, D.pal);
        if (!D.ghost && f.type !== 'pipistrello') shadow(f.x, f.y + 1, s.width * (f.small ? 0.6 : 0.9));
        const fly = f.type === 'pipistrello' ? -6 + Math.sin(f.t * 0.2) * 2 : D.ghost ? -3 + Math.sin(f.t * 0.08) * 2 : 0;
        if (fly) shadow(f.x, f.y + 1, 8);
        ctx.globalAlpha = D.ghost ? 0.85 : 1;
        drawSpr(s, f.x, f.y + 2 + fly, f.face < 0, f.small ? 0.7 : 1, f.flash > 0);
        ctx.globalAlpha = 1;
        if (f.stun > 0 && G.t % 20 < 14) txt(ctx, '*', f.x + Math.sin(G.t * 0.2) * 4, f.y - s.height - 8 + fly, { a: 'center', size: 6, c: '#fff6a0' });
        if (f.hp < f.max && !f.small) { ctx.fillStyle = '#000'; ctx.fillRect(f.x - 6, f.y - s.height - 3 + fly, 12, 2); ctx.fillStyle = '#ff4d6d'; ctx.fillRect(f.x - 6, f.y - s.height - 3 + fly, Math.max(0, 12 * f.hp / f.max), 2); }
      } else if (o.tu) {
        const tu = o.tu; shadow(tu.x, tu.y, 10); ctx.fillStyle = '#6a6a7a'; ctx.fillRect(tu.x - 4, tu.y - 8, 8, 8); ctx.fillStyle = '#ffd23f'; ctx.fillRect(tu.x - 2, tu.y - 6, 4, 3);
        ctx.save(); ctx.translate(tu.x, tu.y - 5); ctx.rotate(tu.aim); ctx.fillStyle = '#3a3a4a'; ctx.fillRect(0, -1, 8, 3); ctx.restore();
        ctx.fillStyle = '#7ff0ff'; ctx.fillRect(tu.x - 5, tu.y + 2, (10 * tu.t) / 480, 1);
      } else drawPlayer();
    }
    // proiettili
    for (const b of G.bullets) {
      const w = b.w;
      if (w.harpoon) { ctx.strokeStyle = 'rgba(232,220,190,.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(G.p.x, G.p.y - 6); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.strokeStyle = w.col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b.x - b.vx * 1.6, b.y - b.vy * 1.6); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(b.x - 1, b.y - 1, 2, 2); continue; }
      if (w.wind) { ctx.fillStyle = `rgba(232,248,255,${Math.min(0.55, b.life / 30)})`; ctx.beginPath(); ctx.arc(b.x, b.y, 2 + (24 - b.life) * 0.18, 0, TAU); ctx.fill(); continue; }
      if (w.stone) { ctx.fillStyle = '#6a6458'; ctx.fillRect(Math.round(b.x) - 2, Math.round(b.y) - 1, 4, 3); ctx.fillStyle = w.col; ctx.fillRect(Math.round(b.x) - 1, Math.round(b.y) - 2, 3, 3); continue; }
      if (w.beam) { ctx.strokeStyle = w.col; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b.x - b.vx * 1.5, b.y - b.vy * 1.5); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(b.x - 1, b.y - 1, 2, 2); }
      else if (w.bubble) { ctx.strokeStyle = w.col; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(b.x, b.y, 3, 0, TAU); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(b.x - 1, b.y - 2, 1, 1); }
      else if (w.rocket) { ctx.fillStyle = '#ffb13f'; ctx.fillRect(b.x - b.vx * 2 - 1, b.y - b.vy * 2 - 1, 3, 3); ctx.fillStyle = '#e8e8e8'; ctx.fillRect(b.x - 2, b.y - 2, 4, 4); ctx.fillStyle = '#ff4d3a'; ctx.fillRect(b.x - 1, b.y - 1, 2, 2); }
      else if (w.star) { ctx.fillStyle = w.col; ctx.fillRect(b.x - 2, b.y, 5, 1); ctx.fillRect(b.x, b.y - 2, 1, 5); ctx.fillStyle = '#fff'; ctx.fillRect(b.x, b.y, 1, 1); }
      else if (w.bolt) { ctx.strokeStyle = w.col; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(b.x - b.vx * 1.2, b.y - b.vy * 1.2); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      else { ctx.fillStyle = w.col; ctx.fillRect(Math.round(b.x) - 1, Math.round(b.y) - 1, 3, 3); ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(b.x), Math.round(b.y), 1, 1); }
    }
    // proiettili nemici: le palline rosa
    const EC = [['#ff3d7a', '#ffc0d8'], ['#ff8a2a', '#ffe0b0'], ['#c56bff', '#f0d8ff'], ['#3fd0ff', '#d8f8ff']];
    for (const b of G.ebul) {
      const [c1, c2] = EC[b.col || 0], rr = b.big ? 3 : 2;
      ctx.fillStyle = '#000'; ctx.fillRect(Math.round(b.x) - rr - 1, Math.round(b.y) - rr, rr * 2 + 2, rr * 2); ctx.fillRect(Math.round(b.x) - rr, Math.round(b.y) - rr - 1, rr * 2, rr * 2 + 2);
      ctx.fillStyle = c1; ctx.fillRect(Math.round(b.x) - rr, Math.round(b.y) - rr, rr * 2, rr * 2);
      ctx.fillStyle = c2; ctx.fillRect(Math.round(b.x) - rr + 1, Math.round(b.y) - rr + 1, rr - 1 || 1, rr - 1 || 1);
    }
    for (const q of G.parts) { ctx.fillStyle = q.c; ctx.globalAlpha = Math.min(1, q.l / 10); ctx.fillRect(Math.round(q.x), Math.round(q.y), 1 + (q.l > 18 ? 1 : 0), 1 + (q.l > 18 ? 1 : 0)); }
    ctx.globalAlpha = 1;
    if (G.p.bolla > 0 && !G.over) { const bb = G.p.bolla, al = bb < 60 && bb % 10 < 5 ? 0.25 : 0.6; ctx.strokeStyle = `rgba(127,240,255,${al})`; ctx.fillStyle = `rgba(127,240,255,${al * 0.25})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(G.p.x, G.p.y - 6, 12 + Math.sin(G.t * 0.2) * 0.8, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(G.p.x - 6, G.p.y - 13, 2, 2); }
    if (G.rings) for (const rg of G.rings) { ctx.strokeStyle = rg.luce ? `rgba(255,246,160,${rg.l})` : rg.boom ? `rgba(255,177,63,${rg.l})` : `rgba(127,240,255,${rg.l})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(rg.x, rg.y, rg.r, 0, TAU); ctx.stroke(); }
    for (const t of G.texts) txt(ctx, t.t, t.x, t.y, { a: 'center', size: 5, c: t.c });
    // luce: buio intorno, illuminato vicino al giocatore
    const lu = G.char === 'speleologa' ? 1.45 : 1, lg = ctx.createRadialGradient(G.p.x, G.p.y, 20 * lu, G.p.x, G.p.y, 170 * lu);
    lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(1, G.slow > 0 ? 'rgba(20,0,60,.55)' : 'rgba(0,0,0,.5)');
    ctx.fillStyle = lg; ctx.fillRect(ox, oy, RW * T, RH * T);
    if (G.lampo > 0) { ctx.fillStyle = `rgba(255,250,210,${G.lampo / 30})`; ctx.fillRect(ox, oy, RW * T, RH * T); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawHud();
    if (G.fade > 0) { ctx.fillStyle = `rgba(0,0,0,${G.fade / 14})`; ctx.fillRect(0, 0, W, H); }
    if (G.msg) { const k = Math.min(1, G.msg.life / 20); ctx.globalAlpha = k; ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, oy + 60, W, 34); txt(ctx, G.msg.t, W / 2, oy + 66, { a: 'center', size: 8, c: '#ffd23f' }); if (G.msg.sub) txt(ctx, G.msg.sub.toUpperCase(), W / 2, oy + 80, { a: 'center', size: 5, c: '#e0d8ff' }); ctx.globalAlpha = 1; }
    // levette virtuali
    if (!mouseUsed) for (const side of ['L', 'R']) {
      const s = stick[side], bs = s ? { x: s.ox, y: s.oy } : stickBase(side), col = side === 'R' ? '#ff7aa8' : '#ffffff';
      ctx.globalAlpha = s ? 0.5 : 0.28; ctx.fillStyle = 'rgba(255,255,255,.06)'; ctx.beginPath(); ctx.arc(bs.x, bs.y, SR, 0, TAU); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.stroke();
      ctx.globalAlpha = s ? 0.8 : 0.4; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(bs.x + (s ? s.dx * SR * 0.8 : 0), bs.y + (s ? s.dy * SR * 0.8 : 0), 10, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
      if (G.t < 900 && !s) { ctx.globalAlpha = 0.4 + Math.sin(G.t * 0.08) * 0.15; txt(ctx, side === 'L' ? 'MUOVITI' : 'SPARA', bs.x, bs.y - SR - 12, { a: 'center', size: 5, c: side === 'L' ? '#fff' : '#ff9ccf' }); ctx.globalAlpha = 1; }
    }
  }
  const b4 = (x) => Math.floor(x / 2);
  function drawHeart(x, y, fill) { // fill: 0 vuoto, 1 mezzo, 2 pieno
    const rows = ['.rr.rr.', 'rrrrrrr', 'rrrrrrr', '.rrrrr.', '..rrr..', '...r...'];
    rows.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== 'r') return; ctx.fillStyle = fill === 2 || (fill === 1 && i < 4) ? '#ff4d6d' : '#3a2030'; ctx.fillRect(x + i, y + j, 1, 1); }));
  }
  function drawPlayer() {
    const p = G.p, C = G.C;
    if (p.inv > 0 && Math.floor(p.inv / 4) % 2 && !p.roll) return;
    shadow(p.x, p.y + 1, 9);
    const fr = C.f[Math.floor(p.anim) % 2], s = S('ch-' + G.char + (fr === C.f[0] ? 0 : 1), fr, C.pal);
    if (p.roll) {
      ctx.save(); ctx.translate(Math.round(p.x), Math.round(p.y - 6)); ctx.rotate((1 - p.roll / 22) * TAU * (p.rx < 0 ? -1 : 1)); ctx.drawImage(s, -6, -7); ctx.restore();
      return;
    }
    const behind = Math.sin(p.aim) < -0.3;
    const drawGun = () => { const g = gunSprite(gun().id); ctx.save(); ctx.translate(Math.round(p.x + p.face * 2), Math.round(p.y - 6)); ctx.rotate(p.aim); if (p.face < 0) ctx.scale(1, -1); ctx.drawImage(g, 2, -2); ctx.restore(); };
    if (behind) drawGun();
    drawSpr(s, p.x, p.y + 1, p.face < 0);
    if (!behind) drawGun();
  }
  function drawHud() {
    const p = G.p;
    // cuori e corazza
    for (let i = 0; i < p.max / 2; i++) drawHeart(6 + i * 9, 6, clamp(p.hp - i * 2, 0, 2));
    for (let i = 0; i < p.armor; i++) { const x = 6 + (p.max / 2) * 9 + i * 8; ctx.fillStyle = '#7ff0ff'; ctx.fillRect(x, 6, 6, 5); ctx.fillRect(x + 1, 11, 4, 1); }
    // conchiglie e punti
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(6, 17, 4, 4); txt(ctx, G.coins, 13, 16, { size: 6, c: '#ffd23f' });
    txt(ctx, G.demo ? 'DEMO' : String(G.score).padStart(6, '0'), W - 30, 5, { a: 'right', size: 6, c: G.demo ? '#7ff0ff' : undefined });
    txt(ctx, `PIANO ${G.floor}`, W - 30, 15, { a: 'right', size: 5, c: '#b8a8d8' });
    // mini-mappa
    const mm = G.map.list, cell = 5, mx0 = W / 2 - 10;
    const gxs = mm.map((r) => r.gx), gys = mm.map((r) => r.gy), minx = Math.min(...gxs), miny = Math.min(...gys);
    for (const r of mm) {
      const seen = r.visited || mm.some((o) => o.visited && Math.abs(o.gx - r.gx) + Math.abs(o.gy - r.gy) === 1) || (G.char === 'speleologa' && ['boss', 'treasure', 'shop'].includes(r.type));
      if (!seen) continue;
      const x = mx0 + (r.gx - minx) * (cell + 1), y = 4 + (r.gy - miny) * (cell + 1);
      ctx.fillStyle = r === G.room ? '#fff' : r.visited ? '#6a5a8a' : '#3a2e4a'; ctx.fillRect(x, y, cell, cell - 1);
      const dot = { boss: '#ff4d6d', treasure: '#ffd23f', shop: '#6dff9a' }[r.type]; if (dot && seen) { ctx.fillStyle = dot; ctx.fillRect(x + 1, y + 1, 3, 2); }
    }
    // arma e munizioni (in basso sopra la stanza in verticale, a sinistra in orizzontale)
    const g = gun(), w = W8[g.id];
    const ay = portrait ? oy + RH * T + 6 : H - 22, ax = portrait ? 6 : 6;
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(ax - 2, ay - 2, 96, 18);
    ctx.drawImage(gunSprite(g.id), ax + 2, ay + 2);
    txt(ctx, g.reload > 0 ? 'RICARICO...' : `${g.clip}/${g.ammo === Infinity ? '∞' : g.ammo}`.replace('∞', 'INF'), ax + 20, ay + 1, { size: 5, c: g.reload ? '#ff9ccf' : '#fff' });
    txt(ctx, w.name.toUpperCase(), ax + 20, ay + 9, { size: 4, c: '#b8a8d8' });
    if (g.reload > 0 && G.char) { ctx.fillStyle = '#ff9ccf'; ctx.fillRect(ax + 20, ay + 15, 60 * (1 - g.reload / (w.reload * (G.char === 'marinaio' ? 0.65 : 1))), 1); }
    // boss
    const boss = G.foes.find((f) => f.boss && f.spawn <= 0);
    if (boss) { const bw = RW * T - 40; ctx.fillStyle = '#000'; ctx.fillRect(ox + 20, oy + RH * T - 10, bw, 5); ctx.fillStyle = '#ff3d7a'; ctx.fillRect(ox + 21, oy + RH * T - 9, (bw - 2) * (boss.hp / boss.max), 3); }
  }
  function hud() {
    if (!G) return;
    const p = G.p, ab = root.querySelector('.gr-ab');
    ab.querySelector('span').textContent = G.C.ico || { marinaio: '⚓', pilota: '⏱️', fabbro: '🔧' }[G.char];
    ab.querySelector('i').style.height = `${(p.cd / p.cdMax) * 100}%`;
    ab.classList.toggle('ready', p.cd <= 0);
    root.querySelector('.gr-swap').style.display = p.guns.length > 1 ? '' : 'none';
  }

  /* ---------- schermate ---------- */
  function choose() {
    const ov = root.querySelector('.gr-ov');
    ov.innerHTML = `<div class="gr-title"><b>GROTTA</b><span>${demo ? 'DEMO · IL TIMAVO' : 'DEI PROIETTILI'}</span><small>${demo ? 'Prova i due personaggi nuovi: niente punti, non si muore' : 'Scegli chi scende nella grotta'}</small></div><div class="gr-chars"></div>
      <div class="gr-best">${demo ? '' : best ? `RECORD ${best.toLocaleString('it-IT')}` : ''}</div>`;
    const list = ov.querySelector('.gr-chars');
    for (const [id, C] of Object.entries(CHARS)) {
      if (demo && !C.pack) continue;
      if (C.pack && !PACK) { // 🔒 personaggio del pacchetto: si vede ma è chiuso
        const b = document.createElement('button'); b.className = 'gr-char chiuso';
        b.innerHTML = `<div class="gr-lucch">🔒</div><div><b>${C.name.toUpperCase()}</b><span>pacchetto «Il Timavo»</span><em>${C.ico} ${C.ability}: ${C.abDesc}</em><small>Tocca per vederlo nel negozio e provare la demo</small></div>`;
        b.onclick = () => { if (onCompra) { close(); onCompra(); } };
        list.append(b); continue;
      }
      const c = document.createElement('canvas'); c.width = 24; c.height = 28; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(spr(C.f[0], C.pal), 6, 7);
      const b = document.createElement('button'); b.className = 'gr-char';
      b.append(c);
      b.insertAdjacentHTML('beforeend', `<div><b>${C.name.toUpperCase()}</b><span>❤️ ${C.hp / 2}${C.armor ? ' 🛡️ ' + C.armor : ''} · ${C.speed > 1.2 ? 'veloce' : C.speed < 1.1 ? 'robusto' : 'equilibrato'}</span><em>${C.ico || { marinaio: '⚓', pilota: '⏱️', fabbro: '🔧' }[id]} ${C.ability}: ${C.abDesc}</em><small>${C.passive}</small></div>`);
      b.onclick = () => { ov.classList.remove('on'); newRun(id); };
      list.append(b);
    }
    ov.classList.add('on');
  }
  function endRun() {
    const rec = !G.demo && G.score > best; if (rec) best = G.score;
    if (!G.demo) onEnd?.(G.score, rec, G.floor);
    const ov = root.querySelector('.gr-ov');
    ov.innerHTML = `<div class="gr-end"><div class="gr-big">${rec ? '🏆 NUOVO RECORD' : 'SEI CADUTO'}</div><div class="gr-pts">${G.score.toLocaleString('it-IT')}</div>
      <div class="gr-stats">piano ${G.floor} · ${G.kills} nemici · ${G.bosses} boss · ${G.p.guns.length} armi</div>
      ${G.items.length ? `<div class="gr-items">${G.items.map((i) => ITEMS[i].ico).join(' ')}</div>` : ''}
      <button class="btn block gr-again">🔁 Riprova</button><button class="btn plain block gr-quit" style="margin-top:6px;color:#e0d8ff">Esci</button></div>`;
    ov.classList.add('on');
    ov.querySelector('.gr-again').onclick = () => choose();
    ov.querySelector('.gr-quit').onclick = close;
  }

  /* ---------- comandi ---------- */
  const toLogical = (e) => { const rc = cv.getBoundingClientRect(); return { x: ((e.clientX - rc.left) / rc.width) * W, y: ((e.clientY - rc.top) / rc.height) * H }; };
  let mouseUsed = false;
  const touches = new Map();
  // 🕹️ levette fisse sullo schermo (una per pollice, funzionano insieme): il dito può partire ovunque nella sua metà
  const SR = 26;
  function stickBase(side) {
    if (portrait) { const y = Math.min(H - 44, oy + RH * T + 86); return { x: side === 'L' ? W * 0.26 : W * 0.66, y }; }
    return { x: side === 'L' ? Math.max(34, ox / 2) : W - Math.max(34, ox / 2), y: H - 46 };
  }
  function moveStick(s, q) { let dx = (q.x - s.ox) / SR, dy = (q.y - s.oy) / SR; const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; } s.dx = dx; s.dy = dy; }
  cv.addEventListener('pointerdown', (e) => {
    if (!G || G.over) return;
    if (e.pointerType === 'mouse') { mouseUsed = true; mouseDown = true; mouse = toLogical(e); return; }
    cv.setPointerCapture(e.pointerId);
    const q = toLogical(e), side = q.x < W / 2 ? 'L' : 'R';
    if (stick[side]) return;
    const bs = stickBase(side); stick[side] = { id: e.pointerId, ox: bs.x, oy: bs.y, dx: 0, dy: 0 }; touches.set(e.pointerId, side); moveStick(stick[side], q);
  });
  cv.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { mouse = toLogical(e); return; }
    const side = touches.get(e.pointerId); if (!side) return;
    moveStick(stick[side], toLogical(e));
  });
  const up = (e) => { if (e.pointerType === 'mouse') { mouseDown = false; return; } const side = touches.get(e.pointerId); if (side) { stick[side] = null; touches.delete(e.pointerId); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const KM = { w: 'w', a: 'a', s: 's', d: 'd', ArrowUp: 'w', ArrowLeft: 'a', ArrowDown: 's', ArrowRight: 'd' };
  const kd = (e) => {
    if (KM[e.key]) { keys.add(KM[e.key]); e.preventDefault(); }
    if (e.key === ' ') { doRoll(); e.preventDefault(); } if (e.key === 'q') useAbility(); if (e.key === 'e') swapGun(); if (e.key === 'r' && G) startReload(); if (e.key === 'j') keys.add('fire'); if (e.key === 'Escape') close(); if (e.key === 'p') setPause(!paused);
  };
  const ku = (e) => { if (KM[e.key]) keys.delete(KM[e.key]); if (e.key === 'j') keys.delete('fire'); };
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  const btn = (sel, fn) => root.querySelector(sel).addEventListener('pointerdown', (e) => { e.stopPropagation(); e.preventDefault(); if (G && !G.over) { fn(); navigator.vibrate?.(8); } });
  btn('.gr-roll', doRoll); btn('.gr-ab', useAbility); btn('.gr-swap', swapGun);
  root.querySelector('.gr-x').onclick = () => close();
  let paused = false; const pauseEl = root.querySelector('.gr-paused');
  const setPause = (v) => { paused = v && !!G && !G.over; pauseEl.classList.toggle('on', paused); keys.clear(); last = performance.now(); };
  root.querySelector('.gr-pause').onclick = () => setPause(!paused); root.querySelector('.gr-resume').onclick = () => setPause(false);
  const vis = () => { if (document.hidden) setPause(true); else last = performance.now(); };
  document.addEventListener('visibilitychange', vis);
  function close() {
    alive = false; cancelAnimationFrame(raf);
    removeEventListener('resize', resize); removeEventListener('keydown', kd); removeEventListener('keyup', ku); document.removeEventListener('visibilitychange', vis);
    root.remove(); document.body.style.overflow = ''; onClose?.();
  }
  function loop(t) {
    if (!alive) return;
    acc += Math.min(100, t - last); last = t;
    const ovOn = root.querySelector('.gr-ov').classList.contains('on');
    if (G && !ovOn && !paused && !document.hidden) while (acc >= 1000 / 60) { update(); acc -= 1000 / 60; } else acc = 0;
    draw();
    raf = requestAnimationFrame(loop);
  }
  root.__dbg = () => G;
  root.__dbgApi = { piano: (n) => { G.floor = n - 1; newFloor(); }, giveGun: (id) => giveGun(id), giveItem: (id) => giveItem(id), clear: () => { G.foes.forEach((f) => (f.hp = 0, hurtFoe(f, 1, true))); }, goBoss: () => { const b = G.map.list.find((r) => r.type === 'boss'); enterRoom(b, null); } };
  choose();
  raf = requestAnimationFrame(loop);
}
export { CHARS, PROTEO };

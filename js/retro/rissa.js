// 🥊 Rissa in Piazza: picchiaduro 1 contro 1, sfida 4 avversari uno dopo l'altro.
import { txt, sfx } from './core.js';

const GROUND = 128;
// pose: giunture rispetto ai piedi (x in avanti, y in su)
const POSES = {
  idle0: { hip: [0, 18], ch: [1, 31], hd: [2, 38], fe: [7, 26], fh: [10, 32], be: [-2, 24], bh: [4, 29], fk: [5, 9], ff: [7, 0], bk: [-4, 9], bf: [-6, 0] },
  idle1: { hip: [0, 17], ch: [1, 30], hd: [2, 37], fe: [7, 25], fh: [10, 31], be: [-2, 23], bh: [4, 28], fk: [5, 9], ff: [7, 0], bk: [-4, 9], bf: [-6, 0] },
  walk0: { hip: [0, 18], ch: [1, 31], hd: [2, 38], fe: [7, 26], fh: [10, 32], be: [-2, 24], bh: [4, 29], fk: [7, 9], ff: [9, 0], bk: [-2, 9], bf: [-4, 0] },
  walk1: { hip: [0, 18], ch: [1, 31], hd: [2, 38], fe: [7, 26], fh: [10, 32], be: [-2, 24], bh: [4, 29], fk: [2, 9], ff: [1, 0], bk: [-1, 9], bf: [-2, 0] },
  punch: { hip: [1, 18], ch: [3, 31], hd: [4, 38], fe: [11, 31], fh: [19, 32], be: [-1, 24], bh: [5, 28], fk: [6, 9], ff: [9, 0], bk: [-4, 9], bf: [-7, 0] },
  kick: { hip: [-1, 19], ch: [-3, 31], hd: [-3, 38], fe: [3, 27], fh: [6, 32], be: [-6, 25], bh: [-9, 29], fk: [8, 20], ff: [20, 22], bk: [-2, 9], bf: [-3, 0] },
  wind: { hip: [-1, 18], ch: [-2, 31], hd: [-2, 38], fe: [-4, 26], fh: [-1, 31], be: [-6, 24], bh: [-2, 28], fk: [4, 9], ff: [6, 0], bk: [-5, 9], bf: [-7, 0] },
  block: { hip: [-1, 18], ch: [-1, 31], hd: [0, 37], fe: [5, 30], fh: [6, 37], be: [3, 26], bh: [6, 32], fk: [4, 9], ff: [6, 0], bk: [-5, 9], bf: [-7, 0] },
  hit: { hip: [-2, 18], ch: [-5, 30], hd: [-7, 36], fe: [-1, 27], fh: [3, 22], be: [-8, 25], bh: [-11, 21], fk: [4, 9], ff: [6, 0], bk: [-5, 9], bf: [-8, 0] },
  jump: { hip: [0, 18], ch: [1, 31], hd: [2, 38], fe: [8, 28], fh: [11, 34], be: [-3, 27], bh: [-4, 33], fk: [7, 14], ff: [3, 6], bk: [-3, 13], bf: [-6, 6] },
  jkick: { hip: [0, 18], ch: [-2, 30], hd: [-2, 37], fe: [4, 27], fh: [7, 32], be: [-5, 25], bh: [-8, 29], fk: [8, 14], ff: [18, 10], bk: [-3, 13], bf: [-5, 6] },
  special: { hip: [0, 18], ch: [2, 30], hd: [3, 37], fe: [10, 30], fh: [16, 29], be: [8, 26], bh: [15, 25], fk: [6, 9], ff: [9, 0], bk: [-5, 9], bf: [-8, 0] },
  ko: { hip: [-8, 3], ch: [-20, 4], hd: [-27, 4], fe: [-18, 9], fh: [-14, 12], be: [-22, 1], bh: [-30, 1], fk: [0, 6], ff: [8, 2], bk: [0, 3], bf: [9, 1] },
  win: { hip: [0, 18], ch: [1, 31], hd: [2, 38], fe: [6, 37], fh: [7, 46], be: [-4, 36], bh: [-5, 45], fk: [5, 9], ff: [7, 0], bk: [-4, 9], bf: [-6, 0] },
};
const FIGHTERS = [
  { name: 'TU', skin: '#f6c79a', hair: '#3a2416', top: '#3f6fd8', pants: '#1e2a5a', band: '#e83a4a', speed: 1.4, power: 1 },
  { name: 'BEPI', title: 'EL PESCADOR', skin: '#e8b48a', hair: '#cfcfcf', top: '#e0e0d0', pants: '#3a5a8a', band: '#3a5a8a', speed: 1.0, power: 0.9, ai: 0.25 },
  { name: 'NINA', title: 'DEL CARSO', skin: '#f6d1b1', hair: '#c0402a', top: '#4cae4c', pants: '#2a4a2a', band: '#ffd23f', speed: 1.7, power: 0.9, ai: 0.42 },
  { name: 'GIGIO', title: 'EL MURATOR', skin: '#c98d5f', hair: '#1a1a1a', top: '#ff9f3f', pants: '#5a4a3a', band: '#ffffff', speed: 1.1, power: 1.35, ai: 0.55 },
  { name: 'BORA', title: 'IL MAESTRO', skin: '#d9a57c', hair: '#ffffff', top: '#7a4ac0', pants: '#2a1a4a', band: '#3fd0ff', speed: 1.5, power: 1.2, ai: 0.72 },
];
const MOVES = {
  punch: { pose: 'punch', start: 4, active: 4, rec: 8, dmg: 6, reach: 19, hy: 32, push: 1.5 },
  kick: { pose: 'kick', start: 7, active: 5, rec: 13, dmg: 9, reach: 22, hy: 22, push: 2.5 },
  jkick: { pose: 'jkick', start: 3, active: 10, rec: 4, dmg: 8, reach: 20, hy: 12, push: 2 },
  special: { pose: 'special', start: 12, active: 1, rec: 18, dmg: 0 },
};

// linea "a pixel" spessa: disegna quadratini lungo il segmento
function limb(ctx, x1, y1, x2, y2, t, col) {
  ctx.fillStyle = col;
  const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
  for (let i = 0; i <= n; i++) { const x = Math.round(x1 + ((x2 - x1) * i) / n - t / 2), y = Math.round(y1 + ((y2 - y1) * i) / n - t / 2); ctx.fillRect(x, y, t, t); }
}
function drawFighter(ctx, f, pose, x, y, face, flash) {
  const P = POSES[pose], F = f.look;
  const J = (k) => [x + P[k][0] * face, y - P[k][1]];
  const c = (col) => (flash ? '#fff' : col);
  // ombra
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(x - 10, GROUND, 20, 2);
  const [hx, hy] = J('hip'), [cx, cy] = J('ch'), [dx, dy] = J('hd');
  limb(ctx, hx, hy, ...J('bk'), 4, c(shade(F.pants, 0.75))); limb(ctx, ...J('bk'), ...J('bf'), 4, c(shade(F.pants, 0.75)));
  limb(ctx, ...J('bf'), J('bf')[0] + 3 * face, J('bf')[1], 3, c('#2a1a10'));
  limb(ctx, cx, cy + 2, ...J('be'), 3, c(shade(F.top, 0.75))); limb(ctx, ...J('be'), ...J('bh'), 3, c(shade(F.skin, 0.85)));
  limb(ctx, hx, hy, cx, cy, 8, c(F.top));
  ctx.fillStyle = c(F.pants); ctx.fillRect(Math.round(hx - 4), Math.round(hy - 2), 8, 4);
  ctx.fillStyle = c('#2a1a10'); ctx.fillRect(Math.round(hx - 4), Math.round(hy - 3), 8, 1);
  limb(ctx, hx, hy, ...J('fk'), 4, c(F.pants)); limb(ctx, ...J('fk'), ...J('ff'), 4, c(F.pants));
  limb(ctx, ...J('ff'), J('ff')[0] + 3 * face, J('ff')[1], 3, c('#2a1a10'));
  // testa
  ctx.fillStyle = c(F.skin); ctx.fillRect(Math.round(dx - 4), Math.round(dy - 5), 8, 8);
  ctx.fillStyle = c(F.hair); ctx.fillRect(Math.round(dx - 4), Math.round(dy - 6), 8, 3); ctx.fillRect(Math.round(dx - 4 - (face > 0 ? 1 : -6)), Math.round(dy - 4), 2, 4);
  ctx.fillStyle = c(F.band); ctx.fillRect(Math.round(dx - 4), Math.round(dy - 3), 8, 1); ctx.fillRect(Math.round(dx - 4 - 3 * face + (face > 0 ? 0 : 7)), Math.round(dy - 3 + (pose === 'hit' ? -1 : 1)), 3, 1);
  if (pose !== 'ko') { ctx.fillStyle = '#1a1a2e'; ctx.fillRect(Math.round(dx + 1 * face + (face > 0 ? 0 : -1)), Math.round(dy - 1), 1, 2); }
  limb(ctx, cx, cy + 2, ...J('fe'), 3, c(F.top)); limb(ctx, ...J('fe'), ...J('fh'), 3, c(F.skin));
  ctx.fillStyle = c(F.skin); const [fx, fy] = J('fh'); ctx.fillRect(Math.round(fx - 2), Math.round(fy - 2), 4, 4);
}
function shade(hex, k) { const n = parseInt(hex.slice(1), 16); const f = (v) => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }

export default {
  id: 'rissa', name: 'Rissa in Piazza', color: '#ff4d6d', w: 192, h: 144, brand: 'RISSA IN PIAZZA',
  buttons: { a: 'PUGNO', b: 'CALCIO' },
  help: ['A PUGNO   B CALCIO', 'SU SALTA', 'INDIETRO PARA', 'GIU + A COLPO DI BORA'],
  drawTitle(ctx, cab) {
    const f = Math.floor(cab.frame / 20) % 2;
    drawFighter(ctx, { look: FIGHTERS[0] }, f ? 'idle0' : 'punch', 16, 140, 1);
    drawFighter(ctx, { look: FIGHTERS[4] }, f ? 'block' : 'idle1', 176, 140, -1);
  },
  create(cab) {
    const { w, h } = cab;
    let stage = 1, score = 0, round, wins, p, e, timer, timerF, state, stT, sparks, balls, combo, comboT, banner, bannerT, perfect;
    const mk = (look, x, face) => ({ look, x, y: 0, vy: 0, face, hp: 100, move: null, mt: 0, stun: 0, block: false, cd: 0, walk: 0, hitFlash: 0, ai: { t: 0, plan: null } });
    function newMatch() { wins = [0, 0]; round = 0; newRound(); }
    function newRound() {
      round++; p = mk(FIGHTERS[0], 60, 1); e = mk(FIGHTERS[stage], 132, -1);
      timer = 60; timerF = 0; state = 'intro'; stT = 0; sparks = []; balls = []; combo = 0; comboT = 0; perfect = true;
      banner = `ROUND ${round}`; bannerT = 70;
    }
    newMatch();
    const say = (s, t = 70) => { banner = s; bannerT = t; };
    function startMove(f, k) { if (f.move || f.stun || f.hp <= 0) return; f.move = k; f.mt = 0; if (k === 'special') f.cd = 120; }
    function hurt(att, def, mv, dmg, px) {
      const blocked = def.block && def.y === 0 && !def.move;
      const d = Math.round((blocked ? 1 : dmg) * att.look.power);
      def.hp = Math.max(0, def.hp - d); def.hitFlash = 4;
      def.stun = blocked ? 6 : 14; def.move = null;
      def.x += (mv?.push || 2) * att.face * (blocked ? 0.6 : 1.6);
      for (let i = 0; i < (blocked ? 4 : 9); i++) sparks.push({ x: px, y: GROUND - (mv?.hy || 26), vx: (Math.random() - 0.3) * 2.5 * att.face, vy: (Math.random() - 0.5) * 2.5, l: 12 + Math.random() * 8, c: blocked ? '#9ff' : i % 2 ? '#ffd23f' : '#fff' });
      if (blocked) { sfx.turn(); return; }
      sfx.hit(); cab.shake = dmg > 8 ? 4 : 2;
      if (att === p) { score += d * 10; combo++; comboT = 50; if (combo >= 3) score += combo * 20; }
      else { perfect = false; combo = 0; }
      if (def.hp <= 0) { state = 'ko'; stT = 0; sfx.boom(); cab.shake = 8; say('K.O.!', 120); def.vy = 2; }
    }
    function updateFighter(f, o, inp) {
      f.face = o.x > f.x ? 1 : -1;
      if (f.hitFlash) f.hitFlash--;
      if (f.cd) f.cd--;
      // gravità
      if (f.y > 0 || f.vy) { f.y += f.vy; f.vy -= 0.28; if (f.y <= 0) { f.y = 0; f.vy = 0; if (f.move === 'jkick') f.move = null; } }
      if (f.stun) { f.stun--; f.block = false; return; }
      if (f.hp <= 0) return;
      if (f.move) {
        const m = MOVES[f.move]; f.mt++;
        if (f.move === 'special' && f.mt === m.start) { balls.push({ x: f.x + 16 * f.face, y: GROUND - 28, vx: 2.3 * f.face, owner: f, t: 0 }); sfx.power(); }
        if (m.dmg && f.mt >= m.start && f.mt < m.start + m.active && !f.hitDone) {
          const tipX = f.x + m.reach * f.face, oy = o.y;
          const inX = f.face > 0 ? tipX >= o.x - 6 && f.x < o.x + 4 : tipX <= o.x + 6 && f.x > o.x - 4;
          const inY = f.move === 'jkick' ? Math.abs(f.y - oy) < 30 : oy < m.hy;
          if (inX && inY && o.hp > 0) { f.hitDone = true; hurt(f, o, m, m.dmg, o.x - 4 * f.face); }
        }
        if (f.mt >= m.start + m.active + m.rec && f.move !== 'jkick') { f.move = null; f.hitDone = false; }
        if (f.move === 'jkick' && f.y === 0) { f.move = null; f.hitDone = false; }
        return;
      }
      f.hitDone = false;
      const back = f.face > 0 ? inp.left : inp.right, fwd = f.face > 0 ? inp.right : inp.left;
      f.block = !!back && f.y === 0;
      if (f.y === 0) {
        const sp = f.look.speed * (back ? 0.7 : 1);
        if (fwd) { f.x += sp * f.face; f.walk += 0.15; } else if (back) { f.x -= sp * f.face; f.walk += 0.12; }
        if (inp.up) { f.vy = 5.2; f.y = 0.1; sfx.jump(); }
        if (inp.down && inp.a && !f.cd) startMove(f, 'special');
        else if (inp.a) { startMove(f, 'punch'); sfx.shoot(); }
        else if (inp.b) { startMove(f, 'kick'); sfx.jump(); }
      } else if (inp.a || inp.b) { startMove(f, 'jkick'); }
      if (f.y > 0 && (fwd || back)) f.x += (fwd ? 1 : -0.6) * f.face * 1.2;
    }
    // il computer: si avvicina, colpisce, para, salta e tira la bora
    function cpu() {
      const k = e.look.ai, d = Math.abs(p.x - e.x), a = e.ai, inp = { left: 0, right: 0, up: 0, down: 0, a: 0, b: 0 };
      const toward = p.x > e.x ? 'right' : 'left', away = toward === 'right' ? 'left' : 'right';
      if (--a.t <= 0) {
        a.t = 8 + Math.floor(Math.random() * 14);
        const r = Math.random();
        const threat = p.move && ['punch', 'kick', 'jkick'].includes(p.move) && d < 30;
        if (threat && r < k * 0.9) a.plan = 'block';
        else if (d > 60 && !e.cd && r < k * 0.5 && stage > 1) a.plan = 'special';
        else if (d > 24) a.plan = r < 0.85 ? 'approach' : r < 0.85 + k * 0.1 ? 'jumpin' : 'wait';
        else a.plan = r < k ? (Math.random() < 0.55 ? 'punch' : 'kick') : r < k + 0.2 ? 'back' : 'wait';
      }
      const bl = balls.some((b) => b.owner === p && Math.abs(b.x - e.x) < 40);
      if (bl && Math.random() < k) { inp[away] = 1; if (Math.random() < 0.3 * k) inp.up = 1; return inp; }
      switch (a.plan) {
        case 'approach': inp[toward] = 1; break;
        case 'back': inp[away] = 1; break;
        case 'block': inp[away] = 1; break;
        case 'jumpin': inp[toward] = 1; inp.up = 1; a.plan = 'air'; break;
        case 'air': inp[toward] = 1; if (e.y > 10 && d < 30) inp.b = 1; break;
        case 'punch': inp.a = 1; a.plan = 'wait'; break;
        case 'kick': inp.b = 1; a.plan = 'wait'; break;
        case 'special': inp.down = 1; inp.a = 1; a.plan = 'wait'; break;
      }
      return inp;
    }
    return {
      step(inp) {
        sparks.forEach((s) => { s.x += s.vx; s.y += s.vy; s.l--; }); sparks = sparks.filter((s) => s.l > 0);
        if (bannerT) bannerT--;
        if (comboT && !--comboT) combo = 0;
        if (state === 'intro') { if (++stT === 60) { state = 'fight'; say('VIA!', 40); sfx.start(); } return; }
        if (state === 'ko' || state === 'time') {
          const loser = p.hp <= 0 || (state === 'time' && p.hp < e.hp) ? p : e;
          if (loser.y > 0 || loser.vy) { loser.y += loser.vy; loser.vy -= 0.28; if (loser.y <= 0) { loser.y = 0; loser.vy = 0; } }
          if (++stT === 100) {
            const pw = loser === e;
            wins[pw ? 0 : 1]++;
            if (pw) { score += timer * 20 + (perfect ? 1000 : 0); if (perfect) say('PERFETTO! +1000', 90); else say('HAI VINTO IL ROUND', 90); }
            else say(`VINCE ${e.look.name}`, 90);
          }
          if (stT === 200) {
            if (wins[0] === 2) {
              score += 500 * stage; stage++;
              if (stage >= FIGHTERS.length) { state = 'end'; say('CAMPIONE DELLA PIAZZA!', 999); sfx.power(); stT = 0; return; }
              say(`PROSSIMO: ${FIGHTERS[stage].name}`, 90); sfx.coin(); newMatch();
            } else if (wins[1] === 2) { state = 'end'; stT = 0; }
            else newRound();
          }
          return;
        }
        if (state === 'end') { if (++stT === 140) cab.gameOver(score, stage >= FIGHTERS.length ? 'campione!' : `avversario ${stage}`); return; }
        // combattimento
        if (++timerF >= 60) { timerF = 0; timer--; if (timer <= 0) { state = 'time'; stT = 0; say('TEMPO!', 90); if (p.hp === e.hp) e.hp--; return; } }
        updateFighter(p, e, { left: inp.held.left, right: inp.held.right, up: inp.hit('up'), down: inp.held.down, a: inp.hit('a'), b: inp.hit('b') });
        updateFighter(e, p, cpu());
        // spingi via se troppo vicini
        const gap = 14;
        if (Math.abs(p.x - e.x) < gap && p.y < 20 && e.y < 20) { const push = (gap - Math.abs(p.x - e.x)) / 2, s = p.x < e.x ? -1 : 1; p.x += push * s; e.x -= push * s; }
        p.x = Math.max(12, Math.min(w - 12, p.x)); e.x = Math.max(12, Math.min(w - 12, e.x));
        // palle di vento
        balls.forEach((b) => {
          b.x += b.vx; b.t++;
          const o = b.owner === p ? e : p;
          if (Math.abs(b.x - o.x) < 8 && o.y < 22 && o.hp > 0) { b.dead = true; hurt(b.owner, o, { push: 3, hy: 28 }, 12, b.x); }
          if (b.x < -10 || b.x > w + 10) b.dead = true;
        });
        balls = balls.filter((b) => !b.dead);
      },
      draw(ctx) {
        // piazza sul mare: cielo, palazzi, molo, folla
        const g = ['#ff9f6b', '#ffb98a', '#ffd3a8', '#ffe8c8'];
        g.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(0, i * 12, w, 12); });
        ctx.fillStyle = '#ffe9a8'; ctx.fillRect(150, 18, 12, 12); ctx.fillStyle = '#fff3c8'; ctx.fillRect(152, 20, 8, 8);
        ctx.fillStyle = '#4a7ab0'; ctx.fillRect(0, 48, w, 34);
        ctx.fillStyle = '#7ab0d8'; for (let x = (cab.frame >> 2) % 8; x < w; x += 8) ctx.fillRect(x, 54 + ((x >> 3) % 3) * 4, 3, 1);
        const fac = [['#e8d8b8', 34], ['#d8c8a8', 40], ['#f0e0c0', 30], ['#e0c8a0', 44], ['#e8d0b0', 36]];
        let bx = -6;
        for (let i = 0; i < 8; i++) {
          const [col, hh] = fac[i % 5], bw = 24 + (i % 3) * 6;
          if (i === 3 || i === 4) { ctx.fillStyle = '#8a7a64'; ctx.fillRect(bx, 74, bw, 6); ctx.fillStyle = '#6a5a48'; for (let k = bx + 2; k < bx + bw; k += 8) ctx.fillRect(k, 72, 2, 4); bx += bw; continue; }
          ctx.fillStyle = col; ctx.fillRect(bx, 70 - hh + 10, bw, hh + 10);
          ctx.fillStyle = shade('#a08060', 1); ctx.fillRect(bx, 70 - hh + 8, bw, 2);
          ctx.fillStyle = '#5a6a8a'; for (let wy = 70 - hh + 14; wy < 74; wy += 9) for (let wx = bx + 3; wx < bx + bw - 3; wx += 6) ctx.fillRect(wx, wy, 3, 5);
          bx += bw;
        }
        ctx.fillStyle = '#b8a890'; ctx.fillRect(0, 80, w, GROUND - 80 + 2);
        ctx.fillStyle = '#a89880'; for (let y = 84; y < GROUND; y += 6) for (let x = (y / 6) % 2 ? 0 : 6; x < w; x += 12) ctx.fillRect(x, y, 10, 1);
        ctx.fillStyle = '#8a7a64'; ctx.fillRect(0, GROUND + 2, w, h - GROUND);
        // fighters
        const pose = (f) => {
          if (f.hp <= 0 && (state === 'ko' || state === 'time' || state === 'end')) return f.y > 0 ? 'hit' : 'ko';
          if ((state === 'ko' || state === 'time' || state === 'end') && f.hp > 0 && stT > 30) return 'win';
          if (f.stun) return f.block ? 'block' : 'hit';
          if (f.move) { const m = MOVES[f.move]; if (f.mt < m.start && f.move !== 'jkick') return f.move === 'kick' ? 'wind' : f.move === 'special' ? 'wind' : 'idle0'; return m.pose; }
          if (f.y > 0) return 'jump';
          if (f.block) return 'block';
          if (f.walk && (cab.frame % 16 < 8)) return Math.floor(f.walk) % 2 ? 'walk0' : 'walk1';
          return Math.floor(cab.frame / 24) % 2 ? 'idle0' : 'idle1';
        };
        if (state === 'time' && p.hp > e.hp) e.hp = Math.min(e.hp, e.hp);
        for (const f of [e, p]) drawFighter(ctx, f, pose(f), Math.round(f.x), GROUND - Math.round(f.y), f.face, f.hitFlash > 0);
        p.walk = 0; e.walk = 0;
        for (const b of balls) {
          const r = 4 + (b.t % 6 < 3 ? 1 : 0);
          ctx.fillStyle = '#bff4ff'; ctx.fillRect(Math.round(b.x - r), Math.round(b.y - r), r * 2, r * 2);
          ctx.fillStyle = '#3fd0ff'; ctx.fillRect(Math.round(b.x - r + 2), Math.round(b.y - r + 2), r * 2 - 4, r * 2 - 4);
          ctx.fillStyle = 'rgba(191,244,255,.6)'; for (let i = 1; i < 4; i++) ctx.fillRect(Math.round(b.x - b.vx * i * 3), Math.round(b.y - 2 + (i % 2) * 3), 3, 1);
        }
        for (const s of sparks) { ctx.fillStyle = s.c; ctx.fillRect(Math.round(s.x), Math.round(s.y), 2, 2); }
        // folla in primo piano
        for (let i = 0; i < 14; i++) {
          const x = i * 14 + 2, jump = (state === 'ko' || combo > 2) && (i + (cab.frame >> 3)) % 3 === 0 ? 2 : 0;
          ctx.fillStyle = ['#3a3a5a', '#5a3a3a', '#3a5a4a'][i % 3]; ctx.fillRect(x, h - 8 - jump, 10, 8 + jump);
          ctx.fillStyle = ['#f6c79a', '#c98d5f', '#e8b48a'][i % 3]; ctx.fillRect(x + 2, h - 14 - jump, 6, 6);
        }
        // barre dell'energia
        const bar = (x, f, right) => {
          ctx.fillStyle = '#000'; ctx.fillRect(x - 1, 5, 72, 8); ctx.fillStyle = '#7a1a2a'; ctx.fillRect(x, 6, 70, 6);
          const wv = Math.round((f.hp / 100) * 70); ctx.fillStyle = f.hp > 30 ? '#ffd23f' : '#ff4d6d'; ctx.fillRect(right ? x + 70 - wv : x, 6, wv, 6);
          ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fillRect(right ? x + 70 - wv : x, 6, wv, 1);
          txt(ctx, f.look.name, right ? x + 70 : x, 15, { size: 5, a: right ? 'right' : 'left' });
          const ww = f === p ? wins[0] : wins[1]; for (let i = 0; i < ww; i++) { ctx.fillStyle = '#ffd23f'; ctx.fillRect(right ? x + 64 - i * 7 : x + i * 7 + 1, 23, 5, 5); }
        };
        bar(6, p, false); bar(w - 76, e, true);
        txt(ctx, String(Math.max(0, timer)).padStart(2, '0'), w / 2, 4, { a: 'center', size: 10, c: timer < 10 ? '#ff4d6d' : '#fff' });
        txt(ctx, String(score).padStart(6, '0'), w / 2, 17, { a: 'center', size: 5, c: '#ffd23f' });
        if (combo >= 2) txt(ctx, `${combo} COLPI!`, 8, 34, { size: 6, c: '#ffd23f' });
        if (p.cd) { ctx.fillStyle = '#000'; ctx.fillRect(6, 30 + (combo >= 2 ? 10 : 0), 30, 3); ctx.fillStyle = '#3fd0ff'; ctx.fillRect(6, 30 + (combo >= 2 ? 10 : 0), 30 - p.cd / 4, 3); }
        if (state === 'intro') { txt(ctx, `${e.look.name}`, w / 2, 40, { a: 'center', size: 10, c: '#fff' }); txt(ctx, e.look.title, w / 2, 54, { a: 'center', size: 6, c: '#ffd23f' }); txt(ctx, `AVVERSARIO ${stage} DI 4`, w / 2, 66, { a: 'center', size: 5, c: '#cfd3ff' }); }
        if (bannerT && state !== 'intro') txt(ctx, banner, w / 2, 50, { a: 'center', size: banner.length > 14 ? 7 : 12, c: '#fff' });
        else if (bannerT) txt(ctx, banner, w / 2, 84, { a: 'center', size: 8, c: '#ff4d6d' });
      },
    };
  },
};

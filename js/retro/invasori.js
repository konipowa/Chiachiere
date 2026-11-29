// 👾 Invasori: la tua navicella contro le file di omini spaziali.
import { txt, sfx, spr, draw } from './core.js';

const P = { g: '#4cd964', p: '#ff6bd6', c: '#3fd0ff', y: '#ffd23f', w: '#ffffff', r: '#ff4d6d', o: '#ff9f3f', k: '#1a1a2e' };
// tre tipi di omini, due pose ciascuno
const ALIENS = [
  // omino col casco a bolla
  { pts: 30, col: { x: P.p, e: P.k, h: '#bff4ff' }, f: [['..hhhh..', '.h.xx.h.', '.hxexexh', '..hhhh..', 'x.xxxx.x', '.xxxxxx.', '..x..x..', '.xx..xx.'], ['..hhhh..', '.h.xx.h.', '.hxexexh', '..hhhh..', '..xxxx..', 'xxxxxxxx', '..x..x..', '..x..x..']] },
  // ciclope con l'antenna
  { pts: 20, col: { x: P.c, e: P.k, w: '#fff', a: P.y }, f: [['.....a.....', '.....x.....', '...xxxxx...', '..xxwwwxx..', '.xxxwewxxx.', 'x.xxxxxxx.x', 'x..x...x..x', '...xx.xx...'], ['.....a.....', '.....x.....', '...xxxxx...', '..xxwwwxx..', '.xxxwewxxx.', '.xxxxxxxxx.', '...x...x...', '..xx...xx..']] },
  // omino col cappellone
  { pts: 10, col: { x: P.g, e: P.k, c: P.o }, f: [['....cccc....', '...cccccc...', 'cccccccccccc', '...xxxxxx...', '...xexxex...', '.x.xxxxxx.x.', '..xxxxxxxx..', '...x....x...'], ['....cccc....', '...cccccc...', 'cccccccccccc', '...xxxxxx...', '...xexxex...', 'x..xxxxxx..x', '.xxxxxxxxxx.', '..x......x..']] },
];
const SHIP = spr(['.....w.....', '....www....', '....wcw....', '.c.wwwww.c.', '.cwwwwwwwc.', 'wwwwrwrwwww', 'wwwwwwwwwww', 'ww.ooooo.ww'], { w: '#e8f4ff', c: P.c, r: P.r, o: P.o });
const UFO = spr(['.....rrrrrr.....', '...rrrrrrrrrr...', '..rrrrrrrrrrrr..', '.rr.rr.rr.rr.rr.', 'rrrrrrrrrrrrrrrr', '..rrr..rr..rrr..', '...r........r...'], { r: P.r });
const alienSpr = (t, fr) => spr(ALIENS[t].f[fr].map((r) => r.replace(/e/g, 'e')), ALIENS[t].col);

export default {
  id: 'invasori', name: 'Invasori', color: '#4cd964', w: 160, h: 220, brand: 'INVASORI',
  buttons: { a: 'SPARA', b: 'SPARA' },
  help: ['<> MUOVI LA NAVE', 'A SPARA', 'NON FARLI ARRIVARE!'],
  drawTitle(ctx, cab) {
    const fr = Math.floor(cab.frame / 30) % 2;
    [0, 1, 2].forEach((t, i) => { const s = alienSpr(t, fr); draw(ctx, s, 40 + i * 34 - s.width / 2 + 4, 92); txt(ctx, ALIENS[t].pts, 44 + i * 34, 104, { a: 'center', size: 5, c: '#8890c0' }); });
    draw(ctx, UFO, 128, 58 + Math.sin(cab.frame / 20) * 3);
  },
  create(cab) {
    const { w, h } = cab;
    let score = 0, lives = 3, wave = 0, ship, bullet, bombs, aliens, dir, stepT, frame2, ufo, ufoT, parts, shields, dead, deadT, waveT, extra = false, beat = 0;
    const stars = Array.from({ length: 50 }, (_, i) => ({ x: (i * 71) % w, y: (i * 37) % h, s: 0.15 + (i % 4) * 0.12 }));
    function newWave() {
      wave++; aliens = [];
      const top = 34 + Math.min(wave - 1, 5) * 6;
      for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c++) aliens.push({ t: r === 0 ? 0 : r < 3 ? 1 : 2, x: 14 + c * 16, y: top + r * 13, alive: true });
      dir = 1; stepT = 0; frame2 = 0; bombs = []; bullet = null; waveT = 90;
      shields = [];
      for (let s = 0; s < 4; s++) {
        const sx = 14 + s * 38;
        for (let y = 0; y < 8; y++) for (let x = 0; x < 11; x++) {
          if ((y === 0 && (x < 2 || x > 8)) || (y > 5 && x > 2 && x < 8)) continue;
          shields.push({ x: sx + x * 2, y: 172 + y * 2 });
        }
      }
    }
    function reset() { ship = { x: w / 2 - 5, inv: 0 }; parts = []; ufo = null; ufoT = 600; dead = false; deadT = 0; }
    reset(); newWave();
    const boom = (x, y, col, n = 10) => { for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - 0.5) * 3, vy: (Math.random() - 0.5) * 3, l: 20 + Math.random() * 15, c: col }); };
    const hitShield = (x, y, wd, hh) => {
      const i = shields.findIndex((s) => x < s.x + 2 && x + wd > s.x && y < s.y + 2 && y + hh > s.y);
      if (i < 0) return false;
      const s = shields[i]; shields = shields.filter((o) => Math.abs(o.x - s.x) > 2 || Math.abs(o.y - s.y) > 2 || Math.random() < 0.4);
      return true;
    };
    return {
      step(inp) {
        for (const s of stars) { s.y += s.s; if (s.y > h) s.y = 0; }
        parts.forEach((p) => { p.x += p.vx; p.y += p.vy; p.l--; }); parts = parts.filter((p) => p.l > 0);
        if (dead) {
          if (++deadT > 90) { if (lives <= 0) { cab.gameOver(score, `ondata ${wave}`); dead = 'over'; } else { dead = false; ship.inv = 90; bombs = []; } }
          return;
        }
        if (waveT > 0) { waveT--; }
        // nave
        if (inp.held.left) ship.x -= 1.6; if (inp.held.right) ship.x += 1.6;
        ship.x = Math.max(2, Math.min(w - 13, ship.x)); if (ship.inv) ship.inv--;
        if ((inp.hit('a') || inp.hit('b')) && !bullet && waveT < 60) { bullet = { x: ship.x + 5, y: 188 }; sfx.shoot(); }
        if (bullet) {
          bullet.y -= 4.5;
          if (bullet.y < 14) bullet = null;
          else if (hitShield(bullet.x, bullet.y, 1, 4)) bullet = null;
          else {
            for (const a of aliens) {
              if (!a.alive) continue;
              const sw = alienSpr(a.t, 0).width;
              if (bullet.x >= a.x && bullet.x <= a.x + sw && bullet.y <= a.y + 8 && bullet.y + 4 >= a.y) {
                a.alive = false; bullet = null; score += ALIENS[a.t].pts * (1 + Math.floor((wave - 1) / 3)); sfx.hit();
                boom(a.x + sw / 2, a.y + 4, ALIENS[a.t].col.x); break;
              }
            }
            if (bullet && ufo && bullet.x > ufo.x && bullet.x < ufo.x + 16 && bullet.y < ufo.y + 7) {
              const pts = [50, 100, 150, 300][Math.floor(Math.random() * 4)];
              score += pts; parts.push({ x: ufo.x, y: ufo.y, vx: 0, vy: -0.2, l: 60, txt: pts, c: P.y }); boom(ufo.x + 8, ufo.y + 3, P.r, 18);
              ufo = null; bullet = null; sfx.coin(); cab.shake = 3;
            }
          }
        }
        if (!extra && score >= 1500) { extra = true; lives++; sfx.power(); }
        const alive = aliens.filter((a) => a.alive);
        if (!alive.length) { score += 100 * wave; sfx.power(); newWave(); return; }
        // marcia: più sono pochi, più vanno veloci
        const interval = Math.max(2, Math.floor(alive.length * 0.75) - wave);
        if (++stepT >= interval && waveT < 60) {
          stepT = 0; frame2 ^= 1; beat = (beat + 1) % 4;
          sfx.move();
          const minX = Math.min(...alive.map((a) => a.x)), maxX = Math.max(...alive.map((a) => a.x + 12));
          if ((dir > 0 && maxX + 3 > w - 2) || (dir < 0 && minX - 3 < 2)) { dir = -dir; alive.forEach((a) => (a.y += 6)); }
          else alive.forEach((a) => (a.x += dir * 3));
          for (const a of alive) for (let i = shields.length - 1; i >= 0; i--) { const s = shields[i]; if (s.x >= a.x && s.x <= a.x + 12 && s.y >= a.y && s.y <= a.y + 8) shields.splice(i, 1); }
          if (Math.max(...alive.map((a) => a.y)) + 8 >= 186) { lives = 0; dead = true; deadT = 0; boom(ship.x + 5, 192, P.w, 30); sfx.boom(); cab.shake = 8; return; }
        }
        // bombe degli omini
        const rate = Math.max(18, 70 - wave * 8);
        if (waveT < 60 && Math.random() < 1 / rate && bombs.length < 2 + Math.floor(wave / 2)) {
          const cols = {}; for (const a of alive) if (!cols[a.x] || cols[a.x].y < a.y) cols[a.x] = a;
          const list = Object.values(cols); const near = list.sort((a, b) => Math.abs(a.x - ship.x) - Math.abs(b.x - ship.x));
          const a = Math.random() < 0.5 ? near[0] : list[Math.floor(Math.random() * list.length)];
          bombs.push({ x: a.x + 5, y: a.y + 8, k: Math.random() < 0.5 ? 0 : 1, v: 1.2 + Math.min(1.3, wave * 0.15) });
        }
        bombs.forEach((b) => (b.y += b.v));
        bombs = bombs.filter((b) => {
          if (b.y > 200) return false;
          if (hitShield(b.x, b.y, 2, 5)) return false;
          if (bullet && Math.abs(bullet.x - b.x) < 3 && Math.abs(bullet.y - b.y) < 5) { bullet = null; boom(b.x, b.y, P.y, 5); return false; }
          if (!ship.inv && b.x + 2 > ship.x && b.x < ship.x + 11 && b.y + 5 > 186 && b.y < 194) {
            lives--; dead = true; deadT = 0; boom(ship.x + 5, 190, P.c, 30); sfx.boom(); cab.shake = 7; return false;
          }
          return true;
        });
        // disco volante bonus
        if (!ufo && --ufoT <= 0) { ufo = { x: Math.random() < 0.5 ? -16 : w, y: 20, v: 0 }; ufo.v = ufo.x < 0 ? 0.8 : -0.8; ufoT = 900 + Math.random() * 600; }
        if (ufo) { ufo.x += ufo.v; if (cab.frame % 8 === 0) cab.sfx.turn(); if (ufo.x < -20 || ufo.x > w + 4) ufo = null; }
      },
      draw(ctx) {
        ctx.fillStyle = '#05050f'; ctx.fillRect(0, 0, w, h);
        for (const s of stars) { ctx.fillStyle = s.s > 0.4 ? '#aab' : '#334'; ctx.fillRect(s.x | 0, s.y | 0, 1, 1); }
        txt(ctx, String(score).padStart(6, '0'), 4, 4, { size: 6, c: '#ffd23f' });
        txt(ctx, `ONDA ${wave}`, w - 4, 4, { size: 6, a: 'right', c: '#4cd964' });
        for (const a of aliens) if (a.alive) draw(ctx, alienSpr(a.t, frame2), a.x, a.y);
        if (ufo) draw(ctx, UFO, ufo.x, ufo.y);
        ctx.fillStyle = '#4cd964'; for (const s of shields) ctx.fillRect(s.x, s.y, 2, 2);
        if (!dead && !(ship.inv && Math.floor(ship.inv / 4) % 2)) draw(ctx, SHIP, ship.x, 186);
        if (bullet) { ctx.fillStyle = '#fff'; ctx.fillRect(bullet.x, bullet.y, 1, 4); }
        for (const b of bombs) { ctx.fillStyle = b.k ? P.r : P.y; const o = Math.floor(b.y / 3) % 2; ctx.fillRect(b.x + o, b.y, 1, 2); ctx.fillRect(b.x + 1 - o, b.y + 2, 1, 2); ctx.fillRect(b.x + o, b.y + 4, 1, 1); }
        for (const p of parts) { if (p.txt) txt(ctx, p.txt, p.x, p.y, { size: 6, c: p.c }); else { ctx.fillStyle = p.c; ctx.fillRect(p.x | 0, p.y | 0, 1, 1); } }
        ctx.fillStyle = '#4cd964'; ctx.fillRect(0, 202, w, 1);
        for (let i = 0; i < Math.min(lives, 6); i++) ctx.drawImage(SHIP, 4 + i * 14, 207);
        if (waveT > 0 && Math.floor(waveT / 10) % 2) txt(ctx, `ONDATA ${wave}`, w / 2, 130, { a: 'center', size: 8, c: '#fff' });
      },
    };
  },
};

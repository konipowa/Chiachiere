// 🕹️ Retrò Chiacchiere: la sala giochi. Menu con i 4 giochi e i record di ognuno.
import { setDeps, loadFont, cabinet, topScores, sfx } from './core.js';
import blocchi from './blocchi.js';
import invasori from './invasori.js';
import capitano from './capitano.js';
import rissa from './rissa.js';

const GAMES = [blocchi, invasori, capitano, rissa];

export async function startRetro(deps, { gioco } = {}) {
  setDeps(deps);
  await loadFont();
  const root = document.createElement('div');
  root.className = 'rt-root';
  document.body.append(root); document.body.style.overflow = 'hidden';
  const close = () => { root.remove(); document.body.style.overflow = ''; deps.onClose?.(); };
  let sel = 0, keyH = null;

  function menu() {
    root.className = 'rt-root rt-menu';
    root.innerHTML = `
      <div class="rt-top"><button class="rt-x" aria-label="Chiudi">✕</button><div></div><div></div></div>
      <div class="rt-marquee"><div class="rt-logo"><span>RETRÒ</span><b>CHIACCHIERE</b></div><div class="rt-sub">PER I NOSTALGICI</div></div>
      <div class="rt-list">${GAMES.map((g, i) => `
        <button class="rt-cart" data-i="${i}" style="--c:${g.color}">
          <canvas width="${g.w}" height="${g.h}"></canvas>
          <div class="rt-info"><b>${g.name.toUpperCase()}</b><span class="rt-rec" data-rec="${g.id}">RECORD ···</span></div>
          <span class="rt-go">▶</span>
        </button>`).join('')}</div>
      <div class="rt-coin">INSERISCI GETTONE</div>
      <div class="rt-foot">TOCCA UN GIOCO · OGNI RECORD CON LE TUE INIZIALI</div>`;
    root.querySelector('.rt-x').onclick = () => { removeEventListener('keydown', keyH); close(); };
    root.querySelectorAll('.rt-cart').forEach((b) => (b.onclick = () => play(+b.dataset.i)));
    // anteprime: la schermata del titolo di ogni gioco, ferma
    root.querySelectorAll('.rt-cart canvas').forEach((cv, i) => {
      const g = GAMES[i], ctx = cv.getContext('2d');
      ctx.fillStyle = '#0b0b1e'; ctx.fillRect(0, 0, g.w, g.h);
      try { g.drawTitle?.(ctx, { frame: 40 + i * 30, w: g.w, h: g.h }); } catch {}
    });
    GAMES.forEach(async (g) => {
      const el = root.querySelector(`[data-rec="${g.id}"]`);
      try {
        const [best] = await topScores(g.id, 1);
        if (el) el.textContent = best ? `RECORD ${best.initials} ${String(best.score).padStart(6, '0')}` : 'NESSUN RECORD';
      } catch { if (el) el.textContent = ''; }
    });
    const carts = [...root.querySelectorAll('.rt-cart')];
    const focus = () => carts.forEach((c, i) => c.classList.toggle('sel', i === sel));
    removeEventListener('keydown', keyH);
    keyH = (e) => {
      if (!root.classList.contains('rt-menu')) return;
      if (e.key === 'ArrowDown') { sel = (sel + 1) % GAMES.length; focus(); sfx.select(); }
      if (e.key === 'ArrowUp') { sel = (sel + GAMES.length - 1) % GAMES.length; focus(); sfx.select(); }
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'z') play(sel);
      if (e.key === 'Escape') { removeEventListener('keydown', keyH); close(); }
    };
    addEventListener('keydown', keyH);
    focus();
  }
  function play(i) {
    sel = i; sfx.coin();
    root.className = 'rt-root rt-play';
    cabinet(root, GAMES[i], { onExit: menu });
  }
  const start = GAMES.findIndex((g) => g.id === gioco);
  if (start >= 0) play(start); else menu();
}

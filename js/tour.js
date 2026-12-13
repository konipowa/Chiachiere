/* 🧭 Giro guidato: lo schermo si scurisce, resta acceso solo il pezzo da guardare (o da premere)
   e una nuvoletta spiega cosa fa. Serve per i nuovi e, più avanti, per mostrare i menu cambiati.

   Uso:  tour([{ dove: '[data-tab=chat]', testo: '…', premi: true }, …], { fine: () => {} })
   - dove:   selettore dell'elemento da accendere (se manca, la nuvoletta sta al centro)
   - premi:  true = si va avanti solo premendo il pezzo acceso (il resto dello schermo è bloccato)
   - prima:  funzione da fare prima del passo (es. cambiare scheda)
   DA FARE: usarlo per "Ecco cosa è cambiato" quando si rifanno i menu. */

const PAD = 6;
let aperto = null;

export function tourAperto() { return !!aperto; }

export function tour(passi, { fine } = {}) {
  if (aperto) aperto.chiudi(false);
  const root = document.createElement('div');
  root.className = 'tour';
  const blocchi = [0, 1, 2, 3].map(() => { const b = document.createElement('div'); b.className = 'tour-buio'; root.append(b); return b; });
  const anello = document.createElement('div'); anello.className = 'tour-anello'; root.append(anello);
  const nuvola = document.createElement('div'); nuvola.className = 'tour-nuvola'; nuvola.setAttribute('role', 'dialog'); root.append(nuvola);
  document.body.append(root);

  let i = -1, el = null, staccaPremi = null, timer = null;
  const stato = { chiudi };
  aperto = stato;

  function chiudi(finito) {
    clearInterval(timer); staccaPremi?.(); window.removeEventListener('resize', posiziona); window.removeEventListener('scroll', posiziona, true);
    root.remove(); if (aperto === stato) aperto = null;
    fine?.(finito);
  }

  function posiziona() {
    const W = innerWidth, H = innerHeight;
    if (!el || !el.isConnected) {
      // niente da accendere: tutto scuro, nuvoletta al centro
      Object.assign(blocchi[0].style, { left: '0', top: '0', width: W + 'px', height: H + 'px' });
      blocchi.slice(1).forEach((b) => (b.style.height = '0'));
      anello.style.display = 'none';
      nuvola.style.left = Math.max(12, (W - nuvola.offsetWidth) / 2) + 'px';
      nuvola.style.top = Math.max(12, (H - nuvola.offsetHeight) / 2) + 'px';
      nuvola.dataset.freccia = '';
      return;
    }
    const r = el.getBoundingClientRect();
    const x = Math.max(0, r.left - PAD), y = Math.max(0, r.top - PAD), x2 = Math.min(W, r.right + PAD), y2 = Math.min(H, r.bottom + PAD);
    // quattro pezzi di buio attorno al buco: il buco resta premibile, il resto no
    Object.assign(blocchi[0].style, { left: '0', top: '0', width: W + 'px', height: y + 'px' });
    Object.assign(blocchi[1].style, { left: '0', top: y2 + 'px', width: W + 'px', height: Math.max(0, H - y2) + 'px' });
    Object.assign(blocchi[2].style, { left: '0', top: y + 'px', width: x + 'px', height: (y2 - y) + 'px' });
    Object.assign(blocchi[3].style, { left: x2 + 'px', top: y + 'px', width: Math.max(0, W - x2) + 'px', height: (y2 - y) + 'px' });
    Object.assign(anello.style, { display: '', left: x + 'px', top: y + 'px', width: (x2 - x) + 'px', height: (y2 - y) + 'px' });
    // la nuvoletta va dove c'è più posto (sopra o sotto il pezzo acceso)
    const nh = nuvola.offsetHeight, nw = nuvola.offsetWidth;
    const sotto = H - y2 > y;
    nuvola.style.top = (sotto ? Math.min(H - nh - 12, y2 + 14) : Math.max(12, y - nh - 14)) + 'px';
    const cx = (x + x2) / 2;
    nuvola.style.left = Math.min(W - nw - 12, Math.max(12, cx - nw / 2)) + 'px';
    nuvola.dataset.freccia = sotto ? 'su' : 'giu';
    nuvola.style.setProperty('--fx', Math.min(nw - 22, Math.max(22, cx - parseFloat(nuvola.style.left))) + 'px');
  }

  function bottone(testo, cls, fn) { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = testo; b.onclick = fn; return b; }

  async function passo(n) {
    staccaPremi?.(); staccaPremi = null; clearInterval(timer);
    i = n;
    if (i >= passi.length) return chiudi(true);
    const p = passi[i];
    if (p.prima) { try { await p.prima(); } catch {} }
    // aspetta che il pezzo compaia (le schede si disegnano un attimo dopo)
    el = null;
    if (p.dove) {
      for (let t = 0; t < 25 && !el; t++) { el = document.querySelector(p.dove); if (!el || !el.getClientRects().length) { el = null; await new Promise((r) => setTimeout(r, 120)); } }
      if (!el) return passo(i + 1); // non c'è: si salta il passo
      const r = el.getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight) { el.scrollIntoView({ block: 'center' }); await new Promise((r2) => setTimeout(r2, 250)); }
    }
    const conta = document.createElement('div'); conta.className = 'tour-conta'; conta.textContent = `${i + 1} di ${passi.length}`;
    const testo = document.createElement('p'); testo.className = 'tour-testo'; testo.textContent = p.testo;
    const riga = document.createElement('div'); riga.className = 'tour-riga';
    riga.append(bottone('Salta', 'tour-salta', () => chiudi(false)));
    if (p.premi && el) {
      const dito = document.createElement('span'); dito.className = 'tour-dito'; dito.textContent = '👆 Toccalo';
      riga.append(dito);
      const premuto = () => setTimeout(() => passo(i + 1), 350);
      el.addEventListener('click', premuto, { once: true, capture: true });
      staccaPremi = () => el?.removeEventListener('click', premuto, { capture: true });
    } else riga.append(bottone(i === passi.length - 1 ? 'Fatto! 🎉' : 'Avanti ›', 'tour-avanti', () => passo(i + 1)));
    nuvola.replaceChildren(conta, testo, riga);
    root.classList.toggle('blocca-buco', !p.premi); // se non si deve premere, anche il buco non si tocca
    posiziona();
    // le cose si muovono (animazioni, tastiera): ricontrollo la posizione ogni tanto
    timer = setInterval(posiziona, 400);
  }

  window.addEventListener('resize', posiziona);
  window.addEventListener('scroll', posiziona, true);
  passo(0);
  return stato;
}

// ⏳ Schermate di caricamento di Chiacchiere (si comprano nel negozio con le gemme).
// Script normale (non modulo), caricato subito: mostra la skin scelta mentre l'app parte.
// Le più care hanno un minigioco. Tutto è salvato dal service worker, quindi funziona anche offline.
// API: Carica.pronto()  → l'app è pronta (se stai giocando compare "Entra", sennò sparisce)
//      Carica.apri(id)  → anteprima dal negozio (con ✕ per chiudere)
(function () {
  const SKIN = {
    logo:      { nome: 'Puzzle del logo', prezzo: 0,    gioco: 'puzzle',   bg: 'linear-gradient(160deg,#fff4ec,#ffe1d4)', scuro: false },
    arcobaleno:{ nome: 'Arcobaleno',      prezzo: 100,  gioco: null,       bg: 'linear-gradient(120deg,#ff9a9e,#fad0c4,#fbc2eb,#a6c1ee,#c2e9fb,#d4fc79)', scuro: false },
    bolle:     { nome: 'Bolle',           prezzo: 200,  gioco: 'bolle',    bg: 'linear-gradient(180deg,#7fd3f7,#2b7bd1)', scuro: true },
    notte:     { nome: 'Notte stellata',  prezzo: 300,  gioco: null,       bg: 'radial-gradient(circle at 70% 20%,#3a3f8f,#141634 70%)', scuro: true },
    bora:      { nome: 'Bora',            prezzo: 400,  gioco: null,       bg: 'linear-gradient(180deg,#bfe3ff,#e9f6ff 60%,#9fc9e8)', scuro: false },
    memory:    { nome: 'Memory',          prezzo: 600,  gioco: 'memory',   bg: 'linear-gradient(160deg,#ffd6a5,#ffadad)', scuro: false },
    serpente:  { nome: 'Serpente',        prezzo: 800,  gioco: 'serpente', bg: 'linear-gradient(160deg,#1f3b2c,#0f2219)', scuro: true },
    gabbiano:  { nome: 'Gabbiano',        prezzo: 1000, gioco: 'gabbiano', bg: 'linear-gradient(180deg,#8fd3ff,#d8f1ff 70%,#3b8fd1 70%,#1f5f99)', scuro: false },
  };
  const LOGO = '<svg viewBox="0 0 120 120"><defs><linearGradient id="clg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9a76"/><stop offset="1" stop-color="#ff5a7a"/></linearGradient></defs><rect width="120" height="120" rx="28" fill="url(#clg)"/><path d="M30 34h60a12 12 0 0 1 12 12v26a12 12 0 0 1-12 12H58l-18 14v-14H30a12 12 0 0 1-12-12V46a12 12 0 0 1 12-12z" fill="#fff"/><circle cx="44" cy="59" r="6" fill="#ff6f6f"/><circle cx="60" cy="59" r="6" fill="#ffb347"/><circle cx="76" cy="59" r="6" fill="#6cc3ff"/></svg>';
  const css = `
#carica{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;font-family:system-ui,-apple-system,sans-serif;overflow:hidden;transition:opacity .35s;touch-action:manipulation;user-select:none;-webkit-user-select:none;padding:calc(16px + env(safe-area-inset-top)) 16px calc(16px + env(safe-area-inset-bottom))}
#carica.via{opacity:0;pointer-events:none}
#carica .cr-t{font-weight:800;font-size:1.05rem;opacity:.85;text-align:center;z-index:2}
#carica.scuro{color:#fff}#carica:not(.scuro){color:#5a3b35}
#carica .cr-logo{width:96px;height:96px;z-index:2;animation:cr-respira 1.6s ease-in-out infinite;filter:drop-shadow(0 8px 18px rgba(0,0,0,.18))}
@keyframes cr-respira{50%{transform:scale(1.07) rotate(-3deg)}}
#carica .cr-dots span{display:inline-block;width:8px;height:8px;margin:0 3px;border-radius:50%;background:currentColor;opacity:.4;animation:cr-dot 1s infinite}
#carica .cr-dots span:nth-child(2){animation-delay:.15s}#carica .cr-dots span:nth-child(3){animation-delay:.3s}
@keyframes cr-dot{40%{opacity:1;transform:translateY(-6px)}}
#carica .cr-btn{z-index:3;border:0;border-radius:99px;padding:12px 22px;font:inherit;font-weight:900;font-size:1rem;background:#ff7a5c;color:#fff;box-shadow:0 6px 16px rgba(255,90,90,.35);animation:cr-pop .4s cubic-bezier(.2,1.6,.4,1)}
#carica .cr-x{position:absolute;top:calc(12px + env(safe-area-inset-top));right:14px;width:42px;height:42px;border-radius:14px;border:0;background:rgba(255,255,255,.75);font-size:1.1rem;font-weight:900;z-index:4}
#carica .cr-tend{position:absolute;right:12px;top:calc(12px + env(safe-area-inset-top));z-index:6;display:flex;flex-direction:column;align-items:flex-end;gap:8px;width:min(300px,84vw)}
#carica .cr-tend>button.cr-tb{width:40px;height:40px;border:0;border-radius:50%;padding:0;font:900 1.2rem/1 system-ui;letter-spacing:1px;background:rgba(255,255,255,.85);color:#2a2440;box-shadow:0 3px 10px rgba(0,0,0,.25);display:grid;place-items:center;transition:transform .25s,background .25s}
#carica .cr-tend.open>button.cr-tb{transform:rotate(90deg);background:#fff}
#carica .cr-tl{display:flex;flex-direction:column;gap:6px;width:100%;max-height:0;overflow:hidden;transition:max-height .4s ease;padding:2px}
#carica .cr-tend.open .cr-tl{max-height:75vh;overflow:auto}
#carica .cr-tlt{align-self:flex-end;font:800 .72rem system-ui;color:#fff;background:rgba(0,0,0,.5);padding:3px 10px;border-radius:99px;opacity:0;transform:translateY(-8px)}
#carica .cr-ti{display:flex;align-items:center;gap:10px;border:0;border-radius:14px;padding:8px 12px;font:800 .9rem system-ui;color:#fff;text-align:left;box-shadow:0 5px 14px rgba(0,0,0,.28);opacity:0;transform:translateY(-12px) scale(.96)}
#carica .cr-ti span{font-size:1.4rem}#carica .cr-ti small{display:block;font-weight:600;opacity:.85;font-size:.68rem}
#carica .cr-tend.open .cr-ti,#carica .cr-tend.open .cr-tlt{animation:cr-scala .35s cubic-bezier(.3,1.4,.5,1) forwards}
@keyframes cr-scala{to{opacity:1;transform:none}}
#carica .cr-ti.uni{background:rgba(255,255,255,.95)!important;color:#2a2440}
#carica .cr-off{z-index:3;background:rgba(0,0,0,.55);color:#fff;font-weight:800;font-size:.85rem;padding:7px 14px;border-radius:99px}
#carica .cr-guida{position:absolute;inset:0;z-index:20}
#carica .cr-buco{position:absolute;box-shadow:0 0 0 200vmax rgba(10,8,30,.78);outline:4px solid #ffd54a;transition:border-radius .2s;animation:cr-batte 1.1s ease-in-out infinite}
@keyframes cr-batte{50%{outline-width:8px;outline-color:#fff3b0}}
#carica .cr-nuv{position:absolute;left:20px;right:20px;margin:auto;max-width:340px;background:#fff;color:#2a2440;border-radius:20px;padding:16px 18px;box-shadow:0 14px 34px rgba(0,0,0,.35);text-align:center;font-size:1.05rem}
#carica .cr-nuv small{display:block;font-weight:800;color:#ff6a4d;margin-bottom:4px}#carica .cr-nuv b{font-size:1.15rem}#carica .cr-nuv p{margin:8px 0 0;font-weight:600;line-height:1.4}
#carica .cr-salta{position:absolute;left:14px;top:calc(14px + env(safe-area-inset-top));border:0;border-radius:99px;padding:10px 16px;background:rgba(255,255,255,.92);color:#2a2440;font:800 .92rem system-ui;box-shadow:0 4px 14px rgba(0,0,0,.3)}
#carica .cr-nuv.su{animation:cr-scuoti .4s}@keyframes cr-scuoti{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
@keyframes cr-pop{from{transform:scale(.5);opacity:0}}
#carica .cr-gioco{z-index:2;position:relative;display:flex;flex-direction:column;align-items:center}
#carica .cr-pz{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;width:min(66vw,260px);aspect-ratio:1}
#carica .cr-pz div{border-radius:10px;background-size:300% 300%;box-shadow:0 3px 8px rgba(0,0,0,.15);transition:transform .15s}
#carica .cr-pz div.sel{transform:scale(.9);outline:3px solid #fff;outline-offset:-3px}
#carica .cr-pz.fatto div{animation:cr-pop .4s both}
#carica .cr-mem{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;width:min(84vw,330px)}
#carica .cr-mem button{aspect-ratio:1;border:0;border-radius:14px;font-size:1.8rem;background:#fff;box-shadow:0 4px 0 rgba(0,0,0,.12);transition:transform .25s;transform-style:preserve-3d}
#carica .cr-mem button.giu{background:linear-gradient(135deg,#ff8f6b,#ff5a7a);color:transparent}
#carica .cr-mem button.ok{opacity:.55;transform:scale(.92)}
#carica canvas{border-radius:18px;box-shadow:0 8px 22px rgba(0,0,0,.25);touch-action:none}
#carica .cr-sc{z-index:2;font-weight:900;font-size:.9rem;opacity:.85}
#carica .cr-fx{position:absolute;inset:0;pointer-events:none;overflow:hidden}
#carica .cr-fx i{position:absolute;display:block}
.cr-bolla{border-radius:50%;background:radial-gradient(circle at 30% 30%,rgba(255,255,255,.9),rgba(255,255,255,.15) 40%,rgba(255,255,255,.08));border:1.5px solid rgba(255,255,255,.6);animation:cr-sale linear infinite;pointer-events:auto!important}
@keyframes cr-sale{from{transform:translateY(0)}to{transform:translateY(-120vh)}}
.cr-bolla.pop{animation:cr-scoppia .25s forwards!important}@keyframes cr-scoppia{to{transform:scale(1.8);opacity:0}}
.cr-stella{width:3px;height:3px;border-radius:50%;background:#fff;animation:cr-brilla 2s ease-in-out infinite}
@keyframes cr-brilla{50%{opacity:.2}}
.cr-cadente{width:90px;height:2px;background:linear-gradient(90deg,#fff,transparent);transform:rotate(-25deg);animation:cr-cade 3.5s linear infinite;opacity:0}
@keyframes cr-cade{0%{opacity:0;translate:0 0}5%{opacity:1}20%{opacity:0;translate:-260px 120px}100%{opacity:0}}
.cr-vento{height:2px;border-radius:2px;background:rgba(80,140,190,.45);animation:cr-vento 1.6s linear infinite}
@keyframes cr-vento{from{transform:translateX(110vw)}to{transform:translateX(-60vw)}}
.cr-aquilone{font-size:56px;animation:cr-vola 2.4s ease-in-out infinite;z-index:2}
@keyframes cr-vola{50%{transform:translate(18px,-14px) rotate(12deg)}}
#carica.arcobaleno{background-size:400% 400%!important;animation:cr-arc 6s ease infinite}
@keyframes cr-arc{50%{background-position:100% 50%}}
`;
  const vinti = (k) => +(localStorage.getItem('carica-rec-' + k) || 0);
  const salvaRec = (k, v) => { if (v > vinti(k)) localStorage.setItem('carica-rec-' + k, v); };
  let el = null, giocato = false, pronta = false, anteprima = false, stop = [];

  function skinScelta() { const s = localStorage.getItem('carica-skin'); return SKIN[s] ? s : 'logo'; }
  function mostra(id, opz = {}) {
    chiudi(true);
    if (!document.getElementById('carica-css')) { const st = document.createElement('style'); st.id = 'carica-css'; st.textContent = css; document.head.append(st); }
    const S = SKIN[id] || SKIN.logo; anteprima = !!opz.anteprima; giocato = false;
    el = document.createElement('div'); el.id = 'carica'; el.className = (S.scuro ? 'scuro ' : '') + id; el.style.background = S.bg;
    document.body.append(el);
    const fx = document.createElement('div'); fx.className = 'cr-fx'; el.append(fx);
    decor(id, fx);
    if (anteprima) { const x = document.createElement('button'); x.className = 'cr-x'; x.textContent = '✕'; x.onclick = () => chiudi(); el.append(x); }
    const t = document.createElement('div'); t.className = 'cr-t';
    if (S.gioco) { t.textContent = anteprima ? S.nome : 'Mentre carico, gioca!'; el.append(t); const g = document.createElement('div'); g.className = 'cr-gioco'; el.append(g); GIOCHI[S.gioco](g); }
    else { const l = document.createElement('div'); l.className = 'cr-logo'; l.innerHTML = LOGO; el.append(l); t.innerHTML = anteprima ? S.nome : 'Chiacchiere'; el.append(t); }
    const d = document.createElement('div'); d.className = 'cr-dots'; d.innerHTML = '<span></span><span></span><span></span>'; if (!anteprima) el.append(d);
    if (!navigator.onLine && !anteprima) { const o = document.createElement('div'); o.className = 'cr-off'; o.textContent = '📴 Sei offline: intanto gioca qui'; el.append(o); }
  }
  function chiudi(subito) {
    stop.forEach((f) => f()); stop = [];
    if (!el) return; const e = el; el = null;
    if (subito) e.remove(); else { e.classList.add('via'); setTimeout(() => e.remove(), 400); }
  }
  function entra() {
    if (!el || anteprima) return;
    el.querySelector('.cr-dots')?.remove();
    if (!el.querySelector('.cr-btn')) { const b = document.createElement('button'); b.className = 'cr-btn'; b.textContent = '✓ Pronto! Entra ▶'; b.onclick = () => { segnaEntrato(); chiudi(); }; el.append(b); }
  }
  const tocca = () => { giocato = true; };
  const segnaEntrato = () => { try { sessionStorage.setItem('entrato', '1'); } catch {} };
  const giaEntrato = () => { try { return sessionStorage.getItem('entrato') === '1'; } catch { return false; } };
  const daNotifica = /[?&](apri|invito|condividi)=/.test(location.search); // chi arriva da un link o una notifica va dritto lì

  // 🎓 giro obbligato la prima volta che hai un gioco offline (Kamy, 22 dic): tasto ⋯ → il tuo gioco → si gioca
  function guida(tend, bott, quale) {
    const r = document.createElement('div'); r.className = 'cr-guida';
    r.innerHTML = '<div class="cr-buco"></div><div class="cr-nuv"></div>'; el.append(r);
    const buco = r.firstChild, nuv = r.lastChild, tel = quale.dataset.k === 'un-telefono'; let meta = bott, vivo = true;
    if (tel) { const s = document.createElement('button'); s.className = 'cr-salta'; s.textContent = 'Salta ›'; s.onclick = (e) => { e.stopPropagation(); vivo = false; fatta(); r.remove(); segnaEntrato(); chiudi(); }; r.append(s); }
    const testo = (n, t, sotto) => { nuv.innerHTML = `<small>${n} di 2</small><b>${t}</b>${sotto ? `<p>${sotto}</p>` : ''}`; };
    const segui = () => { if (!vivo || !r.isConnected) return; const q = meta.getBoundingClientRect(), m = 7;
      Object.assign(buco.style, { left: q.left - m + 'px', top: q.top - m + 'px', width: q.width + m * 2 + 'px', height: q.height + m * 2 + 'px', borderRadius: meta === bott ? '50%' : '20px' });
      nuv.style.top = q.bottom + 26 + 'px'; requestAnimationFrame(segui); };
    const fatta = () => { try { localStorage.setItem(tel ? 'un-telefono-tutorial' : 'offline-tutorial', '1'); } catch {} };
    if (tel) testo(1, '🎁 Novità: giochi da tavolo gratis!', 'Si gioca in tanti con un telefono solo, anche senza internet. Tocca il cerchietto ⋯'); else testo(1, 'Qui ci sono i tuoi giochi senza internet', 'Tocca il cerchietto ⋯'); segui();
    r.onclick = (e) => { const q = meta.getBoundingClientRect(); if (e.clientX < q.left - 10 || e.clientX > q.right + 10 || e.clientY < q.top - 10 || e.clientY > q.bottom + 10) { nuv.classList.remove('su'); void nuv.offsetWidth; nuv.classList.add('su'); return; }
      navigator.vibrate?.(15);
      if (meta === bott) { tend.classList.add('open'); meta = quale; tel ? testo(2, 'Giochi da tavolo, un telefono per tutti', 'Undici giochi gratis, anche senza internet: scegli, metti i nomi e passatevi il telefono. Toccalo!') : testo(2, `Eccolo: ${quale.dataset.nome}!`, 'Toccalo e giochi, anche in aereo o senza giga. Lo ritrovi sempre qui quando apri Chiacchiere.'); setTimeout(() => quale.scrollIntoView({ block: 'nearest' }), 420); return; }
      vivo = false; fatta(); r.remove(); quale.click(); };
  }

  // ── decorazioni ──
  function decor(id, fx) {
    const r = (a, b) => a + Math.random() * (b - a);
    if (id === 'notte') {
      for (let i = 0; i < 60; i++) { const s = document.createElement('i'); s.className = 'cr-stella'; Object.assign(s.style, { left: r(0, 100) + '%', top: r(0, 100) + '%', animationDelay: r(0, 2) + 's', transform: `scale(${r(0.6, 1.6)})` }); fx.append(s); }
      for (let i = 0; i < 3; i++) { const s = document.createElement('i'); s.className = 'cr-cadente'; Object.assign(s.style, { left: r(40, 100) + '%', top: r(0, 40) + '%', animationDelay: i * 1.2 + 's' }); fx.append(s); }
    }
    if (id === 'bora') {
      for (let i = 0; i < 14; i++) { const s = document.createElement('i'); s.className = 'cr-vento'; Object.assign(s.style, { top: r(5, 95) + '%', width: r(40, 140) + 'px', animationDuration: r(0.9, 2) + 's', animationDelay: -r(0, 2) + 's' }); fx.append(s); }
      setTimeout(() => { if (!el) return; const a = document.createElement('div'); a.className = 'cr-aquilone'; a.textContent = '🪁'; el.insertBefore(a, el.querySelector('.cr-logo')); }, 0);
    }
    if (id === 'bolle') {
      let n = 0; const sc = document.createElement('div'); sc.className = 'cr-sc'; sc.style.cssText = 'position:absolute;bottom:calc(20px + env(safe-area-inset-bottom));left:0;right:0;text-align:center;color:#fff';
      sc.textContent = `Scoppia le bolle! (record ${vinti('bolle')})`; fx.append(sc);
      const nuova = () => { if (!el) return; const b = document.createElement('i'); b.className = 'cr-bolla'; const z = r(26, 70);
        Object.assign(b.style, { width: z + 'px', height: z + 'px', left: r(0, 92) + '%', top: '105%', animationDuration: r(4, 8) + 's' });
        b.onpointerdown = (e) => { e.stopPropagation(); tocca(); b.classList.add('pop'); n++; salvaRec('bolle', n); sc.textContent = `💥 ${n} · record ${vinti('bolle')}`; navigator.vibrate?.(6); setTimeout(() => b.remove(), 250); };
        b.onanimationend = () => b.remove(); fx.append(b); };
      const t = setInterval(nuova, 420); stop.push(() => clearInterval(t));
    }
  }

  // ── minigiochi ──
  const GIOCHI = {
    puzzle(g) { // il logo a pezzi: tocca due tessere per scambiarle
      const img = 'url("data:image/svg+xml,' + encodeURIComponent(LOGO.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')) + '")';
      let ord = [0, 1, 2, 3, 4, 5, 6, 7, 8]; do ord.sort(() => Math.random() - 0.5); while (ord.every((v, i) => v === i));
      const box = document.createElement('div'); box.className = 'cr-pz'; g.append(box); let sel = -1, mosse = 0;
      const sc = document.createElement('div'); sc.className = 'cr-sc'; sc.style.textAlign = 'center'; sc.style.marginTop = '10px'; g.append(sc);
      const draw = () => { box.replaceChildren(...ord.map((p, i) => { const d = document.createElement('div'); d.style.backgroundImage = img; d.style.backgroundPosition = `${(p % 3) * 50}% ${Math.floor(p / 3) * 50}%`; if (i === sel) d.className = 'sel';
        d.onclick = () => { tocca(); if (sel < 0) { sel = i; draw(); return; } [ord[sel], ord[i]] = [ord[i], ord[sel]]; sel = -1; mosse++; navigator.vibrate?.(5); draw();
          if (ord.every((v, k) => v === k)) { box.classList.add('fatto'); const rec = vinti('puzzle'); if (!rec || mosse < rec) localStorage.setItem('carica-rec-puzzle', mosse); sc.textContent = `🎉 Fatto in ${mosse} mosse! (record ${localStorage.getItem('carica-rec-puzzle')})`; setTimeout(() => { if (box.isConnected) { box.classList.remove('fatto'); do ord.sort(() => Math.random() - 0.5); while (ord.every((v, k) => v === k)); mosse = 0; draw(); } }, 2200); } };
        return d; })); if (!box.classList.contains('fatto')) sc.textContent = 'Rimetti a posto il logo: tocca due pezzi per scambiarli'; };
      draw();
    },
    memory(g) {
      const E = ['🍕', '🐱', '⚽', '🎈', '🌸', '🚀'];
      let carte = [...E, ...E].sort(() => Math.random() - 0.5).map((e) => ({ e, su: false, ok: false })), aperte = [], mosse = 0, blocca = false;
      const box = document.createElement('div'); box.className = 'cr-mem'; g.append(box);
      const sc = document.createElement('div'); sc.className = 'cr-sc'; sc.style.textAlign = 'center'; sc.style.marginTop = '10px'; g.append(sc);
      const draw = () => { box.replaceChildren(...carte.map((c, i) => { const b = document.createElement('button'); b.textContent = c.e; b.className = c.ok ? 'ok' : c.su ? '' : 'giu';
        b.onclick = () => { tocca(); if (blocca || c.su || c.ok) return; c.su = true; aperte.push(c); draw();
          if (aperte.length === 2) { mosse++; const [a, d] = aperte; if (a.e === d.e) { a.ok = d.ok = true; aperte = []; navigator.vibrate?.(10); draw();
              if (carte.every((x) => x.ok)) { const rec = vinti('memory'); if (!rec || mosse < rec) localStorage.setItem('carica-rec-memory', mosse); sc.textContent = `🎉 In ${mosse} mosse! (record ${localStorage.getItem('carica-rec-memory')})`; setTimeout(() => { if (box.isConnected) { carte = [...E, ...E].sort(() => Math.random() - 0.5).map((e) => ({ e, su: false, ok: false })); mosse = 0; draw(); } }, 2000); } }
            else { blocca = true; setTimeout(() => { a.su = d.su = false; aperte = []; blocca = false; draw(); }, 650); } } };
        return b; })); if (!carte.every((x) => x.ok)) sc.textContent = `Trova le coppie · mosse ${mosse}` + (vinti('memory') ? ` · record ${vinti('memory')}` : ''); };
      draw();
    },
    serpente(g) {
      const N = 14, sz = Math.floor(Math.min(innerWidth * 0.84, 330) / N) * N, c = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1);
      c.width = c.height = sz * dpr; c.style.width = c.style.height = sz + 'px'; g.append(c); const x = c.getContext('2d'); x.scale(dpr, dpr); const q = sz / N;
      const sc = document.createElement('div'); sc.className = 'cr-sc'; sc.style.textAlign = 'center'; sc.style.marginTop = '10px'; g.append(sc);
      let s, dir, nd, cibo, punti, vivo, partito;
      const reset = () => { s = [[5, 7], [4, 7], [3, 7]]; dir = nd = [1, 0]; punti = 0; vivo = true; partito = false; mettiCibo(); };
      const mettiCibo = () => { do cibo = [Math.floor(Math.random() * N), Math.floor(Math.random() * N)]; while (s.some((p) => p[0] === cibo[0] && p[1] === cibo[1])); };
      reset();
      const draw = () => { x.fillStyle = '#183526'; x.fillRect(0, 0, sz, sz); for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if ((i + j) % 2) { x.fillStyle = '#1c3d2c'; x.fillRect(i * q, j * q, q, q); }
        x.font = q * 0.85 + 'px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🍎', cibo[0] * q + q / 2, cibo[1] * q + q / 2 + 1);
        s.forEach((p, i) => { x.fillStyle = i ? `hsl(${130 - i * 2},65%,${52 - Math.min(20, i)}%)` : '#7dff9a'; x.beginPath(); x.roundRect ? x.roundRect(p[0] * q + 1, p[1] * q + 1, q - 2, q - 2, q * 0.35) : x.rect(p[0] * q + 1, p[1] * q + 1, q - 2, q - 2); x.fill(); });
        sc.textContent = !partito ? 'Scorri o tocca un lato per muoverti' : vivo ? `🍎 ${punti} · record ${vinti('serpente')}` : `💥 ${punti} punti! Tocca per riprovare`; };
      const passo = () => { if (!vivo || !partito) return draw(); dir = nd; const h = [(s[0][0] + dir[0] + N) % N, (s[0][1] + dir[1] + N) % N];
        if (s.some((p) => p[0] === h[0] && p[1] === h[1])) { vivo = false; navigator.vibrate?.([30, 30, 30]); return draw(); }
        s.unshift(h); if (h[0] === cibo[0] && h[1] === cibo[1]) { punti++; salvaRec('serpente', punti); mettiCibo(); navigator.vibrate?.(8); } else s.pop(); draw(); };
      const gira = (d) => { tocca(); if (!vivo) { reset(); return; } partito = true; if (d[0] !== -dir[0] || d[1] !== -dir[1]) nd = d; };
      let p0 = null; c.onpointerdown = (e) => { p0 = [e.clientX, e.clientY]; };
      c.onpointerup = (e) => { if (!p0) return; const dx = e.clientX - p0[0], dy = e.clientY - p0[1]; p0 = null;
        if (Math.hypot(dx, dy) > 20) return gira(Math.abs(dx) > Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]);
        const r = c.getBoundingClientRect(), lx = e.clientX - r.left - sz / 2, ly = e.clientY - r.top - sz / 2; gira(Math.abs(lx) > Math.abs(ly) ? [Math.sign(lx), 0] : [0, Math.sign(ly)]); };
      const t = setInterval(passo, 150); stop.push(() => clearInterval(t)); draw();
    },
    gabbiano(g) { // tocca per far salire il gabbiano tra le bitte del molo
      const W = Math.min(innerWidth * 0.86, 340), H = Math.min(innerHeight * 0.5, 420), c = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1);
      c.width = W * dpr; c.height = H * dpr; c.style.width = W + 'px'; c.style.height = H + 'px'; g.append(c); const x = c.getContext('2d'); x.scale(dpr, dpr);
      const sc = document.createElement('div'); sc.className = 'cr-sc'; sc.style.textAlign = 'center'; sc.style.marginTop = '10px'; g.append(sc);
      let y, v, tubi, punti, stato, last = 0, raf;
      const reset = () => { y = H / 2; v = 0; tubi = []; punti = 0; stato = 'fermo'; };
      reset();
      const salta = () => { tocca(); if (stato === 'morto') { reset(); return; } stato = 'vola'; v = -H * 0.0105; navigator.vibrate?.(4); };
      c.onpointerdown = (e) => { e.preventDefault(); salta(); };
      const loop = (t) => { const dt = Math.min(32, t - (last || t)) / 16.7; last = t;
        if (stato === 'vola') { v += H * 0.00055 * dt; y += v * dt;
          if (!tubi.length || tubi[tubi.length - 1].x < W - W * 0.55) tubi.push({ x: W + 20, gap: H * (0.25 + Math.random() * 0.45), ok: false });
          tubi.forEach((p) => { p.x -= W * 0.0065 * dt; if (!p.ok && p.x < W * 0.25 - 30) { p.ok = true; punti++; salvaRec('gabbiano', punti); } });
          tubi = tubi.filter((p) => p.x > -60);
          const gx = W * 0.25, r = 13, ap = H * 0.27;
          if (y > H - 16 || y < 0 || tubi.some((p) => gx + r > p.x && gx - r < p.x + 46 && (y - r < p.gap - ap / 2 || y + r > p.gap + ap / 2))) { stato = 'morto'; navigator.vibrate?.([30, 40, 30]); } }
        // cielo, mare, bitte
        const gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#8fd3ff'); gr.addColorStop(1, '#e3f5ff'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
        x.fillStyle = '#3b8fd1'; x.fillRect(0, H - 22, W, 22); x.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < W; i += 26) x.fillRect((i - (t / 20) % 26 + 26) % (W + 26) - 13, H - 18, 12, 2);
        const ap = H * 0.27;
        tubi.forEach((p) => { for (const [y0, h] of [[0, p.gap - ap / 2], [p.gap + ap / 2, H - 22 - (p.gap + ap / 2)]]) { const gg = x.createLinearGradient(p.x, 0, p.x + 46, 0); gg.addColorStop(0, '#6b7a8c'); gg.addColorStop(0.5, '#a9b6c6'); gg.addColorStop(1, '#5a6879'); x.fillStyle = gg; x.fillRect(p.x, y0, 46, h); x.fillStyle = '#4a5666'; x.fillRect(p.x - 4, y0 === 0 ? h - 10 : y0, 54, 10); } });
        x.save(); x.translate(W * 0.25, y); x.rotate(Math.max(-0.5, Math.min(0.8, v * 0.08))); x.font = '30px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.scale(-1, 1); x.fillText('🕊️', 0, 0); x.restore();
        x.fillStyle = '#fff'; x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 4; x.font = '900 32px system-ui'; x.textAlign = 'center'; x.strokeText(punti, W / 2, 44); x.fillText(punti, W / 2, 44);
        sc.textContent = stato === 'fermo' ? 'Tocca per volare tra le bitte del molo' : stato === 'morto' ? `💦 ${punti}! Tocca per riprovare · record ${vinti('gabbiano')}` : `Record ${vinti('gabbiano')}`;
        raf = requestAnimationFrame(loop); };
      raf = requestAnimationFrame(loop); stop.push(() => cancelAnimationFrame(raf));
    },
    bolle() {},
  };

  window.Carica = {
    SKIN,
    pronto() { pronta = true; if (!el || anteprima) return; if (giocato || !navigator.onLine) return entra();
      // hai almeno un gioco offline: non si entra da soli, si sceglie (gioco offline o «Entra»). Una volta per apertura
      if (el.querySelector('.cr-guida')) return entra(); // tutorial in corso
      if (el.querySelector('.cr-ti:not(.uni)') && (el.querySelector('.cr-guida') || (!giaEntrato() && !daNotifica))) return entra();
      chiudi(); },
    ripeti() { mostra(skinScelta()); pronta = true; }, // la schermata di avvio, riaperta da dentro l'app (tutorial)
    apri(id) { mostra(id, { anteprima: true }); },
    chiudi: () => chiudi(),
    // 📴 offline: tendina «a scaletta» coi giochi offline comprati; scegli(kind|'unisciti')
    offline(lista, scegli, primo = null) {
      if (!el || anteprima || el.querySelector('.cr-tend')) return;
      const t = document.createElement('div'); t.className = 'cr-tend';
      const b = document.createElement('button'); b.className = 'cr-tb'; b.innerHTML = '⋯'; b.setAttribute('aria-label', 'Giochi offline'); b.onclick = () => t.classList.toggle('open');
      const l = document.createElement('div'); l.className = 'cr-tl';
      const voce = (ico, nome, sotto, bg, f, cls = '') => { const v = document.createElement('button'); v.className = 'cr-ti ' + cls; v.style.background = bg; v.innerHTML = `<span>${ico}</span><div>${nome}<small>${sotto}</small></div>`; v.dataset.k = f; v.dataset.nome = nome; v.onclick = () => { segnaEntrato(); chiudi(); scegli(f); }; return v; };
      const tt = document.createElement('div'); tt.className = 'cr-tlt'; tt.textContent = '📴 Giochi offline'; l.append(tt);
      lista.forEach(([k, nome, ico, bg, pz]) => l.append(voce(ico, nome, pz ? '👤 da solo · 💾 il punteggio si salva' : '🤖 computer · 📱 passa il telefono · 📶 amici', bg, k)));
      if (!lista.length) l.append(voce('🛍️', 'Nessun gioco offline', 'Li trovi nello shop quando torni online', 'rgba(0,0,0,.55)', 'pagina', 'uni'));
      l.append(voce('🎲', 'Giochi da tavolo', '📱 un telefono per tutti · gratis', '', 'un-telefono', 'uni')); // gratis per tutti: «uni» = non blocca l'ingresso
      l.append(voce('📶', 'Unisciti a un amico', 'Gioca col suo gioco, senza internet', '', 'unisciti', 'uni'));
      [...l.children].forEach((v, i) => (v.style.animationDelay = i * 0.05 + 's'));
      t.append(b, l); el.append(t);
      let fatto = true; try { fatto = localStorage.getItem('offline-tutorial') === '1'; } catch {}
      if (lista.length && !fatto && primo === 'un-telefono') primo = null; // prima il giro dei giochi comprati, la prossima volta questo
      if ((lista.length && !fatto) || primo) { const q = l.querySelector(`.cr-ti[data-k="${primo || lista[0][0]}"]`); if (q) guida(t, b, q); }
    },
  };
  // partenza: la skin scelta (ricordata sul telefono)
  const go = () => { mostra(skinScelta()); document.querySelector('#app .splash')?.remove(); };
  if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
  // se l'app non risponde (es. offline e niente cache) resta il gioco, con un messaggio
  setTimeout(() => { if (el && !pronta && !anteprima) { const o = el.querySelector('.cr-off'); if (!o) { const d = document.createElement('div'); d.className = 'cr-off'; d.textContent = navigator.onLine ? '🐢 Connessione lenta… intanto gioca' : '📴 Sei offline: intanto gioca qui'; el.append(d); } } }, 6000);
  addEventListener('online', () => { if (el && !anteprima && !pronta) location.reload(); });
})();

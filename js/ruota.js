// 🎡 Ruota della decisione — chi paga, chi guida, cosa si mangia, dove si va.
// Gira con la fisica (rallenta piano piano), fa "tic" a ogni spicchio e il risultato si manda in chat.
// Le domande con le persone usano la cerchia; le altre hanno opzioni modificabili, salvate sul telefono.
let D, view = null;
export function initRuota(deps) { D = deps; }
const DOMANDE = [
  { id: 'paga', ico: '💸', t: 'Chi paga?', persone: true, frase: (x) => `tocca a ${x} pagare! 💸` },
  { id: 'guida', ico: '🚗', t: 'Chi guida?', persone: true, frase: (x) => `stasera guida ${x}! 🚗` },
  { id: 'cibo', ico: '🍽️', t: 'Cosa mangiamo?', opz: ['🍕 Pizza', '🍣 Sushi', '🍔 Hamburger', '🥙 Kebab', '🥡 Cinese', '🌮 Messicano'], frase: (x) => `si mangia ${x}!` },
  { id: 'dove', ico: '📍', t: 'Dove andiamo?', opz: ['🍹 Bar', '🎬 Cinema', '🏖️ Mare', '🎳 Bowling', '🏠 Da qualcuno'], frase: (x) => `si va: ${x}!` },
  { id: 'mia', ico: '✏️', t: 'Ruota mia', opz: ['Sì', 'No', 'Forse'], frase: (x) => `${x}!` },
];
const COL = ['#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c', '#38d9a9', '#4dabf7', '#748ffc', '#b197fc', '#f783ac', '#ff8787', '#63e6be', '#91a7ff'];

export function openRuota() {
  close();
  const { h, S, sb } = D;
  const root = h('div', { class: 'chess-root ru-root' }); document.body.append(root); document.body.style.overflow = 'hidden';
  let dom = DOMANDE[0], fuori = new Set(), noRip = false, giri = 0, angolo = 0, gira = false, ultimo = null;
  const key = (d) => `ruota-${S.circleId}-${d.id}`;
  const opzioni = (d) => { try { return JSON.parse(localStorage.getItem(key(d))) || d.opz; } catch { return d.opz; } };
  const voci = () => (dom.persone ? [...S.members.values()].filter((m) => !fuori.has(m.id)).map((m) => ({ id: m.id, label: m.username, emo: m.avatar, m })) : opzioni(dom).filter((o) => !fuori.has(o)).map((o) => ({ id: o, label: o })));
  const cv = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1);
  const SZ = Math.min(innerWidth * 0.84, 360, innerHeight * 0.42); cv.width = cv.height = SZ * dpr; cv.style.width = cv.style.height = SZ + 'px';
  const ctx = cv.getContext('2d'); ctx.scale(dpr, dpr);
  const btn = h('button', { class: 'ru-gira', onclick: () => spin() }, 'GIRA!');
  const ruota = h('div', { class: 'ru-wheel' }, cv, h('div', { class: 'ru-freccia' }), btn);
  const sotto = h('div', { class: 'ru-sotto' });
  root.append(h('div', { class: 'cg-top' }, h('button', { class: 'topo-x', 'aria-label': 'Chiudi', onclick: close }, '✕'),
    h('div', { class: 'cg-title' }, h('b', {}, '🎡 Ruota della decisione'), h('span', {}, S.circles.find((c) => c.id === S.circleId)?.name || '')), h('span', { style: 'width:42px' })),
    h('div', { class: 'ru-main' }, h('div', { class: 'ru-dom' }), ruota, sotto));

  function disegna() {
    const v = voci(), n = v.length, r = SZ / 2;
    ctx.clearRect(0, 0, SZ, SZ);
    ctx.save(); ctx.translate(r, r);
    // bordo con lucine
    ctx.beginPath(); ctx.arc(0, 0, r - 2, 0, Math.PI * 2); ctx.fillStyle = '#3b2a6b'; ctx.fill();
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a) * (r - 9), Math.sin(a) * (r - 9), 3.2, 0, Math.PI * 2); ctx.fillStyle = (i + Math.floor(Date.now() / 300)) % 2 ? '#ffe066' : '#fff6cc'; ctx.fill(); }
    ctx.rotate(angolo);
    const R = r - 18;
    if (!n) { ctx.restore(); return; }
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2 - Math.PI / 2, a1 = ((i + 1) / n) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, a0, a1); ctx.closePath();
      const c = COL[i % COL.length], g = ctx.createRadialGradient(0, 0, R * 0.2, 0, 0, R); g.addColorStop(0, '#fff'); g.addColorStop(0.25, c); g.addColorStop(1, c);
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.save(); ctx.rotate((a0 + a1) / 2); ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      const lab = v[i].emo ? `${v[i].label} ${v[i].emo}` : v[i].label, fs = Math.max(11, Math.min(18, (R * 1.9) / Math.max(n, 4) - 2));
      ctx.font = `900 ${fs}px system-ui, sans-serif`; ctx.fillStyle = '#2b1d4f'; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3;
      let f2 = fs; while (ctx.measureText(lab).width > R * 0.7 && f2 > 10) { f2--; ctx.font = `900 ${f2}px system-ui, sans-serif`; }
      let t = lab; while (ctx.measureText(t).width > R * 0.7 && t.length > 3) t = t.slice(0, -2) + '…';
      ctx.strokeText(t, R - 12, 0); ctx.fillText(t, R - 12, 0); ctx.restore();
    }
    ctx.restore();
  }
  function domande() {
    root.querySelector('.ru-dom').replaceChildren(...DOMANDE.map((d) => h('button', { class: 'ru-d' + (d === dom ? ' on' : ''), onclick: () => { if (gira) return; dom = d; fuori = new Set(); ultimo = null; domande(); pannello(); disegna(); } }, h('span', {}, d.ico), d.t)));
  }
  function pannello() {
    const v = voci();
    if (dom.persone) {
      sotto.replaceChildren(h('div', { class: 'ru-lab' }, 'Chi partecipa? Tocca per togliere'),
        h('div', { class: 'ru-chips' }, [...S.members.values()].map((m) => h('button', { class: 'ru-chip' + (fuori.has(m.id) ? '' : ' on'), onclick: () => { fuori.has(m.id) ? fuori.delete(m.id) : fuori.add(m.id); pannello(); disegna(); } }, D.avatarEl(m, 'sm'), m.username))),
        opzRip());
    } else {
      const inp = h('input', { type: 'text', maxlength: '30', placeholder: 'Aggiungi un\'opzione…' });
      sotto.replaceChildren(h('div', { class: 'ru-lab' }, 'Le opzioni della ruota'),
        h('div', { class: 'ru-chips' }, opzioni(dom).map((o) => h('span', { class: 'ru-chip on' + (fuori.has(o) ? ' via' : '') }, o, h('button', { class: 'ru-x', 'aria-label': 'Togli', onclick: () => { const l = opzioni(dom).filter((x) => x !== o); if (l.length < 2) return D.toast('Servono almeno 2 opzioni'); localStorage.setItem(key(dom), JSON.stringify(l)); pannello(); disegna(); } }, '✕')))),
        h('form', { class: 'ru-add', onsubmit: (e) => { e.preventDefault(); const t = inp.value.trim(); if (!t) return; const l = [...opzioni(dom), t].slice(0, 16); localStorage.setItem(key(dom), JSON.stringify(l)); pannello(); disegna(); sotto.querySelector('.ru-add input')?.focus(); } }, inp, h('button', { class: 'btn small' }, '➕')),
        opzRip(), dom.opz && JSON.stringify(opzioni(dom)) !== JSON.stringify(dom.opz) ? h('button', { class: 'linkbtn small', onclick: () => { localStorage.removeItem(key(dom)); pannello(); disegna(); } }, '↺ Rimetti le opzioni di base') : '');
    }
    btn.disabled = v.length < 2;
  }
  const opzRip = () => h('label', { class: 'ru-rip' }, (() => { const c = h('input', { type: 'checkbox' }); c.checked = noRip; c.onchange = () => { noRip = c.checked; }; return c; })(), ' Senza ripetere (chi esce non rientra)');
  function spin() {
    const v = voci(); if (gira || v.length < 2) return;
    gira = true; btn.disabled = true; ruota.classList.add('va');
    const n = v.length, vince = Math.floor(Math.random() * n), seg = (Math.PI * 2) / n;
    // il centro dello spicchio vincente deve finire sotto la freccia (in alto)
    const target = -(vince + 0.5) * seg + (Math.random() - 0.5) * seg * 0.7;
    const giriTot = 5 + Math.floor(Math.random() * 3), start = angolo, delta = giriTot * Math.PI * 2 + ((target - start) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    const dur = 4200 + Math.random() * 1200, t0 = performance.now(); let lastSeg = -1;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4);
      angolo = start + delta * e; disegna();
      const s = Math.floor((((-angolo) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / seg);
      if (s !== lastSeg) { lastSeg = s; navigator.vibrate?.(k < 0.85 ? 4 : 10); const f = ruota.querySelector('.ru-freccia'); f.classList.remove('tic'); void f.offsetWidth; f.classList.add('tic'); }
      if (k < 1) requestAnimationFrame(step); else fine(v[vince]);
    };
    requestAnimationFrame(step);
  }
  function fine(x) {
    gira = false; giri++; ultimo = x; ruota.classList.remove('va'); navigator.vibrate?.([20, 40, 60]);
    for (let k = 0; k < 26; k++) { const s = D.h('span', { class: 'bo-fly' }, ['🎉', '✨', '⭐', dom.ico, '🎊'][k % 5]); s.style.left = innerWidth / 2 + 'px'; s.style.top = innerHeight * 0.38 + 'px'; s.style.zIndex = 100; s.style.setProperty('--dx', (Math.random() - 0.5) * 360 + 'px'); s.style.setProperty('--dy', -60 - Math.random() * 300 + 'px'); s.style.animationDelay = k * 22 + 'ms'; document.body.append(s); setTimeout(() => s.remove(), 1800); }
    const p = D.h('div', { class: 'ru-esito' }, D.h('div', { class: 'ru-esito-in' },
      x.m ? D.avatarEl(x.m, 'big') : D.h('div', { class: 'ru-esito-emo' }, dom.ico),
      D.h('small', {}, dom.t), D.h('h2', {}, x.label),
      D.h('button', { class: 'btn block', onclick: async () => { const { error } = await D.sb.from('messages').insert({ circle_id: D.S.circleId, user_id: D.S.me.id, body: `🎡 La ruota ha deciso: ${dom.frase(x.label)}` }); D.toast(error ? D.errMsg(error) : '📣 Mandato in chat!'); p.remove(); } }, '📣 Manda in chat'),
      D.h('button', { class: 'btn plain block', onclick: () => { p.remove(); if (noRip) { fuori.add(x.id); pannello(); disegna(); } } }, noRip ? 'Avanti (lo tolgo dalla ruota)' : 'Ok')));
    root.append(p);
    btn.disabled = false;
  }
  domande(); pannello(); disegna();
  const blink = setInterval(() => { if (!gira) disegna(); }, 300);
  view = { root, stop: () => clearInterval(blink) };
}
function close() { if (!view) return; view.stop(); view.root.remove(); view = null; document.body.style.overflow = ''; }

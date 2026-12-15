// 🎖️ Astro Assalto — modalità storia (idea di Kamy, 15 dic 2026).
// Il Capitano Bora appare in ologramma, spiega la missione e durante il volo ti parla alla radio.
// Ogni missione ha i suoi nemici (in fila, a tempo), un obiettivo e da 1 a 3 stelle. Le ricompense le dà il server (astro_missione).
// Una missione riceve `api` dal gioco: st, W, H, SPR, banner, popText, burst, explode, enemyShot, hitFoe, radio, hud, vinci, perdi.
const TAU = Math.PI * 2;
const rnd = (a, b) => a + Math.random() * (b - a);

/* ---------- 👨‍✈️ il Capitano Bora in ologramma (disegnato da noi) ---------- */
export const CAPO = `<svg viewBox="0 0 120 130" aria-hidden="true"><defs>
  <linearGradient id="cb-o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bff8ff" stop-opacity=".95"/><stop offset="1" stop-color="#2fb7e8" stop-opacity=".75"/></linearGradient>
  <pattern id="cb-r" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="2" fill="#fff" opacity=".18"/></pattern></defs>
  <g fill="url(#cb-o)" stroke="#e6fdff" stroke-width="1.6" stroke-linejoin="round">
    <path d="M20 128 Q22 96 60 92 Q98 96 100 128Z"/><path d="M48 94 L60 112 L72 94" fill="none"/><circle cx="38" cy="112" r="3"/><circle cx="82" cy="112" r="3"/>
    <path d="M30 110 L44 100 M90 110 L76 100" fill="none"/>
    <ellipse cx="60" cy="62" rx="27" ry="31"/>
    <path d="M33 66 Q32 100 60 102 Q88 100 87 66 Q80 84 60 84 Q40 84 33 66Z" fill="#e6fdff" fill-opacity=".55"/>
    <path d="M44 76 Q52 70 60 74 Q68 70 76 76 Q68 80 60 77 Q52 80 44 76Z" fill="#e6fdff" fill-opacity=".8"/>
    <path d="M28 40 Q30 18 60 16 Q90 18 92 40Z"/><path d="M24 40 H96 Q98 47 92 48 H28 Q22 47 24 40Z" fill="#7fe6ff"/>
    <path d="M60 22 L64 30 L72 31 L66 36 L68 44 L60 40 L52 44 L54 36 L48 31 L56 30Z" fill="#fff" fill-opacity=".9"/>
    <path d="M42 55 Q47 51 52 55 M68 55 Q73 51 78 55" fill="none" stroke-width="2.4"/></g>
  <g class="cb-occhi" fill="#fff"><ellipse cx="47" cy="60" rx="3" ry="3.4"/><ellipse cx="73" cy="60" rx="3" ry="3.4"/></g>
  <path d="M57 66 Q60 70 63 66" fill="none" stroke="#e6fdff" stroke-width="1.6"/>
  <rect width="120" height="130" fill="url(#cb-r)"/></svg>`;

/* ---------- le missioni ---------- */
const SEQ = (lista) => lista.map(([at, kind, n, extra]) => ({ at, kind, n, ...(extra || {}) })).sort((a, b) => a.at - b.at);
export const MISSIONI = [
  {
    id: 'scorta', n: 'Scorta al Sirena', ico: '🚚', premio: 400, onda: 5,
    desc: 'Un mercantile si aggancia dietro di te: portalo in salvo e proteggilo dalla Nave Madre.',
    intro: ['Marinaio, qui il Capitano Bora.', 'Il mercantile Sirena porta i viveri alla colonia, ma la rotta è piena di pirati.', 'Si aggancerà dietro di te e ti seguirà: resta davanti e abbatti tutto quello che si avvicina. Per l\'occasione ti ho montato i cannoni doppi.', 'In fondo alla rotta ci aspetta la Nave Madre. Se il Sirena salta, la missione è persa.'],
    setup(a) {
      a.st.esc = { x: 40, y: a.H / 2, hp: 24, max: 24 }; a.st.ship.x = 110; a.st.ship.lvl = 2;
      a.st.spawnQ = SEQ([[90, 'droneLine', 3], [300, 'snake', 6], [480, 'dart', 2], [680, 'droneLine', 4], [860, 'cometa', 2], [1040, 'snake', 6], [1220, 'dart', 3], [1400, 'pod', 1], [1560, 'droneLine', 5], [1800, 'boss', 0, { bk: 'madre' }]]);
    },
    update(a) {
      const st = a.st, e = st.esc, s = st.ship;
      e.x += (Math.max(36, s.x - 74) - e.x) * 0.05; e.y += (s.y - e.y) * 0.04;
      st.bers = Math.floor(st.t / 160) % 4 === 1 ? e : null;
      if (st.boss && !st.boss.tarato) { st.boss.tarato = true; st.boss.hp = st.boss.max = 190; }
      danni(a, e, 26, 2, 0.5);
      if (st.waveT === 1750) { a.banner('BOSS IN ARRIVO', 'la Nave Madre!', 150); a.radio('Attenzione! La Nave Madre punta dritta al Sirena. Coprilo!'); }
      if (!e.avvisato && e.hp <= e.max * 0.4) { e.avvisato = true; a.radio('Lo scafo del Sirena sta cedendo! Mettiti in mezzo!'); }
      if (e.hp <= 0) return a.perdi('Il Sirena è stato distrutto…');
      a.hud(`🚚 Sirena ${barra(e.hp, e.max)}`);
      if (st.bossKills > 0) a.vinci(e.hp >= e.max * 0.8 ? 3 : e.hp >= e.max * 0.4 ? 2 : 1, 'Il Sirena è in salvo! La colonia avrà da mangiare.');
    },
    draw(ctx, a) { const e = a.st.esc; if (!e) return; const fl = 0.7 + Math.random() * 0.3; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = fl; ctx.drawImage(a.SPR.flame, e.x - 58, e.y - 12, 30, 24); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.save(); if (e.colpo > 0) { e.colpo--; ctx.filter = 'brightness(2.2)'; } ctx.drawImage(a.SPR.mercantile, e.x - 46, e.y - 24, 92, 48); ctx.restore();
      ctx.strokeStyle = 'rgba(120,220,255,.35)'; ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.moveTo(e.x + 40, e.y); ctx.lineTo(a.st.ship.x, a.st.ship.y); ctx.stroke(); ctx.setLineDash([]); },
  },
  {
    id: 'naufraghi', n: 'Naufraghi', ico: '🛟', premio: 500, onda: 6,
    desc: 'Sei capsule di salvataggio galleggiano tra i nemici: raccoglile prima che spariscano.',
    intro: ['Marinaio, una nave da crociera è esplosa nel settore Grado.', 'Ci sono sei capsule di salvataggio alla deriva, con l\'equipaggio dentro.', 'Passaci sopra con la nave per agganciarle. Ne devi salvare almeno quattro.', 'Occhio alle meduse spaziali: sono attirate dai segnali di soccorso.'],
    setup(a) {
      const st = a.st; st.caps = []; st.salvati = 0; st.persi = 0;
      st.capT = [200, 600, 1000, 1450, 1900, 2350];
      st.spawnQ = SEQ([[100, 'medusa', 2], [350, 'sciame', 8], [700, 'droneLine', 4], [950, 'medusa', 2], [1200, 'sciame', 8], [1500, 'cometa', 3], [1800, 'manta', 1], [2100, 'droneLine', 5], [2400, 'cometa', 2], [2500, 'medusa', 3]]);
    },
    update(a) {
      const st = a.st, s = st.ship;
      if (st.capT.length && st.waveT >= st.capT[0]) { st.capT.shift(); st.caps.push({ x: a.W + 20, y: rnd(60, a.H - 60), t: 0 }); if (st.caps.length + st.salvati + st.persi === 1) a.radio('Prima capsula sul radar! Vai a prenderla!'); }
      for (const c of st.caps) {
        c.t++; c.x -= 0.85; c.y += Math.sin(c.t * 0.03) * 0.4;
        if (Math.hypot(c.x - (s.x + 18), c.y - s.y) < 26) { c.preso = true; st.salvati++; a.popText(c.x, c.y - 20, 'SALVATI!', '#7dffcf'); a.burst(c.x, c.y, 14, a.SPR.blue, 3, 30); a.snd.power(); if (st.salvati === 3) a.radio('Bene così, metà equipaggio è a bordo!'); }
        else if (c.x < -20) { c.perso = true; st.persi++; a.radio(st.persi === 2 ? 'Ne abbiamo perse due! Non possiamo perderne altre!' : 'Una capsula è andata alla deriva…'); }
      }
      st.caps = st.caps.filter((c) => !c.preso && !c.perso);
      if (st.persi > 2) return a.perdi('Troppe capsule perse nello spazio…');
      a.hud(`🛟 Salvati ${st.salvati} di 6 · persi ${st.persi}`);
      if (!st.capT.length && !st.caps.length) a.vinci(st.salvati === 6 ? 3 : st.salvati === 5 ? 2 : 1, `Hai salvato ${st.salvati} capsule su 6. L'equipaggio ti offre da bere!`);
    },
    draw(ctx, a) { for (const c of a.st.caps || []) { ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(Math.sin(c.t * 0.02) * 0.3); ctx.drawImage(a.SPR.capsula, -16, -16, 32, 32); ctx.restore();
      if (c.t % 40 < 20) { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(a.SPR.pink, c.x - 14, c.y - 26, 28, 28); ctx.globalCompositeOperation = 'source-over'; }
      ctx.strokeStyle = `rgba(125,255,207,${0.5 - (c.t % 60) / 120})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(c.x, c.y, 18 + (c.t % 60) / 2, 0, TAU); ctx.stroke(); } },
  },
  {
    id: 'stazione', n: 'Stazione Tergeste', ico: '🛰️', premio: 600, onda: 7,
    desc: 'Difendi la stazione spaziale per 2 minuti: gli sciami la vogliono buttare giù.',
    intro: ['Marinaio, la Stazione Tergeste è sotto attacco.', 'Gli scudi sono giù e ci vogliono due minuti per riaccenderli.', 'Tutto quello che arriva punta alla stazione, non a te: fermalo prima che ci sbatta contro.', 'Tieni duro, ti offro un capo in B quando torni.'],
    setup(a) {
      const st = a.st; st.staz = { x: 52, y: a.H / 2, hp: 40, max: 40, r: 44, rot: 0 }; st.ship.x = 150; st.durata = 7200;
      const giro = [['sciame', 8], ['cometa', 3], ['droneLine', 5], ['mina', 3], ['cometa', 3], ['sciame', 8], ['dart', 3], ['snake', 6], ['manta', 1], ['cometa', 4]], q = [];
      for (let t = 120, i = 0; t < 6900; t += Math.max(210, 360 - i * 5), i++) q.push([t, ...giro[i % giro.length]]);
      st.spawnQ = SEQ(q);
    },
    update(a) {
      const st = a.st, z = st.staz; z.rot += 0.004; st.bers = z;
      danni(a, z, z.r, 1, 0.5);
      const left = Math.max(0, Math.ceil((st.durata - st.waveT) / 60));
      if (st.waveT === 3600) a.radio('Metà fatto! Gli scudi sono al 50%!');
      if (st.waveT === 6600) a.radio('Ultimi dieci secondi! Tieni duro!');
      if (!z.avvisato && z.hp <= z.max * 0.35) { z.avvisato = true; a.radio('La stazione perde aria! Non farne passare più neanche uno!'); }
      if (z.hp <= 0) return a.perdi('La Stazione Tergeste è caduta…');
      a.hud(`🛰️ Stazione ${barra(z.hp, z.max)} · ⏱️ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`);
      if (st.waveT >= st.durata) { for (const f of st.foes) if (!f.dead) a.hitFoe(f, 999, f.x, f.y); a.vinci(z.hp >= z.max * 0.75 ? 3 : z.hp >= z.max * 0.4 ? 2 : 1, 'Scudi accesi! La Tergeste è salva.'); }
    },
    draw(ctx, a) { const z = a.st.staz; if (!z) return; ctx.save(); ctx.translate(z.x, z.y); ctx.rotate(z.rot); if (z.colpo > 0) { z.colpo--; ctx.filter = 'brightness(2.2)'; } ctx.drawImage(a.SPR.stazione, -64, -64, 128, 128); ctx.restore();
      if (a.st.waveT >= a.st.durata - 300) { ctx.strokeStyle = `rgba(120,220,255,${(a.st.waveT % 20) / 30})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(z.x, z.y, 70, 0, TAU); ctx.stroke(); } },
  },
  {
    id: 'kraken', n: 'Caccia al Kraken', ico: '🐙', premio: 800, onda: 7,
    desc: 'Il Kraken scappa tra 100 secondi: abbattilo prima che sparisca nel buio.',
    intro: ['Marinaio, l\'abbiamo trovato: il Kraken spaziale.', 'È lui che affonda i nostri convogli da mesi.', 'Hai cento secondi prima che salti via nel buio. Ti ho montato i cannoni doppi: non lasciarlo scappare.', 'Attenta ai tentacoli… e alle sue meduse.'],
    setup(a) { const st = a.st; st.spawnQ = SEQ([[60, 'boss', 0, { bk: 'kraken' }], [400, 'medusa', 2], [1400, 'medusa', 2], [2600, 'sciame', 8], [3800, 'medusa', 3]]); st.limite = 6000 + 200; st.ship.lvl = 2; a.banner('CACCIA', 'il Kraken!', 150); },
    update(a) {
      const st = a.st, left = Math.max(0, Math.ceil((st.limite - st.waveT) / 60));
      if (st.boss && !st.boss.tarato) { st.boss.tarato = true; st.boss.hp = st.boss.max = 230; }
      if (st.waveT === 2000) a.radio('Metà tempo! Colpiscilo in mezzo agli occhi!');
      if (st.waveT === st.limite - 900) a.radio('Quindici secondi! Sta già scaldando i motori!');
      a.hud(`🐙 Kraken${st.boss ? ` ${barra(st.boss.hp, st.boss.max)}` : ''} · ⏱️ ${left} s`);
      if (st.bossKills > 0) return a.vinci(left >= 40 ? 3 : left >= 15 ? 2 : 1, `Kraken abbattuto con ${left} secondi di anticipo!`);
      if (st.waveT >= st.limite && st.boss) { st.boss.dead = true; st.boss = null; a.perdi('Il Kraken è scappato nel buio…'); }
    },
  },
  {
    id: 'campo', n: 'Il Campo Minato', ico: '💣', premio: 1000, onda: 12,
    desc: 'Attraversa un campo di mine e cecchini. In fondo ti aspetta l\'Occhio Nero.',
    intro: ['Marinaio, ultima missione del capitolo.', 'Il nemico ha minato il passaggio verso casa e ci ha messo dei cecchini.', 'Le mine esplodono in otto colpi: abbattile da lontano.', 'In fondo c\'è chi comanda tutto questo: l\'Occhio Nero. Torna intero, mi raccomando.'],
    setup(a) {
      const q = []; for (let t = 60; t < 4100; t += 140) q.push([t, 'mina', 3 + (t > 2000 ? 1 : 0)]);
      for (let t = 500; t < 4100; t += 520) q.push([t, 'cecchino', 1 + (t > 2500 ? 1 : 0)]);
      for (let t = 900; t < 4100; t += 900) q.push([t, 'manta', 1]);
      for (let t = 1300; t < 4100; t += 1100) q.push([t, 'cometa', 2]);
      q.push([4400, 'boss', 0, { bk: 'occhio' }]); a.st.spawnQ = SEQ(q); a.st.viteInizio = a.st.lives;
    },
    update(a) {
      const st = a.st;
      if (st.waveT === 2000) a.radio('Sei a metà del campo! Avanti così!');
      if (st.waveT === 4300) { a.banner('BOSS', 'l\'Occhio Nero!', 160); a.radio('Eccolo. Quando vedi la riga rossa, spostati!'); }
      const persi = st.viteInizio - st.lives;
      a.hud(st.waveT < 4300 ? `💣 Attraversa il campo · ${Math.min(99, Math.floor((st.waveT / 4300) * 100))}%` : `👁️ Occhio Nero${st.boss ? ` ${barra(st.boss.hp, st.boss.max)}` : ''}`);
      if (st.bossKills > 0) a.vinci(persi === 0 ? 3 : persi === 1 ? 2 : 1, persi === 0 ? 'Senza un graffio! Sei il migliore della flotta.' : 'L\'Occhio Nero è accecato. La strada di casa è libera!');
    },
  },
];
export const MISSIONE = Object.fromEntries(MISSIONI.map((m) => [m.id, m]));

// colpi e nemici che toccano l'oggetto da proteggere (mercantile o stazione)
function danni(a, o, r, urto = 2, colpo = 1) {
  const st = a.st;
  for (const b of st.ebul) if (!b.hit && Math.hypot(b.x - o.x, b.y - o.y) < r) { b.hit = true; o.hp -= colpo; o.colpo = 6; a.burst(b.x, b.y, 4, a.SPR.spark, 2, 16); }
  for (const f of st.foes) if (!f.dead && f.k !== 'boss' && Math.hypot(f.x - o.x, f.y - o.y) < r + (f.r || 10)) { o.hp -= f.k === 'cometa' ? urto + 1 : urto; o.colpo = 10; st.shake = 6; a.hitFoe(f, 999, f.x, f.y); }
  o.hp = Math.max(0, o.hp);
}
const barra = (v, max) => { const n = Math.round((v / max) * 8); return '▰'.repeat(n) + '▱'.repeat(8 - n); };

/* ---------- disegni degli oggetti delle missioni ---------- */
export function costruisciMissioni(SPR, make, S) {
  const pezzo = (w, h, col, draw) => make(w * S, h * S, (x) => { x.scale(S, S); x.translate(w / 2, h / 2); x.shadowColor = col; x.shadowBlur = 8; x.lineJoin = 'round'; draw(x); });
  SPR.mercantile = pezzo(92, 48, '#ffb13f', (x) => {
    const g = x.createLinearGradient(0, -16, 0, 16); g.addColorStop(0, '#fff1d6'); g.addColorStop(0.5, '#c98a3a'); g.addColorStop(1, '#5a3a10');
    x.fillStyle = g; x.beginPath(); x.moveTo(44, 0); x.lineTo(32, -12); x.lineTo(-40, -14); x.lineTo(-44, -6); x.lineTo(-44, 6); x.lineTo(-40, 14); x.lineTo(32, 12); x.closePath(); x.fill();
    x.shadowBlur = 0; const cont = ['#d9534f', '#3d8fd6', '#3fa34d', '#f4c430', '#8e5bb5'];
    for (let i = 0; i < 5; i++) { x.fillStyle = cont[i]; x.fillRect(-34 + i * 12, -10, 10, 9); x.fillStyle = cont[(i + 2) % 5]; x.fillRect(-34 + i * 12, 1, 10, 9); }
    x.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 5; i++) x.fillRect(-34 + i * 12, -10, 10, 1.5);
    x.fillStyle = '#2a1a08'; x.beginPath(); x.moveTo(42, 0); x.lineTo(32, -8); x.lineTo(28, -8); x.lineTo(28, 8); x.lineTo(32, 8); x.closePath(); x.fill();
    x.fillStyle = '#9fe8ff'; x.fillRect(31, -5, 4, 3); x.fillRect(31, 2, 4, 3); x.fillStyle = '#ff6b4a'; x.fillRect(-46, -5, 3, 10);
  });
  SPR.capsula = pezzo(36, 36, '#7dffcf', (x) => {
    const g = x.createRadialGradient(-4, -5, 1, 0, 0, 14); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#ff9f3f'); g.addColorStop(1, '#a04a00');
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, 13, 0, TAU); x.fill(); x.shadowBlur = 0;
    x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4; x.moveTo(Math.cos(a) * 7, Math.sin(a) * 7); x.lineTo(Math.cos(a) * 13, Math.sin(a) * 13); } x.stroke();
    x.fillStyle = '#9fe8ff'; x.beginPath(); x.arc(0, 0, 5.5, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.arc(-1.5, -1.5, 1.8, 0, TAU); x.fill();
  });
  SPR.stazione = pezzo(128, 128, '#7fd6ff', (x) => {
    x.fillStyle = '#1d3a6a'; for (const s of [-1, 1]) { x.save(); x.scale(s, 1); x.fillRect(30, -9, 30, 18); x.strokeStyle = '#7fd6ff'; x.lineWidth = 0.8; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(30 + i * 6, -9); x.lineTo(30 + i * 6, 9); x.stroke(); } x.beginPath(); x.moveTo(30, 0); x.lineTo(60, 0); x.stroke(); x.restore(); }
    x.save(); x.rotate(Math.PI / 2); x.fillStyle = '#1d3a6a'; for (const s of [-1, 1]) { x.save(); x.scale(s, 1); x.fillRect(32, -7, 24, 14); x.restore(); } x.restore();
    const g = x.createRadialGradient(-8, -10, 4, 0, 0, 30); g.addColorStop(0, '#f2fbff'); g.addColorStop(0.6, '#7a9cc0'); g.addColorStop(1, '#2a3a5a');
    x.fillStyle = g; x.beginPath(); x.arc(0, 0, 28, 0, TAU); x.arc(0, 0, 14, 0, TAU, true); x.fill('evenodd');
    x.shadowBlur = 0; x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(0, 0, 8, 0, TAU); x.fill();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; x.fillStyle = i % 2 ? '#7dffcf' : '#ff6b8a'; x.beginPath(); x.arc(Math.cos(a) * 21, Math.sin(a) * 21, 2, 0, TAU); x.fill(); }
  });
}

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
    id: 'campo', n: 'Il Campo Minato', ico: '💣', premio: 1000, onda: 8, // 19 dic: era onda 12 (nemici e boss troppo duri)
    desc: 'Attraversa un campo di mine e cecchini. In fondo ti aspetta l\'Occhio Nero.',
    intro: ['Marinaio, ultima missione del capitolo.', 'Il nemico ha minato il passaggio verso casa e ci ha messo dei cecchini.', 'Le mine esplodono in otto colpi: abbattile da lontano. Ti ho montato i cannoni tripli e una bomba in più.', 'In fondo c\'è chi comanda tutto questo: l\'Occhio Nero. Torna intero, mi raccomando.'],
    setup(a) {
      // tarata il 19 dic: meno mine per ondata, cannoni tripli e una bomba in più, boss più morbido (prima era quasi impossibile)
      a.st.ship.lvl = 3; a.st.bombs = 3;
      const q = []; for (let t = 60; t < 4100; t += 170) q.push([t, 'mina', 2 + (t > 2000 ? 1 : 0)]);
      for (let t = 500; t < 4100; t += 520) q.push([t, 'cecchino', 1 + (t > 2500 ? 1 : 0)]);
      for (let t = 900; t < 4100; t += 900) q.push([t, 'manta', 1]);
      for (let t = 1300; t < 4100; t += 1100) q.push([t, 'cometa', 2]);
      q.push([4400, 'boss', 0, { bk: 'occhio' }]); a.st.spawnQ = SEQ(q); a.st.viteInizio = a.st.lives;
    },
    update(a) {
      const st = a.st;
      if (st.boss && !st.boss.tarato) { st.boss.tarato = true; st.boss.hp = st.boss.max = 320; }
      if (st.waveT === 2000) a.radio('Sei a metà del campo! Avanti così!');
      if (st.waveT === 4300) { a.banner('BOSS', 'l\'Occhio Nero!', 160); a.radio('Eccolo. Quando vedi la riga rossa, spostati!'); }
      const persi = st.viteInizio - st.lives;
      a.hud(st.waveT < 4300 ? `💣 Attraversa il campo · ${Math.min(99, Math.floor((st.waveT / 4300) * 100))}%` : `👁️ Occhio Nero${st.boss ? ` ${barra(st.boss.hp, st.boss.max)}` : ''}`);
      if (st.bossKills > 0) a.vinci(persi === 0 ? 3 : persi === 1 ? 2 : 1, persi === 0 ? 'Senza un graffio! Sei il migliore della flotta.' : 'L\'Occhio Nero è accecato. La strada di casa è libera!');
    },
  },

  /* ═════════════ 🌬️ CAPITOLO 2 · LA TEMPESTA DI BORA (19 dic 2026) ═════════════ */
  {
    id: 'raffiche', cap: 2, n: 'Raffiche di Bora', ico: '🌬️', premio: 1100, onda: 8,
    desc: 'La bora soffia a raffiche e ti sbatte su e giù: attraversa la tempesta per 90 secondi.',
    intro: ['Marinaio, benvenuto nel Capitolo 2.', 'Sul golfo è arrivata la bora, e lassù soffia a centocinquanta all\'ora.', 'Le raffiche ti spingono su o giù: quando vedi le frecce, preparati a correggere.', 'Novanta secondi e sei fuori. Tieni stretta la cloche!'],
    setup(a) {
      const st = a.st; st.ship.lvl = 2; st.durata = 5400; st.viteInizio = st.lives; st.vento = { dir: 0, t: 0, prossima: 300, avviso: 0 };
      const giro = [['droneLine', 4], ['cometa', 2], ['dart', 2], ['medusa', 2], ['snake', 6], ['cometa', 3], ['droneLine', 5], ['manta', 1]], q = [];
      for (let t = 120, i = 0; t < 5100; t += 300, i++) q.push([t, ...giro[i % giro.length]]);
      st.spawnQ = SEQ(q);
    },
    update(a) {
      const st = a.st, v = st.vento, left = Math.max(0, Math.ceil((st.durata - st.waveT) / 60));
      vento(a, v, 1.9);
      if (st.waveT === 2700) a.radio('Metà tempesta! La bora sta girando!');
      const persi = st.viteInizio - st.lives;
      a.hud(`🌬️ Tempesta · ⏱️ ${left} s${v.dir ? (v.dir < 0 ? ' · ⬆️ RAFFICA' : ' · ⬇️ RAFFICA') : ''}`);
      if (st.waveT >= st.durata) { for (const f of st.foes) if (!f.dead) a.hitFoe(f, 999, f.x, f.y); a.vinci(persi === 0 ? 3 : persi === 1 ? 2 : 1, 'Fuori dalla bora! Ti si sono solo spettinati i capelli.'); }
    },
    sopra(ctx, a) { disegnaVento(ctx, a, a.st.vento); },
  },
  {
    id: 'ghiaccio', cap: 2, n: 'Asteroidi di ghiaccio', ico: '🧊', premio: 1200, onda: 9,
    desc: 'La bora ha gelato un campo di asteroidi: quando li colpisci si spaccano in due. Spaccane 30.',
    intro: ['Marinaio, la bora ha ghiacciato un campo di asteroidi.', 'Quando ne colpisci uno si spacca in due pezzi più piccoli e veloci.', 'Dobbiamo aprire la rotta: spaccane trenta.', 'E non farti prendere dai pezzetti, eh.'],
    setup(a) {
      const st = a.st; st.ship.lvl = 3; st.ghiacci = 0; st.viteInizio = st.lives;
      const q = []; for (let t = 90; t < 5600; t += 230) q.push([t, 'ameba', 1 + (t > 2500 ? 1 : 0)]);
      for (let t = 700; t < 5600; t += 900) q.push([t, 'cometa', 2]);
      st.spawnQ = SEQ(q);
    },
    abbattuto(f, a) { if (f.k === 'ameba' || f.k === 'amebina') { a.st.ghiacci++; if (a.st.ghiacci === 15) a.radio('Metà rotta aperta! Continua così!'); } },
    update(a) {
      const st = a.st, GH = 'hue-rotate(150deg) saturate(.45) brightness(1.5)';
      for (const f of st.foes) if ((f.k === 'ameba' || f.k === 'amebina') && !f.tinta) { f.tinta = GH; if (f.k === 'ameba') { f.hp = 9; f.grande = 1.3; } }
      a.hud(`🧊 Ghiaccio spaccato ${Math.min(30, st.ghiacci)} di 30`);
      const persi = st.viteInizio - st.lives;
      if (st.ghiacci >= 30) { for (const f of st.foes) if (!f.dead) a.hitFoe(f, 999, f.x, f.y); a.vinci(persi === 0 ? 3 : persi === 1 ? 2 : 1, 'Rotta aperta! Il ghiaccio galleggia via come una granita.'); }
      else if (!st.spawnQ.length && !st.foes.length) st.spawnQ = SEQ([[st.waveT + 30, 'ameba', 2]]);
    },
  },
  {
    id: 'faro', cap: 2, n: 'Il Faro della Vittoria', ico: '🗼', premio: 1300, onda: 9,
    desc: 'È notte e la bora ha spento le luci: difendi il Faro per 100 secondi, al buio.',
    intro: ['Marinaio, la bora ha fatto saltare la corrente.', 'Il Faro della Vittoria va col generatore di riserva, e i pirati lo vogliono spegnere del tutto.', 'È buio pesto: vedi solo intorno alla tua nave e dove passa il fascio del faro.', 'Cento secondi e torna la luce. Coraggio!'],
    setup(a) {
      const st = a.st; st.faro = { x: 92, y: a.H / 2, hp: 36, max: 36, r: 34, ang: 0 }; st.ship.x = 180; st.ship.lvl = 2; st.durata = 6000;
      const giro = [['sciame', 8], ['droneLine', 4], ['cometa', 3], ['medusa', 2], ['dart', 3], ['sciame', 8], ['manta', 1], ['cometa', 3]], q = [];
      for (let t = 120, i = 0; t < 5700; t += Math.max(230, 380 - i * 6), i++) q.push([t, ...giro[i % giro.length]]);
      st.spawnQ = SEQ(q);
    },
    update(a) {
      const st = a.st, z = st.faro; z.ang += 0.02; st.bers = z;
      danni(a, z, z.r, 1, 0.5);
      const left = Math.max(0, Math.ceil((st.durata - st.waveT) / 60));
      if (st.waveT === 3000) a.radio('Metà notte! Il generatore regge!');
      if (!z.avvisato && z.hp <= z.max * 0.35) { z.avvisato = true; a.radio('La lanterna sta per spegnersi! Proteggila!'); }
      if (z.hp <= 0) return a.perdi('Il Faro si è spento…');
      a.hud(`🗼 Faro ${barra(z.hp, z.max)} · ⏱️ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`);
      if (st.waveT >= st.durata) { for (const f of st.foes) if (!f.dead) a.hitFoe(f, 999, f.x, f.y); a.vinci(z.hp >= z.max * 0.75 ? 3 : z.hp >= z.max * 0.4 ? 2 : 1, 'È tornata la luce! Trieste ti ringrazia.'); }
    },
    draw(ctx, a) { const z = a.st.faro; if (!z) return; ctx.save(); if (z.colpo > 0) { z.colpo--; ctx.filter = 'brightness(2)'; } disegnaFaro(ctx, z.x, z.y); ctx.restore(); },
    sopra(ctx, a) { const z = a.st.faro, s = a.st.ship; if (!z) return;
      buio(ctx, a, [[s.x + 18, s.y, 105], [z.x, z.y, 70]], 0.84, (c) => { c.save(); c.translate(z.x, z.y); c.rotate(z.ang); const g = c.createLinearGradient(0, 0, 420, 0); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(0, 0); c.lineTo(420, -70); c.lineTo(420, 70); c.closePath(); c.fill(); c.restore(); }); },
  },
  {
    id: 'nebbia', cap: 2, n: 'Convoglio nella nebbia', ico: '🌫️', premio: 1400, onda: 10,
    desc: 'Dopo la bora arriva la nebbia: scorta il mercantile Nettuno senza vedere quasi niente.',
    intro: ['Marinaio, la bora è calata e adesso c\'è un nebbione che non si vede a un metro.', 'Il mercantile Nettuno deve arrivare in porto lo stesso.', 'Si aggancia dietro di te come il Sirena. Vedi solo intorno a te: ascolta la radio, ti avviso io.', 'Portamelo a casa intero.'],
    setup(a) {
      const st = a.st; st.esc = { x: 40, y: a.H / 2, hp: 26, max: 26 }; st.ship.x = 110; st.ship.lvl = 2;
      st.spawnQ = SEQ([[120, 'droneLine', 4], [400, 'dart', 2], [700, 'snake', 6], [1000, 'medusa', 2], [1300, 'droneLine', 5], [1600, 'dart', 3], [1900, 'cometa', 3], [2200, 'pod', 1], [2500, 'snake', 6], [2800, 'medusa', 3], [3100, 'dart', 3], [3400, 'cruiser', 1], [3800, 'droneLine', 5], [4100, 'cometa', 3]]);
    },
    update(a) {
      const st = a.st, e = st.esc, s = st.ship;
      e.x += (Math.max(36, s.x - 74) - e.x) * 0.05; e.y += (s.y - e.y) * 0.04;
      st.bers = Math.floor(st.t / 160) % 4 === 1 ? e : null;
      danni(a, e, 26, 2, 0.5);
      for (const q of st.spawnQ) if (!q.detto && q.at - st.waveT < 90 && q.at > st.waveT) { q.detto = true; if (Math.random() < 0.5) a.radio(['Contatto radar in arrivo!', 'Qualcosa si muove nella nebbia…', 'Attento, ne arrivano altri!'][Math.floor(Math.random() * 3)]); }
      if (e.hp <= 0) return a.perdi('Il Nettuno è stato affondato nella nebbia…');
      a.hud(`🚢 Nettuno ${barra(e.hp, e.max)}`);
      if (st.waveT > 4300 && !st.spawnQ.length && !st.foes.length) a.vinci(e.hp >= e.max * 0.8 ? 3 : e.hp >= e.max * 0.4 ? 2 : 1, 'Il Nettuno è in porto! Ecco le luci del Molo.');
    },
    draw(ctx, a) { const e = a.st.esc; if (!e) return; ctx.save(); if (e.colpo > 0) { e.colpo--; ctx.filter = 'brightness(2.2)'; } else ctx.filter = 'hue-rotate(180deg)'; ctx.drawImage(a.SPR.mercantile, e.x - 46, e.y - 24, 92, 48); ctx.restore(); },
    sopra(ctx, a) { const s = a.st.ship, e = a.st.esc; if (!e) return; buio(ctx, a, [[s.x + 18, s.y, 150], [e.x, e.y, 80]], 0.72, null, '#b8c6d2'); },
  },
  {
    id: 'ciclone', cap: 2, n: 'Il Ciclone', ico: '🌀', premio: 1800, onda: 10,
    desc: 'Il cuore della tempesta è una fortezza che gira e risucchia tutto: abbattila.',
    intro: ['Marinaio, l\'abbiamo trovato: il cuore della tempesta.', 'È una fortezza che gira su se stessa e risucchia tutto quello che ha intorno.', 'Non farti tirare dentro: spara e scappa, spara e scappa.', 'Abbattila e la bora si calma. Ultima missione del capitolo!'],
    setup(a) { const st = a.st; st.ship.lvl = 3; st.viteInizio = st.lives; st.spawnQ = SEQ([[60, 'boss', 0, { bk: 'fortezza' }], [900, 'cometa', 2], [2100, 'sciame', 8], [3300, 'cometa', 3], [4500, 'sciame', 8]]); a.banner('IL CICLONE', 'il cuore della tempesta', 150); },
    update(a) {
      const st = a.st, b = st.boss, s = st.ship;
      if (b && !b.tarato) { b.tarato = true; b.hp = b.max = 380; b.nome = 'CICLONE'; b.tinta = 'hue-rotate(160deg) saturate(1.4)'; }
      if (b && !b.enter) { const dx = b.x - (s.x + 18), dy = b.y - s.y, d = Math.hypot(dx, dy) || 1; s.x += (dx / d) * 0.38; s.y += (dy / d) * 0.38; } // il risucchio
      const persi = st.viteInizio - st.lives;
      if (st.waveT === 1800) a.radio('Sta girando più forte! Tieniti lontano!');
      a.hud(`🌀 Ciclone${b ? ` ${barra(b.hp, b.max)}` : ''}`);
      if (st.bossKills > 0) a.vinci(persi === 0 ? 3 : persi === 1 ? 2 : 1, 'Il Ciclone si è sciolto! La bora è finita: Capitolo 2 completato!');
    },
    sopra(ctx, a) { const b = a.st.boss; if (!b || b.enter) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { ctx.strokeStyle = `rgba(150,230,255,${0.12 - i * 0.02})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(b.x, b.y, 90 + i * 40 + ((a.st.t * 2) % 40), a.st.t * 0.05 + i, a.st.t * 0.05 + i + 4); ctx.stroke(); } ctx.restore(); },
  },
  /* ═════════════ 🫧 CAPITOLO 3 · L'INVASIONE DAL FONDO ═════════════ */
  {
    id: 'abissi', cap: 3, n: 'Bolle dagli abissi', ico: '🫧', premio: 2000, onda: 11,
    desc: 'Dal fondo salgono mine a bolla e meduse: attraversa la risalita per 90 secondi.',
    intro: ['Marinaio, Capitolo 3. Stavolta la minaccia viene da sotto.', 'Dal fondo stanno salendo mine a bolla, una dietro l\'altra.', 'Salgono piano ma sono tante: abbattile da lontano, quando scoppiano spargono colpi.', 'Novanta secondi. Poi scopriamo chi le manda.'],
    setup(a) {
      const st = a.st; st.ship.lvl = 3; st.durata = 5400; st.viteInizio = st.lives;
      const q = []; for (let t = 90; t < 5100; t += 240) q.push([t, 'mina', 2]);
      for (let t = 600; t < 5100; t += 750) q.push([t, 'medusa', 2]);
      for (let t = 1500; t < 5100; t += 1300) q.push([t, 'ameba', 1]);
      st.spawnQ = SEQ(q);
    },
    update(a) {
      const st = a.st, left = Math.max(0, Math.ceil((st.durata - st.waveT) / 60));
      for (const f of st.foes) if (f.k === 'mina') { if (!f.bolla) { f.bolla = true; f.x = 60 + Math.random() * (a.W - 120); f.y = a.H + 20; f.vx = -0.25; f.tinta = 'hue-rotate(190deg) saturate(1.3)'; } f.y -= 0.7; }
      if (st.waveT === 2700) a.radio('Metà risalita! Ne arrivano sempre di più!');
      const persi = st.viteInizio - st.lives;
      a.hud(`🫧 Risalita · ⏱️ ${left} s`);
      if (st.waveT >= st.durata) { for (const f of st.foes) if (!f.dead) a.hitFoe(f, 999, f.x, f.y); a.vinci(persi === 0 ? 3 : persi === 1 ? 2 : 1, 'Siamo fuori dalle bolle! E abbiamo visto da dove arrivano…'); }
    },
  },
  {
    id: 'sottomarino', cap: 3, n: 'Il sottomarino alieno', ico: '🛸', premio: 2200, onda: 11,
    desc: 'Un sottomarino alieno spunta, spara e si rituffa: abbattilo prima che scappi (100 s).',
    intro: ['Marinaio, eccolo: è un sottomarino alieno, è lui che semina le mine.', 'Spunta, spara una raffica e si rituffa. Quando è sotto non puoi colpirlo.', 'Colpiscilo quando emerge e fai attenzione alla scorta.', 'Hai cento secondi.'],
    setup(a) { const st = a.st; st.ship.lvl = 3; st.limite = 6000; st.sub = { x: a.W + 80, y: a.H / 2, hp: 140, max: 140, fuori: 0, ciclo: 0 }; st.spawnQ = SEQ([[300, 'droneLine', 4], [900, 'dart', 3], [1500, 'medusa', 2], [2100, 'droneLine', 5], [2700, 'dart', 3], [3300, 'medusa', 3], [3900, 'droneLine', 5], [4500, 'dart', 3], [5100, 'medusa', 3]]); },
    update(a) {
      const st = a.st, b = st.sub, s = st.ship, left = Math.max(0, Math.ceil((st.limite - st.waveT) / 60));
      b.ciclo++; const fase = b.ciclo % 420; // 0-60 emerge, 60-300 su, 300-360 si tuffa, 360-420 sotto
      if (fase === 0) { b.x = a.W * (0.55 + Math.random() * 0.3); b.y = 60 + Math.random() * (a.H - 120); a.radio(['Sta emergendo!', 'Eccolo che torna su!', 'Contatto! È emerso!'][Math.floor(Math.random() * 3)]); }
      b.su = fase >= 50 && fase < 310; b.vis = fase < 360 ? Math.min(1, fase / 50, (360 - fase) / 50) : 0;
      if (b.su) { b.y += Math.sin(st.t * 0.03) * 0.6; if (fase % 70 === 35) for (let i = -2; i <= 2; i++) a.enemyShot(b.x - 30, b.y, Math.atan2(s.y - b.y, s.x - b.x) + i * 0.18, 2.6); }
      if (b.su) for (const sh of st.shots) if (!sh.via && Math.abs(sh.x - b.x) < 46 && Math.abs(sh.y - b.y) < 20) { sh.via = true; sh.x = 9999; b.hp -= sh.dmg || 1; b.colpo = 4; a.burst(sh.x, sh.y, 2, a.SPR.spark, 1.5, 12); }
      if (b.su && Math.abs(s.x + 18 - b.x) < 50 && Math.abs(s.y - b.y) < 22 && !s.inv) a.enemyShot(s.x + 18, s.y, 0, 0.1);
      a.hud(`🛸 Sottomarino ${barra(Math.max(0, b.hp), b.max)} · ⏱️ ${left} s`);
      if (b.hp <= 0 && !b.giu) { b.giu = true; a.explode(b.x, b.y, true); a.explode(b.x - 30, b.y, true); st.score += 8000; return a.vinci(left >= 40 ? 3 : left >= 15 ? 2 : 1, 'Sottomarino affondato! Ma le mine venivano da più giù ancora…'); }
      if (st.waveT >= st.limite) a.perdi('Il sottomarino si è inabissato…');
    },
    draw(ctx, a) { const b = a.st.sub; if (!b || !b.vis) return; ctx.save(); ctx.globalAlpha = b.vis; if (b.colpo > 0) { b.colpo--; ctx.filter = 'brightness(2.2)'; } disegnaSub(ctx, b.x, b.y, a.st.t); ctx.restore();
      if (!b.su && b.vis) { ctx.strokeStyle = `rgba(120,220,255,${b.vis * 0.5})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(b.x, b.y + 14, 50, 8, 0, 0, TAU); ctx.stroke(); } },
  },
  {
    id: 'molo', cap: 3, n: 'Difendi il Molo Audace', ico: '⚓', premio: 2400, onda: 12,
    desc: 'L\'invasione punta al Molo Audace: non far passare nessuno per 100 secondi.',
    intro: ['Marinaio, ci siamo: vogliono sbarcare sul Molo Audace.', 'Tutto quello che tocca il molo lo rovina: è lungo, non puoi coprirlo tutto da solo.', 'Abbatti più che puoi prima che arrivi in fondo.', 'Cento secondi, e arriva la flotta a darti una mano.'],
    setup(a) {
      const st = a.st; st.molo = { hp: 40, max: 40 }; st.ship.x = 140; st.ship.lvl = 3; st.durata = 6000;
      const giro = [['droneLine', 5], ['sciame', 8], ['medusa', 2], ['snake', 6], ['dart', 3], ['cometa', 3], ['ameba', 1], ['manta', 1]], q = [];
      for (let t = 120, i = 0; t < 5700; t += Math.max(200, 340 - i * 5), i++) q.push([t, ...giro[i % giro.length]]);
      st.spawnQ = SEQ(q);
    },
    update(a) {
      const st = a.st, m = st.molo;
      for (const b of st.ebul) if (!b.hit && b.x < 30) { b.hit = true; m.hp -= 0.4; m.colpo = 6; }
      for (const f of st.foes) if (!f.dead && f.k !== 'boss' && f.x < 34) { m.hp -= f.k === 'cometa' ? 3 : 2; m.colpo = 10; st.shake = 6; a.hitFoe(f, 999, f.x, f.y); }
      m.hp = Math.max(0, m.hp);
      const left = Math.max(0, Math.ceil((st.durata - st.waveT) / 60));
      if (st.waveT === 3000) a.radio('Metà fatto! La flotta è partita da Muggia!');
      if (!m.avvisato && m.hp <= m.max * 0.35) { m.avvisato = true; a.radio('Il molo sta crollando! Non farne passare più!'); }
      if (m.hp <= 0) return a.perdi('Il Molo Audace è caduto…');
      a.hud(`⚓ Molo ${barra(m.hp, m.max)} · ⏱️ ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`);
      if (st.waveT >= st.durata) { for (const f of st.foes) if (!f.dead) a.hitFoe(f, 999, f.x, f.y); a.vinci(m.hp >= m.max * 0.75 ? 3 : m.hp >= m.max * 0.4 ? 2 : 1, 'Il Molo è salvo! Stasera tutti a passeggiare sul Molo.'); }
    },
    draw(ctx, a) { const m = a.st.molo; if (!m) return; ctx.save(); if (m.colpo > 0) { m.colpo--; ctx.filter = 'brightness(1.8)'; } disegnaMolo(ctx, a.H, m.hp / m.max); ctx.restore(); },
  },
  {
    id: 'caccia', cap: 3, n: 'Caccia ai caccia', ico: '⚡', premio: 2600, onda: 12,
    desc: 'Arrivano i caccia veloci dell\'invasione: abbattine 35 in 75 secondi.',
    intro: ['Marinaio, l\'invasione manda i suoi caccia più veloci.', 'Sono frecce e mante: arrivano, puntano e partono come missili.', 'Ne dobbiamo abbattere trentacinque in settantacinque secondi.', 'Occhio al riflesso, e buona caccia.'],
    setup(a) { const st = a.st; st.ship.lvl = 3; st.limite = 4500; st.cacciati = 0; const q = []; for (let t = 60; t < 4300; t += 150) q.push([t, 'dart', 2 + (t > 2200 ? 1 : 0)]); for (let t = 500; t < 4300; t += 700) q.push([t, 'manta', 1]); st.spawnQ = SEQ(q); },
    abbattuto(f, a) { if (f.k === 'dart' || f.k === 'manta') { a.st.cacciati++; if (a.st.cacciati === 20) a.radio('Venti! Ne mancano quindici!'); } },
    update(a) {
      const st = a.st, left = Math.max(0, Math.ceil((st.limite - st.waveT) / 60));
      a.hud(`⚡ Caccia abbattuti ${Math.min(35, st.cacciati)} di 35 · ⏱️ ${left} s`);
      if (st.cacciati >= 35) { for (const f of st.foes) if (!f.dead) a.hitFoe(f, 999, f.x, f.y); return a.vinci(left >= 20 ? 3 : left >= 8 ? 2 : 1, 'Squadriglia nemica a terra! Sei un asso.'); }
      if (st.waveT >= st.limite) a.perdi(`Ne hai abbattuti ${st.cacciati}: gli altri sono scappati…`);
    },
  },
  {
    id: 'regina', cap: 3, n: 'La Regina Medusa', ico: '🪼', premio: 3500, onda: 13,
    desc: 'In fondo agli abissi c\'è chi comanda l\'invasione: la Regina Medusa. Ultima battaglia.',
    intro: ['Marinaio, l\'abbiamo trovata. In fondo agli abissi c\'è la Regina Medusa.', 'È lei che manda mine, sottomarini e caccia.', 'Le sue figlie la proteggono: abbattile quando ti stanno addosso.', 'Questa è l\'ultima battaglia. Torna da Ammiraglio.'],
    setup(a) { const st = a.st; st.ship.lvl = 3; st.bombs = 3; st.viteInizio = st.lives; st.spawnQ = SEQ([[60, 'boss', 0, { bk: 'kraken' }]]); a.banner('LA REGINA', 'Medusa degli abissi', 160); },
    update(a) {
      const st = a.st, b = st.boss;
      if (b && !b.tarato) { b.tarato = true; b.hp = b.max = 420; b.nome = 'REGINA MEDUSA'; b.tinta = 'hue-rotate(80deg) saturate(1.5) brightness(1.15)'; }
      if (b && !b.enter && st.waveT % 420 === 0) { for (let i = 0; i < 3; i++) st.foes.push({ k: 'medusa', x: b.x - 40, y: b.y + (i - 1) * 60, y0: 0, hp: 5, r: 15, pts: 220, vx: -0.8, t: 0, tinta: 'hue-rotate(80deg)' }); a.radio(['Arrivano le figlie!', 'Altre meduse! Toglile di mezzo!'][Math.floor(Math.random() * 2)]); }
      if (b && b.hp < b.max * 0.5 && !st.meta) { st.meta = true; a.radio('È a metà! Si sta arrabbiando, attento!'); }
      const persi = st.viteInizio - st.lives;
      a.hud(`🪼 Regina Medusa${b ? ` ${barra(b.hp, b.max)}` : ''}`);
      if (st.bossKills > 0) a.vinci(persi === 0 ? 3 : persi === 1 ? 2 : 1, 'La Regina Medusa è sconfitta! Il golfo è salvo. Benvenuto tra gli Ammiragli!');
    },
  },
];
MISSIONI.forEach((m) => { m.cap ||= 1; });
export const MISSIONE = Object.fromEntries(MISSIONI.map((m) => [m.id, m]));
// 📖 i capitoli della modalità storia, con il premio di fine capitolo (lo dà il server: astro_missione)
export const CAPITOLI = [
  { n: 1, titolo: 'La pattuglia', ico: '🚀', premio: '100 💎 + la nave Pattugliatore ⚓' },
  { n: 2, titolo: 'La tempesta di Bora', ico: '🌬️', premio: '200 💎 + la nave Refolo 🌬️' },
  { n: 3, titolo: 'L\'invasione dal fondo', ico: '🫧', premio: '400 💎 + la nave Ammiraglia 🎖️ + il grado di Ammiraglio' },
];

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

/* ---------- aiuti dei capitoli 2 e 3 ---------- */
// 🌬️ raffiche: un avviso con le frecce, poi due secondi e mezzo di spinta su o giù
function vento(a, v, forza) {
  const st = a.st;
  if (!v.dir && st.waveT >= v.prossima - 60 && !v.avviso) { v.avviso = Math.random() < 0.5 ? -1 : 1; }
  if (v.avviso && st.waveT >= v.prossima) { v.dir = v.avviso; v.avviso = 0; v.t = 150; }
  if (v.dir) { st.ship.y += v.dir * forza; for (const b of st.ebul) b.y += v.dir * forza * 0.5; if (--v.t <= 0) { v.dir = 0; v.prossima = st.waveT + 240 + Math.floor(Math.random() * 180); } }
}
function disegnaVento(ctx, a, v) {
  if (!v) return; const { W, H } = a, t = a.st.t;
  if (v.avviso) { ctx.save(); ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 0.5); ctx.fillStyle = '#c8f4ff'; ctx.font = '900 28px system-ui'; ctx.textAlign = 'center'; for (let i = 0; i < 3; i++) ctx.fillText(v.avviso < 0 ? '⬆' : '⬇', W * (0.3 + i * 0.2), H / 2); ctx.restore(); }
  if (v.dir) { ctx.save(); ctx.strokeStyle = 'rgba(220,245,255,.35)'; ctx.lineWidth = 1.5; for (let i = 0; i < 26; i++) { const x = (i * 97 + t * 3) % W, y = ((i * 53 + t * 9 * v.dir) % H + H) % H; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y - v.dir * 26); ctx.stroke(); } ctx.restore(); }
}
// 🌑 buio/nebbia: un velo con dei "buchi" di luce (cerchi) e, se serve, una forma in più (il fascio del faro)
let veloCv = null;
function buio(ctx, a, luci, forza, extra, colore = '#020611') {
  const { W, H } = a; if (!veloCv) veloCv = document.createElement('canvas');
  if (veloCv.width !== Math.ceil(W) || veloCv.height !== Math.ceil(H)) { veloCv.width = Math.ceil(W); veloCv.height = Math.ceil(H); }
  const c = veloCv.getContext('2d'); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H); c.globalAlpha = forza; c.fillStyle = colore; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
  c.globalCompositeOperation = 'destination-out';
  for (const [x, y, r] of luci) { const g = c.createRadialGradient(x, y, r * 0.3, x, y, r); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  if (extra) extra(c);
  ctx.drawImage(veloCv, 0, 0, W, H);
}
function disegnaFaro(ctx, x, y) { // visto dall'alto (così va bene sia col telefono in verticale che in orizzontale)
  ctx.fillStyle = 'rgba(40,50,70,.8)'; ctx.beginPath(); ctx.arc(x, y, 34, 0, TAU); ctx.fill();
  const g = ctx.createRadialGradient(x - 6, y - 6, 4, x, y, 26); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#8a96a4');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 26, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, 19, 0, TAU); ctx.stroke();
  ctx.fillStyle = '#ffe680'; ctx.shadowColor = '#ffd23f'; ctx.shadowBlur = 22; ctx.beginPath(); ctx.arc(x, y, 10, 0, TAU); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = '#2a2f38'; for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; ctx.fillRect(x + Math.cos(a) * 29 - 2, y + Math.sin(a) * 29 - 2, 4, 4); }
}
function disegnaSub(ctx, x, y, t) {
  const g = ctx.createLinearGradient(0, y - 16, 0, y + 16); g.addColorStop(0, '#b8ffe0'); g.addColorStop(0.5, '#2e8a6a'); g.addColorStop(1, '#0a2a22');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, 46, 15, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#1a5a46'; ctx.fillRect(x - 6, y - 26, 20, 14); ctx.fillRect(x + 10, y - 32, 3, 8);
  ctx.fillStyle = '#7dffcf'; for (let i = 0; i < 4; i++) { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 0.2 + i); ctx.beginPath(); ctx.arc(x - 24 + i * 14, y, 3, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
  ctx.fillStyle = '#0a2a22'; ctx.beginPath(); ctx.moveTo(x - 44, y); ctx.lineTo(x - 56, y - 9); ctx.lineTo(x - 56, y + 9); ctx.closePath(); ctx.fill(); // eliche dietro, muso verso di te
}
function disegnaMolo(ctx, H, k) {
  ctx.fillStyle = '#3a3026'; ctx.fillRect(0, 0, 26, H);
  ctx.fillStyle = '#6a5a48'; for (let y = 0; y < H; y += 14) ctx.fillRect(2, y + 1, 22, 12);
  ctx.fillStyle = k > 0.35 ? '#ffd23f' : '#ff6b4a'; for (let y = 20; y < H; y += 60) { ctx.beginPath(); ctx.arc(22, y, 3, 0, TAU); ctx.fill(); }
  ctx.fillStyle = 'rgba(120,220,255,.25)'; ctx.fillRect(26, 0, 3, H);
}

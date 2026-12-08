// 🎱 Tombola — idea di Giugiu💜. Si gioca in diretta con la cerchia: il bot estrae (sul server, nessuno può sbirciare),
// le cartelle si segnano da sole (o a mano, per chi vuole giocare come una volta), i premi sono gemme.
let D;
export function initTombola(deps) { D = deps; }

const SMORFIA = { 1: "L'Italia", 2: 'La bambina', 3: 'La gatta', 4: 'Il maiale', 5: 'La mano', 7: 'Il vaso', 8: 'La Madonna', 9: 'La figliolanza', 10: 'I fagioli',
  11: 'I topolini', 12: 'I soldati', 13: "Sant'Antonio", 14: "L'ubriaco", 15: 'Il ragazzo', 17: 'La disgrazia', 18: 'Il sangue', 19: 'La risata', 20: 'La festa',
  22: 'Il matto', 23: 'Lo scemo', 24: 'Le guardie', 25: 'Natale', 26: 'Nannina', 27: 'Il vaso da notte', 31: 'Il padrone di casa', 32: 'Il capitone', 33: 'Gli anni di Cristo',
  34: 'La testa', 35: "L'uccellino", 36: 'Le nacchere', 37: 'Il monaco', 38: 'Le botte', 40: 'La noia', 41: 'Il coltello', 42: 'Il caffè', 43: 'La donna al balcone', 44: 'Il carcere',
  45: 'Il vino buono', 46: 'I soldi', 47: 'Il morto', 48: 'Il morto che parla', 49: 'La carne', 50: 'Il pane', 51: 'Il giardino', 52: 'La mamma', 53: 'Il vecchio', 54: 'Il cappello',
  55: 'La musica', 56: 'La caduta', 57: 'Il gobbo', 58: 'Il regalo', 60: 'Si lamenta', 61: 'Il cacciatore', 63: 'La sposa', 64: 'La giacca', 65: 'Il pianto', 66: 'Le due zitelle',
  67: 'Il totano nella chitarra', 68: 'La zuppa cotta', 69: 'Sottosopra', 70: 'Il palazzo', 72: 'La meraviglia', 73: "L'ospedale", 74: 'La grotta', 75: 'Pulcinella', 76: 'La fontana',
  77: 'Le gambe delle donne', 79: 'Il ladro', 80: 'La bocca', 81: 'I fiori', 82: 'La tavola imbandita', 83: 'Il maltempo', 84: 'La chiesa', 85: 'Le anime del purgatorio',
  86: 'La bottega', 87: 'I pidocchi', 88: 'I caciocavalli', 89: 'La vecchia', 90: 'La paura' };
const NUMERI = ['zero', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove', 'dieci', 'undici', 'dodici', 'tredici', 'quattordici', 'quindici', 'sedici', 'diciassette', 'diciotto', 'diciannove'];
const DECINE = ['', '', 'venti', 'trenta', 'quaranta', 'cinquanta', 'sessanta', 'settanta', 'ottanta', 'novanta'];
const aParole = (n) => { if (n < 20) return NUMERI[n]; const d = Math.floor(n / 10), u = n % 10; let dd = DECINE[d]; if (u === 1 || u === 8) dd = dd.slice(0, -1); return dd + (u ? (u === 3 ? 'tré' : NUMERI[u]) : ''); };
const PREMI = [['ambo', 'Ambo', 2], ['terno', 'Terno', 3], ['quaterna', 'Quaterna', 4], ['cinquina', 'Cinquina', 5], ['tombola', 'TOMBOLA!', 15]];

// ─── suoni ───
let AC = null;
const suonoOn = () => { try { return localStorage.getItem('tb-suono') !== '0'; } catch { return true; } };
const voceOn = () => { try { return localStorage.getItem('tb-voce') !== '0'; } catch { return true; } };
function ac() { if (!suonoOn()) return null; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch { return null; } }
function sBussolotti() { const a = ac(); if (!a) return; const t = a.currentTime;
  for (let i = 0; i < 9; i++) { const tt = t + i * 0.045 + Math.random() * 0.02, o = a.createOscillator(), g = a.createGain(); o.type = 'triangle'; o.frequency.value = 900 + Math.random() * 1400; g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.05, tt + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.06); o.connect(g).connect(a.destination); o.start(tt); o.stop(tt + 0.08); }
  const o = a.createOscillator(), g = a.createGain(), t2 = t + 0.5; o.type = 'sine'; o.frequency.setValueAtTime(320, t2); o.frequency.exponentialRampToValueAtTime(140, t2 + 0.12); g.gain.setValueAtTime(0.2, t2); g.gain.exponentialRampToValueAtTime(0.0001, t2 + 0.18); o.connect(g).connect(a.destination); o.start(t2); o.stop(t2 + 0.2); }
function sSegna() { const a = ac(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(660, t); o.frequency.exponentialRampToValueAtTime(990, t + 0.06); g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.15); o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.16); }
function sPremio(grande) { const a = ac(); if (!a) return; const t = a.currentTime; (grande ? [523, 659, 784, 1047, 784, 1047, 1319] : [659, 784, 1047]).forEach((f, k) => { const o = a.createOscillator(), g = a.createGain(), tt = t + k * 0.11; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.1, tt + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.5); o.connect(g).connect(a.destination); o.start(tt); o.stop(tt + 0.55); }); }
function parla(testo) { if (!voceOn() || !window.speechSynthesis) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(testo); u.lang = 'it-IT'; u.rate = 1.02; u.pitch = 1.05; const v = speechSynthesis.getVoices().find((x) => /^it/i.test(x.lang)); if (v) u.voice = v; speechSynthesis.speak(u); } catch {} }

export async function openTombola() {
  const { h, sb, S, toast, errMsg } = D;
  const { data: pid, error } = await sb.rpc('tombola_apri', { p_circle: S.circleId });
  if (error || !pid) { toast(errMsg(error)); return; }
  let partita = null, cartelle = [], stato = { stato: 'attesa', estratti: [], k: 0, premi: [], montepremi: 0 }, alive = true, poll = null, manuale = false, segnati = new Set(), visti = 0, premiVisti = new Set(), annunciato = false;
  try { manuale = localStorage.getItem('tb-manuale') === '1'; segnati = new Set(JSON.parse(localStorage.getItem('tb-segnati-' + pid) || '[]')); } catch {}
  const root = h('div', { class: 'tb-root' }); document.body.append(root); document.body.style.overflow = 'hidden';
  const top = h('div', { class: 'tb-top' }), corpo = h('div', { class: 'tb-corpo' }); root.append(top, corpo);

  async function carica() {
    const [{ data: p }, { data: c }] = await Promise.all([sb.from('tombola_partite').select('*').eq('id', pid).maybeSingle(), sb.from('tombola_cartelle').select('id,user_id,n,righe').eq('partita_id', pid).order('created_at')]);
    partita = p; cartelle = c || [];
    if (partita?.stato !== 'attesa') await aggiorna(); else { const { data } = await sb.rpc('tombola_stato', { p_partita: pid }); if (data) stato = data; }
    disegna();
  }
  async function aggiorna() {
    const { data, error: e } = await sb.rpc('tombola_stato', { p_partita: pid }); if (e || !data || !alive) return;
    const prima = stato.k, primaStato = stato.stato; stato = data;
    if (data.stato !== primaStato) { partita = { ...partita, stato: data.stato }; disegna(); }
    if (data.k > prima) nuoviNumeri(prima);
    (data.premi || []).forEach((pr) => { if (!premiVisti.has(pr.tipo)) { premiVisti.add(pr.tipo); if (visti || primaStato === 'gioco') annunciaPremio(pr); } });
    if (data.stato === 'finita' && !annunciato) { annunciato = true; setTimeout(fine, 1800); }
    aggiornaGioco();
  }
  const mie = () => cartelle.filter((c) => c.user_id === S.me.id);
  const mmss = (iso) => { const t = Math.max(0, Math.round((new Date(iso) - Date.now()) / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
  const conto = setInterval(() => { if (!alive) return clearInterval(conto); const el = root.querySelector('.tb-conto-n'); if (el && stato.parte_alle) { el.textContent = mmss(stato.parte_alle); if (new Date(stato.parte_alle) <= Date.now() && partita?.stato === 'attesa') carica(); } }, 1000);
  const giocatori = () => { const m = new Map(); cartelle.forEach((c) => m.set(c.user_id, (m.get(c.user_id) || 0) + 1)); return m; };

  function testata() {
    top.replaceChildren(h('button', { class: 'tb-x', onclick: chiudi }, '✕'), h('div', { class: 'tb-tit' }, h('b', {}, '🎱 Tombola'), h('small', {}, 'idea di Giugiu💜')),
      h('button', { class: 'tb-b', title: 'suoni', onclick: (e) => { try { localStorage.setItem('tb-suono', suonoOn() ? '0' : '1'); } catch {} e.currentTarget.textContent = suonoOn() ? '🔊' : '🔇'; } }, suonoOn() ? '🔊' : '🔇'),
      h('button', { class: 'tb-b', title: 'voce', onclick: (e) => { try { localStorage.setItem('tb-voce', voceOn() ? '0' : '1'); } catch {} e.currentTarget.textContent = voceOn() ? '🗣️' : '🤐'; if (voceOn()) parla('Ciao!'); } }, voceOn() ? '🗣️' : '🤐'));
  }
  function cartellaEl(c, grande = true) {
    const estr = new Set(stato.estratti || []), mia = c.user_id === S.me.id;
    const el = h('div', { class: 'tb-cart' + (grande ? '' : ' mini') + (mia ? ' mia' : '') });
    for (let r = 0; r < 3; r++) { const riga = h('div', { class: 'tb-riga' });
      for (let col = 0; col < 9; col++) { const v = c.righe[r * 9 + col];
        if (!v) { riga.append(h('div', { class: 'tb-cella vuota' })); continue; }
        const uscito = estr.has(v), key = c.id + ':' + v, fagiolo = manuale && mia ? segnati.has(key) : uscito;
        const cella = h('div', { class: 'tb-cella' + (fagiolo ? ' segnato' : '') + (uscito && !fagiolo ? ' da-segnare' : ''), 'data-v': v }, h('span', {}, v));
        if (manuale && mia) cella.onclick = () => { if (!uscito) { cella.classList.remove('no'); void cella.offsetWidth; cella.classList.add('no'); return; } if (segnati.has(key)) return; segnati.add(key); try { localStorage.setItem('tb-segnati-' + pid, JSON.stringify([...segnati])); } catch {} cella.classList.add('segnato'); cella.classList.remove('da-segnare'); sSegna(); };
        riga.append(cella); }
      el.append(riga); }
    return el;
  }
  // ───── sala d'attesa
  function lobby() {
    const g = giocatori(), io = mie().length, saldo = S.gemme?.saldo ?? 0;
    corpo.replaceChildren(
      h('div', { class: 'tb-banco' }, h('div', { class: 'tb-tabellone-mini' }, '🎱'), h('div', {}, h('small', {}, 'MONTEPREMI'), h('b', {}, `${stato.montepremi ?? 0} 💎`), h('small', {}, `Ogni cartella ${partita?.prezzo || 5} 💎 · si vince quello che mettono i giocatori`))),
      h('div', { class: 'tb-premi-lista' }, PREMI.map(([, nome], i) => h('span', {}, `${nome.replace('!', '')} ${[10, 15, 15, 20, 40][i]}%`))),
      h('h3', { class: 'tb-h' }, `👥 Al tavolo (${g.size})`),
      g.size ? h('div', { class: 'tb-giocatori' }, [...g].map(([u, n]) => { const p = D.person(u) || { username: '…' }; return h('div', { class: 'tb-gioc' }, D.avatarEl({ ...p, id: u }, 'sm'), h('b', {}, p.username), h('small', {}, '🎫'.repeat(n))); }))
        : h('p', { class: 'tb-vuoto' }, 'Ancora nessuno al tavolo: prendi una cartella e chiama gli amici!'),
      io ? h('div', { class: 'tb-mie' }, h('h3', { class: 'tb-h' }, `🎫 Le tue cartelle (${io}/3)`), mie().map((c) => cartellaEl(c))) : '',
      // ⏱️ conto alla rovescia: parte da solo 3 minuti dopo che arriva il secondo giocatore
      stato.parte_alle ? h('div', { class: 'tb-conto' }, '⏱️ Si parte tra ', h('b', { class: 'tb-conto-n' }, mmss(stato.parte_alle)), h('small', {}, 'Prendi le cartelle adesso: dopo non si può più!'))
        : h('p', { class: 'tb-info' }, g.size >= 2 ? '' : io ? '⏳ Appena entra un altro giocatore parte il conto alla rovescia di 3 minuti. Se in 24 ore non arriva nessuno, ti restituisco le gemme.' : '🎫 Prendi una cartella: quando al tavolo siete in 2, dopo 3 minuti il bot comincia a estrarre.'),
      h('div', { class: 'tb-azioni' },
        io < 3 ? h('button', { class: 'tb-btn oro', onclick: compra, disabled: saldo < (partita?.prezzo || 5) }, io ? `🎫 Un'altra cartella · ${partita?.prezzo || 5} 💎` : `🎫 Prendi una cartella · ${partita?.prezzo || 5} 💎`) : '',
        g.size >= 2 && io ? h('button', { class: 'tb-btn verde', onclick: inizia }, '▶ Parti subito, senza aspettare') : '',
        h('button', { class: 'tb-btn', onclick: chiama }, '📣 Chiama la cerchia in chat'),
        h('label', { class: 'tb-manuale' }, h('input', { type: 'checkbox', checked: manuale, onchange: (e) => { manuale = e.target.checked; try { localStorage.setItem('tb-manuale', manuale ? '1' : '0'); } catch {} disegna(); } }), ' Segno i numeri a mano, come una volta')),
      saldo < (partita?.prezzo || 5) && io < 3 ? h('p', { class: 'tb-vuoto' }, `Ti servono ${partita?.prezzo || 5} 💎 per una cartella: le guadagni giocando agli altri giochi.`) : '');
  }
  async function compra(e) { e.currentTarget.disabled = true; ac(); const { error: er } = await sb.rpc('tombola_compra', { p_partita: pid, p_quante: 1 }); if (er) { toast(errMsg(er)); e.currentTarget.disabled = false; return; } sSegna(); D.loadGemme?.(); await carica(); }
  async function inizia(e) { e.currentTarget.disabled = true; ac(); const { error: er } = await sb.rpc('tombola_inizia', { p_partita: pid }); if (er) { toast(errMsg(er)); e.currentTarget.disabled = false; return; } await carica(); }
  async function chiama(e) { e.currentTarget.disabled = true; const { error: er } = await sb.from('messages').insert({ circle_id: S.circleId, user_id: S.me.id, body: `🎱 TOMBOLA · si gioca!\nMontepremi ${stato.montepremi ?? 0} 💎 · cartella ${partita?.prezzo || 5} 💎\nPrendi la tua cartella prima che inizi l'estrazione` }); toast(er ? errMsg(er) : 'Ho chiamato la cerchia! 📣'); }

  // ───── estrazione
  let ballEl, smorfiaEl, contaEl, tabEl, premiEl, cartBox, anelloEl;
  function gioco() {
    ballEl = h('div', { class: 'tb-palla' }, h('b', {}, '—')); smorfiaEl = h('div', { class: 'tb-smorfia' }, 'Si mescolano i numeri…'); contaEl = h('div', { class: 'tb-conta' }, '');
    anelloEl = h('div', { class: 'tb-anello' });
    tabEl = h('div', { class: 'tb-tab' }, Array.from({ length: 90 }, (_, i) => h('span', { 'data-n': i + 1 }, i + 1)));
    premiEl = h('div', { class: 'tb-premi' }); cartBox = h('div', { class: 'tb-mie' });
    corpo.replaceChildren(h('div', { class: 'tb-estr' }, h('div', { class: 'tb-palla-box' }, anelloEl, ballEl), h('div', { class: 'tb-estr-t' }, smorfiaEl, contaEl, h('div', { class: 'tb-ultimi' }))), premiEl, cartBox,
      h('details', { class: 'tb-tab-box', open: !mie().length }, h('summary', {}, '🔢 Tabellone'), tabEl));
    visti = stato.k; aggiornaGioco(true);
  }
  function aggiornaGioco(tutto) {
    if (!tabEl) return; const estr = stato.estratti || [], ultimo = estr[estr.length - 1];
    const set = new Set(estr); tabEl.querySelectorAll('span').forEach((s) => s.classList.toggle('on', set.has(+s.dataset.n)));
    if (ultimo) { tabEl.querySelector(`[data-n="${ultimo}"]`)?.classList.add('ultimo'); }
    contaEl.textContent = `${estr.length} di 90 estratti · montepremi ${stato.montepremi ?? 0} 💎`;
    corpo.querySelector('.tb-ultimi')?.replaceChildren(...estr.slice(-6, -1).reverse().map((n) => h('i', {}, n)));
    if (tutto && ultimo) { ballEl.firstChild.textContent = ultimo; smorfiaEl.textContent = SMORFIA[ultimo] || ''; }
    premiEl.replaceChildren(...PREMI.map(([k, nome]) => { const pr = (stato.premi || []).find((x) => x.tipo === k), mio = pr?.vincitori?.some((v) => v.user_id === S.me.id);
      return h('div', { class: 'tb-premio' + (pr ? ' preso' : '') + (mio ? ' mio' : '') }, h('b', {}, nome.replace('!', '')), h('small', {}, pr ? pr.vincitori.map((v) => v.username).join(', ') : '—'), pr ? h('em', {}, `+${pr.gemme} 💎`) : ''); }));
    cartBox.replaceChildren(...(mie().length ? [h('h3', { class: 'tb-h' }, manuale ? '🎫 Le tue cartelle · tocca i numeri usciti' : '🎫 Le tue cartelle'), ...mie().map((c) => cartellaEl(c))] : [h('p', { class: 'tb-vuoto' }, '👀 Stai guardando: questa partita è già cominciata. Alla prossima prendi una cartella!')]));
    if (stato.stato === 'gioco' && partita?.inizio_at) { const prossimo = new Date(stato.inizio_at).getTime() + stato.k * stato.intervallo_ms; anelloEl.style.setProperty('--dur', stato.intervallo_ms + 'ms'); anelloEl.classList.remove('gira'); void anelloEl.offsetWidth; if (prossimo > Date.now()) anelloEl.classList.add('gira'); }
  }
  function nuoviNumeri(prima) {
    const estr = stato.estratti || [], nuovo = estr[estr.length - 1]; if (!nuovo) return;
    sBussolotti(); ballEl.classList.remove('esce'); void ballEl.offsetWidth; ballEl.classList.add('esce');
    setTimeout(() => { ballEl.firstChild.textContent = nuovo; smorfiaEl.textContent = SMORFIA[nuovo] || ''; parla(`${aParole(nuovo)}${SMORFIA[nuovo] ? '. ' + SMORFIA[nuovo] : ''}`);
      const mio = mie().some((c) => c.righe.includes(nuovo)); if (mio) { navigator.vibrate?.(15); if (!manuale) sSegna(); }
      cartBox?.querySelectorAll(`[data-v="${nuovo}"]`).forEach((c) => { c.classList.add('appena'); setTimeout(() => c.classList.remove('appena'), 1500); });
    }, 520);
  }
  function annunciaPremio(pr) {
    const mio = pr.vincitori.some((v) => v.user_id === S.me.id), nome = PREMI.find((p) => p[0] === pr.tipo)?.[1] || pr.tipo, grande = pr.tipo === 'tombola';
    sPremio(grande || mio); setTimeout(() => parla(`${nome.replace('!', '')}! ${pr.vincitori.map((v) => v.username).join(' e ')}`), 900);
    const b = h('div', { class: 'tb-annuncio' + (grande ? ' grande' : '') + (mio ? ' mio' : '') }, h('b', {}, nome), h('span', {}, `${pr.vincitori.map((v) => v.username).join(', ')} · +${pr.gemme} 💎`));
    root.append(b); setTimeout(() => b.classList.add('via'), grande ? 3400 : 2400); setTimeout(() => b.remove(), grande ? 4000 : 3000);
    if (mio) { navigator.vibrate?.([30, 50, 30]); coriandoli(grande ? 40 : 18); D.loadGemme?.(); }
  }
  function coriandoli(n) { for (let k = 0; k < n; k++) { const s = h('span', { class: 'bo-fly' }, ['🎉', '✨', '💎', '🎊', '⭐'][k % 5]); s.style.left = innerWidth / 2 + 'px'; s.style.top = innerHeight * 0.4 + 'px'; s.style.zIndex = 200; s.style.setProperty('--dx', (Math.random() - 0.5) * 380 + 'px'); s.style.setProperty('--dy', -60 - Math.random() * 320 + 'px'); s.style.animationDelay = k * 25 + 'ms'; document.body.append(s); setTimeout(() => s.remove(), 1800); } }
  function fine() {
    if (!alive) return; clearInterval(poll); poll = null;
    const mieVincite = (stato.premi || []).filter((p) => p.vincitori.some((v) => v.user_id === S.me.id)), tot = mieVincite.reduce((a, p) => a + p.gemme, 0), tomb = (stato.premi || []).find((p) => p.tipo === 'tombola');
    const p = h('div', { class: 'tb-over' }, h('div', { class: 'tb-fine' }, h('div', { style: 'font-size:3.4rem' }, '🎱'), h('h2', {}, tomb ? `Tombola di ${tomb.vincitori.map((v) => v.username).join(' e ')}!` : 'Partita finita'),
      tot ? h('p', { class: 'tb-vinto' }, `Hai vinto ${tot} 💎 (${mieVincite.map((x) => PREMI.find((q) => q[0] === x.tipo)?.[1].replace('!', '')).join(', ')})`) : h('p', {}, mie().length ? 'Stavolta niente premi… la prossima è tua!' : 'Alla prossima prendi una cartella!'),
      h('div', { class: 'tb-premi' }, PREMI.map(([k, nome]) => { const pr = (stato.premi || []).find((x) => x.tipo === k); return h('div', { class: 'tb-premio' + (pr ? ' preso' : '') }, h('b', {}, nome.replace('!', '')), h('small', {}, pr ? pr.vincitori.map((v) => v.username).join(', ') : '—'), pr ? h('em', {}, `+${pr.gemme} 💎`) : ''); })),
      h('button', { class: 'tb-btn oro', onclick: async () => { p.remove(); chiudiCanali(); const { data: nuovo } = await sb.rpc('tombola_apri', { p_circle: S.circleId }); alive = false; root.remove(); document.body.style.overflow = ''; if (nuovo) openTombola(); } }, '🎱 Nuova partita'),
      h('button', { class: 'tb-btn', onclick: chiudi }, 'Esci')));
    root.append(p); if (tot) coriandoli(30);
  }
  function disegna() { testata(); if (!partita) return;
    if (partita.stato === 'annullata') { corpo.replaceChildren(h('div', { class: 'tb-banco' }, h('div', { class: 'tb-tabellone-mini' }, '🎱'), h('div', {}, h('b', {}, 'Tavolo chiuso'), h('small', {}, 'Nessuno è arrivato: le gemme delle cartelle sono state restituite.'))),
      h('button', { class: 'tb-btn oro', onclick: async () => { chiudiCanali(); alive = false; root.remove(); document.body.style.overflow = ''; openTombola(); } }, '🎱 Apri un tavolo nuovo')); return; }
    if (partita.stato === 'attesa') { lobby(); tabEl = null; } else { if (!tabEl) gioco(); else aggiornaGioco(); if (!poll && partita.stato === 'gioco') poll = setInterval(aggiorna, 1200); } }
  // ───── realtime
  const ch = sb.channel('tombola-' + pid + Math.random())
    .on('postgres_changes', { event: '*', schema: 'public', table: 'tombola_partite', filter: `id=eq.${pid}` }, () => carica())
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'tombola_cartelle', filter: `partita_id=eq.${pid}` }, () => { if (partita?.stato === 'attesa') carica(); })
    .subscribe();
  const chiudiCanali = () => { try { sb.removeChannel(ch); } catch {} clearInterval(poll); };
  function chiudi() { alive = false; chiudiCanali(); try { speechSynthesis.cancel(); } catch {} root.remove(); document.body.style.overflow = ''; }
  await carica();
  // se la partita era già finita (riapertura), mostra il riepilogo
  if (partita?.stato === 'finita') { annunciato = true; (stato.premi || []).forEach((pr) => premiVisti.add(pr.tipo)); fine(); }
  else (stato.premi || []).forEach((pr) => premiVisti.add(pr.tipo));
}

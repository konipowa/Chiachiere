// 🏰 «Tesoro di Miramare»: slot moderna a 5 rulli e 3 righe, 10 linee.
// Lo scrigno è jolly e, se ne escono 3, dà 10 giri gratis con un simbolo che si espande (e una skin in regalo).
// Dopo una vincita si può incassare o raddoppiare (rosso o nero). Tutto lo decide il server: slot_gira, slot_raddoppia, slot_incassa.
import { SIMBOLI, NOMI, PAGA, SCRIGNO, LINEE, COLORI } from './miramare-simboli.js?v=190';
import { tono, botto, campanelle, monete } from './slot.js?v=190';

const fmt = (n) => Number(n || 0).toLocaleString('it-IT');
const attesa = (ms) => new Promise((r) => setTimeout(r, ms));

export function apriMiramare({ h, T, saldo, sb, toast, errMsg, onSaldo, onGemme, onSkin, SKINS, confetti, onChiudi }) {
  const simb = (s, extra = '') => { const d = h('div', { class: 'mi-s ' + extra, 'data-s': s }); d.innerHTML = SIMBOLI[s]; return d; };
  const caso = () => { const r = Math.random(); return r < 0.62 ? Math.floor(Math.random() * 5) : r < 0.95 ? 5 + Math.floor(Math.random() * 4) : 9; };
  // stato
  let credito = saldo, vincita = 0, idTiro = null, rimasti = T.rimasti, gira = false, auto = false;
  const reels = Array.from({ length: 5 }, () => h('div', { class: 'mi-reel' }, h('div', { class: 'mi-strip' }, [caso(), caso(), caso()].map((s) => simb(s)))));
  const svgLinee = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svgLinee.setAttribute('class', 'mi-linee');
  const nums = (lato) => h('div', { class: 'mi-num ' + lato }, [4, 2, 9, 7, 1, 6, 10, 8, 3, 5].map((n) => h('i', { style: `--c:${COLORI[n - 1]}`, 'data-l': n - 1 }, n)));
  const msg = h('div', { class: 'mi-msg' }, 'Buona fortuna, marinaio!');
  const elCred = h('b', {}), elPunt = h('b', {}, `${T.costo} ${T.valuta}`), elGiraC = h('small', {}, `${T.costo} ${T.valuta}`), elVinc = h('b', {}, '0'), elGiri = h('b', {});
  const bGira = h('button', { class: 'mi-gira', onclick: () => giro() }, h('span', {}, 'GIRA'), elGiraC);
  const bAuto = h('button', { class: 'mi-b', onclick: () => { auto = !auto; bAuto.classList.toggle('on', auto); if (auto && !gira) giro(); } }, 'AUTO');
  const bTab = h('button', { class: 'mi-b', onclick: () => tabella() }, 'PREMI');
  const bRadd = h('button', { class: 'mi-b rosso', onclick: () => raddoppia() }, 'RADDOPPIA');
  const bInc = h('button', { class: 'mi-b verde', onclick: () => incassa() }, 'INCASSA');
  const tasti = h('div', { class: 'mi-tasti' }, bTab, bAuto, bGira);
  const campo = h('div', { class: 'mi-campo' }, nums('sx'), h('div', { class: 'mi-rulli' }, reels, svgLinee), nums('dx'));
  const mac = h('div', { class: 'mi-mac' },
    h('div', { class: 'mi-testa' }, h('div', { class: 'mi-castello' }), h('div', { class: 'mi-titolo' }, h('small', {}, 'il tesoro di'), h('b', {}, 'MIRAMARE')), h('div', { class: 'mi-onde' })),
    campo, msg,
    h('div', { class: 'mi-pann' }, h('div', {}, h('small', {}, 'CREDITO'), elCred), T.puntate ? h('div', { class: 'mi-punt' }, h('button', { 'aria-label': 'Meno', onclick: () => cambiaPuntata(-1) }, '−'), h('div', {}, h('small', {}, 'PUNTATA'), elPunt), h('button', { 'aria-label': 'Più', onclick: () => cambiaPuntata(1) }, '+')) : h('div', {}, h('small', {}, 'PUNTATA'), elPunt), h('div', { class: 'mi-pv' }, h('small', {}, 'VINCITA'), elVinc), T.max ? h('div', {}, h('small', {}, 'GIRI OGGI'), elGiri) : null),
    tasti);
  const ov = h('div', { class: 'mi-ov' }, h('button', { class: 'topo-x mi-x', 'aria-label': 'Chiudi', onclick: () => chiudi() }, '✕'), mac);
  document.body.append(ov); requestAnimationFrame(() => ov.classList.add('on'));
  const aggiorna = () => { elCred.textContent = `${fmt(credito)} ${T.valuta}`; elVinc.textContent = fmt(vincita); elGiri.textContent = rimasti == null ? '∞' : rimasti; };
  aggiorna();
  // 🎚️ puntata regolabile (slot del Rione): 1, 2, 5 o 10 a linea, su 10 linee
  const tettoLinea = T.tetto / T.linea;
  function cambiaPuntata(d) {
    if (gira || !T.puntate) return;
    const i = Math.max(0, Math.min(T.puntate.length - 1, T.puntate.indexOf(T.linea) + d));
    T.linea = T.puntate[i]; T.costo = T.linea * 10; T.tetto = tettoLinea * T.linea;
    elPunt.textContent = elGiraC.textContent = `${T.costo} ${T.valuta}`; tono(600 + i * 150, 0, 0.04, 0.08, 'triangle');
    try { localStorage.setItem('mi-puntata', T.linea); } catch {}
  }
  if (T.puntate) { const v = +(() => { try { return localStorage.getItem('mi-puntata'); } catch { return 0; } })(); if (T.puntate.includes(v)) { T.linea = v; cambiaPuntata(0); } }
  async function chiudi() { auto = false; if (idTiro && vincita) await incassa(true); ov.classList.remove('on'); setTimeout(() => { ov.remove(); onChiudi?.(); }, 300); }

  // ——— i rulli ———
  const altezza = () => reels[0].clientHeight / 3;
  function giraRulli(g, tempi) {
    return Promise.all(reels.map((r, k) => new Promise((ok) => {
      const st = r.firstChild, ora = [...st.children].slice(0, 3), giro = Array.from({ length: 10 + k * 4 }, () => simb(caso()));
      const fine = [0, 1, 2].map((i) => simb(g[k * 3 + i]));
      st.replaceChildren(...ora, ...giro, ...fine); st.style.transition = 'none'; st.style.transform = 'translateY(0)'; void st.offsetHeight;
      const hC = altezza(), n = st.children.length;
      r.classList.add('va'); st.style.transition = `transform ${tempi[k]}ms cubic-bezier(.25,.6,.3,1.06)`; st.style.transform = `translateY(-${(n - 3) * hC}px)`;
      setTimeout(() => { r.classList.remove('va'); st.style.transition = 'none'; st.replaceChildren(...fine); st.style.transform = 'translateY(0)'; botto(0, 0.18);
        if (g.slice(k * 3, k * 3 + 3).includes(9)) { fine.forEach((c) => c.dataset.s === '9' && c.classList.add('arriva')); tono(660 + k * 110, 0, 0.05, 0.25, 'triangle'); }
        ok(); }, tempi[k]);
    })));
  }
  const cella = (k, row) => reels[k].firstChild.children[row];
  function pulisci() { svgLinee.replaceChildren(); ov.querySelectorAll('.mi-s.vince, .mi-s.arriva').forEach((c) => c.classList.remove('vince', 'arriva')); reels.forEach((r) => r.querySelector('.mi-esp')?.remove()); ov.querySelectorAll('.mi-num i.on').forEach((x) => x.classList.remove('on')); }
  function disegnaLinea(l, n) {
    const rb = svgLinee.getBoundingClientRect(), pts = LINEE[l].map((row, k) => { const c = cella(k, row).getBoundingClientRect(); return `${c.left - rb.left + c.width / 2},${c.top - rb.top + c.height / 2}`; });
    svgLinee.setAttribute('viewBox', `0 0 ${rb.width} ${rb.height}`);
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'polyline'); p.setAttribute('points', pts.join(' ')); p.setAttribute('stroke', COLORI[l]);
    svgLinee.append(p);
    for (let k = 0; k < n; k++) { const c = cella(k, LINEE[l][k]); c.classList.add('vince'); c.style.setProperty('--c', COLORI[l]); }
    ov.querySelectorAll(`.mi-num i[data-l="${l}"]`).forEach((x) => x.classList.add('on'));
  }
  // mostra le vincite una linea alla volta
  async function mostraVincite(e, puntLinea, sp = null) {
    for (const w of e.linee) { pulisci(); disegnaLinea(w.l, w.n); msg.textContent = `Linea ${w.l + 1}: ${w.n} × ${NOMI[w.s]} = ${fmt(w.v * puntLinea)} ${T.valuta}`; tono(880 + w.v, 0, 0.04, 0.15, 'triangle'); await attesa(e.linee.length > 4 ? 650 : 900); }
    if (e.scrigni >= 3) { pulisci(); ov.querySelectorAll('.mi-s[data-s="9"]').forEach((c) => c.classList.add('vince')); msg.textContent = `${e.scrigni} scrigni: ${fmt(SCRIGNO[Math.min(5, e.scrigni)] * 10 * puntLinea)} ${T.valuta}`; await attesa(900); }
    if (e.esp && sp != null) {
      pulisci(); for (const k of e.esp.rulli) { const big = simb(sp, 'mi-esp'); reels[k].append(big); }
      campanelle(); msg.textContent = `${NOMI[sp]} si espande su ${e.esp.rulli.length} rulli: ${fmt(e.esp.v * puntLinea)} ${T.valuta}!`; await attesa(1600);
    }
    pulisci();
  }
  async function conta(da, a, el) { const passi = 24; for (let i = 1; i <= passi; i++) { el.textContent = fmt(Math.round(da + ((a - da) * i) / passi)); if (i % 3 === 0) tono(1400 + i * 30, 0, 0.02, 0.04, 'sine'); await attesa(30); } }

  // ——— un giro ———
  async function giro() {
    if (gira) return;
    if (T.max && rimasti === 0) { auto = false; bAuto.classList.remove('on'); return toast(`Per oggi basta così: massimo ${T.max} giri al giorno con le gemme 🙂`, 3500); }
    if (idTiro && vincita) { credito += vincita; onSaldo?.(credito); } // il server la accredita da solo al giro dopo
    idTiro = null; vincita = 0; aggiorna(); setTasti(false);
    if (credito < T.costo) { auto = false; bAuto.classList.remove('on'); return toast(`Ti servono ${T.costo} ${T.valuta}`, 3000); }
    gira = true; bGira.disabled = true; pulisci(); msg.textContent = 'Buona fortuna!';
    const { data: r, error } = await sb.rpc('slot_gira_puntata', { p_tipo: T.tipo, p_linea: T.linea });
    if (error) { gira = false; bGira.disabled = false; auto = false; bAuto.classList.remove('on'); return toast(errMsg(error), 3500); }
    credito -= T.costo; if (r.rimasti != null) rimasti = r.rimasti; aggiorna(); onSaldo?.(credito);
    const tic = setInterval(() => tono(700 + Math.random() * 300, 0, 0.012, 0.02), 75);
    const tempi = [700, 900, 1100, 1300, 1500];
    // se i primi rulli hanno già 2 scrigni, gli ultimi girano più a lungo (suspense)
    const sc2 = [0, 1, 2].reduce((a, k) => a + (r.g.slice(k * 3, k * 3 + 3).includes(9) ? 1 : 0), 0) >= 2;
    if (sc2) { tempi[3] = 2200; tempi[4] = 3000; }
    await giraRulli(r.g, tempi); clearInterval(tic);
    let tot = r.e.v;
    if (r.e.v) await mostraVincite(r.e, r.linea);
    if (r.giri?.length) tot = await giriGratis(r, tot);
    if (r.gemme) { onGemme?.(r.gemme); msg.textContent = `🧭 Il Capitano ti regala ${r.gemme} 💎!`; campanelle(); await attesa(1400); }
    gira = false; bGira.disabled = false;
    if (r.vincita > 0) {
      idTiro = r.id; vincita = r.vincita;
      const grande = r.vincita >= T.costo * 20;
      if (grande) await grandeVincita(r.vincita); else campanelle();
      await conta(0, vincita, elVinc);
      msg.textContent = auto ? `Hai vinto ${fmt(vincita)} ${T.valuta}!` : `Hai vinto ${fmt(vincita)} ${T.valuta}! Incassi o raddoppi?`;
      if (auto) { await incassa(); await attesa(500); if (auto) giro(); return; }
      setTasti(true);
    } else {
      msg.textContent = 'Niente questa volta… ritenta!';
      if (auto) { await attesa(600); if (auto) giro(); }
    }
  }
  function setTasti(vinto) { tasti.replaceChildren(...(vinto ? [bRadd, bInc, bGira] : [bTab, bAuto, bGira])); }

  // ——— giri gratis ———
  async function giriGratis(r, tot) {
    ov.querySelectorAll('.mi-s[data-s="9"]').forEach((c) => c.classList.add('vince'));
    campanelle(); await attesa(900);
    // lo scrigno si apre e sceglie il simbolo speciale
    const giraSimb = simb(0, 'mi-fs-s'), lay = h('div', { class: 'mi-fs' }, h('div', { class: 'mi-fs-t' }, '🧰 10 GIRI GRATIS!'), h('div', { class: 'mi-fs-box' }, giraSimb), h('div', { class: 'mi-fs-d' }, 'Lo scrigno sceglie il simbolo speciale…'));
    ov.append(lay); requestAnimationFrame(() => lay.classList.add('on'));
    for (let i = 0; i < 22; i++) { giraSimb.dataset.s = i % 9; giraSimb.innerHTML = SIMBOLI[i % 9]; tono(500 + (i % 9) * 60, 0, 0.03, 0.05, 'square'); await attesa(60 + i * 6); }
    giraSimb.dataset.s = r.sp; giraSimb.innerHTML = SIMBOLI[r.sp]; giraSimb.classList.add('scelto'); campanelle();
    lay.querySelector('.mi-fs-d').textContent = `Il simbolo speciale è: ${NOMI[r.sp]}! Se esce su abbastanza rulli si espande e paga su tutte le linee.`;
    await attesa(2200); lay.classList.remove('on'); setTimeout(() => lay.remove(), 400);
    mac.classList.add('fs'); const spBadge = h('div', { class: 'mi-sp' }, h('small', {}, 'SPECIALE'), simb(r.sp)); mac.append(spBadge);
    let n = 0, totale = 10;
    for (const f of r.giri) {
      n++; msg.textContent = `Giro gratis ${n} di ${totale}`; pulisci();
      await giraRulli(f.g, [500, 650, 800, 950, 1100]);
      if (f.e.scrigni >= 3) { totale += 10; msg.textContent = `🧰 Altri 10 giri gratis!`; campanelle(); await attesa(1000); }
      if (f.e.v) { const prima = tot; tot += f.e.v; await mostraVincite(f.e, r.linea, r.sp); await conta(prima * r.linea, Math.min(tot * r.linea, r.vincita), elVinc); }
      await attesa(250);
    }
    mac.classList.remove('fs'); spBadge.remove();
    // fine: riepilogo e skin in regalo
    const sk = r.skin && SKINS.find((x) => `${x.gioco}-${x.id}` === r.skin.skin);
    const fine = h('div', { class: 'mi-fs on' }, h('div', { class: 'mi-fs-t' }, 'GIRI GRATIS FINITI'), h('div', { class: 'mi-fs-v' }, `${fmt(r.vincita)} ${T.valuta}`),
      sk ? h('div', { class: 'mi-fs-skin' }, h('span', {}, sk.ico), h('div', {}, h('b', {}, `Skin «${sk.nome}» per ${r.skin.giorni === 1 ? '1 giorno' : r.skin.giorni + ' giorni'}!`), h('small', {}, `già attiva in ${sk.gnome}`))) : null,
      h('button', { class: 'btn', onclick: () => { fine.classList.remove('on'); setTimeout(() => fine.remove(), 300); } }, 'Evviva!'));
    ov.append(fine); confetti?.(fine); monete(); if (sk) onSkin?.(sk, r.skin);
    await new Promise((ok) => fine.querySelector('.btn').addEventListener('click', ok));
    return tot;
  }
  async function grandeVincita(v) {
    const lay = h('div', { class: 'mi-big' }, h('div', { class: 'mi-big-t' }, v >= T.costo * 100 ? 'SUPER VINCITA!' : 'GRANDE VINCITA!'), h('div', { class: 'mi-big-v' }, '0'));
    ov.append(lay); confetti?.(lay); campanelle(); monete();
    await conta(0, v, lay.querySelector('.mi-big-v')); await attesa(1400); lay.classList.add('via'); setTimeout(() => lay.remove(), 400);
  }

  // ——— incassa / raddoppia ———
  async function incassa(silenzio = false) {
    if (!idTiro || !vincita) return;
    const id = idTiro, v = vincita; idTiro = null; vincita = 0; setTasti(false);
    credito += v; aggiorna(); onSaldo?.(credito);
    if (!silenzio) { msg.textContent = `+${fmt(v)} ${T.valuta} nel credito`; monete(); }
    await sb.rpc('slot_incassa', { p_id: id });
  }
  function raddoppia() {
    if (!idTiro || !vincita) return;
    const storia = [], carta = h('div', { class: 'mi-carta dorso' }), elV = h('b', {}, `${fmt(vincita)} ${T.valuta}`), elS = h('div', { class: 'mi-storia' });
    let busy = false;
    const scegli = async (col) => {
      if (busy) return; busy = true;
      const { data: r, error } = await sb.rpc('slot_raddoppia', { p_id: idTiro, p_colore: col });
      if (error) { busy = false; toast(errMsg(error), 3000); return; }
      carta.classList.remove('dorso'); carta.classList.add('gira'); carta.textContent = r.seme; carta.dataset.col = r.colore;
      storia.unshift(r.seme); elS.replaceChildren(...storia.slice(0, 5).map((s) => h('i', { class: ['♥', '♦'].includes(s) ? 'r' : '' }, s)));
      if (r.ok) { vincita = r.vincita; elV.textContent = `${fmt(vincita)} ${T.valuta}`; campanelle(); lay.querySelector('.mi-g-t').textContent = 'Indovinato! Doppio!';
        if (r.raddoppi >= 5) { await attesa(1200); chiudiG(); return incassa(); }
        await attesa(1100); carta.classList.remove('gira'); carta.classList.add('dorso'); carta.textContent = ''; busy = false;
      } else { tono(200, 0, 0.08, 0.4, 'sawtooth'); tono(140, 0.2, 0.08, 0.5, 'sawtooth'); vincita = 0; idTiro = null; elV.textContent = `0 ${T.valuta}`; lay.querySelector('.mi-g-t').textContent = 'Peccato… persa!';
        await attesa(1500); chiudiG(); aggiorna(); setTasti(false); msg.textContent = 'Il raddoppio è andato male… ritenta!'; }
    };
    const lay = h('div', { class: 'mi-gamble' }, h('div', { class: 'mi-g-t' }, 'Rosso o nero?'), h('div', {}, 'In gioco: ', elV), carta, elS,
      h('div', { class: 'mi-g-b' }, h('button', { class: 'mi-b rosso', onclick: () => scegli('rosso') }, '♥ ROSSO ♦'), h('button', { class: 'mi-b nero', onclick: () => scegli('nero') }, '♣ NERO ♠')),
      h('button', { class: 'mi-b verde', onclick: () => { if (busy) return; chiudiG(); incassa(); } }, 'INCASSA'));
    const chiudiG = () => { lay.classList.remove('on'); setTimeout(() => lay.remove(), 300); aggiorna(); };
    ov.append(lay); requestAnimationFrame(() => lay.classList.add('on'));
  }
  function tabella() {
    const riga = (s) => h('div', { class: 'mi-t-r' }, simb(s), h('div', {}, Object.entries(PAGA[s]).reverse().map(([n, v]) => h('div', {}, h('b', {}, `${n}×`), ` ${fmt(v * T.linea)}`))));
    const lay = h('div', { class: 'mi-tab' }, h('h3', {}, 'Tabella premi'), h('p', {}, `Puntata: ${T.costo} ${T.valuta} su 10 linee (${T.linea} a linea). Le linee pagano da sinistra a destra.`),
      h('div', { class: 'mi-t-g' }, [8, 7, 6, 5, 4, 3, 2, 1, 0].map(riga)),
      h('div', { class: 'mi-t-sc' }, simb(9), h('div', {}, h('b', {}, 'SCRIGNO: jolly'), h('div', {}, 'Sostituisce tutti i simboli.'),
        h('div', {}, `3 ovunque: ${fmt(SCRIGNO[3] * 10 * T.linea)} · 4: ${fmt(SCRIGNO[4] * 10 * T.linea)} · 5: ${fmt(SCRIGNO[5] * 10 * T.linea)} ${T.valuta}`),
        h('div', {}, `3 o più scrigni = 10 GIRI GRATIS con un simbolo speciale che si espande, e una skin per ${T.giorni === 1 ? '1 giorno' : T.giorni + ' giorni'} in regalo!`))),
      T.capitano ? h('p', {}, '🧭 Nel Rione il Capitano sulle linee regala anche gemme: 3 = 3 💎, 4 = 30 💎, 5 = 100 💎 (jackpot)!') : h('p', {}, `Vincita massima per giro: ${fmt(T.tetto)} ${T.valuta}.`),
      h('p', {}, 'Dopo una vincita puoi RADDOPPIARE: indovina se la carta è rossa o nera (massimo 5 volte).'),
      h('button', { class: 'btn block', onclick: () => { lay.classList.remove('on'); setTimeout(() => lay.remove(), 300); } }, 'Chiudi'));
    ov.append(lay); requestAnimationFrame(() => lay.classList.add('on'));
  }
  return { ov, chiudi };
}

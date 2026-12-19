// ☕ Colibrì Coffee Road — gestionale del caricatore di macchinette (idea di Kamy, 17 dic 2026).
// Scheda completa: idee/colibri.md
//
// DA FARE (prima versione, a pezzi):
// [x] 1. (19 dic: rifatta sulle foto vere di Kamy: sportello con cardine a destra e carosello di 4 tubi,
//        aletta a sinistra con palette e zucchero attaccato dietro, cupola dei grani, cassetto a cerchi.)
//        La Colibrì disegnata bene: chiusa e aperta, sportello in due pezzi (sopra fino al cassetto + sotto), colonna bicchieri
//        sul portellone, aletta con palette (si apre a sinistra) e zucchero dietro, chiavetta, due mixer, pezzi toccabili.
//        Apertura in qualsiasi ordine (mazzo di chiavi) + finto 3D: trascini e la macchina gira (zucchero visto di lato).
//        Da rifinire con le foto di Kamy.
// [x] 2. (in js/colibri-giro.js + js/colibri3d.js) Stato della macchina (polveri, secchio, cassetto, fondi, monete) che si vede nel disegno.
// [x] 3. (versare, mixer, pennellino fatti; secchio/sacco/incasso ancora a bottone) Gesti veri: caricare polveri, smontare il mixer (su + verso di te), pennellino, secchio, sacco fondi, incasso.
// [x] 4. Bevande di prova e diagnosi dei guasti di tutti i giorni.
// [x] 5. Magazzino + furgone + agenda incassi + giro con tempo totale → js/colibri-giro.js (prova: prova-colibri.html?modo=giro).
// [x] 6. Regola d'oro: quello che salti lo ritrovi raddoppiato (in base ai consumi del cliente).
// [x] 7. Collegamento in app (19 dic): scheda gioco, obiettivi + trofeo, classifica chicchi, ggSegna. (Valuta propria: da fare)
//
// Per ora si prova da prova-colibri.html (non collegata all'app).

const NS = 'http://www.w3.org/2000/svg';

// ─── la Colibrì chiusa (lo sportello) ───
const BOTTONI = [
  ['Espresso', 'Ristretto'], ['Caffè lungo', 'Cappuccino'], ['Macchiato', 'Cioccolato'], ['Decaffeinato', 'Tè al limone'],
];

function sportelloSVG(vb = '0 0 400 1100') {
  const bott = BOTTONI.map((riga, r) => riga.map((nome, c) => {
    const cx = c ? 226 : 94, cy = 150 + r * 72;
    return `<g class="cb-bott" data-nome="${nome}">
      <ellipse cx="${cx}" cy="${cy + 4}" rx="50" ry="21" fill="#2c2f33" opacity=".55"/>
      <ellipse cx="${cx}" cy="${cy}" rx="49" ry="20" fill="url(#cbArg)" stroke="#8c9196" stroke-width="1.2"/>
      <ellipse cx="${cx - 6}" cy="${cy - 7}" rx="34" ry="7" fill="#fff" opacity=".55"/>
      <text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#3a3f45" font-family="system-ui,sans-serif">${nome.toUpperCase()}</text>
    </g>`;
  }).join('')).join('');
  return `<svg viewBox="${vb}" preserveAspectRatio="none" class="cb-svg" xmlns="${NS}">
  <defs>
    <linearGradient id="cbCorpo" x1="0" x2="1"><stop offset="0" stop-color="#3f4347"/><stop offset=".12" stop-color="#666b70"/><stop offset=".55" stop-color="#5b6065"/><stop offset=".92" stop-color="#474b50"/><stop offset="1" stop-color="#34373b"/></linearGradient>
    <linearGradient id="cbFascia" x1="0" x2="1"><stop offset="0" stop-color="#8d9297"/><stop offset=".45" stop-color="#c9cdd1"/><stop offset="1" stop-color="#9da2a7"/></linearGradient>
    <linearGradient id="cbStriscia" x1="0" x2="1"><stop offset="0" stop-color="#9ea3a8"/><stop offset=".4" stop-color="#d3d6d9"/><stop offset="1" stop-color="#aeb2b6"/></linearGradient>
    <linearGradient id="cbArg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfcfd"/><stop offset=".55" stop-color="#d4d8dc"/><stop offset="1" stop-color="#a9aeb3"/></linearGradient>
    <linearGradient id="cbFume" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#10151b"/><stop offset=".6" stop-color="#26313b"/><stop offset="1" stop-color="#1a2129"/></linearGradient>
    <linearGradient id="cbRifl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <radialGradient id="cbLcd" cx=".5" cy=".5" r=".7"><stop offset="0" stop-color="#9df5a8"/><stop offset="1" stop-color="#3fae5a"/></radialGradient>
  </defs>
  <!-- ombra a terra -->
  <ellipse cx="190" cy="1078" rx="190" ry="16" fill="#000" opacity=".28"/>
  <!-- striscia destra (monete) -->
  <rect x="284" y="96" width="70" height="966" rx="14" fill="url(#cbStriscia)" stroke="#7d8287"/>
  <!-- corpo -->
  <path d="M30 96 Q30 52 76 50 L246 50 Q292 52 292 96 L292 1062 L30 1062 Z" fill="url(#cbCorpo)" stroke="#2a2d30" stroke-width="2"/>
  <!-- fascia chiara al centro -->
  <path d="M142 50 L180 50 L180 470 L142 470 Z" fill="url(#cbFascia)"/>
  <path d="M136 46 Q161 24 186 46 L186 58 L136 58 Z" fill="#d5d8db"/>
  <!-- marchio nostro -->
  <g transform="translate(161 92)">
    <path d="M-10 4 Q-2 -8 8 -4 Q2 0 4 6 Q-2 2 -10 4 Z M6 -4 L14 -7 L8 -2 Z" fill="#2f6d5a"/>
  </g>
  <text x="161" y="114" text-anchor="middle" font-size="9" font-weight="800" fill="#2f3438" font-family="system-ui,sans-serif" letter-spacing="1">COLIBRÌ</text>
  ${bott}
  <!-- vano ritiro bicchiere -->
  <rect x="36" y="468" width="250" height="132" rx="10" fill="#2b2e32"/>
  <rect x="50" y="482" width="222" height="100" rx="12" fill="url(#cbFume)" stroke="#0b0e11" stroke-width="2"/>
  <g opacity=".5"><path d="M146 548 L176 548 L172 578 L150 578 Z" fill="#e8e2d6"/><ellipse cx="161" cy="548" rx="15" ry="3" fill="#6b4a33"/></g>
  <path d="M52 484 L170 484 L100 580 L52 580 Z" fill="url(#cbRifl)"/>
  <rect x="34" y="600" width="254" height="18" rx="6" fill="#6f7479"/>
  <!-- mobiletto sotto -->
  <rect x="36" y="618" width="250" height="440" rx="8" fill="url(#cbCorpo)" opacity=".85"/>
  <line x1="40" y1="846" x2="282" y2="846" stroke="#2e3135" stroke-width="2" opacity=".6"/>
  <line x1="40" y1="848" x2="282" y2="848" stroke="#7a7f84" stroke-width="1" opacity=".5"/>
  <!-- serratura -->
  <circle cx="270" cy="660" r="9" fill="#babfc4" stroke="#55595e"/><rect x="268" y="654" width="4" height="12" rx="2" fill="#4a4e52"/>
  <!-- striscia: adesivo, monete, display -->
  <rect x="294" y="128" width="50" height="92" rx="4" fill="#f4f4f2"/>
  <rect x="300" y="136" width="38" height="5" fill="#c33"/><rect x="300" y="148" width="30" height="3" fill="#999"/><rect x="300" y="156" width="34" height="3" fill="#999"/><rect x="300" y="164" width="26" height="3" fill="#999"/>
  <rect x="314" y="182" width="22" height="22" fill="#222"/><rect x="318" y="186" width="6" height="6" fill="#fff"/><rect x="327" y="195" width="5" height="5" fill="#fff"/>
  <rect x="316" y="270" width="6" height="34" rx="3" fill="#15171a"/>
  <rect x="298" y="318" width="42" height="26" rx="4" fill="#1e2226"/>
  <rect class="cb-lcd" x="302" y="322" width="34" height="18" rx="2" fill="url(#cbLcd)"/>
  <text class="cb-lcd-t" x="319" y="334" text-anchor="middle" font-size="7" font-weight="800" fill="#123" font-family="monospace">0,50</text>
  <rect x="316" y="360" width="6" height="30" rx="3" fill="#15171a"/>
  <circle cx="319" cy="410" r="8" fill="#c7cbcf" stroke="#6b7075"/>
  <rect x="300" y="432" width="38" height="44" rx="6" fill="#26292d"/><rect x="304" y="452" width="30" height="20" rx="4" fill="#111"/>
  <rect x="300" y="498" width="38" height="38" rx="3" fill="#f1f1ef"/><rect x="306" y="504" width="26" height="26" fill="#333"/>
  <!-- piedini -->
  <rect x="44" y="1060" width="40" height="12" rx="4" fill="#222"/><rect x="236" y="1060" width="40" height="12" rx="4" fill="#222"/>
</svg>`;
}

// ─── la cupola dei grani, in cima alla macchina (dalle foto di Kamy: mezza trasparente coi chicchi, mezza grigia) ───
function cupolaSVG() {
  let grani = ''; let seed = 3;
  const r = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (let i = 0; i < 26; i++) { const x = 122 + r() * 52, y = 30 + r() * 26; grani += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="4" ry="2.8" fill="${r() > .5 ? '#5b3520' : '#6e4127'}" transform="rotate(${(r() * 180).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }
  return `<svg viewBox="0 0 400 66" preserveAspectRatio="none" class="cb-svg" xmlns="${NS}">
  <defs><linearGradient id="cuMet" x1="0" x2="1"><stop offset="0" stop-color="#8f969c"/><stop offset=".5" stop-color="#c9ced2"/><stop offset="1" stop-color="#7f868c"/></linearGradient>
  <clipPath id="cuClip"><path d="M112 60 Q112 6 180 4 L180 60 Z"/></clipPath></defs>
  <path d="M112 62 Q112 4 180 2 Q248 4 248 62 Z" fill="url(#cuMet)" stroke="#5f666c" stroke-width="1.5"/>
  <g clip-path="url(#cuClip)"><rect x="110" y="0" width="72" height="62" fill="#3a2a20" opacity=".55"/>${grani}<rect x="110" y="0" width="72" height="62" fill="#dfe8ee" opacity=".22"/></g>
  <path d="M118 46 Q122 14 160 8" stroke="#fff" stroke-opacity=".55" stroke-width="3" fill="none" stroke-linecap="round"/>
  <rect x="172" y="0" width="16" height="62" rx="3" fill="#b5bbc0" stroke="#7f868c"/>
  <rect x="104" y="56" width="152" height="10" rx="4" fill="#6b7177"/>
</svg>`;
}

// ─── il retro dello sportello (quello che si vede quando è aperto) ───
function retroSVG(vb = '0 0 400 1100') {
  return `<svg viewBox="${vb}" preserveAspectRatio="none" class="cb-svg" xmlns="${NS}">
  <defs><linearGradient id="crRet" x1="0" x2="1"><stop offset="0" stop-color="#4a4f55"/><stop offset=".5" stop-color="#5d6369"/><stop offset="1" stop-color="#3f444a"/></linearGradient></defs>
  <path d="M30 96 Q30 52 76 50 L246 50 Q292 52 292 96 L292 1062 L30 1062 Z" fill="url(#crRet)" stroke="#25282b" stroke-width="2"/>
  <rect x="284" y="96" width="70" height="966" rx="14" fill="#3e4348" stroke="#25282b"/>
  <!-- scheda dei bottoni e cavi -->
  <rect x="60" y="100" width="200" height="160" rx="10" fill="#33383d"/>
  <rect x="80" y="120" width="160" height="90" rx="6" fill="#1f6e46"/>
  ${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${92 + i * 24}" y="132" width="14" height="10" rx="2" fill="#111"/>`).join('')}
  <path d="M220 210 C230 260 220 300 210 330" stroke="#c9a43a" stroke-width="3" fill="none"/>
  <!-- carosello dei bicchieri: attaccato al portellone, 4 tubi grigi tondi (foto di Kamy), si tira avanti con un clack -->
  <g class="cb-colonna">
    ${[[118, 270], [196, 270], [148, 300], [226, 300]].map(([x, y], i) => `
      <rect x="${x - 34}" y="${y}" width="68" height="${330 - (i > 1 ? 30 : 0)}" rx="10" fill="${i > 1 ? '#c3c6c0' : '#a9ada6'}" stroke="#7d827b"/>
      <ellipse cx="${x}" cy="${y}" rx="34" ry="10" fill="#f4f1ea" stroke="#9a9e97"/>
      <ellipse cx="${x}" cy="${y}" rx="24" ry="6" fill="#e6e1d5"/>
      <rect x="${x - 26}" y="${y + 14}" width="8" height="${300 - (i > 1 ? 30 : 0)}" rx="4" fill="#fff" opacity=".35"/>
      <rect x="${x + 6}" y="${y + 120}" width="10" height="16" rx="2" fill="#8a8f88"/>`).join('')}
    <rect x="80" y="596" width="182" height="20" rx="6" fill="#b9bcb5" stroke="#7d827b"/>
  </g>
  <!-- rinforzi -->
  ${[660, 760, 900].map((y) => `<rect x="50" y="${y}" width="220" height="10" rx="5" fill="#2f3337" opacity=".7"/>`).join('')}
  <!-- linguetta che spinge la chiavetta / serratura -->
  <rect x="60" y="640" width="26" height="40" rx="5" fill="#babfc4" stroke="#55595e"/>
  <rect x="300" y="250" width="40" height="150" rx="6" fill="#2b2f33"/>
</svg>`;
}

// ─── l'aletta: davanti all'interno, con le palette e un pezzetto di zucchero dietro; si apre verso sinistra (Kamy) ───
function alettaSVG() {
  return `<svg viewBox="0 0 126 312" preserveAspectRatio="none" class="cb-svg" xmlns="${NS}">
  <defs><linearGradient id="caPl" x1="0" x2="1"><stop offset="0" stop-color="#9aa09a"/><stop offset=".5" stop-color="#c6cac3"/><stop offset="1" stop-color="#a3a8a1"/></linearGradient></defs>
  <rect x="1" y="1" width="124" height="310" rx="8" fill="url(#caPl)" stroke="#5f666c" stroke-width="2"/>
  <rect x="8" y="8" width="110" height="296" rx="6" fill="none" stroke="#fff" stroke-opacity=".35"/>
  <!-- portapacco delle palette, in alto (foto di Kamy) -->
  <rect x="18" y="24" width="70" height="128" rx="6" fill="#e9ecef" opacity=".6" stroke="#8f969c"/>
  ${Array.from({ length: 22 }, (_, i) => `<rect x="24" y="${30 + i * 5.4}" width="58" height="4" rx="1.5" fill="#fbf7ee" stroke="#d6cfbf" stroke-width=".5"/>`).join('')}
  <rect x="20" y="26" width="6" height="124" rx="3" fill="#fff" opacity=".5"/>
  <text x="53" y="166" text-anchor="middle" font-size="8.5" font-weight="800" fill="#3a3f45" font-family="system-ui,sans-serif">PALETTE</text>
  <!-- scivolo delle palette -->
  <path d="M30 176 h46 l-8 40 h-30 z" fill="#8f969c"/><rect x="40" y="214" width="26" height="10" rx="3" fill="#6b7278"/>
  <!-- maniglia (si apre verso sinistra: cardine a sinistra) -->
  <rect x="104" y="120" width="12" height="70" rx="6" fill="#5f666c"/><rect x="107" y="126" width="5" height="58" rx="2.5" fill="#d9dde0"/>
  <circle cx="9" cy="30" r="4" fill="#6b7278"/><circle cx="9" cy="282" r="4" fill="#6b7278"/>
</svg>`;
}

// ─── la Colibrì aperta (l'interno) ───
function chicchi() {
  let s = ''; let seed = 7;
  const r = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (let i = 0; i < 70; i++) {
    const x = 52 + r() * 80, y = 150 + r() * 118, a = r() * 180;
    s += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5" ry="3.4" fill="${r() > .5 ? '#5b3520' : '#6e4127'}" transform="rotate(${a.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
  }
  return s;
}
function contenitore(x, nome, colore, livello) {
  const top = 96, h = 196, fondo = top + h, alt = h * livello;
  return `<g class="cb-pezzo" data-pezzo="Contenitore ${nome}">
    <rect x="${x}" y="${top}" width="44" height="${h}" rx="6" fill="#e9edf0" opacity=".55" stroke="#c4cacf"/>
    <rect x="${x + 3}" y="${fondo - alt}" width="38" height="${alt - 3}" rx="4" fill="${colore}"/>
    <rect x="${x + 4}" y="${top + 4}" width="7" height="${h - 10}" rx="3" fill="#fff" opacity=".45"/>
    <rect x="${x + 6}" y="${top + 16}" width="32" height="20" rx="3" fill="#fff"/>
    <text x="${x + 22}" y="${top + 29}" text-anchor="middle" font-size="6" font-weight="800" fill="#333" font-family="system-ui,sans-serif">${nome.toUpperCase()}</text>
    <path d="M${x + 14} ${fondo} L${x + 30} ${fondo} L${x + 26} ${fondo + 16} L${x + 18} ${fondo + 16} Z" fill="#dfe3e6" stroke="#aab0b5"/>
  </g>`;
}
function fori(x, y, w, h) { let s = ''; for (let yy = y + 8; yy < y + h - 4; yy += 9) for (let xx = x + 8; xx < x + w - 4; xx += 10) s += `<circle cx="${xx}" cy="${yy}" r="2.2" fill="#2a2d30"/>`; return s; }

function internoSVG() {
  return `<svg viewBox="0 0 400 1100" class="cb-svg" xmlns="${NS}">
  <defs>
    <linearGradient id="ciMuro" x1="0" x2="1"><stop offset="0" stop-color="#1d2024"/><stop offset=".15" stop-color="#3a3f45"/><stop offset=".85" stop-color="#3a3f45"/><stop offset="1" stop-color="#1d2024"/></linearGradient>
    <linearGradient id="ciGruppo" x1="0" x2="1"><stop offset="0" stop-color="#b69a74"/><stop offset=".5" stop-color="#dcc39d"/><stop offset="1" stop-color="#a88a63"/></linearGradient>
    <linearGradient id="ciMixer" x1="0" x2="1"><stop offset="0" stop-color="#0c0d0f"/><stop offset=".4" stop-color="#3b3e43"/><stop offset="1" stop-color="#121315"/></linearGradient>
    <linearGradient id="ciAcciaio" x1="0" x2="1"><stop offset="0" stop-color="#8e959b"/><stop offset=".5" stop-color="#e3e7ea"/><stop offset="1" stop-color="#8e959b"/></linearGradient>
    <linearGradient id="ciSecchio" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7dde2" stop-opacity=".75"/><stop offset="1" stop-color="#aab3ba" stop-opacity=".85"/></linearGradient>
    <linearGradient id="ciAcqua" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a6a4c"/><stop offset="1" stop-color="#4c3524"/></linearGradient>
  </defs>
  <ellipse cx="190" cy="1078" rx="190" ry="16" fill="#000" opacity=".28"/>
  <!-- cassa -->
  <path d="M30 96 Q30 52 76 50 L246 50 Q292 52 292 96 L292 1062 L30 1062 Z" fill="#2d3135" stroke="#1a1c1f" stroke-width="2"/>
  <rect x="40" y="60" width="244" height="996" rx="6" fill="url(#ciMuro)"/>
  <!-- striscia destra vista da dentro: gettoniera + cassetta monete -->
  <rect x="284" y="96" width="70" height="966" rx="10" fill="#3b4045" stroke="#1d2024"/>
  <g class="cb-pezzo" data-pezzo="Gettoniera">
    <rect x="292" y="250" width="54" height="150" rx="6" fill="#4f565c"/><rect x="298" y="262" width="42" height="56" rx="3" fill="#2a8a4a"/>
    <g fill="#c9a43a">${[0, 1, 2, 3].map((i) => `<rect x="${302 + i * 9}" y="270" width="5" height="40" rx="2"/>`).join('')}</g>
    <rect x="300" y="330" width="38" height="60" rx="4" fill="#666d73"/>
  </g>
  <g class="cb-pezzo" data-pezzo="Cassetta delle monete (incasso), sopra, a fianco del cassetto">
    <rect x="292" y="470" width="54" height="138" rx="6" fill="#70777d" stroke="#2c3034"/>
    <rect x="300" y="480" width="38" height="10" rx="3" fill="#2a2d30"/>
    <circle cx="319" cy="560" r="8" fill="#c9cdd1" stroke="#555"/>
  </g>
  <!-- presa della chiavetta (gialla, in alto come nella foto) -->
  <g class="cb-pezzo cb-presa" data-pezzo="Presa della chiavetta">
    <rect x="150" y="62" width="40" height="22" rx="5" fill="#f2c218" stroke="#8a6c05"/>
    <rect x="160" y="69" width="20" height="8" rx="2" fill="#5a4704"/>
    <circle class="cb-led" cx="196" cy="73" r="5" fill="#c0392b"/>
  </g>
  <g class="cb-chiave" opacity="0">
    <rect x="163" y="40" width="14" height="36" rx="3" fill="#f7d649" stroke="#8a6c05"/>
    <circle cx="170" cy="36" r="11" fill="#e7c22e" stroke="#8a6c05"/><circle cx="170" cy="36" r="4" fill="#3a3f45"/>
  </g>
  <!-- contenitore dei chicchi + macinino -->
  <!-- i grani stanno nella cupola sopra: qui sotto c'è solo lo scivolo e il macinino (foto di Kamy) -->
  <g class="cb-pezzo" data-pezzo="Macinino (i grani scendono dalla cupola sopra)">
    <path d="M78 62 L110 62 L104 120 L84 120 Z" fill="#8f969c" stroke="#5f666c"/>
    <rect x="58" y="120" width="72" height="120" rx="10" fill="#5a5f64" stroke="#2c3034"/>
    <rect x="66" y="132" width="56" height="40" rx="6" fill="#3b3f43"/>
    <circle cx="94" cy="206" r="16" fill="#c9a98a" stroke="#7d6646" stroke-width="2"/><circle cx="94" cy="206" r="5" fill="#7d6646"/>
    <rect x="70" y="240" width="48" height="40" rx="4" fill="#4a4f54"/>
    <path d="M80 280 L108 280 L100 314 L88 314 Z" fill="#8f969c"/>
    <text x="94" y="156" text-anchor="middle" font-size="8" font-weight="800" fill="#d9dde0" font-family="system-ui,sans-serif">MACININO</text>
  </g>

  <!-- solubili -->
  ${contenitore(150, 'Latte', '#f1e8d6', .62)}
  ${contenitore(196, 'Cioccolato', '#5b3a27', .45)}
  ${contenitore(242, 'Tè limone', '#e0b04a', .7)}
  <!-- gruppo caffè (color sabbia, col braccio) -->
  <g class="cb-pezzo" data-pezzo="Gruppo caffè">
    <path d="M58 320 L118 320 L124 360 L104 372 L112 470 L70 470 L60 372 L48 360 Z" fill="url(#ciGruppo)" stroke="#7d6646" stroke-width="1.5"/>
    <rect x="70" y="336" width="34" height="12" rx="4" fill="#f2d14a" stroke="#8a6c05"/>
    <path d="M84 380 L132 420 L126 430 L78 392 Z" fill="#9ea4a9" stroke="#5f656a"/>
    <circle cx="84" cy="386" r="9" fill="#7d6646"/><circle cx="84" cy="386" r="4" fill="#d6bd96"/>
    <rect x="66" y="452" width="50" height="16" rx="4" fill="#8d7352"/>
  </g>
  <!-- mixer nero col cappuccio (latte e cioccolato) -->
  <g class="cb-pezzo" data-pezzo="Mixer latte e cioccolato (col cappuccio)">
    <path d="M160 320 L232 320 L226 334 L166 334 Z" fill="#cfd5d9" opacity=".8"/>
    <rect x="166" y="334" width="60" height="92" rx="28" fill="url(#ciMixer)" stroke="#000"/>
    <ellipse cx="196" cy="340" rx="29" ry="9" fill="#2c2f33"/>
    <rect x="174" y="350" width="8" height="60" rx="4" fill="#fff" opacity=".15"/>
    <rect x="184" y="424" width="24" height="16" rx="5" fill="#1a1b1d"/>
  </g>
  <!-- mixer del tè, a parte (si incrosta) -->
  <g class="cb-pezzo" data-pezzo="Mixer del tè (si incrosta)">
    <path d="M240 320 L286 320 L282 332 L244 332 Z" fill="#cfd5d9" opacity=".8"/>
    <rect x="244" y="332" width="38" height="72" rx="17" fill="#1f5fb0" stroke="#0d2c55"/>
    <rect x="250" y="342" width="6" height="50" rx="3" fill="#fff" opacity=".2"/>
    <circle cx="263" cy="408" r="8" fill="#3fae5a" stroke="#1d6a32"/>
    <path d="M250 372 q6 -4 12 0 t12 0" stroke="#e8d9a8" stroke-width="2" fill="none" opacity=".6"/>
  </g>
  <g class="cb-pezzo" data-pezzo="Tubi della bevanda (dai mixer all'ugello)">
    <path d="M192 438 C192 470 186 484 178 498" stroke="#6b2a1e" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M202 438 C204 474 196 488 186 502" stroke="#7a3326" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M263 416 C262 470 220 490 190 506" stroke="#a5552c" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M110 466 C130 486 150 492 168 500" stroke="#5a3d2b" stroke-width="6" fill="none" stroke-linecap="round"/>
  </g>
  <g class="cb-pezzo" data-pezzo="Ugello">
    <rect x="158" y="494" width="36" height="22" rx="6" fill="url(#ciAcciaio)" stroke="#5f656a"/>
    <rect x="166" y="514" width="6" height="10" rx="2" fill="#7c8388"/><rect x="180" y="514" width="6" height="10" rx="2" fill="#7c8388"/>
  </g>
  <!-- vano bicchiere con griglia -->
  <g class="cb-pezzo" data-pezzo="Vano del bicchiere">
    <rect x="120" y="530" width="112" height="70" rx="8" fill="#16181b"/>
    <rect x="128" y="572" width="96" height="22" rx="3" fill="url(#ciAcciaio)"/>${fori(128, 572, 96, 22)}
    <path d="M162 540 L192 540 L188 570 L166 570 Z" fill="#f1ece2" opacity=".85"/>
  </g>
  <!-- cassetto (cesto dell'acqua, forato) -->
  <g class="cb-pezzo" data-pezzo="Cassetto (cesto dell'acqua, forato)">
    <path d="M46 618 h232 v52 q0 10 -10 10 h-212 q-10 0 -10 -10 z" fill="#6b7177" stroke="#2a2d30"/>
    <ellipse cx="162" cy="648" rx="98" ry="24" fill="#4a4f54"/>
    ${[0, 1, 2, 3, 4, 5].map((i) => `<ellipse cx="162" cy="648" rx="${92 - i * 15}" ry="${22 - i * 3.6}" fill="none" stroke="#9aa1a7" stroke-width="2.2"/>`).join('')}
    <rect x="140" y="672" width="44" height="6" rx="3" fill="#33373b"/>
  </g>
  <!-- secchio -->
  <g class="cb-pezzo" data-pezzo="Secchio (va svuotato in bagno)">
    <path d="M150 720 L276 720 L268 1000 L158 1000 Z" fill="url(#ciSecchio)" stroke="#8d969d" stroke-width="2"/>
    <path d="M153 870 L273 870 L268 998 L158 998 Z" fill="url(#ciAcqua)" opacity=".8"/>
    <ellipse cx="213" cy="870" rx="60" ry="5" fill="#a07c5a" opacity=".7"/>
    <path d="M156 724 L164 724 L166 996 L160 996 Z" fill="#fff" opacity=".35"/>
    <path d="M168 720 Q213 690 258 720" stroke="#5f666c" stroke-width="4" fill="none"/>
  </g>
  <!-- cestino dei fondi col sacco -->
  <g class="cb-pezzo" data-pezzo="Cestino dei fondi (sacco)">
    <path d="M48 720 L142 720 L138 1000 L52 1000 Z" fill="#4a4f54" stroke="#25282b"/>
    <path d="M44 714 Q60 740 70 718 Q90 744 104 716 Q124 742 146 714 L142 732 L48 732 Z" fill="#101113"/>
    <path d="M54 860 L136 860 L135 996 L55 996 Z" fill="#2a1a10"/>
    ${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => `<circle cx="${62 + (i % 5) * 16}" cy="${852 + (i > 4 ? 6 : 0)}" r="${5 + (i % 3)}" fill="#3a2516"/>`).join('')}
  </g>
  <rect x="40" y="1010" width="244" height="44" rx="6" fill="#26292d"/>
  <!-- luce interna (si accende con la chiavetta) -->
  <rect class="cb-luce" x="40" y="60" width="244" height="996" rx="6" fill="#fff6d8" opacity="0" style="mix-blend-mode:soft-light;pointer-events:none"/>
  <rect class="cb-buio" x="40" y="60" width="244" height="996" rx="6" fill="#000" opacity=".28" style="pointer-events:none"/>
</svg>`;
}

const CSS = `
.cb-root{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;font-family:system-ui,sans-serif;color:#fff;
  background:linear-gradient(#e9dfcf 0,#e3d6c2 58%,#b9a78e 58.2%,#cdbda4 100%);overflow:hidden;user-select:none;-webkit-user-select:none}
.cb-root::before{content:'';position:absolute;left:0;right:0;top:58%;bottom:0;pointer-events:none;
  background:repeating-linear-gradient(90deg,transparent 0 78px,rgba(90,70,50,.22) 78px 80px),repeating-linear-gradient(0deg,transparent 0 46px,rgba(90,70,50,.18) 46px 48px);
  transform:perspective(500px) rotateX(48deg);transform-origin:top;opacity:.9}
.cb-root::after{content:'';position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 35%,rgba(255,250,235,.5),transparent 60%)}
.cb-hud{position:relative;z-index:3;display:flex;align-items:center;gap:10px;padding:max(10px,env(safe-area-inset-top)) 12px 10px;
  background:linear-gradient(135deg,#2f6d5a,#1f3f36);box-shadow:0 4px 18px rgba(0,0,0,.25)}
.cb-hud b{display:block;font-size:17px;letter-spacing:.3px}.cb-hud small{opacity:.8;font-size:12px}
.cb-x{width:38px;height:38px;border-radius:12px;border:0;background:rgba(255,255,255,.16);color:#fff;font-size:18px}
.cb-scena{position:relative;z-index:2;flex:1;display:flex;align-items:center;justify-content:center;padding:8px 0 4px;min-height:0;perspective:1500px;touch-action:pan-y}
.cb-mac{position:relative;height:100%;aspect-ratio:400/1100;max-width:92vw;transform-style:preserve-3d;transform:rotateY(var(--giro,0deg));transition:transform .25s ease-out;--u:1px}
.cb-mac.cb-trascino{transition:none}
.cb-lato{position:absolute;width:calc(var(--u)*300);transform-origin:0 50%;transform:rotateY(90deg);border-radius:4px;
  background:linear-gradient(90deg,#3c4045,#55595e 30%,#4a4e53 70%,#2f3236)}
.cb-lato-sx{left:7.5%;top:4.6%;height:91.9%}.cb-lato-dx{left:88.5%;top:8.7%;height:87.8%;background:linear-gradient(90deg,#a6abb0,#c7cbcf 40%,#9ca1a6)}
.cb-interno{transform:translateZ(calc(var(--u)*-70))}
.cb-cupola{position:absolute;left:0;right:0;top:0;height:6%;pointer-events:none}
.cb-zuc{position:absolute;left:14%;top:36%;width:72%;height:52%;transform-style:preserve-3d;transform:translateZ(calc(var(--u)*-64));cursor:pointer}
.cb-zuc>div{position:absolute;inset:0;border-radius:6px}
.cb-zuc .zf{background:linear-gradient(180deg,rgba(233,237,240,.55) 0 32%,#fbfaf6 32% 100%);border:1.5px solid #aab0b5;box-shadow:inset 6px 0 0 rgba(255,255,255,.45)}
.cb-zuc .zf b{position:absolute;left:8%;right:8%;top:7%;background:#fff;border-radius:3px;font:800 calc(var(--u)*6.5)/1.6 system-ui,sans-serif;color:#333;text-align:center}
.cb-zuc .zl,.cb-zuc .zr{width:calc(var(--u)*58);transform-origin:0 50%;transform:rotateY(-90deg);
  background:linear-gradient(180deg,rgba(220,226,230,.65) 0 32%,#f4f1e8 32% 100%);border:1.5px solid #aab0b5}
.cb-zuc .zr{left:100%;right:auto}
.cb-zuc .zt{height:calc(var(--u)*58);transform-origin:50% 0;transform:rotateX(90deg);background:#c9d0d5;border:1.5px solid #8f969c}
.cb-zuc.cb-sel{filter:drop-shadow(0 0 6px #ffe36b)}
.cb-mac .cb-svg{position:absolute;inset:0;width:100%;height:100%;display:block}
.cb-porta{position:absolute;inset:0;transform-origin:88.5% 50%;transition:transform .9s cubic-bezier(.5,.05,.25,1);transform-style:preserve-3d;cursor:pointer}
.cb-porta.cb-su{inset:auto;left:0;right:0;top:0;height:56.18%}.cb-porta.cb-giu{inset:auto;left:0;right:0;bottom:0;height:43.82%}
.cb-aperta-su .cb-su,.cb-aperta-giu .cb-giu{transform:rotateY(108deg)}
.cb-porta::after{content:'';position:absolute;inset:4% 7% 3% 25%;border-radius:14px;background:linear-gradient(270deg,rgba(0,0,0,.35),transparent);opacity:0;transition:opacity .9s}
.cb-aperta-su .cb-su::after,.cb-aperta-giu .cb-giu::after{opacity:1}
.cb-interno{position:absolute;inset:0;transform-style:preserve-3d}
.cb-aletta{position:absolute;left:11%;top:27.3%;width:31.5%;height:28.4%;transform-origin:0 50%;transform-style:preserve-3d;transition:transform .8s cubic-bezier(.5,.05,.25,1);cursor:pointer}
.cb-aletta-ap .cb-aletta{transform:rotateY(-118deg)}
.cb-faccia{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.cb-retro{transform:rotateY(180deg)}
.cb-pezzo{cursor:pointer;transition:filter .2s}
.cb-pezzo.cb-sel{filter:drop-shadow(0 0 6px #ffe36b) drop-shadow(0 0 2px #fff)}
.cb-presa{animation:cbPulsa 1.2s ease-in-out infinite}
.cb-on .cb-presa{animation:none}
@keyframes cbPulsa{50%{filter:drop-shadow(0 0 8px #ffd21f)}}
.cb-chiave{transition:opacity .25s,transform .35s cubic-bezier(.3,1.6,.5,1)}
.cb-on .cb-chiave{opacity:1}
.cb-on .cb-led{fill:#2ecc71}
.cb-luce,.cb-buio{transition:opacity .6s}
.cb-on .cb-luce{opacity:.9}.cb-on .cb-buio{opacity:0}
.cb-fum{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);z-index:4;background:rgba(20,30,28,.88);color:#fff;
  padding:10px 16px;border-radius:16px;font-size:15px;font-weight:600;box-shadow:0 6px 20px rgba(0,0,0,.3);white-space:nowrap;transition:opacity .25s}
.cb-bar{position:relative;z-index:3;display:flex;flex-wrap:wrap;gap:8px;justify-content:center;padding:8px 12px max(12px,env(safe-area-inset-bottom))}
.cb-b{border:0;border-radius:14px;padding:11px 16px;font-size:15px;font-weight:700;color:#fff;background:linear-gradient(135deg,#3f8a72,#2f6d5a);box-shadow:0 4px 12px rgba(0,0,0,.2)}
.cb-b.cb-sec{background:linear-gradient(135deg,#6b7177,#4b5056)}
.cb-b{padding:10px 13px;font-size:14px}.cb-b.cb-fatto{background:linear-gradient(135deg,#b98b3e,#8a6426)}.cb-b:disabled{opacity:.4}
`;

// La Colibrì chiusa, per le miniature (es. la visita nel giro).
export function colibriChiusaSVG() { return sportelloSVG(); }
// Per il 3D (js/colibri3d.js): il disegno del frontale e del retro, ritagliati sul pezzo che serve.
export function frontaleSVG(vb) { return sportelloSVG(vb); }
export function retroSportelloSVG(vb) { return retroSVG(vb); }

export function startColibri({ onClose } = {}) {
  if (!document.getElementById('cb-css')) { const st = document.createElement('style'); st.id = 'cb-css'; st.textContent = CSS; document.head.append(st); }
  const root = document.createElement('div'); root.className = 'cb-root';
  root.innerHTML = `
    <div class="cb-hud"><button class="cb-x" aria-label="Chiudi">✕</button><div><b>☕ Colibrì Coffee Road</b><small></small></div></div>
    <div class="cb-scena"><div class="cb-mac">
      <div class="cb-lato cb-lato-sx"></div><div class="cb-lato cb-lato-dx"></div>
      <div class="cb-interno">${internoSVG()}</div>
      <div class="cb-aletta"><div class="cb-zuc" data-pezzo="Zucchero (attaccato dietro l'aletta)"><div class="zf"><b>ZUCCHERO</b></div><div class="zl"></div><div class="zr"></div><div class="zt"></div></div>
        <div class="cb-faccia">${alettaSVG()}</div><div class="cb-faccia cb-retro" style="background:#7f878e;border-radius:6px"></div></div>
      <div class="cb-porta cb-su" data-p="su"><div class="cb-faccia">${sportelloSVG('0 0 400 618')}</div><div class="cb-faccia cb-retro">${retroSVG('0 0 400 618')}</div></div>
      <div class="cb-cupola">${cupolaSVG()}</div>
      <div class="cb-porta cb-giu" data-p="giu"><div class="cb-faccia">${sportelloSVG('0 618 400 482')}</div><div class="cb-faccia cb-retro">${retroSVG('0 618 400 482')}</div></div>
    </div><div class="cb-fum" style="opacity:0"></div></div>
    <div class="cb-bar"></div>`;
  document.body.append(root); document.body.style.overflow = 'hidden';
  const mac = root.querySelector('.cb-mac'), scena = root.querySelector('.cb-scena'), fum = root.querySelector('.cb-fum');
  const bar = root.querySelector('.cb-bar'), sub = root.querySelector('.cb-hud small');
  // Kamy: le chiavi sono tutte su un mazzo, si apre nell'ordine che vuoi (di solito: sotto, sopra, chiavetta, zucchero).
  // Lo sportello è in due pezzi: sopra (fino al cassetto) e sotto. L'aletta dello zucchero si apre verso sinistra.
  const ap = { su: false, giu: false, aletta: false };
  let corrente = false, tFum = 0, giro = 0;
  const aperta = () => ap.su || ap.giu;

  const vibra = (ms) => { try { navigator.vibrate?.(ms); } catch {} };
  function dici(t) { fum.textContent = t; fum.style.opacity = 1; clearTimeout(tFum); tFum = setTimeout(() => (fum.style.opacity = 0), 2200); }
  const unita = () => mac.style.setProperty('--u', mac.clientWidth / 400 + 'px');
  new ResizeObserver(unita).observe(mac); unita();
  const gira = (g) => { giro = Math.max(-42, Math.min(42, g)); mac.style.setProperty('--giro', giro + 'deg'); };

  function bottone(testo, fatto, fn, ok = true) { const b = document.createElement('button'); b.className = 'cb-b' + (fatto ? ' cb-fatto' : ''); b.textContent = testo; b.disabled = !ok; b.onclick = fn; return b; }
  function aggiorna() {
    mac.classList.toggle('cb-aperta-su', ap.su); mac.classList.toggle('cb-aperta-giu', ap.giu); mac.classList.toggle('cb-aletta-ap', ap.aletta); mac.classList.toggle('cb-on', corrente);
    bar.replaceChildren(
      bottone(ap.giu ? '⬇️ Chiudi sotto' : '⬇️ Apri sotto', ap.giu, () => cambia('giu')),
      bottone(ap.su ? '⬆️ Chiudi sopra' : '⬆️ Apri sopra', ap.su, () => cambia('su')),
      bottone(corrente ? '🔌 Togli chiavetta' : '🔌 Chiavetta', corrente, () => (corrente ? togliChiavetta() : chiavetta()), ap.su),
      bottone(ap.aletta ? '🍬 Chiudi zucchero' : '🍬 Apri zucchero', ap.aletta, () => cambia('aletta'), ap.su),
      ...(giro ? [bottone('⟲ Di fronte', false, () => gira(0))] : []),
    );
    sub.textContent = !aperta() ? 'Trascina per girare la macchina · tocca gli sportelli' : !ap.su ? 'Aperto sotto: cassetto, secchio e fondi' : corrente ? 'Corrente accesa · tocca i pezzi per il nome' : 'Senza chiavetta la macchina non ha corrente';
  }
  function cambia(quale) {
    if (quale === 'aletta' && !ap.su) return;
    ap[quale] = !ap[quale];
    if (quale === 'su' && !ap.su) { ap.aletta = false; corrente = false; } // chiudendo sopra si chiude l'aletta e si toglie la chiavetta
    vibra(20); aggiorna();
    if (quale === 'su' && ap.su && !corrente) setTimeout(() => dici('Sportello aperto: niente corrente'), 700);
  }
  function apri(quale = 'su') { if (!ap[quale]) cambia(quale); }
  function chiudiTutto() { ap.su = ap.giu = ap.aletta = false; corrente = false; vibra(20); aggiorna(); }
  function chiavetta() { if (!ap.su || corrente) return; corrente = true; vibra([15, 40, 15]); aggiorna(); dici('🔌 Chiavetta inserita: corrente accesa'); }
  function togliChiavetta() { corrente = false; vibra(15); aggiorna(); }

  // finto 3D: trascini col dito e la macchina gira (per vedere lo zucchero di lato, i fianchi...)
  let x0 = null, g0 = 0, trascinato = false;
  scena.addEventListener('pointerdown', (e) => { x0 = e.clientX; g0 = giro; trascinato = false; });
  scena.addEventListener('pointermove', (e) => {
    if (x0 === null) return; const dx = e.clientX - x0;
    if (!trascinato && Math.abs(dx) > 10) { trascinato = true; mac.classList.add('cb-trascino'); }
    if (trascinato) gira(g0 + dx * 0.35);
  });
  const fine = () => { if (x0 === null) return; x0 = null; mac.classList.remove('cb-trascino'); if (trascinato) aggiorna(); };
  scena.addEventListener('pointerup', fine); scena.addEventListener('pointercancel', fine);
  scena.addEventListener('click', (e) => { if (trascinato) { e.stopPropagation(); e.preventDefault(); trascinato = false; } }, true);

  root.querySelectorAll('.cb-porta').forEach((d) => d.addEventListener('click', () => apri(d.dataset.p)));
  root.querySelector('.cb-aletta').addEventListener('click', () => apri('aletta'));
  const seleziona = (el) => { root.querySelectorAll('.cb-sel').forEach((x) => x.classList.remove('cb-sel')); el.classList.add('cb-sel'); };
  root.querySelector('.cb-zuc').addEventListener('click', (e) => { e.stopPropagation(); const z = e.currentTarget; seleziona(z); dici(z.dataset.pezzo + (giro ? '' : ' · gira la macchina per vederlo di lato')); });
  root.querySelector('.cb-interno').addEventListener('click', (e) => {
    const p = e.target.closest('.cb-pezzo'); if (!p || !aperta()) return;
    seleziona(p);
    if (p.classList.contains('cb-presa')) return chiavetta();
    dici(p.dataset.pezzo + (corrente ? '' : ' · prima la chiavetta!'));
  });
  root.querySelector('.cb-x').onclick = () => { root.remove(); document.body.style.overflow = ''; onClose?.(); };
  aggiorna();
  return { root, apri, chiavetta, chiudi: chiudiTutto, gira };
}

// 🎨 Simboli della slot «Tesoro di Miramare», disegnati a mano in SVG (niente immagini da scaricare).
// 0-4 = 10 J Q K A · 5 ancora · 6 gabbiano · 7 faro · 8 capitano · 9 scrigno (jolly + giri gratis)
const lettera = (t, c1, c2, id, size = 74) => `<svg viewBox="0 0 100 100"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".18" stop-color="${c1}"/><stop offset=".62" stop-color="${c2}"/><stop offset="1" stop-color="${c1}"/></linearGradient></defs>
  <text x="50" y="${50 + size * 0.36}" text-anchor="middle" font-family="Georgia, 'Old Standard', serif" font-weight="900" font-size="${size}" fill="url(#${id})" stroke="#1a0d00" stroke-width="5" paint-order="stroke" letter-spacing="-4">${t}</text>
  <text x="50" y="${50 + size * 0.36}" text-anchor="middle" font-family="Georgia, 'Old Standard', serif" font-weight="900" font-size="${size}" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.2" letter-spacing="-4">${t}</text></svg>`;

export const SIMBOLI = [
  lettera('10', '#e0a3ff', '#8e2bd6', 'mi10', 64),
  lettera('J', '#8fd3ff', '#1f63d6', 'miJ'),
  lettera('Q', '#9dff9a', '#16a34a', 'miQ'),
  lettera('K', '#ff9a9a', '#d61f2c', 'miK'),
  lettera('A', '#ffe08a', '#e07b00', 'miA'),
  // ⚓ ancora
  `<svg viewBox="0 0 100 100"><defs><linearGradient id="mian" x1="0" x2="1"><stop offset="0" stop-color="#7a8796"/><stop offset=".45" stop-color="#f4f7fb"/><stop offset="1" stop-color="#5d6a78"/></linearGradient>
   <radialGradient id="mianbg"><stop offset="0" stop-color="#2d7fd1"/><stop offset="1" stop-color="#0b2f5a"/></radialGradient></defs>
   <circle cx="50" cy="50" r="44" fill="url(#mianbg)" stroke="#e9b949" stroke-width="4"/>
   <g fill="url(#mian)" stroke="#1d2733" stroke-width="2.5" stroke-linejoin="round">
    <circle cx="50" cy="22" r="7" fill="none" stroke="url(#mian)" stroke-width="6"/><circle cx="50" cy="22" r="7" fill="none" stroke="#1d2733" stroke-width="1"/>
    <rect x="46" y="28" width="8" height="48" rx="2"/><rect x="34" y="36" width="32" height="7" rx="3"/>
    <path d="M22 58 Q24 82 50 84 Q76 82 78 58 L86 62 L78 48 L68 60 L74 60 Q70 74 50 75 Q30 74 26 60 L32 60 L22 48 L14 62 Z"/></g></svg>`,
  // 🐦 gabbiano (el cocàl)
  `<svg viewBox="0 0 100 100"><defs><radialGradient id="migbg" cx=".5" cy=".35"><stop offset="0" stop-color="#bfe8ff"/><stop offset="1" stop-color="#3a9ad9"/></radialGradient></defs>
   <circle cx="50" cy="50" r="44" fill="url(#migbg)" stroke="#e9b949" stroke-width="4"/>
   <path d="M12 72 Q30 64 50 72 T88 72 L88 86 Q50 98 12 86Z" fill="#1d6fb0" opacity=".8"/>
   <g stroke="#2a3440" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M50 52 Q30 26 10 34 Q30 38 40 56Z" fill="#fff"/><path d="M10 34 Q18 33 22 36" fill="none"/><path d="M14 34 L10 34 L16 38Z" fill="#3a4450"/>
    <path d="M52 52 Q72 24 92 30 Q72 36 62 56Z" fill="#f4f6f8"/><path d="M92 30 L86 31 L88 35Z" fill="#3a4450"/>
    <ellipse cx="54" cy="58" rx="18" ry="10" fill="#fff"/><circle cx="68" cy="52" r="8" fill="#fff"/>
    <path d="M75 52 L88 55 L75 57Z" fill="#ffc400"/><circle cx="70" cy="50.5" r="1.8" fill="#111" stroke="none"/>
    <path d="M38 60 L28 64 L38 64Z" fill="#dfe4ea"/></g></svg>`,
  // 🗼 faro della Vittoria
  `<svg viewBox="0 0 100 100"><defs><radialGradient id="mifabg" cx=".5" cy=".3"><stop offset="0" stop-color="#3a2a6b"/><stop offset="1" stop-color="#0d0a24"/></radialGradient>
   <linearGradient id="mifa" x1="0" x2="1"><stop offset="0" stop-color="#bdb3a3"/><stop offset=".5" stop-color="#fbf6ec"/><stop offset="1" stop-color="#9c9282"/></linearGradient>
   <radialGradient id="miluce"><stop offset="0" stop-color="#fff7c2"/><stop offset="1" stop-color="#ffd23f" stop-opacity="0"/></radialGradient></defs>
   <circle cx="50" cy="50" r="44" fill="url(#mifabg)" stroke="#e9b949" stroke-width="4"/>
   <path d="M50 24 L6 10 L6 34Z M50 24 L94 10 L94 34Z" fill="#fff3b0" opacity=".35"/><circle cx="50" cy="24" r="14" fill="url(#miluce)"/>
   <g stroke="#2b2418" stroke-width="2" stroke-linejoin="round">
    <path d="M44 14 L50 6 L56 14Z" fill="#c9a24a"/><rect x="43" y="14" width="14" height="5" fill="#c9a24a"/>
    <rect x="44" y="19" width="12" height="9" fill="#fff3b0"/><path d="M40 28 L60 28 L58 32 L42 32Z" fill="#c9a24a"/>
    <path d="M42 32 L58 32 L62 80 L38 80Z" fill="url(#mifa)"/><path d="M41 46 L59 46 M40 60 L60 60" fill="none"/>
    <path d="M30 80 L70 80 L74 90 L26 90Z" fill="#8a7a62"/></g></svg>`,
  // 🧭 il capitano
  `<svg viewBox="0 0 100 100"><defs><radialGradient id="micabg" cx=".5" cy=".4"><stop offset="0" stop-color="#ffcf6a"/><stop offset="1" stop-color="#b8650a"/></radialGradient>
   <linearGradient id="micapelle" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd9b8"/><stop offset="1" stop-color="#e9a77c"/></linearGradient></defs>
   <circle cx="50" cy="50" r="44" fill="url(#micabg)" stroke="#fff3b0" stroke-width="4"/>
   <g stroke="#2a1a0a" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">
    <path d="M22 92 Q24 70 50 68 Q76 70 78 92Z" fill="#1d3557"/><path d="M42 70 L50 82 L58 70" fill="#fff"/><circle cx="36" cy="80" r="2" fill="#e9b949"/><circle cx="64" cy="80" r="2" fill="#e9b949"/>
    <ellipse cx="50" cy="50" rx="19" ry="21" fill="url(#micapelle)"/>
    <path d="M31 52 Q30 76 50 78 Q70 76 69 52 Q64 64 50 64 Q36 64 31 52Z" fill="#f4f1ea"/>
    <path d="M40 60 Q50 55 60 60 Q50 63 40 60Z" fill="#f4f1ea"/>
    <circle cx="42" cy="46" r="2.4" fill="#2a1a0a"/><circle cx="58" cy="46" r="2.4" fill="#2a1a0a"/>
    <path d="M37 41 Q42 38 46 41 M54 41 Q58 38 63 41" fill="none"/><path d="M50 48 Q47 54 51 55" fill="none"/>
    <path d="M28 34 Q30 18 50 17 Q70 18 72 34 Z" fill="#f8f8f8"/><path d="M26 34 L74 34 Q76 38 72 39 L28 39 Q24 38 26 34Z" fill="#1d1d1d"/>
    <circle cx="50" cy="27" r="5" fill="#e9b949"/><path d="M50 24 L50 30 M47 27 L53 27" stroke-width="1.4"/>
    <path d="M62 62 L76 66 L80 60 L86 62 L82 70 L74 70Z" fill="#7a4a22"/></g>
   <circle cx="84" cy="56" r="2" fill="#ddd" opacity=".7"/><circle cx="87" cy="50" r="2.6" fill="#ddd" opacity=".5"/></svg>`,
  // 🧰 lo scrigno: jolly e giri gratis
  `<svg viewBox="0 0 100 100"><defs><radialGradient id="miscbg"><stop offset="0" stop-color="#fff2a8"/><stop offset=".5" stop-color="#ffb400" stop-opacity=".5"/><stop offset="1" stop-color="#ff6a00" stop-opacity="0"/></radialGradient>
   <linearGradient id="milegno" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b5652a"/><stop offset="1" stop-color="#5a2a0c"/></linearGradient>
   <linearGradient id="mioro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff2a8"/><stop offset=".5" stop-color="#e9b949"/><stop offset="1" stop-color="#9a6a08"/></linearGradient></defs>
   <circle cx="50" cy="50" r="48" fill="url(#miscbg)"/>
   <g stroke="#2a1404" stroke-width="2.2" stroke-linejoin="round">
    <path d="M18 44 Q18 22 50 20 Q82 22 82 44Z" fill="url(#milegno)"/><path d="M28 44 Q28 26 50 24 M72 44 Q72 26 50 24" fill="none" stroke="url(#mioro)" stroke-width="5"/>
    <rect x="16" y="44" width="68" height="36" rx="4" fill="url(#milegno)"/>
    <rect x="14" y="42" width="72" height="7" rx="2" fill="url(#mioro)"/><rect x="25" y="49" width="6" height="31" fill="url(#mioro)"/><rect x="69" y="49" width="6" height="31" fill="url(#mioro)"/>
    <rect x="42" y="46" width="16" height="18" rx="3" fill="url(#mioro)"/><circle cx="50" cy="53" r="2.5" fill="#2a1404"/><path d="M50 55 L50 60" stroke-width="2.5"/>
    <path d="M20 44 L28 36 L36 42 L44 34 L52 40 L60 33 L68 40 L76 35 L82 44Z" fill="#ffd23f"/>
    <path d="M34 38 l4 -6 l4 6 l-4 4Z" fill="#ff3b6b"/><path d="M58 36 l4 -6 l4 6 l-4 4Z" fill="#3bd1ff"/><circle cx="48" cy="34" r="3" fill="#7dff8a"/></g>
   <text x="50" y="94" text-anchor="middle" font-family="system-ui, sans-serif" font-weight="900" font-size="11" fill="#fff3b0" stroke="#5a2a0c" stroke-width="3" paint-order="stroke" letter-spacing="1">JOLLY</text></svg>`,
];
export const NOMI = ['10', 'J', 'Q', 'K', 'A', 'Ancora', 'Gabbiano', 'Faro', 'Capitano', 'Scrigno'];
export const PAGA = { 0: { 3: 4, 4: 20, 5: 80 }, 1: { 3: 4, 4: 20, 5: 80 }, 2: { 3: 4, 4: 20, 5: 80 }, 3: { 3: 4, 4: 30, 5: 120 }, 4: { 3: 4, 4: 30, 5: 120 },
  5: { 2: 3, 3: 25, 4: 100, 5: 750 }, 6: { 2: 3, 3: 25, 4: 100, 5: 750 }, 7: { 2: 5, 3: 40, 4: 400, 5: 1000 }, 8: { 2: 10, 3: 100, 4: 1000, 5: 1500 } };
export const SCRIGNO = { 3: 2, 4: 20, 5: 200 }; // × puntata totale
export const LINEE = [[1, 1, 1, 1, 1], [0, 0, 0, 0, 0], [2, 2, 2, 2, 2], [0, 1, 2, 1, 0], [2, 1, 0, 1, 2], [1, 2, 2, 2, 1], [1, 0, 0, 0, 1], [2, 2, 1, 0, 0], [0, 0, 1, 2, 2], [2, 1, 1, 1, 0]];
export const COLORI = ['#ffd23f', '#ff4d6d', '#4cd964', '#3fd0ff', '#c56bff', '#ff9f3f', '#ff6ad5', '#7dffcf', '#a0a0ff', '#ffffff'];

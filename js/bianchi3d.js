// ☕ Colibrì Coffee Road — la macchina di TERZO livello, in 3D (22 dic 2026). Idea di Andrea (il manutentore): «una bella macchina dove si intasa sempre tutto».
// Fatta sulle 4 foto di Kamy del 22 dic (descritte in idee/colibri-macchine.md). Nessun marchio. Stessi comandi di colibri3d.js.
// Un armadio largo con UNO sportello solo: davanti il grande schermo, dietro lo sportello i 4 contenitori di topping/sciroppi e la scatola dei bicchieri di carta.
// Dentro, da sinistra: colonna a spirali con biscotti e bustine del tè · tubo delle palette · torre dei bicchieri (bianchi e di carta gialli) ·
// in fondo la fila dei contenitori (zucchero, tè, ginseng, 2 di grani, cioccolato, latte, decaffeinato) · mixer e tubi marroni · secchio marrone e bidone dei fondi.
// Per il gioco: «sopra» e «sotto» sono lo stesso sportello; aperto quello, è tutto a portata di mano.
import * as THREE from '../lib/three.module.min.js';

function rbox(w, h, d, r = 0.18) { // scatola coi bordi arrotondati
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 0.08, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -(d - 0.08) / 2); return g;
}
const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .55, metalness: .1, ...o });
const vetro = (c = 0xe9eef2, op = .35) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .15, metalness: 0, transparent: true, opacity: op, depthWrite: false });

function etichetta(testo, w = 256, h = 96) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#333'; x.font = `800 ${h * .42}px system-ui,sans-serif`;
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(testo, w / 2, h / 2);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function svgTexture(svg, larg = 1024, alt = 1024) {
  return new Promise((ok) => {
    const img = new Image();
    img.onload = () => { const cv = document.createElement('canvas'); cv.width = larg; cv.height = alt; cv.getContext('2d').drawImage(img, 0, 0, larg, alt);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; ok(t); };
    img.onerror = () => ok(null);
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}
function pavimento() {
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const x = cv.getContext('2d');
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? '#d9cbb2' : '#e3d6bf'; x.fillRect(i * 128, j * 128, 128, 128); }
  x.strokeStyle = 'rgba(120,100,70,.35)'; x.lineWidth = 3; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * 128, 0); x.lineTo(i * 128, 512); x.stroke(); x.beginPath(); x.moveTo(0, i * 128); x.lineTo(512, i * 128); x.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6); t.colorSpace = THREE.SRGBColorSpace; return t;
}

const CSS = `
.c3-root{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;font-family:system-ui,sans-serif;color:#fff;background:#e9dfcf;user-select:none;-webkit-user-select:none}
.c3-hud{position:relative;z-index:3;display:flex;align-items:center;gap:10px;padding:max(10px,env(safe-area-inset-top)) 12px 10px;background:linear-gradient(135deg,#2f6d5a,#1f3f36);box-shadow:0 4px 18px rgba(0,0,0,.25)}
.c3-hud b{display:block;font-size:17px}.c3-hud small{opacity:.85;font-size:12px}
.c3-x{width:38px;height:38px;border-radius:12px;border:0;background:rgba(255,255,255,.16);color:#fff;font-size:18px}
.c3-scena{position:relative;flex:1;min-height:0;touch-action:none}
.c3-rz{position:absolute;right:10px;top:10px;z-index:3;width:40px;height:40px;border-radius:12px;border:1px solid rgba(20,40,32,.12);background:rgba(255,255,255,.92);font-size:18px;box-shadow:0 2px 8px rgba(0,0,0,.15);display:none}
.c3-scena canvas{display:block;width:100%;height:100%}
.c3-fum{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);background:rgba(20,30,28,.88);padding:10px 16px;border-radius:16px;font-size:15px;font-weight:600;white-space:nowrap;transition:opacity .25s;pointer-events:none}
.c3-bar{position:relative;z-index:3;display:flex;flex-wrap:wrap;gap:8px;justify-content:center;padding:8px 12px max(12px,env(safe-area-inset-bottom));background:#e9dfcf}
.c3-b{border:0;border-radius:14px;padding:10px 13px;font-size:14px;font-weight:700;color:#fff;background:linear-gradient(135deg,#3f8a72,#2f6d5a);box-shadow:0 4px 12px rgba(0,0,0,.2)}
.c3-root.c3-dentro{position:relative;inset:auto;z-index:0;height:100%}.c3-dentro .c3-hud{display:none}.c3-dentro .c3-bar{padding:6px 8px 8px;gap:6px}.c3-dentro .c3-b{padding:8px 10px;font-size:13px}
.c3-b.c3-on{background:linear-gradient(135deg,#b98b3e,#8a6426)}.c3-b:disabled{opacity:.4}
`;

// misure (1 unità ≈ 10 cm): un armadio largo con UNO sportello solo, alto quanto la macchina
const W = 7, D = 6, Y0 = 0.6, H = 16.2;
const Y_TOP = Y0 + H, CY = 8.8;
// in fondo a destra, in fila: polveri sottili e i due contenitori grandi dei grani in mezzo
const NOMI_CONT = { zucchero: 'Contenitore dello zucchero', te: 'Contenitore del tè', ginseng: 'Contenitore del ginseng', grani: 'Contenitore dei grani', grani2: 'Contenitore dei grani', cioc: 'Contenitore del cioccolato', latte: 'Contenitore del latte', deca: 'Contenitore del decaffeinato' };
export const CONTENITORI = [['zucchero', 'ZUC', 0xfbfaf6, .42], ['te', 'TÈ', 0xd9a441, .42], ['ginseng', 'GIN', 0xc9a66b, .42], ['grani', 'GRANI', 0x4a2a17, .7], ['grani2', 'GRANI', 0x55301a, .7], ['cioc', 'CIOC', 0x5b3a27, .42], ['latte', 'LATTE', 0xf4ecd8, .42], ['deca', 'DEK', 0x3d2a1e, .42]];

function frontale() { // niente marchi: grande schermo con le bevande, a destra adesivi, lettori e monete, sotto i due vani
  const cv = document.createElement('canvas'); cv.width = 700; cv.height = 1620; const x = cv.getContext('2d');
  const rr = (a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
  x.fillStyle = '#17181b'; x.fillRect(0, 0, 700, 1620);
  x.fillStyle = '#f3f4f6'; rr(190, 90, 320, 560, 4); x.fill(); x.fillStyle = '#5c6066'; x.fillRect(260, 100, 220, 40); x.fillStyle = '#fff'; x.font = '600 15px system-ui'; x.textAlign = 'center'; x.fillText('Scegli la bevanda', 370, 126);
  const col = ['#2b1a10', '#efe6c8', '#d9d2c4', '#c8862a', '#7a4a2c', '#5a3524', '#e8d49a', '#8a5a38', '#3a2418'];
  for (let i = 0; i < 9; i++) { const cx = 262 + (i % 3) * 62, cy = 220 + Math.floor(i / 3) * 78; x.fillStyle = '#e2e5e9'; rr(cx - 20, cy - 26, 40, 52, 6); x.fill(); x.fillStyle = col[i]; rr(cx - 15, cy - 8, 30, 28, 5); x.fill(); x.fillStyle = '#f6efe2'; x.fillRect(cx - 15, cy - 12, 30, 6); }
  x.fillStyle = '#9aa1a7'; x.font = '500 13px system-ui'; x.fillText('TOCCA PER INIZIARE', 350, 470);
  const fg = x.createLinearGradient(0, 500, 0, 650); fg.addColorStop(0, '#6b4a2e'); fg.addColorStop(1, '#b0641f'); x.fillStyle = fg; x.fillRect(196, 500, 308, 144);
  x.fillStyle = '#3a2414'; for (let i = 0; i < 40; i++) { x.beginPath(); x.ellipse(206 + (i * 53) % 290, 512 + (i * 37) % 60, 9, 6, i, 0, 7); x.fill(); }
  x.fillStyle = '#f3f3f0'; rr(540, 130, 60, 50, 4); x.fill(); rr(528, 240, 90, 170, 4); x.fill(); x.fillStyle = '#1c5a8a'; x.fillRect(528, 330, 90, 80);
  x.fillStyle = '#0c0d0f'; rr(532, 440, 84, 70, 6); x.fill(); x.fillStyle = '#35a7c9'; rr(548, 452, 52, 44, 5); x.fill();
  x.fillStyle = '#0c0d0f'; rr(532, 524, 84, 80, 6); x.fill(); x.fillStyle = '#e9edf0'; x.fillRect(552, 540, 44, 44);
  x.fillStyle = '#d7d2c4'; rr(540, 650, 68, 60, 6); x.fill(); x.fillStyle = '#111'; x.fillRect(570, 660, 8, 40); // monete
  x.fillStyle = '#b9bdc0'; rr(548, 980, 56, 30, 5); x.fill(); // resto
  x.fillStyle = '#b9bdc0'; x.beginPath(); x.arc(226, 688, 11, 0, 7); x.fill(); x.fillStyle = '#111'; x.fillRect(224, 682, 4, 12); // serratura
  const vano = (a, b, w, h) => { const g = x.createLinearGradient(0, b, 0, b + h); g.addColorStop(0, '#050506'); g.addColorStop(1, '#24272b'); x.fillStyle = g; x.beginPath(); x.moveTo(a, b); x.lineTo(a + w, b); x.lineTo(a + w, b + h); x.lineTo(a, b + h); x.closePath(); x.fill(); x.strokeStyle = '#2f3338'; x.lineWidth = 4; x.stroke(); };
  vano(210, 760, 100, 130); vano(330, 760, 220, 135); x.fillStyle = '#0a0a0b'; rr(410, 765, 70, 100, 8); x.fill();
  x.fillStyle = '#0e0f11'; x.fillRect(0, 1560, 700, 60);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export async function startBianchi3D({ onClose, dentro = null, onCambia = null, comandi = true, onPezzo = null, iniziale = null, onPremi = null, onRilascia = null } = {}) {
  if (!document.getElementById('c3-css')) { const st = document.createElement('style'); st.id = 'c3-css'; st.textContent = CSS; document.head.append(st); }
  const root = document.createElement('div'); root.className = 'c3-root' + (dentro ? ' c3-dentro' : '');
  root.innerHTML = `<div class="c3-hud"><button class="c3-x" aria-label="Chiudi">✕</button><div><b>☕ La macchina grande a sportello unico</b><small>Trascina per girare · tocca i pezzi</small></div></div>
    <div class="c3-scena"><div class="c3-fum" style="opacity:0"></div></div><div class="c3-bar"></div>`;
  (dentro || document.body).append(root); if (!dentro) document.body.style.overflow = 'hidden';
  const box = root.querySelector('.c3-scena'), fum = root.querySelector('.c3-fum'), bar = root.querySelector('.c3-bar');
  if (!comandi) bar.style.display = 'none';
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1; renderer.outputColorSpace = THREE.SRGBColorSpace;
  box.prepend(renderer.domElement);
  const scena = new THREE.Scene(); scena.background = new THREE.Color(0xe9dfcf); scena.fog = new THREE.Fog(0xe9dfcf, 60, 110);
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
  scena.add(new THREE.HemisphereLight(0xfff6e8, 0x9a8a70, 1.25));
  const sole = new THREE.DirectionalLight(0xffffff, 2.2); sole.position.set(8, 24, 14); sole.castShadow = true;
  sole.shadow.mapSize.set(1024, 1024); Object.assign(sole.shadow.camera, { left: -14, right: 14, top: 22, bottom: -4, near: 1, far: 60 }); scena.add(sole);
  const fill = new THREE.DirectionalLight(0xdfe8ff, .8); fill.position.set(-10, 8, 8); scena.add(fill);
  const pav = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), mat(0xffffff, { map: pavimento(), roughness: .9 })); pav.rotation.x = -Math.PI / 2; pav.receiveShadow = true; scena.add(pav);
  const muro = new THREE.Mesh(new THREE.PlaneGeometry(80, 50), mat(0xf1e7d6, { roughness: 1 })); muro.position.set(0, 25, -6); muro.receiveShadow = true; scena.add(muro);

  const mac = new THREE.Group(); scena.add(mac);
  const pezzi = [], perNome = {};
  const tocca = (o, nome, azione) => { o.traverse((m) => { m.userData.pezzo = nome; if (azione) m.userData.azione = azione; }); pezzi.push(o); perNome[nome] ||= o; return o; };
  const nero = mat(0x1b1c20, { roughness: .45, metalness: .2 }), neroOp = mat(0x16171a, { roughness: .75 });
  const zinc = mat(0xb9bfc3, { roughness: .42, metalness: .65, side: THREE.DoubleSide }), marrone = mat(0x5a3a28, { roughness: .5 }), bianco = mat(0xf2efe6, { roughness: .6 });
  const sc = (w, h, d, m, x, y, z, ombra = true) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = ombra; return o; };
  const cil = (r, h, m, x, y, z, r2 = r, aperto = false) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r2, h, 22, 1, aperto), m); o.position.set(x, y, z); return o; };
  const zonaM = () => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const zona = (w, h, d, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), zonaM()); o.position.set(x, y, z); o.userData.tieni = true; return o; };
  const livello = (o, base, h) => { o.userData.base = base; o.userData.h = h; return o; };

  // ─── armadio ───
  const T = .16, YM = Y0 + H / 2;
  mac.add(sc(W, .6, D - .3, neroOp, 0, .3, -.15), sc(W, H, T, nero, 0, YM, -D / 2 + T / 2), sc(T, H, D, nero, -W / 2 + T / 2, YM, 0), sc(T, H, D, nero, W / 2 - T / 2, YM, 0), sc(W, T, D, nero, 0, Y0 + T / 2, 0), sc(W, .25, D, nero, 0, Y_TOP - .12, 0));
  for (const [w, x, z, ry] of [[W - 2 * T, 0, -D / 2 + T + .01, 0], [D - T, -W / 2 + T + .01, 0, Math.PI / 2], [D - T, W / 2 - T - .01, 0, -Math.PI / 2]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, H - .3), mat(0xaab0b4, { roughness: .55, metalness: .45 })); p.position.set(x, YM, z); p.rotation.y = ry; mac.add(p); }
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(W - 2 * T, D - T), mat(0x9aa0a4, { roughness: .7 })); p.rotation.x = -Math.PI / 2; p.position.set(0, Y0 + T + .01, 0); mac.add(p); }

  // ─── lo sportello unico (cardine a destra): davanti lo schermo, DIETRO i 4 contenitori dei topping, la scatola dei bicchieri di carta e le monete ───
  const refs = {}, gruppi = {};
  const porta = new THREE.Group(); porta.position.set(W / 2, Y0, D / 2); mac.add(porta);
  { const l = new THREE.Mesh(rbox(W, H, .35, .06), nero); l.position.set(-W / 2, H / 2, .12); l.castShadow = true;
    const dietro = new THREE.Mesh(new THREE.PlaneGeometry(W - .3, H - .3), mat(0xc3c8cc, { roughness: .5, metalness: .4 })); dietro.position.set(-W / 2, H / 2, -.07); dietro.rotation.y = Math.PI;
    const pelle = new THREE.Mesh(new THREE.PlaneGeometry(W - .04, H - .04), new THREE.MeshStandardMaterial({ map: frontale(), roughness: .4, metalness: .15 })); pelle.position.set(-W / 2, H / 2, .3);
    porta.add(l, dietro, pelle); tocca(porta, 'Sportello di sopra (unico)', 'su');
    const vano = zona(2.4, 1.6, .12, -W + 4.4, H * .49, .34); porta.add(vano); tocca(vano, 'Vano del bicchiere');
    const tg = new THREE.Group(); tg.position.set(-4.4, 9.3, -.75); refs.topping = [];
    for (let i = 0; i < 4; i++) { const x = -1.05 + i * .7, v = new THREE.Mesh(rbox(.6, 3.0, 1.2, .12), vetro(0xf4f1e8, .35)); v.position.set(x, 0, 0); v.userData.tieni = true;
      const p = livello(new THREE.Mesh(new THREE.BoxGeometry(.5, 2.8, 1.1), mat([0xf2ead8, 0xc98a3a, 0x6b3a22, 0xfaf6ee][i], { roughness: .9 })), -1.4, 2.8); p.position.x = x; refs.topping.push(p);
      const et = sc(.3, .16, .02, mat(0x2fbf8f), x, 1.25, -.62, false), dos = sc(.5, 1.0, .9, neroOp, x, -2.05, 0); tg.add(p, v, et, dos); }
    tg.add(zona(3.1, 4.6, 1.6, 0, -.4, -.1)); porta.add(tg); tocca(tg, 'Topping e sciroppi (4 contenitori sullo sportello)');
    const scat = sc(2.9, 1.7, 1.6, mat(0xe9e4d8, { roughness: .9 }), -4.3, 12.0, -.95); porta.add(scat); tocca(scat, 'Scatola dei bicchieri di carta');
    const sciv = new THREE.Mesh(rbox(2.4, 2.6, 1.2, .2), neroOp); sciv.position.set(-3.2, 4.6, -.7); porta.add(sciv); tocca(sciv, 'Scivolo del bicchiere');
porta.add(sc(1.4, 3.0, .8, zinc, -1.25, 9.8, -.5)); }

  // ─── dentro, da sinistra ───
  // 1) colonna a spirali con i biscotti e le bustine del tè
  { const g = new THREE.Group(); g.position.set(-2.8, 9.6, 1.6); refs.biscotti = [];
    g.add(sc(1.1, 6.4, 1.6, neroOp, 0, 3.0, -.3));
    const colori = [0xc0392b, 0xc0392b, 0xc0392b, 0xd35400, 0x27ae60, 0xf1c40f];
    for (let r = 0; r < 6; r++) { g.add(sc(1.0, .06, 1.2, zinc, 0, 5.6 - r * 1.02, .1, false)); for (const x of [-.25, .25]) { const b = sc(.4, .62, .5, mat(r < 3 ? colori[r] : [colori[r], 0x34495e][x > 0 ? 1 : 0], { roughness: .6 }), x, 5.95 - r * 1.02, .4, false); refs.biscotti.push(b); g.add(b);
        const sp = new THREE.Mesh(new THREE.TorusGeometry(.17, .02, 6, 16), neroOp); sp.position.set(x, 5.95 - r * 1.02, .68); g.add(sp); } }
    g.add(zona(1.2, 6.6, 1.8, 0, 3.0, .1)); mac.add(g, sc(1.1, 4.6, 1.8, zinc, -2.8, Y0 + 6.6, 1.3), sc(.9, 2.0, 1.2, bianco, -2.75, Y0 + 1.3, 1.6)); tocca(g, 'Biscotti e bustine del tè (colonna a spirali)'); }
  // 2) tubo trasparente dei COPERCHI dei bicchieri XL (scheda tecnica: non sono palette)
  { const g = new THREE.Group(); g.position.set(-1.82, Y0 + 5.6, 1.9); const t = cil(.3, 9.4, vetro(0xf6f8f9, .25), 0, 4.7, 0, .3, true); t.userData.tieni = true;
    const p = livello(cil(.24, 9.0, mat(0xf4f4f0, { roughness: .4 }), 0, 4.5, 0), 0, 9.0); refs.coperchi = p;
    g.add(sc(.7, 9.6, .08, zinc, 0, 4.8, -.36), p, t, sc(.8, 1.0, .9, zinc, 0, -.5, 0), zona(.8, 10.4, .9, 0, 4.4, 0)); mac.add(g); tocca(g, 'Coperchi dei bicchieri XL (tubo trasparente)'); }
  // 3) torre dei bicchieri: due colonne bianche (plastica) e due gialle (carta)
  // Kamy: la colonna dei bicchieri ESCE come quella della Colibrì: tutta la torre gira in fuori (cardine a sinistra) e dietro ci sono i contenitori
  const torre = new THREE.Group(); torre.position.set(-1.5, 0, 1.5); mac.add(torre);
  refs.bicchieri = []; refs.carta = [];
  for (const [nome, xs, col, chi] of [['Carosello dei bicchieri (colonne bianche)', [-1.05, -.4], 0xfbfbf8, 'bicchieri'], ['Bicchieri di carta (colonne gialle)', [.3, .95], 0xe9d48a, 'carta']]) {
    const g = new THREE.Group(); g.position.set(1.5, Y0 + 8.4, 0);
    for (const x of xs) { const t = cil(.31, 6.8, vetro(0xf4f6f7, .55), x, 3.4, 0, .31, true); t.userData.tieni = true; const p = livello(cil(.25, 6.5, mat(col, { roughness: .55 }), x, 3.25, 0, .2), 0, 6.5); refs[chi].push(p); g.add(p, t); }
    g.add(sc(1.45, .3, .8, zinc, (xs[0] + xs[1]) / 2, 6.95, 0), zona(1.25, 7.0, .9, (xs[0] + xs[1]) / 2, 3.4, 0)); torre.add(g); tocca(g, nome); } // cappello di lamiera: la torre si deve vedere bene, sennò sembra di toccare i contenitori dietro
  { const pg = new THREE.Group(); pg.position.set(.78, Y0 + 8.4, .45); const pl = livello(sc(.2, 6.6, .12, mat(0xe6d2a4, { roughness: .7 }), 0, 3.3, .2, false), 0, 6.6); refs.palette = pl; // la palettiera: una colonna stretta di lamiera sulla torre
    pg.add(sc(.3, 7.0, .4, zinc, 0, 3.5, 0), pl, zona(.5, 7.0, .7, 0, 3.5, .1)); torre.add(pg); tocca(pg, 'Palette (palettiera sulla torre)'); }
  { const m = new THREE.Group(); m.add(sc(.16, 7.2, .5, zinc, 2.12, Y0 + 11.8, .4), sc(2.9, 1.1, 1.6, zinc, 1.45, Y0 + 7.85, 0), sc(.5, .5, .2, neroOp, 2.6, Y0 + 7.85, .85), sc(1.3, .5, .25, new THREE.MeshBasicMaterial({ color: 0x7dff3a }), 1.3, Y0 + 7.85, .9), zona(3.0, 1.4, 1.8, 1.45, Y0 + 7.85, .1)); // maniglia verde: è qui che si tocca per girare la torre
    torre.add(m); tocca(m, 'Torre dei bicchieri (gira in fuori)', 'aletta'); }
  { const st = new THREE.Group(); st.position.set(-.1, Y0 + 4.6, 1.7); const imb = cil(.95, 1.1, neroOp, 0, 2.3, 0, .5, true); imb.material = mat(0x16171a, { side: THREE.DoubleSide });
    st.add(new THREE.Mesh(rbox(2.0, 3.4, 1.9, .3), neroOp), imb); mac.add(st); tocca(st, 'Stazione del bicchiere');
    const v = new THREE.Group(); v.position.set(-.1, Y0 + 2.75, 1.75); v.add(sc(2.0, .3, 1.8, neroOp, 0, 0, 0)); for (let i = 0; i < 8; i++) v.add(sc(.1, .05, 1.6, mat(0x08090a), -.8 + i * .23, .17, 0, false));
    v.add(zona(2.2, .9, 2.0, 0, .1, 0)); mac.add(v); tocca(v, "Cassetto (cesto dell'acqua, griglia sotto il bicchiere)"); }
  // 4) in fondo a destra la fila dei contenitori (polveri + i due dei grani), sotto macinini, mixer marroni, tubi a mazzo
  const HC = 4.0, YC = Y_TOP - .9 - HC / 2, XC0 = -1.22;
  { const fila = new THREE.Group(); mac.add(fila); let x = XC0; refs.grani = [];
    for (const [id, et, col, w] of CONTENITORI) { const g = new THREE.Group(), gr = id.startsWith('grani'), h = gr ? HC + .5 : HC; g.position.set(x + w / 2, YC + (gr ? .25 : 0), -1.1); x += w + .035; fila.add(g);
      const v = new THREE.Mesh(new THREE.BoxGeometry(w, h, 2.6), vetro(gr ? 0xd9b46a : 0xf3efe4, gr ? .38 : .3)); v.userData.tieni = true;
      const pol = livello(new THREE.Mesh(new THREE.BoxGeometry(w - .06, h - .12, 2.5), mat(col, { roughness: .95 })), -h / 2 + .06, h - .12); if (gr) refs.grani.push(pol); else refs[id] = pol;
      const e = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(w - .04, .6), .34), new THREE.MeshBasicMaterial({ map: etichetta(et, gr ? 200 : 128, gr ? 110 : 150) })); e.position.set(0, .9, 1.31);
      const becco = sc(w * .7, .7, .5, gr ? marrone : bianco, 0, -h / 2 - .25, 1.0); g.add(pol, v, e, becco, zona(w, h + .3, 2.7, 0, .1, 0)); gruppi[id] = g;
      tocca(g, NOMI_CONT[id]); } } // Kamy: ogni contenitore si tocca da solo (tieni premuto per versare), niente menù
  // polvere sbordata (Kamy: si deve capire!): un mucchio chiaro sotto i contenitori e sul fondo, si vede solo quando hai sbordato
  const sbordo = new THREE.Group(); sbordo.visible = false; mac.add(sbordo);
  { const mp = new THREE.MeshBasicMaterial({ color: 0xf3dfae });
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.28 + (i % 3) * .1, 8, 6), mp); m.scale.y = .35; m.position.set(XC0 + .3 + i * .45, YC - HC / 2 - .55, .75 + (i % 2) * .25); sbordo.add(m); }
    for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(.3 + (i % 2) * .15, 8, 6), mp); m.scale.y = .25; m.position.set(-1 + i * .7, Y0 + .25, 2.2 + (i % 3) * .2); sbordo.add(m); } }
  mac.add(sc(2.6, .25, .5, zinc, 2.0, Y_TOP - .55, .2), sc(.22, .14, .05, mat(0xd33a2c), 1.0, Y_TOP - .55, .47, false));
  const UG = [.6, Y0 + 6.3, .9];
  { const mx = [-.52, -.07, 1.85, 2.55]; mx.forEach((x, i) => { const g = new THREE.Group(); g.position.set(x, YC - HC / 2 - 1.5, .1); mac.add(g);
      const corpo = cil(.17, .45, i === 1 ? neroOp : marrone, 0, 0, .05); corpo.rotation.x = Math.PI / 2; g.add(cil(.17, .5, marrone, 0, .45, 0, .1), corpo, zona(.3, 1.5, .9, 0, .1, .1));
      tocca(g, i < 2 ? 'Mixer del tè (si incrosta)' : 'Mixer latte e cioccolato (col cappuccio)');
      const c = new THREE.CatmullRomCurve3([new THREE.Vector3(x, YC - HC / 2 - 1.8, .2), new THREE.Vector3(x, YC - HC / 2 - 3.2, .5), new THREE.Vector3(UG[0] + (i - 1.5) * .12, UG[1] + 1.4, UG[2]), new THREE.Vector3(UG[0] + (i - 1.5) * .06, UG[1], UG[2])]);
      const t = new THREE.Mesh(new THREE.TubeGeometry(c, 18, .055, 7), marrone); mac.add(t); tocca(t, 'Tubi marroni a mazzo'); });
    for (const x of [.55, 1.28]) { const m = sc(.36, .5, .6, marrone, x, YC - HC / 2 - .75, -.1); mac.add(m); tocca(m, 'Macinino'); }
    const gc = new THREE.Mesh(rbox(.9, 2.0, 1.2, .12), neroOp); gc.position.set(.9, YC - HC / 2 - 2.6, .1); gc.rotation.z = .2; mac.add(gc); tocca(gc, 'Gruppo caffè');
    const ug = cil(.3, .35, marrone, ...UG, .18); mac.add(ug, cil(.2, 1.3, mat(0xe9eef0), 3.0, Y0 + 5.2, -.6)); tocca(ug, 'Ugelli'); }
  { const cm = new THREE.Group(); cm.position.set(-1.25, Y0 + 3.5, 2.0); const man = new THREE.Mesh(new THREE.TorusGeometry(.2, .04, 6, 16, Math.PI), mat(0x6f767c)); man.position.set(0, -.05, .52); man.rotation.z = Math.PI;
    cm.add(sc(.8, 1.0, 1.0, zinc, 0, 0, 0), man, zona(1.0, 1.5, 1.3)); mac.add(cm); tocca(cm, 'Cassetta delle monete'); }
  // presa della chiavetta sulla barra in alto + chiavetta verde fluo
  const presa = new THREE.Group(); presa.position.set(-2.2, Y0 + 8.1, 2.45); // sul fianco, tra la colonna degli snack e la torre dei bicchieri (Andrea)
  mac.add(presa);
  const led = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0xc0392b })); led.position.set(.3, .25, .2);
  const chiave = new THREE.Group();
  { presa.add(sc(1.1, 1.1, .35, new THREE.MeshBasicMaterial({ color: 0xffd21f }), 0, 0, 0), sc(.8, .8, .04, mat(0x22262a), 0, 0, .18, false), sc(.4, .14, .03, new THREE.MeshBasicMaterial({ color: 0x7dff3a }), 0, -.15, .2, false), led, zona(1.5, 2.2, 1.0, 0, -.3, .3));
    const c1 = new THREE.Mesh(rbox(.34, .8, .12, .08), new THREE.MeshBasicMaterial({ color: 0x7dff3a })); c1.position.set(0, -.65, .2); chiave.add(c1); presa.add(chiave); tocca(presa, 'Presa della chiavetta', 'chiavetta'); }
  const luceInt = new THREE.PointLight(0xfff2d8, 0, 18); luceInt.position.set(0, Y0 + 10, 2); mac.add(luceInt);
  const luceFissa = new THREE.PointLight(0xffffff, 9, 14); luceFissa.position.set(0, Y0 + 9, 2.2); mac.add(luceFissa);
  // 5) sul fondo: secchio marrone col galleggiante e bidone dei fondi col sacco nero
  { const sg = new THREE.Group(); sg.position.set(.9, Y0 + 1.35, 1.2); const sec = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.3, 1.5), mat(0x6a4530, { side: THREE.DoubleSide, roughness: .6 })); sec.geometry.deleteAttribute?.('uv');
    const pareti = new THREE.Group(), pm = mat(0x6a4530, { side: THREE.DoubleSide, roughness: .6 }); for (const [w, x, z, ry] of [[1.5, 0, -.75, 0], [1.5, 0, .75, 0], [1.5, -.75, 0, Math.PI / 2], [1.5, .75, 0, Math.PI / 2]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.3), pm); p.position.set(x, 0, z); p.rotation.y = ry; pareti.add(p); }
    const liq = livello(new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.1, 1.4), mat(0x4a3a22, { roughness: .25 })), -1.1, 2.1); refs.secchio = liq; const gal = cil(.18, .2, bianco, 0, 1.25, 0);
    sg.add(pareti, liq, gal, zona(1.7, 2.7, 1.7)); mac.add(sg); tocca(sg, 'Secchio (marrone, col galleggiante)');
    const fg = new THREE.Group(); fg.position.set(2.5, Y0 + 1.6, .9); const fm = mat(0x7a5236, { side: THREE.DoubleSide, roughness: .6 });
    for (const [w, x, z, ry] of [[1.4, 0, -.8, 0], [1.4, 0, .8, 0], [1.6, -.7, 0, Math.PI / 2], [1.6, .7, 0, Math.PI / 2]]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.8), fm); p.position.set(x, 0, z); p.rotation.y = ry; fg.add(p); }
    const f = livello(new THREE.Mesh(new THREE.BoxGeometry(1.25, 2.6, 1.45), mat(0x3a2414, { roughness: 1 })), -1.35, 2.6); refs.fondi = f;
    for (const [w, d, x, z] of [[1.56, .16, 0, -.85], [1.56, .16, 0, .85], [.16, 1.8, -.75, 0], [.16, 1.8, .75, 0]]) fg.add(sc(w, .4, d, mat(0x111214, { roughness: .4 }), x, 1.4, z, false));
    fg.add(f, zona(1.7, 3.2, 1.9)); mac.add(fg); tocca(fg, 'Cestino dei fondi (sacco)');
    const bg = new THREE.Group(); bg.position.set(-1.25, Y0 + 1.2, 2.0); refs.sciroppo = []; // i due sciroppi: vaniglia e caramello (Andrea)
    for (const [x, col] of [[-.3, 0xf3e3b0], [.3, 0xb5651d]]) { const v = cil(.24, 1.7, vetro(0xffffff, .3), x, 0, 0); v.userData.tieni = true; const l = livello(cil(.2, 1.6, mat(col, { roughness: .3 }), x, 0, 0), -.8, 1.6); refs.sciroppo.push(l);
      bg.add(l, v, cil(.09, .45, neroOp, x, 1.05, 0)); }
    bg.add(zona(1.3, 2.6, .9, 0, .2, 0)); mac.add(bg); tocca(bg, 'Sciroppi (vaniglia e caramello)');
    const pn = new THREE.Group(); pn.position.set(1.75, Y0 + .35, 2.3); pn.rotation.z = Math.PI / 2 - .2; pn.add(cil(.05, .7, mat(0x1a1a1a), 0, 0, 0), sc(.22, .3, .08, mat(0xe8d9b0), 0, .5, 0, false)); mac.add(pn); pn.add(zona(.7, 1.3, .7, 0, .2, 0)); tocca(pn, 'Il pennello per terra'); } // sorpresa: nel gioco, toccandolo con la mano…

  // ─── comandi ───
  const ap = { su: false, torre: false }, ang = { su: 0, torre: 0 }; let corrente = false, tFum = 0;
  let vista = null; // dove sta andando la vista da sola (null = ferma)
  let yaw = dentro ? .06 : .3, pitch = .1, yawT = yaw, pitchT = pitch, dist = 40;
  const vibra = (ms) => { try { navigator.vibrate?.(ms); } catch {} };
  function dici(t) { fum.textContent = t; fum.style.opacity = 1; clearTimeout(tFum); tFum = setTimeout(() => (fum.style.opacity = 0), 2200); }
  function bottone(testo, on, fn, ok = true) { const b = document.createElement('button'); b.className = 'c3-b' + (on ? ' c3-on' : ''); b.textContent = testo; b.disabled = !ok; b.onclick = fn; return b; }
  // per il gioco: c'è uno sportello solo, quindi «sopra» e «sotto» sono lo stesso; con lo sportello aperto è tutto a portata di mano
  const stato = () => ({ su: ap.su, giu: ap.su, corrente, torre: ap.torre, aletta: ap.torre, cupola: ap.torre, grande: ap.torre, piccolo: ap.torre }); // torre girata = contenitori a portata di mano
  function aggiorna() {
    bar.replaceChildren(bottone(ap.su ? '🚪 Chiudi' : '🚪 Apri lo sportello', ap.su, () => cambia('su')), bottone(corrente ? '🔌 Togli chiavetta' : '🔌 Chiavetta', corrente, () => (corrente ? togliChiavetta() : chiavettaOn()), ap.su), bottone(ap.torre ? '🥤 Rimetti la torre' : '🥤 Gira la torre', ap.torre, () => cambia('aletta'), ap.su));
    chiave.visible = corrente; led.material.color.set(corrente ? 0x2ecc71 : 0xc0392b); luceInt.intensity = corrente ? 26 : 0; onCambia?.(stato());
  }
  function cambia(q) { if (['aletta', 'torre', 'cupola', 'grande', 'piccolo'].includes(q)) { if (!ap.su) return dici('Prima apri lo sportello'); ap.torre = !ap.torre; vista = ap.torre ? { d: Math.min(dist, 22), x: .7, y: YC - 1.3 } : { d: distBase, x: 0, y: CY }; vibra(20); return aggiorna(); } // Kamy: i contenitori sono stretti → quando la torre gira in fuori la vista si avvicina da sola alla fila
    if (q !== 'su' && q !== 'giu') return; ap.su = !ap.su; if (!ap.su) { corrente = false; ap.torre = false; } vibra(20); aggiorna(); }
  const tappo = () => {};
  function togliChiavetta() { if (!corrente) return; corrente = false; vibra(15); aggiorna(); }
  function chiavettaOn() { if (!ap.su || corrente) return; corrente = true; vibra([15, 40, 15]); aggiorna(); dici('🔌 Chiavetta inserita: corrente accesa'); }
  function imposta(st) { if (!st) return; ap.su = !!(st.su || st.giu); ap.torre = !!(st.torre || st.aletta) && ap.su; corrente = !!st.corrente && ap.su; aggiorna(); }

  // trascinare = girare intorno alla macchina; tocco = pezzo
  let x0 = null, y0 = 0, trasc = false; const ray = new THREE.Raycaster(), pt = new THREE.Vector2();
  // onPremi: tieni premuto su un pezzo (per versare); se torna true, la macchina non gira e al rilascio si chiama onRilascia
  let tenuto = false;
  const colpito = (e) => { const r = box.getBoundingClientRect(); pt.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(pt, cam); return scegli(ray.intersectObjects(pezzi, true)); };
  // i vetri trasparenti (bussolotti, contenitori) non rubano il tocco ai pezzi dietro; se dietro non c'è niente, vale il vetro
  function scegli(hits) { let vetroPrima = null;
    for (const h of hits) { const u = h.object.userData; if (!u.pezzo) continue; const m = h.object.material;
      if (m?.transparent && (m.opacity ?? 1) < .6 && !u.tieni && !h.object.isInstancedMesh) { vetroPrima ||= h; continue; } return h; }
    return vetroPrima; }
  // ZOOM A DUE DITA (Kamy): allarghi/stringi per avvicinarti, e trascinando con due dita sposti la vista su e giù
  const dita = new Map(); let pizzico = null, tgtX = 0, tgtY = CY, distBase = 40;
  const rz = document.createElement('button'); rz.className = 'c3-rz'; rz.textContent = '⤢'; rz.setAttribute('aria-label', 'Torna a vedere tutta la macchina'); box.append(rz);
  rz.addEventListener('pointerdown', (e) => e.stopPropagation());
  rz.onclick = (e) => { e.stopPropagation(); vista = null; dist = distBase; tgtX = 0; tgtY = CY; rz.style.display = 'none'; };
  const segnaZoom = () => { rz.style.display = Math.abs(dist - distBase) > 1.5 || Math.abs(tgtY - CY) > .5 || Math.abs(tgtX) > .5 ? 'block' : 'none'; };
  const misura = () => { const [a, b] = [...dita.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  box.addEventListener('pointerdown', (e) => { dita.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (dita.size === 2) { if (tenuto) { tenuto = false; onRilascia?.({ annulla: true }); } x0 = null; vista = null; const m = misura(); pizzico = { ...m, dist, tx: tgtX, ty: tgtY }; return; }
    if (dita.size > 2 || pizzico) return;
    x0 = e.clientX; y0 = e.clientY; trasc = false; box.setPointerCapture(e.pointerId);
    tenuto = false; if (onPremi) { const h = colpito(e); if (h && onPremi({ pezzo: h.object.userData.pezzo })) { tenuto = true; x0 = null; } } });
  const lascia = () => { if (tenuto) { tenuto = false; onRilascia?.(); } };
  const via = (e) => { dita.delete(e.pointerId); if (pizzico && dita.size === 0) pizzico = null; };
  box.addEventListener('pointercancel', (e) => { via(e); lascia(); x0 = null; });
  box.addEventListener('pointermove', (e) => { if (dita.has(e.pointerId)) dita.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pizzico && dita.size === 2) { const m = misura(), h = box.clientHeight || 1;
      dist = Math.max(10, Math.min(58, pizzico.dist * pizzico.d / m.d));
      const scala = dist * .0011 * (600 / h);
      tgtY = Math.max(1.5, Math.min(16, pizzico.ty + (m.y - pizzico.y) * scala * 1.4));
      tgtX = Math.max(-6, Math.min(6, pizzico.tx - (m.x - pizzico.x) * scala * 1.4)); segnaZoom(); return; }
    if (x0 === null) return; const dx = e.clientX - x0, dy = e.clientY - y0;
    if (!trasc && Math.hypot(dx, dy) > 8) trasc = true;
    if (trasc) { yawT = Math.max(-1.4, Math.min(1.4, yawT - dx * .008)); pitchT = Math.max(-.05, Math.min(.7, pitchT + dy * .005)); x0 = e.clientX; y0 = e.clientY; } });
  box.addEventListener('pointerup', (e) => {
    const eraPizzico = !!pizzico; via(e); if (eraPizzico) { x0 = null; return; }
    if (tenuto) { lascia(); return; }
    if (x0 !== null && !trasc) {
      const r = box.getBoundingClientRect(); pt.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(pt, cam); const hit = scegli(ray.intersectObjects(pezzi, true));
      if (hit && onPezzo?.({ pezzo: hit.object.userData.pezzo, azione: hit.object.userData.azione })) { x0 = null; return; }
      if (hit) { const u = hit.object.userData;
        if (u.azione === 'chiavetta') chiavettaOn();
        else if (u.azione === 'aletta') cambia('aletta');
        else if (u.azione === 'su' || u.azione === 'giu') { if (!ap[u.azione]) cambia(u.azione); else dici(u.pezzo); }

        else dici(u.pezzo + (corrente || !ap.su ? '' : ' · prima la chiavetta!')); }
    }
    x0 = null; });
  box.addEventListener('wheel', (e) => { vista = null; dist = Math.max(10, Math.min(58, dist + e.deltaY * .02)); segnaZoom(); }, { passive: true });

  let aspPrima = 0;
  function ridimensiona() { const w = box.clientWidth, h = box.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    if (aspPrima && Math.abs(w / h - aspPrima) / aspPrima < .08) return; aspPrima = w / h; // piccoli cambi di misura non annullano lo zoom
    dist = distBase = Math.max(dentro ? 38 : 42, 7.2 / (Math.tan(16 * Math.PI / 180) * (w / h))); } // dentro il gioco: la macchina intera ci sta sempre, cupola compresa
  new ResizeObserver(ridimensiona).observe(box); ridimensiona();
  let vivo = true, tPrec = performance.now();
  function disegna(t) {
    if (!vivo) return; const dt = Math.min(.05, (t - tPrec) / 1000); tPrec = t;
    const k = 1 - Math.pow(.0015, dt);
    yaw += (yawT - yaw) * Math.min(1, dt * 10); pitch += (pitchT - pitch) * Math.min(1, dt * 10);
    ang.su += ((ap.su ? 1 : 0) - ang.su) * k; porta.rotation.y = ang.su * 1.75; ang.torre += ((ap.torre ? 1 : 0) - ang.torre) * k; torre.rotation.y = -ang.torre * 1.75; // sportello unico
    if (vista) { const kv = Math.min(1, dt * 5); dist += (vista.d - dist) * kv; tgtX += (vista.x - tgtX) * kv; tgtY += (vista.y - tgtY) * kv; if (Math.abs(vista.d - dist) < .05 && Math.abs(vista.y - tgtY) < .03) vista = null; segnaZoom(); }
    const tgt = new THREE.Vector3(Math.cos(yaw) * tgtX, tgtY, -Math.sin(yaw) * tgtX); // lo spostamento a due dita segue la direzione da cui guardi
    cam.position.set(tgt.x + Math.sin(yaw) * Math.cos(pitch) * dist, tgt.y + Math.sin(pitch) * dist + 1.5, tgt.z + Math.cos(yaw) * Math.cos(pitch) * dist);
    cam.lookAt(tgt); renderer.render(scena, cam); requestAnimationFrame(disegna);
  }
  requestAnimationFrame(disegna);
  function livelli(L = {}) {
    const f = (v) => Math.max(0, Math.min(1, v ?? 0)), alza = (o, v) => { o.visible = v > .01; o.scale.y = Math.max(.01, v); o.position.y = o.userData.base + o.userData.h * v / 2; };
    if ('sbordato' in L) sbordo.visible = !!L.sbordato;
    for (const [k, v] of Object.entries(L)) { const r = refs[k]; if (!r) continue;
      if (k === 'biscotti') { const n = Math.round(r.length * f(v)); r.forEach((b, i) => (b.visible = i >= r.length - n)); continue; }
      for (const o of Array.isArray(r) ? r : [r]) alza(o, f(v)); }
  }
  const _b = new THREE.Box3(), _v = new THREE.Vector3();
  function chiTocco(cx, cy) { const h = colpito({ clientX: cx, clientY: cy }); return h ? h.object.userData.pezzo : null; }
  function nomiPezzi() { return Object.keys(perNome); }
  function dove(nome) { const o = perNome[nome]; if (!o) return null; _b.setFromObject(o); _b.getCenter(_v); _v.project(cam);
    return { x: (_v.x + 1) / 2 * box.clientWidth, y: (1 - _v.y) / 2 * box.clientHeight, ok: _v.z < 1 && Math.abs(_v.x) < 1.05 && Math.abs(_v.y) < 1.05 }; }
  function distruggi() { vivo = false; renderer.dispose(); root.remove(); if (!dentro) document.body.style.overflow = ''; }
  root.querySelector('.c3-x').onclick = () => { distruggi(); onClose?.(); };
  const subito = () => { ang.su = ap.su ? 1 : 0; ang.torre = ap.torre ? 1 : 0; yaw = yawT; pitch = pitchT; };
  aggiorna(); if (iniziale) { imposta(iniziale); subito(); }
  const nascondi = (nome) => { const o = perNome[nome]; if (o) { o.visible = false; const i = pezzi.indexOf(o); if (i >= 0) pezzi.splice(i, 1); } };
  return { tipo: 'bianchi', nascondi, stato, distruggi, imposta, cambia, tappo, togliChiavetta, dici, livelli, dove, chiTocco, nomiPezzi, root,
    apri: (q = 'su') => { if (q === 'su') { if (!ap.su) cambia('su'); } else if (!ap.torre) cambia('aletta'); }, chiavetta: chiavettaOn, chiudi: () => { ap.su = false; corrente = false; aggiorna(); },
    gira: (gradi, alto) => { yawT = gradi * Math.PI / 180; if (alto != null) pitchT = alto; }, istantaneo: subito };
}

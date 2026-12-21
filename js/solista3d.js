// ☕ Colibrì Coffee Road — la macchina di livello superiore, in 3D (21 dic 2026). Kamy: «prendi le foto della Solista e costruiscila».
// Fatta sulle 10 foto di Kamy del 18 dic (descritte in idee/colibri-macchine.md). Nessun marchio. Stessi comandi di colibri3d.js, così il gioco
// la usa allo stesso modo. Differenze dalla Colibrì: è alta e sottile, nera lucida; in cima c'è la campana dei grani e il TETTO si alza tutto
// (da lì si riempiono i 4 contenitori: cioccolato · latte · polvere in più · tè); i mixer sono blu con l'anello verde; sotto c'è il sacco bianco dei fondi
// e la tanica col tappo rosso. Per il gioco: stato().cupola/grande/piccolo valgono «tetto alzato».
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

// misure (1 unità ≈ 10 cm): la Solista è alta e sottile, testa su un mobiletto
const W = 4.2, D = 5, Y0 = 0.2, H_GIU = 7.2, H_SU = 8.2, COL = 0.85; // COL = colonna a destra con monete e chiavetta
const Y_T = Y0 + H_GIU, Y_TOP = Y_T + H_SU, CY = 9;

// il frontale disegnato (niente marchi): cornice cromata a U, display blu, striscia luminosa, tasti ai lati, vano bicchiere
function frontale() {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 1254; const x = cv.getContext('2d');
  const rr = (a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
  const g0 = x.createLinearGradient(0, 0, 512, 0); g0.addColorStop(0, '#0d0e10'); g0.addColorStop(.5, '#1d1f23'); g0.addColorStop(1, '#0d0e10');
  x.fillStyle = g0; x.fillRect(0, 0, 512, 1254);
  const cr = x.createLinearGradient(90, 0, 430, 0); cr.addColorStop(0, '#8d949b'); cr.addColorStop(.3, '#f4f6f8'); cr.addColorStop(.7, '#c9cfd4'); cr.addColorStop(1, '#7d848b');
  x.fillStyle = cr; rr(92, 70, 328, 690, 46); x.fill();
  x.fillStyle = '#101114'; rr(106, 84, 300, 662, 36); x.fill();
  const dg = x.createLinearGradient(0, 110, 0, 220); dg.addColorStop(0, '#3a55ff'); dg.addColorStop(1, '#1f2fb8');
  x.fillStyle = dg; rr(176, 112, 160, 104, 8); x.fill();
  x.fillStyle = '#dfe6ff'; x.font = '700 17px system-ui,sans-serif'; x.textAlign = 'center'; x.fillText('Scegliere', 256, 148); x.fillText('la bevanda', 256, 170);
  x.font = '600 13px system-ui,sans-serif'; x.fillText('−  ● ● ● ○ ○  +', 256, 198);
  const sg = x.createLinearGradient(0, 250, 0, 720); sg.addColorStop(0, '#9fd0ff'); sg.addColorStop(.5, '#3b7bff'); sg.addColorStop(1, '#9fd0ff');
  x.fillStyle = '#c9cfd4'; rr(240, 246, 32, 478, 16); x.fill(); x.fillStyle = sg; rr(248, 254, 16, 462, 8); x.fill();
  const tasti = [['− zucchero', '+ zucchero'], ['espresso', 'cappuccino'], ['caffè lungo', 'capp. cioccolato'], ['macchiato', 'cioccolata'], ['tè al limone', 'cioccolato latte']];
  x.font = '600 13px system-ui,sans-serif';
  tasti.forEach(([a, b], i) => { const y = 262 + i * 92;
    for (const [t, px] of [[a, 122], [b, 286]]) { x.fillStyle = '#22252a'; rr(px, y, 104, 68, 12); x.fill(); x.strokeStyle = '#3c4148'; x.lineWidth = 2; x.stroke();
      x.fillStyle = '#d9dee3'; x.fillText(t, px + 52, y + 40); } });
  const vg = x.createLinearGradient(0, 800, 0, 1180); vg.addColorStop(0, '#050608'); vg.addColorStop(1, '#16191d'); // vano del bicchiere
  x.fillStyle = vg; rr(70, 800, 372, 392, 26); x.fill(); x.strokeStyle = '#34383e'; x.lineWidth = 4; x.stroke();
  x.fillStyle = 'rgba(160,200,255,.10)'; rr(92, 818, 120, 350, 18); x.fill();
  x.fillStyle = '#0a0b0d'; for (let i = 0; i < 9; i++) x.fillRect(112 + i * 34, 1140, 18, 34);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function colonna() { // a destra: monete, tasto rosso del resto, lettore della chiavetta
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 1254; const x = cv.getContext('2d');
  x.fillStyle = '#121316'; x.fillRect(0, 0, 128, 1254);
  x.fillStyle = '#f3f3f0'; x.fillRect(22, 330, 84, 60); x.fillRect(22, 404, 84, 90); x.fillStyle = '#c0392b'; x.fillRect(30, 414, 68, 14); x.fillRect(30, 440, 68, 14);
  x.fillStyle = '#2a2d31'; x.beginPath(); x.roundRect(30, 600, 68, 120, 10); x.fill(); x.fillStyle = '#050505'; x.fillRect(58, 622, 10, 76);
  x.fillStyle = '#c0392b'; x.beginPath(); x.roundRect(34, 750, 60, 36, 8); x.fill();
  x.fillStyle = '#2a2d31'; x.beginPath(); x.roundRect(30, 830, 68, 110, 10); x.fill(); x.fillStyle = '#7ad17a'; x.fillRect(52, 850, 24, 34); x.fillStyle = '#050505'; x.fillRect(46, 900, 36, 22);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export async function startSolista3D({ onClose, dentro = null, onCambia = null, comandi = true, onPezzo = null, iniziale = null, onPremi = null, onRilascia = null } = {}) {
  if (!document.getElementById('c3-css')) { const st = document.createElement('style'); st.id = 'c3-css'; st.textContent = CSS; document.head.append(st); }
  const root = document.createElement('div'); root.className = 'c3-root' + (dentro ? ' c3-dentro' : '');
  root.innerHTML = `<div class="c3-hud"><button class="c3-x" aria-label="Chiudi">✕</button><div><b>☕ La macchina grande</b><small>Trascina per girare · tocca i pezzi</small></div></div>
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
  sole.shadow.mapSize.set(1024, 1024); Object.assign(sole.shadow.camera, { left: -12, right: 12, top: 22, bottom: -4, near: 1, far: 60 }); scena.add(sole);
  const fill = new THREE.DirectionalLight(0xdfe8ff, .8); fill.position.set(-10, 8, 8); scena.add(fill);
  const pav = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), mat(0xffffff, { map: pavimento(), roughness: .9 })); pav.rotation.x = -Math.PI / 2; pav.receiveShadow = true; scena.add(pav);
  const muro = new THREE.Mesh(new THREE.PlaneGeometry(80, 50), mat(0xf1e7d6, { roughness: 1 })); muro.position.set(0, 25, -6); muro.receiveShadow = true; scena.add(muro);
  const zoccolo = new THREE.Mesh(new THREE.BoxGeometry(80, 1, .2), mat(0xcbbd9f)); zoccolo.position.set(0, .5, -5.9); scena.add(zoccolo);

  const mac = new THREE.Group(); scena.add(mac);
  const pezzi = [], perNome = {};
  const tocca = (o, nome, azione) => { o.traverse((m) => { m.userData.pezzo = nome; if (azione) m.userData.azione = azione; }); pezzi.push(o); perNome[nome] ||= o; return o; };
  const nero = mat(0x202227, { roughness: .32, metalness: .3 }), neroOp = mat(0x1d1f23, { roughness: .7 });
  const lamiera = mat(0x9aa1a7, { roughness: .45, metalness: .6, side: THREE.DoubleSide }), grigio = mat(0xa9aeb0, { roughness: .6 });
  const blu = mat(0x2140c8, { roughness: .35 }), verde = mat(0x3fbf4a, { roughness: .4 }), bianco = mat(0xf2efe6, { roughness: .6 });
  const sc = (w, h, d, m, x, y, z, ombra = true) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = ombra; return o; };
  const zonaM = () => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  const zona = (w, h, d, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), zonaM()); o.position.set(x, y, z); o.userData.tieni = true; return o; };

  // ─── mobile: pareti (dentro lamiera chiara), ripiano in mezzo ───
  const T = .16;
  mac.add(sc(W, H_GIU + H_SU, T, nero, 0, Y0 + (H_GIU + H_SU) / 2, -D / 2 + T / 2), sc(T, H_GIU + H_SU, D, nero, -W / 2 + T / 2, Y0 + (H_GIU + H_SU) / 2, 0), sc(T, H_GIU + H_SU, D, nero, W / 2 - T / 2, Y0 + (H_GIU + H_SU) / 2, 0),
    sc(W, T, D, nero, 0, Y0 + T / 2, 0), sc(W - .1, .14, D - .2, lamiera, 0, Y_T, -.05), sc(W, .3, 2.2, nero, 0, Y_TOP - .15, -D / 2 + 1.1), sc(W - .3, .22, .22, lamiera, 0, Y_TOP - .75, D / 2 - .5));
  for (const [w, h, x, y, z, ry] of [[W - 2 * T, H_GIU + H_SU - .3, 0, Y0 + (H_GIU + H_SU) / 2, -D / 2 + T + .01, 0], [D - T, H_GIU + H_SU - .3, -W / 2 + T + .01, Y0 + (H_GIU + H_SU) / 2, 0, Math.PI / 2], [D - T, H_GIU + H_SU - .3, W / 2 - T - .01, Y0 + (H_GIU + H_SU) / 2, 0, -Math.PI / 2]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat(0x8c9399, { roughness: .6, metalness: .4 })); p.position.set(x, y, z); p.rotation.y = ry; mac.add(p); }
  for (const x of [-1.6, 1.6]) for (const z of [-1.9, 1.9]) mac.add(sc(.5, .2, .5, neroOp, x, .1, z));
  // ─── in cima: la campana dei grani (dietro) e il TETTO nero che si alza tutto (davanti) ───
  let chicchiRef = null;
  const XT = -.5; // a sinistra di qui c'è il vetro dei grani, a destra il tetto che si alza (foto 10 di Kamy)
  { const g = new THREE.Group(); g.position.set(0, Y_TOP, 0); mac.add(g);
    const campana = (w, prof) => { const h = prof / 2, s = new THREE.Shape(); s.moveTo(-h, 0); s.lineTo(-h, .8); s.quadraticCurveTo(-h, 1.5, -h + .7, 1.5); s.lineTo(h - .7, 1.5); s.quadraticCurveTo(h, 1.5, h, .8); s.lineTo(h, 0); s.closePath();
      const e = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 10 }); e.rotateY(-Math.PI / 2); return e; }; // profilo a campana (lungo z), estruso in larghezza verso -x
    const x0 = -W / 2 + .12, lv = XT - x0, zv = -D / 2 + .15, pv = 3.3; // vetro: largo lv, profondo pv
    const vt = new THREE.Mesh(campana(lv, pv), new THREE.MeshPhysicalMaterial({ color: 0x3a4148, roughness: .12, transparent: true, opacity: .4, depthWrite: false })); vt.position.set(XT, 0, zv + pv / 2); vt.userData.tieni = true;
    const cop = new THREE.Mesh(campana(W / 2 - .1 - XT, 2.0), mat(0x4b5057, { roughness: .4, metalness: .3 })); cop.position.set(W / 2 - .1, 0, zv + 1.0); cop.castShadow = true;
    const ch = new THREE.InstancedMesh(new THREE.SphereGeometry(.09, 6, 5), mat(0x4a2a17, { roughness: .6 }), 240), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s3 = new THREE.Vector3(1, .65, .75), pos = [];
    while (pos.length < 240) pos.push([x0 + .15 + Math.random() * (lv - .3), .08 + Math.random() * 1.0, zv + .3 + Math.random() * (pv - .6)]);
    pos.sort((a, b) => a[1] - b[1]); pos.forEach(([x, y, z], i) => { q.setFromEuler(new THREE.Euler(Math.random() * 3, Math.random() * 3, 0)); m4.compose(new THREE.Vector3(x, y, z), q, s3); ch.setMatrixAt(i, m4); });
    chicchiRef = ch; const gv = new THREE.Group(); gv.add(ch, vt, zona(lv, 1.5, pv, x0 + lv / 2, .78, zv + pv / 2)); g.add(gv, cop);
    tocca(gv, 'Apertura per il caffè in grani'); tocca(cop, 'Campana dei grani (parte grigia)');
    mac.add(sc(lv + .2, .3, D - pv - .1, nero, x0 + lv / 2 - .05, Y_TOP - .15, D / 2 - (D - pv - .1) / 2)); } // pezzo di tetto fisso davanti al vetro
  const ZT = -D / 2 + 2.2, tetto = new THREE.Group(); tetto.position.set(0, Y_TOP, ZT); mac.add(tetto); // cardine dietro: si alza come un cofano
  { const L = D / 2 - ZT + .25, LW = W / 2 + .05 - XT, lastra = new THREE.Mesh(rbox(LW, .45, L, .12), nero); lastra.position.set(XT + LW / 2, .2, L / 2); lastra.castShadow = true;
    const falda = sc(LW, .5, .12, nero, XT + LW / 2, -.15, L - .06); tetto.add(lastra, falda); tocca(tetto, 'Tetto (si alza tutto)', 'tetto'); }

  // ─── sportelli (cardine a destra) ───
  function porta(w, h, y, xCardine, nome, azione) {
    const piv = new THREE.Group(); piv.position.set(xCardine, y, D / 2); mac.add(piv);
    const l = new THREE.Mesh(rbox(w, h, .3, .14), nero); l.position.set(-w / 2, h / 2, .1); l.castShadow = true;
    const dietro = new THREE.Mesh(new THREE.PlaneGeometry(w - .3, h - .3), mat(0x2b2e33, { roughness: .8 })); dietro.position.set(-w / 2, h / 2, -.06); dietro.rotation.y = Math.PI;
    piv.add(l, dietro); tocca(piv, nome, azione); return piv; }
  const WS = W - COL, su = porta(W, H_SU, Y_T, W / 2, 'Sportello di sopra', 'su'), giu = porta(W, H_GIU, Y0, W / 2, 'Sportello di sotto', 'giu');
  { const pelle = new THREE.Mesh(new THREE.PlaneGeometry(WS - .12, H_SU - .12), new THREE.MeshStandardMaterial({ map: frontale(), roughness: .3, metalness: .25 })); pelle.position.set(-COL - WS / 2, H_SU / 2, .27); su.add(pelle);
    const pc = new THREE.Mesh(new THREE.PlaneGeometry(COL - .1, H_SU - .12), new THREE.MeshStandardMaterial({ map: colonna(), roughness: .35, metalness: .2 })); pc.position.set(-COL / 2, H_SU / 2, .27); su.add(pc); pc.userData.pezzo = 'Sportello di sopra'; pc.userData.azione = 'su'; // a destra: monete e chiavetta
    pelle.userData.pezzo = 'Sportello di sopra'; pelle.userData.azione = 'su';
    const vano = sc(2.3, 2.3, .1, zonaM(), -COL - WS / 2, 1.75, .3, false); vano.userData.tieni = true; su.add(vano); tocca(vano, 'Vano del bicchiere');
    const bic = new THREE.Mesh(new THREE.CylinderGeometry(.2, .14, .45, 16, 1, true), mat(0xf1ece2, { side: THREE.DoubleSide })); bic.position.set(-COL - WS / 2, .8, .3); su.add(bic);
    // dietro lo sportello: la colonna dei bicchieri (carosello a tubi grigi), la scheda e l'anello del bicchiere
    const car = new THREE.Group(); car.position.set(-2.3, 4.9, -.95); su.add(car);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, t = new THREE.Mesh(new THREE.CylinderGeometry(.36, .36, 4.6, 20), mat(0xa4a9ab, { roughness: .55 })); t.position.set(Math.cos(a) * .42, 0, Math.sin(a) * .42); t.castShadow = true; car.add(t); }
    const tappoC = new THREE.Mesh(new THREE.CylinderGeometry(.82, .82, .1, 28), mat(0xb4b9bb)); tappoC.position.y = 2.35; const baseC = sc(1.7, .7, 1.6, mat(0xb9bcb5), 0, -2.6, 0); car.add(tappoC, baseC);
    tocca(car, 'Carosello dei bicchieri (attaccato allo sportello)');
    const scheda = sc(1.3, .9, .04, mat(0x1f6e46), -.9, H_SU - 1.0, -.09, false), anello = new THREE.Mesh(new THREE.TorusGeometry(.32, .05, 8, 24), neroOp); anello.rotation.x = Math.PI / 2; anello.position.set(-2.3, 1.6, -.6); su.add(scheda, anello); }
  { const f = sc(.16, 3.2, .04, mat(0x050506), -W / 2, 2.9, .27, false); giu.add(f); f.userData.pezzo = 'Sportello di sotto'; f.userData.azione = 'giu'; }

  // ─── dentro la testa ───
  // a destra i 3 contenitori delle polveri (tè · cioccolato · latte), che si riempiono DA SOPRA col tetto alzato
  const contenitori = {};
  // il QUARTO è la polvere in più (ginseng, orzo o decaffeinato: la sceglie il giocatore)
  [['cioc', 'Bussolotto cioccolato', 0x5b3a27, -.1], ['latte', 'Bussolotto latte', 0xf4ecd8, .47], ['extra', 'Quarto bussolotto (polvere in più)', 0xc9a66b, 1.04], ['te', 'Bussolotto tè limone', 0xd9a441, 1.61]] /* ordine della foto di Kamy del 21 dic: cioccolato · latte · orzo · tè */.forEach(([id, nome, col, x]) => {
    const g = new THREE.Group(), h = 3.4; g.position.set(x, Y_TOP - .35 - h / 2, -.55); mac.add(g);
    const v = new THREE.Mesh(new THREE.BoxGeometry(.5, h, 2.1), vetro(0xf1ece0, .32)); v.userData.tieni = true;
    const pol = new THREE.Mesh(new THREE.BoxGeometry(.42, h - .12, 2.0), mat(col, { roughness: .95 })); pol.userData.base = -h / 2 + .06; pol.userData.h = h - .12;
    const becco = sc(.22, .22, .55, bianco, 0, -h / 2 - .05, 1.2); becco.rotation.x = .5;
    const et = new THREE.Mesh(new THREE.PlaneGeometry(.38, .6), new THREE.MeshBasicMaterial({ map: etichetta(id === 'te' ? 'TÈ' : id === 'cioc' ? 'CIOC' : id === 'latte' ? 'LATTE' : '+', 128, 200) })); et.position.set(0, -.6, 1.06);
    g.add(pol, v, becco, et); contenitori[id] = pol; if (id === 'extra') pol.visible = false; tocca(g, nome); });
  mac.add(sc(2.4, .08, 2.4, lamiera, .76, Y_TOP - 3.85, -.4)); // mensola che li regge
  // sotto: i due mixer BLU con l'anello VERDE, la vaschetta blu e i tubi fino all'ugello
  function mixer(x, nome) { const g = new THREE.Group(); g.position.set(x, Y_T + 3.1, .5); mac.add(g);
    const imb = new THREE.Mesh(new THREE.CylinderGeometry(.5, .2, .75, 20), blu); imb.position.y = .45; imb.castShadow = true;
    const corpo = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, .5, 20), blu); corpo.rotation.x = Math.PI / 2; corpo.position.set(0, -.1, .1);
    const an = new THREE.Mesh(new THREE.TorusGeometry(.36, .08, 8, 24), verde); an.position.set(0, -.1, .3);
    const basetta = sc(.9, 1.1, .1, neroOp, 0, 0, -.25); g.add(basetta, imb, corpo, an, zona(1, 1.5, 1.1, 0, .15, .1)); tocca(g, nome); }
  mixer(.45, 'Mixer del tè (si incrosta)'); mixer(1.5, 'Mixer latte e cioccolato (col cappuccio)');
  { const v = new THREE.Group(); v.position.set(.98, Y_T + 2.05, .55); const fondo = sc(2.2, .08, 1.5, blu, 0, 0, 0); v.add(fondo, sc(2.2, .3, .08, blu, 0, .15, .75), sc(2.2, .3, .08, blu, 0, .15, -.75), sc(.08, .3, 1.5, blu, -1.1, .15, 0), sc(.08, .3, 1.5, blu, 1.1, .15, 0)); mac.add(v); tocca(v, 'Vaschetta blu sotto i mixer');
    const tubo = (da, a) => { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(...da), new THREE.Vector3(da[0] - .3, da[1] - .5, da[2] + .3), new THREE.Vector3(a[0] + .5, a[1] + .3, a[2]), new THREE.Vector3(...a)]);
      const t = new THREE.Mesh(new THREE.TubeGeometry(c, 20, .07, 8), blu); mac.add(t); tocca(t, 'Tubi blu fino all\'ugello'); };
    tubo([.45, Y_T + 2.9, .85], [-.35, Y_T + 2.3, 1.3]); tubo([1.5, Y_T + 2.9, .85], [-.25, Y_T + 2.3, 1.35]);
    const ug = new THREE.Mesh(new THREE.CylinderGeometry(.16, .1, .4, 14), neroOp); ug.position.set(-.3, Y_T + 2.1, 1.35); mac.add(ug); tocca(ug, 'Ugello'); }
  // a sinistra: macinino sotto la campana, gruppo caffè, e il grosso serbatoio blu (caldaia)
  { const mc = sc(1.3, 1.3, 1.5, mat(0x3a3d42, { metalness: .4 }), -1.1, Y_TOP - 1.2, -1.3); mac.add(mc); tocca(mc, 'Macinino (sotto la campana dei grani)');
    const gr = sc(1.2, 1.7, 1.3, mat(0xc9b58a, { roughness: .5 }), -1.05, Y_TOP - 3.0, -.9); mac.add(gr); tocca(gr, 'Gruppo caffè');
    const cal = new THREE.Mesh(rbox(1.7, 3.0, 1.9, .3), blu); cal.position.set(-1.0, Y_T + 1.75, -1.2); cal.castShadow = true; mac.add(cal); tocca(cal, 'Caldaia (serbatoio blu)');
    const str = new THREE.Mesh(new THREE.TorusKnotGeometry(.22, .09, 40, 6), mat(0xe9e4d6, { roughness: 1 })); str.position.set(.2, Y_T + 2.35, 1.0); mac.add(str); } // lo straccio sulla vaschetta :)
  // presa della chiavetta (in alto al centro) + chiavetta gialla col cordino rosso
  const presa = new THREE.Group(); presa.position.set(-.2, Y_TOP - 1.3, D / 2 - .75); mac.add(presa);
  const led = new THREE.Mesh(new THREE.SphereGeometry(.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0xc0392b })); led.position.set(.25, .2, .2);
  const chiave = new THREE.Group();
  { presa.add(sc(.5, .8, .4, mat(0x767c82, { metalness: .5 }), 0, 0, 0), sc(.14, .3, .05, mat(0x111214), 0, -.1, .21), led, zona(1.1, 1.3, .9, 0, 0, .3));
    const c1 = sc(.3, .75, .12, mat(0xf2c81d, { roughness: .4 }), 0, -.55, .28); c1.rotation.x = -.35; const cordino = new THREE.Mesh(new THREE.TorusGeometry(.22, .03, 6, 20), mat(0xd33a2c)); cordino.position.set(0, -1.1, .5);
    chiave.add(c1, cordino); presa.add(chiave); tocca(presa, 'Presa della chiavetta', 'chiavetta'); }
  const luceInt = new THREE.PointLight(0xfff2d8, 0, 14); luceInt.position.set(0, Y_T + 5, 1.5); mac.add(luceInt);
  const luceFissa = new THREE.PointLight(0xffffff, 6, 9); luceFissa.position.set(-.2, Y_T + 4.5, 1.6); mac.add(luceFissa); // per vedere dentro anche senza corrente
  // cassetta delle monete (dietro la colonna di destra)
  { const g = new THREE.Group(); g.position.set(1.5, Y_T + .75, 1.5); const man = new THREE.Mesh(new THREE.TorusGeometry(.18, .035, 6, 16, Math.PI), mat(0x3f454a)); man.position.set(0, .1, .58); man.rotation.z = Math.PI;
    g.add(sc(.8, .9, 1.1, lamiera, 0, 0, 0), man, zona(1.2, 1.3, 1.4)); mac.add(g); tocca(g, 'Cassetta delle monete'); }
  // l'ALETTA grigia a sinistra: davanti il portapalette trasparente, dietro lo zucchero. Si apre verso sinistra.
  let zuccheroRef = null, paletteRef = null;
  const aletta = new THREE.Group(); aletta.position.set(-W / 2 + .2, Y_T + 2.2, D / 2 - .35); mac.add(aletta);
  { const AW = 1.15, AH = 5.2; const p = sc(AW, AH, .1, grigio, AW / 2, AH / 2, 0);
    const pg = new THREE.Group(); const pb = new THREE.Mesh(new THREE.BoxGeometry(.95, 1.5, .5), vetro(0xf4f4f0, .45)); pb.position.set(AW / 2, .95, .32); pb.userData.tieni = true;
    const pal = new THREE.InstancedMesh(new THREE.BoxGeometry(.8, .035, .12), mat(0xe6d2a4), 26), m4 = new THREE.Matrix4(); for (let i = 0; i < 26; i++) { m4.makeTranslation(AW / 2, .3 + i * .048, .32); pal.setMatrixAt(i, m4); }
    pg.add(pb, pal); paletteRef = pal;
    const zg = new THREE.Group(); zg.position.set(AW / 2, 3.1, -.75); const zv = new THREE.Mesh(rbox(1.0, 2.4, 1.3, .1), vetro(0xf6f1e4, .4)); zv.userData.tieni = true;
    const zz = new THREE.Mesh(new THREE.BoxGeometry(.88, 2.2, 1.18), mat(0xfbfaf6, { roughness: .95 })); zuccheroRef = zz; const zb = sc(1.0, 1.0, 1.3, grigio, 0, -1.75, 0); zg.add(zz, zv, zb);
    aletta.add(p, pg, zg); tocca(aletta, 'Aletta con le palette', 'aletta');
    tocca(zg, "Zucchero (attaccato dietro l'aletta)"); zg.traverse((m) => { delete m.userData.azione; }); tocca(pg, "Palette (portapalette sull'aletta)"); pg.traverse((m) => { delete m.userData.azione; }); }

  // ─── dentro il mobiletto: cassetto nero con la griglia, sacco bianco dei fondi, tanica col tappo rosso, scorte di bicchieri ───
  let secchioRef = null, fondiRef = null;
  { const cs = new THREE.Group(); cs.position.set(0, Y_T - .45, .6); cs.add(sc(3.2, .5, 2.6, neroOp, 0, 0, 0)); for (let i = 0; i < 9; i++) cs.add(sc(.12, .06, 2.3, mat(0x08090a), -1.3 + i * .325, .27, 0, false));
    mac.add(cs); tocca(cs, "Cassetto (cesto dell'acqua, griglia nera)");
    mac.add(sc(W - .5, .1, D - .6, lamiera, 0, Y0 + 3.9, -.1));
    const sg = new THREE.Group(); sg.position.set(-.1, Y0 + 3.95, .2); const sm = mat(0xf0f0ec, { roughness: .5 });
    const pancia = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 12), sm); pancia.scale.set(1.55, .8, 1.5); pancia.position.y = .8; pancia.castShadow = true;
    const nodo = new THREE.Mesh(new THREE.ConeGeometry(.35, .6, 10), sm); nodo.position.set(.9, 1.5, .5); nodo.rotation.z = -.5;
    sg.add(pancia, nodo); fondiRef = pancia; mac.add(sg); tocca(sg, 'Cestino dei fondi (sacco)');
    const tg = new THREE.Group(); tg.position.set(.75, Y0 + 1.75, .6); const tan = new THREE.Mesh(rbox(1.7, 3.0, 2.2, .25), new THREE.MeshPhysicalMaterial({ color: 0xf3f3ee, roughness: .4, transparent: true, opacity: .62, depthWrite: false })); tan.userData.tieni = true;
    const liq = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.7, 2.0), mat(0x6b4a2e, { roughness: .3 })); secchioRef = liq;
    const tappoR = new THREE.Mesh(new THREE.CylinderGeometry(.34, .34, .3, 18), mat(0xd33a2c)); tappoR.position.set(.2, 1.65, .5);
    tg.add(liq, tan, tappoR); mac.add(tg); tocca(tg, 'Secchio (tanica di scarico col tappo rosso)');
    const bs = new THREE.Group(); bs.position.set(-1.15, Y0 + 1.7, 0); for (const z of [-.6, .5]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(.33, .28, 3.0, 16), mat(0xe9eef0, { roughness: .4 })); t.position.z = z; bs.add(t); } mac.add(bs); tocca(bs, 'Scorta di bicchieri'); }

  // ─── comandi ───
  const ap = { su: false, giu: false, aletta: false, tetto: false }, ang = { su: 0, giu: 0, aletta: 0, tetto: 0 }; let corrente = false, tFum = 0;
  let yaw = dentro ? .04 : .35, pitch = .1, yawT = yaw, pitchT = pitch, dist = 38;
  const vibra = (ms) => { try { navigator.vibrate?.(ms); } catch {} };
  function dici(t) { fum.textContent = t; fum.style.opacity = 1; clearTimeout(tFum); tFum = setTimeout(() => (fum.style.opacity = 0), 2200); }
  function bottone(testo, on, fn, ok = true) { const b = document.createElement('button'); b.className = 'c3-b' + (on ? ' c3-on' : ''); b.textContent = testo; b.disabled = !ok; b.onclick = fn; return b; }
  const norm = (q) => (['cupola', 'grande', 'piccolo'].includes(q) ? 'tetto' : q);
  const stato = () => ({ su: ap.su, giu: ap.giu, aletta: ap.aletta, corrente, tetto: ap.tetto, cupola: ap.tetto, grande: ap.tetto, piccolo: ap.tetto }); // per il gioco: tetto alzato = tutto aperto sopra
  function aggiorna() {
    bar.replaceChildren(bottone(ap.giu ? '⬇️ Chiudi sotto' : '⬇️ Apri sotto', ap.giu, () => cambia('giu')), bottone(ap.su ? '⬆️ Chiudi sopra' : '⬆️ Apri sopra', ap.su, () => cambia('su')),
      bottone(corrente ? '🔌 Togli chiavetta' : '🔌 Chiavetta', corrente, () => (corrente ? togliChiavetta() : chiavettaOn()), ap.su),
      bottone(ap.aletta ? '🍬 Chiudi zucchero' : '🍬 Apri zucchero', ap.aletta, () => cambia('aletta'), ap.su), bottone(ap.tetto ? '🔽 Abbassa il tetto' : '🔼 Alza il tetto', ap.tetto, () => cambia('tetto'), ap.su));
    chiave.visible = corrente; led.material.color.set(corrente ? 0x2ecc71 : 0xc0392b); luceInt.intensity = corrente ? 22 : 0; onCambia?.(stato());
  }
  function cambia(q) { q = norm(q); if ((q === 'aletta' || q === 'tetto') && !ap.su) return dici('Prima apri lo sportello di sopra'); ap[q] = !ap[q];
    if (q === 'su' && !ap.su) { ap.aletta = ap.tetto = false; corrente = false; } vibra(20); aggiorna(); }
  const tappo = () => cambia('tetto');
  function togliChiavetta() { if (!corrente) return; corrente = false; vibra(15); aggiorna(); }
  function chiavettaOn() { if (!ap.su || corrente) return; corrente = true; vibra([15, 40, 15]); aggiorna(); dici('🔌 Chiavetta inserita: corrente accesa'); }
  function imposta(st) { if (!st) return; ap.su = !!st.su; ap.giu = !!st.giu; ap.aletta = !!st.aletta && ap.su; ap.tetto = !!(st.tetto || st.cupola) && ap.su; corrente = !!st.corrente && ap.su; aggiorna(); }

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
  const dita = new Map(); let pizzico = null, tgtX = 0, tgtY = CY, distBase = 38;
  const rz = document.createElement('button'); rz.className = 'c3-rz'; rz.textContent = '⤢'; rz.setAttribute('aria-label', 'Torna a vedere tutta la macchina'); box.append(rz);
  rz.addEventListener('pointerdown', (e) => e.stopPropagation());
  rz.onclick = (e) => { e.stopPropagation(); dist = distBase; tgtX = 0; tgtY = CY; rz.style.display = 'none'; };
  const segnaZoom = () => { rz.style.display = Math.abs(dist - distBase) > 1.5 || Math.abs(tgtY - CY) > .5 || Math.abs(tgtX) > .5 ? 'block' : 'none'; };
  const misura = () => { const [a, b] = [...dita.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  box.addEventListener('pointerdown', (e) => { dita.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (dita.size === 2) { if (tenuto) { tenuto = false; onRilascia?.({ annulla: true }); } x0 = null; const m = misura(); pizzico = { ...m, dist, tx: tgtX, ty: tgtY }; return; }
    if (dita.size > 2 || pizzico) return;
    x0 = e.clientX; y0 = e.clientY; trasc = false; box.setPointerCapture(e.pointerId);
    tenuto = false; if (onPremi) { const h = colpito(e); if (h && onPremi({ pezzo: h.object.userData.pezzo })) { tenuto = true; x0 = null; } } });
  const lascia = () => { if (tenuto) { tenuto = false; onRilascia?.(); } };
  const via = (e) => { dita.delete(e.pointerId); if (pizzico && dita.size === 0) pizzico = null; };
  box.addEventListener('pointercancel', (e) => { via(e); lascia(); x0 = null; });
  box.addEventListener('pointermove', (e) => { if (dita.has(e.pointerId)) dita.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pizzico && dita.size === 2) { const m = misura(), h = box.clientHeight || 1;
      dist = Math.max(12, Math.min(54, pizzico.dist * pizzico.d / m.d));
      const scala = dist * .0011 * (600 / h);
      tgtY = Math.max(1.5, Math.min(17, pizzico.ty + (m.y - pizzico.y) * scala * 1.4));
      tgtX = Math.max(-3.5, Math.min(3.5, pizzico.tx - (m.x - pizzico.x) * scala * 1.4)); segnaZoom(); return; }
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
        else if (u.azione === 'su' || u.azione === 'giu') { if (!ap[u.azione]) cambia(u.azione); else dici(u.pezzo); }
        else if (u.azione === 'aletta') cambia('aletta');
        else if (u.azione === 'tetto') cambia('tetto');
        else dici(u.pezzo + (corrente || !ap.su ? '' : ' · prima la chiavetta!')); }
    }
    x0 = null; });
  box.addEventListener('wheel', (e) => { dist = Math.max(12, Math.min(54, dist + e.deltaY * .02)); segnaZoom(); }, { passive: true });

  let aspPrima = 0;
  function ridimensiona() { const w = box.clientWidth, h = box.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    if (aspPrima && Math.abs(w / h - aspPrima) / aspPrima < .08) return; aspPrima = w / h; // piccoli cambi di misura non annullano lo zoom
    dist = distBase = Math.max(dentro ? 37 : 40, 5.2 / (Math.tan(16 * Math.PI / 180) * (w / h))); } // dentro il gioco: la macchina intera ci sta sempre, cupola compresa
  new ResizeObserver(ridimensiona).observe(box); ridimensiona();
  let vivo = true, tPrec = performance.now();
  function disegna(t) {
    if (!vivo) return; const dt = Math.min(.05, (t - tPrec) / 1000); tPrec = t;
    const k = 1 - Math.pow(.0015, dt);
    yaw += (yawT - yaw) * Math.min(1, dt * 10); pitch += (pitchT - pitch) * Math.min(1, dt * 10);
    for (const q of ['su', 'giu', 'aletta', 'tetto']) ang[q] += ((ap[q] ? 1 : 0) - ang[q]) * k;
    su.rotation.y = ang.su * 2.55; giu.rotation.y = ang.giu * 2.2; aletta.rotation.y = -ang.aletta * 1.9; tetto.rotation.x = -ang.tetto * 1.25; // il tetto si alza come un cofano
    const tgt = new THREE.Vector3(Math.cos(yaw) * tgtX, tgtY, -Math.sin(yaw) * tgtX); // lo spostamento a due dita segue la direzione da cui guardi
    cam.position.set(tgt.x + Math.sin(yaw) * Math.cos(pitch) * dist, tgt.y + Math.sin(pitch) * dist + 1.5, tgt.z + Math.cos(yaw) * Math.cos(pitch) * dist);
    cam.lookAt(tgt); renderer.render(scena, cam); requestAnimationFrame(disegna);
  }
  requestAnimationFrame(disegna);
  function livelli(L = {}) {
    const f = (v) => Math.max(0, Math.min(1, v ?? 0));
    if (L.extraColore != null) contenitori.extra.material.color.set(L.extraColore);
    for (const id of ['te', 'latte', 'cioc', 'extra']) if (id in L) { const pol = contenitori[id], v = f(L[id]); pol.visible = v > .01; pol.scale.y = Math.max(.01, v); pol.position.y = pol.userData.base + pol.userData.h * v / 2; }
    if ('grani' in L) chicchiRef.count = Math.round(240 * f(L.grani));
    if ('zucchero' in L) { const v = f(L.zucchero); zuccheroRef.visible = v > .01; zuccheroRef.scale.y = Math.max(.01, v); zuccheroRef.position.y = -1.1 + 1.1 * v; }
    if ('palette' in L) paletteRef.count = Math.round(26 * f(L.palette));
    if ('secchio' in L) { const v = f(L.secchio); secchioRef.visible = v > .02; secchioRef.scale.y = Math.max(.01, v); secchioRef.position.y = -1.35 + 1.35 * v; }
    if ('fondi' in L) { const v = f(L.fondi); fondiRef.scale.set(1.55, .45 + .55 * v, 1.5); fondiRef.position.y = .45 + .5 * v; } // il sacco si gonfia
  }
  const _b = new THREE.Box3(), _v = new THREE.Vector3();
  function chiTocco(cx, cy) { const h = colpito({ clientX: cx, clientY: cy }); return h ? h.object.userData.pezzo : null; }
  function nomiPezzi() { return Object.keys(perNome); }
  function dove(nome) { const o = perNome[nome]; if (!o) return null; _b.setFromObject(o); _b.getCenter(_v); _v.project(cam);
    return { x: (_v.x + 1) / 2 * box.clientWidth, y: (1 - _v.y) / 2 * box.clientHeight, ok: _v.z < 1 && Math.abs(_v.x) < 1.05 && Math.abs(_v.y) < 1.05 }; }
  function distruggi() { vivo = false; renderer.dispose(); root.remove(); if (!dentro) document.body.style.overflow = ''; }
  root.querySelector('.c3-x').onclick = () => { distruggi(); onClose?.(); };
  const subito = () => { for (const q of ['su', 'giu', 'aletta', 'tetto']) ang[q] = ap[q] ? 1 : 0; yaw = yawT; pitch = pitchT; };
  aggiorna(); if (iniziale) { imposta(iniziale); subito(); }
  return { tipo: 'solista', stato, distruggi, imposta, cambia, tappo, togliChiavetta, dici, livelli, dove, chiTocco, nomiPezzi, root,
    apri: (q = 'su') => { q = norm(q.replace('tappo:', '')); if (!ap[q]) cambia(q); }, chiavetta: chiavettaOn, chiudi: () => { ap.su = ap.giu = ap.aletta = ap.tetto = false; corrente = false; aggiorna(); },
    gira: (gradi, alto) => { yawT = gradi * Math.PI / 180; if (alto != null) pitchT = alto; }, istantaneo: subito };
}

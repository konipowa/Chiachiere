// ☕ Colibrì Coffee Road — la Colibrì in 3D vero (three.js). Kamy, 19 dic 2026: "meglio vero 3D, il finto 3D è brutto".
// Fatta sulle foto vere di Kamy (vedi idee/colibri.md). Stessi comandi della versione 2D (js/colibri.js):
// startColibri3D({ onClose }) → { apri('su'|'giu'|'aletta'), chiavetta(), chiudi(), gira(gradi) }.
//
// Pezzi 3D:
// - corpo grigio con lo sportello di sopra (cardine a DESTRA, sul retro il carosello di 4 tubi dei bicchieri)
//   e lo sportello di sotto; frontale disegnato (lo stesso SVG del 2D) come "pelle" dello sportello;
// - cupola dei grani in cima (mezza trasparente coi chicchi, mezza grigia);
// - dentro sopra: macinino, gruppo caffè, 3 contenitori (latte, cioccolato, tè), mixer nero col cappuccio,
//   mixer del tè, tubi fino all'ugello, vano bicchiere, chiavetta gialla;
// - l'ALETTA a sinistra con il pacco delle palette davanti e lo ZUCCHERO attaccato dietro, si apre verso sinistra;
// - dentro sotto: cassetto con la griglia a cerchi, secchio, cestino dei fondi col sacco.
// - Kamy (19 dic): nella Colibrì il tetto NON si alza (quello è della Solista). A portellone aperto si sposta solo la metà
//   NON trasparente della cupola (gira in orizzontale e va dietro), e lì sotto c'è il POZZETTO per le 3 polveri (latte, cioccolato, tè).
// DA FARE: gesti veri (caricare, mixer, pennellino).

import * as THREE from '../lib/three.module.min.js';
import { frontaleSVG } from './colibri.js?v=240';

// misure (1 unità ≈ 10 cm). Foto di Kamy (19 dic): la Colibrì vera è una macchina bassa e tozza (alta ~1,3 volte la larghezza)
// appoggiata su un mobiletto più alto, con una cupola grande quasi quanto la larghezza.
const W = 4.1, D = 5, Y0 = 0.25, H_GIU = 6.4, H_SU = 5.4;
const Y_TAGLIO = Y0 + H_GIU, Y_TOP = Y_TAGLIO + H_SU;
const SP = 0.22; // spessore delle pareti e degli sportelli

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

// dentro = elemento in cui incassare la macchina (es. la visita del giro); onCambia(stato) = chiamata a ogni apertura/chiusura
// comandi = false nasconde i bottoni (li fa il gioco con gli attrezzi) · onPezzo(info) = tocco su un pezzo: se torna true, il 3D non fa altro
// iniziale = { su, giu, aletta, cupola, corrente, piccolo, grande }: come ritrovi la macchina (es. lasciata aperta)
export async function startColibri3D({ onClose, dentro = null, onCambia = null, comandi = true, onPezzo = null, iniziale = null, onPremi = null, onRilascia = null } = {}) {
  if (!document.getElementById('c3-css')) { const st = document.createElement('style'); st.id = 'c3-css'; st.textContent = CSS; document.head.append(st); }
  const root = document.createElement('div'); root.className = 'c3-root' + (dentro ? ' c3-dentro' : '');
  root.innerHTML = `<div class="c3-hud"><button class="c3-x" aria-label="Chiudi">✕</button><div><b>☕ Colibrì Coffee Road</b><small>Trascina per girare · tocca i pezzi</small></div></div>
    <div class="c3-scena"><div class="c3-fum" style="opacity:0"></div></div><div class="c3-bar"></div>`;
  (dentro || document.body).append(root); if (!dentro) document.body.style.overflow = 'hidden';
  const box = root.querySelector('.c3-scena'), fum = root.querySelector('.c3-fum'), bar = root.querySelector('.c3-bar'), sub = root.querySelector('.c3-hud small');
  if (!comandi) bar.style.display = 'none';

  // ─── scena ───
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, stencil: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; renderer.outputColorSpace = THREE.SRGBColorSpace;
  box.prepend(renderer.domElement);
  const scena = new THREE.Scene(); scena.background = new THREE.Color(0xe9dfcf); scena.fog = new THREE.Fog(0xe9dfcf, 45, 90);
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
  scena.add(new THREE.HemisphereLight(0xfff6e8, 0x9a8a70, 1.1));
  const sole = new THREE.DirectionalLight(0xffffff, 2.2); sole.position.set(8, 20, 14); sole.castShadow = true;
  sole.shadow.mapSize.set(1024, 1024); Object.assign(sole.shadow.camera, { left: -12, right: 12, top: 18, bottom: -4, near: 1, far: 50 }); scena.add(sole);
  const fill = new THREE.DirectionalLight(0xdfe8ff, .6); fill.position.set(-10, 8, 6); scena.add(fill);
  const pav = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), mat(0xffffff, { map: pavimento(), roughness: .9 })); pav.rotation.x = -Math.PI / 2; pav.receiveShadow = true; scena.add(pav);
  const muro = new THREE.Mesh(new THREE.PlaneGeometry(80, 40), mat(0xf1e7d6, { roughness: 1 })); muro.position.set(0, 20, -6); muro.receiveShadow = true; scena.add(muro);
  const zoccolo = new THREE.Mesh(new THREE.BoxGeometry(80, 1, .2), mat(0xcbbd9f)); zoccolo.position.set(0, .5, -5.9); scena.add(zoccolo);

  const mac = new THREE.Group(); scena.add(mac);
  const pezzi = []; // oggetti toccabili
  const perNome = {}; // nome del pezzo → oggetto (per i segnaposti del gioco)
  const tocca = (o, nome, azione) => { o.traverse((m) => { m.userData.pezzo = nome; if (azione) m.userData.azione = azione; }); pezzi.push(o); perNome[nome] ||= o; return o; };
  const grigio = mat(0x5a5f64, { roughness: .45, metalness: .25 }), grigioCh = mat(0xb9bec2, { roughness: .35, metalness: .4 });
  const interno = mat(0x2e3236, { roughness: .8 }), lamiera = mat(0x8f969c, { roughness: .4, metalness: .6 });

  // ─── corpo: DUE PEZZI con le linee morbide (foto di Kamy, 19 dic) ───
  // sopra la "testa" col frontale bombato e gli spigoli arrotondati; sotto il mobiletto, un po' più stretto e più indietro.
  const P = (x, z) => [x, -z]; // coordinate della forma (x, -z) → dopo l'estrusione tornano (x, z)
  // foto ufficiale Colibrì C5: frontale bombato a sinistra, pannello piatto chiaro a destra (xs = dove inizia)
  function formaPorta(w, F, r, b, zc, xs) { const f = new THREE.Shape(), r2 = .22, c = (-w / 2 + r + xs) / 2;
    f.moveTo(...P(-w / 2, zc)); f.lineTo(...P(-w / 2, F - r)); f.quadraticCurveTo(...P(-w / 2, F), ...P(-w / 2 + r, F));
    f.quadraticCurveTo(...P(c, F + 2 * b), ...P(xs, F)); f.lineTo(...P(w / 2 - r2, F)); f.quadraticCurveTo(...P(w / 2, F), ...P(w / 2, F - r2));
    f.lineTo(...P(w / 2, zc)); f.closePath(); return f; }
  function formaU(w, B, zc, t, rb = .3) { const f = new THREE.Shape();
    f.moveTo(...P(-w / 2, zc)); f.lineTo(...P(-w / 2, B + rb)); f.quadraticCurveTo(...P(-w / 2, B), ...P(-w / 2 + rb, B)); f.lineTo(...P(w / 2 - rb, B));
    f.quadraticCurveTo(...P(w / 2, B), ...P(w / 2, B + rb)); f.lineTo(...P(w / 2, zc)); f.lineTo(...P(w / 2 - t, zc)); f.lineTo(...P(w / 2 - t, B + t));
    f.lineTo(...P(-w / 2 + t, B + t)); f.lineTo(...P(-w / 2 + t, zc)); f.closePath(); return f; }
  function formaPiena(w, B, zc, rb = .3) { const f = new THREE.Shape();
    f.moveTo(...P(-w / 2, zc)); f.lineTo(...P(-w / 2, B + rb)); f.quadraticCurveTo(...P(-w / 2, B), ...P(-w / 2 + rb, B)); f.lineTo(...P(w / 2 - rb, B));
    f.quadraticCurveTo(...P(w / 2, B), ...P(w / 2, B + rb)); f.lineTo(...P(w / 2, zc)); f.closePath(); return f; }
  function estrudi(f, h, bev = .08) { const g = new THREE.ExtrudeGeometry(f, { depth: Math.max(.01, h - 2 * bev), bevelEnabled: true, bevelThickness: bev, bevelSize: bev * .7, bevelSegments: 4, curveSegments: 14 });
    g.rotateX(-Math.PI / 2); g.translate(0, bev, 0); return g; }
  // profili: testa (sopra) e mobiletto (sotto)
  const TESTA = { w: W, B: -D / 2, F: D / 2, r: .6, b: .32, xs: 1.12 }; TESTA.zc = TESTA.F - TESTA.r;
  const MOB = { w: W - .06, B: -D / 2 + .1, F: D / 2 - .12, r: .5, b: .12, xs: 1.1 }; MOB.zc = MOB.F - MOB.r;
  const zFronte = (pr, x) => { const sx = -pr.w / 2 + pr.r, c = (sx + pr.xs) / 2, hw = (pr.xs - sx) / 2, r2 = .22;
    if (x < sx) return pr.F - pr.r + Math.sqrt(Math.max(0, pr.r * pr.r - (sx - x) ** 2));
    if (x <= pr.xs) return pr.F + pr.b * (1 - ((x - c) / hw) ** 2);
    if (x <= pr.w / 2 - r2) return pr.F;
    return pr.F - r2 + Math.sqrt(Math.max(0, r2 * r2 - (x - (pr.w / 2 - r2)) ** 2)); };
  const corpoT = new THREE.Mesh(estrudi(formaU(TESTA.w, TESTA.B, TESTA.zc, SP), H_SU, .06), grigio); corpoT.position.y = Y_TAGLIO; corpoT.castShadow = corpoT.receiveShadow = true; mac.add(corpoT);
  const corpoM = new THREE.Mesh(estrudi(formaU(MOB.w, MOB.B, MOB.zc, SP), H_GIU, .06), grigio); corpoM.position.y = Y0; corpoM.castShadow = corpoM.receiveShadow = true; mac.add(corpoM);
  const fondoT = new THREE.Mesh(estrudi(formaPiena(TESTA.w - .1, TESTA.B + .05, TESTA.zc), .2, .04), interno); fondoT.position.y = Y_TAGLIO; mac.add(fondoT);
  const base = new THREE.Mesh(estrudi(formaPiena(MOB.w - .1, MOB.B + .05, MOB.zc), .2, .04), interno); base.position.y = Y0; mac.add(base);
  // il tetto della testa (fermo: si alza solo nella Solista), bordi arrotondati
  const coperchio = new THREE.Group(); coperchio.position.set(0, Y_TOP, -D / 2); mac.add(coperchio);
  const tetto = new THREE.Mesh(estrudi(formaPiena(TESTA.w, TESTA.B, TESTA.zc), .4, .16), grigio); tetto.position.set(0, -.4, D / 2); tetto.castShadow = true; coperchio.add(tetto);
  const ripiano = new THREE.Mesh(new THREE.BoxGeometry(MOB.w - 2 * SP, SP * .6, D - 1.2), lamiera); ripiano.position.set(0, Y_TAGLIO - .9, -.3); mac.add(ripiano);
  for (const x of [-1.5, 1.5]) for (const z of [-1.9, 1.5]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.22, .26, Y0, 12), mat(0x222222)); p.position.set(x, Y0 / 2, z); mac.add(p); }
  // giunta scura tra la testa e il mobiletto (sono due pezzi)
  { const gj = new THREE.Mesh(estrudi(formaPiena(MOB.w + .04, MOB.B, MOB.F - .1), .1, .03), mat(0x1c1e20)); gj.position.y = Y_TAGLIO - .1; mac.add(gj); }
  // pareti interne più chiare (lamiera zincata come nelle foto)
  const pareteInt = new THREE.Mesh(new THREE.PlaneGeometry(W - 2 * SP, H_SU), mat(0x9ea5ab, { roughness: .6, metalness: .45 })); pareteInt.position.set(0, Y_TAGLIO + H_SU / 2, -D / 2 + SP + .01); mac.add(pareteInt);

  // ─── cupola dei grani in cima ───
  // Kamy (19 dic): non è tonda, è un ARCO piatto: davanti si vede un mezzo cerchio, ma ha poca profondità (mezzo cilindro).
  // Metà sinistra trasparente coi grani (ferma); metà destra grigia che scivola sopra il vetro: sotto la bocca del caffè + aletta laterale.
  // Le POLVERI: si alza tutta la piastra di sopra e scorre a sinistra; sotto le vaschette (tè, latte, cioccolato) col tappo in due pezzi.
  let cupolaMeta = null, boccaRef = null, chicchiRef = null, grBocca = null;
  {
    const R = 1.6, L = 1.9, g = new THREE.Group(); g.position.set(-.45, 0, -.55);
    const quarto = (t0, m) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(R, R, L, 28, 1, false, t0, Math.PI / 2), m); q.rotation.x = Math.PI / 2; return q; };
    const trasp = quarto(Math.PI, vetro(0x2b3238, .42)); // sinistra: vetro fumé scuro, così si vede bene fin dove arriva il caffè (Kamy)
    const pavC = new THREE.Mesh(new THREE.BoxGeometry(R - .06, .05, L - .06), mat(0x15181b)); pavC.position.set(-R / 2, .05, 0); // fondo sotto i chicchi
    const metM = mat(0xb9bec2, { roughness: .35, metalness: .4, side: THREE.DoubleSide });
    const met = quarto(Math.PI / 2, metM); met.scale.set(1.02, 1.02, 1.02); met.castShadow = true; // destra
    const taglio = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.02, R * 1.02), mat(0x9aa0a5, { side: THREE.DoubleSide })); taglio.rotation.y = Math.PI / 2; taglio.position.set(0, R * .51, 0);
    // chicchi dentro la metà trasparente
    const chicchi = new THREE.InstancedMesh(new THREE.SphereGeometry(.1, 6, 4), mat(0x8a5230, { roughness: .45 }), 260);
    const m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), sc = new THREE.Vector3(1, .7, .75); let n = 0;
    const pos = [];
    while (pos.length < 260) { const x = -.08 - Math.random() * (R - .3), z = (Math.random() - .5) * (L - .3), y = .06 + Math.random() * .62 * (1 - (x + R / 2) ** 2 / (R * R)); // mucchio basso e fitto
      if (x * x + y * y > (R - .2) ** 2) continue; pos.push([x, y, z]); }
    pos.sort((a, b) => a[1] - b[1]); // dal basso: quando il caffè cala spariscono quelli in cima
    for (const [x, y, z] of pos) { qq.setFromEuler(new THREE.Euler(Math.random() * 3, Math.random() * 3, 0)); m4.compose(new THREE.Vector3(x, y, z), qq, sc); chicchi.setMatrixAt(n++, m4); }
    const anello = new THREE.Mesh(new THREE.CylinderGeometry(.55, .6, .22, 24), mat(0x9aa0a5, { metalness: .4 })); anello.position.y = .06; // piedino tondo come nella foto
    // cupola aperta: la metà grigia copre il vetro; sul taglio (la faccia dritta) c'è l'apertura da cui si vede e si butta il caffè
    const bocca = new THREE.Group(); bocca.position.set(.05, 0, 0);
    const cornB = new THREE.Mesh(new THREE.BoxGeometry(.05, R * .62, L * .62), mat(0x4a4f54)); cornB.position.y = R * .42; bocca.add(cornB);
    const buioB = new THREE.Mesh(new THREE.BoxGeometry(.06, R * .52, L * .52), mat(0x1c120c, { roughness: 1 })); buioB.position.y = R * .42; bocca.add(buioB);
    const gb = new THREE.InstancedMesh(new THREE.SphereGeometry(.085, 6, 4), mat(0x6e4127), 70); { const m = new THREE.Matrix4();
      const ys = Array.from({ length: 70 }, () => R * .2 + Math.random() * R * .34).sort((a, b) => a - b);
      for (let i = 0; i < 70; i++) { m.makeTranslation(.04, ys[i], (Math.random() - .5) * L * .46); gb.setMatrixAt(i, m); } } bocca.add(gb); grBocca = gb;
    tocca(bocca, 'Apertura per il caffè in grani'); boccaRef = bocca; chicchiRef = chicchi;
    const meta = new THREE.Group(); meta.position.set(0, .02, 0); meta.add(met, taglio);
    // (tolto il piedino tondo: da aperta sembrava un semicerchio che non c'entrava)
    g.add(pavC, chicchi, trasp, bocca, meta); coperchio.add(g); g.position.z += D / 2; cupolaMeta = meta;
    tocca(meta, 'Cupola: la metà grigia si sposta', 'cupola'); tocca(trasp, 'Cupola dei grani (parte trasparente)');
  }

  // ─── dentro, parte di sopra ───
  const zInt = -.4; // piano dei pezzi
  // macinino sotto la cupola
  { const g = new THREE.Group(); g.position.set(-1.15, Y_TOP - 1.25, zInt); g.scale.setScalar(.8);
    const corpo = new THREE.Mesh(rbox(1.1, 1.6, 1.2, .15), grigio); const rot = new THREE.Mesh(new THREE.CylinderGeometry(.26, .26, .12, 20), mat(0xc9a98a)); rot.rotation.x = Math.PI / 2; rot.position.set(0, -.3, .62);
    const sciv = new THREE.Mesh(new THREE.CylinderGeometry(.35, .15, .7, 16), lamiera); sciv.position.y = 1.1; g.add(corpo, rot, sciv); mac.add(g); tocca(g, 'Macinino (i grani scendono dalla cupola)'); }
  // gruppo caffè color sabbia col braccio
  { const g = new THREE.Group(); g.position.set(-1.15, Y_TAGLIO + 2.0, zInt + .1); g.scale.setScalar(.85);
    const s = new THREE.Shape(); s.moveTo(-.5, -1.4); s.lineTo(.5, -1.4); s.lineTo(.4, .2); s.lineTo(.7, .6); s.lineTo(.55, 1.4); s.lineTo(-.55, 1.4); s.lineTo(-.7, .6); s.lineTo(-.4, .2); s.closePath();
    const corpo = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .9, bevelEnabled: true, bevelSize: .05, bevelThickness: .05 }), mat(0xd6bd96, { roughness: .5 })); corpo.position.z = -.45;
    const braccio = new THREE.Mesh(new THREE.BoxGeometry(1.2, .14, .14), lamiera); braccio.position.set(.25, -.1, .55); braccio.rotation.z = -.6;
    const perno = new THREE.Mesh(new THREE.CylinderGeometry(.15, .15, .2, 16), mat(0x7d6646)); perno.rotation.x = Math.PI / 2; perno.position.set(-.2, .25, .55);
    g.add(corpo, braccio, perno); corpo.castShadow = true; mac.add(g); tocca(g, 'Gruppo caffè'); }
  // contenitori delle polveri
  const contenitori = {};
  const pozzi = {}; const tappi = {}; // Kamy: sotto la piastra DUE coperchi: uno piccolo (sotto c'è un bussolotto solo: il tè) e uno grande (sotto due bussolotti separati: latte e cioccolato)
  [['te', 'TÈ LIMONE', 0xe0b04a, .7], ['latte', 'LATTE', 0xf1e8d6, .62], ['cioc', 'CIOCCOLATO', 0x5b3a27, .45]].forEach(([id, nome, col, liv], i) => {
    const g = new THREE.Group(); g.position.set(-.05 + i * .68, Y_TOP - 1.5, zInt - .3);
    const h = 2.0, cont = new THREE.Mesh(rbox(.6, h, 1.7, .08), vetro(0xf0f2f2, .42));
    const pol = new THREE.Mesh(new THREE.BoxGeometry(.5, h - .1, 1.55), mat(col, { roughness: .95 })); pol.userData.base = -h / 2 + .05; pol.userData.h = h - .1;
    pol.scale.y = liv; pol.position.y = pol.userData.base + pol.userData.h * liv / 2;
    const et = new THREE.Mesh(new THREE.PlaneGeometry(.5, .19), new THREE.MeshBasicMaterial({ map: etichetta(nome) })); et.position.set(0, h / 2 - .35, .87);
    const becco = new THREE.Mesh(new THREE.CylinderGeometry(.12, .07, .45, 12), mat(0xe8e4da)); becco.position.set(0, -h / 2 - .2, .4);
    g.add(pol, cont, et, becco); mac.add(g); contenitori[id] = pol; tocca(g, `Bussolotto ${nome.toLowerCase()}`);
  });
  // Disegno di Kamy (19 dic, 17:53): i coperchi stanno SUL TETTO, dove prima c'era la metà grigia della cupola.
  // Subito a destra della cupola il coperchio PICCOLO (sotto: un bussolotto, il tè), poi il coperchio GRANDE (sotto: latte e cioccolato).
  // Tutti e due si aprono verso SINISTRA. Il grande si aggancia sul beccuccio del caffè, e quando è aperto il piccolo è chiuso per forza.
  { const yT = Y_TOP + .07, zc = -.55, tm = mat(0x4f565c, { roughness: .45, metalness: .25 }); // più scuri della cupola, così aperti si vedono
    // Kamy: guardando da sopra la polvere deve SCENDERE come nel bussolotto. La bocca del pozzo è una "finestra" (stencil):
    // dentro si vedono le pareti buie e la polvere più in basso, solo attraverso la bocca.
    const PROF = 1.6;
    const pozzo = (x, larg, col, id) => {
      const bocca = new THREE.Mesh(new THREE.PlaneGeometry(larg, 1.5), new THREE.MeshBasicMaterial({ color: 0x0d0e10, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.AlwaysStencilFunc, stencilZPass: THREE.ReplaceStencilOp }));
      bocca.rotation.x = -Math.PI / 2; bocca.position.set(x, Y_TOP + .03, zc); bocca.renderOrder = 1;
      const bordo = new THREE.Mesh(new THREE.BoxGeometry(larg + .1, .035, 1.6), mat(0x15171a)); bordo.position.set(x, Y_TOP + .012, zc);
      const dentroM = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: .95, side: THREE.DoubleSide, depthTest: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc });
      const pareti = new THREE.Group(); const pm = dentroM(0x2a2d31);
      for (const [w, d, px, pz, ry] of [[larg, PROF, 0, -.75, 0], [larg, PROF, 0, .75, 0], [1.5, PROF, -larg / 2, 0, Math.PI / 2], [1.5, PROF, larg / 2, 0, Math.PI / 2]]) {
        const q = new THREE.Mesh(new THREE.PlaneGeometry(w, d), pm); q.position.set(px, -d / 2, pz); q.rotation.y = ry; q.renderOrder = 2; pareti.add(q); }
      pareti.position.set(x, Y_TOP + .03, zc);
      const pv = new THREE.Mesh(new THREE.PlaneGeometry(larg, 1.5), dentroM(col)); pv.rotation.x = -Math.PI / 2; pv.renderOrder = 3; pv.position.set(x, Y_TOP + .03, zc);
      mac.add(bordo, bocca, pareti, pv); pozzi[id] = pv; tocca(bocca, 'Pozzo ' + id); };
    pozzo(-.05, .44, 0xe0b04a, 'te'); pozzo(.5, .42, 0xf1e8d6, 'latte'); pozzo(.98, .42, 0x5b3a27, 'cioc'); // tè · latte · cioccolato
    const fai = (xCard, larg, verso, apertura, nome, id) => { const piv = new THREE.Group(); piv.position.set(xCard, yT, zc);
      const lastra = new THREE.Mesh(rbox(larg, .08, 1.7, .04), tm); lastra.position.x = -verso * larg / 2; lastra.castShadow = true;
      const gancio = new THREE.Mesh(rbox(.1, .16, .4, .03), mat(0x33373b)); gancio.position.set(-verso * .06, .1, 0);       // incastro vicino al cardine
      const presa = new THREE.Mesh(rbox(.12, .08, .45, .03), mat(0xd9dde0)); presa.position.set(-verso * (larg - .1), .07, 0);
      piv.add(lastra, gancio, presa); mac.add(piv); tappi[id] = { piv, verso, apertura, aperto: false, a: 0 }; tocca(piv, nome, 'tappo:' + id); };
    fai(.24, .54, 1, 2.1, 'Coperchio piccolo (tè)', 'piccolo');               // Kamy (corretto): si apre verso DESTRA e resta inclinato così: /
    fai(.26, .98, -1, 2.1, 'Coperchio grande (latte e cioccolato)', 'grande'); // Kamy: anche lui si apre verso SINISTRA, passa sopra il piccolo e si aggancia sul beccuccio del caffè
  }
  // mixer nero col cappuccio (latte e cioccolato) e mixer del tè
  const mixer = (x, col, nome, r = .34) => { const g = new THREE.Group(); g.position.set(x, Y_TAGLIO + 2.3, zInt + .25);
    const corpo = new THREE.Mesh(new THREE.CapsuleGeometry(r, .7, 6, 18), mat(col, { roughness: .35, metalness: .1 })); corpo.castShadow = true;
    const capp = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.05, r * 1.05, .18, 20), mat(col === 0x1d1f22 ? 0x33363a : 0x174a8c)); capp.position.y = .62;
    const imbuto = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.4, r * .6, .35, 20), mat(0xcfd5d9, { metalness: .3 })); imbuto.position.y = .95;
    const uscita = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .3, 12), mat(0x1a1b1d)); uscita.position.y = -.8;
    g.add(corpo, capp, imbuto, uscita); mac.add(g); tocca(g, nome); return g; };
  const mx1 = mixer(.35, 0x1d1f22, 'Mixer latte e cioccolato (col cappuccio)');
  const mx2 = mixer(1.4, 0x2a6fc0, 'Mixer del tè (si incrosta)', .26);
  mx2.add(at(new THREE.Mesh(new THREE.TorusGeometry(.2, .05, 8, 20), mat(0x3fae5a)), 0, -.65, .05));
  // tubi fino all'ugello
  const ugello = new THREE.Vector3(.1, Y_TAGLIO + .85, zInt + .9);
  const tubo = (da, col) => { const c = new THREE.CatmullRomCurve3([da, new THREE.Vector3(da.x, da.y - .6, da.z + .2), new THREE.Vector3((da.x + ugello.x) / 2, ugello.y + .6, ugello.z), ugello]);
    const m = new THREE.Mesh(new THREE.TubeGeometry(c, 24, .07, 8), mat(col, { roughness: .4 })); mac.add(m); return m; };
  const tubi = new THREE.Group(); mac.add(tubi);
  [tubo(new THREE.Vector3(.3, Y_TAGLIO + 1.45, zInt + .25), 0x6b2a1e), tubo(new THREE.Vector3(.42, Y_TAGLIO + 1.45, zInt + .25), 0x7a3326), tubo(new THREE.Vector3(1.4, Y_TAGLIO + 1.6, zInt + .25), 0xa5552c), tubo(new THREE.Vector3(-1.0, Y_TAGLIO + .95, zInt + .4), 0x5a3d2b)].forEach((t) => { tubi.add(t); });
  tocca(tubi, "Tubi della bevanda (dai mixer all'ugello)");
  { const g = new THREE.Group(); g.position.copy(ugello); const u = new THREE.Mesh(new THREE.CylinderGeometry(.22, .18, .3, 16), lamiera); g.add(u); mac.add(g); tocca(g, 'Ugello'); }
  // vano bicchiere
  { const g = new THREE.Group(); g.position.set(.1, Y_TAGLIO + .25, .9);
    const fondo = new THREE.Mesh(new THREE.BoxGeometry(1.6, .5, 1.3), mat(0x16181b)); const gr = new THREE.Mesh(new THREE.BoxGeometry(1.3, .05, 1), lamiera); gr.position.y = .27;
    const bic = new THREE.Mesh(new THREE.CylinderGeometry(.22, .16, .5, 16, 1, true), mat(0xf1ece2, { side: THREE.DoubleSide })); bic.position.y = .55;
    g.add(fondo, gr, bic); mac.add(g); tocca(g, 'Vano del bicchiere'); }
  // chiavetta (presa gialla in alto + chiave)
  const presa = new THREE.Group(); presa.position.set(.35, Y_TOP - .65, D / 2 - .95);
  presa.add(new THREE.Mesh(new THREE.BoxGeometry(.55, .3, .3), mat(0xf2c218)));
  const led = new THREE.Mesh(new THREE.SphereGeometry(.07, 12, 8), new THREE.MeshBasicMaterial({ color: 0xc0392b })); led.position.set(.38, 0, .1); presa.add(led);
  const chiave = new THREE.Group(); chiave.add(new THREE.Mesh(new THREE.BoxGeometry(.18, .45, .08), mat(0xf7d649)), at(new THREE.Mesh(new THREE.TorusGeometry(.13, .04, 8, 16), mat(0xe03030)), 0, -.35, 0));
  chiave.position.set(0, -.15, .25); chiave.visible = false; presa.add(chiave);
  { const zona = new THREE.Mesh(new THREE.BoxGeometry(1.1, .75, .9), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); zona.position.z = .35; zona.userData.tieni = true; presa.add(zona); } // zona più grande per toccarla col dito
  mac.add(presa); tocca(presa, 'Presa della chiavetta', 'chiavetta');
  // cassetta delle monete: parte di sopra, a destra, accanto al cassetto (Kamy)
  { const g = new THREE.Group(); g.position.set(W / 2 - .62, Y_TAGLIO + .55, D / 2 - 1.5);
    const sc = new THREE.Mesh(rbox(.75, .7, 1.1, .06), lamiera); sc.castShadow = true;
    const man = new THREE.Mesh(new THREE.TorusGeometry(.18, .035, 6, 16, Math.PI), mat(0x5f666c)); man.position.set(0, .1, .58); man.rotation.z = Math.PI;
    const fess = new THREE.Mesh(new THREE.BoxGeometry(.4, .04, .02), mat(0x222222)); fess.position.set(0, .2, .56);
    const zona = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.1, 1.4), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })); zona.userData.tieni = true; // più facile da toccare
    g.add(sc, man, fess, zona); mac.add(g); tocca(g, 'Cassetta delle monete'); }
  const luceInt = new THREE.PointLight(0xfff3d6, 0, 9, 1.5); luceInt.position.set(0, Y_TOP - 1, 1.5); mac.add(luceInt);

  // ─── ALETTA: palette davanti, zucchero attaccato dietro; cardine a sinistra ───
  let zuccheroRef = null, paletteRef = null;
  const aletta = new THREE.Group(); aletta.position.set(-W / 2 + SP + .02, Y_TAGLIO + .35, D / 2 - .9); mac.add(aletta);
  { const LW = 1.95, LH = H_SU - 1.1, g = new THREE.Group(); g.position.set(LW / 2, LH / 2, 0); aletta.add(g);
    const pann = new THREE.Mesh(rbox(LW, LH, .12, .1), mat(0xbcc0b9, { roughness: .5, metalness: .2 })); pann.castShadow = true; g.add(pann);
    const pg = new THREE.Group(); g.add(pg); // il portapalette (si tocca per aggiungere un pacco di palette)
    const port = new THREE.Mesh(rbox(1.1, 2.1, .4, .06), vetro(0xeef0f2, .5)); port.position.set(-.15, LH / 2 - 1.4, .25); port.userData.tieni = true; pg.add(port);
    const pal = new THREE.InstancedMesh(new THREE.BoxGeometry(.9, .045, .26), mat(0xfbf6ea, { roughness: .8 }), 34);
    const m4 = new THREE.Matrix4(); for (let i = 0; i < 34; i++) { m4.makeTranslation(-.15, LH / 2 - .5 - (33 - i) * .055, .25); pal.setMatrixAt(i, m4); } pg.add(pal); paletteRef = pal; // dal basso
    const et = new THREE.Mesh(new THREE.PlaneGeometry(.8, .22), new THREE.MeshBasicMaterial({ map: etichetta('PALETTE') })); et.position.set(-.15, LH / 2 - 2.75, .07); g.add(et);
    const sciv = new THREE.Mesh(new THREE.CylinderGeometry(.3, .12, .6, 4), lamiera); sciv.rotation.y = Math.PI / 4; sciv.position.set(-.15, LH / 2 - 3.3, .15); g.add(sciv);
    const man = new THREE.Mesh(new THREE.CapsuleGeometry(.07, .7, 4, 8), mat(0x5f666c)); man.position.set(LW / 2 - .18, 0, .12); g.add(man);
    // zucchero dietro
    const zg = new THREE.Group(); zg.position.set(-.05, .2, -.75); g.add(zg);
    const zc = new THREE.Mesh(rbox(1.3, 2.4, 1.3, .1), vetro(0xf2f4f5, .45)); const zz = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.6, 1.15), mat(0xfbfaf6, { roughness: .95 })); zz.position.y = -.35; zuccheroRef = zz;
    const zet = new THREE.Mesh(new THREE.PlaneGeometry(.9, .26), new THREE.MeshBasicMaterial({ map: etichetta('ZUCCHERO') })); zet.position.set(0, .85, -.67); zet.rotation.y = Math.PI;
    const zet2 = zet.clone(); zet2.position.set(-.67, .85, 0); zet2.rotation.y = -Math.PI / 2;
    zg.add(zz, zc, zet, zet2);
    tocca(g, 'Aletta con le palette', 'aletta'); // prima l'aletta, POI lo zucchero (sennò lo zucchero prendeva il nome dell'aletta)
    tocca(zg, "Zucchero (attaccato dietro l'aletta)"); zg.traverse((m) => { delete m.userData.azione; });
    tocca(pg, "Palette (portapalette sull'aletta)"); pg.traverse((m) => { delete m.userData.azione; });
  }

  // ─── dentro, parte di sotto ───
  { const g = new THREE.Group(); g.position.set(0, Y_TAGLIO - .55, -.2); // cassetto con la griglia a cerchi
    const vas = new THREE.Mesh(rbox(W - 2 * SP - .3, .5, D - 1.9, .12), mat(0x6b7177, { roughness: .5 })); g.add(vas);
    for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.4 - i * .22, .04, 6, 40), lamiera); r.rotation.x = Math.PI / 2; r.position.y = .27; r.scale.y = .8; g.add(r); }
    mac.add(g); tocca(g, "Cassetto (cesto dell'acqua, forato)"); }
  let secchioRef = null, fondiRef = null;
  { const g = new THREE.Group(); g.position.set(.75, Y0 + 2, 0); // secchio
    const s = new THREE.Mesh(new THREE.CylinderGeometry(.95, .8, 3.2, 24, 1, true), vetro(0xd7dde2, .55)); const fondo = new THREE.Mesh(new THREE.CircleGeometry(.8, 24), mat(0xaab3ba)); fondo.rotation.x = -Math.PI / 2; fondo.position.y = -1.6;
    const liq = new THREE.Mesh(new THREE.CylinderGeometry(.86, .8, 1.1, 24), mat(0x5a3d28, { roughness: .2 })); liq.position.y = -1.05; secchioRef = liq;
    const manico = new THREE.Mesh(new THREE.TorusGeometry(.9, .04, 6, 24, Math.PI), mat(0x5f666c)); manico.position.y = 1.6;
    g.add(fondo, liq, s, manico); mac.add(g); tocca(g, 'Secchio (va svuotato in bagno)'); }
  { const g = new THREE.Group(); g.position.set(-1.05, Y0 + 2, 0); // cestino dei fondi col sacco
    // Kamy: il sacco si deve vedere. Cestino aperto sopra, davanti più basso; dentro il sacco nero ripiegato sul bordo, e i fondi che salgono.
    const cm = mat(0x44494e, { side: THREE.DoubleSide }), c = new THREE.Group();
    const lastra = (w, h, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .07), cm); m.position.set(x, y, z); m.rotation.y = ry; c.add(m); };
    lastra(1.3, 3.2, 0, 0, -1); lastra(2, 3.2, -.65, 0, 0, Math.PI / 2); lastra(2, 3.2, .65, 0, 0, Math.PI / 2); lastra(1.3, 1.9, 0, -.65, 1);
    const fondoC = new THREE.Mesh(new THREE.BoxGeometry(1.3, .07, 2), cm); fondoC.position.y = -1.6; c.add(fondoC);
    const sm = mat(0x24272c, { roughness: .45, side: THREE.DoubleSide }); // sacco nero, un po' lucido
    const sacco = new THREE.Group();
    const telo = (w, h, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), sm); m.position.set(x, y, z); m.rotation.y = ry; sacco.add(m); };
    telo(1.2, 3.05, 0, .05, -.93); telo(1.86, 3.05, -.58, .05, 0, Math.PI / 2); telo(1.86, 3.05, .58, .05, 0, Math.PI / 2); telo(1.2, 1.75, 0, -.68, .93);
    for (const [w, d, x, y, z] of [[1.42, .14, 0, 1.5, -1.03], [.14, 2.12, -.71, 1.5, 0], [.14, 2.12, .71, 1.5, 0], [1.42, .14, 0, .3, 1.03]]) { // il sacco ripiegato sul bordo
      const r = new THREE.Mesh(new THREE.BoxGeometry(w, .32, d), sm); r.position.set(x, y, z); sacco.add(r); }
    const fondi = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.3, 1.8), mat(0x6b4a2e, { roughness: 1 })); fondi.position.y = -.8; fondiRef = fondi;
    g.add(c, sacco, fondi); mac.add(g); tocca(g, 'Cestino dei fondi (sacco)'); }

  // ─── sportelli (cardine a DESTRA): frontale bombato con la "pelle" disegnata ───
  const fronte = (vb, larg, alt) => svgTexture(frontaleSVG(vb), 1024, Math.round(1024 * alt / larg));
  function sportello(pr, h, y, vb, nome, azione) {
    const piv = new THREE.Group(); piv.position.set(pr.w / 2, y, pr.zc); mac.add(piv);
    const g = new THREE.Group(); g.position.set(-pr.w / 2, 0, -pr.zc); piv.add(g); // dentro g le coordinate sono quelle vere
    const lastra = new THREE.Mesh(estrudi(formaPorta(pr.w, pr.F, pr.r, pr.b, pr.zc, pr.xs), h, .16), grigio); lastra.castShadow = true; g.add(lastra);
    const ws = pr.w - .2, geo = new THREE.PlaneGeometry(ws, h - .1, 40, 1), pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setZ(i, zFronte(pr, pos.getX(i)) + .14); // davanti allo smusso della lastra
    geo.computeVertexNormals();
    const pelle = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ transparent: true, roughness: .45, metalness: .15 })); pelle.position.y = h / 2; g.add(pelle);
    fronte(vb, 324, vb.split(' ')[3]).then((t) => { if (t) { pelle.material.map = t; pelle.material.needsUpdate = true; } });
    const dietro = new THREE.Mesh(new THREE.PlaneGeometry(pr.w - .4, h - .3), mat(0x4a4f55, { roughness: .7 })); dietro.position.set(0, h / 2, pr.zc - .01); dietro.rotation.y = Math.PI; g.add(dietro);
    tocca(piv, nome, azione); return { piv, g };
  }
  const su = sportello(TESTA, H_SU, Y_TAGLIO, '30 50 324 568', 'Sportello di sopra', 'su');
  const giu = sportello(MOB, H_GIU, Y0, '30 618 324 444', 'Sportello di sotto', 'giu');
  // il vano del bicchiere è RIENTRATO: sopra sporge il bordo curvo del frontale, sotto la fascia del cassettino (foto Colibrì C5)
  function striscia(pr, x0, x1, avanti, dietro, h, y, m) { // pezzo che segue la curva del frontale
    const f = new THREE.Shape(), N = 24, pts = [];
    for (let i = 0; i <= N; i++) { const x = x0 + (x1 - x0) * i / N; pts.push([x, zFronte(pr, x) + avanti]); }
    f.moveTo(...P(x0, zFronte(pr, x0) - dietro)); pts.forEach(([x, z]) => f.lineTo(...P(x, z)));
    f.lineTo(...P(x1, zFronte(pr, x1) - dietro)); f.closePath();
    const mm = new THREE.Mesh(estrudi(f, h, Math.min(.05, h / 3)), m); mm.position.y = y; mm.castShadow = true; return mm; }
  { const bordo = striscia(TESTA, -1.95, 1.1, .3, .1, .16, 1.33, grigio); su.g.add(bordo);
    const fondoV = striscia(TESTA, -1.85, 1.0, -.25, .5, 1.1, .26, new THREE.MeshPhysicalMaterial({ color: 0x1b232b, roughness: .1, metalness: .2, transparent: true, opacity: .55 })); su.g.add(fondoV);
    const cass = striscia(TESTA, -2.0, 1.12, .42, .1, .28, 0, mat(0x55595e, { roughness: .45, metalness: .3 })); su.g.add(cass);
    const bic = new THREE.Mesh(new THREE.CylinderGeometry(.2, .14, .45, 16, 1, true), mat(0xf1ece2, { side: THREE.DoubleSide })); bic.position.set(-.4, .55, zFronte(TESTA, -.4) - .15); su.g.add(bic);
    tocca(fondoV, 'Vano del bicchiere'); tocca(cass, 'Cassettino sotto il vano'); }
  // carosello dei bicchieri sul retro dello sportello di sopra (4 tubi grigi)
  { const car = new THREE.Group(); car.position.set(-.35, H_SU / 2 + .2, TESTA.zc - .55); su.g.add(car);
    [[-.42, .3], [.42, .3], [-.42, -.5], [.42, -.5]].forEach(([x, z], i) => {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(.38, .38, 4.2, 22), mat(i < 2 ? 0xaeb2ab : 0xc3c6c0, { roughness: .5 })); t.position.set(x, 0, z); t.castShadow = true;
      const cop = new THREE.Mesh(new THREE.CylinderGeometry(.32, .32, .05, 22), mat(0xf4f1ea)); cop.position.set(x, 2.12, z); car.add(t, cop); });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.9, .5, 1.6), mat(0xb9bcb5)); base.position.set(0, -2.3, -.1); car.add(base);
    tocca(car, 'Carosello dei bicchieri (attaccato allo sportello)');
    const scheda = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1), mat(0x1f6e46)); scheda.position.set(1, H_SU - .6, TESTA.zc - .03); scheda.rotation.y = Math.PI; su.g.add(scheda);
  }


  // ─── comandi, camera che gira ───
  const ap = { su: false, giu: false, aletta: false, cupola: false, piastra: false }; let corrente = false, tFum = 0;
  const ang = { su: 0, giu: 0, aletta: 0, cupola: 0, piastra: 0 };
  let yaw = dentro ? .04 : .35, pitch = .12, yawT = yaw, pitchT = pitch, dist = 30; // nel gioco quasi di fronte: lo sportello aperto non copre l'interno
  const vibra = (ms) => { try { navigator.vibrate?.(ms); } catch {} };
  function dici(t) { fum.textContent = t; fum.style.opacity = 1; clearTimeout(tFum); tFum = setTimeout(() => (fum.style.opacity = 0), 2200); }
  function bottone(testo, on, fn, ok = true) { const b = document.createElement('button'); b.className = 'c3-b' + (on ? ' c3-on' : ''); b.textContent = testo; b.disabled = !ok; b.onclick = fn; return b; }
  function aggiorna() {
    bar.replaceChildren(
      bottone(ap.giu ? '⬇️ Chiudi sotto' : '⬇️ Apri sotto', ap.giu, () => cambia('giu')),
      bottone(ap.su ? '⬆️ Chiudi sopra' : '⬆️ Apri sopra', ap.su, () => cambia('su')),
      bottone(corrente ? '🔌 Togli chiavetta' : '🔌 Chiavetta', corrente, () => (corrente ? (corrente = false, aggiorna()) : chiavettaOn()), ap.su),
      bottone(ap.aletta ? '🍬 Chiudi zucchero' : '🍬 Apri zucchero', ap.aletta, () => cambia('aletta'), ap.su),
      bottone(ap.cupola ? '☕ Chiudi cupola' : '☕ Apri cupola', ap.cupola, () => cambia('cupola'), ap.su),
      bottone(tappi.piccolo?.aperto ? '🍋 Chiudi cop. piccolo' : '🍋 Coperchio piccolo', tappi.piccolo?.aperto, () => tappo('piccolo'), ap.cupola),
      bottone(tappi.grande?.aperto ? '🥛 Chiudi cop. grande' : '🥛 Coperchio grande', tappi.grande?.aperto, () => tappo('grande'), ap.cupola),
    );
    chiave.visible = corrente; led.material.color.set(corrente ? 0x2ecc71 : 0xc0392b); luceInt.intensity = corrente ? 18 : 0;
    onCambia?.(stato());
    sub.textContent = !ap.su && !ap.giu ? 'Trascina per girare · tocca gli sportelli' : corrente ? 'Corrente accesa · tocca i pezzi' : ap.su ? 'Senza chiavetta niente corrente' : 'Aperto sotto: cassetto, secchio, fondi';
  }
  function cambia(q) { if (['aletta', 'cupola', 'piastra'].includes(q) && !ap.su) return dici('Prima apri lo sportello di sopra'); ap[q] = !ap[q]; if (q === 'su' && !ap.su) { ap.aletta = ap.cupola = ap.piastra = false; corrente = false; } if (!ap.cupola) for (const t of Object.values(tappi)) t.aperto = false; vibra(20); aggiorna(); }
  const stato = () => ({ su: ap.su, giu: ap.giu, aletta: ap.aletta, cupola: ap.cupola, corrente, piccolo: !!tappi.piccolo?.aperto, grande: !!tappi.grande?.aperto });
  function tappo(id) { if (!ap.cupola) return dici('Prima apri la cupola'); tappi[id].aperto = !tappi[id].aperto; if (tappi[id].aperto) tappi[id === 'grande' ? 'piccolo' : 'grande'].aperto = false; // col grande aperto il piccolo è chiuso per forza
    vibra(12); aggiorna(); }
  function togliChiavetta() { if (!corrente) return; corrente = false; vibra(15); aggiorna(); }
  function imposta(st) { if (!st) return; for (const q of ['su', 'giu', 'aletta', 'cupola']) ap[q] = !!st[q]; corrente = !!st.corrente && ap.su;
    if (tappi.piccolo) tappi.piccolo.aperto = !!st.piccolo && ap.cupola && !st.grande; if (tappi.grande) tappi.grande.aperto = !!st.grande && ap.cupola; aggiorna(); }
  function chiavettaOn() { if (!ap.su || corrente) return; corrente = true; vibra([15, 40, 15]); aggiorna(); dici('🔌 Chiavetta inserita: corrente accesa'); }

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
  const dita = new Map(); let pizzico = null, tgtX = 0, tgtY = 6.6, distBase = 30;
  const rz = document.createElement('button'); rz.className = 'c3-rz'; rz.textContent = '⤢'; rz.setAttribute('aria-label', 'Torna a vedere tutta la macchina'); box.append(rz);
  rz.addEventListener('pointerdown', (e) => e.stopPropagation());
  rz.onclick = (e) => { e.stopPropagation(); dist = distBase; tgtX = 0; tgtY = 6.6; rz.style.display = 'none'; };
  const segnaZoom = () => { rz.style.display = Math.abs(dist - distBase) > 1.5 || Math.abs(tgtY - 6.6) > .5 || Math.abs(tgtX) > .5 ? 'block' : 'none'; };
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
      dist = Math.max(12, Math.min(44, pizzico.dist * pizzico.d / m.d));
      const scala = dist * .0011 * (600 / h);
      tgtY = Math.max(1.5, Math.min(13, pizzico.ty + (m.y - pizzico.y) * scala * 1.4));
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
        else if (u.azione === 'aletta' && !ap.aletta) cambia('aletta');
        else if (u.azione?.startsWith('tappo:')) tappo(u.azione.slice(6));
        else if (u.azione === 'cupola') { if (ap.su) cambia('cupola'); else dici('Cupola dei grani · prima apri lo sportello'); }
        else dici(u.pezzo + (corrente || !ap.su ? '' : ' · prima la chiavetta!')); }
    }
    x0 = null; });
  box.addEventListener('wheel', (e) => { dist = Math.max(12, Math.min(44, dist + e.deltaY * .02)); segnaZoom(); }, { passive: true });

  let aspPrima = 0;
  function ridimensiona() { const w = box.clientWidth, h = box.clientHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
    if (aspPrima && Math.abs(w / h - aspPrima) / aspPrima < .08) return; aspPrima = w / h; // piccoli cambi di misura non annullano lo zoom
    dist = distBase = dentro ? Math.max(29, 4.4 / (Math.tan(16 * Math.PI / 180) * (w / h))) : (w / h < .7 ? 34 : 28); } // dentro il gioco: la macchina intera ci sta sempre, cupola compresa
  new ResizeObserver(ridimensiona).observe(box); ridimensiona();
  let vivo = true, tPrec = performance.now();
  function disegna(t) {
    if (!vivo) return; const dt = Math.min(.05, (t - tPrec) / 1000); tPrec = t;
    const k = 1 - Math.pow(.0015, dt);
    yaw += (yawT - yaw) * Math.min(1, dt * 10); pitch += (pitchT - pitch) * Math.min(1, dt * 10);
    for (const q of ['su', 'giu', 'aletta', 'cupola', 'coperchio']) ang[q] += ((ap[q] ? 1 : 0) - ang[q]) * k;
    su.piv.rotation.y = ang.su * 2.35; giu.piv.rotation.y = ang.giu * 2.2; aletta.rotation.y = -ang.aletta * 1.95; if (cupolaMeta) cupolaMeta.rotation.y = ang.cupola * Math.PI; // la metà grigia scivola sopra il vetro
    if (chicchiRef) chicchiRef.visible = ang.cupola < .85; if (boccaRef) boccaRef.visible = ang.cupola > .85;
    for (const t of Object.values(tappi)) { t.a += ((t.aperto ? 1 : 0) - t.a) * k; t.piv.rotation.z = -t.verso * t.a * t.apertura; }
    const tgt = new THREE.Vector3(Math.cos(yaw) * tgtX, tgtY, -Math.sin(yaw) * tgtX); // lo spostamento a due dita segue la direzione da cui guardi
    cam.position.set(tgt.x + Math.sin(yaw) * Math.cos(pitch) * dist, tgt.y + Math.sin(pitch) * dist + 1.5, tgt.z + Math.cos(yaw) * Math.cos(pitch) * dist);
    cam.lookAt(tgt); renderer.render(scena, cam); requestAnimationFrame(disegna);
  }
  requestAnimationFrame(disegna);
  // livelli 0..1 di quello che c'è dentro: polveri, grani, zucchero, palette, secchio, fondi
  function livelli(L = {}) {
    const f = (v) => Math.max(0, Math.min(1, v ?? 0));
    for (const id of ['te', 'latte', 'cioc']) if (id in L) { const pol = contenitori[id], v = f(L[id]);
      pol.visible = v > .01; pol.scale.y = Math.max(.01, v); pol.position.y = pol.userData.base + pol.userData.h * v / 2;
      const pv = pozzi[id]; if (pv) pv.position.y = Y_TOP + .03 - .04 - (1 - v) * 1.5; }
    if ('grani' in L) { const v = f(L.grani); if (chicchiRef) chicchiRef.count = Math.round(260 * v); if (grBocca) grBocca.count = Math.round(70 * v); }
    if ('zucchero' in L && zuccheroRef) { const v = f(L.zucchero); zuccheroRef.visible = v > .01; zuccheroRef.scale.y = Math.max(.01, v); zuccheroRef.position.y = -1.15 + .8 * v; }
    if ('palette' in L && paletteRef) paletteRef.count = Math.round(34 * f(L.palette));
    if ('secchio' in L && secchioRef) { const v = f(L.secchio); secchioRef.visible = v > .02; secchioRef.scale.y = Math.max(.01, v * 2.4); secchioRef.position.y = -1.6 + 1.1 * v * 2.4 / 2; }
    if ('fondi' in L && fondiRef) { const v = f(L.fondi); fondiRef.visible = v > .02; fondiRef.scale.y = Math.max(.01, v * 2); fondiRef.position.y = -1.45 + 1.3 * v; }
  }
  // dov'è un pezzo sullo schermo (in pixel, dentro il riquadro del 3D): per i segnaposti del gioco
  const _b = new THREE.Box3(), _v = new THREE.Vector3();
  // che pezzo c'è in quel punto dello schermo (per controllare le zone da toccare)
  function chiTocco(cx, cy) { const h = colpito({ clientX: cx, clientY: cy }); return h ? h.object.userData.pezzo : null; }
  function nomiPezzi() { return Object.keys(perNome); }
  function dove(nome) { const o = perNome[nome]; if (!o) return null;
    _b.setFromObject(o); _b.getCenter(_v); _v.project(cam);
    return { x: (_v.x + 1) / 2 * box.clientWidth, y: (1 - _v.y) / 2 * box.clientHeight, ok: _v.z < 1 && Math.abs(_v.x) < 1.05 && Math.abs(_v.y) < 1.05 }; }
  function distruggi() { vivo = false; renderer.dispose(); root.remove(); if (!dentro) document.body.style.overflow = ''; }
  root.querySelector('.c3-x').onclick = () => { distruggi(); onClose?.(); };
  aggiorna();
  if (iniziale) { imposta(iniziale); for (const t of Object.values(tappi)) t.a = t.aperto ? 1 : 0; for (const q of ['su', 'giu', 'aletta', 'cupola']) ang[q] = ap[q] ? 1 : 0; }
  return {
    stato, distruggi, imposta, cambia, tappo, togliChiavetta, dici, livelli, dove, chiTocco, nomiPezzi,
    root, apri: (q = 'su') => { if (q.startsWith('tappo:')) { tappi[q.slice(6)].aperto = true; aggiorna(); return; } if (!ap[q]) cambia(q); }, chiavetta: chiavettaOn, chiudi: () => { ap.su = ap.giu = ap.aletta = false; corrente = false; aggiorna(); },
    gira: (gradi, alto) => { yawT = gradi * Math.PI / 180; if (alto != null) pitchT = alto; }, istantaneo: () => { for (const t of Object.values(tappi)) t.a = t.aperto ? 1 : 0; for (const q of ['su', 'giu', 'aletta', 'cupola', 'piastra']) ang[q] = ap[q] ? 1 : 0; yaw = yawT; pitch = pitchT; },
  };
}

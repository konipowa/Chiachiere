// 🧰 Kit 3D di Chiacchiere: i pezzi pronti per i giochi 3D (sopra three.js, che è il motore vero).
// Idea di Kamy (9 dicembre 2026): una base comune così ogni gioco 3D parte già bello e provato.
// Regole e misure: idee/kit3d.md. Cosa c'è qui:
//  - toon(colore): il materiale "gommoso" a gradini di luce, uguale in tutti i giochi
//  - qualita: alta/media/bassa; si abbassa da sola se il telefono fa fatica (misura i fotogrammi)
//  - modello(url, { colori }): carica un personaggio glTF (es. Kenney "Mini Characters" in modelli/mini, CC0, 32 animazioni) con i colori cambiati
//  - contorno(oggetto): il bordo scuro attorno ai personaggi (stile cartone)
//  - effetti: pezzetti, fumo, lampo, numeri che volano
import * as THREE from '../lib/three.module.min.js';
import { GLTFLoader, SkeletonUtils } from '../lib/three-gltf.min.js';

export { THREE };
export const INK = 0x2a1a3a;

// ── materiale toon a 4 gradini
let gradini = null;
export function toon(col, extra = {}) {
  if (!gradini) {
    const c = document.createElement('canvas'); c.width = 4; c.height = 1; const x = c.getContext('2d');
    ['#6a6a6a', '#a8a8a8', '#e0e0e0', '#ffffff'].forEach((k, i) => { x.fillStyle = k; x.fillRect(i, 0, 1, 1); });
    gradini = new THREE.CanvasTexture(c); gradini.minFilter = gradini.magFilter = THREE.NearestFilter; gradini.generateMipmaps = false;
  }
  return new THREE.MeshToonMaterial({ color: col, gradientMap: gradini, ...extra });
}

// ── qualità: si parte da quella salvata (o "alta"); se in 2 secondi i fotogrammi sono lenti, si scende di un gradino
const LIVELLI = ['bassa', 'media', 'alta'];
export const qualita = {
  livello: (() => { try { return localStorage.getItem('kit3d-qualita') || 'alta'; } catch { return 'alta'; } })(),
  pixel() { return Math.min(devicePixelRatio || 1, this.livello === 'alta' ? 2 : this.livello === 'media' ? 1.5 : 1); },
  ombre() { return this.livello !== 'bassa'; },
  salva(l) { this.livello = l; try { localStorage.setItem('kit3d-qualita', l); } catch {} },
};
// da chiamare a ogni fotogramma con dt (secondi): ritorna true se ha appena abbassato la qualità
export function controllaFluidita(renderer, stato = controllaFluidita.s || (controllaFluidita.s = { t: 0, n: 0, fatto: false })) {
  return (dt) => {
    if (stato.fatto) return false;
    stato.t += dt; stato.n++;
    if (stato.t < 2.5) return false;
    stato.fatto = true; const fps = stato.n / stato.t, i = LIVELLI.indexOf(qualita.livello);
    if (fps < 38 && i > 0) { qualita.salva(LIVELLI[i - 1]); renderer.setPixelRatio(qualita.pixel()); renderer.shadowMap.enabled = qualita.ombre(); return true; }
    return false;
  };
}

// ── scena di base: renderer, telecamera, cielo a gradiente, luci da cartone animato
export function scenaBase(campo, { nebbia = [45, 110], cielo = [0xbfe6ff, 0x3f99fa] } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: qualita.livello !== 'bassa', powerPreference: 'high-performance' });
  renderer.setPixelRatio(qualita.pixel()); renderer.shadowMap.enabled = qualita.ombre(); renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  campo.append(renderer.domElement);
  const scena = new THREE.Scene(); if (nebbia) scena.fog = new THREE.Fog(cielo[0], nebbia[0], nebbia[1]);
  const cam = new THREE.PerspectiveCamera(55, 1, 0.1, 300);
  const a = new THREE.Color(cielo[0]), b = new THREE.Color(cielo[1]);
  scena.add(new THREE.Mesh(new THREE.SphereGeometry(200, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: a }, b: { value: b } },
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: 'uniform vec3 a; uniform vec3 b; varying vec3 p; void main(){ float t = clamp(p.y/120.,0.,1.); gl_FragColor = vec4(mix(a, b, t),1.); }' })));
  scena.add(new THREE.HemisphereLight(0xffffff, 0x9bbf7a, 1.9));
  const sole = new THREE.DirectionalLight(0xfff2d6, 1.9); sole.position.set(-16, 30, 2); sole.castShadow = true;
  sole.shadow.mapSize.set(qualita.livello === 'alta' ? 2048 : 1024, qualita.livello === 'alta' ? 2048 : 1024);
  Object.assign(sole.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 80 }); sole.shadow.bias = -0.0015; scena.add(sole);
  const misura = () => { const r = campo.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%'; cam.aspect = r.width / r.height; cam.updateProjectionMatrix(); };
  return { renderer, scena, cam, sole, misura };
}

// ── contorno scuro (scafo rovesciato): un doppione appena più grande, nero, che si vede solo dal dietro
export function contorno(oggetto, spessore = 0.045, col = INK) {
  const mat = new THREE.MeshBasicMaterial({ color: col, side: THREE.BackSide });
  const nuovi = [];
  oggetto.traverse((o) => { if (o.isMesh && !o.isSkinnedMesh && !o.userData.contorno) nuovi.push(o); });
  for (const o of nuovi) { // ingrandito attorno al suo centro, con lo stesso spessore su tutti i lati
    o.geometry.computeBoundingBox(); const bb = o.geometry.boundingBox, dim = bb.getSize(new THREE.Vector3()), cen = bb.getCenter(new THREE.Vector3());
    const c = new THREE.Mesh(o.geometry, mat); c.userData.contorno = true; c.raycast = () => {};
    c.scale.set(1 + 2 * spessore / Math.max(0.05, dim.x), 1 + 2 * spessore / Math.max(0.05, dim.y), 1 + 2 * spessore / Math.max(0.05, dim.z));
    c.position.set(cen.x * (1 - c.scale.x), cen.y * (1 - c.scale.y), cen.z * (1 - c.scale.z));
    o.add(c);
  }
  return oggetto;
}

// ── un modello qualsiasi (anche con lo scheletro, es. Kenney "Mini Characters"): materiali resi toon, animazioni pronte
const cacheModelli = new Map();
// colori: { 'riga,colonna': '#rrggbb' } → rifà i colori della tavolozza (colormap 16×4 caselle) tenendo le sfumature
const tavolozze = new Map();
function ricolora(mappa, colori) {
  const k = mappa.uuid + JSON.stringify(colori); if (tavolozze.has(k)) return tavolozze.get(k);
  const img = mappa.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  const W = c.width / 16, H = c.height / 4;
  for (const [rc, hex] of Object.entries(colori)) {
    const [r, col] = rc.split(',').map(Number), d = x.getImageData(col * W, r * H, W, H), p = d.data, t = new THREE.Color(hex);
    let med = 0; for (let i = 0; i < p.length; i += 4) med += (p[i] + p[i + 1] + p[i + 2]) / 3; med = med / (p.length / 4) || 1;
    for (let i = 0; i < p.length; i += 4) { const l = Math.min(1.6, ((p[i] + p[i + 1] + p[i + 2]) / 3) / med); p[i] = Math.min(255, t.r * 255 * l); p[i + 1] = Math.min(255, t.g * 255 * l); p[i + 2] = Math.min(255, t.b * 255 * l); }
    x.putImageData(d, col * W, r * H);
  }
  const tx = mappa.clone(); tx.source = new THREE.Source(c); tx.needsUpdate = true; tavolozze.set(k, tx); return tx;
}
export async function modello(url, { altezza = 1.2, bordo = true, gira = 0, colori = null } = {}) {
  if (!cacheModelli.has(url)) cacheModelli.set(url, new GLTFLoader().loadAsync(new URL(url, new URL('../', import.meta.url)).href));
  const g = await cacheModelli.get(url);
  const o = SkeletonUtils.clone(g.scene);
  o.traverse((m) => { if (m.isMesh) { const vecchio = m.material; m.material = toon(vecchio.color?.getHex?.() ?? 0xffffff, { map: vecchio.map ? (colori ? ricolora(vecchio.map, colori) : vecchio.map) : null }); m.castShadow = true; m.frustumCulled = false; } });
  const box = new THREE.Box3().setFromObject(o), h = box.max.y - box.min.y || 1; o.scale.setScalar(altezza / h); o.rotation.y = gira;
  if (bordo) o.traverse((m) => { if (m.isSkinnedMesh) { const c = new THREE.SkinnedMesh(m.geometry, new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })); c.bind(m.skeleton, m.bindMatrix); c.userData.contorno = true; c.onBeforeRender = () => {}; m.parent.add(c); c.material.onBeforeCompile = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n transformed += normal * 0.022;'); }; } });
  if (bordo) contorno(o, 0.04);
  const mixer = new THREE.AnimationMixer(o), clip = Object.fromEntries(g.animations.map((a) => [a.name, a]));
  let ora = null;
  const anima = (nome, { loop = true, dissolvenza = 0.2, velocita = 1 } = {}) => {
    const c = clip[nome] || clip[Object.keys(clip).find((k) => k.toLowerCase() === String(nome).toLowerCase())]; if (!c) return null;
    const az = mixer.clipAction(c); az.reset(); az.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce); az.clampWhenFinished = !loop; az.timeScale = velocita;
    if (ora && ora !== az) ora.crossFadeTo(az, dissolvenza, false); az.play(); ora = az; return az;
  };
  anima('idle');
  return { oggetto: o, anima, aggiorna: (dt) => mixer.update(dt), mixer, animazioni: Object.keys(clip) };
}

// ── effetti pronti
const geoP = new THREE.BoxGeometry(0.22, 0.22, 0.22), geoF = new THREE.SphereGeometry(0.5, 10, 8);
export function effetti(scena) {
  const lista = [];
  const pezzo = (p, col) => { const m = new THREE.Mesh(geoP, toon(col || (Math.random() < 0.5 ? 0xffd23f : 0xff8a3d))); m.position.copy(p); scena.add(m); lista.push({ m, v: new THREE.Vector3((Math.random() - 0.5) * 9, 3 + Math.random() * 7, (Math.random() - 0.5) * 9), t: 1.2, g: true, rot: (Math.random() - 0.5) * 12 }); };
  const fumo = (p) => { const m = new THREE.Mesh(geoF, new THREE.MeshLambertMaterial({ color: 0x9a92a8, transparent: true, opacity: 0.7 })); m.position.copy(p).add(new THREE.Vector3((Math.random() - 0.5) * 1.5, Math.random(), (Math.random() - 0.5) * 1.5)); scena.add(m); lista.push({ m, v: new THREE.Vector3(0, 1.2, 0), t: 1.4, fumo: true }); };
  const lampo = (p, R = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff3a0, transparent: true })); m.position.copy(p); scena.add(m); lista.push({ m, t: 0.28, max: 0.28, lampo: R }); };
  const numero = (p, txt, col = '#ffd23f') => { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'); x.font = '900 44px system-ui'; x.textAlign = 'center'; x.lineWidth = 10; x.strokeStyle = '#2a1a3a'; x.strokeText(txt, 64, 46); x.fillStyle = col; x.fillText(txt, 64, 46);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false })); s.scale.set(1.6, 0.8, 1); s.position.set(p.x, p.y + 1.4, p.z); scena.add(s); lista.push({ m: s, t: 1.2, num: true }); };
  const esplosione = (p, R = 1) => { lampo(p, R); for (let i = 0; i < 14 + R * 6; i++) pezzo(p); for (let i = 0; i < 5 + R * 2; i++) fumo(p); };
  const aggiorna = (dt) => {
    for (const f of lista) { f.t -= dt;
      if (f.lampo) { const k = 1 - f.t / f.max; f.m.scale.setScalar(f.lampo * (0.4 + k * 1.1)); f.m.material.opacity = Math.max(0, f.t / f.max); }
      else if (f.num) { f.m.position.y += dt * 1.2; f.m.material.opacity = Math.min(1, f.t * 2); }
      else { f.m.position.addScaledVector(f.v, dt); if (f.g) { f.v.y -= 18 * dt; f.m.rotation.x += f.rot * dt; f.m.rotation.y += f.rot * dt; if (f.m.position.y < 0.1) { f.m.position.y = 0.1; f.v.multiplyScalar(0.4); f.v.y = Math.abs(f.v.y); } } if (f.fumo) { f.m.scale.multiplyScalar(1 + dt * 0.8); f.m.material.opacity = Math.max(0, f.t / 2); } }
      if (f.t <= 0) scena.remove(f.m); }
    for (let i = lista.length - 1; i >= 0; i--) if (lista[i].t <= 0) lista.splice(i, 1);
  };
  return { pezzo, fumo, lampo, numero, esplosione, aggiorna };
}

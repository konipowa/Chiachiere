// 🏰 Bora sui Castei in 3D — la battaglia vera, come nelle foto di Kamy (Castle Busters di Voodoo).
// Sei dietro al cannone sul ponte, il castello de Muja è di fronte. Si tira a turni (23 secondi),
// col vento; i mattoni sono corpi fisici veri (cannon-es) e crollano. Grafica gommosa: toon, colori pieni.
// 🦸 Eroi nascosti (pezzo 1): ognuno sta dietro un mattone scelto in costruzione, su un pianerottolo nel muro di mezzo.
// Quelli di Muja sono invisibili finché il mattone davanti non salta (o vengono colpiti, o cadono). Sparano anche da dentro.
// DA FARE (vedi idee/castei.md): pezzi 2-5 (castello vero, monete, tanti eroi, sfide).
import * as THREE from '../lib/three.module.min.js';
import * as CANNON from '../lib/cannon-es.min.js';
import { EROI, eroe, ROWS, COLS, suono, HP_BLOCCO } from './castei.js?v=184';
import { eroe3d } from './castei-eroi3d.js?v=184';

const DIST = 17, DEPTH = 3, TURNO = 23, G = 18;
const ARMI = { // ogni eroe porta la sua arma; il cannone c'è sempre
  cannone: { nome: 'Palla', ico: '⚫', v: 27, r: 0.34, massa: 7, boom: 1.4, forza: 7, danno: 30, cd: 0, pot: 4.5 },
  mula: { nome: 'Fionda ×3', ico: '🪃', v: 29, r: 0.22, massa: 3, boom: 1.0, forza: 3.5, danno: 16, cd: 1, tre: true, pot: 2.2 },
  barista: { nome: 'Caffè', ico: '☕', v: 26, r: 0.3, massa: 4, boom: 1.6, forza: 4, danno: 22, cd: 2, scotta: true, pot: 2.5, legno: 4 },
  gabbian: { nome: 'Gabbian', ico: '🐦', v: 24, r: 0.35, massa: 5, boom: 1.8, forza: 8, danno: 32, cd: 2, dritto: true, pot: 4.5 },
  portual: { nome: 'Barile', ico: '💣', v: 25, r: 0.45, massa: 7, boom: 2.6, forza: 13, danno: 45, cd: 3, pot: 8 },
  marinaio: { nome: 'Ancora', ico: '⚓', v: 27, r: 0.42, massa: 26, boom: 0.6, forza: 2, danno: 40, cd: 3, pot: 3 },
  vecio: { nome: 'Bora!', ico: '🌬️', cd: 4, potere: 'bora' },
  // 🛒 pezzo 4
  pescador: { nome: 'Rete', ico: '🎣', v: 26, r: 0.32, massa: 3, boom: 0.9, forza: 3, danno: 12, cd: 2, pot: 1.5, rete: 3.4 },
  nona: { nome: 'Ripara', ico: '🍰', cd: 4, potere: 'ripara' },
  tranvier: { nome: 'Tram', ico: '🚋', v: 20, r: 0.5, massa: 20, boom: 1.4, forza: 10, danno: 34, cd: 3, pot: 5.5, tram: true },
  // 🗡️ seconde armi (si comprano in Bottega) e armi dei medievali. eroe = chi la usa; n = quanti colpi insieme; perfora = attraversa i muri
  banane: { eroe: 'portual', nome: 'Cassa de banane', ico: '🍌', v: 25, r: 0.36, massa: 5, boom: 1.6, forza: 8, danno: 26, cd: 3, pot: 5, n: 3, spread: 0.07, mesh: 'portual' },
  fionda_oro: { eroe: 'mula', nome: 'Fionda d\'oro', ico: '✨', v: 30, r: 0.22, massa: 3, boom: 1.0, forza: 3.5, danno: 18, cd: 1, pot: 2.6, n: 5, spread: 0.045, mesh: 'mula' },
  moka: { eroe: 'barista', nome: 'Moka bollente', ico: '🫖', v: 25, r: 0.34, massa: 5, boom: 2.3, forza: 5, danno: 24, cd: 2, scotta: true, pot: 2.5, legno: 7, mesh: 'barista' },
  arpione: { eroe: 'marinaio', nome: 'Arpione', ico: '🔱', v: 29, r: 0.3, massa: 26, boom: 0.6, forza: 2, danno: 45, cd: 3, pot: 6, perfora: { n: 7, ferro: true }, mesh: 'marinaio' },
  stormo: { eroe: 'gabbian', nome: 'Stormo', ico: '🐦‍⬛', v: 24, r: 0.3, massa: 4, boom: 1.4, forza: 6, danno: 26, cd: 3, dritto: true, pot: 3.5, n: 3, spread: 0.08, mesh: 'gabbian' },
  bora_scura: { eroe: 'vecio', nome: 'Bora scura', ico: '🌪️', cd: 5, potere: 'bora', forte: true },
  rete_grande: { eroe: 'pescador', nome: 'Rete grande', ico: '🕸️', v: 26, r: 0.38, massa: 4, boom: 1.3, forza: 4, danno: 16, cd: 2, pot: 2.5, rete: 5.5, mesh: 'pescador' },
  pranzo: { eroe: 'nona', nome: 'Pranzo dela domenica', ico: '🍝', cd: 5, potere: 'ripara', forte: true },
  tram_doppio: { eroe: 'tranvier', nome: 'Tram doppio', ico: '🚃', v: 20, r: 0.5, massa: 20, boom: 1.4, forza: 10, danno: 34, cd: 4, pot: 5.5, tram: true, n: 2, spread: 0.09, mesh: 'tranvier' },
  lancia: { eroe: 'cavaliere', nome: 'Lancia', ico: '🗡️', v: 32, r: 0.24, massa: 16, boom: 0.5, forza: 2, danno: 40, cd: 2, pot: 4, perfora: { n: 4, ferro: false }, mesh: 'lancia' },
  lancia_ferro: { eroe: 'cavaliere', nome: 'Lancia de fero', ico: '⚔️', v: 32, r: 0.26, massa: 20, boom: 0.5, forza: 2, danno: 45, cd: 3, pot: 7, perfora: { n: 5, ferro: true }, mesh: 'lancia' },
  ascia: { eroe: 'barbaro', nome: 'Ascia', ico: '🪓', v: 26, r: 0.34, massa: 9, boom: 0.95, forza: 9, danno: 50, cd: 2, pot: 9, mesh: 'ascia' },
  ascia_doppia: { eroe: 'barbaro', nome: 'Due asce', ico: '🪓', v: 26, r: 0.34, massa: 9, boom: 0.95, forza: 9, danno: 45, cd: 3, pot: 8, n: 2, spread: 0.06, mesh: 'ascia' },
  fuoco: { eroe: 'maga', nome: 'Palla de fogo', ico: '🔥', v: 24, r: 0.42, massa: 4, boom: 2.4, forza: 6, danno: 30, cd: 3, scotta: true, pot: 3, legno: 7, mesh: 'fuoco' },
  meteora: { eroe: 'maga', nome: 'Meteora', ico: '☄️', v: 24, r: 0.6, massa: 10, boom: 3.2, forza: 14, danno: 45, cd: 4, pot: 6, scotta: true, mesh: 'fuoco' },
  pugnali: { eroe: 'ladro', nome: 'Pugnali', ico: '🔪', v: 33, r: 0.16, massa: 2, boom: 0.7, forza: 2, danno: 32, cd: 1, pot: 1.2, n: 5, spread: 0.04, mesh: 'lancia' },
  fumogena: { eroe: 'ladro', nome: 'Fumogena', ico: '💨', v: 25, r: 0.32, massa: 3, boom: 1.2, forza: 3, danno: 10, cd: 2, pot: 1, rete: 7, mesh: 'pescador' },
};
const INK = '#2a1a3a';

// duello (pezzo 3): { id, sb, me, io: 'a'|'b', nome: avversario, squadra: eroi suoi, riga: la partita dal server }.
// Chi tira simula il colpo e manda il risultato finale (colpo.dopo); l'altro guarda l'animazione e poi si allinea a quello.
export function battaglia3d({ root, h, squadra, schema, pos, muja, D, onFine, duello = null, livelli = [{}, {}], armi: scelte = [{}, {}], squadraMuja = null }) {
  // l'arma che ogni eroe porta (la sceglie il giocatore; se no quella base) e di chi è un'arma
  const armaDi = (t, e) => (scelte[t]?.[e.id] && ARMI[scelte[t][e.id]] ? scelte[t][e.id] : BASE[e.id] || e.id), eroeDi = (w) => ARMI[w]?.eroe || w;
  // livelli degli eroi (1-5): +10 di vita e +12% di danno per livello
  const lvDi = (t, id) => Math.max(1, Math.min(5, +(livelli[t]?.[id]) || 1)), forzaDi = (t, id) => 1 + 0.12 * (lvDi(t, id) - 1);
  const NOME = duello ? duello.nome : 'Muja';
  const loro = duello ? duello.squadra : (squadraMuja || MUJA);
  // numeri a caso "con il seme": sui due telefoni lo stesso tiro fa (quasi) lo stesso danno
  let rnd = Math.random;
  const seme = (t) => { let x = 2166136261; for (const ch of `${duello?.id || 'bot'}:${t}`) x = Math.imul(x ^ ch.charCodeAt(0), 16777619); return x >>> 0; };
  const rng = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let vivo = true;
  // ── scena
  const campo = h('div', { class: 'c3-campo' });
  const hud = h('div', { class: 'c3-hud' }), lato = h('div', { class: 'c3-lato' }), armi = h('div', { class: 'c3-armi' });
  const fuoco = h('button', { class: 'c3-fuoco' }, '🔥 FUOCO!'), avviso = h('div', { class: 'c3-avviso' });
  const tavolino = h('button', { class: 'c3-fuoco c3-tavolino', style: 'display:none', onclick: async () => { const { error } = await duello.sb.rpc('castei_chiudi', { p_id: duello.id, p_tavolino: true }); if (error) D.toast(D.errMsg(error)); else finisciDuello(true); } }, '🏆 Non risponde: vinci a tavolino');
  const esci = h('button', { class: 'cs-x c3-esci', onclick: async () => { if (finita || await D.askConfirm('🏳️ Vuoi lasciare la battaglia?', duello ? 'Se esci ti arrendi e vince l\'altro.' : 'Muja vincerà a tavolino.', 'Sì, esco')) { if (duello && !finita) duello.sb.rpc('castei_chiudi', { p_id: duello.id }); chiudi(); } } }, '✕');
  root.replaceChildren(campo, hud, lato, armi, fuoco, tavolino, avviso, esci);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  campo.append(renderer.domElement);
  const scena = new THREE.Scene(); scena.fog = new THREE.Fog(0xbfe6ff, 45, 110);
  const cam = new THREE.PerspectiveCamera(55, 1, 0.1, 300);
  const misura = () => { const r = campo.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%'; cam.aspect = r.width / r.height; cam.fov = r.width < r.height ? 62 : 50; cam.updateProjectionMatrix(); };
  // cielo a gradiente
  { const g = new THREE.SphereGeometry(200, 24, 12), m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {},
      vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
      fragmentShader: 'varying vec3 p; void main(){ float t = clamp(p.y/120.,0.,1.); gl_FragColor = vec4(mix(vec3(.75,.9,1.), vec3(.25,.6,.98), t),1.); }' });
    scena.add(new THREE.Mesh(g, m)); }
  const toonGrad = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 1; const x = c.getContext('2d'); ['#6a6a6a', '#a8a8a8', '#e0e0e0', '#ffffff'].forEach((col, i) => { x.fillStyle = col; x.fillRect(i, 0, 1, 1); }); const t = new THREE.CanvasTexture(c); t.minFilter = t.magFilter = THREE.NearestFilter; return t; })();
  const toon = (col, extra = {}) => new THREE.MeshToonMaterial({ color: col, gradientMap: toonGrad, ...extra });
  scena.add(new THREE.HemisphereLight(0xffffff, 0x9bbf7a, 1.9));
  const sole = new THREE.DirectionalLight(0xfff2d6, 1.9); sole.position.set(-16, 30, 2); sole.castShadow = true;
  sole.shadow.mapSize.set(1024, 1024); Object.assign(sole.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 80 }); sole.shadow.bias = -0.0015; scena.add(sole);
  // terreno: prato, sentiero di sabbia, mare ai lati, colline del Carso
  const prato = new THREE.Mesh(new THREE.CircleGeometry(70, 48), toon(0x6fcf5a)); prato.rotation.x = -Math.PI / 2; prato.receiveShadow = true; scena.add(prato);
  const sentiero = new THREE.Mesh(new THREE.PlaneGeometry(6, DIST * 2 + 6), toon(0xf2d49b)); sentiero.rotation.x = -Math.PI / 2; sentiero.position.y = 0.01; sentiero.receiveShadow = true; scena.add(sentiero);
  const mare = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), toon(0x3aa6e8)); mare.rotation.x = -Math.PI / 2; mare.position.y = -0.05; scena.add(mare);
  prato.scale.set(0.42, 1, 1); // striscia di terra lunga tra i due castelli, mare a destra e sinistra
  for (let i = 0; i < 9; i++) { const k = new THREE.Mesh(new THREE.ConeGeometry(8 + Math.random() * 6, 7 + Math.random() * 7, 6), toon(i % 2 ? 0x7f9c6b : 0x8fae74, { flatShading: true })); const a = (i / 9) * Math.PI * 2; k.position.set(Math.cos(a) * 60, 2, Math.sin(a) * 60); scena.add(k); }
  // Faro della Vittoria su uno scoglio a sinistra
  { const f = new THREE.Group(); const fusto = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.3, 11, 10), toon(0xf1ead8)); fusto.position.y = 5.5;
    const lanterna = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.4, 10), toon(0xffd23f, { emissive: 0x553300 })); lanterna.position.y = 11.7;
    const cupola = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), toon(0x6b8f71)); cupola.position.y = 12.4;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3, 4, 2, 8), toon(0x9aa3a8, { flatShading: true })); base.position.y = 0.5;
    f.add(fusto, lanterna, cupola, base); f.position.set(-15, 0, -3); scena.add(f); }
  // nuvole gommose
  const nuvole = [];
  for (let i = 0; i < 7; i++) { const n = new THREE.Group(); for (let j = 0; j < 4; j++) { const s = new THREE.Mesh(new THREE.SphereGeometry(2 + Math.random() * 1.5, 10, 8), toon(0xffffff)); s.position.set(j * 2.4 - 3.6, Math.random() * 1.2, Math.random()); n.add(s); } n.position.set(-40 + Math.random() * 80, 18 + Math.random() * 8, -50 - Math.random() * 30); scena.add(n); nuvole.push(n); }

  // ── fisica
  const mondo = new CANNON.World({ gravity: new CANNON.Vec3(0, -G, 0) });
  mondo.allowSleep = true; mondo.broadphase = new CANNON.SAPBroadphase(mondo); mondo.solver.iterations = 12;
  mondo.defaultContactMaterial.friction = 0.55; mondo.defaultContactMaterial.restitution = 0.02;
  mondo.addEventListener('preStep', () => { for (const c of colpi) if (!c.morto && c.body.type !== CANNON.Body.KINEMATIC) c.body.applyForce(new CANNON.Vec3(vento * 1.2 * c.a.massa / 10, 0, 0), c.body.position); });
  const suolo = new CANNON.Body({ mass: 0, shape: new CANNON.Plane() }); suolo.quaternion.setFromEuler(-Math.PI / 2, 0, 0); mondo.addBody(suolo);

  // ── i castelli: muro davanti dallo schema, muri dei lati e di dietro, pavimenti; ogni mattone è un corpo
  const geoM = new THREE.BoxGeometry(1, 1, 1);
  const PAL = [{ S: [0xf4eee2, 0xd9d0bf], W: [0xd98a46, 0xb56d33], F: [0x9fb0c4, 0x8798ad] }, { S: [0xf5d9a0, 0xe0bb7a], W: [0xc9773a, 0xa85f2c], F: [0x98a6b6, 0x7f8ea0] }];
  const mattoni = [];
  function castello(team, sc, posE) {
    const eroeQui = (c, r) => posE.some((p) => p.c === c && p.r === r), sotto = (c, r) => posE.some((p) => p.c === c && p.r === r - 1);
    const zc = team === 0 ? DIST : -DIST, dz = team === 0 ? -1 : 1; // la faccia guarda il nemico
    const celle = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const y = ROWS - 1 - r + 0.5, x = (team === 0 ? COLS - 1 - c : c) - (COLS - 1) / 2, ch = sc[r][c];
      const piena = sc[r].replace(/[^SWF]/g, '').length === COLS; // riga piena = pavimento
      for (let k = 0; k < DEPTH; k++) {
        const z = zc + dz * (1 - k); let t = null;
        if (k === 0) t = ch === 'S' || ch === 'W' || ch === 'F' ? ch : null; // davanti: come l'hai costruito
        else if (k === DEPTH - 1) t = r === 0 ? (c % 2 === 0 ? 'S' : null) : 'S'; // dietro
        else if (eroeQui(c, r)) t = null; // la nicchia dell'eroe (anche nei muri dei lati)
        else if (c === 0 || c === COLS - 1) t = r === 0 ? null : 'S'; // lati
        else if (sotto(c, r)) t = 'S'; // il pianerottolo dove sta in piedi
        else if (piena && r > 0) t = 'S'; // pavimenti interni
        if (t) celle.push({ x, y, z, t, k });
      }
    }
    for (const b of celle) {
      // i mattoni stanno fermi (statici) finché non vengono colpiti o restano senza appoggio: così il castello non "si siede" da solo
      const body = new CANNON.Body({ mass: 0, type: CANNON.Body.STATIC, shape: new CANNON.Box(new CANNON.Vec3(0.495, 0.495, 0.495)), position: new CANNON.Vec3(b.x, b.y, b.z), allowSleep: true, sleepSpeedLimit: 0.35, sleepTimeLimit: 0.4, linearDamping: 0.08, angularDamping: 0.3 });
      mondo.addBody(body);
      const mm = { team, body, t: b.t, massa: { W: 2, S: 3, F: 5 }[b.t], hp: HP_BLOCCO[b.t], max: HP_BLOCCO[b.t], fronte: b.k === 0, libero: false, g: `${Math.round(b.x + 3.5)},${Math.round(b.y - 0.5)},${b.k}`, x0: b.x, y0: b.y, z0: b.z, col: new THREE.Color(PAL[team][b.t][Math.random() < 0.5 ? 0 : 1]).offsetHSL(0, 0, (Math.random() - 0.5) * 0.05) };
      body.brick = mm; mattoni.push(mm);
    }
    const stanze = posE.map((p) => ({ c: p.c, r: p.r }));
    return { team, zc, dz, stanze, tot: mattoni.filter((m) => m.team === team).length };
  }
  const castelli = [castello(0, schema, pos), castello(1, muja.sc, muja.pos)];
  // mattoni disegnati con l'instancing (uno per materiale)
  // la faccia di ogni mattone: due file di pietre con la calce e il bordo scuro gommoso (il colore lo dà l'istanza)
  const texM = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 128);
    const pietra = (px, py, w, hh) => { const g = x.createLinearGradient(0, py, 0, py + hh); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#e4e0da'); x.fillStyle = g; x.beginPath(); x.roundRect(px + 3, py + 3, w - 6, hh - 6, 9); x.fill(); x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.roundRect(px + 9, py + 7, w - 22, 6, 3); x.fill(); };
    x.fillStyle = '#b9b2a8'; x.fillRect(0, 0, 128, 128);
    pietra(0, 0, 76, 64); pietra(76, 0, 52, 64); pietra(0, 64, 44, 64); pietra(44, 64, 84, 64);
    x.strokeStyle = '#2a1a3a'; x.lineWidth = 7; x.strokeRect(3.5, 3.5, 121, 121);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; })();
  const inst = new THREE.InstancedMesh(geoM, toon(0xffffff, { map: texM }), mattoni.length); inst.castShadow = inst.receiveShadow = true;
  mattoni.forEach((m, i) => { m.i = i; inst.setColorAt(i, m.col); }); scena.add(inst);
  // un mattone colpito ma ancora in piedi si scurisce (più è rovinato, più è scuro) e trema un attimo
  const tmpC = new THREE.Color();
  function ammacca(m) { inst.setColorAt(m.i, tmpC.copy(m.col).multiplyScalar(0.5 + 0.5 * Math.max(0, m.hp) / m.max)); inst.instanceColor.needsUpdate = true; m.trema = 0.25; }
  // danno a un mattone: se finisce la vita si stacca e vola, sennò resta su ammaccato. Ritorna true se si è staccato.
  function colpisci(m, d, imp) { if (m.libero) return true; m.hp -= d; if (m.hp <= 0) { stacca(m, imp); return true; } ammacca(m); if (m.t === 'F') suono.tac?.(); return false; }
  // bordini scuri gommosi sui mattoni (un cubo un filo più grande, nero, solo il retro)

  // tetti a punta e stendardi (decorazioni che cadono via se il mattone sotto si muove)
  const deco = [];
  for (const k of castelli) {
    const tetto = k.team === 0 ? 0xe5484d : 0x3fa34d, sten = k.team === 0 ? 0xe63946 : 0xffc93c;
    for (const sx of [-(COLS - 1) / 2, (COLS - 1) / 2]) {
      const sotto = mattoni.find((m) => m.team === k.team && m.x0 === sx && m.y0 === ROWS - 0.5 && Math.abs(m.z0 - (k.zc + k.dz)) < 0.1) || mattoni.find((m) => m.team === k.team && m.x0 === sx && m.y0 === ROWS - 1.5 && Math.abs(m.z0 - (k.zc + k.dz)) < 0.1);
      const cono = new THREE.Mesh(new THREE.ConeGeometry(1.15, 2.6, 8), toon(tetto, { flatShading: true })); cono.castShadow = true; scena.add(cono);
      deco.push({ mesh: cono, m: sotto, dy: 1.75 });
    }
    // stendardi appesi sul davanti
    for (const sx of [-0.5, 0.5]) {
      const tela = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 2), toon(sten, { side: THREE.DoubleSide, map: stemma(k.team, duello ? NOME : null) })); scena.add(tela);
      const m = mattoni.find((b) => b.team === k.team && Math.abs(b.x0 - sx) < 0.1 && b.y0 === ROWS - 1.5 && Math.abs(b.z0 - (k.zc + k.dz)) < 0.1);
      deco.push({ mesh: tela, m, dy: -0.55, dz: k.dz * 0.52, faccia: k.team === 0 ? Math.PI : 0 });
    }
  }
  // ── gli eroi: cartoncini disegnati (gli stessi personaggini delle carte) che stanno in piedi nelle stanze
  for (const d of deco) if (!d.m) d.mesh.visible = false;
  const eroi = [];
  castelli.forEach((k) => k.stanze.forEach((st, i) => {
    const id = k.team === 0 ? squadra[i] : loro[i];
    const x = (k.team === 0 ? COLS - 1 - st.c : st.c) - (COLS - 1) / 2, y = ROWS - 1 - st.r, z = k.zc; // y = i piedi, in fondo alla cella
    const body = new CANNON.Body({ mass: 1.2, shape: new CANNON.Box(new CANNON.Vec3(0.3, 0.42, 0.3)), position: new CANNON.Vec3(x, y + 0.44, z), allowSleep: true, linearDamping: 0.3, angularDamping: 0.6 });
    mondo.addBody(body); body.sleep();
    const tex = [spriteEroe(id, k.team, false), spriteEroe(id, k.team, true)];
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex[0], transparent: true })); sp.scale.set(0.95, 1.2, 1); sp.center.set(0.5, 0.06); scena.add(sp);
    // il mattone del muro davanti che lo copre: finché c'è ed è fermo, l'eroe di Muja non si vede
    const davanti = mattoni.find((m) => m.team === k.team && Math.abs(m.x0 - x) < 0.1 && Math.abs(m.y0 - (y + 0.5)) < 0.1 && Math.abs(m.z0 - (k.zc + k.dz)) < 0.1) || null;
    const vita = 100 + 10 * (lvDi(k.team, id) - 1);
    const e = { team: k.team, id, body, sp, tex, hp: vita, max: vita, ko: false, y0: y, x0: x, cd: 0, scotta: 0, davanti, nascosto: k.team === 1 };
    e.copertoPerMuja = () => !e.svelato && !!e.davanti && !e.davanti.libero && Math.abs(e.body.position.y - (e.y0 + 0.44)) < 0.4;
    sp.visible = !e.nascosto;
    // 🧸 il personaggio 3D (kit3d, Kenney Mini Characters): finché non è caricato resta il cartoncino disegnato
    const p3 = eroe3d(id, { altezza: 1.15 });
    if (p3) p3.then((m) => { if (!vivo) return; e.mod = m; m.oggetto.rotation.y = k.team === 0 ? Math.PI : 0; scena.add(m.oggetto); sp.visible = false; vedi(e); if (e.ko) m.anima('die', { loop: false }); }).catch(() => {});
    body.addEventListener('collide', (ev) => { const v = Math.abs(ev.contact.getImpactVelocityAlongNormal()); if (v > 7 && !e.ko) ferisci(e, Math.round((v - 6) * 4)); });
    eroi.push(e);
  }));
  function vedi(e) { if (e.mod) { e.mod.oggetto.visible = !e.nascosto; e.sp.visible = false; } else e.sp.visible = !e.nascosto; }
  // un eroe nascosto viene fuori: il muro davanti è saltato, l'hanno colpito o è caduto
  function scopri(e, perche) {
    if (!e.nascosto) return; e.nascosto = false; vedi(e);
    if (e.team === 1) { mostra(`👀 Trovato ${EROI[e.id].nome}!`); suono.tac?.(); }
  }
  // ── il cannone in primo piano (attaccato alla telecamera)
  const cannone = new THREE.Group();
  { const canna = new THREE.Mesh(new THREE.CylinderGeometry(0.33, 0.45, 2.4, 14), toon(0x30323d)); canna.rotation.x = Math.PI / 2; canna.position.z = -1.1;
    const bocca = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.1, 8, 16), toon(0x1d1e26)); bocca.position.z = -2.3;
    const ruote = [-0.6, 0.6].map((x) => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.18, 12), toon(0x8b5a2b)); r.rotation.z = Math.PI / 2; r.position.set(x, -0.45, -0.4); return r; });
    const carro = new THREE.Mesh(new THREE.BoxGeometry(1, 0.35, 1.6), toon(0xa0662f)); carro.position.set(0, -0.35, -0.5);
    cannone.add(canna, bocca, ...ruote, carro); }
  scena.add(cam); cam.add(cannone); cannone.position.set(0.95, -1.15, -1.6);

  // ── stato della partita
  let turno = 0, tocca = 0, tempo = TURNO, fase = 'mira', yaw = 0, pitch = 0.32, arma = 'cannone', vento = 0, finita = false;
  let ultimoColpo = null, colpi = [], fx = [], segui = null, attesa = 0, camT = { p: new THREE.Vector3(), l: new THREE.Vector3() };
  const cd = { 0: {}, 1: {} };
  function nuovoVento() { const r = duello ? rng(seme('vento' + turno))() : Math.random(); vento = Math.round((r * 2 - 1) * 8) / 2; if (duello && duello.io === 'b') vento = -vento; }
  nuovoVento();
  // posizione del cannone di chi tira
  const cannoneDi = (t) => new THREE.Vector3(0, 1.6, t === 0 ? DIST - 4.2 : -DIST + 4.2);
  const versoDi = (t) => (t === 0 ? -1 : 1);
  function direzione(t, yw, pt) { const s = versoDi(t); return new THREE.Vector3(s * Math.sin(yw) * Math.cos(pt), Math.sin(pt), s * Math.cos(yw) * Math.cos(pt)); }

  // ── HUD
  // la percentuale conta il muro davanti (quello che si vede e si costruisce), non i muri dei lati e di dietro
  const percento = (t) => { const f = mattoni.filter((m) => m.team === t && m.fronte); return Math.round((f.filter((m) => !m.libero).length / Math.max(1, f.length)) * 100); };
  const ritr = new Map();
  function disegnaHud() {
    const riga = (t) => eroi.filter((e) => e.team === t).map((e) => { if (e.nascosto) return h('div', { class: 'c3-mini nascosto' }, h('b', {}, '❓'), h('i', { style: '--v:100%' })); if (!ritr.has(e)) ritr.set(e, miniRitratto(e.id, e.team)); const c = ritr.get(e); c.classList.toggle('ko', e.ko); return h('div', { class: 'c3-mini' }, c, h('i', { style: `--v:${Math.max(0, Math.round(e.hp / e.max * 100))}%` })); });
    hud.replaceChildren(
      h('div', { class: 'c3-vs' },
        h('div', { class: 'c3-lato0' }, h('b', {}, `${percento(0)}%`), h('span', {}, 'San Giusto')),
        h('div', { class: 'c3-vsmid' }, h('b', {}, 'VS'), h('small', {}, `Turno ${Math.floor(turno / 2) + 1}`), h('span', { class: 'c3-tempo' + (tempo < 6 ? ' poco' : '') }, fase === 'mira' && tocca === 0 ? String(Math.ceil(tempo)) : tocca === 1 ? `${NOME}…` : '…')),
        h('div', { class: 'c3-lato1' }, h('span', {}, NOME), h('b', {}, `${percento(1)}%`))),
      h('div', { class: 'c3-eroi' }, h('div', {}, ...riga(0)), h('div', {}, ...riga(1))));
    lato.replaceChildren(h('small', {}, 'BORA'), h('div', { class: 'c3-freccia', style: `transform: scaleX(${vento >= 0 ? 1 : -1})` }, vento === 0 ? '🍃' : '➜'), h('b', {}, Math.abs(vento).toFixed(1)),
      h('small', { style: 'margin-top:10px' }, 'ALZO'), h('b', {}, `${Math.round(pitch * 180 / Math.PI)}°`));
    const mie = [['cannone', null], ...eroi.filter((e) => e.team === 0).map((e) => [armaDi(0, e), e])];
    const chiave = mie.map(([id, e]) => id + (cd[0][id] || 0) + (e?.ko ? 'k' : '')).join() + arma + tocca + fase;
    if (chiave !== armi._k) { armi._k = chiave; armi.replaceChildren(...mie.map(([id, e]) => { const a = ARMI[id], resta = cd[0][id] || 0, no = (e && e.ko) || resta > 0;
      return h('button', { class: 'c3-arma' + (arma === id ? ' on' : '') + (no ? ' no' : ''), onclick: () => { if (no || tocca !== 0 || fase !== 'mira') return; if (a.potere) return spara(0, id); arma = id; disegnaHud(); } },
        e ? miniRitratto(e.id, 0) : h('span', { class: 'c3-palla' }, '⚫'), e && lvDi(0, e.id) > 1 ? h('i', { class: 'c3-lv' }, `Lv${lvDi(0, e.id)}`) : '', h('small', {}, a.nome), resta ? h('em', {}, String(resta)) : '');
    })); }
    fuoco.style.display = tocca === 0 && fase === 'mira' && !finita ? '' : 'none';
  }
  let hudT = 0;

  // ── mira col dito: destra/sinistra gira, su/giù alza il cannone
  let tocco = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { if (tocca !== 0 || fase !== 'mira') return; tocco = { x: e.clientX, y: e.clientY, yaw, pitch }; renderer.domElement.setPointerCapture(e.pointerId); suono.tac?.(); });
  renderer.domElement.addEventListener('pointermove', (e) => { if (!tocco) return; yaw = Math.max(-0.45, Math.min(0.45, tocco.yaw - (e.clientX - tocco.x) * 0.0022)); pitch = Math.max(0.02, Math.min(1.0, tocco.pitch + (tocco.y - e.clientY) * 0.0028)); });
  renderer.domElement.addEventListener('pointerup', () => { tocco = null; });
  fuoco.onclick = () => { if (tocca === 0 && fase === 'mira') spara(0, arma); };

  // ── sparare
  function spara(t, id, yw = yaw, pt = pitch) {
    const a = ARMI[id]; if (!a) return;
    rnd = rng(seme(turno)); ultimoColpo = { arma: id, yaw: yw, pitch: pt };
    { const chi = eroi.find((x) => x.team === t && x.id === eroeDi(id) && !x.ko); if (chi?.mod) { chi.mod.anima(a.potere ? 'emote-yes' : 'attack-melee-right', { loop: false }); setTimeout(() => { if (!chi.ko) chi.mod?.anima('idle'); }, 900); } }
    if (id !== 'cannone') { cd[t][id] = a.cd + 1; if (t === 0) arma = 'cannone'; }
    fase = 'volo'; tocco = null; suono.tiro?.(); if (t === 0) cannone.position.z += 0.5;
    if (a.potere === 'ripara') { // 🍰 la Nona: sistema i mattoni rovinati del suo castello e cura gli eroi
      const quanti = (a.forte ? 18 : 6) + 2 * lvDi(t, eroeDi(id)), rotti = mattoni.filter((m) => m.team === t && !m.libero && m.hp < m.max).sort((x, y) => x.hp / x.max - y.hp / y.max).slice(0, quanti);
      for (const m of rotti) { m.hp = m.max; inst.setColorAt(m.i, m.col); m.trema = 0.3; } inst.instanceColor.needsUpdate = true;
      for (const e of eroi) if (e.team === t && !e.ko) { const c0 = e.hp; e.hp = Math.min(e.max, e.hp + (a.forte ? 35 : 15) + 5 * lvDi(t, eroeDi(id))); if (e.hp > c0) numero(e.body.position, `+${e.hp - c0}`); }
      suono.vinci?.(); segui = null; attesa = 2.2; mostra(t === 0 ? `🍰 La Nona sistema el castel! (${rotti.length} mattoni)` : `🍰 La Nona de ${NOME} sistema el castel`); return;
    }
    if (a.potere) { // 🌬️ la Bora spinge via i merli in cima al castello nemico
      suono.bora?.(); const nemico = 1 - t, dir = versoDi(t);
      mattoni.filter((m) => m.team === nemico && m.body.position.y > ROWS - (a.forte ? 5.2 : 3.2)).forEach((m) => { if (!m.libero && !colpisci(m, a.forte ? 3 : 2)) return; m.body.wakeUp(); m.body.applyImpulse(new CANNON.Vec3((rnd() - 0.5) * 2, 2 + rnd() * 2, dir * (5 + rnd() * 4)), m.body.position); });
      crolli(nemico);
      for (let i = 0; i < 60; i++) fx.push(fxVento(castelli[nemico].zc, dir));
      segui = null; attesa = 2.8; mostra('🌬️ Raffica di Bora!'); return;
    }
    const da = cannoneDi(t), dirv = direzione(t, yw, pt);
    const n = a.n || (a.tre ? 3 : 1);
    for (let k = 0; k < n; k++) {
      const d = dirv.clone(); if (n > 1) d.applyAxisAngle(new THREE.Vector3(0, 1, 0), (k - (n - 1) / 2) * (a.spread || 0.05));
      const body = new CANNON.Body({ mass: a.massa, shape: new CANNON.Sphere(a.r), position: new CANNON.Vec3(da.x + d.x * 2.2, da.y + d.y * 2.2, da.z + d.z * 2.2), linearDamping: 0.01 });
      body.velocity.set(d.x * a.v, d.y * a.v, d.z * a.v);
      if (a.tram) { body.type = CANNON.Body.KINEMATIC; body.position.y = 0.75; const l = Math.hypot(d.x, d.z) || 1; body.velocity.set(d.x / l * a.v, 0, d.z / l * a.v); }
      else if (a.dritto) { body.type = CANNON.Body.KINEMATIC; body.velocity.set(d.x * a.v, Math.max(-2, d.y * a.v * 0.3), d.z * a.v); }
      mondo.addBody(body);
      const mesh = meshColpo(a.mesh || id, a.r); scena.add(mesh);
      const c = { t, id, a, body, mesh, vita: 0, morto: false, forza: forzaDi(t, eroeDi(id)) };
      body.addEventListener('collide', (ev) => { if (c.morto || c.vita < 0.05) return; if (a.perfora) { const m = ev.body.brick; if (m && !m.libero && (c.buchi || 0) < a.perfora.n) { c.buchi = (c.buchi || 0) + 1; const v = body.velocity; if (!colpisci(m, m.t === 'F' && !a.perfora.ferro ? 2 : a.pot * (c.forza || 1), new CANNON.Vec3(v.x * 0.6, 1, v.z * 0.6))) { c.buchi = 99; body.velocity.scale(0.2, body.velocity); } suono.tac?.(); scossa += 0.12; crolli(m.team); } return; } c.scoppia = true; });
      colpi.push(c);
    }
    segui = colpi[colpi.length - 1]; attesa = 0;
  }
  // un mattone si stacca: diventa un corpo libero che vola e cade
  function stacca(m, imp) {
    if (m.libero) return; m.libero = true; const b = m.body;
    b.type = CANNON.Body.DYNAMIC; b.mass = m.massa; b.updateMassProperties(); b.wakeUp(); if (imp) b.applyImpulse(imp, b.position);
  }
  // i mattoni fermi che non toccano più terra (passando per altri mattoni fermi) crollano
  function crolli(team) {
    const fermi = new Map(); for (const m of mattoni) if (m.team === team && !m.libero) fermi.set(m.g, m);
    const ok = new Set(), coda = [];
    for (const [g, m] of fermi) if (g.split(',')[1] === '0') { ok.add(g); coda.push(g); }
    while (coda.length) { const [x, y, z] = coda.pop().split(',').map(Number);
      for (const [dx, dy, dz] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const k = `${x + dx},${y + dy},${z + dz}`; if (fermi.has(k) && !ok.has(k)) { ok.add(k); coda.push(k); } } }
    for (const [g, m] of fermi) if (!ok.has(g)) stacca(m, new CANNON.Vec3((rnd() - 0.5) * 2, 0, (rnd() - 0.5) * 2));
    for (const e of eroi) if (!e.ko && e.team === team) e.body.wakeUp();
  }
  function esplodi(c, pos, perc = 1) {
    const a = c.a, R = a.boom * perc, p = new THREE.Vector3(pos.x, pos.y, pos.z);
    for (const m of mattoni) { const d = m.body.position.distanceTo(pos);
      if (d < R + 0.55) { const dir = new CANNON.Vec3(m.body.position.x - pos.x, m.body.position.y - pos.y + 0.5, m.body.position.z - pos.z); dir.normalize(); const f = a.forza * m.massa * 0.5 * (1 - d / (R + 0.9)) * (0.7 + rnd() * 0.6);
        const dan = Math.max(1, Math.round(((m.t === 'W' && a.legno) || a.pot || 3) * (c.forza || 1) * perc * (1 - 0.6 * d / (R + 0.55)) * (0.85 + rnd() * 0.3))); // nel centro fa tutto il danno, ai bordi meno
        if (m.libero) stacca(m, dir.scale(f * 0.5)); else colpisci(m, dan, dir.scale(f)); }
      else if (m.libero && d < R + 2) m.body.wakeUp(); }
    crolli(0); crolli(1);
    if (a.rete) { let presi = 0; for (const e of eroi) if (e.team !== c.t && !e.ko && e.body.position.distanceTo(pos) < a.rete + 0.4 * lvDi(c.t, eroeDi(c.id))) { if (e.nascosto) presi++; scopri(e); e.svelato = true; } mostra(presi ? `🎣 Nella rete: ${presi} ${presi > 1 ? 'eroi' : 'eroe'}!` : '🎣 Rete vuota…'); }
    for (const e of eroi) { if (e.ko) continue; const d = e.body.position.distanceTo(pos); if (d < R + 1) { ferisci(e, Math.round(a.danno * (c.forza || 1) * (1 - d / (R + 1.2)))); e.body.wakeUp(); const dir = new CANNON.Vec3(e.body.position.x - pos.x, 0.6, e.body.position.z - pos.z); dir.normalize(); e.body.applyImpulse(dir.scale(a.forza * 0.25), e.body.position); }
      if (a.scotta && d < R + 1.5) e.scotta = 2; }
    suono.boom?.(Math.min(1.4, R / 1.6)); scossa = Math.min(0.6, scossa + R * 0.12);
    fx.push(fxLampo(p, R)); for (let i = 0; i < 14 + R * 6; i++) fx.push(fxPezzo(p, c.a.scotta ? 0x6b3a1e : null)); for (let i = 0; i < 5 + R * 2; i++) fx.push(fxFumo(p));
  }
  function ferisci(e, d) {
    if (e.ko || d <= 0) return; scopri(e); e.svelato = true; e.hp -= d; numero(e.body.position, `-${d}`); suono.ahi?.();
    if (e.hp <= 0) { e.ko = true; e.sp.material.map = e.tex[1]; e.sp.material.needsUpdate = true; e.mod?.anima('die', { loop: false }); e.body.wakeUp(); e.body.applyImpulse(new CANNON.Vec3((rnd() - 0.5) * 2, 4, 0), e.body.position); mostra(e.team === 0 ? `💫 ${EROI[e.id].nome} è KO!` : `💥 Hai messo KO ${EROI[e.id].nome} de ${NOME}!`); }
  }
  // ── turni
  function prossimoTurno() {
    if (finita) return;
    if (duello) return fineTiroDuello();
    turno++; tocca = turno % 2; tempo = TURNO; fase = 'mira'; nuovoVento();
    effettiInizioTurno();
    if (tocca === 1) { mostra('🏰 Tocca a Muja'); setTimeout(() => vivo && botTira(), 1600); }
    else mostra('🎯 Tocca a te!');
    controllaFine();
  }
  // all'inizio di un turno: si ricaricano le armi di chi tocca, il caffè scotta, chi è caduto per terra è KO
  function effettiInizioTurno() {
    for (const t of [0, 1]) for (const id in cd[t]) if (cd[t][id] > 0 && t === tocca) cd[t][id]--;
    for (const e of eroi) if (e.scotta > 0 && e.team === tocca && !e.ko) { e.scotta--; ferisci(e, 12); }
    for (const e of eroi) if (!e.ko && e.body.position.y < 0.9 && e.y0 > 2) ferisci(e, 999);
  }
  function vincitore() {
    const vivi = (t) => eroi.some((e) => e.team === t && !e.ko);
    if (!vivi(1)) return 0; if (!vivi(0)) return 1; if (turno >= 24) return percento(0) >= percento(1) ? 0 : 1; return null;
  }
  function controllaFine() {
    const v = vincitore();
    if (v === null) return; finita = true; fuoco.style.display = 'none';
    setTimeout(() => { if (vivo) onFine(v === 0, eroi.filter((e) => e.team === 0 && !e.ko).length); }, 1800);
  }

  // ═══ duello ═══
  const ko = (t) => eroi.filter((e) => e.team === t && e.ko).length;
  const r3 = (x) => Math.round(x * 1000) / 1000;
  // lo stato di tutti e due i castelli dopo un tiro (nel mio verso: 0 = il mio)
  function fotografia() {
    const blocchi = [0, 1].map((t) => mattoni.filter((m) => m.team === t).map((m, j) => {
      if (!m.libero && m.hp >= m.max) return null; const p = m.body.position, q = m.body.quaternion;
      return m.libero ? [j, Math.max(0, m.hp), 1, r3(p.x), r3(p.y), r3(p.z), r3(q.x), r3(q.y), r3(q.z), r3(q.w)] : [j, m.hp, 0];
    }).filter(Boolean));
    const her = [0, 1].map((t) => eroi.filter((e) => e.team === t).map((e) => [Math.max(0, e.hp), e.ko ? 1 : 0, r3(e.body.position.x), r3(e.body.position.y), r3(e.body.position.z), e.scotta || 0, e.svelato ? 1 : 0]));
    return { b: blocchi, e: her, cd };
  }
  // mi allineo a una fotografia; "gira" = è fatta dall'altro (il suo 0 è il mio 1, e il campo è girato di mezzo giro)
  function allinea(f, gira) {
    if (!f) return;
    const T = (t) => (gira ? 1 - t : t), X = (x) => (gira ? -x : x), Z = (z) => (gira ? -z : z);
    for (const t of [0, 1]) {
      const miei = mattoni.filter((m) => m.team === T(t)), visti = new Set();
      for (const r of f.b[t] || []) {
        const m = miei[r[0]]; if (!m) continue; visti.add(m); m.hp = r[1];
        if (r[2]) {
          if (!m.libero) { m.libero = true; m.body.type = CANNON.Body.DYNAMIC; m.body.mass = m.massa; m.body.updateMassProperties(); }
          m.body.position.set(X(r[3]), r[4], Z(r[5]));
          if (gira) m.body.quaternion.set(r[8], r[9], -r[6], -r[7]); else m.body.quaternion.set(r[6], r[7], r[8], r[9]);
          m.body.velocity.set(0, 0, 0); m.body.angularVelocity.set(0, 0, 0); m.body.sleep();
        } else if (m.libero) ripristina(m, r[1]);
        inst.setColorAt(m.i, tmpC.copy(m.col).multiplyScalar(0.5 + 0.5 * Math.max(0, m.hp) / m.max));
      }
      for (const m of miei) if (!visti.has(m) && (m.libero || m.hp < m.max)) { ripristina(m, m.max); inst.setColorAt(m.i, m.col); }
      const her = eroi.filter((e) => e.team === T(t));
      (f.e[t] || []).forEach((r, j) => { const e = her[j]; if (!e) return; e.hp = r[0]; e.scotta = r[5]; if (r[6]) e.svelato = true;
        if (r[1] && !e.ko) { e.ko = true; e.sp.material.map = e.tex[1]; e.sp.material.needsUpdate = true; e.mod?.anima('die', { loop: false }); }
        else if (!r[1] && e.ko) { e.ko = false; e.sp.material.map = e.tex[0]; e.sp.material.rotation = 0; e.sp.material.opacity = 1; e.sp.material.needsUpdate = true; e.mod?.anima('idle'); } // sul suo telefono non era KO
        e.body.position.set(X(r[2]), r[3], Z(r[4])); e.body.velocity.set(0, 0, 0); e.body.sleep(); });
    }
    if (f.cd) for (const t of [0, 1]) cd[T(t)] = { ...(f.cd[t] || {}) };
    inst.instanceColor.needsUpdate = true;
  }
  function ripristina(m, hp) { m.libero = false; m.hp = hp; m.body.type = CANNON.Body.STATIC; m.body.mass = 0; m.body.updateMassProperties(); m.body.position.set(m.x0, m.y0, m.z0); m.body.quaternion.set(0, 0, 0, 1); m.body.velocity.set(0, 0, 0); m.body.angularVelocity.set(0, 0, 0); }
  // fine di un tiro nel duello
  let inviando = false, attesaDa = 0;
  async function fineTiroDuello() {
    if (tocca === 0) { // ho tirato io: preparo il turno dell'altro e mando il risultato
      turno++; tocca = 1; effettiInizioTurno(); nuovoVento();
      const v = vincitore(), f = fotografia(); inviando = true;
      const io = duello.me, lui = duello.io === 'a' ? duello.riga.b : duello.riga.a;
      const kos = { a: duello.io === 'a' ? ko(1) : ko(0), b: duello.io === 'a' ? ko(0) : ko(1) };
      const { error } = await duello.sb.rpc('castei_tiro', { p_id: duello.id, p_turno: turno - 1, p_colpo: { ...ultimoColpo, dopo: f, fine: v !== null }, p_fine: v !== null, p_vincitore: v === null ? null : v === 0 ? io : lui, p_ko_a: kos.a, p_ko_b: kos.b });
      inviando = false;
      if (error) { D.toast('La connessione è un po\' lenta, riprovo…'); turno--; tocca = 0; setTimeout(() => vivo && fineTiroDuello(), 2500); return; }
      fase = 'mira'; tempo = TURNO; attesaDa = Date.now();
      if (v !== null) return finisciDuello(v === 0);
      mostra(`⏳ Tocca a ${NOME}`);
    } else { // ha tirato lui: mi allineo al suo risultato
      const c = inArrivo; inArrivo = null;
      allinea(c?.dopo, true);
      turno = (c?.turno ?? turno) + 1; tocca = 0; fase = 'mira'; tempo = TURNO; nuovoVento();
      if (c?.fine) return finisciDuello(vincitore() === 0);
      mostra('🎯 Tocca a te!');
    }
  }
  let inArrivo = null;
  function finisciDuello(vinto) {
    finita = true; fuoco.style.display = 'none';
    setTimeout(async () => {
      if (!vivo) return;
      const { data } = await duello.sb.from('castei_duelli').select('vincitore, premio_a, premio_b').eq('id', duello.id).maybeSingle();
      const monete = data ? (duello.io === 'a' ? data.premio_a : data.premio_b) : null;
      onFine(data?.vincitore ? data.vincitore === duello.me : vinto, eroi.filter((e) => e.team === 0 && !e.ko).length, { monete });
    }, 1800);
  }
  // arriva una riga nuova dal server (realtime o controllo)
  function dalServer(riga) {
    if (!vivo || !duello || finita) return;
    duello.riga = riga;
    if (riga.stato === 'finita' && !riga.colpo?.fine) { // resa o tavolino
      finita = true; fuoco.style.display = 'none'; mostra(riga.vincitore === duello.me ? `🏳️ ${NOME} si è arreso!` : '⏱️ Partita chiusa');
      return finisciDuello(riga.vincitore === duello.me);
    }
    const c = riga.colpo;
    if (c && c.chi !== duello.me && c.turno === turno && tocca === 1 && fase === 'mira' && !inviando) {
      inArrivo = c; attesaDa = Date.now();
      mostra(`💥 ${NOME} tira!`);
      setTimeout(() => { if (vivo) spara(1, c.arma, c.yaw, c.pitch); }, 700);
    }
  }
  let canale = null, controllo = 0;
  if (duello) {
    const r = duello.riga;
    turno = r.turno; tocca = r.tocca === duello.me ? 0 : 1; nuovoVento();
    if (r.colpo?.dopo) allinea(r.colpo.dopo, r.colpo.chi !== duello.me);
    attesaDa = new Date(r.aggiornato).getTime() || Date.now();
    canale = duello.sb.channel('castei-' + duello.id).on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'castei_duelli', filter: `id=eq.${duello.id}` }, (p) => dalServer(p.new)).subscribe();
    controllo = setInterval(async () => { if (!vivo || finita || tocca !== 1) return; const { data } = await duello.sb.from('castei_duelli').select('*').eq('id', duello.id).maybeSingle(); if (data) dalServer(data); }, 6000);
  }
  // ── Muja (il bot): sceglie un eroo vivo come bersaglio e calcola l'alzo, sbagliando un po'
  function botTira() {
    if (finita || tocca !== 1) return;
    const miei = eroi.filter((e) => e.team === 0 && !e.ko); if (!miei.length) return;
    // Muja non vede dentro il tuo castello: tira agli eroi già scoperti (quando li vede) o a caso sul muro davanti
    const visti = miei.filter((e) => !e.copertoPerMuja());
    const muro = mattoni.filter((m) => m.team === 0 && !m.libero && Math.abs(m.z0 - (castelli[0].zc + castelli[0].dz)) < 0.1);
    const bers = visti.length && Math.random() < 0.75 ? visti[Math.floor(Math.random() * visti.length)].body.position : (muro.length ? muro[Math.floor(Math.random() * muro.length)].body.position : miei[0].body.position);
    const disp = ['cannone', ...eroi.filter((e) => e.team === 1 && !e.ko).map((e) => armaDi(1, e)).filter((w) => !(cd[1][w] > 0))];
    const id = Math.random() < 0.55 ? 'cannone' : disp[Math.floor(Math.random() * disp.length)];
    if (ARMI[id].potere) return spara(1, id);
    const da = cannoneDi(1), dx = bers.x - da.x, dz = bers.z - da.z, L = Math.hypot(dx, dz), su = bers.y - da.y, v = ARMI[id].v;
    let pt = 0.3; if (ARMI[id].dritto) pt = Math.atan2(su, L); else { const v2 = v * v, disc = v2 * v2 - G * (G * L * L + 2 * su * v2); pt = disc > 0 ? Math.atan((v2 - Math.sqrt(disc)) / (G * L)) : 0.7; }
    const yw = Math.atan2(dx, dz);
    pt += (Math.random() - 0.5) * 0.06; const ywE = yw + (Math.random() - 0.5) * 0.06;
    spara(1, id, ywE, pt);
  }
  // ── effetti
  let scossa = 0;
  const numeri = [];
  function numero(pos, txt) { const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d'); x.font = '900 44px system-ui'; x.textAlign = 'center'; x.lineWidth = 10; x.strokeStyle = INK; x.strokeText(txt, 64, 46); x.fillStyle = '#fff27a'; x.fillText(txt, 64, 46);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false })); s.scale.set(1.6, 0.8, 1); s.position.set(pos.x, pos.y + 1.4, pos.z); scena.add(s); numeri.push({ s, t: 1.2 }); }
  function mostra(txt) { avviso.textContent = txt; avviso.classList.remove('via'); void avviso.offsetWidth; avviso.classList.add('su'); clearTimeout(avviso._t); avviso._t = setTimeout(() => avviso.classList.add('via'), 1500); }
  const geoP = new THREE.BoxGeometry(0.22, 0.22, 0.22), geoF = new THREE.SphereGeometry(0.5, 10, 8);
  function fxPezzo(p, col) { const m = new THREE.Mesh(geoP, toon(col || (Math.random() < 0.5 ? 0xffd23f : 0xff8a3d))); m.position.copy(p); scena.add(m); return { m, v: new THREE.Vector3((Math.random() - 0.5) * 9, 3 + Math.random() * 7, (Math.random() - 0.5) * 9), t: 0.9 + Math.random() * 0.4, g: 1, rot: Math.random() * 10 }; }
  function fxFumo(p) { const m = new THREE.Mesh(geoF, new THREE.MeshLambertMaterial({ color: 0x9a92a8, transparent: true, opacity: 0.7 })); m.position.copy(p).add(new THREE.Vector3((Math.random() - 0.5) * 1.5, Math.random(), (Math.random() - 0.5) * 1.5)); scena.add(m); return { m, v: new THREE.Vector3(0, 1.2, 0), t: 1.4, fumo: true }; }
  function fxLampo(p, R) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), new THREE.MeshBasicMaterial({ color: 0xfff3a0, transparent: true })); m.position.copy(p); scena.add(m); return { m, t: 0.28, max: 0.28, lampo: R }; }
  function fxVento(z, dir) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 2.5), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })); m.position.set((Math.random() - 0.5) * 14, 2 + Math.random() * 12, z - dir * (6 + Math.random() * 10)); scena.add(m); return { m, v: new THREE.Vector3(0, 0, dir * 26), t: 1.2 }; }

  // ── giro principale
  const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(1, 1, 1), tmpP = new THREE.Vector3();
  let ultimo = performance.now(), raf = 0;
  function giro(now) {
    if (!vivo) return; raf = requestAnimationFrame(giro);
    const dt = Math.min(0.033, (now - ultimo) / 1000); ultimo = now;
    // fisica (il vento spinge i colpi in volo)
    mondo.step(1 / 60, dt, 3);
    // colpi
    for (const c of colpi) {
      if (c.morto) continue; c.vita += dt; c.mesh.position.copy(c.body.position); c.mesh.quaternion.copy(c.body.quaternion);
      if (c.a.dritto || c.a.tram) c.mesh.lookAt(tmpP.copy(c.body.position).add(c.body.velocity));
      // il gabbiano vola dritto: scoppia quando tocca qualcosa
      if (c.a.dritto || c.a.tram) { for (const m of mattoni) if (m.team !== c.t && m.body.position.distanceTo(c.body.position) < 0.85) { c.scoppia = true; break; } for (const e of eroi) if (e.team !== c.t && !e.ko && e.body.position.distanceTo(c.body.position) < 0.9) c.scoppia = true; if (c.body.position.y < 0.3) c.scoppia = true; }
      if (c.scoppia && !c.a.perfora) { esplodi(c, c.body.position); finisci(c); }
      else if (c.vita > 6 || c.body.position.y < -3 || Math.abs(c.body.position.z) > DIST + 12) finisci(c);
      else if (c.a.perfora && c.vita > 1 && c.body.velocity.length() < 1.2) finisci(c);
    }
    // quando i colpi sono finiti, aspetto che crolli tutto e passo il turno
    if (fase === 'volo' && colpi.every((c) => c.morto)) { colpi = []; fase = 'crollo'; attesa = Math.max(attesa, 2.2); }
    if (fase === 'crollo' || (fase === 'volo' && attesa > 0 && !colpi.length)) { attesa -= dt; if (attesa <= 0) { fase = 'pausa'; prossimoTurno(); } }
    if (fase === 'mira' && tocca === 0 && !finita && !inviando) { tempo -= dt; if (tempo <= 0) { mostra('⏱️ Tempo scaduto!'); spara(0, 'cannone'); } }
    if (duello && tocca === 1 && fase === 'mira' && !finita) tavolino.style.display = Date.now() - attesaDa > 185e3 ? '' : 'none'; else tavolino.style.display = 'none';
    // mattoni → disegno
    mattoni.forEach((m, i) => { const p = m.body.position, q = m.body.quaternion; tmpP.set(p.x, p.y, p.z); if (m.trema > 0) { m.trema -= dt; tmpP.x += (Math.random() - 0.5) * 0.08; tmpP.y += (Math.random() - 0.5) * 0.05; } tmpQ.set(q.x, q.y, q.z, q.w); tmpM.compose(tmpP, tmpQ, tmpS); inst.setMatrixAt(i, tmpM); });
    inst.instanceMatrix.needsUpdate = true;
    for (const d of deco) { if (!d.m) continue; const p = d.m.body.position; const mosso = d.m.libero;
      if (mosso && !d.cade) d.cade = { v: new THREE.Vector3((Math.random() - 0.5) * 3, 2, (Math.random() - 0.5) * 3), r: (Math.random() - 0.5) * 4 };
      if (d.cade) { d.cade.v.y -= G * dt; d.mesh.position.addScaledVector(d.cade.v, dt); d.mesh.rotation.z += d.cade.r * dt; if (d.mesh.position.y < 0.3) { d.cade.v.set(0, 0, 0); d.mesh.position.y = 0.3; } }
      else { d.mesh.position.set(p.x, p.y + d.dy, p.z + (d.dz || 0)); if (d.faccia !== undefined) d.mesh.rotation.y = d.faccia; } }
    for (const e of eroi) if (e.nascosto && ((e.davanti && e.davanti.libero) || !e.davanti || Math.abs(e.body.position.y - (e.y0 + 0.44)) > 0.4)) scopri(e);
    for (const e of eroi) if (e.mod) { const p = e.body.position; e.mod.oggetto.position.set(p.x, p.y - 0.44, p.z); e.mod.aggiorna(dt); }
    for (const e of eroi) { const p = e.body.position; e.sp.position.set(p.x, p.y - 0.44, p.z); if (e.ko) { e.sp.material.rotation += dt * 3; e.sp.material.opacity = Math.max(0.35, e.sp.material.opacity - dt * 0.2); } }
    // effetti
    for (const f of fx) { f.t -= dt;
      if (f.lampo) { const k = 1 - f.t / f.max; f.m.scale.setScalar(f.lampo * (0.4 + k * 1.1)); f.m.material.opacity = Math.max(0, f.t / f.max); }
      else { f.m.position.addScaledVector(f.v, dt); if (f.g) { f.v.y -= G * dt; f.m.rotation.x += f.rot * dt; f.m.rotation.y += f.rot * dt; if (f.m.position.y < 0.1) { f.m.position.y = 0.1; f.v.multiplyScalar(0.4); f.v.y = Math.abs(f.v.y); } } if (f.fumo) { f.m.scale.multiplyScalar(1 + dt * 0.9); f.m.material.opacity = Math.max(0, f.t / 1.4 * 0.7); } if (!f.g && !f.fumo) f.m.material.opacity = Math.max(0, f.t); }
      if (f.t <= 0) { scena.remove(f.m); f.m.geometry !== geoP && f.m.geometry !== geoF && f.m.geometry.dispose(); } }
    fx = fx.filter((f) => f.t > 0);
    for (const n of numeri) { n.t -= dt; n.s.position.y += dt * 1.2; n.s.material.opacity = Math.min(1, n.t * 2); if (n.t <= 0) scena.remove(n.s); }
    for (let i = numeri.length - 1; i >= 0; i--) if (numeri[i].t <= 0) numeri.splice(i, 1);
    for (const n of nuvole) { n.position.x += (0.4 + vento * 0.25) * dt; if (n.position.x > 50) n.position.x = -50; if (n.position.x < -50) n.position.x = 50; }
    // telecamera
    camera(dt);
    cannone.position.z += (-1.6 - cannone.position.z) * Math.min(1, dt * 6);
    cannone.rotation.x = pitch * 0.9 - 0.15;
    cannone.visible = !!(tocca === 0 && (fase === 'mira' || (segui && segui.vita < 0.4)));
    hudT -= dt; if (hudT <= 0) { hudT = 0.2; disegnaHud(); }
    renderer.render(scena, cam);
  }
  function finisci(c) { c.morto = true; scena.remove(c.mesh); mondo.removeBody(c.body); if (segui === c) segui = null; }
  function camera(dt) {
    let p, l;
    if (segui && !segui.morto) { // dietro al colpo
      const b = segui.body.position, v = segui.body.velocity, dir = new THREE.Vector3(v.x, 0, v.z).normalize();
      p = new THREE.Vector3(b.x, b.y, b.z).addScaledVector(dir, -6).add(new THREE.Vector3(0, 2.2, 0)); l = new THREE.Vector3(b.x, b.y, b.z).addScaledVector(dir, 4);
    } else if (fase === 'crollo' || fase === 'pausa' || (fase === 'volo' && !colpi.length)) { // guardo il castello colpito
      const bers = castelli[1 - tocca]; p = new THREE.Vector3(6 * versoDi(tocca), 6, bers.zc - versoDi(tocca) * 13); l = new THREE.Vector3(0, 4, bers.zc);
    } else { // dietro al cannone di chi tira
      const t = tocca, base = cannoneDi(t), dir = direzione(t, t === 0 ? yaw : 0, 0.12);
      p = base.clone().addScaledVector(dir, -1.4).add(new THREE.Vector3(0, 1.1, 0)); l = base.clone().addScaledVector(dir, 20).add(new THREE.Vector3(0, 3.5, 0));
      if (t === 1) { p = new THREE.Vector3(5, 7, -DIST + 2); l = new THREE.Vector3(0, 4, DIST); } // turno di Muja: vedi arrivare il colpo sul tuo castello
    }
    const k = Math.min(1, dt * (segui ? 7 : 3));
    camT.p.lerp(p, k); camT.l.lerp(l, k);
    cam.position.copy(camT.p); if (scossa > 0.01) { cam.position.x += (Math.random() - 0.5) * scossa; cam.position.y += (Math.random() - 0.5) * scossa; scossa *= Math.pow(0.02, dt); }
    cam.lookAt(camT.l);
    // traiettoria a puntini durante la mira
    if (fase === 'mira' && tocca === 0 && !finita) puntini(); else trail.visible = false;
  }
  // traiettoria: mostro solo il primo pezzo, il resto è abilità
  const trailGeo = new THREE.BufferGeometry(), NPT = 16; trailGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(NPT * 3), 3));
  const trail = new THREE.Points(trailGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.28, transparent: true, opacity: 0.95 })); scena.add(trail);
  function puntini() {
    const a = ARMI[arma]; if (!a || a.potere) { trail.visible = false; return; } trail.visible = true;
    const da = cannoneDi(0), d = direzione(0, yaw, pitch), pos = trailGeo.attributes.position.array;
    let x = da.x + d.x * 2.2, y = da.y + d.y * 2.2, z = da.z + d.z * 2.2, vx = d.x * a.v, vy = d.y * a.v, vz = d.z * a.v;
    if (a.tram) { y = 0.75; const l = Math.hypot(d.x, d.z) || 1; vx = d.x / l * a.v; vz = d.z / l * a.v; vy = 0; }
    for (let i = 0; i < NPT; i++) { for (let s = 0; s < 3; s++) { const h2 = 0.02; if (!a.dritto && !a.tram) vy -= G * h2; vx += vento * 0.12 * h2; x += vx * h2; y += vy * h2; z += vz * h2; } pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; }
    trailGeo.attributes.position.needsUpdate = true;
  }
  function chiudi() { vivo = false; clearInterval(controllo); if (canale) duello.sb.removeChannel(canale); cancelAnimationFrame(raf); renderer.dispose(); renderer.forceContextLoss?.(); onFine(null); }
  addEventListener('resize', misura);
  requestAnimationFrame(() => { misura(); camT.p.copy(cannoneDi(0)).add(new THREE.Vector3(0, 1.2, 1.4)); camT.l.set(0, 3.5, -DIST); disegnaHud(); mostra(tocca === 0 ? '🎯 Tocca a te! Trascina per mirare' : `⏳ Tocca a ${NOME}`); raf = requestAnimationFrame(giro); });
  return { chiudi };
}

const MUJA = ['portual', 'mula', 'gabbian', 'marinaio'];
// l'arma di partenza di ogni eroe (per i nostri è quella con il suo nome)
const BASE = { cavaliere: 'lancia', barbaro: 'ascia', maga: 'fuoco', ladro: 'pugnali' };
function spriteEroe(id, team, ko) {
  const c = document.createElement('canvas'); c.width = 160; c.height = 200; const x = c.getContext('2d');
  x.translate(80, 188); x.scale(2.7, 2.7); eroe(x, 0, -18, id, team, 1, 0, 1, false, ko);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function miniRitratto(id, team) {
  const c = document.createElement('canvas'), dpr = Math.min(2, devicePixelRatio || 1); c.width = c.height = 44 * dpr; c.className = 'c3-ritr';
  const x = c.getContext('2d'); x.scale(dpr, dpr); x.translate(22, 56); x.scale(1.15, 1.15); eroe(x, 0, -18, id, team); return c;
}
function stemma(team, nome = null) { // lo stemma sullo stendardo: alabarda per San Giusto, scritta MUJA per l'altro
  const c = document.createElement('canvas'); c.width = 64; c.height = 160; const x = c.getContext('2d');
  x.fillStyle = team === 0 ? '#e63946' : '#ffc93c'; x.fillRect(0, 0, 64, 160); x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(0, 0, 64, 10);
  x.beginPath(); x.moveTo(0, 130); x.lineTo(32, 160); x.lineTo(64, 130); x.lineTo(64, 160); x.lineTo(0, 160); x.fillStyle = 'rgba(0,0,0,0)'; x.globalCompositeOperation = 'destination-out'; x.fill(); x.globalCompositeOperation = 'source-over';
  if (team === 0) { x.strokeStyle = '#fff'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.moveTo(32, 40); x.lineTo(32, 100); x.moveTo(16, 56); x.quadraticCurveTo(32, 76, 48, 56); x.moveTo(24, 40); x.lineTo(40, 40); x.stroke(); }
  else { x.fillStyle = '#2a1a3a'; x.font = '900 20px system-ui'; x.textAlign = 'center'; for (const [i, ch] of [...(nome ? nome.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || '???' : 'MUJA')].entries()) x.fillText(ch, 32, 50 + i * 22); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function meshColpo(id, r) {
  const g = new THREE.Group(), tm = (col) => new THREE.MeshToonMaterial({ color: col });
  if (id === 'portual') { const b = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r * 0.9, r * 2.1, 12), tm(0xb5651d)); const f = new THREE.Mesh(new THREE.TorusGeometry(r * 0.92, 0.05, 6, 16), tm(0x444444)); f.rotation.x = Math.PI / 2; g.add(b, f); }
  else if (id === 'barista') { const t = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.75, r * 1.4, 12), tm(0xffffff)); const k = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.9, r * 0.9, 0.05, 12), tm(0x5a3015)); k.position.y = r * 0.68; g.add(t, k); }
  else if (id === 'gabbian') { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), tm(0xffffff)); b.scale.set(0.8, 0.8, 1.4); const be = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.35, 8), tm(0xffb703)); be.rotation.x = Math.PI / 2; be.position.z = r * 1.5;
    const a1 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.35), tm(0xdfe6ec)); g.add(b, be, a1); }
  else if (id === 'marinaio') { const a = new THREE.Mesh(new THREE.TorusGeometry(r * 0.9, 0.1, 8, 16, Math.PI), tm(0x6c7a89)); a.rotation.z = Math.PI; const s = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, r * 2.4, 8), tm(0x6c7a89)); g.add(a, s); }
  else if (id === 'lancia') { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, r * 7, 6), tm(0x8b5a2b)); s.rotation.x = Math.PI / 2; const p = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.4, 6), tm(0xc0c8d2)); p.rotation.x = Math.PI / 2; p.position.z = r * 3.6; g.add(s, p); }
  else if (id === 'ascia') { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.9, 6), tm(0x6b4423)); const l = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.35, 0.06), tm(0xb8c0cc)); l.position.set(0.15, 0.32, 0); g.add(m, l); }
  else if (id === 'fuoco') { const f = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), new THREE.MeshBasicMaterial({ color: 0xff7a1a })); const c = new THREE.Mesh(new THREE.SphereGeometry(r * 0.6, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff3a0 })); g.add(f, c); }
  else if (id === 'tranvier') { const b = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 1.6), tm(0xd62828)); const f = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.25, 1.62), tm(0xf8f4e3)); f.position.y = 0.1; const v = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.3, 0.05), tm(0x9ad1ff)); v.position.set(0, 0.2, 0.82); g.add(b, f, v); }
  else if (id === 'pescador') { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), new THREE.MeshToonMaterial({ color: 0x2a9d8f, wireframe: true })); const k = new THREE.Mesh(new THREE.SphereGeometry(r * 0.5, 8, 6), tm(0xffd23f)); g.add(b, k); }
  else g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 14, 12), tm(id === 'mula' ? 0x9aa5b1 : 0x2b2b33)));
  g.traverse((o) => { o.castShadow = true; }); return g;
}

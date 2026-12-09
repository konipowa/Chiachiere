// 🦸 Gli eroi di Bora sui Castei in 3D: personaggi Kenney "Mini Characters" (CC0) vestiti da triestini (kit3d).
// Tavolozza: caselle 'riga,colonna' della colormap (riga 1 blu/viola, riga 2 pelle/verdi/arancio, riga 3 ori/grigi).
import { modello } from './kit3d.js?v=187';
export const EROI3D = {
  portual: { file: 'male-b', colori: { '2,15': '#2f55b5' } },              // pelato con la barba, maglia blu da portuale
  mula: { file: 'female-b', colori: {} },                                  // capelli rossi raccolti
  barista: { file: 'male-a', colori: { '2,9': '#2d2d3a' } },              // occhiali, giacca scura
  marinaio: { file: 'worker', colori: { '3,1': '#f4f6fb', '1,1': '#2f5aa8' } }, // cappello bianco, divisa blu
  vecio: { file: 'male-b', colori: { '2,1': '#f2f2f2', '2,15': '#7a6a5a' } },   // barba bianca, cappotto
  pescador: { file: 'worker', colori: { '1,1': '#ffc300' } },              // cerata gialla
  nona: { file: 'female-c', colori: { '3,3': '#d9d9e0', '1,1': '#9b5de5' } },   // capelli grigi, vestito viola
  tranvier: { file: 'male-c', colori: {} },                                // berretto e divisa
  // ⚔️ gli eroi medievali: KayKit "Adventurers" (CC0), alleggeriti da 3,5 MB a ~600 KB (solo le animazioni che servono)
  cavaliere: { url: 'modelli/medievali/cavaliere.glb', mosse: { die: 'Death_A', 'attack-melee-right': 'Throw', 'emote-yes': 'Cheer' } },
  barbaro: { url: 'modelli/medievali/barbaro.glb', mosse: { die: 'Death_A', 'attack-melee-right': '2H_Melee_Attack_Chop', 'emote-yes': 'Cheer' } },
  maga: { url: 'modelli/medievali/maga.glb', mosse: { die: 'Death_A', 'attack-melee-right': 'Spellcast_Shoot', 'emote-yes': 'Cheer' } },
  ladro: { url: 'modelli/medievali/ladro.glb', mosse: { die: 'Death_A', 'attack-melee-right': 'Throw', 'emote-yes': 'Cheer' } },
};
export function eroe3d(id, opz = {}) {
  const d = EROI3D[id]; if (!d) return null;
  const p = modello(d.url || `modelli/mini/character-${d.file}.glb`, { colori: d.colori, ...opz });
  if (!d.mosse) return p;
  return p.then((m) => { const a = m.anima; m.anima = (nome, o) => a(d.mosse[nome] || nome, o); m.anima('idle'); return m; }); // nomi delle mosse uguali per tutti
}

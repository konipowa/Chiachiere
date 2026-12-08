// Prepara i livelli di Topolini Golosi in sottofondo, senza rallentare la partita.
import { buildLevel } from './topolini.js?v=163';
onmessage = (e) => { const lv = e.data; try { postMessage({ lv, L: buildLevel(lv) }); } catch (err) { postMessage({ lv, err: String(err) }); } };

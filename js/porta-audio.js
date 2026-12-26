// 🚪 Un interruttore unico per TUTTI i suoni dell'app (26 dic 2026, serve alla radio): ogni gioco ha il suo motore audio,
// qui mi metto in mezzo tra il motore e l'altoparlante. Va importato PRIMA di tutto il resto (js/app.js, prima riga).
// Radio accesa → suoni e musichette zitti. I vocali, gli audiolibri e i video fatti partire a mano mettono in pausa la radio, che poi riprende.
const porte = new Set(); let chiuso = false, radio = null;
const N = globalThis.AudioNode?.prototype, vero = N?.connect, stacca = N?.disconnect;
const offline = (c) => typeof OfflineAudioContext !== 'undefined' && c instanceof OfflineAudioContext;
function porta(c) { if (!c.__porta) { c.__porta = c.createGain(); c.__porta.gain.value = chiuso ? 0 : 1; vero.call(c.__porta, c.destination); porte.add(c); } return c.__porta; }
if (vero) {
  N.connect = function (d, ...a) { if (d === this.context.destination && !this.context.__radio && !offline(this.context)) { vero.call(this, porta(this.context)); return d; } return vero.call(this, d, ...a); };
  N.disconnect = function (d, ...a) { if (d && d === this.context.destination && this.context.__porta) return stacca.call(this, this.context.__porta); return d === undefined ? stacca.call(this) : stacca.call(this, d, ...a); };
}
export function zittisci(v) {
  chiuso = !!v; globalThis.__radioOn = chiuso;
  for (const c of porte) { if (c.state === 'closed') { porte.delete(c); continue; } try { c.__porta.gain.setTargetAtTime(chiuso ? 0 : 1, c.currentTime, 0.06); } catch { /* motore chiuso */ } }
  dispatchEvent(new Event('muro-audio')); // il filmato del Muro si adegua
}
export function collegaRadio(r) { radio = r; } // { el, pausa(), riprendi() }
const M = globalThis.HTMLMediaElement?.prototype, suona = M?.play;
if (suona) M.play = function () {
  if (chiuso && radio && this !== radio.el && !this.muted) {
    if (this.closest?.('.mc-film')) this.muted = true;
    else { radio.pausa(); const fine = () => { if (!this.paused && !this.ended) return; this.removeEventListener('pause', fine); this.removeEventListener('ended', fine); radio.riprendi(); }; this.addEventListener('pause', fine); this.addEventListener('ended', fine); }
  }
  return suona.call(this);
};

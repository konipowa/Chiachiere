# 🎧 Audiolibri — idea di Kamy (17 dicembre 2026)

Utilità in Extra → Utilità. Serve a un amico di Kamy con iPhone (Chiacchiere come web app dalla Home)
per studiare un libro di diritto ascoltandolo, anche a schermo spento e mentre si addormenta.
File: js/audiolibri.js (+ lib/fflate-inflate.min.mjs per le voci compresse dello ZIP).

## Regole fissate da Kamy
- SOLO LOCALE: il file non va su Supabase né sul repo (il repo è pubblico e il libro non è nostro).
  Si salva nell'IndexedDB del telefono (`chiacchiere-audiolibri`); si chiede navigator.storage.persist().
- Si caricano solo .epub. Da WhatsApp: si salva in «File» e si sceglie con «Carica audiolibro».
- Pacchetto (lo genera Bottega Dream): EPUB normale che in più ha
  - `audiolibro.json` nella radice: { titolo, tracce: [{ file: "01-01", parte, sezione, durata }] }
  - `audio/01-01.mp3` … una traccia per sezione (in tutto ~9 ore, ~200-260 MB).
  Senza audio/ e audiolibro.json: messaggio «Questo EPUB non ha l'audio».
- Lettore: indice parti/sezioni con le ascoltate segnate, play/pausa, -15 s, +30 s, sezione prec/succ,
  velocità 0,8–2x, ripresa dal punto esatto (salvato ogni ~4 s), Media Session (schermata di blocco),
  passaggio automatico alla sezione dopo con UN SOLO <audio> riutilizzato (la traccia dopo è già pronta),
  timer 15/30/45/60 min o a fine sezione con sfumatura negli ultimi 10 s, elimina dal telefono mostrando i MB.
- Testo facoltativo: le pagine XHTML si abbinano alle tracce dal numero nel nome (01-01 ↔ p01s01.xhtml).

## Come funziona l'importazione
Si legge solo l'indice in fondo allo ZIP e poi una voce alla volta (Blob.slice): niente 250 MB in memoria.

## Da sapere / da fare
- Su iPhone il volume di un <audio> non si può cambiare via codice: lì il timer ferma l'audio senza sfumare.
- Da provare a lungo su iPhone vero, a schermo spento, dalla web app installata.
- Idea per dopo: segnalibri/appunti su un punto preciso; "ripeti gli ultimi 30 secondi".

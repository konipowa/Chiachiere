# 🎧 Audiolibri — idea di Kamy (17 dicembre 2026)

Utilità in Extra → Utilità. Serve a un amico di Kamy con iPhone (Chiacchiere come web app dalla Home)
per studiare un libro di diritto ascoltandolo, anche a schermo spento e mentre si addormenta.
File: js/audiolibri.js (+ lib/fflate-inflate.min.mjs per le voci compresse dello ZIP).

## Regole fissate da Kamy
- SOLO LOCALE: il file non va su Supabase né sul repo (il repo è pubblico e il libro non è nostro).
  Si salva nell'IndexedDB del telefono (`chiacchiere-audiolibri`); si chiede navigator.storage.persist().
- Si caricano solo .epub. Da WhatsApp: si salva in «File» e si sceglie con «Carica audiolibro».
- Pacchetto (lo genera Bottega Dream) — FORMATO NUOVO dal 17 dic 2026 (su iPhone le web app non passano
  alla traccia successiva a schermo spento, quindi UN SOLO file audio):
  - `audiolibro.json` nella radice: { titolo, audio: "audio/libro.m4b", durata?, capitoli: [{ titolo, parte, inizio (secondi) }] }
    (se manca "audio" si prende il primo .m4b/.m4a/.mp3 dello ZIP)
  - un solo file audio .m4b (AAC), meglio NON compresso dentro lo ZIP (se è compresso va bene lo stesso, è solo più lento).
  Senza audiolibro.json o senza file audio: messaggio «Questo EPUB non ha l'audio».
  I libri caricati col formato vecchio (tante tracce MP3) vanno tolti e ricaricati.
- Lettore: indice parti/capitoli con gli ascoltati segnati, play/pausa, -15 s, +30 s, capitolo prec/succ (sono salti di tempo),
  velocità 0,8–2x, ripresa dal punto esatto (salvato ogni ~4 s), Media Session (schermata di blocco),
  un solo <audio> con un solo file per tutto il libro,
  timer 15/30/45/60 min o a fine capitolo con sfumatura negli ultimi 10 s (controllato con setInterval, timeupdate e al
  ritorno in primo piano: se è scaduto mentre il telefono suonava ancora, torna al punto della scadenza),
  se dopo una pausa lunga l'audio non riparte si riapre il file dal punto salvato; elimina dal telefono mostrando i MB.
- Testo facoltativo: le pagine XHTML si abbinano ai capitoli (campo file/testo del capitolo, oppure in ordine se sono tante quante).

## Come funziona l'importazione
Si legge solo l'indice in fondo allo ZIP; l'audio si copia nell'IndexedDB a pezzi da 8 MB (Blob.slice) e in riproduzione
i pezzi si uniscono in un solo Blob: niente 250 MB in memoria.

## Da sapere / da fare
- Su iPhone il volume di un <audio> non si può cambiare via codice: lì il timer ferma l'audio senza sfumare.
- Da provare a lungo su iPhone vero, a schermo spento, dalla web app installata.
- Idea per dopo: segnalibri/appunti su un punto preciso; "ripeti gli ultimi 30 secondi".

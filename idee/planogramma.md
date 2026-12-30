# 🗂️ Planogramma distributore (utilità, idea di Kamy per il suo lavoro)

Il foglio A4 bianco del distributore: ripiani, caselle numerate, prodotto e prezzo. Si compila e si scarica in PDF uguale a come si vede.

## Regole di Kamy (30 dic 2026)
- Deve essere identico al foglio modello: sfondo bianco, bordi visibili (anche col telefono in scuro).
- Massimo 10 posti per ripiano. Le caselle si UNISCONO: una diventa larga 2, 3, 4… e le altre restano piccole; lo spazio del ripiano non cambia.
- Tasto per il PDF: deve uscire uguale al foglio.
- Per ora la vedono solo Nico e Andrea (il collaudatore).

## Com'è fatto
- js/planogramma.js: `disegna` fa lo stesso disegno per lo schermo (SVG) e per il PDF (jsPDF). Tocchi una casella → pannello sotto.
- PDF: sul telefono si apre «Condividi» col file; sul computer si scarica.
- Colori (30 dic, Kamy: «solo 4 sono pochi»): `b` e `c` della casella sono un indice (vecchi dati) o un colore libero #rrggbb scelto dalla tavolozza; sui colori chiari la scritta diventa scura.
- Numero in alto = numero di SELEZIONE della macchina: campo `k`, modificabile; vuoto = automatico (1, 2, 3…). «Numera il ripiano» parte da un numero scelto. «Sposta» muove il prodotto, il numero resta al suo posto.
- Il foglio aperto sta sul telefono (localStorage `planogramma-<id utente>`); l'archivio dei PDF fatti è doppio, telefono + tabella `planogrammi` (js/planogramma-archivio.js).
- Archivio separato per persona: lo usa Andrea, quello di Kamy serve per le prove.

## DA FARE
- Copia automatica dell'archivio su un PC di Kamy (sola lettura).
- Sfondo: il modello ha una leggera sfumatura azzurrina, qui è bianco pieno.
- Provare il PDF su iPhone (web app dalla Home).

# Cose in sospeso su Chiacchiere

- Astro Assalto: per michelangelo la ripresa è a 2.100.000 punti, ondata 30 (stimata). Correggere se Kamy dice l'ondata giusta.
- Musica MIDI di Andrea: segnare data, impronta SHA-256 e crediti.
- Facoltativi: sfondo chat per cerchia, mosaico mensile del Momento.
- Chiave Brevo per l'email di recupero password.
- Pubblicità con premio quando ci saranno circa 100 utenti.
- Report settimanale: sistemare il nome utente.
- Se un giorno le gemme si vendono per soldi veri: spegnere il Gratta e Vinci.
- Supabase: Kamy deve attivare "leaked password protection" dal pannello.
- Account (9 dicembre 2026): Kamy ha detto di NON togliere nessuno per ora. "Elisa" e "elisagri" sono forse la stessa persona
  (portata da marchitos): da chiarire con lui. mat = amico di Kamy (unico account), Mark = sorella di Kamy, tablet1 = Kamy, Giulia ≠ Giugiu💜.

## Skin — regole decise con Kamy (9 dic 2026)
- La "skin del gioco" è TUTTA la grafica del gioco. Le skin/eroi del Castello sono un'altra cosa (eroi premium con armi loro).
- Ordine: Sudoku adesso; il Castello per ultimo (va rifatta tutta la grafica tranne gli eroi).
- FATTO "Slot dei regali" (v. skin_estrai sul server, showSlot in app.js): 3 persone a caso con una slot machine.
  Lo lanciamo NOI quando esce o si aggiorna una skin, e si regala SOLO la settimana (mai per sempre).
  Uso: select skin_estrai('gioco-id','Nome skin','ico'); — con ,3,true fa solo la prova senza regalare.
  DA FARE: farla anche per le skin vecchie quando le aggiorniamo.
  Prima chi usa di più l'app e soprattutto quel gioco, ma può uscire anche chi gioca meno.
  Ai 3 si regala la skin di prova per 1 settimana: attivata subito, con il pacco regalo.
- Slot da giocare (9 dic 2026): «Tesoro di Miramare», slot moderna 5 rulli × 3, 10 linee (stile slot da bar, ma disegni nostri:
  NON copiare Book of Ra). Scrigno = jolly; 3 scrigni = 10 giri gratis con simbolo che si espande + skin in regalo. Raddoppia rosso/nero (max 5).
  Server: slot_gira, slot_raddoppia, slot_incassa, slot_valuta, slot_rulli, slot_paga, slot_listino; tabella slot_tiri.
  A gemme: 10 💎 a giro, max 10 al giorno, tetto 2000 💎, skin 7 giorni. Rione: 20 🪙 a giro, libera, tetto 3000 🪙,
  Capitano sulle linee dà gemme (3/30/100 💎), skin 1 giorno. Ritorno medio ~70% (simulato e provato sul server).
  La slot dei regali (con la leva) resta separata e la lanciamo noi.
- 🎟️ Lotteria della settimana (13 dic 2026, idea di Giugiu💜, regole di Kamy): biglietto 20 💎, uno a settimana, estrazione domenica 21:00.
  5 estratti tra TUTTI i profili; vince solo chi ha il biglietto, gli altri ricevono "peccato!". A tutti la classifica dei nomi (senza premi).
  Premi: skin per sempre, 300 💎, skin 7 giorni, 100 💎, 50 💎. Server: lotteria, lotteria_biglietti, lotteria_stato/compra/estrai, cron lotteria-estrazione.
- 📸 Momento: ora è un'opzione della cerchia (circles.momento, spento di base). Impostazioni cerchia per il capocerchia: Momento on/off, cambia capocerchia.
- 🐔 Pollaio de Trieste (13 dic 2026, chiesto da sauro): variante di Hick Hack (Stefan Dorra) con nome/disegni nostri. Modulo tavolo js/pollaio.js:
  amici online + contro il computer + passa telefono. Scelta segreta a turno, trattativa (propone la carta più alta), duello carta+dado, volpe.

## Accesso più facile (13 dic 2026, deciso con Kamy) — ramo `accesso-facile`
- 👆 Passkey (impronta / Face ID) con Supabase (sperimentale). Legata a konipowa.github.io: se si cambia dominio, vanno rifatte.
  Kamy deve accenderla nel pannello: Authentication → Passkeys (RP ID konipowa.github.io, origine https://konipowa.github.io).
- 🧭 Giro guidato per i nuovi (js/tour.js, 6 passi, "Salta"). Da riusare per "Ecco cosa è cambiato" quando si rifanno i menu (più avanti).
- 🧩 Toccando Extra si torna sempre alla home dei giochi.
- Più avanti: login con Google (gratis). Apple solo se serve (99 €/anno). Molti "spariti" erano amici convinti da Kamy, non un problema dell'app.
- 👁️ Pollaio: modalità daltonici (idea di Antonio Z, gruppo Serate giochi, 13 dic 2026): simbolo e motivo sul tetto e sulle carte. Chiave localStorage 'daltonici'. DA FARE: estenderla agli altri giochi coi colori. Antonio Z = ZioTibia nell'app: regalo mandato il 14 dic 2026, nome nelle regole del Pollaio.
- 👤 Profilo a scatole (14 dic 2026, idea di Kamy): in cima nome + Invita; scatole Cerchia, Aspetto, Gemme e trofei, Impostazioni, Aiuto. Mini giro 'Il Profilo è cambiato' una volta per chi c'era già. Interruttore unico 'Modalità daltonici' in Impostazioni (chiave 'daltonici'). Prossimi per i daltonici: Riflessi, Parola, Travasi, Founder, Svitati.

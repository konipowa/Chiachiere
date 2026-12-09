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

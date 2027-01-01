# Appunti di lavoro su Chiacchiere (per Claude)

Leggili all'inizio di ogni chat e ogni volta che la chat viene riassunta.
Le idee per i singoli giochi sono nella cartella `idee/`, una scheda per gioco.
In cima al codice di ogni gioco c'è un commento `DA FARE` con i punti aperti.

## Regole con Kamy (le più importanti)
- Scrivi SEMPRE in italiano, frasi brevi e semplici: niente inglese.
- Prima di pubblicare un grosso lavoro grafico, mandagli le foto (screenshot) e aspetta l'ok.
- Chi propone un'idea che entra nell'app riceve un regalo (tabella `gifts`) e il nome nel gioco.
- Non mandare notifiche a tutti se Kamy non lo chiede.
- Non cancellare niente (niente DROP). Prima si "spegne" la cosa e la si segna nella tabella
  `da_pulire`. Ogni 5 voci, o una volta al mese, chiedi a Kamy: "Pulizia?".
- Nuove idee: scrivile subito in `idee/<gioco>.md` e nel commento DA FARE del gioco.
- Kamy nell'app si chiama "Nico".
- Lavori grossi (soprattutto 3D): a pezzi, con cura, controllando tutto. Si pubblica solo quando è ben fatto.

## Come si lavora
- Codice: questa cartella. Si pubblica con `./pubblica.sh "messaggio"` (alza da solo la versione `?v=`).
  Se cambi a mano le versioni, cambia anche `const VERSIONE` in js/app.js, sennò lo script si rompe.
- Sito: GitHub Pages, repo konipowa/chiachiere (copiato in /home/claude/chiachiere).
- Supabase: progetto nznwxjxeralilqzohazd. Push con `avvisa()` / `avvisa_cat()`.
- SQL: MAI mettere un test `begin…rollback` nella stessa chiamata dove crei o cambi funzioni (annulla la modifica).
- Test: Playwright in /home/claude/test (finto server). Gli import nei test devono avere lo stesso `?v=` di app.js.
  Server locale: `cd /home/claude/chiacchiere && python3 -m http.server 8765`.
- Per controllare la sintassi dei file usa `npx esbuild js/FILE.js --format=esm --log-level=error`: `node --check` NON trova gli errori nei moduli.
- Nei menu `openSheet`: se una promessa si risolve dentro un bottone, chiama ok() PRIMA di closeSheet().

## Pezzi riusabili
- 🎲 Gioco del giorno: ogni gioco DA SOLO con classifica (livelli o punteggio) deve chiamare `ggSegna('id', punteggio)` (senza punteggio = livelli).
  Il server (gioco_giorno_segna) lo mette da solo nella lista `gioco_giorno_giochi` quando l'hanno giocato 3 persone diverse, dal giorno dopo.
  Per toglierne uno: si sposta `attivo_dal` lontano nel futuro (non cancellare). I giochi da tavolo e le sfide di oggi NON vanno nel giro.
- 👁️ Modalità daltonici: `localStorage 'daltonici' === '1'` (interruttore nel Profilo → Impostazioni). Già in Pollaio, Riflessi, Parola.
- Dadi (js/pezzi.js): `forseLancio(ui, stato.tiro, valori, {chi})` mostra il lancio grande una volta per tiro;
  quando si tira metti `n.tiro = (s.tiro||0)+1; n.chi = me`. Per due squadre: `lancioDadi(null, {gruppi, testo})`.
  Scuoti per tirare: `scuotiPer(bottone, funzione)` + scritta "📳 …oppure scuoti il telefono".
- Pedine: `pawnSVG(colore)` in pezzi.js.
- Chat della partita (js/chatpartita.js): si attacca da sola ai giochi da tavolo.
- Record "Chi mi batte?": `salvaRecord(prog, valore)`.

## Indice delle schede idee
- idee/castei.md — Bora sui Castei (gioco 3D dei castelli)
- idee/trivial.md — Trivial Trieste
- idee/colibri.md — Colibrì Coffee Road (gestionale del caricatore di macchinette). Iniziato in un'altra chat:
  codice in js/colibri.js (macchina) e js/colibri-giro.js (magazzino e giro, v1) + js/colibri-giro2.js (VERSIONE 2, quella in app dal 19 dic sera: openColibri importa colibri-giro2.js; la v1 resta come file vecchio) + js/colibri-giro3.js (VERSIONE 3, IN APP dal 19 dic notte: openColibri importa colibri-giro3.js + colibri-rete.js; tabelle colibri_clienti/aziende/eventi create, con la regola che un cliente lo puoi rendere solo tuo), prova in prova-colibri.html
  (?modo=giro), e js/colibri3d.js (la Colibrì in 3D). Prima versione completa e giocabile dalla pagina di prova;
  cosa manca è scritto in idee/colibri.md.
  19 dic 2026: Kamy ha dato l'ok → COLLEGATO in app (scheda gioco 'colibri' in app.js con openColibri, card sul Muro
  cardColibri in muro-astro.js, trofeo 'colibri' sugli obiettivi 3·6·9, classifica = chicchi totali in game_progress 'colibri',
  più 'colibri-giorni' e 'colibri-obiettivi'). onFineGiornata passa anche `obiettivi` (OBIETTIVI in js/colibri-giro.js).
  Ora ogni modifica a Colibrì esce col normale pubblica.sh.
  Le versioni ?v= dentro i file di Colibrì sono uguali a quella dell'app: pubblica.sh le alza da solo (non rimetterle a mano a 1, 2, 4…).
- idee/kit3d.md — kit 3D (three.js + modelli Kenney Mini) e regole per i giochi 3D
- idee/mascotte.md — la mascotte Cocàl al posto degli avvisi neri
- idee/varie.md — cose in sospeso sull'app

- (21 dic 16:00) v239 pubblicata dalla chat di Colibrì a mano (qui non c'è pubblica.sh): alzati tutti i ?v=, VERSIONE in app.js e la cache in sw.js.

- (22 dic 21:20) v244 pubblicata dalla chat di Colibrì a mano: viaggio veloce ×5. La macchina «Regina» (js/bianchi3d.js) è nel repo ma spenta (regina = false).

- (22 dic 22:27) v245 pubblicata dalla chat di Colibrì: macchina «Regina» accesa (js/bianchi3d.js), operai con bravura e paga diverse che pagano la merce, buono regalo (gifts con action.colibri = regina).

## ⚠️ Due sessioni pubblicano sullo stesso repo (15 dic 2026)
Dal 13 al 15 dicembre due sessioni di Claude hanno pubblicato in parallelo: i push di una venivano rifiutati in silenzio
(Astro nuovo, fix chat e Pollaio non erano online). Unite il 15/12 nella versione 201.
Regola: PRIMA di pubblicare fare `git fetch` e unire il lavoro dell'altra; pubblica.sh ora si ferma da solo se trova lavoro nuovo online.

## 🎰 Slot dei regali — regole di Kamy (15 dic 2026)
- Si possono fare più slot nello stesso giorno, ma chi ha già vinto quel giorno non viene riestratto.
- skin_estrai esclude da sola chi ha già vinto una slot oggi; non si escludono i vincitori dei giorni prima.
- Chiamarla sempre coi nomi: skin_estrai(p_skin => ..., p_nome => ..., p_ico => ..., p_n => 3, p_prova => false, p_escludi => '{}'::text[]).

## 🛠️ Ponzi Custom (DLC 1500 💎, pack:ponzi-custom)
- Editor in js/ponzi-editor.js; le case private stanno nel localStorage (`pz-case-<user id>`) + backup su file.
- Per pubblicare bisogna finire la casa (prova vinta con lo stesso contenuto: `impronta`).
- Le case inviate finiscono nella tabella `ponzi_proposte` (stato 'attesa', max 3 per utente).
- Quando Kamy dice «controlla le case»: leggi le proposte, controlla nomi/scritte e che si possa giocare,
  scrivi `giochi/ponzi-case/<id>.json` ({stanze, start}) e aggiungi a `giochi/ponzi-case/indice.json`
  {id, nome, autore, stanze, oggetti, data}; poi metti stato 'pubblicata' (o 'rifiutata' con nota) e
  svuota `casa` (update set casa='{}') così non pesa sul server. Poi pubblica.
- Giocare le Case della comunità è gratis per tutti; conteggio in `ponzi_giocate` (rpc ponzi_conteggi).

## 🎟️ Lotteria e notizie importanti (20 dic 2026)
- Si estrae SOLO tra chi ha una push_subscription e non ha spento 'lotteria' (notifiche_pref.off). lotteria_compra chiede le notifiche
  (errore che inizia con 'NOTIFICHE'): l'app apre «Attiva (solo lotteria)» e, se uno non aveva mai usato le notifiche, spegne tutto il resto.
- Idea di Kamy: la categoria 'lotteria' serve anche per le NOTIZIE IMPORTANTI. Per mandarne una:
  select avvisa_cat(array(select user_id from push_subscriptions), '📢 Titolo', 'Testo', 'https://konipowa.github.io/Chiachiere/', 'notizia-<data>', array['lotteria']);

## 😢 Richiami della sfida del giorno (21 dic 2026, idea di Kamy)
- Server: tabella richiami; richiami_scegli(u, giorno, 'mattina'|'sera') decide (solo lettura, si prova su ogni giorno); richiami_manda invia; richiami_tick guarda l'ora italiana (9 e 21).
- Regole: basta UNA sfida. Sera = chi aveva 2+ giorni di fila e oggi non l'ha fatta (triste). Mattina = chi ieri non l'ha fatta («so un segreto…»). Dopo 2 richiami, pausa di 7 giorni.
  Chi non apre l'app da 7 giorni: saluto del Cocàl de Barcola, un altro dopo 30 giorni, poi basta. Chi ha spento 'richiami' o 'promemoria' non riceve niente.
- App: js/richiami.js (fumettone manigoldo/triste) e js/labirinto.js (chi torna dopo il saluto). Trofeo 'labirinto' «Eroe del labirinto»: segreto, NON spiegare mai come si ottiene.
- Accendere: select cron.schedule('richiami-sfida', '10 7,8,19,20 * * *', 'select public.richiami_tick()');  Spegnere: select cron.unschedule('richiami-sfida');

## 📴 Offline per i giochi da soli (22 dic 2026)
- `SOLO_OFF` in app.js (prezzi e file da scaricare) + `negozio_catalogo` `offline:<id>` devono avere gli stessi prezzi.
- `js/offline.js`: senza rete `sb.from/sb.rpc` passano a un finto client (`offline-client.js`); record, gioco del giorno, missioni Astro, Retrò finiscono in `offline-coda-<uid>` e partono da soli al ritorno online (`sincronizzaOffline`). I record salgono soltanto.
- Un gioco nuovo da mettere offline: riga in SOLO_OFF + catalogo; se usa altre rpc, aggiungerle in `rispondi()`.
- ⏸️ IN PAUSA dal 22 dic (APP_SEPARATE = false). 📲 App separate: `/home/claude/oflinegamechiachiere` (repo Oflinegamechiachiere → /Oflinegamechiachiere/<cartella>/, maiuscola compresa). NON metterle sotto /Chiachiere/: Chrome non fa installare un'app dentro un'altra già installata. `crea.py` genera icone, manifest, pagina e sw; in app.js `APP_GIOCHI`. iPhone: da decidere (memoria separata per ogni icona).
- 🎓 Schermata di avvio: chi ha un gioco offline vede ⋯ e «Entra» (una volta per apertura); la prima volta giro obbligato (`guida` in caricamento.js, segno `offline-tutorial`). Regalo: action `tutorial-offline:<id>`.

- 22 dic: astro_premi_capitoli si bloccava («nave» variabile = colonna): nessuno poteva chiudere un capitolo. Corretto; Mario risarcito.
- ⭐ 23 dic: «I miei giochi» in cima alla Home dei giochi (tabella giochi_preferiti, max 10; `mieiGiochi`, `scegliPreferiti`, `stellina` in app.js).
- 24 dic: pubblicata v247 — Regina: la presa della chiavetta non era nella scena (non si vedeva e non si poteva toccare). Ora è un quadrato giallo a sinistra a metà altezza, con zona da toccare più grande, e i suggerimenti della chiavetta parlano della Regina.
- 24 dic: pubblicata v248 — Regina (Kamy: hitbox messe male, il menù non andava, non si capiva lo sbordo): niente più menù dei contenitori, ogni contenitore si tocca da solo e si versa TENENDO PREMUTO come nelle altre macchine (anche ginseng e deca); quando la torre gira in fuori la vista si avvicina da sola alla fila; maniglia verde sulla base della torre; barra grande mentre versi (verde → arancione «quasi pieno» → rossa «SBORDATO», per tutte le macchine); nella Regina la polvere sbordata si vede (mucchio chiaro) finché non la pulisci col pennello su un contenitore; la vaschetta si pulisce toccando la stazione nera del bicchiere. Controllo zone da toccare: /home/claude/shot/h1.py + ov.py (mappa a puntini).
- 📬 25 dic: casella della posta (`openPosta`, `postaAgg(k, ico, titolo, sotto, azione)`): regali e avvisi non saltano più addosso. Restano a schermo solo calendario accessi e Cocàl. Pacchi di Natale: gifts.action.natale + `indossa`.
- 🎄 25 dic: tema `natale26` (js/tema-natale26.js), campo `dono` in TEMI = si vede nel negozio ma non si compra e NON sta in negozio_catalogo. Per riaprirlo a Natale 2027: catalogo + togliere `dono` + sett/prezzo.

## 🗯️ Ma che domanda xe? (25 dic 2026, idea di Kamy da un gioco in scatola; nome, regola del +1, grafica e domande sono nostri)
- js/domanda.js (gioco, kind `domanda`, 3–8) + js/domanda-dati.js (6 categorie × 60 domande = 360: aggiungere SOLO in fondo, le partite salvano l'indice).
- Fasi: categoria → rispondi (in parallelo, RPC `domanda_rispondi`) → ordina → punti. Trigger `domanda_avvisa_push`: avvisa insieme tutti quelli che devono rispondere.
- `passaSempre: true` in un modulo = bottone «Siamo insieme» nella lobby. «Passa il telefono» ora arriva a 8 nomi.
- tavolo.js: `ctx.rpc` usava sempre il primo giocatore nel passa il telefono: corretto. Prova: /home/claude/test/dq.mjs.
- Carte (26 dic): `tavolo()` = mazzo col tap, `mescola()` = mescolata all'americana, `scambia()` = le 5 carte di chi indovina; `ctx.ui.anima` blocca il ridisegno mentre si muovono. Con «riduci movimento» del telefono vanno veloci.
- Offline: in GIOCHI_OFF a 400 💎 (`offline:domanda` nel catalogo). `SENZA_BOT` = niente «contro il computer»; in «amici vicini» chi si scollega si toglie con `viaLocale`.
- Suoni (26 dic): `carte(tipo, n)` in muro-audio.js (taglio, mescola, pareggia, apri, scambia, pesca, gira, posa, pop, rullo, esito 0-4, vittoria), tutti generati; seguono il tasto 🎵 dei giochi. Filmato del Muro: img/domanda.mp4 + .jpg, mappa `VIDEO` in muro.js (gira 14 giorni). Rifarlo: test/dqf.mjs (gira il gioco 8 volte più lento) poi test/filma.py. sw.js non tocca i .mp4.
- Audio del Muro muto dopo lo scorrimento (corretto 26 dic): `pointerdown` col dito NON sblocca l'audio su Android; ora si riprova a ogni pointerup/touchend/click finché `acceso()`. Il filmato segue il tasto 🔊. Prova: test/dqau.mjs (usa CDP con userGesture:false, page.evaluate falsa il risultato).
- Idea in attesa: foto/video degli utenti nel Muro stile storie (10 s, 24 ore, solo cerchia). Traffico Supabase gratis: 5 GB + 5 GB in cache al mese; se cresce, valutare Pro (25 $) o un deposito esterno per i video.
- Musica delle card del Muro SEMPRE zitta (corretto 26 dic): `.muro` è position:fixed, quindi `offsetParent` è null e il controllo «Muro nascosto» era sempre vero. Ora `getClientRects().length`. Volumi pareggiati con `forza(tema)` + limitatore. Prova che misura i dB di ogni card: test/dqdb.mjs (non basta guardare `_stato()`).
- Sulle card di notizie (`nz:`, `notizie:`, `dici:`) niente musica: `NOTIZIA` in muro.js.

## 📻 Radio con la manopola (26 dic 2026, idea di Kamy)
- js/radio.js (manopola, lettore, tutorial, prezzi) + js/porta-audio.js (PRIMO import di app.js: si mette tra ogni motore audio e l'altoparlante; radio accesa = tutto zitto; vocali e audiolibri mettono in pausa la radio e poi riprende). Un nuovo gioco non deve fare niente.
- Tabella `radio_canali` (18 stazioni, `url` + `riserva`): si aggiungono/tolgono (`attiva=false`) da lì senza pubblicare. Cron `radio-controllo` ogni 6 ore → funzione edge che le prova, scambia la riserva, scrive ok/errore; quelle con ok=false non si vedono.
- `radio_accesso` + RPC `radio_attiva('prova'|'giorno'|'settimana')`: gratis 24 h una volta, 20 💎 = 24 h, 100 💎 = 7 giorni; se attiva si allunga. Card Muro `agg:radio`.
- Deejay, Radio Italia, m2o e Capital sono in formato HLS: dove il browser non lo legge non compaiono. Prova: test/ra.mjs.
- Se una radio chiede di essere tolta: `attiva=false` subito. Se le gemme si potranno mai comprare con soldi veri, la radio va resa gratis o serve l'accordo con le radio.

## 🎲 Giochi da tavolo: un telefono gratis, QR a pagamento (26 dic 2026, idea di Kamy)
- «📱 Siamo insieme» (passaSetup) è GRATIS per tutti i giochi, nella finestra di ogni gioco. «📶 Ospita col QR» serve `offline:<gioco>` (150 💎, prima 400) o il pacco `offline:tavolo` (600 💎): `ownedUntil` dà tutti i giochi di GIOCHI_OFF a chi ha il pacco, anche i futuri. «📷 Entra da un amico» è gratis.
- Negozio: scheda «🎲 Tavolo» (GIOCHI_OFF + pacco), «📴 Offline» ora solo giochi da soli. Card Muro `agg:un-telefono`. Scacchi e biliardo da valutare a parte. Prova: test/tv.mjs e tw.mjs.
- Offline (26 dic, segnalato da Kamy): «un-telefono» = tessera gratis per tutti nella schermata di avvio, nella pagina «Sei offline» e nel negozio (`apriUnTelefono`). Nella schermata di avvio ha classe `uni`: NON deve bloccare l'ingresso come i giochi comprati. Prova: test/ofg.mjs.

## 🔔 Notifiche: controllo generale (26 dic 2026, segnalato da Bruna)
- Le iscrizioni si salvano SOLO con la RPC `push_salva` (cambia account, toglie i doppioni nati entro 2 minuti, dice se `era` già sul server). Se il telefono è iscritto ma il server no = morta: `rinnovaSeMorta` la rifà da sola all'apertura. `visto_at` = ultima apertura con notifiche vive.
- localStorage `notifiche`: 'si' attive, 'no' spente apposta, assente = mai chieste. Chi le aveva (gemme.notifiche) e non ha più telefoni iscritti trova «🔕 Le tue notifiche si sono spente» nella posta (pushPerse, una a settimana).
- Prima: chi aveva già preso i 25 💎 non veniva più avvisato di nulla se l'iscrizione moriva; `saveSub` nascondeva gli errori; tocchi ripetuti su «Attiva» creavano iscrizioni multiple.

## 🐢 Blocchi del server (27 dic 2026, segnalato da Kamy: «lagga»)
- Il server gratuito risponde in ~30 ms ma con raffiche di 20-30 richieste insieme si impianta anche 20 secondi (10:04 Borgo + navale, 10:11 pagina giochi). Regola: MAI una richiesta per scheda o per gioco, sempre raccolte. Attrezzi in js/lotti.js: `lotto` (schede in chat → una `in(id,…)`, le finite in memoria) e `condivisa` (numerini «tocca a te»).
- Borgo: `borgo_prezzi` una volta al giorno invece di 6 `borgo_price` a ogni tocco; niente doppio ricaricamento dopo una propria azione. Tavolo: mai due `load` insieme, la propria mossa non si ricarica due volte. Navale: un colpo alla volta. `bg_create`: un tocco solo (nascevano partite doppie). `coppa_stato` dava errore senza coppa attiva.
- Prova che conta le richieste: test/conta.mjs vecchia|nuova. pubblica.sh rifatto (sta solo nella cartella sorgente).
- 🚦 js/filtro-rete.js (27 dic, idea di Kamy): filtro unico passato a supabase-js (`global.fetch`). Richiesta identica già in viaggio = si aspetta la prima; max 6 insieme per telefono, azioni davanti alle letture; dopo un'azione le letture si rifanno; i messaggi in chat non si accorpano. Una RPC nuova di SOLA lettura va aggiunta a LETTURE. Prova: test/prova-filtro.mjs.
- 🌀 Muro: `content-visibility` + animazioni ferme sulle card non `.live` (erano 204 accese per niente); dati lenti ricordati 60 s (`fissi`). Prova: test/scorri.mjs (telefono 4 volte più lento).
- ☕🏘️ Colibrì, quartieri (29 dic 2026, richiesta di Kamy: niente limite di giocatori per chat; fatto dalla chat di Chiacchiere, NON da quella di Colibrì). Il magazzino era fisso in alto e la città cresce in basso: il 22° cliente era a 70′ e fuori schermo, e il tutorial (passo 6) si bloccava. Ora `scegliQuartiere` dà a ogni ditta un magazzino vicino ai suoi clienti (max 3 ditte per quartiere, salvato in `s.basi[chat]`), 2-3 clienti liberi per quartiere, e il tutorial porta la mappa sul posto indicato. `s.citta`: aprire il gioco da un'altra chat non copia più i clienti di quella prima. Prove: test/colibri.mjs, test/esistenti.mjs.
- 🎁 29 dic: card Muro `agg:colibri-bug` + 100 chicchi una volta sola a chi apre Colibrì entro il 31 gennaio (`regaloBug`, `s.regali`). Nessuna notifica.
- 🖼️ 30 dic: icona maskable nuova (`icon-maskable-2-512.png`, fondo bianco): sui Samsung si vedeva il bianco di Chrome attorno al quadrato arancione. Nome nuovo apposta, così Chrome si accorge del cambio. La vecchia resta.
- 🗂️ 30 dic: v262 pubblicata a mano da una chat a parte — «Planogramma distributore» nelle Utilità (js/planogramma.js + js/vendor/jspdf.umd.min.js). IN PROVA: la card si vede solo a Nico e Andrea il Manutentore, NON ikimus (v263; `PLG_CHI` in app.js, per id). Dati solo sul telefono (`planogramma-<id>`). Scheda: idee/planogramma.md.
- 30 dic: v264 — tolta dalla card del Planogramma la scritta «in prova: lo vedete solo…» (Kamy: non serve).
- 🎨 30 dic: Planogramma, colori liberi per numeri e prezzi (tavolozza).
- 30 dic: il Planogramma parte vuoto, 6 ripiani da 10 caselle (idea di Andrea).
- 🔢 30 dic: Planogramma, numeri di selezione modificabili (casella o ripiano intero).
- 📁 30 dic: Planogramma, ARCHIVIO (js/planogramma-archivio.js, tabella `planogrammi`, RLS: ognuno solo i suoi; niente delete, solo `tolto`). Ogni «Scarica PDF» salva il foglio in macchina → data; senza numero avvisa → «Senza descrizione»; senza data = oggi. «Codice» è diventato «Macchina» + «Data». ⚠️ Mai includere `planogrammi` nelle pulizie: sono dati di lavoro, stagionali. Prove: test/arch.mjs. DA DECIDERE con Kamy: copia automatica su un suo PC (sola lettura, senza account gemello).
- 🔒 Planogramma: cosa di LAVORO, mai pubblica. Blocco doppio: card (`PLG_CHI`) e server (tabella `planogrammi_accesso`: Nico e Andrea). Niente novità, Muro o notifiche.
- 🔢📄 31 dic: Planogramma, casella unita = numero «al» a destra (`k2`, stesso colore; automatico = primo + posti − 1). I numeri automatici ora contano i POSTI (dopo 1–2 viene 3); i fogli già in archivio restano come stampati (`stampato`, `S.v`). Tasto «Nuovo» (chiede se salvare solo se ci sono modifiche fuori archivio). Prove: test/nn.mjs, anteprima in un file: test/buna.mjs. Pubblicato il 31 dic (v269).
- 🖨️ 31 dic: Planogramma, stampa A5 (idea di Andrea): tasto 🖨️ A4/A5 ricordato sul telefono; A5 = girato nella metà alta di un A4. L'archivio si cerca anche per titolo. Pubblicato il 31 dic (v269).
- 👀 1 gen 2027: Blocchi 8×8, sotto il vassoio si vede la mano DOPO (`st.dopo`; idea di ZioTibia, posta 7e1c65a9). Difficoltà simulata uguale (test/simb.mjs: 74 mosse di mediana prima e dopo); paracadute `avanti()` se non entra nessun pezzo. Prova: test/blo.mjs. Al rilascio: submissions → 'aggiunta' con reply e gift_action gioco:blocchi (il trigger fa il pacco).

# Bora sui Castei — idee e cose da fare

Idea di michelangelo (come Castle Busters di Voodoo), a tema Trieste. File: js/castei.js (menu, eroi, 2D) e js/castei3d.js (battaglia 3D).

Ora è una demo: si spara e il castello crolla, ma manca il gioco vero.
Kamy vuole farlo a piccoli passi, con calma, perché il 3D è delicato.

## Da fare (detto da Kamy, 9 dicembre 2026)
1. Costruire il proprio castello (a blocchi/sezioni).
2. Eroi NASCOSTI nel castello: ognuno sceglie in quali blocchi nasconderli e l'avversario non lo sa.
   Quando il muro si rompe, l'eroe esce fuori. È la meccanica principale.
3. Scegliere gli eroi e farli salire di livello.
4. Guadagnare blocchi e monete giocando.
5. Sfidare gli amici (a turni, anche dalla chat).
6. Più eroi tra cui scegliere, ognuno con un'abilità speciale.

## Come lavorarci (Kamy)
Anche in più passaggi, ma fatto bene e con cura: controllare tutto, niente grafiche buttate lì.
Si può fare a pezzi. Si pubblica solo quando è ben fatto.

## Piano a pezzi (approvato da Kamy, 9 dicembre 2026)
1. Eroi nascosti: si mettono dentro i blocchi; quelli nemici sono INVISIBILI del tutto finché il muro davanti non si rompe;
   gli eroi sparano anche da dentro (ognuno con la sua arma). Vince chi mette KO tutti gli eroi dell'altro.
2. Costruire il castello vero (legno, pietra, ferro, limite di spesa, salvare castelli).
3. Monete e blocchi da guadagnare.
4. Tanti eroi con abilità speciali e livelli.
5. Sfide tra amici a turni.

## Stato
- Pezzo 1 fatto (9 dicembre 2026, non ancora pubblicato): in "Costruisci" c'è il modo "🦸 Nascondi gli eroi"
  (posizioni in localStorage 'cs-eroi-pos'); in battaglia gli eroi di Muja sono ❓ finché il mattone davanti non salta,
  non vengono colpiti o non cadono. Muja non sa dove sono i tuoi: mira a quelli scoperti o a caso sul muro.
- Pezzo 2 fatto (non pubblicato): materiali Legno (1 masegno, 2 vite), Pietra (2, 3), Ferro (4, 6), budget 160;
  pennello e trascinare per dipingere; fino a 3 castelli salvati con nome ('cs-castelli', 'cs-attivo');
  Muja ha 4 castelli diversi (MUJA_CASTELLI). In 3D i mattoni hanno la vita: si scuriscono quando sono rovinati;
  ogni arma ha una potenza (pot), il caffè fa di più sul legno, il ferro ferma l'ancora.
- Pezzo 3 fatto (non pubblicato): duello dal vivo. Server: castei_duelli (+ realtime), castei_giocatori (monete),
  RPC castei_apri / castei_cerca (casuale) / castei_entra / castei_tiro / castei_chiudi (resa o tavolino dopo 3 min).
  Chi tira simula e manda colpo.dopo (fotografia di mattoni rovinati/caduti, eroi, ricariche); l'altro anima il tiro e poi si allinea.
  Vento e danni col seme (seme(id, turno)) così i due telefoni vanno quasi uguali. Premi: vince 40, perde 15, +5 per eroe KO.
  Link: castei:<id> (chat, notifiche). Muja ora è "Allenati contro Muja" (niente monete).
- Pezzo 4 (prossimo): spendere le monete: eroi nuovi con abilità, livelli, materiali/budget più grande.
- Pezzo 4 fatto (non pubblicato): Bottega. Server: castei_giocatori.eroi (jsonb id→livello) e .cava; RPC castei_mio, castei_compra
  ('eroe:<id>' 120/150/180, 'livello:<id>' 50×lv fino a 5, 'cava' 60×(lv+1), +20 masegni a livello). castei_pulisci controlla
  i masegni e mette i livelli veri nei castelli dei duelli. Eroi nuovi: El Pescador (rete: scopre i nascosti), La Nona (potere:
  ripara mattoni e cura), El Tranvier (tram rasoterra). Livello: +10 vita e +12% danno.
- Idee per dopo: più eroi, skin dei castelli, classifica dei duelli.
- Pezzo 5 (9 dicembre 2026, non pubblicato): si parte con UN eroe scelto (castei_compra 'primo:<id>' tra i 6 di partenza);
  squadra da 1 a 4; Muja usa tanti eroi quanti i tuoi. Ogni eroe ha l'arma base + una seconda da comprare (ARMI_EXTRA in
  castei.js, ARMI in castei3d.js con eroe/n/spread/perfora); si sceglie in "La tua squadra" (cs-armi). Eroi medievali
  (cavaliere/lancia, barbaro/ascia, maga/fuoco, ladro/pugnali) con modelli KayKit alleggeriti (modelli/medievali, ~600 KB).
  Cambio 10 💎 → 50 🪙, max 5 al giorno. Prezzi in castei_listino() sul server. Equilibrio: mattoni W1 S2 F5, esplosioni più larghe,
  la percentuale conta solo il muro davanti.
- Kamy: le skin (anche medievali) saranno le cose care. Prima o poi monete comprabili anche nel gestionale (Borgo), da pensare.

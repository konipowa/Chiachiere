# Kit 3D di Chiacchiere — idee e regole

Idea di Kamy (9 dicembre 2026): non un motore da zero (three.js è già il motore), ma una cassetta degli attrezzi comune
per tutti i giochi 3D, così partono già belli e provati. File: js/kit3d.js.

## Cosa c'è
- toon(colore): materiale "gommoso" a 4 gradini. scenaBase(campo): renderer, cielo a gradiente, luci, ombre.
- qualita + controllaFluidita(renderer): alta/media/bassa, si abbassa da sola se il telefono è lento.
- modello(url, { altezza, colori, bordo }): carica un glTF (anche con scheletro), materiali toon, bordo scuro, animazioni (anima('idle')...).
  colori = { 'riga,colonna': '#hex' } ricolora le caselle della tavolozza (colormap 16×4) tenendo le sfumature.
- effetti(scena): pezzo, fumo, lampo, numero, esplosione.

## Modelli (cartella modelli/)
- modelli/mini: Kenney "Mini Characters" (CC0), 7 personaggi tondi, 32 animazioni (idle, walk, die, emote-yes, attack-melee-right...).
  Kamy li preferisce "tondi e cute", NON cubotti stile Minecraft (scartati i Kenney Blocky).
- Scartati: KayKit Adventurers (3,5 MB l'uno, troppo pesanti e fantasy).
- Gli eroi del castello sono in js/castei-eroi3d.js (quale personaggio e quali colori).

## Come si controlla
- Pagina di prova non collegata all'app: prova3d.html (Kamy la apre e manda foto/video).
- Il browser dell'app Claude sul PC di Kamy non si può aggiungere a una chat già iniziata: serve una chat nuova.

## Skin medievali (Kamy, 9 dicembre 2026)
- Kamy vuole tenere gli eroi medievali KayKit "Adventurers" (Barbarian, Knight, Mage, Rogue, Rogue_Hooded; CC0) come SKIN per gli eroi.
- Dove si trovano: repo GitHub DarkRewar/SurvivorsStarterKit, cartella addons/kaykit_characters (GLB + texture).
- Problema: 3,5 MB l'uno. Prima di usarli: alleggerirli (texture più piccole, compressione) e caricarli solo se uno ha la skin.

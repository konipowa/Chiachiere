# Trivial Trieste — idee

Gioco da tavolo a domande, versione triestina. Usa i dadi condivisi (lancio grande + scuoti per tirare).
Kamy l'ha chiesto il 9 dicembre 2026, prima del castello.

## Scelte di Kamy
- Tabellone classico: ruota, dadi, 6 spicchi da vincere, domanda finale al centro.
- Domande metà su Trieste e metà di cultura generale.
- Si gioca con gli amici a turni e contro il computer.

## Stato (9 dicembre 2026)
- Due versioni da scegliere quando si crea la partita: Trieste (3 categorie triestine + 3 generali) e normale (6 generali).
  Kamy: le domande su Trieste devono essere opzionali, per chi non è di Trieste.
- Domande: 459 in js/trivial-domande.js, gruppi da circa 50 (sport triestino solo 9).
- Le domande su dialetto e Trieste vanno fatte controllare a Kamy.
- Idea: bottone "🚩 Segnala domanda sbagliata" dopo la risposta.

## Versione Trieste: nascosta (9 dicembre 2026)
- Kamy: la grammatica triestina è complessa (es. si scrive "vol", non "vuol"). La versione Trieste resta nascosta
  finché non la sistemiamo insieme: Kamy aiuta con il dizionario.
- Per riaccenderla: in js/trivial.js rimettere `options` (c'è la riga commentata).
- Pubblicata la versione normale con il bottone "🚩 Domanda sbagliata?" (tabella domande_segnalate).
  Controllare ogni tanto: select * from domande_segnalate order by created_at desc;

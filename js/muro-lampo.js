import { QUIZ } from './muro-dati.js?v=160';

// ⚡ Domande e parole lampo del Muro: tante e sempre diverse.
// Oltre alle domande scritte a mano, alcune si costruiscono da tabelle (capitali, bandiere, capoluoghi,
// contrari, proverbi, date, conti a mente): migliaia di combinazioni, e ricordo quelle già viste.

const rnd = (a) => a[Math.floor(Math.random() * a.length)];
const mescola = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
// tre risposte sbagliate prese dalla stessa tabella
const altri = (giusta, tutte, n = 3) => mescola([...new Set(tutte.filter((x) => x !== giusta))]).slice(0, n);
const conRisposte = (id, q, giusta, sbagliate) => { const ans = mescola([giusta, ...sbagliate]); return { id, q, ans, ok: ans.indexOf(giusta) }; };

// [paese, capitale, bandiera]
const PAESI = [
  ['Francia', 'Parigi', '🇫🇷'], ['Germania', 'Berlino', '🇩🇪'], ['Spagna', 'Madrid', '🇪🇸'], ['Portogallo', 'Lisbona', '🇵🇹'], ['Regno Unito', 'Londra', '🇬🇧'],
  ['Irlanda', 'Dublino', '🇮🇪'], ['Belgio', 'Bruxelles', '🇧🇪'], ['Paesi Bassi', 'Amsterdam', '🇳🇱'], ['Svizzera', 'Berna', '🇨🇭'], ['Austria', 'Vienna', '🇦🇹'],
  ['Slovenia', 'Lubiana', '🇸🇮'], ['Croazia', 'Zagabria', '🇭🇷'], ['Ungheria', 'Budapest', '🇭🇺'], ['Polonia', 'Varsavia', '🇵🇱'], ['Repubblica Ceca', 'Praga', '🇨🇿'],
  ['Slovacchia', 'Bratislava', '🇸🇰'], ['Romania', 'Bucarest', '🇷🇴'], ['Bulgaria', 'Sofia', '🇧🇬'], ['Grecia', 'Atene', '🇬🇷'], ['Serbia', 'Belgrado', '🇷🇸'],
  ['Bosnia ed Erzegovina', 'Sarajevo', '🇧🇦'], ['Montenegro', 'Podgorica', '🇲🇪'], ['Albania', 'Tirana', '🇦🇱'], ['Macedonia del Nord', 'Skopje', '🇲🇰'], ['Malta', 'La Valletta', '🇲🇹'],
  ['Danimarca', 'Copenaghen', '🇩🇰'], ['Svezia', 'Stoccolma', '🇸🇪'], ['Norvegia', 'Oslo', '🇳🇴'], ['Finlandia', 'Helsinki', '🇫🇮'], ['Islanda', 'Reykjavík', '🇮🇸'],
  ['Estonia', 'Tallinn', '🇪🇪'], ['Lettonia', 'Riga', '🇱🇻'], ['Lituania', 'Vilnius', '🇱🇹'], ['Ucraina', 'Kiev', '🇺🇦'], ['Russia', 'Mosca', '🇷🇺'],
  ['Turchia', 'Ankara', '🇹🇷'], ['Cipro', 'Nicosia', '🇨🇾'], ['Lussemburgo', 'Lussemburgo', '🇱🇺'], ['Stati Uniti', 'Washington', '🇺🇸'], ['Canada', 'Ottawa', '🇨🇦'],
  ['Messico', 'Città del Messico', '🇲🇽'], ['Brasile', 'Brasília', '🇧🇷'], ['Argentina', 'Buenos Aires', '🇦🇷'], ['Cile', 'Santiago', '🇨🇱'], ['Perù', 'Lima', '🇵🇪'],
  ['Colombia', 'Bogotà', '🇨🇴'], ['Venezuela', 'Caracas', '🇻🇪'], ['Cuba', "L'Avana", '🇨🇺'], ['Uruguay', 'Montevideo', '🇺🇾'], ['Ecuador', 'Quito', '🇪🇨'],
  ['Giappone', 'Tokyo', '🇯🇵'], ['Cina', 'Pechino', '🇨🇳'], ['Corea del Sud', 'Seul', '🇰🇷'], ['India', 'Nuova Delhi', '🇮🇳'], ['Thailandia', 'Bangkok', '🇹🇭'],
  ['Vietnam', 'Hanoi', '🇻🇳'], ['Indonesia', 'Giacarta', '🇮🇩'], ['Filippine', 'Manila', '🇵🇭'], ['Australia', 'Canberra', '🇦🇺'], ['Nuova Zelanda', 'Wellington', '🇳🇿'],
  ['Egitto', 'Il Cairo', '🇪🇬'], ['Marocco', 'Rabat', '🇲🇦'], ['Tunisia', 'Tunisi', '🇹🇳'], ['Algeria', 'Algeri', '🇩🇿'], ['Kenya', 'Nairobi', '🇰🇪'],
  ['Etiopia', 'Addis Abeba', '🇪🇹'], ['Nigeria', 'Abuja', '🇳🇬'], ['Senegal', 'Dakar', '🇸🇳'], ['Ghana', 'Accra', '🇬🇭'], ['Israele', 'Gerusalemme', '🇮🇱'],
  ['Arabia Saudita', 'Riad', '🇸🇦'], ['Iran', 'Teheran', '🇮🇷'], ['Iraq', 'Baghdad', '🇮🇶'], ['Pakistan', 'Islamabad', '🇵🇰'], ['Mongolia', 'Ulan Bator', '🇲🇳'],
  ['Norvegia', 'Oslo', '🇳🇴'], ['Giamaica', 'Kingston', '🇯🇲'], ['Islanda', 'Reykjavík', '🇮🇸'], ['Libano', 'Beirut', '🇱🇧'], ['Giordania', 'Amman', '🇯🇴'],
].filter((x, i, a) => a.findIndex((y) => y[0] === x[0]) === i);

// [regione, capoluogo]
const REGIONI = [['Friuli-Venezia Giulia', 'Trieste'], ['Veneto', 'Venezia'], ['Lombardia', 'Milano'], ['Piemonte', 'Torino'], ["Valle d'Aosta", 'Aosta'],
  ['Liguria', 'Genova'], ['Trentino-Alto Adige', 'Trento'], ['Emilia-Romagna', 'Bologna'], ['Toscana', 'Firenze'], ['Umbria', 'Perugia'], ['Marche', 'Ancona'],
  ['Lazio', 'Roma'], ['Abruzzo', "L'Aquila"], ['Molise', 'Campobasso'], ['Campania', 'Napoli'], ['Puglia', 'Bari'], ['Basilicata', 'Potenza'],
  ['Calabria', 'Catanzaro'], ['Sicilia', 'Palermo'], ['Sardegna', 'Cagliari']];

const CONTRARI = [['alto', 'basso'], ['caldo', 'freddo'], ['veloce', 'lento'], ['felice', 'triste'], ['pieno', 'vuoto'], ['vicino', 'lontano'], ['giovane', 'anziano'],
  ['forte', 'debole'], ['pulito', 'sporco'], ['facile', 'difficile'], ['aperto', 'chiuso'], ['dolce', 'amaro'], ['buio', 'luminoso'], ['grasso', 'magro'],
  ['ricco', 'povero'], ['coraggioso', 'pauroso'], ['pesante', 'leggero'], ['bagnato', 'asciutto'], ['morbido', 'duro'], ['largo', 'stretto'], ['nuovo', 'vecchio'],
  ['entrare', 'uscire'], ['salire', 'scendere'], ['accendere', 'spegnere'], ['vincere', 'perdere'], ['ricordare', 'dimenticare'], ['comprare', 'vendere'],
  ['sempre', 'mai'], ['prima', 'dopo'], ['sopra', 'sotto'], ['dentro', 'fuori'], ['inizio', 'fine'], ['giorno', 'notte'], ['amico', 'nemico'], ['pace', 'guerra'],
  ['silenzioso', 'rumoroso'], ['generoso', 'avaro'], ['ordinato', 'disordinato'], ['onesto', 'disonesto'], ['attento', 'distratto'], ['calmo', 'agitato']];

// [inizio, fine giusta, finali sbagliati]
const PROVERBI = [
  ['Chi va piano…', 'va sano e va lontano', ['arriva tardi', 'non si stanca', 'trova la strada']],
  ['Chi dorme…', 'non piglia pesci', ['sogna tanto', 'sta bene', 'non sbaglia']],
  ['Tra il dire e il fare…', "c'è di mezzo il mare", ['passa un giorno', 'ci sta il pensare', "c'è sempre tempo"]],
  ['Chi trova un amico…', 'trova un tesoro', ['trova la pace', 'non è mai solo', 'trova la casa']],
  ['Il mattino…', "ha l'oro in bocca", ['porta consiglio', 'è sempre lungo', 'fa la giornata']],
  ['La notte…', 'porta consiglio', ["ha l'oro in bocca", 'è fatta per dormire', 'è sempre buia']],
  ['Can che abbaia…', 'non morde', ['ha fame', 'vuole uscire', 'si fa sentire']],
  ['Chi fa da sé…', 'fa per tre', ['sbaglia da solo', 'fa meglio', 'non chiede mai']],
  ['Meglio un uovo oggi…', 'che una gallina domani', ['che niente domani', 'che due uova domani', 'che un pollo stasera']],
  ['Non tutto il male…', 'vien per nuocere', ['dura per sempre', 'è per tutti', 'si vede subito']],
  ['Rosso di sera…', 'bel tempo si spera', ['piove di mattina', 'si va a dormire', 'arriva la bora']],
  ['Chi semina vento…', 'raccoglie tempesta', ['raccoglie grano', 'non raccoglie niente', 'va lontano']],
  ['Una mela al giorno…', 'toglie il medico di torno', ['fa bene alla pancia', 'fa crescere i denti', 'basta e avanza']],
  ['Quando il gatto non c\'è…', 'i topi ballano', ['il cane dorme', 'la casa è vuota', 'i topi scappano']],
  ['Chi ben comincia…', "è a metà dell'opera", ['finisce prima', 'non si ferma mai', 'ha già vinto']],
  ['Ride bene…', 'chi ride ultimo', ['chi ride spesso', 'chi ride forte', 'chi ride per primo']],
  ['L\'erba del vicino…', 'è sempre più verde', ['va tagliata', 'cresce di notte', 'è sempre più alta']],
  ['Chi la fa…', "l'aspetti", ['la paga subito', 'non la dice', 'se ne pente']],
  ['Ogni lasciata…', 'è persa', ['è ritrovata', 'è un regalo', 'torna indietro']],
  ['Buon sangue…', 'non mente', ['non si vede', 'fa buona gente', 'non tradisce']],
  ['A caval donato…', 'non si guarda in bocca', ['si dice grazie', 'si dà da mangiare', 'non si chiede il nome']],
  ['Paese che vai…', 'usanza che trovi', ['gente che vedi', 'piatto che mangi', 'strada che fai']],
  ['Chi cerca…', 'trova', ['si perde', 'aspetta', 'si stanca']],
  ['Occhio non vede…', 'cuore non duole', ['mano non tocca', 'testa non pensa', 'bocca non parla']],
  ['Moglie e buoi…', 'dei paesi tuoi', ['nella stalla tua', 'sempre insieme', 'sono fortuna']],
];

// [evento, anno, anni vicini sbagliati]
const ANNI = [
  ['Cristoforo Colombo arriva in America', 1492], ["Nasce il Regno d'Italia (unità d'Italia)", 1861], ['Nasce la Repubblica Italiana con il referendum', 1946],
  ["L'uomo mette piede sulla Luna", 1969], ['Cade il muro di Berlino', 1989], ['Finisce la Seconda guerra mondiale', 1945], ['Finisce la Prima guerra mondiale', 1918],
  ['Trieste torna all\'Italia', 1954], ["L'euro arriva nelle tasche degli italiani", 2002], ["L'Italia vince i Mondiali di calcio in Germania", 2006],
  ["L'Italia vince i Mondiali di calcio in Spagna", 1982], ['Inizia la Rivoluzione francese', 1789], ['Il Titanic affonda', 1912], ['Prima Barcolana a Trieste', 1969],
  ['Entra in vigore la Costituzione italiana', 1948], ['Nasce Leonardo da Vinci', 1452], ['Galileo pubblica il «Sidereus Nuncius»', 1610],
  ["Gli Stati Uniti dichiarano l'indipendenza", 1776], ['Prima trasmissione della Rai TV', 1954], ['Prima edizione del Festival di Sanremo', 1951],
];

// [scritta giusta, scritta sbagliata]
const ORTO = [['qual è', "qual'è"], ["un po'", 'un pò'], ['proprio', 'propio'], ['efficiente', 'efficente'], ['sufficiente', 'sufficente'], ['coscienza', 'coscenza'],
  ['scienza', 'scenza'], ['aereo', 'areo'], ['ciliegie', 'ciliege'], ['valigie', 'valige'], ['eccezione', 'eccezzione'], ['ingegnere', 'ingegniere'],
  ['soqquadro', 'socquadro'], ['obbligo', 'obligo'], ['pazienza', 'pazzienza'], ['beneficenza', 'beneficienza']
  ['affatto', 'a fatto'], ['nessuno', 'nesuno'], ['accelerare', 'accellerare'], ['cucchiaio', 'cuchiaio'], ['piuttosto', 'piutosto'],
  ['innanzitutto', 'inanzitutto'], ['provvedere', 'provedere'], ['eccetera', 'eccettera'], ['tecnico', 'tennico'], ['psicologo', 'pissicologo'],
  ['conoscenza', 'conoscienza'], ['igiene', 'igene']];

// domande scritte a mano: [domanda, [risposte], indice giusta]
const SCRITTE = [
  ['Quanti sono i colori dell\'arcobaleno?', ['5', '6', '7', '8'], 2], ['Qual è l\'oceano più grande?', ['Atlantico', 'Indiano', 'Pacifico', 'Artico'], 2],
  ['Qual è il fiume più lungo d\'Italia?', ['Tevere', 'Po', 'Adige', 'Arno'], 1], ['Qual è il monte più alto d\'Europa occidentale?', ['Cervino', 'Monte Rosa', 'Monte Bianco', 'Gran Paradiso'], 2],
  ['Quante sono le regioni italiane?', ['18', '19', '20', '21'], 2], ['Qual è il lago più grande d\'Italia?', ['Lago di Como', 'Lago Maggiore', 'Lago di Garda', 'Lago Trasimeno'], 2],
  ['Su quale isola si trova l\'Etna?', ['Sardegna', 'Sicilia', 'Ischia', 'Capri'], 1], ['Come si chiama la piazza principale di Venezia?', ['Piazza San Marco', 'Piazza Navona', 'Piazza del Campo', 'Piazza dei Miracoli'], 0],
  ['In che città si trova la Torre pendente?', ['Firenze', 'Lucca', 'Pisa', 'Siena'], 2], ['Chi ha dipinto la Gioconda?', ['Michelangelo', 'Raffaello', 'Leonardo da Vinci', 'Caravaggio'], 2],
  ['Chi ha scritto la Divina Commedia?', ['Petrarca', 'Boccaccio', 'Dante Alighieri', 'Manzoni'], 2], ['Chi ha scritto «I promessi sposi»?', ['Alessandro Manzoni', 'Giovanni Verga', 'Italo Svevo', 'Ugo Foscolo'], 0],
  ['Quale scrittore triestino ha scritto «La coscienza di Zeno»?', ['Umberto Saba', 'Italo Svevo', 'Claudio Magris', 'Scipio Slataper'], 1],
  ['Quale poeta aveva una libreria antiquaria a Trieste?', ['Umberto Saba', 'Eugenio Montale', 'Giosuè Carducci', 'Gabriele D\'Annunzio'], 0],
  ['Quale scrittore irlandese visse e insegnò a Trieste?', ['Oscar Wilde', 'James Joyce', 'Samuel Beckett', 'Bram Stoker'], 1],
  ['Come si chiama il tram storico che sale da Trieste verso il Carso?', ['Tram di Opicina', 'Tram del Carso', 'Funicolare di San Giusto', 'Tram di Muggia'], 0],
  ['Come si chiama il colle con la cattedrale e il castello di Trieste?', ['San Giusto', 'Scorcola', 'Gretta', 'Chiadino'], 0],
  ['Come si chiama la grotta enorme sul Carso triestino?', ['Grotta Gigante', 'Grotta Azzurra', 'Grotte di Frasassi', 'Grotta di Nettuno'], 0],
  ['Come si chiama il molo più famoso di Trieste?', ['Molo Audace', 'Molo Fratelli', 'Molo Grande', 'Molo Vecchio'], 0],
  ['Cos\'è un\'osmiza?', ['Un dolce', 'Una frasca dove i contadini vendono vino e salumi', 'Un vento', 'Un ballo'], 1],
  ['In che mese si corre la Barcolana?', ['Luglio', 'Agosto', 'Ottobre', 'Dicembre'], 2], ['Con quale paese confina la provincia di Trieste?', ['Austria', 'Slovenia', 'Croazia', 'Svizzera'], 1],
  ['Qual è il pianeta più grande del Sistema solare?', ['Saturno', 'Giove', 'Nettuno', 'Terra'], 1], ['Qual è il pianeta rosso?', ['Venere', 'Marte', 'Mercurio', 'Giove'], 1],
  ['Quale pianeta ha gli anelli più famosi?', ['Giove', 'Saturno', 'Urano', 'Marte'], 1], ['Quanti giorni ci sono in un anno bisestile?', ['364', '365', '366', '367'], 2],
  ['Quanti minuti ci sono in un\'ora?', ['30', '60', '90', '100'], 1], ['Quante ore ci sono in un giorno?', ['12', '20', '24', '48'], 2],
  ['A che temperatura bolle l\'acqua (al livello del mare)?', ['50 °C', '90 °C', '100 °C', '120 °C'], 2], ['A che temperatura gela l\'acqua?', ['-10 °C', '0 °C', '4 °C', '10 °C'], 1],
  ['Qual è il simbolo chimico dell\'oro?', ['Or', 'Au', 'Ag', 'Go'], 1], ['Qual è il simbolo chimico dell\'acqua?', ['H2O', 'CO2', 'O2', 'NaCl'], 0],
  ['Che gas respiriamo per vivere?', ['Azoto', 'Ossigeno', 'Elio', 'Anidride carbonica'], 1], ['Quante ossa ha circa un adulto?', ['106', '206', '306', '406'], 1],
  ['Qual è l\'organo che pompa il sangue?', ['Fegato', 'Polmoni', 'Cuore', 'Reni'], 2], ['Quanti denti ha di solito un adulto?', ['20', '28', '32', '36'], 2],
  ['Qual è l\'animale terrestre più veloce?', ['Leone', 'Ghepardo', 'Cavallo', 'Gazzella'], 1], ['Qual è il mammifero più grande del mondo?', ['Elefante', 'Balenottera azzurra', 'Squalo balena', 'Giraffa'], 1],
  ['Quante zampe ha un insetto?', ['4', '6', '8', '10'], 1], ['Di cosa si nutre il panda gigante soprattutto?', ['Pesce', 'Bambù', 'Miele', 'Erba'], 1],
  ['Come si chiama il cucciolo della pecora?', ['Vitello', 'Agnello', 'Puledro', 'Capretto'], 1], ['Come si chiama il cucciolo del cavallo?', ['Puledro', 'Vitello', 'Agnello', 'Lattonzolo'], 0],
  ['Quale uccello non sa volare?', ['Aquila', 'Pinguino', 'Rondine', 'Gabbiano'], 1], ['Quale animale cambia colore per mimetizzarsi?', ['Camaleonte', 'Coniglio', 'Leone', 'Gufo'], 0],
  ['Quanti cuori ha un polpo?', ['1', '2', '3', '4'], 2], ['Come si chiama la casa delle api?', ['Nido', 'Tana', 'Alveare', 'Covo'], 2],
  ['Da quale pianta si ricava il vino?', ['Olivo', 'Vite', 'Melo', 'Grano'], 1], ['Con quale farina si fa la polenta?', ['Di grano', 'Di mais', 'Di riso', 'Di castagne'], 1],
  ['Qual è l\'ingrediente principale del pesto alla genovese?', ['Prezzemolo', 'Basilico', 'Rucola', 'Menta'], 1], ['Da dove viene la mozzarella di bufala DOP più famosa?', ['Campania', 'Toscana', 'Veneto', 'Piemonte'], 0],
  ['In che città è nato il tiramisù, secondo la tradizione più diffusa?', ['Treviso', 'Napoli', 'Bologna', 'Torino'], 0], ['Da quale città viene il panettone?', ['Milano', 'Verona', 'Napoli', 'Roma'], 0],
  ['Da quale città viene il pandoro?', ['Verona', 'Milano', 'Torino', 'Padova'], 0], ['Qual è l\'ingrediente principale del guacamole?', ['Pomodoro', 'Avocado', 'Peperone', 'Mais'], 1],
  ['Da quale paese viene il sushi?', ['Cina', 'Giappone', 'Corea', 'Thailandia'], 1], ['Che cos\'è la jota triestina?', ['Una minestra con crauti e fagioli', 'Un dolce', 'Un vino', 'Un formaggio'], 0],
  ['Quanti giocatori ha una squadra di pallavolo in campo?', ['5', '6', '7', '11'], 1], ['Quanti giocatori ha una squadra di basket in campo?', ['4', '5', '6', '7'], 1],
  ['Ogni quanti anni ci sono le Olimpiadi estive?', ['2', '3', '4', '5'], 2], ['Quanto dura una partita di calcio (senza recupero)?', ['60 minuti', '80 minuti', '90 minuti', '120 minuti'], 2],
  ['Di che colore è la maglia del leader del Giro d\'Italia?', ['Gialla', 'Rosa', 'Verde', 'Bianca'], 1], ['In quale sport si fa «ace»?', ['Calcio', 'Tennis', 'Rugby', 'Golf'], 1],
  ['Quanti tasti ha di solito un pianoforte?', ['66', '76', '88', '100'], 2], ['Quante corde ha una chitarra classica?', ['4', '5', '6', '7'], 2],
  ['Quante sono le note musicali (do, re, mi…)?', ['5', '6', '7', '8'], 2], ['Chi ha composto «Le quattro stagioni»?', ['Mozart', 'Vivaldi', 'Verdi', 'Rossini'], 1],
  ['Chi ha composto l\'opera «La traviata»?', ['Giuseppe Verdi', 'Giacomo Puccini', 'Gioachino Rossini', 'Vincenzo Bellini'], 0],
  ['Quante facce ha un cubo?', ['4', '6', '8', '12'], 1], ['Quanti lati ha un esagono?', ['5', '6', '7', '8'], 1], ['Quanti lati ha un pentagono?', ['4', '5', '6', '8'], 1],
  ['Quanto fa la metà di 50?', ['20', '25', '30', '35'], 1], ['Quanti centimetri ci sono in un metro?', ['10', '100', '1000', '60'], 1],
  ['Quanti grammi ci sono in un chilo?', ['100', '500', '1000', '10000'], 2], ['Quanti secondi ci sono in un minuto?', ['30', '60', '100', '120'], 1],
  ['Qual è il numero romano per 10?', ['V', 'X', 'L', 'C'], 1], ['Qual è il numero romano per 50?', ['L', 'C', 'D', 'X'], 0], ['Qual è il numero romano per 100?', ['M', 'D', 'C', 'L'], 2],
  ['Quante lettere ha l\'alfabeto italiano?', ['21', '24', '26', '28'], 0], ['Qual è il plurale di «uovo»?', ['Uovi', 'Uova', 'Uove', 'Uovo'], 1],
  ['Qual è il plurale di «uomo»?', ['Uomi', 'Uomini', 'Uomeni', 'Uome'], 1], ['Qual è il femminile di «attore»?', ['Attora', 'Attrice', 'Attoressa', 'Attrina'], 1],
  ['Qual è il femminile di «re»?', ['Regina', 'Rea', 'Reina', 'Reale'], 0], ['Quale di queste è una vocale?', ['B', 'E', 'R', 'T'], 1],
  ['Cosa misura un termometro?', ['Il peso', 'La temperatura', 'La pressione', 'Il tempo'], 1], ['Cosa misura un barometro?', ['La pressione dell\'aria', 'La temperatura', 'L\'umidità', 'Il vento'], 0],
  ['Chi ha inventato il telefono, secondo il Congresso degli Stati Uniti (2002)?', ['Antonio Meucci', 'Guglielmo Marconi', 'Alessandro Volta', 'Thomas Edison'], 0],
  ['Chi ha inventato la radio?', ['Guglielmo Marconi', 'Nikola Tesla', 'Alessandro Volta', 'Galileo Galilei'], 0], ['Da chi prende il nome la pila elettrica?', ['Volta', 'Galvani', 'Ampère', 'Ohm'], 0],
  ['Quante sono le stelle sulla bandiera dell\'Unione Europea?', ['10', '12', '15', '27'], 1], ['Qual è la lingua più parlata al mondo come lingua madre?', ['Inglese', 'Spagnolo', 'Cinese mandarino', 'Hindi'], 2],
  ['Qual è il paese più grande del mondo?', ['Cina', 'Stati Uniti', 'Canada', 'Russia'], 3], ['Qual è il continente più grande?', ['Africa', 'Asia', 'America', 'Europa'], 1],
  ['Qual è il deserto caldo più grande del mondo?', ['Gobi', 'Sahara', 'Kalahari', 'Atacama'], 1], ['Qual è la montagna più alta del mondo?', ['K2', 'Everest', 'Monte Bianco', 'Kilimangiaro'], 1],
  ['Su quale fiume si trova Roma?', ['Arno', 'Po', 'Tevere', 'Adige'], 2], ['Su quale fiume si trova Firenze?', ['Arno', 'Tevere', 'Po', 'Brenta'], 0],
  ['Quale città italiana è famosa per le gondole?', ['Venezia', 'Napoli', 'Genova', 'Como'], 0], ['In quale città si trova il Colosseo?', ['Milano', 'Roma', 'Napoli', 'Verona'], 1],
  ['In quale città si trova l\'Arena famosa per l\'opera?', ['Verona', 'Padova', 'Pola', 'Nîmes'], 0], ['Quale vulcano distrusse Pompei?', ['Etna', 'Stromboli', 'Vesuvio', 'Vulcano'], 2],
  ['In quale città si trova la Mole Antonelliana?', ['Torino', 'Milano', 'Genova', 'Bologna'], 0], ['Qual è il piccolo stato dentro Roma?', ['San Marino', 'Città del Vaticano', 'Monaco', 'Malta'], 1],
  ['Qual è la capitale di San Marino?', ['San Marino', 'Serravalle', 'Borgo Maggiore', 'Domagnano'], 0],
  ['Cosa c\'è sullo stemma di Trieste?', ['Un leone', 'Un\'alabarda', 'Un\'aquila', 'Una torre'], 1], ['Di che colore è lo sfondo dello stemma di Trieste?', ['Rosso', 'Blu', 'Verde', 'Nero'], 0],
  ['Qual è il santo patrono di Trieste?', ['San Giusto', 'San Marco', 'San Nicolò', 'San Sergio'], 0], ['Quale mare bagna Trieste?', ['Mar Tirreno', 'Mar Adriatico', 'Mar Ionio', 'Mar Ligure'], 1],
  ['Quanto dura il viaggio della luce dal Sole alla Terra, più o meno?', ['8 secondi', '8 minuti', '8 ore', '8 giorni'], 1], ['Cosa produce la fotosintesi nelle piante?', ['Ossigeno', 'Azoto', 'Elio', 'Metano'], 0],
  ['Qual è il satellite naturale della Terra?', ['Il Sole', 'La Luna', 'Marte', 'Titano'], 1], ['Quante zampe ha un granchio (senza contare le chele)?', ['6', '8', '10', '4'], 1],
  ['Quale strumento ha i tasti bianchi e neri?', ['Violino', 'Pianoforte', 'Flauto', 'Tromba'], 1], ['Quale di questi è un mammifero?', ['Squalo', 'Delfino', 'Trota', 'Polpo'], 1],
  ['Quale frutto è anche il nome di una famosa azienda di computer?', ['Pera', 'Mela', 'Banana', 'Arancia'], 1], ['Che cosa raccoglie un apicoltore?', ['Latte', 'Miele', 'Uva', 'Lana'], 1],
  ['Come si chiama chi studia le stelle?', ['Astrologo', 'Astronomo', 'Geologo', 'Biologo'], 1], ['Come si chiama chi studia le rocce?', ['Geologo', 'Botanico', 'Zoologo', 'Chimico'], 0],
  ['In che stagione cadono le foglie?', ['Primavera', 'Estate', 'Autunno', 'Inverno'], 2], ['Quanti giorni ha febbraio in un anno normale?', ['28', '29', '30', '31'], 0],
  ['Qual è il primo mese dell\'anno?', ['Dicembre', 'Gennaio', 'Marzo', 'Settembre'], 1], ['Quanti mesi hanno 31 giorni?', ['5', '6', '7', '8'], 2],
  ...QUIZ, // le domande di prima restano
].filter((x, i, a) => a.findIndex((y) => y[0] === x[0]) === i);

function domandaMatematica() {
  const t = Math.floor(Math.random() * 4);
  let q, r;
  if (t === 0) { const a = 3 + Math.floor(Math.random() * 9), b = 3 + Math.floor(Math.random() * 9); q = `Quanto fa ${a} × ${b}?`; r = a * b; }
  else if (t === 1) { const a = 20 + Math.floor(Math.random() * 80), b = 10 + Math.floor(Math.random() * 60); q = `Quanto fa ${a} + ${b}?`; r = a + b; }
  else if (t === 2) { const a = 40 + Math.floor(Math.random() * 60), b = 5 + Math.floor(Math.random() * 35); q = `Quanto fa ${a} − ${b}?`; r = a - b; }
  else { const b = 2 + Math.floor(Math.random() * 8), r0 = 2 + Math.floor(Math.random() * 11); q = `Quanto fa ${b * r0} ÷ ${b}?`; r = r0; }
  const sb = mescola([r + 1, r - 1, r + 10, r - 10, r + 2, r + (t === 0 ? 3 : 5)].filter((x) => x > 0 && x !== r)).slice(0, 3);
  return conRisposte(`mat:${q}`, '🧮 ' + q, String(r), sb.map(String));
}

const GENERATORI = [
  [6, () => { const i = Math.floor(Math.random() * SCRITTE.length), [q, a, ok] = SCRITTE[i]; return conRisposte('s:' + i, q, a[ok], a.filter((_, j) => j !== ok)); }],
  [3, () => { const [p, c] = rnd(PAESI); return conRisposte('cap:' + p, `Qual è la capitale? ${PAESI.find((x) => x[0] === p)[2]} ${p}`, c, altri(c, PAESI.map((x) => x[1]))); }],
  [2, () => { const [p, , f] = rnd(PAESI); return { ...conRisposte('ban:' + p, 'Di che paese è questa bandiera?', p, altri(p, PAESI.map((x) => x[0]))), big: f }; }],
  [1, () => { const [p, c] = rnd(PAESI); return conRisposte('capr:' + c, `Di quale paese ${c} è la capitale?`, p, altri(p, PAESI.map((x) => x[0]))); }],
  [1.5, () => { const [r, c] = rnd(REGIONI); return conRisposte('reg:' + r, `Qual è il capoluogo della regione ${r}?`, c, altri(c, REGIONI.map((x) => x[1]))); }],
  [1.5, () => { const [a, b] = mescola(rnd(CONTRARI)); const tutte = CONTRARI.flat().filter((x) => x !== a), simili = tutte.filter((x) => x.slice(-2) === b.slice(-2)); return conRisposte('con:' + a, `Qual è il contrario di «${a}»?`, b, altri(b, simili.length > 4 ? simili : tutte)); }],
  [1.5, () => { const i = Math.floor(Math.random() * PROVERBI.length), [p, g, s] = PROVERBI[i]; return conRisposte('pro:' + i, `Completa il proverbio: «${p}»`, g, s); }],
  [1.2, () => { const i = Math.floor(Math.random() * ANNI.length), [e, y] = ANNI[i]; const d = mescola([y - 1, y + 1, y - 3, y + 3, y - 10, y + 10, y - 5, y + 5]).slice(0, 3); return conRisposte('anno:' + i, `In che anno? ${e}`, String(y), d.map(String)); }],
  [1.2, () => { const i = Math.floor(Math.random() * ORTO.length), [g, s] = ORTO[i]; if (g === s) return null; return conRisposte('orto:' + i, 'Come si scrive correttamente?', g, [s]); }],
  [1.5, domandaMatematica],
];
const PESO = GENERATORI.reduce((t, [w]) => t + w, 0);

// una domanda nuova, evitando quelle già viste (le ricordo sul telefono)
export function nuovaDomanda(visti) {
  for (let k = 0; k < 40; k++) {
    let x = Math.random() * PESO, g = GENERATORI[0][1];
    for (const [w, f] of GENERATORI) { if ((x -= w) <= 0) { g = f; break; } }
    const d = g(); if (!d) continue;
    if (!visti.has(d.id) || k > 30) { visti.add(d.id); return d; }
  }
  return domandaMatematica();
}
export const quanteDomande = () => SCRITTE.length + PAESI.length * 3 + REGIONI.length + CONTRARI.length * 2 + PROVERBI.length + ANNI.length + ORTO.length;

// parole per gli anagrammi: comuni, belle da indovinare, da 5 a 8 lettere
export const PAROLE_LAMPO = 'acciuga acqua aereo aglio albergo albero allegria alunno amica amicizia amico amore anatra anello anguria aquila aragosta arancia arbitro armadio asino astuccio autobus bacio bagno balcone balena ballo bambina bambino banana banca banco barbiere barca barista basket befana berretto birra biscotti biscotto bocca borsa bosco braccio brina brioche brodo burro busta caffe calamaro calcio calma calze camera camicia camino camion campione campo cancello candela canguro cannolo canoa cantante cantiere cantina canzone capelli cappello cappotto capra carota cartella cascata cassetto castagna castello cavallo cavolo cervo chiave chiesa chitarra ciabatte cicala cielo cigno ciliegia cinema cintura cipolla citta civetta collana collina collo colomba colore coltello compito computer concerto coniglio coperta coppa coraggio cornetto corsa corvo costa costume cozza criceto crostata cucina cuffie cugina cugino cuoco cuore cuscino delfino dente deserto disegno divano dottore elefante fabbrica fagiolo falco famiglia farfalla farmacia favola festa fiaba fiducia finestra fiore fiume flauto focaccia foglia foglio fontana foresta formica fornaio forno fortuna fragola frase fratello frigo frittata fulmine funghi funivia furgone gabbiano gallina gallo gamba gambero gatto gelato gessetto ghiaccio giacca giardino gioia giornale giostra giraffa girasole gnocchi golfo gomma gommone gonna gorilla granchio grillo grotta guanti gubana insalata isola koala lampada lasagna latte lavagna lenzuolo leone lepre lettera letto libro limonata limone lingua lumaca macchina maestra maestro maglia maiale mamma mandorla marinaio matita medaglia medico medusa melodia melone mensola mercato merlo miele minestra montagna mosca mucca muratore muschio museo musica natale nebbia negozio nocciola nonna nonno nuoto nuvola occhiali occhio ombrello orchidea orecchio orologio ospedale osteria padella paese pagella palestra pallina pallone palude pancia panda panino panna parco parola partita pasqua passero pasta patata pattini pattino pavone pazienza pecora penna pennello pentola peperone pesca pettine pianura piatto piazza piccione piede pigiama pilota pinguino pioggia pisello pittore pizza pizzeria poesia polenta pollo polpo pomodoro pompiere ponte porta porto posta postino prato presepe prugna quaderno quadro radice radio ragazza ragazzo ragno ravioli razzo regali regalo renna riccio righello risata risotto ritmo rivista roccia rondine rospo sabbia salame salmone salotto salto sandali sapone sarto sasso scala scarpe schermo schiena sciarpa scimmia scoglio scopa scultore scuola sedia serpente slitta soffitta sogno sorella sorgente sorpresa sorriso spalla spazzola specchio speranza spiaggia spremuta spugna squadra squalo stadio stazione stella stivali storia strada struzzo tacchino talpa tamburo tappeto tastiera tavolo tazza teatro teglia telefono tempesta tenda tennis terrazza testa tetto tigre tisana tonno torre torrente torta tortelli trattore treno trieste trofeo tromba tulipano tuono ufficio unghia valle vento vespa vestito vicino vicolo viola violino volpe vongola vulcano yogurt zaino zanzara zebra zucca zucchero zucchina'.split(' ');

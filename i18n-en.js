// Traduzioni inglesi del Portachiavi da SVG (la pagina è scritta in italiano). Vedi i18n.js.
const N = '([\\d.,]+)'; // un numero, con la virgola (italiano) o il punto (inglese)

export const TEXT = {
  // intestazione
  'Portachiavi da SVG': 'SVG Keychain Maker',
  'dal disegno vettoriale al file per la stampante 3D': 'from vector drawing to 3D printer file',
  'Caricamento…': 'Loading…',
  'Scarica (.3mf)': 'Download (.3mf)',
  'Pronto': 'Ready',
  'Da correggere': 'Needs fixing',
  'Errore nel caricare il motore 3D:': 'Could not load the 3D engine:',
  'Errore nel caricare il motore 3D: ': 'Could not load the 3D engine: ',

  // disegno
  'Disegno': 'Design',
  'Trascina qui un file SVG': 'Drop an SVG file here',
  'oppure clic per sceglierlo': 'or click to choose one',
  'Apri un file SVG': 'Open an SVG file',
  'Esempi:': 'Examples:',
  'Cuore': 'Heart',
  'Stella': 'Star',
  'Fulmine': 'Lightning',
  'Fantasma': 'Ghost',
  'Larghezza disegno': 'Design width',
  'Ingrossa il disegno': 'Thicken design',
  'Le parti chiare (bianche) sono vuoti': 'Light (white) parts are empty',
  'Si usano le forme piene e i contorni dell\'SVG. Il testo va prima convertito in tracciati. "Ingrossa" allarga tutte le linee: serve per i tratti troppo fini.':
    'Filled shapes and strokes of the SVG are used. Text must be converted to paths first. "Thicken" widens every line: use it for strokes that are too thin.',

  // base
  'Base': 'Base',
  'Forma della base': 'Base shape',
  'Contorno': 'Outline',
  'Rettangolo': 'Rectangle',
  'Cerchio': 'Circle',
  'Margine': 'Margin',
  'Arrotonda': 'Smooth',
  'Raggio angoli': 'Corner radius',
  'Base senza buchi (riempie l\'interno delle lettere)': 'Solid base (fills the inside of letters)',
  'Segue la forma del disegno. "Arrotonda" chiude le rientranze strette, per esempio tra le lettere.': 'Follows the shape of the design. "Smooth" closes narrow gaps, for example between letters.',
  'Una targhetta rettangolare attorno al disegno, con gli angoli arrotondati.': 'A rectangular tag around the design, with rounded corners.',
  'Un medaglione rotondo attorno al disegno.': 'A round medallion around the design.',

  // anello
  'Anello': 'Ring',
  'Anello per il portachiavi': 'Keyring loop',
  'Posizione': 'Position',
  'Foro': 'Hole',
  'Bordo': 'Rim',
  'Sposta': 'Offset',
  'Puoi anche trascinare l\'anello nell\'anteprima 3D. "Sposta" lo allontana dalla base (o lo fa rientrare, con valori negativi).':
    'You can also drag the loop in the 3D preview. "Offset" moves it away from the base (or into it, with negative values).',

  // stampa
  'Stampa': 'Print',
  'Tipo di portachiavi': 'Keychain type',
  'In rilievo': 'Raised',
  'A filo': 'Flush',
  'Inciso': 'Engraved',
  'Traforato': 'Cut-out',
  'Spessore base': 'Base thickness',
  'Rilievo': 'Relief',
  'Profondità': 'Depth',
  'Colore base': 'Base color',
  'Colore disegno': 'Design color',
  'Tratto minimo': 'Minimum stroke',
  'Spessori a multipli di 0,2 mm (l\'altezza layer): il cambio colore cade esattamente tra due layer. Il tratto minimo serve solo per segnalare in rosso le parti troppo fini.':
    'Thicknesses in multiples of 0.2 mm (the layer height): the color change falls exactly between two layers. The minimum stroke is only used to mark too-thin parts in red.',
  'Il disegno sporge sopra la base: due colori con il cambio filamento, oppure uno solo.': 'The design stands out above the base: two colors with a filament changer, or just one.',
  'Il disegno è incassato nella base e arriva a filo: superficie liscia, a due colori.': 'The design is inlaid into the base, flush with it: a smooth two-color surface.',
  'Il disegno è scavato nella base. Un colore solo.': 'The design is carved into the base. Single color.',
  'Il disegno diventa un buco passante. Un colore solo.': 'The design becomes a through-hole. Single color.',

  // scarica
  'Scarica': 'Download',
  'Portachiavi (.3mf)': 'Keychain (.3mf)',
  'Tutto': 'All',
  'Dimensioni': 'Size',
  'Volume': 'Volume',
  'Peso PLA': 'PLA weight',
  'Colori': 'Colors',
  'due (filamenti 1 e 2)': 'two (filaments 1 and 2)',
  'uno': 'one',
  'Portachiavi': 'Keychain',
  'Portachiavi generato da un disegno SVG': 'Keychain generated from an SVG drawing',

  // come stamparlo
  'Come stamparlo': 'How to print it',
  'Altezza layer': 'Layer height',
  'Pareti': 'Walls',
  'Riempimento': 'Infill',
  'Supporti': 'Supports',
  'no': 'no',
  'retro sul piatto': 'back on the bed',
  'Progetto originale. I file si elaborano nel browser: niente viene caricato su un server. Librerie: manifold-3d, three.js.':
    'Original project. Files are processed in your browser: nothing is uploaded to a server. Libraries: manifold-3d, three.js.',

  // anteprima
  'Anteprima 3D': '3D preview',
  'Vista': 'View',
  'Dall\'alto': 'Top',
  'Genero il portachiavi…': 'Building the keychain…',
  'Carica un SVG o scegli un esempio': 'Load an SVG or pick an example',
  'tratti troppo sottili · trascina l\'anello per spostarlo · rotella per lo zoom': 'strokes too thin · drag the loop to move it · scroll to zoom',

  'Con un altro slicer, o una stampante senza cambio filamento, usa gli STL separati. In alternativa stampa "Tutto" e cambia filamento a mano alla quota del disegno (pausa al layer).':
    'With another slicer, or a printer without a filament changer, use the separate STLs. Or print "All" and swap filament by hand at the design height (pause at layer).',
  'Per un anello robusto lascia almeno 2,5 mm di bordo attorno al foro. Se si rompe, alza lo spessore della base.':
    'For a sturdy loop keep at least 2.5 mm of rim around the hole. If it breaks, increase the base thickness.',

  // immagini
  'Soglia': 'Threshold',
  'Inverti (disegno chiaro su fondo scuro)': 'Invert (light design on dark background)',
  'Soglia automatica': 'Auto threshold',
  'Da un\'immagine si ricavano i contorni: con un PNG trasparente la forma è la parte non trasparente, altrimenti le parti scure. Più bassa la soglia, più grigi chiari diventano forma. Vengono meglio i disegni netti, a pochi colori, su fondo uniforme.':
    'The outlines are traced from the image: with a transparent PNG the shape is the non-transparent part, otherwise the dark parts. The lower the threshold, the more light grays become shape. Crisp drawings with few colors on a plain background work best.',
  'Con questa soglia nell\'immagine non resta nessuna forma: sposta la soglia o prova "Inverti".': 'With this threshold no shape is left in the image: move the threshold or try "Invert".',
  'La forma arriva su tutti i bordi dell\'immagine: forse sta prendendo lo sfondo. Prova "Inverti" o sposta la soglia.': 'The shape reaches every edge of the image: it may be picking up the background. Try "Invert" or move the threshold.',
  'Non riesco a leggere questa immagine. Prova a salvarla come PNG o JPG.': 'Cannot read this image. Try saving it as PNG or JPG.',
  'Formato non riconosciuto: usa un file SVG, PNG o JPG.': 'Unknown format: use an SVG, PNG or JPG file.',

  // messaggi
  'Il disegno è vuoto.': 'The design is empty.',
  'La base è vuota: aumenta il margine.': 'The base is empty: increase the margin.',
  'Il disegno non cade dentro la base.': 'The design is not inside the base.',
  'Traforando il disegno non resta niente della base.': 'Cutting out the design leaves nothing of the base.',
  'Il foro dell\'anello taglia il disegno: spostalo, allontanalo o aumenta il margine.': 'The loop hole cuts into the design: move it, offset it outwards or increase the margin.',
  '1 pezzo resta staccato (es. il centro di una "O"): cadrà via. Usa "In rilievo" o ingrossa il disegno.': '1 piece is left floating (e.g. the middle of an "O"): it will fall out. Use "Raised" or thicken the design.',
  'Il disegno è vuoto: forse è tutto chiaro? Prova a togliere "Le parti chiare sono vuoti".': 'The design is empty: is it all light colored? Try turning off "Light parts are empty".',
  'Il file non è un SVG valido.': 'The file is not a valid SVG.',
  'Nel file non ci sono forme da usare.': 'The file has no shapes to use.',
  'Nel file non ci sono forme piene o contornate da usare.': 'The file has no filled or stroked shapes to use.',
  'Il file contiene testo che non è stato convertito in tracciati: viene ignorato. In Inkscape: Tracciato > Da oggetto a tracciato; in Illustrator: Testo > Crea contorni.':
    'The file contains text that was not converted to paths: it is ignored. In Inkscape: Path > Object to Path; in Illustrator: Type > Create Outlines.',
  'Il file contiene immagini (foto, PNG): vengono ignorate, si usano solo le forme vettoriali.': 'The file contains images (photos, PNG): they are ignored, only vector shapes are used.',
};

export const HTML = {
  '<b>Trascina qui un file SVG, PNG o JPG</b>': '<b>Drop an SVG, PNG or JPG file here</b>',
  'Apri il <b>.3mf</b> in Bambu Studio o OrcaSlicer: il portachiavi è già appoggiato sul piatto, retro in basso. <b>Niente supporti.</b>':
    'Open the <b>.3mf</b> in Bambu Studio or OrcaSlicer: the keychain already lies on the bed, back down. <b>No supports.</b>',
  'A due colori (in rilievo o a filo) base e disegno sono due parti dello stesso oggetto, già assegnate ai <b>filamenti 1 e 2</b>: scegli i colori nella lista dei filamenti e stampa.':
    'In two colors (raised or flush) base and design are two parts of the same object, already assigned to <b>filaments 1 and 2</b>: pick the colors in the filament list and print.',
  'Tutto <small>STL</small>': 'All <small>STL</small>',
  'Base <small>STL</small>': 'Base <small>STL</small>',
  'Disegno <small>STL</small>': 'Design <small>STL</small>',
};

export const PATTERNS = [
  [new RegExp(`^Pronto · ${N} ms$`), 'Ready · $1 ms'],
  [new RegExp(`^${N} pezzi restano staccati \\(es\\. il centro delle "O"\\): cadranno via\\. Usa "In rilievo" o ingrossa il disegno\\.$`), '$1 pieces are left floating (e.g. the middle of the "O"s): they will fall out. Use "Raised" or thicken the design.'],
  [new RegExp(`^Ci sono tratti più sottili di ${N} mm \\(in rosso\\): rischiano di non stamparsi\\. Prova "Ingrossa il disegno"\\.$`), 'Some strokes are thinner than $1 mm (in red): they may not print. Try "Thicken design".'],
  [new RegExp(`^L'intarsio \\(${N} mm\\) lascia meno di ${N} mm di base: aumenta lo spessore o riduci la profondità\\.$`), 'The inlay ($1 mm) leaves less than $2 mm of base: increase the thickness or reduce the depth.'],
  [new RegExp(`^L'incisione \\(${N} mm\\) lascia meno di ${N} mm di base: aumenta lo spessore o riduci la profondità\\.$`), 'The engraving ($1 mm) leaves less than $2 mm of base: increase the thickness or reduce the depth.'],
  [/^Errore nel caricare il motore 3D: (.*)$/, 'Could not load the 3D engine: $1'],
];

// Traduzioni inglesi del Portachiavi da SVG (la pagina è scritta in italiano). Vedi i18n.js.
const N = '([\\d.,]+)'; // un numero, con la virgola (italiano) o il punto (inglese)

export const TEXT = {
  // intestazione
  'Portachiavi 3D': '3D Keychain',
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
  'Segue la forma del disegno. "Arrotonda" è il raggio degli angoli e chiude le rientranze strette (tra le lettere): 0 = spigoli vivi.': 'Follows the shape of the design. "Smooth" is the corner radius and closes narrow gaps (between letters): 0 = sharp corners.',
  'gradi': 'degrees',
  'Posizione dell\'anello': 'Loop position',
  'Gradi dell\'anello': 'Loop angle',
  'Una targhetta rettangolare attorno al disegno, con gli angoli arrotondati.': 'A rectangular tag around the design, with rounded corners.',
  'Un medaglione rotondo attorno al disegno.': 'A round medallion around the design.',

  // anello
  'Anello': 'Ring',
  'Anello per il portachiavi': 'Keyring loop',
  'Posizione': 'Position',
  'Foro': 'Hole',
  'Bordo': 'Rim',
  'Sposta': 'Offset',
  '0° = destra, 90° = in alto, 180° = sinistra. Puoi anche trascinare l\'anello nell\'anteprima 3D. "Sposta" lo allontana dalla base (o lo fa rientrare, con valori negativi).':
    '0° = right, 90° = up, 180° = left. You can also drag the loop in the 3D preview. "Offset" moves it away from the base (or into it, with negative values).',

  // stampa
  'Stampa': 'Print',
  'Tipo di portachiavi': 'Keychain type',
  'In rilievo': 'Raised',
  'A filo': 'Flush',
  'Inciso': 'Engraved',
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
  'Portachiavi generato con Portachiavi 3D': 'Keychain made with 3D Keychain',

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

  // testo, bordo, anello interno, retro
  'Testo': 'Text',
  'Scrivi un nome… (a capo = nuova riga)': 'Type a name… (Enter = new line)',
  'Font': 'Font',
  'Altezza lettere': 'Letter height',
  'Posizione del testo': 'Text position',
  'Sotto': 'Below',
  'Sopra': 'Above',
  'Sinistra': 'Left',
  'Destra': 'Right',
  'Distanza dal disegno': 'Distance from design',
  'Solo testo': 'Text only',
  'Il testo fa parte del disegno: stesso colore e stessa base. Sotto i 5 mm di altezza le lettere vengono sottili: meglio un font spesso. "Solo testo" toglie il disegno.':
    'The text is part of the design: same color and same base. Below 5 mm letters get thin: prefer a bold font. "Text only" removes the design.',
  'Bebas Neue (alto e stretto)': 'Bebas Neue (tall, narrow)',
  'Cinzel (classico)': 'Cinzel (classic)',
  'Pacifico (corsivo)': 'Pacifico (script)',
  'Lobster (corsivo)': 'Lobster (script)',
  'Permanent Marker (pennarello)': 'Permanent Marker (marker)',
  'Bordo rialzato': 'Raised border',
  'Larghezza bordo': 'Border width',
  'Tipo di anello': 'Loop type',
  'Esterno': 'Outside',
  'Foro interno': 'Inner hole',
  'Retro': 'Back',
  'Testo inciso sul retro (facoltativo)': 'Text engraved on the back (optional)',
  'Cosa mettere sul retro': 'What to put on the back',
  'Immagine': 'Image',
  'QR code': 'QR code',
  'Scegli immagine…': 'Choose image…',
  'Togli': 'Remove',
  'nessuna immagine': 'no image',
  'https://… oppure un testo, un numero': 'https://… or some text, a number',
  'Larghezza': 'Width',
  'Inverti': 'Invert',
  'Riempi col 2° colore': 'Fill with 2nd color',
  'Incisa specchiata nel lato del piatto (SVG, oppure PNG/JPG con soglia automatica). "Inverti" scambia pieni e vuoti. Per vederla scegli la vista "Retro".':
    'Engraved mirrored into the bed side (SVG, or PNG/JPG with automatic threshold). "Invert" swaps filled and empty. Pick the "Back" view to see it.',
  'Il QR si legge bene solo a due colori: attiva "Riempi col 2° colore". Servono moduli scuri su fondo chiaro: base chiara e secondo colore scuro, oppure "Inverti" con una base scura. Moduli da almeno 0,8 mm.':
    'The QR reads well only in two colors: turn on "Fill with 2nd color". It needs dark modules on a light background: light base and dark second color, or "Invert" with a dark base. Modules of at least 0.8 mm.',
  'Un QR solo inciso, dello stesso colore della base, si legge male: attiva "Riempi col 2° colore".': 'A QR that is only engraved, in the base color, reads poorly: turn on "Fill with 2nd color".',
  "L'immagine del retro è vuota.": 'The back image is empty.',
  'Il testo del QR è troppo lungo.': 'The QR text is too long.',
  'Inciso nel lato appoggiato sul piatto e specchiato: si legge girando il portachiavi. Usa il font del testo. Per vederlo scegli la vista "Retro".':
    'Engraved into the side lying on the bed, mirrored: it reads correctly when you flip the keychain. Uses the text font. Pick the "Back" view to see it.',
  'Cosa viene preso': 'What gets picked up',
  'Anteprima della maschera': 'Mask preview',
  'Carico il font…': 'Loading font…',
  'Non riesco a caricare il font': 'Cannot load the font',
  'Scrivi un testo o togli "Solo testo".': 'Type some text or turn off "Text only".',
  "La base è troppo piccola per un foro interno: usa l'anello esterno, un foro più piccolo o una base più grande.": 'The base is too small for an inner hole: use the outside loop, a smaller hole or a bigger base.',
  "Il foro interno è troppo vicino al bordo: il bordo attorno al foro resta sottile. Spostalo verso l'interno (Sposta negativo).": 'The inner hole is too close to the edge: the rim around it is thin. Move it inwards (negative Offset).',
  'Il testo sul retro esce dalla base o arriva troppo vicino al bordo o al foro: rimpiccioliscilo.': 'The back text goes past the base or too close to the edge or hole: make it smaller.',

  // messaggi
  'Il disegno è vuoto.': 'The design is empty.',
  'La base è vuota: aumenta il margine.': 'The base is empty: increase the margin.',
  'Il disegno non cade dentro la base.': 'The design is not inside the base.',
  'Il foro dell\'anello taglia il disegno: spostalo, allontanalo o aumenta il margine.': 'The loop hole cuts into the design: move it, offset it outwards or increase the margin.',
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
  [new RegExp(`^I quadratini del QR sono di ${N} mm: sotto 0,8 mm rischiano di non leggersi\\. Ingrandisci il QR o accorcia il testo\\.$`), 'The QR modules are $1 mm: below 0.8 mm they may not scan. Make the QR bigger or the text shorter.'],
  [new RegExp(`^Pronto · ${N} ms$`), 'Ready · $1 ms'],
  [new RegExp(`^Ci sono tratti più sottili di ${N} mm \\(in rosso\\): rischiano di non stamparsi\\. Prova "Ingrossa il disegno"\\.$`), 'Some strokes are thinner than $1 mm (in red): they may not print. Try "Thicken design".'],
  [new RegExp(`^(L'intarsio|L'incisione|Il testo sul retro) \\(${N} mm\\) lascia meno di ${N} mm di base: aumenta lo spessore o riduci la profondità\\.$`),
    (_, w, a, b) => `The ${{ "L'intarsio": 'inlay', "L'incisione": 'engraving', 'Il testo sul retro': 'back text' }[w]} (${a} mm) leaves less than ${b} mm of base: increase the thickness or reduce the depth.`],
  [/^Errore nel caricare il motore 3D: (.*)$/, 'Could not load the 3D engine: $1'],
];

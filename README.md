# Portachiavi 3D

Configuratore web che trasforma un disegno (SVG, PNG o JPG) in un portachiavi da stampare in 3D, anche a due colori.
Tutto gira nel browser: nessun file viene caricato su un server.

Online: https://balzowits.github.io/portachiavi/

## Cosa fa

- **Disegno**: SVG (forme piene e contorni, con le trasformazioni) oppure immagine raster, tracciata con soglia regolabile (PNG trasparenti: conta la parte opaca).
  Le parti chiare possono diventare vuoti (occhi bianchi, dettagli). Il disegno si scala in mm e si può ingrossare.
- **Testo**: una o più righe sotto/sopra/a lato del disegno, oppure solo testo, con 10 font (OFL/Apache, `fonts/`).
- **Base**: contorno del disegno (margine, arrotondamento: 0 = spigoli vivi, senza buchi), rettangolo o cerchio; bordo rialzato facoltativo nel colore del disegno.
- **Anello**: esterno (linguetta raccordata) o foro interno (la base si allunga a targhetta se serve); gradi scritti, cursore o trascinamento nell'anteprima.
- **Retro**: testo, immagine (SVG/PNG/JPG) o QR code generato nella pagina, inciso dal lato del piatto e specchiato; facoltativamente riempito col secondo colore (a filo, il QR si legge). Vista "Retro" nell'anteprima.
- **Tipo**: in rilievo, a filo (intarsio liscio), inciso. Rilievo e filo sono a due colori.
- **Controlli**: tratti più sottili del minimo stampabile (in rosso), foro che taglia il disegno, testo del retro che esce dalla base; anteprima della maschera per le immagini.
- **Export**: 3MF con base e disegno come due parti dello stesso oggetto, assegnate ai filamenti 1 e 2
  (letto da Bambu Studio e OrcaSlicer, con layer 0,2, 3 pareti, 20% e niente supporti), STL unico o separati.

## File

| File | Ruolo |
| --- | --- |
| `keychain.js` | geometria (modulo puro, anche in node): disegno → base, anello, solidi |
| `svg.js` | lettura SVG con SVGLoader di three.js → forme |
| `qr.js` | QR code (qrcode-generator, MIT, in lib/) → forme |
| `text.js` | testo (opentype.js) → forme, più righe centrate |
| `raster.js`, `trace.js` | immagine → maschera → contorni (marching squares) → forme |
| `export.js` | STL binario e 3MF (zip senza compressione, parti con estrusore) |
| `app.js` | pagina, anteprima three.js, trascinamento dell'anello, download |
| `i18n.js`, `i18n-en.js` | traduzione inglese della pagina |
| `lib/` | manifold-3d, three.js, opentype.js, qrcode-generator (con licenze) |

## Prove

```
node test/node-test.mjs   # geometria in tutte le forme e i modi, STL/3MF in out/
node test/e2e.mjs         # browser vero (playwright-core di Documents/officina): esempi, immagini, anello, download, inglese
```

## Pubblicazione

`powershell -File publish.ps1 "messaggio"` (API Git di GitHub via `gh`, perché `git push` dalla rete aziendale fallisce per SSL).

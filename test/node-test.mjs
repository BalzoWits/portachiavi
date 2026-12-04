// Prova in node: forme sintetiche (come le produce svg.js) -> portachiavi, in tutti i modi e forme.
// Controlla che i solidi siano chiusi, non vuoti, nelle misure attese; scrive gli STL in out/.
// Uso: node test/node-test.mjs
import Module from '../lib/manifold.js';
import { buildDesign, buildKeychain, merged, DEFAULTS } from '../keychain.js';
import { toSTL, to3MF } from '../export.js';
import { writeFileSync, mkdirSync } from 'node:fs';

const wasm = await Module();
wasm.setup();
mkdirSync('out', { recursive: true });

const circle = (cx, cy, r, n = 48) => Array.from({ length: n }, (_, k) => [cx + r * Math.cos((k / n) * 2 * Math.PI), cy + r * Math.sin((k / n) * 2 * Math.PI)]);
// unità SVG, Y in basso: una "O" (evenodd), una barra a tratto, un tondo chiaro che buca la barra
const ops = [
  { kind: 'fill', rule: 'evenodd', polys: [circle(30, 50, 25), circle(30, 50, 15)] },
  { kind: 'stroke', width: 8, lines: [{ pts: [[65, 25], [65, 75], [95, 75]], closed: false }] },
  { kind: 'fill', rule: 'nonzero', sub: true, polys: [circle(65, 50, 2)] },
  // tratto sottilissimo per l'avviso
  { kind: 'stroke', width: 0.6, lines: [{ pts: [[75, 30], [100, 30]], closed: false }] },
];

let fail = 0;
const check = (ok, msg) => { if (!ok) { fail++; console.log('  ERRORE', msg); } };

const design = buildDesign(wasm, ops, DEFAULTS);
const db = design.bounds();
check(Math.abs(db.max[0] - db.min[0] - DEFAULTS.width) < 0.01, `larghezza disegno ${db.max[0] - db.min[0]}`);
check(design.decompose().length >= 3, 'pezzi del disegno');

for (const shape of ['contorno', 'rettangolo', 'cerchio']) {
  for (const mode of ['rilievo', 'filo', 'inciso']) {
    const p = { ...DEFAULTS, shape, mode, ringAngle: shape === 'cerchio' ? 90 : 180 };
    const t0 = performance.now();
    const r = buildKeychain(wasm, design, p);
    const ms = Math.round(performance.now() - t0);
    const m = merged(r);
    const name = `${shape}-${mode}`;
    check(m.status() === 'NoError' && !m.isEmpty(), `${name}: solido non valido`);
    check(m.genus() >= 1, `${name}: manca il foro (genus ${m.genus()})`);
    const bb = m.boundingBox();
    const zTop = p.mode === 'rilievo' ? p.T + p.H : p.T;
    check(Math.abs(bb.max[2] - zTop) < 1e-3 && Math.abs(bb.min[2]) < 1e-3, `${name}: altezza ${bb.min[2]}..${bb.max[2]}`);
    check(r.info.twoColor === (mode === 'rilievo' || mode === 'filo'), `${name}: due colori`);
    if (r.top) check(r.base.intersect(r.top).volume() < 1e-3, `${name}: base e disegno si compenetrano`);
    console.log(`${name.padEnd(22)} ${r.info.size.map((v) => v.toFixed(1)).join(' x ')} mm  ${r.info.grams.toFixed(1)} g  genus ${m.genus()}  ${ms} ms  ${r.warnings.length ? '| ' + r.warnings.join(' | ') : ''}`);
    writeFileSync(`out/${name}.stl`, toSTL(m.getMesh()));
    if (r.top) writeFileSync(`out/${name}.3mf`, to3MF([{ name: 'Portachiavi', parts: [{ name: 'Base', mesh: r.base.getMesh(), extruder: 1 }, { name: 'Disegno', mesh: r.top.getMesh(), extruder: 2 }] }], { title: name }));
  }
}

// il tratto sottile (0,6 unità = 0,24 mm scalato) deve dare l'avviso; ingrossando di 0,35 (-> 0,94 mm) sparisce
const rThin = buildKeychain(wasm, design, { ...DEFAULTS, grow: 0 });
check(rThin.warnings.some((w) => w.includes('sottili')), 'manca avviso tratti sottili');
const rGrow = buildKeychain(wasm, design, { ...DEFAULTS, grow: 0.35 });
check(!rGrow.warnings.some((w) => w.includes('sottili')), 'avviso tratti sottili anche ingrossando');
// arrotonda: con 0 un quadrato resta a spigoli vivi (area piena del quadrato allargato), con 2 gli angoli si smussano
const sq = buildDesign(wasm, [{ kind: 'fill', rule: 'nonzero', polys: [[[0, 0], [40, 0], [40, 40], [0, 40]]] }], DEFAULTS);
const sharp = buildKeychain(wasm, sq, { ...DEFAULTS, ring: false, smooth: 0 }).outline.area();
const round = buildKeychain(wasm, sq, { ...DEFAULTS, ring: false, smooth: 2 }).outline.area();
check(Math.abs(sharp - 46 * 46) < 0.5, `arrotonda 0: area ${sharp.toFixed(2)} invece di 2116`);
check(round < sharp - 2, `arrotonda 2: angoli non smussati (${round.toFixed(2)})`);
// anello in tutte le direzioni: il foro deve restare libero (genus 1 nel rettangolo pieno in rilievo)
for (let a = 0; a < 360; a += 45) {
  const r = buildKeychain(wasm, design, { ...DEFAULTS, shape: 'rettangolo', ringAngle: a });
  const m = merged(r);
  check(m.status() === 'NoError' && m.decompose().length === 1, `anello a ${a}°: pezzi ${m.decompose().length}`);
}
// incisione troppo profonda
let err = '';
try { buildKeychain(wasm, design, { ...DEFAULTS, mode: 'inciso', T: 1.5, H: 1.2 }); } catch (e) { err = e.message; }
check(err.includes('base'), 'manca errore incisione troppo profonda');

// ---- testo (font veri), anello interno, bordo rialzato, retro
const { parse } = await import('../lib/opentype.module.js');
const { textSection } = await import('../text.js');
const { composeDesign } = await import('../keychain.js');
const { readFileSync } = await import('node:fs');
const font = (id) => { const b = readFileSync(`fonts/${id}.woff`); return parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
for (const id of ['montserrat-700', 'pacifico', 'bebas-neue', 'permanent-marker']) {
  const tx = textSection(wasm.CrossSection, font(id), 'Andrea\nJ 123', 6);
  const tb = tx.bounds();
  check(tx && !tx.isEmpty() && tb.max[1] - tb.min[1] > 12 && tb.max[1] - tb.min[1] < 20, `testo ${id}: altezza ${tb.max[1] - tb.min[1]}`);
  const r = buildKeychain(wasm, composeDesign(design, tx, { ...DEFAULTS, textPos: 'sotto' }), DEFAULTS);
  check(merged(r).status() === 'NoError', `testo ${id}: solido`);
  console.log(`testo ${id.padEnd(17)} ${r.info.size.map((v) => v.toFixed(1)).join(' x ')} mm ${r.warnings.join(' | ')}`);
}
const txt = textSection(wasm.CrossSection, font('montserrat-700'), 'CIAO', 6);
const tOnly = buildKeychain(wasm, composeDesign(null, txt, DEFAULTS), { ...DEFAULTS, ringAngle: 180 });
check(merged(tOnly).decompose().length === 1, 'solo testo: pezzi staccati');
for (const pos of ['sopra', 'destra', 'sinistra']) {
  const cd = composeDesign(design, txt, { ...DEFAULTS, textPos: pos });
  const b = cd.bounds(), d0 = design.bounds();
  const ok = pos === 'sopra' ? b.max[1] > d0.max[1] + 7 : pos === 'destra' ? b.max[0] > d0.max[0] + 15 : b.min[0] < d0.min[0] - 15;
  check(ok, `testo ${pos}: posizione`);
}
// anello interno: un pezzo solo, foro dentro la base, il disegno sta fuori dalla corona
const sqBig = buildDesign(wasm, [{ kind: 'fill', rule: 'nonzero', polys: [[[0, 0], [40, 0], [40, 30], [0, 30]], [[10, 10], [30, 10], [30, 20], [10, 20]].reverse()] }], DEFAULTS);
const rIn = buildKeychain(wasm, sqBig, { ...DEFAULTS, shape: 'rettangolo', margin: 9, ringType: 'interno' });
check(merged(rIn).decompose().length === 1 && merged(rIn).genus() >= 1, 'anello interno: solido');
check(rIn.info.size[1] < 30 + 18 + 0.1, `anello interno: sporge (${rIn.info.size})`);
// solo testo con foro interno: la base si allunga, il foro non tocca le lettere
const rInT = buildKeychain(wasm, txt, { ...DEFAULTS, shape: 'rettangolo', ringType: 'interno', ringAngle: 180 });
check(!rInT.warnings.some((w) => w.includes('taglia')), 'solo testo interno: il foro taglia le lettere');
check(rInT.info.size[0] > txt.bounds().max[0] - txt.bounds().min[0] + 2 * DEFAULTS.margin + 5, 'solo testo interno: base non allungata');
check(merged(rInT).decompose().length === 1, 'solo testo interno: pezzi');
check(rIn.inside.intersect(wasm.CrossSection.circle(rIn.ring.rh + 0.75, 48).translate(rIn.ring.center)).area() < 0.01, 'anello interno: disegno a meno di 0,8 mm dal foro');
// bordo rialzato nel secondo colore
const rRim = buildKeychain(wasm, design, { ...DEFAULTS, rim: true, rimWidth: 1.2 });
check(rRim.top.volume() > buildKeychain(wasm, design, DEFAULTS).top.volume() + 20, 'bordo rialzato mancante');
const rRimF = buildKeychain(wasm, design, { ...DEFAULTS, rim: true, mode: 'filo' });
check(rRimF.base.intersect(rRimF.top).volume() < 1e-3, 'bordo a filo: compenetrazione');
// retro: incisione dal basso, specchiata
const back = textSection(wasm.CrossSection, font('montserrat-700'), 'R', 8);
const rBack = buildKeychain(wasm, design, { ...DEFAULTS, shape: 'rettangolo' }, back);
const rNo = buildKeychain(wasm, design, { ...DEFAULTS, shape: 'rettangolo' });
check(rBack.base.volume() < rNo.base.volume() - 5, 'retro non inciso');
check(rBack.back.bounds().max[0] - rBack.ring.base[0] < -(back.bounds().min[0]) + 0.01, 'retro: R non specchiata');
const bottom = rBack.base.trimByPlane([0, 0, -1], -0.3); // fetta sotto z=0,3: deve avere i buchi della R
const topSlice = (m) => m.trimByPlane([0, 0, 1], 2.5).volume(); // fetta in alto: non deve cambiare
check(rNo.base.trimByPlane([0, 0, -1], -0.3).volume() - bottom.volume() > 0.3 * back.area() * 0.9, 'retro: lettere non scavate dal piatto');
check(Math.abs(topSlice(rBack.base) - topSlice(rNo.base)) < 1e-3, 'retro: incisione oltre la profondità');
let errB = '';
try { buildKeychain(wasm, design, { ...DEFAULTS, mode: 'filo', T: 2.2, H: 1.2, backDepth: 0.6 }, back); } catch (e) { errB = e.message; }
check(errB.includes('lascia meno'), 'manca errore intarsio + retro troppo profondi');

// QR sul retro riempito col secondo colore: due parti senza compenetrazione, il riempimento sta in 0..backDepth
const { qrSection } = await import('../qr.js');
const q = qrSection(wasm.CrossSection, 'https://balzowits.github.io/portachiavi/', 22);
check(q.modules === 29 && Math.abs(q.module - 22 / 29) < 1e-9, `QR: ${q.modules} moduli`);
const rQ = buildKeychain(wasm, design, { ...DEFAULTS, shape: 'cerchio', margin: 6, mode: 'inciso', backFill: true, backDepth: 0.6 }, q.cs);
check(rQ.top && rQ.info.twoColor, 'QR riempito: manca il secondo colore');
check(rQ.base.intersect(rQ.top).volume() < 1e-3, 'QR riempito: compenetrazione');
const tb = rQ.top.boundingBox();
check(Math.abs(tb.min[2]) < 1e-6 && Math.abs(tb.max[2] - 0.6) < 1e-6, `QR riempito: quote ${tb.min[2]}..${tb.max[2]}`);
check(!rQ.warnings.some((w) => w.includes('retro')), 'QR: esce dalla base');
check(Math.abs(rQ.top.volume() - q.cs.area() * 0.6) < 0.05 * q.cs.area(), 'QR: volume del riempimento');
writeFileSync('out/qr-retro.3mf', to3MF([{ name: 'Portachiavi', parts: [{ name: 'Base', mesh: rQ.base.getMesh(), extruder: 1 }, { name: 'Disegno', mesh: rQ.top.getMesh(), extruder: 2 }] }], { title: 'qr' }));

console.log(fail ? `\n${fail} ERRORI` : '\nTutto ok');
process.exit(fail ? 1 : 0);

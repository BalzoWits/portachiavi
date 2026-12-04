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

console.log(fail ? `\n${fail} ERRORI` : '\nTutto ok');
process.exit(fail ? 1 : 0);

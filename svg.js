// Lettura dell'SVG (solo browser: usa DOMParser tramite SVGLoader di three.js).
// Produce le "ops" che keychain.js trasforma in geometria: riempimenti e tratti, nell'ordine di pittura,
// in unità SVG con le trasformazioni già applicate.
import { Color } from 'three';
import { SVGLoader } from './lib/SVGLoader.js';

const lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

// colore chiaro (bianco, crema, grigio chiaro): con lightAsHoles le forme chiare tolgono invece di aggiungere
function isLight(paint) {
  if (!paint || /^url\(/i.test(paint)) return false;
  try { const c = new Color(); c.setStyle(paint); return lum(c) > 0.82; } catch { return false; }
}
const painted = (v) => v && v !== 'none' && v !== 'transparent';

// punti di un sotto-tracciato: le curve con tanti segmenti quanti ne servono per la tolleranza tol
function subPathPoints(sp, tol) {
  const out = [];
  for (const cv of sp.curves) {
    let n = 1;
    if (!cv.isLineCurve) n = Math.max(4, Math.min(160, Math.ceil(cv.getLength() / tol)));
    const pts = cv.getPoints(n);
    for (let i = out.length ? 1 : 0; i < pts.length; i++) out.push([pts[i].x, pts[i].y]);
  }
  // via i doppioni consecutivi e la chiusura ripetuta
  const clean = [];
  for (const q of out) { const l = clean[clean.length - 1]; if (!l || Math.hypot(l[0] - q[0], l[1] - q[1]) > 1e-9) clean.push(q); }
  if (clean.length > 2) { const a = clean[0], b = clean[clean.length - 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-9) clean.pop(); }
  return clean;
}

// text: contenuto del file .svg. Ritorna { ops, notes } (notes: avvisi su quello che non si è potuto leggere)
export function parseSVG(text, { lightAsHoles = true } = {}) {
  const notes = [];
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
  if (doc.querySelector('parsererror') || !doc.querySelector('svg')) throw new Error('Il file non è un SVG valido.');
  if (doc.querySelector('text')) notes.push('Il file contiene testo che non è stato convertito in tracciati: viene ignorato. In Inkscape: Tracciato > Da oggetto a tracciato; in Illustrator: Testo > Crea contorni.');
  if (doc.querySelector('image')) notes.push("Il file contiene immagini (foto, PNG): vengono ignorate, si usano solo le forme vettoriali.");

  const data = new SVGLoader().parse(text);
  // tolleranza delle curve: 1/400 della dimensione del disegno
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const path of data.paths) for (const sp of path.subPaths) for (const v of sp.getPoints(4)) {
    if (v.x < x0) x0 = v.x; if (v.x > x1) x1 = v.x; if (v.y < y0) y0 = v.y; if (v.y > y1) y1 = v.y;
  }
  const size = Math.max(x1 - x0, y1 - y0);
  if (!(size > 0)) throw new Error('Nel file non ci sono forme da usare.');
  const tol = size / 400;

  const ops = [];
  let lightFound = false;
  for (const path of data.paths) {
    const st = path.userData && path.userData.style ? path.userData.style : {};
    if (st.visibility === 'hidden' || st.display === 'none' || st.opacity === 0) continue;
    const subs = path.subPaths.map((sp) => ({ pts: subPathPoints(sp, tol), closed: sp.autoClose })).filter((s) => s.pts.length >= 2);
    if (!subs.length) continue;
    if (painted(st.fill) && st.fillOpacity !== 0) {
      const sub = lightAsHoles && isLight(st.fill);
      lightFound ||= sub;
      ops.push({ kind: 'fill', rule: st.fillRule === 'evenodd' ? 'evenodd' : 'nonzero', sub, polys: subs.filter((s) => s.pts.length >= 3).map((s) => s.pts) });
    }
    if (painted(st.stroke) && st.strokeOpacity !== 0 && st.strokeWidth > 0) {
      const sub = lightAsHoles && isLight(st.stroke);
      lightFound ||= sub;
      ops.push({ kind: 'stroke', width: st.strokeWidth, sub, lines: subs });
    }
  }
  if (!ops.length) throw new Error('Nel file non ci sono forme piene o contornate da usare.');
  return { ops, notes, lightFound };
}

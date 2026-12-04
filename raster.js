// Immagini raster (PNG, JPG, WebP...): l'immagine diventa una maschera, la maschera diventa contorni
// (trace.js, marching squares) e i contorni diventano una "op" di riempimento come quelle dell'SVG.
//  - con trasparenza (loghi PNG): la forma è la parte opaca; il quasi bianco è vuoto se lightAsHoles
//  - senza trasparenza (foto, JPG): la forma sono le parti scure, sopra la soglia (Otsu in automatico)
import { traceContours, padMask, simplifyClosed } from './trace.js';

const MAX = 800; // lato massimo in pixel su cui si lavora: abbastanza per un portachiavi, veloce da tracciare

// blob: file immagine. Ritorna { W, H, rgba, hasAlpha, otsu, dataUrl }
export async function loadRaster(blob) {
  const bmp = await createImageBitmap(blob);
  const s = Math.min(1, MAX / Math.max(bmp.width, bmp.height));
  const W = Math.max(1, Math.round(bmp.width * s)), H = Math.max(1, Math.round(bmp.height * s));
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const g = cv.getContext('2d', { willReadFrequently: true });
  g.drawImage(bmp, 0, 0, W, H);
  bmp.close && bmp.close();
  const rgba = g.getImageData(0, 0, W, H).data;
  let transparent = 0;
  for (let i = 3; i < rgba.length; i += 4) if (rgba[i] < 200) transparent++;
  const hasAlpha = transparent > 0.02 * W * H;
  const img = { W, H, rgba, hasAlpha, dataUrl: cv.toDataURL('image/png') };
  img.otsu = hasAlpha ? 128 : otsu(field(img, { invert: false, lightAsHoles: false }));
  return img;
}

const lum = (r, g, b) => (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;

// campo 0..255: quanto ogni pixel "è forma"
function field(img, { invert, lightAsHoles }) {
  const { W, H, rgba, hasAlpha } = img;
  const f = new Uint8Array(W * H);
  for (let i = 0, j = 0; j < f.length; i += 4, j++) {
    const a = rgba[i + 3] / 255, L = lum(rgba[i], rgba[i + 1], rgba[i + 2]);
    let v;
    if (hasAlpha) v = lightAsHoles && L > 0.82 ? 0 : a;
    else v = (1 - L) * a; // un pixel trasparente sparso conta come vuoto
    if (invert) v = 1 - v;
    f[j] = Math.round(v * 255);
  }
  return f;
}

// soglia di Otsu sull'istogramma del campo
function otsu(f) {
  const hist = new Float64Array(256);
  for (const v of f) hist[v]++;
  const n = f.length;
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sB = 0, wB = 0, best = 0, th = 128;
  for (let t = 0; t < 256; t++) {
    wB += hist[t];
    if (!wB) continue;
    const wF = n - wB;
    if (!wF) break;
    sB += t * hist[t];
    const mB = sB / wB, mF = (sum - sB) / wF;
    const between = wB * wF * (mB - mF) ** 2;
    if (between > best) { best = between; th = t; }
  }
  return Math.min(250, Math.max(5, th + 1));
}

// sfocatura 3x3: toglie la scalettatura dei pixel prima di tracciare
function blur(f, W, H) {
  const o = new Uint8Array(f.length);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let s = 0, n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      s += f[yy * W + xx]; n++;
    }
    o[y * W + x] = Math.round(s / n);
  }
  return o;
}

const polyArea = (q) => { let a = 0; for (let i = 0, j = q.length - 1; i < q.length; j = i++) a += (q[j][0] - q[i][0]) * (q[j][1] + q[i][1]); return Math.abs(a / 2); };

// ops per keychain.js, in pixel (Y in basso, come l'SVG)
export function rasterOps(img, { threshold = 128, invert = false, lightAsHoles = true } = {}) {
  const { W, H } = img;
  const f = blur(field(img, { invert, lightAsHoles }), W, H);
  const pad = padMask(f, W, H);
  const minArea = Math.max(4, (Math.max(W, H) * 0.006) ** 2); // via i puntini (polvere, rumore del JPG)
  const polys = traceContours(pad.field, pad.w, pad.h, threshold)
    .map((c) => simplifyClosed(c, 0.35))
    .filter((c) => c.length >= 3 && polyArea(c) > minArea);
  if (!polys.length) throw new Error("Con questa soglia nell'immagine non resta nessuna forma: sposta la soglia o prova \"Inverti\".");
  const notes = [];
  // forma che tocca tutti e quattro i bordi: quasi sempre è lo sfondo preso per disegno
  const touches = polys.some((c) => {
    let l = false, r = false, t = false, b = false;
    for (const [x, y] of c) { if (x < 2) l = true; if (x > W - 1) r = true; if (y < 2) t = true; if (y > H - 1) b = true; }
    return l && r && t && b;
  });
  if (touches) notes.push('La forma arriva su tutti i bordi dell\'immagine: forse sta prendendo lo sfondo. Prova "Inverti" o sposta la soglia.');
  return { ops: [{ kind: 'fill', rule: 'evenodd', polys }], notes, lightFound: false, mask: { f, W, H, threshold } };
}

// anteprima della maschera: in colore la forma presa, scuro il resto
export function drawMask(mask, canvas) {
  const { f, W, H, threshold } = mask;
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  const im = g.createImageData(W, H);
  for (let j = 0, i = 0; j < f.length; j++, i += 4) {
    const on = f[j] >= threshold;
    im.data[i] = on ? 232 : 22; im.data[i + 1] = on ? 194 : 22; im.data[i + 2] = on ? 122 : 27; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
}

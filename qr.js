// QR code -> CrossSection (mm, centrata, Y in alto). Modulo puro: encoder qrcode-generator (MIT) in lib/.
// size = lato del simbolo (solo i moduli, senza zona di rispetto).
// invert = false: si riempiono i moduli scuri (servono base chiara e secondo colore scuro).
// invert = true: si riempiono i moduli chiari e la zona di rispetto (base scura, secondo colore chiaro).
import qrcode from './lib/qrcode.js';

// UTF-8 (l'encoder di serie tronca i caratteri oltre 255: accenti, emoji)
qrcode.stringToBytes = (s) => Array.from(new TextEncoder().encode(s));

export const QUIET = 2; // moduli di zona di rispetto (lo standard ne chiede 4: gli scanner del telefono si accontentano)

export function qrSection(CrossSection, text, size, { invert = false, ecc = 'M' } = {}) {
  const data = String(text || '');
  if (!data) return null;
  const qr = qrcode(0, ecc);
  qr.addData(data, 'Byte');
  try { qr.make(); } catch { throw new Error('Il testo del QR è troppo lungo.'); }
  const n = qr.getModuleCount();
  const m = size / n;
  const polys = [];
  // un rettangolo per ogni serie di moduli uguali sulla riga: meno poligoni da unire
  const lo = invert ? -QUIET : 0, hi = invert ? n + QUIET : n;
  const want = (r, c) => {
    const inside = r >= 0 && c >= 0 && r < n && c < n;
    const dark = inside && qr.isDark(r, c);
    return invert ? !dark : dark;
  };
  for (let r = lo; r < hi; r++) {
    let c = lo;
    while (c < hi) {
      if (!want(r, c)) { c++; continue; }
      let e = c;
      while (e + 1 < hi && want(r, e + 1)) e++;
      // riga r dall'alto: y = -(r * m); quadrati leggermente sovrapposti perché l'unione sia pulita
      const x0 = c * m - size / 2, x1 = (e + 1) * m - size / 2;
      const y1 = size / 2 - r * m, y0 = size / 2 - (r + 1) * m;
      polys.push([[x0, y0 - 1e-4], [x1, y0 - 1e-4], [x1, y1 + 1e-4], [x0, y1 + 1e-4]]);
      c = e + 1;
    }
  }
  return { cs: new CrossSection(polys, 'Positive'), modules: n, module: m, quiet: QUIET * m };
}

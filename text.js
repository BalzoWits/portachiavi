// Testo -> CrossSection (mm, Y in alto, centrata sull'origine). Modulo puro: riceve il font già letto
// da opentype.js, gira anche in node.
// capH = altezza delle maiuscole in mm; più righe separate da a capo, centrate, interlinea 1,6 capH.

export function textSection(CrossSection, font, text, capH) {
  const lines = String(text || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!lines.length) return null;
  const os2 = font.tables && font.tables.os2;
  const capRatio = os2 && os2.sCapHeight ? os2.sCapHeight / font.unitsPerEm : 0.7;
  const size = capH / capRatio;
  const pitch = capH * 1.6;
  const contours = [];
  lines.forEach((line, i) => {
    const w = font.getAdvanceWidth(line, size);
    const y = i * pitch; // opentype: Y in basso, la riga successiva scende
    flatten(font.getPath(line, -w / 2, y, size).commands, contours);
  });
  if (!contours.length) return null;
  let cs = new CrossSection(contours, 'NonZero').simplify(0.01);
  if (cs.isEmpty()) return null;
  const b = cs.bounds();
  return cs.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2]);
}

// comandi del tracciato -> poligoni (Y ribaltata), curve a segmenti di ~0,25 mm
function flatten(commands, out) {
  let cur = [];
  let px = 0, py = 0;
  const push = (x, y) => cur.push([x, -y]);
  const close = () => { if (cur.length > 2) out.push(cur); cur = []; };
  const segs = (len) => Math.min(16, Math.max(1, Math.ceil(len / 0.25)));
  for (const c of commands) {
    if (c.type === 'M') { close(); push(c.x, c.y); px = c.x; py = c.y; }
    else if (c.type === 'L') { push(c.x, c.y); px = c.x; py = c.y; }
    else if (c.type === 'Q') {
      const n = segs(Math.hypot(c.x1 - px, c.y1 - py) + Math.hypot(c.x - c.x1, c.y - c.y1));
      for (let i = 1; i <= n; i++) {
        const t = i / n, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, d = t * t;
        push(a * px + b * c.x1 + d * c.x, a * py + b * c.y1 + d * c.y);
      }
      px = c.x; py = c.y;
    } else if (c.type === 'C') {
      const n = segs(Math.hypot(c.x1 - px, c.y1 - py) + Math.hypot(c.x2 - c.x1, c.y2 - c.y1) + Math.hypot(c.x - c.x2, c.y - c.y2));
      for (let i = 1; i <= n; i++) {
        const t = i / n, u = 1 - t;
        const a = u * u * u, b = 3 * u * u * t, e = 3 * u * t * t, d = t * t * t;
        push(a * px + b * c.x1 + e * c.x2 + d * c.x, a * py + b * c.y1 + e * c.y2 + d * c.y);
      }
      px = c.x; py = c.y;
    } else if (c.type === 'Z') close();
  }
  close();
}

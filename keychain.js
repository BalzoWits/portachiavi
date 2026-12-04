// Geometria del portachiavi: dal disegno 2D (forme lette dall'SVG) ai solidi da stampare.
// Modulo puro: gira nel browser e in node (test), riceve il modulo manifold già pronto.
//
// Riferimento di stampa: retro sul piatto (z = 0), faccia con il disegno in alto. Misure in mm.
// Piano XY con Y verso l'alto (nell'SVG la Y va in basso: si ribalta alla lettura).

export const DEFAULTS = {
  width: 40,          // larghezza del disegno
  grow: 0,            // ingrossa il disegno (offset), per i tratti troppo sottili
  shape: 'contorno',  // contorno | rettangolo | cerchio
  margin: 3,          // bordo della base attorno al disegno
  smooth: 2,          // contorno: arrotonda le rientranze (chiude gli spazi tra le lettere)
  fillHoles: true,    // contorno: niente buchi nella base (dentro la "O", tra le lettere)
  corner: 4,          // rettangolo: raggio degli angoli
  mode: 'rilievo',    // rilievo | filo | inciso | traforato
  T: 3,               // spessore della base
  H: 1.2,             // altezza del rilievo / profondità dell'incisione o dell'intarsio
  ring: true,
  ringAngle: 180,     // direzione dell'anello dal centro della base (gradi, 0 = destra, 90 = alto)
  hole: 5,            // diametro del foro
  ringWall: 2.6,      // materiale attorno al foro
  ringShift: 0,       // sposta l'anello più in fuori (+) o più dentro (-)
  minWidth: 0.8,      // tratto minimo stampabile (due passate di un ugello da 0,4)
};

export const LIMITS = { minBase: 0.6 }; // materiale minimo sotto un'incisione o un intarsio

const SEG = 64;
const area = (pts) => { let a = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += (pts[j][0] - pts[i][0]) * (pts[j][1] + pts[i][1]); return a / 2; };
const ccw = (pts) => (area(pts) < 0 ? pts.slice().reverse() : pts);
const fmt = (v, d = 1) => v.toFixed(d).replace('.', ',');

// ---------------------------------------------------------------- disegno
// ops (in unità SVG, Y in basso), nell'ordine di pittura:
//   { kind: 'fill', polys: [[[x,y],...],...], rule: 'evenodd'|'nonzero', sub }
//   { kind: 'stroke', lines: [{ pts, closed }], width, sub }
// sub = true: la forma toglie (colori chiari sopra lo scuro); altrimenti aggiunge.
// Ritorna il disegno in mm, centrato sull'origine, largo p.width (prima dell'ingrossamento).
export function buildDesign(wasm, ops, params) {
  const { CrossSection } = wasm;
  const p = { ...DEFAULTS, ...params };
  const flip = (pts) => pts.map(([x, y]) => [x, -y]);
  let acc = null;
  for (const op of ops) {
    let cs;
    if (op.kind === 'fill') {
      const polys = op.polys.filter((q) => q.length >= 3).map(flip);
      if (!polys.length) continue;
      cs = new CrossSection(polys, op.rule === 'evenodd' ? 'EvenOdd' : 'NonZero');
    } else if (op.kind === 'stroke') {
      cs = strokeSection(CrossSection, op.lines.map((l) => ({ pts: flip(l.pts), closed: l.closed })), op.width);
    } else continue;
    if (!cs || cs.isEmpty()) continue;
    if (op.sub) { if (acc) acc = acc.subtract(cs); }
    else acc = acc ? acc.add(cs) : cs;
  }
  if (!acc || acc.isEmpty()) return null;
  const b = acc.bounds();
  const w = b.max[0] - b.min[0], h = b.max[1] - b.min[1];
  if (!(w > 0) || !(h > 0)) return null;
  const s = p.width / w;
  return acc.translate([-(b.min[0] + b.max[0]) / 2, -(b.min[1] + b.max[1]) / 2]).scale([s, s]).simplify(0.004);
}

// tratto di una spezzata: un rettangolo per segmento e un tondo a ogni vertice, tutti CCW,
// uniti in una sola chiamata a Clipper (regola Positive)
function strokeSection(CrossSection, lines, width) {
  const r = width / 2;
  if (!(r > 0)) return null;
  const polys = [];
  const dot = (x, y) => { const q = []; for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; q.push([x + r * Math.cos(a), y + r * Math.sin(a)]); } return q; };
  for (const { pts, closed } of lines) {
    const P = closed ? [...pts, pts[0]] : pts;
    for (let i = 0; i + 1 < P.length; i++) {
      const [x0, y0] = P[i], [x1, y1] = P[i + 1];
      const L = Math.hypot(x1 - x0, y1 - y0);
      if (L < 1e-9) continue;
      const nx = (-(y1 - y0) / L) * r, ny = ((x1 - x0) / L) * r;
      polys.push(ccw([[x0 + nx, y0 + ny], [x0 - nx, y0 - ny], [x1 - nx, y1 - ny], [x1 + nx, y1 + ny]]));
    }
    for (const [x, y] of P) polys.push(dot(x, y));
  }
  return polys.length ? new CrossSection(polys, 'Positive') : null;
}

// solo i contorni esterni: toglie i buchi (le isole dentro i buchi restano comprese nell'esterno)
function outerOnly(CrossSection, cs) {
  const keep = cs.toPolygons().filter((q) => area(q) > 0);
  return keep.length ? new CrossSection(keep, 'NonZero') : cs;
}

// ultimo punto in cui il raggio da c in direzione d esce dal bordo dei poligoni (distanza da c)
function rayExit(polys, c, d) {
  let best = 0;
  for (const q of polys) {
    for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
      const ax = q[j][0] - c[0], ay = q[j][1] - c[1], bx = q[i][0] - c[0], by = q[i][1] - c[1];
      const ex = bx - ax, ey = by - ay;
      const den = d[0] * ey - d[1] * ex;
      if (Math.abs(den) < 1e-12) continue;
      const t = (ax * ey - ay * ex) / den;       // distanza lungo il raggio
      const u = (ax * d[1] - ay * d[0]) / den;    // posizione sul lato
      if (t > best && u >= 0 && u <= 1) best = t;
    }
  }
  return best;
}

// ---------------------------------------------------------------- portachiavi
// design: CrossSection in mm (da buildDesign). Ritorna i solidi e i dati per l'anteprima.
export function buildKeychain(wasm, design0, params) {
  const { CrossSection } = wasm;
  const p = { ...DEFAULTS, ...params };
  const warnings = [];
  if (!design0 || design0.isEmpty()) throw new Error('Il disegno è vuoto.');
  const design = p.grow > 0 ? design0.offset(p.grow, 'Round', 2, 24) : design0;
  const db = design.bounds();
  const c = [(db.min[0] + db.max[0]) / 2, (db.min[1] + db.max[1]) / 2];

  // ---- base
  let base;
  const margin = Math.max(0, p.margin);
  if (p.shape === 'rettangolo') {
    const w = db.max[0] - db.min[0] + 2 * margin, h = db.max[1] - db.min[1] + 2 * margin;
    const r = Math.max(0, Math.min(p.corner, w / 2 - 0.01, h / 2 - 0.01));
    base = CrossSection.square([w - 2 * r, h - 2 * r], true).translate(c);
    if (r > 0) base = base.offset(r, 'Round', 2, SEG);
  } else if (p.shape === 'cerchio') {
    let R = 0;
    for (const q of design.toPolygons()) for (const [x, y] of q) R = Math.max(R, Math.hypot(x - c[0], y - c[1]));
    base = CrossSection.circle(R + margin, SEG * 2).translate(c);
  } else {
    let o = p.fillHoles ? outerOnly(CrossSection, design) : design;
    const sm = Math.max(0, p.smooth);
    o = o.offset(margin + sm, 'Round', 2, SEG);
    if (sm > 0) o = o.offset(-sm, 'Round', 2, SEG);
    if (p.fillHoles) o = outerOnly(CrossSection, o);
    base = o;
  }
  if (base.isEmpty()) throw new Error('La base è vuota: aumenta il margine.');

  // ---- anello: tondo con il foro appena fuori dal bordo, raccordato alla base
  let outline = base, ring = null;
  if (p.ring) {
    const a = (p.ringAngle * Math.PI) / 180, d = [Math.cos(a), Math.sin(a)];
    const bb = base.bounds();
    const bc = [(bb.min[0] + bb.max[0]) / 2, (bb.min[1] + bb.max[1]) / 2];
    const edge = rayExit(base.toPolygons(), bc, d);
    const rh = p.hole / 2, Ro = rh + p.ringWall;
    const dist = edge + rh + Math.min(p.ringWall * 0.5, 1.2) + p.ringShift;
    const rc = [bc[0] + d[0] * dist, bc[1] + d[1] * dist];
    const ep = [bc[0] + d[0] * edge, bc[1] + d[1] * edge];
    const disc = CrossSection.circle(Ro, SEG).translate(rc);
    const tab = CrossSection.union([disc, CrossSection.circle(Ro * 0.85, SEG).translate(ep)]).hull();
    let joined = base.add(tab);
    // raccordo concavo dove l'anello incontra la base, solo nella zona dell'anello
    const f = Math.min(1.5, Ro * 0.5);
    const zone = CrossSection.circle(Ro * 2.6, SEG).translate([(rc[0] + ep[0]) / 2, (rc[1] + ep[1]) / 2]);
    joined = joined.add(joined.offset(f, 'Round', 2, 32).offset(-f, 'Round', 2, 32).intersect(zone));
    const holeCs = CrossSection.circle(rh, SEG).translate(rc);
    outline = joined.subtract(holeCs);
    ring = { center: rc, Ro, rh, base: bc };
    if (!design.intersect(CrossSection.circle(rh + 0.6, SEG).translate(rc)).isEmpty())
      warnings.push("Il foro dell'anello taglia il disegno: spostalo, allontanalo o aumenta il margine.");
  }

  // ---- disegno dentro la sagoma (non entra nel foro né esce dalla base)
  const inside = design.intersect(outline);
  if (inside.isEmpty()) throw new Error('Il disegno non cade dentro la base.');
  const T = p.T, H = p.H;
  const solids = { base: null, top: null };
  let printed2D; // quello che conta per lo spessore minimo
  if (p.mode === 'rilievo') {
    solids.base = outline.extrude(T);
    solids.top = inside.extrude(H).translate([0, 0, T]);
    printed2D = inside;
  } else if (p.mode === 'filo') {
    if (T - H < LIMITS.minBase) throw new Error(`L'intarsio (${fmt(H)} mm) lascia meno di ${fmt(LIMITS.minBase)} mm di base: aumenta lo spessore o riduci la profondità.`);
    solids.base = outline.extrude(T).subtract(inside.extrude(H + 0.01).translate([0, 0, T - H]));
    solids.top = inside.extrude(H).translate([0, 0, T - H]);
    printed2D = inside;
  } else if (p.mode === 'inciso') {
    if (T - H < LIMITS.minBase) throw new Error(`L'incisione (${fmt(H)} mm) lascia meno di ${fmt(LIMITS.minBase)} mm di base: aumenta lo spessore o riduci la profondità.`);
    solids.base = outline.extrude(T).subtract(inside.extrude(H + 1).translate([0, 0, T - H]));
    printed2D = inside;
  } else { // traforato
    const cut = outline.subtract(inside);
    if (cut.isEmpty()) throw new Error('Traforando il disegno non resta niente della base.');
    const pieces = cut.decompose();
    if (pieces.length > 1) {
      const n = pieces.length - 1;
      warnings.push(n === 1 ? '1 pezzo resta staccato (es. il centro di una "O"): cadrà via. Usa "In rilievo" o ingrossa il disegno.' : `${n} pezzi restano staccati (es. il centro delle "O"): cadranno via. Usa "In rilievo" o ingrossa il disegno.`);
    }
    solids.base = cut.extrude(T);
    printed2D = cut;
  }

  // ---- tratti troppo sottili: quello che sparisce con un'apertura morfologica di minWidth
  const rw = p.minWidth / 2;
  const opened = printed2D.offset(-rw, 'Round', 2, 16).offset(rw, 'Round', 2, 16);
  let thin = printed2D.subtract(opened.offset(0.02, 'Round', 2, 16));
  // scarto le punte degli angoli vivi (lo slicer le accorcia appena, non è un problema): conta solo una
  // zona sottile lunga almeno un paio di tratti. Una punta di 30° con tratto 0,8 lascia ~0,5 mm², la soglia è 0,96.
  const bits = thin.decompose().filter((x) => x.area() > 1.5 * p.minWidth * p.minWidth);
  thin = bits.length ? CrossSection.compose(bits) : null;
  const thinArea = thin ? thin.area() : 0;
  if (thinArea > 0.05) warnings.push(`Ci sono tratti più sottili di ${fmt(p.minWidth)} mm (in rosso): rischiano di non stamparsi. Prova "Ingrossa il disegno".`);

  const ob = outline.bounds();
  const total = p.mode === 'rilievo' ? T + H : T;
  const parts = [solids.base, solids.top].filter(Boolean);
  const volume = parts.reduce((s, m) => s + m.volume(), 0);
  return {
    base: solids.base, top: solids.top, outline, inside, thin, ring, warnings,
    info: {
      size: [ob.max[0] - ob.min[0], ob.max[1] - ob.min[1], total],
      volume,
      grams: (volume / 1000) * 1.24, // PLA pieno: stima per eccesso (in stampa c'è il riempimento)
      twoColor: !!solids.top,
    },
    center: [(ob.min[0] + ob.max[0]) / 2, (ob.min[1] + ob.max[1]) / 2],
  };
}

// unione dei due corpi per l'STL unico
export function merged(r) {
  return r.top ? r.base.add(r.top) : r.base;
}

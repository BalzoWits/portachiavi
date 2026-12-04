// Pagina: legge l'SVG, costruisce il portachiavi (keychain.js), anteprima three.js, export STL/3MF.
import * as THREE from 'three';
import { OrbitControls } from './lib/OrbitControls.js';
import Module from './lib/manifold.js';
import { DEFAULTS, buildDesign, buildKeychain, composeDesign, merged } from './keychain.js';
import { textSection } from './text.js';
import { qrSection } from './qr.js';
import { parse as parseFont } from './lib/opentype.module.js';
import { parseSVG } from './svg.js';
import { loadRaster, rasterOps, drawMask } from './raster.js';
import { toSTL, to3MF } from './export.js';
import { initI18n, t, isEn } from './i18n.js';
import * as EN from './i18n-en.js';

initI18n(EN);

const $ = (id) => document.getElementById(id);
const fmt = (v, d = 1) => (isEn ? v.toFixed(d) : v.toFixed(d).replace('.', ','));
const store = {
  get(k, d) { try { const v = localStorage.getItem('portachiavi.' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('portachiavi.' + k, JSON.stringify(v)); return true; } catch { return false; } },
};

// impostazioni di stampa: tabella nella pagina e metadati per oggetto nel 3MF (Bambu Studio / OrcaSlicer)
const PRINT = { layer: 0.2, walls: 3, infill: 20 };
const bambuSettings = { layer_height: String(PRINT.layer), wall_loops: String(PRINT.walls), sparse_infill_density: `${PRINT.infill}%`, enable_support: '0' };

// ---------------------------------------------------------------- parametri
const NUM = ['width', 'grow', 'margin', 'smooth', 'corner', 'T', 'H', 'ringAngle', 'hole', 'ringWall', 'ringShift', 'minWidth', 'threshold', 'textSize', 'textGap', 'rimWidth', 'backSize', 'backDepth', 'backWidth'];
const CHK = ['fillHoles', 'ring', 'lightAsHoles', 'invert', 'textOnly', 'rim', 'backInvert', 'backFill'];
const STR = ['text', 'backText', 'font', 'qrText']; // testi scritti dall'utente e font scelto
// parametri che keychain.js non conosce (immagini raster, testo)
const UI_DEFAULTS = { threshold: 128, invert: false, textSize: 6, backSize: 4, textOnly: false, text: '', backText: '', font: 'montserrat-700', backWidth: 25, backInvert: false, qrText: '', backKind: 'testo' };
const RADIO = ['shape', 'mode', 'textPos', 'ringType', 'backKind'];

// font del testo (OFL / Apache, licenze in fonts/licenses)
const FONTS = [
  ['montserrat-700', 'Montserrat Bold'],
  ['roboto-black', 'Roboto Black'],
  ['bebas-neue', 'Bebas Neue (alto e stretto)'],
  ['oswald-700', 'Oswald'],
  ['roboto-slab-700', 'Roboto Slab'],
  ['cinzel-700', 'Cinzel (classico)'],
  ['pacifico', 'Pacifico (corsivo)'],
  ['lobster', 'Lobster (corsivo)'],
  ['permanent-marker', 'Permanent Marker (pennarello)'],
  ['black-ops-one', 'Black Ops One (stencil)'],
];
for (const [id, name] of FONTS) { const o = document.createElement('option'); o.value = id; o.textContent = name; $('font').appendChild(o); }
const fonts = {}; // id -> font letto | promessa in corso
function getFont(id) {
  if (fonts[id] && !(fonts[id] instanceof Promise)) return fonts[id];
  if (!fonts[id]) {
    fonts[id] = fetch(`fonts/${id}.woff`).then((r) => r.arrayBuffer()).then((b) => { fonts[id] = parseFont(b); schedule(0); })
      .catch(() => { delete fonts[id]; setStatus(t('Non riesco a caricare il font'), true); });
  }
  return null;
}
const COLORS = ['color1', 'color2'];

function readParams() {
  const p = {};
  for (const k of NUM) { const v = parseFloat($(k).value.replace(',', '.')); p[k] = Number.isFinite(v) ? v : { ...DEFAULTS, ...UI_DEFAULTS }[k]; }
  for (const k of CHK) p[k] = $(k).checked;
  for (const k of RADIO) p[k] = document.querySelector(`input[name=${k}]:checked`).value;
  for (const k of COLORS) p[k] = $(k).value;
  for (const k of STR) p[k] = $(k).value;
  if (!FONTS.some(([id]) => id === p.font)) p.font = UI_DEFAULTS.font;
  // limiti minimi: un valore fuori scala non deve rompere la geometria
  p.width = Math.max(5, p.width); p.T = Math.max(0.6, p.T); p.H = Math.max(0.2, p.H);
  p.hole = Math.max(1, p.hole); p.ringWall = Math.max(0.8, p.ringWall); p.minWidth = Math.max(0.2, p.minWidth);
  p.margin = Math.max(0, p.margin); p.grow = Math.max(0, p.grow);
  p.textSize = Math.max(1, p.textSize); p.backSize = Math.max(1, p.backSize); p.rimWidth = Math.max(0.4, p.rimWidth);
  return p;
}

function writeParams(p) {
  for (const k of NUM) if (p[k] != null) $(k).value = p[k];
  for (const k of CHK) if (p[k] != null) $(k).checked = p[k];
  for (const k of RADIO) if (p[k] != null) { const r = document.querySelector(`input[name=${k}][value="${p[k]}"]`); if (r) r.checked = true; }
  for (const k of COLORS) if (p[k]) $(k).value = p[k];
  for (const k of STR) if (p[k] != null) $(k).value = p[k];
}

const SHAPE_HINT = {
  contorno: 'Segue la forma del disegno. "Arrotonda" è il raggio degli angoli e chiude le rientranze strette (tra le lettere): 0 = spigoli vivi.',
  rettangolo: 'Una targhetta rettangolare attorno al disegno, con gli angoli arrotondati.',
  cerchio: 'Un medaglione rotondo attorno al disegno.',
};
const BACK_HINT = {
  testo: 'Inciso nel lato appoggiato sul piatto e specchiato: si legge girando il portachiavi. Usa il font del testo. Per vederlo scegli la vista "Retro".',
  immagine: 'Incisa specchiata nel lato del piatto (SVG, oppure PNG/JPG con soglia automatica). "Inverti" scambia pieni e vuoti. Per vederla scegli la vista "Retro".',
  qr: 'Il QR si legge bene solo a due colori: attiva "Riempi col 2° colore". Servono moduli scuri su fondo chiaro: base chiara e secondo colore scuro, oppure "Inverti" con una base scura. Moduli da almeno 0,8 mm.',
};
const MODE_HINT = {
  rilievo: 'Il disegno sporge sopra la base: due colori con il cambio filamento, oppure uno solo.',
  filo: 'Il disegno è incassato nella base e arriva a filo: superficie liscia, a due colori.',
  inciso: 'Il disegno è scavato nella base. Un colore solo.',
};

function syncUi(p) {
  $('smoothWrap').hidden = p.shape !== 'contorno';
  $('fillHolesWrap').hidden = p.shape !== 'contorno';
  $('cornerWrap').hidden = p.shape !== 'rettangolo';
  $('shapeHint').textContent = SHAPE_HINT[p.shape];
  $('modeHint').textContent = MODE_HINT[p.mode];
  $('HLabel').textContent = p.mode === 'rilievo' ? 'Rilievo' : 'Profondità';
  $('color2').closest('label').hidden = !(p.mode === 'rilievo' || p.mode === 'filo');
  $('ringBox').hidden = !p.ring;
  $('rimBox').hidden = p.mode === 'inciso';
  $('backTextBox').hidden = p.backKind !== 'testo';
  $('backImgBox').hidden = p.backKind !== 'immagine';
  $('backQrBox').hidden = p.backKind !== 'qr';
  $('backSizeRow').hidden = p.backKind === 'testo';
  $('backHint').textContent = BACK_HINT[p.backKind];
  $('backImgName').textContent = state.backImg ? state.backImg.name : t('nessuna immagine');
  $('backImgClear').hidden = !state.backImg;
  $('rimWidthWrap').hidden = !p.rim;
  if (document.activeElement !== $('ringAngleRange')) $('ringAngleRange').value = ((Math.round(p.ringAngle) % 360) + 360) % 360;
  const raster = state.kind === 'img';
  $('rasterBox').hidden = !raster;
  $('svgHint').hidden = raster;
  $('thresholdTxt').textContent = String(Math.round(p.threshold));
}

// ---------------------------------------------------------------- stato
const state = {
  wasm: null,
  kind: null,                   // 'svg' | 'img'
  svg: null, img: null, name: '', // testo dell'SVG o immagine letta (raster.js), nome del file
  parsed: null,                 // { ops, notes, lightFound }
  parsedKey: '',
  design: null, designKey: '',
  text: null, textKey: '', back: null, backKey: '', backNotes: [],
  backImg: null, // immagine del retro: { id, kind: 'svg'|'img', svg, img, name }
  result: null,
};

function setStatus(msg, err = false) {
  const s = $('status');
  s.textContent = msg;
  s.classList.toggle('err', err);
}

function showWarnings(list, notes = []) {
  const ul = $('warnings');
  ul.innerHTML = '';
  for (const n of notes) { const li = document.createElement('li'); li.className = 'note'; li.textContent = n; ul.appendChild(li); }
  for (const w of list) { const li = document.createElement('li'); li.textContent = w; ul.appendChild(li); }
}

// ---------------------------------------------------------------- anteprima
const viewer = $('viewer');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
viewer.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x141418);
const camera = new THREE.PerspectiveCamera(35, 1, 0.5, 5000);
camera.up.set(0, 0, 1);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
scene.add(new THREE.HemisphereLight(0xffffff, 0x404050, 1.6));
const sun = new THREE.DirectionalLight(0xffffff, 1.8);
sun.position.set(-60, -80, 160);
scene.add(sun);
const fill = new THREE.DirectionalLight(0xffffff, 0.5);
fill.position.set(80, 60, 40);
scene.add(fill);
const grid = new THREE.GridHelper(300, 30, 0x34343c, 0x26262c);
grid.rotation.x = Math.PI / 2;
grid.position.z = -0.01;
scene.add(grid);

const group = new THREE.Group();
scene.add(group);
const matBase = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0.05 });
const matTop = new THREE.MeshStandardMaterial({ roughness: 0.5, metalness: 0.05 });
const matThin = new THREE.MeshBasicMaterial({ color: 0xff4d4d });
const matBack = new THREE.MeshBasicMaterial({ color: 0x0b0b0e });

function geomOf(mesh) {
  const { vertProperties: V, triVerts: T, numProp: np } = mesh;
  const pos = new Float32Array(T.length * 3);
  for (let i = 0; i < T.length; i++) { const v = T[i] * np; pos[3 * i] = V[v]; pos[3 * i + 1] = V[v + 1]; pos[3 * i + 2] = V[v + 2]; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.computeVertexNormals(); // non indicizzata: normali per faccia, spigoli netti
  return g;
}

// vista Retro: il portachiavi si gira (rotazione attorno a Y), così il testo specchiato si legge
function placeGroup() {
  const back = document.querySelector('input[name=view]:checked').value === 'back';
  const r = state.result;
  group.rotation.y = back ? Math.PI : 0;
  group.position.set(back && r ? 2 * r.center[0] : 0, 0, back && r ? r.info.size[2] : 0);
  grid.visible = true;
}

function showResult(r, p) {
  for (const c of [...group.children]) { group.remove(c); c.geometry.dispose(); }
  placeGroup();
  matBase.color.set(p.color1);
  matTop.color.set(p.color2);
  group.add(new THREE.Mesh(geomOf(r.base.getMesh()), matBase));
  if (r.top) group.add(new THREE.Mesh(geomOf(r.top.getMesh()), matTop));
  // fondo dell'incisione del retro, più scuro: senza, dalla vista Retro si vede appena
  if (r.back && !r.back.isEmpty() && !p.backFill) {
    group.add(new THREE.Mesh(geomOf(r.back.extrude(0.02).translate([0, 0, p.backDepth - 0.05]).getMesh()), matBack));
  }
  if (r.thin) {
    const z = p.mode === 'rilievo' ? p.T + p.H : p.T;
    const m = new THREE.Mesh(geomOf(r.thin.extrude(0.06).translate([0, 0, z + 0.02]).getMesh()), matThin);
    group.add(m);
  }
}

let fitted = false;
function fitCamera(view) {
  const r = state.result;
  const s = r ? Math.max(r.info.size[0], r.info.size[1]) : 60;
  const c = r ? r.center : [0, 0];
  const d = s * 2.1 + 20;
  controls.target.set(c[0], c[1], 0);
  placeGroup();
  if (view === 'top' || view === 'back') camera.position.set(c[0], c[1] - 0.001, d * 1.05);
  else camera.position.set(c[0] - d * 0.25, c[1] - d * 0.75, d * 0.7);
  controls.update();
  fitted = true;
}

function resize() {
  const w = viewer.clientWidth, h = viewer.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(viewer);
renderer.setAnimationLoop(() => { controls.update(); renderer.render(scene, camera); });

// ---- trascinamento dell'anello nell'anteprima
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
function hitPlane(ev) {
  const r = state.result, p = readParams();
  if (!r || !r.ring || document.querySelector('input[name=view]:checked').value === 'back') return null;
  const rect = renderer.domElement.getBoundingClientRect();
  ndc.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const pt = new THREE.Vector3();
  if (!ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 0, 1), -p.T), pt)) return null;
  return pt;
}
const onRing = (pt) => { const g = state.result.ring; return pt && Math.hypot(pt.x - g.center[0], pt.y - g.center[1]) < g.Ro + 1.5; };
let dragging = false;
renderer.domElement.addEventListener('pointerdown', (ev) => {
  const pt = hitPlane(ev);
  if (!pt || !onRing(pt)) return;
  dragging = true;
  controls.enabled = false;
  viewer.classList.add('drag-ring');
  renderer.domElement.setPointerCapture(ev.pointerId);
  ev.stopImmediatePropagation();
}, { capture: true });
renderer.domElement.addEventListener('pointermove', (ev) => {
  const pt = hitPlane(ev);
  if (!dragging) { viewer.classList.toggle('over-ring', !!pt && !!state.result && onRing(pt)); return; }
  if (!pt) return;
  const b = state.result.ring.base;
  let a = (Math.atan2(pt.y - b[1], pt.x - b[0]) * 180) / Math.PI;
  if (a < 0) a += 360;
  $('ringAngle').value = Math.round(a) % 360;
  schedule(0);
});
const endDrag = () => { if (!dragging) return; dragging = false; controls.enabled = true; viewer.classList.remove('drag-ring'); };
renderer.domElement.addEventListener('pointerup', endDrag);
renderer.domElement.addEventListener('pointercancel', endDrag);

// ---------------------------------------------------------------- costruzione
let timer = 0, building = false, again = false;
function schedule(ms = 80) {
  clearTimeout(timer);
  timer = setTimeout(rebuild, ms);
}

function rebuild() {
  if (building) { again = true; return; }
  building = true;
  try { build(); } finally {
    building = false;
    if (again) { again = false; schedule(0); }
  }
}

function build() {
  const p = readParams();
  syncUi(p);
  store.set('params', p);
  if (!state.wasm || !state.kind) return;
  const hasText = !!p.text.trim(), hasBack = p.backKind === 'testo' && !!p.backText.trim();
  const font = hasText || hasBack ? getFont(p.font) : null;
  if ((hasText || hasBack) && !font) { setStatus(t('Carico il font…')); return; }
  $('busy').classList.add('on');
  const t0 = performance.now();
  try {
    const { CrossSection } = state.wasm;
    const tk = `${p.font}|${p.text}|${p.textSize}`;
    if (state.textKey !== tk) { state.text = hasText ? textSection(CrossSection, font, p.text, p.textSize) : null; state.textKey = tk; }
    const bk = backKey(p);
    if (state.backKey !== bk) { buildBack(p, font); state.backKey = bk; }
    let design = null, notes = [];
    if (p.textOnly) {
      if (!state.text) throw new Error('Scrivi un testo o togli "Solo testo".');
    } else {
      const pk = state.kind === 'img' ? `img|${p.lightAsHoles}|${p.threshold}|${p.invert}` : `svg|${p.lightAsHoles}`;
      if (!state.parsed || state.parsedKey !== pk) {
        state.parsed = null;
        state.parsed = state.kind === 'img'
          ? rasterOps(state.img, { threshold: p.threshold, invert: p.invert, lightAsHoles: p.lightAsHoles })
          : parseSVG(state.svg, { lightAsHoles: p.lightAsHoles });
        state.parsedKey = pk;
        state.designKey = '';
        if (state.parsed.mask) drawMask(state.parsed.mask, $('maskPrev'));
      }
      const dk = `${pk}|${p.width}`;
      if (state.designKey !== dk) {
        state.design = buildDesign(state.wasm, state.parsed.ops, p);
        state.designKey = dk;
      }
      if (!state.design) throw new Error('Il disegno è vuoto: forse è tutto chiaro? Prova a togliere "Le parti chiare sono vuoti".');
      design = state.design;
      notes = state.parsed.notes;
    }
    const r = buildKeychain(state.wasm, composeDesign(design, state.text, p), p, state.back);
    state.result = r;
    showResult(r, p);
    if (!fitted) fitCamera(document.querySelector('input[name=view]:checked').value);
    showWarnings([...r.warnings, ...state.backNotes], notes);
    showInfo(r, p);
    $('empty').hidden = true;
    setDownloads(true, r);
    setStatus(t('Pronto') + ` · ${Math.round(performance.now() - t0)} ms`);
  } catch (e) {
    console.warn(e); // errori del disegno o dei parametri: il messaggio va nella pagina
    state.result = null;
    for (const c of [...group.children]) { group.remove(c); c.geometry.dispose(); }
    showWarnings([String(e && e.message ? e.message : e)], state.parsed ? state.parsed.notes : []);
    $('info').innerHTML = '';
    $('sizeTxt').textContent = '';
    setDownloads(false);
    setStatus(t('Da correggere'), true);
  } finally {
    $('busy').classList.remove('on');
  }
}

// ---- retro: testo, immagine o QR, in mm e centrato (keychain.js lo specchia e lo incide)
function backKey(p) {
  if (p.backKind === 'testo') return `t|${p.font}|${p.backText}|${p.backSize}`;
  if (p.backKind === 'qr') return `q|${p.qrText}|${p.backWidth}|${p.backInvert}|${p.backFill}`;
  return `i|${state.backImg ? state.backImg.id : ''}|${p.backWidth}|${p.backInvert}`;
}

function buildBack(p, font) {
  const { CrossSection } = state.wasm;
  state.back = null; state.backNotes = [];
  if (p.backKind === 'testo') {
    if (p.backText.trim()) state.back = textSection(CrossSection, font, p.backText, p.backSize);
  } else if (p.backKind === 'qr') {
    if (!p.qrText) return;
    const q = qrSection(CrossSection, p.qrText, p.backWidth, { invert: p.backInvert });
    state.back = q.cs;
    if (q.module < 0.8) state.backNotes.push(`I quadratini del QR sono di ${fmt(q.module, 2)} mm: sotto 0,8 mm rischiano di non leggersi. Ingrandisci il QR o accorcia il testo.`);
    if (!p.backFill) state.backNotes.push('Un QR solo inciso, dello stesso colore della base, si legge male: attiva "Riempi col 2° colore".');
  } else if (state.backImg) {
    const b = state.backImg;
    const parsed = b.kind === 'svg' ? parseSVG(b.svg, { lightAsHoles: true }) : rasterOps(b.img, { threshold: b.img.otsu, invert: p.backInvert, lightAsHoles: true });
    let cs = buildDesign(state.wasm, parsed.ops, { width: p.backWidth });
    if (!cs) throw new Error('L\'immagine del retro è vuota.');
    if (b.kind === 'svg' && p.backInvert) { // SVG: inverti = rettangolo attorno meno il disegno
      const bb = cs.bounds();
      cs = CrossSection.square([bb.max[0] - bb.min[0] + 2, bb.max[1] - bb.min[1] + 2], true).subtract(cs);
    }
    state.back = cs;
    state.backNotes.push(...parsed.notes);
  }
}

async function loadBackFile(f, restore = null) {
  try {
    if (restore ? restore.kind === 'svg' : (/\.svg$/i.test(f.name) || f.type === 'image/svg+xml')) {
      const svg = restore ? restore.data : await f.text();
      state.backImg = { id: Date.now(), kind: 'svg', svg, name: restore ? restore.name : f.name };
      if (!restore) store.set('backSrc', svg.length < 1.5e6 ? { kind: 'svg', name: f.name, data: svg } : null);
    } else {
      const blob = restore ? await (await fetch(restore.data)).blob() : f;
      const img = await loadRaster(blob);
      state.backImg = { id: Date.now(), kind: 'img', img, name: restore ? restore.name : f.name };
      if (!restore && !store.set('backSrc', img.dataUrl.length < 3e6 ? { kind: 'img', name: f.name, data: img.dataUrl } : null)) store.set('backSrc', null);
    }
  } catch {
    showWarnings(['Non riesco a leggere questa immagine. Prova a salvarla come PNG o JPG.']);
    return;
  }
  schedule(0);
}
$('backImgBtn').onclick = () => $('backFile').click();
$('backFile').onchange = (e) => { if (e.target.files[0]) loadBackFile(e.target.files[0]); e.target.value = ''; };
$('backImgClear').onclick = () => { state.backImg = null; store.set('backSrc', null); schedule(0); };

function showInfo(r, p) {
  const [w, h, z] = r.info.size;
  $('sizeTxt').textContent = `${fmt(w)} × ${fmt(h)} × ${fmt(z)} mm`;
  const rows = [
    ['Dimensioni', `${fmt(w)} × ${fmt(h)} × ${fmt(z)} mm`],
    ['Volume', `${fmt(r.info.volume / 1000, 2)} cm³`],
    ['Peso PLA', `${fmt(r.info.grams * 0.6)}–${fmt(r.info.grams)} g`],
    ['Colori', r.info.twoColor ? 'due (filamenti 1 e 2)' : 'uno'],
  ];
  $('info').innerHTML = '';
  for (const [k, v] of rows) {
    const dt = document.createElement('dt'); dt.textContent = k;
    const dd = document.createElement('dd'); dd.textContent = v;
    $('info').append(dt, dd);
  }
}

function settingsTable() {
  const rows = [
    ['Altezza layer', `${fmt(PRINT.layer)} mm`],
    ['Pareti', String(PRINT.walls)],
    ['Riempimento', `${PRINT.infill}%`],
    ['Supporti', 'no'],
    ['Posizione', 'retro sul piatto'],
  ];
  const tb = $('settings');
  tb.innerHTML = '';
  for (const [k, v] of rows) {
    const tr = document.createElement('tr');
    const th = document.createElement('th'); th.textContent = k;
    const td = document.createElement('td'); td.textContent = v;
    tr.append(th, td); tb.appendChild(tr);
  }
}

// ---------------------------------------------------------------- download
function setDownloads(on, r) {
  for (const id of ['dl3mf', 'dl3mfTop', 'dlStl']) $(id).disabled = !on;
  $('dlBase').disabled = !(on && r && r.top);
  $('dlTop').disabled = !(on && r && r.top);
}

function save(bytes, name, type) {
  const url = URL.createObjectURL(new Blob([bytes], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
const baseName = () => 'portachiavi-' + ((readParams().textOnly ? readParams().text.split('\n')[0] : state.name || 'disegno').replace(/\.svg$/i, '').replace(/[^\w\-]+/g, '_').slice(0, 40) || 'disegno');

function download3MF() {
  const r = state.result;
  if (!r) return;
  const parts = r.top
    ? [{ name: t('Base'), mesh: r.base.getMesh(), extruder: 1 }, { name: t('Disegno'), mesh: r.top.getMesh(), extruder: 2 }]
    : [{ name: t('Portachiavi'), mesh: r.base.getMesh(), extruder: 1 }];
  const bytes = to3MF([{ name: t('Portachiavi'), parts, settings: bambuSettings }], {
    title: baseName(), offset: [-r.center[0], -r.center[1]],
    meta: { Description: t('Portachiavi generato con Portachiavi 3D') },
  });
  save(bytes, baseName() + '.3mf', 'model/3mf');
}
$('dl3mf').onclick = download3MF;
$('dl3mfTop').onclick = download3MF;
$('dlStl').onclick = () => state.result && save(toSTL(merged(state.result).getMesh()), baseName() + '.stl', 'model/stl');
$('dlBase').onclick = () => state.result && save(toSTL(state.result.base.getMesh()), baseName() + '-base.stl', 'model/stl');
$('dlTop').onclick = () => state.result && state.result.top && save(toSTL(state.result.top.getMesh()), baseName() + '-disegno.stl', 'model/stl');

// ---------------------------------------------------------------- file
function newSource(kind, name) {
  state.kind = kind; state.name = name;
  state.parsed = null; state.design = null; state.designKey = ''; state.parsedKey = '';
  $('fileName').textContent = name;
  store.set('name', name);
  store.set('kind', kind);
  fitted = false;
}

function loadSVG(text, name) {
  newSource('svg', name);
  state.svg = text; state.img = null;
  store.set('svg', text.length < 1.5e6 ? text : null);
  store.set('img', null);
  schedule(0);
}

// keepThreshold: alla riapertura della pagina si tiene la soglia salvata invece di ricalcolarla
async function loadImage(blob, name, keepThreshold = false) {
  let img;
  try { img = await loadRaster(blob); } catch {
    showWarnings(['Non riesco a leggere questa immagine. Prova a salvarla come PNG o JPG.']);
    return;
  }
  newSource('img', name);
  state.img = img; state.svg = null;
  if (!keepThreshold) { $('threshold').value = img.otsu; $('invert').checked = false; }
  store.set('svg', null);
  if (!store.set('img', img.dataUrl.length < 3e6 ? img.dataUrl : null)) store.set('img', null);
  schedule(0);
}

async function openFile(f) {
  if (!f) return;
  if (/\.svg$/i.test(f.name) || f.type === 'image/svg+xml') return loadSVG(await f.text(), f.name);
  if (/^image\//.test(f.type) || /\.(png|jpe?g|webp|gif|bmp)$/i.test(f.name)) return loadImage(f, f.name);
  showWarnings(['Formato non riconosciuto: usa un file SVG, PNG o JPG.']);
}

$('autoThreshold').onclick = () => { if (state.img) { $('threshold').value = state.img.otsu; $('invert').checked = false; schedule(0); } };

const drop = $('drop');
drop.onclick = () => $('file').click();
drop.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('file').click(); } };
$('file').onchange = (e) => { openFile(e.target.files[0]); e.target.value = ''; };
for (const ev of ['dragenter', 'dragover']) document.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add('over'); });
for (const ev of ['dragleave', 'drop']) document.addEventListener(ev, (e) => { e.preventDefault(); if (ev === 'drop' || !e.relatedTarget) drop.classList.remove('over'); });
document.addEventListener('drop', (e) => openFile(e.dataTransfer && e.dataTransfer.files[0]));

async function loadExample(id) {
  const res = await fetch(`esempi/${id}.svg`);
  loadSVG(await res.text(), `${id}.svg`);
}
for (const b of document.querySelectorAll('[data-ex]')) b.onclick = () => loadExample(b.dataset.ex);

// ---------------------------------------------------------------- avvio
for (const el of document.querySelectorAll('.panel input, .panel textarea, .panel select')) {
  if (el.type === 'file') continue;
  el.addEventListener('input', () => schedule(el.type === 'range' ? 20 : 120));
  el.addEventListener('change', () => schedule(0));
}
// cursore dei gradi -> campo numerico (il campo è il parametro vero)
$('ringAngleRange').addEventListener('input', () => { $('ringAngle').value = $('ringAngleRange').value; schedule(20); });
for (const r of document.querySelectorAll('input[name=view]')) r.addEventListener('change', () => fitCamera(r.value));

writeParams({ ...DEFAULTS, ...UI_DEFAULTS, ...store.get('params', {}) });
syncUi(readParams());
settingsTable();

window.portachiavi = { state, camera, controls, fitCamera, rebuild, loadSVG, openFile, loadBackFile };

Module().then(async (w) => {
  w.setup();
  state.wasm = w;
  const backSrc = store.get('backSrc', null);
  if (backSrc) await loadBackFile(null, backSrc);
  const svg = store.get('svg', null), img = store.get('img', null);
  if (store.get('kind', 'svg') === 'img' && img) await loadImage(await (await fetch(img)).blob(), store.get('name', 'immagine.png'), true);
  else if (svg) loadSVG(svg, store.get('name', 'disegno.svg'));
  else loadExample('cuore');
}).catch((e) => setStatus(t('Errore nel caricare il motore 3D: ') + e.message, true));

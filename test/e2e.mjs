// Prova nel browser vero (Chrome headless con swiftshader). Screenshot e download in out/.
// Uso: node test/e2e.mjs   (usa playwright-core installato in Documents/officina)
import http from 'node:http';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { extname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { homedir } from 'node:os';

const { chromium } = await import(pathToFileURL(join(homedir(), 'Documents/officina/node_modules/playwright-core/index.mjs')).href);
const root = resolve('.');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm', '.svg': 'image/svg+xml' };
const server = http.createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  try { const data = await readFile(join(root, p)); res.writeHead(200, { 'Content-Type': MIME[extname(p)] || 'application/octet-stream' }); res.end(data); } catch { res.writeHead(404); res.end(); }
}).listen(8767);

await mkdir('out', { recursive: true });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 1360, height: 860 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error' && !/torna\.js|404/.test(m.text())) errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message));

const ready = async () => {
  await page.waitForFunction(() => /Pronto|Ready|Da correggere|Needs/.test(document.getElementById('status').textContent), null, { timeout: 60000 });
  await page.waitForTimeout(400);
};
const status = () => page.textContent('#status');
const warns = () => page.$$eval('#warnings li', (l) => l.map((x) => x.textContent));
const shot = (n) => page.screenshot({ path: `out/${n}.png` });
let fail = 0;
const check = (ok, msg) => { if (!ok) { fail++; console.log('  ERRORE', msg); } };

try {
  await page.goto('http://localhost:8767/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await ready();
  console.log('cuore:', await status(), await page.textContent('#sizeTxt'));
  check(!(await page.isDisabled('#dl3mf')), '3MF non attivo');
  await shot('1-cuore');

  for (const ex of ['stella', 'fulmine', 'fantasma']) {
    await page.click(`[data-ex=${ex}]`);
    await page.waitForFunction((n) => document.getElementById('fileName').textContent === n + '.svg', ex);
    await ready();
    console.log(`${ex}:`, await status(), await page.textContent('#sizeTxt'), JSON.stringify(await warns()));
    check(/Pronto/.test(await status()), `${ex} non pronto`);
    await shot(`2-${ex}`);
  }

  // fantasma a filo, base rettangolare
  await page.click('label:has(input[name=mode][value=filo])');
  await page.click('label:has(input[name=shape][value=rettangolo])');
  await ready();
  await shot('3-fantasma-filo-rett');
  // inciso con il cerchio
  await page.click('label:has(input[name=mode][value=inciso])');
  await page.click('label:has(input[name=shape][value=cerchio])');
  await ready();
  await shot('4-fantasma-inciso');
  // gradi dell'anello scritti a mano
  await page.fill('#ringAngle', '0');
  await page.press('#ringAngle', 'Tab');
  await ready();
  check((await page.inputValue('#ringAngleRange')) === '0', 'cursore non allineato ai gradi');
  const rc = await page.evaluate(() => window.portachiavi.state.result.ring.center);
  check(rc[0] > 20 && Math.abs(rc[1]) < 5, `anello a 0 gradi non a destra (${rc})`);
  // vista dall'alto e trascinamento dell'anello: da sinistra (180°) verso l'alto
  await page.click('label:has(input[name=mode][value=rilievo])');
  await page.click('label:has(input[name=shape][value=contorno])');
  await ready();
  await page.click('label:has(input[name=view][value=top])');
  await page.waitForTimeout(600);
  const pos = await page.evaluate(() => {
    const { state, camera } = window.portachiavi;
    const THREE_v = (x, y, z) => { const v = camera.position.clone().set(x, y, z).project(camera); return v; };
    const rc = state.result.ring.center, T = 3;
    const cv = document.querySelector('#viewer canvas').getBoundingClientRect();
    const toPx = (x, y) => { const v = THREE_v(x, y, T); return [cv.left + (v.x + 1) / 2 * cv.width, cv.top + (1 - v.y) / 2 * cv.height]; };
    const b = state.result.ring.base;
    return { from: toPx(rc[0], rc[1]), to: toPx(b[0], b[1] + 40) };
  });
  await page.mouse.move(...pos.from);
  await page.mouse.down();
  await page.mouse.move(pos.to[0], pos.to[1], { steps: 8 });
  await page.mouse.up();
  await ready();
  const ang = Number(await page.inputValue('#ringAngle'));
  console.log('anello trascinato a', ang, '°');
  check(ang > 60 && ang < 120, `anello non spostato in alto (${ang})`);
  await shot('5-anello-alto');

  check(ang > 60 && ang < 120, `cursore non aggiornato dal trascinamento`);
  // testo sotto il disegno, font corsivo, bordo rialzato
  await page.fill('#text', 'Andrea');
  await page.selectOption('#font', 'pacifico');
  await page.check('#rim');
  await ready();
  console.log('testo + bordo:', await status(), await page.textContent('#sizeTxt'), JSON.stringify(await warns()));
  check(/Pronto/.test(await status()), 'testo non pronto');
  await page.click('label:has(input[name=view][value=persp])');
  await page.waitForTimeout(500);
  await shot('10-testo-bordo');
  // solo testo, anello interno, retro inciso
  await page.check('#textOnly');
  await page.click('label:has(input[name=shape][value=rettangolo])');
  await page.click('label:has(input[name=ringType][value=interno])');
  await page.fill('#ringAngle', '180'); await page.press('#ringAngle', 'Tab');
  await page.fill('#margin', '4');
  await page.fill('#backText', 'tel 333 1234567');
  await page.fill('#backSize', '3');
  await page.selectOption('#font', 'montserrat-700');
  await ready();
  console.log('solo testo interno + retro:', await status(), await page.textContent('#sizeTxt'), JSON.stringify(await warns()));
  check(/Pronto/.test(await status()), 'solo testo non pronto');
  await page.click('label:has(input[name=view][value=top])'); await page.waitForTimeout(500);
  await shot('11-solo-testo-interno');
  await page.click('label:has(input[name=view][value=back])'); await page.waitForTimeout(500);
  await shot('12-retro');
  // retro: QR riempito, poi immagine SVG
  await page.uncheck('#textOnly');
  await page.click('label:has(input[name=shape][value=cerchio])');
  await page.click('label:has(input[name=ringType][value=esterno])');
  await page.fill('#margin', '3');
  await page.click('label:has(input[name=backKind][value=qr])');
  await page.fill('#qrText', 'https://balzowits.github.io/portachiavi/');
  await ready();
  check((await warns()).some((w) => w.includes('Riempi')), 'QR non riempito: manca avviso');
  await page.check('#backFill');
  await ready();
  console.log('QR:', await status(), JSON.stringify(await warns()), await page.$$eval('#info dd', (l) => l.map((x) => x.textContent).join(' | ')));
  check(/Pronto/.test(await status()) && !(await warns()).some((w) => /QR|retro/.test(w)), 'QR sul retro');
  await shot('13-qr-retro');
  await page.click('label:has(input[name=backKind][value=immagine])');
  await page.evaluate(async () => { const t = await (await fetch('esempi/stella.svg')).text(); await window.portachiavi.loadBackFile(new File([t], 'stella.svg', { type: 'image/svg+xml' })); });
  await ready();
  check((await page.textContent('#backImgName')) === 'stella.svg', 'nome immagine retro');
  check(/Pronto/.test(await status()), 'immagine retro non pronta');
  await shot('14-immagine-retro');
  await page.click('#backImgClear');
  await page.click('label:has(input[name=backKind][value=testo])');
  await page.uncheck('#backFill');

  // torna al disegno per le prove successive
  await page.uncheck('#textOnly'); await page.fill('#text', ''); await page.fill('#backText', ''); await page.uncheck('#rim');
  await page.click('label:has(input[name=ringType][value=esterno])');
  await page.click('label:has(input[name=shape][value=contorno])');
  await page.click('label:has(input[name=view][value=top])');
  await ready();

  // download
  const [d1] = await Promise.all([page.waitForEvent('download'), page.click('#dl3mf')]);
  await d1.saveAs('out/' + d1.suggestedFilename());
  const [d2] = await Promise.all([page.waitForEvent('download'), page.click('#dlStl')]);
  await d2.saveAs('out/' + d2.suggestedFilename());
  console.log('scaricati:', d1.suggestedFilename(), d2.suggestedFilename());

  // SVG con testo e un file non valido
  await page.evaluate(() => window.portachiavi.loadSVG('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 20"><rect width="50" height="20" fill="#000"/><text x="5" y="15">ciao</text></svg>', 'testo.svg'));
  await ready();
  check((await warns()).some((w) => w.includes('testo')), 'manca avviso testo');
  await page.evaluate(() => window.portachiavi.loadSVG('non sono un svg', 'rotto.svg'));
  await ready();
  check(/Da correggere/.test(await status()), 'file rotto non segnalato');
  console.log('rotto:', JSON.stringify(await warns()));

  // immagini raster disegnate al volo nella pagina
  const raster = async (name, type, draw) => {
    await page.evaluate(async ({ name, type, draw }) => {
      const cv = document.createElement('canvas'); cv.width = 600; cv.height = 400;
      const g = cv.getContext('2d');
      new Function('g', draw)(g);
      const blob = await new Promise((r) => cv.toBlob(r, type, 0.85));
      await window.portachiavi.openFile(new File([blob], name, { type }));
    }, { name, type, draw });
    await page.waitForFunction((n) => document.getElementById('fileName').textContent === n, name);
    await ready();
    console.log(`${name}:`, await status(), await page.textContent('#sizeTxt'), 'soglia', await page.inputValue('#threshold'), JSON.stringify(await warns()));
    check(/Pronto/.test(await status()), `${name} non pronto`);
    check(!(await page.isHidden('#rasterBox')), `${name}: manca la soglia`);
    check(await page.$eval('#maskPrev', (c) => c.width > 0 && c.offsetHeight > 0), `${name}: manca l'anteprima della maschera`);
    await shot(`7-${name.replace(/\W/g, '_')}`);
  };
  // "JPG": scuro su bianco, con un occhio bianco e una scritta
  await raster('gatto.jpg', 'image/jpeg', `g.fillStyle='#fff';g.fillRect(0,0,600,400);g.fillStyle='#222';g.beginPath();g.arc(200,200,140,0,7);g.fill();
    g.beginPath();g.moveTo(90,120);g.lineTo(110,20);g.lineTo(170,80);g.fill();g.beginPath();g.moveTo(310,120);g.lineTo(290,20);g.lineTo(230,80);g.fill();
    g.fillStyle='#fff';g.beginPath();g.arc(150,180,22,0,7);g.arc(250,180,22,0,7);g.fill();g.fillStyle='#222';g.font='bold 90px sans-serif';g.fillText('MIAO',360,240);`);
  const s1 = await page.textContent('#sizeTxt');
  // PNG trasparente, colore chiaro (giallo): deve restare forma
  await raster('logo.png', 'image/png', `g.fillStyle='#f2c200';g.beginPath();for(let k=0;k<10;k++){const r=k%2?70:180,a=-Math.PI/2+k*Math.PI/5;g.lineTo(300+r*Math.cos(a),210+r*Math.sin(a));}g.fill();`);
  // chiaro su fondo nero: senza inverti prende lo sfondo (avviso), con inverti il disegno
  await raster('negativo.png', 'image/png', `g.fillStyle='#000';g.fillRect(0,0,600,400);g.fillStyle='#fff';g.font='bold 160px sans-serif';g.fillText('Hi',190,260);`);
  check((await warns()).some((w) => w.includes('bordi')), 'manca avviso sfondo');
  await page.check('#invert');
  await ready();
  console.log('negativo invertito:', await page.textContent('#sizeTxt'), JSON.stringify(await warns()));
  check(!(await warns()).some((w) => w.includes('bordi')), 'avviso sfondo anche invertito');
  await shot('8-negativo-invertito');
  // riapertura: l'immagine resta (localStorage) con la soglia
  await page.reload();
  await ready();
  check((await page.textContent('#fileName')) === 'negativo.png' && (await page.isChecked('#invert')), 'immagine non ripristinata');
  check(s1 !== await page.textContent('#sizeTxt'), 'misure uguali tra immagini diverse');

  // inglese: nessun testo italiano visibile
  await page.evaluate(() => localStorage.setItem('lang', 'en'));
  await page.click('[data-ex=fantasma]').catch(() => {});
  await page.reload();
  await ready();
  await page.click('[data-ex=fantasma]');
  await ready();
  const txt = await page.evaluate(() => document.body.innerText);
  await writeFile('out/en.txt', txt);
  const ita = txt.split('\n').filter((l) => /\b(il|la|di|del|della|che|per|con|sono|disegno|base senza|anello|spessore|scarica|stampa|tratti|colore)\b/i.test(l));
  console.log('righe ancora in italiano:', ita.length ? ita : 'nessuna');
  check(!ita.length, 'testi non tradotti');
  await shot('6-en');
} catch (e) {
  fail++;
  console.log('ECCEZIONE', e.message);
  await shot('errore');
}
console.log('errori console:', errors.length ? errors : 'nessuno');
if (errors.length) fail++;
await browser.close();
server.close();
console.log(fail ? `\n${fail} ERRORI` : '\nTutto ok');
process.exit(fail ? 1 : 0);

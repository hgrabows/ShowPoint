// Handout (one A4 page as PDF) for the presentation chosen in the presenter. Two steps, called by vite.config.mts
// around the AI run that writes the page:
//
//   node scripts/handout.mjs bilder   → <presentation>/handout/bilder/<nn>-<scene>.jpg + bilder.json
//                                        (final state of every scene, 960 × 540; skipped if newer than src/)
//   node scripts/handout.mjs pdf      → prints <presentation>/handout/handout.html as A4 to out/<title>-handout.pdf
//
// Machine-readable lines: "PROGRESS <percent>", "PAGES <n>" and "DONE <path>".
// The HTML is written by the AI: it is printed with JavaScript switched off and without any network access (only
// files of the presentation folder load).
import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {openStage, launchBrowser} from './stills.mjs';
import {PDFDocument} from 'pdf-lib';
import {gewaehltePraesentation} from './inhalt.mjs';

const {dir, content, title, name} = gewaehltePraesentation();
const handoutDir = path.join(dir, 'handout');
const bilderDir = path.join(handoutDir, 'bilder');
const htmlFile = path.join(handoutDir, 'handout.html');
const mode = process.argv[2];

/** Newest change in src/ (files and folders, without node_modules). */
function newest(d) {
  let t = 0;
  for (const e of fs.readdirSync(d, {withFileTypes: true})) {
    if (e.name === 'node_modules') continue;
    const p = path.join(d, e.name);
    t = Math.max(t, fs.statSync(p).mtimeMs);
    if (e.isDirectory()) t = Math.max(t, newest(p));
  }
  return t;
}

if (mode === 'bilder') {
  if (!content?.order?.length) {
    console.error('content.json is missing or contains no scenes.');
    process.exit(1);
  }
  const index = path.join(bilderDir, 'bilder.json');
  if (fs.existsSync(index) && fs.statSync(index).mtimeMs > newest(path.join(dir, 'src'))) {
    console.log('PROGRESS 100');
    console.log(`DONE ${index}`);
    process.exit(0);
  }
  fs.rmSync(bilderDir, {recursive: true, force: true});
  fs.mkdirSync(bilderDir, {recursive: true});
  // the final state of every scene, as in the PDF export "per scene": its last stop, or shortly before its end
  let start = 0;
  const shots = [];
  for (const [i, id] of content.order.entries()) {
    const sc = content.scenes[id];
    const stops = (sc.stops ?? []).filter((s) => s > 0 && s < sc.dur);
    const local = stops.length ? Math.max(...stops) : Math.max(0, sc.dur - 15);
    const caption = [...(sc.captions ?? [])].filter((c) => c.at <= local).pop()?.text ?? '';
    shots.push({file: `${String(i + 1).padStart(2, '0')}-${id.replace(/[^\w-]+/g, '_')}.jpg`, scene: id, nr: i + 1, title: String(sc.title ?? sc.name ?? id), caption, frame: start + local});
    start += sc.dur;
  }
  console.log('PROGRESS 0');
  const stage = await openStage(dir, {scale: 0.5});
  try {
    for (const [i, s] of shots.entries()) {
      await stage.shot(s.frame, path.join(bilderDir, s.file), {quality: 85});
      console.log(`PROGRESS ${Math.round(((i + 1) / shots.length) * 100)}`);
    }
  } finally {
    await stage.close();
  }
  fs.writeFileSync(index, JSON.stringify(shots.map(({frame: _f, ...s}) => s), null, 1));
  console.log(`DONE ${index}`);
} else if (mode === 'pdf') {
  if (!fs.existsSync(htmlFile)) {
    console.error(`${htmlFile} is missing.`);
    process.exit(1);
  }
  const out = path.join(dir, 'out', `${name}-handout.pdf`);
  const browser = await launchBrowser();
  let bytes;
  try {
    const page = await browser.newPage({javaScriptEnabled: false});
    // only files inside the presentation folder (pictures, fonts); nothing from the web, nothing else on disk
    await page.route('**/*', (route) => {
      const url = route.request().url();
      if (url.startsWith('file://')) {
        const p = decodeURIComponent(new URL(url).pathname);
        if (p === dir || p.startsWith(dir + path.sep)) return route.continue();
      }
      if (url.startsWith('data:')) return route.continue();
      return route.abort();
    });
    await page.goto(pathToFileURL(htmlFile).href, {waitUntil: 'load', timeout: 60_000});
    await page.evaluate(() => document.fonts.ready).catch(() => {});
    bytes = await page.pdf({format: 'A4', printBackground: true, preferCSSPageSize: true});
  } finally {
    await browser.close().catch(() => {});
  }
  const pdf = await PDFDocument.load(bytes);
  pdf.setTitle(`${title} – Handout`);
  pdf.setCreator('ShowPoint');
  fs.mkdirSync(path.dirname(out), {recursive: true});
  fs.writeFileSync(out, await pdf.save());
  console.log(`PAGES ${pdf.getPageCount()}`);
  console.log(`DONE ${out}`);
} else {
  console.error('Usage: node scripts/handout.mjs bilder|pdf');
  process.exit(1);
}

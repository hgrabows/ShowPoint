// Pictures for writing the spoken text (Sprechtext) of the video with sound, called by vite.config.mts before the AI
// writes it: one picture of every section at its end (what the audience sees when the voice finishes), 960 × 540.
//
//   node scripts/sprechtext.mjs bilder   → <presentation>/sprechtext/bilder/<nn>-<scene>-<k>.jpg + abschnitte.json
//
// abschnitte.json lists every section: scene, nr (slide number), k (section), from/to (frames within the scene),
// file, the captions shown in it and the spoken text it has so far. Pictures are kept as long as src/ is unchanged
// (apart from content.json, whose texts are written into abschnitte.json anew every time).
// Machine-readable lines: "PROGRESS <percent>" and "DONE <path>".
import fs from 'node:fs';
import path from 'node:path';
import {openStage} from './stills.mjs';
import {gewaehltePraesentation} from './inhalt.mjs';

const {dir, content} = gewaehltePraesentation();
const outDir = path.join(dir, 'sprechtext');
const bilderDir = path.join(outDir, 'bilder');
if (process.argv[2] !== 'bilder') {
  console.error('Usage: node scripts/sprechtext.mjs bilder');
  process.exit(1);
}
if (!content?.order?.length) {
  console.error('content.json is missing or contains no scenes.');
  process.exit(1);
}

/** Newest change in src/ (without node_modules); content.json only counts with its timing, not its texts. */
function newest(d) {
  let t = 0;
  for (const e of fs.readdirSync(d, {withFileTypes: true})) {
    if (e.name === 'node_modules' || e.name === 'content.json') continue;
    const p = path.join(d, e.name);
    t = Math.max(t, fs.statSync(p).mtimeMs);
    if (e.isDirectory()) t = Math.max(t, newest(p));
  }
  return t;
}

const sections = [];
let start = 0;
for (const [i, id] of content.order.entries()) {
  const sc = content.scenes[id];
  const stops = [...new Set((sc.stops ?? []).filter((s) => s > 0 && s < sc.dur))].sort((a, b) => a - b);
  const b = [0, ...stops, sc.dur];
  for (let k = 0; k < b.length - 1; k++) {
    const last = k === b.length - 2;
    sections.push({
      scene: id,
      nr: i + 1,
      k: k + 1,
      from: b[k],
      to: b[k + 1],
      file: `${String(i + 1).padStart(2, '0')}-${id.replace(/[^\w-]+/g, '_')}-${k + 1}.jpg`,
      // the caption already shown when the section begins, and those that appear in it
      captions: [
        ...(sc.captions ?? []).filter((c) => c.at <= b[k]).slice(-1),
        ...(sc.captions ?? []).filter((c) => c.at > b[k] && c.at < b[k + 1]),
      ].map((c) => c.text),
      narration: (sc.narration ?? []).filter((n) => n.at >= b[k] && (n.at < b[k + 1] || last)).map((n) => n.text).join(' '),
      frame: start + Math.max(b[k], b[k + 1] - 1),
    });
  }
  start += sc.dur;
}

// the timing (frames) of the sections decides the pictures: kept when it and the slide code are unchanged
const index = path.join(outDir, 'abschnitte.json');
const stamp = path.join(bilderDir, 'stand.json');
const timing = JSON.stringify(sections.map((s) => [s.file, s.frame]));
let fresh = false;
try {
  const st = JSON.parse(fs.readFileSync(stamp, 'utf8'));
  fresh = st.timing === timing && fs.statSync(stamp).mtimeMs > newest(path.join(dir, 'src')) && sections.every((s) => fs.existsSync(path.join(bilderDir, s.file)));
} catch {
  fresh = false;
}
console.log('PROGRESS 0');
if (!fresh) {
  fs.rmSync(bilderDir, {recursive: true, force: true});
  fs.mkdirSync(bilderDir, {recursive: true});
  const stage = await openStage(dir, {scale: 0.5});
  try {
    for (const [i, s] of sections.entries()) {
      await stage.shot(s.frame, path.join(bilderDir, s.file), {quality: 80});
      console.log(`PROGRESS ${Math.round(((i + 1) / sections.length) * 100)}`);
    }
  } finally {
    await stage.close();
  }
  fs.writeFileSync(stamp, JSON.stringify({timing}));
}
fs.writeFileSync(index, JSON.stringify(sections.map(({frame: _f, ...s}) => s), null, 1));
console.log('PROGRESS 100');
console.log(`DONE ${index}`);

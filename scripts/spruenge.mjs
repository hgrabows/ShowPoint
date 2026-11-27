// Finds the sections of a presentation in which nothing happens but new text: between two stops only texts appear,
// change or go (the caption included, also boxes that hold nothing but text) – no drawing moves, no line grows, no
// picture or icon appears. Such sections are marked "jump" (content.json: skip), so advancing shows their end at once.
//
//   node scripts/spruenge.mjs [--dir <presentation>] [--scenes id,id] [--write] [--verbose]
//
// Without --write it only reports. With --write it updates src/content.json:
//   - a text-only section gets the jump (and is remembered in autoSkip), unless it was unticked by hand (noSkip);
//   - an automatic jump whose section is no longer text-only (e.g. after a rebuild) is removed again;
//   - jumps set by hand are never touched.
// Machine-readable lines for vite.config.mts: "PROGRESS <percent>" and "DONE <json>" ({sceneId: [section starts]}).
import fs from 'node:fs';
import path from 'node:path';
import {openStage} from './stills.mjs';
import {gewaehltePraesentation} from './inhalt.mjs';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const dir = arg('--dir') ? fs.realpathSync(path.resolve(arg('--dir'))) : gewaehltePraesentation().dir;
const file = path.join(dir, 'src', 'content.json');
const content = JSON.parse(fs.readFileSync(file, 'utf8'));
const only = arg('--scenes') ? new Set(arg('--scenes').split(',').map((s) => s.trim()).filter(Boolean)) : null;
const write = process.argv.includes('--write');
const verbose = process.argv.includes('--verbose');

/** Section starts and ends of a scene, as in the presenter (editor/main.tsx sectionBounds). */
export const sectionBounds = (sc) => [0, ...[...new Set((sc.stops ?? []).filter((s) => s > 0 && s < sc.dur))].sort((a, b) => a - b), sc.dur];

/**
 * Runs in the page: shows the given frames one after another and reports whether only text changes between them.
 * Every element gets a fingerprint per frame (position, size, effective opacity, colours, SVG geometry); elements
 * whose fingerprint differs are "changed". The section is text-only if every changed element is text or lies in a
 * box of text: an element with text, no drawing bigger than an icon (120 px) and less than 40 % of the slide – a
 * heading, a caption, a card with its icon. A canvas or video (3D, film) is never text-only.
 */
async function textOnly(frames) {
  const root = document.getElementById('root');
  const GRAPHIC = 'path,rect,circle,ellipse,line,polyline,polygon,image,use,img,canvas,video,iframe,foreignObject';
  const ATTRS = ['d', 'points', 'x', 'y', 'cx', 'cy', 'r', 'rx', 'ry', 'x1', 'y1', 'x2', 'y2', 'width', 'height', 'transform', 'offset', 'href'];
  // the render page builds every frame anew: an element is recognised by its place in the tree (tag and position
  // below its parent), not by the DOM node
  const sigs = new Map();
  const nodes = new Map();
  const textual = new Map(); // key → per frame: does the element lie in a text box (or is text)?
  const k = innerWidth / 1920; // the page shows the stage scaled
  let canvas = false;
  for (const [n, f] of frames.entries()) {
    await window.showFrame(f);
    const op = new Map();
    const opacity = (el) => {
      if (!el || el === root) return 1;
      if (op.has(el)) return op.get(el);
      const s = getComputedStyle(el);
      const v = s.visibility === 'hidden' || s.display === 'none' ? 0 : parseFloat(s.opacity) * opacity(el.parentElement);
      op.set(el, v);
      return v;
    };
    // biggest drawing inside each element (bottom-up), in stage pixels
    const all = [...root.querySelectorAll('*')];
    const big = new Map();
    for (const el of [...all].reverse()) {
      let m = 0;
      if (el.matches(GRAPHIC)) {
        const r = el.getBoundingClientRect();
        m = Math.max(r.width, r.height) / k;
      }
      for (const c of el.children) m = Math.max(m, big.get(c) ?? 0);
      big.set(el, m);
    }
    // a text box: has text, no drawing bigger than an icon (120 px) and is not most of the slide
    const isBox = (el) => {
      if ((big.get(el) ?? 0) > 120 || !(el.textContent ?? '').trim()) return false;
      const r = el.getBoundingClientRect();
      return (r.width * r.height) / (innerWidth * innerHeight) < 0.4;
    };
    const inBox = new Map([[root, false]]);
    const keys = new Map([[root, '']]);
    for (const el of all) {
      const boxed = inBox.get(el.parentElement) || isBox(el);
      inBox.set(el, boxed);
      const key = `${keys.get(el.parentElement)}/${el.tagName}${[...el.parentElement.children].indexOf(el)}`;
      keys.set(el, key);
      const r = el.getBoundingClientRect();
      const o = opacity(el);
      let sig = 'x'; // not visible
      if (o > 0.01 && r.width > 0.5 && r.height > 0.5 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight) {
        const s = getComputedStyle(el);
        if ((el.tagName === 'CANVAS' || el.tagName === 'VIDEO') && r.width > 4) canvas = true;
        const own = [...el.childNodes].filter((c) => c.nodeType === 3).map((c) => c.textContent).join('').trim();
        sig = [
          Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), o.toFixed(2),
          s.color, s.backgroundColor, s.backgroundImage, s.borderColor, s.boxShadow, s.filter, s.clipPath,
          s.fill, s.stroke, s.strokeDashoffset, s.strokeDasharray, s.strokeWidth,
          ...ATTRS.map((a) => el.getAttribute(a) ?? ''), own,
        ].join('|');
        nodes.set(key, el);
      }
      if (!nodes.has(key)) nodes.set(key, el);
      if (!sigs.has(key)) sigs.set(key, Array(n).fill('x'));
      sigs.get(key).push(sig);
      if (!textual.has(key)) textual.set(key, []);
      if (sig !== 'x') textual.get(key).push(boxed);
    }
    for (const list of sigs.values()) if (list.length < n + 1) list.push('x'); // not in this frame
  }
  if (canvas) return {ok: false, why: 'canvas/video'};
  for (const [key, list] of sigs) {
    if (list.every((s) => s === list[0])) continue;
    // changed: fine if it is text, or lies in a box of text (whenever it is visible)
    if (textual.get(key).every(Boolean)) continue;
    const el = nodes.get(key);
    const desc = `<${el.tagName.toLowerCase()}${el.getAttribute('class') ? ` class="${el.getAttribute('class')}"` : ''}> ${(el.textContent ?? '').trim().slice(0, 40)}`;
    const i = list.findIndex((x) => x !== list[0]);
    return {ok: false, why: `${desc}\n    ${list[0]}\n    ${list[i]}`};
  }
  return {ok: true};
}

console.log('PROGRESS 0');
const stage = await openStage(dir, {scale: 0.5});
const found = {};
const reasons = [];
try {
  const ids = content.order.filter((id) => !only || only.has(id));
  let start = 0;
  const starts = new Map();
  for (const id of content.order) {
    starts.set(id, start);
    start += content.scenes[id].dur;
  }
  for (const [k, id] of ids.entries()) {
    const sc = content.scenes[id];
    const bounds = sectionBounds(sc);
    const s0 = starts.get(id);
    found[id] = {dur: sc.dur, stops: sc.stops, text: []};
    // the first section brings the slide in, the last one ends it: both change the whole slide, but test them like
    // any other – a slide that only fades in is not text-only anyway
    for (let i = 0; i < bounds.length - 1; i++) {
      const a = bounds[i];
      const b = Math.min(bounds[i + 1], sc.dur - 1);
      if (b <= a) continue;
      const step = Math.max(2, Math.round((b - a) / 20));
      const frames = [];
      for (let f = a; f < b; f += step) frames.push(s0 + f);
      frames.push(s0 + b);
      const page = await stage.show(frames[0]);
      const r = await page.evaluate(textOnly, frames);
      if (r.ok) found[id].text.push(a);
      if (verbose) reasons.push(`${id} ${a}–${bounds[i + 1]}: ${r.ok ? 'nur Text → Sprung' : r.why}`);
    }
    console.log(`PROGRESS ${Math.round(((k + 1) / ids.length) * 100)}`);
  }
} finally {
  await stage.close();
}
if (verbose) console.log(reasons.join('\n'));

const result = {};
if (write) {
  // read again: the file may have changed while we looked (the presenter saves while you edit)
  const now = JSON.parse(fs.readFileSync(file, 'utf8'));
  let changed = false;
  for (const [id, f] of Object.entries(found)) {
    const sc = now.scenes[id];
    // the scene was changed meanwhile (other stops, other length): leave it alone
    if (!sc || sc.dur !== f.dur || JSON.stringify(sc.stops) !== JSON.stringify(f.stops)) continue;
    const bounds = sectionBounds(sc);
    const keep = (xs) => (xs ?? []).filter((x) => bounds.includes(x) && x < sc.dur);
    let skip = keep(sc.skip);
    let auto = keep(sc.autoSkip);
    const no = keep(sc.noSkip);
    const text = new Set(f.text);
    // automatic jumps whose section has become more than text: remove
    for (const x of auto.filter((x) => !text.has(x))) skip = skip.filter((y) => y !== x);
    auto = auto.filter((x) => text.has(x));
    for (const x of f.text) {
      if (no.includes(x) || skip.includes(x)) continue;
      skip.push(x);
      auto.push(x);
    }
    const set = (key, xs) => {
      const v = [...new Set(xs)].sort((a, b) => a - b);
      if (JSON.stringify(v) !== JSON.stringify(sc[key] ?? [])) changed = true;
      if (v.length) sc[key] = v;
      else delete sc[key];
    };
    set('skip', skip);
    set('autoSkip', auto);
    set('noSkip', no);
    result[id] = sc.autoSkip ?? [];
  }
  if (changed) fs.writeFileSync(file, JSON.stringify(now, null, 2) + '\n');
} else for (const [id, f] of Object.entries(found)) result[id] = f.text;
console.log(`DONE ${JSON.stringify(result)}`);

// Sound for the video export (scripts/render.mjs --ton): the spoken text of every section (scenes.<id>.narration in
// content.json) becomes a WAV file in <presentation>/ton/, and the frames are planned so that the picture waits for
// the voice: a section lasts as long as its animation or its speech, whichever is longer; while the voice is still
// speaking, the last picture of the section stands.
//
// Voices (.env): TTS=qwen (default) | piper. qwen = Qwen3-TTS, takes over the voice of a short recording
// (TTS_STIMME = a file stimmen/<name>.json of this project, default erklaerstimme-frau); runs on the Apple GPU, an
// NVIDIA card or slowly on the CPU. piper = Piper, fast on any CPU, fixed voice. If qwen is not set up (or fails), piper
// is used when it is set up. Both live outside the project in TTS_HOME (default ~/.cache/showpoint-tts), set up with
// "npm run ton-einrichten".
//
// Files are named after a hash of voice and text: only new or changed paragraphs are spoken again.
import {spawn, spawnSync} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const FPS = 30;
/** the voice starts this long after the section begins, and the next section waits this long after it ends */
const LEAD = 0.3;
const GAP = 0.7;
const RATE = 48000;

function envFile() {
  const p = path.join(root, '.env');
  const out = {};
  if (!fs.existsSync(p)) return out;
  for (const l of fs.readFileSync(p, 'utf8').split('\n')) {
    const m = l.match(/^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
  return out;
}
const setting = (k) => process.env[k] || envFile()[k] || '';

export const ttsHome = () => (setting('TTS_HOME') || path.join(os.homedir(), '.cache', 'showpoint-tts')).replace(/^~(?=\/)/, os.homedir());
const py = (env) => path.join(ttsHome(), env, process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
export const PIPER_VOICES = {de: 'de_DE-thorsten-high', en: 'en_US-lessac-high'};
const piperVoice = (lang) => path.join(ttsHome(), 'piper-stimmen', `${PIPER_VOICES[lang] ?? PIPER_VOICES.de}.onnx`);
const qwenVoice = () => path.join(root, 'stimmen', `${setting('TTS_STIMME') || 'erklaerstimme-frau'}.json`);

/** Which voices are set up: {qwen, piper} (booleans), and the one that will be used (or ''). */
export function engines() {
  const qwen = fs.existsSync(py('qwen3')) && fs.existsSync(qwenVoice());
  const piper = fs.existsSync(py('piper')) && fs.existsSync(piperVoice('de'));
  const wanted = (setting('TTS') || 'qwen').toLowerCase();
  const use = wanted === 'piper' ? (piper ? 'piper' : qwen ? 'qwen' : '') : qwen ? 'qwen' : piper ? 'piper' : '';
  return {qwen, piper, use};
}

/** German or English, by the most common short words (the voice must know the language it reads). */
export function langOf(text) {
  const count = (re) => (` ${text.toLowerCase()} `.match(re) ?? []).length;
  return count(/\s(the|and|is|of|to|in|this|that|with|we)\s/g) > count(/\s(der|die|das|und|ist|ein|eine|nicht|wir|mit)\s/g) ? 'en' : 'de';
}

/**
 * The sections of all scenes with their spoken text: {scene, nr, k, start, end, text} (start/end: frames in the whole
 * presentation). A paragraph whose `at` is no longer a section start (a stop was removed) belongs to the section it
 * falls in; several in one section are read one after the other.
 */
export function sections(content) {
  const out = [];
  let start = 0;
  content.order.forEach((id, i) => {
    const sc = content.scenes[id];
    const stops = [...new Set((sc.stops ?? []).filter((s) => s > 0 && s < sc.dur))].sort((a, b) => a - b);
    const bounds = [0, ...stops, sc.dur];
    for (let k = 0; k < bounds.length - 1; k++) {
      const text = (sc.narration ?? [])
        .filter((n) => n.at >= bounds[k] && (n.at < bounds[k + 1] || (k === bounds.length - 2 && n.at >= bounds[k])))
        .sort((a, b) => a.at - b.at)
        .map((n) => String(n.text ?? '').trim())
        .filter(Boolean)
        .join(' ');
      out.push({scene: id, nr: i + 1, k: k + 1, start: start + bounds[k], end: start + bounds[k + 1], text});
    }
    start += sc.dur;
  });
  return out;
}

const seconds = (file) => {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], {encoding: 'utf8'});
  return Number(r.stdout.trim()) || 0;
};

// a worker still speaking when the export ends (killed, failed) is stopped with it
const workers = new Set();
process.on('exit', () => workers.forEach((c) => c.kill()));

/** Runs the speaking worker for the missing files; resolves with the number done, rejects with its error. */
function speak(engine, todo, onDone) {
  return new Promise((resolve, reject) => {
    const voice = engine === 'qwen' ? qwenVoice() : piperVoice(todo[0].lang);
    const child = spawn(py(engine === 'qwen' ? 'qwen3' : 'piper'), [path.join(root, 'scripts', 'ton', 'sprechen.py'), engine, voice], {
      env: {...process.env, HF_HOME: path.join(ttsHome(), 'hf'), PYTORCH_ENABLE_MPS_FALLBACK: '1', TOKENIZERS_PARALLELISM: 'false'},
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    workers.add(child);
    child.on('exit', () => workers.delete(child));
    let err = '';
    let buf = '';
    let done = 0;
    child.stdout.on('data', (c) => {
      buf += c;
      const lines = buf.split('\n');
      buf = lines.pop() ?? '';
      for (const l of lines) {
        if (l.startsWith('DEVICE ')) console.log(`Voice: ${engine === 'qwen' ? 'Qwen3-TTS' : 'Piper'} on ${l.slice(7).trim()}`);
        if (l.startsWith('OK ')) onDone((done = Number(l.slice(3))));
      }
    });
    child.stderr.on('data', (c) => (err = (err + c).slice(-6000)));
    child.on('error', reject);
    child.on('close', (code) => (code === 0 ? resolve(done) : reject(new Error(err.trim().split('\n').filter((l) => !/warn/i.test(l)).slice(-5).join('\n') || `exit code ${code}`))));
    for (const t of todo) child.stdin.write(JSON.stringify({text: t.text, out: t.file, lang: t.lang}) + '\n');
    child.stdin.end();
  });
}

/**
 * Speaks every section with text (only those not in <dir>/ton/ yet) and returns the sections with `file` and
 * `seconds`. onProgress(done, total) after every new file.
 */
export async function voice(dir, content, onProgress = () => {}) {
  const all = sections(content);
  const spoken = all.filter((s) => s.text);
  if (!spoken.length) return all;
  const ton = path.join(dir, 'ton');
  fs.mkdirSync(ton, {recursive: true});
  const {use, piper} = engines();
  if (!use) throw new Error('No voice is set up for the video with sound. Run: npm run ton-einrichten');
  const fileFor = (engine, s) => {
    const lang = langOf(s.text);
    const v = engine === 'qwen' ? `${path.basename(qwenVoice())}:${setting('TTS_QWEN_MODEL')}` : PIPER_VOICES[lang];
    const h = crypto.createHash('sha1').update(`${engine}\n${v}\n${lang}\n${s.text}`).digest('hex').slice(0, 16);
    return {lang, file: path.join(ton, `${String(s.nr).padStart(2, '0')}-${s.k}-${h}.wav`)};
  };
  let engine = use;
  const assign = () => spoken.forEach((s) => Object.assign(s, fileFor(engine, s)));
  assign();
  let todo = spoken.filter((s) => !fs.existsSync(s.file));
  const total = todo.length;
  onProgress(0, total);
  if (todo.length) {
    console.log(`Speaking ${todo.length} of ${spoken.length} paragraphs (the others are in ${ton})`);
    try {
      // Piper has one voice per language: one run per language
      for (const lang of engine === 'piper' ? ['de', 'en'] : ['all']) {
        const part = lang === 'all' ? todo : todo.filter((t) => t.lang === lang);
        if (part.length) await speak(engine, part, (n) => onProgress(total - todo.length + n, total));
        todo = todo.filter((t) => !fs.existsSync(t.file));
      }
    } catch (e) {
      if (engine !== 'qwen' || !piper) throw e;
      console.error(`Qwen3-TTS failed, using Piper instead: ${e.message}`);
      engine = 'piper';
      assign();
      todo = spoken.filter((s) => !fs.existsSync(s.file));
      for (const lang of ['de', 'en']) {
        const part = todo.filter((t) => t.lang === lang);
        if (part.length) await speak('piper', part, (n) => onProgress(Math.min(total, n), total));
      }
    }
  }
  for (const s of spoken) s.seconds = seconds(s.file);
  // remove the files of earlier texts: what is not used now
  const used = new Set(spoken.map((s) => path.basename(s.file)));
  for (const f of fs.readdirSync(ton)) if (f.endsWith('.wav') && !used.has(f)) fs.rmSync(path.join(ton, f), {force: true});
  return all;
}

/**
 * The frames of the video with sound: for every output frame the frame of the presentation to show, and where each
 * voice file starts (in seconds). A section with speech lasts max(animation, LEAD + speech + GAP); the extra time
 * shows the last picture of the section.
 */
export function plan(secs) {
  const frames = [];
  const clips = [];
  for (const s of secs) {
    const at = frames.length / FPS;
    for (let f = s.start; f < s.end; f++) frames.push(f);
    if (!s.file) continue;
    clips.push({file: s.file, at: at + LEAD});
    const need = Math.ceil((LEAD + s.seconds + GAP) * FPS) - (s.end - s.start);
    for (let i = 0; i < need; i++) frames.push(s.end - 1);
  }
  return {frames, clips};
}

/** Writes the sound track (WAV, 48 kHz mono) of the given length with every clip at its place. */
export function track(clips, totalSeconds, out) {
  const pcm = new Int16Array(Math.ceil(totalSeconds * RATE));
  for (const c of clips) {
    const r = spawnSync('ffmpeg', ['-v', 'error', '-i', c.file, '-f', 's16le', '-ac', '1', '-ar', String(RATE), '-'], {maxBuffer: 1 << 30});
    if (r.status !== 0) throw new Error(`ffmpeg could not read ${c.file}: ${String(r.stderr).trim()}`);
    const s = new Int16Array(r.stdout.buffer, r.stdout.byteOffset, Math.floor(r.stdout.length / 2));
    const at = Math.round(c.at * RATE);
    for (let i = 0; i < s.length && at + i < pcm.length; i++) pcm[at + i] = Math.max(-32768, Math.min(32767, pcm[at + i] + s[i]));
  }
  const head = Buffer.alloc(44);
  head.write('RIFF', 0);
  head.writeUInt32LE(36 + pcm.byteLength, 4);
  head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16);
  head.writeUInt16LE(1, 20);
  head.writeUInt16LE(1, 22);
  head.writeUInt32LE(RATE, 24);
  head.writeUInt32LE(RATE * 2, 28);
  head.writeUInt16LE(2, 32);
  head.writeUInt16LE(16, 34);
  head.write('data', 36);
  head.writeUInt32LE(pcm.byteLength, 40);
  fs.writeFileSync(out, Buffer.concat([head, Buffer.from(pcm.buffer)]));
}

// Renders the presentation chosen in the presenter (INHALT in .env) as an MP4 video (needs ffmpeg).
// Usage: npm run render                  → <presentation folder>/out/<title>.mp4
//        npm run render -- --ton         → with sound: the spoken text of the sections (narration in content.json) is
//                                          read aloud (scripts/vertonung.mjs), the picture waits for the voice
//        npm run render -- --frames=0-90 (only these frames; not together with --ton)
// Machine-readable lines for the presenter: "PROGRESS <percent>", "PHASE speak <done> <total>" | "PHASE frames" |
// "PHASE encode" and "DONE <path>". Only one video export per presentation runs at a time (out/.video.lock).
import {spawn, spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {gewaehltePraesentation} from './inhalt.mjs';
import {openStage} from './stills.mjs';
import {voice, plan, track, FPS} from './vertonung.mjs';

const {dir, title, name, content} = gewaehltePraesentation();
if (spawnSync('ffmpeg', ['-version']).error) {
  console.error('ffmpeg is needed to write the video. Install it (macOS: brew install ffmpeg) and try again.');
  process.exit(1);
}
const withSound = process.argv.includes('--ton');
const arg = process.argv.find((a) => a.startsWith('--frames='));
if (withSound && arg) {
  console.error('--frames and --ton cannot be used together.');
  process.exit(1);
}
const out = path.join(dir, 'out', `${name}${withSound ? '-ton' : ''}.mp4`);

// one export per presentation: a second one would share the GPU and write the same voice files. The lock file also
// tells the presenter how far the export is (if its server was restarted meanwhile): {pid, out, progress, phase}
const lock = path.join(dir, 'out', '.video.lock');
fs.mkdirSync(path.dirname(lock), {recursive: true});
const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === 'EPERM';
  }
};
const state = {pid: process.pid, out, progress: 0, phase: ''};
for (;;) {
  try {
    fs.writeFileSync(lock, JSON.stringify(state), {flag: 'wx'});
    break;
  } catch {
    let pid = 0;
    try {
      pid = Number(JSON.parse(fs.readFileSync(lock, 'utf8')).pid);
    } catch {}
    if (pid && pid !== process.pid && alive(pid)) {
      console.error(`Für diese Präsentation läuft schon ein Video-Export (Prozess ${pid}). Warten, bis er fertig ist – oder ihn beenden: kill ${pid}\nA video export of this presentation is already running (process ${pid}).`);
      process.exit(1);
    }
    fs.rmSync(lock, {force: true}); // left over from an export that was killed
  }
}
const note = (k, v) => {
  state[k] = v;
  try {
    fs.writeFileSync(lock + '.tmp', JSON.stringify(state));
    fs.renameSync(lock + '.tmp', lock);
  } catch {}
};
const phase = (p) => {
  console.log(`PHASE ${p}`);
  note('phase', p);
};
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => process.exit(130));
process.on('exit', () => {
  try {
    if (JSON.parse(fs.readFileSync(lock, 'utf8')).pid === process.pid) fs.rmSync(lock, {force: true});
  } catch {}
});
let percent = -1;
const progress = (p) => {
  const v = Math.max(0, Math.min(100, Math.round(p)));
  if (v === percent) return;
  console.log(`PROGRESS ${(percent = v)}`);
  note('progress', v);
};

// 1. with sound: speak the paragraphs first (the longest part on the first run), 0–40 %
let sound = null;
if (withSound) {
  if (!content?.order?.length) {
    console.error('content.json is missing or contains no scenes.');
    process.exit(1);
  }
  const secs = await voice(dir, content, (d, t) => {
    phase(`speak ${d} ${t}`);
    progress(t ? (d / t) * 40 : 40);
  });
  if (!secs.some((s) => s.file)) {
    console.error('Noch kein Sprechtext / no spoken text yet: im Präsentator rechts bei einer Folie unter „Sprechtext“ schreiben oder „Sprechtext erzeugen …“ – oder ohne Ton exportieren.');
    process.exit(1);
  }
  sound = plan(secs);
}
const p0 = withSound ? 40 : 0;

// 2. the frames of the presentation (each once), p0–95 %
const pages = Math.max(1, Math.min(6, Math.floor(os.cpus().length / 2)));
const stage = await openStage(dir, {pages});
let [from, to] = [0, stage.durationInFrames - 1];
if (arg) {
  const m = arg.slice(9).match(/^(\d+)(?:-(\d+))?$/);
  if (!m) throw new Error('--frames expects a frame or a range such as 0-90');
  from = Number(m[1]);
  to = Math.min(to, Number(m[2] ?? m[1]));
}
const count = to - from + 1;
console.log(`Rendering "${title}": ${count} frames${sound ? `, ${sound.frames.length} with the pauses for the voice` : ''} → ${out}`);

phase('frames');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'showpoint-video-'));
process.on('exit', () => fs.rmSync(tmp, {recursive: true, force: true})); // also when stopped
const frameFile = (f) => path.join(tmp, `${String(f - from).padStart(6, '0')}.jpg`);
const t0 = Date.now();
let done = 0;
try {
  try {
    // every browser tab takes every n-th frame
    await Promise.all(
      Array.from({length: stage.pages}, async (_, tab) => {
        for (let f = from + tab; f <= to; f += stage.pages) {
          await stage.shot(f, frameFile(f), {quality: 92, tab});
          if (++done % 30 === 0 || done === count) progress(p0 + (done / count) * (95 - p0));
          if (done % 150 === 0 || done === count) {
            const s = (Date.now() - t0) / 1000;
            process.stderr.write(`\r${done}/${count} frames (${Math.round((done / count) * 100)} %), ${Math.round(s)} s`);
          }
        }
      }),
    );
    process.stderr.write('\n');
  } finally {
    await stage.close();
  }

  // 3. with sound: the frames in the order of the plan (standing pictures as links to the same file) and the sound track
  let input = path.join(tmp, '%06d.jpg');
  const audio = [];
  if (sound) {
    const seq = path.join(tmp, 'seq');
    fs.mkdirSync(seq);
    sound.frames.forEach((f, i) => {
      const target = path.join(seq, `${String(i).padStart(6, '0')}.jpg`);
      try {
        fs.linkSync(frameFile(f), target);
      } catch {
        fs.copyFileSync(frameFile(f), target);
      }
    });
    input = path.join(seq, '%06d.jpg');
    const wav = path.join(tmp, 'ton.wav');
    track(sound.clips, sound.frames.length / FPS, wav);
    audio.push('-i', wav, '-c:a', 'aac', '-b:a', '160k', '-shortest');
  }
  phase('encode');
  fs.mkdirSync(path.dirname(out), {recursive: true});
  const code = await new Promise((resolve) => {
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', input, ...audio, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-movflags', '+faststart', out], {stdio: 'inherit'});
    ff.on('close', resolve);
  });
  if (code !== 0) process.exit(code ?? 1);
} finally {
  fs.rmSync(tmp, {recursive: true, force: true});
}
progress(100);
console.log(`DONE ${out}`);

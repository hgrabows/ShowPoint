// Sets up the voices for the video with sound (scripts/vertonung.mjs), outside the project in TTS_HOME
// (default ~/.cache/showpoint-tts):
//
//   npm run ton-einrichten               → Qwen3-TTS (default voice, about 4.5 GB) and Piper (fast, about 150 MB)
//   npm run ton-einrichten -- --piper    → only Piper (computers without Apple chip or NVIDIA card)
//   npm run ton-einrichten -- --qwen     → only Qwen3-TTS
//
// Each gets its own Python environment (uv if installed, otherwise python3 -m venv); the models come from Hugging
// Face. Running it again checks and completes what is missing.
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {ttsHome, PIPER_VOICES, engines} from './vertonung.mjs';

const home = ttsHome();
const want = process.argv.includes('--piper') ? ['piper'] : process.argv.includes('--qwen') ? ['qwen'] : ['qwen', 'piper'];
const hasUv = !spawnSync('uv', ['--version']).error;
const py = (env) => path.join(home, env, process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');

function run(cmd, args, opts = {}) {
  console.log(`$ ${cmd} ${args.join(' ')}`);
  const r = spawnSync(cmd, args, {stdio: 'inherit', ...opts});
  if (r.error || r.status !== 0) {
    console.error(`\nFailed: ${cmd} ${args.join(' ')}${r.error ? ` (${r.error.message})` : ''}`);
    process.exit(1);
  }
}

/** A Python environment with the given packages (Python 3.12 if uv can provide it, else the python3 of the system). */
function venv(name, packages) {
  const dir = path.join(home, name);
  if (!fs.existsSync(py(name))) {
    if (hasUv) run('uv', ['venv', '--python', '3.12', dir]);
    else run(process.platform === 'win32' ? 'python' : 'python3', ['-m', 'venv', dir]);
  }
  if (hasUv) run('uv', ['pip', 'install', '--python', py(name), ...packages]);
  else run(py(name), ['-m', 'pip', 'install', '--upgrade', ...packages]);
}

fs.mkdirSync(home, {recursive: true});
console.log(`Voices for the video with sound go to ${home}${hasUv ? '' : ' (uv not found: using python3 -m venv and pip)'}\n`);

if (want.includes('qwen')) {
  console.log('── Qwen3-TTS ──');
  venv('qwen3', ['qwen-tts', 'soundfile']);
  const model = process.env.TTS_QWEN_MODEL || 'Qwen/Qwen3-TTS-12Hz-1.7B-Base';
  run(py('qwen3'), ['-c', `from huggingface_hub import snapshot_download; print(snapshot_download(${JSON.stringify(model)}))`], {
    env: {...process.env, HF_HOME: path.join(home, 'hf')},
  });
  // which device it will use
  spawnSync(py('qwen3'), ['-c', "import torch; print('Device:', 'Apple GPU (mps)' if torch.backends.mps.is_available() else 'NVIDIA (cuda)' if torch.cuda.is_available() else 'CPU only – slow (about 6–15 × the length of the speech); consider TTS=piper')"], {stdio: 'inherit'});
}
if (want.includes('piper')) {
  console.log('\n── Piper ──');
  venv('piper', ['piper-tts']);
  run(py('piper'), ['-m', 'piper.download_voices', '--download-dir', path.join(home, 'piper-stimmen'), ...Object.values(PIPER_VOICES)]);
}

const e = engines();
console.log(`\nDone. Set up: ${[e.qwen && 'Qwen3-TTS', e.piper && 'Piper'].filter(Boolean).join(', ') || 'nothing'} – the video with sound uses ${e.use === 'qwen' ? 'Qwen3-TTS' : e.use === 'piper' ? 'Piper' : 'none'}.`);
console.log('Choose the voice in the presenter under Export → Video (MP4) → with sound, or with TTS=qwen|piper in .env.');

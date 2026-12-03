# Speaks texts for the video with sound (called by scripts/vertonung.mjs, one process per export).
#
#   python sprechen.py qwen  <voice.json>   < jobs.jsonl
#   python sprechen.py piper <voice.onnx>   < jobs.jsonl
#
# jobs.jsonl: one {"text": …, "out": "/path/file.wav", "lang": "de"|"en"} per line. Writes each file and prints
# "OK <n>" after it (n = how many are done), "DEVICE <name>" once at the start. Errors go to stderr, exit code 1.
#
# qwen: Qwen3-TTS (Base model) takes over the voice of a short recording (voice.json: audio file + its exact
# transcript), on the Apple GPU (mps), an NVIDIA card (cuda) or – slowly – the CPU. Model: TTS_QWEN_MODEL
# (default Qwen/Qwen3-TTS-12Hz-1.7B-Base), from the Hugging Face cache in HF_HOME.
# piper: Piper with a fixed voice (.onnx); fast on any CPU, but it cannot take over a recording.
import json, os, re, sys

LANG = {"de": "German", "en": "English"}
BATCH = 4  # pieces spoken at once on the GPU (TTS_BATCH)


def jobs():
    for line in sys.stdin:
        if line.strip():
            yield json.loads(line)


def chunks(text, limit=320):
    """Long paragraphs in pieces at sentence ends: the model stays reliable on short inputs."""
    parts, cur = [], ""
    for s in re.split(r"(?<=[.!?…])\s+", text.strip()):
        if cur and len(cur) + len(s) > limit:
            parts.append(cur)
            cur = s
        else:
            cur = (cur + " " + s).strip()
    if cur:
        parts.append(cur)
    return parts


def qwen(voice_file):
    import numpy as np, soundfile as sf, torch
    from huggingface_hub import snapshot_download
    from qwen_tts import Qwen3TTSModel

    voice = json.load(open(voice_file, encoding="utf-8"))
    ref_audio = os.path.join(os.path.dirname(voice_file), voice["audio"])
    model_id = os.environ.get("TTS_QWEN_MODEL") or "Qwen/Qwen3-TTS-12Hz-1.7B-Base"
    try:
        path = snapshot_download(model_id, local_files_only=True)
    except Exception:
        path = snapshot_download(model_id)
    if torch.backends.mps.is_available():
        dev, dtype = "mps", torch.float32
    elif torch.cuda.is_available():
        dev, dtype = "cuda:0", torch.bfloat16
    else:
        dev, dtype = "cpu", torch.float32
    print("DEVICE", dev, flush=True)
    model = Qwen3TTSModel.from_pretrained(path, device_map=dev, dtype=dtype)
    prompt = model.create_voice_clone_prompt(ref_audio=ref_audio, ref_text=voice["text"], x_vector_only_mode=False)
    # several pieces at once use the GPU much better than one after the other; pieces of similar length go together
    # (the shorter ones wait for the longest of their batch). TTS_BATCH=1 speaks one at a time.
    size = int(os.environ.get("TTS_BATCH") or (1 if dev == "cpu" else BATCH))
    todo = list(jobs())
    pieces = [(j, i, p) for j, job in enumerate(todo) for i, p in enumerate(chunks(job["text"]))]
    left = [sum(1 for x in pieces if x[0] == j) for j in range(len(todo))]
    waves = [{} for _ in todo]
    pieces.sort(key=lambda x: len(x[2]))
    done = 0
    for b in range(0, len(pieces), size):
        batch = pieces[b : b + size]
        torch.manual_seed(1)
        w, sr = model.generate_voice_clone(
            text=[p for _, _, p in batch], language=[LANG.get(todo[j].get("lang"), "Auto") for j, _, _ in batch], voice_clone_prompt=prompt
        )
        for (j, i, _), wav in zip(batch, w):
            waves[j][i] = np.asarray(wav, dtype=np.float32)
            left[j] -= 1
            if left[j]:
                continue
            gap = np.zeros(int(sr * 0.25), dtype=np.float32)
            parts = [x for k in sorted(waves[j]) for x in (waves[j][k], gap)][:-1]
            out = todo[j]["out"]
            sf.write(out + ".part.wav", np.concatenate(parts), sr)
            os.replace(out + ".part.wav", out)
            waves[j] = {}
            done += 1
            print("OK", done, flush=True)


def piper(voice_file):
    import wave
    from piper import PiperVoice

    print("DEVICE cpu", flush=True)
    voice = PiperVoice.load(voice_file)
    for n, job in enumerate(jobs(), 1):
        with wave.open(job["out"] + ".part.wav", "wb") as w:
            voice.synthesize_wav(job["text"], w)
        os.replace(job["out"] + ".part.wav", job["out"])
        print("OK", n, flush=True)


if __name__ == "__main__":
    {"qwen": qwen, "piper": piper}[sys.argv[1]](sys.argv[2])

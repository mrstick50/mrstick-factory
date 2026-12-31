"""Mix voice + ducked music + sound effects into one track with numpy."""
import os
import wave
import numpy as np
from common import log, read_json

SR = 44100


def read_wav(path):
    with wave.open(path, "rb") as wf:
        n = wf.getnframes()
        ch = wf.getnchannels()
        raw = wf.readframes(n)
    d = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
    if ch > 1:
        d = d.reshape(-1, ch).mean(axis=1)
    return d


def write_wav(path, data):
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    d = np.clip(data, -1, 1)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes((d * 32767).astype(np.int16).tobytes())


def main():
    tl = read_json("out/voice/timeline.json")
    script = read_json("out/script.json")
    total = float(tl["total"])
    n = int(total * SR) + SR // 2

    voice = read_wav("out/audio/voice.wav")
    music = read_wav("out/audio/music.wav")

    v = np.zeros(n, dtype=np.float32)
    v[: min(n, len(voice))] = voice[: min(n, len(voice))]
    m = np.zeros(n, dtype=np.float32)
    m[: min(n, len(music))] = music[: min(n, len(music))]

    # --- ducking envelope from voice ---
    win = int(0.05 * SR)
    a = np.abs(v)
    kernel = np.ones(win, dtype=np.float32) / win
    env = np.convolve(a, kernel, mode="same")
    duck = 1.0 - 0.68 * np.clip(env * 14.0, 0, 1)
    smooth = int(0.12 * SR)
    duck = np.convolve(duck, np.ones(smooth, dtype=np.float32) / smooth, mode="same")
    duck = np.clip(duck, 0.32, 1.0)

    mix = v * 1.0 + m * 0.34 * duck

    # --- sound effects on scene starts ---
    scenes = script["scenes"]
    for idx, sc in enumerate(scenes):
        name = sc.get("sfx", "pop")
        path = f"out/audio/sfx_{name}.wav"
        if not os.path.exists(path):
            path = "out/audio/sfx_pop.wav"
        if not os.path.exists(path):
            continue
        sig = read_wav(path) * 0.42
        start = int(max(0.0, tl["scenes"][idx]["start"] - 0.06) * SR)
        end = min(n, start + len(sig))
        if start < n:
            mix[start:end] += sig[: end - start]

    peak = float(np.max(np.abs(mix))) or 1.0
    mix = mix / peak * 0.94
    write_wav("out/audio/mix_raw.wav", mix)

    # ---- mastering: high-pass, mud cut, presence lift, compression, -14 LUFS ----
    import subprocess
    import json as _json
    import re as _re
    pre = (
        "highpass=f=85,"
        "equalizer=f=320:t=q:w=1.0:g=-2.0,"
        "equalizer=f=3200:t=q:w=1.2:g=2.5,"
        "acompressor=threshold=-18dB:ratio=3:attack=8:release=180"
    )
    # pass 1: measure the compressed signal
    meas = subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "info", "-i", "out/audio/mix_raw.wav",
         "-af", pre + ",loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
        capture_output=True, text=True,
    )
    m = _re.search(r"\{[^{}]*input_i[^{}]*\}", meas.stderr, _re.S)
    ok = False
    if m:
        st = _json.loads(m.group(0))
        # pass 2: apply with the measured values so the target is actually hit
        chain = (
            pre
            + f",loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={st['input_i']}"
            + f":measured_TP={st['input_tp']}:measured_LRA={st['input_lra']}"
            + f":measured_thresh={st['input_thresh']}:offset={st['target_offset']}:linear=true"
        )
        out = subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-i", "out/audio/mix_raw.wav",
             "-af", chain, "-ar", str(SR), "public/generated/audio.wav"],
            capture_output=True, text=True,
        )
        ok = out.returncode == 0
        # pass 3: close the remaining gap with a limiter, because linear loudnorm stops at TP
        if ok:
            chk = subprocess.run(
                ["ffmpeg", "-hide_banner", "-i", "public/generated/audio.wav",
                 "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"],
                capture_output=True, text=True,
            )
            got = _re.search(r"\{[^{}]*input_i[^{}]*\}", chk.stderr, _re.S)
            if got:
                delta = -14.0 - float(_json.loads(got.group(0))["input_i"])
                if abs(delta) > 0.3:
                    subprocess.run(
                        ["ffmpeg", "-y", "-loglevel", "error", "-i", "public/generated/audio.wav",
                         "-af", f"volume={delta:.2f}dB,alimiter=limit=0.95", "-ar", str(SR),
                         "out/audio/final.wav"],
                        capture_output=True, text=True,
                    )
                    os.replace("out/audio/final.wav", "public/generated/audio.wav")
                log(f"mastered: measured {st['input_i']} LUFS, closed {delta:+.2f} dB to hit -14")
    if not ok:
        log("loudnorm failed, falling back to the plain mix")
        write_wav("public/generated/audio.wav", mix)
    log(f"audio mixed: {n / SR:.2f}s")


if __name__ == "__main__":
    main()

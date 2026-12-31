"""CC0-safe background music + sound effects, synthesized from scratch with numpy.
No downloads, no licences, nothing to attribute."""
import os
import numpy as np
from common import log, read_json

SR = 44100


def env(n, a=0.005, d=0.08, s=0.6, r=0.12, sus=None):
    a_n = max(1, int(a * SR)); d_n = max(1, int(d * SR)); r_n = max(1, int(r * SR))
    sus_n = max(0, n - a_n - d_n - r_n)
    e = np.concatenate([
        np.linspace(0, 1, a_n),
        np.linspace(1, s, d_n),
        np.full(sus_n, s),
        np.linspace(s, 0, r_n),
    ])
    if len(e) < n:
        e = np.pad(e, (0, n - len(e)))
    return e[:n]


def tone(freq, dur, kind="saw", vol=1.0, detune=0.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    if kind == "sine":
        w = np.sin(2 * np.pi * freq * t)
    elif kind == "tri":
        w = 2 * np.abs(2 * ((t * freq) % 1) - 1) - 1
    elif kind == "square":
        w = np.sign(np.sin(2 * np.pi * freq * t))
    else:  # saw
        w = 2 * ((t * freq) % 1) - 1
        w = w * 0.6 + 0.4 * np.sin(2 * np.pi * freq * 2 * t)
    if detune:
        w = 0.6 * w + 0.4 * np.sin(2 * np.pi * (freq * (1 + detune)) * t)
    return w * vol


def add(buf, sig, at):
    i = int(at * SR)
    j = min(len(buf), i + len(sig))
    if i >= len(buf):
        return
    buf[i:j] += sig[: j - i]


def kick(dur=0.30, vol=0.9):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 130 * np.exp(-t * 22) + 44
    w = np.sin(2 * np.pi * np.cumsum(f) / SR)
    return w * env(n, 0.001, 0.05, 0.25, 0.18) * vol


def snare(dur=0.22, vol=0.5):
    n = int(dur * SR)
    noise = np.random.default_rng(7).normal(0, 1, n)
    noise = np.convolve(noise, np.ones(6) / 6, mode="same")
    body = np.sin(2 * np.pi * 190 * np.arange(n) / SR) * 0.5
    return (noise * 0.8 + body) * env(n, 0.001, 0.03, 0.15, 0.15) * vol


def hat(dur=0.06, vol=0.22):
    n = int(dur * SR)
    noise = np.random.default_rng(11).normal(0, 1, n)
    noise = noise - np.convolve(noise, np.ones(20) / 20, mode="same")  # cheap high-pass
    return noise * env(n, 0.001, 0.01, 0.2, 0.03) * vol


def build_music(total_sec, bpm=98, vol=0.9):
    sr = SR
    beat = 60.0 / bpm
    bar = beat * 4
    n = int((total_sec + 1.0) * sr)
    buf = np.zeros(n, dtype=np.float32)

    # A minor: Am F C G  (roots in Hz)
    prog = [
        (110.00, [220.00, 261.63, 329.63]),   # Am
        (87.31, [174.61, 220.00, 261.63]),    # F
        (130.81, [196.00, 261.63, 329.63]),   # C
        (98.00, [196.00, 246.94, 293.66]),    # G
    ]
    bars = int(np.ceil(total_sec / bar)) + 1
    for b in range(bars):
        root, chord = prog[b % 4]
        t0 = b * bar
        # pad
        for f in chord:
            add(buf, tone(f, bar * 0.98, "sine", 0.10, 0.003) * env(int(bar * 0.98 * sr), 0.12, 0.2, 0.55, 0.3), t0)
        # bass: 8ths
        for e in range(8):
            f = root * (2 if e in (3, 7) else 1)
            add(buf, tone(f, beat * 0.46, "saw", 0.22) * env(int(beat * 0.46 * sr), 0.004, 0.05, 0.5, 0.05), t0 + e * beat / 2)
        # pluck arpeggio 16ths
        order = [0, 1, 2, 1, 2, 0, 1, 2, 0, 2, 1, 2, 0, 1, 2, 1]
        for s16 in range(16):
            if s16 % 2 == 1 and b % 2 == 0:
                continue
            f = chord[order[s16] % len(chord)] * 2
            add(buf, tone(f, 0.16, "tri", 0.16) * env(int(0.16 * sr), 0.002, 0.06, 0.12, 0.07), t0 + s16 * beat / 4)
        # drums
        for bt in range(4):
            if bt in (0, 2):
                add(buf, kick(vol=0.85), t0 + bt * beat)
            if bt in (1, 3):
                add(buf, snare(vol=0.42), t0 + bt * beat)
            add(buf, hat(vol=0.16), t0 + bt * beat)
            add(buf, hat(vol=0.10), t0 + bt * beat + beat / 2)

    buf = buf[: int(total_sec * sr)]
    peak = float(np.max(np.abs(buf))) or 1.0
    buf = buf / peak * 0.85 * vol
    return buf


def sfx_boom():
    n = int(0.7 * SR)
    t = np.arange(n) / SR
    f = 90 * np.exp(-t * 9) + 38
    w = np.sin(2 * np.pi * np.cumsum(f) / SR)
    noise = np.random.default_rng(3).normal(0, 1, n)
    noise = np.convolve(noise, np.ones(40) / 40, mode="same")
    return (w * 0.9 + noise * 0.5) * env(n, 0.002, 0.12, 0.3, 0.35)


def sfx_pop():
    n = int(0.14 * SR)
    t = np.arange(n) / SR
    f = 700 + 900 * t / 0.14
    w = np.sin(2 * np.pi * np.cumsum(f) / SR)
    return w * env(n, 0.001, 0.02, 0.3, 0.06)


def sfx_whoosh():
    n = int(0.45 * SR)
    noise = np.random.default_rng(5).normal(0, 1, n)
    noise = np.convolve(noise, np.ones(28) / 28, mode="same")
    e = np.concatenate([np.linspace(0, 1, int(n * 0.5)), np.linspace(1, 0, n - int(n * 0.5))]) ** 1.6
    return noise * e


def sfx_ding():
    n = int(0.55 * SR)
    t = np.arange(n) / SR
    w = (np.sin(2 * np.pi * 1180 * t) + 0.5 * np.sin(2 * np.pi * 1760 * t) + 0.25 * np.sin(2 * np.pi * 2360 * t))
    return w * np.exp(-t * 7) * 0.6


def sfx_riser():
    n = int(0.9 * SR)
    t = np.arange(n) / SR
    f = 220 * np.exp(t * 1.9)
    w = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.5
    noise = np.random.default_rng(9).normal(0, 1, n)
    noise = np.convolve(noise, np.ones(14) / 14, mode="same")
    e = np.linspace(0.05, 1, n) ** 2
    return (w + noise * 0.6) * e * 0.7


SFX = {"boom": sfx_boom, "pop": sfx_pop, "whoosh": sfx_whoosh, "ding": sfx_ding, "riser": sfx_riser}


def write_wav(path, data):
    import wave
    os.makedirs(os.path.dirname(path), exist_ok=True)
    d = np.clip(data, -1, 1)
    with wave.open(path, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes((d * 32767).astype(np.int16).tobytes())


def main():
    tl = read_json("out/voice/timeline.json")
    total = float(tl["total"])
    music = build_music(total)
    write_wav("out/audio/music.wav", music)
    for name, fn in SFX.items():
        write_wav(f"out/audio/sfx_{name}.wav", fn())
    log(f"music {total:.1f}s + {len(SFX)} sfx written")


if __name__ == "__main__":
    main()

"""Arabic voice with edge-tts (free) + exact word timings, then a stitched voice track."""
import asyncio, hashlib, json, os, subprocess, sys, time
from common import log, read_json, write_json, run

AR_VOICES = "ar-EG-ShakirNeural,ar-EG-SalmaNeural,ar-SA-HamedNeural"
EN_VOICES = "en-US-GuyNeural,en-US-AriaNeural,en-US-JennyNeural"


def _pick_voices():
    """The script decides the language: an Arabic script never goes to an English voice."""
    lang = ""
    try:
        lang = str(read_json("out/script.json", {}).get("lang", "")).lower()
    except Exception:
        lang = ""
    if lang.startswith("ar"):
        return [v.strip() for v in os.environ.get("TTS_VOICES_AR", AR_VOICES).split(",") if v.strip()]
    return [v.strip() for v in os.environ.get("TTS_VOICES", EN_VOICES).split(",") if v.strip()]


VOICES = _pick_voices()
VOICE = VOICES[0]
RATE = os.environ.get("TTS_RATE", "-12%")  # measured best on the Arabic audition
PITCH = os.environ.get("TTS_PITCH", "+3Hz")
LEAD = 0.10
TAIL = 0.22
SR = 44100


async def synth_scene(text, mp3_path, voice=None):
    import edge_tts
    comm = edge_tts.Communicate(text, voice or VOICE, rate=RATE, pitch=PITCH, boundary="WordBoundary")
    words = []
    with open(mp3_path, "wb") as f:
        async for chunk in comm.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                words.append({
                    "w": chunk["text"],
                    "s": chunk["offset"] / 1e7,
                    "e": (chunk["offset"] + chunk["duration"]) / 1e7,
                })
    return words


def align_words(text, tts_words, start, dur):
    """Display the words the script actually says; use TTS timings only when they line up."""
    src = [w for w in str(text).split() if w]
    if not src:
        return []
    if len(tts_words) == len(src):
        return [{"w": src[i], "s": round(start + tts_words[i]["s"], 3), "e": round(start + tts_words[i]["e"], 3)} for i in range(len(src))]
    weights = [len(w) + 1 for w in src]
    total = sum(weights) or 1
    out = []
    t = start
    for w, wt in zip(src, weights):
        d = dur * wt / total
        out.append({"w": w, "s": round(t, 3), "e": round(t + d * 0.9, 3)})
        t += d
    return out


def to_wav(src, dst):
    if not os.path.exists(src) or os.path.getsize(src) < 1200:
        raise SystemExit(f"no usable audio at {src}")
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", src, "-ac", "1", "-ar", str(SR), "-sample_fmt", "s16", dst])


def dur_of(path):
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
        capture_output=True, text=True,
    ).stdout.strip()
    try:
        return float(out)
    except Exception:
        return 0.0


def main():
    script = read_json("out/script.json")
    scenes = script["scenes"]
    os.makedirs("out/voice", exist_ok=True)
    os.makedirs("out/voice/wav", exist_ok=True)

    # 1. synthesize every scene
    voice_pick = None
    bad = {}
    cursor = 0.0
    timeline = []
    all_words = []
    wav_parts = []
    for idx, sc in enumerate(scenes):
        # audio cache lives in the repo so a rerun after a service drop resumes
        # instead of regenerating every scene and hitting the throttle again
        ck = hashlib.sha1(f"{sc['text']}|{VOICE}|{RATE}|{PITCH}".encode("utf-8")).hexdigest()[:16]
        os.makedirs("state/tts", exist_ok=True)
        mp3 = f"state/tts/{ck}.mp3"
        wav = f"out/voice/wav/s{idx:02d}.wav"
        words = []
        ok = False
        meta = f"state/tts/{ck}.json"
        if os.path.exists(mp3) and os.path.exists(meta) and os.path.getsize(mp3) > 1200:
            try:
                cached = json.load(open(meta, encoding="utf-8"))
                if cached.get("words"):
                    words = cached["words"]
                    voice_pick = cached.get("voice") or voice_pick
                    ok = True
                    log(f"scene {idx}: cached")
            except Exception:
                ok = False
        if not ok:
            for rnd in range(7):
                for cand in ([voice_pick] if voice_pick else VOICES):
                    if bad.get(cand, 0) >= 2:
                        continue
                    try:
                        words = asyncio.run(synth_scene(sc["text"], mp3, cand))
                        if os.path.getsize(mp3) > 1200 and words:
                            voice_pick = cand
                            ok = True
                            break
                        bad[cand] = bad.get(cand, 0) + 1
                    except Exception as e:
                        bad[cand] = bad.get(cand, 0) + 1
                        log(f"tts {cand} round {rnd} failed: {str(e)[:80]}")
                if ok:
                    break
                bad.clear()
                time.sleep(4 + rnd * 4)
            if ok:
                json.dump({"voice": voice_pick, "words": words}, open(meta, "w", encoding="utf-8"), ensure_ascii=False)
        if not ok:
            log(f"WARNING: no TTS audio for scene {idx}")
            raise SystemExit(f"TTS failed for scene {idx}: no audio after retries. Re-run the workflow.")
        # the service throttles when scenes go back to back; a short gap avoids the 1006 drops
        time.sleep(1.5)
        to_wav(mp3, wav)
        d = dur_of(wav)
        if d <= 0.05:
            log(f"WARNING scene {idx} produced empty audio")
            d = max(1.2, len(sc["text"].split()) * 0.35)
        start = cursor + LEAD
        end = start + d
        timeline.append({"start": round(start, 3), "end": round(end, 3), "dur": round(d, 3)})
        for w in align_words(sc["text"], words, start, d):
            all_words.append(w)
        wav_parts.append((wav, LEAD, d, TAIL))
        cursor = end + TAIL
        log(f"scene {idx}: {d:.2f}s  {sc['text'][:40]}")

    total = round(cursor + 0.25, 3)

    # 2. stitch silence + scenes into one wav
    import numpy as np
    import wave
    total_samples = int(total * SR) + SR // 4
    buf = np.zeros(total_samples, dtype=np.float32)
    for wav, lead, d, tail in wav_parts:
        pass
    pos = 0.0
    for (wav, lead, d, tail) in wav_parts:
        with wave.open(wav, "rb") as wf:
            n = wf.getnframes()
            raw = wf.readframes(n)
        data = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768.0
        start_sample = int((pos + lead) * SR)
        end_sample = min(total_samples, start_sample + len(data))
        buf[start_sample:end_sample] += data[: end_sample - start_sample]
        pos = pos + lead + d + tail

    peak = float(np.max(np.abs(buf))) or 1.0
    if peak > 0.98:
        buf = buf * (0.98 / peak)
    out = (np.clip(buf, -1, 1) * 32767).astype(np.int16)
    os.makedirs("out/audio", exist_ok=True)
    with wave.open("out/audio/voice.wav", "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(out.tobytes())

    write_json("out/voice/timeline.json", {
        "total": total,
        "scenes": timeline,
        "words": all_words,
        "voice": voice_pick or VOICE,
    })
    log(f"voice done: {total:.2f}s, {len(all_words)} words")


if __name__ == "__main__":
    main()

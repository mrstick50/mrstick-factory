"""Arabic voice audition, measured rather than guessed.

Each candidate voice and setting speaks the same hard lines from video 1, the audio
is transcribed back with Whisper, and the transcript is scored against the text that
was spoken. Word error rate is the clarity measure; a check for Egyptian markers
catches a voice that reads Egyptian text back as fusha.
"""
import asyncio
import difflib
import json
import os
import re

import edge_tts

LINES = [
    "ده مش صوتي! ليه صوتك في التسجيل مش زي صوتك؟",
    "لما بتتكلم، ودنك بتسمع صوتك من طريقين: من الهوا، ومن جسمك نفسه.",
    "الجزء اللي بيوصل من جسمك أضعف بحوالي سبعة لخمستاشر ديسيبل تحت الألف هرتز.",
]
VOICES = ["ar-EG-ShakirNeural", "ar-EG-SalmaNeural", "ar-SA-HamedNeural", "ar-JO-TaimNeural"]
SETTINGS = [
    {"name": "default", "rate": "+0%", "pitch": "+0Hz"},
    {"name": "calm", "rate": "-8%", "pitch": "-2Hz"},
    {"name": "warm", "rate": "-12%", "pitch": "+3Hz"},
]
EGYPT = ["ده", "مش", "بتتكلم", "ودنك", "صوتك", "جسمك", "ليه", "زي", "اللي", "بحوالي"]
OUT = "out/audition"


def norm(t):
    t = re.sub(r"[^\u0600-\u06FF0-9A-Za-z ]+", " ", t)
    return [w for w in t.split() if w]


def wer(ref, hyp):
    r, h = norm(ref), norm(hyp)
    if not r:
        return 1.0
    sm = difflib.SequenceMatcher(None, r, h)
    same = sum(b.size for b in sm.get_matching_blocks())
    return round(1 - same / len(r), 3)


async def synth(voice, text, rate, pitch, path):
    last = None
    for attempt in range(4):
        try:
            c = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch)
            await c.save(path)
            return True
        except Exception as e:  # the service drops connections under load
            last = e
            await asyncio.sleep(1.5 * (attempt + 1))
    print(f"  synth failed for {voice} {rate} {pitch}: {last}", flush=True)
    return False


def main():
    os.makedirs(OUT, exist_ok=True)
    from faster_whisper import WhisperModel
    model = WhisperModel("small", device="cpu", compute_type="int8")
    rows = []
    for voice in VOICES:
        for st in SETTINGS:
            scores, heard = [], []
            for i, line in enumerate(LINES):
                path = f"{OUT}/{voice}_{st['name']}_{i}.mp3"
                if not asyncio.run(synth(voice, line, st["rate"], st["pitch"], path)):
                    scores.append(1.0)
                    continue
                segs, _ = model.transcribe(path, language="ar")
                hyp = " ".join(s.text for s in segs).strip()
                scores.append(wer(line, hyp))
                if i == 0:
                    heard.append(hyp)
            text = " ".join(heard)
            egy = sum(1 for w in EGYPT if w in text) / len(EGYPT)
            rows.append({
                "voice": voice, "setting": st["name"], "rate": st["rate"], "pitch": st["pitch"],
                "wer": round(sum(scores) / len(scores), 3),
                "per_line": scores,
                "egyptian_markers": round(egy, 2),
                "hook_heard": text[:110],
            })
            print(json.dumps(rows[-1], ensure_ascii=False), flush=True)
    rows.sort(key=lambda r: (r["wer"], -r["egyptian_markers"]))
    with open(f"{OUT}/audition.json", "w", encoding="utf-8") as f:
        json.dump(rows, f, ensure_ascii=False, indent=2)
    print("\nRANKED")
    for r in rows:
        print(f"{r['wer']:.3f}  egy={r['egyptian_markers']:.2f}  {r['voice']:22s} {r['setting']:8s} {r['rate']:5s} {r['pitch']}")


if __name__ == "__main__":
    main()

"""One-shot factory run: idea -> script -> voice -> music -> video -> thumbnail -> YouTube -> Telegram."""
import json, os, sys
from common import log, read_json, write_json, run

IDEA = (os.environ.get("IDEA") or "").strip()


def step(name):
    log(f"===== {name} =====")


def build_props():
    script = read_json("out/script.json")
    tl = read_json("out/voice/timeline.json")
    scenes = []
    for i, sc in enumerate(script["scenes"]):
        t = tl["scenes"][i]
        scenes.append({
            "i": i,
            "text": sc["text"],
            "start": t["start"],
            "end": t["end"],
            "emotion": sc.get("emotion", "happy"),
            "bg": sc.get("bg", "city"),
            "camera": sc.get("camera", "zoom_in"),
            "sfx": sc.get("sfx", "pop"),
            "big": sc.get("big", ""),
            "imageSrc": f"generated/scenes/s{i:02d}.jpg" if os.path.exists(f"public/generated/scenes/s{i:02d}.jpg") else "",
        })
    props = {
        "title": script.get("title", "Mr.Stick"),
        "idea": script.get("idea", IDEA),
        "scenes": scenes,
        "words": tl["words"],
        "audioSrc": "generated/audio.wav",
        "totalSeconds": tl["total"],
        "fps": 30,
    }
    write_json("out/props.json", props)
    def whole_words(text, n=4, limit=24):
        words = str(text or "").split()
        out = []
        for w in words:
            if len(" ".join(out + [w])) > limit:
                break
            out.append(w)
        return " ".join(out[:n]) or (words[0] if words else "Mr.Stick")

    raw_line = (script.get("idea") or script.get("title") or "Mr.Stick").strip().rstrip("؟?!.، ")
    thumb = {
        "line1": raw_line[:60],
        "line2": whole_words(script.get("thumb_line2") or "لحظة!", 2, 12),
        "badge": "Mr.Stick",
    }
    write_json("out/thumb-props.json", thumb)
    return props


def notify_on():
    return os.environ.get("NOTIFY", "1") not in ("0", "false", "no")


def main():
    if not IDEA:
        raise SystemExit("IDEA is empty")
    log(f"IDEA: {IDEA}")

    renderer = os.environ.get("RENDERER", "3d").strip().lower()
    step("1/7 script")
    if renderer == "3d":
        run([sys.executable, "scripts/explainer_script.py"])
    else:
        run([sys.executable, "scripts/script_writer.py", IDEA])

    step("2/7 voice")
    run([sys.executable, "scripts/tts.py"])

    step("3/7 music + sfx")
    run([sys.executable, "scripts/music.py"])

    step("4/7 mix")
    run([sys.executable, "scripts/audio_mix.py"])

    step("4b/7 scene images")
    run([sys.executable, "scripts/scene_images.py"], check=False)

    step("5/7 props")
    props = build_props() if renderer != "3d" else (run([sys.executable, "scripts/explainer_props.py"]), read_json("out/props3d.json"))[1]
    log(f"video length {props['totalSeconds']:.1f}s, {len(props['scenes'])} scenes")

    step("6/7 render video")
    run([
        "npx", "remotion", "render", "src/index.ts", ("Explainer3D" if renderer == "3d" else "Short"), "out/video.mp4",
        "--props=out/props.json", "--codec=h264", "--crf=20",
        "--concurrency=4", "--gl=swangle", "--log=info",
    ])

    step("6a/7 verify the video (flicker, size, frame count)")
    run([sys.executable, "scripts/verify_video.py"])

    step("6b/7 thumbnail: he designs his own now, skipped")
    if os.environ.get("THUMBNAIL", "0") == "1":
        run([
        "npx", "remotion", "still", "src/index.ts", ("ExplainerThumb" if renderer == "3d" else "Thumbnail"), "out/thumb.png",
        "--props=out/thumb-props.json", "--gl=swangle", "--log=info",
    ], check=False)

    step("7/7 send the finished file to Telegram and wait for his go-ahead")
    # No upload here. The video goes into his chat; the upload only fires when he replies "ارفع".
    write_json("out/result.json", {
        "url": "",
        "reason": "pending_approval",
        "title": read_json("out/script.json", {}).get("title", "Mr.Stick"),
        "video_bytes": os.path.getsize("out/video.mp4") if os.path.exists("out/video.mp4") else 0,
    })
    if notify_on():
        try:
            run([sys.executable, "scripts/notify.py", "--send-video"], check=False)
        except Exception as e:
            log(f"notify failed: {e}")
    else:
        log("notify off: file stays in the artifact, nothing goes to Telegram")
    log("DONE: waiting for approval")


if __name__ == "__main__":
    try:
        main()
    except SystemExit:
        raise
    except Exception as e:
        log(f"PIPELINE ERROR: {e}")
        try:
            if notify_on():
                run([sys.executable, "scripts/notify.py", "--error", str(e)[:300]], check=False)
        except Exception:
            pass
        raise

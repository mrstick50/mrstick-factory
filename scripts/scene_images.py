"""One background image per scene, generated with FLUX.

Order: Hugging Face inference (if HF_TOKEN works) -> free FLUX endpoint -> nothing
(the Remotion world then falls back to its code-built background).
The character, motion, captions and effects stay code-rendered on top.
"""
import os, sys
import requests
from common import log, read_json, write_json, run

W, H = 832, 1472
THEME = {
    "city":   "night city street, glowing neon signs, tall buildings, wet asphalt reflections",
    "space":  "deep outer space, planets, stars, nebula, cosmic glow",
    "desert": "desert dunes at golden sunset, warm sky, long shadows",
    "room":   "cozy cartoon room interior, window light, simple furniture",
    "lab":    "science laboratory, glowing screens, tubes, teal light",
    "school": "school classroom, blackboard, desks, daylight",
    "storm":  "dramatic stormy sky, lightning, dark clouds",
}
STYLE = ("flat 2D cartoon background illustration, bold black ink outlines, "
         "clean vector shapes, vibrant saturated colors, cinematic lighting, "
         "wide empty space in the middle for a character, no people, no text, vertical composition")


def prompt_for(scene):
    theme = THEME.get(scene.get("bg", "city"), THEME["city"])
    return f"{theme}, {STYLE}"


def hf_image(prompt, token, path):
    if not token:
        return False
    for url in (
        "https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell",
        "https://api-inference.huggingface.co/models/black-forest-labs/FLUX.1-schnell",
    ):
        try:
            r = requests.post(url, headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
                              json={"inputs": prompt, "parameters": {"width": W, "height": H}}, timeout=120)
            if r.status_code == 200 and r.headers.get("content-type", "").startswith("image"):
                open(path, "wb").write(r.content)
                return True
            log(f"hf {url.split('/')[2]}: {r.status_code} {r.text[:120]}")
        except Exception as e:
            log(f"hf error: {e}")
    return False


def free_flux(prompt, seed, path):
    import urllib.parse
    q = urllib.parse.quote(prompt)
    url = (f"https://image.pollinations.ai/prompt/{q}"
           f"?width={W}&height={H}&model=flux&nologo=true&seed={seed}")
    import time
    for attempt in range(8):
        try:
            r = requests.get(url, timeout=150)
            if r.status_code == 200 and len(r.content) > 20000:
                open(path, "wb").write(r.content)
                return True
            log(f"flux endpoint: {r.status_code} ({len(r.content)} bytes)")
        except Exception as e:
            log(f"flux error: {e}")
        time.sleep(min(40, 12 + attempt * 6))
    return False


def main():
    script = read_json("out/script.json")
    os.makedirs("public/generated/scenes", exist_ok=True)
    hf = os.environ.get("HF_TOKEN", "").strip()
    made = 0
    done = {}
    for i, sc in enumerate(script["scenes"]):
        theme = sc.get("bg", "city")
        raw = f"out/scene_{i:02d}.img"
        final = f"public/generated/scenes/s{i:02d}.jpg"
        if theme in done and os.path.exists(done[theme]):
            run(["cp", done[theme], final], check=False)
            made += 1
            log(f"scene {i}: reuse {theme}")
            continue
        cache = f"public/scenes-cache/{theme}.jpg"
        if os.path.exists(cache) and os.path.getsize(cache) > 20000:
            run(["cp", cache, final], check=False)
            made += 1
            done[theme] = final
            log(f"scene {i}: cache {theme}")
            continue
        if os.path.exists(final) and os.path.getsize(final) > 20000:
            made += 1
            done[theme] = final
            log(f"scene {i}: cached")
            continue
        p = prompt_for(sc)
        ok = hf_image(p, hf, raw) or free_flux(p, 1000 + i * 37, raw)
        if not ok:
            log(f"scene {i}: no image, using code background")
            continue
        # drop the watermark strip at the bottom, keep 832x1408
        run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw,
             "-vf", f"scale={W}:{H},crop={W}:{H-64}:0:0", "-q:v", "3", final], check=False)
        if not os.path.exists(final):
            run(["cp", raw, final], check=False)
        made += 1
        done[theme] = final
        log(f"scene {i}: {theme} image ok")
    log(f"images: {made}/{len(script['scenes'])}")
    write_json("out/scene_images.json", {"count": made})


if __name__ == "__main__":
    main()

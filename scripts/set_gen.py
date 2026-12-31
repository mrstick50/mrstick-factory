"""Generate the painted set for one scene, style-locked to the character art.

Runs in the build (CI) because the free image endpoint rate-limits by IP.
Style lock is applied after generation: posterise + edge pass so the set carries
the same thick-outline, flat-shaded look as the cut-out character.
"""
import os, sys, time, urllib.parse, requests
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

OUT = "out/set"
os.makedirs(OUT, exist_ok=True)

KEY = os.environ.get("SET_KEY", "room")
PROMPTS = {
    "room": ("painted cartoon illustration of a cozy recording room, empty wooden floor in the foreground, "
             "desk with a recorder and speakers behind it, big window with orange sunset sky in the back, "
             "posters on the wall, warm light, no people, no text, wide shot, low camera"),
    "sleep": ("painted cartoon illustration of a small bedroom at night, empty wooden floor in the foreground, "
              "bed with a red blanket behind it, alarm clock on a nightstand, window with a full moon, "
              "warm lamp light, no people, no text, wide shot, low camera"),
    "water": ("painted cartoon illustration of a beach at noon, empty wet sand in the foreground, blue sea and "
              "sky behind it, a glass of water standing on a wooden table, bright warm light, no people, "
              "no text, wide shot, low camera"),
    "earth": ("painted cartoon illustration of a space observatory room, empty floor in the foreground, "
              "a big curved window showing the Earth from orbit behind it, consoles with glowing screens, "
              "blue and teal light, no people, no text, wide shot, low camera"),
    "memory": ("painted cartoon illustration of a warm living room, empty wooden floor in the foreground, "
               "a sofa and a bookshelf behind it, framed photos on the wall, a lamp glowing gold, "
               "no people, no text, wide shot, low camera"),
    "sun": ("painted cartoon illustration of a city rooftop at sunset, empty concrete floor in the foreground, "
            "rooftop water tanks and antennas behind it, a huge red sun on the horizon, warm dusty light, "
            "no people, no text, wide shot, low camera"),
    "sea": ("painted cartoon illustration of a fishing dock, empty wooden planks in the foreground, "
            "the sea and a salt pile with a wooden barrel behind it, gulls in the sky, bright morning light, "
            "no people, no text, wide shot, low camera"),
    "blackhole": ("painted cartoon illustration of a spaceship bridge, empty metal floor in the foreground, "
                  "a huge round window showing a black hole with a glowing orange accretion ring behind it, "
                  "cold blue console light, no people, no text, wide shot, low camera"),
    "time": ("painted cartoon illustration of a long street at golden hour, empty pavement in the foreground, "
             "shop fronts and a big station clock behind it, long shadows, warm light, "
             "no people, no text, wide shot, low camera"),
}
STYLE = "thick ink outlines, flat painterly shading, children's book style, warm saturated palette"

def stylise(src, dst):
    im = Image.open(src).convert("RGB")
    im = ImageOps.autocontrast(im, cutoff=1)
    small = im.resize((im.width // 3, im.height // 3), Image.LANCZOS).resize(im.size, Image.LANCZOS)
    flat = ImageOps.posterize(small, 5)
    edges = small.filter(ImageFilter.FIND_EDGES).convert("L").filter(ImageFilter.MaxFilter(3))
    edges = ImageOps.autocontrast(edges).point(lambda v: 255 if v > 60 else 0)
    ink = Image.new("RGB", im.size, (12, 10, 14))
    out = Image.composite(ink, flat, edges)
    out = ImageEnhance.Color(out).enhance(1.18)
    out = ImageEnhance.Contrast(out).enhance(1.06)
    out.save(dst, quality=92)
    print(f"wrote {dst} {out.size}")

prompt = PROMPTS.get(KEY, PROMPTS["room"]) + ", " + STYLE
q = urllib.parse.quote(prompt)
got = False
for attempt in range(8):
    url = (f"https://image.pollinations.ai/prompt/{q}"
           f"?width=1280&height=720&model=flux&nologo=true&seed={100 + attempt}&nonce={attempt}")
    try:
        r = requests.get(url, timeout=150)
        if r.status_code == 200 and r.headers.get("content-type", "").startswith("image") and len(r.content) > 20000:
            raw = f"{OUT}/{KEY}_raw.jpg"
            open(raw, "wb").write(r.content)
            # crop the generator watermark strip off the bottom
            im = Image.open(raw)
            im = im.crop((0, 0, im.width, int(im.height * 0.94)))
            im.save(raw, quality=95)
            stylise(raw, f"{OUT}/{KEY}.jpg")
            got = True
            break
        print(f"attempt {attempt}: {r.status_code} {r.text[:120]}")
    except Exception as e:
        print(f"attempt {attempt} error: {e}")
    time.sleep(15)
if not got:
    sys.exit("set generation failed")

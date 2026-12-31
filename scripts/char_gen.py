"""Generate the Mr Stick character poses with FLUX on a plain background.

The character must match the user's thumbnails: big round white head, black dot
eyes, red hooded cape with gold trim, stick-figure emblem, thick black outline,
painted shading, warm rim light.
"""
import os, time, urllib.parse, requests

OUT = "out/char"
os.makedirs(OUT, exist_ok=True)

BASE = (
    "cartoon superhero mascot character, full body from head to feet, "
    "big round white circular head, two small black dot eyes, black eyebrows, "
    "long red hooded cape with gold trim, small white stick figure emblem on the chest, "
    "black mitten hands, black stick legs, black shoes, "
    "thick black ink outline, glossy painted shading, warm rim light, "
    "children's cartoon illustration, centered, standing, "
    "plain solid light grey studio background, no text, no logo, no watermark, no shadow"
)

POSES = {
    "neutral": "calm closed mouth, arms relaxed at his sides",
    "talk": "mouth wide open talking, arms relaxed at his sides",
    "point": "mouth open, right arm raised pointing up",
    "threequarter": "three quarter turn, mouth closed, arms relaxed",
}

W, H = 768, 1024
seed0 = int(os.environ.get("SEED", "11"))

for i, (name, pose) in enumerate(POSES.items()):
    prompt = f"{BASE}, {pose}"
    q = urllib.parse.quote(prompt)
    got = False
    for attempt in range(6):
        seed = seed0 + i
        url = (f"https://image.pollinations.ai/prompt/{q}"
               f"?width={W}&height={H}&model=flux&nologo=true&seed={seed}&nonce={attempt}")
        try:
            r = requests.get(url, timeout=150)
            ct = r.headers.get("content-type", "")
            if r.status_code == 200 and ct.startswith("image") and len(r.content) > 20000:
                open(f"{OUT}/{name}.jpg", "wb").write(r.content)
                print(f"ok {name} seed {seed} {len(r.content)} bytes")
                got = True
                break
            print(f"{name} attempt {attempt}: {r.status_code} {ct} {r.text[:100]}")
        except Exception as e:
            print(f"{name} attempt {attempt} error: {e}")
        time.sleep(20)
    if not got:
        print(f"FAILED {name}")

"""Cut the plain background off the generated character poses."""
import os, glob
from PIL import Image

OUT = "out/char"
try:
    from rembg import remove
except Exception as e:  # noqa: BLE001
    remove = None
    print(f"rembg unavailable: {e}")

for p in sorted(glob.glob(f"{OUT}/*.jpg")):
    im = Image.open(p).convert("RGB")
    if remove is not None:
        cut = remove(im)
    else:
        # fallback: flood the near-uniform border colour out
        from PIL import ImageDraw
        cut = im.convert("RGBA")
        bg = im.getpixel((2, 2))
        px = cut.load()
        w, h = cut.size
        for y in range(h):
            for x in range(w):
                r, g, b, a = px[x, y]
                if abs(r - bg[0]) < 26 and abs(g - bg[1]) < 26 and abs(b - bg[2]) < 26:
                    px[x, y] = (r, g, b, 0)
    bb = cut.getbbox()
    if bb:
        cut = cut.crop(bb)
    dst = p.replace(".jpg", ".png")
    cut.save(dst)
    print(f"{dst} {cut.size}")

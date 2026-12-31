"""Cut the Mr Stick character out of every supplied thumbnail and build a pose library.

Each thumbnail is his own art, so the cut-out carries the exact style.
The character is located by his red cape (largest red blob), which is far more
reliable than guessing a crop: the text and the props around him are other
colours or smaller blobs.
"""
import collections, glob, os, sys
from PIL import Image, ImageFilter
from rembg import remove

SRC = sys.argv[1] if len(sys.argv) > 1 else "thumbs"
DST = sys.argv[2] if len(sys.argv) > 2 else "public/gen/poses"
os.makedirs(DST, exist_ok=True)

def blobs(mask, step=2, minpx=0):
    W, H = mask.size
    px = mask.load()
    seen = bytearray(W * H)
    out = []
    for y in range(0, H, step):
        for x in range(0, W, step):
            i = y * W + x
            if seen[i] or not px[x, y]:
                continue
            q = collections.deque([(x, y)])
            seen[i] = 1
            comp = []
            while q:
                cx, cy = q.popleft()
                comp.append((cx, cy))
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = cx + dx, cy + dy
                    if 0 <= nx < W and 0 <= ny < H:
                        j = ny * W + nx
                        if not seen[j] and px[nx, ny]:
                            seen[j] = 1
                            q.append((nx, ny))
            if len(comp) >= minpx:
                out.append(comp)
    out.sort(key=len, reverse=True)
    return out

def fill_holes(mask):
    """Make every pixel enclosed by the silhouette opaque.

    rembg reads his big white head as background and eats it, which leaves a
    hole in the middle of the figure. Anything the outside cannot reach is part
    of the character.
    """
    W, H = mask.size
    px = mask.load()
    seen = bytearray(W * H)
    q = collections.deque()
    for x in range(W):
        for y in (0, H - 1):
            if not px[x, y] and not seen[y * W + x]:
                seen[y * W + x] = 1
                q.append((x, y))
    for y in range(H):
        for x in (0, W - 1):
            if not px[x, y] and not seen[y * W + x]:
                seen[y * W + x] = 1
                q.append((x, y))
    while q:
        cx, cy = q.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = cx + dx, cy + dy
            if 0 <= nx < W and 0 <= ny < H:
                j = ny * W + nx
                if not seen[j] and not px[nx, ny]:
                    seen[j] = 1
                    q.append((nx, ny))
    out = mask.copy()
    op = out.load()
    for y in range(H):
        for x in range(W):
            if not px[x, y] and not seen[y * W + x]:
                op[x, y] = 255
    return out


def mask_from(comp, size, grow=2):
    m = Image.new("L", size, 0)
    p = m.load()
    for (x, y) in comp:
        for dy in range(-grow, grow + 1):
            for dx in range(-grow, grow + 1):
                nx, ny = x + dx, y + dy
                if 0 <= nx < size[0] and 0 <= ny < size[1]:
                    p[nx, ny] = 255
    return m

meta = {}
for p in sorted(glob.glob(f"{SRC}/*.jpg")):
    name = os.path.splitext(os.path.basename(p))[0]
    im = Image.open(p).convert("RGB")
    W, H = im.size
    hsv = im.convert("HSV")
    hp, sp, vp = hsv.split()[0].load(), hsv.split()[1].load(), hsv.split()[2].load()
    red = Image.new("L", im.size, 0)
    rp = red.load()
    for y in range(H):
        for x in range(W):
            h, s, v = hp[x, y], sp[x, y], vp[x, y]
            if (h < 16 or h > 240) and s > 90 and v > 45:
                rp[x, y] = 255
    red = red.filter(ImageFilter.MaxFilter(9))
    rb = blobs(red, step=2)
    if not rb:
        print(f"{name}: no red cape found")
        continue
    xs = [c[0] for c in rb[0]]
    ys = [c[1] for c in rb[0]]
    pad = 0.28
    x0, x1 = min(xs), max(xs)
    y0, y1 = min(ys), max(ys)
    w, h = x1 - x0, y1 - y0
    box = (max(0, int(x0 - w * pad)), max(0, int(y0 - h * pad * 1.2)),
           min(W, int(x1 + w * pad)), min(H, int(y1 + h * pad * 1.2)))
    cut = remove(im.crop(box))
    a = cut.split()[-1]
    cb = blobs(a.point(lambda v: 255 if v > 40 else 0), step=2)
    if not cb:
        print(f"{name}: empty after cut")
        continue
    # keep every substantial blob, not just the biggest: the head can sit in its
    # own component when the neck is thin, and dropping it leaves a hole
    keep = [c for c in cb if len(c) >= max(400, int(0.012 * cut.size[0] * cut.size[1] / 4))]
    m = Image.new("L", cut.size, 0)
    for c in keep:
        m = Image.composite(Image.new("L", cut.size, 255), m, mask_from(c, cut.size, 1))
    m = fill_holes(m)
    # inside the silhouette everything is fully opaque: rembg returns partial
    # alpha over his white head, which renders as a grey ghost head
    cut.putalpha(m)
    bb = cut.getbbox()
    # did the crop itself slice him? if the ink reaches the crop edge, it did
    clipped = bb[0] <= 1 or bb[1] <= 1 or bb[2] >= cut.size[0] - 1 or bb[3] >= cut.size[1] - 1
    cut = cut.crop(bb)
    canvas = Image.new("RGBA", (768, 1024), (0, 0, 0, 0))
    s = min(768 / cut.width, 1024 / cut.height)
    nw, nh = int(cut.width * s), int(cut.height * s)
    cut = cut.resize((nw, nh), Image.LANCZOS)
    canvas.paste(cut, ((768 - nw) // 2, 1024 - nh), cut)
    canvas.save(f"{DST}/{name}.png")
    meta[name] = {
        "clipped": bool(clipped),
        "x0": round((768 - nw) / 2 / 768, 4),
        "y0": round((1024 - nh) / 1024, 4),
        "x1": round(((768 - nw) / 2 + nw) / 768, 4),
        "y1": round(1.0, 4),
    }
    print(f"{name}: box={box} size={canvas.size} clipped={clipped}")

import json
json.dump(meta, open(f"{DST}/_bbox.json", "w"), indent=1)
print("wrote", f"{DST}/_bbox.json")

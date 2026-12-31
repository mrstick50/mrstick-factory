import sys
from PIL import Image
from rembg import remove

src, dst = sys.argv[1], sys.argv[2]
crop = tuple(int(x) for x in sys.argv[3].split(",")) if len(sys.argv) > 3 else None
im = Image.open(src).convert("RGB")
if crop:
    im = im.crop(crop)
cut = remove(im)
a = cut.split()[-1]

# keep only the largest connected blob (drops the mic and stray graphics)
W, H = cut.size
px = a.load()
seen = bytearray(W * H)
best = None
bestn = 0
import collections
for y in range(0, H, 2):
    for x in range(0, W, 2):
        i = y * W + x
        if seen[i] or px[x, y] < 40:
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
                    if not seen[j] and px[nx, ny] >= 40:
                        seen[j] = 1
                        q.append((nx, ny))
        if len(comp) > bestn:
            bestn = len(comp)
            best = comp

mask = Image.new("L", (W, H), 0)
mp = mask.load()
for (x, y) in best:
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            nx, ny = x + dx, y + dy
            if 0 <= nx < W and 0 <= ny < H:
                mp[nx, ny] = 255
mask = mask.filter(__import__("PIL.ImageFilter", fromlist=["ImageFilter"]).MaxFilter(5))
out = cut.copy()
out.putalpha(Image.composite(a, Image.new("L", (W, H), 0), mask))
bb = out.getbbox()
out = out.crop(bb)

# fit onto a 768x1024 transparent canvas, bottom aligned, so the puppet rig lines up
canvas = Image.new("RGBA", (768, 1024), (0, 0, 0, 0))
scale = min(768 / out.width, 1024 / out.height)
nw, nh = int(out.width * scale), int(out.height * scale)
out = out.resize((nw, nh), Image.LANCZOS)
canvas.paste(out, ((768 - nw) // 2, 1024 - nh), out)
canvas.save(dst)
print(dst, canvas.size)

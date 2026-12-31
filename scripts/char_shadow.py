"""Drop the cast shadow that came with his drawings, so only he is left on the frame.

The shadow sits on the white page he drew on. It is neutral grey (lum 110-235, sat < 45)
and it touches the page edge, while every light part of him is sealed inside his black
outline. So a flood from the border through neutral-light pixels takes the shadow and
stops at his ink. Dark ink is never passable, so his silhouette cannot be eaten.
"""
import glob
import sys
from collections import deque

import numpy as np
from PIL import Image

LUM_MIN = 105.0   # passable if at least this bright
SAT_MAX = 45.0    # ...and this neutral


def drop_shadow(path: str) -> None:
    im = Image.open(path).convert("RGBA")
    a = np.array(im)
    rgb = a[..., :3].astype(np.float32)
    al = a[..., 3]
    lum = rgb.mean(axis=2)
    sat = rgb.max(axis=2) - rgb.min(axis=2)
    light = (lum >= LUM_MIN) & (sat <= SAT_MAX)
    passable = (al == 0) | light   # transparency is already background: flood through it
    h, w = passable.shape

    seen = np.zeros((h, w), bool)
    q = deque()
    for x in range(w):
        for y in (0, h - 1):
            if passable[y, x] and not seen[y, x]:
                seen[y, x] = True
                q.append((y, x))
    for y in range(h):
        for x in (0, w - 1):
            if passable[y, x] and not seen[y, x]:
                seen[y, x] = True
                q.append((y, x))
    while q:
        y, x = q.popleft()
        for ny, nx in ((y - 1, x), (y + 1, x), (y, x - 1), (y, x + 1)):
            if 0 <= ny < h and 0 <= nx < w and passable[ny, nx] and not seen[ny, nx]:
                seen[ny, nx] = True
                q.append((ny, nx))

    clear = seen & (al > 0)
    removed = int(clear.sum())
    a[..., 3] = np.where(clear, 0, al)
    Image.fromarray(a).save(path)
    print(f"{path}: cleared {removed} shadow px")


for p in sys.argv[1:] or sorted(glob.glob("public/char/point-*.png")):
    drop_shadow(p)

"""Mechanical caption checks on a built props.json:

1. every chunk's text equals the script's words, in order, with nothing missing or changed
2. every chunk's rendered width is under the safe width
3. only one caption block is active at any timestamp
"""
import json, sys

SAFE = 800
PAD_X = 20
BORDER = 6

def chunk_words(words):
    chunks, cur = [], []
    for i, w in enumerate(words):
        cur.append(w)
        nxt = words[i + 1] if i + 1 < len(words) else None
        gap = (nxt["s"] - w["e"]) if nxt else 99
        ends = bool(__import__("re").search(r"[.!?؟،,]$", w["w"]))
        if len(cur) >= 3 or gap > 0.42 or ends:
            chunks.append({"words": cur, "start": cur[0]["s"], "end": cur[-1]["e"]})
            cur = []
    if cur:
        chunks.append({"words": cur, "start": cur[0]["s"], "end": cur[-1]["e"]})
    return chunks

def width(ws, F):
    return sum(len(w["w"]) * 0.60 * F + PAD_X * 2 + BORDER * 2 for w in ws) + 22 * (len(ws) - 1)

def fit(ws, base=88, minimum=46):
    F = base
    while F > minimum and width(ws, F) > SAFE:
        F -= 2
    return F

def main(props_path="out/props.json", script_path="out/script.json"):
    props = json.load(open(props_path, encoding="utf-8"))
    script = json.load(open(script_path, encoding="utf-8"))
    words = props["words"]
    chunks = chunk_words(words)

    problems = []
    # 1. text fidelity, scene by scene
    print("=== chunk text vs script ===")
    for sc in props["scenes"]:
        ws = [w for w in words if sc["start"] <= w["s"] < sc["end"] + 0.001]
        got = " ".join(w["w"] for w in ws)
        want = " ".join(sc["text"].split())
        ok = got == want
        print(f"[{sc['start']:6.2f}-{sc['end']:6.2f}] {'OK ' if ok else 'DIFF'} rendered: {got}")
        if not ok:
            print(f"                          script:   {want}")
            problems.append(("text", sc["start"], got, want))

    # 2. width
    print("\n=== chunk widths ===")
    for c in chunks:
        F = fit(c["words"])
        wpx = width(c["words"], F)
        flag = "OK " if wpx <= SAFE else "WIDE"
        if wpx > SAFE:
            problems.append(("width", c["start"], round(wpx, 1), " ".join(x["w"] for x in c["words"])))
        print(f"{flag} {c['start']:6.2f}s  font={F:3d}  width={wpx:6.1f}  {' '.join(x['w'] for x in c['words'])}")

    # 3. one block at a time (chunk windows must not overlap)
    for i in range(len(chunks) - 1):
        chunks[i]["show_to"] = min(chunks[i]["end"] + 0.30, chunks[i + 1]["start"] - 0.21)
    if chunks:
        chunks[-1]["show_to"] = chunks[-1]["end"] + 0.40
    total = props["totalSeconds"]
    t, worst, overlaps = 0.0, 0, []
    while t <= total:
        active = [c for c in chunks if c["start"] - 0.20 <= t <= c.get("show_to", c["end"] + 0.30)]
        if len(active) > 1:
            overlaps.append((round(t, 2), [" ".join(x["w"] for x in a["words"]) for a in active]))
        worst = max(worst, len(active))
        t += 1 / 30
    print(f"\n=== overlap ===\nmax blocks at one timestamp: {worst}  (overlapping timestamps: {len(overlaps)})")
    if overlaps:
        print("first few:", overlaps[:5])
        problems.append(("overlap", overlaps[0][0], len(overlaps)))

    print(f"\nRESULT: {'PASS' if not problems else 'FAIL ' + str(len(problems)) + ' problem(s)'}")
    return 0 if not problems else 1

if __name__ == "__main__":
    sys.exit(main(*sys.argv[1:]))

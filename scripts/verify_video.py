"""Post-render gate: frame-to-frame luminance flicker, duration and size. Fails the build."""
import json, os, re, subprocess, sys

VIDEO = "out/video.mp4"
MAX_JUMP = 22.0        # mean luminance jump between consecutive frames (0-255)
MAX_SIZE_MB = 49.0     # Telegram video limit


def luminance_series(path):
    p = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-vf", "signalstats,metadata=print:file=-", "-f", "null", "-"],
        capture_output=True, text=True,
    )
    out = p.stdout + p.stderr
    vals = [float(m) for m in re.findall(r"lavfi\.signalstats\.YAVG=([0-9.]+)", out)]
    return vals


def main():
    if not os.path.exists(VIDEO):
        print("VERIFY FAIL: no video")
        raise SystemExit(1)
    size_mb = os.path.getsize(VIDEO) / 1048576
    vals = luminance_series(VIDEO)
    problems = []
    if size_mb > MAX_SIZE_MB:
        problems.append(f"size {size_mb:.1f} MB over {MAX_SIZE_MB} MB")
    if len(vals) < 30:
        problems.append(f"only {len(vals)} frames measured")
    jumps = []
    for i in range(1, len(vals)):
        d = abs(vals[i] - vals[i - 1])
        jumps.append((round(d, 1), i))
    jumps.sort(reverse=True)
    flickers = [j for j in jumps if j[0] > MAX_JUMP]
    if flickers:
        problems.append(f"{len(flickers)} luminance jumps over {MAX_JUMP}: {flickers[:5]}")
    report = {
        "size_mb": round(size_mb, 2),
        "frames": len(vals),
        "max_jump": jumps[0][0] if jumps else 0,
        "top_jumps": jumps[:5],
        "flicker_failures": len(flickers),
        "problems": problems,
        "passed": not problems,
    }
    with open("out/verify.json", "w") as f:
        json.dump(report, f, indent=2)
    print(json.dumps(report, indent=2))
    if problems:
        raise SystemExit(1)


if __name__ == "__main__":
    main()

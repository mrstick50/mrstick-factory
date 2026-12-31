"""Hard check on a finished video: no caption may reach the frame edge.

Reads the caption band of every 10th of a second and flags any frame where bright
caption ink appears inside the side margins.
"""
import json, subprocess, sys
import numpy as np

W, H = 1080, 1920
BAND_TOP, BAND_H = 1300, 520
MARGIN = 40          # px that must stay empty on each side
INK = 205            # brightness of the white caption text


def main(path="out/video.mp4"):
    cmd = ["ffmpeg", "-v", "error", "-i", path,
           "-vf", f"crop={W}:{BAND_H}:0:{BAND_TOP},fps=30",
           "-f", "rawvideo", "-pix_fmt", "gray", "-"]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    frame_bytes = W * BAND_H
    bad = []
    frames = 0
    min_left, min_right = MARGIN, MARGIN
    while True:
        buf = p.stdout.read(frame_bytes)
        if len(buf) < frame_bytes:
            break
        a = np.frombuffer(buf, dtype=np.uint8).reshape(BAND_H, W)
        frames += 1
        mask = a > INK
        left = mask[:, :MARGIN].sum()
        right = mask[:, W - MARGIN:].sum()
        if left or right:
            bad.append((round(frames / 30.0, 1), int(left), int(right)))
    p.stdout.close()
    p.wait()
    print(json.dumps({"frames_checked": frames, "bad_frames": len(bad), "examples": bad[:8]}, ensure_ascii=False))
    if bad:
        sys.exit(1)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "out/video.mp4")

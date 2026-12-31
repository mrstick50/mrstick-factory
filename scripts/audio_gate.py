"""Audio gate: one voice track, clean and loud enough, or it does not go out.

Trims dead air at head and tail, normalises to -14 LUFS integrated with true peak at
-1 dBTP, then measures the result and refuses if anything is out of bounds.
"""
import json, re, subprocess, sys

IN, OUT = sys.argv[1], sys.argv[2]
LUFS_TARGET, TP_MAX = -14.0, -1.0

def run(args):
    return subprocess.run(args, capture_output=True, text=True)

# 1. trim silence at both ends, keep a short breath of air
trimmed = OUT + ".trim.wav"
run(["ffmpeg","-y","-i",IN,"-af",
     "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,"
     "areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.20,areverse",
     "-ar","44100","-ac","1",trimmed])

# 2. two-pass loudness normalisation
m = run(["ffmpeg","-i",trimmed,"-af","loudnorm=I=%s:TP=%s:LRA=11:print_format=json"%(LUFS_TARGET,TP_MAX),
         "-f","null","-"])
j = json.loads(re.search(r"\{[^{}]*\}", m.stderr, re.S).group(0))
run(["ffmpeg","-y","-i",trimmed,"-af",
     "loudnorm=I=%s:TP=%s:LRA=11:measured_I=%s:measured_TP=%s:measured_LRA=%s:measured_thresh=%s:offset=%s:linear=true"%(
        LUFS_TARGET,TP_MAX,j["input_i"],j["input_tp"],j["input_lra"],j["input_thresh"],j["target_offset"]),
     "-ar","44100","-ac","1",OUT])

# 3. measure what actually came out
e = run(["ffmpeg","-i",OUT,"-af","ebur128=peak=true","-f","null","-"]).stderr
lufs = float(re.findall(r"I:\s*(-?\d+\.\d+) LUFS", e)[-1])
tp = float(re.findall(r"Peak:\s*(-?\d+\.\d+) dBFS", e)[-1])
sil = run(["ffmpeg","-i",OUT,"-af","silencedetect=n=-50dB:d=0.3","-f","null","-"]).stderr
dur = float(run(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",OUT]).stdout.strip())
events = re.findall(r"silence_(start|end): (\d+\.?\d*)", sil)
head = tail = 0.0
if events and events[0][0] == "start" and float(events[0][1]) < 0.05:
    ends = [float(v) for k, v in events if k == "end"]
    head = ends[0] if ends else dur
if events and events[-1][0] == "start":
    tail = dur - float(events[-1][1])
clip = len(re.findall(r"clipping", run(["ffmpeg","-i",OUT,"-af","astats=metadata=1","-f","null","-"]).stderr))

report = dict(lufs=lufs, true_peak=tp, head_silence=round(head,3), tail_silence=round(tail,3), dur=round(dur,3))
fails = []
if not (-15.5 <= lufs <= -12.5): fails.append(f"loudness {lufs} LUFS outside -15.5..-12.5")
if tp > TP_MAX + 0.2: fails.append(f"true peak {tp} dBTP over {TP_MAX}")
if head > 0.35: fails.append(f"{head:.2f}s of dead air at the head")
if tail > 0.5: fails.append(f"{tail:.2f}s of dead air at the tail")
report["fails"] = fails
print(json.dumps(report))
sys.exit(1 if fails else 0)

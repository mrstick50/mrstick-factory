import json, os, sys, time

def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)

def read_json(path, default=None):
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default

def write_json(path, data):
    os.makedirs(os.path.dirname(path) or ".", exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

def run(cmd, check=True, cwd=None):
    import subprocess
    log("$ " + " ".join(cmd) if isinstance(cmd, list) else cmd)
    p = subprocess.run(cmd, shell=isinstance(cmd, str), cwd=cwd, capture_output=True, text=True)
    if p.stdout.strip():
        print(p.stdout[-4000:], flush=True)
    if p.returncode != 0:
        print(p.stderr[-6000:], file=sys.stderr, flush=True)
        if check:
            raise SystemExit(f"command failed ({p.returncode})")
    return p

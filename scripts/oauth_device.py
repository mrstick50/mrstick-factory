"""One-time helper: get a YouTube refresh token with Google's device flow.

Needs an OAuth client of type "TVs and Limited Input devices".
Usage:
  python scripts/oauth_device.py --client-id XXX --client-secret YYY
It prints a short code and a URL. Type the code on any device, approve, and the
refresh token is printed once and written to out/yt-refresh-token.txt.
"""
import argparse, json, os, sys, time
import requests

DEVICE = "https://oauth2.googleapis.com/device/code"
TOKEN = "https://oauth2.googleapis.com/token"
SCOPES = "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--client-id", default=os.environ.get("YT_CLIENT_ID", ""))
    ap.add_argument("--client-secret", default=os.environ.get("YT_CLIENT_SECRET", ""))
    ap.add_argument("--max-wait", type=int, default=900)
    a = ap.parse_args()
    if not a.client_id or not a.client_secret:
        raise SystemExit("need --client-id and --client-secret")

    r = requests.post(DEVICE, data={"client_id": a.client_id, "scope": SCOPES}, timeout=30)
    d = r.json()
    if "device_code" not in d:
        raise SystemExit(f"device code request failed: {d}")
    print(json.dumps({
        "verification_url": d.get("verification_url") or d.get("verification_uri"),
        "user_code": d["user_code"],
        "expires_in": d.get("expires_in"),
    }, ensure_ascii=False), flush=True)

    interval = int(d.get("interval", 5))
    deadline = time.time() + a.max_wait
    while time.time() < deadline:
        time.sleep(interval)
        t = requests.post(TOKEN, data={
            "client_id": a.client_id,
            "client_secret": a.client_secret,
            "device_code": d["device_code"],
            "grant_type": "urn:ietf:params:oauth:grant-type:device_code",
        }, timeout=30)
        j = t.json()
        if "refresh_token" in j:
            os.makedirs("out", exist_ok=True)
            with open("out/yt-refresh-token.txt", "w") as f:
                f.write(j["refresh_token"])
            print(json.dumps({"ok": True, "refresh_token": j["refresh_token"], "scope": j.get("scope")}), flush=True)
            return
        err = j.get("error")
        if err in ("authorization_pending", "slow_down"):
            if err == "slow_down":
                interval += 2
            continue
        print(json.dumps({"ok": False, "error": j}, ensure_ascii=False), flush=True)
        raise SystemExit(1)
    raise SystemExit("timed out waiting for approval")


if __name__ == "__main__":
    main()

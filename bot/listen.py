"""Long-polling listener: reacts to his Telegram messages in seconds, not hours.

Runs inside one GitHub Actions job (ceiling under 6 h) and is restarted by a
schedule. The update offset lives in state/tg_offset.json so two overlapping
listeners never handle the same message twice.
"""
import json
import os
import subprocess
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import bot as B  # noqa: E402

OFFSET_FILE = "state/tg_offset.json"
DEADLINE = time.time() + float(os.environ.get("LISTEN_SECONDS", 5.7 * 3600))


def load_offset():
    try:
        with open(OFFSET_FILE, encoding="utf-8") as f:
            return int(json.load(f).get("offset", 0))
    except Exception:
        return 0


def save_offset(offset):
    try:
        os.makedirs("state", exist_ok=True)
        with open(OFFSET_FILE, "w", encoding="utf-8") as f:
            json.dump({"offset": offset, "at": int(time.time())}, f)
        subprocess.run(["git", "config", "user.email", "bot@mrstick.local"], check=False)
        subprocess.run(["git", "config", "user.name", "MrStick Bot"], check=False)
        subprocess.run(["git", "add", OFFSET_FILE], check=False)
        subprocess.run(["git", "commit", "-q", "-m", f"state: tg offset {offset}"], check=False)
        subprocess.run(["git", "pull", "--rebase", "--quiet"], check=False)
        subprocess.run(["git", "push", "--quiet"], check=False)
    except Exception as e:
        print(f"offset save failed: {e}", flush=True)


def handle(msg):
    chat_id = (msg.get("chat") or {}).get("id")
    text = (msg.get("text") or "").strip()
    if not chat_id or not text:
        return
    if str(chat_id) != B.OWNER_CHAT:
        print(f"ignored message from {chat_id}", flush=True)
        return
    cmd = text.lower().lstrip("/").split("@")[0].strip()
    if cmd in ("start", "help", "ابدأ", "ابدا"):
        B.say(chat_id, B.WELCOME)
        return
    if cmd in ("status", "الحالة", "حالة"):
        B.say(chat_id, B.status_text())
        return
    if B.is_approval(text):
        B.handle_approval(chat_id)
        return
    pending = B.read_state()
    if pending.get("run_id"):
        idea = f"{pending.get('idea','')} | تعديل: {text}"[:400]
        ok, code, _ = B.dispatch(idea, chat_id)
        B.say(chat_id, "تمام، هعيد الفيديو بالتعديل ده وأبعتهولك تاني هنا (من غير رفع)." if ok else f"معلش، حصلت مشكلة (كود {code}).")
        return
    if len(text) < 3:
        B.say(chat_id, "اكتبلي الفكرة في جملة أوضح شوية 🙏")
        return
    ok, code, body = B.dispatch(text[:400], chat_id)
    if ok:
        import random
        B.say(chat_id, random.choice(B.WORKING))
    else:
        B.say(chat_id, f"معلش، حصلت مشكلة وأنا ببدأ الشغل (كود {code}).")
        print(f"dispatch failed {code}: {body}", flush=True)


def main():
    offset = load_offset()
    print(f"listening from offset {offset} for {int(DEADLINE - time.time())}s", flush=True)
    while time.time() < DEADLINE:
        try:
            r = B.tg("getUpdates", offset=offset, timeout=50, allowed_updates=["message"])
            for u in r.get("result") or []:
                offset = max(offset, u.get("update_id", 0) + 1)
                handle(u.get("message") or {})
                save_offset(offset)
        except Exception as e:
            print(f"poll error: {e}", flush=True)
            time.sleep(3)


if __name__ == "__main__":
    main()

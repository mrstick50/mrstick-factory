"""Telegram bot for the Mr.Stick Shorts factory.

Reads new messages, starts the GitHub Actions workflow with the idea, and answers him in Arabic.
Run by .github/workflows/bot.yml on a 5-minute schedule, so nothing has to stay online.
"""
import io
import json
import os
import subprocess
import sys
import time
import zipfile

import requests

TOKEN = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
GH = os.environ.get("GITHUB_TOKEN", "").strip()
REPO = os.environ.get("GITHUB_REPO", "").strip()          # owner/repo
WORKFLOW = os.environ.get("WORKFLOW_FILE", "factory.yml")
BRANCH = os.environ.get("GITHUB_BRANCH", "main")
API = f"https://api.telegram.org/bot{TOKEN}"
# only the owner may use the factory
OWNER_CHAT = os.environ.get("OWNER_CHAT_ID", "7890487260").strip()

STATE_FILE = "state/pending.json"
GH_HEADERS = {
    "Authorization": f"Bearer {GH}",
    "Accept": "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
}
APPROVE_WORDS = ("رفع", "ارفع", "upload", "انشر", "نشر")
DENY_WORDS = ("لا ترفع", "مش عايز", "استنى", "لسه", "تعديل", "عدل", "غير ")

WELCOME = (
    "أهلاً بيك في مصنع مستر ستيك 🎬\n\n"
    "ابعتلي أي فكرة فيديو في رسالة واحدة، وأنا هعمل الفيديو كامل وأبعتهولك هنا تشوفه.\n"
    "لما يعجبك، ابعتلي كلمة <b>ارفع</b> وأنا أرفعه على يوتيوب (Private) وأبعتلك اللينك.\n\n"
    "أمثلة:\n"
    "• ماذا لو فهمت كل لغات العالم فجأة\n"
    "• ليه بنتعب لما نذاكر بالليل\n"
    "• أسهل طريقة تحفظ ١٠ كلمات إنجليزي في يوم\n\n"
    "الفيديو بياخد من ١٠ لـ ٢٠ دقيقة، وكل حاجة مجانية."
)

WORKING = [
    "استلمت الفكرة ✅\nهبدأ أشتغل عليها دلوقتي، وهبعتلك الفيديو نفسه هنا أول ما يخلص (تقريبًا ١٠-٢٠ دقيقة).",
    "وصلتني الفكرة ✅\nبجهز السكربت والصوت، وهبعتلك الفيديو هنا تشوفه قبل أي رفع.",
    "تمام، شغال على الفيديو 🎬\nهبعتلك الفيديو نفسه هنا لما يخلص، ومش هرفعه غير لما تقولي ارفع.",
]


def tg(method, **params):
    r = requests.post(f"{API}/{method}", json=params, timeout=40)
    try:
        return r.json()
    except Exception:
        return {"ok": False, "error": r.text[:200]}


def say(chat_id, text):
    if not chat_id:
        return
    tg("sendMessage", chat_id=chat_id, text=text, disable_web_page_preview=True)


def dispatch(idea, chat_id):
    url = f"https://api.github.com/repos/{REPO}/actions/workflows/{WORKFLOW}/dispatches"
    r = requests.post(
        url,
        headers={
            "Authorization": f"Bearer {GH}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
        },
        json={"ref": BRANCH, "inputs": {"idea": idea, "chat_id": str(chat_id or "")}},
        timeout=40,
    )
    return r.status_code in (204, 200), r.status_code, r.text[:300]


def read_state():
    try:
        with open(STATE_FILE, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def save_state(obj):
    """Persist which video is waiting for his go-ahead, so the next bot run still knows."""
    try:
        os.makedirs("state", exist_ok=True)
        with open(STATE_FILE, "w", encoding="utf-8") as f:
            json.dump(obj, f, ensure_ascii=False, indent=2)
        subprocess.run(["git", "config", "user.email", "bot@mrstick.local"], check=False)
        subprocess.run(["git", "config", "user.name", "MrStick Bot"], check=False)
        subprocess.run(["git", "add", STATE_FILE], check=False)
        subprocess.run(["git", "commit", "-m", f"state: {'pending ' + str(obj.get('run_id')) if obj else 'cleared'}"], check=False)
        subprocess.run(["git", "pull", "--rebase", "--quiet"], check=False)
        r = subprocess.run(["git", "push", "--quiet"], capture_output=True, text=True)
        print(f"state saved: {obj} push={r.returncode} {r.stderr[-200:]}", flush=True)
    except Exception as e:
        print(f"state save failed: {e}", flush=True)


def download_artifact(run_id):
    """Pull the rendered video back out of the build's artifact."""
    try:
        arts = requests.get(
            f"https://api.github.com/repos/{REPO}/actions/runs/{run_id}/artifacts",
            headers=GH_HEADERS, timeout=60,
        ).json()
        items = arts.get("artifacts") or []
        pick = next((a for a in items if a.get("name") == "short"), items[0] if items else None)
        if not pick:
            print(f"no artifact for run {run_id}: {str(arts)[:200]}", flush=True)
            return False
        r = requests.get(
            f"https://api.github.com/repos/{REPO}/actions/artifacts/{pick['id']}/zip",
            headers=GH_HEADERS, timeout=600, allow_redirects=True,
        )
        if r.status_code != 200:
            print(f"artifact zip failed {r.status_code} {r.text[:200]}", flush=True)
            return False
        zf = zipfile.ZipFile(io.BytesIO(r.content))
        os.makedirs("out", exist_ok=True)
        for name in zf.namelist():
            base = os.path.basename(name)
            if base in ("video.mp4", "thumb.png", "script.json", "props.json"):
                with open(os.path.join("out", base), "wb") as f:
                    f.write(zf.read(name))
        print(f"artifact unpacked: {[n for n in zf.namelist()]}", flush=True)
        return os.path.exists("out/video.mp4")
    except Exception as e:
        print(f"artifact download failed: {e}", flush=True)
        return False


def is_approval(text):
    t = text.strip().lower()
    if any(d in t for d in DENY_WORDS):
        return False
    if len(t) > 25:
        return False
    return any(a in t for a in APPROVE_WORDS)


def handle_approval(chat_id):
    st = read_state()
    if not st.get("run_id"):
        say(chat_id, "مفيش فيديو مستني موافقتك دلوقتي 🙏\nابعتلي فكرة الأول وأنا أعملك الفيديو وأبعتهولك هنا.")
        return
    say(chat_id, "تمام، برفع الفيديو على يوتيوب دلوقتي… استنى دقيقة ⏳")
    if not download_artifact(st["run_id"]):
        say(chat_id, "معلش، مش لاقي ملف الفيديو. هطلب من المصنع يعمله تاني.")
        return
    env = dict(os.environ)
    rc = subprocess.run([sys.executable, "scripts/upload_youtube.py"], capture_output=True, text=True, env=env)
    print(f"upload rc={rc.returncode}\n{rc.stdout[-1500:]}\n{rc.stderr[-1500:]}", flush=True)
    try:
        with open("out/result.json", encoding="utf-8") as f:
            res = json.load(f)
    except Exception:
        res = {}
    if res.get("url"):
        subprocess.run([sys.executable, "scripts/notify.py", "--link", res["url"]], check=False)
        save_state({})
    elif res.get("reason") == "upload_limit":
        say(chat_id, "يوتيوب رفض الرفع: وصلنا للحد اليومي بتاع الفيديوهات.\nالفيديو محفوظ عندي، وأول ما الحد يتجدد (بعد منتصف الليل بتوقيت كاليفورنيا) هرفعه وأبعتلك اللينك.")
    else:
        say(chat_id, "الرفع ماحصلش لأي سبب تقني. هحاول تاني لوحدي وأبعتلك اللينك.")


def status_text():
    st = read_state()
    if st.get("run_id"):
        return (f"فيديو مستني موافقتك:\n{st.get('title','')}\n"
                f"ابعت <b>ارفع</b> وأنا أرفعه، أو اكتب أي تعديل وأنا أعمله.")
    return "مفيش فيديو مستني دلوقتي. ابعتلي فكرة وأنا أبدأ."


def poll():
    # Telegram keeps unconfirmed updates for 24h; we read them, then confirm by moving the offset.
    res = tg("getUpdates", timeout=0, allowed_updates=["message"])
    updates = res.get("result") or []
    if not updates:
        print("no new messages", flush=True)
        return
    last_id = 0
    for u in updates:
        last_id = max(last_id, u.get("update_id", 0))
        msg = u.get("message") or {}
        chat_id = (msg.get("chat") or {}).get("id")
        text = (msg.get("text") or "").strip()
        if not chat_id or not text:
            continue
        if str(chat_id) != OWNER_CHAT:
            print(f"ignored message from {chat_id}", flush=True)
            continue
        cmd = text.lower().lstrip("/").split("@")[0].strip()
        if cmd in ("start", "help", "ابدأ", "ابدا") or cmd.startswith("start "):
            say(chat_id, WELCOME)
            continue
        if cmd in ("id", "chatid"):
            say(chat_id, f"chat id: {chat_id}")
            continue
        if is_approval(text):
            handle_approval(chat_id)
            continue
        pending = read_state()
        if pending.get("run_id") and len(text) > 2:
            # he wants a change, not an upload: rebuild with his note, still no upload
            idea = f"{pending.get('idea','')} | تعديل: {text}"[:400]
            ok, code, body = dispatch(idea, chat_id)
            if ok:
                say(chat_id, "تمام، هعيد الفيديو بالتعديل ده وأبعتهولك تاني هنا (من غير رفع).")
                print(f"rebuild dispatched: {idea[:80]}", flush=True)
            else:
                say(chat_id, f"معلش، حصلت مشكلة وأنا ببدأ التعديل (كود {code}).")
            continue
        if len(text) < 3:
            say(chat_id, "اكتبلي الفكرة في جملة أوضح شوية 🙏")
            continue
        if len(text) > 400:
            text = text[:400]
        ok, code, body = dispatch(text, chat_id)
        if ok:
            import random
            say(chat_id, random.choice(WORKING))
            print(f"dispatched: {text[:60]} -> {chat_id}", flush=True)
        else:
            say(chat_id, f"معلش، حصلت مشكلة وأنا ببدأ الشغل (كود {code}). هحاول تاني لوحده.")
            print(f"dispatch failed {code}: {body}", flush=True)
        time.sleep(1)
    # confirm everything we just handled
    tg("getUpdates", offset=last_id + 1, timeout=0)


def main():
    if not TOKEN:
        print("TELEGRAM_BOT_TOKEN missing", file=sys.stderr)
        raise SystemExit(1)
    if "--poll" in sys.argv:
        poll()
        return
    if "--whoami" in sys.argv:
        print(json.dumps(tg("getMe"), ensure_ascii=False))
        return
    print(__doc__)


if __name__ == "__main__":
    main()

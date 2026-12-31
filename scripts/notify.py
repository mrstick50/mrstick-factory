"""Send the result (or an error) to the owner's Telegram chat."""
import os, sys
from common import log, read_json

def send(text):
    token = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
    chat = os.environ.get("TELEGRAM_CHAT_ID", "").strip()
    if not (token and chat):
        log("telegram not configured, skipping notify")
        return
    import requests
    r = requests.post(
        f"https://api.telegram.org/bot{token}/sendMessage",
        json={"chat_id": chat, "text": text, "parse_mode": "HTML", "disable_web_page_preview": False},
        timeout=30,
    )
    log(f"telegram notify: {r.status_code} {r.text[:200]}")

def send_video(caption):
    """Send the finished mp4 into the chat so he can watch it there (bots: 50 MB max)."""
    token = os.environ.get("TELEGRAM_BOT_TOKEN", "").strip()
    chat = os.environ.get("TELEGRAM_CHAT_ID", "").strip()
    path = "out/video.mp4"
    if not (token and chat):
        log("telegram not configured, skipping video")
        return False
    if not os.path.exists(path):
        log("no video file to send")
        return False
    size = os.path.getsize(path)
    log(f"video size {size/1048576:.1f} MB")
    if size > 49 * 1024 * 1024:
        send("⚠️ الفيديو طلع أكبر من ٥٠ ميجا فمش هينفع يتبعت هنا. هقلله وأبعته تاني.")
        return False
    import requests
    with open(path, "rb") as f:
        r = requests.post(
            f"https://api.telegram.org/bot{token}/sendVideo",
            data={
                "chat_id": chat,
                "caption": caption[:1024],
                "supports_streaming": "true",
            },
            files={"video": ("mrstick.mp4", f, "video/mp4")},
            timeout=600,
        )
    log(f"telegram video: {r.status_code} {r.text[:200]}")
    return r.status_code == 200


def main():
    if os.environ.get("NOTIFY", "1") in ("0", "false", "no"):
        log("notify disabled")
        return
    mode = sys.argv[1] if len(sys.argv) > 1 else "--done"
    if mode == "--error":
        msg = " ".join(sys.argv[2:])[:400]
        send(f"⚠️ حصلت مشكلة وأنا بعمل الفيديو:\n<code>{msg}</code>\nهحاول تاني لوحدي.")
        return
    script = read_json("out/script.json", {})
    if mode == "--send-video":
        title = script.get("title", "Mr.Stick")
        send_video(
            f"🎬 <b>{title}</b>\n\n"
            "اتفرج عليه هنا 👆\n"
            "لو عاجبك ابعتلي: <b>ارفع</b> وأنا أرفعه على يوتيوب (Private) وأبعتلك اللينك.\n"
            "ولو عايز تعديل، اكتبه وأنا هعمله وأبعتلك نسخة تانية."
        )
        return
    if mode == "--link":
        url = sys.argv[2] if len(sys.argv) > 2 else ""
        send(f"🎬 اترفع على يوتيوب ✅\n\n<b>{script.get('title','Mr.Stick')}</b>\n\n▶️ {url}\n\n(Private — افتحه من الاستوديو وانشره لما تطمن عليه)")
        return
    res = read_json("out/result.json", {})
    if res.get("reason") == "upload_limit":
        send("⚠️ الفيديو اتعمل خلاص، بس يوتيوب رفض الرفع: وصلنا للحد اليومي بتاع عدد الفيديوهات.\nهيشتغل تاني بكره لوحده، والفيديو محفوظ عندي جاهز.")
        return
    script = read_json("out/script.json", {})
    if res.get("url"):
        send(
            "🎬 فيديوك جاهز!\n\n"
            f"<b>{script.get('title','Mr.Stick')}</b>\n"
            f"⏱ {read_json('out/voice/timeline.json',{}).get('total',0):.0f} ثانية\n\n"
            f"▶️ {res['url']}\n\n"
            "(مرفوع Private — افتحه من الاستوديو وانشره لما تطمن عليه)"
        )
    else:
        send("⚠️ الفيديو اتعمل بس الرفع على يوتيوب ماحصلش. هحاول تاني.")

if __name__ == "__main__":
    main()

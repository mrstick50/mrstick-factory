"""Upload the rendered Short to YouTube as PRIVATE with title, description, tags and thumbnail."""
import os, sys
from common import log, read_json, write_json


def main():
    meta_file = os.environ.get("META_FILE", "").strip()
    script = read_json(meta_file) if meta_file and os.path.exists(meta_file) else read_json("out/script.json")
    video_path = os.environ.get("VIDEO_FILE", "out/video.mp4").strip()
    # a thumbnail he made himself is used byte for byte, never re-rendered
    thumb_path = os.environ.get("THUMB_FILE", "out/thumb.png").strip()

    client_id = os.environ.get("YT_CLIENT_ID", "").strip()
    client_secret = os.environ.get("YT_CLIENT_SECRET", "").strip()
    refresh_token = os.environ.get("YT_REFRESH_TOKEN", "").strip()
    if not (client_id and client_secret and refresh_token):
        write_json("out/result.json", {"error": "missing YouTube credentials", "url": ""})
        raise SystemExit("missing YouTube credentials (YT_CLIENT_ID / YT_CLIENT_SECRET / YT_REFRESH_TOKEN)")

    from google.oauth2.credentials import Credentials
    from googleapiclient.discovery import build
    from googleapiclient.http import MediaFileUpload
    from googleapiclient.errors import HttpError

    creds = Credentials(
        token=None,
        refresh_token=refresh_token,
        token_uri="https://oauth2.googleapis.com/token",
        client_id=client_id,
        client_secret=client_secret,
        scopes=["https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube"],
    )
    yt = build("youtube", "v3", credentials=creds, cache_discovery=False)

    title = (script.get("title") or "Mr.Stick")[:95]
    desc = (script.get("description") or "")[:4800]
    tags = [t for t in (script.get("tags") or []) if t][:15]
    body = {
        "snippet": {
            "title": title,
            "description": desc + "\n\n#Shorts #MrStick",
            "tags": tags,
            "categoryId": "27",
            "defaultLanguage": "en",
            "defaultAudioLanguage": "en",
        },
        "status": {
            "privacyStatus": os.environ.get("YT_PRIVACY", "private"),
            "selfDeclaredMadeForKids": False,
        },
    }
    log(f"uploading: {title}")
    media = MediaFileUpload(video_path, mimetype="video/mp4", chunksize=8 * 1024 * 1024, resumable=True)
    req = yt.videos().insert(part="snippet,status", body=body, media_body=media)
    resp = None
    try:
        while resp is None:
            status, resp = req.next_chunk()
            if status:
                log(f"  upload {int(status.progress() * 100)}%")
    except HttpError as e:
        text = str(e)
        if "uploadLimitExceeded" in text or "exceeded the number of videos" in text:
            log("YouTube daily upload limit reached")
            write_json("out/result.json", {"url": "", "reason": "upload_limit", "error": text[:400]})
            raise SystemExit("UPLOAD_LIMIT")
        raise

    vid = resp["id"]
    url = f"https://youtube.com/shorts/{vid}"
    log(f"uploaded: {url}")

    if os.path.exists(thumb_path):
        try:
            mime = "image/jpeg" if thumb_path.lower().endswith((".jpg", ".jpeg")) else "image/png"
            yt.thumbnails().set(videoId=vid, media_body=MediaFileUpload(thumb_path, mimetype=mime)).execute()
            log("thumbnail set")
        except HttpError as e:
            log(f"thumbnail failed (probably phone verification): {e}")

    write_json("out/result.json", {
        "video_id": vid,
        "url": url,
        "watch_url": f"https://youtu.be/{vid}",
        "title": title,
        "privacy": body["status"]["privacyStatus"],
        "thumbnail_set": os.path.exists(thumb_path),
    })


if __name__ == "__main__":
    main()

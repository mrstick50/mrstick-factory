"""Turns a raw idea into a viral Arabic Shorts script.

Primary: GitHub Models (free with the repo's own GitHub token).
Fallback: built-in template writer, so the factory never stops.
"""
import json, os, re, sys, random
from common import log, write_json, read_json

EMOTIONS = ["happy", "shocked", "smug", "angry", "excited", "sad"]
BGS = ["city", "space", "desert", "room", "lab", "school", "storm"]
CAMERAS = ["zoom_in", "zoom_out", "shake", "pan_left", "pan_right", "push", "whip"]
SFX = ["boom", "pop", "whoosh", "ding", "riser"]

SYSTEM = """You write viral English Shorts scripts for a cartoon channel called Mr.Stick.
Voice: fast, punchy, funny, a little dramatic. Clean for kids and adults. No politics, no religion, no violence.
Rules:
- The first line is the hook and must land in under 2 seconds (about 6 words). A shock question or a wild claim.
- 7 scenes total, 32-36 seconds of speech.
- Each scene is ONE short spoken line, 5-12 words, easy to say out loud.
- Build: hook -> setup -> twist -> escalation -> punchline -> call to follow.
- No emojis in the spoken lines. No stage directions.
Return JSON only:
{
 "title": "YouTube title under 70 characters, one emoji at most",
 "description": "two lines plus hashtags",
 "tags": ["word", "word"],
 "thumb_line1": "the hook, max 6 words",
 "thumb_line2": "one punchy word",
 "scenes": [
   {"text": "spoken line", "emotion": "happy|shocked|smug|angry|excited|sad", "bg": "city|space|desert|room|lab|school|storm", "camera": "zoom_in|zoom_out|shake|pan_left|pan_right|push|whip", "sfx": "boom|pop|whoosh|ding|riser", "big": "one word to punch on screen, or empty"}
 ]
}"""

MODELS = ["openai/gpt-4.1", "openai/gpt-4o", "openai/gpt-4o-mini", "meta/Llama-3.3-70B-Instruct"]


def _parse_json(text: str):
    text = (text or "").strip()
    if text.startswith("```"):
        text = text.split("```")[1] if "```" in text else text
        text = text.lstrip("json").strip()
    i, j = text.find("{"), text.rfind("}")
    if i >= 0 and j > i:
        try:
            return json.loads(text[i:j + 1])
        except Exception:
            return None
    return None


def call_pollinations(idea: str) -> dict:
    """Free text endpoint, no key. Returns {} on any problem."""
    import requests
    prompt = (
        f"Video idea: {idea}\n\nWrite the script now. Return JSON only, no prose, no markdown."
    )
    for model in ("openai", "mistral"):
        for attempt in range(2):
            try:
                r = requests.post(
                    "https://text.pollinations.ai/",
                    json={"messages": [{"role": "system", "content": SYSTEM}, {"role": "user", "content": prompt}],
                          "model": model, "seed": 11 + attempt},
                    timeout=120,
                )
                if r.status_code != 200:
                    log(f"pollinations {model}: HTTP {r.status_code}")
                    continue
                data = _parse_json(r.text)
                if data and validate(data):
                    log(f"script from pollinations/{model}")
                    return data
                log(f"pollinations {model}: unusable reply")
            except Exception as e:
                log(f"pollinations {model} error: {str(e)[:120]}")
    return {}


def call_github_models(idea: str, token: str) -> dict:
    import requests
    if not token:
        return {}
    url = "https://models.github.ai/inference/chat/completions"
    for model in MODELS:
        for attempt in range(2):
            try:
                r = requests.post(
                    url,
                    headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json", "Accept": "application/json"},
                    json={"model": model, "messages": [{"role": "system", "content": SYSTEM},
                                                        {"role": "user", "content": f"Video idea: {idea}\nWrite the script."}],
                          "temperature": 0.95, "max_tokens": 2000, "response_format": {"type": "json_object"}},
                    timeout=90,
                )
                if r.status_code != 200:
                    log(f"models {model} HTTP {r.status_code}: {r.text[:120]}")
                    continue
                data = _parse_json(r.text)
                if data and validate(data):
                    log(f"script from {model}")
                    return data
            except Exception as e:
                log(f"models {model} error: {str(e)[:120]}")
    return {}


def validate(d: dict) -> bool:
    try:
        scenes = d.get("scenes") or []
        if not (4 <= len(scenes) <= 10):
            return False
        for s in scenes:
            if not str(s.get("text", "")).strip():
                return False
            if s.get("emotion") not in EMOTIONS:
                s["emotion"] = "happy"
            if s.get("bg") not in BGS:
                s["bg"] = "city"
            if s.get("camera") not in CAMERAS:
                s["camera"] = "zoom_in"
            if s.get("sfx") not in SFX:
                s["sfx"] = "pop"
        return True
    except Exception:
        return False


def template_script(idea: str) -> dict:
    idea = (idea or "a wild idea").strip().rstrip("?!.")
    core = re.sub(r"^(what if|imagine|why do|how do)\s+", "", idea, flags=re.I).strip()
    # the fallback writer only speaks English; never paste another script's text into the hook
    if re.search(r"[\u0600-\u06FF\u0590-\u05FF\u4e00-\u9fff]", core):
        core = "everything you ever wanted came true overnight"
        title_core = "Everything You Ever Wanted, Overnight"
    else:
        title_core = core
    scenes = [
        {"text": f"What if {core}?", "emotion": "shocked", "bg": "city", "camera": "whip", "sfx": "boom", "big": "WAIT!"},
        {"text": "Sit down, because this one gets weird.", "emotion": "smug", "bg": "space", "camera": "zoom_in", "sfx": "riser", "big": ""},
        {"text": "At first it feels like the best day ever.", "emotion": "happy", "bg": "room", "camera": "pan_left", "sfx": "pop", "big": ""},
        {"text": "Everyone suddenly wants a piece of you.", "emotion": "excited", "bg": "school", "camera": "pan_right", "sfx": "pop", "big": ""},
        {"text": "Then the first real problem shows up.", "emotion": "angry", "bg": "storm", "camera": "shake", "sfx": "whoosh", "big": "NOPE"},
        {"text": "And it grows bigger than you can handle.", "emotion": "shocked", "bg": "desert", "camera": "push", "sfx": "boom", "big": ""},
        {"text": "Follow Mr.Stick before the next one drops.", "emotion": "excited", "bg": "space", "camera": "push", "sfx": "ding", "big": "FOLLOW"},
    ]
    return {
        "title": f"{title_core[:60].title()} | Mr.Stick",
        "description": f"A quick cartoon on: {title_core}\nFollow Mr.Stick for more animated shorts.\n#MrStick #Shorts #cartoon",
        "tags": ["MrStick", "shorts", "cartoon", "what if"],
        "thumb_line1": " ".join(title_core.split()[:5]),
        "thumb_line2": "WAIT!",
        "scenes": scenes,
    }


def main():
    idea = sys.argv[1] if len(sys.argv) > 1 else os.environ.get("IDEA", "")
    if not idea:
        idea = read_json("out/idea.json", {}).get("idea", "")
    idea = idea.strip()
    log(f"idea: {idea}")

    token = os.environ.get("GITHUB_TOKEN") or os.environ.get("GH_TOKEN") or ""
    data = call_pollinations(idea) or call_github_models(idea, token)
    if not data:
        log("using template script writer")
        data = template_script(idea)

    data["idea"] = idea
    for i, s in enumerate(data["scenes"]):
        s["i"] = i
        s["big"] = (s.get("big") or "").strip()
    write_json("out/script.json", data)
    log(f"scenes: {len(data['scenes'])} | title: {data.get('title')}")


if __name__ == "__main__":
    main()

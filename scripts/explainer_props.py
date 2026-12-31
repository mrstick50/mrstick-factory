"""Turn the script + voice timeline into Explainer3D props: camera, labels, arrows, water."""
import os, sys
from common import log, read_json, write_json

# one camera move per scene, chosen to match what that scene talks about
CAM = [
    {"radius": 7.4, "height": 0.35, "from": 0.80, "to": 0.92, "fov": 42},
    {"radius": 7.3, "height": 0.32, "from": 0.92, "to": 1.00, "fov": 42},
    {"radius": 7.2, "height": 0.3, "from": 1.00, "to": 1.08, "fov": 42},
    {"radius": 6.7, "height": 0.3, "from": 1.08, "to": 1.16, "fov": 40},
    {"radius": 7.2, "height": 0.32, "from": 1.16, "to": 1.26, "fov": 42},
]
# one label at a time, timed to the words being spoken
LABELS_AR = [
    {"part": "lever", "text": "الذراع", "dx": -250, "dy": -170, "at": 0.3, "until": 2.0},
    {"part": "piston", "text": "المكبس", "dx": 190, "dy": 130, "at": 1.9, "until": 3.6},
    {"part": "suction", "text": "أنبوب السحب", "dx": -230, "dy": -170, "at": 3.5, "until": 5.2},
    {"part": "spout", "text": "الفوهة", "dx": 160, "dy": -120, "at": 5.1, "until": 8.0},
]
LABELS = [
    {"part": "lever", "text": "Lever", "dx": 180, "dy": -170, "at": 0.3, "until": 2.0},
    {"part": "piston", "text": "Piston", "dx": 150, "dy": 90, "at": 1.9, "until": 3.6},
    {"part": "suction", "text": "Suction pipe", "dx": 170, "dy": -110, "at": 3.5, "until": 5.2},
    {"part": "spout", "text": "Spout", "dx": 140, "dy": -120, "at": 5.1, "until": 8.0},
]
BIG = {0: "DRY!", 4: "FLOW!"}


VOICE_CAM = [
    {"radius": 4.4, "height": 0.4, "from": 0.55, "to": 0.7, "fov": 42, "target": [0.0, 1.25, 0]},
    {"radius": 4.2, "height": 0.35, "from": 0.75, "to": 0.9, "fov": 42, "target": [0.0, 1.3, 0]},
    {"radius": 4.0, "height": 0.3, "from": 0.95, "to": 1.1, "fov": 40, "target": [0.0, 1.35, 0]},
    {"radius": 4.1, "height": 0.35, "from": 1.15, "to": 1.25, "fov": 42, "target": [0.0, 1.3, 0]},
    {"radius": 4.3, "height": 0.4, "from": 1.3, "to": 1.45, "fov": 42, "target": [0.0, 1.3, 0]},
]
# camera: every scene pushes or pulls between two framings, so nothing sits still
SHOT = {
    "wide": {"h": 540, "x": 470, "y": 400},
    "medium": {"h": 780, "x": 360, "y": 210},
    "close": {"h": 940, "x": 300, "y": 100},
}
SHOT_PLAN = [
    ("wide", "medium"), ("medium", "close"), ("close", "medium"), ("medium", "wide"),
    ("wide", "close"), ("close", "medium"), ("medium", "close"), ("close", "wide"),
    ("wide", "medium"), ("medium", "wide"), ("wide", "close"), ("close", "medium"),
    ("medium", "wide"), ("wide", "medium"), ("medium", "close"), ("close", "wide"),
    ("wide", "medium"), ("medium", "close"),
]

# only poses whose cut is clean; the water and earth cuts carry a bad head
VOICE_POSES = [
    "talk", "neutral", "think", "talk2", "neutral", "think",
    "talk", "neutral", "think", "talk2", "talk", "neutral",
    "think", "talk2", "neutral", "think", "talk", "neutral",
]
VOICE_LABELS = [
    {"part": "mic", "text": "طريق الهواء", "dx": 200, "dy": -180, "at": 0.4, "until": 2.4},
    {"part": "bodypath", "text": "طريق الجسم", "dx": 240, "dy": -40, "at": 2.2, "until": 5.0},
]
BEDROOM_CAM = [
    {"radius": 7.6, "height": 0.45, "from": 0.85, "to": 0.95, "fov": 44, "target": [0.0, 1.3, 0]},
    {"radius": 7.4, "height": 0.4, "from": 0.95, "to": 1.05, "fov": 44, "target": [0.0, 1.3, 0]},
    {"radius": 7.2, "height": 0.4, "from": 1.05, "to": 1.15, "fov": 44, "target": [0.0, 1.25, 0]},
    {"radius": 7.3, "height": 0.35, "from": 1.15, "to": 1.25, "fov": 44, "target": [0.0, 1.25, 0]},
    {"radius": 7.2, "height": 0.4, "from": 1.25, "to": 1.35, "fov": 44, "target": [0.0, 1.3, 0]},
]
BEDROOM_LABELS_AR = [
    {"part": "lever", "text": "الذراع", "dx": -250, "dy": -170, "at": 0.3, "until": 2.0},
    {"part": "piston", "text": "المكبس", "dx": 190, "dy": 130, "at": 1.9, "until": 3.6},
    {"part": "suction", "text": "أنبوب السحب", "dx": -230, "dy": -170, "at": 3.5, "until": 5.2},
    {"part": "spout", "text": "الفوهة", "dx": 160, "dy": -120, "at": 5.1, "until": 8.0},
]
LABELS = [
    {"part": "meter", "text": "Waste meter", "dx": -220, "dy": -110, "at": 0.4, "until": 2.6},
    {"part": "window", "text": "Clean-up time", "dx": 170, "dy": 120, "at": 2.4, "until": 5.0},
    {"part": "clock", "text": "3 AM", "dx": -180, "dy": -120, "at": 0.4, "until": 3.0},
    {"part": "meter", "text": "Waste builds", "dx": -220, "dy": -110, "at": 0.4, "until": 3.0},
    {"part": "clock", "text": "Microsleep", "dx": -200, "dy": -130, "at": 0.4, "until": 3.4},
]
BEDROOM_GAUGE = [1.0, 0.85, 0.55, 0.3, 1.0]


def main():
    script = read_json("out/script.json")
    tl = read_json("out/voice/timeline.json")
    n = min(len(script["scenes"]), len(tl["scenes"]))
    stage = script.get("stage", "pump")
    cams = BEDROOM_CAM if stage == "bedroom" else (VOICE_CAM if stage == "voice" else CAM)
    scenes = []
    for i in range(n):
        t = tl["scenes"][i]
        cam = dict(cams[i] if i < len(cams) else cams[-1])
        sc = {
            "text": script["scenes"][i]["text"],
            "emotion": script["scenes"][i].get("emotion", "happy"),
            "start": t["start"],
            "end": t["end"],
            "cam": cam,
            "water": 0,
            "pumpSpeed": 0,
        }
        if i == 2:
            sc["labels"] = LABELS_AR if script.get("lang") == "ar" else LABELS
            sc["exploded"] = 0.35
        if i == 3:
            sc["highlight"] = "piston"
            sc["pumpSpeed"] = 1
            sc["arrows"] = [{"from": "lever", "to": "piston"}]
            sc["labels"] = [{"part": "piston", "text": "المكبس ينزل" if script.get("lang") == "ar" else "Piston drops", "dx": 190, "dy": 130, "at": 0.9}]
        if i == 4:
            sc["pumpSpeed"] = 1
            sc["water"] = 0.85
            sc["big"] = BIG.get(4, "")
        if stage == "voice":
            sc["labels"] = [VOICE_LABELS[0]] if i == 1 else ([VOICE_LABELS[1]] if i == 2 else [])
            sc["pose"] = VOICE_POSES[i % len(VOICE_POSES)]
            a, b = SHOT_PLAN[i % len(SHOT_PLAN)]
            sc["shot"] = {"from": SHOT[a], "to": SHOT[b]}
            sc["big"] = {0: "مش صوتي!", 17: "الخلاصة"}.get(i, "")
        if stage == "bedroom":
            sc["water"] = BEDROOM_GAUGE[i] if i < len(BEDROOM_GAUGE) else 1.0
            lab = [l for l in BEDROOM_LABELS if l.get("scene", i) == i]
            if i == 1:
                sc["labels"] = [BEDROOM_LABELS[0], BEDROOM_LABELS[1]]
            elif i == 2:
                sc["labels"] = [BEDROOM_LABELS[3]]
            elif i == 3:
                sc["labels"] = [BEDROOM_LABELS[4]]
            sc["big"] = {0: "3 AM", 4: "SLEEP WINS"}.get(i, "")
            if i == 3:
                sc["pumpSpeed"] = 1
        if script.get("lang") == "ar" and stage == "pump":
            sc["big"] = {0: "نشف!", 4: "طلعت!"}.get(i, "")
        if i == 0:
            sc["big"] = sc.get("big") or BIG.get(0, "")
            if stage != "bedroom":
                sc["water"] = 0
        scenes.append(sc)
    # captions are built from the script text, never from the speech service's
    # token boundaries: that is what chopped Arabic words into fragments
    words = []
    for i in range(n):
        toks = script["scenes"][i]["text"].split()
        t0, t1 = tl["scenes"][i]["start"], tl["scenes"][i]["end"]
        span = max(0.2, t1 - t0)
        wts = [len(x) + 1 for x in toks]
        total = sum(wts) or 1
        cur = t0
        for tok, w in zip(toks, wts):
            d = span * w / total
            words.append({"w": tok, "s": round(cur, 3), "e": round(cur + d * 0.92, 3)})
            cur += d

    props = {
        "title": script.get("title", "Mr.Stick"),
        "stage": stage,
        "backdrop": "gen/backdrop_room.jpg" if stage == "voice" else None,
        "puppet": (
            {"pose": "neutral", "altPose": "talk", "height": 540, "x": 470, "y": 400}
            if stage == "voice"
            else None
        ),
        "lang": script.get("lang", "en"),
        "idea": script.get("idea", ""),
        "scenes": scenes,
        "words": words,
        "audioSrc": "generated/audio.wav",
        "totalSeconds": tl["total"],
        "fps": 30,
    }
    # thumbnail: a real frame of the 3D scene with the water running, plus the title
    thumb = {
        "title": props["title"],
        "scenes": [{
            "text": "",
            "start": 0,
            "end": 3,
            "cam": {"part": "body", "radius": 4.6, "height": 0.5, "from": 0.85, "to": 0.95, "fov": 44},
            "water": 1,
            "pumpSpeed": 1,
            "highlight": "spout",
        }],
        "words": [],
        "audioSrc": "",
        "totalSeconds": 3,
        "fps": 30,
        "thumbTitle": "إزاي الطلمبة بتطلع المية" if script.get("lang") == "ar" else "HOW A HAND PUMP LIFTS WATER",
        "thumbKicker": "من غير كهربا" if script.get("lang") == "ar" else "NO POWER",
    }
    write_json("out/thumb-props.json", thumb)
    write_json("out/props3d.json", props)
    write_json("out/props.json", props)
    log(f"3d props: {len(scenes)} scenes, {props['totalSeconds']:.1f}s")


if __name__ == "__main__":
    main()

"""The 3D explainer script: five scenes, English, written for the pump machine in src/three/pump.ts."""
import os, sys
from common import log, write_json

IDEA = (os.environ.get("IDEA") or "How a hand pump gets water").strip()

IDEA_KEY = (os.environ.get("IDEA_KEY") or "pump").strip().lower()

SLEEP = [
    ("It's three in the morning, and your body is begging you to sleep.", "shocked"),
    ("Every night your brain runs a clean-up shift and flushes out the day's waste.", "curious"),
    ("Skip one night and the waste piles up. Your focus cracks first.", "thinking"),
    ("By night three your reactions slow, and microsleeps switch you off for seconds.", "shocked"),
    ("Sleep is not a luxury. It's the shift your brain cannot skip.", "happy"),
]

VOICE1 = [
    ("افتح أي تسجيل لصوتك، وأول حاجة هتقولها: ده مش صوتي!", "shocked"),
    ("وإنت مش غلطان. صوتك اللي بتسمعه وإنت بتتكلم فعلاً مختلف عن اللي بيتسجل.", "curious"),
    ("عشان إنت بتسمع نفسك من طريقين في نفس اللحظة، والمكنة مش بتاخد غير واحد منهم.", "thinking"),
    ("الطريق الأول: الهوا. الكلام بيطلع من بقك، يمشي في الهوا، ويدخل ودنك من بره.", "happy"),
    ("الطريق التاني: العضم. الاهتزاز بيمشي من جمجمتك على طول للودان الداخلية.", "curious"),
    ("والعضم بينقل النغمات الواطية أحسن من الهوا، فبيضيف لصوتك دفء مش في التسجيل.", "thinking"),
    ("عشان كده صوتك في دماغك أتقل وأدفى، والتسجيل بيطلع أرفع وأرق.", "shocked"),
    ("الميكروفون واقف في الهوا، فبياخد طريق الهوا بس، ومش سامع حاجة من عضمك.", "curious"),
    ("يعني التسجيل هو الصوت اللي الناس سامعاه فعلاً، وإنت الوحيد اللي بيسمع النسخة التانية.", "happy"),
    ("وفيه حاجة كمان: وإنت بتتكلم، بقك مقفول شوية على الاهتزاز، فبيتضخم الصوت الواطي جواك.", "thinking"),
    ("جرّب تقفل ودانك وإنت بتتكلم، هتحس إن صوتك بقى أتقل على طول.", "excited"),
    ("عشان كده أول مرة تسمع نفسك في تسجيل بتحس إنه غريب، ومش عارف مين ده.", "shocked"),
    ("لكن اللي حواليك سامعين الصوت ده من أول يوم، ومتعودين عليه، ومش شايفينه غريب.", "happy"),
    ("وده اللي بيخلي الناس تقولك صوتك حلو وإنت مش مصدق.", "excited"),
    ("طيب تعمل إيه لو عايز تسجل صوتك صح؟ اسمع التسجيل بسماعات، مش من سماعة الموبايل.", "curious"),
    ("وسيب مسافة بينك وبين الميك، عشان الهوا يوصله من غير ما ينفخ فيه.", "thinking"),
    ("وكل مرة تسجل، اسمع نفسك بالنسخة اللي الناس بتسمعها، وهتتعود عليها.", "happy"),
    ("والخلاصة: صوتك مش اتغير في التسجيل، إنت بس سمعت الطريق التاني.", "excited"),
]

PUMP_AR = [
    ("البئر مليان مية، ومفيش حنفية، ولا مواسير، ولا كهربا.", "shocked"),
    ("الحل هو الطلمبة اليدوية: ذراع واحدة، وجسم، والمية تطلع.", "happy"),
    ("أربع قطع بتعمل الشغل كله: الذراع، والمكبس، وأنبوب السحب، والفوهة.", "curious"),
    ("انزل بالذراع، المكبس ينزل، والصمام يقفل، والمية تطلع لفوق بس.", "thinking"),
    ("اطلع وانزل، اطلع وانزل، والمية توصل، والبئر يطلع اللي جواه.", "excited"),
]

TITLES = {
    "voice1": ("ده مش صوتي! ليه صوتك في التسجيل مش زي صوتك؟ | Mr.Stick", "صوتك اللي بتسمعه وإنت بتتكلم مش هو اللي الميكروفون بياخده. الفيديو بيوضح الطريقين اللي ودنك بتسمع بيهم، وليه التسجيل بيطلع أرفع وأقل حلاوة.", ["الصوت", "صوتك", "علم النفس", "فيزياء", "MrStick", "شورت"], "مش صوتي!"),
    "pump_ar": ("إزاي الطلمبة اليدوية بتطلع المية؟ | Mr.Stick", "الطلمبة اليدوية بتحرك المية بذراع ومكبس بس. الفيديو بيقسم الماكينة لأربع قطع ويوضح دور الضغط.", ["طلمبة", "مية", "ازاي بيشتغل", "هندسة", "MrStick", "شورت"], "من غير كهربا!"),
    "pump": ("How a Hand Pump Lifts Water | Mr.Stick", "A hand pump moves water with nothing but a lever and a piston. This short breaks the machine into its four parts and shows how pressure does the rest.", ["hand pump", "how it works", "engineering", "explainer", "MrStick", "shorts"], "NO POWER!"),
    "sleep": ("What If You Never Slept? | Mr.Stick", "Your brain runs a clean-up shift every night. Skip it and the waste piles up until your body takes the sleep it needs. A short 3D explainer.", ["sleep", "what if", "brain", "science", "MrStick", "shorts"], "NO SLEEP!"),
}

SCENES = [
    ("The well is full of water, and there is no tap, no pipe, and no power.", "shocked"),
    ("This is the answer: a hand pump. One handle, one body, and the water comes up.", "happy"),
    ("Four parts do all the work. The lever, the piston, the suction pipe, and the spout.", "curious"),
    ("Push the lever down. The piston drops, the valve closes, and water can only go up.", "thinking"),
    ("Lift, push, lift, push. Water climbs the pipe, and the well finally gives it up.", "excited"),
]


def main():
    key = IDEA_KEY if IDEA_KEY in TITLES else "pump"
    src = SLEEP if key == "sleep" else (PUMP_AR if key == "pump_ar" else (VOICE1 if key == "voice1" else SCENES))
    scenes = [{"text": t, "emotion": e} for t, e in src]
    title, desc, tags, thumb = TITLES[key]
    script = {
        "idea": IDEA,
        "stage": {"sleep": "bedroom", "voice1": "voice"}.get(key, "pump"),
        "lang": "ar" if (key.endswith("_ar") or key in ("voice1",)) else "en",
        "title": title,
        "description": desc,
        "tags": tags,
        "thumb_line2": thumb,
        "scenes": scenes,
    }
    write_json("out/script.json", script)
    log(f"explainer script: {len(scenes)} scenes")


if __name__ == "__main__":
    main()

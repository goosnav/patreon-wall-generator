"""Build the offline editor using only Python's standard library."""
import base64
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / "assets"

def uri(name, mime):
    return f"data:{mime};base64," + base64.b64encode((ASSETS / name).read_bytes()).decode()

def script_data(name, value):
    payload = json.dumps(value, ensure_ascii=False).replace("<", "\\u003c")
    return f'<script type="application/json" id="{name}">{payload}</script>'

def read(name):
    return (ROOT / name).read_text(encoding="utf8")

css = read("src/cards.css")
for token, font in [("{{tahoma}}","pixel-tahoma"),("{{tahomab}}","pixel-tahoma-bold")]:
    css = css.replace(token, uri(font + ".woff2","font/woff2"))

images = {
    "back":"back", "heart":"heart", "spade":"spade", "printer":"printer", "mark":"gsnv-mark",
    "robot":"C0846-robot-panel",
    "strip":"C0770-whimsy-strip",
    "pants":"C1292-friend-pants",
    "cat":"C0770-salary-cat",
    "better":"C1300-make-me-better-comics",
    "motivated":"C1152-stay-motivated",
    "snail":"C1325-avast-foul-beast",
    "void":"C1147-into-the-void",
    "gentleman":"C1272-smug-little-gentleman",
    "gesture":"C1198-thoughtful-gesture",
    "read":"C1283-i-wish-i-could-read",
    "letter":"C1140-how-i-feel",
    "jar":"C1203-friend-jar",
    "us":"C1354-could-be-us",
}
art = {key:uri(name + ".png","image/png") for key,name in images.items()}

data = {"url":"https://www.patreon.com/goosnav","displayUrl":"patreon.com/goosnav",
        "comicPreset":"robot","comicImage":"","groups":json.loads(read("src/credits.json")),
        "designs":{key:{"label":name,"cta":"Join my Patreon."} for key,name in
                   [("comic","Comic"),("system","Print queue"),("credits","Solitaire")]}}
parts = ['<!doctype html><html lang="en"><head><meta charset="utf-8">',
         '<meta name="viewport" content="width=device-width,initial-scale=1">',
         '<title>Goosnav Patreon cards</title>', '<style>'+css+'</style></head><body>',
         '<main id="cards"></main>',script_data("card-data",data),script_data("card-art",art)]
for filename in ["src/import.js","src/cards.js","vendor/html-to-image.js","vendor/fflate.js"]:
    parts.append("<script>"+read(filename).split("//# sourceMappingURL")[0]+"</script>")
parts += [read("src/editor.html"),'<script type="text/plain" id="licenses">',
          read("assets/pixel-tahoma.LICENSE.txt"),read("vendor/LICENSE"),
          read("vendor/fflate.LICENSE.txt"),"</script></body></html>"]
(ROOT/"index.html").write_text("\n".join(parts),encoding="utf8")

dist = ROOT / "dist"
dist.mkdir(exist_ok=True)
(dist / "index.html").write_bytes((ROOT / "index.html").read_bytes())

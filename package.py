"""Create the Apple Silicon download from the prebuilt app and frozen web page."""
import hashlib
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parent
dist = root / "dist"
page = dist / "index.html"
if not page.exists() or page.read_bytes() != (root/"index.html").read_bytes():
    raise SystemExit("Run python3 build.py before packaging.")
app = root / "Patreon Cards.app"
files = [root/"Open Patreon Cards.command", root/"README.txt", page,
         *sorted(p for p in app.rglob("*") if p.is_file()),
         *sorted((root/"cards").glob("*.png")),
         root/"vendor/LICENSE", root/"vendor/fflate.LICENSE.txt", root/"assets/pixel-tahoma.LICENSE.txt"]
out = root/"release"/"Patreon Cards for Mac.zip"
out.parent.mkdir(exist_ok=True)
with ZipFile(out,"w",compression=ZIP_DEFLATED) as archive:
    checks = []
    for path in files:
        name = "index.html" if path == page else path.relative_to(root).as_posix()
        archive.write(path,"Patreon Cards/"+name)
        checks.append(hashlib.sha256(path.read_bytes()).hexdigest()+"  "+name)
    archive.writestr("Patreon Cards/SHA256SUMS.txt","\n".join(checks)+"\n")
print(out)

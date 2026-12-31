"""Assemble the standalone prototype after ./check builds the guide."""
from base64 import b64encode
from pathlib import Path
from shutil import copyfile, copytree

here = Path(__file__).resolve().parent
root = here.parents[1]
build = root / "build"
out = build / "living-interface"
guide = out / "guide"
if not (build / "index.html").exists():
    raise SystemExit("Run ./check at the repository root first.")

guide.mkdir(parents=True, exist_ok=True)
for asset in build.iterdir():
    if asset.is_file() and (asset.suffix in (".js", ".css", ".svg") or asset.name == "LICENSE"):
        copyfile(asset, guide / asset.name)
for folder in ("art", "fonts"):
    copytree(build / folder, guide / folder, dirs_exist_ok=True)
for name in ("preview.js", "guide.js", "play.js", "guide-extra.css"):
    copyfile(here / name, guide / name)

head = """  <link rel="stylesheet" href="guide-extra.css">
  <script defer src="preview.js"></script>
  <script defer src="play.js"></script>
</head>"""
page = (build / "index.html").read_text()
page = page.replace('data-cell="auto"', 'data-cell="dark"', 1)
page = page.replace('value="auto" checked', 'value="auto"', 1)
page = page.replace('value="dark"', 'value="dark" checked', 1)
(guide / "index.html").write_text(page.replace("</head>", head, 1))

arrow = '<svg class="arrow" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M1 11L11 1M2 1H11V10"/></svg>'
hero = (here / "hero.html").read_text()
font = (build / "fonts/Geist-Variable.woff2").read_bytes()
licenses = (build / "LICENSE").read_text() + (build / "fonts/OFL.txt").read_text()
hero = hero.replace("ARROW", arrow).replace("FONTDATA", b64encode(font).decode())
hero = hero.replace("MARKDATA", (build / "mark.svg").read_text()).replace("LICENSEDATA", licenses)
(out / "index.html").write_text(hero)

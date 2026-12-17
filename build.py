"""Build the standalone visualizer, then optionally create a distribution ZIP."""
from pathlib import Path
import argparse
import zipfile

ROOT = Path(__file__).resolve().parent
HTML = ROOT / "Rotorflight-Heli-Visualizer.html"
SOURCE = ROOT / "src" / "visualizer.js"
TEMPLATE = ROOT / "src" / "index.template.html"
MARKER = "/* EMBEDDED_VISUALIZER_SCRIPT */"
FILES = [
    "Rotorflight-Heli-Visualizer.html", "Start-Windows.cmd", "Windows-Patch-Assistant.cmd",
    "Windows-Patch-Assistant.ps1", "Start-macOS.command", "Mac-Patch-Assistant.command",
    "src/macos-assistant.js", "README.md", "README.de.md", "VERSION",
    "CHANGELOG.md",
]

def render():
    template = TEMPLATE.read_text(encoding="utf-8")
    assert template.count(MARKER) == 1
    return template.replace(MARKER, SOURCE.read_text(encoding="utf-8").strip())

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--zip", action="store_true")
    args = parser.parse_args()
    html = render()
    if args.check:
        assert HTML.read_text(encoding="utf-8") == html, "Standalone HTML is out of date; run python3 build.py"
    else:
        HTML.write_text(html, encoding="utf-8")
    if args.zip:
        version = (ROOT / "VERSION").read_text().strip()
        out = ROOT / "dist" / f"Rotorflight-Heli-Visualizer-v{version}.zip"
        out.parent.mkdir(exist_ok=True)
        with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
            for name in FILES:
                info = zipfile.ZipInfo("Rotorflight-Heli-Visualizer/" + name)
                info.create_system = 3
                info.external_attr = ((0o100755 if name.endswith(".command") else 0o100644) << 16)
                info.compress_type = zipfile.ZIP_DEFLATED
                z.writestr(info, (ROOT / name).read_bytes())
        with zipfile.ZipFile(out) as z:
            assert z.testzip() is None
        print(out)
if __name__ == "__main__":
    main()

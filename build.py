"""Build the standalone visualizer and embedded model catalogue; optionally create ZIP."""
from pathlib import Path
import argparse
import json
import re
import zipfile

ROOT = Path(__file__).resolve().parent
HTML = ROOT / "Rotorflight-Heli-Visualizer.html"
SOURCE = ROOT / "src" / "visualizer.js"
LIBRARY = ROOT / "src" / "library.js"
TEMPLATE = ROOT / "src" / "index.template.html"
CATALOG = ROOT / "models" / "catalog.json"
MARKER = "/* EMBEDDED_VISUALIZER_SCRIPT */"
LIBRARY_MARKER = "/* EMBEDDED_LIBRARY_SCRIPT */"
CATALOG_MARKER = "/* EMBEDDED_MODEL_CATALOG */"
FILES = [
    "Rotorflight-Heli-Visualizer.html", "Start-Windows.cmd", "Windows-Patch-Assistant.cmd",
    "Windows-Patch-Assistant.ps1", "Start-macOS.command", "Mac-Patch-Assistant.command",
    "src/macos-assistant.js", "README.md", "README.de.md", "VERSION",
    "CHANGELOG.md", "docs/preview/original.jpg", "docs/preview/custom.jpg", "docs/preview/tron-7-0-elite.jpg",
    "docs/preview/tron-7-0-elite-side.jpg", "docs/preview/tron-7-0-elite-opposite.jpg",
    "models/catalog.json", "models/tron-7-0-elite.gltf", "models/generic-demo.gltf",
    "tools/convert-elite-stl.py", "tools/simplify-elite-canopy.py",
    "tools/prepare-elite-textures.py", "tools/merge-elite-canopy.py", "tools/add-rotor-discs.py",
]

def model_catalog():
    catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
    if catalog.get("schema") != 1 or not isinstance(catalog.get("models"), list):
        raise ValueError("Invalid model catalogue schema")
    if len(catalog["models"]) > 50:
        raise ValueError("Maximum 50 catalogue models")
    ids = set()
    entries = []
    total = 0
    for item in catalog["models"]:
        if not re.fullmatch(r"[a-zA-Z0-9_-]{1,100}", item["id"]) or item["id"] in ids:
            raise ValueError("Invalid or duplicate model ID: " + item["id"])
        ids.add(item["id"])
        if not item.get("author") or not item.get("license") or not item.get("name"):
            raise ValueError("Catalogue models need name, author and rights information")
        f = (CATALOG.parent / item["file"]).resolve()
        if not f.is_relative_to(CATALOG.parent.resolve()) or f.suffix.lower() != ".gltf":
            raise ValueError("Catalogue requires self-contained glTF within models/")
        total += f.stat().st_size
        if total > 240 * 1024 * 1024:
            raise ValueError("Catalogue exceeds 240 MB; simplify models")
        doc = json.loads(f.read_text(encoding="utf-8"))
        if doc.get("asset", {}).get("version") != "2.0":
            raise ValueError("glTF 2.0 required")
        for b in doc.get("buffers", []) + doc.get("images", []):
            if "uri" in b and not b["uri"].startswith("data:"):
                raise ValueError("Catalogue models must be self-contained")
        p = {k:v for k,v in item.items() if k != "file"}
        entries.append({**p, "doc":doc})
    return {"schema":1,"models":entries}

def render():
    template = TEMPLATE.read_text(encoding="utf-8")
    for marker in (MARKER, LIBRARY_MARKER, CATALOG_MARKER):
        assert template.count(marker) == 1
    catalog = json.dumps(model_catalog(), ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    return (template.replace(MARKER, SOURCE.read_text(encoding="utf-8").strip())
            .replace(LIBRARY_MARKER, LIBRARY.read_text(encoding="utf-8").strip())
            .replace(CATALOG_MARKER, catalog))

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

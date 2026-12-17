"""Add static semitransparent swept-rotor discs to the TRON visual glTF.

Usage: python tools/add-rotor-discs.py input.gltf output.gltf
Axis positions come from the original TRON assembly, in mm / glTF Y-up.
The display radii use 730/115 mm blades plus estimated grip/bolt offsets.
These are visual sweeps, not actual blade meshes or flight settings.
"""
import base64
import json
import math
import struct
import sys
from pathlib import Path

src, dst = map(Path, sys.argv[1:3])
doc = json.loads(src.read_text())
if any(n.get("extras", {}).get("rotorSweep") for n in doc["nodes"]):
    raise ValueError("Rotor sweep geometry already present")
if len(doc["buffers"]) != 1:
    raise ValueError("Expected the self-contained TRON display asset")
raw = bytearray(base64.b64decode(doc["buffers"][0]["uri"].split(",")[1]))
def accessor(rows, fmt, comp, kind, target, bounds=False):
    raw.extend(b"\0" * ((-len(raw)) % 4))
    offset = len(raw)
    for row in rows:
        raw.extend(struct.pack("<" + fmt, *row))
    view = len(doc["bufferViews"])
    doc["bufferViews"].append({"buffer": 0, "byteOffset": offset, "byteLength": len(raw)-offset, "target": target})
    ac = {"bufferView": view, "componentType": comp, "count": len(rows), "type": kind}
    if bounds:
        ac["min"] = [min(row[k] for row in rows) for k in range(len(rows[0]))]
        ac["max"] = [max(row[k] for row in rows) for k in range(len(rows[0]))]
    i = len(doc["accessors"])
    doc["accessors"].append(ac)
    return i

def disc(name, center, radius, inner, u, v, normal, segments, alpha):
    # A single double-sided annulus instead of two coincident transparent faces:
    # the clear centre leaves the original rotor head/grips visible.
    pos = []
    for r in (inner, radius):
        for i in range(segments):
            a = 2*math.pi*i/segments
            pos.append(tuple(center[k]+r*(math.cos(a)*u[k]+math.sin(a)*v[k]) for k in range(3)))
    ids = []
    for i in range(segments):
        j = (i+1) % segments
        ids += [(i,), (segments+i,), (segments+j,), (i,), (segments+j,), (j,)]
    p = accessor(pos, "fff", 5126, "VEC3", 34962, True)
    n = accessor([tuple(normal)]*len(pos), "fff", 5126, "VEC3", 34962)
    q = accessor(ids, "H", 5123, "SCALAR", 34963)
    m = len(doc["materials"])
    doc["materials"].append({"name": name+" transparent sweep", "alphaMode":"BLEND", "doubleSided":True,
        "pbrMetallicRoughness":{"baseColorFactor":[0,0,0,alpha],"metallicFactor":0,"roughnessFactor":.93}})
    mesh = len(doc["meshes"])
    doc["meshes"].append({"name":name,"primitives":[{"attributes":{"POSITION":p,"NORMAL":n},"indices":q,"material":m}]})
    node = len(doc["nodes"])
    doc["nodes"].append({"name":name,"mesh":mesh,"extras":{"rotorSweep":True,"radiusMm":radius,"centerMm":center,"normal":normal}})
    doc["scenes"][doc.get("scene",0)]["nodes"].append(node)

# +Y main axis. x=50.75 tail plane is centred on the actual tail blade grips.
disc("Main rotor sweep", [0,99,0], 810, 63, [1,0,0], [0,0,-1], [0,1,0], 128, .22)
disc("Tail rotor sweep", [50.75,-73.75,958.5], 150, 22, [0,1,0], [0,0,1], [1,0,0], 96, .15)
doc["asset"]["extras"]["rotorSweeps"] = {
    "mainDiameterMm": 1620, "tailDiameterMm":300,
    "note":"Static transparent sweep discs; estimated outer radii from max blade lengths and original CAD grip spacing."
}
doc["buffers"][0] = {"byteLength":len(raw),"uri":"data:application/octet-stream;base64,"+base64.b64encode(raw).decode()}
dst.write_text(json.dumps(doc,separators=(",",":"))+"\n")
print("Added transparent main and tail rotor sweep geometry")

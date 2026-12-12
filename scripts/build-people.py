#!/usr/bin/env python3
"""Build Mise's 3D people (art/people/*.glb) from MakeHuman's CC0 data.

The data is the npm package ara3d-data (CC0 1.0: MakeHuman's base mesh, morph
targets, skeleton, skins, clothes, hair and proxy meshes). This script only
reads it; it runs none of that package's code. Get it with:

    mkdir -p /tmp/ara && cd /tmp/ara && npm pack ara3d-data && tar xzf ara3d-data-*.tgz
    python3 scripts/build-people.py /tmp/ara/package/assets

Each person is one small GLB: one skinned mesh (body, clothes, shoes, hair,
eyes and brows merged), one 512 px WebP texture atlas and 14 bones whose rest
pose is upright with the arms down, so js/room3d.js can turn a thigh, knee,
shoulder, elbow, waist or neck with a plain rotation.x, as it did with the old
drawn figures. No motion capture is used: the game poses them in code.
"""
import gzip, io, json, math, os, struct, subprocess, sys
import numpy as np
from PIL import Image

SRC = sys.argv[1] if len(sys.argv) > 1 else "/tmp/ara/package/assets"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "art", "people")
CAT = json.load(open(os.path.join(SRC, "catalog.json")))

DT = {"Float32Array": np.float32, "Uint32Array": np.uint32, "Uint8Array": np.uint8, "Uint16Array": np.uint16, "Int16Array": np.int16}
def readpack(path):
    b = gzip.decompress(open(os.path.join(SRC, path), "rb").read())
    assert b[:4] == b"MHP1"
    n = struct.unpack("<I", b[4:8])[0]
    h = json.loads(b[8:8 + n]); body = b[8 + n:]
    arrs = {a["name"]: np.frombuffer(body, dtype=DT[a["type"]], count=a["length"], offset=a["offset"]) for a in h.get("arrays", [])}
    return h["meta"], arrs

BASE_META, BASE = readpack("base.pack")
BASE_POS = BASE["positions"].reshape(-1, 3).astype(np.float64)
NV = len(BASE_POS)
MHBONES = BASE_META["bones"]; MHB = {b["name"]: i for i, b in enumerate(MHBONES)}
# base skin weights as a dense matrix, vertices x MakeHuman bones
WB = np.zeros((NV, len(MHBONES)), np.float32)
off = BASE["wOff"]
for v in range(NV):
    a, b = off[v], off[v + 1]
    WB[v, BASE["wBone"][a:b]] += BASE["wVal"][a:b]
WB /= np.maximum(WB.sum(1, keepdims=True), 1e-6)  # the helper geometry's weights are stored at about half

TMETA, TARR = readpack("targets.pack")
def target(name):
    if name not in TMETA["targets"]: return None
    s, c, k = TMETA["targets"][name]
    idx = TARR["idx"][s:s + c].astype(np.int64)
    d = lambda lo, hi: (TARR[lo][s:s + c].astype(np.uint16) | (TARR[hi][s:s + c].astype(np.uint16) << 8)).view(np.int16).astype(np.float64) * k
    return idx, np.stack([d("xlo", "xhi"), d("ylo", "yhi"), d("zlo", "zhi")], 1)

def tri3(v):  # MakeHuman's macro sliders split a 0..1 value over min/average/max targets
    return {"min": max(0, (0.5 - v) * 2), "average": 1 - abs(v - 0.5) * 2, "max": max(0, (v - 0.5) * 2)}

def morph(gender, age, muscle, weight, height, race):
    """gender 0 woman .. 1 man; age in years (adults); muscle, weight, height 0..1 with 0.5 average; race weights."""
    pos = BASE_POS.copy(); missing = []
    G = {"female": 1 - gender, "male": gender}
    a = min(1, max(0, (age - 25) / 65)); A = {"young": 1 - a, "old": a}
    M, W = tri3(muscle), tri3(weight)
    def add(name, w):
        if w <= 1e-4: return
        t = target(name)
        if t is None: missing.append(name); return
        pos[t[0]] += t[1] * w
    for g, gw in G.items():
        for ag, aw in A.items():
            for r, rw in race.items(): add(f"macrodetails/{r}-{g}-{ag}", gw * aw * rw)
            for m, mw in M.items():
                for w_, ww in W.items():
                    k = gw * aw * mw * ww
                    add(f"macrodetails/universal-{g}-{ag}-{m}muscle-{w_}weight", k)
                    add(f"macrodetails/proportions/{g}-{ag}-{m}muscle-{w_}weight-idealproportions", k * 0.4)
                    hk = (height - 0.5) * 2
                    add(f"macrodetails/height/{g}-{ag}-{m}muscle-{w_}weight-{'max' if hk > 0 else 'min'}height", k * abs(hk))
    if missing: print("  missing targets:", sorted(set(missing))[:6], file=sys.stderr)
    return pos

def joint(pos, name):
    return pos[BASE_META["joints"][name]].mean(0)

# ---- the game's skeleton: 14 bones, each a group of MakeHuman's 163 ----
BONES = ["hips", "spine", "chest", "neck", "head", "upperarm.L", "forearm.L", "upperarm.R", "forearm.R", "thigh.L", "shin.L", "thigh.R", "shin.R"]
PARENT = {"hips": None, "spine": "hips", "chest": "spine", "neck": "chest", "head": "neck",
          "upperarm.L": "chest", "forearm.L": "upperarm.L", "upperarm.R": "chest", "forearm.R": "upperarm.R",
          "thigh.L": "hips", "shin.L": "thigh.L", "thigh.R": "hips", "shin.R": "thigh.R"}
PIVOT = {"hips": "root", "spine": "spine04", "chest": "spine02", "neck": "neck01", "head": "head",
         "upperarm.L": "upperarm01.L", "forearm.L": "lowerarm01.L", "upperarm.R": "upperarm01.R", "forearm.R": "lowerarm01.R",
         "thigh.L": "upperleg01.L", "shin.L": "lowerleg01.L", "thigh.R": "upperleg01.R", "shin.R": "lowerleg01.R"}
def group(mh):
    s = mh.split(".")[-1] if "." in mh else ""
    base = mh.split(".")[0]
    if base in ("root", "spine05", "pelvis"): return "hips"
    if base in ("spine04", "spine03"): return "spine"
    if base in ("spine02", "spine01", "breast", "clavicle"): return "chest"
    if base.startswith("neck"): return "neck"
    if base in ("shoulder01", "upperarm01", "upperarm02"): return "upperarm." + s
    if base.startswith(("lowerarm", "wrist", "metacarpal", "finger")): return "forearm." + s
    if base.startswith("upperleg"): return "thigh." + s
    if base.startswith(("lowerleg", "foot", "toe")): return "shin." + s
    return "head"
GMAP = np.zeros((len(MHBONES), len(BONES)), np.float32)
for i, b in enumerate(MHBONES): GMAP[i, BONES.index(group(b["name"]))] = 1
ARM = {s: [i for i, b in enumerate(MHBONES) if group(b["name"]) in ("upperarm." + s, "forearm." + s)] for s in "LR"}
LEG = {s: [i for i, b in enumerate(MHBONES) if group(b["name"]) in ("thigh." + s, "shin." + s)] for s in "LR"}

def rot_to(a, b):  # rotation matrix taking direction a onto b
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = np.dot(a, b)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K / (1 + c)

# ---- proxies: clothes, hair and low-poly bodies fitted to the morphed base ----
def fit(path, pos):
    meta, A = readpack(path)
    n = meta["vertexCount"]
    refs = A["refs"].reshape(n, 3).astype(np.int64); w = A["weights"].reshape(n, 3).astype(np.float64); o = A["offsets"].reshape(n, 3).astype(np.float64)
    sc = np.array([abs(pos[v1, i] - pos[v2, i]) / den for i, (v1, v2, den) in enumerate(meta["scale"])])
    verts = (pos[refs] * w[:, :, None]).sum(1) + o * sc
    wts = (WB[refs] * w[:, :, None].astype(np.float32)).sum(1)
    fs = A["faceSizes"].astype(np.int64); fv = A["faceVerts"]; fu = A["faceUVs"]
    uv = A["uvs"].reshape(-1, 2)
    start = np.arange(len(fs)) * 4 if len(fv) == 4 * len(fs) else np.concatenate([[0], np.cumsum(fs)[:-1]])  # padded to quads, or packed
    tris = []
    for f in range(len(fs)):
        k = int(fs[f]); vv, uu = fv[start[f]:start[f] + k], fu[start[f]:start[f] + k]
        for t in ([(0, 1, 2), (0, 2, 3)] if k == 4 else [(0, 1, 2)]):
            tris.append([(int(vv[j]), int(uu[j])) for j in t])
    main = refs[np.arange(n), w.argmax(1)]
    dele = A["deleteVerts"].astype(np.int64) if "deleteVerts" in A else np.zeros(0, np.int64)
    return dict(meta=meta, verts=verts, wts=wts, uv=uv, tris=tris, main=main, dele=dele)

# ---- textures ----
def tex(name, size, tint=None, dye=None, rgba=False):
    im = Image.open(os.path.join(SRC, "textures", name))
    im = im.convert("RGBA")
    if tint is not None:
        rgb = np.asarray(im).astype(np.float32)
        if dye:  # the dye map is the cloth in grey, ready to take a new colour
            d = np.asarray(Image.open(os.path.join(SRC, "textures", dye)).convert("L").resize(im.size)).astype(np.float32) / 255
            rgb[..., :3] = d[..., None] * np.array(tint, np.float32)[None, None, :] * 1.15
        else:
            rgb[..., :3] *= np.array(tint, np.float32) / 255
        im = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8), "RGBA")
    return im.resize((size, size), Image.LANCZOS)

def hexrgb(h): return [(h >> 16) & 255, (h >> 8) & 255, h & 255]
def find(kind, id_):
    for x in CAT[kind]:
        if x["id"] == id_: return x
    raise KeyError(kind + " " + id_)

# atlas cells (x, y, size) in a 512 px square
CELLS = {"skin": (0, 0, 256), "outfit": (256, 0, 256), "hair": (0, 256, 256), "shoes": (256, 256, 128), "eyes": (384, 256, 64), "brows": (448, 256, 64), "hat": (256, 384, 128)}

def build(spec):
    race = spec.get("race", {"caucasian": 1})
    pos = morph(spec["gender"], spec["age"], spec.get("muscle", 0.5), spec.get("weight", 0.5), spec.get("height", 0.5), race)
    male = spec["gender"] > 0.5
    parts = []  # (fit, cell)
    outfit = find("outfits", spec["outfit"]); shoes = find("shoes", spec.get("shoes", "shoes01"))
    body = fit(find("bodies", "male1591" if male else "female1605")["file"], pos)
    o = fit(outfit["file"], pos); sh = fit(shoes["file"], pos)
    dele = set(o["dele"].tolist()) | set(sh["dele"].tolist())
    gone = np.array([m in dele for m in body["main"]])
    body["tris"] = [t for t in body["tris"] if not all(gone[v] for v, _ in t)]
    parts += [(body, "skin"), (o, "outfit"), (sh, "shoes")]
    if spec.get("hair"): parts.append((fit(find("hair", spec["hair"])["file"], pos), "hair"))
    parts.append((fit(find("eyebrows", spec.get("brows", "eyebrow001"))["file"], pos), "brows"))
    parts.append((fit("proxies/eyes_low-poly.pack", pos), "eyes"))
    if spec.get("hat"): parts.append((fit(find("hats", spec["hat"])["file"], pos), "hat"))

    # stand them up with the arms hanging by their sides
    J = {b: joint(pos, PIVOT[b] + "____head") for b in BONES}
    for s, sx in (("L", 1), ("R", -1)):
        sh_ = J["upperarm." + s]; wrist = joint(pos, "wrist." + s + "____head")
        R = rot_to(wrist - sh_, np.array([0.13 * sx, -1, 0.02]))
        for p, _ in parts:
            w = p["wts"][:, ARM[s]].sum(1)[:, None]
            p["verts"] = p["verts"] * (1 - w) + ((p["verts"] - sh_) @ R.T + sh_) * w
        J["forearm." + s] = (J["forearm." + s] - sh_) @ R.T + sh_
        # and the feet a little closer together, under the hips
        hp = J["thigh." + s]; ank = joint(pos, "foot." + s + "____head")
        R = rot_to(ank - hp, np.array([0.035 * sx, -1, 0]))
        for p, _ in parts:
            w = p["wts"][:, LEG[s]].sum(1)[:, None]
            p["verts"] = p["verts"] * (1 - w) + ((p["verts"] - hp) @ R.T + hp) * w
        J["shin." + s] = (J["shin." + s] - hp) @ R.T + hp
    # metres, feet on the floor, facing +z
    floor = min(p["verts"][:, 1].min() for p, c in parts if c in ("shoes", "skin"))
    scale = 0.1 * spec.get("size", 1)
    def m(v): v = v.copy(); v[..., 1] -= floor; return v * scale
    for p, _ in parts: p["verts"] = m(p["verts"])
    J = {b: m(v) for b, v in J.items()}

    # atlas
    atlas = Image.new("RGBA", (512, 512), (128, 128, 128, 255))
    skin = find("skins", spec["skin"])["material"]["diffuse"]
    put = lambda cell, im: atlas.paste(im, CELLS[cell][:2])
    put("skin", tex(skin, 256))
    om = outfit["material"]
    put("outfit", tex(om["diffuse"], 256, hexrgb(spec["tint"]) if spec.get("tint") is not None else None, om.get("dye") if spec.get("tint") is not None else None))
    put("shoes", tex(shoes["material"]["diffuse"], 128))
    if spec.get("hair"):
        hm = find("hair", spec["hair"])["material"]
        put("hair", tex(hm["diffuse"], 256, hexrgb(spec["hairC"]) if spec.get("hairC") is not None else None, hm.get("dye") if spec.get("hairC") is not None else None))
    put("brows", tex(find("eyebrows", spec.get("brows", "eyebrow001"))["material"]["diffuse"], 64))
    put("eyes", tex(find("eyes", spec.get("eyes", "brown"))["material"]["diffuse"], 64))
    if spec.get("hat"): put("hat", tex(find("hats", spec["hat"])["material"]["diffuse"], 128))
    # alpha only where the texture is cut out (hair, brows); the rest stays solid
    a = np.asarray(atlas).copy()
    for c in ("skin", "outfit", "shoes", "eyes", "hat"):
        x, y, s = CELLS[c]; a[y:y + s, x:x + s, 3] = 255
    atlas = Image.fromarray(a, "RGBA")
    buf = io.BytesIO(); atlas.save(buf, "WEBP", quality=82, method=6); img = buf.getvalue()

    # merge into one vertex list, split where a vertex has two UVs
    P, N, UV, JI, JW, IDX, LOCK = [], [], [], [], [], [], []
    for p, cell in parts:
        x0, y0, s = CELLS[cell]; pad = 1.5 / 512
        verts, wts = p["verts"], p["wts"] @ GMAP
        # smooth normals on the welded mesh
        nrm = np.zeros_like(verts)
        for t in p["tris"]:
            a_, b_, c_ = (verts[v] for v, _ in t)
            nrm[[v for v, _ in t]] += np.cross(b_ - a_, c_ - a_)
        nrm /= np.maximum(np.linalg.norm(nrm, axis=1, keepdims=True), 1e-9)
        seen = {}
        for t in p["tris"]:
            for v, u in t:
                key = (v, u)
                if key not in seen:
                    seen[key] = len(P)
                    uu, vv = p["uv"][u]; uu = uu % 1.0001; vv = vv % 1.0001
                    P.append(verts[v]); N.append(nrm[v])
                    UV.append(((x0 + pad * 512 + uu * (s - 3)) / 512, (y0 + pad * 512 + (1 - vv) * (s - 3)) / 512))
                    w = wts[v]; top = np.argsort(-w)[:4]; tw = w[top]; tw = tw / max(tw.sum(), 1e-9)
                    JI.append(top); JW.append(tw)
                    LOCK.append(cell in ("eyes", "brows", "hair") or (cell == "skin" and w[BONES.index("head")] + w[BONES.index("neck")] > 0.3))
                IDX.append(seen[key])
            # MakeHuman winds faces the other way round from glTF's front
            IDX[-3:] = [IDX[-3], IDX[-1], IDX[-2]]
    P = np.array(P, np.float32); N = -np.array(N, np.float32); UV = np.array(UV, np.float32)
    JI = np.array(JI, np.uint8); JW = np.array(JW, np.float32); IDX = np.array(IDX, np.uint32)
    P, N, UV, JI, JW, IDX = thin(P, N, UV, JI, JW, IDX, spec.get("tris", TRIS), np.array(LOCK, np.uint8))
    IDX = IDX.astype(np.uint16 if len(P) < 65536 else np.uint32)
    return write_glb(spec["id"], P, N, UV, JI, JW, IDX, J, img, spec)

TRIS = 3600  # a person is a few dozen pixels tall on a phone
def thin(P, N, UV, JI, JW, IDX, tris, lock):
    keep = min(1, tris * 3 / len(IDX))
    """Simplify with meshoptimizer (scripts/simplify.mjs), keeping UV seams and the face as they are, then drop unused vertices."""
    if keep >= 1: return P, N, UV, JI, JW, IDX
    tmp = "/tmp/mise-people-" + str(os.getpid())
    with open(tmp + ".in", "wb") as f:
        f.write(struct.pack("<II", len(P), len(IDX))); f.write(P.astype(np.float32).tobytes()); f.write(UV.astype(np.float32).tobytes()); f.write(lock.tobytes())
        f.write(struct.pack("<f", keep)); f.write(IDX.astype(np.uint32).tobytes())
    subprocess.run(["node", os.path.join(os.path.dirname(os.path.abspath(__file__)), "simplify.mjs"), tmp + ".in", tmp + ".out"], check=True)
    idx = np.fromfile(tmp + ".out", np.uint32); os.remove(tmp + ".in"); os.remove(tmp + ".out")
    used = np.unique(idx); remap = np.full(len(P), -1, np.int64); remap[used] = np.arange(len(used))
    return P[used], N[used], UV[used], JI[used], JW[used], remap[idx].astype(np.uint32)

def write_glb(name, P, N, UV, JI, JW, IDX, J, img, spec):
    bin_ = bytearray(); views = []; acc = []
    def add(arr, target=None, comp=5126, typ="VEC3", minmax=False, norm=False, stride=None):
        while len(bin_) % 4: bin_.append(0)
        o = len(bin_); b = arr.tobytes(); bin_.extend(b)
        v = {"buffer": 0, "byteOffset": o, "byteLength": len(b)}
        if target: v["target"] = target
        if stride: v["byteStride"] = stride
        views.append(v)
        a = {"bufferView": len(views) - 1, "componentType": comp, "count": int(arr.shape[0]), "type": typ}
        if norm: a["normalized"] = True
        if minmax: a["min"] = arr.min(0).tolist(); a["max"] = arr.max(0).tolist()
        acc.append(a); return len(acc) - 1
    # quantized (KHR_mesh_quantization): normals as bytes, UVs as shorts, weights as bytes that still add up to 255
    n8 = np.zeros((len(N), 4), np.int8); n8[:, :3] = np.round(np.clip(N, -1, 1) * 127)
    w8 = np.round(JW * 255).astype(np.int32); w8[np.arange(len(w8)), w8.argmax(1)] += 255 - w8.sum(1)
    aP = add(P, 34962, minmax=True); aN = add(n8, 34962, 5120, "VEC3", norm=True, stride=4)
    aUV = add(np.round(np.clip(UV, 0, 1) * 65535).astype(np.uint16), 34962, 5123, "VEC2", norm=True)
    aJ = add(JI, 34962, 5121, "VEC4"); aW = add(w8.astype(np.uint8), 34962, 5121, "VEC4", norm=True)
    aI = add(IDX, 34963, 5123 if IDX.dtype == np.uint16 else 5125, "SCALAR")
    ibm = []
    for b in BONES:
        mtx = np.eye(4, dtype=np.float32); mtx[:3, 3] = -J[b]; ibm.append(mtx.T.flatten())  # column-major
    aIBM = add(np.array(ibm, np.float32), None, 5126, "MAT4")
    while len(bin_) % 4: bin_.append(0)
    io_ = len(bin_); bin_.extend(img); views.append({"buffer": 0, "byteOffset": io_, "byteLength": len(img)})
    while len(bin_) % 4: bin_.append(0)
    nodes = []
    for b in BONES:
        par = PARENT[b]; t = J[b] - (J[par] if par else 0)
        nodes.append({"name": b.replace(".", "_"), "translation": [float(x) for x in t]})
    for i, b in enumerate(BONES):
        kids = [j for j, c in enumerate(BONES) if PARENT[c] == b]
        if kids: nodes[i]["children"] = kids
    nodes.append({"name": "person", "mesh": 0, "skin": 0})
    gl = {
        "asset": {"version": "2.0", "generator": "Mise build-people.py (MakeHuman CC0 data)", "copyright": "CC0 1.0: MakeHuman (Data Collection AB, Joel Palmius, Jonas Hauquier) and community asset packs"},
        "extensionsUsed": ["EXT_texture_webp", "KHR_mesh_quantization"], "extensionsRequired": ["EXT_texture_webp", "KHR_mesh_quantization"],
        "scene": 0, "scenes": [{"nodes": [0, len(nodes) - 1]}], "nodes": nodes,
        "skins": [{"joints": list(range(len(BONES))), "inverseBindMatrices": aIBM, "skeleton": 0}],
        "meshes": [{"name": spec["id"], "primitives": [{"attributes": {"POSITION": aP, "NORMAL": aN, "TEXCOORD_0": aUV, "JOINTS_0": aJ, "WEIGHTS_0": aW}, "indices": aI, "material": 0}]}],
        "materials": [{"name": "person", "pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0, "roughnessFactor": 0.78}, "alphaMode": "MASK", "alphaCutoff": 0.5, "doubleSided": True}],
        "textures": [{"sampler": 0, "extensions": {"EXT_texture_webp": {"source": 0}}}],
        "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 33071, "wrapT": 33071}],
        "images": [{"bufferView": len(views) - 1, "mimeType": "image/webp"}],
        "accessors": acc, "bufferViews": views, "buffers": [{"byteLength": len(bin_)}],
        "extras": {"kind": spec["kind"], "height": float(P[:, 1].max())},
    }
    js = json.dumps(gl, separators=(",", ":")).encode()
    while len(js) % 4: js += b" "
    out = struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)) + struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(bin_), 0x004E4942) + bytes(bin_)
    os.makedirs(OUT, exist_ok=True)
    open(os.path.join(OUT, name + ".glb"), "wb").write(out)
    return len(out), len(P), len(IDX) // 3

if __name__ == "__main__":
    specs = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "people.json")))
    only = sys.argv[2:]
    for s in specs:
        if only and s["id"] not in only: continue
        size, nv, nt = build(s)
        print(f"{s['id']:<14} {size / 1024:6.0f} KB  {nv:5d} verts  {nt:5d} tris")

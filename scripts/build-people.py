#!/usr/bin/env python3
"""Build Mise's 3D people (art/people/*.glb) from MakeHuman's CC0 data.

The data is the npm package ara3d-data (CC0 1.0: MakeHuman's base mesh, morph
targets, skeleton, skins, clothes, hair and proxy meshes). This script only
reads it; it runs none of that package's code. Get it with:

    mkdir -p /tmp/ara && cd /tmp/ara && npm pack ara3d-data && tar xzf ara3d-data-*.tgz
    python3 scripts/build-people.py /tmp/ara/package/assets   (art/people/README.md has the rest: thinning and packing)

Each person is one small GLB: one skinned mesh (body, clothes, shoes, hair,
eyes, brows and accessories merged), one 512 px WebP texture atlas and 15 bones
whose rest pose is upright with the arms down, so js/people3d.js can turn a
thigh, knee, shoulder, elbow, wrist, waist or neck with a plain rotation. No
motion capture is used: the game poses them in code.

Three meshes share the vertices: "person" for close cameras, "far" and "tiny", thinner
ones for the wide cameras, where a guest can be 40 pixels tall.

Colours the game changes from guest to guest are drawn in grey, and the texture's
alpha marks them: 255 leave alone, about 180 take the top colour (uTop) or, in the
hair's part of the sheet, the hair colour. The palettes are in the GLB's extras.
"""
import gzip, io, json, math, os, struct, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw

SRC = sys.argv[1] if len(sys.argv) > 1 else "/tmp/ara/package/assets"
OUT = os.environ.get("PEOPLE_OUT") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "art", "people")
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

def morph(gender, age, muscle, weight, height, race, face=None):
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
    top = max(race, key=race.get)
    for name, w in (face or {}).items():  # "nose/nose-hump" with -1..1, or a one-way target; "smile" is an expression
        if name == "smile":
            for x in ("mouth-corner-puller", "mouth-elevation"): add(f"expression/units/{top}/{x}", w)
        elif target(name): add(name, w)
        else: add(name + ("-incr" if w > 0 else "-decr"), abs(w))
    if missing: print("  missing targets:", sorted(set(missing))[:6], file=sys.stderr)
    return pos

def joint(pos, name):
    return pos[BASE_META["joints"][name]].mean(0)

# ---- the game's skeleton: 15 bones, each a group of MakeHuman's 163 ----
BONES = ["hips", "spine", "chest", "neck", "head", "upperarm.L", "forearm.L", "hand.L", "upperarm.R", "forearm.R", "hand.R", "thigh.L", "shin.L", "thigh.R", "shin.R"]
PARENT = {"hips": None, "spine": "hips", "chest": "spine", "neck": "chest", "head": "neck",
          "upperarm.L": "chest", "forearm.L": "upperarm.L", "hand.L": "forearm.L", "hand.R": "forearm.R", "upperarm.R": "chest", "forearm.R": "upperarm.R",
          "thigh.L": "hips", "shin.L": "thigh.L", "thigh.R": "hips", "shin.R": "thigh.R"}
PIVOT = {"hips": "root", "spine": "spine04", "chest": "spine02", "neck": "neck01", "head": "head",
         "upperarm.L": "upperarm01.L", "forearm.L": "lowerarm01.L", "hand.L": "wrist.L", "hand.R": "wrist.R", "upperarm.R": "upperarm01.R", "forearm.R": "lowerarm01.R",
         "thigh.L": "upperleg01.L", "shin.L": "lowerleg01.L", "thigh.R": "upperleg01.R", "shin.R": "lowerleg01.R"}
def group(mh):
    s = mh.split(".")[-1] if "." in mh else ""
    base = mh.split(".")[0]
    if base in ("root", "spine05", "pelvis"): return "hips"
    if base in ("spine04", "spine03"): return "spine"
    if base in ("spine02", "spine01", "breast", "clavicle"): return "chest"
    if base.startswith("neck"): return "neck"
    if base in ("shoulder01", "upperarm01", "upperarm02"): return "upperarm." + s
    if base.startswith("lowerarm"): return "forearm." + s
    if base.startswith(("wrist", "metacarpal", "finger")): return "hand." + s
    if base.startswith("upperleg"): return "thigh." + s
    if base.startswith(("lowerleg", "foot", "toe")): return "shin." + s
    return "head"
GMAP = np.zeros((len(MHBONES), len(BONES)), np.float32)
for i, b in enumerate(MHBONES): GMAP[i, BONES.index(group(b["name"]))] = 1
ARM = {s: [i for i, b in enumerate(MHBONES) if group(b["name"]) in ("upperarm." + s, "forearm." + s, "hand." + s)] for s in "LR"}
LEG = {s: [i for i, b in enumerate(MHBONES) if group(b["name"]) in ("thigh." + s, "shin." + s)] for s in "LR"}

SLOPE = 17  # degrees the collarbones drop
def rot_axis(k, a):  # rotation about a unit axis
    K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]])
    return np.eye(3) + math.sin(a) * K + (1 - math.cos(a)) * K @ K

def rot_to(a, b):  # rotation matrix taking direction a onto b
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = np.dot(a, b)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + K + K @ K / (1 + c)

# ---- proxies: clothes, hair and low-poly bodies fitted to the morphed base ----
def fit(path, pos):
    meta, A = readpack(path)
    n = meta["vertexCount"]
    refs = A["refs"].reshape(n, 3).astype(np.int64); w = A["weights"].reshape(n, 3).astype(np.float64); o = A["offsets"].reshape(n, 3).astype(np.float64)
    sc = np.array([abs(pos[s[0], i] - pos[s[1], i]) / s[2] if s else 1 for i, s in enumerate(meta["scale"])])  # some packs give no scale for an axis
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
CELLS = {"skin": (0, 0, 256), "outfit": (256, 0, 256), "hair": (0, 256, 256), "shoes": (256, 256, 128), "eyes": (384, 256, 64), "brows": (448, 256, 64), "hat": (256, 384, 128), "flat": (384, 384, 128)}

# ---- accessories and paint: glasses, beards, scarves, aprons, chef's hats, waistcoats, made here from the body they sit on ----
# flat colours, one 32 px square each; "beard" takes the hair colour, "accent" and "apronC" come from the spec
SWATCH = [0x14120f, 0xc9a24a, 0xc8ccd0, 0xf4f1ea, "accent", "apronC", 0x5a3a22, "hairC", 0x2a3036, 0xa82a28, 0xefe4cc, 0x1d1d22, "beardC"]
BLACK, GOLD, SILVER, WHITE, ACCENT, APRON, LEATHER, HAIRSW, LENS, RED, CREAM, INK, BEARD = range(13)
def solid(verts, faces, sw, w):
    """A part in one flat colour; w is a bone's name or one weight row a vertex. Faces wind outwards."""
    verts = np.array(verts, np.float64); u = ((sw % 4 + 0.5) / 4, 1 - (sw // 4 + 0.5) / 4)
    if isinstance(w, str): gw = np.zeros((len(verts), len(BONES)), np.float32); gw[:, BONES.index(w)] = 1
    else: gw = np.array(w, np.float32)
    return dict(verts=verts, gw=gw, uv=np.array([u]), tris=[[(int(a), 0) for a in f] for f in faces])
def grid(rows, cols, loop=False):
    f = []
    for i in range(rows - 1):
        for j in range(cols if loop else cols - 1):
            a, b = i * cols + j, i * cols + (j + 1) % cols; f += [(a, a + cols, b), (b, a + cols, b + cols)]
    return f
def tube(path, r, sw, w, loop=False, n=5, flat=1):
    path = np.array(path, np.float64); k = len(path); V = []
    for i, p in enumerate(path):
        d = path[(i + 1) % k if loop else min(k - 1, i + 1)] - path[(i - 1) % k if loop else max(0, i - 1)]; d /= np.linalg.norm(d) + 1e-9
        a = np.cross(d, [0, 1, 0]) if abs(d[1]) < 0.9 else np.cross(d, [1, 0, 0]); a /= np.linalg.norm(a); b = np.cross(a, d)
        rr = r[i] if hasattr(r, "__len__") else r
        V += [p + (a * math.cos(t) * flat + b * math.sin(t)) * rr for t in np.arange(n) * 2 * math.pi / n]
    f = []
    for i in range(k if loop else k - 1):
        for j in range(n):
            a, b, c, d = i * n + j, i * n + (j + 1) % n, (i + 1) % k * n + j, (i + 1) % k * n + (j + 1) % n; f += [(a, b, c), (b, d, c)]
    return solid(V, f, sw, w)
def ball(c, r, sw, w, n=6):
    V = [np.array(c) + np.array([math.sin(p) * math.cos(t), math.cos(p), math.sin(p) * math.sin(t)]) * r for p in np.linspace(0.01, math.pi - 0.01, 5) for t in np.arange(n) * 2 * math.pi / n]
    return solid(V, grid(5, n, True), sw, w)
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def raster(im, part, fn):
    """Paint a texture by where its points are on the body: fn(positions, rgb) returns new rgb, or None to leave the triangle.
    A fn with .arm set also gets how much each point belongs to an arm, as a fourth column. Returns which texels were painted."""
    a = np.asarray(im).copy(); was = a.copy(); s = im.size[0]; V = part["verts"]; hit = np.zeros(a.shape[:2], bool)
    if getattr(fn, "arm", 0): V = np.hstack([V, (part["wts"] @ GMAP)[:, [i for i, b in enumerate(BONES) if "arm" in b or "hand" in b]].sum(1, keepdims=True)])
    # reads the picture as it was, so edges two triangles share are painted once
    for t in part["tris"]:
        q = np.array([[part["uv"][u][0] % 1.0001 * s, (1 - part["uv"][u][1] % 1.0001) * s] for _, u in t]); v3 = V[[v for v, _ in t]]
        x0, y0 = np.floor(q.min(0)).astype(int) - 1; x1, y1 = np.ceil(q.max(0)).astype(int) + 1
        xs, ys = np.meshgrid(np.arange(max(0, x0), min(s, x1 + 1)), np.arange(max(0, y0), min(s, y1 + 1)))
        d = (q[1, 1] - q[2, 1]) * (q[0, 0] - q[2, 0]) + (q[2, 0] - q[1, 0]) * (q[0, 1] - q[2, 1])
        if abs(d) < 1e-9 or not xs.size: continue
        l0 = ((q[1, 1] - q[2, 1]) * (xs + 0.5 - q[2, 0]) + (q[2, 0] - q[1, 0]) * (ys + 0.5 - q[2, 1])) / d
        l1 = ((q[2, 1] - q[0, 1]) * (xs + 0.5 - q[2, 0]) + (q[0, 0] - q[2, 0]) * (ys + 0.5 - q[2, 1])) / d
        e = -0.6 / max(1, math.sqrt(abs(d))) - 0.02; m = (l0 >= e) & (l1 >= e) & (1 - l0 - l1 >= e)
        if not m.any(): continue
        L = np.stack([l0[m], l1[m], 1 - l0[m] - l1[m]], 1); c = fn(L @ v3, was[ys[m], xs[m]].astype(np.float32))
        if c is not None: a[ys[m], xs[m]] = np.clip(c, 0, 255).astype(np.uint8); hit[ys[m], xs[m]] = True
    im.paste(Image.fromarray(a, "RGBA")); return hit

def bleed(im, part):
    """Spread the colour at the edge of each island of the texture outward, so seams don't pick up the background from a distance."""
    s = im.size[0]; cov = Image.new("L", im.size, 0); D = ImageDraw.Draw(cov)
    for t in part["tris"]: D.polygon([(part["uv"][u][0] % 1.0001 * s, (1 - part["uv"][u][1] % 1.0001) * s) for _, u in t], fill=255)
    a = np.asarray(im).copy(); inner = np.asarray(cov) > 0
    core = inner & np.roll(inner, 1, 0) & np.roll(inner, -1, 0) & np.roll(inner, 1, 1) & np.roll(inner, -1, 1)  # the outermost texel is often half background already
    got = core
    for _ in range(24):
        sums = np.zeros(a.shape, np.float32); n = np.zeros(got.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            g = np.roll(got, (dy, dx), (0, 1)); sums += np.roll(a, (dy, dx), (0, 1)) * g[..., None]; n += g
        new = ~got & (n > 0); a[new] = np.round(sums[new] / n[new][:, None]); got = got | new
    return Image.fromarray(a, "RGBA")

# how far below the hip joint each outfit's top comes down
SKIRTS = {"female_elegantsuit01", "toigo_female_suit"}
LOGO = {"male_casualsuit02", "male_casualsuit04", "female_casualsuit01"}  # a printed T-shirt: the print is flattened out of the dye
WAIST = {"male_casualsuit02": -0.08, "male_casualsuit03": -0.08, "male_casualsuit04": -0.08, "male_casualsuit05": -0.14, "male_casualsuit06": -0.08, "female_casualsuit01": -0.07, "female_casualsuit02": -0.05}
def dress(spec, om, o, J, EX):
    """The outfit's texture. top/bottom: dye above and below the waist; tops: leave the top grey for the game to colour."""
    im = tex(om["diffuse"], 256); im.putalpha(255)
    waist = J["hips"][1] + spec.get("waist", WAIST.get(spec["outfit"], 0.0))
    grey = np.asarray(tex(om["dye"], 256).convert("L")).astype(np.float32) / 255 if om.get("dye") else None
    if grey is not None and spec["outfit"] in LOGO: grey = grey * 0.25 + float(np.median(grey)) * 0.75
    if spec.get("tint") is not None: im = tex(om["diffuse"], 256, hexrgb(spec["tint"]), om.get("dye")); im.putalpha(255)
    if grey is not None and any(k in spec for k in ("top", "bottom", "tops")):
        g4 = Image.fromarray(np.repeat((grey * 255).astype(np.uint8)[..., None], 4, 2), "RGBA"); layer = im.copy()
        top, bot = (np.array(hexrgb(spec[k]), np.float32) if k in spec else None for k in ("top", "bottom"))
        # carry the grey along in a second picture, so each zone is dyed from the same cloth
        ga = np.asarray(g4)[..., 0].astype(np.float32); src = im.copy(); arr = np.asarray(src).copy(); arr[..., 3] = ga.astype(np.uint8); src = Image.fromarray(arr, "RGBA")
        keep = spec.get("keepWhite", 0)  # leave a white shirt front under a jacket white
        def fn(P, c):
            d = c[:, 3:4] / 255; up = P[:, 1] > waist; out = np.concatenate([c[:, :3], np.full((len(c), 1), 255)], 1)
            k = 1 - smooth(keep - 25, keep + 25, c[:, :3].min(1, keepdims=True)) if keep else np.ones((len(c), 1))  # 1 is cloth to dye, 0 the white shirt
            if spec.get("tops"): out[up] = (out * (1 - k) + np.concatenate([np.repeat(d * 255, 3, 1), np.full((len(c), 1), 180)], 1) * k)[up]
            elif top is not None: out[up, :3] = (c[:, :3] * (1 - k) + d * top * 1.15 * k)[up]
            if bot is not None: dn = P[:, 1] <= waist; out[dn, :3] = (d * bot * 1.15)[dn]
            return out
        done = raster(src, o, fn); a = np.asarray(src).copy(); a[~done, :3] = np.asarray(im)[~done, :3]; a[~done, 3] = 255; im = Image.fromarray(a, "RGBA")
    for f in EX["cloth"]: raster(im, o, f)
    return im

def extras(spec, parts, J, body, o):
    A = set(spec.get("wear", [])); out = []; cloth = []; skinf = []
    V = np.concatenate([p["verts"] for p, c in parts if c in ("skin", "outfit")]); W = np.concatenate([p["wts"] @ GMAP for p, c in parts if c in ("skin", "outfit")])
    arms = W[:, [BONES.index(b + s) for b in ("upperarm", "forearm", "hand") for s in (".L", ".R")]].sum(1); T = V[arms < 0.12]
    def radial(y, a, cx=0, cz=0, band=0.03, fan=0.3, pts=T):  # how far out the body reaches at a height and a bearing (0 is the front)
        d = pts[np.abs(pts[:, 1] - y) < band]; x, z = d[:, 0] - cx, d[:, 2] - cz; an = np.arctan2(x, z); m = np.abs(np.angle(np.exp(1j * (an - a)))) < fan
        return float(np.hypot(x[m], z[m]).max()) if m.any() else 0.1
    male = spec["gender"] > 0.5; bn = normals(body); hd = body["wts"] @ GMAP; head = hd[:, BONES.index("head")] > 0.6
    H = body["verts"][head]; nose = H[H[:, 2].argmax()]; eyes = [np.array(p["verts"]) for p, c in parts if c == "eyes"][0]
    eL, eR = eyes[eyes[:, 0] > 0].mean(0), eyes[eyes[:, 0] < 0].mean(0); ey, ez = eL[1], eyes[:, 2].max(); ex = abs(eL[0])
    chin = H[(np.abs(H[:, 0]) < 0.02) & (H[:, 2] > nose[2] - 0.06)][:, 1].min(); mouth = nose[1] - (nose[1] - chin) * 0.44
    nk = J["neck"]; hipY = J["hips"][1]
    # face paint: a little colour in the cheeks and lips, and a shadow under a beard
    lip = np.array(hexrgb(spec.get("lips", 0xa85048)), np.float32); lipw = spec.get("lipw", 0.0 if male else 0.35)
    def face(P, c):
        if P[:, 1].max() < chin - 0.05 or P[:, 2].max() < J["head"][2]: return None
        m = np.exp(-((P[:, 0] / 0.021) ** 2 + ((P[:, 1] - mouth) / 0.0085) ** 2) ** 2) * (P[:, 2] > nose[2] - 0.045) * lipw
        for sx in (1, -1): m2 = np.exp(-(((P[:, 0] - sx * 0.043) / 0.02) ** 2 + ((P[:, 1] - nose[1] + 0.004) / 0.018) ** 2)) * 0.07; c[:, :3] = c[:, :3] * (1 - m2[:, None]) + np.array([196, 84, 72]) * m2[:, None]
        c[:, :3] = c[:, :3] * (1 - m[:, None]) + lip * m[:, None]
        if A & {"stubble", "beard", "goatee"}:
            jaw = smooth(nose[1] - 0.008, mouth - 0.004, P[:, 1]) if False else 1 - smooth(mouth + 0.012, nose[1] + 0.012, P[:, 1] - smooth(0.03, 0.07, np.abs(P[:, 0])) * 0.03)
            k = jaw * (P[:, 1] > chin - 0.035) * (0.34 if "stubble" in A else 0.6); c[:, :3] = c[:, :3] * (1 - k[:, None]) + np.array(hexrgb(spec.get("beardC", spec.get("hairC", 0x2a1c12)))) * k[:, None]
        return c
    skinf.append(face)
    def shell(mask, h, sw):  # a beard or moustache: the skin under it, lifted and coloured
        vs, fs, mp = [], [], {}; vv = body["verts"]
        for t in body["tris"]:
            ids = [v for v, _ in t]; m = [mask(vv[v]) if head[v] else 0 for v in ids]
            if max(m) <= 0.05: continue
            for v, k in zip(ids, m):
                if v not in mp: mp[v] = len(vs); vs.append(vv[v] + bn[v] * (h * k - 0.0015))
            fs.append([mp[v] for v in ids])
        if fs: out.append(solid(vs, fs, sw, "head"))
    g1 = lambda x, s: math.exp(-(x / s) ** 2)
    if "moustache" in A or "beard" in A or "goatee" in A:
        ym = mouth + (nose[1] - mouth) * 0.45; k = spec.get("tache", 1); F = H[np.abs(H[:, 1] - ym) < 0.012]
        front = lambda x: F[np.abs(F[:, 0] - x) < 0.012][:, 2].max()
        out.append(tube([[x * k, ym - (abs(x) / 0.034) ** 2 * 0.011, front(x * k) + 0.001] for x in (-0.036, -0.027, -0.014, 0, 0.014, 0.027, 0.036)], [0.0015, 0.0055 * k, 0.0075 * k, 0.006 * k, 0.0075 * k, 0.0055 * k, 0.0015], BEARD, "head", n=6))
    if "beard" in A: shell(lambda p: float((1 - smooth(mouth - 0.012, mouth + 0.002, p[1] - max(0, abs(p[0]) - 0.03) * 1.4)) * smooth(chin - 0.03, chin - 0.006, p[1]) * (p[2] > J["head"][2] + 0.005)), spec.get("beardH", 0.013), BEARD)
    if "goatee" in A: shell(lambda p: float((1 - smooth(mouth - 0.014, mouth - 0.006, p[1])) * smooth(chin - 0.02, chin, p[1]) * (abs(p[0]) < 0.024) * (p[2] > nose[2] - 0.06)), 0.012, BEARD)
    if A & {"glasses", "round glasses", "sunglasses"}:
        sw = BLACK if spec.get("frames") != "gold" else GOLD; rd = "round glasses" in A; rx, ry = (0.0215, 0.0205) if rd else (0.0245, 0.0165); z = ez + 0.014; pw = 1 if rd else 0.55
        sg = lambda x: math.copysign(abs(x) ** pw, x)
        for sx in (1, -1):
            c = np.array([sx * (ex + 0.001), ey - 0.002, z]); ring = [c + np.array([rx * sg(math.cos(t)), ry * sg(math.sin(t)), -0.006 * abs(math.cos(t)) * (math.cos(t) * sx > 0)]) for t in np.arange(12) * math.pi / 6]
            out.append(tube(ring, 0.0022, sw, "head", True, 4))
            if "sunglasses" in A: out.append(solid([c] + ring, [(0, i + 1, (i + 1) % 12 + 1) for i in range(12)], LENS, "head"))
            sidex = np.abs(H[(np.abs(H[:, 1] - ey) < 0.01) & (H[:, 2] > J["head"][2] + 0.02)][:, 0]).max(); out.append(tube([[sx * (ex + rx), ey + 0.004, z - 0.006], [sx * (sidex + 0.001), ey + 0.004, z - 0.045], [sx * (sidex + 0.002), ey, J["head"][2] + 0.012]], 0.002, sw, "head", n=4))
        out.append(tube([[-ex + rx, ey, z], [0, ey + 0.004, z + 0.003], [ex - rx, ey, z]], 0.002, sw, "head", n=4))
    ear = H[np.abs(H[:, 1] - (nose[1] + 0.002)) < 0.012]; earx = ear[np.abs(ear[:, 0]).argmax()]
    if A & {"earrings", "hoops"}:
        for sx in (1, -1):
            c = np.array([sx * (abs(earx[0]) + 0.001), earx[1] - 0.014, earx[2] + 0.004])
            out.append(ball(c, 0.0065, SILVER if "pearls" in A else GOLD, "head") if "earrings" in A else tube([c + np.array([0, math.cos(t) * 0.017 - 0.012, math.sin(t) * 0.017]) for t in np.arange(10) * math.pi / 5], 0.0022, GOLD, "head", True, 4))
    def around(y, drop, off, n=16, back=0.02):  # a loop round the neck, lower at the front
        L = []
        for i in range(n):
            a = i * 2 * math.pi / n; yy = y - drop * (0.5 + 0.5 * math.cos(a)) ** 1.5 + back * (0.5 - 0.5 * math.cos(a)); r = radial(yy, a, 0, nk[2], 0.016, 0.28) if drop > 0.02 else 0; r = min(max(r, 0.05), 0.074 if drop <= 0.03 else 0.2)
            L.append([math.sin(a) * (r + off), yy, nk[2] + math.cos(a) * (r + off)])
        return L
    if "pearls" in A: out += [ball(p, 0.0062, WHITE, "chest", 5) for p in around(nk[1] + 0.02, 0.035, 0.003, 26)]
    if "necklace" in A: out.append(tube(around(nk[1] + 0.02, 0.07, 0.003, 18), 0.0025, GOLD, "chest", True, 4))
    fz = lambda y: radial(y, 0, 0, 0, 0.012, 0.2)
    if A & {"scarf", "neckerchief"}:
        big = "scarf" in A; L = around(nk[1] + 0.035, 0.03, 0.012 if big else 0.004); out.append(tube(L, 0.024 if big else 0.012, ACCENT, "neck" if big else "chest", True, 6))
        y = nk[1] - 0.01
        for sx, ln in ((1, 0.26 if big else 0.07), (-0.6, 0.2 if big else 0.055)): out.append(tube([[sx * 0.022 * (1 + 0.6 * k), y - ln * k, fz(y - ln * k) + 0.012] for k in (0, 0.33, 0.66, 1)], [0.012, 0.022, 0.024, 0.02] if big else [0.006, 0.012, 0.014, 0.004], ACCENT, "chest", n=5, flat=1.2))
    cy = nk[1] - 0.012
    if "bow tie" in A:
        z = fz(cy) + 0.008
        out += [tube([[0, cy, z], [sx * 0.018, cy, z], [sx * 0.044, cy, z - 0.004]], [0.007, 0.012, 0.021], ACCENT, "chest", n=6) for sx in (1, -1)] + [ball([0, cy, z + 0.003], 0.0095, ACCENT, "chest")]
    if "tie" in A: out.append(tube([[0, cy - 0.3 * k, fz(cy - 0.3 * k) + 0.007] for k in (0, 0.06, 0.4, 0.88, 1)], [0.012, 0.012, 0.022, 0.03, 0.004], ACCENT, "chest", n=5))
    def bones(y, x):  # weights for something hanging from the waist: the hips, then each thigh
        w = np.zeros(len(BONES)); th = float(1 - smooth(hipY - 0.26, hipY - 0.03, y)) * 0.92; up = float(smooth(hipY + 0.03, hipY + 0.2, y)); k = float(np.clip(0.5 + x / 0.16, 0, 1))
        w[BONES.index("thigh.L")] = th * k; w[BONES.index("thigh.R")] = th * (1 - k); w[BONES.index("spine")] = (1 - th) * up; w[BONES.index("hips")] = (1 - th) * (1 - up); return w
    def wrap(y0, y1, half, off, sw, rows=8, cols=13):  # a sheet round the front of the body; half(k) is its half-width as a bearing
        R = np.zeros((rows, cols)); Y = np.linspace(y0, y1, rows)
        for i, y in enumerate(Y):
            for j in range(cols): R[i, j] = radial(y, half(i / (rows - 1)) * (j / (cols - 1) * 2 - 1), 0, 0, 0.045, 0.32)
            if y < hipY - 0.1: R[i] = np.maximum(R[i], R[max(0, i - 1)] * 0.985)  # it hangs off the hips, not into the gap between the legs
        for _ in range(2): R[:, 1:-1] = (R[:, :-2] + 2 * R[:, 1:-1] + R[:, 2:]) / 4
        vs, ws = [], []
        for i, y in enumerate(Y):
            for j in range(cols): a = half(i / (rows - 1)) * (j / (cols - 1) * 2 - 1); x, z = math.sin(a) * (R[i, j] + off), math.cos(a) * (R[i, j] + off); vs.append([x, y, z]); ws.append(bones(y, x))
        out.append(solid(vs, grid(rows, cols), sw, ws))
    wy = hipY + 0.075
    if "apron" in A or "long apron" in A: wrap(wy, hipY - (0.52 if "long apron" in A else 0.3), lambda k: 1.55 - 0.15 * k, 0.012, APRON)
    if "bib" in A: ty = J["chest"][1] + 0.16; wrap(ty, hipY - 0.38, lambda k: 0.55 + 0.95 * float(smooth(0.18, 0.42, k)), 0.012, APRON, 11); out += [tube([[sx * 0.075, ty - 0.005, fz(ty) + 0.004], [sx * 0.085, nk[1] + 0.03, nk[2] + 0.03], [sx * 0.05, nk[1] + 0.035, nk[2] - 0.045]], 0.007, APRON, "chest", n=4) for sx in (1, -1)]
    if A & {"apron", "long apron", "bib"}: out.append(tube([[math.sin(a) * (radial(wy, a, band=0.012) + 0.006), wy, math.cos(a) * (radial(wy, a, band=0.012) + 0.006)] for a in np.arange(16) * math.pi / 8], 0.011, APRON, "spine", True, 4))
    vest = hexrgb(spec["vest"]) if "vest" in spec else None
    if vest: # a waistcoat, painted on the shirt: a V at the neck, armholes, a point at the front and a row of buttons
        arm = abs(J["upperarm.L"][0]); ct = J["chest"][1]
        def fn(P, c):
            x, y, z = np.abs(P[:, 0]), P[:, 1], P[:, 2]; vy = ct + 0.03; front = z > nk[2]
            # how far inside the waistcoat's edge each point is, in metres; the last few millimetres blend, so the edge isn't a staircase
            edge = np.minimum(arm * (1.02 - 0.12 * smooth(ct - 0.12, ct, y) - 0.25 * smooth(ct + 0.05, nk[1], y)) + 0.5 * (1 - smooth(ct - 0.2, ct - 0.1, y)) - x, y - hipY + 0.03 + np.where(front, 0.025 * (1 - smooth(0, 0.05, x)), 0))
            edge = np.minimum(np.minimum(edge, nk[1] - 0.005 - y), np.where(front, (x - (y - vy) * 0.42) * 0.92, 1)); k = smooth(-0.005, 0.005, edge) * (1 - smooth(0.45, 0.7, P[:, 3])); m = k > 0.5
            if not (k > 0).any(): return None
            c[:, :3] = c[:, :3] * (1 - k[:, None]) + np.array(vest) * (0.45 + 0.75 * c[:, :3].mean(1, keepdims=True) / 255) * k[:, None]; c[m, 3] = 255
            b = front & m & (x < 0.005) & (np.abs((y - vy + 0.5) % 0.055 - 0.027) < 0.006); c[b, :3] = (214, 182, 98); s_ = front & m & (x < 0.0035) & ~b; c[s_, :3] *= 0.6
            return c
        fn.arm = 1; cloth.append(fn)
    if "jacket buttons" in A: # a chef's double-breasted jacket: two rows of buttons, piping down the front
        def fn(P, c):
            x, y = P[:, 0], P[:, 1]; f = (P[:, 2] > nk[2]) & (y > hipY + 0.05) & (y < nk[1] - 0.04)
            if not f.any(): return None
            pipe = f & (np.abs(x - 0.085) < 0.004); c[pipe, :3] = hexrgb(spec.get("accent", 0x333333)); b = f & (np.abs(np.abs(x) - 0.05) < 0.0085) & (np.abs((y + 0.5) % 0.075 - 0.037) < 0.0085); c[b, :3] = (40, 38, 40); return c
        cloth.append(fn)
    hair = [p["verts"] for p, c in parts if c == "hair"]; HH = np.concatenate([H] + hair); top = H[:, 1].max(); hz = (H[:, 2].max() + H[:, 2].min()) / 2 - 0.004; rx, rz = 0.0, 0.0
    hb = HH[HH[:, 1] > top - 0.09]; rx, rz = np.abs(hb[:, 0]).max(), max(hb[:, 2].max() - hz, hz - hb[:, 2].min())
    def cap(rings, sw, n=18, pleat=0, close=True): V = [[math.sin(a) * rx * r * (1 + (pleat if j % 2 and i > 1 else 0)), top + y, hz + math.cos(a) * rz * r * (1 + (pleat if j % 2 and i > 1 else 0))] for i, (r, y) in enumerate(rings) for j in range(n) for a in [-j * 2 * math.pi / n]]; out.append(solid(V, [f[::-1] for f in grid(len(rings), n, True)], sw, "head"))
    if "toque" in A: cap([(1.03, -0.055), (1.03, 0.0), (1.05, 0.03), (1.12, 0.12), (1.16, 0.16), (1.0, 0.185), (0.02, 0.19)], WHITE, 20, 0.05)
    if "skullcap" in A: cap([(1.03, -0.06), (1.05, -0.03), (1.0, 0.0), (0.8, 0.012), (0.02, 0.015)], ACCENT)
    if "bandana" in A: cap([(1.02, -0.078), (1.05, -0.055), (1.0, -0.03), (0.84, -0.006), (0.52, 0.008), (0.02, 0.013)], ACCENT); out += [tube([[0, top - 0.06, hz - rz * 1.02], [sx * 0.03, top - 0.09, hz - rz - 0.03], [sx * 0.045, top - 0.14, hz - rz - 0.035]], [0.008, 0.016, 0.005], ACCENT, "head") for sx in (1, -1)]
    if "flat cap" in A: cap([(1.03, -0.062), (1.12, -0.035), (1.06, -0.006), (0.7, 0.01), (0.02, 0.014)], ACCENT); out.append(solid([[math.sin(a) * rx * r, top - 0.057 - 0.012 * (r > 1.1), hz + math.cos(a) * rz * r * (1.12 if r > 1.1 else 1)] for r in (1.0, 1.32) for a in np.linspace(-0.95, 0.95, 8)], [f[::-1] for f in grid(2, 8)] + grid(2, 8), ACCENT, "head"))
    if "watch" in A:
        w, d = J["hand.L"], J["hand.L"] - J["forearm.L"]; d = d / np.linalg.norm(d); c = w - d * 0.03; out.append(tube([c + np.array([math.cos(t) * 0.026, 0, math.sin(t) * 0.031]) for t in np.arange(10) * math.pi / 5], 0.005, LEATHER, "forearm.L", True, 4)); out.append(ball(c + np.array([0.028, 0, 0]), 0.012, GOLD, "forearm.L"))
    return dict(parts=out, cloth=cloth, skin=lambda im: [raster(im, body, f) for f in skinf])

def build(spec):
    spec.setdefault("beardC", spec.get("hairC", 0x2a1c12))
    race = spec.get("race", {"caucasian": 1})
    pos = morph(spec["gender"], spec["age"], spec.get("muscle", 0.5), spec.get("weight", 0.5), spec.get("height", 0.5), race, spec.get("face"))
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

    # stand them up: fingers relaxed, shoulders down, arms hanging by their sides
    J = {b: joint(pos, PIVOT[b] + "____head") for b in BONES}
    def turn(idx, piv, R, pts=()):
        for p, _ in parts:
            w = p["wts"][:, idx].sum(1)[:, None]
            p["verts"] = p["verts"] * (1 - w) + ((p["verts"] - piv) @ R.T + piv) * w
        return [(x - piv) @ R.T + piv for x in pts]
    for s, sx in (("L", 1), ("R", -1)):
        jn = lambda n: joint(pos, f"{n}.{s}____head")
        across = jn("finger2-1") - jn("finger5-1"); across /= np.linalg.norm(across)  # little finger to index
        for f in range(2, 6):
            js_ = [jn(f"finger{f}-{k}") for k in (1, 2, 3)]
            for k, deg in ((0, 22), (1, 34), (2, 22)):
                idx = [MHB[f"finger{f}-{q}.{s}"] for q in range(k + 1, 4)]
                js_[k:] = turn(idx, js_[k], rot_axis(across, math.radians(deg * sx * -1)), js_[k:])
        # the collarbone drops first, so the shoulders slope instead of sitting square
        cl = jn("clavicle"); sh_ = J["upperarm." + s]; el = J["forearm." + s]; wrist = J["hand." + s]
        R = rot_axis(np.array([0, 0, 1.0]), math.radians(-SLOPE * sx))
        sh_, el, wrist = turn([MHB["clavicle." + s]] + ARM[s], cl, R, (sh_, el, wrist))
        R = rot_to(wrist - sh_, np.array([0.15 * sx, -1, 0.04]))
        sh_, el, wrist = turn(ARM[s], sh_, R, (sh_, el, wrist))
        J["upperarm." + s], J["forearm." + s], J["hand." + s] = sh_, el, wrist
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

    # skin hidden under the edge of a sleeve or a waistband is tucked in, so it can't poke through
    bn = normals(body); body["verts"] -= bn * (gone * 0.012)[:, None]
    for c in (o, sh): tuck(body, c)
    EX = extras(spec, parts, J, body, o)
    parts += [(p, "flat") for p in EX["parts"]]

    # atlas
    atlas = Image.new("RGBA", (512, 512), (128, 128, 128, 255))
    skin = find("skins", spec["skin"])["material"]["diffuse"]
    put = lambda cell, im: atlas.paste(im, CELLS[cell][:2])
    sk = tex(skin, 256); EX["skin"](sk); put("skin", bleed(sk, body))
    put("outfit", bleed(dress(spec, outfit["material"], o, J, EX), o))
    st = tex(shoes["material"]["diffuse"], 128)  # the packs' socks are white: dark ones under trousers, bare ankles under a dress
    if "suit" in spec["outfit"] and spec["outfit"] not in SKIRTS: sock = np.array([30, 30, 36.0])
    else:
        got = []; leg = body["wts"] @ GMAP; low = leg[:, [BONES.index("shin.L"), BONES.index("shin.R")]].sum(1) > 0.9; A_ = np.asarray(sk)
        for t in body["tris"]:
            for v, u in t:
                if low[v]: got.append(A_[int((1 - body["uv"][u][1] % 1.0001) * 255), int(body["uv"][u][0] % 1.0001 * 255), :3])
        sock = np.mean(got, 0) if got else np.array([150, 110, 90.0])
    raster(st, sh, lambda P, c: np.concatenate([np.where((P[:, 1:2] > 0.075) & (c[:, :3].min(1, keepdims=True) > 95), sock, c[:, :3]), c[:, 3:]], 1))
    put("shoes", bleed(st, sh))
    if spec.get("hair"):
        hm = find("hair", spec["hair"])["material"]
        if spec.get("hairs"): put("hair", tex(hm["diffuse"], 256, [222, 222, 222], hm.get("dye")))  # grey: the game colours it
        else: put("hair", tex(hm["diffuse"], 256, hexrgb(spec["hairC"]) if spec.get("hairC") is not None else None, hm.get("dye") if spec.get("hairC") is not None else None))
    for i, c in enumerate(SWATCH):
        c = spec.get(c, 0x333333) if isinstance(c, str) else c
        atlas.paste(tuple(hexrgb(c)) + (255,), (384 + i % 4 * 32, 384 + i // 4 * 32, 416 + i % 4 * 32, 416 + i // 4 * 32))
    put("brows", tex(find("eyebrows", spec.get("brows", "eyebrow001"))["material"]["diffuse"], 64))
    put("eyes", tex(find("eyes", spec.get("eyes", "brown"))["material"]["diffuse"], 64))
    if spec.get("hat"): put("hat", tex(find("hats", spec["hat"])["material"]["diffuse"], 128))
    # alpha only where the texture is cut out (hair, brows); the rest stays solid
    a = np.asarray(atlas).copy()
    for c in ("skin", "shoes", "eyes", "hat", "flat"):
        x, y, s = CELLS[c]; a[y:y + s, x:x + s, 3] = 255
    atlas = Image.fromarray(a, "RGBA")
    buf = io.BytesIO(); atlas.save(buf, "WEBP", quality=82, method=6); img = buf.getvalue()

    # merge into one vertex list, split where a vertex has two UVs; each part is thinned on its own, twice
    P, N, UV, JI, JW, IDX, FAR, TINY = [], [], [], [], [], [], [], []
    for p, cell in parts:
        x0, y0, s = CELLS[cell]; verts = p["verts"]; wts = p["gw"] if "gw" in p else p["wts"] @ GMAP
        nrm = normals(p); seen = {}; pp, nn, uv_, ji, jw, lock, idx = [], [], [], [], [], [], []
        for t in p["tris"]:
            for v, u in t:
                key = (v, u)
                if key not in seen:
                    seen[key] = len(pp)
                    uu, vv = p["uv"][u]; uu = uu % 1.0001; vv = vv % 1.0001
                    pp.append(verts[v]); nn.append(nrm[v])
                    uv_.append(((x0 + 1.5 + uu * (s - 3)) / 512, (y0 + 1.5 + (1 - vv) * (s - 3)) / 512))
                    w = wts[v]; top = np.argsort(-w)[:4]; tw = w[top]; tw = tw / max(tw.sum(), 1e-9)
                    ji.append(top); jw.append(tw)
                    lock.append(cell == "skin" and w[BONES.index("head")] > 0.6 and verts[v][2] > J["head"][2] + 0.03)
                idx.append(seen[key])
        if not idx: continue
        pp, nn, uv_, idx = np.array(pp, np.float32), np.array(nn, np.float32), np.array(uv_, np.float32), np.array(idx, np.uint32)
        near, far = BUDGET.get(cell, (0, 0)); far = spec.get("far", far) if cell == "outfit" else far; base = len(P)
        i0 = thin(pp, uv_, idx, near, np.array(lock, np.uint8), 0.03 if cell == "hair" else 0.012) if near else idx
        i1 = thin(pp, uv_, i0, far, np.zeros(len(pp), np.uint8), 0.15 if cell == "hair" else 0.06) if far else i0
        if cell == "brows": i1 = i0[:0]  # too fine to see from across the room
        i2 = i1[:0] if cell in ("brows", "eyes") else thin(pp, uv_, i1, TINIEST[cell], np.zeros(len(pp), np.uint8), 0.4 if cell == "hair" else 0.03 if cell == "skin" else 0.2, cell != "skin") if cell in TINIEST and len(i1) else i1
        used = np.unique(i0); remap = np.full(len(pp), -1, np.int64); remap[used] = np.arange(len(used)) + base
        P.extend(pp[used]); N.extend(nn[used]); UV.extend(uv_[used]); JI.extend(np.array(ji)[used]); JW.extend(np.array(jw)[used])
        IDX.extend(remap[i0]); FAR.extend(remap[i1]); TINY.extend(remap[i2])
    P = np.array(P, np.float32); N = np.array(N, np.float32); UV = np.array(UV, np.float32)
    JI = np.array(JI, np.uint8); JW = np.array(JW, np.float32)
    return write_glb(spec["id"], P, N, UV, JI, JW, np.array(IDX, np.uint16), np.array(FAR, np.uint16), np.array(TINY, np.uint16), J, img, spec)

# and the thinnest, for someone a few dozen pixels tall
TINIEST = {"skin": 300, "outfit": 440, "hair": 130, "shoes": 40, "flat": 90}
# triangles to keep in each part: near, and far for the wide cameras. The rest (eyes, brows, accessories) is small already.
BUDGET = {"skin": (1500, 380), "outfit": (1900, 720), "hair": (1100, 300), "shoes": (260, 70), "flat": (0, 260)}

def tuck(body, cloth):
    """Push skin that lies on or outside the cloth covering it back underneath."""
    V, C, n = body["verts"], cloth["verts"], normals(cloth); free = (body["wts"] @ GMAP)[:, [BONES.index(b) for b in ("head", "hand.L", "hand.R")]].sum(1) > 0.5
    for i in range(0, len(V), 256):
        d2 = ((V[i:i + 256, None] - C[None]) ** 2).sum(2); j = d2.argmin(1); d = ((V[i:i + 256] - C[j]) * n[j]).sum(1)
        m = (np.sqrt(np.maximum(d2.min(1) - d * d, 0)) < 0.018) & (d > -0.009) & (d < 0.03) & ~free[i:i + 256]
        V[i:i + 256][m] -= n[j][m] * (d[m] + 0.009)[:, None]

def normals(p):
    """Smooth normals on the welded mesh, pointing out."""
    v = p["verts"]; t = np.array([[a for a, _ in f] for f in p["tris"]], np.int64).reshape(-1, 3); n = np.zeros_like(v)
    c = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    for k in range(3): np.add.at(n, t[:, k], c)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    return n

def thin(P, UV, IDX, tris, lock, err, loose=False):
    """Simplify with meshoptimizer (scripts/simplify.mjs), keeping UV seams and the face as they are."""
    keep = tris * 3 / len(IDX)
    if keep >= 1: return IDX
    tmp = "/tmp/mise-people-" + str(os.getpid())
    with open(tmp + ".in", "wb") as f:
        f.write(struct.pack("<II", len(P), len(IDX))); f.write(P.tobytes()); f.write(UV.tobytes()); f.write(lock.tobytes())
        f.write(b"\0" * (-f.tell() % 4)); f.write(struct.pack("<f", keep)); f.write(IDX.tobytes())
    subprocess.run(["node", os.path.join(os.path.dirname(os.path.abspath(__file__)), "simplify.mjs"), tmp + ".in", tmp + ".out"], check=True, env={**os.environ, "SIMPLIFY_ERROR": str(err), "SIMPLIFY_LOOSE": "1" if loose else "0"})
    idx = np.fromfile(tmp + ".out", np.uint32); os.remove(tmp + ".in"); os.remove(tmp + ".out")
    return idx

def write_glb(name, P, N, UV, JI, JW, IDX, FAR, TINY, J, img, spec):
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
    aI = add(IDX, 34963, 5123, "SCALAR"); aF = add(FAR, 34963, 5123, "SCALAR"); aT = add(TINY, 34963, 5123, "SCALAR")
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
    nodes.append({"name": "far", "mesh": 1, "skin": 0}); nodes.append({"name": "tiny", "mesh": 2, "skin": 0})
    at_ = {"POSITION": aP, "NORMAL": aN, "TEXCOORD_0": aUV, "JOINTS_0": aJ, "WEIGHTS_0": aW}
    gl = {
        "asset": {"version": "2.0", "generator": "Mise build-people.py (MakeHuman CC0 data)", "copyright": "CC0 1.0: MakeHuman (Data Collection AB, Joel Palmius, Jonas Hauquier) and community asset packs"},
        "extensionsUsed": ["EXT_texture_webp", "KHR_mesh_quantization"], "extensionsRequired": ["EXT_texture_webp", "KHR_mesh_quantization"],
        "scene": 0, "scenes": [{"nodes": [0, *range(len(nodes) - 3, len(nodes))]}], "nodes": nodes,
        "skins": [{"joints": list(range(len(BONES))), "inverseBindMatrices": aIBM, "skeleton": 0}],
        "meshes": [{"name": n, "primitives": [{"attributes": at_, "indices": i, "material": 0}]} for n, i in (("person", aI), ("far", aF), ("tiny", aT))],
        "materials": [{"name": "person", "pbrMetallicRoughness": {"baseColorTexture": {"index": 0}, "metallicFactor": 0, "roughnessFactor": 0.78}, "alphaMode": "MASK", "alphaCutoff": 0.5, "doubleSided": True}],
        "textures": [{"sampler": 0, "extensions": {"EXT_texture_webp": {"source": 0}}}],
        "samplers": [{"magFilter": 9729, "minFilter": 9987, "wrapS": 33071, "wrapT": 33071}],
        "images": [{"bufferView": len(views) - 1, "mimeType": "image/webp"}],
        "accessors": acc, "bufferViews": views, "buffers": [{"byteLength": len(bin_)}],
        "extras": {"kind": spec["kind"], "height": float(P[:, 1].max()), **{k: spec[k] for k in ("tops", "hairs", "shades") if k in spec}},
    }
    js = json.dumps(gl, separators=(",", ":")).encode()
    while len(js) % 4: js += b" "
    out = struct.pack("<III", 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bin_)) + struct.pack("<II", len(js), 0x4E4F534A) + js + struct.pack("<II", len(bin_), 0x004E4942) + bytes(bin_)
    os.makedirs(OUT, exist_ok=True)
    open(os.path.join(OUT, name + ".glb"), "wb").write(out)
    return len(out), len(P), len(IDX) // 3, len(FAR) // 3, len(TINY) // 3

if __name__ == "__main__":
    specs = json.load(open(os.environ.get("PEOPLE_JSON") or os.path.join(os.path.dirname(os.path.abspath(__file__)), "people.json")))
    only = sys.argv[2:]
    for s in specs:
        if only and s["id"] not in only: continue
        size, nv, nt, nf, nz = build(s)
        print(f"{s['id']:<14} {size / 1024:6.0f} KB  {nv:5d} verts  {nt:5d} tris near  {nf:5d} far  {nz:5d} tiny")

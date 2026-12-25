"""Builds the pictures for the flat screens (Menu, Staff, Decor) from art already in this repo. Nothing here is new AI art.
  art/plates/web/    every dish and drink at 480 px, for the big plate on the Menu tab
  art/wine/list/     one bottle photo for each wine on both lists: b-<id>.webp (480 x 600) and s-<id>.webp for the rack.
                     Four wines have their own photo; the rest wear a new label on one of the other bottles.
  art/staff/card/    the staff portraits at 320 px, all put in the same warm, dark light
  art/decor/web/     a picture for each decor upgrade
  art/epic/web/      pronto-room.webp and margine-room.webp, the wide stills on the Decor tab
Run: pip install pillow numpy, then python3 scripts/build-flat-art.py <folder with CormorantGaramond.ttf, CormorantGaramond-Italic.ttf and Cinzel.ttf>
Name parts after the folder (plates wines staff decor) to build only those. The fonts (Google Fonts, OFL) are only used to letter the labels."""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "art")
FONTS = sys.argv[1] if len(sys.argv) > 1 else "."
A = lambda *p: os.path.join(ROOT, *p)


def save(im, *p, q=80):
    os.makedirs(os.path.dirname(A(*p)), exist_ok=True)
    im.save(A(*p), quality=q, method=6)


def font(name, size, wght=600):
    f = ImageFont.truetype(os.path.join(FONTS, name + ".ttf"), size)
    f.set_variation_by_axes([wght])
    return f


# ---------- plates ----------
def plates():
    for f in os.listdir(A("batch-2")):
        if f.startswith("dish-") and os.path.exists(A("batch-2", "web", f.replace(".png", ".webp"))):
            save(Image.open(A("batch-2", f)).resize((480, 480), Image.LANCZOS), "plates", "web", f[5:].replace(".png", ".webp"))
    for f in os.listdir(A("batch-next", "web")):
        kind, _, name = f[:-5].partition("-")
        if kind not in ("dish", "drink"): continue
        src = next(s for s in (f"plate-{name}.png", f"drink-{name}.png", f"{name}.png") if os.path.exists(A("batch-next", s)))
        out = ("drink-" if kind == "drink" else "") + name + ".webp"
        save(Image.open(A("batch-next", src)).convert("RGBA").resize((480, 480), Image.LANCZOS), "plates", "web", out)
    # sparkling water: the negroni's glass with the colour taken out and the orange peel turned to lemon
    im = np.asarray(Image.open(A("batch-next", "drink-negroni.png")).convert("RGBA").resize((480, 480), Image.LANCZOS), np.float32) / 255
    rgb = im[..., :3]; peel = np.clip((rgb[..., 1] - .3) / .15, 0, 1) * np.clip((rgb[..., 0] - rgb[..., 2] - .3) / .15, 0, 1)
    lum = np.clip(rgb.max(-1) * .75 + rgb.mean(-1) * .45, 0, 1) ** .8
    water = lum[..., None] * np.array([.86, .95, .98]); lemon = rgb.max(-1, keepdims=True) * np.array([1, .86, .28])
    save(Image.fromarray((np.dstack([water * (1 - peel[..., None]) + lemon * peel[..., None], im[..., 3] * .94]).clip(0, 1) * 255).astype("uint8")), "plates", "web", "drink-soft.webp")


# ---------- wine ----------
def wrap(bottle, label, box, oval=False):
    """Bend a flat label round the bottle and light it from the left like the photo."""
    x0, y0, x1, y1 = box; w, h = x1 - x0, y1 - y0
    lab = np.asarray(label.convert("RGB").resize((w * 2, h), Image.LANCZOS), np.float32)
    u = (np.arange(w) + .5) / w * 2 - 1
    src = np.clip((np.arcsin(u) / (np.pi / 2) * .5 + u * .5) * .5 + .5, 0, .999) * w * 2
    lab = lab[:, src.astype(int)]
    shade = np.clip(1.02 - .62 * np.abs(u + .12) ** 3.2, .3, 1) * .86
    lab = lab * shade[None, :, None] * np.array([1, .95, .86], np.float32)
    mask = Image.new("L", (w * 4, h * 4), 0); d = ImageDraw.Draw(mask)
    d.ellipse((0, 0, w * 4 - 1, h * 4 - 1), fill=255) if oval else d.rectangle((0, 0, w * 4, h * 4), fill=255)
    out = bottle.copy()
    out.paste(Image.fromarray(lab.clip(0, 255).astype("uint8")).filter(ImageFilter.GaussianBlur(.5)), (x0, y0), mask.resize((w, h), Image.LANCZOS))
    return out


def lettered(size, paper, ink, gold, lines, art=None, border=True):
    w, h = size; im = Image.new("RGB", (w * 2, h * 2), paper); d = ImageDraw.Draw(im)
    if border: d.rectangle((14, 14, w * 2 - 15, h * 2 - 15), outline=gold, width=3)
    if art: art(d, w * 2, h * 2, ink, gold)
    for text, face, sz, y, col in lines:
        f = font(face, sz * 2)
        while d.textlength(text, font=f) > w * 2 * .84: sz -= 1; f = font(face, sz * 2)
        d.text((w, y * h * 2), text, font=f, fill=ink if col == "ink" else gold, anchor="mm")
    return im


def flower(d, w, h, ink, gold):
    cx, cy = w / 2, h * .27
    for i in range(11):
        a = i / 11 * 2 * np.pi; x, y = cx + np.cos(a) * w * .075, cy + np.sin(a) * w * .075
        d.ellipse((x - w * .034, y - w * .034, x + w * .034, y + w * .034), outline=ink, width=3)
    d.ellipse((cx - w * .04, cy - w * .04, cx + w * .04, cy + w * .04), fill=gold)
    d.line((cx, cy + w * .11, cx - 4, cy + w * .2), fill=ink, width=4)


def bubbles(d, w, h, ink, gold):
    r = np.random.default_rng(4)
    for i in range(46):
        t = r.random(); s = 3 + (1 - t) * 10; x = w / 2 + (r.random() - .5) * w * (.12 + .5 * (1 - t)); y = h * (.1 + .3 * t)
        d.ellipse((x - s, y - s, x + s, y + s), outline=gold, width=2)


def hills(d, w, h, ink, gold):
    d.ellipse((w * .56, h * .14, w * .74, h * .14 + w * .18), fill=gold)
    for k in range(6):
        pts = [(x, h * (.37 + k * .034) + np.sin(x / w * 5 + 1 + k * .35) * h * .03) for x in range(int(w * .09), int(w * .91), 6)]
        d.line(pts, fill=ink, width=4)
    # a wolf on the ridge, sitting
    x, y = w * .3, h * .365; s = w * .0021
    d.polygon([(x + a * s, y + b * s) for a, b in [(-28, 0), (-24, -26), (-8, -52), (0, -78), (-2, -92), (6, -84), (12, -92), (14, -80), (30, -72), (28, -66), (12, -62), (14, -30), (16, 0)]], fill=ink)


def sun(d, w, h, ink, gold):
    cx, cy = w / 2, h * .3
    for i in range(24):
        a = i / 24 * 2 * np.pi; k = .3 if i % 2 else .23
        d.line((cx + np.cos(a) * w * .15, cy + np.sin(a) * w * .15, cx + np.cos(a) * w * k, cy + np.sin(a) * w * k), fill=gold, width=4)
    d.ellipse((cx - w * .12, cy - w * .12, cx + w * .12, cy + w * .12), fill=gold)


def wines():
    B = lambda n: Image.open(A("wine", "bottles", n + ".jpg")).convert("RGB")
    L = lambda n: Image.open(A("batch-2", f"wine-{n}.png")).convert("RGB").crop((0, 30, 400, 770))
    I, C, S = "CormorantGaramond-Italic", "Cinzel", "CormorantGaramond"
    out = {"house": wrap(B("house-sangiovese"), lettered((200, 180), "#ecdfc2", "#3a1a16", "#9a4a2c", [("Rosso", I, 44, .3, "ink"), ("della Casa", I, 36, .54, "ink"), ("ROSSO DA TAVOLA", C, 13, .8, "gold")]), (300, 466, 502, 649)),
         "pinot": B("house-pinot-grigio"), "sangio": B("chianti-classico"), "nebb": B("nebbiolo-single-vineyard"), "amber": B("georgian-amber"),
        "monte": wrap(B("barossa-shiraz"), L("piega-del-sasso"), (299, 440, 502, 770)),
        "verm": wrap(B("margaret-river-chardonnay"), L("sarta-del-vento"), (287, 520, 513, 868)),
        "pros": wrap(B("prosecco"), lettered((260, 240), "#efe6cf", "#3c4a2c", "#c08a2e", [("Fiore di Campo", I, 38, .56, "ink"), ("PROSECCO", C, 19, .72, "gold")], flower, False), (270, 606, 531, 846), True),
        "spark": wrap(B("prosecco"), lettered((260, 240), "#17140f", "#f1e3bd", "#d6ab58", [("Bollicine Alte", I, 38, .56, "ink"), ("METODO CLASSICO", C, 15, .72, "gold")], bubbles, False), (270, 606, 531, 846), True),
        "lupi": wrap(B("barolo-reserve"), lettered((212, 270), "#e9dcc0", "#2c2320", "#a4702c", [("Collina", I, 42, .64, "ink"), ("dei Lupi", I, 42, .76, "ink"), ("2016", C, 19, .89, "gold")], hills), (292, 486, 506, 755)),
        "moscato": wrap(B("dessert-vin-santo"), lettered((140, 240), "#f4e7c4", "#6b3d12", "#d0912c", [("Moscato", I, 34, .62, "ink"), ("d'Oro", I, 34, .75, "ink"), ("DOLCE", C, 14, .89, "gold")], sun), (332, 526, 471, 767))}
    for k, im in out.items():
        save(im.resize((480, 600), Image.LANCZOS), "wine", "list", f"b-{k}.webp", q=78)
        save(im.crop((240, 30, 560, 950)).resize((144, 414), Image.LANCZOS), "wine", "list", f"s-{k}.webp", q=76)


# ---------- staff ----------
def staff():
    yy, xx = np.mgrid[0:320, 0:320] / 319 * 2 - 1
    fall = np.clip(1.12 - .55 * np.hypot(xx * .9, yy * .8 + .12) ** 1.7, .25, 1)[..., None]
    warm = np.array([1, .9, .76], np.float32)
    for f in os.listdir(A("staff", "web")):
        n = f[:-5]
        if not f.endswith(".webp") or n.startswith("mood") or n in ("blake", "blake-hero", "frank", "manager"): continue
        if n.startswith("r-"):  # shot on pale grey: bring the backdrop down to the brown of the others
            im = np.asarray(Image.open(A("staff", "roster", n[2:] + ".jpg")).convert("RGB").resize((320, 320), Image.LANCZOS), np.float32)
            bg = np.median(np.concatenate([im[:40, :50].reshape(-1, 3), im[:40, -50:].reshape(-1, 3)]), 0)
            tone = np.abs(im / im.sum(-1, keepdims=True) - bg / bg.sum()).max(-1); lum = im.mean(-1) / bg.mean()
            soft = np.asarray(Image.fromarray(im.astype("uint8")).filter(ImageFilter.GaussianBlur(1)).convert("L"), np.float32); gy, gx = np.gradient(soft)
            m = Image.fromarray((((tone > .03) | (lum > 1.22) | (lum < .42) | (np.hypot(gx, gy) > 5)) * 255).astype("uint8"))
            # only backdrop that joins up with the frame's edge is backdrop: a pale shirt or grey hair is left alone
            seed = m.filter(ImageFilter.MaxFilter(3))
            for x, y in [(x, y) for y in range(2, 200, 6) for x in (2, 317)] + [(x, 2) for x in range(2, 318, 6)] + [(x, y) for x in (228, 236, 250) for y in range(60, 135, 8)]:
                if seed.getpixel((x, y)) == 0: ImageDraw.floodfill(seed, (x, y), 128)
            keep = Image.fromarray(((np.asarray(seed) != 128) * 255).astype("uint8")).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.MinFilter(5))
            ImageDraw.floodfill(keep, (160, 230), 200); keep = keep.point(lambda v: 255 if v == 200 else 0).filter(ImageFilter.GaussianBlur(1.4))  # one person, no stray patches
            k = np.asarray(keep, np.float32) / 255
            # the rim of hair and shoulders still has backdrop showing through it: fade what matches the backdrop's grey
            band = np.asarray(Image.fromarray(((k < .5) * 255).astype("uint8")).filter(ImageFilter.MaxFilter(17)).filter(ImageFilter.GaussianBlur(3)), np.float32) / 255
            like = np.clip(1.6 - tone / .02, 0, 1) * np.clip((lum - .3) / .3, 0, 1) * np.clip((1.14 - lum) / .06, 0, 1)
            k = np.minimum(k, 1 - like * band)[..., None]
            glow = np.clip(1 - np.hypot(xx - .1, yy + .1) * .75, 0, 1)[..., None]
            back = np.array([26, 18, 13], np.float32) + glow * np.array([64, 40, 22], np.float32)
            if n == "r-sous-chef": k[55:155, 226:275] = 0  # his shadow on the wall
            im = im * k * .93 + back * (1 - k)
        else:
            src = A("staff", n + ".png")
            if not os.path.exists(src): src = A("staff", "staff-" + n + ".png")
            p = Image.open(src).convert("RGBA").resize((320, 320), Image.LANCZOS)
            glow = np.clip(1 - np.hypot(xx - .1, yy + .1) * .75, 0, 1)[..., None]
            back = Image.fromarray((np.array([26, 18, 13]) + glow * np.array([64, 40, 22])).astype("uint8")); back.paste(p, (0, 0), p)
            im = np.asarray(back, np.float32)
        save(Image.fromarray((im * fall * warm).clip(0, 255).astype("uint8")), "staff", "card", n + ".webp", q=78)


# ---------- decor ----------
def decor():
    def cut(src, box, name):
        im = Image.open(A(*src)).convert("RGB"); W, H = im.size
        save(ImageOps.fit(im.crop((int(box[0] * W), int(box[1] * H), int(box[2] * W), int(box[3] * H))), (480, 300), Image.LANCZOS), "decor", "web", name + ".webp", q=78)
    cut(("tutorial", "tab-decor.png"), (.1, 0, .95, .53), "light")
    cut(("away", "away-function.jpg"), (0, .3, .5, 1), "furn")
    cut(("away", "away-function.jpg"), (.02, 0, .4, .42), "art")
    cut(("away", "away-function.jpg"), (.72, .02, 1, .5), "plants")
    for src, n in ((("concepts", "dining-room-miniature.png"), "pronto-room"), (("batch-2", "il-margine-dining.png"), "margine-room")):
        save(ImageOps.fit(Image.open(A(*src)).convert("RGB"), (1360, 768), Image.LANCZOS), "epic", "web", n + ".webp", q=76)


if __name__ == "__main__":
    for f in (plates, wines, staff, decor):
        if len(sys.argv) < 3 or f.__name__ in sys.argv[2:]: f()

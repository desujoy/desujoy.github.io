#!/usr/bin/env python3
"""Builds the self-hosted map banners in public/map/ from OpenStreetMap tiles.

Run once (or when the coordinates change):  python3 scripts/build-map.py [near|far|india|all]
  near = zoom 11 banner, far = zoom 8 (Bengal region), india = zoom 4 (all of India).
  The three layers feed the zoom-in intro (India -> Bengal -> Kolkata).
Fetches ~15 tiles one time (within the OSM tile usage policy for light use) and derives the
dark variant by inverting the light one. Attribution is shown on the site:
(c) OpenStreetMap contributors.
"""
import io, math, pathlib, urllib.request
from PIL import Image, ImageEnhance, ImageOps

import sys

LAT, LNG = 22.65, 88.34             # keep in sync with src/data/profile.ts (city level)
W, H = 1440, 400                    # 2x pixels of a 720x200 css banner (far/india layers)
T = 256                             # OSM tile size
OUT = pathlib.Path(__file__).resolve().parent.parent / "public" / "map"

def tile(z, tx, ty):
    url = f"https://tile.openstreetmap.org/{z}/{tx}/{ty}.png"
    req = urllib.request.Request(url, headers={"User-Agent": "portfolio-map-build/1.0 (one-off static build)"})
    img = Image.open(io.BytesIO(urllib.request.urlopen(req, timeout=20).read()))
    if img.size != (T, T):
        raise SystemExit(f"unexpected tile size {img.size} for {url}")
    return img.convert("RGB")

def build(z, name, quality, dark_color=0.9, W=W, H=H):
    n = 2 ** z
    x = (LNG + 180) / 360 * n
    y = (1 - math.asinh(math.tan(math.radians(LAT))) / math.pi) / 2 * n
    px, py = x * T, y * T
    left, top = round(px - W / 2), round(py - H / 2)
    x0, x1 = left // T, (left + W - 1) // T
    y0, y1 = top // T, (top + H - 1) // T
    canvas = Image.new("RGB", ((x1 - x0 + 1) * T, (y1 - y0 + 1) * T))
    for tx in range(x0, x1 + 1):
        for ty in range(y0, y1 + 1):
            canvas.paste(tile(z, tx, ty), ((tx - x0) * T, (ty - y0) * T))
    ox, oy = left - x0 * T, top - y0 * T
    light = canvas.crop((ox, oy, ox + W, oy + H))
    dark = ImageEnhance.Brightness(ImageOps.invert(light)).enhance(1.05)
    dark = ImageEnhance.Color(dark).enhance(dark_color)
    OUT.mkdir(parents=True, exist_ok=True)
    light.save(OUT / f"{name}-light.webp", quality=quality, method=6)
    dark.save(OUT / f"{name}-dark.webp", quality=quality, method=6)
    print("wrote", name)

which = sys.argv[1] if len(sys.argv) > 1 else "all"
if which in ("near", "all"):
    build(11, "kolkata", 70, W=2000, H=700)   # larger than the banner so it can be dragged
if which in ("far", "all"):
    build(8, "kolkata-far", 55, dark_color=0.45)   # zoom 8 is 8x wider than zoom 11
if which in ("india", "all"):
    build(4, "india", 50, dark_color=0.45)         # zoom 4 shows the whole subcontinent

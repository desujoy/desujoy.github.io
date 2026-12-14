#!/usr/bin/env python3
"""Builds the self-hosted map banners in public/map/ from OpenStreetMap tiles.

Run once (or when the coordinates change):  python3 scripts/build-map.py
Fetches ~15 tiles one time (within the OSM tile usage policy for light use) and derives the
dark variant by inverting the light one. Attribution is shown on the site:
(c) OpenStreetMap contributors.
"""
import io, math, pathlib, urllib.request
from PIL import Image, ImageEnhance, ImageOps

LAT, LNG, Z = 22.57, 88.36, 11      # keep in sync with src/data/profile.ts (city level)
W, H = 1440, 400                    # 2x pixels of a 720x200 css banner
T = 256                             # OSM tile size
OUT = pathlib.Path(__file__).resolve().parent.parent / "public" / "map"

n = 2 ** Z
x = (LNG + 180) / 360 * n
y = (1 - math.asinh(math.tan(math.radians(LAT))) / math.pi) / 2 * n
px, py = x * T, y * T
left, top = round(px - W / 2), round(py - H / 2)

def tile(tx, ty):
    url = f"https://tile.openstreetmap.org/{Z}/{tx}/{ty}.png"
    req = urllib.request.Request(url, headers={"User-Agent": "portfolio-map-build/1.0 (one-off static build)"})
    img = Image.open(io.BytesIO(urllib.request.urlopen(req, timeout=20).read()))
    if img.size != (T, T):
        raise SystemExit(f"unexpected tile size {img.size} for {url}")
    return img.convert("RGB")

x0, x1 = left // T, (left + W - 1) // T
y0, y1 = top // T, (top + H - 1) // T
canvas = Image.new("RGB", ((x1 - x0 + 1) * T, (y1 - y0 + 1) * T))
for tx in range(x0, x1 + 1):
    for ty in range(y0, y1 + 1):
        canvas.paste(tile(tx, ty), ((tx - x0) * T, (ty - y0) * T))
ox, oy = left - x0 * T, top - y0 * T
light = canvas.crop((ox, oy, ox + W, oy + H))
dark = ImageEnhance.Brightness(ImageOps.invert(light)).enhance(1.05)
dark = ImageEnhance.Color(dark).enhance(0.9)

OUT.mkdir(parents=True, exist_ok=True)
light.save(OUT / "kolkata-light.webp", quality=78, method=6)
dark.save(OUT / "kolkata-dark.webp", quality=78, method=6)
print("wrote", OUT)

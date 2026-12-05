"""Rebuild predator-subsystem-map.gif from the SVG: a still frame, then six sections highlighted in reading order.

Each highlight brightens the card borders inside the same region the previous animation used, fades in and out
over seven frames, and keeps every label visible. Timing matches the previous GIF.
"""
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image

SVG = Path(sys.argv[1])
OUT = Path(sys.argv[2])
TMP = Path("/tmp/mapgif")
TMP.mkdir(exist_ok=True)
RENDER = Path(__file__).with_name("render_svg.py")

# (y_min, y_max, x_max, colour): the regions the previous GIF highlighted, in its order.
SECTIONS = [(170, 280, 1080, "#70dfff"), (318, 450, 1080, "#89aaff"), (588, 702, 1080, "#beaaff"),
            (716, 822, 715, "#beaaff"), (968, 1092, 1080, "#69e3c0"), (1135, 1262, 800, "#ffc680")]
ALPHAS = [0.45, 0.8, 1, 1, 1, 0.8, 0.45]

svg = SVG.read_text()
nodes = [(int(x), int(y), int(w)) for x, w, y in
         re.findall(r'<g class="node" data-x="(\d+)" data-width="(\d+)" data-y="(\d+)"', svg)]


def render(css: str, name: str) -> Image.Image:
    out = TMP / name
    subprocess.run([sys.executable, str(RENDER), str(SVG), str(out), css], check=True)
    return Image.open(out).convert("RGB")


base = render("", "base.png")
frames, durations = [base], [500]
for i, (y0, y1, xmax, colour) in enumerate(SECTIONS):
    picks = [n for n in nodes if y0 <= n[1] <= y1 and n[0] + n[2] <= xmax]
    sel = ",".join(f'g.node[data-x="{x}"][data-y="{y}"] > rect:first-child' for x, y, _ in picks)
    lit = render(f"{sel}{{stroke:{colour};stroke-width:2.6px}}", f"lit{i}.png")
    for j, a in enumerate(ALPHAS):
        frames.append(Image.blend(base, lit, a))
        durations.append(180 if j == 3 else 90)
frames.append(base)
durations.append(1800)
# One palette for every frame, built from the still frame and every highlight state, so unchanged pixels stay
# byte-identical between frames and the colours of every section survive.
lits = [Image.open(TMP / f"lit{i}.png").convert("RGB") for i in range(len(SECTIONS))]
sheet = Image.new("RGB", (base.width, base.height * (1 + len(lits))))
for k, im in enumerate([base, *lits]):
    sheet.paste(im, (0, base.height * k))
pal = sheet.quantize(colors=256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
q = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in frames]
q[0].save(OUT, save_all=True, append_images=q[1:], duration=durations, loop=0, optimize=True, disposal=1)
print(OUT, len(frames), "frames", OUT.stat().st_size, "bytes")

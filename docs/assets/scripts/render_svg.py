"""Render an SVG file to PNG at its own size with headless Chromium. Usage: render_svg.py in.svg out.png [css]"""
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

svg = Path(sys.argv[1]).read_text()
css = sys.argv[3] if len(sys.argv) > 3 else ""
if css:
    svg = svg.replace("</svg>", f"<style>{css}</style></svg>", 1) if svg.rstrip().endswith("</svg>") else svg
import re
w = int(float(re.search(r'width="([\d.]+)"', svg).group(1)))
h = int(float(re.search(r'height="([\d.]+)"', svg).group(1)))
html = f"<html><body style='margin:0;background:#0c1b2c'>{svg}</body></html>"
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": w, "height": h}, device_scale_factor=1)
    pg.set_content(html)
    pg.screenshot(path=sys.argv[2], clip={"x": 0, "y": 0, "width": w, "height": h})
    b.close()

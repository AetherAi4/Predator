#!/usr/bin/env python3
"""Render blu4-suite.gif from the captured output in ./transcript.

Every terminal line in the GIF is a line from those files, in order. The renderer only shortens 64-hex digests
to their first 12 characters and ends a line that is wider than the window with an ellipsis. Commands are the
commands that produced the files, with local directories written relative to the run.

    python3 render_gif.py            # writes blu4-suite.gif next to this file (needs Pillow, gifsicle optional)
"""
from __future__ import annotations

import re
import shutil
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

HERE = Path(__file__).resolve().parent
T = HERE / "transcript"
OUT = HERE / "blu4-suite.gif"

W, H = 960, 600
BG, WIN, EDGE, BAR = "#08111f", "#0d1a2d", "#22385a", "#0a1526"
TEXT, DIM, ACCENT = "#d9e4f2", "#7f93ad", "#8ec5ff"
OK, WARN, BAD, PROMPT = "#69e3c0", "#ffc680", "#ff8a8a", "#8ec5ff"
MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
SANS = "/usr/share/fonts/opentype/inter/Inter-Regular.otf"
SANS_B = "/usr/share/fonts/opentype/inter/Inter-SemiBold.otf"
SANS_XB = "/usr/share/fonts/opentype/inter/Inter-Bold.otf"
mono = ImageFont.truetype(MONO, 14)
sans = ImageFont.truetype(SANS, 15)
sans_b = ImageFont.truetype(SANS_B, 15)
chip = ImageFont.truetype(SANS_B, 12)
big = ImageFont.truetype(SANS_XB, 30)
small = ImageFont.truetype(SANS, 13)

X0, Y_BODY, LINE_H = 30, 114, 19
CHAR_W = mono.getlength("M")
COLS = int((W - 2 * X0) // CHAR_W)
ROWS = int((H - 24 - Y_BODY) // LINE_H)

DIGEST = re.compile(r"sha256:([0-9a-f]{8})[0-9a-f]{56}")


def clean(line: str) -> str:
    return DIGEST.sub(lambda m: f"sha256:{m.group(1)}…", line.rstrip("\n"))


def flow(segments: list[tuple[str, str]], first: int, indent: int) -> list[list[tuple[str, str]]]:
    """Break coloured text into screen rows, at a space where one is near the edge."""
    chars = [(ch, c) for text, c in segments for ch in text]
    rows, width = [], first
    while chars:
        if len(chars) <= width:
            cut = len(chars)
        else:
            space = max((k for k in range(width - 18, width) if chars[k][0] == " "), default=None)
            cut = space + 1 if space is not None else width
        piece, chars = chars[:cut], chars[cut:]
        row: list[tuple[str, str]] = [] if not rows else [(" " * indent, DIM)]
        for ch, c in piece:
            if row and row[-1][1] == c:
                row[-1] = (row[-1][0] + ch, c)
            else:
                row.append((ch, c))
        rows.append(row)
        width = COLS - indent
    return rows or [[]]


def harness(start: str, stop: str | None, after: str | None = None) -> list[str]:
    lines = [x for x in (T / "harness.log").read_text().splitlines() if x.startswith("[lane28]")]
    a = 0 if after is None else next(k for k, x in enumerate(lines) if x.startswith(f"[lane28] {after}"))
    i = next(k for k, x in enumerate(lines) if k >= a and x.startswith(f"[lane28] {start}"))
    j = len(lines) if stop is None else next(k for k, x in enumerate(lines) if k > i and x.startswith(f"[lane28] {stop}"))
    return lines[i:j]


def read(name: str) -> list[str]:
    return (T / name).read_text().splitlines()


SCENES = [
    ("1 / 5 · Install and coverage",
     "Install the web pack. Edge, host and route sensors were all reporting 1.3 seconds later, and the endpoint "
     "check found the one route that changes state without a credential.",
     [("$", "python3 scripts/blu4_lane52_acceptance.py --rehearsal --dir suite"),
      *[("", x) for x in harness("start", "TRIGGER")]]),
    ("2 / 5 · A route fault",
     "Break the canary route. Edge and route sensors both fire, so the receiver holds and Scrambler moves "
     "traffic to safe mode. No request failed during the switch.",
     [*[("", x) for x in harness("TRIGGER", "canary_address_present")],
      ("$", "jq -c '.traffic.cutover_windows[0] | {direction, requests, ok, failed, retried}' suite/result.json"),
      ("", read("traffic.txt")[0])]),
    ("3 / 5 · Recovery and undo",
     "Clear the fault. Fresh evidence ends the hold, traffic moves back with no failed request, and undo "
     "leaves every file it touched byte-identical.",
     [*[("", x) for x in harness("canary_address_present", None, after="TRIGGER")],
      ("$", "jq -c '.traffic.cutover_windows[1] | {direction, requests, ok, failed, retried}' suite/result.json"),
      ("", read("traffic.txt")[1])]),
    ("4 / 5 · The read adapter, live",
     "New in Lane 71: a read-only snapshot of the receiver for the console. It read the run 139 times, and "
     "says plainly what it cannot confirm.",
     [("$", "jq -r -f overview.jq suite-read/last-reachable-snapshot.json"), *[("", x) for x in read("read.txt")],
      ("$", "jq -r .status_line suite-read/after-stop-snapshot.json    # receiver stopped"),
      *[("", x) for x in read("read-after.txt")],
      ("$", "jq -c '.metric_observation_to_snapshot_seconds | {n, median, max, refresh_ms}' suite-read.json"),
      *[("", x) for x in read("latency.txt")]]),
    ("5 / 5 · Check it yourself",
     "Anyone can verify the chain offline with the public verifier. Seven records pass in Python and in Node. "
     "Change one byte of the hold and it fails.",
     [("$", "predator-verify blu4 --trust trust.json chain/0*.json"), *[("", x) for x in read("verify-py.txt")],
      ("$", "node packages/predator-verify.mjs blu4 --trust trust.json chain/0*.json | tail -1"),
      ("", read("verify-node.txt")[-1]),
      ("$", "predator-verify blu4 --trust trust.json tampered/0*.json | tail -2   # one byte changed in 05-hold.json"),
      *[("", x) for x in read("verify-tampered.txt")[-2:]]]),
]

SUMMARY = [
    ("2.1 s", "from the route fault to safe mode"),
    ("0 of 803", "requests failed across both switches; 40 needed one retry"),
    ("7 of 7", "chain records pass, Python and Node"),
    ("89 of 89", "records the read adapter returned verify"),
    ("0.18 s", "median, new record to snapshot"),
    ("byte-identical", "NGINX files after undo"),
]
FOOTER = ("One rehearsal in a Linux development container, 5 Dec 2026. Real NGINX, the real Scrambler API and the "
          "web pack receiver; the route fault comes from an in-process stand-in. Not a production service.")


def colour(text: str, kind: str) -> list[tuple[str, str]]:
    if kind == "$":
        return [(text, TEXT)]
    if text.startswith("[lane28] "):
        rest = text[len("[lane28] "):]
        word, _, tail = rest.partition(" ")
        c = {"TRIGGER": WARN, "TRIGGER_CLEARED": OK, "TWO_PLANE_COVERAGE": OK, "safe_mode_entered": WARN,
             "recovered": OK}.get(word, ACCENT)
        if word == "receiver":
            c = WARN if "SWITCHED" in tail or "STAYED_SAFE" in tail else OK
        if word == "unauth_scan":
            c = WARN
        return [("[lane28] ", DIM), (word + " ", c), (tail, TEXT)]
    if " PASS | " in text:
        a, b = text.split(" PASS | ", 1)
        return [(a + " ", TEXT), ("PASS", OK), (" | " + b, DIM)]
    if " FAIL | " in text:
        a, b = text.split(" FAIL | ", 1)
        return [(a + " ", TEXT), ("FAIL", BAD), (" | " + b, BAD)]
    if text.startswith("Verdict PASS"):
        return [("Verdict PASS", OK), (text[len("Verdict PASS"):], DIM)]
    if text.startswith("Verdict FAIL"):
        return [(text, BAD)]
    if text.startswith(("Trusted", "Heads")):
        return [(text, DIM)]
    if text.startswith("[closed]"):
        return [("[closed]", OK), (text[len("[closed]"):], TEXT)]
    if text.startswith("Current status unknown"):
        return [(text, WARN)]
    for key in ("hold:", "preview:", "switch:", "switch back:"):
        if text.startswith(key):
            return [(key, ACCENT), (text[len(key):], TEXT)]
    return [(text, TEXT)]


def wrap(text: str, font, width: float) -> list[str]:
    out, cur = [], ""
    for w in text.split():
        t = (cur + " " + w).strip()
        if font.getlength(t) <= width:
            cur = t
        else:
            out.append(cur)
            cur = w
    return out + [cur] if cur else out


def window(d: ImageDraw.ImageDraw, label: str) -> None:
    d.rectangle((0, 0, W, H), fill=BG)
    d.rounded_rectangle((12, 12, W - 12, H - 12), 14, fill=WIN, outline=EDGE, width=1)
    d.rounded_rectangle((12, 12, W - 12, 46), 14, fill=BAR)
    d.rectangle((13, 32, W - 13, 46), fill=BAR)
    for k, c in enumerate(("#ff6b6b", "#ffc680", "#69e3c0")):
        d.ellipse((28 + k * 18, 23, 38 + k * 18, 33), fill=c)
    d.text((96, 22), "BLU4 web pack · one rehearsal run, captured output", font=chip, fill=DIM)
    tw = chip.getlength(label) + 22
    d.rounded_rectangle((W - 28 - tw, 20, W - 28, 38), 9, fill="#12304f", outline="#2c5788")
    d.text((W - 28 - tw + 11, 22), label, font=chip, fill=ACCENT)


def frame(label: str, caption: str, lines: list[tuple[str, str]], typing: str | None = None) -> Image.Image:
    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im)
    window(d, label)
    for k, row in enumerate(wrap(caption, sans_b, W - 2 * X0)[:2]):
        d.text((X0, 60 + k * 21), row, font=sans_b, fill="#f2f6fc")
    d.line((X0, 104, W - X0, 104), fill=EDGE)
    entries = list(lines) + ([("$", typing)] if typing is not None else [])
    screen: list[list[tuple[str, str]]] = []
    for kind, text in entries:
        segs = colour(clean(text), kind)
        if kind == "$":
            screen += [[("$ ", PROMPT), *r] if i == 0 else r for i, r in enumerate(flow(segs, COLS - 2, 4))]
        else:
            screen += flow(segs, COLS, 4)
    y = Y_BODY
    x = X0
    for row in screen[-ROWS:]:
        x = X0
        for seg, c in row:
            d.text((x, y), seg, font=mono, fill=c)
            x += mono.getlength(seg)
        y += LINE_H
    if typing is not None:
        d.rectangle((x + 1, y - LINE_H + 2, x + 8, y - 3), fill=PROMPT)
    return im


def summary() -> Image.Image:
    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im)
    window(d, "Measured in this run")
    d.text((X0, 62), "What this run showed", font=ImageFont.truetype(SANS_XB, 22), fill="#f2f6fc")
    cw, ch = (W - 2 * X0 - 24) / 3, 132
    for i, (num, label) in enumerate(SUMMARY):
        cx, cy = X0 + (i % 3) * (cw + 12), 108 + (i // 3) * (ch + 14)
        d.rounded_rectangle((cx, cy, cx + cw, cy + ch), 12, fill="#102238", outline=EDGE)
        d.rectangle((cx + 16, cy + 18, cx + 19, cy + 40), fill=OK if i != 4 else ACCENT)
        f = big if big.getlength(num) < cw - 40 else ImageFont.truetype(SANS_XB, 24)
        d.text((cx + 28, cy + 14), num, font=f, fill="#f2f6fc")
        for k, row in enumerate(wrap(label, sans, cw - 44)):
            d.text((cx + 28, cy + 62 + k * 20), row, font=sans, fill="#b9c8db")
    for k, row in enumerate(wrap(FOOTER, small, W - 2 * X0)):
        d.text((X0, 430 + k * 19), row, font=small, fill=DIM)
    d.text((X0, 478), "Not shown: an enrolled host, a production service, or a rule promoted to hold on real traffic.",
           font=small, fill=DIM)
    d.text((X0, 530), "Records, verifier and transcript: github.com/AetherAi4/Predator", font=sans_b, fill=ACCENT)
    return im


def build() -> tuple[list[Image.Image], list[int]]:
    # Open on the results card, so a paused GIF (reduced motion) still says what the run showed.
    frames, durs = [summary()], [3500]
    for label, caption, script in SCENES:
        done: list[tuple[str, str]] = []
        frames.append(frame(label, caption, done))
        durs.append(1400)
        for kind, text in script:
            if kind == "$":
                for n in range(0, len(text) + 1, 7):
                    frames.append(frame(label, caption, done, typing=text[:n]))
                    durs.append(40)
                frames.append(frame(label, caption, done, typing=text))
                durs.append(350)
            done.append((kind, text))
            if kind != "$":
                frames.append(frame(label, caption, done))
                durs.append(110)
        durs[-1] = 3400
    frames.append(summary())
    durs.append(6500)
    return frames, durs


def main() -> None:
    frames, durs = build()
    ends = [k for k, d in enumerate(durs) if d >= 3000]
    sheet = Image.new("RGB", (W, H * len(ends)))
    for k, i in enumerate(ends):
        sheet.paste(frames[i], (0, H * k))
    pal = sheet.quantize(colors=192, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    q = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in frames]
    q[0].save(OUT, save_all=True, append_images=q[1:], duration=durs, loop=0, optimize=True, disposal=1)
    if shutil.which("gifsicle"):
        subprocess.run(["gifsicle", "-O3", "--batch", str(OUT)], check=True)
    print(OUT, len(frames), "frames", OUT.stat().st_size, "bytes", sum(durs) / 1000, "s")


if __name__ == "__main__":
    main()

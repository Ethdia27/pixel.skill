#!/usr/bin/env python3
"""Build a pixel webfont from ASCII glyphs.

    python build_font.py ../assets/src/px-text.txt out.woff2 --name "PX Text"

Source format: one glyph per line, the character (or U+XXXX), a space, then rows
from the top down separated by "/". The first --rows rows sit on the baseline;
rows after that hang below it. "#" is ink.

Every font is built on a 10-cell em, so the sizing rule in CSS never changes:
font-size = 10 x (size of one cell in px). 20px means 2px cells, 30px means 3px.

Options: --bold smears each glyph one cell to the right. --outline hollows the
glyphs at half-cell resolution (use it on fonts with 3-cell stems). --caps maps
lowercase to capitals. Needs: pip install fonttools brotli
"""
import argparse
import unicodedata
from pathlib import Path

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

CELL = 100
EM = 10 * CELL

# Marks are drawn once per width class and centred over the base letter.
MARKS = {
    "\u0300": ["##.", ".##"], "\u0301": [".##", "##."], "\u0302": [".#.", "#.#"],
    "\u0303": [".#.#", "#.#."], "\u0308": ["#.#"], "\u030a": [".#.", "#.#", ".#."],
    "\u030c": ["#.#", ".#."], "\u0304": ["###"], "\u0306": ["#.#", ".#."],
    "\u0307": ["#"], "\u030b": [".#.#", "#.#."],
    "\u0327": [".#.", "##."], "\u0328": ["#.", "##"], "\u0326": [".#", "#."],
}
ACCENTED = (
    "ÀÁÂÃÄÅÇÈÉÊËÌÍÎÏÑÒÓÔÕÖÙÚÛÜÝàáâãäåçèéêëìíîïñòóôõöùúûüýÿ"
    "ĀāĂăĄąĆćČčĎĒēĖėĘęĚěĞğĪīİŃńŇňŌōŐőŘřŚśŞşŠšŪūŮůŰűŸŹźŻżŽžȘșȚțŢţĹĺĽľŔŕŤťĎďŨũĨĩŶŷŸĮįŲųĢģĶķĻļŅņ"
)


def read(path):
    glyphs = {}
    for n, line in enumerate(Path(path).read_text(encoding="utf8").splitlines(), 1):
        if not line.strip() or line.startswith("# ") and not set(line[2:]) <= set("#./"):
            continue
        key, _, art = line.partition(" ")
        rows = art.strip().split("/")
        if len({len(r) for r in rows}) != 1 or set(art.strip()) - set("#./"):
            raise SystemExit(f"{path}:{n}: rows of {key!r} are uneven or contain something other than # and .")
        glyphs[chr(int(key[2:], 16)) if key.startswith("U+") else key] = rows
    return glyphs


def cells(rows, height):
    """Rows -> set of (x, y) with y counted up from the baseline."""
    return {(x, height - 1 - y) for y, row in enumerate(rows) for x, c in enumerate(row) if c == "#"}


def compose(base, mark, width, big):
    """Add a mark above or below a letter; big doubles the mark for heavy fonts."""
    k = 2 if big else 1
    art = [[c for c in row for _ in range(k)] for row in MARKS[mark] for _ in range(k)]
    x0 = (width - len(art[0])) // 2
    if mark in "\u0326\u0327\u0328":
        return base | {(x0 + x, -1 - y) for y, r in enumerate(art) for x, c in enumerate(r) if c == "#"}
    top = max(y for _, y in base) + 1 + len(art)
    return base | {(x0 + x, top - y) for y, r in enumerate(art) for x, c in enumerate(r) if c == "#"}


def hollow(ink):
    fine = {(2 * x + i, 2 * y + j) for x, y in ink for i in (0, 1) for j in (0, 1)}
    around = [(i, j) for i in (-1, 0, 1) for j in (-1, 0, 1)]
    return {(x, y) for x, y in fine if any((x + i, y + j) not in fine for i, j in around)}


def trace(ink):
    """Merge cells into closed outlines, so no seams can show between them."""
    edges = {}
    def add(a, b): edges.setdefault(a, []).append(b)
    for x, y in ink:  # clockwise, ink on the right
        if (x - 1, y) not in ink: add((x, y), (x, y + 1))
        if (x, y + 1) not in ink: add((x, y + 1), (x + 1, y + 1))
        if (x + 1, y) not in ink: add((x + 1, y + 1), (x + 1, y))
        if (x, y - 1) not in ink: add((x + 1, y), (x, y))
    loops = []
    while edges:
        start = min(edges)
        here, prev, loop = start, None, []
        while True:
            nexts = edges[here]
            if len(nexts) > 1 and prev:  # touching corners: turn right, keep shapes apart
                dx, dy = here[0] - prev[0], here[1] - prev[1]
                nexts.sort(key=lambda n: (n[0] - here[0], n[1] - here[1]) != (dy, -dx))
            nxt = nexts.pop(0)
            if not nexts: del edges[here]
            loop.append(here)
            prev, here = here, nxt
            if here == start: break
        n = len(loop)
        loops.append([p for i, p in enumerate(loop)
                      if (p[0] - loop[i - 1][0], p[1] - loop[i - 1][1]) != (loop[(i + 1) % n][0] - p[0], loop[(i + 1) % n][1] - p[1])])
    return loops


def build(src, out, name, rows=7, bold=False, outline=False, caps=False, space=3):
    art = read(src)
    big = rows > 8
    glyphs = {}
    for ch, r in art.items():
        ink, width = cells(r, rows), len(r[0])
        glyphs[ch] = (ink, width)
    for ch in ACCENTED:
        d = unicodedata.normalize("NFD", ch)
        base = {"i": "\u0131"}.get(d[0], d[0]) if len(d) == 2 and d[1] not in "\u0326\u0327\u0328" else d[0]
        if len(d) == 2 and base in glyphs:
            ink, width = glyphs[base]
            mark = MARKS[d[1]]
            need = len(mark[0]) * (2 if big else 1)
            shift = max(0, (need - width + 1) // 2)
            ink = {(x + shift, y) for x, y in ink}
            glyphs[ch] = (compose(ink, d[1], width + 2 * shift, big), width + 2 * shift)
    if caps:
        for ch in list(glyphs):
            if ch.isupper() and len(ch.lower()) == 1:
                glyphs.setdefault(ch.lower(), glyphs[ch])
        if "I" in glyphs: glyphs["\u0131"] = glyphs["I"]
    if bold:
        # Letters with one-cell counters would clog when smeared, so they grow wider.
        wide = {}
        for ch, (ink, width) in glyphs.items():
            if ch in "mwMW@%#*&":
                ink = {(x + sum(1 for c in (1, 3) if x > c), y) for x, y in ink} | {(x + sum(1 for c in (1, 3) if x > c) - 1, y) for x, y in ink if x in (2, 4) and (x - 1, y) in ink}
                width = max(x for x, _ in ink) + 1
            wide[ch] = (ink | {(x + 1, y) for x, y in ink}, width + 1)
        glyphs = wide
    unit = CELL
    if outline:
        glyphs = {ch: (hollow(ink), width) for ch, (ink, width) in glyphs.items()}
        unit = CELL // 2

    order, cmap, outlines, metrics = [".notdef", "space"], {32: "space", 160: "space"}, {}, {}
    empty = TTGlyphPen(None).glyph()
    outlines[".notdef"] = outlines["space"] = empty
    metrics[".notdef"] = metrics["space"] = (space * CELL, 0)
    for ch, (ink, width) in sorted(glyphs.items()):
        gid = f"uni{ord(ch):04X}"
        pen = TTGlyphPen(None)
        for loop in trace(ink):
            pen.moveTo((loop[0][0] * unit, loop[0][1] * unit))
            for x, y in loop[1:]: pen.lineTo((x * unit, y * unit))
            pen.closePath()
        order.append(gid)
        cmap[ord(ch)] = gid
        outlines[gid] = pen.glyph()
        metrics[gid] = ((width + 1) * CELL, min(x for x, _ in ink) * unit)

    # Whole-cell metrics keep every line box, and so every baseline, on the grid.
    ascent, descent = (13, 3) if big else (9, 3)
    fb = FontBuilder(EM, isTTF=True)
    fb.setupGlyphOrder(order)
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(outlines)
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=ascent * CELL, descent=-descent * CELL)
    fb.setupNameTable({"familyName": name, "styleName": "Bold" if bold else "Regular", "psName": name.replace(" ", "") + ("-Bold" if bold else "-Regular"), "version": "Version 1.000", "licenseDescription": "MIT"})
    fb.setupOS2(version=4, sTypoAscender=ascent * CELL, sTypoDescender=-descent * CELL, sTypoLineGap=0, usWinAscent=ascent * CELL, usWinDescent=descent * CELL,
                sxHeight=(rows if caps else 5) * CELL, sCapHeight=rows * CELL, usWeightClass=700 if bold else 400, fsSelection=0x80 | (0x20 if bold else 0x40))
    fb.setupPost(isFixedPitch=0)
    fb.font["head"].macStyle = 1 if bold else 0
    if str(out).endswith(".woff2"): fb.font.flavor = "woff2"
    Path(out).parent.mkdir(parents=True, exist_ok=True)
    fb.save(out)
    print(f"{out}: {len(cmap)} characters, {Path(out).stat().st_size} bytes")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("src"); p.add_argument("out")
    p.add_argument("--name", default="My Pixel Font")
    p.add_argument("--rows", type=int, default=7, help="rows above the baseline (cap height)")
    p.add_argument("--space", type=int, default=3, help="width of a space in cells")
    for flag in ("bold", "outline", "caps"): p.add_argument(f"--{flag}", action="store_true")
    build(**vars(p.parse_args()))

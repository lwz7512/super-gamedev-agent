"""Studio dashboard icon: the pane in miniature, pixel art in the site's palette.

Drawn on a 64x64 grid, scaled x16 (nearest) to 1024x1024, rounded corners.
Usage: python3 tools/studio-dashboard-icon.py tools/studio-dashboard/.claude-plugin/icon.png
"""
import sys
from PIL import Image, ImageDraw

G = 64
img = Image.new("RGBA", (G, G))
d = ImageDraw.Draw(img)

def lerp(a, b, t):
    return tuple(round(x + (y - x) * t) for x, y in zip(a, b))

def hexc(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

# Night-sky backdrop, as the site banner (banded, so it stays pixel art).
top, mid, bot = hexc("#110f26"), hexc("#1d1742"), hexc("#2e1a45")
for y in range(G):
    t = y / (G - 1)
    c = lerp(top, mid, t / 0.6) if t < 0.6 else lerp(mid, bot, (t - 0.6) / 0.4)
    band = (y // 4) * 4 / (G - 1)
    c = lerp(top, mid, band / 0.6) if band < 0.6 else lerp(mid, bot, (band - 0.6) / 0.4)
    d.line([(0, y), (G - 1, y)], fill=c + (255,))
for x, y in [(5, 4), (58, 7), (3, 30), (60, 41), (9, 60), (55, 59)]:
    d.point((x, y), fill=(255, 255, 255, 150))

# The pane: a panel with an accent border.
d.rectangle([6, 6, 57, 57], fill=hexc("#17142f") + (255,), outline=hexc("#7c5cff") + (255,))

# Title banner: rounded frame in amber, sparkles either side of a title bar.
amber, cream = hexc("#ffb547"), hexc("#ffe9b0")
d.rounded_rectangle([10, 10, 53, 18], radius=2, outline=amber + (255,))
for cx in (14, 49):
    d.point([(cx, 12), (cx, 13), (cx, 15), (cx, 16), (cx - 2, 14), (cx - 1, 14), (cx, 14),
             (cx + 1, 14), (cx + 2, 14)], fill=amber + (255,))
    d.point([(cx - 1, 13), (cx + 1, 13), (cx - 1, 15), (cx + 1, 15)], fill=cream + (255,))
d.rectangle([19, 13, 44, 15], fill=cream + (255,))

# Phase row: seven chips, three done, the current one a bright green block.
done, now, later = hexc("#3f8f6c"), hexc("#5fd49c"), hexc("#3a3366")
x = 10
for i in range(7):
    if i == 3:
        d.rectangle([x - 1, 22, x + 5, 28], fill=now + (255,))
        d.rectangle([x + 1, 24, x + 3, 26], fill=hexc("#b8f5d6") + (255,))
    else:
        d.rectangle([x, 23, x + 4, 27], fill=(done if i < 3 else later) + (255,))
    x += 6 + (1 if i == 2 else 0) + (1 if i == 3 else 0)

# Context bar: filled part amber to pink, the rest dark, a cream figure on top.
pink, track = hexc("#ff6b8b"), hexc("#2a2550")
d.rectangle([10, 33, 53, 38], fill=track + (255,))
for xx in range(10, 32):
    d.line([(xx, 33), (xx, 38)], fill=lerp(amber, pink, (xx - 10) / 21) + (255,))
d.rectangle([28, 35, 36, 36], fill=cream + (255,))

# Statistics rows: dim label, brighter value.
for y, w in [(42, 30), (45, 22), (48, 34)]:
    d.rectangle([10, y, 15, y + 1], fill=hexc("#5a5385") + (255,))
    d.rectangle([18, y, 18 + w, y + 1], fill=hexc("#b9b2e6") + (255,))

# Status line: divider, a green dot and the running job.
d.line([(10, 51), (53, 51)], fill=hexc("#3a3366") + (255,))
d.rectangle([10, 53, 11, 54], fill=now + (255,))
d.rectangle([14, 53, 21, 54], fill=hexc("#d99cf0") + (255,))
d.rectangle([24, 53, 40, 54], fill=hexc("#e9e6ff") + (255,))

big = img.resize((1024, 1024), Image.NEAREST)
mask = Image.new("L", big.size, 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, 1023, 1023], radius=176, fill=255)
big.putalpha(mask)
big.save(sys.argv[1], optimize=True)
print(sys.argv[1], big.size)

"""Draws the app icons and opening screens from the site's approved map shapes. Needs Pillow. Run only when the icon changes."""
import json, math
from pathlib import Path
from PIL import Image, ImageDraw

APP = Path(__file__).resolve().parent.parent
G = json.loads((APP.parent / 'tools/approved-geometry.json').read_text())
RES = APP / 'android/app/src/main/res'
IOS = APP / 'ios/App/App/Assets.xcassets'
GREEN, MINT, LINE = (11, 59, 46), (151, 238, 192), (11, 59, 46)
shapes = [*G['provinces'].values(), G['iok']]
K = math.cos(math.radians(30.5))
xs = [p[0] * K for s in shapes for p in s]; ys = [-p[1] for s in shapes for p in s]
W, H = max(xs) - min(xs), max(ys) - min(ys)

def draw(size, frac, bg=None, circle=False):
    """The map, `frac` of the picture wide, centred; drawn large and shrunk for smooth edges."""
    n = 4 if size <= 1024 else 1
    big = size * n
    im = Image.new('RGBA', (big, big), (bg + (255,)) if bg and not circle else (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    if circle: d.ellipse((0, 0, big - 1, big - 1), fill=bg + (255,))
    k = big * frac / max(W, H)
    at = lambda p: ((p[0] * K - min(xs) - W / 2) * k + big / 2, (-p[1] - min(ys) - H / 2) * k + big / 2)
    for s in shapes: d.polygon([at(p) for p in s], fill=MINT)
    w = max(1, round(big * frac * .009))
    for s in shapes: d.line([at(p) for p in [*s, s[0]]], fill=LINE, width=w, joint='curve')
    return im.resize((size, size), Image.LANCZOS) if n > 1 else im

for name, s in dict(mdpi=1, hdpi=1.5, xhdpi=2, xxhdpi=3, xxxhdpi=4).items():
    d = RES / f'mipmap-{name}'
    draw(int(108 * s), .56).save(d / 'ic_launcher_foreground.png')   # the safe zone of an adaptive icon is the middle 61%
    draw(int(48 * s), .8, GREEN).save(d / 'ic_launcher.png')
    draw(int(48 * s), .7, GREEN, True).save(d / 'ic_launcher_round.png')
draw(1024, .8, GREEN).convert('RGB').save(IOS / 'AppIcon.appiconset/AppIcon-512@2x.png')
splash = draw(2732, .16, GREEN).convert('RGB')
for n in ('', '-1', '-2'): splash.save(IOS / f'Splash.imageset/splash-2732x2732{n}.png')
(APP / 'store').mkdir(exist_ok=True)
draw(512, .8, GREEN).save(APP / 'store/play-icon-512.png')

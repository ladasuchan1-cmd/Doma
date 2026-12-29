"""Oprava jednoho místa na malbě: z upravené verze se vezme jen kousek a vloží se do první, čistší.
   Každá další úprava celé strany totiž o něco zhrubne barvy. Barvy na okraji vloženého kousku se srovnají samy.

   from spoj import nacti, uloz, spoj, posun, posunuto
   a, b = nacti('ven/puvodni.png'), nacti('ven/upravena.png')
   _, dx, dy = posun(a, b, (x0, y0, x1, y1), [(oblast, která se liší)])          # o kolik je upravená verze posunutá
   uloz(spoj(a, posunuto(b, dx, dy), [[(x, y), (x, y), …]], 3), 'ven/hotova.png')   # mnohoúhelník kolem opraveného místa
"""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
def nacti(p): return np.asarray(Image.open(p).convert('RGB')).astype(np.float32)
def maska(tvar, polys, mekko):
    im = Image.new('L', (tvar[1], tvar[0])); d = ImageDraw.Draw(im); [d.polygon([tuple(q) for q in p], fill=255) for p in polys]; return nd.gaussian_filter(np.asarray(im) / 255., mekko)
def spoj(a, b, polys, mekko=4, srovnat=True):
    m = maska(a.shape, polys, mekko)[..., None]
    if srovnat:      # rozdíl barev se bere z pásku kolem okraje a dovnitř se plynule rozloží
        t = (m[..., 0] > .5); pas = nd.binary_dilation(t, iterations=9) & ~nd.binary_erosion(t, iterations=3); r = np.zeros_like(a); w = np.zeros(a.shape[:2])
        d = np.abs(a - b).max(-1) < 34; q = pas & d; r[q] = (a - b)[q]; w[q] = 1; s = 26; k = nd.gaussian_filter(w, s) + 1e-3; b = b + np.stack([nd.gaussian_filter(r[..., i], s) / k for i in range(3)], -1)
    return (a * (1 - m) + b * m).clip(0, 255)
def uloz(a, p): Image.fromarray(a.round().astype(np.uint8)).save(p)
def posun(a, b, box, vyn=None, dosah=7):
    """o kolik posunout výřez z b, aby seděl na a (podle okolí v boxu, místo `vyn` se nepočítá)"""
    x0, y0, x1, y1 = box; A = nd.gaussian_filter(a, (1, 1, 0)); B = nd.gaussian_filter(b, (1, 1, 0)); w = np.ones((y1 - y0, x1 - x0), bool)
    for v in vyn or []: w[max(0, v[1] - y0):max(0, v[3] - y0), max(0, v[0] - x0):max(0, v[2] - x0)] = False
    n = [(np.abs(A[y0:y1, x0:x1] - B[y0 - dy:y1 - dy, x0 - dx:x1 - dx])[w].mean(), dx, dy) for dx in range(-dosah, dosah + 1) for dy in range(-dosah, dosah + 1)]; return min(n)
def posunuto(b, dx, dy): return np.roll(b, (dy, dx), (0, 1))

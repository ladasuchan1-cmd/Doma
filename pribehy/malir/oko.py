"""Bowie má jedno oko zelené a druhé modré. Na celých malbách to model často vynechá, tak se odstín duhovky opraví:
   python oko.py obrazek.png cx cy r modra|zelena [cx cy r barva …]   (pixely, originál se odloží do vystrih/puvodni-*)"""
import sys, os, shutil, numpy as np
from PIL import Image
from scipy import ndimage as nd
from skimage.color import rgb2hsv, hsv2rgb
f = sys.argv[1]; z = 'vystrih/puvodni-' + os.path.basename(f)
if not os.path.exists(z): shutil.copy(f, z)
a = np.asarray(Image.open(z).convert('RGB')) / 255.; H, W, _ = a.shape; h = rgb2hsv(a); yy, xx = np.mgrid[:H, :W]; o = a.copy(); b = sys.argv[2:]
for i in range(0, len(b), 4):
    cx, cy, r = map(float, b[i:i + 3]); cil = 211 if b[i + 3] == 'modra' else 88; k = (xx - cx) ** 2 + (yy - cy) ** 2 < r * r; od = h[..., 0] * 360
    m = k & (h[..., 1] > .14) & (((od > 45) & (od < 170)) if b[i + 3] == 'modra' else ((od > 180) & (od < 245))); print(b[i + 3], int(m.sum()), 'px')
    n = h.copy(); n[..., 0] = np.where(m, cil / 360, n[..., 0]); n[..., 1] = np.where(m, np.clip(n[..., 1] * 1.15, 0, .75), n[..., 1]); mm = nd.gaussian_filter(m.astype(float), .6)[..., None]; o = o * (1 - mm) + hsv2rgb(n) * mm
Image.fromarray((o * 255).round().clip(0, 255).astype(np.uint8)).save(f)

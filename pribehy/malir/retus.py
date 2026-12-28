"""Zahladí na malbě drobnou nechtěnou značku (falešný podpis, náznak loga): python retus.py obrazek.png x0 y0 x1 y1 [x0 y0 x1 y1 …]
   Okolí se dopočítá do oválu a vrátí se zrno papíru. Originál zůstane ve vystrih/puvodni-*."""
import sys, os, shutil, numpy as np
from PIL import Image
from scipy import ndimage as nd
from skimage.restoration import inpaint_biharmonic
f = sys.argv[1]; z = 'vystrih/puvodni-' + os.path.basename(f)
if not os.path.exists(z): shutil.copy(f, z)
a = np.asarray(Image.open(f).convert('RGB')) / 255.; H, W, _ = a.shape; b = list(map(int, sys.argv[2:])); rng = np.random.default_rng(3)
for i in range(0, len(b), 4):
    x0, y0, x1, y1 = b[i:i + 4]; o = 14; X0, Y0, X1, Y1 = max(0, x0 - o), max(0, y0 - o), min(W, x1 + o), min(H, y1 + o); v = a[Y0:Y1, X0:X1].copy(); yy, xx = np.mgrid[Y0:Y1, X0:X1]
    m = ((xx - (x0 + x1) / 2) / ((x1 - x0) / 2 + 1)) ** 4 + ((yy - (y0 + y1) / 2) / ((y1 - y0) / 2 + 1)) ** 4 < 1; hl = nd.gaussian_filter(v, (2.2, 2.2, 0)); zrno = 1.2 * np.median(np.abs(v - hl)[~m])      # medián, ať linky v okolí nepřidají šum
    n = inpaint_biharmonic(hl, m, channel_axis=-1); n = np.clip(n + nd.gaussian_filter(rng.normal(0, 1, m.shape), .7)[..., None] * zrno * 1.6, 0, 1); mm = nd.gaussian_filter(m.astype(float), 1)[..., None]; a[Y0:Y1, X0:X1] = v * (1 - mm) + n * mm
Image.fromarray((a * 255).round().clip(0, 255).astype(np.uint8)).save(f)

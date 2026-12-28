"""Masky pro přebarvování: vlasy, pleť, triko (dítě), hlavní barva hračky, textil a stěna (pokoje). Jen barvy, obrysy a poloha."""
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from skimage.color import rgb2lab, rgb2hsv
from skimage.segmentation import watershed
def nej(m, podil=.12):
    s, n = nd.label(m)
    if not n: return m
    v = nd.sum(m, s, range(1, n + 1)); return np.isin(s, 1 + np.where(v > max(v) * podil)[0])
def dite(im):
    a = np.asarray(im).astype(np.float32) / 255; A = a[..., 3]; r = a[..., :3]; plne = A > .85; H, W = A.shape
    hl = nd.gaussian_filter(r, (1.6, 1.6, 0)); L = rgb2lab(hl); hsv = rgb2hsv(hl); od, sy, ja = hsv[..., 0] * 360, hsv[..., 1], hsv[..., 2]
    yy = np.repeat((np.arange(H) / H)[:, None], W, 1); obr = L[..., 0] < 34
    cerv = plne & ((od < 14) | (od > 344)) & (sy > .5) & (L[..., 1] > 34)
    triko = nej(cerv, .02); ty = np.where(triko.any(1))[0]; vrch = ty[0] / H if len(ty) else .3
    plet = plne & (od > 8) & (od < 38) & (sy > .07) & (sy < .5) & (ja > .72) & ((L[..., 1] > 11.5) | (ja > .86)) & (L[..., 1] > 3)
    vlas = plne & (od > 18) & (od < 48) & (sy > .26) & (ja > .22) & (ja < .82) & (yy < vrch + .2) & (L[..., 1] < 11.5) & (L[..., 2] > 1.75 * L[..., 1]) & ~obr
    zluta = plne & (od > 42) & (od < 64) & (sy > .55) & (ja > .5); zluta = nd.binary_fill_holes(nd.binary_closing(nej(nd.binary_opening(zluta, iterations=1), .5), iterations=7)) if zluta.sum() > H * W * .001 else zluta & False      # vysílačka není účes
    vlas = nd.binary_opening(vlas, iterations=1) & ~nd.binary_dilation(zluta, iterations=4); hlavni = nej(vlas, .06); s, n = nd.label(vlas); b = [np.median(L[..., k][hlavni]) for k in (1, 2)]      # culík za rukou je malý kousek, pozná se podle barvy vlasů
    hx = np.where(hlavni.any(0))[0]
    for k in range(1, n + 1):
        q = s == k      # uprostřed hlavy je obočí a stín pod bradou, ne culík
        if abs(np.where(q)[1].mean() - (hx[0] + hx[-1]) / 2) > (hx[-1] - hx[0]) * .3 and q.sum() > hlavni.sum() * .004 and np.hypot(*[np.median(L[..., c][q]) - b[c - 1] for c in (1, 2)]) < 7: hlavni |= q
    vlas = hlavni
    modra = plne & (od > 190) & (od < 240) & (sy > .25)
    bila = plne & (sy < .07) & (ja > .8) & (yy > .75)
    z = np.zeros((H, W), int); z[~(A > .3)] = 1; z[nd.binary_erosion(modra, iterations=2)] = 2; z[nd.binary_erosion(bila, iterations=2)] = 2
    z[nd.binary_erosion(nej(plet, .01), iterations=2)] = 3; z[nd.binary_erosion(triko, iterations=2)] = 4; z[nd.binary_erosion(vlas, iterations=1)] = 5; z[nd.binary_erosion(zluta, iterations=1) & (z != 3)] = 2
    grad = np.hypot(*[nd.sobel(L[..., 0], i) for i in (0, 1)]) + 2 * np.hypot(*[nd.sobel(L[..., 1], i) for i in (0, 1)]) + 2 * np.hypot(*[nd.sobel(L[..., 2], i) for i in (0, 1)])
    s = watershed(grad, z)
    v5 = nej(s == 5, .1); c, n = nd.label((s == 5) & ~v5)
    for k in range(1, n + 1):
        q = c == k
        if abs(np.where(q)[1].mean() - (hx[0] + hx[-1]) / 2) <= (hx[-1] - hx[0]) * .3 or not (q & vlas).any(): s[q] = 2 if (q & nd.binary_dilation(zluta, iterations=12)).any() else 3
    def m(k): x = nd.binary_opening(s == k, iterations=1) & (A > .3); return np.clip(nd.gaussian_filter(x.astype(np.float32), 1.1), 0, 1)
    return {'vlasy': m(5), 'plet': m(3), 'triko': m(4)}, L
def stred(im, m, kvant=.5):
    a = np.asarray(im.convert('RGB')).astype(np.float32); v = a[m > .9]; return [round(float(x)) for x in (np.median(v, 0) if len(v) else [128, 128, 128])]

"""Z maleb udělá podklady pro stránku: vystřižené postavy, masky pro přebarvení, srovnané pozadí a seznam.json.
   python export.py <slozka s malbami> <cil> [id …]      (bez id všechno, co je namalované)"""
import sys, os, json, glob, numpy as np
from PIL import Image
from scipy import ndimage as nd
from skimage.color import rgb2lab, rgb2hsv
from skimage.morphology import convex_hull_image
from vystrih import vystrihni
import masky
VEN, CIL = sys.argv[1], sys.argv[2]; JEN = set(sys.argv[3:]); os.makedirs(CIL, exist_ok=True); SOUBOR = CIL + '/seznam.json'
L = json.load(open(SOUBOR)) if os.path.exists(SOUBOR) else {}
PAPIR = np.array([258, 258, 258.])
# kam se postava dívá: L = doleva, P = doprava (ostatní zepředu)
SMER = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/smer.json'))
def uloz(im, id, q=82): im.save(f'{CIL}/{id}.webp', quality=q, method=6, **({'alpha_quality': 85} if im.mode == 'RGBA' else {}))
def uloz_masku(kanaly, id, pomer=.5):
    h, w = kanaly[0].shape; k = [np.clip(x, 0, 1) * 255 for x in kanaly] + [np.zeros((h, w))] * (3 - len(kanaly))
    Image.fromarray(np.dstack(k).astype(np.uint8)).resize((max(1, round(w * pomer)), max(1, round(h * pomer))), Image.LANCZOS).save(f'{CIL}/{id}.m.webp', quality=55, method=6)
def oci(im, m):
    a = np.asarray(im.convert('RGB')); Lb = rgb2lab(a); H, W = m['plet'].shape; s, n = nd.label(m['plet'] > .5); best = None
    for i in range(1, n + 1):
        y, x = np.where(s == i)
        if y.min() < H * .45 and (best is None or len(y) > best[0]): best = (len(y), y.min(), y.max(), x.min(), x.max())
    if not best: return None
    _, y0, y1, x0, x1 = best; y1 = min(y1, y0 + int((x1 - x0) * 1.15)); w, h = x1 - x0, y1 - y0; z = nd.gaussian_filter(Lb[..., 0], 1)[y0:y1, x0:x1] < 48
    s, n = nd.label(z); b = []
    for i in range(1, n + 1):
        y, x = np.where(s == i); 
        if len(y) > w * h * .0012 and h * .18 < y.mean() < h * .82 and w * .1 < x.mean() < w * .9 and x.max() - x.min() < w * .3 and y.max() - y.min() < h * .3: b.append((x.mean(), y.mean(), len(y)))
    par = [(abs(p[1] - q[1]) * 3 + abs(abs(p[0] - q[0]) - w * .36) - (p[2] + q[2]) * .02, p, q) for p in b for q in b if q[0] - p[0] > w * .2 and abs(p[1] - q[1]) < h * .12]
    if not par: return None
    _, p, q = min(par, key=lambda t: t[0]); return [[round(float(x0 + p[0]), 1), round(float(y0 + p[1]), 1)], [round(float(x0 + q[0]), 1), round(float(y0 + q[1]), 1)]]
def postava(id, cesta):
    im, _ = vystrihni(cesta); A = np.asarray(im)[..., 3] / 255; telo = nd.binary_opening(A > .8, iterations=2); r = np.where(telo.any(1))[0]; c = np.where(telo.any(0))[0]
    i = {'w': im.width, 'h': im.height, 'vrch': int(r[0]), 'pata': int(r[-1]), 'kraj': [int(c[0]), int(c[-1])]}
    if SMER.get(id): i['smer'] = SMER[id]
    if id.startswith('dite-'):
        m, _ = masky.dite(im); i['masky'] = []; kan = []
        for cast, zp in (('vlasy', 'latka'), ('plet', 'plet'), ('triko', 'latka')): i['masky'].append({'cast': cast, 'zpusob': zp, 'barva': masky.stred(im, m[cast])}); kan.append(m[cast])
        uloz_masku(kan, id); o = oci(im, m)
        if o and not id.endswith('-spi'): i['oci'] = o
        if id.endswith('-stoji'):      # hlava do nabídky účesů
            hl = np.where((m['vlasy'] > .5).any(1))[0]; tr = np.where((m['triko'] > .5).any(1))[0]; y1 = int(tr[0] + (tr[-1] - tr[0]) * .1); s = (m['vlasy'] > .3)[:y1 + 60].any(0) | (m['plet'] > .3)[:y1].any(0); x = np.where(s)[0]
            b = (max(0, x[0] - 6), max(0, hl[0] - 6), min(im.width, x[-1] + 7), y1 + 40); h = im.crop(b); hid = 'hlava-' + id.split('-')[1]; uloz(h, hid); uloz_masku([m[k][b[1]:b[3], b[0]:b[2]] for k in ('vlasy', 'plet', 'triko')], hid)
            L[hid] = {'w': h.width, 'h': h.height, 'vrch': 0, 'pata': h.height, 'masky': i['masky']}
    if id.startswith('hracka-'):
        a = np.asarray(im.convert('RGB')) / 255.; Lb = rgb2lab(nd.gaussian_filter(a, (1.2, 1.2, 0))); pl = A > .85; b = np.median(Lb[pl & (Lb[..., 0] > 38)], 0); od = np.hypot(Lb[..., 1] - b[1], Lb[..., 2] - b[2])
        w = np.clip(1.6 - od / 13, 0, 1) * np.clip((Lb[..., 0] - 14) / 14, 0, 1) * (A > .5); m = nd.gaussian_filter(w, 1); i['masky'] = [{'cast': 'hlavni', 'zpusob': 'latka', 'barva': masky.stred(im, m)}]; uloz_masku([m], id)
    if id == 'postel' or id.endswith('-spi') and id.startswith('dite'):
        a = np.asarray(im.convert('RGB')) / 255.; hs = rgb2hsv(a); m = nd.gaussian_filter(((hs[..., 0] * 360 > 185) & (hs[..., 0] * 360 < 245) & (hs[..., 1] > .1) & (A > .5)).astype(np.float32), 1.2)
        if id == 'postel': i['masky'] = [{'cast': 'textil', 'zpusob': 'latka', 'barva': masky.stred(im, m)}]; uloz_masku([m], id)
    uloz(im, id); L[id] = i
def zmenseno(m, k): return np.asarray(Image.fromarray(m.astype(np.uint8) * 255).resize((m.shape[1] // k, m.shape[0] // k), Image.BILINEAR)) > 110
def pozadi(id, cesta):
    a = np.asarray(Image.open(cesta).convert('RGB')).astype(np.float32); H, W, _ = a.shape; k = np.concatenate([a[:14].reshape(-1, 3), a[-14:].reshape(-1, 3), a[:, :14].reshape(-1, 3), a[:, -14:].reshape(-1, 3)])
    sv = k[k.mean(1) > np.percentile(k.mean(1), 55)]; b = np.median(sv, 0); a = (a * (PAPIR / b if b.min() > 200 else 1)).clip(0, 255);      # papír = čistá bílá, zrno zůstane jen pod barvou
    im = Image.fromarray(a.astype(np.uint8))
    hs = rgb2hsv(nd.gaussian_filter(a / 255, (1.5, 1.5, 0))); od, sy, ja = hs[..., 0] * 360, hs[..., 1], hs[..., 2]
    t = (od > 192) & (od < 240) & (sy > (.2 if '-noc' in id else .13)) & (ja > .25); s, n = nd.label(nd.binary_opening(t, iterations=2)); v = nd.sum(t, s, range(1, n + 1)) if n else []; yt = nd.center_of_mass(t, s, range(1, n + 1)) if n else []; t = np.isin(s, [k + 1 for k in range(n) if v[k] > W * H * .0016 and yt[k][0] < H * .63]) if n else t      # koberec na zemi do textilu nepatří
    if '-noc' not in id:   # světla na látce jsou skoro bílá: přidají se, když navazují na modrou a jsou blízko
        Lb = rgb2lab(nd.gaussian_filter(a / 255, (4.5, 4.5, 0))); sl = (Lb[..., 2] < -1.15) & (Lb[..., 1] < .6) & (nd.distance_transform_edt(~t) < 130) & (np.arange(H)[:, None] < np.where(t.any(1))[0].max() + 4 if t.any() else False); 
        s, n = nd.label(t)
        for k in range(1, n + 1):
            if (s == k).sum() > W * H * .02: sl |= convex_hull_image(s == k) & (Lb[..., 2] < -.55) & (Lb[..., 1] < .4)
        s, n = nd.label(nd.binary_opening(sl, iterations=2) | t); t = np.isin(s, np.setdiff1d(np.unique(s[t]), [0])); t = nd.binary_closing(np.pad(t, 9), iterations=5)[9:-9, 9:-9]
    lak = nd.gaussian_filter(nd.binary_dilation(t, iterations=1).astype(np.float32), 1.4); i = {'w': W, 'h': H, 'oblast': 2}
    # kam sahá barva na papíře: plocha malby i se světlými místy uvnitř, okraj zůstane roztřepený
    barva = (np.abs(nd.gaussian_filter(a, (1.2, 1.2, 0)) - 255).max(-1) > 7); namal = nd.gaussian_filter(barva.astype(np.float32), 4) > .4; mal = zmenseno(namal, 4); mal = nd.binary_fill_holes(nd.binary_erosion(np.pad(nd.binary_dilation(mal, iterations=14), 20), iterations=14)[20:-20, 20:-20])
    s, n = nd.label(mal); mal = s == 1 + np.argmax(nd.sum(mal, s, range(1, n + 1))) if n else mal; plocha = nd.gaussian_filter((namal | (np.asarray(Image.fromarray(mal.astype(np.uint8) * 255).resize((W, H), Image.BILINEAR)) > 127)).astype(np.float32), 2.5)
    if id.count('-') < 2 or '-noc' in id: uloz_masku([plocha * 0, plocha * 0, plocha], id)
    else:
        yy = np.linspace(0, 1, H)[:, None]; st = (plocha > .5) & (sy < .2) & (ja > .74) & ~t; st = nd.gaussian_filter(st.astype(np.float32), 2.2) * np.clip((.66 - yy) / .12, 0, 1)
        i['masky'] = [{'cast': 'textil', 'zpusob': 'latka', 'barva': masky.stred(im, lak)}, {'cast': 'stena', 'zpusob': 'lazura', 'barva': [255, 255, 255]}]; uloz_masku([lak, st, plocha], id)
    uloz(im, id, 80); L[id] = i
def okraj_():
    rng = np.random.default_rng(7); H, W = 640, 1024; sum_ = sum(nd.gaussian_filter(rng.standard_normal((H, W)), s) * s * k for s, k in ((3, .8), (9, 1.1), (28, 1.5))); y, x = np.mgrid[0:H, 0:W]; d = np.minimum(np.minimum(x, W - 1 - x), np.minimum(y, H - 1 - y)) - 24 + sum_ * 9
    m = np.clip(d / 9 + .5, 0, 1); Image.fromarray(np.dstack([np.full((H, W, 3), 255), m * 255]).astype(np.uint8), 'RGBA').save(CIL + '/okraj.webp', quality=60, alpha_quality=70, method=6)
def zablesk(cesta):
    a = np.asarray(Image.open(cesta).convert('RGB')).astype(np.float32); b = np.median(np.concatenate([a[:10].reshape(-1, 3), a[:, :10].reshape(-1, 3)]), 0); p = np.clip(a / b, 0, 1); A = np.clip((1 - p.min(-1)) * 1.25 - .05, 0, 1); F = np.where(A[..., None] > .03, (p - (1 - A[..., None])) / np.maximum(A, .03)[..., None], 1).clip(0, 1)
    H, W = A.shape; y, x = np.mgrid[0:H, 0:W]; A *= np.clip((.5 - np.hypot(x / W - .5, y / H - .5)) / .04, 0, 1); im = Image.fromarray(np.dstack([F * 255, A * 255]).astype(np.uint8), 'RGBA'); uloz(im, 'zablesk')
if __name__ == '__main__':
    vse = sorted(glob.glob(VEN + '/*.png'))
    for c in vse:
        id = os.path.basename(c)[:-4]
        if JEN and id not in JEN or not JEN and id in L and os.path.exists(f'{CIL}/{id}.webp'): continue
        if id == 'zablesk': zablesk(c)
        elif id.startswith('misto-'): pozadi(id, c)
        elif id.split('-')[0] in ('dite', 'hafik', 'bowie', 'auto', 'spojeni', 'hracka', 'vec', 'postel'): postava(id, c)
        else: continue
        print(id, L.get(id, {}).get('pata', ''), 'oci' if 'oci' in L.get(id, {}) else '', flush=True); json.dump(L, open(SOUBOR, 'w'), ensure_ascii=False, separators=(',', ':'))


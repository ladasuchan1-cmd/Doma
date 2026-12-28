"""Z maleb udělá podklady pro stránku: vystřižené postavy, masky pro přebarvení, srovnané pozadí a seznam.json.
   python export.py <slozka s malbami> <cil> [id …]      (bez id všechno, co je namalované)"""
import sys, os, json, glob, zlib, numpy as np, fcntl
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from skimage.color import rgb2lab, rgb2hsv
from vystrih import vystrihni
import masky
VEN, CIL = sys.argv[1], sys.argv[2]; JEN = set(sys.argv[3:]); os.makedirs(CIL, exist_ok=True); SOUBOR = CIL + '/seznam.json'
L = json.load(open(SOUBOR)) if os.path.exists(SOUBOR) else {}
PAPIR = np.array([258, 258, 258.])
# kam se postava dívá: L = doleva, P = doprava (ostatní zepředu)
TADY = os.path.dirname(os.path.abspath(__file__)); SMER, LATKY = (json.load(open(f'{TADY}/{s}.json')) for s in ('smer', 'latky'))
def zapis(id):      # seznam se před zápisem znovu načte pod zámkem, aby si dva běhy navzájem nesmazaly položky
    with open(CIL + '/.zamek', 'w') as z:
        fcntl.flock(z, fcntl.LOCK_EX); vse = json.load(open(SOUBOR)) if os.path.exists(SOUBOR) else {}
        vse.update({k: L[k] for k in (id, 'hlava-' + id.split('-')[1] if id.startswith('dite-') and id.endswith('-stoji') else id) if k in L}); docasny = SOUBOR + '.nove'
        json.dump(vse, open(docasny, 'w'), ensure_ascii=False, separators=(',', ':')); os.replace(docasny, SOUBOR)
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
        def obrys(body): b = Image.new('L', (im.width * 4, im.height * 4)); [ImageDraw.Draw(b).polygon([(x * 4, y * 4) for x, y in q], fill=255) for q in body]; return nd.gaussian_filter(np.asarray(b.resize(im.size, Image.LANCZOS)) / 255., .7)
        if id == 'postel': m = obrys(LATKY[id]['perina'])
        elif id in LATKY:      # spící dítě: účes má barvu jako dřevo postele, proto jsou vlasy i peřina obkreslené ručně
            kan = [obrys(LATKY[id]['vlasy']) * (1 - kan[1]), kan[1], obrys(LATKY[id]['perina'])]; i['masky'][0]['barva'] = masky.stred(im, kan[0]); i['masky'][2] = {'cast': 'textil', 'zpusob': 'latka', 'barva': masky.stred(im, kan[2])}; uloz_masku(kan, id)
        if id == 'postel': i['masky'] = [{'cast': 'textil', 'zpusob': 'latka', 'barva': masky.stred(im, m)}]; uloz_masku([m], id)
    uloz(im, id); L[id] = i
def zmenseno(m, k): return np.asarray(Image.fromarray(m.astype(np.uint8) * 255).resize((m.shape[1] // k, m.shape[0] // k), Image.BILINEAR)) > 110
def textil(a, id):      # modrá látka v pokoji; světlá místa na ní a výjimky jsou obkreslené ručně v latky.json
    H, W, _ = a.shape; hs = rgb2hsv(nd.gaussian_filter(a / 255, (1.5, 1.5, 0))); t = (hs[..., 0] * 360 > 192) & (hs[..., 0] * 360 < 240) & (hs[..., 1] > (.2 if '-noc' in id else .13)) & (hs[..., 2] > .25)
    s, n = nd.label(nd.binary_opening(t, iterations=2)); v = nd.sum(t, s, range(1, n + 1)) if n else []; yt = nd.center_of_mass(t, s, range(1, n + 1)) if n else []
    t = np.isin(s, [k + 1 for k in range(n) if v[k] > W * H * .0016 and yt[k][0] < H * .63]) if n else t      # koberec na zemi do textilu nepatří
    im = Image.fromarray(t.astype(np.uint8) * 255); d = ImageDraw.Draw(im)
    for druh, h in (('minus', 0), ('plus', 255)):
        for p in LATKY.get(id, {}).get(druh, []): d.polygon([tuple(q) for q in p], fill=h)
    t = np.asarray(im) > 127; dira = nd.binary_fill_holes(t) & ~t; s, n = nd.label(dira); v = nd.sum(dira, s, range(1, n + 1)) if n else []
    return t | np.isin(s, [k + 1 for k in range(n) if v[k] < W * H * .003])
def namalovano(a, id):      # kam sahá barva na papíře: i přes skoro bílá místa uvnitř, okraj je roztřepený jako štětcem
    H, W, _ = a.shape; namal = nd.gaussian_filter((np.abs(nd.gaussian_filter(a, (1.2, 1.2, 0)) - 255).max(-1) > 7).astype(np.float32), 4) > .4; R = 46; jadro = nd.distance_transform_edt(~(nd.distance_transform_edt(namal) > 10)) <= 10; p = np.pad(zmenseno(jadro, 4), R + 6)      # úzké jazyky jsou jen zrno papíru
    p = nd.distance_transform_edt(nd.distance_transform_edt(~p) <= R) > R; p = nd.binary_fill_holes(p); s, n = nd.label(p); p = s == 1 + np.argmax(nd.sum(p, s, range(1, n + 1))) if n else p
    rng = np.random.default_rng(zlib.crc32(id.encode())); sum1, sum2 = (nd.gaussian_filter(rng.normal(0, 1, p.shape), q) for q in (5, 1.5)); p = nd.distance_transform_edt(p) - nd.distance_transform_edt(~p) + sum1 / sum1.std() * 2.2 + sum2 / sum2.std() * 1.1 > 3.5
    p = np.asarray(Image.fromarray(p[R + 6:-R - 6, R + 6:-R - 6].astype(np.uint8) * 255).resize((W, H), Image.BICUBIC)) > 127; return nd.gaussian_filter((namal & (nd.distance_transform_edt(~p) < 14) | p).astype(np.float32), 2)
def pozadi(id, cesta):
    a = papir(np.asarray(Image.open(cesta).convert('RGB')).astype(np.float32)); H, W, _ = a.shape; plocha = namalovano(a, id); a = doztracena(a, plocha); im = Image.fromarray(a.round().astype(np.uint8)); i = {'w': W, 'h': H, 'oblast': 2}
    if '-noc' in id and id in LATKY:      # v noci je modré všechno, závěsy proto poznají jen ručně obkreslené okraje
        b = Image.new('L', (W, H)); [ImageDraw.Draw(b).polygon([tuple(q) for q in p], fill=255) for p in LATKY[id]['plus']]; lak = nd.gaussian_filter(np.asarray(b) / 255., 1); i['masky'] = [{'cast': 'textil', 'zpusob': 'latka', 'barva': masky.stred(im, lak)}]; uloz_masku([lak, plocha * 0, plocha], id)
    elif id.count('-') < 2 or '-noc' in id: uloz_masku([plocha * 0, plocha * 0, plocha], id)
    else:
        hs = rgb2hsv(nd.gaussian_filter(a / 255, (1.5, 1.5, 0))); t = textil(a, id); lak = nd.gaussian_filter(nd.binary_dilation(t, iterations=1).astype(np.float32), 1.4)
        yy = np.linspace(0, 1, H)[:, None]; st = (plocha > .5) & (hs[..., 1] < (.45 if id.endswith('-borovice') else .2)) & (hs[..., 2] > (.58 if id.endswith('-orech') else .74)) & ~t; st = nd.gaussian_filter(st.astype(np.float32), 2.2) * np.clip((.66 - yy) / .12, 0, 1)
        i['masky'] = [{'cast': 'textil', 'zpusob': 'latka', 'barva': masky.stred(im, lak)}, {'cast': 'stena', 'zpusob': 'lazura', 'barva': [255, 255, 255]}]; uloz_masku([lak, st, plocha], id)
    uloz(im, id, 80); L[id] = i
def papir(a):      # papír kolem malby srovná na čistou bílou
    k = np.concatenate([a[:14].reshape(-1, 3), a[-14:].reshape(-1, 3), a[:, :14].reshape(-1, 3), a[:, -14:].reshape(-1, 3)]); b = np.median(k[k.mean(1) > np.percentile(k.mean(1), 55)], 0); return (a * (PAPIR / b if b.min() > 200 else 1)).clip(0, 255)
def doztracena(a, plocha):      # zrno papíru se kolem malby vytratí do čisté bílé, jinak je na stránce vidět hrana obrázku
    H, W = plocha.shape; m = np.clip(nd.gaussian_filter((nd.distance_transform_edt(plocha < .5) < 20).astype(np.float32), 9), 0, 1); y, x = np.mgrid[:H, :W]
    return 255 - (255 - a) * (m * np.clip(np.minimum.reduce([x, W - 1 - x, y, H - 1 - y]) / 14, 0, 1))[..., None]
def strana(id, cesta): a = papir(np.asarray(Image.open(cesta).convert('RGB')).astype(np.float32)); Image.fromarray(doztracena(a, namalovano(a, id)).round().astype(np.uint8)).save(f'{CIL}/{id}.webp', quality=84, method=6)
def silnice(cesta, vrch=14, kraj=74, dole=221, x0=170, x1=1363):      # pás silnice, nad ním tráva bez podkladu; řez vede středem čárky, takže zrcadlově navazuje
    a = np.asarray(Image.open(cesta).convert('RGB')).astype(np.float32)[vrch:dole, x0:x1]; h = kraj - vrch; t = a[:h]; d = np.median(np.asarray(Image.open(cesta).convert('RGB')).astype(np.float32)[2:12].reshape(-1, 3), 0)
    zr = t[..., 1] - t[..., 0] - (d[1] - d[0]); A = np.maximum.reduce([zr / 46, (-zr - 24) / 60, (t[..., 2] - d[2] - 16) / 40]); A = np.clip((nd.gaussian_filter(A, .6) - .2) / .6, 0, 1)      # zelená, červená a bílá, letokruhy ne
    F = np.where(A[..., None] > .04, (t - (1 - A[..., None]) * d) / np.maximum(A, .04)[..., None], t).clip(0, 255)
    o = np.dstack([np.concatenate([F, a[h:]]), np.concatenate([A * 255, np.full((a.shape[0] - h, a.shape[1]), 255.)])]); im = Image.fromarray(np.concatenate([o, o[:, ::-1]], 1).astype(np.uint8), 'RGBA'); v = 142; uloz(im.resize((round(im.width * v / im.height), v), Image.LANCZOS), 'silnice', 80)
def zablesk(cesta):
    a = np.asarray(Image.open(cesta).convert('RGB')).astype(np.float32); b = np.median(np.concatenate([a[:10].reshape(-1, 3), a[:, :10].reshape(-1, 3)]), 0); p = np.clip(a / b, 0, 1); A = np.clip((1 - p.min(-1)) * 1.25 - .05, 0, 1); F = np.where(A[..., None] > .03, (p - (1 - A[..., None])) / np.maximum(A, .03)[..., None], 1).clip(0, 1)
    H, W = A.shape; y, x = np.mgrid[0:H, 0:W]; A *= np.clip((.5 - np.hypot(x / W - .5, y / H - .5)) / .04, 0, 1); im = Image.fromarray(np.dstack([F * 255, A * 255]).astype(np.uint8), 'RGBA'); uloz(im, 'zablesk')
if __name__ == '__main__':
    vse = sorted(glob.glob(VEN + '/*.png'))
    for c in vse:
        id = os.path.basename(c)[:-4]
        if JEN and id not in JEN or not JEN and os.path.exists(f'{CIL}/{id}.webp') and (id in L or id == 'zablesk' or id[:4] in ('ukaz', 'siln', 'knih')): continue
        if id == 'zablesk': zablesk(c)
        elif id.startswith(('ukazka-', 'kniha-')): strana(id, c)
        elif id == 'silnice': silnice(c)
        elif id.startswith('misto-'): pozadi(id, c)
        elif id.split('-')[0] in ('dite', 'hafik', 'bowie', 'auto', 'spojeni', 'hracka', 'vec', 'postel'): postava(id, c)
        else: continue
        print(id, L.get(id, {}).get('pata', ''), 'oci' if 'oci' in L.get(id, {}) else '', flush=True); zapis(id)


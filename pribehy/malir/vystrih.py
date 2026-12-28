"""Vystřihne namalovanou postavu z jednobarevného pozadí (obrys: BiRefNet lite, MIT). Namalovaný stín zůstane jako průsvitná vrstva.
   python vystrih.py vstupní.png … → vystrih/<jméno>.png (RGBA, oříznuté) """
import sys, os, numpy as np, onnxruntime as ort
from PIL import Image
from scipy import ndimage as nd
Z = os.path.dirname(os.path.abspath(__file__)); _s = None
def obrys(im):
    global _s
    if _s is None:
        o = ort.SessionOptions(); o.intra_op_num_threads = 4; o.enable_cpu_mem_arena = False; o.enable_mem_pattern = False; _s = ort.InferenceSession(Z + '/vystrihovac/model.onnx', o, providers=['CPUExecutionProvider'])
    x = (np.asarray(im.resize((1024, 1024), Image.LANCZOS)).astype(np.float32) / 255 - [.485, .456, .406]) / [.229, .224, .225]
    y = _s.run(None, {_s.get_inputs()[0].name: x.transpose(2, 0, 1)[None].astype(np.float32)})[-1][0, 0]
    if y.min() < 0 or y.max() > 1: y = 1 / (1 + np.exp(-y))
    return np.asarray(Image.fromarray((y * 255).astype(np.uint8)).resize(im.size, Image.LANCZOS)).astype(np.float32) / 255
def vystrihni(cesta, stin_ano=True):
    im = Image.open(cesta).convert('RGB'); a = np.asarray(im).astype(np.float32); H, W, _ = a.shape
    A = obrys(im); jadro = A > .5; s, n = nd.label(jadro)
    if n > 1: v = nd.sum(jadro, s, range(1, n + 1)); jadro = np.isin(s, 1 + np.where(v > max(v) * .004)[0]); A = A * nd.binary_dilation(jadro, iterations=3)
    A = np.clip((A - .12) / .76, 0, 1)
    ven = ~nd.binary_dilation(A > .05, iterations=4); B = np.median(a[ven], 0) if ven.sum() > 500 else np.array([210, 218, 226.])
    F = np.where(A[..., None] > .04, (a - (1 - A[..., None]) * B) / np.maximum(A, .04)[..., None], a).clip(0, 255)
    r = np.where((A > .5).any(1))[0]; stin = np.zeros((H, W), np.float32)
    if stin_ano and len(r):
        pom = np.clip(nd.gaussian_filter(a, (1.4, 1.4, 0)) / B, 0, 1).mean(-1)
        stin = np.clip((1 - pom - .045) * 1.2, 0, .7) * (1 - A); d = np.zeros((H, W)); d[int(r[0] + (r[-1] - r[0]) * .66):] = 1; stin *= nd.gaussian_filter(d, 8)
        # stín jen v okolí postavy, ne skvrny v papíru u kraje
        ok = np.zeros((H, W)); c = np.where((A > .5).any(0))[0]; w = c[-1] - c[0]; ok[:, max(0, int(c[0] - w * .28)):min(W, int(c[-1] + w * .28))] = 1; stin *= nd.gaussian_filter(ok, 10)
    T = A + stin; rgb = (F * A[..., None] + np.array([58, 60, 74.]) * stin[..., None]) / np.maximum(T, 1e-4)[..., None]
    o = Image.fromarray(np.dstack([rgb, T * 255]).clip(0, 255).astype(np.uint8), 'RGBA'); al = np.asarray(o)[..., 3] > 10; y = np.where(al.any(1))[0]; x = np.where(al.any(0))[0]
    return o.crop((x[0], y[0], x[-1] + 1, y[-1] + 1)), (int(r[-1] - y[0]) if len(r) else 0)
if __name__ == '__main__':
    os.makedirs(Z + '/vystrih', exist_ok=True)
    for c in sys.argv[1:]:
        o, pata = vystrihni(c); o.save(Z + '/vystrih/' + os.path.basename(c)); print(os.path.basename(c), o.size, 'pata', pata, flush=True)

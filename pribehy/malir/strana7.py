"""Strana 7 ukázkové knížky: model neuměl posadit Hafíka do autíčka za klukem, proto se skládá ze dvou maleb
   a vystřiženého hrdiny. Pouští se ve složce s malbami, cesty jsou psané pro ni."""
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
A = Image.open('ven/ukazka-7.png' if not __import__('os').path.exists('stare/ukazka-7-d.png') else 'stare/ukazka-7-d.png').convert('RGB'); B = Image.open('ven/zk-ukazka-7.png').convert('RGB')
W, H = A.size; x = np.arange(W)[None, :, None]; m = np.clip((x - 505) / 30, 0, 1); kuch = np.asarray(A) * (1 - m) + np.asarray(B) * m
S = Image.open('/home/user/Doma/pribehy/obrazky/spojeni-zachranari.webp').convert('RGBA'); sir = 152; s = S.resize((sir, round(S.height * sir / S.width)), Image.LANCZOS); px, py = 591, 449 - s.height
# měkké světlo majáku na zdi za autíčkem
gy, gx = np.mgrid[:H, :W]; cx, cy = px + .205 * s.width, py + .535 * s.height; z = np.clip(1 - np.hypot(gx - cx, gy - cy) / 62, 0, 1)[..., None] ** 1.6
kuch = kuch * (1 - z * .75) + np.minimum(kuch * np.array([1.0, .97, .74]) + np.array([6, 4, 0]), 255) * z * .75
o = Image.fromarray(np.clip(kuch, 0, 255).astype('uint8')); pred = o.copy(); o.paste(s, (px, py), s)
nohy = [(500,520),(500,405),(520,403),(530,400.5),(540,397),(555,396),(565,398),(575,402.5),(585,410.5),(592,417.5),(600,425.5),(610,433.5),(620,440.5),(623,442),(626,440),(632,435.5),(640,432),(650,429.5),(658,429.5),(661,427),(664,422),(669,418),(675,416),(681,417.5),(687,424.5),(692,433.5),(698,444.5),(703,452.5),(706.5,461),(707.5,470),(705.5,477.5),(700,482.5),(692,485),(690,520)]
M = Image.new('L', (W * 4, H * 4), 0); ImageDraw.Draw(M).polygon([(a * 4, b * 4) for a, b in nohy], fill=255); M = M.resize((W, H), Image.LANCZOS)
o.paste(pred, (0, 0), M); o.save('vystrih/sedma.png'); o.save('vystrih/oci.png')
Z = Image.new('RGB', (1000, 420), 'white')
for i, (I, b) in enumerate([(A, (820, 300, 920, 440)), (B, (820, 300, 920, 440)), (o, (560, 270, 760, 500))]): c = I.crop(b); Z.paste(c.resize((300 if i < 2 else 365, 420), Image.LANCZOS), (i * 310, 0))
Z.save('vystrih/zoom.png')

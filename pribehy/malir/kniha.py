"""Celá knížka na míru: z popisu dítěte, domova a jednotlivých stran připraví frontu pro malíře.
   python kniha.py <kniha.json> <slozka s malbami aplikace> [strana[:semínko] …] > ukoly.json
   kniha.json patří mimo repozitář, je v něm konkrétní dítě a jeho domov:
   { "id": "kniha-1",
     "domov": "the same family kitchen as in the reference picture, with …",
     "kdo": { "dite": ["dite.png", "the three-year-old boy with …"], "misto": ["kuchyn.png", "the empty kitchen, use exactly this room"] },
     "strany": { "obal": [["dite", "hafik-radost", "misto"], "In {domov}, the boy sits …"], "1": […], … } }
   Předlohy z „kdo“ leží vedle kniha.json (namalují se první, z popisu), ostatní jména jsou malby z aplikace (hafik-radost, auto-sanitka …).
   Prázdná místnost jako předloha drží na všech stranách stejný pokoj. Malby pak převede export.py (id začíná „kniha-“)."""
import json, os, sys
from seznam import STYL, RUKA, KDO

def ukol(kniha, slozka, malby, strana, seme=5):
    predlohy, popis = kniha['strany'][strana]; vlastni = kniha['kdo']
    kdo = '; '.join(f"picture {i + 1}: {vlastni[x][1] if x in vlastni else KDO.get(x) or KDO[x.split('-')[0]]}" for i, x in enumerate(predlohy))
    return {'id': f"{kniha['id']}-{strana}", 'w': 1024, 'h': 640, 'seme': seme,
            'popis': STYL + popis.replace('{domov}', kniha['domov']) + f" Keep every character exactly as in the reference pictures ({kdo}), each of them appears only once. Seen from a small child's eye level, believable perspective, natural soft light, calm uncluttered composition, the middle of the upper edge stays empty. The painting fades out into white paper with loose brushed edges." + RUKA + "No lettering, no signature.",
            'predlohy': [os.path.join(slozka, vlastni[x][0]) if x in vlastni else os.path.join(malby, x + '.png') for x in predlohy]}

if __name__ == '__main__':
    soubor, malby = sys.argv[1:3]; kniha = json.load(open(soubor, encoding='utf-8')); slozka = os.path.dirname(os.path.abspath(soubor))
    strany = [s.partition(':') for s in sys.argv[3:] or kniha['strany']]
    json.dump([ukol(kniha, slozka, os.path.abspath(malby), s, int(seme or 5)) for s, _, seme in strany], sys.stdout, ensure_ascii=False, indent=1)

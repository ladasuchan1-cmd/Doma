"""Seznam obrázků, ze kterých se knížky skládají. Každý úkol je popis pro malířský model, velikost, semínko a případné předlohy.
   Styl drží jedna věta na začátku; stejnou postavu na dalších obrázcích drží předloha (první namalovaný obrázek).
   python seznam.py <slozka s obrazky> [skupina …] > ukoly.json"""
import json, sys
STYL = "Hand-painted gouache and watercolour picture-book illustration on rough cold-pressed paper, naturalistic and tender, in the tradition of classic European picture books. "
RUKA = " Soft layered washes, fine brown ink and pencil lines, visible brush strokes and paper grain. "
POZADI = "Plain empty pale sage-green background, soft painted shadow underneath. No lettering, no signature."

DITE = {
  'kratke': ("boy", "short tousled light brown hair"),
  'kudrnate': ("child", "short bouncy curly light brown hair"),
  'dlouhe': ("girl", "long straight light brown hair falling below the shoulders, with a soft fringe"),
  'mikado': ("girl", "chin-length light brown bob haircut with a straight fringe"),
  'culiky': ("girl", "light brown hair tied in two short pigtails with red hair ties"),
}
POZY = {
  'mava': "waving hello with one raised hand, smiling happily",
  'starost': "worried and a little sad, inner eyebrows raised, corners of the mouth turned down, one hand touching the cheek",
  'prekvapeni': "surprised, eyes wide open, small round open mouth, both open hands lifted in front of the chest",
  'ukazuje': "stretching one arm straight out to the side and pointing with the index finger, looking that way with curiosity",
  'vysilacka': "holding a small yellow toy walkie-talkie with a short black antenna close to the mouth and talking into it",
  'raduje': "cheering with both arms raised high above the head, laughing with an open mouth",
}
STYLY = {
  'dub': "pale white-oak", 'borovice': "honey-coloured pine", 'orech': "dark walnut", 'barevny': "painted wooden (mint green, warm yellow and coral)",
}
JINAK = {'misto-koupelna-borovice': 12, 'misto-koupelna-orech': 12, 'misto-koupelna-barevny': 12}      # malby, kterým první náhodný začátek nevyšel
STENA = {
  'dub': "White walls, pale oak floor, airy Scandinavian simplicity.", 'borovice': "Warm cream walls, golden pine floor, homely and cosy.",
  'orech': "Light warm-grey walls, dark wooden floor, modern simple shapes.", 'barevny': "White walls, light floor, cheerful and playful.",
}
KRAJ = " Seen from a small child's eye level, believable perspective and natural soft light. The lower half of the picture is an open empty floor. Nobody in the picture, no animals. The painting fades out into white paper with loose brushed edges."
MISTA = {
  'pokoj': "A small child's bedroom at home: {d} bed with a dusty blue quilt standing at the back, {d} open shelf with books, boxes and wooden toys, a window with thin white curtains and soft morning light falling across the wooden floor. On the floor in the foreground lies a large children's play rug printed with a town map: grey roads with white dashed lines, green lawns, little houses.",
  'obyvak': "A cosy family living room at home: a big soft dusty blue sofa with cushions standing at the back, {d} sideboard with books, a floor lamp, framed pictures on the wall, a tall green house plant, a window with soft daylight. A large plain cream rug on the wooden floor in the foreground.",
  'kuchyn': "A friendly family kitchen at home: {d} kitchen cabinets with a white worktop along the back wall, a tall white fridge with children's drawings, a sink with a tap, a bowl of apples, hanging ladles, a dusty blue tea towel, a small window with herbs. Plain tiled floor in the foreground.",
  'koupelna': "A small bright family bathroom at home: a white bathtub full of foam with a yellow rubber duck standing at the back, white wall tiles, {d} washbasin cabinet, a round mirror, toothbrushes in a mug, hanging dusty blue towels. Pale tiled floor with a small round bath mat in the foreground.",
  'loznice': "A quiet bedroom at home in soft daylight: {d} wardrobe and {d} bedside table with a small lamp standing at the back, a large window with dusty blue curtains, a framed picture of the moon. A soft round cream rug on the wooden floor in the foreground.",
  'loznice-noc': "A quiet bedroom at home at night: {d} wardrobe and {d} bedside table with a small lamp glowing warm golden light standing at the back, a large window with dusty blue curtains and a dark blue starry sky with a crescent moon, deep blue evening shadows on the walls. A soft round rug on the wooden floor in the foreground.",
}
VENKU = {
  'zahrada': "A family garden at home on a sunny day: an apple tree with red apples, a low wooden fence with bushes behind it, a flower bed with poppies and daisies, on the left the corner of a small house with a wooden door and a step. Open empty lawn in the foreground.",
  'hriste': "A small quiet playground on a sunny day: wooden swings at the back, a small red slide, a round sandpit, green trees and hedges behind. Open empty grass in the foreground.",
}
AUTA = {
  'zachranari': "One small toy fire engine seen from the side, driving to the right: bright red body, short white ladder on the roof, one round blue light, small windows, black rubber wheels",
  'sanitka': "One small toy ambulance van seen from the side, driving to the left: white body with one mint-green stripe, one large red heart on the side, one round blue light on the roof, black rubber wheels, no cross",
}
SPOJENI = {
  'zachranari': "Change only this: the small grey metal thing on the car bonnet becomes one small round glossy blue flashing light, and a short white ladder lies along the side of the red car.",
  'zavody': "Change only the car: it becomes a sunny yellow toy racing car with one white stripe, an empty white circle on the door and a small spoiler at the back. No blue light and no ladder.",
  'policie': "Change only the car: it becomes a dark blue and white toy police car with one plain yellow star on the door and one small round blue light on the bonnet. No ladder.",
  'jine': "Change only the car: it becomes a leaf-green toy off-road car with one white paw print on the door and one small round orange light on the bonnet. No ladder.",
}
HRACKY = {
  'medved': "One old-fashioned teddy bear sitting, honey-brown plush, button eyes, slightly worn", 'zajic': "One plush rabbit sitting, cream plush, long floppy ears, button eyes",
  'dinosaurus': "One plush dinosaur sitting, green plush with small yellow soft spikes, friendly face", 'panenka': "One rag doll sitting, brown yarn hair, red dotted dress, button eyes, stitched smile",
  'robot': "One wooden toy robot standing, painted blue, round dials, small antenna, friendly face", 'auticko': "One chunky wooden toy car for a toddler, a simple rounded block of wood with two cut-out windows, painted bright blue with a yellow stripe, four big round wooden wheels, clearly a handmade toy and not a model of any real car, seen from the side",
  'pejsek': "One plush dog sitting, beige plush with darker floppy ears, button eyes", 'jina': "One baby comforter toy: a small soft yellow blanket with a plush bear head and knotted corners, sitting upright",
}
VECI = {
  'mic': "One red and white striped children's ball", 'kostky': "A small untidy pile of painted wooden building blocks, red, yellow, blue and green", 'knizka': "One open children's picture book lying on the ground, with small painted pictures",
  'jablko': "One red apple with a green leaf", 'naplast': "One big adhesive bandage strip for a scraped knee, skin-coloured, long with rounded ends, a small white square pad in the middle and rows of tiny dots, lying flat in front of a small closed white first-aid tin with a red heart on its lid", 'lampicka': "One small table lamp with a cream shade, glowing with warm yellow light",
  'krabice': "One open cardboard box full of wooden building blocks and toys", 'deka': "One folded soft dusty blue blanket", 'hrnicek': "One yellow mug of cocoa with a little steam",
  'konev': "One small children's watering can, painted blue metal, side view: exactly one long thin spout with a sprinkler rose on the left side, and one big curved handle on the right side, no second spout", 'kapky': "Three big shiny drops of clear blue water falling down into a small round light blue puddle with ripples", 'kyblik': "One yellow bucket with a small blue spade standing in a little heap of sand",
}

def ukoly(S):
    U = []
    def p(skupina, id, popis, w, h, seme=5, predlohy=()): U.append({'skupina': skupina, 'id': id, 'popis': popis, 'w': w, 'h': h, 'seme': JINAK.get(id, seme), 'predlohy': [f"{S}/{x}.png" for x in predlohy]})
    for st, d in STYLY.items():
        for m, t in MISTA.items(): p('mista-' + st, f'misto-{m}-{st}', STYL + t.replace('{d}', d) + ' ' + STENA[st] + KRAJ + RUKA + "No lettering, no signature.", 1024, 640)
    for m, t in VENKU.items(): p('venku', f'misto-{m}', STYL + t + KRAJ.replace('floor', 'ground') + RUKA + "No lettering, no signature.", 1024, 640)
    for v, (kdo, vlasy) in DITE.items():
        zaklad = f"A three-year-old {kdo} standing, full body from head to shoes, seen from the front, relaxed arms, gentle calm smile. True-to-life child's face with natural eyes and eyelids, rosy cheeks, {vlasy}, natural small-child proportions, plain red long-sleeved shirt, blue trousers, white sneakers."
        p('dite-zaklad', f'dite-{v}-stoji', STYL + zaklad + RUKA + POZADI, 448, 672)
        for z, t in POZY.items():
            p('dite-' + v, f'dite-{v}-{z}', STYL + f"The same {kdo} as in the reference picture, same face, same {vlasy}, same plain red long-sleeved shirt, blue trousers and white sneakers, same painting style, full body from head to shoes, now {t}." + RUKA + POZADI, 512 if z == 'ukazuje' else 448, 672, 5, [f'dite-{v}-stoji'])
        p('dite-' + v, f'dite-{v}-sedi', STYL + f"The same {kdo} as in the reference picture, same face, same {vlasy}, same plain red long-sleeved shirt, blue trousers and white sneakers, same painting style, now sitting cross-legged on the ground, seen from the front, whole body visible, hands resting on the knees, gentle smile." + RUKA + POZADI, 560, 528, 5, [f'dite-{v}-stoji'])
        p('dite-' + v, f'dite-{v}-spi', STYL + f"The same {kdo} as in the reference picture, same face and same {vlasy}, now asleep in a small pale wooden bed seen from the side: head on a white pillow at the left, eyes closed, peaceful, covered up to the shoulders with a dusty blue quilt. The whole bed is visible." + RUKA + POZADI, 720, 448, 5, [f'dite-{v}-stoji'])
    p('hafik', 'postel', STYL + "One small pale wooden child's bed seen from the side, white pillow at the left, dusty blue quilt neatly spread, nobody in it. The whole bed is visible." + RUKA + POZADI, 720, 448)
    H = "The same puppy as in the reference picture, same caramel brown and white fur, long floppy brown ears, red collar with a round yellow tag, same painting style, whole body visible, "
    for z, t in {'starost': "sitting with drooping ears and worried eyes, mouth closed, a small yellow toy walkie-talkie lying on the ground in front of his paws", 'prekvapeni': "standing on all fours, surprised, wide eyes, ears flying up, small open mouth", 'cmucha': "walking to the right with his nose down to the ground, sniffing, tail up", 'spi': "curled up asleep on the ground, eyes closed, nose tucked under the tail"}.items():
        p('hafik', 'hafik-' + z, STYL + H + t + '.' + RUKA + POZADI, 576, 480 if z != 'starost' else 576, 5, ['hafik-radost'])
    K = "The same kitten as in the reference picture, same grey-blue tabby fur with white chest and paws, one green eye and one blue eye, red collar with a small red heart tag, same painting style, whole body visible, "
    for z, t in {'starost': "sitting with ears turned sideways and sad worried eyes", 'prekvapeni': "standing with an arched back and raised tail, surprised, wide round eyes, small open mouth", 'spi': "curled up asleep on the ground, eyes closed, tail around the body"}.items():
        p('bowie', 'bowie-' + z, STYL + K + t + '.' + RUKA + POZADI, 544, 480 if z != 'starost' else 544, 5, ['bowie-radost'])
    for a, t in AUTA.items(): p('auta', 'auto-' + a, STYL + t + ", no lettering and no logo." + RUKA + POZADI, 576, 448)
    # ostatní autíčka jsou přesně ta, se kterými se Hafík spojí: z hotové malby jen zmizí Hafík (vlastní tvar, žádná skutečná značka)
    for a in ('zavody', 'policie', 'jine'): p('auta', 'auto-' + a, "Edit the reference picture: the puppy is gone, the same small toy car now stands there empty, nobody is inside. Keep the car exactly the same: the same small rounded body, the same colours and signs, the same wheels with paw prints on the hubs, the same direction, the same hand-painted watercolour style, paper and pale sage-green background. The open top shows two small empty seats and a tiny steering wheel. No animal, no tail, no person, no lettering, no logo.", 512, 512, 5, ['spojeni-' + a])
    # Hafík spojený s autem: první malba se jen upravuje, aby zůstal stejný výraz i postoj
    for a, t in SPOJENI.items():
        p('spojeni', 'spojeni-' + a, f"Edit the reference picture and keep everything else exactly the same: the same smiling puppy with long floppy brown ears, red collar and round yellow tag rising from the middle of a small open toy car, the same tail, the same wheels with paw prints on the hubs, the same direction, the same hand-painted watercolour style, paper and pale sage-green background. {t} No lettering, no signature.", 512, 512, 5, ['../skici/hafik-v-aute' if a == 'zachranari' else 'spojeni-zachranari'])
    p('spojeni', 'spojeni-bowie', STYL + "The kitten from the first picture has magically merged with her little white toy ambulance into one friendly creature, composed like in the second picture: a small white ambulance body with a mint-green stripe and a large red heart on four black wheels with paw prints on the hubs, the kitten's grey-blue tabby head with one green eye and one blue eye and a red collar rises from the front of the van on the right, her striped tail waves at the back, one round blue light. No cross. Same painting style as the first picture." + RUKA + POZADI, 576, 576, 5, ['bowie-radost', '../skici/bowie'])
    for h, t in HRACKY.items(): p('hracky', 'hracka-' + h, STYL + t + '.' + RUKA + POZADI, 416, 416)
    for h, t in VECI.items(): p('veci', 'vec-' + h, STYL + t + '.' + RUKA + POZADI, 384, 384)
    p('veci', 'zablesk', "Loose watercolour splash on plain white paper: a round burst of golden yellow and warm orange pigment radiating outwards from an empty white middle, small splatters and a few tiny painted stars. Plain white background.", 640, 640)
    return U
# Celé strany ukázkového příběhu „Kde je Míša?“: postavy drží předlohy (picture 1, 2, …), text ani písmo v obrázku nejsou.
KDO = {
  'dite-kratke-stoji': "the three-year-old boy with short tousled light brown hair, plain red long-sleeved shirt, blue trousers and white sneakers",
  'hafik': "the caramel brown and white puppy with long floppy brown ears and a red collar with a round yellow tag",
  'bowie': "the small grey-blue tabby kitten with white chest, one green eye and one blue eye and a red collar with a heart tag",
  'hracka-medved': "the honey-brown old teddy bear", 'auto-zachranari': "the small red toy fire engine", 'auto-sanitka': "the small white toy ambulance with a mint-green stripe and a red heart, no cross",
  'spojeni-zachranari': "the friendly creature that is half puppy, half little red toy fire engine on four wheels", 'spojeni-bowie': "the friendly creature that is half tabby kitten, half little white toy ambulance on four wheels",
}
POKOJ = "a sunny child's bedroom at home with a pale white-oak bed with a dusty blue quilt, a pale oak shelf with books and wooden toys, a window with thin white curtains and a large play rug printed with a town map with grey roads"
KUCHYNE = "a friendly family kitchen at home with pale white-oak cabinets, a white worktop, a tall white fridge with children's drawings and a pale tiled floor"
UKAZKA = {
  'obal': (['dite-kratke-stoji', 'hafik-radost', 'bowie-radost', 'hracka-medved'], f"In {POKOJ}, the boy sits cross-legged on the rug with the teddy bear in his lap and one arm around the puppy sitting close beside him, the kitten sits on his other side. In front of them on the rug stand a small red toy fire engine and a small white toy ambulance with a red heart. All of them look happily at the reader."),
  '1': (['dite-kratke-stoji', 'hafik-radost', 'auto-zachranari', 'hracka-medved'], f"In {POKOJ}, the small red toy fire engine drives along the printed road on the rug in the foreground. The puppy sits right behind it, holding a small yellow toy walkie-talkie in his front paw and steering the fire engine with it. The boy sits cross-legged on the rug beside them and watches with a delighted smile. The teddy bear sits on the bed in the background."),
  '2': (['dite-kratke-stoji', 'hafik-starost'], f"In {POKOJ}, the bed is empty, the quilt is pulled aside, nobody and no toy is in the bed. The boy stands in the middle of the room, worried, inner eyebrows raised, corners of the mouth turned down, and talks into a small yellow toy walkie-talkie which he holds close to his mouth. The puppy sits beside him with drooping ears and looks up at him with worried eyes."),
  '3': (['dite-kratke-stoji', 'hafik-radost', 'bowie-radost', 'auto-sanitka'], f"In {POKOJ}, the small white toy ambulance with its shining blue roof light arrives on the printed road of the rug, coming in from the right, and the kitten runs happily right behind it. The boy stands on the left and waves hello with one raised hand, smiling. The puppy stands beside him wagging his tail."),
  '4': (['dite-kratke-stoji', 'hafik-cmucha', 'bowie-radost'], "In a cosy family living room at home with a big soft dusty blue sofa, a low pale oak coffee table, a floor lamp, a tall green house plant and a cream rug, everybody is searching for something lost. The puppy sniffs with his nose to the floor under the coffee table. The boy bends down and looks behind the side of the sofa, pointing there with one hand. The kitten peeks out from between the sofa cushions."),
  '5': (['dite-kratke-stoji', 'hafik-starost', 'bowie-starost', 'auto-zachranari'], f"In {KUCHYNE}, the small red toy fire engine is stuck in the narrow corner next to the tall white fridge, its blue roof light is dark and switched off, a little dust flies from its wheels. The boy squats beside it with a worried face. The puppy sits with drooping ears and the kitten sits next to him with sad eyes, both looking at the stuck engine. One red apple lies on the floor."),
  '6': (['dite-kratke-stoji', 'spojeni-zachranari', 'spojeni-bowie'], f"In {KUCHYNE}, a magical moment: the boy stands in the middle at the back, cheering with both arms raised high above his head and laughing. In front of him on the left stands the puppy fire engine creature and on the right the kitten ambulance creature, both just transformed, proud and surprised, blue lights shining. A soft burst of golden yellow watercolour light with tiny painted stars glows around the two creatures."),
  '7': (['dite-kratke-stoji', 'spojeni-zachranari', 'spojeni-bowie', 'hracka-medved'], f"On the floor of {KUCHYNE}, seen from very low: on the left the boy lies on his tummy on the tiles, reaching one arm into the dark gap under the kitchen cabinet and joyfully pulling the teddy bear out by its paw. In the middle, right next to the boy, the puppy sits in his small open red toy car with four black wheels, a red collar with a yellow tag and a blue light on the bonnet, exactly like in picture 2, and the headlights of the red car shine a warm yellow beam of light under the cabinet. On the right the kitten sits in her small white toy ambulance with a red heart, exactly like in picture 3, and watches happily."),
  '8': (['dite-kratke-stoji', 'hracka-medved', 'hafik-spi', 'bowie-spi'], "A child's bedroom at night, a small bedside lamp glows warm golden light, outside the window there is a dark blue starry sky with a crescent moon, soft blue evening shadows. The boy from picture 1 sits up in his pale oak bed, leaning on a white pillow, yawning happily, and hugs the honey-brown teddy bear from picture 2 with both arms. On the dusty blue quilt at the foot of the bed the caramel brown and white puppy from picture 3 sleeps curled up. On the quilt next to the boy's legs the small light grey-blue tabby kitten from picture 4 sleeps curled up with closed eyes. A yellow toy walkie-talkie lies on the bedside table under the lamp. One boy, one teddy bear, one puppy, one kitten, nobody else."),
}
# Druhé kolo: povedená malba s jednou chybou se jen upraví (první obrázek je ona sama, uložená v malir/skici).
UPRAVY = {
  '7': ([], "Edit the picture. Change only the brown puppy that stands behind the boy's feet: now the brown puppy sits inside a small open red toy car with four black wheels and a blue light on the bonnet, his head and front paws look out of the red car. The red car stands on the floor at the same place where the puppy stood. Keep everything else exactly the same: the boy lying on his tummy and pulling the teddy bear out from under the cabinet, the yellow beam of light, the grey tabby kitten in the small white ambulance with the red heart on the right, the kitchen, the hand-painted watercolour style, paper and brushed edges. No lettering, no signature."),
  '8': ([], "Edit the picture and keep everything else exactly the same: the same boy hugging the honey-brown teddy bear in his bed, the same sleeping puppy and the same sleeping kitten on the quilt, the same lamp, yellow walkie-talkie, window, night sky and moon, the same hand-painted watercolour style, paper and brushed edges. Change only the boy's legs: they are now completely covered by the dusty blue quilt, which is pulled up to his waist and falls in soft folds. No shoes, no feet and no trousers are visible. No lettering, no signature."),
}
def celestrany(S, seme=5):
    U = []
    for k, (pred, t) in UKAZKA.items():
        if k in UPRAVY: U.append({'skupina': 'ukazka', 'id': 'ukazka-' + k, 'popis': UPRAVY[k][1], 'w': 1024, 'h': 640, 'seme': seme, 'predlohy': [f'{S}/../skici/ukazka-{k}.webp'] + [f'{S}/{x}.png' for x in UPRAVY[k][0]]}); continue
        kdo = '; '.join(f"picture {i + 1}: {KDO.get(x) or KDO[x.split('-')[0]]}" for i, x in enumerate(pred))
        U.append({'skupina': 'ukazka', 'id': 'ukazka-' + k, 'popis': STYL + t + f" Keep every character exactly as in the reference pictures ({kdo}), each of them appears only once. Seen from a small child's eye level, believable perspective, natural soft light, calm uncluttered composition. The painting fades out into white paper with loose brushed edges." + RUKA + "No lettering, no signature.", 'w': 1024, 'h': 640, 'seme': seme, 'predlohy': [f"{S}/{x}.png" for x in pred]})
    U.append({'skupina': 'silnice', 'id': 'silnice', 'popis': "Hand-painted gouache and watercolour on rough paper: a long straight grey road seen from the side of a child's play table, running perfectly horizontally from the left edge to the right edge of the picture, one white dashed line along its middle, a narrow strip of short green grass with a few tiny white and red flowers along the upper edge. Nothing else, no cars, no people. Visible brush strokes and paper grain. No lettering.", 'w': 1536, 'h': 256, 'seme': 5, 'predlohy': []})
    return U

if __name__ == '__main__':
    S, sk = sys.argv[1], sys.argv[2:]; print(json.dumps(sorted([u for u in ukoly(S) + celestrany(S) if not sk or u['skupina'] in sk or u['id'] in sk], key=lambda u: min((sk.index(x) for x in (u['skupina'], u['id']) if x in sk), default=0)), ensure_ascii=False, indent=1))

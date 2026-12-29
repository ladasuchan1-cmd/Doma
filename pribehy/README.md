# Příběhy Hafíka a Bowie

Beta aplikace, která skládá dětské knížky na míru. Hrdinou je dítě, jeho hračka a domov, pomáhají mu pejsek Hafík
(řídí autíčko vysílačkou) a kočička Bowie (jezdí se sanitkou). Děj drží jeden mustr, text je psaný tak, aby rozvíjel řeč:
málo nových slov a často, zvuky, refrén, otázka na každé straně a převyprávění na konci. Proč zrovna takhle, je v
[RESERSE.md](RESERSE.md).

Běží jako soukromá stránka (artefakt) na claude.ai. Nemá vlastní server.

## Co umí

- **Knížka**: listování, čtení přes celé okno, uložení do PDF pro tisk na A4, úprava jedné strany.
- **Nastavení**: jméno, věk 2–6, účes, vlasy, pleť, triko, brýle, hračka, zařízení domova, barvy textilu a stěn, téma, zápletka, hláska k procvičení.
- **Tři hotové příběhy** se složí okamžitě i bez umělé inteligence. Nový příběh napíše Claude na účet toho, kdo má stránku otevřenou.
- **Fotka** dítěte, hračky nebo pokoje jen předvyplní nastavení. Aplikace ji neukládá.
- **Knihovnička**: soukromá pro každého přihlášeného. **Mustr**: společný, mění ho vlastník a editoři.
- **Řeč**: u každého příběhu spočítá, kolikrát zazní nová slova a refrén, délku vět a otázky, a pozná cizí značky.

## Soubory

| Kde | Co |
|---|---|
| `index.html`, `src/styl.css`, `src/app.js` | stránka a její ovládání |
| `src/mustr.js` | kostra příběhu, hotové příběhy, zadání pro Clauda, kontrola textu |
| `src/obraz.js` | skládání malby: místnost, postavy, auta, přebarvení podle masek, denní doba |
| `src/tisk.js` | PDF bez knihoven |
| `src/reserse.js` | zásady a zdroje, které ukazuje část „Proč takhle“ |
| `obrazky/` | malby pro stránku a `seznam.json` (velikost, kde postava stojí, masky) |
| `malir/` | jak malby vznikly: seznam zadání, malování, vystřižení, masky |
| `test/` | `node --test test/mustr.test.mjs` (bez prohlížeče) a `node --test test/stranka.mjs` (celá stránka v Chromiu) |

## Jak vznikají obrázky

Malby dělá otevřený model **FLUX.2 [klein] 4B** (licence Apache 2.0, dovoluje i komerční použití). Běží na běžném procesoru,
nic se nikam neposílá. Postavy drží stejnou podobu díky předloze: první malba postavy se modelu ukazuje u všech dalších.
Obrysy vystřihuje **BiRefNet lite** (MIT). Stránka sama malovat neumí, jen skládá a přebarvuje hotové malby.

```
python malir/seznam.py <slozka s malbami> [skupina …] > fronta.json    # zadání
python malir/maluj.py fronta.json <slozka s malbami>                   # malování, asi 1–3 minuty na obrázek
python malir/export.py <slozka s malbami> obrazky [id …]               # vystřižení, masky a seznam.json
```

Každou malbu je potřeba prohlédnout. Model občas přidá postavu navíc, falešný podpis nebo splete barvu očí. Drobnosti opraví
`malir/retus.py` (zahladí značku) a `malir/oko.py` (Bowie má jedno oko zelené a druhé modré), zbytek se namaluje znovu s jiným semínkem.
Když se malba povedla až na jednu věc, dá se modelu jako předloha s pokynem „změň jen tohle“ (`UPRAVY` v `malir/seznam.py`);
strana 7 ukázkové knížky je složená ze dvou maleb a vystřiženého Hafíka (`malir/strana7.py`).

Přebarvení se řídí maskami. Dřevo a zeď se v místnostech poznají podle barvy, látky (peřina, pohovka, závěsy) mají navíc ručně
obkreslené okraje v `malir/latky.json`. Vystřihování bere asi 7 GB paměti, `malir/davka.py` proto pouští každý obrázek zvlášť.

Vedle skriptů musí být složky `model/` (FLUX.2-klein-4B) a `vystrihovac/model.onnx` (BiRefNet lite); do repozitáře nepatří.

**Celé malby na objednávku.** Ukázkový příběh má každou stranu namalovanou celou najednou. U vlastní knížky je pod ní tlačítko
„Objednat celé malby“: zapíše se k ní `objednano`, malby se udělají mimo stránku, nahrají do `obrazky/` a jejich adresy se
zapíšou do pole `malby` (obálka a pak strany po řadě). Stránka je ukáže sama.

Zadání pro malíře připraví `malir/kniha.py` ze souboru `kniha.json`; ten do repozitáře nepatří, je v něm konkrétní dítě a jeho
domov. Napřed se podle popisu namaluje dítě, hračka a prázdná místnost. Ty se pak ukazují jako předloha u každé strany, takže
dítě i pokoj zůstanou v celé knížce stejné. Fotka se modelu nedává, jen popis slovy.

```
python malir/kniha.py <kniha.json> <slozka s malbami> [strana[:semínko] …] > fronta.json    # zadání obálky a osmi stran
python malir/smitka.py <malba.png> <cista.png>                                              # prázdný papír kolem malby bez smítek a map
python malir/export.py <slozka s hotovými stranami> <slozka pro web>                         # převede malby kniha-…
```

Každou stranu si prohlédněte zblízka. Vadné místo nechte přemalovat zadáním „uprav obrázek 1 a změň jen…“ a z nové verze vezměte
přes `malir/spoj.py` jen ten kousek; po víc úpravách celé strany barvy hrubnou. Nejčastěji je potřeba opravit druhé auto nebo
zvířátko navíc, falešnou značku na spotřebiči (`retus.py`) a Bowiino modré oko (`oko.py`).

## Hranice bety

- Hrdinové, autíčka i texty jsou vlastní. Žádné značky ani postavy z televize; sanitka má srdíčko, červený kříž je chráněný znak.
- Dítě v obrázku je malovaná postava podle vybraných rysů, ne podobizna z fotky.
- Texty neviděl logoped ani učitelka z mateřské školy.
- Pro veřejný provoz je potřeba vlastní server s malířem nebo placeným rozhraním, souhlas rodiče a zacházení s fotkami podle GDPR.

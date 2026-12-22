# Jak si feedy napojovat sami, bez BHIT a IT Future

Návrh, 21. 12. 2026. Nic z něj není postavené a nic se do Pohody nezapisuje. Zápis do Pohody je podle zadání
Feed Hubu samostatné rozhodnutí.
Značení: **[změřeno]** = číslo z logu, faktur nebo schématu Stormware. **[odhad]** = úsudek, u kterého píšu, z čeho vychází.

## 1. Závěr

1. **Jde to.** Čtení feedů už máme. Chybí jediná věc: zápis výsledku do Pohody. Podle schémat Stormware jde
   oficiálním XML zapsat „Dodání“, dodavatele na kartě i nové karty. Na naší Pohodě to ještě nikdo nezkusil.
2. **Nezačínat výpovědí ani převzetím všeho.** Začít zapisovačem, který jen **doplní prázdné „Dodání“** tam, kde dodavatel
   zboží má a web ho neslibuje. Nikomu nic nepřepisuje, takže nepotřebuje součinnost BHIT ani IT Future.
3. **Pořadí: napřed dodavatelé IT Future, BHIT až nakonec.** U IT Future je dnes díra. BHIT u většiny velkých dodavatelů
   funguje dobře a jeho převzetí přinese hlavně nezávislost.
4. **Celou IT Future obejít nejde.** Čtečky a sklad (plusSystem, plusMobile) s feedy nesouvisí a zůstávají.

## 2. Kde je dnes problém

Srovnání webu s feedy ve Feed Hubu, 21. 12. 2026 ráno, položky, které nemáme skladem **[změřeno]**:

| | Dodavatel má, web neslibuje | Dodavatel má, z webu zmizela |
| --- | --- | --- |
| Lindlau | 239 | 271 |
| Raymon | 206 | 0 |
| Focus | 156 | 2 |
| Dynafit | 93 | 540 |
| Salewa | 27 | 37 |
| OneUp | 14 | 12 |
| **IT Future celkem** | **735** (60 %) | **862** (75 %) |
| Všichni dodavatelé | 1 221 | 1 150 |

- U velkých dodavatelů přes BHIT je nesoulad malý: Aspire 0,8 %, Zookee 0,8 %, Sloger 0,9 %, Paul Lange 1,1 %, KCK 1,2 %, Helios 2,6 %.
  Výjimky jsou Crussis (12 %), Cyklospeciality (22 %) a Ride Hard (všech 58 porovnaných položek).
- Opačná chyba, kdy web slibuje a dodavatel nemá, je vzácná: 48 položek, z toho 29 Cyklospeciality.
- **Doplněno 22. 12.:** Dynafit, Salewa a OneUp se počítají ze souborů starých 26, 20 a 26 dní (nahrané 24. 11. a 1. 12.). Jejich
  134 a 589 položek proto ber s rezervou. Bez nich zbývá u Lindlau, Raymonu a Focusu 601 z 1 221 položek (49 %) a 273 zmizelých.
- Část zmizelých položek může být vypnutá schválně (staré kolekce Dynafitu). To zatím nevíme.

## 3. Co firmy dělají a co z toho už máme

| Práce | Kdo dnes | Feed Hub |
| --- | --- | --- |
| Čtení feedů XML, CSV, JSON, VeloConnect, soubory | BHIT, IT Future | **Hotovo**, 56 zapnutých zdrojů, 48 v pořádku |
| Párování na kartu (EAN, objednací název, ručně) | BHIT | **Hotovo** |
| Přehled „co dodavatel nabízí a my nemáme“ | Agenda BHIT v Pohodě | **Hotovo** (Sortiment) |
| Založení nových karet | BHIT tlačítkem, IT Future importem | Napůl: vydáme soubor, nahrává ho člověk |
| Počet dnů dodání podle dodavatele | BHIT, IT Future | **Máme** u 60 feedů z jejich tabulek |
| Pole „Dodání“ na kartě (z něj čte web) | BHIT, IT Future | **Chybí** |
| Záložka Dodavatelé: kusy, cena, dny, výchozí dodavatel | BHIT, IT Future | **Chybí** |
| Tři sklady (sSklad, sPraha, sBrno) | Oba | **Chybí** |
| Feedy z e-mailu (Garmin) | IT Future | **Chybí** |
| Levelsport celý katalog | Čtou ho, u nás adresa nefunguje | **Chybí adresa** |
| Čtečky, sklad, vydané objednávky | IT Future | Nepatří sem, zůstává |
| Přenos Pohoda ↔ admin webu | David (admin) a programátor na straně Pohody | Nepatří sem, zůstává |

Na únorové faktuře BHIT je i „implementace nových forem úhrad“. Dělá tedy i něco mimo feedy. **Před výpovědí proto musí
dodat úplný seznam toho, co u nás běží.**

## 4. Jak zapisovat

### Co nově víme (oprava listopadové úvahy)

- **„Dodání“ v oficiálním XML je.** V listopadu jsem napsal opak. Pole je na kartě v záložce Internet pod příznaky Novinka
  až Připravujeme a hned nad polem Doprava. Ve schématu `stock.xsd` je na stejném místě `stk:availability` (text do 64 znaků).
  Shodu potvrdí zápis na jednu kartu v testovací jednotce.
- **Záložka Dodavatelé jde zapsat taky**, včetně výchozího dodavatele, objednacího kódu, ceny a dodací lhůty
  (`supplier.xsd`, jen Pohoda E1, a tu máme) **[změřeno]**. Sloupce „Skladem“, „Aktualizováno“ a „Max limit“ ve schématu nejsou.
  Nejspíš jde o volitelné parametry, které schéma u dodavatele taky umí. Ověří František.

### Tři cesty

| Cesta | Pro | Proti |
| --- | --- | --- |
| **A. Oficiální XML Pohody (doporučuji)** | Podporuje ji výrobce, Pohoda data zkontroluje a ke každé kartě vrátí odpověď. Umí Dodání, dodavatele i nové karty. | František musí jednou zapnout mServer nebo naplánovat import ze složky. mServer si drží jednu instanci Pohody. |
| B. Noční SQL úloha Františka | Výpočet Zdraví zboží takhle běží každou noc a zápis N do Pohody je u Františka objednaný od 21. 12. Rychlá. | Obchází kontroly Pohody. Přesně tak zapisuje BHIT a 30. 9. až 2. 10. mu kvůli tomu stály feedy („došlo ID v tabulce“). Použít nanejvýš na přepis jednoho pole, nikdy na zakládání řádků. |
| C. Mimo Pohodu, rovnou do adminu webu | Bez zásahu do účetnictví. | Pohoda, OBR a obchodníci by dostupnost neviděli. Závisí na Davidovi. |

### Pravidla zápisu

1. **První verze jen doplňuje prázdné „Dodání“** a maže jen to, co sama zapsala.
2. Zapisuje se číslo dnů podle dodavatele. U feedů z tabulek obou firem (60, jen u jednoho chybí) ho máme uložené (nejčastěji 3, dál 2, 4, 5 a 10).
   U Raymonu, Focusu, Lindlau a Ober Alpu se odečte z karet, které ho dnes mají. Nikdo nic nevyplňuje, Pavel výsledek jen zkontroluje.
3. Výpadek feedu nic nepřepíše. „Nevíme“ není „nemají“.
4. Jen změny, se stropem na běh. Nad stropem se běh zastaví a ohlásí.
5. Ceny se nezapisují. Změna prodejní ceny přes XML navíc na kartě zapne fixaci.
6. Každý zápis má záznam: karta, před, po, odpověď Pohody. Jde vrátit.
7. Vypínač celkový i po dodavatelích.

## 5. Postup

| Krok | Co | Kdo | Do |
| --- | --- | --- | --- |
| **1. Nanečisto** | Feed Hub si z denního katalogu karet přečte i „Dodání“ a ukáže tabulku „co je v Pohodě × co by tam zapsal“. Nic nezapisuje. | Claude | 8. 1. |
| **2. Soupis** | Od obou firem vyžádat seznam feedů s adresami, pravidla dnů, kam zapisují a co dalšího u nás běží. Přístupy k feedům jsou naše. | Pavel (text připraví Claude) | 15. 1. |
| **3. Test** | Uživatel Pohody a XML import v jednotce TEST IMPORT, která už existuje. Pět karet, pak padesát. | František, Claude | 22. 1. |
| **4. Pilot naostro** | Sprint (Swix, Toko). Adresa, kterou má BHIT, už neexistuje, takže jeho sklad dnes nezapisuje nikdo. 77 položek. | Láďa schválí | 5. 2. |
| **5. IT Future** | Raymon, Focus, Lindlau, Ober Alp, OneUp. Napřed jen doplňovat prázdné, po 14 dnech bez chyb převzít celé. | Claude, Pavel | 28. 2. |
| **6. Zbytek IT Future** | Endura, Garmin (schránka ukládá přílohy do složky), Levelsport (adresa ze soupisu). | František, Claude | 31. 3. |
| **7. BHIT najednou** | Dvě noci srovnání celého zápisu, pak přepnout všechny dodavatele naráz. | Všichni | 30. 4. |
| **8. Výpověď** | Až po 30 dnech bez BHIT a bez feedů IT Future. | Honza, Pavel | po 31. 5. |

**Proč BHIT najednou a ne po dodavatelích:** na jedné kartě bývá víc dodavatelů (kazeta SRAM: Aspire i Cyklo Žitný) a BHIT
mezi nimi vybírá výchozího. Kdyby polovinu psal on a polovinu my, přepisovali bychom si to každý den.

## 6. Karta přínosu

**Co a proč.** Web začne nabízet zboží, které dodavatel má a my ho dnes ukazujeme jako nedostupné. Když se to neudělá,
zůstane u Raymonu, Focusu a Lindlau skryto 37 až 48 % porovnaných položek.

| Přínos za rok [odhad] | Pesimisticky | Realisticky | Optimisticky |
| --- | --- | --- | --- |
| Marže z položek, které web dnes neslibuje | 0,15 mil. Kč | 0,45 mil. Kč | 1,4 mil. Kč |
| Ušetřené platby za feedy | 60 tis. Kč | 120 tis. Kč | 230 tis. Kč |
| Pravděpodobnost, že to vyjde aspoň takhle | 75 % | 45 % | 15 % |

- **Marže:** 1 221 položek × 6 tis. Kč průměrného ročního obratu položky × 10 nebo 30 % × marže 20 %. Optimisticky i zmizelé
  (2 371 položek) a 50 %. Kola Raymon a Focus jsou dražší než průměr, takže odhad může být nízký.
- **Platby:** BHIT za leden až březen 2026 fakturoval 58 tis. Kč bez DPH, z toho 42 tis. byly nové feedy **[změřeno]**. Novější
  faktury nemám. IT Future ve stejné době 74,5 tis. Kč, ale 57 tis. z toho je roční servis plusSystem, který zůstane.
- **Náklad:** práce Clauda v řádu hodin, Františkovy zhruba dva dny, Pavlův soupis. Tempo určuje souběh, ne stavba.

**Měřítko:** „dodavatel má a web neslibuje“. Dnes 1 221. Cíl do 28. 2. 2027 pod 500, u převzatých dodavatelů nesoulad do 3 %.

**Varianty:** nedělat a tlačit na IT Future · jen doplňovat prázdné, tedy kroky 1 až 5 · všechno až po výpověď.
Doporučuji prostřední a o krocích 6 až 8 rozhodnout 1. 3. podle čísel.

### Když to půjde jinak

| Když | Uděláme |
| --- | --- |
| Krok 1 ukáže, že u víc než poloviny z 1 221 je „Dodání“ vyplněné a jen se nedostalo na web | Chyba je v přenosu do adminu, ne u BHIT a IT Future. Zápis nestavíme a řešíme přenos s Davidem. |
| František nezapne XML do 22. 1. | Doplňování jednoho pole půjde jeho noční SQL úlohou jako Zdraví zboží (cesta B). |
| Někdo naše doplněné „Dodání“ každou noc maže | Dodavatele rovnou převzít a u té firmy vypnout. |
| Po převzetí je nesoulad tři dny po sobě nad 5 % | Dodavatele vrátit původní firmě. Do kroku 8 běží dál. |
| Seznam od BHIT ukáže práci, kterou neumíme nahradit | BHIT necháme na tu práci, feedy převezmeme. |

## 7. Oponentura

- **Claude:** Slabé místo je krok 1. Nevím, kolik z 1 221 položek zápis do Pohody opravdu spraví. V srpnu Nikola hlásila
  položku, která byla v Pohodě v pořádku a do adminu se nepropsala. Proto napřed měřit. A 16. a 17. 12. Feed Hubu dva dny
  nefungoval překlad adres, takže nejedel skoro žádný feed. Dnes to vadí málo, po převzetí by stál web.
- **CFO:** Úspora na fakturách je malá a za leden až březen. Vyžádat od účtárny dvanáct měsíců obou firem. Zápis do živého účetního
  systému musí mít záznam a vlastní uživatelský účet, jinak ho nejde doložit auditu.
- **CSO:** Agendu „Nezařazené produkty“ lidé v Pohodě používají. Než zmizí, musí si zvyknout na Sortiment ve Feed Hubu.
  A slib na webu platí jen tehdy, když u dodavatele objednáme. U Raymonu to brzdil i kreditní limit.
- **CEO:** Dostupnost Raymonu označil v dubnu za klíčový problém a pořád tam je. Tohle je nejkratší cesta. Samotná výměna
  dodavatele IT za vlastní řešení ale není cíl. Výměnou za faktury vzniká závislost na Feed Hubu, Láďovi a Františkovi.
- **K nápadu „všechno sami“:** u BHIT dnes není co spravovat, u šesti velkých dodavatelů má nesoulad 0,8 až 2,6 %. Převzít ho
  dává smysl kvůli nezávislosti a rychlosti změn, ne kvůli dostupnosti. Proto je až na konci.

## 8. Co není ověřené

- Že `stk:availability` je opravdu „Dodání“ (shoda podle popisu a pořadí polí, ne zkouškou).
- Výkon XML importu při tisících karet. Denních změn jsou ale jen desítky až stovky.
- Fakturace obou firem po březnu 2026 a výpovědní lhůty.
- Co přesně BHIT dělá u „forem úhrad“.

Kdo vede kterého dodavatele: tabulky BHIT a IT Future v migraci 005 Feed Hubu a pošta. Zdroje: log „Spustit zdroj na serveru“ z 21. 12. 2026 · [stock.xsd](https://www.stormware.cz/schema/version_2/stock.xsd) ·
[supplier.xsd](https://www.stormware.cz/schema/version_2/supplier.xsd) ·
[podporované importy](https://www.stormware.cz/pohoda/xml/dokladyimport/) ·
[mServer](https://www.stormware.cz/pohoda/xml/mserver/) · přehledy přijatých faktur z 17. 4. až 4. 5. 2026 · pošta s BHIT, IT Future
a Františkem · `docs/pohoda-primy-zapis-2026-11-10.md`.

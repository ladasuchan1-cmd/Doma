/* Mustr příběhu: kostra, pravidla řeči podle věku, tři hotové příběhy (fungují i bez AI), zadání pro AI,
   úklid odpovědi a měření hotového textu. Čisté funkce bez stránky, zkouší je test/mustr.test.mjs. */
const Mustr = (() => {
  const VYCHOZI = {
    hafik: 'Hafík', bowie: 'Bowie',
    zaklinadlo: 'motor, start!',
    refren: 'Haf a mňau, vrrrm a tú, pomůžeme, už jsme tu!',
    kroky: [
      'Doma je klid. Dítě si hraje na místě, které dobře zná.',
      'Něco se přihodí: malý problém, kterému dítě rozumí.',
      'Dítě volá o pomoc vysílačkou. Hafík a Bowie vyrážejí.',
      'Cesta po bytě: hledají, zkoušejí, poznávají věci kolem.',
      'První pokus nevyjde. Někdo je smutný nebo má strach a řekne to nahlas.',
      'Dítě řekne zaklínadlo a zvířátka se spojí se svými autíčky.',
      'Dítě problém vyřeší samo, Hafík a Bowie mu jen pomáhají.',
      'Zklidnění: úklid, objetí, ticho, dobrou noc.',
    ],
  };

  /* Počty stran a délky vět jsou náš návrh k vyzkoušení, ne číslo ze studie. Typy otázek podle věku vycházejí z dialogického čtení. */
  const VEK = {
    2: { stran: 6, vet: '1–2', slovVeVete: 6, novych: 2, otazky: ['dopln', 'co'], popis: 'doplň slovo nebo zvuk, co to je, kde to je' },
    3: { stran: 8, vet: '2–3', slovVeVete: 8, novych: 3, otazky: ['dopln', 'co'], popis: 'doplň slovo nebo zvuk, kdo, co, kde' },
    4: { stran: 8, vet: '3–4', slovVeVete: 10, novych: 3, otazky: ['co', 'proc', 'dal', 'zazitek'], popis: 'proč, co bude dál, jak to bylo u nás' },
    5: { stran: 9, vet: '3–5', slovVeVete: 12, novych: 4, otazky: ['proc', 'dal', 'zazitek', 'hlasky'], popis: 'proč, co bude dál, jak to bylo u nás, první hláska a slabiky' },
    6: { stran: 10, vet: '4–5', slovVeVete: 13, novych: 4, otazky: ['proc', 'dal', 'zazitek', 'hlasky'], popis: 'proč, jiný konec, jak to bylo u nás, první hláska a slabiky' },
  };
  const TYPY_OTAZEK = { dopln: 'Doplň', co: 'Pojmenuj', proc: 'Přemýšlej', dal: 'Co bude dál', zazitek: 'Jak to bylo u nás', hlasky: 'Hra se slovem' };

  const TEMATA = {
    zachranari: { nazev: 'Hasiči a záchranáři', auto: 'hasičské auto', popis: 'hasiči a záchranáři: Hafík má malé hasičské auto se žebříkem, Bowie sanitku se srdíčkem' },
    zavody: { nazev: 'Závodní auta', auto: 'závodní auto', popis: 'závodní auta: Hafík má závodní auto s číslem, Bowie jezdí se sanitkou v depu' },
    policie: { nazev: 'Policisté', auto: 'policejní auto', popis: 'policisté: Hafík má policejní auto s hvězdou, Bowie sanitku se srdíčkem' },
    jine: { nazev: 'Něco jiného', auto: 'zelené auto', popis: 'vlastní zájem dítěte, Hafík má zelené autíčko s tlapkou, Bowie sanitku se srdíčkem' },
  };
  const ZAPLETKY = {
    hledani: { nazev: 'Ztracená hračka', popis: 'ztratí se oblíbená hračka a dítě ji najde', bezAi: true },
    tma: { nazev: 'Strach ze tmy', popis: 'večer je ve tmě vidět velký stín a dítě zjistí, že je to jeho vlastní stín', bezAi: true },
    uklid: { nazev: 'Uklízení hraček', popis: 'hračky na zemi brání autům v jízdě a dítě vymyslí, jak je uklidit', bezAi: true },
    kolinko: { nazev: 'Bolavé kolínko', popis: 'dítě si odře koleno, Bowie ho ošetří a dítě si samo nalepí náplast' },
    deleni: { nazev: 'Půjčíme si to?', popis: 'dvě děti chtějí stejnou hračku a dítě najde způsob, jak se vystřídat' },
    vztek: { nazev: 'Když je vztek', popis: 'něco se nepovede a dítě má vztek, pojmenuje ho a najde, co mu pomůže' },
    skolka: { nazev: 'Poprvé do školky', popis: 'dítě se chystá do školky, trochu se bojí a zároveň těší' },
    vlastni: { nazev: 'Vlastní nápad', popis: '' },
  };
  /* Čtyři domovy, které jsou namalované. Textil a stěna se dají přebarvit. */
  const DOMOVY = {
    dub: { nazev: 'Bílý dub', popis: 'světlý dubový nábytek, bílé stěny, vzdušné a jednoduché' },
    borovice: { nazev: 'Teplá borovice', popis: 'medově teplé borovicové dřevo, krémové stěny, útulné' },
    orech: { nazev: 'Tmavý ořech', popis: 'tmavý ořechový nábytek, světle šedé stěny, moderní' },
    barevny: { nazev: 'Barevný', popis: 'barevně natřený nábytek, bílé stěny, hravé' },
  };
  const HLASKY = {
    zadna: { nazev: 'Bez hlásky', znaky: '', hra: ['Slabiky na tleskání', 'Řekněte pomalu nové slovo a na každou část tleskněte. Pak to dítě zkusí samo. Která slova z příběhu jsou krátká a která dlouhá?'] },
    td: { nazev: 'Ť, Ď, Ň', znaky: 'ťďň', hra: ['Ťapání po stole', 'Ťapejte prsty po stole: ťap, ťap, ťap. Potom ťukejte: ťuk, ťuk. A nakonec ochutnejte: ňam, ňam. Střídejte rychlost i hlasitost.'] },
    kg: { nazev: 'K, G', znaky: 'kg', hra: ['Kdo to volá?', 'Jeden dělá slepičku ko-ko-ko nebo husu ga-ga-ga, druhý hádá, kdo to byl. Pak si vyměňte role.'] },
    sz: { nazev: 'S, Z, C', znaky: 'szc', hra: ['Had a pneumatika', 'Syčte jako had: dlouze sssss a krátce s-s-s. Kdo vydrží déle? Zuby jsou u sebe, pusa se usmívá.'] },
    sc: { nazev: 'Š, Ž, Č', znaky: 'šžč', hra: ['Vlak a mašinka', 'Rozjeďte vlak: š-š-š-š pomalu, pak rychle, a na konci čččč, vlak brzdí. Pusa je dopředu jako kapřík.'] },
    l: { nazev: 'L', znaky: 'l', hra: ['Písnička na la', 'Zazpívejte oblíbenou písničku jen na la-la-la. Pusa je otevřená a jazyk cinká nahoře za zuby.'] },
    r: { nazev: 'R, Ř', znaky: 'rř', hra: ['Motory na koberci', 'Startujte auta: vrrrm! Jen na hraní. Když dítě řekne R po svém, neopravujte ho, jen slovo klidně zopakujte správně. R a Ř se obvykle usazují až kolem pěti let.'] },
  };

  /* ---------- tři příběhy napsané předem ----------
     t = plné znění (4 roky a víc), k = kratší věty (2–3 roky). Jména jen v prvním pádě, děj v přítomném čase,
     takže text sedí na kterékoli jméno bez skloňování. qm / qv = otázka pro mladší a starší. */
  const PRIBEHY = {
    hledani: {
      nazev: 'Kde je {h}?',
      slova: [
        { slovo: 'vysílačka', koren: 'vysílač', vysvetleni: 'přístroj, kterým mluvíme s někým, kdo je daleko' },
        { slovo: 'maják', koren: 'maják', vysvetleni: 'světlo na střeše auta, které spěchá na pomoc' },
        { slovo: 'pátrat', koren: 'pátr', vysvetleni: 'pozorně hledat, až to najdeme' },
      ],
      strany: [
        { misto: 'pokoj', doba: 'den', postavy: ['dite', 'hafik', 'hracka'], podoba: 'zvlast', poza: 'sedi', nalada: 'radost', zvuk: 'Vrrrm!',
          t: 'Na koberci vede silnice. Vrrrm, jede po ní {auto}! Řídí ho {p}. V tlapce drží vysílačku a hlásí: „Haf, haf! Cesta je volná.“',
          k: 'Vrrrm! Jede {auto}. Řídí ho {p}. Má vysílačku a volá: „Haf, haf!“',
          qm: ['dopln', 'Auto jede a dělá…', 'Vrrrm! Auto jede po silnici.'],
          qv: ['co', 'Co drží {p} v tlapce? K čemu to je?', 'Ano, vysílačku. Vysílačkou mluvíme na dálku.'] },
        { misto: 'pokoj', doba: 'den', postavy: ['dite', 'hafik'], podoba: 'zvlast', poza: 'vysilacka', nalada: 'starost', zvuk: 'Haló, haló!',
          t: '{d} se rozhlíží. Kde je {h}? Na polici ne. V posteli taky ne. {d} vezme vysílačku a volá: „Haló, haló! {h} je pryč!“',
          k: 'Kde je {h}? V posteli ne. Na polici ne. {d} volá do vysílačky: „Haló!“',
          qm: ['co', 'Kde už jsme hledali? Ukaž.', 'V posteli nic není. Na polici taky ne.'],
          qv: ['proc', 'Jak je teď {d}? Podle čeho to poznáme?', '{d} má starost. Obočí jde nahoru a pusa dolů.'] },
        { misto: 'pokoj', doba: 'den', postavy: ['hafik', 'dite', 'bowie'], podoba: 'zvlast', poza: 'mava', nalada: 'radost', zvuk: 'Tú-tá, tú-tá!',
          t: 'Chrrr, cvak! Z vysílačky se ozve {k}: „Mňau, už jedu!“ Na střeše sanitky bliká maják. {r}',
          k: 'Cvak! „Mňau, už jedu!“ volá {k}. Na střeše bliká maják. {r}',
          qm: ['dopln', 'Pomůžeme, už jsme…', 'Už jsme tu! Zkusíme celou říkanku spolu?'],
          qv: ['proc', 'Proč na sanitce bliká maják?', 'Aby všichni věděli, že auto spěchá na pomoc.'] },
        { misto: 'obyvak', doba: 'den', postavy: ['hafik', 'dite', 'bowie'], podoba: 'zvlast', poza: 'ukazuje', nalada: 'klid', hafik: 'cmucha', zvuk: 'Čmuch, čmuch!',
          t: '„Budeme pátrat,“ řekne {d}. Pátrají pod stolem. Pátrají za gaučem. Čmuch, čmuch, čmuch! {r} Ale {h} tu není.',
          k: 'Čmuch, čmuch! Všichni pátrají. Pátrají pod stolem. Pátrají za gaučem. {r}',
          qm: ['co', 'Co všechno tu vidíš? Ukaž a řekni.', 'Vidíš polštář. Je to velký měkký polštář.'],
          qv: ['co', 'Co dělá ten, kdo pátrá?', 'Pátrat znamená pozorně hledat. Podívá se pod stůl i za gauč.'] },
        { misto: 'kuchyn', doba: 'den', postavy: ['hafik', 'dite', 'bowie'], podoba: 'zvlast', poza: 'stoji', nalada: 'starost', rekvizita: 'jablko', zvuk: 'Ššš, ššš…',
          t: 'V kuchyni auto couvne, popojede a uvízne u lednice. Kola se točí naprázdno: ššš, ššš. Maják zhasne. „Takhle to nejde,“ vzdychne {k}.',
          k: 'V kuchyni auto uvízne. Kola dělají: ššš, ššš. Maják zhasne. Ach jo!',
          qm: ['dopln', 'Kola se točí a dělají…', 'Ššš, ššš. Kola se točí, ale auto stojí.'],
          qv: ['dal', 'Auto uvízlo. Co bychom mohli zkusit?', 'Dobrý nápad! A co když to nepůjde ani tak?'] },
        { misto: 'kuchyn', doba: 'den', postavy: ['hafik', 'dite', 'bowie'], podoba: 'promena', poza: 'raduje', nalada: 'radost', zvuk: 'Motor, start!',
          t: '{d} má nápad. Zvedne ruce a řekne zaklínadlo: „{p}, {z} {k}, {z}“ Z tlapek jsou kola. Z ocásku je anténa. Maják zase svítí!',
          k: '{d} zvedne ruce: „{p}, {z} {k}, {z}“ Z tlapek jsou kola! Maják svítí!',
          qm: ['dopln', 'Zvedněte ruce a řekněte to spolu: motor…', 'Motor, start! A z tlapek jsou kola.'],
          qv: ['hlasky', 'Vytleskejte: ma-ják. A teď vy-sí-lač-ka. Kolikrát jste tleskli?', 'Maják má dvě části, vysílačka čtyři.'] },
        { misto: 'kuchyn', doba: 'den', postavy: ['hafik', 'dite', 'hracka', 'bowie'], podoba: 'spojeni', poza: 'drzi', nalada: 'radost', zvuk: 'Hop!',
          t: '{r} Maják svítí do tmy pod skříňku. Něco tam je! {d} si lehne na bříško, natáhne ruku a… hop! {h} je venku!',
          k: '{r} Maják svítí pod skříňku. {d} natáhne ruku a… hop! Tady je {h}!',
          qm: ['co', 'Kde byla hračka schovaná?', 'Pod skříňkou, ve tmě. A kdo ji našel?'],
          qv: ['dal', 'Nejdřív jen první věty: co asi maják najde?', 'Myslíš? Podíváme se, jestli to vyjde.'] },
        { misto: 'pokoj', doba: 'vecer', postavy: ['hafik', 'dite', 'hracka', 'bowie'], podoba: 'zvlast', poza: 'sedi', nalada: 'klid', zvuk: 'Vrrr, vrrr…',
          t: '{h} je zase doma. „Pátrání skončilo, dobrá práce!“ hlásí vysílačka. {k} přede: vrrr, vrrr. {p} zívá: uááá. Dobrou noc, parto.',
          k: '{h} je doma. Pátrání skončilo. „Dobrou noc,“ hlásí vysílačka. {k} přede: vrrr, vrrr.',
          qm: ['dopln', '{k} přede a dělá…', 'Vrrr. Je spokojená a chce se jí spát.'],
          qv: ['zazitek', 'Ztratilo se nám někdy něco? Kde to nakonec bylo?', 'Vzpomínám si. A kdo to tenkrát našel?'] },
      ],
      kratke: [0, 1, 2, 3, 5, 6, 7],
      po: { obrazy: [1, 3, 6], prevypraveni: ['Nejdřív {h} zmizí.', 'Potom všichni pátrají.', 'Nakonec {d} najde hračku pod skříňkou.'],
        aktivita: 'Schovejte doma hračku a pátrejte spolu: samá voda, přihořívá, hoří! Kdo pátrá, hlásí do vysílačky z kostky, kde právě je.',
        zitra: 'Ráno: „Budeme pátrat po druhé ponožce.“ Venku: „Vidíš maják? Kam asi auto spěchá?“' },
    },
    tma: {
      nazev: 'Kdo je ten stín?',
      slova: [
        { slovo: 'stín', koren: 'stín', vysvetleni: 'tmavý obrázek na zdi, když stojíme před světlem' },
        { slovo: 'světlomet', koren: 'světlomet', vysvetleni: 'silné světlo, které svítí daleko' },
        { slovo: 'šeptat', koren: 'šept', vysvetleni: 'mluvit úplně potichu' },
      ],
      strany: [
        { misto: 'loznice', doba: 'vecer', postavy: ['hafik', 'dite', 'hracka', 'bowie'], podoba: 'zvlast', poza: 'drzi', nalada: 'klid', zvuk: 'Cvak!',
          t: 'Venku se stmívá. {d} má pyžamo a čisté zuby. {h} už je taky tady. „Dobrou noc,“ šeptají všichni. Cvak, velké světlo zhasne.',
          k: 'Je večer. {d} má pyžamo. „Dobrou noc,“ šeptají všichni. Cvak!',
          qm: ['co', 'Kdo všechno jde spát? Ukaž.', 'Jde spát pejsek i kotě.'],
          qv: ['zazitek', 'Co děláme my, než jdeme spát?', 'Umyjeme zuby, přečteme si a zhasneme.'] },
        { misto: 'loznice', doba: 'noc', postavy: ['dite', 'hracka'], podoba: 'zvlast', poza: 'stoji', nalada: 'starost', zvuk: 'Šust!',
          t: 'Šust! Co to bylo? Na stěně je velký stín. Má dlouhé ruce. {d} se trochu bojí. „Kdo je tam?“ ptá se šeptem.',
          k: 'Šust! Na stěně je stín. Velký stín! „Kdo je tam?“ šeptá {d}.',
          qm: ['dopln', 'Potichu jako myška: „Kdo je…“', '„Kdo je tam?“ šeptá {d}.'],
          qv: ['proc', 'Proč se {d} bojí? Čeho se občas bojíme my?', 'Ve tmě věci vypadají jinak. To je v pořádku.'] },
        { misto: 'loznice', doba: 'noc', postavy: ['hafik', 'dite', 'bowie'], podoba: 'zvlast', poza: 'vysilacka', nalada: 'klid', zvuk: 'Píp, píp!',
          t: 'Píp, píp! Zapne se vysílačka. „Haf, slyšíme tě,“ šeptá {p}. „Mňau, už jedeme,“ šeptá {k}. {r}',
          k: 'Píp, píp! „Haf, už jedeme,“ šeptá {p}. {r}',
          qm: ['dopln', 'Vysílačka dělá píp…', 'Píp, píp! Někdo nám volá.'],
          qv: ['co', 'Umíme zašeptat celou říkanku?', 'Teď ji řekneme nahlas. Co je těžší?'] },
        { misto: 'loznice', doba: 'noc', postavy: ['hafik', 'dite', 'bowie'], podoba: 'zvlast', poza: 'ukazuje', nalada: 'prekvapeni', zvuk: 'Haf! Sss!',
          t: '{p} na stín zaštěká: haf! Stín nic. {k} na stín zasyčí: sss! Stín nic. „To nepomáhá,“ diví se {p}. {r}',
          k: '{p} štěká: haf! Stín nic. {k} syčí: sss! Stín nic. {r}',
          qm: ['dopln', 'Pejsek dělá haf. A kotě syčí…', 'Sss! Syčí jako had.'],
          qv: ['dal', 'Stín se nehýbe. Co by mohlo pomoct?', 'To zkusíme! A co by udělalo světlo?'] },
        { misto: 'loznice', doba: 'noc', postavy: ['hafik', 'dite', 'bowie'], podoba: 'promena', poza: 'raduje', nalada: 'radost', zvuk: 'Motor, start!',
          t: '{d} se zhluboka nadechne a řekne zaklínadlo: „{p}, {z} {k}, {z}“ Z tlapek jsou kola. Cvak! Rozsvítí se světlomet.',
          k: '{d} řekne: „{p}, {z} {k}, {z}“ Cvak! Svítí světlomet!',
          qm: ['dopln', 'Řekněte to spolu: motor…', 'Motor, start! A svítí světlomet.'],
          qv: ['hlasky', 'Vytleskejte: svět-lo-met. Která část je první?', 'Svět. Světlomet dělá světlo.'] },
        { misto: 'loznice', doba: 'noc', postavy: ['hafik', 'dite', 'bowie'], podoba: 'spojeni', poza: 'mava', nalada: 'radost', zvuk: 'Ťap, ťap!',
          t: 'Světlomet svítí na stěnu. {d} zvedne ruku. Stín zvedne ruku taky! {d} poskočí. Stín poskočí taky! „Vždyť to jsem já!“ směje se {d}.',
          k: 'Světlomet svítí. {d} mává. Stín mává taky! „To jsem já!“ směje se {d}. {r}',
          qm: ['co', 'Kdo mává? Zamávej taky.', 'Mává stín. A teď máváme my.'],
          qv: ['proc', 'Čí je ten stín? Jak to víme?', 'Dělá všechno stejně. Je to náš stín.'] },
        { misto: 'loznice', doba: 'noc', postavy: ['hafik', 'dite', 'bowie'], podoba: 'spojeni', poza: 'raduje', nalada: 'radost', zvuk: 'Hop, hop!',
          t: 'Teď si se stínem hrají. Zajíček z prstů: hop, hop. Ptáček z dlaní: frr, frr. {r} Strach je malý jako hrášek.',
          k: 'Stín je zajíček: hop, hop! Stín je ptáček: frr, frr! {r}',
          qm: ['dopln', 'Zajíček skáče hop…', 'Hop, hop! A ptáček letí: frr.'],
          qv: ['zazitek', 'Jaké zvíře umíme ze stínu my?', 'Zkusíme to spolu u lampičky.'] },
        { misto: 'loznice', doba: 'noc', postavy: ['hafik', 'dite', 'hracka', 'bowie'], podoba: 'zvlast', poza: 'spi', nalada: 'klid', zvuk: '',
          t: 'Světlomet svítí už jen maličko. {k} přede: vrrr, vrrr. {p} zívá: uááá. „Dobrou noc, stíne,“ šeptá {d}. Pššt.',
          k: 'Světlomet svítí maličko. {k} přede: vrrr. „Dobrou noc, stíne,“ šeptá {d}. Pššt.',
          qm: ['dopln', '{p} zívá: uá…', 'Uááá. Je ospalý jako my.'],
          qv: ['dal', 'O čem se bude zdát? Vymyslete to spolu.', 'To je hezký sen. Kdo v něm ještě je?'] },
      ],
      kratke: [0, 1, 2, 3, 4, 5, 7],
      po: { obrazy: [1, 5, 7], prevypraveni: ['Nejdřív je na stěně velký stín.', 'Potom {d} rozsvítí světlomet a pozná svůj stín.', 'Nakonec všichni klidně spí.'],
        aktivita: 'Zhasněte, rozsviťte lampičku a dělejte na stěně stíny: zajíčka, ptáčka, psa. Kdo hádá, šeptá.',
        zitra: 'Venku na slunci: „Kde máš stín? Dá se mu utéct?“ V knihovně nebo u spícího miminka: „Tady šeptáme.“' },
    },
    uklid: {
      nazev: 'Překážka na silnici',
      slova: [
        { slovo: 'překážka', koren: 'překážk', vysvetleni: 'věc, která leží v cestě, a nedá se projet' },
        { slovo: 'náklad', koren: 'náklad', vysvetleni: 'věci, které auto veze' },
        { slovo: 'garáž', koren: 'garáž', vysvetleni: 'domeček pro auto' },
      ],
      strany: [
        { misto: 'pokoj', doba: 'den', postavy: ['hafik', 'dite'], podoba: 'zvlast', poza: 'stoji', nalada: 'prekvapeni', rekvizita: 'kostky', zvuk: 'Bum!',
          t: 'Na koberci vede silnice. Jenže na ní leží kostky, knížka, míč i ponožka. Vrrrm… bum! „Haf, překážka!“ hlásí {p}.',
          k: 'Vrrrm… bum! Na silnici jsou kostky. „Haf, překážka!“ volá {p}.',
          qm: ['co', 'Co leží na silnici?', 'Kostky! Barevné kostky leží na silnici.'],
          qv: ['co', 'Co je překážka? Ukaž nějakou na obrázku.', 'Překážka je věc, která stojí v cestě.'] },
        { misto: 'pokoj', doba: 'den', postavy: ['hafik', 'dite'], podoba: 'zvlast', poza: 'stoji', nalada: 'starost', rekvizita: 'kostky', zvuk: 'Brzda!',
          t: '{p} jede vlevo. Překážka! {p} jede vpravo. Zase překážka! {d} kroutí hlavou: „Tudy se nedá projet.“',
          k: '{p} jede sem. Překážka! {p} jede tam. Překážka! Ach jo.',
          qm: ['dopln', 'Auto jede a… bum! Je tam…', 'Překážka! Auto musí zastavit.'],
          qv: ['dal', 'Kudy by auto mohlo projet?', 'Zkusíme to ukázat prstem po silnici.'] },
        { misto: 'pokoj', doba: 'den', postavy: ['hafik', 'dite', 'bowie'], podoba: 'zvlast', poza: 'vysilacka', nalada: 'klid', zvuk: 'Chrrr, cvak!',
          t: '{d} bere vysílačku: „Haló, silnice je plná!“ Chrrr, cvak. „Mňau, už jedu!“ odpoví {k}. {r}',
          k: '„Haló, pomoc!“ volá {d}. „Mňau, už jedu!“ volá {k}. {r}',
          qm: ['dopln', 'Pomůžeme, už jsme…', 'Už jsme tu! Zkusíme to celé spolu?'],
          qv: ['co', 'Komu {d} volá? Co říká?', 'Volá o pomoc, protože silnice je plná.'] },
        { misto: 'pokoj', doba: 'den', postavy: ['hafik', 'dite', 'bowie'], podoba: 'zvlast', poza: 'stoji', nalada: 'starost', rekvizita: 'kostky', zvuk: 'Rach!',
          t: '{k} tlačí kostky čumáčkem: šoup, šoup. Věž se kývá a… rach! „Je to těžký náklad,“ vzdychne {k}. {r}',
          k: '{k} tlačí kostky: šoup, šoup. Rach! „Těžký náklad,“ vzdychne {k}. {r}',
          qm: ['dopln', 'Kostky spadly a udělaly…', 'Rach! Všechny kostky jsou na zemi.'],
          qv: ['proc', 'Jak je teď Bowie? Co bychom řekli kamarádce?', 'Je smutná, že to nejde. Řekneme: „Pomůžu ti.“'] },
        { misto: 'pokoj', doba: 'den', postavy: ['hafik', 'dite', 'bowie'], podoba: 'promena', poza: 'raduje', nalada: 'radost', zvuk: 'Motor, start!',
          t: '{d} ví, co s tím. Zvedne ruce a řekne zaklínadlo: „{p}, {z} {k}, {z}“ Z tlapek jsou kola. Na zádech je místo na náklad!',
          k: '{d} řekne: „{p}, {z} {k}, {z}“ Z tlapek jsou kola!',
          qm: ['dopln', 'Řekněte to spolu: motor…', 'Motor, start! A jedeme.'],
          qv: ['hlasky', 'Vytleskejte: ná-klad. A pře-káž-ka. Které slovo je delší?', 'Překážka má tři části, náklad dvě.'] },
        { misto: 'pokoj', doba: 'den', postavy: ['hafik', 'dite', 'bowie'], podoba: 'spojeni', poza: 'ukazuje', nalada: 'radost', rekvizita: 'krabice', zvuk: 'Šup, šup!',
          t: '{d} ukazuje, co kam patří. První náklad: kostky. Druhý náklad: knížky. Třetí náklad: jedna ponožka! Šup, šup, šup, všechno jede do garáže.',
          k: 'První náklad: kostky. Šup! Druhý náklad: knížky. Šup! Jedou do garáže. {r}',
          qm: ['co', 'Co auta vezou?', 'Vezou kostky a knížky. To je náklad.'],
          qv: ['co', 'Co vezli jako první a co jako poslední?', 'První kostky, poslední ponožku. Proč asi ponožku?'] },
        { misto: 'pokoj', doba: 'den', postavy: ['hafik', 'dite', 'bowie'], podoba: 'spojeni', poza: 'mava', nalada: 'radost', rekvizita: 'krabice', zvuk: 'Hotovo!',
          t: 'Kostky mají garáž v krabici. Knížky mají garáž na polici. A ponožka? Ta jede do koše! {r} Poslední překážka je pryč.',
          k: 'Kostky mají garáž v krabici. Knížky mají garáž na polici. {r}',
          qm: ['co', 'Kde bydlí kostky? A kde knížky?', 'Kostky v krabici, knížky na polici.'],
          qv: ['zazitek', 'Kde mají garáž naše hračky?', 'Půjdeme se podívat, jestli jsou doma.'] },
        { misto: 'pokoj', doba: 'vecer', postavy: ['hafik', 'dite', 'hracka', 'bowie'], podoba: 'zvlast', poza: 'sedi', nalada: 'klid', zvuk: 'Uááá…',
          t: 'Silnice je volná. {p} projede celé město: vrrrm, vrrrm. {d} zaparkuje auto do garáže. {h} už zívá. Dobrá práce, parto. Dobrou noc.',
          k: 'Silnice je volná. Vrrrm! Auto jede do garáže. {h} zívá: uááá. Dobrou noc, garáži!',
          qm: ['dopln', '{h} zívá: uá…', 'Uááá. Auto spí v garáži a my půjdeme taky.'],
          qv: ['dal', 'Jak by to dopadlo, kdyby nikdo neuklidil?', 'Vymyslete jiný konec. Klidně legrační.'] },
      ],
      kratke: [0, 1, 2, 3, 4, 5, 7],
      po: { obrazy: [0, 4, 7], prevypraveni: ['Nejdřív na silnici leží překážka.', 'Potom {d} řekne zaklínadlo a auta odvezou náklad.', 'Nakonec má všechno svou garáž.'],
        aktivita: 'Z krabice udělejte garáž a odvezte do ní hračky na kamionu, dece nebo v náručí. Kdo řídí, hlásí, jaký má náklad.',
        zitra: 'Při nákupu: „Jaký náklad veze náš vozík?“ Na chodníku: „Pozor, překážka! Kudy ji objedeme?“' },
    },
  };

  /* ---------- skládání ---------- */
  const dopln = (s, m) => String(s).replace(/\{(\w)\}|\{(auto)\}/g, (_, a, b) => m[a || b] ?? '');
  const znakyJmena = s => String(s || '').replace(/[<>{}]/g, '').trim();

  /* Hotový příběh bez AI podle nastavení. */
  function sestav(n, mustr = VYCHOZI) {
    const klic = PRIBEHY[n.zapletka] ? n.zapletka : 'hledani', P = PRIBEHY[klic], maly = n.vek <= 3;
    const m = { d: znakyJmena(n.jmeno) || 'Toník', h: znakyJmena(n.hracka?.jmeno) || 'Míša', p: mustr.hafik, k: mustr.bowie, z: mustr.zaklinadlo, r: mustr.refren, auto: TEMATA[n.tema]?.auto || TEMATA.jine.auto };
    const povolena = n.mista?.length ? n.mista : Object.keys(PRIBEHY.hledani.strany.reduce((a, s) => (a[s.misto] = 1, a), {}));
    const vyber = n.vek <= 2 ? P.kratke : P.strany.map((_, i) => i);
    const strany = vyber.map(i => {
      const s = P.strany[i], q = maly ? s.qm : s.qv;
      return { cislo: i, text: dopln(maly ? s.k : s.t, m), misto: povolena.includes(s.misto) || s.poza === 'spi' || klic !== 'hledani' ? s.misto : 'pokoj', doba: s.doba, postavy: s.postavy, podoba: s.podoba, poza: s.poza, nalada: s.nalada,
        rekvizita: s.rekvizita || '', hafik: s.hafik || '', zvuk: s.zvuk, tip: { typ: q[0], otazka: dopln(q[1], m), rozvin: dopln(q[2], m) } };
    });
    const hra = (HLASKY[n.hlaska] || HLASKY.zadna).hra;
    return { zdroj: 'mustr', nazev: dopln(P.nazev, m), refren: mustr.refren, slova: P.slova.map(x => ({ ...x })), strany,
      hra: { nazev: hra[0], postup: hra[1] },
      po: { obrazy: P.po.obrazy.map(i => Math.max(0, vyber.indexOf(i) < 0 ? vyber.findIndex(v => v >= i) : vyber.indexOf(i))), prevypraveni: P.po.prevypraveni.map(x => dopln(x, m)), aktivita: dopln(P.po.aktivita, m), zitra: dopln(P.po.zitra, m) } };
  }

  /* ---------- zadání pro AI ---------- */
  const HRACKY = { medved: 'plyšový medvěd', zajic: 'plyšový zajíc', dinosaurus: 'dinosaurus', panenka: 'panenka', robot: 'robot', auticko: 'autíčko', pejsek: 'plyšový pejsek', jina: 'plyšák' };
  const MISTA = { pokoj: 'dětský pokoj s kobercem, na kterém je silnice pro autíčka', obyvak: 'obývák s gaučem', kuchyn: 'kuchyň', koupelna: 'koupelna s vanou', loznice: 'ložnice s postelí', zahrada: 'zahrada', hriste: 'hřiště s klouzačkou a pískovištěm' };
  const REKVIZITY = ['mic', 'kostky', 'knizka', 'jablko', 'naplast', 'lampicka', 'krabice', 'deka', 'hrnicek', 'konev', 'kapky', 'kyblik'];

  function zadani(n, mustr = VYCHOZI) {
    const v = VEK[n.vek] || VEK[3], tema = TEMATA[n.tema] || TEMATA.jine, zap = ZAPLETKY[n.zapletka] || ZAPLETKY.hledani;
    const mista = (n.mista?.length ? n.mista : Object.keys(MISTA)).filter(m => MISTA[m]);
    const vlastni = (n.slova || []).slice(0, 4), stran = Math.max(5, v.stran + (n.delka === 'kratsi' ? -2 : n.delka === 'delsi' ? 2 : 0));
    const hl = HLASKY[n.hlaska];
    const jm = znakyJmena(n.jmeno) || 'Toník';
    return `Jsi autor českých knížek pro předškolní děti a spolupracuješ s klinickou logopedkou. Napiš česky jeden příběh na míru, který bude rodič číst dítěti nahlas.

KDO A KDE
Dítě: ${jm}, ${n.rod === 'z' ? 'holka' : 'kluk'}, věk ${n.vek}. Jméno správně česky skloňuj a používej ${n.rod === 'z' ? 'ženský' : 'mužský'} rod.
Oblíbená hračka: ${znakyJmena(n.hracka?.jmeno) || 'Míša'} (${HRACKY[n.hracka?.typ] || 'plyšák'}).
${mustr.hafik}: malý pejsek, který vysílačkou řídí své autíčko. ${mustr.bowie}: kočička se sanitkou, mluv o ní v ženském rodě. Oba se umějí spojit se svým autem do jedné postavy (z tlapek jsou kola), když dítě řekne zaklínadlo „${mustr.hafik}, ${mustr.zaklinadlo}“ a „${mustr.bowie}, ${mustr.zaklinadlo}“.
Téma: ${tema.popis}.${n.zajem ? ` Dítě navíc zajímá: „${n.zajem}“. Vezmi z toho jen obecný námět.` : ''}
Domov dítěte: ${n.domov?.popis ? `„${text(n.domov.popis, 200)}“` : (DOMOVY[n.domov?.styl] || DOMOVY.dub).popis}. Děj se odehrává jen na těchto místech: ${mista.map(m => `${m} = ${MISTA[m]}`).join('; ')}.
O čem to je: ${n.zapletka === 'vlastni' ? `„${n.vlastni || 'malé domácí dobrodružství'}“` : zap.popis}.

KOSTRA (drž se pořadí, kroky můžeš spojit nebo rozdělit podle počtu stran)
${mustr.kroky.map((k, i) => `${i + 1}. ${k}`).join('\n')}

ŘEČ
- Přesně ${stran} stran. Na straně ${v.vet} věty, věta nejvýš ${v.slovVeVete} slov. Přítomný čas, živá přímá řeč.
- Nových slov přesně ${Math.max(v.novych, vlastni.length)}${vlastni.length ? `, mezi nimi ${vlastni.map(s => `„${s}“`).join(', ')}` : ''}. Vybírej slova, která dítě v ${n.vek} letech nejspíš ještě samo nepoužívá, ale dají se ukázat na obrázku nebo zahrát. Každé nové slovo použij v textu nejméně třikrát, na různých stranách, a poprvé tak, aby význam vyplynul z věty.
- Refrén „${mustr.refren}“ zopakuj doslova nejméně třikrát.
- Skoro na každé straně citoslovce nebo zvuk (auta, zvířata, věci doma).${hl?.znaky ? `\n- Zařaď hodně běžných slov s hláskami ${hl.nazev}, přirozeně, bez jazykolamů.` : ''}
- Čeština musí být bezchybná, rytmická a příjemná při čtení nahlas.

OBSAH
- Problém vyřeší dítě, zvířátka jen pomáhají. První pokus nevyjde.
- Jeden pocit pojmenuj nahlas a ukaž, co s ním pomůže.
- Žádné strašení, násilí, trestání ani kázání. Nic nebezpečného k napodobení. Konec je klidný.
- Nikdy nepoužij jména, hlášky ani podobu postav z filmů, seriálů a hraček a žádné obchodní značky.

OTÁZKY PRO RODIČE
Ke každé straně jedna krátká otázka na dítě. Povolené typy pro tento věk: ${v.otazky.join(', ')} (dopln = dítě dořekne slovo nebo zvuk; co = kdo, co, kde; proc = proč, jak se kdo cítí; dal = co se stane, jiný konec; zazitek = jak to bylo u nás; hlasky = slabiky, první hláska, rým). „rozvin“ je věta, kterou rodič zopakuje a rozšíří odpověď dítěte.

ILUSTRACE
Ke každé straně vyber, co je na obrázku, jen z těchto hodnot:
misto: ${mista.join(' | ')}
doba: den | vecer | noc
postavy: pole z dite, hafik, bowie, hracka
podoba: zvlast (zvířátko a auto vedle sebe) | promena (právě se spojují) | spojeni (už jsou spojení)
poza dítěte: stoji | mava | ukazuje | vysilacka | raduje | drzi (drží hračku) | sedi | spi (jen misto loznice)
nalada: radost | klid | starost | prekvapeni
rekvizita: ${REKVIZITY.join(' | ')} | zadna
zvuk: krátké citoslovce do obrázku, nejvýš 14 znaků, nebo prázdné
Obrázek musí odpovídat textu strany a jsou na něm jen postavy, které na ní opravdu jsou. Když se námět odehrává jinde, vyber nejpodobnější povolené místo (chata = pokoj, les = zahrada).

Odpověz jen jedním objektem JSON přesně v tomto tvaru:
{"nazev":"do 6 slov","slova":[{"slovo":"základní tvar","koren":"začátek slova, který je ve všech tvarech použitých v textu stejný","vysvetleni":"dětsky, do 10 slov"}],"strany":[{"text":"","misto":"","doba":"","postavy":[],"podoba":"","poza":"","nalada":"","rekvizita":"","zvuk":"","tip":{"typ":"","otazka":"","rozvin":""}}],"hra":{"nazev":"","postup":"krátká hra se zvuky nebo slabikami ze slov příběhu, 2–3 věty"},"po":{"obrazy":[číslo strany začátku, prostředku a konce, počítáno od 1],"prevypraveni":["Nejdřív …","Potom …","Nakonec …"],"aktivita":"hra bez obrazovky na téma příběhu, 2 věty","zitra":"dvě situace, kdy rodič zítra použije nová slova, s příkladem věty"}}`;
  }

  /* Jedna strana znovu, zbytek knížky zůstává. */
  function zadaniStrany(p, i, n, mustr = VYCHOZI, prani = '') {
    const v = VEK[n.vek] || VEK[3];
    return `Upravuješ jednu stranu české knížky pro dítě (věk ${n.vek}). Jména: dítě ${znakyJmena(n.jmeno) || 'Toník'}, hračka ${znakyJmena(n.hracka?.jmeno) || 'Míša'}, ${mustr.hafik} (pejsek s autem), ${mustr.bowie} (kočička se sanitkou, ženský rod).
Celý příběh:
${p.strany.map((s, j) => `${j + 1}. ${s.text}`).join('\n')}

Přepiš jen stranu ${i + 1}, aby navazovala na předchozí i další. Na straně ${v.vet} věty, věta nejvýš ${v.slovVeVete} slov, přítomný čas. Nech v ní nová slova a refrén, pokud v ní jsou.${prani ? ` Přání rodiče: „${prani}“.` : ' Udělej ji zvukomalebnější a živější.'}
Bez obchodních značek a postav z filmů a seriálů. Odpověz jen JSON: {"text":"","zvuk":"krátké citoslovce nebo prázdné","tip":{"typ":"${v.otazky.join('|')}","otazka":"","rozvin":""}}`;
  }

  /* ---------- úklid odpovědi ---------- */
  const text = (x, max, jinak = '') => (typeof x === 'string' || typeof x === 'number' ? String(x) : jinak).replace(/\s+/g, ' ').trim().slice(0, max);
  const zvolene = (x, moznosti, jinak) => (moznosti.includes(x) ? x : jinak);

  function uklid(syrovy, n, mustr = VYCHOZI) {
    if (!syrovy || typeof syrovy !== 'object' || !Array.isArray(syrovy.strany)) return null;
    const mista = n.mista?.length ? n.mista : Object.keys(MISTA), v = VEK[n.vek] || VEK[3];
    const strany = syrovy.strany.filter(s => s && text(s.text, 900)).slice(0, 14).map(s => {
      const misto = zvolene(s.misto, mista, mista[0]), postavy = Array.isArray(s.postavy) ? [...new Set(s.postavy.filter(x => ['dite', 'hafik', 'bowie', 'hracka'].includes(x)))] : [];
      return { text: text(s.text, 900), misto, doba: zvolene(s.doba, ['den', 'vecer', 'noc'], 'den'), postavy: postavy.length ? postavy : ['dite', 'hafik', 'bowie'],
        podoba: zvolene(s.podoba, ['zvlast', 'promena', 'spojeni'], 'zvlast'), poza: zvolene(s.poza, ['stoji', 'mava', 'ukazuje', 'vysilacka', 'raduje', 'drzi', 'sedi', 'spi'], 'stoji'),
        nalada: zvolene(s.nalada, ['radost', 'klid', 'starost', 'prekvapeni'], 'radost'), rekvizita: zvolene(s.rekvizita, REKVIZITY, ''), zvuk: text(typeof s.zvuk === 'string' ? s.zvuk.replace(/[„“”»«"]/g, '') : '', 18),
        tip: { typ: zvolene(s.tip?.typ, Object.keys(TYPY_OTAZEK), v.otazky[0]), otazka: text(s.tip?.otazka, 220), rozvin: text(s.tip?.rozvin, 220) } };
    });
    if (strany.length < 3) return null;
    const slova = (Array.isArray(syrovy.slova) ? syrovy.slova : []).map(s => ({ slovo: text(s?.slovo, 40), koren: text(s?.koren, 40), vysvetleni: text(s?.vysvetleni, 140) })).filter(s => s.slovo).slice(0, 6);
    const obrazy = Array.isArray(syrovy.po?.obrazy) ? syrovy.po.obrazy.map(x => Math.round(Number(x)) - 1).filter(x => x >= 0 && x < strany.length).slice(0, 3) : [];
    const hra = (HLASKY[n.hlaska] || HLASKY.zadna).hra;
    return { zdroj: 'ai', nazev: text(syrovy.nazev, 70, 'Nový příběh') || 'Nový příběh', refren: mustr.refren, slova, strany,
      hra: { nazev: text(syrovy.hra?.nazev, 60) || hra[0], postup: text(syrovy.hra?.postup, 400) || hra[1] },
      po: { obrazy: obrazy.length === 3 ? obrazy : [0, Math.floor(strany.length / 2), strany.length - 1],
        prevypraveni: [0, 1, 2].map(i => text(syrovy.po?.prevypraveni?.[i], 140) || ['Nejdřív…', 'Potom…', 'Nakonec…'][i]), aktivita: text(syrovy.po?.aktivita, 400), zitra: text(syrovy.po?.zitra, 400) } };
  }

  /* ---------- měření textu ---------- */
  const holy = s => String(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const slovaTextu = s => String(s).toLowerCase().match(/\p{L}+/gu) || [];
  const vety = s => String(s).split(/(?<=[.!?…])["“”»]?\s+|(?<=[.!?…]["“”»])\s+/u).map(x => x.trim()).filter(x => slovaTextu(x).length);
  /* Podle čeho se pozná nové slovo v různých tvarech: kořen od AI, a kdyby v textu neseděl, začátek slova. */
  const koreny = s => { const z = holy(s.slovo).split(' ')[0] || '', k = holy(s.koren || '').split(' ')[0] || ''; return [...new Set([k, z.length > 5 ? z.slice(0, -2) : z.length > 3 ? z.slice(0, -1) : z])].filter(Boolean); };
  const jeSlovo = (s, w) => { const m = w.toLowerCase(); return koreny(s).some(k => (k.length > 3 ? m.includes(k) : m.startsWith(k) && m.length < k.length + 5)); };
  const pocet = (s, t) => slovaTextu(t).filter(w => jeSlovo(s, w)).length;
  /* Text strany po kouscích: nové slovo, refrén, zbytek. Stejně ho kreslí knížka i tisk. */
  function kousky(t, slova, refren) {
    const v = [], pridej = (s, druh = '') => { if (s) v.push({ t: s, druh }); };
    (refren ? t.split(refren) : [t]).forEach((cast, i) => {
      if (i) pridej(refren, 'refren');
      let od = 0; for (const m of cast.matchAll(/\p{L}+/gu)) if (slova.some(s => jeSlovo(s, m[0]))) { pridej(cast.slice(od, m.index)); pridej(m[0], 'slovo'); od = m.index + m[0].length; }
      pridej(cast.slice(od));
    });
    return v;
  }
  const ZNACKY = /(tlapkov\p{L}* patrol\p{L}*|paw patrol|mcqueen|hot ?wheels|power rangers|transformer\p{L}*|bumblebee|optimus|disney|pixar|marvel|spider-?man|batman|superman|ledov\p{L}* královstv\p{L}*|(?<!\p{L})elsa(?!\p{L})|lego(?!\p{L})|duplo|playmobil|ikea|peppa|bluey|minecraft|pok[eé]mon|pikachu|šmoul\p{L}*|mimoň\p{L}*|mickey|minnie|super mario|(?<!\p{L})krteč\p{L}*|máš\p{L}* a medvěd\p{L}*|hello kitty|barbie|toy story|nintendo|playstation|youtube|morfuj\p{L}*)/giu;
  const znacky = t => [...new Set((String(t).match(ZNACKY) || []).map(x => x.trim()))];

  function kontrola(p, n) {
    const v = VEK[n.vek] || VEK[3], cely = p.strany.map(s => s.text).join(' ');
    const v2 = p.strany.flatMap(s => vety(s.text)).filter(x => !holy(p.refren).includes(holy(x)));
    const delky = v2.map(x => slovaTextu(x).length), prumer = delky.length ? delky.reduce((a, b) => a + b, 0) / delky.length : 0;
    const dlouhe = delky.filter(d => d > v.slovVeVete).length;
    const r = holy(p.refren), refrenu = r ? holy(cely).split(r).length - 1 : 0;
    const slova = p.slova.map(s => ({ slovo: s.slovo, pocet: pocet(s, cely) }));
    const otazek = p.strany.filter(s => s.tip?.otazka).length, zvuku = p.strany.filter(s => s.zvuk).length;
    const hl = HLASKY[n.hlaska], sHlaskou = hl?.znaky ? slovaTextu(cely).filter(w => [...hl.znaky].some(z => w.includes(z))).length : 0;
    const nalez = p.strany.flatMap((s, i) => znacky(s.text + ' ' + s.zvuk).map(z => ({ strana: i + 1, znacka: z })));
    const celkem = slovaTextu(cely).length;
    return { slova, refrenu, prumer, limit: v.slovVeVete, dlouhe, vet: delky.length, otazek, zvuku, stran: p.strany.length, sHlaskou, hlaska: hl?.znaky ? hl.nazev : '', znacky: nalez, celkem, minut: Math.max(3, Math.round(celkem / 70 + otazek * 0.4)) };
  }

  /* ---------- zadání pro fotky a popis domova ---------- */
  const FOTKY = {
    dite: 'Rodič vybral fotku, aby se podle ní nastavila kreslená postavička dítěte. Popiš jen vnější vzhled potřebný pro kreslení. Nikoho nepojmenovávej a neodhaduj totožnost, původ, zdraví, věk ani náladu. Vyber nejbližší účes, i když nesedí úplně: kratke = krátké vlasy, kudrnate = vlnité nebo kudrnaté, dlouhe = rozpuštěné pod ramena, mikado = po bradu až po ramena, culiky = sepnuté do culíků, copů nebo ohonu. Když vlasy nejsou vidět, třeba pod čepicí, dej za účes i barvu vlasů prázdný text. Barvy vyber tak, jak vypadají na denním světle, a ber převažující odstín, ne odlesk ani stín. Odpověz jen JSON: {"jeTam":true,"vlasy":"kratke|kudrnate|dlouhe|mikado|culiky","barvaVlasu":"#RRGGBB","plet":"#RRGGBB","bryle":false,"triko":"#RRGGBB","popis":"česky, jen vlasy, brýle a oblečení, do 12 slov"}. Když na fotce žádná osoba není, vrať {"jeTam":false}.',
    hracka: 'Rodič vybral fotku oblíbené hračky dítěte, aby se podle ní nastavila její kresba. Vyber nejbližší druh a hlavní barvu. Pokud jde o postavu z filmu, seriálu nebo o značkovou hračku, nepiš její jméno ani značku a popiš ji obecně. Odpověz jen JSON: {"jeTam":true,"typ":"medved|zajic|dinosaurus|panenka|robot|auticko|pejsek|jina","barva":"#RRGGBB","popis":"česky, do 10 slov"}. Když na fotce žádná hračka není, vrať {"jeTam":false}.',
    domov: 'Rodič vybral fotku pokoje, aby se podle ní nastavily barvy místností v ilustracích. Popiš jen nábytek, barvy a materiály, lidi na fotce ignoruj a nezmiňuj značky nábytku. Vyber nejbližší styl: dub = světlé dřevo a bílé stěny, borovice = teplé medové dřevo a krémové stěny, orech = tmavé dřevo a šedé stěny, barevny = barevně natřený nábytek. Odpověz jen JSON: {"jeTam":true,"styl":"dub|borovice|orech|barevny","textil":"#RRGGBB sedačky, závěsů nebo peřin","stena":"#RRGGBB světlý odstín stěny","popis":"česky, do 14 slov"}. Když na fotce není místnost, vrať {"jeTam":false}.',
  };
  const zadaniDomova = popis => `Rodič popsal, jak to vypadá u nich doma: „${text(popis, 400)}“. Převeď popis na nastavení ilustrací. Styly: dub = světlé dřevo a bílé stěny, borovice = teplé medové dřevo a krémové stěny, orech = tmavé dřevo a šedé stěny, barevny = barevně natřený nábytek. Neuváděj značky nábytku. Odpověz jen JSON: {"styl":"dub|borovice|orech|barevny","textil":"#RRGGBB sedačky, závěsů a peřin","stena":"#RRGGBB světlý odstín stěny","popis":"česky, do 14 slov"}`;

  return { VYCHOZI, VEK, TYPY_OTAZEK, TEMATA, ZAPLETKY, HLASKY, HRACKY, MISTA, REKVIZITY, FOTKY, DOMOVY, sestav, zadani, zadaniStrany, zadaniDomova, uklid, kontrola, kousky, znacky, vety, slovaTextu, PRIBEHY };
})();
if (typeof globalThis !== 'undefined') globalThis.Mustr = Mustr;

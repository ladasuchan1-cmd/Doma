/* Aplikace: knížka, nastavení, knihovnička, mustr a rešerše. Texty od AI, z databáze i od rodiče se vkládají jen jako text, nikdy jako HTML. */
{
  'use strict';
  const M = Mustr, $ = s => document.querySelector(s), kopie = o => JSON.parse(JSON.stringify(o));
  const VSECHNA_MISTA = Object.keys(M.MISTA), NAZVY_MIST = { pokoj: 'Dětský pokoj', obyvak: 'Obývák', kuchyn: 'Kuchyň', koupelna: 'Koupelna', loznice: 'Ložnice', zahrada: 'Zahrada', hriste: 'Hřiště' };
  const VYCHOZI_N = { jmeno: 'Toník', rod: 'm', vek: 3, dite: { vlasy: 'kratke', barvaVlasu: '', plet: '', bryle: false, triko: '' }, hracka: { jmeno: 'Míša', typ: 'medved', barva: '' }, domov: { styl: 'dub', textil: '', stena: '', popis: '' }, mista: [...VSECHNA_MISTA], tema: 'zachranari', zajem: '', zapletka: 'hledani', vlastni: '', hlaska: 'zadna', slova: [], delka: 'stredni', otazky: true };
  const VLASY = { kratke: 'Krátké', kudrnate: 'Kudrnaté', mikado: 'Mikádo', dlouhe: 'Dlouhé', culiky: 'Culíky' };
  const HRACKY = { medved: 'Medvěd', zajic: 'Zajíc', pejsek: 'Pejsek', jina: 'Usínáček', panenka: 'Panenka', dinosaurus: 'Dinosaurus', robot: 'Robot', auticko: 'Autíčko' };
  const BARVY = {
    barvaVlasu: { '': ['#AD8D66', 'světle hnědé'], '#DDBE84': ['', 'blond'], '#7B4F31': ['', 'hnědé'], '#33271F': ['', 'tmavé'], '#B8602F': ['', 'zrzavé'] },
    plet: { '': ['#EDD5BF', 'světlá'], '#E2B48C': ['', 'zlatavá'], '#C08A5E': ['', 'snědá'], '#8E5B3C': ['', 'hnědá'], '#654130': ['', 'tmavě hnědá'] },
    triko: { '': ['#CD5249', 'červené'], '#4C83AD': ['', 'modré'], '#5E9A6B': ['', 'zelené'], '#E3AE3D': ['', 'žluté'], '#D98AA5': ['', 'růžové'], '#7D6AA6': ['', 'fialové'] },
    hracka: { '': ['#D9D5C8', 'původní'], '#B98352': ['', 'hnědá'], '#D9C8AE': ['', 'béžová'], '#9AA4AB': ['', 'šedá'], '#E39BB0': ['', 'růžová'], '#6FA0C4': ['', 'modrá'], '#7FAE79': ['', 'zelená'] },
    textil: { '': ['#8FA6BD', 'šedomodré'], '#7FA183': ['', 'zelené'], '#D9A441': ['', 'hořčicové'], '#CF7F6B': ['', 'cihlové'], '#D7A6B3': ['', 'růžové'], '#B9B2A6': ['', 'béžové'] },
    stena: { '': ['#F6F3EC', 'jak jsou namalované'], '#DCE8DD': ['', 'světle zelené'], '#D9E6EE': ['', 'světle modré'], '#F6E6C9': ['', 'pískové'], '#F3DCD6': ['', 'růžové'] },
  };
  const S = { n: kopie(VYCHOZI_N), mustr: kopie(M.VYCHOZI), pribeh: null, id: null, precteno: 0, malby: null, objednano: 0, strana: 0, panel: 'dite', zmeneno: false, celemalby: true, pise: null, knihy: [], sample: undefined, fotky: null, stahovani: undefined, sklad: 'ceka' };

  /* ---------- drobní pomocníci ---------- */
  function e(znacka, vl = {}, ...deti) {
    const el = document.createElement(znacka);
    for (const [k, v] of Object.entries(vl)) { if (v == null || v === false) continue; if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else if (k === 'class') el.className = v; else if (k in el && typeof v !== 'string') el[k] = v; else el.setAttribute(k, v === true ? '' : v); }
    el.append(...deti.flat(Infinity).filter(d => d != null && d !== false)); return el;
  }
  const svg = (d, vb = '0 0 24 24', tr = '') => { const N = 'http://www.w3.org/2000/svg', s = document.createElementNS(N, 'svg'), p = document.createElementNS(N, 'path'); s.setAttribute('viewBox', vb); s.setAttribute('aria-hidden', 'true'); p.setAttribute('d', d); if (tr) s.setAttribute('class', tr); s.append(p); return s; };
  const TLAPKA = 'M12 12c3.4 0 6 3.2 6 5.6 0 2-1.6 3-3.4 2.7-1-.2-1.7-.4-2.6-.4s-1.600.2-2.600.4C7.600 20.600 6 19.600 6 17.600 6 15.200 8.600 12 12 12zM4.600 9c1.300 0 2.300 1.300 2.300 2.800S5.900 14.400 4.600 14.400 2.400 13.200 2.400 11.700 3.300 9 4.600 9zM19.400 9c1.300 0 2.200 1.200 2.200 2.700s-.9 2.700-2.200 2.700-2.300-1.100-2.300-2.600S18.100 9 19.400 9zM8.800 3.600c1.400 0 2.400 1.400 2.400 3s-.9 2.900-2.300 2.900-2.400-1.300-2.400-2.900.9-3 2.300-3zM15.200 3.600c1.400 0 2.300 1.400 2.300 3s-1 2.900-2.400 2.900-2.300-1.300-2.300-2.900 1-3 2.400-3z';
  const kratke = (x, d) => new Intl.DateTimeFormat('cs-CZ', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(x || d));
  const cislo = (x, d = 1) => x.toLocaleString('cs-CZ', { maximumFractionDigits: d });
  const krat = (k, a, b, c) => (k === 1 ? a : k > 1 && k < 5 ? b : c);
  let cekaNaKlid = 0;
  const pozdeji = (f, ms) => { clearTimeout(cekaNaKlid); cekaNaKlid = setTimeout(f, ms); };

  /* ---------- kreslení obrázků ---------- */
  const popisy = new WeakMap();
  const hlidac = koren => new IntersectionObserver(z => z.forEach(x => { const p = popisy.get(x.target); if (p) { p.videt = x.isIntersecting; if (p.videt) vykresli(x.target); } }), { root: koren, rootMargin: koren ? '0px 100%' : '300px 0px' });
  let hlidacKnihy = null; const hlidacStranky = hlidac(null);
  /* Plátno dostane popis obrázku a nakreslí se, až když je (skoro) vidět. Novější popis vždy vyhraje. */
  function obrazek(c, kresli, kde = hlidacStranky) { const p = popisy.get(c); popisy.set(c, { kresli, stav: 0, videt: p?.videt }); kde?.observe(c); if (p?.videt) vykresli(c); return c; }
  async function vykresli(c) {
    const p = popisy.get(c); if (!p || p.stav) return; p.stav = 1; const obal = c.closest('.obr');
    const w = Math.min(1600, Math.max(240, Math.round((c.clientWidth || 320) * Math.min(2, globalThis.devicePixelRatio || 1)))), t = document.createElement('canvas'); t.width = w; t.height = Math.round(w * 640 / 1024);
    if (!c.dataset.ma) obal?.classList.add('ceka');
    try { const r = await p.kresli(t); if (popisy.get(c) !== p) return; c.width = t.width; c.height = t.height; c.getContext('2d').drawImage(t, 0, 0); c.dataset.ma = '1'; p.sirka = w; if (r?.chybi?.length) console.warn('Nenačtené malby:', r.chybi.join(', ')); }
    catch (err) { if (popisy.get(c) !== p) return; p.stav = 0; console.warn('Obrázek se nenačetl:', err?.message); if (obal && !obal.querySelector('.znovu')) obal.append(e('button', { type: 'button', class: 'znovu', onclick: ev => { ev.target.remove(); vykresli(c); } }, 'Obrázek se nenačetl, zkusit znovu')); }
    finally { if (popisy.get(c) === p) obal?.classList.remove('ceka'); }
  }
  /* Otočení telefonu nebo jiná šířka okna: zůstane otevřená stejná strana a obrázky se překreslí v novém rozlišení. */
  let sirkaKnihy = 0, sirkaObrazku = 0, cil = null, cekaCil = 0;      // cil = strana, ke které se právě listuje
  const drzStranu = () => $('#kniha').scrollTo({ left: (cil ?? S.strana) * $('#kniha').clientWidth, behavior: 'instant' });
  const kteraStrana = () => { const k = $('#kniha'), i = Math.round(k.scrollLeft / Math.max(1, k.clientWidth)); if (i === cil && Math.abs(k.scrollLeft - i * k.clientWidth) < 2) cil = null; if (i !== S.strana) { S.strana = i; kdeJsem(); } };
  new ResizeObserver(() => {
    const w = $('#kniha').clientWidth; if (!w || w === sirkaKnihy) return; sirkaKnihy = w; drzStranu(); kteraStrana(); if (Math.abs(w - sirkaObrazku) < sirkaObrazku * 0.12) return; sirkaObrazku = w;
    for (const c of $('#kniha').querySelectorAll('canvas')) { const p = popisy.get(c); if (p) { p.stav = 0; if (p.videt) vykresli(c); } }
  }).observe($('#kniha'));
  const kousek = (id, barvy, bryle) => async t => Obraz.kousek(t, id, barvy, bryle);
  const nahled = (id, w, h, barvy, bryle) => { const c = e('canvas', { width: w, height: h }); Obraz.kousek(c, id, barvy, bryle).catch(err => { const v = c.closest('.volba'); if (err?.neni && v && !v.querySelector('input').checked) v.hidden = true; }); return c; };      // volba, ke které není malba, se nenabízí

  /* ---------- příběh a jeho obrázky ---------- */
  const jeUkazka = (p, n) => p.zdroj === 'mustr' && n.zapletka === 'hledani' && n.tema === 'zachranari' && n.dite.vlasy === 'kratke' && !n.dite.barvaVlasu && !n.dite.plet && !n.dite.triko && !n.dite.bryle && n.hracka.typ === 'medved' && !n.hracka.barva && n.domov.styl === 'dub' && !n.domov.textil && !n.domov.stena;
  /* Celá strana namalovaná najednou: ukázkový příběh ji má v sobě, ostatní až po objednání. */
  function malbaStrany(p, n, i, malby = S.malby) { if (!S.celemalby) return ''; if (malby) return /^(obrazky\/|\/_blob\/)/.test(malby[i + 1] || '') ? malby[i + 1] : ''; if (!jeUkazka(p, n) || (i >= 0 && p.strany[i]?.misto !== M.PRIBEHY.hledani.strany[p.strany[i]?.cislo]?.misto)) return ''; return 'obrazky/ukazka-' + (i < 0 ? 'obal' : p.strany[i]?.cislo + 1) + '.webp'; }
  const obalka = p => ({ ...(p.strany[0] || {}), misto: ['zahrada', 'hriste'].includes(p.strany[0]?.misto) ? p.strany[0].misto : 'pokoj', doba: 'den', postavy: ['hafik', 'dite', 'hracka', 'bowie'], podoba: 'zvlast', poza: 'mava', nalada: 'radost', rekvizita: '', zvuk: '', hafik: '' });
  function kresli(t, p, n, i, malby, bezTextu) {
    const s = i < 0 ? obalka(p) : p.strany[i], url = malbaStrany(p, n, i, malby), zvuk = bezTextu ? '' : s.zvuk;
    const slozena = () => Obraz.scena(t, { ...s, bezTextu, tema: n.tema, dite: n.dite, hracka: n.hracka, domov: n.domov });
    return url ? Obraz.malba(t, url, zvuk).catch(slozena) : slozena();
  }
  const text = (t, p) => M.kousky(t, p.slova, p.refren).map(k => (k.druh === 'slovo' ? e('mark', {}, k.t) : k.druh === 'refren' ? e('span', { class: 'refren' }, k.t) : k.t));

  function postavKnihu(strana = S.strana) {
    const p = S.pribeh, n = S.n, k = $('#kniha'); hlidacKnihy?.disconnect(); hlidacKnihy = hlidac(k);
    const obr = (i, bez) => e('div', { class: 'obr' }, obrazek(e('canvas', { role: 'img', 'aria-label': i < 0 ? 'Obálka knížky' : `Ilustrace ke straně ${i + 1}: ${NAZVY_MIST[p.strany[i].misto] || ''}` }), t => kresli(t, p, n, i, S.malby, bez), hlidacKnihy));
    const minut = M.kontrola(p, n).minut;
    const obal = e('article', { class: 'list obal', 'aria-label': 'Obálka' }, obr(-1), e('p', { class: 'titul' }, p.nazev), e('p', { class: 'o' }, `Hlavní hrdina: ${n.jmeno || 'dítě'}. Čtení s povídáním asi ${minut} ${krat(minut, 'minutu', 'minuty', 'minut')}.`),
      p.slova.length ? e('ul', { class: 'slova', 'aria-label': 'Nová slova v příběhu' }, p.slova.map(s => e('li', {}, e('mark', {}, s.slovo), e('span', {}, s.vysvetleni)))) : null);
    const strany = p.strany.map((s, i) => e('article', { class: 'list', 'aria-label': `Strana ${i + 1}` }, obr(i), e('p', { class: 'text' }, text(s.text, p)),
      s.tip?.otazka ? e('div', { class: 'tip' }, e('b', {}, 'Povídejme si: ' + (M.TYPY_OTAZEK[s.tip.typ] || '').toLowerCase()), e('p', { class: 'q' }, s.tip.otazka), s.tip.rozvin ? e('p', { class: 'r' }, s.tip.rozvin) : null) : null));
    const razitka = e('div', { class: 'razitka' }); const kresliRazitka = () => { const c = S.precteno; razitka.replaceChildren(...[1, 2, 3].map(i => svg(TLAPKA, undefined, i <= c ? 'ano' : 'ne')), e('p', {}, c >= 3 ? `Přečteno ${c}×. Nová slova už dítě slyšelo dost často, zkuste je zítra mimo knížku.` : c ? `Přečteno ${c}×. Stejný příběh pomáhá víc než nový, zkuste ho ještě ${3 - c === 1 ? 'jednou' : 'dvakrát'}.` : 'Ze stejného příběhu přečteného víckrát si děti ve výzkumech odnesly víc slov než z několika různých.')); };
    kresliRazitka();
    const konec = e('article', { class: 'list', 'aria-label': 'Po čtení' }, e('div', { class: 'konec' }, e('h2', {}, 'Po čtení'),
      e('ol', { class: 'trojice', 'aria-label': 'Převyprávějte příběh podle tří obrázků' }, p.po.obrazy.map((i, j) => e('li', {}, obrazek(e('canvas', { role: 'img', 'aria-label': ['Začátek', 'Prostředek', 'Konec'][j] + ' příběhu' }), t => kresli(t, p, n, i, S.malby, true), hlidacKnihy), e('p', {}, p.po.prevypraveni[j])))),
      e('p', {}, 'Nechte dítě vyprávět podle obrázků. Stačí se ptát: „A co bylo potom?“'),
      e('div', { class: 'rady' }, [[p.hra.nazev, p.hra.postup], ['Hra bez obrazovky', p.po.aktivita], ['Nová slova zítra', p.po.zitra]].filter(x => x[1]).map(([a, b]) => e('div', {}, e('h3', {}, a), e('p', {}, b)))),
      razitka, e('div', {}, e('button', { type: 'button', onclick: async () => { S.precteno++; kresliRazitka(); await uloz(true); } }, 'Dočteno, započítat'))));
    hlidacVysky.disconnect(); k.replaceChildren(obal, ...strany, konec); for (const l of k.children) hlidacVysky.observe(l); k.classList.toggle('bez-otazek', n.otazky === false);
    S.strana = Math.min(strana, k.children.length - 1); kdeJsem(); requestAnimationFrame(drzStranu);
    info();
  }
  /* Změnil se jen vzhled: text zůstává, překreslí se obrázky. */
  function prekresli() { for (const c of $('#kniha').querySelectorAll('canvas')) { const p = popisy.get(c); if (p) { popisy.set(c, { ...p, stav: 0 }); if (p.videt) vykresli(c); } } info(); }
  /* Knížka je vysoká jako otevřená strana, aby listování zůstalo hned pod ní. */
  const vyska = () => { const k = $('#kniha'), l = k.children[S.strana]; k.style.height = document.body.classList.contains('cteni') || !l?.offsetHeight ? '' : l.offsetHeight + 'px'; };
  const hlidacVysky = new ResizeObserver(vyska);
  function kdeJsem() { const k = $('#kniha'), d = k.children.length, i = S.strana; $('#kde').textContent = i === 0 ? 'Obálka' : i === d - 1 ? 'Po čtení' : `Strana ${i} z ${d - 2}`; $('#zpet').disabled = i === 0; $('#dal').disabled = i === d - 1; $('#upravit').disabled = i === 0 || i === d - 1; vyska(); }
  const jdi = o => { const k = $('#kniha'), c = Math.max(0, Math.min(k.children.length - 1, (cil ?? S.strana) + o)); cil = c; clearTimeout(cekaCil); cekaCil = setTimeout(() => { if (cil !== null) { drzStranu(); cil = null; } }, 2500); k.scrollTo({ left: c * k.clientWidth, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth' }); k.children[c].scrollTop = 0; };
  function info() {
    const p = S.pribeh, el = $('#obrazky-info'), ma = S.malby || jeUkazka(p, S.n), odkaz = (t, f) => e('button', { type: 'button', onclick: f }, t);
    if (ma) el.replaceChildren(S.celemalby ? 'Každá strana je namalovaná celá najednou. ' : 'Obrázky jsou poskládané z namalovaných kousků. ', odkaz(S.celemalby ? 'Ukázat skládané obrázky' : 'Ukázat celé malby', () => { S.celemalby = !S.celemalby; prekresli(); }));
    else if (S.objednano) el.replaceChildren('Celé malby jsou objednané. Řekněte o ně Claudovi v konverzaci, ve které aplikace vznikla. Až je namaluje, objeví se tady samy.');
    else el.replaceChildren('Obrázky se skládají z hotových maleb podle vašeho nastavení. ', S.sklad === 'db' ? odkaz('Objednat celé malby', async () => { S.objednano = Date.now(); await uloz(true); info(); }) : '');
    const hotovo = !!S.id && !S.zmeneno; $('#ulozit').textContent = hotovo ? 'Uloženo v knihovničce' : S.id ? 'Uložit změny' : 'Uložit do knihovničky'; $('#ulozit').disabled = hotovo;
  }
  const hlas = (t, ms = 6000) => { $('#hlaska-knihy').textContent = t; clearTimeout(hlas.t); if (ms) hlas.t = setTimeout(() => { $('#hlaska-knihy').textContent = ''; }, ms); };

  /* ---------- ukládání: soukromá databáze přihlášeného, jinak tenhle prohlížeč ---------- */
  const sklad = { docs: {}, col: null,
    async uloz(id, d) { if (this.col) await this.col.doc(id).set(d); else { this.docs[id] = d; if (S.sklad !== 'ceka') this.mistne(); else prijmi(this.docs); } },
    async smaz(id) { if (this.col) await this.col.doc(id).delete(); else { delete this.docs[id]; this.mistne(); } },
    mistne() { try { localStorage.setItem('pribehy-hafik', JSON.stringify(this.docs)); } catch { S.sklad = 'pamet'; } prijmi(this.docs); },
  };
  let nacteno = false;
  function prijmi(docs) {
    S.knihy = Object.entries(docs).filter(([, d]) => d?.typ === 'pribeh' && Array.isArray(d.pribeh?.strany)).map(([id, d]) => ({ id, ...d })).sort((a, b) => (b.vytvoreno || 0) - (a.vytvoreno || 0));
    if (!nacteno && !S.zmeneno && docs.nastaveni?.n) { S.n = doplnN(docs.nastaveni.n); if (!S.id) { novySestaveny(); } vykresliPanel(); }
    nacteno = true;
    const moje = S.knihy.find(k => k.id === S.id); if (moje && (moje.malby?.length !== S.malby?.length || (moje.objednano || 0) !== S.objednano)) { S.malby = moje.malby || null; S.objednano = moje.objednano || 0; prekresli(); }
    if (location.hash === '#knihovnicka') knihovnicka();
  }
  const doplnN = n => { const v = kopie(VYCHOZI_N); for (const k of Object.keys(v)) if (n?.[k] !== undefined) v[k] = v[k] && typeof v[k] === 'object' && !Array.isArray(v[k]) ? { ...v[k], ...n[k] } : n[k]; v.mista = v.mista.filter(m => VSECHNA_MISTA.includes(m)); if (!v.mista.length) v.mista = [...VSECHNA_MISTA]; return kopie(v); };
  async function uloz(tise) {
    S.id ??= 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); const stary = S.knihy.find(k => k.id === S.id);
    const d = kopie({ typ: 'pribeh', pribeh: S.pribeh, n: S.n, precteno: S.precteno, vytvoreno: stary?.vytvoreno || Date.now(), objednano: S.objednano || 0, malby: S.malby || null });
    try { await sklad.uloz(S.id, d); S.zmeneno = false; if (!tise) hlas(S.sklad === 'db' ? 'Uloženo do vaší knihovničky.' : 'Uloženo v tomhle prohlížeči.'); } catch (err) { console.warn('Uložení:', err?.code || err?.message); hlas('Uložit se to teď nepovedlo. Zkuste to za chvíli znovu.', 0); }
    info();
  }
  async function pripojSluzby() {
    const use = async j => { try { return await globalThis.claude?.use?.(j) ?? null; } catch { return null; } };
    use('sample').then(async s => { S.sample = s; if (s) { try { const l = await s.limits?.(); S.fotky = l?.images || null; } catch { S.fotky = null; } } stavPsani(); vykresliPanel(); });
    use('downloads').then(d => { S.stahovani = d; });
    const [db, uziv] = await Promise.all([use('db'), use('user')]); let id = null; try { id = await uziv?.id?.(); } catch { id = null; }
    if (db) db.doc('mustr/hlavni').onSnapshot(s => { const novy = s.exists && srovnejMustr(s.data()); if (novy && JSON.stringify(novy) !== JSON.stringify(S.mustr)) { S.mustr = novy; if (!S.zmeneno && !S.id && S.pribeh.zdroj === 'mustr') novySestaveny(); if (location.hash === '#mustr') mustr(); } }, err => console.warn('Mustr:', err?.code));
    S.db = db; S.uziv = uziv;
    if (db && id) {
      sklad.col = db.collection('data/users/' + id); S.sklad = 'db'; const rozdelane = Object.entries(sklad.docs); sklad.docs = {};
      for (const [k, d] of rozdelane) sklad.col.doc(k).set(d).catch(err => console.warn('Uložení:', err?.code)); const pozde = setTimeout(() => { S.pozde = true; if (location.hash === '#knihovnicka') knihovnicka(); }, 10000);
      sklad.col.onSnapshot(s => { const d = {}; s.docs.forEach(x => { d[x.id] = kopie(x.data()); }); if (s.metadata?.fromCache && !s.docs.length) return; clearTimeout(pozde); S.pozde = false; prijmi(d); }, err => { clearTimeout(pozde); console.warn('Knihovnička:', err?.code); S.pozde = true; if (location.hash === '#knihovnicka') knihovnicka(); });
    } else { try { sklad.docs = { ...JSON.parse(localStorage.getItem('pribehy-hafik') || '{}'), ...sklad.docs }; S.sklad = 'prohlizec'; } catch { S.sklad = 'pamet'; } if (S.sklad === 'prohlizec' && Object.keys(sklad.docs).length) sklad.mistne(); else prijmi(sklad.docs); }
    info();
  }

  /* ---------- nastavení ---------- */
  let cekaUlozeni = 0;
  function zmena(co = 'vzhled') {
    S.zmeneno = true; const n = S.n;
    if (co === 'otazky') { $('#kniha').classList.toggle('bez-otazek', !n.otazky); info(); }
    else if (co !== 'vzhled' && S.pribeh.zdroj === 'mustr' && !S.pribeh.upraveno) novySestaveny();      // hotový příběh se složí znovu, uložená knížka zůstane, jak byla
    else { prekresli(); if (co === 'text') hlas('Obrázky se změnily, text téhle knížky zůstává. Nové jméno, věk a hláska se použijí, až necháte napsat nový příběh.', 9000); }
    if (co === 'dej') autoTema(); stavPsani(); clearTimeout(cekaUlozeni); cekaUlozeni = setTimeout(() => sklad.uloz('nastaveni', kopie({ typ: 'nastaveni', n: S.n })).catch(() => { }), 1200);
  }
  function novySestaveny() { const n = S.n; if (!M.PRIBEHY[n.zapletka] && S.pribeh) { prekresli(); return; } S.pribeh = M.sestav(n, S.mustr); S.id = null; S.malby = null; S.objednano = 0; S.precteno = 0; postavKnihu(Math.min(S.strana, S.pribeh.strany.length + 1)); }
  const pole = (popis, ...obsah) => e('fieldset', { class: 'pole' }, e('legend', {}, popis), ...obsah);
  const vstup = (popis, id, hodnota, na, vl = {}) => e('div', { class: 'pole' }, e('label', { for: id }, popis), e('input', { type: 'text', id, value: hodnota, maxLength: 40, oninput: ev => na(ev.target.value), ...vl }));
  const volba = (skupina, hodnota, zvoleno, na, obsah, vl = {}) => e('label', { class: 'volba' + (vl.class ? ' ' + vl.class : ''), title: vl.title }, e('input', { type: vl.typ || 'radio', name: skupina, value: String(hodnota), checked: zvoleno, 'aria-label': vl.title, onchange: ev => na(hodnota, ev.target.checked) }), obsah);
  function barvy(popis, sada, objekt, klic) {
    const v = objekt[klic], rada = e('div', { class: 'barvy' }); const zvol = h => { objekt[klic] = h; zmena(); };
    for (const [h, [ukaz, jm]] of Object.entries(BARVY[sada])) { const l = volba('b-' + sada, h, v === h, zvol, '', { title: jm }); l.style.setProperty('--b', h || ukaz); rada.append(l); }
    const jina = v && !(v in BARVY[sada]), l = e('label', { class: 'volba vlastni', title: 'jiná barva' }, e('input', { type: 'color', value: jina ? v : '#888888', 'aria-label': popis + ': jiná barva', oninput: ev => { objekt[klic] = ev.target.value; rada.querySelectorAll('[type=radio]').forEach(r => { r.checked = false; }); l.style.background = ev.target.value; pozdeji(zmena, 160); } })); if (jina) l.style.background = v; rada.append(l);
    return pole(popis, rada);
  }
  function fotka(druh, popis) {
    const stav = e('p', { class: 'napoveda', role: 'status' }), jde = S.sample && S.fotky;
    if (S.sample === undefined) return null;
    if (!jde) return e('p', { class: 'napoveda' }, 'Nastavení podle fotky tu teď není dostupné, vyberte vzhled ručně.');
    return e('div', { class: 'fotka' }, e('span', { class: 'soubor' }, popis, e('input', { type: 'file', accept: 'image/*', id: 'foto-' + druh, 'aria-label': popis, onchange: ev => nactiFotku(druh, ev.target, stav) })), e('p', { class: 'napoveda' }, { dite: 'Nastaví se účes, barva vlasů, pleť, brýle a triko.', hracka: 'Nastaví se druh a barva hračky.', domov: 'Nastaví se nábytek a barva látek a stěn.' }[druh] + ' Fotku uvidí Claude jen kvůli tomu. Aplikace ji nikam neukládá, zůstanou jen vybrané barvy a tvary.'), stav);
  }
  async function nactiFotku(druh, vst, stav) {
    const f = vst.files?.[0]; vst.value = ''; if (!f) return; stav.textContent = 'Prohlížím fotku…';
    try {
      let b; try { b = await createImageBitmap(f); } catch { stav.textContent = 'Tenhle soubor neumím otevřít. Zkuste fotku ve formátu JPG nebo PNG.'; return; }
      const k = Math.min(1, 1024 / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * k); c.height = Math.round(b.height * k); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height);
      const maly = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.86)), o = await S.sample.json(M.FOTKY[druh], { images: [maly], cache: false }); S.povoleno = true;
      if (!o || o.jeTam === false) { stav.textContent = { dite: 'Na fotce nevidím dítě.', hracka: 'Na fotce nevidím hračku.', domov: 'Na fotce nevidím místnost.' }[druh] + ' Zkuste jinou fotku.'; return; }
      pouzij(druh, o); const novy = $('#foto-' + druh)?.closest('.fotka')?.querySelector('[role=status]'); if (novy) novy.textContent = 'Nastaveno: ' + (typeof o.popis === 'string' ? o.popis.slice(0, 160) : 'podle fotky') + '. Cokoli můžete změnit.';
    } catch (err) { stav.textContent = chybaAI(err, 'images_unavailable'); }
  }
  const HEX = /^#[0-9a-f]{6}$/i, hex = x => (HEX.test(x) ? x : '');
  function pouzij(druh, o) {
    const n = S.n; if (druh === 'dite') n.dite = { vlasy: VLASY[o.vlasy] ? o.vlasy : n.dite.vlasy, barvaVlasu: hex(o.barvaVlasu) || n.dite.barvaVlasu, plet: hex(o.plet) || n.dite.plet, bryle: o.bryle === true, triko: hex(o.triko) || n.dite.triko };
    if (druh === 'hracka') { n.hracka.typ = HRACKY[o.typ] ? o.typ : n.hracka.typ; n.hracka.barva = hex(o.barva); }
    if (druh === 'domov') { n.domov = { styl: M.DOMOVY[o.styl] ? o.styl : n.domov.styl, textil: hex(o.textil), stena: hex(o.stena), popis: typeof o.popis === 'string' ? o.popis.slice(0, 200) : n.domov.popis }; }
    vykresliPanel(); zmena();
  }
  const PANELY = {
    dite() {
      const n = S.n, d = n.dite;
      return [e('div', { class: 'rada' }, vstup('Jméno', 'jmeno', n.jmeno, v => { n.jmeno = v; pozdeji(() => zmena('text'), 350); }), pole('Kdo to je', e('div', { class: 'volby' }, [['m', 'Kluk'], ['z', 'Holka']].map(([h, t]) => volba('rod', h, n.rod === h, v => { n.rod = v; zmena('text'); }, t))))),
        pole('Věk', e('div', { class: 'volby' }, [2, 3, 4, 5, 6].map(v => volba('vek', v, n.vek === v, x => { n.vek = x; zmena('text'); }, String(v))))),
        fotka('dite', 'Nastavit vzhled podle fotky'),
        pole('Účes', e('div', { class: 'malby ucesy' }, Object.entries(VLASY).map(([k, t]) => volba('vlasy', k, d.vlasy === k, v => { d.vlasy = v; zmena(); }, [nahled('hlava-' + k, 150, 132, { vlasy: d.barvaVlasu, plet: d.plet }), e('span', {}, t)])))),
        barvy('Barva vlasů', 'barvaVlasu', d, 'barvaVlasu'), barvy('Pleť', 'plet', d, 'plet'), barvy('Triko', 'triko', d, 'triko'),
        e('label', { class: 'zaskrt' }, e('input', { type: 'checkbox', id: 'bryle', checked: d.bryle, onchange: ev => { d.bryle = ev.target.checked; zmena(); } }), 'Nosí brýle')];
    },
    hracka() {
      const h = S.n.hracka;
      return [vstup('Jak se hračka jmenuje', 'hracka-jmeno', h.jmeno, v => { h.jmeno = v; pozdeji(() => zmena('text'), 350); }), fotka('hracka', 'Nastavit podle fotky hračky'),
        pole('Co to je', e('div', { class: 'malby' }, Object.entries(HRACKY).map(([k, t]) => volba('typ-hracky', k, h.typ === k, v => { h.typ = v; zmena(); }, [nahled('hracka-' + k, 150, 132), e('span', {}, t)])))), barvy('Barva', 'hracka', h, 'barva')];
    },
    domov() {
      const n = S.n, d = n.domov, stav = e('p', { class: 'napoveda', role: 'status' });
      return [pole('Jak to u vás vypadá', e('div', { class: 'malby pokoje' }, Object.entries(M.DOMOVY).map(([k, o]) => volba('styl', k, d.styl === k, v => { d.styl = v; zmena(); }, [nahled(`misto-pokoj-${k}`, 300, 188), e('span', {}, o.nazev)])))),
        fotka('domov', 'Nastavit podle fotky pokoje'),
        S.sample ? e('div', { class: 'pole' }, e('label', { for: 'popis-domova' }, 'Nebo to popište'), e('textarea', { id: 'popis-domova', maxLength: 300, placeholder: 'Bílý nábytek ze světlého dubu, zelený gauč, pískové stěny…', oninput: ev => { d.popis = ev.target.value; } }, d.popis), e('div', {}, e('button', { type: 'button', onclick: async () => { if (!d.popis.trim()) { stav.textContent = 'Napište nejdřív pár slov.'; return; } stav.textContent = 'Převádím popis na barvy…'; try { pouzij('domov', { ...await S.sample.json(M.zadaniDomova(d.popis)), popis: d.popis }); } catch (err) { stav.textContent = chybaAI(err); } } }, 'Použít popis')), stav) : null,
        barvy('Závěsy, peřiny a gauč', 'textil', d, 'textil'), barvy('Stěny', 'stena', d, 'stena'),
        pole('Kde se příběh může odehrát', e('div', { class: 'volby' }, VSECHNA_MISTA.map(m => volba('mista', m, n.mista.includes(m), (h, ano) => { n.mista = VSECHNA_MISTA.filter(x => (x === h ? ano : n.mista.includes(x))); if (!n.mista.length) { n.mista = ['pokoj']; vykresliPanel(); } zmena(); }, NAZVY_MIST[m], { typ: 'checkbox' }))), e('p', { class: 'napoveda' }, 'Platí pro nově napsané příběhy.'))];
    },
    dej() {
      const n = S.n;
      return [pole('Co dítě baví', e('div', { class: 'malby pokoje' }, Object.entries(M.TEMATA).map(([k, t]) => volba('tema', k, n.tema === k, v => { n.tema = v; zmena('dej'); }, [nahled('spojeni-' + k, 260, 200), e('span', {}, t.nazev)])))),
        vstup('Ještě něco, co má dítě rádo', 'zajem', n.zajem, v => { n.zajem = v; S.zmeneno = true; }, { placeholder: 'třeba jeřáby, koně, pečení', maxLength: 80 }),
        e('div', { class: 'pole' }, e('label', { for: 'zapletka' }, 'Co se v příběhu stane'), e('select', { id: 'zapletka', onchange: ev => { n.zapletka = ev.target.value; vykresliPanel(); zmena('dej'); } }, [['Hotové, složí se hned', true], ['Napíše Claude', false]].map(([t, b]) => e('optgroup', { label: t }, Object.entries(M.ZAPLETKY).filter(([, z]) => !!z.bezAi === b).map(([k, z]) => e('option', { value: k, selected: n.zapletka === k }, z.nazev)))))),
        n.zapletka === 'vlastni' ? e('div', { class: 'pole' }, e('label', { for: 'vlastni' }, 'Váš nápad'), e('textarea', { id: 'vlastni', maxLength: 400, placeholder: 'Jedeme poprvé na chatu a v kůlně něco šustí…', oninput: ev => { n.vlastni = ev.target.value; stavPsani(); } }, n.vlastni)) : null,
        pole('Délka', e('div', { class: 'volby' }, [['kratsi', 'Kratší'], ['stredni', 'Podle věku'], ['delsi', 'Delší']].map(([h, t]) => volba('delka', h, n.delka === h, v => { n.delka = v; stavPsani(); }, t))), e('p', { class: 'napoveda' }, 'Délku ovlivní jen nově napsaný příběh.'))];
    },
    rec() {
      const n = S.n, k = M.kontrola(S.pribeh, n), v = M.VEK[n.vek], bod = (ok, t) => e('li', { class: ok ? 'ano' : 'ne' }, svg(ok ? 'M5 12.500l4.500 4.500L19 7' : 'M12 5v9M12 18.500v.5'), e('span', {}, t));
      return [pole('Co je v příběhu pro řeč', e('ul', { class: 'kontrola' },
        k.slova.map(s => bod(s.pocet >= 3, `„${s.slovo}“ zazní ${s.pocet}×${s.pocet < 3 ? ', lepší je aspoň třikrát' : ''}`)), bod(k.refrenu >= 3, `Refrén zazní ${k.refrenu}×`), bod(k.dlouhe <= k.vet * 0.15, `Věta má v průměru ${cislo(k.prumer)} slova, pro ${n.vek} ${krat(n.vek, 'rok', 'roky', 'let')} nejvýš ${k.limit}${k.dlouhe ? `. Delších vět: ${k.dlouhe}` : ''}`), bod(k.otazek >= k.stran - 1, `Otázka pro dítě na ${k.otazek} z ${k.stran} stran`), k.hlaska ? bod(k.sHlaskou >= 15, `Slov s ${k.hlaska}: ${k.sHlaskou}`) : null, bod(!k.znacky.length, k.znacky.length ? 'Cizí značka v textu: ' + k.znacky.map(z => `strana ${z.strana} „${z.znacka}“`).join(', ') + '. Stranu upravte.' : 'Žádná cizí značka ani postava z televize'))),
        e('div', { class: 'pole' }, e('label', { for: 'hlaska' }, 'Hláska k procvičení'), e('select', { id: 'hlaska', onchange: ev => { n.hlaska = ev.target.value; zmena('text'); vykresliPanel(); } }, Object.entries(M.HLASKY).map(([h, o]) => e('option', { value: h, selected: n.hlaska === h }, o.nazev))), e('p', { class: 'napoveda' }, n.hlaska === 'r' ? 'R a Ř se obvykle usazují až kolem pěti let. Berte to jako hru.' : 'Přidá hru po čtení a nový příběh dostane víc slov s touhle hláskou.')),
        vstup('Slova, která chcete procvičit', 'slova', n.slova.join(', '), x => { n.slova = x.split(',').map(s => s.trim()).filter(Boolean).slice(0, 4); S.zmeneno = true; }, { placeholder: 'obvaz, šroubovák', maxLength: 120 }), e('p', { class: 'napoveda' }, `Nejvýš čtyři, oddělte je čárkou. Použijí se v nově napsaném příběhu. Pro tenhle věk stačí ${v.novych}.`),
        e('label', { class: 'zaskrt' }, e('input', { type: 'checkbox', id: 'otazky', checked: n.otazky, onchange: ev => { n.otazky = ev.target.checked; zmena('otazky'); } }), 'Ukazovat otázky k povídání')];
    },
  };
  function vykresliPanel() { const akt = document.activeElement?.id, vyber = document.activeElement?.selectionStart; document.querySelectorAll('.zalozky [role=tab]').forEach(t => { const a = t.dataset.panel === S.panel; t.setAttribute('aria-selected', a); t.tabIndex = a ? 0 : -1; }); $('#obsah-panelu').replaceChildren(...PANELY[S.panel]().filter(Boolean)); if (akt && akt !== 'kniha') { const el = document.getElementById(akt); if (el && $('#obsah-panelu').contains(el)) { el.focus(); try { el.setSelectionRange?.(vyber, vyber); } catch { /* pole bez kurzoru */ } } } }
  function autoTema() { const c = $('#auticko'), x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); Obraz.kousek(c, 'auto-' + S.n.tema).catch(() => { }); }

  /* ---------- psaní s Claudem ---------- */
  function chybaAI(err, obrazky) {
    const k = err?.code || '';
    if (k === 'cancelled' || err?.name === 'AbortError') return '';
    if (['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].includes(k)) { S.sample = null; stavPsani(); vykresliPanel(); return 'Claude tu není povolený. Hotové příběhy fungují dál. Když si to rozmyslíte, načtěte stránku znovu.'; }
    if (k === obrazky) { S.fotky = null; return 'Fotky tu teď Claude číst nemůže, vyberte vzhled ručně.'; }
    return { rate_limited: 'Claude má teď moc práce nebo jste vyčerpali limit. Zkuste to za chvíli.', session_expired: 'Přihlášení vypršelo. Obnovte stránku.', image_rejected: 'Tuhle fotku Claude nepřijal. Zkuste jinou.', refused: 'Tohle Claude napsat nechtěl. Zkuste zadání napsat jinak.', invalid_json: 'Odpověď přišla poškozená. Zkuste to znovu.', empty_completion: 'Odpověď přišla prázdná. Zkuste to znovu.' }[k] || 'Nepovedlo se to. Zkuste to prosím znovu.';
  }
  function stavPsani(t, chyba) {
    const b = $('#napis'), n = S.n, el = $('#stav-psani'); $('#stop').hidden = !S.pise; b.disabled = !!S.pise || !S.sample || (n.zapletka === 'vlastni' && !n.vlastni.trim());
    el.className = chyba ? 'chyba' : ''; if (t !== undefined) { el.textContent = t; return; } if (S.pise) return;
    el.textContent = S.sample === undefined ? 'Zjišťuju, jestli tu může psát Claude…' : !S.sample ? 'Nové příběhy tu teď Claude psát nemůže. Tři hotové příběhy se složí hned podle vašeho nastavení.' : n.zapletka === 'vlastni' && !n.vlastni.trim() ? 'Napište svůj nápad v části Děj.' : (M.PRIBEHY[n.zapletka] ? 'Píše Claude na váš účet.' : `Zápletku „${M.ZAPLETKY[n.zapletka].nazev}“ napíše Claude na váš účet.`) + (S.povoleno ? '' : ' Poprvé se claude.ai zeptá, jestli to povolíte.') + ' Chvíli to trvá, hotová knížka se sama uloží.';
  }
  async function napis() {
    if (S.pise || !S.sample) return; const n = kopie(S.n), ac = S.pise = new AbortController(), stran = Math.max(5, M.VEK[n.vek].stran + (n.delka === 'kratsi' ? -2 : n.delka === 'delsi' ? 2 : 0)); stavPsani('Claude přemýšlí nad příběhem…');
    try {
      const o = await S.sample.json(M.zadani(n, S.mustr), { signal: ac.signal, cache: false, onText: ({ text: t }) => { const k = (t.match(/"text"\s*:/g) || []).length; if (k) stavPsani(k >= stran ? 'Dokončuju hry a otázky…' : `Píšu stranu ${k} z ${stran}…`); } });
      S.povoleno = true; const p = M.uklid(o, n, S.mustr); if (!p) throw Object.assign(new Error('tvar'), { code: 'invalid_json' });
      S.pribeh = p; S.n = n; S.id = null; S.precteno = 0; S.malby = null; S.objednano = 0; S.celemalby = true; S.pise = null; postavKnihu(0); vykresliPanel(); stavPsani(); await uloz(true);
      const z = M.kontrola(p, n).znacky; hlas(z.length ? `Hotovo. Na straně ${z[0].strana} je cizí značka „${z[0].znacka}“, upravte ji prosím.` : 'Hotovo, příběh je uložený v knihovničce.', 9000); if (!$('#v-knizka').hidden) { $('#kniha').focus({ preventScroll: true }); scrollTo({ top: 0, behavior: 'smooth' }); }
    } catch (err) { S.pise = null; const t = chybaAI(err); stavPsani(t || undefined, !!t); }
  }

  /* ---------- úprava jedné strany ---------- */
  function otevri(...obsah) { const o = $('#okno'); $('#okno-obsah').replaceChildren(...obsah.flat()); if (!o.open) o.showModal(); }
  function upravStranu() {
    const i = S.strana - 1, s = S.pribeh.strany[i]; if (!s) return; const stav = e('p', { class: 'napoveda', role: 'status' });
    const t = e('textarea', { id: 'u-text', maxLength: 900, rows: 5 }, s.text), z = e('input', { type: 'text', id: 'u-zvuk', maxLength: 18, value: s.zvuk }), q = e('textarea', { id: 'u-otazka', maxLength: 220 }, s.tip?.otazka || ''), m = e('select', { id: 'u-misto' }, VSECHNA_MISTA.map(k => e('option', { value: k, selected: k === s.misto }, NAZVY_MIST[k])));
    const prani = e('input', { type: 'text', id: 'u-prani', maxLength: 160, placeholder: 'víc zvuků, kratší, legračnější…' }), p = (l, el) => e('div', { class: 'pole' }, e('label', { for: el.id }, l), el);
    const prepis = S.sample ? e('div', { class: 'fotka' }, p('Přepsat s Claudem', prani), e('div', {}, e('button', { type: 'button', onclick: async ev => { ev.target.disabled = true; stav.textContent = 'Přepisuju…'; try { const o = await S.sample.json(M.zadaniStrany(S.pribeh, i, S.n, S.mustr, prani.value.slice(0, 160)), { cache: false }); if (typeof o?.text !== 'string' || !o.text.trim()) throw Object.assign(new Error(), { code: 'invalid_json' }); t.value = o.text.trim().slice(0, 900); if (typeof o.zvuk === 'string') z.value = o.zvuk.slice(0, 18); if (typeof o.tip?.otazka === 'string') q.value = o.tip.otazka.slice(0, 220); stav.textContent = 'Návrh je v polích výš. Uložte ho, nebo ho ještě upravte.'; } catch (err) { stav.textContent = chybaAI(err); } ev.target.disabled = false; } }, 'Navrhnout jinou verzi')), stav) : null;
    otevri(e('h2', { id: 'okno-nadpis' }, `Strana ${i + 1}`), p('Text', t), e('div', { class: 'rada' }, p('Zvuk do obrázku', z), p('Místo', m)), p('Otázka pro dítě', q), prepis,
      e('div', { class: 'volby' }, e('button', { type: 'button', class: 'plne', onclick: async () => { if (!t.value.trim()) return; const jine = m.value !== s.misto; Object.assign(s, { text: t.value.trim(), zvuk: z.value.trim(), misto: m.value, tip: { ...(s.tip || { typ: 'co', rozvin: '' }), otazka: q.value.trim(), ...(q.value.trim() !== s.tip?.otazka ? { rozvin: '' } : {}) } }); if (jine) { delete s.cislo; S.pribeh.zdroj = 'upraveny'; } else if (S.pribeh.zdroj === 'mustr') S.pribeh.upraveno = true; $('#okno').close(); postavKnihu(); if (S.panel === 'rec') vykresliPanel(); await uloz(); } }, 'Uložit stranu'), e('button', { value: 'zavrit' }, 'Zavřít')));
  }

  /* ---------- tisk ---------- */
  async function tiskni() {
    const b = $('#tisk'); if (b.disabled) return; b.disabled = true; const p = kopie(S.pribeh), n = kopie(S.n), malby = S.malby;
    try {
      const f = await Tisk.kniha(p, n, (c, i, bezTextu) => kresli(c, p, n, i, malby, bezTextu), (a, z) => hlas(`Připravuju stranu ${a} z ${z}…`, 0)), jmeno = (p.nazev.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'pribeh') + '.pdf';
      if (S.stahovani) await S.stahovani.save({ filename: jmeno, data: f }); else { const a = e('a', { href: URL.createObjectURL(f), download: jmeno }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
      hlas(`PDF je hotové (${cislo(f.size / 1e6)} MB). Tiskněte na A4 na výšku.`, 9000);
    } catch (err) { console.warn('Tisk:', err?.code || err?.message); hlas(err?.code === 'declined' ? '' : 'PDF se nepovedlo připravit. Zkuste to znovu.', 9000); } finally { b.disabled = false; }
  }

  /* ---------- čtení přes celé okno ---------- */
  function cteni(ano) { document.body.classList.toggle('cteni', ano); vyska(); if (ano) { document.documentElement.requestFullscreen?.().catch(() => { }); $('#kniha').focus({ preventScroll: true }); } else if (document.fullscreenElement) document.exitFullscreen?.().catch(() => { }); requestAnimationFrame(drzStranu); }

  /* ---------- knihovnička ---------- */
  function otevriKnihu(k) { S.pribeh = kopie(k.pribeh); S.n = doplnN(k.n); S.id = k.id; S.precteno = k.precteno || 0; S.malby = k.malby || null; S.objednano = k.objednano || 0; S.celemalby = true; S.zmeneno = false; postavKnihu(0); vykresliPanel(); autoTema(); stavPsani(); location.hash = 'knizka'; }
  function knihovnicka() {
    $('#kde-ulozeno').textContent = S.sklad === 'db' ? 'Vaše příběhy. Vidíte je jen vy, na každém zařízení, kde se přihlásíte.' : S.sklad === 'prohlizec' ? 'Příběhy uložené v tomhle prohlížeči.' : S.sklad === 'ceka' ? 'Připojuju knihovničku…' : 'Knížky tu zůstanou jen do zavření stránky, ukládání teď není dostupné.';
    const p = $('#police'); if (!nacteno && !S.knihy.length) { p.className = ''; p.replaceChildren(e('div', { class: 'prazdno' }, e('p', { role: 'status' }, S.pozde ? 'Knihovničku se teď nedaří načíst. Uložené knížky v ní zůstávají, zkuste to prosím za chvíli znovu.' : 'Načítám vaše knížky…'))); return; }
    if (!S.knihy.length) { p.className = ''; p.replaceChildren(e('div', { class: 'prazdno' }, e('h3', {}, 'Zatím prázdno'), e('p', {}, 'Napsané příběhy se sem uloží samy. Hotový příběh uložíte tlačítkem pod knížkou.'), e('button', { type: 'button', class: 'plne', onclick: () => { location.hash = 'knizka'; } }, 'Otevřít knížku'))); return; }
    p.className = 'police'; p.replaceChildren(...S.knihy.map(k => e('article', { class: 'svazek' }, obrazek(e('canvas', { role: 'img', 'aria-label': 'Obálka: ' + k.pribeh.nazev }), t => kresli(t, k.pribeh, doplnN(k.n), -1, k.malby || null, true)),
      e('div', {}, e('h3', {}, k.pribeh.nazev), e('p', {}, `${k.n?.jmeno || 'Dítě'}, ${kratke(k.vytvoreno)}${k.precteno ? `, přečteno ${k.precteno}×` : ''}${k.objednano && !k.malby ? ', malby objednané' : ''}`),
        e('div', { class: 'akce' }, e('button', { type: 'button', class: 'plne', onclick: () => otevriKnihu(k) }, 'Číst'), e('button', { type: 'button', 'aria-label': `Smazat ${k.pribeh.nazev}`, onclick: () => otevri(e('h2', { id: 'okno-nadpis' }, 'Smazat knížku?'), e('p', {}, `„${k.pribeh.nazev}“ zmizí z knihovničky natrvalo.`), e('div', { class: 'volby' }, e('button', { type: 'button', class: 'plne', onclick: async () => { try { await sklad.smaz(k.id); if (S.id === k.id) { S.id = null; info(); } $('#okno').close(); } catch { $('#okno-obsah').append(e('p', { class: 'chyba' }, 'Smazat se to nepovedlo, zkuste to znovu.')); } } }, 'Smazat'), e('button', { value: 'ne' }, 'Nechat'))) }, 'Smazat'))))));
  }

  /* ---------- mustr ---------- */
  const srovnejMustr = d => { const v = kopie(M.VYCHOZI), t = (x, m, j) => (typeof x === 'string' && x.trim() ? x.replace(/[<>{}]/g, '').trim().slice(0, m) : j); return { hafik: t(d?.hafik, 24, v.hafik), bowie: t(d?.bowie, 24, v.bowie), zaklinadlo: t(d?.zaklinadlo, 60, v.zaklinadlo), refren: t(d?.refren, 140, v.refren), kroky: v.kroky.map((k, i) => t(d?.kroky?.[i], 240, k)) }; };
  function mustr() {
    const m = kopie(S.mustr), uloz_ = async (novy, znovu) => { let co; S.mustr = srovnejMustr(novy); try { if (S.db) { await S.db.doc('mustr/hlavni').set(kopie(S.mustr)); co = 'Uloženo. Platí pro všechny další příběhy.'; } else co = 'Platí do zavření stránky, ukládání tu teď není dostupné.'; } catch (err) { co = err?.code === 'permission_denied' ? 'Mustr může měnit jen vlastník aplikace nebo spolupracovník.' : 'Uložit se to nepovedlo, zkuste to znovu.'; } if (S.pribeh.zdroj === 'mustr' && !S.id) novySestaveny(); if (znovu) mustr(); $('#stav-mustru').textContent = co; };
    const jmeno = (k, popis) => { const v = e('input', { type: 'text', id: 'm-' + k, maxLength: 24, value: m[k], oninput: ev => { m[k] = ev.target.value; } }); return e('div', { class: 'pole' }, e('label', { for: 'm-' + k }, popis), v); };
    $('#mustr-obsah').replaceChildren(
      e('div', { class: 'hrdinove' }, [['hafik', 'Pejsek na vysílačku', ['hafik-radost', 'auto-' + S.n.tema, 'spojeni-' + S.n.tema], 'Řídí svoje autíčko vysílačkou. Když dítě řekne zaklínadlo, spojí se s ním do jedné postavy.'], ['bowie', 'Kočička se sanitkou', ['bowie-radost', 'auto-sanitka', 'spojeni-bowie'], 'Má jedno oko zelené a druhé modré. Na sanitce vozí srdíčko, červený kříž je chráněný znak.']].map(([k, n, obr, t]) => e('div', { class: 'hrdina' }, e('div', { class: 'podoby' }, obr.map(o => nahled(o, 260, 230))), jmeno(k, n), e('p', {}, t)))),
      e('h3', {}, 'Osm kroků, které má každý příběh'), e('p', { class: 'napoveda' }, 'Claude se jich drží v tomhle pořadí.'),
      e('ol', { class: 'kostra' }, m.kroky.map((k, i) => e('li', {}, e('textarea', { 'aria-label': `Krok ${i + 1}`, id: 'm-krok' + i, maxLength: 240, oninput: ev => { m.kroky[i] = ev.target.value; } }, k)))),
      e('div', { class: 'rada' }, e('div', { class: 'pole' }, e('label', { for: 'm-zaklinadlo' }, 'Zaklínadlo'), e('input', { type: 'text', id: 'm-zaklinadlo', maxLength: 60, value: m.zaklinadlo, oninput: ev => { m.zaklinadlo = ev.target.value; } }), e('p', { class: 'napoveda' }, `Říká se se jménem: „${m.hafik}, ${m.zaklinadlo}“`)), e('div', { class: 'pole' }, e('label', { for: 'm-refren' }, 'Refrén'), e('input', { type: 'text', id: 'm-refren', maxLength: 140, value: m.refren, oninput: ev => { m.refren = ev.target.value; } }), e('p', { class: 'napoveda' }, 'Vrací se aspoň třikrát. Ať končí rýmem, který dítě dořekne.'))),
      e('div', { class: 'ulozeni' }, e('button', { type: 'button', class: 'plne', onclick: () => uloz_(m) }, 'Uložit mustr'), e('button', { type: 'button', onclick: () => uloz_(kopie(M.VYCHOZI), true) }, 'Vrátit původní'), e('p', { role: 'status', id: 'stav-mustru' })));
  }

  /* ---------- rešerše ---------- */
  function proc() {
    const R = Reserse, el = $('#proc-obsah'); if (el.childElementCount) return; const odkaz = z => e('a', { href: z.u, target: '_blank', rel: 'noopener' }, z.n);
    el.replaceChildren(...R.zasady.map(z => e('article', { class: 'zasada' }, e('h3', {}, z.n), e('p', {}, z.rika), e('p', { class: 'dela' }, e('b', {}, 'V příběhu'), z.dela), e('p', { class: 'odkazy' }, z.z.flatMap((k, i) => [i ? ', ' : 'Zdroje: ', odkaz({ ...R.zdroje[k], n: R.zdroje[k].n.split(':')[0].replace(/ \(.*/, '') })])))),
      e('div', { class: 'necekat' }, e('h3', {}, 'Co od toho nečekat'), e('ul', {}, R.necekat.map(t => e('li', {}, t)))),
      e('h3', {}, 'Všechny zdroje'), e('p', { class: 'uvod' }, 'Označené jsme četli jen v souhrnu nebo anotaci, žádné tvrzení nestojí na nich samotných.'),
      e('div', { class: 'zdroje' }, Object.entries(R.skupiny).map(([k, n]) => e('section', {}, e('h3', {}, n), e('ul', {}, Object.values(R.zdroje).filter(z => z.s === k).map(z => e('li', {}, odkaz(z), z.precteno ? null : e('small', {}, ' (jen souhrn)'))))))));
  }

  /* ---------- přepínání částí ---------- */
  const POHLEDY = { knizka: null, knihovnicka, mustr, proc };
  function ukaz() {
    const h = location.hash.slice(1), kde = h in POHLEDY ? h : 'knizka'; for (const k of Object.keys(POHLEDY)) $('#v-' + k).hidden = k !== kde; if (kde !== 'knizka' && document.body.classList.contains('cteni')) cteni(false);
    document.querySelectorAll('nav a').forEach(x => (x.hash.slice(1) === kde ? x.setAttribute('aria-current', 'page') : x.removeAttribute('aria-current')));
    zaparkuj(); POHLEDY[kde]?.(); if (kde === 'knizka') requestAnimationFrame(drzStranu); else scrollTo({ top: 0, behavior: 'instant' });
  }
  /* Autíčko v záhlaví stojí pod otevřenou částí. */
  function zaparkuj() { const a = $('nav [aria-current]')?.getBoundingClientRect(), s = $('.silnice').getBoundingClientRect(); if (a) $('.silnice').style.setProperty('--auto-x', Math.round(Math.max(4, Math.min(s.width - 87, a.left + a.width / 2 - 42 - s.left))) + 'px'); }

  function start(d) {
    if (d?.n) { S.n = doplnN(d.n); S.pribeh = d.pribeh || null; S.id = d.id || null; S.precteno = d.precteno || 0; S.strana = d.strana || 0; S.panel = PANELY[d.panel] ? d.panel : 'dite'; S.malby = d.malby || null; S.objednano = d.objednano || 0; S.zmeneno = !!d.zmeneno; }
    S.pribeh ??= M.sestav(S.n, S.mustr); postavKnihu(); vykresliPanel(); stavPsani(); autoTema(); ukaz(); pripojSluzby();
  }
  const k = $('#kniha'); k.addEventListener('scroll', () => { if (k.clientWidth === sirkaKnihy) kteraStrana(); }, { passive: true });
  for (const d of ['pointerdown', 'touchstart', 'wheel']) k.addEventListener(d, () => { cil = null; }, { passive: true });      // kdo listuje prstem, vede sám
  /* Šipky listují, když je vybraná knížka nebo tlačítka pod ní, a při čtení přes celé okno vždycky. */
  document.addEventListener('keydown', ev => {
    if ($('#okno').open || ev.altKey || ev.ctrlKey || ev.metaKey || !(document.body.classList.contains('cteni') || ev.target.closest?.('#kniha, .listovani'))) return;
    if (['ArrowRight', 'PageDown'].includes(ev.key) || (ev.key === ' ' && ev.target === k)) { ev.preventDefault(); jdi(1); } else if (['ArrowLeft', 'PageUp'].includes(ev.key)) { ev.preventDefault(); jdi(-1); }
  });
  addEventListener('keydown', ev => { if (ev.key === 'Escape' && document.body.classList.contains('cteni')) cteni(false); });
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('cteni')) cteni(false); });
  $('#zpet').onclick = () => jdi(-1); $('#dal').onclick = () => jdi(1); $('#cist').onclick = () => cteni(true); $('#tisk').onclick = tiskni; $('#ulozit').onclick = () => uloz(); $('#upravit').onclick = upravStranu; $('#stop').onclick = () => S.pise?.abort();
  $('.listovani').append(e('button', { type: 'button', class: 'konec-cteni', onclick: () => cteni(false) }, 'Zavřít čtení'));
  $('#panel').addEventListener('submit', ev => { ev.preventDefault(); napis(); });
  const zal = $('.zalozky'); zal.addEventListener('click', ev => { const p = ev.target.closest('[data-panel]')?.dataset.panel; if (p) { S.panel = p; vykresliPanel(); } });
  zal.addEventListener('keydown', ev => { const t = [...zal.children], i = t.findIndex(x => x.dataset.panel === S.panel), j = ev.key === 'ArrowRight' ? i + 1 : ev.key === 'ArrowLeft' ? i - 1 : -9; if (j > -9) { ev.preventDefault(); S.panel = t[(j + t.length) % t.length].dataset.panel; vykresliPanel(); t[(j + t.length) % t.length].focus(); } });
  addEventListener('hashchange', ukaz); addEventListener('resize', zaparkuj); document.fonts?.ready.then(zaparkuj);
  const horke = globalThis.claude?.hot; horke?.snapshot?.(() => kopie({ n: S.n, pribeh: S.pribeh, id: S.id, precteno: S.precteno, strana: S.strana, panel: S.panel, malby: S.malby, objednano: S.objednano, zmeneno: S.zmeneno }));
  if (horke?.ready) horke.ready(start); else start(horke?.data ?? {});
}

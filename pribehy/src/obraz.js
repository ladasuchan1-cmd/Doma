/* Skládá ilustraci z předem namalovaných kousků: pokoj, dítě, zvířátka, auta, hračka a věci.
   Malby vznikají mimo stránku (složka malir/). Tady se jen vybarví podle nastavení, rozmístí na zem a dostanou denní dobu.
   Každá malba má v obrazky/seznam.json velikost, patu (kde stojí na zemi), směr pohledu a masky pro přebarvení. */
const Obraz = (() => {
  const S = 1024, V = 640, SLOZKA = 'obrazky/';
  const VYSKA = { dite: 388, sedi: 286, hafik: 208, bowie: 192, auto: 168, sanitka: 186, spojeni: 262, hracka: 132, postel: 250, posteldite: 330, vec: 84 };
  const HEX = /^#[0-9a-f]{6}$/i;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const jas = c => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  const platno = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

  let slibSeznamu = null;
  const seznam = () => (slibSeznamu ??= fetch(SLOZKA + 'seznam.json').then(r => { if (!r.ok) throw new Error('seznam obrázků'); return r.json(); }).catch(e => { slibSeznamu = null; throw e; }));
  const pamet = new Map(), barevne = new Map();
  function nacti(url) {
    if (!pamet.has(url)) pamet.set(url, fetch(url).then(r => { if (!r.ok) throw new Error(url); return r.blob(); }).then(b => createImageBitmap(b)).catch(e => { pamet.delete(url); throw e; }));
    const b = pamet.get(url); if (pamet.size > 48) pamet.delete(pamet.keys().next().value); return b;      // telefon by celou sbírku v paměti neunesl
  }

  /* Přebarví části obrázku podle masky (červený, zelený a modrý kanál = tři části). Stíny i zrno papíru zůstávají.
     zpusob: 'latka' = jedna barva s odstíny (vlasy, triko, textil, plyš), 'plet' = posun barvy (tvářičky zůstanou růžové), 'lazura' = průhledný nátěr. */
  async function vybarvi(id, info, barvy) {
    const casti = (info.masky || []).map((m, i) => ({ ...m, i, cil: barvy[m.cast] })).filter(m => HEX.test(m.cil || '') && m.cil.toLowerCase() !== (m.vychozi || '').toLowerCase());
    if (HEX.test(barvy.drevo || '')) casti.push({ cast: 'drevo', zpusob: 'lazura', cil: barvy.drevo, i: -1 });      // dřevo postele: žluté až hnědé odstíny mimo vlasy, pleť a látku
    const obr = await nacti(SLOZKA + id + '.webp');
    if (!casti.length) return obr;
    const klic = id + casti.map(m => m.cast + m.cil).join('');
    if (barevne.has(klic)) return barevne.get(klic);
    const maska = await nacti(SLOZKA + id + '.m.webp'), c = platno(obr.width, obr.height), x = c.getContext('2d', { willReadFrequently: true }), mc = platno(obr.width, obr.height), mx = mc.getContext('2d', { willReadFrequently: true });
    x.drawImage(obr, 0, 0); mx.drawImage(maska, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height), p = d.data, m = mx.getImageData(0, 0, c.width, c.height).data;
    for (const k of casti) {
      const cil = rgb(k.cil), z = k.barva || [255, 255, 255], jz = Math.max(12, jas(z)), i0 = k.i;
      for (let i = 0; i < p.length; i += 4) {
        const r = p[i], g = p[i + 1], b = p[i + 2], w = i0 < 0 ? Math.max(0, 1 - (m[i] + m[i + 1] + m[i + 2]) / 255) * Math.min(1, Math.max(0, ((r - b) / Math.max(40, r) - 0.08) / 0.08)) : m[i + i0] / 255; let n;
        if (w < 0.03 || !p[i + 3]) continue;
        if (k.zpusob === 'latka') { const s = (0.299 * r + 0.587 * g + 0.114 * b) / jz; n = s <= 1 ? cil.map(v => v * s) : cil.map(v => v + (255 - v) * Math.min(1, (s - 1) * 0.75)); }
        else if (k.zpusob === 'plet') n = [r * cil[0] / z[0], g * cil[1] / z[1], b * cil[2] / z[2]];
        else n = [r * cil[0] / 255, g * cil[1] / 255, b * cil[2] / 255];
        p[i] = r + (Math.min(255, n[0]) - r) * w; p[i + 1] = g + (Math.min(255, n[1]) - g) * w; p[i + 2] = b + (Math.min(255, n[2]) - b) * w;
      }
    }
    x.putImageData(d, 0, 0); if (barevne.size > 24) barevne.delete(barevne.keys().next().value); barevne.set(klic, c); return c;
  }

  /* Plocha papíru, na které je barva (z masky pozadí), jako průhlednost. */
  async function oblast(id, info) {
    if (info?.oblast === undefined) return null; const klic = 'oblast ' + id; if (barevne.has(klic)) return barevne.get(klic);
    const m = await nacti(SLOZKA + id + '.m.webp'), c = platno(m.width, m.height), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(m, 0, 0); const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
    for (let i = 0; i < p.length; i += 4) p[i + 3] = p[i + info.oblast]; x.putImageData(d, 0, 0); barevne.set(klic, c); return c;
  }

  const NALADA_HAFIK = { radost: 'radost', klid: 'radost', starost: 'starost', prekvapeni: 'prekvapeni' };
  /* Která malba dítěte patří k póze a náladě. */
  const pozaDitete = (poza, nalada) => ({ mava: 'mava', ukazuje: 'ukazuje', vysilacka: 'vysilacka', raduje: 'raduje', drzi: 'sedi', sedi: 'sedi', spi: 'spi' }[poza] || (nalada === 'starost' ? 'starost' : nalada === 'prekvapeni' ? 'prekvapeni' : 'stoji'));

  /* Závěsy v nočním pokoji dostanou stejné noční zastínění jako postavy a peřina. */
  const vNoci = h => h && '#' + rgb(h).map((v, i) => Math.round(v * 0.66 + [43, 58, 102][i] * 0.34).toString(16).padStart(2, '0')).join('');

  /* Průhledný nátěr, kterým postel dostane dřevo ostatního nábytku. */
  const DREVO = { borovice: '#FFCB78', orech: '#93654A' };

  /* Rozpis scény: co se kam nakreslí. Čistá funkce, zkouší se bez prohlížeče. */
  function rozpis(o, L) {
    const d = o.dite || {}, vlasy = L['dite-' + d.vlasy + '-stoji'] ? d.vlasy : 'kratke', tema = [o.tema, 'jine'].find(k => L['auto-' + k]) || 'zachranari';
    const noc = o.doba !== 'den', loz = o.misto === 'loznice', spi = o.poza === 'spi' && loz, styl = o.domov?.styl || 'dub';
    const kandidati = ['pokoj', 'obyvak', 'kuchyn', 'koupelna', 'loznice'].includes(o.misto) ? [`misto-${o.misto}${loz && noc ? '-noc' : ''}-${styl}`, `misto-${o.misto}${loz && noc ? '-noc' : ''}-dub`] : ['misto-' + o.misto];
    const pozadi = kandidati.find(k => L[k]) || 'misto-pokoj-dub';
    const bd = { vlasy: d.barvaVlasu, plet: d.plet, triko: d.triko, textil: o.domov?.textil, drevo: o.poza === 'spi' ? DREVO[o.domov?.styl] : undefined }, bh = { hlavni: o.hracka?.barva }, kusy = [], ma = n => (o.postavy || []).includes(n);
    const hr = L['hracka-' + o.hracka?.typ] ? o.hracka.typ : 'medved';
    const mira = (id, v) => { const i = L[id], k = v / (i.pata - (i.vrch || 0)); return { k, w: ((i.kraj?.[1] ?? i.w) - (i.kraj?.[0] ?? 0)) * k }; };
    const hi = L['hracka-' + hr], hm = v => (hi?.kraj ? v * Math.min(1, 0.95 * (hi.pata - (hi.vrch || 0)) / (hi.kraj[1] - hi.kraj[0])) : v); // široká hračka (autíčko) nesmí být větší než klín
    const spojeni = o.podoba !== 'zvlast';
    /* Když malba v seznamu chybí, vezme se nejbližší hotová; bez náhrady se kousek vynechá a zbytek scény zůstane. */
    const hotova = id => [id, `dite-${vlasy}-stoji`, id.replace(/^(hafik|bowie)-.*/, '$1-radost')].find((k, i) => L[k] && (i !== 1 || id.startsWith('dite-')));
    const jednotky = [];
    const zvire = (kdo, vlevo) => {
      const h = kdo === 'hafik', nal = spi ? 'spi' : h ? (o.hafik || NALADA_HAFIK[o.nalada] || 'radost') : NALADA_HAFIK[o.nalada] || 'radost';
      if (spojeni && !spi) { const id = h ? (L['spojeni-' + tema] ? 'spojeni-' + tema : 'spojeni-zachranari') : 'spojeni-bowie'; return { casti: [{ id, v: VYSKA.spojeni, y: 588, blesk: o.podoba === 'promena' }], vlevo }; }
      const zv = { id: `${kdo}-${nal}`, v: nal === 'spi' ? 104 : nal === 'cmucha' ? 172 : nal === 'prekvapeni' ? 186 : VYSKA[kdo], y: 600 };
      if (spi) return { casti: [zv], vlevo };
      const auto = { id: h ? 'auto-' + tema : 'auto-sanitka', v: h ? VYSKA.auto : VYSKA.sanitka, y: 552 };
      return { casti: [auto, zv], vlevo };
    };
    if (ma('hafik')) jednotky.push(zvire('hafik', true));
    if (ma('dite') && !spi) { const chtena = pozaDitete(o.poza, o.nalada), pz = L[`dite-${vlasy}-${chtena}`] ? chtena : 'stoji', drzi = o.poza === 'drzi' && pz === 'sedi', c = [{ id: `dite-${vlasy}-${pz}`, v: pz === 'sedi' ? VYSKA.sedi : VYSKA.dite, y: 604, barvy: bd, bryle: d.bryle, dite: true }]; if (ma('hracka') && drzi) c.push({ id: 'hracka-' + hr, v: hm(VYSKA.hracka), y: 598, barvy: bh, klin: true }); jednotky.push({ casti: c, dite: true }); }
    if (ma('hracka') && !spi && !jednotky.some(j => j.casti.some(c => c.klin))) jednotky.push({ casti: [{ id: 'hracka-' + hr, v: hm(VYSKA.hracka), y: 612, barvy: bh }], hracka: true });
    if (ma('bowie')) jednotky.push(zvire('bowie', false));
    // šířky a rozestupy: dítě drží střed, když je místa málo, všechno se trochu zmenší
    for (const j of jednotky) j.casti = j.casti.filter(c => (c.id = hotova(c.id)));
    jednotky.splice(0, jednotky.length, ...jednotky.filter(j => j.casti.length));
    for (const j of jednotky) { const w = j.casti.map(c => (Object.assign(c, mira(c.id, c.v)), c.w)); j.w = j.casti.length > 1 && !j.dite ? Math.max(w[0], w[0] * 0.56 + w[1]) : w[0]; }
    const okraj = 46, volno = S - 2 * okraj, celkem = jednotky.reduce((a, j) => a + j.w, 0), mezera = 14, zmen = Math.min(1, (volno - mezera * Math.max(0, jednotky.length - 1)) / Math.max(1, celkem));
    const mz = jednotky.length > 1 ? Math.min(70, (volno - celkem * zmen) / (jednotky.length - 1)) : 0;
    let x = (S - (celkem * zmen + mz * (jednotky.length - 1))) / 2;
    if (spi && L[`dite-${vlasy}-spi`]) { const id = `dite-${vlasy}-spi`; kusy.push({ id, ...mira(id, VYSKA.posteldite), x: 512, y: 520, barvy: bd }); if (ma('hracka') && L['hracka-' + hr]) kusy.push({ id: 'hracka-' + hr, ...mira('hracka-' + hr, hm(104)), x: 640, y: 402, barvy: bh, bezStinu: true }); }
    else if (loz && L.postel) kusy.push({ id: 'postel', ...mira('postel', VYSKA.postel), x: 690, y: 474, barvy: { textil: o.domov?.textil, drevo: DREVO[styl] } });
    const mista = spi ? [250, 780] : null;
    jednotky.forEach((j, n) => {
      const w = j.w * zmen, stred = mista && jednotky.length <= 2 ? mista[j.vlevo ? 0 : 1] : x + w / 2;
      if (j.casti.length > 1 && !j.dite) { const [a, z] = j.casti, wa = a.w * zmen, wz = z.w * zmen; const xa = j.vlevo ? stred - w / 2 + wa / 2 : stred + w / 2 - wa / 2, xz = j.vlevo ? stred + w / 2 - wz / 2 : stred - w / 2 + wz / 2; kusy.push({ ...a, k: a.k * zmen, x: xa, doleva: !j.vlevo }, { ...z, k: z.k * zmen, x: xz, doleva: !j.vlevo }); }
      else j.casti.forEach((c, i) => kusy.push({ ...c, k: c.k * zmen, x: stred, doleva: j.dite || j.hracka ? undefined : !j.vlevo, ...(c.klin ? { y: 604 - 30 * zmen } : {}) }));
      if (j.dite) j.stred = stred; x += w + mz;
    });
    if (o.rekvizita && L['vec-' + o.rekvizita]) { const dt = jednotky.find(j => j.dite), vlevo = jednotky[jednotky.indexOf(dt) + 1]?.hracka ? -1 : 1, xr = dt ? dt.stred + vlevo * ((dt.w / 2) * zmen + 34) : 512; /* věc nesmí zakrýt hračku */ kusy.push({ id: 'vec-' + o.rekvizita, ...mira('vec-' + o.rekvizita, ({ krabice: 112, deka: 62, kapky: 46, knizka: 54, kostky: 78, lampicka: 118 })[o.rekvizita] || VYSKA.vec), x: Math.max(70, Math.min(S - 70, xr)), y: 628 }); }
    const vrstva = c => (c.klin ? 604.5 : c.bezStinu ? 520.5 : c.y); kusy.sort((a, b) => vrstva(a) - vrstva(b)); // hračka v klíně a na peřině je před dítětem, i když stojí výš
    return { pozadi, kusy, noc: noc && !(loz && L[pozadi] && pozadi.includes('-noc')), nocniPokoj: pozadi.includes('-noc'), barvyPozadi: { textil: pozadi.includes('-noc') ? vNoci(o.domov?.textil) : o.domov?.textil, stena: o.domov?.stena } };
  }

  function bryle(x, oci, k) {
    const [a, b] = oci, r = Math.abs(b[0] - a[0]) * 0.36; x.save(); x.strokeStyle = '#2C3444'; x.lineWidth = Math.max(1.6, r * 0.17); x.lineCap = 'round'; x.globalAlpha = 0.92;
    for (const [cx, cy] of oci) { x.beginPath(); x.ellipse(cx, cy + r * 0.05, r, r * 0.95, 0.06, 0.1, Math.PI * 2 + 0.05); x.stroke(); x.save(); x.globalAlpha = 0.16; x.fillStyle = '#DDEBF2'; x.fill(); x.restore(); }
    x.beginPath(); x.moveTo(a[0] + r, a[1]); x.quadraticCurveTo((a[0] + b[0]) / 2, a[1] - r * 0.35, b[0] - r, b[1]); x.moveTo(a[0] - r, a[1] - r * 0.1); x.lineTo(a[0] - r * 1.7, a[1] - r * 0.25); x.moveTo(b[0] + r, b[1] - r * 0.1); x.lineTo(b[0] + r * 1.7, b[1] - r * 0.25); x.stroke(); x.restore();
  }

  /* Plátno na písmo nečeká, tak se počká tady (nejdéle tři vteřiny). Text v ukázce musí mít háčky, aby se načetla i česká část písma. */
  let slibPisma = null;
  const pismo = () => (slibPisma ??= Promise.race([Promise.resolve(globalThis.document?.fonts?.load?.('800 60px Grandstander', 'Haf, čmuch, šup, žbluňk!')).catch(() => { }), new Promise(r => setTimeout(r, 3000))]));

  /* Zvuk napsaný do obrázku: vystřižená písmena s bílým okrajem papíru. */
  function napis(x, t, cx, cy, barva = '#C8372D') {
    x.save(); x.translate(cx, cy); x.rotate(-0.09); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    let v = t.length > 12 ? 50 : t.length > 7 ? 60 : 72; x.font = `800 ${v}px Grandstander, "Baloo 2", system-ui, sans-serif`; const w = x.measureText(t).width; if (w > 560) { v *= 560 / w; x.font = `800 ${v}px Grandstander, "Baloo 2", system-ui, sans-serif`; }
    x.shadowColor = 'rgba(60,50,40,.28)'; x.shadowBlur = 5; x.shadowOffsetY = 3; x.strokeStyle = '#FFFFFF'; x.lineWidth = v * 0.3; x.strokeText(t, 0, 0); x.shadowColor = 'transparent'; x.fillStyle = barva; x.fillText(t, 0, 0); x.restore();
  }

  /* Nakreslí scénu do plátna. Vrací { chybi: [...] }, když se některá malba nenačetla. */
  async function scena(cil, o) {
    const L = await seznam(), r = rozpis(o, L), sirka = cil.width, mer = sirka / S, chybi = [];
    const bezpecne = p => p.catch(e => { chybi.push(e.message); return null; });
    const [poz, blesk, ...obr] = await Promise.all([bezpecne(vybarvi(r.pozadi, L[r.pozadi], r.barvyPozadi)), r.kusy.some(k => k.blesk) ? bezpecne(nacti(SLOZKA + 'zablesk.webp')) : null, ...r.kusy.map(k => bezpecne(vybarvi(k.id, L[k.id], k.barvy || {})))]);
    const p = platno(sirka, V * mer), x = p.getContext('2d'); x.imageSmoothingQuality = 'high'; x.scale(mer, mer); x.fillStyle = '#FFFFFF'; x.fillRect(0, 0, S, V); if (poz) x.drawImage(poz, 0, 0, S, V);
    const vrstva = platno(sirka, V * mer), y = vrstva.getContext('2d'); y.imageSmoothingQuality = 'high'; y.scale(mer, mer);
    r.kusy.forEach((k, n) => {
      const b = obr[n], i = L[k.id]; if (!b) return; const osa = i.kraj ? (i.kraj[0] + i.kraj[1]) / 2 : i.w / 2, zrcadlo = k.doleva !== undefined && i.smer && (i.smer === 'L') !== k.doleva;
      if (k.blesk && blesk) { const bw = 400 * (k.k * (i.pata - (i.vrch || 0)) / VYSKA.spojeni); y.drawImage(blesk, k.x - bw / 2, k.y - 140 - bw / 2 + 10, bw, bw); }
      y.save(); y.translate(k.x, k.y); y.scale(zrcadlo ? -k.k : k.k, k.k); y.translate(-osa, -i.pata); y.drawImage(b, 0, 0, i.w, i.h); if (k.bryle && i.oci) bryle(y, i.oci, k.k); y.restore();
    });
    if (r.nocniPokoj) { y.save(); y.setTransform(1, 0, 0, 1, 0, 0); y.globalCompositeOperation = 'source-atop'; y.globalAlpha = 0.34; y.fillStyle = '#2B3A66'; y.fillRect(0, 0, vrstva.width, vrstva.height); y.restore(); }
    x.drawImage(vrstva, 0, 0, S, V);
    if (r.noc) {      // večer a noc = průhledný nátěr přes malbu, jen tam, kde je na papíře barva
      const g = x.createLinearGradient(0, 0, 0, V); if (o.doba === 'noc') { g.addColorStop(0, '#7686B4'); g.addColorStop(1, '#A9A6C2'); } else { g.addColorStop(0, '#F6D3B0'); g.addColorStop(1, '#EBCFC6'); }
      const plocha = await bezpecne(oblast(r.pozadi, L[r.pozadi])), tm = platno(sirka, V * mer), t = tm.getContext('2d'); t.scale(mer, mer); if (plocha) t.drawImage(plocha, 0, 0, S, V); t.drawImage(vrstva, 0, 0, S, V); t.globalCompositeOperation = 'source-in'; t.fillStyle = g; t.fillRect(0, 0, S, V);
      x.save(); x.globalCompositeOperation = 'multiply'; x.drawImage(tm, 0, 0, S, V); x.restore();
    }
    if (o.zvuk && !o.bezTextu) { await pismo(); napis(x, String(o.zvuk).slice(0, 26), 512, ['zahrada', 'hriste'].includes(o.misto) ? 96 : 88); }
    cil.height = Math.round(V * mer); cil.getContext('2d').drawImage(p, 0, 0); return { chybi };
  }

  /* Celá strana namalovaná najednou (ukázkový příběh, malby na objednávku). */
  async function malba(cil, url, zvuk) {
    const b = await nacti(url); if (zvuk) await pismo(); const h = cil.width * b.height / b.width; cil.height = Math.round(h); const x = cil.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(b, 0, 0, cil.width, cil.height);
    if (zvuk) { x.save(); x.scale(cil.width / S, cil.width / S); napis(x, zvuk, 512, 88); x.restore(); } return { chybi: [] };
  }
  /* Jedna malba samostatně (náhledy v nabídkách). */
  async function kousek(cil, id, barvy = {}, brejle = false) {
    const L = await seznam(), i = L[id]; if (!i) throw Object.assign(new Error(id), { neni: true }); const b = await vybarvi(id, i, barvy), x = cil.getContext('2d'), k = Math.min(cil.width / i.w, cil.height / i.h); x.clearRect(0, 0, cil.width, cil.height); x.imageSmoothingQuality = 'high';
    x.save(); x.translate((cil.width - i.w * k) / 2, (cil.height - i.h * k) / 2); x.scale(k, k); x.drawImage(b, 0, 0, i.w, i.h); if (brejle && i.oci) bryle(x, i.oci, k); x.restore();
  }
  return { S, V, scena, malba, kousek, rozpis, seznam, nacti, pozaDitete };
})();
if (typeof globalThis !== 'undefined') globalThis.Obraz = Obraz;

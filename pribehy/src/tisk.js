/* Knížka k tisku: každá strana se nakreslí do plátna A4 a poskládá do PDF. Bez knihoven, obrázky jsou v PDF jako JPEG. */
const Tisk = (() => {
  const W = 1488, H = 2105, O = 92, PISMO = 'Andika, "Segoe UI", system-ui, sans-serif', TITUL = 'Grandstander, "Trebuchet MS", system-ui, sans-serif';
  const list = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.fillStyle = '#2B2622'; x.textBaseline = 'alphabetic'; return [c, x]; };
  /* Zalomí a napíše text po kouscích; vrací y pod posledním řádkem. */
  function pis(x, kousky, l, y, sirka, v, radek = 1.5, stred = false) {
    const font = d => `${d === 'refren' || d === 'tucne' ? 700 : 400} ${v}px ${PISMO}`, radky = [[]]; let w = 0;
    const slova = []; let nove = true;
    for (const k of kousky) for (const cast of k.t.split(/(\s+)/)) { if (!cast) continue; if (/^\s+$/.test(cast)) { nove = true; continue; } x.font = font(k.druh); const a = { t: cast, druh: k.druh, w: x.measureText(cast).width }; if (nove || !slova.length) slova.push([a]); else slova.at(-1).push(a); nove = false; }
    x.font = font(''); const mez = x.measureText(' ').width;
    for (const s of slova) { const ws = s.reduce((a, b) => a + b.w, 0); if (w && w + mez + ws > sirka) { radky.push([]); w = 0; } radky.at(-1).push(s); w += (w ? mez : 0) + ws; }
    for (const r of radky) {
      y += v * radek; let px = l; if (stred) px += (sirka - r.reduce((a, s, i) => a + (i ? mez : 0) + s.reduce((q, b) => q + b.w, 0), 0)) / 2;
      r.forEach((s, i) => { if (i) px += mez; for (const a of s) { if (a.druh === 'slovo') { x.fillStyle = '#FFE08A'; x.beginPath(); x.roundRect(px - 5, y - v * 0.92, a.w + 10, v * 1.22, v * 0.25); x.fill(); x.fillStyle = '#2B2622'; } x.font = font(a.druh); x.fillText(a.t, px, y); px += a.w; } });
    }
    return y;
  }
  const obyc = t => [{ t, druh: '' }];
  /* Bílá papíru z malby se srovná na bílou stránky, aby kolem obrázku nebyl vidět obdélník. */
  async function obrazek(x, kresli, i, l, y, w) { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(w * 640 / 1024); await kresli(c, i); const q = c.getContext('2d'); q.globalCompositeOperation = 'lighter'; q.fillStyle = 'rgb(5,6,9)'; q.fillRect(0, 0, c.width, c.height); x.drawImage(c, l, y, w, w * c.height / c.width); return y + w * c.height / c.width; }
  function ramecek(x, l, y, w, h) { x.fillStyle = '#EAF1E7'; x.beginPath(); x.roundRect(l, y, w, h, 30); x.fill(); x.fillStyle = '#2B2622'; }

  async function kniha(p, n, kresli, postup = () => {}) {
    await Promise.all([`400 40px Andika`, `700 40px Andika`, `800 90px Grandstander`].map(f => document.fonts.load(f, 'Příběh ďťňřů').catch(() => {})));
    const jpeg = [], sw = W - 2 * O, celkem = p.strany.length + 2;
    const hotovo = async c => { const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.88)); if (!b) throw new Error('jpeg'); jpeg.push(new Uint8Array(await b.arrayBuffer())); postup(jpeg.length, celkem); };
    { const [c, x] = list(); let y = await obrazek(x, kresli, -1, O - 40, 250, sw + 80); x.textAlign = 'center'; let v = 118; do { x.font = `800 ${v}px ${TITUL}`; v -= 4; } while (x.measureText(p.nazev).width > sw && v > 50); x.fillText(p.nazev, W / 2, y + 150); x.textAlign = 'left';
      y = pis(x, obyc(`Hlavní hrdina: ${n.jmeno}`), O, y + 170, sw, 42, 1.5, true); y += 70; x.font = `800 46px ${TITUL}`; if (p.slova.length) { x.textAlign = 'center'; x.fillText('Nová slova', W / 2, y); x.textAlign = 'left'; for (const s of p.slova) y = pis(x, [{ t: s.slovo, druh: 'slovo' }, { t: '  ' + s.vysvetleni, druh: '' }], O, y + 10, sw, 38, 1.55, true); } await hotovo(c); }
    for (const [i, s] of p.strany.entries()) {
      const [c, x] = list(); let y = await obrazek(x, kresli, i, O - 50, 70, sw + 100); y = pis(x, Mustr.kousky(s.text, p.slova, p.refren), O + 20, y + 30, sw - 40, s.text.length > 330 ? 48 : 56);
      if (n.otazky !== false && s.tip?.otazka) { const mer = list()[1], h = pis(mer, obyc(s.tip.otazka), 0, 0, sw - 80, 40, 1.4) + (s.tip.rozvin ? pis(mer, obyc(s.tip.rozvin), 0, 0, sw - 80, 34, 1.4) : 0) + 104, ry = Math.max(y + 50, H - 130 - h); ramecek(x, O, ry, sw, h); let q = pis(x, [{ t: 'Povídejme si', druh: 'tucne' }], O + 40, ry + 14, sw - 80, 32, 1.3); q = pis(x, obyc(s.tip.otazka), O + 40, q + 2, sw - 80, 40, 1.4); if (s.tip.rozvin) pis(x, obyc(s.tip.rozvin), O + 40, q, sw - 80, 34, 1.4); }
      x.font = `700 32px ${PISMO}`; x.textAlign = 'center'; x.fillText(String(i + 1), W / 2, H - 52); await hotovo(c);
    }
    { const [c, x] = list(); x.font = `800 78px ${TITUL}`; x.fillText('Po čtení', O, 200); let y = 250; const w = (sw - 60) / 3; let dole = y; for (const [j, i] of p.po.obrazy.entries()) { const l = O + j * (w + 30), yy = await obrazek(x, kresli, i, l, y, w); dole = Math.max(dole, pis(x, obyc(p.po.prevypraveni[j]), l + 6, yy, w - 12, 34, 1.35)); }
      y = dole + 70; for (const [nadpis, t] of [['Povyprávějte to spolu', 'Zakryjte text a vyprávějte jen podle tří obrázků. Dítě mluví, vy se ptáte: A co bylo potom?'], [p.hra.nazev, p.hra.postup], ['Hra bez obrazovky', p.po.aktivita], ['Nová slova zítra', p.po.zitra]]) { if (!t) continue; x.font = `800 46px ${TITUL}`; x.fillText(nadpis, O, y); y = pis(x, obyc(t), O, y + 2, sw, 38, 1.45) + 86; }
      x.font = `400 34px ${PISMO}`; x.fillText('Přečteno (za první, druhé a třetí čtení vybarvěte kolečko):', O, H - 170); for (let j = 0; j < 3; j++) { x.beginPath(); x.arc(O + 40 + j * 110, H - 100, 34, 0, 7); x.lineWidth = 4; x.strokeStyle = '#BE372A'; x.stroke(); } await hotovo(c); }
    return new Blob([pdf(jpeg, p.nazev)], { type: 'application/pdf' });
  }

  function pdf(jpeg, nazev) {
    const casti = [], pozice = [], te = new TextEncoder(); let delka = 0; const pis = d => { const b = typeof d === 'string' ? te.encode(d) : d; casti.push(b); delka += b.length; };
    const obj = (c, ...telo) => { pozice[c] = delka; pis(`${c} 0 obj\n`); telo.forEach(pis); pis('\nendobj\n'); }, A = [595.28, 841.89], hex = [...('\uFEFF' + nazev)].flatMap(z => z.split('')).map(z => z.charCodeAt(0).toString(16).padStart(4, '0')).join('');
    pis('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n'); const st = i => 4 + 3 * i;
    obj(1, '<</Type/Catalog/Pages 2 0 R/Lang(cs)>>'); obj(2, `<</Type/Pages/Count ${jpeg.length}/Kids[${jpeg.map((_, i) => st(i) + ' 0 R').join(' ')}]>>`); obj(3, `<</Title<${hex}>>>`);
    jpeg.forEach((j, i) => { const s = st(i), t = `q ${A[0]} 0 0 ${A[1]} 0 0 cm /I Do Q`;
      obj(s, `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${A[0]} ${A[1]}]/Resources<</XObject<</I ${s + 2} 0 R>>>>/Contents ${s + 1} 0 R>>`);
      obj(s + 1, `<</Length ${t.length}>>\nstream\n${t}\nendstream`); obj(s + 2, `<</Type/XObject/Subtype/Image/Width ${W}/Height ${H}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.length}>>\nstream\n`, j, '\nendstream'); });
    const x = delka, n = pozice.length; pis(`xref\n0 ${n}\n0000000000 65535 f \n` + pozice.slice(1).map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('') + `trailer\n<</Size ${n}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${x}\n%%EOF`);
    const v = new Uint8Array(delka); let o = 0; for (const c of casti) { v.set(c, o); o += c.length; } return v;
  }
  return { kniha, pdf };
})();
if (typeof globalThis !== 'undefined') globalThis.Tisk = Tisk;

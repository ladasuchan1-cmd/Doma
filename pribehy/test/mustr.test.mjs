import test from 'node:test';
import assert from 'node:assert/strict';
import '../src/mustr.js';
import '../src/obraz.js';
import '../src/reserse.js';
import { readFileSync } from 'node:fs';
const { Mustr: M, Obraz, Reserse } = globalThis;
const zaklad = { jmeno: 'Anička', rod: 'z', vek: 3, hracka: { jmeno: 'Zajda', typ: 'zajic' }, tema: 'zachranari', zapletka: 'hledani', mista: [], slova: [], hlaska: 'zadna', delka: 'stredni', domov: { styl: 'dub' } };

test('hotové příběhy drží pravidla řeči v každém věku', () => {
  for (const zapletka of Object.keys(M.PRIBEHY)) for (const vek of [2, 3, 4, 5, 6]) {
    const n = { ...zaklad, zapletka, vek }, p = M.sestav(n), k = M.kontrola(p, n), kde = `${zapletka}, ${vek} let`;
    for (const s of k.slova) assert.ok(s.pocet >= 3, `${kde}: „${s.slovo}“ zazní jen ${s.pocet}×`);
    assert.ok(k.refrenu >= 3, `${kde}: refrén ${k.refrenu}×`);
    assert.equal(k.dlouhe, 0, `${kde}: dlouhá věta`);
    assert.equal(k.otazek, k.stran, `${kde}: strana bez otázky`);
    assert.deepEqual(k.znacky, [], `${kde}: obchodní značka`);
    assert.ok(p.strany.every(s => !/[{}]|undefined/.test(s.text + s.tip.otazka + s.tip.rozvin)), `${kde}: nedoplněné místo v textu`);
    assert.equal(new Set(p.po.obrazy).size, 3);
    assert.ok(p.po.obrazy.every(i => i >= 0 && i < p.strany.length));
  }
});

test('mladší dítě dostává doplňování a pojmenování, starší i proč a hru se slovem', () => {
  const typy = vek => new Set(M.sestav({ ...zaklad, vek }).strany.map(s => s.tip.typ));
  assert.deepEqual([...typy(3)].sort(), ['co', 'dopln']);
  assert.ok(typy(5).has('proc') && typy(5).has('hlasky'));
});

test('značky a cizí postavy se poznají, běžná slova ne', () => {
  assert.deepEqual(M.znacky('Přijela Tlapková patrola a Blesk McQueen.').length, 2);
  assert.ok(M.znacky('Teď se morfujeme!').length);
  assert.deepEqual(M.znacky('Bílá legrace, elegantní krtek, Anička, mašinka a ledová voda.'), []);
});

test('odpověď od AI se srovná na povolené hodnoty a délky', () => {
  const syrovy = { nazev: 'x'.repeat(200), slova: [{ slovo: 'obvaz', koren: 'obva', vysvetleni: 'pruh látky' }, null], strany: Array.from({ length: 6 }, (_, i) => ({ text: `Bowie veze obvaz ${i}.`, misto: i ? 'vesmír' : 'zahrada', postavy: ['dite', 'drak'], podoba: 'nic', poza: 'letí', nalada: 5, rekvizita: 'meč', zvuk: 'a'.repeat(50), tip: { typ: 'test', otazka: 'Co veze?' } })), po: { obrazy: [1, 3, 99] } };
  const p = M.uklid(syrovy, { ...zaklad, mista: ['kuchyn', 'zahrada'] });
  assert.equal(p.nazev.length, 70);
  assert.deepEqual(p.strany.map(s => s.misto), ['zahrada', 'kuchyn', 'kuchyn', 'kuchyn', 'kuchyn', 'kuchyn']);
  assert.deepEqual(p.strany[0].postavy, ['dite']);
  assert.equal(p.strany[0].rekvizita, ''); assert.equal(p.strany[0].poza, 'stoji'); assert.equal(p.strany[0].zvuk.length, 18);
  assert.equal(M.uklid({ ...syrovy, strany: syrovy.strany.map(s => ({ ...s, zvuk: '„Mňam!“' })) }, zaklad).strany[0].zvuk, 'Mňam!');
  assert.equal(p.po.obrazy.length, 3); assert.ok(p.po.obrazy.every(i => i < 6));
  assert.equal(p.slova.length, 1); assert.equal(M.kontrola(p, zaklad).slova[0].pocet, 6);
  for (const spatne of [null, 'text', {}, { strany: [] }, { strany: [{ text: 'jen jedna' }] }]) assert.equal(M.uklid(spatne, zaklad), null);
});

test('zadání pro AI nese dítě, domov, vlastní slova i zákaz značek', () => {
  const z = M.zadani({ ...zaklad, vek: 4, slova: ['obvaz', 'náplast'], hlaska: 'l', zapletka: 'vlastni', vlastni: 'jedeme na chatu', domov: { styl: 'orech', popis: '' } });
  for (const casti of ['Anička', 'holka', 'Zajda', '„obvaz“', 'jedeme na chatu', 'tmavý ořechový', 'obchodní značky', 'Problém vyřeší dítě']) assert.ok(z.includes(casti), casti);
  assert.ok(!z.includes('undefined'));
});

test('jméno se nedá použít k vložení kódu', () => {
  const p = M.sestav({ ...zaklad, jmeno: '<img src=x>{z}' });
  assert.ok(!p.strany.some(s => /[<>]/.test(s.text)));
});

/* Rozpis scény se zkouší nad vymyšleným seznamem maleb, bez prohlížeče. */
const mala = (w = 300, h = 400) => ({ w, h, pata: h - 10, vrch: 0, kraj: [10, w - 10], smer: 'L' });
const L = Object.fromEntries(['misto-pokoj-dub', 'misto-loznice-dub', 'misto-loznice-noc-dub', 'misto-zahrada', 'auto-zachranari', 'auto-jine', 'auto-sanitka', 'spojeni-zachranari', 'spojeni-jine', 'spojeni-bowie', 'postel', 'vec-kostky', 'hracka-medved', ...['radost', 'starost', 'prekvapeni', 'spi', 'cmucha'].flatMap(x => ['hafik-' + x, 'bowie-' + x]), ...['stoji', 'mava', 'sedi', 'starost', 'prekvapeni', 'ukazuje', 'vysilacka', 'raduje', 'spi'].map(x => 'dite-kratke-' + x)].map(k => [k, mala()]));
test('na obrázku je každý, kdo tam má být, a nikdo nepřečnívá', () => {
  for (const misto of ['pokoj', 'loznice', 'zahrada', 'neznáme']) for (const podoba of ['zvlast', 'promena', 'spojeni']) for (const poza of ['stoji', 'drzi', 'spi']) for (const doba of ['den', 'noc']) {
    const r = Obraz.rozpis({ misto, doba, podoba, poza, nalada: 'radost', postavy: ['dite', 'hafik', 'bowie', 'hracka'], tema: 'zachranari', rekvizita: 'kostky', dite: { vlasy: 'kratke' }, hracka: { typ: 'medved' }, domov: { styl: 'dub' } }, L);
    assert.ok(L[r.pozadi], r.pozadi);
    for (const co of ['dite-', 'hracka-', 'vec-']) assert.ok(r.kusy.some(k => k.id.startsWith(co)), `${misto}/${podoba}/${poza}: chybí ${co}`);
    assert.ok(r.kusy.some(k => /^(hafik|spojeni-zach)/.test(k.id)) && r.kusy.some(k => /^(bowie|spojeni-bowie)/.test(k.id)));
    for (const k of r.kusy) { assert.ok(L[k.id], k.id); assert.ok(k.x - k.w / 2 > -40 && k.x + k.w / 2 < Obraz.S + 40, `${k.id} přečnívá: ${k.x}`); assert.ok(Number.isFinite(k.k) && k.k > 0); }
  }
});

test('každý zdroj rešerše má odkaz a každá zásada se o něj opírá', () => {
  for (const [k, z] of Object.entries(Reserse.zdroje)) { assert.match(z.u, /^https:\/\//, k); assert.ok(Reserse.skupiny[z.s], k); }
  for (const z of Reserse.zasady) { assert.ok(z.z.length >= 2, z.n); assert.ok(z.z.every(x => Reserse.zdroje[x]), z.n); assert.ok(z.z.some(x => Reserse.zdroje[x].precteno), z.n); }
});

test('dokument s rešerší jmenuje každý zdroj, který aplikace ukazuje', () => {
  const md = readFileSync(new URL('../RESERSE.md', import.meta.url), 'utf8');
  for (const [k, z] of Object.entries(Reserse.zdroje)) assert.ok(md.includes(z.u), `v RESERSE.md chybí ${k}: ${z.u}`);
});

test('zvýraznění slov nemění text a najde slovo i v jiném tvaru', () => {
  for (const zapletka of Object.keys(M.PRIBEHY)) for (const vek of [2, 3, 5]) {
    const p = M.sestav({ ...zaklad, zapletka, vek }, M.VYCHOZI);
    for (const s of p.strany) assert.equal(M.kousky(s.text, p.slova, p.refren).map(k => k.t).join(''), s.text);
  }
  const k = M.kousky('Vezme vysílačku a pátrá.', [{ slovo: 'vysílačka', koren: 'vysílač' }, { slovo: 'pátrat', koren: 'pátr' }], '');
  assert.deepEqual(k.filter(x => x.druh === 'slovo').map(x => x.t), ['vysílačku', 'pátrá']);
});

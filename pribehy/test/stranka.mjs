/* Zkouška celé stránky v prohlížeči s předstíraným prostředím artefaktu (Claude, databáze, stahování).
   node --test test/stranka.mjs        (Playwright a Chromium musí být nainstalované) */
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createReadStream, existsSync } from 'node:fs';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const KOREN = fileURLToPath(new URL('..', import.meta.url)), TYP = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.webp': 'image/webp' };
let server, prohlizec, adresa;
before(async () => {
  server = http.createServer((q, a) => { const f = join(KOREN, decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(KOREN) || !existsSync(f)) { a.writeHead(404); return a.end(); } a.writeHead(200, { 'content-type': TYP[extname(f)] || 'application/octet-stream' }); createReadStream(f).pipe(a); });
  await new Promise(r => server.listen(0, r)); adresa = `http://localhost:${server.address().port}/index.html`; prohlizec = await chromium.launch();
});
after(async () => { await prohlizec?.close(); server?.close(); });

/* Předstíraný svět: window.claude.use(…). `svet` říká, co je k dispozici a jak se to chová. */
function prostredi(svet) {
  const ulozene = new Map(Object.entries(svet.docs || {})), posluchaci = [], kopie = o => JSON.parse(JSON.stringify(o));
  const zmena = () => posluchaci.forEach(f => f());
  const doc = cesta => ({ set: async d => { if (svet.zamek) throw Object.assign(new Error('x'), { code: 'permission_denied' }); ulozene.set(cesta, kopie(d)); setTimeout(zmena); }, delete: async () => { ulozene.delete(cesta); setTimeout(zmena); }, onSnapshot: cb => { const f = () => { const d = ulozene.get(cesta); cb({ exists: !!d, data: () => d && Object.freeze(kopie(d)) }); }; posluchaci.push(f); setTimeout(f); return () => { }; } });
  const db = { doc, collection: c => ({ doc: id => doc(c + '/' + id), onSnapshot: cb => { const f = () => cb({ docs: [...ulozene].filter(([k]) => k.startsWith(c + '/')).map(([k, d]) => ({ id: k.slice(c.length + 1), exists: true, data: () => Object.freeze(kopie(d)) })), metadata: { fromCache: false } }); posluchaci.push(f); setTimeout(f); return () => { }; } }) };
  const chyba = code => Object.assign(new Error(code), { code });
  const sample = { limits: async () => ({ images: { maxCount: 4 } }), json: async (vstup, o = {}) => { window.__dotazy.push({ vstup, obrazku: o.images?.length || 0 }); const s = window.__odpovedi.shift(); if (!s) throw chyba('upstream_error'); if (s.chyba) throw chyba(s.chyba); const t = JSON.stringify(s.json); for (let i = 1; i <= 4; i++) { await new Promise(r => setTimeout(r, s.pomalu || 5)); if (o.signal?.aborted) throw chyba('cancelled'); o.onText?.({ text: t.slice(0, t.length * i / 4), delta: '' }); } return s.json; } };
  window.__dotazy = []; window.__odpovedi = []; window.__soubory = []; window.__ulozene = ulozene;
  const downloads = { save: async ({ filename, data }) => { window.__soubory.push({ filename, bajty: new Uint8Array(await data.arrayBuffer()) }); } }, user = { id: async () => 'u1', isOwner: async () => true };
  const vse = { sample, db, downloads, user };
  window.claude = { use: async j => (svet.chybi || []).includes(j) ? null : vse[j] ?? null };
}
async function stranka(svet = {}, vl = {}) {
  const c = await prohlizec.newContext({ viewport: { width: 1280, height: 900 }, ...vl }), p = await c.newPage(), chyby = [];
  p.on('pageerror', e => chyby.push(e.message)); p.on('console', m => m.type() === 'error' && !/Failed to load resource|fonts\.g|ERR_|net::/.test(m.text()) && chyby.push(m.text())); p.on('response', r => r.status() === 404 && chyby.push('chybí ' + new URL(r.url()).pathname));
  if (svet !== null) await p.addInitScript(prostredi, svet); await p.goto(adresa + (vl.hash || '')); await p.waitForFunction(() => document.querySelectorAll('.list').length > 3); return { p, chyby, zavri: () => c.close() };
}
const pribehAI = (stran = 8) => ({ nazev: 'Hafík hledá <b>klíč</b>', refren: 'Haf a mňau, vrrrm a tú, pomůžeme, už jsme tu!', slova: [{ slovo: 'baterka', koren: 'baterk', vysvetleni: 'malé světlo do ruky' }, { slovo: 'klíč', koren: 'klíč', vysvetleni: 'otevírá zámek' }], strany: Array.from({ length: stran }, (_, i) => ({ text: `Strana ${i + 1}. Toník svítí baterkou. <img src=x onerror="window.__zle=1"> Kde je klíč?`, misto: ['pokoj', 'kuchyn', 'zahrada', 'mars'][i % 4], doba: 'den', postavy: ['dite', 'hafik'], podoba: 'zvlast', poza: 'ukazuje', nalada: 'radost', rekvizita: '', zvuk: 'Cvak!', tip: { typ: 'co', otazka: 'Co svítí?', rozvin: 'Ano, baterka.' } })), hra: { nazev: 'Schovej zvuk', postup: 'Jeden schová hrnek a druhý hledá.' }, po: { obrazy: [0, 3, 7], prevypraveni: ['Klíč zmizí.', 'Svítí baterkou.', 'Klíč je doma.'], aktivita: 'Schovejte klíč.', zitra: 'Kde máme baterku?' } });

test('všechny části stránky se vejdou na telefon i počítač a nehlásí chyby', async () => {
  for (const [sirka, barvy] of [[360, 'light'], [700, 'dark'], [1280, 'light']]) {
    const { p, chyby, zavri } = await stranka({}, { viewport: { width: sirka, height: 800 }, colorScheme: barvy });
    for (const h of ['knizka', 'knihovnicka', 'mustr', 'proc']) {
      await p.evaluate(x => { location.hash = x; }, h); await p.waitForSelector(`#v-${h}:not([hidden])`);
      const [w, okno] = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); assert.ok(w <= okno, `${h} při ${sirka} px přetéká: ${w}`);
    }
    await p.evaluate(() => { location.hash = 'knizka'; }); for (const t of ['hracka', 'domov', 'dej', 'rec', 'dite']) { await p.click(`[data-panel=${t}]`); const [w, okno] = await p.evaluate(() => [document.documentElement.scrollWidth, innerWidth]); assert.ok(w <= okno, `panel ${t} při ${sirka} px přetéká`); }
    assert.deepEqual(chyby, []); await zavri();
  }
});

test('jméno a účes se propíšou do knížky hned', async () => {
  const { p, chyby, zavri } = await stranka(); await p.fill('#jmeno', 'Eliška'); await p.click('label:has-text("Holka")'); await p.waitForFunction(() => document.querySelector('#kniha').textContent.includes('Eliška'));
  assert.ok(!(await p.textContent('#kniha')).includes('Toník')); await p.click('label.volba:has-text("Culíky")'); await p.waitForTimeout(300); assert.deepEqual(chyby, []); await zavri();
});

test('listování tlačítky i klávesami a čtení přes celé okno', async () => {
  const { p, zavri } = await stranka(); const kde = t => p.waitForFunction(x => document.querySelector('#kde').textContent === x, t, { timeout: 8000 });
  await kde('Obálka'); await p.click('#dal'); await kde('Strana 1 z 8'); await p.focus('#kniha'); await p.keyboard.press('ArrowRight'); await kde('Strana 2 z 8'); await p.keyboard.press('ArrowLeft'); await kde('Strana 1 z 8');
  await p.click('#dal'); await kde('Strana 2 z 8'); await p.keyboard.press('ArrowLeft'); await kde('Strana 1 z 8');      // šipky platí i po ťuknutí na tlačítko
  await p.click('#cist'); assert.ok(await p.evaluate(() => document.body.classList.contains('cteni'))); await kde('Strana 1 z 8'); await p.evaluate(() => document.activeElement.blur()); await p.keyboard.press('ArrowRight'); await kde('Strana 2 z 8'); await p.keyboard.press('ArrowLeft'); await kde('Strana 1 z 8'); await p.click('.konec-cteni'); assert.ok(!(await p.evaluate(() => document.body.classList.contains('cteni')))); await kde('Strana 1 z 8');
  await p.setViewportSize({ width: 420, height: 800 }); await p.waitForTimeout(400); await kde('Strana 1 z 8'); await zavri();
});

test('příběh od Clauda se srovná, uloží a cizí HTML se nespustí', async () => {
  const { p, chyby, zavri } = await stranka(); await p.waitForFunction(() => !document.querySelector('#napis').disabled); await p.evaluate(s => window.__odpovedi.push({ json: s }), pribehAI());
  await p.click('#napis'); await p.waitForFunction(() => document.querySelector('.obal .titul').textContent.includes('Hafík hledá')); await p.waitForFunction(() => [...window.__ulozene.keys()].some(k => k.startsWith('data/users/u1/p')));
  assert.equal(await p.evaluate(() => window.__zle), undefined); assert.equal(await p.evaluate(() => document.querySelectorAll('.text img, .titul b').length), 0); assert.match(await p.evaluate(() => window.__dotazy[0].vstup), /Toník/);
  await p.click('nav a[href="#knihovnicka"]'); await p.waitForSelector('.svazek'); await p.click('.svazek button:has-text("Smazat")'); await p.click('dialog button:has-text("Nechat")'); assert.equal(await p.locator('.svazek').count(), 1);
  await p.click('.svazek button:has-text("Smazat")'); await p.click('dialog button.plne:has-text("Smazat")'); await p.waitForFunction(() => !document.querySelector('.svazek')); assert.deepEqual(chyby, []); await zavri();
});

test('chyby při psaní řekne lidsky a knížku nechá být', async () => {
  const { p, zavri } = await stranka(); await p.waitForFunction(() => !document.querySelector('#napis').disabled);
  for (const [o, veta] of [[{ chyba: 'rate_limited' }, 'limit'], [{ json: { nesmysl: 1 } }, 'poškozená'], [{ chyba: 'refused' }, 'nechtěl'], [{ chyba: 'session_expired' }, 'Přihlášení']]) { await p.evaluate(x => window.__odpovedi.push(x), o); await p.click('#napis'); await p.waitForFunction(v => document.querySelector('#stav-psani').textContent.includes(v) && !document.querySelector('#napis').disabled, veta); }
  await p.evaluate(s => window.__odpovedi.push({ json: s, pomalu: 400 }), pribehAI()); await p.click('#napis'); await p.click('#stop'); await p.waitForFunction(() => !document.querySelector('#napis').disabled); assert.match(await p.textContent('.obal .titul'), /Kde je Míša/);
  await p.evaluate(() => window.__odpovedi.push({ chyba: 'not_granted' })); await p.click('#napis'); await p.waitForFunction(() => document.querySelector('#napis').disabled); await zavri();
});

test('fotka nastaví vzhled a neuloží se', async () => {
  const { p, chyby, zavri } = await stranka(); await p.waitForSelector('#foto-dite'); await p.evaluate(() => window.__odpovedi.push({ json: { jeTam: true, vlasy: 'culiky', barvaVlasu: '#7B4F31', plet: '#E2B48C', bryle: true, triko: '#4C83AD', popis: 'hnědé culíky a modré triko' } }));
  await p.setInputFiles('#foto-dite', join(KOREN, 'obrazky', 'hafik-radost.webp')); await p.waitForFunction(() => document.querySelector('input[name=vlasy]:checked')?.value === 'culiky'); assert.equal(await p.evaluate(() => window.__dotazy[0].obrazku), 1); assert.ok(await p.isChecked('#bryle'));
  await p.waitForTimeout(1500); const ulozeno = await p.evaluate(() => JSON.stringify([...window.__ulozene])); assert.ok(!/base64|data:image/.test(ulozeno)); assert.match(ulozeno, /culiky/); assert.match(ulozeno, /#7B4F31/); assert.match(await p.textContent('.fotka'), /účes, barva vlasů/);
  // vlasy pod čepicí: účes i barva zůstanou, jak byly, změní se jen to, co je vidět
  await p.evaluate(() => window.__odpovedi.push({ json: { jeTam: true, vlasy: '', barvaVlasu: '', plet: '#E2B48C', bryle: false, triko: '#D9A441', popis: 'žluté triko a čepice' } }));
  await p.setInputFiles('#foto-dite', join(KOREN, 'obrazky', 'hafik-radost.webp')); await p.waitForFunction(() => !document.querySelector('#bryle').checked); assert.ok(await p.isChecked('input[name=vlasy][value=culiky]'));
  await p.waitForTimeout(1500); const podruhe = await p.evaluate(() => JSON.stringify([...window.__ulozene])); assert.match(podruhe, /#7B4F31/); assert.match(podruhe, /#D9A441/); assert.deepEqual(chyby, []); await zavri();
});

test('uložená knížka se otevře se svým nastavením', async () => {
  const kniha = { typ: 'pribeh', vytvoreno: 1766000000000, precteno: 2, malby: null, objednano: 0, n: { jmeno: 'Matýsek', rod: 'm', vek: 4, dite: { vlasy: 'kudrnate' }, hracka: { jmeno: 'Zub', typ: 'dinosaurus' } }, pribeh: null };
  const { p, chyby, zavri } = await stranka(); await p.evaluate(() => { document.querySelector('#ulozit').click(); }); await p.waitForFunction(() => [...window.__ulozene.keys()].some(k => /\/p/.test(k))); const pribeh = await p.evaluate(() => [...window.__ulozene].find(([k]) => /\/p/.test(k))[1].pribeh); await zavri();
  const d = await stranka({ docs: { 'data/users/u1/pabc': { ...kniha, pribeh: { ...pribeh, nazev: 'Kde je Zub?' } } } }); await d.p.click('nav a[href="#knihovnicka"]'); await d.p.click('.svazek button:has-text("Číst")'); await d.p.waitForFunction(() => document.querySelector('.obal .titul').textContent === 'Kde je Zub?'); assert.match(await d.p.textContent('.obal'), /Matýsek/); assert.match(await d.p.textContent('.razitka'), /Přečteno 2×/);
  assert.deepEqual([...chyby, ...d.chyby], []); await d.zavri();
});

test('změna vzhledu uložené knížky jde uložit do té samé, změna jména založí novou', async () => {
  const { p, chyby, zavri } = await stranka(); const tlacitko = v => p.waitForFunction(x => document.querySelector('#ulozit').textContent === x, v), knizky = () => p.evaluate(() => [...window.__ulozene].filter(([k]) => /\/p/.test(k)).map(([, d]) => d.n.dite.vlasy));
  await p.click('#ulozit'); await tlacitko('Uloženo v knihovničce'); await p.click('label.volba:has-text("Kudrnaté")'); await tlacitko('Uložit změny'); await p.click('#ulozit'); await tlacitko('Uloženo v knihovničce'); assert.deepEqual(await knizky(), ['kudrnate']);
  await p.fill('#jmeno', 'Eliška'); await tlacitko('Uložit do knihovničky'); await p.click('#ulozit'); await tlacitko('Uloženo v knihovničce'); assert.equal((await knizky()).length, 2); assert.deepEqual(chyby, []); await zavri();
});

test('upravená strana si nechá text a na jiném místě se obrázek složí znovu', async () => {
  const { p, chyby, zavri } = await stranka(); await p.click('#dal'); await p.waitForFunction(() => !document.querySelector('#upravit').disabled); await p.click('#upravit'); await p.fill('#u-text', 'Hafík čeká venku.'); await p.selectOption('#u-misto', 'zahrada'); await p.click('dialog button.plne');
  await p.waitForFunction(() => document.querySelector('#kniha').textContent.includes('Hafík čeká venku.')); await p.fill('#jmeno', 'Eliška'); await p.waitForTimeout(400); assert.ok((await p.textContent('#kniha')).includes('Hafík čeká venku.')); assert.deepEqual(chyby, []); await zavri();
});

test('PDF má obálku, všechny strany a stranu po čtení', async () => {
  const { p, chyby, zavri } = await stranka(); await p.click('#tisk'); await p.waitForFunction(() => window.__soubory.length, null, { timeout: 60000 });
  const { jmeno, hlava, stran, konec, mb } = await p.evaluate(() => { const s = window.__soubory[0], t = new TextDecoder('latin1').decode(s.bajty); return { jmeno: s.filename, hlava: t.slice(0, 8), stran: (t.match(/\/Type\/Page\/Parent/g) || []).length, konec: t.slice(-6).trim(), mb: s.bajty.length / 1e6 }; });
  assert.equal(jmeno, 'kde-je-misa.pdf'); assert.equal(hlava, '%PDF-1.4'); assert.equal(stran, 10); assert.equal(konec, '%%EOF'); assert.ok(mb < 14, `PDF má ${mb} MB`); assert.deepEqual(chyby, []); await zavri();
});

test('bez Clauda, databáze i stahování zůstane hotová knížka použitelná', async () => {
  const { p, chyby, zavri } = await stranka({ chybi: ['sample', 'db', 'downloads', 'user'] }); await p.waitForFunction(() => document.querySelector('#stav-psani').textContent.includes('Tři hotové příběhy')); assert.ok(await p.isDisabled('#napis'));
  await p.click('[data-panel=dej]'); await p.selectOption('#zapletka', 'tma'); await p.waitForFunction(() => !document.querySelector('.obal .titul').textContent.includes('Míša')); await p.click('#ulozit'); await p.click('nav a[href="#knihovnicka"]'); await p.waitForSelector('.svazek'); assert.deepEqual(chyby, []); await zavri();
});

test('mustr se uloží a refrén se propíše do příběhu', async () => {
  const { p, chyby, zavri } = await stranka({}, { hash: '#mustr' }); await p.fill('#m-refren', 'Brum a hop, jedeme, nikdo nás nezastaví!'); await p.click('.ulozeni .plne'); await p.waitForFunction(() => window.__ulozene.has('mustr/hlavni')); await p.click('nav a[href="#knizka"]'); await p.waitForFunction(() => document.querySelector('#kniha').textContent.includes('Brum a hop')); assert.deepEqual(chyby, []); await zavri();
  const z = await stranka({ zamek: true }, { hash: '#mustr' }); await z.p.click('.ulozeni .plne'); await z.p.waitForFunction(() => document.querySelector('.ulozeni [role=status]').textContent.includes('vlastník')); await z.zavri();
});

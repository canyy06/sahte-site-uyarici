import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BRANDS } from '../extension/brands.js';
import { LEGITIMATE } from '../extension/legitimate.js';
import { TEST_BRANDS } from '../extension/test-brands.js';
import { detect } from '../extension/detect.js';
import { parse } from '../extension/lib/tldts.js';

const level = (address) => detect(new URL(`https://${address}`).hostname, BRANDS).level;

test('liste en az 20 kurum, her kayıt kaynaklı ve tarihli', () => {
  assert.ok(BRANDS.length >= 20, String(BRANDS.length));
  for (const b of [...BRANDS, ...LEGITIMATE]) {
    assert.ok(b.source.length > 5, b.name);
    assert.match(b.verified, /^\d{4}-\d\d-\d\d$/, b.name);
  }
});

test('her adres kayıtlı alan adıdır, tekrarsızdır ve temiz çıkar', () => {
  const all = BRANDS.flatMap((b) => b.domains);
  assert.equal(new Set(all).size, all.length);
  for (const d of all) {
    const ascii = new URL(`https://${d}`).hostname;
    assert.equal(parse(ascii, { allowPrivateDomains: true }).domain, ascii, d);
    assert.equal(detect(ascii, BRANDS).rule, 1, d);
  }
});

test('"Gerçek siteye git" adresi kurumun kendi listesindedir', () => {
  for (const b of BRANDS) {
    const url = new URL(b.url);
    assert.equal(url.protocol, 'https:');
    assert.ok(b.domains.includes(parse(url.hostname).domain), b.name);
  }
});

test('uydurma kurumlar yayın listesinde yok', () => {
  for (const t of TEST_BRANDS) assert.ok(!BRANDS.some((b) => b.name === t.name));
});

test('gerçek listeyle örnek taklitler uyarı alır', () => {
  for (const h of ['turkiye-gov-tr.com', 'turkiye.gov.tr.giris.xyz', 'edevlet-giris.com', 'işbank.net', 'ptt-kargo.xyz'])
    assert.notEqual(level(h), 'temiz', h);
});

// DUZELTME.md, düzeltme turu 1
const rows = {
  kirmizi: 'garantı.com garantı.com.tr zıraat.com zıraat.com.tr',
  sari: `garanti-giris.com garanti-sube.com garantı-sube.com garantisube.com garantiinternetsubesi.com
    ziraat-giris.com ziraatgiris.com ziraat-internet.com
    yeniakbank.com akbank-kampanya.com e-devlet-sifre.com edevletsifre.com hepsi-burada.com kuveyt-turk.com papara-odul.com
    sahibinden-param-guvende.com`,
  temiz: `emlakbank.com.tr atbank.com.tr ilbank.gov.tr devlet.gov.tr devlet.com.tr turkiyedevleti.com
    paparazzi.com paparazzi-haber.com garantili.com garanti.net garanti-belgesi.com garanti-belgesi-sorgula.com
    ziraat-muhendisi.com ziraatodasi.org.tr ziraat.org.tr
    paparazi.com garanti-mobilya.com ziraat-girisim.com`, // son satır tablonun dışında
};
for (const [expected, hosts] of Object.entries(rows)) {
  for (const h of hosts.split(/\s+/)) test(`${h} → ${expected}`, () => assert.equal(level(h), expected));
}

const brandOf = (h) => detect(new URL(`https://${h}`).hostname, BRANDS).brand?.name;

test('doğru kurum gösterilir', () => {
  assert.equal(brandOf('sahibinden-param-guvende.com'), 'sahibinden.com');
  assert.equal(brandOf('garantı.com'), 'Garanti BBVA');
  assert.equal(brandOf('ziraat-giris.com'), 'Ziraat Bankası');
  assert.equal(brandOf('ptt-trendyol.com'), 'Trendyol'); // birden fazla eşleşmede en uzun ad
});

test('meşru listesi ve gov.tr yalnızca sarıyı susturur, kırmızıyı susturmaz', () => {
  assert.equal(level('trendyol.gov.tr'), 'temiz');
  assert.equal(level('turkiye.gov.tr.atbank.com.tr'), 'kirmizi');
  assert.equal(level('garantı.gov.tr'), 'kirmizi');
});

test('BDDK listesindeki bütün bankalar temiz', () => {
  const banks = fs.readFileSync(new URL('./bddk-bankalar.txt', import.meta.url), 'utf8').split(/\r?\n/).filter((l) => l && !l.startsWith('#'));
  assert.equal(banks.length, 66);
  assert.deepEqual(banks.filter((h) => level(h) !== 'temiz'), []);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { BRANDS } from '../extension/brands.js';
import { TEST_BRANDS } from '../extension/test-brands.js';
import { detect } from '../extension/detect.js';
import { parse } from '../extension/lib/tldts.js';

const level = (address) => detect(new URL(`https://${address}`).hostname, BRANDS).level;

test('liste 20-30 kurum, her kayıt kaynaklı ve tarihli', () => {
  assert.ok(BRANDS.length >= 20 && BRANDS.length <= 30, String(BRANDS.length));
  for (const b of BRANDS) {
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

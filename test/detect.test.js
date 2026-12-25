import test from 'node:test';
import assert from 'node:assert/strict';
import { detect } from '../extension/detect.js';
import { TEST_BRANDS } from '../extension/test-brands.js';

const table = [
  // [alan adı, beklenen sonuç, kural]
  ['sube.ornekbanka.com.tr', 'temiz', 1],
  ['xn--ornekbnk-66gc.com', 'kirmizi', 2],
  ['xn--80aj1ahbct.com', 'kirmizi', 2],
  ['xn--ornektcaret-4zb.com', 'kirmizi', 2],
  ['0rnekbanka.com', 'kirmizi', 2],
  ['ornekbanka.com.tr.giris-dogrula.xyz', 'kirmizi', 3],
  ['xn--bcdef-3ve.net', 'kirmizi', 4],
  ['ornekbnaka.com', 'sari', 7],
  ['ornekbanka-sube.com', 'sari', 6],
  ['ornekbanka.net', 'sari', 5],
  ['abc-giris.com', 'sari', 6],
  ['abcdergisi.com', 'temiz'],
  ['xn--rnekba-vxa84arf9r.com', 'temiz'],
  ['xn--mnchen-3ya.de', 'temiz'],
  ['xn--d1abbgf6aiiy.xn--p1ai', 'temiz'],
  ['localhost', 'temiz'],
  ['192.168.1.1', 'temiz'],
  ['[::1]', 'temiz'],
  // Tablonun dışındaki uç durumlar
  ['ORNEKBANKA.NET.', 'sari', 5],
  ['omekbanka.com', 'kirmizi', 2], // rn → m
  ['ornekbanka.com-giris.xyz', 'kirmizi', 3],
  ['ornekbanka.giris.xyz', 'sari', 6], // kurum adı alt alan adında
  ['ornekbanka.github.io', 'sari', 6],
  ['abd.com', 'temiz'], // kısa ada 7. kural uygulanmaz
  ['', 'temiz'],
];

for (const [host, level, rule] of table) {
  test(`${host || '(boş)'} → ${level}`, () => {
    const r = detect(host, TEST_BRANDS);
    assert.equal(r.level, level);
    if (rule) assert.equal(r.rule, rule);
  });
}

const marked = (host) => {
  const r = detect(host, TEST_BRANDS);
  return [...r.host].filter((_, i) => r.marks.includes(i)).join('');
};

test('şüpheli harfler işaretlenir', () => {
  assert.equal(marked('xn--ornekbnk-66gc.com'), 'аа'); // Kiril
  assert.equal(marked('0rnekbanka.com'), '0');
  assert.equal(marked('xn--ornektcaret-4zb.com'), 'ı');
  assert.equal(marked('ornekbnaka.com'), 'na');
  assert.equal(marked('ornekbanka-sube.com'), 'ornekbanka');
  assert.equal(marked('ornekbanka.com.tr.giris-dogrula.xyz'), 'ornekbanka.com.tr');
});

test('neden cümlesi kurumu ve alfabeyi söyler, suçlamaz', () => {
  const r = detect('xn--ornekbnk-66gc.com', TEST_BRANDS);
  assert.equal(r.brand.name, 'Örnek Banka');
  assert.match(r.reason, /2 harf Kiril alfabesinden/);
  for (const [host, level] of table) {
    if (level === 'temiz') continue;
    const { reason } = detect(host, TEST_BRANDS);
    assert.ok(reason.length > 20, host);
    assert.doesNotMatch(reason, /dolandırıcı|güvenli/i);
  }
});

test('names alanı, genel bir kelime olan resmi adın yerine geçer', () => {
  const brands = [{ name: 'e-Kapı', url: 'https://ulke.gov.tr', domains: ['ulke.gov.tr'], names: ['ekapi'] }];
  assert.equal(detect('ulkegezisi.com', brands).level, 'temiz');
  assert.equal(detect('ekapi.com', brands).level, 'sari');
  assert.equal(detect('ulke.gov.tr.giris.xyz', brands).level, 'kirmizi');
});

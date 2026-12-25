// Yaygın siteleri kurallardan geçirir. Kullanım: scripts/node.sh scripts/yanlis-alarm.mjs
// Bağlantı kurmaz, yalnızca adlara bakar. Kırmızı çıkarsa hata koduyla biter.
import fs from 'node:fs';
import { detect } from '../extension/detect.js';
import { BRANDS } from '../extension/brands.js';

const text = fs.readFileSync(new URL('../test/yaygin-siteler.txt', import.meta.url), 'utf8');
const hosts = text.split('\n').filter((l) => !l.startsWith('#')).join(' ').split(/\s+/).filter(Boolean);
const count = { temiz: 0, sari: 0, kirmizi: 0 };
for (const host of new Set(hosts)) {
  const r = detect(host, BRANDS);
  count[r.level]++;
  if (r.level !== 'temiz') console.log(`${r.level} (kural ${r.rule}) ${host} ← ${r.brand?.name}`);
}
console.log(count);
process.exit(count.kirmizi ? 1 : 0);

// Tespit kuralları. Saf fonksiyonlar: tarayıcı API'si kullanmaz, Node ile test edilir.
import punycode from './lib/punycode.js';
import { parse } from './lib/tldts.js';
import { CONFUSABLES } from './confusables.js';

const SHORT_NAME = 5; // bu uzunluk ve altındaki adlar yalnızca tam parça olarak eşleşir
const ASCII_LOOKALIKES = { 0: 'o', 1: 'l' };

/** Harfleri göze benzedikleri ASCII karşılığına indirir: "örnekbаnkа" → "ornekbanka" */
export function fold(text) {
  // toLocaleLowerCase('tr') değil: o, "I" harfini "ı" yapar
  return [...text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')]
    .map((c) => CONFUSABLES.get(c) ?? ASCII_LOOKALIKES[c] ?? c)
    .join('');
}

export const skeleton = (text) => fold(text).replaceAll('rn', 'm');

function decode(host) {
  try {
    return punycode.toUnicode(host);
  } catch {
    return host; // bozuk Punycode: olduğu gibi bırak
  }
}

const firstLabel = (host) => host.split('.')[0];

function brandNames(brand) {
  return brand.names ?? [...new Set(brand.domains.map((d) => firstLabel(decode(d))))];
}

/** Bir harf farkı (ekleme, silme, değiştirme) ya da yan yana iki harfin yer değiştirmesi */
export function isOneEditAway(a, b) {
  if (a === b) return false;
  let start = 0;
  while (start < a.length && a[start] === b[start]) start++;
  const restA = a.slice(start);
  const restB = b.slice(start);
  return (
    restA.slice(1) === restB.slice(1) ||
    restA.slice(1) === restB ||
    restA === restB.slice(1) ||
    (restA[0] === restB[1] && restA[1] === restB[0] && restA.slice(2) === restB.slice(2))
  );
}

/** text içinde, ortak baş ve son çıkarılınca reference'tan farklı kalan karakterlerin sıraları */
function diffMarks(text, reference) {
  const a = [...text];
  const b = [...reference];
  if (a.length === b.length) return a.flatMap((c, i) => (c === b[i] ? [] : [i]));
  let start = 0;
  while (start < a.length && a[start] === b[start]) start++;
  let end = a.length;
  let endB = b.length;
  while (end > start && endB > start && a[end - 1] === b[endB - 1]) end--, endB--;
  return range(start, end);
}

const range = (start, end) => Array.from({ length: end - start }, (_, i) => start + i);

const isForeign = (c) => /[\p{Script=Cyrillic}\p{Script=Greek}]/u.test(c);
const mixesScripts = (label) => /\p{Script=Latin}/u.test(label) && [...label].some(isForeign);

/** Yazımı birebir geçiyorsa o bölümü, geçmiyorsa sadeleşince değişen karakterleri işaretler */
function containedMarks(host, needle) {
  const at = host.indexOf(needle);
  if (at >= 0) {
    const start = [...host.slice(0, at)].length;
    return range(start, start + [...needle].length);
  }
  return [...host].flatMap((c, i) => (fold(c) === c ? [] : [i]));
}

/** Resmi adres, nokta veya tireyle sınırlanmış olarak host içinde geçiyor mu? */
function embeds(hostSkeleton, domain) {
  const parts = `.${hostSkeleton.replaceAll('-', '.')}.`;
  const at = hostSkeleton.indexOf(domain);
  return at >= 0 && parts.includes(`.${domain.replaceAll('-', '.')}.`);
}

function alphabetNote(text) {
  const count = (re) => [...text].filter((c) => re.test(c)).length;
  const cyrillic = count(/\p{Script=Cyrillic}/u);
  const greek = count(/\p{Script=Greek}/u);
  const notes = [];
  if (cyrillic) notes.push(`${cyrillic} harf Kiril alfabesinden`);
  if (greek) notes.push(`${greek} harf Yunan alfabesinden`);
  return notes.length ? `Bu adresteki ${notes.join(', ')}` : '';
}

const notOfficial = (brand) => `“${brand.name}” adresine benziyor ama listemizdeki resmi adresi değil`;

/**
 * @param {string} hostname URL'deki alan adı (Punycode veya Unicode)
 * @param {{name: string, url: string, domains: string[], names?: string[]}[]} brands
 * @returns {{level: 'temiz'|'sari'|'kirmizi', host: string, rule?: number, brand?: object,
 *   reason?: string, marks: number[]}} marks: host içindeki şüpheli karakterlerin sıraları
 */
export function detect(hostname, brands) {
  const ascii = hostname.toLowerCase().replace(/\.$/, '');
  const host = decode(ascii);
  const result = (level, rule, brand, reason, marks = []) => ({ level, host, rule, brand, reason, marks });
  const clean = (rule, brand) => result('temiz', rule, brand);

  const { domain, publicSuffix, isIp } = parse(ascii);
  if (isIp || !domain) return clean();

  // 1. Resmi listede
  const official = brands.find((b) => b.domains.includes(domain));
  if (official) return clean(1, official);

  const name = decode(domain.slice(0, -publicSuffix.length - 1));
  const nameStart = [...decode(ascii.slice(0, ascii.length - domain.length))].length;
  const shift = (marks) => marks.map((i) => i + nameStart);
  const nameSkeleton = skeleton(name);
  const hostSkeleton = skeleton(host);
  const all = brands.flatMap((brand) => brandNames(brand).map((n) => ({ brand, n, s: skeleton(n) })));

  // 2. Göze aynı, yazımı farklı
  if (!all.some(({ n }) => n === name)) {
    const hit = all.find(({ s }) => s === nameSkeleton);
    if (hit) {
      const note = alphabetNote(name) || 'Bu adresteki bazı harfler benzerleriyle değiştirilmiş';
      return result('kirmizi', 2, hit.brand, `${note}; ${notOfficial(hit.brand)}.`, shift(diffMarks(name, hit.n)));
    }
  }

  // 3. Resmi adresin tamamı içine gömülü
  for (const brand of brands) {
    const embedded = brand.domains.find((d) => embeds(hostSkeleton, skeleton(decode(d))));
    if (embedded) {
      const reason = `Adresin içinde “${brand.name}” kurumunun resmi adresi geçiyor ama asıl site “${decode(domain)}”, yani listemizdeki resmi adres değil.`;
      return result('kirmizi', 3, brand, reason, containedMarks(host, decode(embedded)));
    }
  }

  // 4. Aynı parçada karışık alfabe
  const mixed = host.split('.').filter(mixesScripts);
  if (mixed.length) {
    const reason = `${alphabetNote(mixed.join(''))}, geri kalanı Latin; bu karışım göze aynı görünen taklit adreslerde kullanılır.`;
    return result('kirmizi', 4, undefined, reason, [...host].flatMap((c, i) => (isForeign(c) ? [i] : [])));
  }

  // 5. Ad aynı, uzantı farklı
  const sameName = all.find(({ n }) => n === name);
  if (sameName) {
    const reason = `Bu adresin adı “${sameName.brand.name}” ile aynı ama uzantısı (.${decode(publicSuffix)}) farklı; listemizdeki resmi adresi değil.`;
    return result('sari', 5, sameName.brand, reason, range(nameStart + [...name].length, [...host].length));
  }

  // 6. Ad, alan adının içinde geçiyor (uzantı hariç)
  const body = skeleton(decode(ascii.slice(0, -publicSuffix.length - 1)));
  const pieces = body.split(/[.-]/);
  const inside = all.find(({ n, s }) => (n.length > SHORT_NAME ? body.includes(s) : pieces.includes(s)));
  if (inside) {
    const reason = `Adresin içinde “${inside.brand.name}” adı geçiyor ama bu, listemizdeki resmi adresi değil.`;
    return result('sari', 6, inside.brand, reason, containedMarks(host, inside.n));
  }

  // 7. Bir harf farklı
  const near = all.find(
    ({ n, s }) => n.length > SHORT_NAME && (isOneEditAway(fold(name), fold(n)) || isOneEditAway(nameSkeleton, s)),
  );
  if (near) {
    return result('sari', 7, near.brand, `Bu adres bir harf farkıyla ${notOfficial(near.brand)}.`, shift(diffMarks(name, near.n)));
  }

  return clean();
}

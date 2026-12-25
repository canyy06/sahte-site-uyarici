// Tespit kuralları. Saf fonksiyonlar: tarayıcı API'si kullanmaz, Node ile test edilir.
import punycode from './lib/punycode.js';
import { parse } from './lib/tldts.js';
import { CONFUSABLES } from './confusables.js';
import { LEGITIMATE } from './legitimate.js';

const SHORT_NAME = 5; // bu uzunluk ve altındaki adlar yalnızca tam parça olarak eşleşir
const ASCII_LOOKALIKES = { 0: 'o', 1: 'l', 3: 'e', 4: 'a', 5: 's' };

// Genel kelimeyle ("garanti") birlikte geçerse şüphe uyandıran kelimeler; "mobilya" ve "girişim" hariç
const BAIT = [
  'giris(?!im)', 'sube', 'internet', 'mobil(?!ya)', 'online', 'sifre', 'kredi', 'basvuru', 'kampanya',
  'dogrula', 'guvenlik', 'hesap', 'odeme', 'musteri',
];
const BAIT_PATTERN = new RegExp(BAIT.join('|').replaceAll('rn', 'm')); // skeleton() ile aynı sadeleştirme

/** Harfleri göze benzedikleri ASCII karşılığına indirir: "örnekbаnkа" → "ornekbanka" */
export function fold(text) {
  // toLocaleLowerCase('tr') değil: o, "I" harfini "ı" yapar
  return [...text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '')]
    .map((c) => CONFUSABLES.get(c) ?? ASCII_LOOKALIKES[c] ?? c)
    .join('');
}

export const skeleton = (text) => fold(text).replaceAll('rn', 'm');

/** "1" hem "l" hem "i" yerine kullanılır; iki okumayı da verir */
const readings = (text) => (text.includes('1') ? [text, text.replaceAll('1', 'i')] : [text]);

/** Parça parça çözer: bozuk bir parça diğerlerinin çözülmesini engellemesin */
function decode(host) {
  return host
    .split('.')
    .map((label) => {
      try {
        return punycode.toUnicode(label);
      } catch {
        return label;
      }
    })
    .join('.');
}

const isUnder = (host, domains) => domains.some((d) => host === d || host.endsWith(`.${d}`));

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

/** needle'ın host içinde göze göründüğü yeri işaretler; araya giren nokta ve tireler eşleşmeyi bozmaz */
function containedMarks(host, needle) {
  const letters = [...host].flatMap((c, i) => (/[.-]/.test(c) ? [] : [...fold(c)].map((f) => [f, i])));
  const wanted = fold(needle).replace(/[.-]/g, '');
  const at = letters.map(([f]) => f).join('').indexOf(wanted);
  return at < 0 ? [] : range(letters[at][1], letters[at + wanted.length - 1][1] + 1);
}

/**
 * Uzun bir ad, parçaların birleşiminde geçiyor mu? Eşleşme bir parçanın başında başlamalı veya sonunda
 * bitmeli: "sahibinden-param" içindeki "enpara" iki ucu da kelime ortasında kaldığı için sayılmaz.
 */
function touchesEdge(pieces, name) {
  const starts = new Set();
  const ends = new Set();
  let text = '';
  for (const piece of pieces) {
    starts.add(text.length);
    text += piece;
    ends.add(text.length);
  }
  for (let at = text.indexOf(name); at >= 0; at = text.indexOf(name, at + 1)) {
    if (starts.has(at) || ends.has(at + name.length)) return true;
  }
  return false;
}

/** Resmi adres, nokta veya tireyle sınırlanmış olarak host içinde geçiyor mu? */
function embeds(body, domain) {
  const parts = `.${body.replaceAll('-', '.')}.`;
  return body.includes(domain) && parts.includes(`.${domain.replaceAll('-', '.')}.`);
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
 * @param {{name: string, url: string, domains: string[], names?: string[],
 *   generic?: string[], notInside?: string[], notTypo?: string[]}[]} brands alanların anlamı brands.js'te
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
  const official = brands.find((b) => isUnder(host, b.domains));
  if (official) return clean(1, official);

  const name = decode(domain.slice(0, -publicSuffix.length - 1));
  const nameStart = [...decode(ascii.slice(0, ascii.length - domain.length))].length;
  const shift = (marks) => marks.map((i) => i + nameStart);
  const nameSkeletons = readings(name).map(skeleton);
  // Uzantı hariç bütün adres: ornekticaret.com.tr, ornekticaret.com'u içeriyor sayılmaz
  const body = decode(ascii.slice(0, -publicSuffix.length - 1));
  const bodySkeletons = readings(body).map(skeleton);
  const all = brands.flatMap((brand) => brandNames(brand).map((n) => ({ brand, n, s: skeleton(n) })));
  const generics = brands.flatMap((brand) => (brand.generic ?? []).map((n) => ({ brand, n, s: skeleton(n) })));

  // 2. Göze aynı, yazımı farklı
  if (![...all, ...generics].some(({ n }) => n === name)) {
    const hit = [...all, ...generics].find(({ s }) => nameSkeletons.includes(s));
    if (hit) {
      const note = alphabetNote(name) || 'Bu adresteki bazı harfler benzerleriyle değiştirilmiş';
      return result('kirmizi', 2, hit.brand, `${note}; ${notOfficial(hit.brand)}.`, shift(diffMarks(name, hit.n)));
    }
  }

  // 3. Resmi adresin tamamı içine gömülü
  for (const brand of brands) {
    const embedded = brand.domains.find((d) => bodySkeletons.some((b) => embeds(b, skeleton(decode(d)))));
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

  // Buradan sonrası sarı kurallar: meşru olduğu bilinen adreslerde ve gov.tr altında çalışmaz.
  // "gov.tr kamu kurum ve kuruluşlarına tahsis edilir": https://www.trabis.gov.tr/content/Belgeli (2026-12-25)
  if (publicSuffix === 'gov.tr' || LEGITIMATE.some((l) => isUnder(host, l.domains))) return clean();

  // 5. Ad aynı, uzantı farklı
  const sameName = all.find(({ n }) => n === name);
  if (sameName) {
    const reason = `Bu adresin adı “${sameName.brand.name}” ile aynı ama uzantısı (.${decode(publicSuffix)}) farklı; listemizdeki resmi adresi değil.`;
    return result('sari', 5, sameName.brand, reason, range(nameStart + [...name].length, [...host].length));
  }

  // 6. Ad, alan adının içinde geçiyor; uzun adlarda tire ve noktayla bölünmüş olsa da
  const pieces = body.split(/[.-]/);
  const variants = readings(body).map((b) => b.split(/[.-]/).map(skeleton));
  const contains = ({ brand, n, s }) =>
    variants.some((parts) => {
      if (n.length <= SHORT_NAME) return parts.includes(s);
      const cleaned = (brand.notInside ?? []).reduce((ps, word) => ps.map((p) => p.replaceAll(word, '#')), parts);
      return touchesEdge(cleaned, s.replaceAll('-', ''));
    });
  // Genel kelime tek başına yetmez, adreste tuzak kelime de olmalı
  const startsWithGeneric = ({ s }) =>
    variants.some((parts) => parts.some((p) => p.startsWith(s)) && BAIT_PATTERN.test(parts.join('')));
  const longest = (hits) => hits.sort((a, b) => b.n.length - a.n.length)[0];
  const inside = longest(all.filter(contains)) ?? longest(generics.filter(startsWithGeneric));
  if (inside) {
    const reason = `Adresin içinde “${inside.brand.name}” adı geçiyor ama bu, listemizdeki resmi adresi değil.`;
    return result('sari', 6, inside.brand, reason, containedMarks(host, inside.n));
  }

  // 7. Alan adı ya da bir parçası, kurum adından bir harf farklı
  for (const piece of new Set([name, ...pieces])) {
    const near = all.find(
      ({ brand, n, s }) =>
        n.length > SHORT_NAME &&
        !brand.notTypo?.includes(piece) &&
        (isOneEditAway(fold(piece), fold(n)) || isOneEditAway(skeleton(piece), s)),
    );
    if (near) {
      const marks = piece === name ? shift(diffMarks(name, near.n)) : containedMarks(host, piece);
      return result('sari', 7, near.brand, `Bu adres bir harf farkıyla ${notOfficial(near.brand)}.`, marks);
    }
  }

  return clean();
}

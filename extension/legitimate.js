// Taklidi aranmayan ama adı listemizdeki bir kuruma benzediği için boşuna sarı uyarı alacak meşru adresler.
// Kırmızı kuralları susturmaz. Yalnızca sahibi doğrulanan adres eklenir (kaynaklar brands.js'teki gibi).
export const LEGITIMATE = [
  { name: 'Arap Türk Bankası', domains: ['atbank.com.tr'], source: 'BDDK, sertifika, TRABİS', verified: '2026-12-25' },
  { name: 'Türkiye Emlak Katılım Bankası', domains: ['emlakbank.com.tr'], source: 'BDDK, sertifika, TRABİS', verified: '2026-12-25' },
  { name: 'Alternatif Bank', domains: ['abank.com.tr'], source: 'TRABİS', verified: '2026-12-25' },
  { name: 'Türk Eczacıları Birliği', domains: ['teb.org.tr'], source: 'TRABİS', verified: '2026-12-25' },
  { name: 'U.S. Bank', domains: ['usbank.com'], source: 'sertifika', verified: '2026-12-25' },
];

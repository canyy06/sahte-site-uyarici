// Resmi kurum adresleri. Hafızadan adres eklenmez; her kayıt aşağıdaki kaynaklardan biriyle doğrulanır:
//   BDDK       bddk.org.tr kuruluş listesindeki web adresi
//   sertifika  sitenin TLS sertifikasında yazan, sertifika kuruluşunun doğruladığı şirket adı
//   TRABİS     .tr alan adlarının resmi kaydındaki alan adı sahibi (whois.trabis.gov.tr)
//   RDAP       .com kaydındaki alan adı sahibi
//   DNS        alan adının, kurumun kendi ad sunucularında barınması
//   site       kurumun kendi sitesindeki şirket künyesi
// Aranan adlar alan adlarından türetilir. İsteğe bağlı alanlar:
//   names      türetilen adların yerine geçer
//   generic    genel kelime: yalnızca harf hilesinde (kırmızı) veya tuzak kelimeyle birlikte (sarı) uyarır
//   notInside  içinde ad geçse de sayılmayan sıradan kelimeler
//   notTypo    adın yazım hatası sayılmayan sıradan kelimeler
export const BRANDS = [
  // Bankalar
  {
    name: 'Ziraat Bankası',
    url: 'https://www.ziraatbank.com.tr',
    domains: [
      'ziraatbank.com.tr', 'ziraat.com.tr', 'ziraatbank.com', 'ziraatbankasi.com', 'ziraatbankasi.com.tr', 'ziraatbankası.com.tr',
      'ziraatbank.de', 'ziraatbank.az', 'ziraatbank.ba', 'ziraatbank.ge', 'ziraatbank.me', 'ziraatbank.uz', 'ziraatbank.ru',
    ],
    names: ['ziraatbank', 'ziraatbankasi'],
    generic: ['ziraat'],
    source: 'BDDK (ziraat.com.tr), sertifika, TRABİS',
    verified: '2026-12-25',
  },
  {
    name: 'Türkiye İş Bankası',
    url: 'https://www.isbank.com.tr',
    domains: ['isbank.com.tr', 'isbank.com', 'isbankasi.com.tr', 'işbank.com.tr', 'işbankası.com.tr', 'isbank.de', 'isbank.co.uk', 'isbank.iq', 'isbank.com.ru'],
    source: 'BDDK, TRABİS, DNS (isbank.com, .co.uk, .iq), sertifika (isbank.de, isbank.com.ru)',
    verified: '2026-12-25',
  },
  {
    name: 'Garanti BBVA',
    url: 'https://www.garantibbva.com.tr',
    domains: [
      'garantibbva.com.tr', 'garantibbva.com', 'garanti.com.tr', 'garanti.com', 'garantibbva.ro',
      'garantibbvayatirim.com.tr', 'garantibbvaemeklilik.com.tr', 'garantibbvaleasing.com.tr', 'garantibbvafactoring.com',
      'garantibbvafactoring.com.tr', 'garantibbvafilo.com.tr', 'garantibbvamortgage.com.tr', 'garantibbvaportfoy.com.tr',
      'garantibbvakripto.com.tr', 'garantibbvateknoloji.com.tr', 'garantibbvaodemesistemleri.com', 'garantibbvainvestorrelations.com',
      'garantibank.eu', 'garantibank.de', 'garantibank.nl',
    ],
    names: ['garantibbva', 'garantibank', 'garantibankasi'],
    generic: ['garanti'],
    source: 'BDDK, sertifika, TRABİS',
    verified: '2026-12-25',
  },
  {
    name: 'Akbank',
    url: 'https://www.akbank.com',
    domains: ['akbank.com', 'akbank.com.tr', 'akbank.de', 'akbanklab.com', 'akbanklab.com.tr', 'akbanksanat.com'],
    source: 'BDDK, sertifika, TRABİS, DNS (akbanksanat.com)',
    verified: '2026-12-25',
  },
  {
    name: 'Yapı Kredi',
    url: 'https://www.yapikredi.com.tr',
    domains: [
      'yapikredi.com.tr', 'yapikredi.com', 'yapikredibankasi.com.tr', 'yapıkredi.com.tr', 'yapıkredibankası.com.tr', 'yapikredi.nl', 'yapikredi.com.az',
      'yapikrediyatirim.com.tr', 'yapikrediportfoy.com.tr', 'yapikredileasing.com.tr', 'yapikredifaktoring.com.tr', 'yapikrediyayinlari.com.tr',
    ],
    source: 'BDDK, sertifika, TRABİS, DNS (yapikredi.com)',
    verified: '2026-12-25',
  },
  {
    name: 'Halkbank',
    url: 'https://www.halkbank.com.tr',
    domains: ['halkbank.com.tr', 'halkbank.com', 'halkbankasi.com.tr', 'halkbankası.com.tr', 'halkbank.mk', 'halkbank.rs', 'halkbankkobi.com.tr', 'halkbankspor.org.tr'],
    source: 'BDDK, sertifika, TRABİS',
    verified: '2026-12-25',
  },
  {
    name: 'VakıfBank',
    url: 'https://www.vakifbank.com.tr',
    domains: ['vakifbank.com.tr', 'vakifbank.com', 'vakıfbank.com.tr', 'vakifbanksporkulubu.com', 'vakifbanksporkulubu.com.tr', 'vakifbanksk.com.tr'],
    source: 'BDDK, sertifika, TRABİS',
    verified: '2026-12-25',
  },
  {
    name: 'QNB',
    url: 'https://www.qnb.com.tr',
    domains: ['qnb.com.tr', 'qnb.com', 'qnbfinansbank.com', 'qnbfinansbank.com.tr', 'finansbank.com.tr'],
    source: 'BDDK, sertifika, TRABİS',
    verified: '2026-12-25',
  },
  {
    name: 'DenizBank',
    url: 'https://www.denizbank.com',
    domains: ['denizbank.com', 'denizbank.com.tr', 'denizbank.at', 'denizbank.de', 'denizbank.ru'],
    source: 'BDDK, sertifika, TRABİS',
    verified: '2026-12-25',
  },
  {
    name: 'TEB',
    url: 'https://www.teb.com.tr',
    domains: ['teb.com.tr'],
    source: 'BDDK, sertifika, TRABİS',
    verified: '2026-12-25',
  },
  {
    name: 'ING',
    url: 'https://www.ing.com.tr',
    domains: ['ing.com.tr', 'ingbank.com.tr', 'ing.com', 'ing.de', 'ing.nl', 'ing.pl'],
    source: 'BDDK (ingbank.com.tr), sertifika, TRABİS',
    verified: '2026-12-25',
  },
  {
    name: 'Enpara Bank',
    url: 'https://www.enpara.com',
    domains: ['enpara.com', 'enpara.com.tr', 'enparabank.com', 'enparabank.com.tr'],
    source: 'BDDK, sertifika, TRABİS',
    verified: '2026-12-25',
  },
  {
    name: 'Kuveyt Türk',
    url: 'https://www.kuveytturk.com.tr',
    domains: ['kuveytturk.com.tr', 'kuveytturk.com', 'kuveyttürk.com.tr', 'kuveytturkportfoy.com.tr', 'kuveytturkyatirim.com.tr'],
    source: 'BDDK, sertifika, TRABİS',
    verified: '2026-12-25',
  },
  {
    name: 'Şekerbank',
    url: 'https://www.sekerbank.com.tr',
    domains: ['sekerbank.com.tr', 'şekerbank.com.tr', 'sekerbankkibris.com'],
    source: 'BDDK, sertifika, TRABİS',
    verified: '2026-12-25',
  },
  // Ödeme
  {
    name: 'Papara',
    url: 'https://www.papara.com',
    domains: ['papara.com'],
    notInside: ['paparazzi', 'paparazi'],
    source: 'RDAP (Papara Elektronik Para A.S.)',
    verified: '2026-12-25',
  },
  // Kamu
  {
    name: 'e-Devlet Kapısı',
    url: 'https://www.turkiye.gov.tr',
    domains: ['turkiye.gov.tr', 'türkiye.gov.tr', 'edevlet.gov.tr'],
    names: ['edevlet', 'turkiye-gov'],
    notTypo: ['devlet'],
    source: 'sertifika (Siber Güvenlik Başkanlığı), DNS',
    verified: '2026-12-25',
  },
  {
    name: 'Gelir İdaresi Başkanlığı',
    url: 'https://www.gib.gov.tr',
    domains: ['gib.gov.tr'],
    source: 'sertifika',
    verified: '2026-12-25',
  },
  {
    name: 'PTT',
    url: 'https://www.ptt.gov.tr',
    domains: ['ptt.gov.tr', 'ptt.com.tr', 'pttkargo.com.tr', 'pttbank.com.tr', 'pttavm.com', 'pttavm.com.tr', 'pttem.com.tr'],
    source: 'TRABİS, sertifika (pttavm.com)',
    verified: '2026-12-25',
  },
  // Kargo
  {
    name: 'Yurtiçi Kargo',
    url: 'https://www.yurticikargo.com',
    domains: ['yurticikargo.com', 'yurticikargo.com.tr', 'yurtiçikargo.com.tr'],
    source: 'TRABİS (.com.tr), yurticikargo.com aynı ad sunucularında (DNS), site',
    verified: '2026-12-25',
  },
  {
    name: 'Aras Kargo',
    url: 'https://www.araskargo.com.tr',
    domains: ['araskargo.com.tr'],
    source: 'sertifika, TRABİS',
    verified: '2026-12-25',
  },
  {
    name: 'DHL eCommerce (eski MNG Kargo)',
    url: 'https://www.dhlecommerce.com.tr',
    domains: ['dhlecommerce.com.tr', 'mngkargo.com.tr', 'mngkargo.com', 'dhlecommerce.co.uk', 'dhlecommerce.pl'],
    source: 'sertifika (Deutsche Post AG), TRABİS, RDAP',
    verified: '2026-12-25',
  },
  {
    name: 'Sürat Kargo',
    url: 'https://www.suratkargo.com.tr',
    domains: ['suratkargo.com.tr'],
    source: 'TRABİS (Port Kargo ve Lojistik A.Ş.), aynı unvan sitenin künyesinde',
    verified: '2026-12-25',
  },
  // Pazaryeri
  {
    name: 'Trendyol',
    url: 'https://www.trendyol.com',
    domains: ['trendyol.com', 'trendyol.com.tr', 'trendyolgo.com', 'trendyol-milla.com', 'trendyolexpress.com', 'trendyolexpress.com.tr'],
    source: 'sertifika, TRABİS',
    verified: '2026-12-25',
  },
  {
    name: 'Hepsiburada',
    url: 'https://www.hepsiburada.com',
    domains: ['hepsiburada.com', 'hepsiburada.com.tr', 'hepsijet.com', 'hepsijet.com.tr', 'hepsipay.com', 'hepsipay.com.tr'],
    source: 'sertifika, TRABİS',
    verified: '2026-12-25',
  },
  {
    name: 'n11',
    url: 'https://www.n11.com',
    domains: ['n11.com', 'n11.com.tr'],
    source: 'sertifika, TRABİS',
    verified: '2026-12-25',
  },
  {
    name: 'sahibinden.com',
    url: 'https://www.sahibinden.com',
    domains: ['sahibinden.com', 'sahibinden.com.tr'],
    source: 'sertifika, TRABİS',
    verified: '2026-12-25',
  },
  {
    name: 'Çiçeksepeti',
    url: 'https://www.ciceksepeti.com',
    domains: ['ciceksepeti.com', 'ciceksepeti.com.tr', 'çiçeksepeti.com.tr'],
    source: 'TRABİS (.com.tr), site (üyelik sözleşmesi)',
    verified: '2026-12-25',
  },
  {
    name: 'letgo',
    url: 'https://www.letgo.com',
    domains: ['letgo.com', 'letgo.com.tr'],
    source: 'RDAP (Letgo Services B.V.), TRABİS',
    verified: '2026-12-25',
  },
  // Telefon ve internet
  {
    name: 'Turkcell',
    url: 'https://www.turkcell.com.tr',
    domains: ['turkcell.com.tr', 'turkcell.com', 'türkcell.com.tr', 'turkcellakademi.com.tr'],
    source: 'sertifika, TRABİS',
    verified: '2026-12-25',
  },
  {
    name: 'Türk Telekom',
    url: 'https://www.turktelekom.com.tr',
    domains: ['turktelekom.com.tr', 'türktelekom.com.tr', 'turktelekomakademi.com.tr', 'turktelekomkariyer.com.tr', 'turktelekomspor.com.tr'],
    source: 'sertifika, TRABİS',
    verified: '2026-12-25',
  },
];

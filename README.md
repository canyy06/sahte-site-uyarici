# Sahte Site Uyarıcı

Banka, kargo, e-Devlet veya alışveriş sitesi gibi görünen **taklit adresleri** fark etmenize yardım eden ücretsiz bir Chrome eklentisi.

SMS'le gelen bir bağlantıya tıkladınız diyelim. Adres bankanızınkine benziyor ama aynısı değilse, sayfa yerine şu uyarı çıkar:

![Kırmızı uyarı: adresteki iki harf Kiril alfabesinden](docs/ekran/kirmizi.png)

Eklenti sizi engellemez. Siteden çıkabilir, kurumun gerçek sitesine gidebilir veya yine de devam edebilirsiniz.

- **Kırmızı uyarı:** adreste harf hilesi var (örneğin `a` yerine aynı görünen Kiril `а`) ya da gerçek adres başka bir adresin içine gizlenmiş.
- **Sarı uyarı:** adres bir kurumun adına benziyor. Zararsız da olabilir, bir daha bakın.

![Sarı uyarı: adresin içinde kurum adı geçiyor](docs/ekran/sari.png)

> **Uyarı çıkmaması, sitenin güvenli olduğu anlamına gelmez.** Adres çubuğundaki kilit simgesi de bunu göstermez. Şüphelendiğinizde bağlantıya tıklamayın, kurumun adresini kendiniz yazın.

Görüntülerdeki "Örnek Banka" uydurmadır.

## Nasıl kurulur?

Bilgisayarınızda Google Chrome olmalı. Eklenti Chrome Web Mağazası'nda olmadığı için elle yüklenir; birkaç dakika sürer.

1. Bu sayfanın üst tarafındaki yeşil **Code** düğmesine, sonra **Download ZIP**'e basın.
2. İnen dosyaya sağ tıklayıp **Tümünü ayıkla**'yı seçin. Çıkan klasörü silmeyeceğiniz bir yere, örneğin Belgeler'e koyun. Klasör silinirse eklenti de çalışmaz.
3. Chrome'da adres çubuğuna `chrome://extensions` yazıp Enter'a basın.
4. Sağ üstteki **Geliştirici modu** düğmesini açın.
5. Sol üstte beliren **Paketlenmemiş öğe yükle** düğmesine basın.
6. Ayıkladığınız klasörün içindeki **extension** klasörünü seçin. Windows "Tümünü ayıkla" deyince iç içe iki `sahte-site-uyarici-main` klasörü oluşturabilir; o zaman **extension** klasörü içtekinin içindedir.

Listede "Sahte Site Uyarıcı" görünüyorsa kurulum tamamdır.

**Denemek için** adres çubuğuna `ornekbanka-sube.com` yazıp Enter'a basın. Sarı uyarı çıkmalı.

Chrome açılışta "geliştirici modundaki uzantılar" hakkında uyarı gösterebilir. Bu, eklentinin mağazadan yüklenmemiş olmasındandır.

## Neyi yakalayamaz?

- **Telefonda çalışmaz.** Chrome'un telefon sürümü eklentileri desteklemez. SMS'le gelen bağlantıyı telefonda açarsanız bu eklenti sizi uyaramaz.
- **Listede olmayan kurumları tanımaz.** Şu an 30 kurum var: [liste](extension/brands.js).
- **İki veya daha çok harfi farklı adresleri kaçırabilir.** Bir harf farkı yakalar.
- **PTT, n11, TEB gibi kısa adlara bitişik yazılmış ekleri kaçırır** (`pttkargom.com` gibi). Yoksa çok fazla boşuna uyarı çıkardı.
- **Sayfanın içeriğine bakmaz**, yalnızca adrese bakar. Bambaşka bir adresteki sahte sayfayı fark etmez.
- Bazen zararsız bir siteye de sarı uyarı verebilir.
- Çok hızlı açılan bir site, uyarıdan önce bir an görünebilir.
- "Bu adres için bir daha sorma" seçimini geri almak için eklentiyi kaldırıp yeniden yüklemek gerekir.

## Gizlilik

Her şey sizin bilgisayarınızda çalışır. Gezdiğiniz adresler hiçbir yere gönderilmez; sunucu, hesap ve istatistik yoktur. İstediği iki izin, gittiğiniz adresi görmek (`webNavigation`) ve seçimlerinizi hatırlamak (`storage`) içindir.

## Geliştiriciler için

| Dosya | Görevi |
|---|---|
| `extension/detect.js` | tespit kuralları (saf fonksiyonlar) |
| `extension/brands.js` | resmi kurum adresleri, kaynak ve doğrulama tarihiyle |
| `extension/legitimate.js` | bir kuruma benzediği hâlde meşru olan adresler |
| `extension/background.js`, `warning.*` | yönlendirme ve uyarı sayfası |
| `extension/confusables.js` | benzer harfler; `scripts/build-confusables.py` ile Unicode dosyasından üretilir |
| `extension/lib/` | gömülü `punycode` 2.3.1 ve `tldts` 7.6.10, değiştirilmemiş |

```bash
scripts/node.sh --test                              # birim testleri
scripts/node.sh scripts/yanlis-alarm.mjs            # yaygın siteler, kırmızı 0 olmalı
scripts/node.sh scripts/e2e.mjs docs/ekran          # gerçek Chrome'da uçtan uca, ekran görüntüsüyle
```

`scripts/node.sh`, Node kurulu değilse VS Code'un içindeki Node'u kullanır. Uydurma test kurumları (Örnek Banka vb.) yalnızca paketlenmemiş yüklemede etkindir.

## Lisans

[MIT](LICENSE) © 2026 Mert Can Yıldırım. Gömülü `punycode` ve `tldts` de MIT lisanslıdır; lisansları `extension/lib/` içindedir. Benzer harf tablosu Unicode'un `confusables.txt` dosyasından türetilmiştir ([kullanım koşulları](https://www.unicode.org/terms_of_use.html)).

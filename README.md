# Sahte Site Uyarıcı

Bilinen bir kurumun adresini taklit eden bir siteye giderken Türkçe uyarı gösteren Chrome eklentisi. Engellemez; kararı kullanıcı verir. Uyarı çıkmaması sitenin güvenli olduğu anlamına gelmez.

Her şey bilgisayarda çalışır, hiçbir veri dışarı gönderilmez. İzinler: `webNavigation`, `storage`.

## Yükleme

1. Chrome'da `chrome://extensions` sayfasını aç.
2. Sağ üstten **Geliştirici modu**'nu aç.
3. **Paketlenmemiş öğe yükle**'ye bas, bu depodaki `extension` klasörünü seç.

Paketlenmemiş yüklemede uydurma test kurumları da (Örnek Banka vb.) etkindir.

## Dosyalar

- `extension/detect.js`: tespit kuralları (saf fonksiyonlar)
- `extension/brands.js`: resmi kurum adresleri, kaynak ve doğrulama tarihiyle
- `extension/background.js`, `warning.*`: yönlendirme ve uyarı sayfası
- `extension/confusables.js`: `scripts/build-confusables.py` ile Unicode dosyasından üretilir
- `extension/lib/`: gömülü `punycode` 2.3.1 ve `tldts` 7.6.10 (değiştirilmemiş)
- `docs/gemini-inceleme.md`: Gemini'nin bulguları ve kararlar

## Testler

```bash
scripts/node.sh --test                      # birim testleri
scripts/node.sh scripts/yanlis-alarm.mjs    # yaygın siteler, kırmızı 0 olmalı
scripts/node.sh scripts/e2e.mjs             # gerçek Chrome'da uçtan uca
```

`scripts/node.sh`, Node kurulu değilse VS Code'un içindeki Node'u kullanır.

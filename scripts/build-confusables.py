"""Unicode confusables.txt -> extension/confusables.js

Kullanım: python scripts/build-confusables.py confusables.txt
Yalnızca alan adında bulunabilecek küçük harflerden (NFKC'de değişmeyen, ASCII dışı)
bir veya iki ASCII harf/rakama benzeyenler alınır.
"""
import re, sys, unicodedata

# confusables.txt bunları ASCII harfe değil küçük büyük-harf biçimlerine (ᴋ, ᴛ...) eşliyor
# ya da hiç eşlemiyor. Göze benzedikleri için elle eklendi.
EXTRA = {
    'ı': 'i',
    'к': 'k', 'т': 't', 'в': 'b', 'м': 'm', 'н': 'h', 'п': 'n', 'и': 'u', 'ь': 'b', 'з': '3',
    'κ': 'k', 'τ': 't', 'ε': 'e', 'η': 'n', 'υ': 'u', 'ω': 'w', 'μ': 'u', 'χ': 'x', 'β': 'b', 'ν': 'v',
    'ø': 'o', 'đ': 'd', 'ł': 'l', 'ħ': 'h',
}

out = {}
for line in open(sys.argv[1], encoding='utf-8-sig'):
    parts = line.split('#')[0].split(';')
    if len(parts) < 3:
        continue
    src = ''.join(chr(int(x, 16)) for x in parts[0].split())
    if len(src) != 1 or src.isascii():
        continue
    if unicodedata.category(src) not in ('Ll', 'Lo', 'Lm', 'Nd'):
        continue
    if unicodedata.normalize('NFKC', src) != src or src.lower() != src:
        continue
    dst = ''.join(chr(int(x, 16)) for x in parts[1].split())
    dst = ''.join(c for c in unicodedata.normalize('NFD', dst) if not unicodedata.combining(c)).lower()
    # Parantez, kesme gibi işaretlere eşlenenler alan adını etkilemez
    if re.fullmatch('[a-z0-9]{1,2}', dst):
        out[src] = dst
out.update(EXTRA)
body = ''.join(f"  ['{k}', '{v}'],\n" for k, v in sorted(out.items()))
with open('extension/confusables.js', 'w', encoding='utf-8', newline='\n') as f:
    f.write('// scripts/build-confusables.py ile üretildi. Kaynak: Unicode confusables.txt 18.0.0\n'
            '// https://www.unicode.org/Public/security/latest/confusables.txt (© Unicode, Inc., unicode.org/terms_of_use.html)\n'
            f'export const CONFUSABLES = new Map([\n{body}]);\n')
print(len(out))

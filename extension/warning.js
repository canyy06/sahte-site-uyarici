import { detect } from './detect.js';
import { alwaysKey, loadBrands, onceKey, parseTarget } from './shared.js';

const $ = (id) => document.getElementById(id);

// Geri tuşu gibi davranmaz: geri gitmek sahte siteye döndürebilir
$('leave').addEventListener('click', () => chrome.tabs.update({ url: 'chrome://newtab/' }));

const target = parseTarget(new URLSearchParams(location.search).get('adres'));
// Sonuç adresten taşınmaz, burada yeniden hesaplanır
const result = target && detect(target.hostname, await loadBrands());
if (result && result.level !== 'temiz') show(result);

function show({ level, host, brand, reason, marks }) {
  document.body.classList.add(level);
  $('title').textContent =
    level === 'kirmizi' ? 'Dikkat: bu adres taklit olabilir' : 'Bu adres doğru mu? Bir daha bakın';

  // Yan yana aynı türden karakterler tek parça olsun ki ekran okuyucu harf harf okumasın
  let node;
  [...host].forEach((char, i) => {
    const tag = marks.includes(i) ? 'MARK' : 'SPAN';
    if (node?.tagName !== tag) $('host').append((node = document.createElement(tag)));
    node.textContent += char;
  });
  if (host !== target.hostname) {
    $('ascii').querySelector('code').textContent = target.hostname;
    $('ascii').hidden = false;
  }
  $('reason').textContent = reason;
  $('details').hidden = false;

  if (brand) {
    $('real').querySelector('span').textContent = `(${new URL(brand.url).hostname})`;
    $('real').hidden = false;
    $('real').addEventListener('click', () => location.replace(brand.url));
  }

  $('proceed-box').hidden = false;
  $('proceed').addEventListener('click', async () => {
    if ($('always').checked) await chrome.storage.local.set({ [alwaysKey(target.hostname)]: true });
    else await chrome.storage.session.set({ [onceKey(target.hostname)]: true });
    location.replace(target.href);
  });
}

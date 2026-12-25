import { detect } from './detect.js';
import { alwaysKey, loadBrands, onceKey, parseTarget } from './shared.js';

async function check({ tabId, frameId, url }) {
  // Ön yüklenen sayfanın frameId'si 0 değildir; sayfa görünür olunca olaylar 0 ile yeniden gelir
  if (frameId !== 0) return;
  const target = parseTarget(url);
  if (!target) return;

  if (detect(target.hostname, await loadBrands()).level === 'temiz') return;

  const once = onceKey(target.hostname);
  const always = alwaysKey(target.hostname);
  const [session, local] = await Promise.all([chrome.storage.session.get(once), chrome.storage.local.get(always)]);
  if (session[once] || local[always]) return;

  const page = new URL(chrome.runtime.getURL('warning.html'));
  page.searchParams.set('adres', target.href);
  await chrome.tabs.update(tabId, { url: page.href }).catch(() => {}); // sekme bu arada kapanmış olabilir
}

// onBeforeNavigate: sayfa açılmadan. onCommitted: kısaltılmış bağlantı sunucuda yönlendiyse son adres.
chrome.webNavigation.onBeforeNavigate.addListener(check);
chrome.webNavigation.onCommitted.addListener(check);

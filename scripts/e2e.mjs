// Eklentiyi gerçek Chrome'da, geçici bir profille uçtan uca dener.
// Kullanım: scripts/node.sh scripts/e2e.mjs [ekran-görüntüsü-klasörü]
// Bütün alan adları yerel sunucuya eşlenir; internete çıkılmaz.
import { spawn } from 'node:child_process';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = path.resolve(import.meta.dirname, '..');
const shots = process.argv[2];
const chromePath = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';

/** Koşul doğru olana kadar yoklar ve değerini döndürür. Süre sınırı yalnızca takılıp kalmamak içindir. */
async function waitFor(condition, what, limit = 30000) {
  const end = Date.now() + limit;
  for (;;) {
    const value = await condition();
    if (value) return value;
    if (Date.now() > end) throw new Error(`${typeof what === 'function' ? await what() : what} beklendi, olmadı`);
    await new Promise((r) => setTimeout(r, 50));
  }
}

const hits = [];
let releasePage; // /bekle isteğinin yanıtı: ön yükleme tamamlanınca sayfaya "şimdi geç" der
const server = http.createServer((req, res) => {
  hits.push(req.headers.host + req.url);
  if (req.url.startsWith('/kisalt')) return res.writeHead(302, { location: req.url.split('?')[1] }).end();
  if (req.url === '/bekle') return (releasePage = () => res.end());
  res.writeHead(200, { 'content-type': 'text/html' }).end(req.url === '/onyukle'
    ? '<script type="speculationrules">{"prerender":[{"urls":["/ikinci"],"eagerness":"immediate"}]}</script><script>fetch("/bekle").then(() => (location.href = "/ikinci"))</script>'
    : '<title>site</title>site');
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'ssu-e2e-'));
const chrome = spawn(chromePath, [
  '--headless=new', '--remote-debugging-pipe', '--enable-unsafe-extension-debugging', `--user-data-dir=${profile}`,
  '--no-first-run', '--disable-features=HttpsUpgrades,HttpsFirstBalancedModeAutoEnable',
  '--host-resolver-rules=MAP * 127.0.0.1', '--window-size=900,760', 'about:blank',
], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });

let seq = 0;
let buffer = '';
const waiting = new Map();
const problems = [];
chrome.stdio[4].on('data', (d) => {
  buffer += d;
  const parts = buffer.split('\0');
  buffer = parts.pop();
  for (const part of parts) {
    const m = JSON.parse(part);
    if (m.id) waiting.get(m.id)(m);
    else if (m.method === 'Runtime.exceptionThrown') problems.push(JSON.stringify(m.params.exceptionDetails));
  }
});
const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
  const id = ++seq;
  const timer = setTimeout(() => reject(new Error(`${method}: zaman aşımı`)), 30000);
  waiting.set(id, (m) => (clearTimeout(timer), m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result)));
  chrome.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
});

let failed = 0;
async function step(name, fn) {
  try {
    await fn();
    console.log('✔', name);
  } catch (e) {
    failed++;
    console.log('✖', name, '\n   ', e.message);
  }
}

try {
  const { id: extId } = await send('Extensions.loadUnpacked', { path: path.join(root, 'extension') });
  const base = `chrome-extension://${extId}/`;

  async function attach(targetId) {
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    await send('Runtime.enable', {}, sessionId);
    return sessionId;
  }
  const evaluate = async (s, expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, s);
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };

  // Service worker dinleyicilerini kaydetmeden gezinme başlatılmaz
  const workerInfo = await waitFor(
    async () => (await send('Target.getTargets')).targetInfos.find((x) => x.type === 'service_worker' && x.url.startsWith(base)),
    'service worker',
  );
  const worker = await attach(workerInfo.targetId);
  await waitFor(
    () => evaluate(worker, '!!globalThis.chrome?.webNavigation?.onBeforeNavigate.hasListeners() && chrome.webNavigation.onCommitted.hasListeners()'),
    'service worker dinleyicileri',
  );
  // Eklentininkinden sonra kaydedildiği için olayları ondan sonra görür
  await evaluate(worker, `globalThis.log = []; for (const n of ['onBeforeNavigate', 'onCommitted'])
    chrome.webNavigation[n].addListener((d) => log.push([n, d.frameId, d.documentLifecycle, d.url])); 0`);

  /**
   * "Uyarı çıkmadı" diyebilmek için: olay eklentiye ulaşmış ve kararı verilmiş olmalı. Eklentinin yaptığı
   * çağrılar burada sırayla yinelenir; yönlendirme olsaydı sekmenin adresinde veya bekleyen adresinde görünürdü.
   */
  async function assertNotWarned(url) {
    await waitFor(() => evaluate(worker, `log.some((x) => x[0] === 'onCommitted' && x[1] === 0 && x[3] === ${JSON.stringify(url)})`), `${url} için onCommitted`);
    const redirected = await evaluate(worker, `(async () => {
      await chrome.management.getSelf();
      await Promise.all([chrome.storage.session.get(), chrome.storage.local.get()]);
      const tabs = await chrome.tabs.query({});
      return tabs.some((t) => [t.url, t.pendingUrl].some((u) => u?.startsWith(${JSON.stringify(base + 'warning.html')})));
    })()`);
    assert.equal(redirected, false, `${url} uyarı aldı`);
  }

  async function tab() {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const s = await attach(targetId);
    const url = async () => (await send('Target.getTargetInfo', { targetId })).targetInfo.url;
    return {
      url,
      js: (e) => evaluate(s, e),
      go: (u) => send('Page.navigate', { url: u }, s).catch(() => {}),
      close: () => send('Target.closeTarget', { targetId }),
      shot: async (file) => {
        if (!shots) return;
        const { data } = await send('Page.captureScreenshot', { format: 'png' }, s);
        fs.writeFileSync(path.join(shots, file), Buffer.from(data, 'base64'));
      },
      theme: (value) => send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value }] }, s),
      until: (test, what, ready = 'document.readyState === "complete"') =>
        waitFor(
          // Sayfa tam o sırada değişirse değerlendirme hata verir; yeniden denenir
          async () => test(await url()) && (await evaluate(s, ready).catch(() => false)),
          async () => `${what} (şu anki adres: ${await url()})`,
        ),
    };
  }
  const isWarning = (u) => u.startsWith(base + 'warning.html');
  const shown = 'document.body.className !== ""'; // warning.js uyarıyı ekrana yazdı

  await step('var olmayan sarı adres uyarı açar', async () => {
    const t = await tab();
    await t.go('https://ornekbanka-sube.com/giris');
    await t.until(isWarning, 'uyarı', shown);
    assert.equal(await t.js('document.querySelector("#host").textContent'), 'ornekbanka-sube.com');
    assert.equal(await t.js('document.querySelector("#host mark").textContent'), 'ornekbanka');
    assert.equal(await t.js('document.body.className'), 'sari');
    assert.equal(await t.js('document.querySelector("#real").hidden'), false);
    await t.theme('light');
    await t.shot('sari.png');
    await t.js('document.querySelector("#leave").click()');
    await t.until((u) => u.startsWith('chrome://new'), 'yeni sekme sayfası');
    await t.close();
  });

  await step('Kiril harfli adres kırmızı, "gerçek siteye git" resmi adrese gider', async () => {
    const t = await tab();
    await t.go('http://xn--ornekbnk-66gc.com/');
    await t.until(isWarning, 'uyarı', shown);
    assert.equal(await t.js('document.body.className'), 'kirmizi');
    assert.equal(await t.js('document.querySelector("#ascii code").textContent'), 'xn--ornekbnk-66gc.com');
    assert.match(await t.js('document.querySelector("#reason").textContent'), /2 harf Kiril/);
    await t.theme('light');
    await t.shot('kirmizi.png');
    await t.theme('dark');
    await t.shot('kirmizi-koyu.png');
    await t.js('document.querySelector("#real").click()');
    await t.until((u) => u.startsWith('https://ornekbanka.com.tr'), 'resmi adres');
    await t.close();
  });

  await step('kısaltılmış bağlantı sunucuda yönlenince de uyarı çıkar', async () => {
    const t = await tab();
    await t.go(`http://kisa.example:${port}/kisalt?http://ornekbanka.net:${port}/tuzak`);
    await t.until(isWarning, 'uyarı', shown);
    assert.match(await t.js('new URLSearchParams(location.search).get("adres")'), /ornekbanka\.net.*tuzak/);
    await t.close();
  });

  await step('"yine de aç" siteyi açar, aynı oturumda yeniden sormaz', async () => {
    const t = await tab();
    const site = `http://ornekbanka.net:${port}/`;
    await t.go(site);
    await t.until(isWarning, 'uyarı', shown);
    await t.js('document.querySelector("#proceed").click()');
    await t.until((u) => u === site, 'site');
    await t.go(site + 'iki');
    await t.until((u) => u === site + 'iki', 'site');
    await assertNotWarned(site + 'iki');
    assert.equal(await t.url(), site + 'iki');
    await t.close();
  });

  await step('"bir daha sorma" kalıcı kayda yazılır, izin yalnızca o adrese verilir', async () => {
    const t = await tab();
    const site = `http://abc-giris.com:${port}/`;
    await t.go(site);
    await t.until(isWarning, 'uyarı', shown);
    await t.js('document.querySelector("#always").click(); document.querySelector("#proceed").click()');
    await t.until((u) => u === site, 'site');
    await t.go(`http://alt.abc-giris.com:${port}/`);
    await t.until(isWarning, 'alt alan adında uyarı', shown);
    assert.deepEqual(await t.js('chrome.storage.local.get()'), { 'bir-daha-sorma:abc-giris.com': true });
    assert.deepEqual(await t.js('chrome.storage.session.get()'), { 'yine-de-ac:ornekbanka.net': true });
    await t.close();
  });

  await step('temiz adreslere dokunulmaz', async () => {
    const t = await tab();
    for (const h of ['abcdergisi.com', 'sube.ornekbanka.com.tr', 'xn--rnekba-vxa84arf9r.com', 'localhost']) {
      await t.go(`http://${h}:${port}/temiz`);
      await assertNotWarned(`http://${h}:${port}/temiz`);
      assert.equal(await t.url(), `http://${h}:${port}/temiz`);
    }
    await t.close();
  });

  await step('uyarı sayfası düşman adresi çalıştırmaz, web sitesi uyarı sayfasını açamaz', async () => {
    const t = await tab();
    await t.go(base + 'warning.html?adres=' + encodeURIComponent('javascript:alert(1)'));
    await t.until(isWarning, 'uyarı sayfası');
    assert.equal(await t.js('document.querySelector("#details").hidden && document.querySelector("#proceed-box").hidden'), true);
    await t.go(`http://abcdergisi.com:${port}/`);
    await t.until((u) => u === `http://abcdergisi.com:${port}/`, 'site');
    await t.js(`location.href = ${JSON.stringify(base + 'warning.html?adres=https://x.com')}`);
    // Chrome izinsiz eklenti sayfasını bu adrese çevirir
    await t.until((u) => u === 'chrome-extension://invalid/', 'engellenen gezinme');
    await t.close();
  });

  await step('ön yüklenen sayfa görünür olunca onCommitted yeniden gelir', async () => {
    // Sekmeye DevTools ile bağlanılmaz: bağlanınca Chrome ön yüklemeyi kapatır
    const { targetId } = await send('Target.createTarget', { url: `http://localhost:${port}/onyukle` });
    const seen = (lifecycle) => async () =>
      (await evaluate(worker, 'log')).some(
        ([event, frameId, state, url]) =>
          event === 'onCommitted' && url.endsWith('/ikinci') && state === lifecycle && (frameId === 0) === (lifecycle === 'active'),
      );
    await waitFor(seen('prerender'), 'ön yükleme');
    await waitFor(() => releasePage, 'sayfanın hazır olması');
    releasePage();
    await waitFor(seen('active'), 'ön yüklenen sayfanın görünür olması');
    await send('Target.closeTarget', { targetId });
  });

  await step('konsolda hata yok', async () => assert.deepEqual(problems, []));
  console.log('Sunucuya ulaşan taklit site istekleri:', hits.filter((h) => /^ornekbanka\.net/.test(h)));
} finally {
  const closed = new Promise((r) => chrome.once('exit', r));
  await send('Browser.close').catch(() => chrome.kill());
  await closed;
  server.close();
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
}
console.log(failed ? `${failed} adım başarısız` : 'Hepsi geçti');
process.exit(failed ? 1 : 0);

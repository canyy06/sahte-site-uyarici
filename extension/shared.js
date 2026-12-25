// Service worker ile uyarı sayfasının ortak parçaları.
import { BRANDS } from './brands.js';
import { TEST_BRANDS } from './test-brands.js';

/** Adres düşman verisidir: yalnızca http ve https kabul edilir, gerisi null */
export function parseTarget(raw) {
  try {
    const url = new URL(raw);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}

export const onceKey = (hostname) => `yine-de-ac:${hostname}`; // storage.session
export const alwaysKey = (hostname) => `bir-daha-sorma:${hostname}`; // storage.local

/** Uydurma kurumlar yalnızca paketlenmemiş (geliştirici) yüklemede eklenir. getSelf izin istemez. */
export async function loadBrands() {
  const { installType } = await chrome.management.getSelf();
  return installType === 'development' ? [...BRANDS, ...TEST_BRANDS] : BRANDS;
}

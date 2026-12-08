// Tiny i18n: every visible string lives in a dictionary (en.js). Elements opt in with
//   data-i18n="key"                    → textContent
//   data-i18n-html="key"               → innerHTML (trusted dictionary markup only)
//   data-i18n-attr="aria-label:key;alt:key2"
const STORE = 'zoltan.lang';
let dicts = { en: {} };
let current = 'en';

export function registerDictionaries(d) {
  dicts = d;
}

const lookup = (dict, key) => key.split('.').reduce((o, k) => (o == null ? o : o[k]), dict);

export function t(key, vars) {
  let v = lookup(dicts[current], key);
  if (v == null) v = lookup(dicts.en, key);
  if (v == null) {
    if (import.meta.env?.DEV) console.warn(`[i18n] missing "${key}"`);
    return key;
  }
  if (typeof v === 'string' && vars) v = v.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
  return v;
}

export const getLang = () => current;

export function storedLang() {
  try {
    return localStorage.getItem(STORE);
  } catch {
    return null;
  }
}

export function applyI18n(root = document) {
  root.querySelectorAll('[data-i18n]').forEach((el) => (el.textContent = t(el.dataset.i18n)));
  root.querySelectorAll('[data-i18n-html]').forEach((el) => (el.innerHTML = t(el.dataset.i18nHtml)));
  root.querySelectorAll('[data-i18n-attr]').forEach((el) => {
    for (const pair of el.dataset.i18nAttr.split(';')) {
      const [attr, key] = pair.split(':').map((s) => s.trim());
      if (attr && key) el.setAttribute(attr, t(key));
    }
  });
}

export function setLang(lang, { persist = true } = {}) {
  current = dicts[lang] ? lang : 'en';
  if (persist) {
    try {
      localStorage.setItem(STORE, current);
    } catch {}
  }
  if (typeof document === 'undefined') return;
  document.documentElement.lang = current;
  document.title = t('meta.title');
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('meta.description'));
  // the address names the language only when there is a choice of them
  const url = new URL(location.href);
  if (Object.keys(dicts).length > 1) url.searchParams.set('lang', current);
  else url.searchParams.delete('lang');
  history.replaceState(history.state, '', url);
  applyI18n();
  dispatchEvent(new CustomEvent('langchange', { detail: { lang: current } }));
}

// The site's languages. English only since 8 Dec 2026 (Zoltan's call); to bring
// one back, add its dictionary in src/i18n/, register it beside `en` in
// main.js and bio.js, list its code here and give the nav a switch that calls
// setLang(). Everything on the page already re-renders on `langchange`.
export const LANGS = ['en'];

// Which language a visitor sees first: an explicit ?lang= link, then the
// choice they made last time, then the device's primary language when the
// caller passes it; English otherwise.
export function detectLang({ search = '', stored = null, languages = [] } = {}, langs = LANGS) {
  const valid = (v) => (langs.includes(v) ? v : null);
  return valid(new URLSearchParams(search).get('lang')) || valid(stored) || valid((languages[0] || '').slice(0, 2).toLowerCase()) || 'en';
}

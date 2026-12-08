import { describe, it, expect } from 'vitest';
import { detectLang, LANGS } from '../src/lib/lang.js';

// the rules, shown with two languages on offer
const two = ['hu', 'en'];

describe('detectLang', () => {
  it('prefers ?lang= over a saved choice', () => {
    expect(detectLang({ search: '?lang=en', stored: 'hu', languages: ['hu-HU'] }, two)).toBe('en');
  });
  it('prefers a saved choice over the browser', () => {
    expect(detectLang({ search: '', stored: 'en', languages: ['hu-HU'] }, two)).toBe('en');
  });
  it('picks the browser language when the site has it', () => {
    expect(detectLang({ search: '', stored: null, languages: ['hu-HU'] }, two)).toBe('hu');
  });
  it('goes by the primary language only', () => {
    expect(detectLang({ search: '', stored: null, languages: ['de-DE', 'hu'] }, two)).toBe('en');
    expect(detectLang({ search: '', stored: null, languages: ['hu', 'en-GB'] }, two)).toBe('hu');
  });
  it('falls back to English', () => {
    expect(detectLang({ search: '', stored: null, languages: ['fr'] }, two)).toBe('en');
    expect(detectLang({})).toBe('en');
  });
  it('ignores unknown values', () => {
    expect(detectLang({ search: '?lang=xx', stored: 'de', languages: ['hu'] }, two)).toBe('hu');
  });
  it('is English only today: an old ?lang=hu link or saved choice still opens in English', () => {
    expect(LANGS).toEqual(['en']);
    expect(detectLang({ search: '?lang=hu', stored: 'hu', languages: ['hu-HU'] })).toBe('en');
  });
});

import { I18n } from 'i18n-js';
import fr from '../src/i18n/fr';
import en from '../src/i18n/en';
import de from '../src/i18n/de';
import es from '../src/i18n/es';

// Built directly (not via src/i18n/index.ts) to avoid the expo-localization
// native import; key parity across catalogs is enforced at compile time by
// `const xx: typeof fr`.
const i18n = new I18n({ fr, en, de, es });
i18n.defaultLocale = 'fr';
i18n.enableFallback = true;

const LOCALES = ['fr', 'en', 'de', 'es'] as const;

describe.each(LOCALES)('i18n catalog — %s', (locale) => {
  beforeAll(() => {
    i18n.locale = locale;
  });

  it('renders plain keys', () => {
    for (const key of ['tabs.home', 'settings.title', 'lock.unlock', 'home.monthSpend']) {
      const value = i18n.t(key);
      expect(value).toBeTruthy();
      expect(value).not.toMatch(/missing/i);
    }
  });

  it('interpolates placeholders', () => {
    expect(i18n.t('review.saved', { count: 3 })).toContain('3');
    expect(i18n.t('productDetail.saving', { amount: '1,50 $' })).toContain('1,50 $');
    const stats = i18n.t('settings.statsBody', { products: 5, purchases: 12, stores: 2 });
    expect(stats).toContain('5');
    expect(stats).toContain('12');
    expect(stats).toContain('2');
  });

  it('has a label for every category key', () => {
    for (const key of Object.keys(fr.categories)) {
      const value = i18n.t(`categories.${key}`);
      expect(value).toBeTruthy();
      expect(value).not.toMatch(/missing/i);
    }
  });
});

describe('locale differentiation', () => {
  it('translates the same key differently per language', () => {
    const values = LOCALES.map((l) => {
      i18n.locale = l;
      return i18n.t('settings.language');
    });
    expect(new Set(values).size).toBe(4); // Langue / Language / Sprache / Idioma
  });
});

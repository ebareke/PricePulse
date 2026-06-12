/**
 * Currency formatting. The display currency is a module-level setting
 * (like the i18n locale) so call sites don't have to thread it through:
 * AppContext sets it from user settings / the device locale at startup.
 */

export const SUPPORTED_CURRENCIES = ['CAD', 'USD', 'EUR', 'GBP', 'CHF'] as const;
export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number];

let displayCurrency: CurrencyCode = 'CAD';

export function setDisplayCurrency(code: string | null | undefined): void {
  const upper = (code ?? '').toUpperCase();
  displayCurrency = (SUPPORTED_CURRENCIES as readonly string[]).includes(upper)
    ? (upper as CurrencyCode)
    : 'CAD';
}

export function getDisplayCurrency(): CurrencyCode {
  return displayCurrency;
}

const FALLBACK_SYMBOLS: Record<CurrencyCode, string> = {
  CAD: '$',
  USD: '$',
  EUR: '€',
  GBP: '£',
  CHF: 'CHF',
};

/** UI languages supported for number formatting (mirrors i18n's UiLocale). */
export type DisplayLocale = 'fr' | 'en' | 'de' | 'es';

const INTL_LOCALES: Record<DisplayLocale, string> = {
  fr: 'fr-CA',
  en: 'en-CA',
  de: 'de-DE',
  es: 'es-ES',
};

/** Format integer cents in the display currency, localized. */
export function formatCents(
  cents: number,
  locale: DisplayLocale = 'fr',
  currency: CurrencyCode = displayCurrency,
): string {
  const amount = cents / 100;
  try {
    return new Intl.NumberFormat(INTL_LOCALES[locale], {
      style: 'currency',
      currency,
    }).format(amount);
  } catch {
    const fixed = Math.abs(amount).toFixed(2);
    const sign = amount < 0 ? '-' : '';
    const symbol = FALLBACK_SYMBOLS[currency];
    return locale === 'en'
      ? `${sign}${symbol}${fixed}`
      : `${sign}${fixed.replace('.', ',')} ${symbol}`;
  }
}

/** Parse user-typed price ("7,49", "7.49", "$7.49", "7,49 €") to cents. Null if invalid. */
export function parsePriceInput(input: string): number | null {
  const cleaned = input.replace(/[^0-9.,]/g, '').replace(',', '.');
  if (!cleaned) return null;
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value < 0) return null;
  return Math.round(value * 100);
}

/** Percent with sign, one decimal: "+2,4 %" (fr/de/es) / "+2.4%" (en). */
export function formatPct(pct: number, locale: DisplayLocale = 'fr'): string {
  const sign = pct > 0 ? '+' : '';
  const fixed = pct.toFixed(1);
  return locale === 'en' ? `${sign}${fixed}%` : `${sign}${fixed.replace('.', ',')} %`;
}

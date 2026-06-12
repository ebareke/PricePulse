import { I18n } from 'i18n-js';
import { getLocales } from 'expo-localization';
import fr from './fr';
import en from './en';
import de from './de';
import es from './es';

export const i18n = new I18n({ fr, en, de, es });

// Quebec-first: French is the default and the fallback when the device
// locale is not one of the supported languages (Bill 96 — the app must
// lead in French in Québec).
i18n.defaultLocale = 'fr';
i18n.enableFallback = true;

export type UiLocale = 'fr' | 'en' | 'de' | 'es';

const SUPPORTED_LOCALES: readonly UiLocale[] = ['fr', 'en', 'de', 'es'];

export function systemLocale(): UiLocale {
  const lang = getLocales()[0]?.languageCode?.toLowerCase();
  return SUPPORTED_LOCALES.includes(lang as UiLocale) ? (lang as UiLocale) : 'fr';
}

/** Device-region currency (e.g. CAD in Canada, EUR in France). */
export function systemCurrency(): string | null {
  return getLocales()[0]?.currencyCode ?? null;
}

/**
 * How the device region writes ambiguous numeric dates. The US (and a few
 * territories sharing its convention) is month-first; everyone else,
 * including Canada and all of Europe, is day-first on receipts.
 */
export function systemDateOrder(): 'dmy' | 'mdy' {
  const region = getLocales()[0]?.regionCode?.toUpperCase();
  return region === 'US' || region === 'PH' ? 'mdy' : 'dmy';
}

export function setLocale(locale: UiLocale): void {
  i18n.locale = locale;
}

export function t(key: string, options?: Record<string, unknown>): string {
  return i18n.t(key, options);
}

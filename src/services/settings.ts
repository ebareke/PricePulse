/**
 * App settings, persisted in SecureStore (small, key-value, encrypted by the
 * OS keystore). Kept outside SQLite so the biometric gate can read the lock
 * flag before any database is touched.
 */
import * as SecureStore from 'expo-secure-store';

const KEY = 'pricepulse.settings.v1';

export interface AppSettings {
  /** UI language. 'system' follows the device locale (fr default for QC). */
  language: 'system' | 'fr' | 'en' | 'de' | 'es';
  /** Display currency. 'system' follows the device region. */
  currency: 'system' | 'CAD' | 'USD' | 'EUR' | 'GBP' | 'CHF';
  /** Require Face ID / Touch ID / device credential on launch. */
  biometricLock: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'system',
  currency: 'system',
  biometricLock: false,
};

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await SecureStore.getItemAsync(KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await SecureStore.setItemAsync(KEY, JSON.stringify(settings));
}

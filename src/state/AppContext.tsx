import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { setLocale, systemLocale, systemCurrency, type UiLocale } from '../i18n';
import { setDisplayCurrency } from '../domain/currency';
import { loadSettings, saveSettings, DEFAULT_SETTINGS, type AppSettings } from '../services/settings';

interface AppContextValue {
  settings: AppSettings;
  /** Resolved UI locale after applying the 'system' setting. */
  locale: UiLocale;
  ready: boolean;
  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  /** Bumps when data changes so screens can refetch. */
  dataVersion: number;
  notifyDataChanged: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

function resolveLocale(settings: AppSettings): UiLocale {
  return settings.language === 'system' ? systemLocale() : settings.language;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);
  const [dataVersion, setDataVersion] = useState(0);

  useEffect(() => {
    loadSettings().then((s) => {
      setSettings(s);
      setLocale(resolveLocale(s));
      setReady(true);
    });
  }, []);

  const value = useMemo<AppContextValue>(() => {
    const locale = resolveLocale(settings);
    setLocale(locale);
    setDisplayCurrency(settings.currency === 'system' ? systemCurrency() : settings.currency);
    return {
      settings,
      locale,
      ready,
      dataVersion,
      notifyDataChanged: () => setDataVersion((v) => v + 1),
      updateSettings: async (patch) => {
        const next = { ...settings, ...patch };
        setSettings(next);
        await saveSettings(next);
      },
    };
  }, [settings, ready, dataVersion]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

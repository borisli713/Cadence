import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { parseIsoDateLocal } from '../utils/calendarExport';
import {
  getLanguageMeta,
  isLanguagePreference,
  LANGUAGE_STORAGE_KEY,
  type LanguageCode,
  type LanguagePreference,
  resolveEffectiveLanguage,
  resolveSystemLanguage,
  translate,
  type TranslationKey,
  type TranslationVars,
} from './index';

interface LanguageContextValue {
  preference: LanguagePreference;
  language: LanguageCode;
  systemLanguage: LanguageCode;
  bcp47: string;
  setPreference: (pref: LanguagePreference) => void;
  t: (key: TranslationKey, vars?: TranslationVars) => string;
  formatWeekdayShort: (mondayIndex: number) => string;
  formatDate: (
    dateOrIso: string | Date,
    options?: Intl.DateTimeFormatOptions
  ) => string;
}

function readStoredPreference(): LanguagePreference {
  if (typeof window === 'undefined') return 'system';
  try {
    const raw = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return isLanguagePreference(raw) ? raw : 'system';
  } catch {
    return 'system';
  }
}

const DEFAULT_CONTEXT: LanguageContextValue = {
  preference: 'system',
  language: 'en',
  systemLanguage: 'en',
  bcp47: 'en-US',
  setPreference: () => undefined,
  t: (key, vars) => translate('en', key, vars),
  formatWeekdayShort: (idx) => {
    const base = new Date(2024, 0, 1 + idx, 12, 0, 0);
    return base.toLocaleDateString('en-US', { weekday: 'short' });
  },
  formatDate: (dateOrIso, options) => {
    const d = typeof dateOrIso === 'string' ? parseIsoDateLocal(dateOrIso) : dateOrIso;
    return d.toLocaleDateString('en-US', options);
  },
};

const LanguageContext = createContext<LanguageContextValue>(DEFAULT_CONTEXT);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [preference, setPreferenceState] = useState<LanguagePreference>(() =>
    readStoredPreference()
  );
  const [systemLanguage, setSystemLanguage] = useState<LanguageCode>(() =>
    resolveSystemLanguage()
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onLangChange = () => {
      setSystemLanguage(resolveSystemLanguage());
    };
    window.addEventListener('languagechange', onLangChange);
    return () => window.removeEventListener('languagechange', onLangChange);
  }, []);

  const setPreference = useCallback((next: LanguagePreference) => {
    setPreferenceState(next);
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, []);

  const language = useMemo(
    () =>
      preference === 'system'
        ? systemLanguage
        : resolveEffectiveLanguage(preference),
    [preference, systemLanguage]
  );

  const meta = useMemo(() => getLanguageMeta(language), [language]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.lang = meta.htmlLang;
    document.title = translate(language, 'web_page_title');
  }, [language, meta.htmlLang]);

  const t = useCallback(
    (key: TranslationKey, vars?: TranslationVars) =>
      translate(language, key, vars),
    [language]
  );

  const formatWeekdayShort = useCallback(
    (mondayIndex: number) => {
      // 2024-01-01 is a Monday
      const d = new Date(2024, 0, 1 + mondayIndex, 12, 0, 0);
      return d.toLocaleDateString(meta.bcp47, { weekday: 'short' });
    },
    [meta.bcp47]
  );

  const formatDate = useCallback(
    (dateOrIso: string | Date, options?: Intl.DateTimeFormatOptions) => {
      const d =
        typeof dateOrIso === 'string' ? parseIsoDateLocal(dateOrIso) : dateOrIso;
      return d.toLocaleDateString(meta.bcp47, options);
    },
    [meta.bcp47]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      preference,
      language,
      systemLanguage,
      bcp47: meta.bcp47,
      setPreference,
      t,
      formatWeekdayShort,
      formatDate,
    }),
    [
      preference,
      language,
      systemLanguage,
      meta.bcp47,
      setPreference,
      t,
      formatWeekdayShort,
      formatDate,
    ]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}

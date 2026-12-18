import React from 'react';
import { Globe } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import {
  getLanguageMeta,
  LANGUAGE_OPTIONS,
  type LanguagePreference,
} from '../i18n';

interface LanguageSelectorProps {
  variant?: 'compact' | 'full';
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  variant = 'compact',
}) => {
  const { preference, systemLanguage, setPreference, t } = useLanguage();
  const systemLabel = `${t('lang_system_default')} (${
    getLanguageMeta(systemLanguage).nativeName
  })`;

  if (variant === 'full') {
    return (
      <div className="space-y-1.5">
        <label
          htmlFor="cadence-language-select-full"
          className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200"
        >
          <Globe className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
          <span>{t('language_label')}</span>
        </label>
        <select
          id="cadence-language-select-full"
          value={preference}
          onChange={(e) => setPreference(e.target.value as LanguagePreference)}
          className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 cursor-pointer"
        >
          <option
            value="system"
            className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          >
            {systemLabel}
          </option>
          {LANGUAGE_OPTIONS.map((opt) => (
            <option
              key={opt.code}
              value={opt.code}
              className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
            >
              {opt.nativeName}
            </option>
          ))}
        </select>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          {t('web_language_help')}
        </p>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5">
      <Globe className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
      <label htmlFor="cadence-language-select" className="sr-only">
        {t('language_label')}
      </label>
      <select
        id="cadence-language-select"
        aria-label={t('language_label')}
        value={preference}
        onChange={(e) => setPreference(e.target.value as LanguagePreference)}
        className="text-xs font-medium text-slate-700 dark:text-slate-200 bg-transparent focus:outline-none cursor-pointer pr-1 max-w-[165px]"
      >
        <option
          value="system"
          className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
        >
          {systemLabel}
        </option>
        {LANGUAGE_OPTIONS.map((opt) => (
          <option
            key={opt.code}
            value={opt.code}
            className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
          >
            {opt.nativeName}
          </option>
        ))}
      </select>
    </div>
  );
};

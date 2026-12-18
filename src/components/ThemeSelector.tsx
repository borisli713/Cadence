import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useTheme, type ThemePreference } from '../theme/ThemeContext';
import { useLanguage } from '../i18n/LanguageContext';

interface ThemeSelectorProps {
  variant?: 'compact' | 'full';
}

export const ThemeSelector: React.FC<ThemeSelectorProps> = ({
  variant = 'compact',
}) => {
  const { preference, systemTheme, resolvedTheme, setPreference } = useTheme();
  const { t } = useLanguage();

  const systemLabel = `${t('web_theme_system')} (${
    systemTheme === 'dark' ? t('web_theme_dark') : t('web_theme_light')
  })`;

  const renderIcon = (mode: ThemePreference | 'resolved', className = 'w-3.5 h-3.5') => {
    if (mode === 'system') return <Monitor className={className} />;
    if (mode === 'dark') return <Moon className={className} />;
    if (mode === 'light') return <Sun className={className} />;
    return resolvedTheme === 'dark' ? (
      <Moon className={className} />
    ) : (
      <Sun className={className} />
    );
  };

  if (variant === 'full') {
    const options: { value: ThemePreference; label: string }[] = [
      { value: 'system', label: t('web_theme_system') },
      { value: 'light', label: t('web_theme_light') },
      { value: 'dark', label: t('web_theme_dark') },
    ];

    return (
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
          {renderIcon('resolved', 'w-3.5 h-3.5 text-slate-500 dark:text-slate-400')}
          <span>{t('web_theme_label')}</span>
        </div>
        <div
          role="radiogroup"
          aria-label={t('web_theme_label')}
          className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
        >
          {options.map((opt) => {
            const active = preference === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setPreference(opt.value)}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {renderIcon(opt.value, 'w-3.5 h-3.5 shrink-0')}
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          {t('web_theme_help')}
        </p>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5">
      <span className="text-slate-500 dark:text-slate-400 shrink-0">
        {renderIcon(preference)}
      </span>
      <label htmlFor="cadence-theme-select" className="sr-only">
        {t('web_theme_label')}
      </label>
      <select
        id="cadence-theme-select"
        aria-label={t('web_theme_label')}
        value={preference}
        onChange={(e) => setPreference(e.target.value as ThemePreference)}
        className="text-xs font-medium text-slate-700 dark:text-slate-200 bg-transparent focus:outline-none cursor-pointer pr-1"
      >
        <option value="system" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
          {systemLabel}
        </option>
        <option value="light" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
          {t('web_theme_light')}
        </option>
        <option value="dark" className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100">
          {t('web_theme_dark')}
        </option>
      </select>
    </div>
  );
};

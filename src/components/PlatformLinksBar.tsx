import React from 'react';
import { ExternalLink, Globe, Home, Layers, LifeBuoy } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

interface PlatformLinksBarProps {
  compact?: boolean;
}

export const PlatformLinksBar: React.FC<PlatformLinksBarProps> = ({
  compact = false,
}) => {
  const { t } = useLanguage();

  return (
    <div
      className={`flex flex-col ${
        compact ? 'gap-3' : 'lg:flex-row lg:items-center lg:justify-between gap-3'
      }`}
    >
      <div className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
        {t('web_platforms_banner')}
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <a
          href="https://cadence.ngnltet.org/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-lg hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
        >
          <Home className="w-3.5 h-3.5 shrink-0" />
          <span>{t('web_home_page')}</span>
          <ExternalLink className="w-3 h-3 text-slate-300 dark:text-slate-600 shrink-0" />
        </a>

        <a
          href="https://cadence-web.ngnltet.org/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Globe className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400 shrink-0" />
          <span>{t('web_web_app')}</span>
          <ExternalLink className="w-3 h-3 text-slate-400 dark:text-slate-500 shrink-0" />
        </a>

        <a
          href="https://cadence.ngnltet.org/versions"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Layers className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400 shrink-0" />
          <span>{t('web_other_versions')}</span>
          <ExternalLink className="w-3 h-3 text-slate-400 dark:text-slate-500 shrink-0" />
        </a>

        <a
          href="https://support.ngnltet.org/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-blue-700 dark:text-blue-400 bg-blue-50/70 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-900 rounded-lg hover:bg-blue-100/70 dark:hover:bg-blue-900/50 transition-colors whitespace-nowrap shrink-0"
        >
          <LifeBuoy className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
          <span>{t('web_support_button')}</span>
          <ExternalLink className="w-3 h-3 text-blue-500 dark:text-blue-400 shrink-0" />
        </a>
      </div>
    </div>
  );
};

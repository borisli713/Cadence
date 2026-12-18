import React from 'react';
import { ExternalLink, LifeBuoy, Smartphone } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

interface PlatformLinksBarProps {
  compact?: boolean;
}

export const WindowsLogo: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
  >
    <rect x="2" y="2" width="9.2" height="9.2" fill="#0078D4" />
    <rect x="12.8" y="2" width="9.2" height="9.2" fill="#0078D4" />
    <rect x="2" y="12.8" width="9.2" height="9.2" fill="#0078D4" />
    <rect x="12.8" y="12.8" width="9.2" height="9.2" fill="#0078D4" />
  </svg>
);

export const GitHubLogo: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path
      fillRule="evenodd"
      clipRule="evenodd"
      d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
    />
  </svg>
);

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
          href="https://borisli713.github.io/Cadence-Mobile/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          <Smartphone className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400 shrink-0" />
          <span>{t('web_platform_mobile')}</span>
          <ExternalLink className="w-3 h-3 text-slate-400 dark:text-slate-500 shrink-0" />
        </a>

        <a
          href="https://borisli713.github.io/Cadence-PC/"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
        >
          <WindowsLogo className="w-3.5 h-3.5 shrink-0" />
          <span>{t('web_platform_windows')}</span>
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

        <a
          href="https://github.com/borisli713/Cadence"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white dark:text-slate-900 bg-slate-900 dark:bg-slate-100 rounded-lg hover:bg-slate-800 dark:hover:bg-slate-200 transition-colors whitespace-nowrap shrink-0"
        >
          <GitHubLogo className="w-3.5 h-3.5 shrink-0" />
          <span>{t('web_platform_github')}</span>
          <ExternalLink className="w-3 h-3 text-slate-300 dark:text-slate-600 shrink-0" />
        </a>
      </div>
    </div>
  );
};

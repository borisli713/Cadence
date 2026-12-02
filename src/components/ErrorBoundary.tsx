import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

const ErrorFallback: React.FC<{ message: string }> = ({ message }) => {
  const { t } = useLanguage();

  let parsedError = message || t('web_error_unexpected');
  try {
    const obj = JSON.parse(message);
    if (obj?.error) {
      parsedError = `${obj.error}${obj.path ? ` (${obj.path})` : ''}`;
    }
  } catch {
    // Keep raw error string
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-lg w-full bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-red-50 text-red-600 shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div className="space-y-1 min-w-0">
            <h2 className="text-base font-semibold text-slate-900">
              {t('web_error_title')}
            </h2>
            <p className="text-sm text-slate-600 break-words">{parsedError}</p>
          </div>
        </div>
        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            {t('web_error_reload')}
          </button>
        </div>
      </div>
    </div>
  );
};

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || '',
    };
  }

  render() {
    if (this.state.hasError) {
      return <ErrorFallback message={this.state.message} />;
    }

    return this.props.children;
  }
}

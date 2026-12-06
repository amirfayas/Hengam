import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

function detectSavedLanguage(): 'fa' | 'en' {
  try {
    const raw = localStorage.getItem('hengam_app_state_v1');
    if (raw) {
      const parsed = JSON.parse(raw) as { settings?: { language?: string } };
      if (parsed?.settings?.language === 'en') return 'en';
    }
  } catch {
    // ignore storage read issues
  }
  return 'fa';
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || '',
    };
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const lang = detectSavedLanguage();
    const isFa = lang === 'fa';

    return (
      <div
        dir={isFa ? 'rtl' : 'ltr'}
        className="flex min-h-screen items-center justify-center bg-[var(--bg-canvas,#FAF7F1)] p-6 text-[var(--text-primary,#18181B)]"
      >
        <div className="w-full max-w-md rounded-2xl border border-[var(--border-hairline,rgba(24,24,27,0.12))] bg-[var(--bg-surface,#FFFFFF)] p-6 shadow-xl">
          <h1 className="text-base font-bold">
            {isFa ? 'خطای غیرمنتظره در نمایش هنگام' : 'Unexpected Error in Hengam'}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary,#4B5563)]">
            {isFa
              ? 'اطلاعات تقویم و رویدادهای شما در حافظه محلی محفوظ مانده است. برای ادامه برنامه را دوباره بارگذاری کنید.'
              : 'Your local calendar events and notes remain safely stored. Reload the application to recover.'}
          </p>
          {this.state.errorMessage && (
            <div
              dir="ltr"
              className="mt-3 rounded-xl border border-[var(--border-hairline,rgba(24,24,27,0.1))] bg-[var(--bg-subtle,#F3EFE6)] px-3 py-2 font-mono text-[11px] text-[var(--text-muted,#6B7280)] break-words"
            >
              {this.state.errorMessage}
            </div>
          )}
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={this.handleReload}
              className="rounded-xl bg-[var(--accent-primary,#1E293B)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast,#FFFFFF)] transition-opacity hover:opacity-90"
            >
              {isFa ? 'بارگذاری مجدد برنامه' : 'Reload Application'}
            </button>
          </div>
        </div>
      </div>
    );
  }
}

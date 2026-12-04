import React from 'react';
import { Language, UpdateProgress } from '../types/calendar';
import { localizeDigits, TRANSLATIONS } from '../i18n/translations';
import { RefreshIcon } from './Icons';

interface UpdateProgressBarProps {
  progress: UpdateProgress | null;
  language: Language;
}

export const UpdateProgressBar: React.FC<UpdateProgressBarProps> = ({
  progress,
  language,
}) => {
  if (!progress || progress.stage === 'error') return null;

  const t = TRANSLATIONS[language];
  const pct = Math.max(0, Math.min(100, Math.round(progress.percent)));
  const percentText =
    language === 'fa' ? `${localizeDigits(pct, 'fa')}٪` : `${pct}%`;

  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-40 -translate-x-1/2 hengam-toast-enter">
      <div
        role="status"
        aria-live="polite"
        className="relative overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/92 px-3.5 py-2 shadow-[var(--shadow-elevated)] backdrop-blur-md"
      >
        <div className="flex items-center gap-2.5 text-xs whitespace-nowrap">
          <RefreshIcon className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)] animate-[spin_1.6s_linear_infinite]" />
          <span className="font-medium text-[var(--text-primary)]">
            {t.updatingInProgress}
          </span>
          <span aria-hidden="true" className="text-[var(--text-muted)]">
            ·
          </span>
          <span className="font-mono-tabular text-[11px] font-semibold text-[var(--accent-primary)]">
            {percentText}
          </span>
        </div>

        {/* Hairline bottom progress track */}
        <div className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--border-hairline)]">
          <div
            className="h-full bg-[var(--accent-primary)] transition-[width] duration-200 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    </div>
  );
};

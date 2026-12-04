import React from 'react';
import { Language } from '../types/calendar';
import { getEffectiveAppVersion } from '../services/updater';
import { localizeDigits, TRANSLATIONS } from '../i18n/translations';
import { CloseIcon, HengamLogoMark } from './Icons';

interface AboutModalProps {
  language: Language;
  releaseNotesModalText?: string | null;
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({
  language,
  releaseNotesModalText,
  onClose,
}) => {
  const t = TRANSLATIONS[language];
  const displayVersion = getEffectiveAppVersion();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 shadow-[var(--shadow-elevated)]"
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <HengamLogoMark className="w-10 h-10 text-[var(--text-primary)]" />
            <div>
              <h2 className="text-lg font-bold text-[var(--text-primary)]">{t.appName}</h2>
              <p className="text-xs text-[var(--text-muted)] tabular-nums">
                {t.versionLabel} {localizeDigits(displayVersion, language)} · {t.portableReady}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-4 text-xs leading-relaxed text-[var(--text-secondary)]">
          {t.creditsQuote}
        </p>

        {releaseNotesModalText && (
          <div className="mt-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3.5">
            <div className="text-xs font-semibold text-[var(--text-primary)]">
              {t.viewReleaseNotes}
            </div>
            <p dir="auto" className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-[var(--text-secondary)]">
              {releaseNotesModalText}
            </p>
          </div>
        )}

        <div className="mt-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 p-4">
          <div className="text-[11px] text-[var(--text-muted)]">{t.creditsRole}</div>
          <div className="mt-1 text-sm font-semibold text-[var(--text-primary)]">
            {t.creditsName}
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:opacity-90"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
};

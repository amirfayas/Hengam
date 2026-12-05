import React from 'react';
import { Language, UpdateManifest } from '../types/calendar';
import { localizeDigits, TRANSLATIONS } from '../i18n/translations';
import { CloseIcon, SpinningGreenUpdateIcon } from './Icons';

interface RestartUpdateModalProps {
  manifest: UpdateManifest;
  language: Language;
  onRestartNow: () => void;
  onLater: () => void;
}

export const RestartUpdateModal: React.FC<RestartUpdateModalProps> = ({
  manifest,
  language,
  onRestartNow,
  onLater,
}) => {
  const t = TRANSLATIONS[language];
  const notes =
    language === 'fa'
      ? manifest.notesFa || manifest.notesEn
      : manifest.notesEn || manifest.notesFa;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
      onClick={onLater}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="hengam-themed-panel w-full max-w-md rounded-2xl border border-[var(--border-hairline)] p-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/12 border border-emerald-500/25">
              <SpinningGreenUpdateIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                {t.restartModalTitle}
              </h2>
              <span className="text-xs font-mono-tabular font-semibold text-emerald-600 dark:text-emerald-400">
                v{localizeDigits(manifest.version, language)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onLater}
            aria-label={t.close}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-[var(--text-secondary)]">
          {t.restartModalBody}
        </p>

        {notes && (
          <div
            dir="auto"
            className="mt-3 max-h-36 overflow-y-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-xs leading-relaxed text-[var(--text-primary)] whitespace-pre-line"
          >
            {notes}
          </div>
        )}

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onLater}
            className="rounded-xl border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
          >
            {t.restartLater}
          </button>
          <button
            type="button"
            onClick={onRestartNow}
            className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-95"
          >
            {t.restartNow}
          </button>
        </div>
      </div>
    </div>
  );
};

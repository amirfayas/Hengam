import React, { useMemo, useState } from 'react';
import { ActiveThemeId, Language } from '../types/calendar';
import { localizeDigits, TRANSLATIONS } from '../i18n/translations';
import {
  buildFeedbackTechSummary,
  FeedbackCategory,
  formatFeedbackBodyText,
  submitUserFeedback,
} from '../services/feedback';
import {
  CheckIcon,
  CloseIcon,
  CopyIcon,
  FeedbackChatIcon,
  RefreshIcon,
  StarIcon,
} from './Icons';

interface FeedbackModalProps {
  language: Language;
  activeTheme: ActiveThemeId;
  onSubmittedSound?: () => void;
  onClose: () => void;
}

const MAX_MESSAGE_LENGTH = 2500;
const MIN_MESSAGE_LENGTH = 5;

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  language,
  activeTheme,
  onSubmittedSound,
  onClose,
}) => {
  const t = TRANSLATIONS[language];

  const [category, setCategory] = useState<FeedbackCategory>('general');
  const [rating, setRating] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [contact, setContact] = useState('');
  const [includeTechInfo, setIncludeTechInfo] = useState(true);
  const [botcheck, setBotcheck] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showCopyFallback, setShowCopyFallback] = useState(false);
  const [copiedFallback, setCopiedFallback] = useState(false);

  const techSummary = useMemo(
    () => buildFeedbackTechSummary(language, activeTheme),
    [activeTheme, language]
  );

  const categories: { id: FeedbackCategory; label: string }[] = [
    { id: 'bug', label: t.feedbackCategories.bug },
    { id: 'feature', label: t.feedbackCategories.feature },
    { id: 'general', label: t.feedbackCategories.general },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const trimmed = message.trim();
    if (trimmed.length < MIN_MESSAGE_LENGTH) {
      setErrorMsg(t.feedbackTooShortError);
      setShowCopyFallback(false);
      return;
    }

    setErrorMsg(null);
    setShowCopyFallback(false);
    setSubmitting(true);

    try {
      const result = await submitUserFeedback({
        category,
        rating,
        message: trimmed,
        contact: contact.trim() || undefined,
        includeTechInfo,
        language,
        activeTheme,
        botcheck,
      });

      if (result.ok) {
        setSentSuccess(true);
        onSubmittedSound?.();
        return;
      }

      if (result.reason === 'cooldown') {
        setErrorMsg(t.feedbackCooldownError);
        setShowCopyFallback(false);
      } else {
        setErrorMsg(t.feedbackNotConfiguredOrOffline);
        setShowCopyFallback(true);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyFormatted = async () => {
    const formatted = formatFeedbackBodyText({
      category,
      rating,
      message: message.trim(),
      contact: contact.trim() || undefined,
      includeTechInfo,
      language,
      activeTheme,
    });
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(formatted);
      } else {
        const input = document.createElement('textarea');
        input.value = formatted;
        input.setAttribute('readonly', '');
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
      }
      setCopiedFallback(true);
      window.setTimeout(() => setCopiedFallback(false), 2400);
    } catch {
      // ignore clipboard errors silently
    }
  };

  const handleResetForAnother = () => {
    setSentSuccess(false);
    setMessage('');
    setRating(null);
    setErrorMsg(null);
    setShowCopyFallback(false);
    setCopiedFallback(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3 sm:p-5 backdrop-blur-[3px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.feedbackModalTitle}
        onClick={(e) => e.stopPropagation()}
        className="hengam-themed-panel relative flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] shadow-2xl"
      >
        <div className="hengam-paper-grain pointer-events-none absolute inset-0 z-0 opacity-45" />

        {/* Modal Header */}
        <header className="relative z-10 flex items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/60 px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-sm">
              <FeedbackChatIcon className="h-4 w-4 text-[var(--accent-primary)]" />
            </div>
            <h2 className="truncate text-sm sm:text-base font-bold text-[var(--text-primary)]">
              {t.feedbackModalTitle}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </header>

        {/* Body */}
        <div className="relative z-10 flex-1 overflow-y-auto px-5 py-4 sm:px-6 sm:py-5 text-xs">
          {sentSuccess ? (
            <div className="flex flex-col items-center py-6 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                <CheckIcon className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-base font-bold text-[var(--text-primary)]">
                {t.feedbackSuccessTitle}
              </h3>
              <p className="mt-2 max-w-sm text-xs leading-relaxed text-[var(--text-secondary)]">
                {t.feedbackSuccessBody}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={handleResetForAnother}
                  className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 py-2 font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
                >
                  {t.feedbackSendAnother}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-[var(--accent-primary)] px-5 py-2 font-semibold text-[var(--accent-contrast)] shadow-sm transition-opacity hover:opacity-95"
                >
                  {t.close}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Top Introductory Explanation */}
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/75 px-4 py-3 text-[11.5px] leading-relaxed text-[var(--text-secondary)]">
                {t.feedbackModalSubtitle}
              </div>

              {/* Category Selector */}
              <div>
                <div className="mb-2 font-medium text-[var(--text-primary)]">
                  {t.feedbackCategoryLabel}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {categories.map((cat) => {
                    const selected = category === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCategory(cat.id)}
                        className={`rounded-xl border px-2.5 py-2 text-center text-[11.5px] font-medium transition-all ${
                          selected
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] font-semibold text-[var(--text-primary)] shadow-sm'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]/60 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Optional 1-5 Star Rating */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-3.5 py-2.5">
                <span className="font-medium text-[var(--text-primary)]">
                  {t.feedbackRatingLabel}
                </span>
                <div className="flex items-center gap-1" role="group" aria-label={t.feedbackRatingLabel}>
                  {[1, 2, 3, 4, 5].map((star) => {
                    const filled = rating !== null && star <= rating;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating((prev) => (prev === star ? null : star))}
                        aria-label={`${star}/5`}
                        aria-pressed={filled}
                        className={`rounded-lg p-1 transition-transform hover:scale-110 ${
                          filled
                            ? 'text-amber-500 dark:text-amber-400'
                            : 'text-[var(--text-muted)]/60 hover:text-amber-500/80'
                        }`}
                      >
                        <StarIcon filled={filled} className="h-5 w-5" />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Feedback Message Box */}
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <label
                    htmlFor="hengam-feedback-message"
                    className="font-medium text-[var(--text-primary)]"
                  >
                    {t.feedbackMessageLabel}
                  </label>
                  <span className="text-[11px] tabular-nums text-[var(--text-muted)]">
                    {localizeDigits(String(message.length), language)} /{' '}
                    {localizeDigits(String(MAX_MESSAGE_LENGTH), language)}
                  </span>
                </div>
                <textarea
                  id="hengam-feedback-message"
                  dir="auto"
                  rows={5}
                  maxLength={MAX_MESSAGE_LENGTH}
                  value={message}
                  onChange={(e) => {
                    setMessage(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder={t.feedbackMessagePlaceholder}
                  className="w-full resize-y rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>

              {/* Optional Reply Contact */}
              <div>
                <label
                  htmlFor="hengam-feedback-contact"
                  className="mb-1.5 block font-medium text-[var(--text-primary)]"
                >
                  {t.feedbackContactLabel}
                </label>
                <input
                  id="hengam-feedback-contact"
                  type="text"
                  dir="auto"
                  maxLength={120}
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder={t.feedbackContactPlaceholder}
                  className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
              </div>

              {/* Opt-in Technical Diagnostics */}
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/55 px-3.5 py-2.5">
                <input
                  type="checkbox"
                  checked={includeTechInfo}
                  onChange={(e) => setIncludeTechInfo(e.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 rounded accent-[var(--accent-primary)]"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-[11.5px] font-medium text-[var(--text-primary)]">
                    {t.feedbackIncludeTechLabel}
                  </div>
                  {includeTechInfo && (
                    <div
                      dir="ltr"
                      className="mt-1 truncate font-mono-tabular text-[10.5px] text-[var(--text-muted)]"
                    >
                      {techSummary}
                    </div>
                  )}
                </div>
              </label>

              {/* Anti-bot Honeypot */}
              <input
                type="text"
                name="botcheck"
                value={botcheck}
                onChange={(e) => setBotcheck(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="hidden"
              />

              {/* Validation / Cooldown / Offline Copy Fallback Notice */}
              {errorMsg && (
                <div className="space-y-2.5 rounded-xl border border-[var(--holiday-border)] bg-[var(--holiday-bg)] px-3.5 py-2.5 text-[11.5px] text-[var(--holiday-text)]">
                  <p className="leading-relaxed">{errorMsg}</p>
                  {showCopyFallback && (
                    <button
                      type="button"
                      onClick={handleCopyFormatted}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
                    >
                      {copiedFallback ? (
                        <>
                          <CheckIcon className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>{t.feedbackCopiedBtn}</span>
                        </>
                      ) : (
                        <>
                          <CopyIcon className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                          <span>{t.feedbackCopyTextBtn}</span>
                        </>
                      )}
                    </button>
                  )}
                </div>
              )}

              {/* Bottom Send Action */}
              <div className="flex items-center justify-end gap-2 border-t border-[var(--border-hairline)] pt-3.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent-primary)] px-5 py-2 font-semibold text-[var(--accent-contrast)] shadow-sm transition-opacity hover:opacity-95 disabled:opacity-60"
                >
                  {submitting && <RefreshIcon className="h-3.5 w-3.5" spinning />}
                  <span>{submitting ? t.feedbackSendingBtn : t.feedbackSendBtn}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

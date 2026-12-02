import React, { useEffect, useRef, useState } from 'react';
import { HengamNotification, Language } from '../types/calendar';
import { TRANSLATIONS } from '../i18n/translations';
import { BellIcon, CloseIcon, InfoIcon, RefreshIcon } from './Icons';

interface NotificationCenterProps {
  notifications: HengamNotification[];
  language: Language;
  onDismiss: (id: string) => void;
  onOpenReleaseNotes?: (notes: string) => void;
}

const ToastItem: React.FC<{
  item: HengamNotification;
  language: Language;
  onDismiss: (id: string) => void;
  onOpenReleaseNotes?: (notes: string) => void;
}> = ({ item, language, onDismiss, onOpenReleaseNotes }) => {
  const t = TRANSLATIONS[language];
  const [isPaused, setIsPaused] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const remainingRef = useRef(item.durationMs);
  const lastTickRef = useRef<number>(Date.now());

  useEffect(() => {
    lastTickRef.current = Date.now();
    const interval = window.setInterval(() => {
      if (isPaused || isExiting) {
        lastTickRef.current = Date.now();
        return;
      }
      const now = Date.now();
      remainingRef.current -= now - lastTickRef.current;
      lastTickRef.current = now;
      if (remainingRef.current <= 0) {
        setIsExiting(true);
        window.clearInterval(interval);
        window.setTimeout(() => onDismiss(item.id), 430);
      }
    }, 100);
    return () => window.clearInterval(interval);
  }, [isPaused, isExiting, item.id, onDismiss]);

  const handleManualDismiss = () => {
    setIsExiting(true);
    window.setTimeout(() => onDismiss(item.id), 380);
  };

  const iconEl =
    item.kind === 'update' ? (
      <RefreshIcon className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" />
    ) : item.kind === 'info' ? (
      <InfoIcon className="w-4 h-4 shrink-0 text-[var(--text-secondary)]" />
    ) : (
      <BellIcon
        className={`w-4 h-4 shrink-0 ${
          item.kind === 'holiday-day' || item.kind === 'holiday-eve'
            ? 'text-[var(--holiday-text)]'
            : 'text-[var(--accent-primary)]'
        }`}
      />
    );

  return (
    <div
      role="status"
      aria-live="polite"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => {
        lastTickRef.current = Date.now();
        setIsPaused(false);
      }}
      className={`pointer-events-auto w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-3.5 shadow-[var(--shadow-elevated)] ${
        isExiting ? 'hengam-toast-exit' : 'hengam-toast-enter'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-subtle)]">
          {iconEl}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h4 className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
              {item.title}
            </h4>
            <button
              type="button"
              onClick={handleManualDismiss}
              aria-label={t.close}
              className="rounded-md p-1 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <CloseIcon className="w-3.5 h-3.5" />
            </button>
          </div>
          <p dir="auto" className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
            {item.message}
          </p>
          {item.releaseNotes && onOpenReleaseNotes && (
            <button
              type="button"
              onClick={() => onOpenReleaseNotes(item.releaseNotes!)}
              className="mt-2 text-xs font-medium text-[var(--accent-primary)] underline-offset-4 hover:underline"
            >
              {t.viewReleaseNotes}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  notifications,
  language,
  onDismiss,
  onOpenReleaseNotes,
}) => {
  if (notifications.length === 0) return null;

  return (
    <div
      className={`pointer-events-none fixed bottom-4 z-50 flex flex-col gap-2.5 ${
        language === 'fa' ? 'left-4' : 'right-4'
      }`}
    >
      {notifications.map((item) => (
        <ToastItem
          key={item.id}
          item={item}
          language={language}
          onDismiss={onDismiss}
          onOpenReleaseNotes={onOpenReleaseNotes}
        />
      ))}
    </div>
  );
};

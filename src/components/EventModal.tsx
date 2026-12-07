import React, { useMemo, useState } from 'react';
import { AppSettings, CalendarEvent, EventCategory } from '../types/calendar';
import { analyzeSchedulingConflicts } from '../utils/conflicts';
import { formatJalaliFull, isoToJalali, jalaliToIso, jalaaliMonthLength } from '../utils/calendars';
import { JALALI_MONTHS_EN, JALALI_MONTHS_FA, localizeDigits, toLatinDigits, TRANSLATIONS } from '../i18n/translations';
import { CloseIcon } from './Icons';

interface EventModalProps {
  initialEvent?: CalendarEvent | null;
  defaultDateIso: string;
  defaultStartTime?: string;
  existingEvents: CalendarEvent[];
  settings: AppSettings;
  onSave: (data: Omit<CalendarEvent, 'id' | 'createdAt'>, existingId?: string) => void;
  onClose: () => void;
}

export const EventModal: React.FC<EventModalProps> = ({
  initialEvent,
  defaultDateIso,
  defaultStartTime,
  existingEvents,
  settings,
  onSave,
  onClose,
}) => {
  const lang = settings.language;
  const t = TRANSLATIONS[lang];

  const initialIso = initialEvent?.dateIso || defaultDateIso;
  const initJ = isoToJalali(initialIso);

  const [title, setTitle] = useState(initialEvent?.title || '');
  const [jy, setJy] = useState(initJ.jy);
  const [jyInput, setJyInput] = useState(String(initJ.jy));
  const [jm, setJm] = useState(initJ.jm);
  const [jd, setJd] = useState(initJ.jd);
  const [jdInput, setJdInput] = useState(String(initJ.jd));
  const [startTime, setStartTime] = useState(initialEvent?.startTime || defaultStartTime || '10:00');
  const [endTime, setEndTime] = useState(initialEvent?.endTime || '11:00');
  const [category, setCategory] = useState<EventCategory>(initialEvent?.category || 'work');
  const [reminderMinutes, setReminderMinutes] = useState<number>(initialEvent?.reminderMinutes ?? 15);
  const [notes, setNotes] = useState(initialEvent?.notes || '');

  const safeJy = Number.isFinite(jy) ? Math.min(1650, Math.max(1200, jy)) : initJ.jy;
  const safeJm = Number.isFinite(jm) ? Math.min(12, Math.max(1, jm)) : initJ.jm;
  const maxDayForMonth = jalaaliMonthLength(safeJy, safeJm);
  const safeJd = Number.isFinite(jd) ? Math.min(maxDayForMonth, Math.max(1, jd)) : 1;

  const dateIso = useMemo(
    () => jalaliToIso(safeJy, safeJm, safeJd),
    [safeJy, safeJm, safeJd]
  );

  const conflictInfo = useMemo(
    () =>
      analyzeSchedulingConflicts(
        { id: initialEvent?.id, dateIso, startTime, endTime },
        existingEvents,
        settings
      ),
    [dateIso, endTime, existingEvents, initialEvent?.id, settings, startTime]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const normalizedEnd = endTime < startTime ? startTime : endTime;
    onSave(
      {
        title: title.trim(),
        dateIso,
        startTime,
        endTime: normalizedEnd,
        category,
        reminderMinutes,
        notes: notes.trim() || undefined,
      },
      initialEvent?.id
    );
  };

  const categories: EventCategory[] = ['work', 'personal', 'health', 'finance', 'occasion'];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="hengam-themed-panel w-full max-w-lg rounded-2xl border border-[var(--border-hairline)] p-5"
      >
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            {initialEvent ? t.edit : t.addEvent}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              {t.title}
            </label>
            <input
              type="text"
              dir="auto"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
            />
          </div>

          {/* Jalali Date Picker */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium text-[var(--text-secondary)]">{t.date}</label>
              <span className="text-[11px] text-[var(--text-muted)]">{formatJalaliFull(dateIso, lang)}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                inputMode="numeric"
                dir="ltr"
                value={localizeDigits(jdInput, lang)}
                onChange={(e) => {
                  const clean = toLatinDigits(e.target.value).replace(/\D/g, '').slice(0, 2);
                  setJdInput(clean);
                  const val = parseInt(clean, 10);
                  if (!Number.isNaN(val) && val >= 1) {
                    setJd(Math.min(maxDayForMonth, val));
                  }
                }}
                onBlur={() => setJdInput(String(safeJd))}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] tabular-nums focus:outline-none"
              />
              <select
                value={jm}
                onChange={(e) => setJm(Number(e.target.value))}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
              >
                {JALALI_MONTHS_FA.map((mFa, idx) => (
                  <option key={mFa} value={idx + 1}>
                    {lang === 'fa' ? mFa : JALALI_MONTHS_EN[idx]}
                  </option>
                ))}
              </select>
              <input
                type="text"
                inputMode="numeric"
                dir="ltr"
                value={localizeDigits(jyInput, lang)}
                onChange={(e) => {
                  const clean = toLatinDigits(e.target.value).replace(/\D/g, '').slice(0, 4);
                  setJyInput(clean);
                  const val = parseInt(clean, 10);
                  if (clean.length === 4 && !Number.isNaN(val) && val >= 1200 && val <= 1650) {
                    setJy(val);
                  }
                }}
                onBlur={() => setJyInput(String(safeJy))}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] tabular-nums focus:outline-none"
              />
            </div>
          </div>

          {/* Time Range */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                {t.startTime}
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => {
                  const nextStart = e.target.value;
                  setStartTime(nextStart);
                  if (endTime < nextStart) {
                    setEndTime(nextStart);
                  }
                }}
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] tabular-nums focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                {t.endTime}
              </label>
              <input
                type="time"
                value={endTime}
                min={startTime}
                onChange={(e) => {
                  const nextEnd = e.target.value;
                  setEndTime(nextEnd < startTime ? startTime : nextEnd);
                }}
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] tabular-nums focus:outline-none"
              />
            </div>
          </div>

          {/* Smart Conflict, Rest Protection & Holiday Alerts */}
          {(conflictInfo.overlappingEvents.length > 0 ||
            conflictInfo.restOverlap ||
            conflictInfo.isOfficialHoliday) && (
            <div className="space-y-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3 text-xs">
              {conflictInfo.isOfficialHoliday && (
                <div className="text-[var(--holiday-text)]">
                  <span className="font-semibold">{t.holidayWarning}</span>{' '}
                  <span className="opacity-85">({conflictInfo.holidayTitles.join(' · ')})</span>
                </div>
              )}

              {conflictInfo.restOverlap && (
                <div className="font-semibold text-[var(--observance-text)]">
                  {t.restWarning}
                </div>
              )}

              {conflictInfo.overlappingEvents.length > 0 && (
                <div className="font-semibold text-[var(--observance-text)]">
                  {t.conflictWarning}:{' '}
                  {conflictInfo.overlappingEvents.map((e) => e.title).join('، ')}
                </div>
              )}

              {(conflictInfo.overlappingEvents.length > 0 || conflictInfo.restOverlap) &&
                conflictInfo.suggestedStartTime &&
                conflictInfo.suggestedEndTime && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[var(--text-secondary)]">
                    <span>
                      {t.suggestedSlot}:{' '}
                      <strong className="tabular-nums text-[var(--text-primary)]">
                        {localizeDigits(
                          `${conflictInfo.suggestedStartTime} – ${conflictInfo.suggestedEndTime}`,
                          lang
                        )}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setStartTime(conflictInfo.suggestedStartTime!);
                        setEndTime(conflictInfo.suggestedEndTime!);
                      }}
                      className="rounded-md bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent-primary)] border border-[var(--border-hairline)] hover:border-[var(--border-strong)]"
                    >
                      {t.applySuggestion}
                    </button>
                  </div>
                )}
            </div>
          )}

          {/* Category & Reminder */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                {t.category}
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as EventCategory)}
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {t.categories[cat]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
                {t.reminder}
              </label>
              <select
                value={reminderMinutes}
                onChange={(e) => setReminderMinutes(Number(e.target.value))}
                className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
              >
                <option value={-1}>{t.reminderOptions.none}</option>
                <option value={0}>{t.reminderOptions.atTime}</option>
                <option value={15}>{t.reminderOptions.m15}</option>
                <option value={30}>{t.reminderOptions.m30}</option>
                <option value={60}>{t.reminderOptions.m60}</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              {t.notes}
            </label>
            <textarea
              dir="auto"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full resize-none rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--border-hairline)] px-4 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[var(--accent-primary)] px-5 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:opacity-90"
            >
              {t.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

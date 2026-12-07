import React, { useEffect, useMemo, useState } from 'react';
import { AppSettings, CalendarEvent, CustomOccasion } from '../types/calendar';
import {
  formatGregorianFull,
  formatHijriFull,
  formatImperialFull,
  formatJalaliFull,
  gregorianMonthLength,
  jalaaliMonthLength,
  jalaliToIso,
  toIsoDate,
} from '../utils/calendars';
import { getEventSymbolForHoliday } from '../data/holidays';
import { buildDateSnapshot } from '../utils/timeTravel';
import {
  GREGORIAN_MONTHS_EN,
  GREGORIAN_MONTHS_FA,
  JALALI_MONTHS_EN,
  JALALI_MONTHS_FA,
  localizeDigits,
  toLatinDigits,
  TRANSLATIONS,
  WEEKDAYS_EN_FULL,
  WEEKDAYS_FA_FULL,
} from '../i18n/translations';
import {
  CategoryIcon,
  CloseIcon,
  DayEventSymbolIcon,
  ImperialCrownIcon,
  TimeTravelIcon,
} from './Icons';

interface TimeTravelModalProps {
  initialIso: string;
  todayIso: string;
  events: CalendarEvent[];
  customOccasions: CustomOccasion[];
  settings: AppSettings;
  onActivateSnapshotInCalendar: (targetIso: string) => void;
  onReturnToToday: () => void;
  onClose: () => void;
}

export const TimeTravelModal: React.FC<TimeTravelModalProps> = ({
  initialIso,
  todayIso,
  events,
  customOccasions,
  settings,
  onActivateSnapshotInCalendar,
  onReturnToToday,
  onClose,
}) => {
  const lang = settings.language;
  const t = TRANSLATIONS[lang];
  const [targetIso, setTargetIso] = useState<string>(initialIso);
  const [inputMode, setInputMode] = useState<'jalali' | 'gregorian'>('jalali');

  const snapshot = useMemo(
    () => buildDateSnapshot(targetIso, todayIso, events, customOccasions, settings),
    [customOccasions, events, settings, targetIso, todayIso]
  );

  const [jyInput, setJyInput] = useState<string>(String(snapshot.jalali.jy));
  const [gyInput, setGyInput] = useState<string>(String(snapshot.gregorian.gy));

  useEffect(() => {
    setJyInput(String(snapshot.jalali.jy));
    setGyInput(String(snapshot.gregorian.gy));
  }, [snapshot.jalali.jy, snapshot.gregorian.gy]);

  const weekdayName =
    lang === 'fa' ? WEEKDAYS_FA_FULL[snapshot.weekdayIndex] : WEEKDAYS_EN_FULL[snapshot.weekdayIndex];

  const relativeLabel =
    snapshot.daysDelta === 0
      ? t.todayLabel
      : snapshot.daysDelta === 1
      ? t.tomorrow
      : snapshot.daysDelta > 0
      ? `${localizeDigits(snapshot.daysDelta, lang)} ${t.daysAhead}`
      : `${localizeDigits(Math.abs(snapshot.daysDelta), lang)} ${t.daysAgo}`;

  const jumpYears = (deltaYears: number) => {
    const nextJy = Math.min(1650, Math.max(1200, snapshot.jalali.jy + deltaYears));
    const safeJd = Math.min(jalaaliMonthLength(nextJy, snapshot.jalali.jm), snapshot.jalali.jd);
    setTargetIso(jalaliToIso(nextJy, snapshot.jalali.jm, safeJd));
  };

  const jumpMonths = (deltaMonths: number) => {
    let totalMonths = snapshot.jalali.jy * 12 + (snapshot.jalali.jm - 1) + deltaMonths;
    const minTotal = 1200 * 12;
    const maxTotal = 1650 * 12 + 11;
    totalMonths = Math.min(maxTotal, Math.max(minTotal, totalMonths));
    const nextJy = Math.floor(totalMonths / 12);
    const nextJm = (totalMonths % 12) + 1;
    const safeJd = Math.min(jalaaliMonthLength(nextJy, nextJm), snapshot.jalali.jd);
    setTargetIso(jalaliToIso(nextJy, nextJm, safeJd));
  };

  const inputClass =
    'w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs font-medium text-[var(--text-primary)] tabular-nums focus:border-[var(--border-strong)] focus:outline-none';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="hengam-themed-panel flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <TimeTravelIcon className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                {t.timeTravelTitle}
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                {t.timeTravelSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {/* Date Selector Controls */}
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/45 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setInputMode('jalali')}
                  className={`rounded-md px-3 py-1 font-semibold transition-colors ${
                    inputMode === 'jalali'
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {t.jalaliCalendar}
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode('gregorian')}
                  className={`rounded-md px-3 py-1 font-semibold transition-colors ${
                    inputMode === 'gregorian'
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {t.gregorianCalendar}
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-[var(--text-muted)]">{t.timeTravelJumpQuick}:</span>
                {[
                  { label: lang === 'fa' ? '۱۰ سال قبل' : '-10y', fn: () => jumpYears(-10) },
                  { label: lang === 'fa' ? '۱ سال قبل' : '-1y', fn: () => jumpYears(-1) },
                  { label: lang === 'fa' ? '۱ ماه قبل' : '-1m', fn: () => jumpMonths(-1) },
                  { label: lang === 'fa' ? '۱ ماه بعد' : '+1m', fn: () => jumpMonths(1) },
                  { label: lang === 'fa' ? '۱ سال بعد' : '+1y', fn: () => jumpYears(1) },
                  { label: lang === 'fa' ? '۱۰ سال بعد' : '+10y', fn: () => jumpYears(10) },
                ].map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={chip.fn}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            {inputMode === 'jalali' ? (
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    {t.dayLabel}
                  </label>
                  <select
                    value={snapshot.jalali.jd}
                    onChange={(e) =>
                      setTargetIso(
                        jalaliToIso(snapshot.jalali.jy, snapshot.jalali.jm, Number(e.target.value))
                      )
                    }
                    className={inputClass}
                  >
                    {Array.from(
                      { length: jalaaliMonthLength(snapshot.jalali.jy, snapshot.jalali.jm) },
                      (_, i) => i + 1
                    ).map((d) => (
                      <option key={d} value={d}>
                        {localizeDigits(d, lang)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    {t.monthLabel}
                  </label>
                  <select
                    value={snapshot.jalali.jm}
                    onChange={(e) => {
                      const nextM = Number(e.target.value);
                      const safeD = Math.min(
                        jalaaliMonthLength(snapshot.jalali.jy, nextM),
                        snapshot.jalali.jd
                      );
                      setTargetIso(jalaliToIso(snapshot.jalali.jy, nextM, safeD));
                    }}
                    className={inputClass}
                  >
                    {JALALI_MONTHS_FA.map((mFa, idx) => (
                      <option key={mFa} value={idx + 1}>
                        {localizeDigits(idx + 1, lang)} - {lang === 'fa' ? mFa : JALALI_MONTHS_EN[idx]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    {t.yearLabel}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    value={localizeDigits(jyInput, lang)}
                    onChange={(e) => {
                      const clean = toLatinDigits(e.target.value).replace(/\D/g, '').slice(0, 4);
                      setJyInput(clean);
                      const val = Number(clean);
                      if (clean.length === 4 && val >= 1200 && val <= 1650) {
                        const safeD = Math.min(
                          jalaaliMonthLength(val, snapshot.jalali.jm),
                          snapshot.jalali.jd
                        );
                        setTargetIso(jalaliToIso(val, snapshot.jalali.jm, safeD));
                      }
                    }}
                    onBlur={() => setJyInput(String(snapshot.jalali.jy))}
                    className={inputClass}
                  />
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    {t.dayLabel}
                  </label>
                  <select
                    value={snapshot.gregorian.gd}
                    onChange={(e) =>
                      setTargetIso(
                        toIsoDate(
                          snapshot.gregorian.gy,
                          snapshot.gregorian.gm,
                          Number(e.target.value)
                        )
                      )
                    }
                    className={inputClass}
                  >
                    {Array.from(
                      { length: gregorianMonthLength(snapshot.gregorian.gy, snapshot.gregorian.gm) },
                      (_, i) => i + 1
                    ).map((d) => (
                      <option key={d} value={d}>
                        {localizeDigits(d, lang)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    {t.monthLabel}
                  </label>
                  <select
                    value={snapshot.gregorian.gm}
                    onChange={(e) => {
                      const nextM = Number(e.target.value);
                      const safeD = Math.min(
                        gregorianMonthLength(snapshot.gregorian.gy, nextM),
                        snapshot.gregorian.gd
                      );
                      setTargetIso(toIsoDate(snapshot.gregorian.gy, nextM, safeD));
                    }}
                    className={inputClass}
                  >
                    {GREGORIAN_MONTHS_EN.map((mEn, idx) => (
                      <option key={mEn} value={idx + 1}>
                        {localizeDigits(idx + 1, lang)} - {lang === 'fa' ? GREGORIAN_MONTHS_FA[idx] : mEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    {t.yearLabel}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    value={localizeDigits(gyInput, lang)}
                    onChange={(e) => {
                      const clean = toLatinDigits(e.target.value).replace(/\D/g, '').slice(0, 4);
                      setGyInput(clean);
                      const val = Number(clean);
                      if (clean.length === 4 && val >= 1820 && val <= 2270) {
                        const safeD = Math.min(
                          gregorianMonthLength(val, snapshot.gregorian.gm),
                          snapshot.gregorian.gd
                        );
                        setTargetIso(toIsoDate(val, snapshot.gregorian.gm, safeD));
                      }
                    }}
                    onBlur={() => setGyInput(String(snapshot.gregorian.gy))}
                    className={inputClass}
                  />
                </div>
              </div>
            )}
          </div>

          {/* 4-Calendar Target Date Snapshot Card */}
          <div className="rounded-2xl border border-[var(--paper-card-edge)] bg-[var(--paper-card-bg)] p-4 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
              <div className="flex items-center gap-3">
                <span
                  className={`text-4xl font-bold leading-none tabular-nums ${
                    snapshot.isHoliday ? 'text-[var(--holiday-text)]' : 'text-[var(--text-primary)]'
                  }`}
                >
                  {localizeDigits(snapshot.jalali.jd, lang)}
                </span>
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-sm font-bold ${
                        snapshot.isHoliday ? 'text-[var(--holiday-text)]' : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {weekdayName}
                    </span>
                    <span className="text-[11px] font-medium text-[var(--accent-primary)]">
                      · {relativeLabel}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                    {formatJalaliFull(targetIso, lang)}
                  </div>
                </div>
              </div>

              <span
                className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                  snapshot.isHoliday
                    ? 'bg-[var(--holiday-bg)] text-[var(--holiday-text)]'
                    : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {snapshot.isHoliday ? t.timeTravelHolidayStatus : t.timeTravelWorkdayStatus}
              </span>
            </div>

            {/* All 4 Calendars Grid */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5">
                <div className="text-[10.5px] text-[var(--text-muted)]">{t.jalaliCalendar}</div>
                <div className="mt-1 font-semibold text-[var(--text-primary)] tabular-nums">
                  {formatJalaliFull(targetIso, lang)}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5">
                <div className="flex items-center gap-1 text-[10.5px] text-[var(--text-muted)]">
                  <ImperialCrownIcon className="w-3 h-3 text-[var(--accent-primary)]" />
                  <span>{t.imperialCalendar}</span>
                </div>
                <div className="mt-1 font-semibold text-[var(--text-primary)] tabular-nums">
                  {formatImperialFull(targetIso, lang)}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5">
                <div className="text-[10.5px] text-[var(--text-muted)]">{t.gregorianCalendar}</div>
                <div className="mt-1 font-semibold text-[var(--text-primary)] tabular-nums">
                  {formatGregorianFull(targetIso, lang)}
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5">
                <div className="text-[10.5px] text-[var(--text-muted)]">{t.hijriCalendar}</div>
                <div className="mt-1 font-semibold text-[var(--text-primary)] tabular-nums">
                  {formatHijriFull(targetIso, lang)}
                </div>
              </div>
            </div>

            {/* Event Layers, Great Figures, and Personal Events on Target Date */}
            <div className="space-y-2 border-t border-[var(--border-hairline)] pt-3">
              <div className="font-semibold text-[var(--text-secondary)]">
                {t.holidaysAndOccasions} & {t.eventsAndReminders}
              </div>

              {snapshot.holidays.length === 0 &&
              snapshot.greatFigures.length === 0 &&
              snapshot.personalEvents.length === 0 &&
              snapshot.customOccasions.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[var(--border-hairline)] py-3 text-center text-[11px] text-[var(--text-muted)]">
                  {t.timeTravelNoEvents}
                </p>
              ) : (
                <div className="space-y-1.5">
                  {snapshot.holidays.map((h) => (
                    <div
                      key={h.id}
                      className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs ${
                        h.isOfficialHoliday
                          ? 'bg-[var(--holiday-bg)] text-[var(--holiday-text)] font-semibold'
                          : 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                      }`}
                    >
                      <DayEventSymbolIcon kind={getEventSymbolForHoliday(h)} className="w-4 h-4 shrink-0" />
                      <span>{lang === 'fa' ? h.titleFa : h.titleEn}</span>
                    </div>
                  ))}

                  {snapshot.greatFigures
                    .filter((fig) => !snapshot.holidays.some((h) => h.id === fig.id))
                    .map((fig) => (
                      <div
                        key={fig.id}
                        className="flex items-start gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2"
                      >
                        <DayEventSymbolIcon kind="great-figure" className="w-4 h-4 shrink-0 mt-0.5" />
                        <div>
                          <div className="font-semibold text-[var(--text-primary)]">
                            {lang === 'fa' ? fig.titleFa : fig.titleEn}
                          </div>
                          <div className="text-[11px] text-[var(--text-secondary)]">
                            {lang === 'fa' ? fig.summaryFa : fig.summaryEn}
                          </div>
                        </div>
                      </div>
                    ))}

                  {snapshot.customOccasions.map((occ) => (
                    <div
                      key={occ.id}
                      className="flex items-center gap-2 rounded-lg bg-[var(--accent-soft)] px-3 py-2 text-xs font-medium text-[var(--accent-primary)]"
                    >
                      <span>{lang === 'fa' ? occ.titleFa : occ.titleEn}</span>
                    </div>
                  ))}

                  {snapshot.personalEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2"
                    >
                      <div className="flex items-center gap-2">
                        <CategoryIcon category={ev.category} className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                        <span dir="auto" className="font-medium text-[var(--text-primary)]">
                          {ev.title}
                        </span>
                      </div>
                      <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                        {localizeDigits(`${ev.startTime}–${ev.endTime}`, lang)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] px-5 py-3.5">
          <button
            type="button"
            onClick={() => {
              setTargetIso(todayIso);
              onReturnToToday();
            }}
            className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            {t.timeTravelReturnToday}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[var(--border-hairline)] px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              {t.close}
            </button>
            <button
              type="button"
              onClick={() => {
                onActivateSnapshotInCalendar(targetIso);
                onClose();
              }}
              className="rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-contrast)] hover:opacity-90"
            >
              {t.timeTravelInspectCalendar}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

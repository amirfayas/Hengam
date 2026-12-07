import React, { useEffect, useMemo, useState } from 'react';
import { Language } from '../types/calendar';
import {
  formatGregorianFull,
  formatHijriFull,
  formatImperialFull,
  formatJalaliFull,
  getDaysDifference,
  getPersianWeekdayIndex,
  gregorianMonthLength,
  hijriToIso,
  imperialMonthLength,
  imperialToIso,
  isLeapGregorianYear,
  isLeapImperialYear,
  isLeapJalaaliYear,
  isoToHijri,
  isoToImperial,
  isoToJalali,
  jalaaliMonthLength,
  jalaliToIso,
  parseIsoDate,
  toIsoDate,
} from '../utils/calendars';
import {
  GREGORIAN_MONTHS_EN,
  GREGORIAN_MONTHS_FA,
  HIJRI_MONTHS_EN,
  HIJRI_MONTHS_FA,
  JALALI_MONTHS_EN,
  JALALI_MONTHS_FA,
  localizeDigits,
  toLatinDigits,
  TRANSLATIONS,
  WEEKDAYS_EN_FULL,
  WEEKDAYS_FA_FULL,
} from '../i18n/translations';
import { CloseIcon, ConverterArrowsIcon } from './Icons';

interface DateConverterModalProps {
  initialIso: string;
  todayIso: string;
  language: Language;
  onJumpToDate: (iso: string) => void;
  onClose: () => void;
}

export const DateConverterModal: React.FC<DateConverterModalProps> = ({
  initialIso,
  todayIso,
  language,
  onJumpToDate,
  onClose,
}) => {
  const t = TRANSLATIONS[language];
  const [activeIso, setActiveIso] = useState<string>(initialIso);

  const jalali = useMemo(() => isoToJalali(activeIso), [activeIso]);
  const imperial = useMemo(() => isoToImperial(activeIso), [activeIso]);
  const gregorian = useMemo(() => parseIsoDate(activeIso), [activeIso]);
  const hijri = useMemo(() => isoToHijri(activeIso), [activeIso]);

  const [jyInput, setJyInput] = useState<string>(String(jalali.jy));
  const [iyInput, setIyInput] = useState<string>(String(imperial.iy));
  const [gyInput, setGyInput] = useState<string>(String(gregorian.gy));
  const [hyInput, setHyInput] = useState<string>(String(hijri.hy));

  useEffect(() => {
    setJyInput(String(jalali.jy));
    setIyInput(String(imperial.iy));
    setGyInput(String(gregorian.gy));
    setHyInput(String(hijri.hy));
  }, [jalali.jy, imperial.iy, gregorian.gy, hijri.hy]);

  const maxJalaliDay = jalaaliMonthLength(jalali.jy, jalali.jm);
  const maxImperialDay = imperialMonthLength(imperial.iy, imperial.im);
  const maxGregorianDay = gregorianMonthLength(gregorian.gy, gregorian.gm);

  const updateFromJalali = (jy: number, jm: number, jd: number) => {
    const safeYear = Math.min(1650, Math.max(1200, jy));
    const safeMonth = Math.min(12, Math.max(1, jm));
    const safeDay = Math.min(jalaaliMonthLength(safeYear, safeMonth), Math.max(1, jd));
    setActiveIso(jalaliToIso(safeYear, safeMonth, safeDay));
  };

  const updateFromImperial = (iy: number, im: number, id: number) => {
    const safeYear = Math.min(2830, Math.max(2380, iy));
    const safeMonth = Math.min(12, Math.max(1, im));
    const safeDay = Math.min(imperialMonthLength(safeYear, safeMonth), Math.max(1, id));
    setActiveIso(imperialToIso(safeYear, safeMonth, safeDay));
  };

  const updateFromGregorian = (gy: number, gm: number, gd: number) => {
    const safeYear = Math.min(2270, Math.max(1820, gy));
    const safeMonth = Math.min(12, Math.max(1, gm));
    const safeDay = Math.min(gregorianMonthLength(safeYear, safeMonth), Math.max(1, gd));
    setActiveIso(toIsoDate(safeYear, safeMonth, safeDay));
  };

  const updateFromHijri = (hy: number, hm: number, hd: number) => {
    const safeYear = Math.min(1700, Math.max(1250, hy));
    const safeMonth = Math.min(12, Math.max(1, hm));
    const safeDay = Math.min(30, Math.max(1, hd));
    setActiveIso(hijriToIso(safeYear, safeMonth, safeDay));
  };

  const weekdayIdx = getPersianWeekdayIndex(activeIso);
  const weekdayName =
    language === 'fa' ? WEEKDAYS_FA_FULL[weekdayIdx] : WEEKDAYS_EN_FULL[weekdayIdx];
  const diffFromToday = getDaysDifference(todayIso, activeIso);

  const relativeLabel =
    diffFromToday === 0
      ? t.todayLabel
      : diffFromToday === 1
      ? t.tomorrow
      : diffFromToday > 0
      ? `${localizeDigits(diffFromToday, language)} ${t.daysAhead}`
      : `${localizeDigits(Math.abs(diffFromToday), language)} ${t.daysAgo}`;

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
        className="hengam-themed-panel flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-primary)]">
              <ConverterArrowsIcon className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[var(--text-primary)]">
                {t.dateConverter}
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                {t.dateConverterSubtitle}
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

        {/* 4 Synchronized Calendar Input Panels */}
        <div className="flex-1 overflow-y-auto">
          <div className="grid grid-cols-1 gap-3 p-5 sm:grid-cols-2 lg:grid-cols-4">
            {/* 1. Jalali Panel */}
            <div className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--text-primary)]">
                  {t.jalaliCalendar}
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {isLeapJalaaliYear(jalali.jy) ? t.leapYearLabel : t.commonYearLabel}
                </span>
              </div>

              <div className="space-y-2">
                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    {t.yearLabel}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    value={localizeDigits(jyInput, language)}
                    onChange={(e) => {
                      const clean = toLatinDigits(e.target.value).replace(/\D/g, '').slice(0, 4);
                      setJyInput(clean);
                      const n = Number(clean);
                      if (clean.length === 4 && n >= 1200 && n <= 1650) {
                        updateFromJalali(n, jalali.jm, jalali.jd);
                      }
                    }}
                    onBlur={() => setJyInput(String(jalali.jy))}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    {t.monthLabel}
                  </label>
                  <select
                    value={jalali.jm}
                    onChange={(e) => updateFromJalali(jalali.jy, Number(e.target.value), jalali.jd)}
                    className={inputClass}
                  >
                    {JALALI_MONTHS_FA.map((mFa, idx) => (
                      <option key={mFa} value={idx + 1}>
                        {localizeDigits(idx + 1, language)} -{' '}
                        {language === 'fa' ? mFa : JALALI_MONTHS_EN[idx]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    {t.dayLabel}
                  </label>
                  <select
                    value={jalali.jd}
                    onChange={(e) => updateFromJalali(jalali.jy, jalali.jm, Number(e.target.value))}
                    className={inputClass}
                  >
                    {Array.from({ length: maxJalaliDay }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={d}>
                        {localizeDigits(d, language)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* 2. Imperial (Shahanshahi) Panel */}
            <div className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--text-primary)]">
                  {t.imperialCalendar}
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {isLeapImperialYear(imperial.iy) ? t.leapYearLabel : t.commonYearLabel}
                </span>
              </div>

              <div className="space-y-2">
                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    {t.yearLabel}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    value={localizeDigits(iyInput, language)}
                    onChange={(e) => {
                      const clean = toLatinDigits(e.target.value).replace(/\D/g, '').slice(0, 4);
                      setIyInput(clean);
                      const n = Number(clean);
                      if (clean.length === 4 && n >= 2380 && n <= 2830) {
                        updateFromImperial(n, imperial.im, imperial.id);
                      }
                    }}
                    onBlur={() => setIyInput(String(imperial.iy))}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    {t.monthLabel}
                  </label>
                  <select
                    value={imperial.im}
                    onChange={(e) => updateFromImperial(imperial.iy, Number(e.target.value), imperial.id)}
                    className={inputClass}
                  >
                    {JALALI_MONTHS_FA.map((mFa, idx) => (
                      <option key={`imp-${mFa}`} value={idx + 1}>
                        {localizeDigits(idx + 1, language)} -{' '}
                        {language === 'fa' ? mFa : JALALI_MONTHS_EN[idx]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    {t.dayLabel}
                  </label>
                  <select
                    value={imperial.id}
                    onChange={(e) => updateFromImperial(imperial.iy, imperial.im, Number(e.target.value))}
                    className={inputClass}
                  >
                    {Array.from({ length: maxImperialDay }, (_, i) => i + 1).map((d) => (
                      <option key={`imp-d-${d}`} value={d}>
                        {localizeDigits(d, language)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* 3. Gregorian Panel */}
            <div className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--text-primary)]">
                  {t.gregorianCalendar}
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">
                  {isLeapGregorianYear(gregorian.gy) ? t.leapYearLabel : t.commonYearLabel}
                </span>
              </div>

              <div className="space-y-2">
                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    {t.yearLabel}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    value={localizeDigits(gyInput, language)}
                    onChange={(e) => {
                      const clean = toLatinDigits(e.target.value).replace(/\D/g, '').slice(0, 4);
                      setGyInput(clean);
                      const n = Number(clean);
                      if (clean.length === 4 && n >= 1820 && n <= 2270) {
                        updateFromGregorian(n, gregorian.gm, gregorian.gd);
                      }
                    }}
                    onBlur={() => setGyInput(String(gregorian.gy))}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    {t.monthLabel}
                  </label>
                  <select
                    value={gregorian.gm}
                    onChange={(e) =>
                      updateFromGregorian(gregorian.gy, Number(e.target.value), gregorian.gd)
                    }
                    className={inputClass}
                  >
                    {GREGORIAN_MONTHS_EN.map((mEn, idx) => (
                      <option key={mEn} value={idx + 1}>
                        {localizeDigits(idx + 1, language)} -{' '}
                        {language === 'fa' ? GREGORIAN_MONTHS_FA[idx] : mEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    {t.dayLabel}
                  </label>
                  <select
                    value={gregorian.gd}
                    onChange={(e) =>
                      updateFromGregorian(gregorian.gy, gregorian.gm, Number(e.target.value))
                    }
                    className={inputClass}
                  >
                    {Array.from({ length: maxGregorianDay }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={d}>
                        {localizeDigits(d, language)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* 4. Hijri Qamari Panel */}
            <div className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--text-primary)]">
                  {t.hijriCalendar}
                </span>
                <span className="text-[11px] text-[var(--text-muted)]">Umm al-Qura</span>
              </div>

              <div className="space-y-2">
                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    {t.yearLabel}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    value={localizeDigits(hyInput, language)}
                    onChange={(e) => {
                      const clean = toLatinDigits(e.target.value).replace(/\D/g, '').slice(0, 4);
                      setHyInput(clean);
                      const n = Number(clean);
                      if (clean.length === 4 && n >= 1250 && n <= 1700) {
                        updateFromHijri(n, hijri.hm, hijri.hd);
                      }
                    }}
                    onBlur={() => setHyInput(String(hijri.hy))}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    {t.monthLabel}
                  </label>
                  <select
                    value={hijri.hm}
                    onChange={(e) => updateFromHijri(hijri.hy, Number(e.target.value), hijri.hd)}
                    className={inputClass}
                  >
                    {HIJRI_MONTHS_FA.map((mFa, idx) => (
                      <option key={mFa} value={idx + 1}>
                        {localizeDigits(idx + 1, language)} -{' '}
                        {language === 'fa' ? mFa : HIJRI_MONTHS_EN[idx]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                    {t.dayLabel}
                  </label>
                  <select
                    value={hijri.hd}
                    onChange={(e) => updateFromHijri(hijri.hy, hijri.hm, Number(e.target.value))}
                    className={inputClass}
                  >
                    {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={d}>
                        {localizeDigits(d, language)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Synchronized 4-Calendar Output Summary */}
          <div className="mx-5 mb-5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] pb-2.5">
              <span className="text-[11px] font-semibold text-[var(--text-muted)]">
                {t.conversionSummary}
              </span>
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)] tabular-nums">
                <span>{weekdayName}</span>
                <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
                <span className="text-[var(--accent-primary)]">{relativeLabel}</span>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4 text-xs tabular-nums">
              <div>
                <div className="text-[11px] text-[var(--text-muted)]">{t.jalaliCalendar}</div>
                <div className="mt-0.5 font-semibold text-[var(--text-primary)]">
                  {formatJalaliFull(activeIso, language)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[var(--text-muted)]">{t.imperialCalendar}</div>
                <div className="mt-0.5 font-semibold text-[var(--text-primary)]">
                  {formatImperialFull(activeIso, language)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[var(--text-muted)]">{t.gregorianCalendar}</div>
                <div className="mt-0.5 font-semibold text-[var(--text-primary)]">
                  {formatGregorianFull(activeIso, language)}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[var(--text-muted)]">{t.hijriCalendar}</div>
                <div className="mt-0.5 font-semibold text-[var(--text-primary)]">
                  {formatHijriFull(activeIso, language)}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] px-5 py-3.5">
          <button
            type="button"
            onClick={() => setActiveIso(todayIso)}
            className="rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            {t.resetToToday}
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--border-hairline)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
            >
              {t.close}
            </button>
            <button
              type="button"
              onClick={() => {
                onJumpToDate(activeIso);
                onClose();
              }}
              className="rounded-lg bg-[var(--accent-primary)] px-4 py-1.5 text-xs font-medium text-[var(--accent-contrast)] hover:opacity-90"
            >
              {t.jumpToCalendar}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

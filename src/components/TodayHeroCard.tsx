import React, { useCallback, useMemo, useRef } from 'react';
import { AppSettings, CalendarEvent, DayRecord, WeatherData } from '../types/calendar';
import {
  formatGregorianFull,
  formatHijriFull,
  getPersianWeekdayIndex,
  isoToJalali,
} from '../utils/calendars';
import { getHolidaysForDate, isIranFridayHoliday } from '../data/holidays';
import {
  JALALI_MONTHS_EN,
  JALALI_MONTHS_FA,
  localizeDigits,
  TRANSLATIONS,
  WEEKDAYS_EN_FULL,
  WEEKDAYS_FA_FULL,
} from '../i18n/translations';
import { formatTemperature } from '../services/weather';
import { PlusIcon, WeatherIcon } from './Icons';

interface TodayHeroCardProps {
  todayIso: string;
  selectedIso: string;
  events: CalendarEvent[];
  dayRecord?: DayRecord;
  weather: WeatherData | null;
  settings: AppSettings;
  onSelectToday: () => void;
  onAddEventForToday: () => void;
}

export const TodayHeroCard: React.FC<TodayHeroCardProps> = ({
  todayIso,
  selectedIso,
  events,
  dayRecord,
  weather,
  settings,
  onSelectToday,
  onAddEventForToday,
}) => {
  const lang = settings.language;
  const t = TRANSLATIONS[lang];
  const cardRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);

  const todayJ = useMemo(() => isoToJalali(todayIso), [todayIso]);
  const weekdayIdx = useMemo(() => getPersianWeekdayIndex(todayIso), [todayIso]);
  const weekdayName =
    lang === 'fa' ? WEEKDAYS_FA_FULL[weekdayIdx] : WEEKDAYS_EN_FULL[weekdayIdx];
  const monthName =
    lang === 'fa' ? JALALI_MONTHS_FA[todayJ.jm - 1] : JALALI_MONTHS_EN[todayJ.jm - 1];

  const todayHolidays = useMemo(
    () => getHolidaysForDate(todayIso, settings.holidayOriginsEnabled),
    [todayIso, settings.holidayOriginsEnabled]
  );

  const isTodayHoliday =
    todayHolidays.some((h) => h.isOfficialHoliday) || isIranFridayHoliday(todayIso);

  const todayEventsCount = useMemo(
    () => events.filter((e) => e.dateIso === todayIso).length,
    [events, todayIso]
  );

  const checklist = dayRecord?.checklist || [];
  const tasksDone = checklist.filter((c) => c.done).length;

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const px = Math.max(0, Math.min(1, x / rect.width));
    const py = Math.max(0, Math.min(1, y / rect.height));

    // Gentle architectural 3D tilt (-4deg..+4deg)
    const rx = (px - 0.5) * 6;
    const ry = (0.5 - py) * 6;

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      el.style.setProperty('--mx', `${x.toFixed(1)}px`);
      el.style.setProperty('--my', `${y.toFixed(1)}px`);
      el.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
      el.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
    });
  }, []);

  const handlePointerLeave = useCallback(() => {
    const el = cardRef.current;
    if (!el) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      el.style.setProperty('--mx', '50%');
      el.style.setProperty('--my', '50%');
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
    });
  }, []);

  return (
    <div className="flex w-full justify-center">
      <div
        ref={cardRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="hengam-hero-card group relative flex aspect-square w-full max-w-[348px] sm:max-w-[372px] flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 sm:p-6 shadow-[var(--shadow-elevated)] hover:border-[var(--border-strong)]"
      >
        {/* Interactive Mouse-Reactive Layers */}
        <div className="hengam-hero-ambient pointer-events-none absolute inset-0" />
        <div className="hengam-hero-grid pointer-events-none absolute inset-0" />
        <div className="hengam-hero-spotlight pointer-events-none absolute inset-0" />

        {/* Top Header Strip */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
            <span className="h-2 w-2 rounded-full bg-[var(--accent-primary)]" />
            <span>{t.todayHeroLabel}</span>
            <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
            <span className={isTodayHoliday ? 'text-[var(--holiday-text)]' : 'text-[var(--text-primary)]'}>
              {weekdayName}
            </span>
          </div>

          {weather && (
            <div
              className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)] tabular-nums"
              title={lang === 'fa' ? weather.cityFa : weather.cityEn}
            >
              <WeatherIcon condition={weather.condition} className="w-4 h-4 text-[var(--accent-primary)]" />
              <span>
                {localizeDigits(formatTemperature(weather.tempC, settings.tempUnit), lang)}°
                {settings.tempUnit}
              </span>
            </div>
          )}
        </div>

        {/* Center Hero Date Typography */}
        <div className="relative z-10 my-auto flex flex-col items-center text-center">
          <div
            className={`text-[4.5rem] sm:text-[5.25rem] font-bold leading-none tracking-tight tabular-nums select-none ${
              isTodayHoliday ? 'text-[var(--holiday-text)]' : 'text-[var(--text-primary)]'
            }`}
          >
            {localizeDigits(todayJ.jd, lang)}
          </div>
          <div className="mt-2 text-lg sm:text-xl font-bold text-[var(--text-primary)] tracking-tight">
            {monthName} {localizeDigits(todayJ.jy, lang)}
          </div>

          {(settings.showGregorian || settings.showHijri) && (
            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-xs text-[var(--text-secondary)] tabular-nums">
              {settings.showGregorian && <span>{formatGregorianFull(todayIso, lang)}</span>}
              {settings.showGregorian && settings.showHijri && (
                <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
              )}
              {settings.showHijri && <span>{formatHijriFull(todayIso, lang)}</span>}
            </div>
          )}

          {/* Today's Occasion or Calm Workday Line */}
          <div className="mt-3 max-w-full px-2">
            {todayHolidays.length > 0 ? (
              <p
                className={`line-clamp-2 text-xs font-medium ${
                  isTodayHoliday ? 'text-[var(--holiday-text)]' : 'text-[var(--observance-text)]'
                }`}
              >
                {todayHolidays
                  .slice(0, 2)
                  .map((h) => (lang === 'fa' ? h.titleFa : h.titleEn))
                  .join(' · ')}
              </p>
            ) : (
              <p className="text-[11px] text-[var(--text-muted)]">{t.noHolidaysToday}</p>
            )}
          </div>
        </div>

        {/* Bottom Footer Summary & Quick Actions */}
        <div className="relative z-10 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
          <div className="flex items-center gap-2 text-[11px] text-[var(--text-secondary)] tabular-nums">
            <span>
              {localizeDigits(todayEventsCount, lang)} {t.eventsCount}
            </span>
            <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
            <span>
              {localizeDigits(tasksDone, lang)}/{localizeDigits(checklist.length, lang)} {t.todayTasksLabel}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {selectedIso !== todayIso && (
              <button
                type="button"
                onClick={onSelectToday}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] backdrop-blur-sm transition-colors hover:bg-[var(--bg-subtle)]"
              >
                {t.focusOnToday}
              </button>
            )}
            <button
              type="button"
              onClick={onAddEventForToday}
              className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent-contrast)] transition-opacity hover:opacity-90"
            >
              <PlusIcon className="w-3 h-3" />
              <span>{t.addEvent}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

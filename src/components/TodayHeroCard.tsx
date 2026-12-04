import React, { useCallback, useMemo, useRef } from 'react';
import { ActiveThemeId, AppSettings, CalendarEvent, DayRecord, WeatherData } from '../types/calendar';
import {
  formatGregorianFull,
  formatHijriFull,
  getPersianWeekdayIndex,
  isoToJalali,
} from '../utils/calendars';
import { getHolidaysForDate, isIranFridayHoliday } from '../data/holidays';
import { DYNAMIC_THEME_CATALOG } from '../utils/themes';
import {
  JALALI_MONTHS_EN,
  JALALI_MONTHS_FA,
  localizeDigits,
  TRANSLATIONS,
  WEEKDAYS_EN_FULL,
  WEEKDAYS_FA_FULL,
} from '../i18n/translations';
import { formatTemperature } from '../services/weather';
import { PlusIcon, ThemeEmblemIcon, WeatherIcon } from './Icons';

interface TodayHeroCardProps {
  todayIso: string;
  selectedIso: string;
  events: CalendarEvent[];
  dayRecord?: DayRecord;
  weather: WeatherData | null;
  settings: AppSettings;
  activeTheme?: ActiveThemeId;
  onSelectToday: () => void;
  onAddEventForToday: () => void;
}

const HeroCornerAccent: React.FC<{ activeTheme?: ActiveThemeId }> = ({ activeTheme }) => {
  if (!activeTheme || !(activeTheme in DYNAMIC_THEME_CATALOG)) return null;

  switch (activeTheme) {
    case 'holiday-season':
      return (
        <svg width="58" height="58" viewBox="0 0 58 58" fill="none" className="opacity-85">
          {/* Holly sprig & crystal snowflake */}
          <ellipse cx="42" cy="14" rx="9" ry="4.5" fill="#15803D" transform="rotate(-24 42 14)" />
          <ellipse cx="47" cy="23" rx="9" ry="4.5" fill="#16A34A" transform="rotate(28 47 23)" />
          <circle cx="43" cy="19" r="2.8" fill="#DC2626" />
          <circle cx="48" cy="16" r="2.4" fill="#EF4444" />
          <circle cx="24" cy="12" r="2" fill="#38BDF8" opacity="0.7" />
          <path d="M16 20 L 22 20 M 19 17 L 19 23" stroke="#93C5FD" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'yalda':
      return (
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" className="opacity-80">
          <circle cx="32" cy="18" r="10" fill="#BE123C" />
          <path d="M28 8 L 30 3 L 32 6 L 34 3 L 36 8 Z" fill="#E11D48" />
          <circle cx="29" cy="17" r="1.6" fill="#FECDD3" />
          <circle cx="34" cy="21" r="1.4" fill="#FECDD3" />
        </svg>
      );
    case 'nowruz':
      return (
        <svg width="52" height="52" viewBox="0 0 52 52" fill="none" className="opacity-85">
          <path d="M48 6 Q 32 14, 22 24" stroke="#0F766E" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="32" cy="14" r="5" fill="#F9A8D4" />
          <circle cx="32" cy="14" r="2" fill="#FBBF24" />
          <circle cx="22" cy="24" r="4" fill="#FBCFE8" />
          <circle cx="22" cy="24" r="1.6" fill="#F59E0B" />
        </svg>
      );
    case 'eid-celebration':
      return (
        <svg width="46" height="46" viewBox="0 0 46 46" fill="none" className="opacity-85">
          <path d="M32 10 A 11 11 0 1 0 38 28 A 8 8 0 1 1 32 10 Z" fill="#F59E0B" />
          <circle cx="20" cy="14" r="2" fill="#10B981" />
        </svg>
      );
    case 'autumn-fest':
      return (
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" className="opacity-85">
          <path d="M32 8 Q 42 18, 30 30 Q 20 18, 32 8 Z" fill="#EA580C" />
          <circle cx="18" cy="16" r="3" fill="#F59E0B" opacity="0.8" />
        </svg>
      );
    case 'chaharshanbe-suri':
      return (
        <svg width="46" height="46" viewBox="0 0 46 46" fill="none" className="opacity-85">
          <path d="M32 8 C 40 18, 40 28, 32 34 C 24 28, 24 18, 32 8 Z" fill="#F97316" />
          <path d="M32 16 C 36 22, 36 28, 32 32 C 28 28, 28 22, 32 16 Z" fill="#FDE047" />
        </svg>
      );
    case 'love-day':
      return (
        <svg width="46" height="46" viewBox="0 0 46 46" fill="none" className="opacity-85">
          <path d="M31 15 C 36 9, 44 14, 31 28 C 18 14, 26 9, 31 15 Z" fill="#EC4899" />
        </svg>
      );
    case 'world-cup':
    case 'olympics':
    case 'winter-olympics':
      return (
        <div className="p-2 opacity-90">
          <ThemeEmblemIcon theme={activeTheme} className="w-7 h-7" />
        </div>
      );
    default:
      return null;
  }
};

const HeroBackdropArt: React.FC<{ activeTheme?: ActiveThemeId }> = ({ activeTheme }) => {
  if (!activeTheme || !(activeTheme in DYNAMIC_THEME_CATALOG)) return null;

  switch (activeTheme) {
    case 'holiday-season':
      return (
        <svg
          viewBox="0 0 360 90"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 w-full opacity-35"
          aria-hidden="true"
        >
          <path d="M0 90 L0 64 Q 80 42, 175 62 T 360 56 L 360 90 Z" fill="var(--accent-soft)" />
          {/* Subtle winter pine silhouettes */}
          <polygon points="34,36 22,66 46,66" fill="#15803D" opacity="0.45" />
          <polygon points="56,44 46,68 66,68" fill="#16A34A" opacity="0.4" />
          <polygon points="322,38 308,68 336,68" fill="#15803D" opacity="0.45" />
        </svg>
      );
    case 'world-cup':
      return (
        <svg
          viewBox="0 0 360 90"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 w-full opacity-30"
          aria-hidden="true"
        >
          <path d="M0 78 Q 180 46, 360 78 L 360 90 L 0 90 Z" fill="#16A34A" opacity="0.35" />
          <circle cx="180" cy="84" r="34" stroke="#15803D" strokeWidth="1.5" fill="none" />
        </svg>
      );
    case 'olympics':
      return (
        <svg
          viewBox="0 0 360 90"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 w-full opacity-25"
          aria-hidden="true"
        >
          <path d="M40 78 Q 180 44, 320 78" stroke="#D97706" strokeWidth="2" fill="none" />
          <circle cx="180" cy="60" r="24" stroke="#0284C7" strokeWidth="1.4" fill="none" />
        </svg>
      );
    case 'winter-olympics':
      return (
        <svg
          viewBox="0 0 360 90"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 w-full opacity-35"
          aria-hidden="true"
        >
          <polygon points="0,90 70,38 145,90" fill="#0284C7" opacity="0.22" />
          <polygon points="210,90 290,34 360,90" fill="#0369A1" opacity="0.24" />
        </svg>
      );
    case 'nowruz':
      return (
        <svg
          viewBox="0 0 360 90"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full opacity-35"
          aria-hidden="true"
        >
          <path d="M0 90 Q 95 54, 195 72 T 360 60 L 360 90 Z" fill="#10B981" opacity="0.25" />
        </svg>
      );
    default:
      return null;
  }
};

export const TodayHeroCard: React.FC<TodayHeroCardProps> = ({
  todayIso,
  selectedIso,
  events,
  dayRecord,
  weather,
  settings,
  activeTheme,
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
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-11 end-3 z-0 opacity-80"
        >
          <HeroCornerAccent activeTheme={activeTheme} />
        </div>
        <HeroBackdropArt activeTheme={activeTheme} />

        {/* Top Header Strip */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)]">
            {activeTheme && activeTheme in DYNAMIC_THEME_CATALOG ? (
              <ThemeEmblemIcon theme={activeTheme} className="w-4 h-4 shrink-0" />
            ) : (
              <span className="h-2 w-2 rounded-full bg-[var(--accent-primary)]" />
            )}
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

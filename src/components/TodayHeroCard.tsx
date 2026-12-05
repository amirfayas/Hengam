import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActiveThemeId, AppSettings, CalendarEvent, CustomOccasion, DayRecord, DynamicThemeId, WeatherData } from '../types/calendar';
import {
  formatGregorianFull,
  formatHijriFull,
  formatImperialFull,
  getPersianWeekdayIndex,
  isoToJalali,
  parseIsoDate,
} from '../utils/calendars';
import { getHolidaysForDate, isIranFridayHoliday, resolvePrimaryDaySymbol } from '../data/holidays';
import { getGreatFiguresForDate } from '../data/greatFigures';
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
import {
  BellIcon,
  ClockIcon,
  DayEventSymbolIcon,
  ImperialCrownIcon,
  PlusIcon,
  ThemeEmblemIcon,
  WeatherIcon,
} from './Icons';

interface TodayHeroCardProps {
  todayIso: string;
  selectedIso: string;
  events: CalendarEvent[];
  customOccasions?: CustomOccasion[];
  dayRecord?: DayRecord;
  weather: WeatherData | null;
  formattedClock: string;
  settings: AppSettings;
  activeTheme?: ActiveThemeId;
  blendedTheme?: DynamicThemeId | null;
  onSelectToday: () => void;
  onAddEventForToday: () => void;
}

export const HeroCornerAccent: React.FC<{
  activeTheme?: ActiveThemeId;
  compact?: boolean;
}> = ({ activeTheme, compact = false }) => {
  if (!activeTheme || !(activeTheme in DYNAMIC_THEME_CATALOG)) return null;

  const sizeWrapClass = compact ? 'scale-75 origin-center' : '';

  switch (activeTheme) {
    case 'new-year':
      return (
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none" className={`opacity-85 ${sizeWrapClass}`}>
          <path d="M30 8 V16 M30 28 V36 M16 22 H24 M36 22 H44 M20 12 L25 17 M35 27 L40 32 M40 12 L35 17 M25 27 L20 32" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="30" cy="22" r="3" fill="#EF4444" />
          <circle cx="14" cy="12" r="2" fill="#38BDF8" />
        </svg>
      );
    case 'holiday-season':
      return (
        <svg width="56" height="56" viewBox="0 0 58 58" fill="none" className={`opacity-85 ${sizeWrapClass}`}>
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
        <svg width="46" height="46" viewBox="0 0 48 48" fill="none" className={`opacity-80 ${sizeWrapClass}`}>
          <circle cx="32" cy="18" r="10" fill="#BE123C" />
          <path d="M28 8 L 30 3 L 32 6 L 34 3 L 36 8 Z" fill="#E11D48" />
          <circle cx="29" cy="17" r="1.6" fill="#FECDD3" />
          <circle cx="34" cy="21" r="1.4" fill="#FECDD3" />
        </svg>
      );
    case 'nowruz':
      return (
        <svg width="50" height="50" viewBox="0 0 52 52" fill="none" className={`opacity-85 ${sizeWrapClass}`}>
          <path d="M48 6 Q 32 14, 22 24" stroke="#0F766E" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="32" cy="14" r="5" fill="#F9A8D4" />
          <circle cx="32" cy="14" r="2" fill="#FBBF24" />
          <circle cx="22" cy="24" r="4" fill="#FBCFE8" />
          <circle cx="22" cy="24" r="1.6" fill="#F59E0B" />
        </svg>
      );
    case 'eid-celebration':
      return (
        <svg width="44" height="44" viewBox="0 0 46 46" fill="none" className={`opacity-85 ${sizeWrapClass}`}>
          <path d="M32 10 A 11 11 0 1 0 38 28 A 8 8 0 1 1 32 10 Z" fill="#F59E0B" />
          <circle cx="20" cy="14" r="2" fill="#10B981" />
        </svg>
      );
    case 'autumn-fest':
      return (
        <svg width="46" height="46" viewBox="0 0 48 48" fill="none" className={`opacity-85 ${sizeWrapClass}`}>
          <path d="M32 8 Q 42 18, 30 30 Q 20 18, 32 8 Z" fill="#EA580C" />
          <circle cx="18" cy="16" r="3" fill="#F59E0B" opacity="0.8" />
        </svg>
      );
    case 'chaharshanbe-suri':
      return (
        <svg width="44" height="44" viewBox="0 0 46 46" fill="none" className={`opacity-85 ${sizeWrapClass}`}>
          <path d="M32 8 C 40 18, 40 28, 32 34 C 24 28, 24 18, 32 8 Z" fill="#F97316" />
          <path d="M32 16 C 36 22, 36 28, 32 32 C 28 28, 28 22, 32 16 Z" fill="#FDE047" />
        </svg>
      );
    case 'love-day':
      return (
        <svg width="44" height="44" viewBox="0 0 46 46" fill="none" className={`opacity-85 ${sizeWrapClass}`}>
          <path d="M31 15 C 36 9, 44 14, 31 28 C 18 14, 26 9, 31 15 Z" fill="#EC4899" />
        </svg>
      );
    case 'world-cup':
    case 'olympics':
    case 'winter-olympics':
      return (
        <div className={`p-2 opacity-90 ${sizeWrapClass}`}>
          <ThemeEmblemIcon theme={activeTheme} className="w-7 h-7" />
        </div>
      );
    default:
      return null;
  }
};

export const TodayHeroCard: React.FC<TodayHeroCardProps> = ({
  todayIso,
  selectedIso,
  events,
  customOccasions = [],
  dayRecord,
  weather,
  formattedClock,
  settings,
  activeTheme,
  blendedTheme = null,
  onSelectToday,
  onAddEventForToday,
}) => {
  const lang = settings.language;
  const t = TRANSLATIONS[lang];
  const cardRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [interacting, setInteracting] = useState(false);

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

  const todayGreatFigures = useMemo(
    () =>
      settings.holidayOriginsEnabled.greatFigures === false
        ? []
        : getGreatFiguresForDate(todayIso),
    [settings.holidayOriginsEnabled.greatFigures, todayIso]
  );

  const isTodayHoliday =
    todayHolidays.some((h) => h.isOfficialHoliday) || isIranFridayHoliday(todayIso);

  const todayEvents = useMemo(
    () =>
      settings.holidayOriginsEnabled.personalEvents === false
        ? []
        : events.filter((e) => e.dateIso === todayIso),
    [events, settings.holidayOriginsEnabled.personalEvents, todayIso]
  );

  const todayRemindersCount = useMemo(
    () => todayEvents.filter((e) => e.reminderMinutes >= 0).length,
    [todayEvents]
  );

  const checklist = dayRecord?.checklist || [];
  const tasksDone = checklist.filter((c) => c.done).length;

  const updateTiltFromClientCoords = useCallback(
    (clientX: number, clientY: number) => {
      if (settings.animationIntensity === 'off') return;
      const el = cardRef.current;
      if (!el) return;

      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      const px = Math.max(0, Math.min(1, x / rect.width));
      const py = Math.max(0, Math.min(1, y / rect.height));

      const maxTilt = settings.animationIntensity === 'subtle' ? 4 : 7.5;
      const maxShift = settings.animationIntensity === 'subtle' ? 4 : 7;
      const rx = (px - 0.5) * maxTilt * 2;
      const ry = (0.5 - py) * maxTilt * 2;
      const shiftX = (px - 0.5) * maxShift;
      const shiftY = (py - 0.5) * maxShift;

      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        el.style.setProperty('--mx', `${x.toFixed(1)}px`);
        el.style.setProperty('--my', `${y.toFixed(1)}px`);
        el.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
        el.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
        el.style.setProperty('--px', `${shiftX.toFixed(2)}px`);
        el.style.setProperty('--py', `${shiftY.toFixed(2)}px`);
      });
    },
    [settings.animationIntensity]
  );

  const resetTilt = useCallback(() => {
    setInteracting(false);
    const el = cardRef.current;
    if (!el) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      el.style.setProperty('--mx', '50%');
      el.style.setProperty('--my', '50%');
      el.style.setProperty('--rx', '0deg');
      el.style.setProperty('--ry', '0deg');
      el.style.setProperty('--px', '0px');
      el.style.setProperty('--py', '0px');
    });
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const todayOccasions = useMemo(() => {
    if (settings.holidayOriginsEnabled.personalEvents === false) return [];
    const g = parseIsoDate(todayIso);
    return customOccasions.filter((occ) =>
      occ.calendarType === 'jalali'
        ? occ.month === todayJ.jm && occ.day === todayJ.jd
        : occ.month === g.gm && occ.day === g.gd
    );
  }, [customOccasions, settings.holidayOriginsEnabled.personalEvents, todayIso, todayJ.jd, todayJ.jm]);

  const resolvedPrimarySymbol = useMemo(
    () => resolvePrimaryDaySymbol(todayHolidays, todayEvents, todayOccasions),
    [todayEvents, todayHolidays, todayOccasions]
  );
  const primarySymbol = resolvedPrimarySymbol?.kind;

  return (
    <div className="hengam-paper-wrap flex w-full justify-center py-1">
      <div className="relative w-full max-w-[356px] sm:max-w-[388px]">
        {/* Layered stacked physical paper pad depth underneath */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-3 -bottom-2.5 top-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--paper-stack-2)] shadow-sm transition-transform duration-300"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1.5 -bottom-1.5 top-1.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--paper-stack-1)] shadow-sm transition-transform duration-300"
        />

        {/* Square Physical Tear-Off Paper Leaf */}
        <div
          ref={cardRef}
          data-interacting={interacting ? 'true' : 'false'}
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest('button')) return;
            setInteracting(true);
            updateTiltFromClientCoords(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => updateTiltFromClientCoords(e.clientX, e.clientY)}
          onPointerUp={resetTilt}
          onPointerCancel={resetTilt}
          onPointerLeave={resetTilt}
          className="hengam-paper-leaf group relative flex aspect-square w-full touch-pan-y flex-col justify-between overflow-hidden rounded-2xl border select-none"
        >
          {/* Paper Texture Grain + Ambient Sheen Spotlight */}
          <div className="hengam-paper-grain pointer-events-none absolute inset-0 z-0" />
          <div className="hengam-hero-spotlight pointer-events-none absolute inset-0 z-0" />

          {/* Top Torn / Perforated Tear-Off Binding Header */}
          <div className="relative z-10 flex flex-col">
            <div
              aria-hidden="true"
              className="hengam-torn-top-edge h-[5px] w-full opacity-55"
            />
            <div className="flex items-center justify-between gap-2 bg-[var(--bg-subtle)]/70 px-4 sm:px-5 pt-2 pb-2.5">
              {/* Tear-off Ring Eyelets + Today Badge */}
              <div className="flex items-center gap-2 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-canvas)] shadow-inner"
                  />
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-canvas)] shadow-inner"
                  />
                </span>
                {activeTheme && activeTheme in DYNAMIC_THEME_CATALOG && (
                  <span className="inline-flex items-center gap-1 shrink-0">
                    <ThemeEmblemIcon theme={activeTheme} className="w-4 h-4 shrink-0" />
                    {blendedTheme && (
                      <ThemeEmblemIcon theme={blendedTheme} className="w-3.5 h-3.5 shrink-0 opacity-90" />
                    )}
                  </span>
                )}
                <span className="text-[var(--text-secondary)]">{t.todayHeroLabel}</span>
              </div>

              {/* Compact Local Clock + Weather on Tear-Off Strip */}
              <div className="flex items-center gap-2 text-[11px] font-semibold tabular-nums text-[var(--text-primary)]">
                <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                  <ClockIcon className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span className="font-mono-tabular text-[var(--text-primary)]">{formattedClock}</span>
                </span>
                {weather && (
                  <>
                    <span className="text-[var(--border-strong)]" aria-hidden="true">·</span>
                    <span
                      className="inline-flex items-center gap-1"
                      title={lang === 'fa' ? weather.cityFa : weather.cityEn}
                    >
                      <WeatherIcon condition={weather.condition} className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                      <span>
                        {localizeDigits(formatTemperature(weather.tempC, settings.tempUnit), lang)}°
                        {settings.tempUnit}
                      </span>
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Perforated Dotted Tear Line */}
            <div className="hengam-perforation-line h-[5px] w-full" aria-hidden="true" />
          </div>

          {/* Corner Theme Accent */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-11 end-2 z-0 opacity-85"
          >
            <HeroCornerAccent activeTheme={activeTheme} />
          </div>

          {/* Center Parallax Paper-Leaf Typography */}
          <div className="hengam-paper-parallax relative z-10 my-auto flex flex-col items-center px-4 text-center">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide">
              <span className={isTodayHoliday ? 'text-[var(--holiday-text)]' : 'text-[var(--text-secondary)]'}>
                {weekdayName}
              </span>
              {primarySymbol && (
                <DayEventSymbolIcon kind={primarySymbol} className="w-4 h-4 shrink-0" />
              )}
            </div>

            <div
              className={`mt-1 text-[4.5rem] sm:text-[5.2rem] font-bold leading-none tracking-tight tabular-nums ${
                isTodayHoliday ? 'text-[var(--holiday-text)]' : 'text-[var(--text-primary)]'
              }`}
            >
              {localizeDigits(todayJ.jd, lang)}
            </div>

            <div className="mt-1.5 text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)]">
              {monthName} {localizeDigits(todayJ.jy, lang)}
            </div>

            {/* Complementary Calendars (Imperial, Gregorian, Hijri Qamari) */}
            {(settings.showImperial || settings.showGregorian || settings.showHijri) && (
              <div className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[11px] text-[var(--text-secondary)] tabular-nums">
                {settings.showImperial && (
                  <span className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)]">
                    <ImperialCrownIcon className="w-3 h-3 text-[var(--accent-primary)]" />
                    <span>{formatImperialFull(todayIso, lang)}</span>
                  </span>
                )}
                {settings.showGregorian && (
                  <span>
                    {settings.showImperial && '· '}
                    {formatGregorianFull(todayIso, lang)}
                  </span>
                )}
                {settings.showHijri && (
                  <span>
                    {(settings.showImperial || settings.showGregorian) && '· '}
                    {formatHijriFull(todayIso, lang)}
                  </span>
                )}
              </div>
            )}

            {/* Today's Holidays, Events & Great Figures */}
            <div className="mt-2.5 max-w-full space-y-1 px-1">
              {todayHolidays.length > 0 ? (
                <p
                  className={`line-clamp-2 text-[11.5px] font-semibold leading-snug ${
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

              {todayGreatFigures.length > 0 && !todayHolidays.some((h) => h.id === todayGreatFigures[0].id) && (
                <p className="truncate text-[10.5px] font-medium text-[var(--accent-secondary)]">
                  {t.greatFigureLabel}: {lang === 'fa' ? todayGreatFigures[0].nameFa : todayGreatFigures[0].nameEn}
                </p>
              )}
            </div>
          </div>

          {/* Paper Footer Bar: Events, Reminders & Quick Actions */}
          <div className="relative z-10 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]/45 px-4 sm:px-5 py-2.5">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[var(--text-secondary)] tabular-nums">
              <span>
                {localizeDigits(todayEvents.length, lang)} {t.eventsCount}
              </span>
              <span aria-hidden="true" className="text-[var(--text-muted)]">·</span>
              <span className="inline-flex items-center gap-1">
                <BellIcon className="w-3 h-3 text-[var(--accent-primary)]" />
                {localizeDigits(todayRemindersCount, lang)} {t.remindersCountLabel}
              </span>
              {checklist.length > 0 && (
                <>
                  <span aria-hidden="true" className="hidden sm:inline text-[var(--text-muted)]">·</span>
                  <span className="hidden sm:inline">
                    {localizeDigits(tasksDone, lang)}/{localizeDigits(checklist.length, lang)} {t.todayTasksLabel}
                  </span>
                </>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {selectedIso !== todayIso && (
                <button
                  type="button"
                  onClick={onSelectToday}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-[11px] font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]"
                >
                  {t.focusOnToday}
                </button>
              )}
              <button
                type="button"
                onClick={onAddEventForToday}
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-contrast)] transition-opacity hover:opacity-90"
              >
                <PlusIcon className="w-3 h-3" />
                <span>{t.addEvent}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

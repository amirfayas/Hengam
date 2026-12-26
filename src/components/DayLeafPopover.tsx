import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ActiveThemeId,
  AppSettings,
  CalendarEvent,
  CustomOccasion,
  DayRecord,
  DynamicThemeId,
  WeatherData,
} from '../types/calendar';
import {
  formatGregorianFull,
  formatHijriFull,
  formatImperialFull,
  getDaysDifference,
  getPersianWeekdayIndex,
  isoToJalali,
  parseIsoDate,
} from '../utils/calendars';
import {
  getEventSymbolForHoliday,
  getHolidaysForDate,
  isIranFridayHoliday,
  resolvePrimaryDaySymbol,
} from '../data/holidays';
import { getGreatFiguresForDate } from '../data/greatFigures';
import { detectActiveThemesForDate, DYNAMIC_THEME_CATALOG } from '../utils/themes';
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
  CategoryIcon,
  ClockIcon,
  CloseIcon,
  DayEventSymbolIcon,
  ImperialCrownIcon,
  PlusIcon,
  ThemeEmblemIcon,
  WeatherIcon,
} from './Icons';
import { HeroCornerAccent } from './TodayHeroCard';

interface DayLeafPopoverProps {
  dateIso: string;
  todayIso: string;
  events: CalendarEvent[];
  customOccasions?: CustomOccasion[];
  dayRecord?: DayRecord;
  weather: WeatherData | null;
  formattedClock: string;
  settings: AppSettings;
  activeTheme: ActiveThemeId;
  blendedTheme?: DynamicThemeId | null;
  viewMode: string;
  viewYear: number;
  viewMonth: number;
  onClose: () => void;
  onAddEventForDate: (iso: string) => void;
  onEditEvent: (ev: CalendarEvent) => void;
}

export const DayLeafPopover: React.FC<DayLeafPopoverProps> = ({
  dateIso,
  todayIso,
  events,
  customOccasions = [],
  dayRecord,
  weather,
  formattedClock,
  settings,
  activeTheme,
  blendedTheme = null,
  viewMode,
  viewYear,
  viewMonth,
  onClose,
  onAddEventForDate,
  onEditEvent,
}) => {
  const lang = settings.language;
  const t = TRANSLATIONS[lang];

  const anchorContainerRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const [interacting, setInteracting] = useState(false);
  const [placement, setPlacement] = useState<'above' | 'below'>('above');

  const isToday = dateIso === todayIso;
  const jalali = useMemo(() => isoToJalali(dateIso), [dateIso]);
  const weekdayIdx = useMemo(() => getPersianWeekdayIndex(dateIso), [dateIso]);
  const weekdayName =
    lang === 'fa' ? WEEKDAYS_FA_FULL[weekdayIdx] : WEEKDAYS_EN_FULL[weekdayIdx];
  const monthName =
    lang === 'fa' ? JALALI_MONTHS_FA[jalali.jm - 1] : JALALI_MONTHS_EN[jalali.jm - 1];
  const isFriday = weekdayIdx === 6;

  const dayHolidays = useMemo(
    () => getHolidaysForDate(dateIso, settings.holidayOriginsEnabled),
    [dateIso, settings.holidayOriginsEnabled]
  );

  const displayHolidays = useMemo(
    () => dayHolidays.filter((h) => h.origin !== 'great-figure'),
    [dayHolidays]
  );

  const dayGreatFigures = useMemo(
    () =>
      settings.holidayOriginsEnabled.greatFigures === false
        ? []
        : getGreatFiguresForDate(dateIso),
    [dateIso, settings.holidayOriginsEnabled.greatFigures]
  );

  const isHoliday =
    dayHolidays.some((h) => h.isOfficialHoliday) || isIranFridayHoliday(dateIso);

  const dayEvents = useMemo(
    () =>
      settings.holidayOriginsEnabled.personalEvents === false
        ? []
        : events
            .filter((e) => e.dateIso === dateIso)
            .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [dateIso, events, settings.holidayOriginsEnabled.personalEvents]
  );

  const dayOccasions = useMemo(() => {
    if (settings.holidayOriginsEnabled.personalEvents === false) return [];
    const g = parseIsoDate(dateIso);
    return customOccasions.filter((occ) =>
      occ.calendarType === 'jalali'
        ? occ.month === jalali.jm && occ.day === jalali.jd
        : occ.month === g.gm && occ.day === g.gd
    );
  }, [
    customOccasions,
    dateIso,
    jalali.jd,
    jalali.jm,
    settings.holidayOriginsEnabled.personalEvents,
  ]);

  const remindersCount = useMemo(
    () => dayEvents.filter((e) => e.reminderMinutes >= 0).length,
    [dayEvents]
  );

  const checklist = dayRecord?.checklist || [];
  const tasksDone = checklist.filter((c) => c.done).length;
  const noteTrimmed = dayRecord?.note?.trim() || '';

  const resolvedPrimarySymbol = useMemo(
    () => resolvePrimaryDaySymbol(dayHolidays, dayEvents, dayOccasions),
    [dayEvents, dayHolidays, dayOccasions]
  );

  // Detect theme belonging to the clicked date (falls back to current app theme)
  const dayDateThemes = useMemo(
    () =>
      detectActiveThemesForDate(
        dateIso,
        settings.holidayOriginsEnabled,
        settings.eventWindows
      ),
    [dateIso, settings.eventWindows, settings.holidayOriginsEnabled]
  );
  const leafPrimaryTheme: ActiveThemeId = dayDateThemes[0] || activeTheme;
  const leafBlendTheme: DynamicThemeId | null =
    dayDateThemes.length > 1
      ? dayDateThemes[1]
      : dayDateThemes.length === 0
      ? blendedTheme
      : null;

  const relativeDiff = useMemo(() => getDaysDifference(todayIso, dateIso), [dateIso, todayIso]);
  const relativeBadge = useMemo(() => {
    if (relativeDiff === 0) return t.todayLabel;
    if (relativeDiff === 1) return t.tomorrow;
    if (relativeDiff === -1) return t.yesterday;
    if (relativeDiff > 1) return `${localizeDigits(relativeDiff, lang)} ${t.daysAhead}`;
    return `${localizeDigits(Math.abs(relativeDiff), lang)} ${t.daysAgo}`;
  }, [lang, relativeDiff, t.daysAgo, t.daysAhead, t.todayLabel, t.tomorrow, t.yesterday]);

  const updatePosition = useCallback(
    (closeIfOffscreen = false) => {
      const popEl = anchorContainerRef.current;
      if (!popEl) return;

      const cells = document.querySelectorAll<HTMLElement>(`[data-day-iso="${dateIso}"]`);
      let targetEl: HTMLElement | null = null;
      cells.forEach((el) => {
        if (el.offsetParent !== null) targetEl = el;
      });
      if (!targetEl && cells.length > 0) targetEl = cells[0];
      if (!targetEl) {
        if (closeIfOffscreen) onClose();
        return;
      }

      const a = targetEl.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (closeIfOffscreen && (a.bottom < 48 || a.top > vh)) {
        onClose();
        return;
      }

      const popW = popEl.offsetWidth || 308;
      const popH = popEl.offsetHeight || 310;
      const margin = vw < 640 ? 10 : 16;
      const gap = 12;

      const centerX = a.left + a.width / 2;
      const idealLeft = centerX - popW / 2;
      const clampedLeft = Math.max(margin, Math.min(vw - popW - margin, idealLeft));
      const arrowOffset = Math.max(24, Math.min(popW - 24, centerX - clampedLeft));

      const spaceAbove = a.top - 56; // respect sticky header space
      const spaceBelow = vh - a.bottom - 10;
      const fitsAboveCleanly = a.top - popH - gap >= 8;
      const fitsBelowCleanly = a.bottom + gap + popH <= vh - 8;

      let finalTop: number;
      let nextPlacement: 'above' | 'below';
      if (fitsAboveCleanly) {
        nextPlacement = 'above';
        finalTop = a.top - popH - gap;
      } else if (fitsBelowCleanly || spaceBelow > spaceAbove) {
        nextPlacement = 'below';
        finalTop = Math.min(vh - popH - 8, a.bottom + gap);
      } else {
        nextPlacement = 'above';
        finalTop = Math.max(8, a.top - popH - gap);
      }

      popEl.style.setProperty('--pop-x', `${Math.round(clampedLeft)}px`);
      popEl.style.setProperty('--pop-y', `${Math.round(finalTop)}px`);
      popEl.style.setProperty('--arrow-x', `${Math.round(arrowOffset)}px`);
      setPlacement((prev) => (prev === nextPlacement ? prev : nextPlacement));
    },
    [dateIso, onClose]
  );

  useLayoutEffect(() => {
    updatePosition(false);
    const raf = requestAnimationFrame(() => updatePosition(false));
    return () => cancelAnimationFrame(raf);
  }, [
    updatePosition,
    viewMode,
    viewYear,
    viewMonth,
    dayEvents.length,
    dayHolidays.length,
    dayGreatFigures.length,
    dayOccasions.length,
    checklist.length,
    noteTrimmed,
    lang,
  ]);

  useEffect(() => {
    const handleResize = () => updatePosition(false);
    const handleScroll = () => updatePosition(true);
    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', handleScroll, true);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [updatePosition]);

  // Dismiss on outside click (allow seamless switching when tapping another day cell) & Escape
  useEffect(() => {
    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (anchorContainerRef.current?.contains(target)) return;
      if (target.closest('[data-day-iso]')) return;
      onClose();
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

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
      const maxShift = settings.animationIntensity === 'subtle' ? 3.5 : 6;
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

  if (typeof document === 'undefined') return null;

  const hasDetails =
    displayHolidays.length > 0 ||
    dayGreatFigures.length > 0 ||
    dayOccasions.length > 0 ||
    dayEvents.length > 0 ||
    checklist.length > 0 ||
    noteTrimmed.length > 0;

  return createPortal(
    <div
      ref={anchorContainerRef}
      role="dialog"
      aria-label={`${weekdayName} ${localizeDigits(jalali.jd, lang)} ${monthName}`}
      className="hengam-day-popover-anchor hengam-paper-wrap w-[min(92vw,312px)] sm:w-[342px]"
    >
      <div className="relative w-full">
        {/* Layered stacked physical paper pad depth underneath */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-2.5 -bottom-2 top-2.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--paper-stack-2)] shadow-sm"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1 -bottom-1 top-1 rounded-2xl border border-[var(--border-hairline)] bg-[var(--paper-stack-1)] shadow-sm"
        />

        {/* Pointer Notch anchoring directly to the clicked cell */}
        <div
          aria-hidden="true"
          className={
            placement === 'above'
              ? 'hengam-day-popover-notch-down z-20'
              : 'hengam-day-popover-notch-up z-20'
          }
        />

        {/* Compact Tactile Tear-Off Paper Leaf */}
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
          className="hengam-paper-leaf group relative flex w-full flex-col overflow-hidden rounded-2xl border select-none"
        >
          {/* Paper Texture Grain + Mouse/Touch Spotlight Reflection */}
          <div className="hengam-paper-grain pointer-events-none absolute inset-0 z-0" />
          <div className="hengam-hero-spotlight pointer-events-none absolute inset-0 z-0" />

          {/* Top Torn / Perforated Tear-Off Binding Header */}
          <div className="relative z-10 flex flex-col">
            <div
              aria-hidden="true"
              className="hengam-torn-top-edge h-[4px] w-full opacity-55"
            />
            <div className="flex items-center justify-between gap-2 bg-[var(--bg-subtle)]/75 px-3.5 py-2">
              <div className="flex min-w-0 items-center gap-1.5 text-[11px] font-semibold">
                <span className="inline-flex shrink-0 items-center gap-1">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-canvas)] shadow-inner"
                  />
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-canvas)] shadow-inner"
                  />
                </span>
                {leafPrimaryTheme in DYNAMIC_THEME_CATALOG && (
                  <span className="inline-flex shrink-0 items-center gap-0.5">
                    <ThemeEmblemIcon theme={leafPrimaryTheme} className="h-3.5 w-3.5 shrink-0" />
                    {leafBlendTheme && (
                      <ThemeEmblemIcon
                        theme={leafBlendTheme}
                        className="h-3 w-3 shrink-0 opacity-90"
                      />
                    )}
                  </span>
                )}
                <span className="truncate text-[var(--text-secondary)]">{relativeBadge}</span>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {isToday && (
                  <div className="flex items-center gap-1.5 text-[10.5px] font-semibold tabular-nums text-[var(--text-primary)]">
                    <span className="inline-flex items-center gap-1 text-[var(--text-secondary)]">
                      <ClockIcon className="h-3 w-3 text-[var(--accent-primary)]" />
                      <span className="font-mono-tabular text-[var(--text-primary)]">
                        {formattedClock}
                      </span>
                    </span>
                    {weather && (
                      <>
                        <span className="text-[var(--border-strong)]" aria-hidden="true">
                          ·
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          <WeatherIcon
                            condition={weather.condition}
                            className="h-3 w-3 text-[var(--accent-primary)]"
                          />
                          <span>
                            {localizeDigits(
                              formatTemperature(weather.tempC, settings.tempUnit),
                              lang
                            )}
                            °
                          </span>
                        </span>
                      </>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  aria-label={t.close}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="hengam-perforation-line h-[4px] w-full" aria-hidden="true" />
          </div>

          {/* Corner Theme Accent matching TodayHeroCard */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-9 end-1 z-0 opacity-80"
          >
            <HeroCornerAccent activeTheme={leafPrimaryTheme} compact />
          </div>

          {/* Center Parallax Paper-Leaf Hero Typography */}
          <div className="hengam-paper-parallax relative z-10 flex flex-col items-center px-3.5 pt-2 pb-1.5 text-center">
            <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide">
              <span
                className={
                  isHoliday ? 'text-[var(--holiday-text)]' : 'text-[var(--text-secondary)]'
                }
              >
                {weekdayName}
              </span>
              {resolvedPrimarySymbol && (
                <DayEventSymbolIcon
                  kind={resolvedPrimarySymbol.kind}
                  className="h-3.5 w-3.5 shrink-0"
                />
              )}
            </div>

            <div className="mt-0.5 flex items-baseline justify-center gap-2">
              <span
                className={`text-[2.5rem] sm:text-[2.85rem] font-bold leading-none tracking-tight tabular-nums ${
                  isHoliday ? 'text-[var(--holiday-text)]' : 'text-[var(--text-primary)]'
                }`}
              >
                {localizeDigits(jalali.jd, lang)}
              </span>
              <span className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                {monthName} {localizeDigits(jalali.jy, lang)}
              </span>
            </div>

            {/* Complementary Calendars (Imperial, Gregorian, Hijri Qamari) */}
            {(settings.showImperial || settings.showGregorian || settings.showHijri) && (
              <div className="mt-1 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 text-[10.5px] leading-snug text-[var(--text-secondary)] tabular-nums">
                {settings.showImperial && (
                  <span className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)]">
                    <ImperialCrownIcon className="h-2.5 w-2.5 text-[var(--accent-primary)]" />
                    <span>{formatImperialFull(dateIso, lang)}</span>
                  </span>
                )}
                {settings.showGregorian && (
                  <span>
                    {settings.showImperial && '· '}
                    {formatGregorianFull(dateIso, lang)}
                  </span>
                )}
                {settings.showHijri && (
                  <span>
                    {(settings.showImperial || settings.showGregorian) && '· '}
                    {formatHijriFull(dateIso, lang)}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Complete Day Details Section (Holidays, Great Figures, Occasions, Events, Tasks/Note) */}
          <div className="relative z-10 max-h-[118px] sm:max-h-[144px] overflow-y-auto border-t border-[var(--border-hairline)] px-3.5 py-1.5 text-start space-y-1.5">
            {!hasDetails && (
              <p className="text-center text-[11px] font-medium text-[var(--text-muted)]">
                {isFriday && settings.holidayOriginsEnabled.iranOfficial !== false
                  ? t.weekendFridayLabel
                  : t.noHolidaysToday}
              </p>
            )}

            {/* Official Holidays, Cultural/Religious/International & Sports */}
            {displayHolidays.length > 0 && (
              <div className="space-y-1">
                {displayHolidays.map((h) => (
                  <div
                    key={h.id}
                    className={`flex items-start gap-1.5 text-[11px] leading-snug ${
                      h.isOfficialHoliday
                        ? 'font-semibold text-[var(--holiday-text)]'
                        : h.origin === 'sports'
                        ? 'font-semibold text-[var(--accent-primary)]'
                        : h.origin === 'great-figure'
                        ? 'font-medium text-[var(--accent-secondary)]'
                        : 'font-medium text-[var(--observance-text)]'
                    }`}
                  >
                    <DayEventSymbolIcon
                      kind={getEventSymbolForHoliday(h)}
                      className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <span>{lang === 'fa' ? h.titleFa : h.titleEn}</span>
                      {(h.isOfficialHoliday || h.origin === 'sports') && (
                        <span className="ms-1 text-[10px] opacity-80">
                          · {h.isOfficialHoliday ? t.officialHoliday : t.sportsOccasion}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Great Figures Spotlight */}
            {dayGreatFigures.length > 0 && (
              <div
                className={`space-y-1 ${
                  displayHolidays.length > 0 ? 'border-t border-[var(--border-hairline)] pt-1.5' : ''
                }`}
              >
                {dayGreatFigures.map((fig) => (
                  <div key={fig.id} className="flex items-start gap-1.5 text-[11px] leading-snug">
                    <DayEventSymbolIcon
                      kind="great-figure"
                      className="mt-0.5 h-3.5 w-3.5 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="font-semibold text-[var(--accent-secondary)]">
                        {lang === 'fa' ? fig.nameFa : fig.nameEn}
                      </span>
                      <span className="ms-1 text-[10px] text-[var(--text-muted)]">
                        ({lang === 'fa' ? fig.eraFa : fig.eraEn})
                      </span>
                      <p className="mt-0.5 line-clamp-2 text-[10px] text-[var(--text-secondary)]">
                        {lang === 'fa' ? fig.summaryFa : fig.summaryEn}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Personal Custom Occasions */}
            {dayOccasions.length > 0 && (
              <div
                className={`space-y-1 ${
                  displayHolidays.length > 0 || dayGreatFigures.length > 0
                    ? 'border-t border-[var(--border-hairline)] pt-1.5'
                    : ''
                }`}
              >
                {dayOccasions.map((occ) => (
                  <div
                    key={occ.id}
                    className="flex items-center gap-1.5 text-[11px] font-medium text-[var(--accent-primary)]"
                  >
                    <DayEventSymbolIcon kind="reminder" className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{lang === 'fa' ? occ.titleFa : occ.titleEn}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Scheduled Events for the Day */}
            {dayEvents.length > 0 && (
              <div
                className={`space-y-1 ${
                  displayHolidays.length > 0 ||
                  dayGreatFigures.length > 0 ||
                  dayOccasions.length > 0
                    ? 'border-t border-[var(--border-hairline)] pt-1.5'
                    : ''
                }`}
              >
                {dayEvents.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => onEditEvent(ev)}
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-1.5 py-1 text-start text-[11px] transition-colors hover:bg-[var(--bg-subtle)]"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <CategoryIcon
                        category={ev.category}
                        className="h-3.5 w-3.5 shrink-0 text-[var(--accent-primary)]"
                      />
                      <span
                        dir="auto"
                        className="truncate font-semibold text-[var(--text-primary)]"
                      >
                        {ev.title}
                      </span>
                    </span>
                    <span className="shrink-0 text-[10px] text-[var(--text-muted)] tabular-nums">
                      {localizeDigits(`${ev.startTime}–${ev.endTime}`, lang)}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Checklist / Note Preview */}
            {(checklist.length > 0 || noteTrimmed.length > 0) && (
              <div
                className={`space-y-0.5 text-[10.5px] text-[var(--text-secondary)] ${
                  displayHolidays.length > 0 ||
                  dayGreatFigures.length > 0 ||
                  dayOccasions.length > 0 ||
                  dayEvents.length > 0
                    ? 'border-t border-[var(--border-hairline)] pt-1.5'
                    : ''
                }`}
              >
                {checklist.length > 0 && (
                  <div className="tabular-nums font-medium">
                    {t.dailyChecklist}: {localizeDigits(tasksDone, lang)}/
                    {localizeDigits(checklist.length, lang)} {t.tasksDone}
                  </div>
                )}
                {noteTrimmed && (
                  <p dir="auto" className="line-clamp-2 text-[var(--text-muted)]">
                    {noteTrimmed}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Paper Footer Bar: Counters + Quick Add Event */}
          <div className="relative z-10 flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 px-3.5 py-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10.5px] text-[var(--text-secondary)] tabular-nums">
              <span>
                {localizeDigits(dayEvents.length, lang)} {t.eventsCount}
              </span>
              <span aria-hidden="true" className="text-[var(--text-muted)]">
                ·
              </span>
              <span className="inline-flex items-center gap-1">
                <BellIcon className="h-3 w-3 text-[var(--accent-primary)]" />
                {localizeDigits(remindersCount, lang)} {t.remindersCountLabel}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onAddEventForDate(dateIso)}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--accent-primary)] px-2.5 py-1 text-[10.5px] font-semibold text-[var(--accent-contrast)] transition-opacity hover:opacity-90"
            >
              <PlusIcon className="h-3 w-3" />
              <span>{t.addEvent}</span>
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

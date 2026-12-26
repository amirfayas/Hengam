import React from 'react';
import {
  ActiveThemeId,
  AppSettings,
  CalendarEvent,
  CalendarViewMode,
  CustomOccasion,
} from '../types/calendar';
import {
  buildJalaliMonthGrid,
  buildWeekDays,
  formatGregorianCompact,
  formatHijriCompact,
  formatImperialCompact,
  isoToJalali,
  MonthCell,
  parseIsoDate,
} from '../utils/calendars';
import {
  getEventSymbolForHoliday,
  getHolidaysForDate,
  isIranFridayHoliday,
  resolvePrimaryDaySymbol,
} from '../data/holidays';
import {
  localizeDigits,
  TRANSLATIONS,
  WEEKDAYS_EN_FULL,
  WEEKDAYS_EN_SHORT,
  WEEKDAYS_FA_FULL,
  WEEKDAYS_FA_SHORT,
} from '../i18n/translations';
import {
  CategoryIcon,
  DayEventSymbolIcon,
  PlusIcon,
  ThemeEmblemIcon,
} from './Icons';

interface CalendarGridProps {
  viewMode: CalendarViewMode;
  viewYear: number;
  viewMonth: number;
  selectedIso: string;
  todayIso: string;
  events: CalendarEvent[];
  customOccasions: CustomOccasion[];
  settings: AppSettings;
  activeTheme?: ActiveThemeId;
  onSelectDate: (iso: string) => void;
  onQuickCreateAtHour?: (iso: string, hour: number) => void;
  onEditEvent: (ev: CalendarEvent) => void;
}

export const CalendarGrid: React.FC<CalendarGridProps> = ({
  viewMode,
  viewYear,
  viewMonth,
  selectedIso,
  todayIso,
  events,
  customOccasions,
  settings,
  activeTheme,
  onSelectDate,
  onQuickCreateAtHour,
  onEditEvent,
}) => {
  const lang = settings.language;
  const t = TRANSLATIONS[lang];
  const isCompact = settings.layoutDensity === 'compact';

  const visibleEvents = React.useMemo(
    () => (settings.holidayOriginsEnabled.personalEvents === false ? [] : events),
    [events, settings.holidayOriginsEnabled.personalEvents]
  );

  const eventsByDate = React.useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const ev of visibleEvents) {
      const list = map.get(ev.dateIso) || [];
      list.push(ev);
      map.set(ev.dateIso, list);
    }
    for (const [, list] of map) {
      list.sort((a, b) => a.startTime.localeCompare(b.startTime));
    }
    return map;
  }, [visibleEvents]);

  const getCustomOccasionsForCell = (cell: MonthCell) => {
    if (settings.holidayOriginsEnabled.personalEvents === false) return [];
    return customOccasions.filter((occ) => {
      if (occ.calendarType === 'jalali') {
        return occ.month === cell.jalali.jm && occ.day === cell.jalali.jd;
      }
      return occ.month === cell.gregorian.gm && occ.day === cell.gregorian.gd;
    });
  };

  const weekdayOrder = settings.weekStartsOnSaturday
    ? [0, 1, 2, 3, 4, 5, 6]
    : [2, 3, 4, 5, 6, 0, 1];

  if (viewMode === 'month') {
    const cells = buildJalaliMonthGrid(viewYear, viewMonth, settings.weekStartsOnSaturday);

    return (
      <div className="hengam-themed-panel flex flex-1 flex-col overflow-hidden rounded-xl border border-[var(--border-hairline)]">
        {/* Weekday header */}
        <div className="grid grid-cols-7 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/75">
          {weekdayOrder.map((satIdx) => {
            const full = lang === 'fa' ? WEEKDAYS_FA_FULL[satIdx] : WEEKDAYS_EN_FULL[satIdx];
            const short = lang === 'fa' ? WEEKDAYS_FA_SHORT[satIdx] : WEEKDAYS_EN_SHORT[satIdx];
            const isFri = satIdx === 6;
            return (
              <div
                key={satIdx}
                className={`py-2.5 text-center text-xs font-semibold ${
                  isFri ? 'text-[var(--holiday-text)]' : 'text-[var(--text-secondary)]'
                }`}
              >
                <span className="hidden sm:inline">{full}</span>
                <span className="sm:hidden">{short}</span>
              </div>
            );
          })}
        </div>

        {/* Month Cells */}
        <div className="grid flex-1 grid-cols-7 auto-rows-fr">
          {cells.map((cell) => {
            const isToday = cell.iso === todayIso;
            const isSelected = cell.iso === selectedIso;
            const holidays = getHolidaysForDate(cell.iso, settings.holidayOriginsEnabled);
            const hasOfficial = holidays.some((h) => h.isOfficialHoliday) || isIranFridayHoliday(cell.iso);
            const hasObservance = holidays.length > 0 && !hasOfficial;
            const sportHoliday = holidays.find((h) => Boolean(h.sportKind));
            const dayEvents = eventsByDate.get(cell.iso) || [];
            const dayOccasions = getCustomOccasionsForCell(cell);
            const cellSymbol = resolvePrimaryDaySymbol(holidays, dayEvents, dayOccasions);

            const visibleHolidays = holidays.slice(0, 1);
            const visibleOccasions = dayOccasions.slice(0, 1);
            const visibleEventsList = dayEvents.slice(0, holidays.length > 0 ? 1 : 2);

            return (
              <button
                key={cell.iso}
                type="button"
                data-day-iso={cell.iso}
                onClick={() => onSelectDate(cell.iso)}
                className={`group relative flex ${
                  isCompact
                    ? 'min-h-[66px] sm:min-h-[78px] lg:min-h-[86px] p-1 sm:p-1.5'
                    : 'min-h-[76px] sm:min-h-[92px] lg:min-h-[102px] p-1.5 sm:p-2'
                } flex-col justify-between border-b border-e border-[var(--border-hairline)] text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--ring-focus)] ${
                  isToday && !isSelected ? 'hengam-today-cell' : ''
                } ${
                  isSelected
                    ? 'bg-[var(--accent-soft)]'
                    : hasOfficial && cell.isCurrentMonth
                    ? 'bg-[var(--holiday-bg)]/55 hover:bg-[var(--holiday-bg)]/85'
                    : sportHoliday && cell.isCurrentMonth
                    ? 'hengam-sport-cell hover:bg-[var(--accent-soft)]'
                    : 'hover:bg-[var(--bg-subtle)]/75'
                } ${!cell.isCurrentMonth ? 'opacity-40' : ''}`}
              >
                {/* Top Row: Jalali day (RED when holiday) + Day Event Symbol + Secondary dates */}
                <div className="flex w-full items-start justify-between gap-1">
                  <div className="flex items-center gap-1">
                    <span
                      className={`tabular-nums inline-flex h-6 min-w-[24px] items-center justify-center rounded-md px-1 text-[13px] sm:text-sm font-bold ${
                        hasOfficial
                          ? isToday
                            ? 'bg-[var(--holiday-bg)] text-[var(--holiday-text)] ring-1 ring-[var(--holiday-text)]'
                            : 'text-[var(--holiday-text)]'
                          : isToday
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {localizeDigits(cell.jalali.jd, lang)}
                    </span>

                    {cellSymbol && (
                      <span title={lang === 'fa' ? cellSymbol.labelFa : cellSymbol.labelEn}>
                        <DayEventSymbolIcon
                          kind={cellSymbol.kind}
                          className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0"
                        />
                      </span>
                    )}

                    {isToday && activeTheme && !cellSymbol && (
                      <ThemeEmblemIcon theme={activeTheme} className="w-3.5 h-3.5 shrink-0 opacity-90" />
                    )}
                  </div>

                  {(settings.showGregorian || settings.showHijri) && (
                    <div className="hidden sm:flex flex-col items-end text-[10px] leading-tight text-[var(--text-muted)] tabular-nums">
                      {settings.showGregorian && (
                        <span>
                          {cell.gregorian.gd === 1
                            ? formatGregorianCompact(cell.iso, lang)
                            : localizeDigits(cell.gregorian.gd, lang)}
                        </span>
                      )}
                      {settings.showHijri && (
                        <span>
                          {cell.hijri.hd === 1
                            ? formatHijriCompact(cell.iso, lang)
                            : localizeDigits(cell.hijri.hd, lang)}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Middle/Bottom: Illustrated Holiday & Event lines (desktop) + bars (xs) */}
                <div className="mt-1 flex w-full flex-col gap-0.5 overflow-hidden">
                  {visibleHolidays.map((h) => (
                    <span
                      key={h.id}
                      className={`hidden md:block truncate text-[11px] leading-tight font-medium ${
                        h.isOfficialHoliday
                          ? 'text-[var(--holiday-text)]'
                          : h.origin === 'sports'
                          ? 'text-[var(--accent-primary)]'
                          : h.origin === 'great-figure'
                          ? 'text-[var(--accent-secondary)]'
                          : 'text-[var(--observance-text)]'
                      }`}
                    >
                      {lang === 'fa' ? h.titleFa : h.titleEn}
                    </span>
                  ))}
                  {visibleOccasions.map((occ) => (
                    <span
                      key={occ.id}
                      className="hidden md:block truncate text-[11px] leading-tight font-medium text-[var(--accent-primary)]"
                    >
                      {lang === 'fa' ? occ.titleFa : occ.titleEn}
                    </span>
                  ))}
                  {visibleEventsList.map((ev) => (
                    <span
                      key={ev.id}
                      dir="auto"
                      className="hidden md:flex items-center gap-1 truncate rounded bg-[var(--bg-subtle)] px-1.5 py-0.5 text-[10.5px] leading-tight text-[var(--text-primary)]"
                    >
                      <span className="opacity-65 tabular-nums">
                        {localizeDigits(ev.startTime, lang)}
                      </span>
                      <span className="truncate">{ev.title}</span>
                    </span>
                  ))}

                  {/* Compact mobile indicator bars */}
                  <div className="flex items-center gap-1 md:hidden pt-0.5">
                    {holidays.length > 0 && (
                      <span
                        className={`h-1.5 w-3 rounded-full ${
                          hasOfficial ? 'bg-[var(--holiday-text)]' : 'bg-[var(--observance-text)]'
                        }`}
                      />
                    )}
                    {(dayEvents.length > 0 || dayOccasions.length > 0) && (
                      <span className="h-1.5 w-3 rounded-full bg-[var(--accent-primary)]" />
                    )}
                    {hasObservance && holidays.length === 0 && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--observance-text)]" />
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (viewMode === 'week') {
    const weekDays = buildWeekDays(selectedIso, settings.weekStartsOnSaturday);
    return (
      <div className="hengam-themed-panel grid flex-1 grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 overflow-hidden rounded-xl border border-[var(--border-hairline)]">
        {weekDays.map((cell) => {
          const isToday = cell.iso === todayIso;
          const isSelected = cell.iso === selectedIso;
          const holidays = getHolidaysForDate(cell.iso, settings.holidayOriginsEnabled);
          const hasOfficial = holidays.some((h) => h.isOfficialHoliday) || isIranFridayHoliday(cell.iso);
          const sportHoliday = holidays.find((h) => Boolean(h.sportKind));
          const dayEvents = eventsByDate.get(cell.iso) || [];
          const dayOccasions = getCustomOccasionsForCell(cell);
          const cellSymbol = resolvePrimaryDaySymbol(holidays, dayEvents, dayOccasions);
          const weekdayLabel =
            lang === 'fa' ? WEEKDAYS_FA_FULL[cell.weekdayIndex] : WEEKDAYS_EN_FULL[cell.weekdayIndex];

          return (
            <div
              key={cell.iso}
              data-day-iso={cell.iso}
              onClick={() => onSelectDate(cell.iso)}
              className={`group flex min-h-[160px] lg:min-h-[420px] cursor-pointer flex-col border-b lg:border-b-0 border-e border-[var(--border-hairline)] p-3 transition-colors ${
                isToday && !isSelected ? 'hengam-today-cell' : ''
              } ${
                isSelected
                  ? 'bg-[var(--accent-soft)]'
                  : sportHoliday
                  ? 'hengam-sport-cell hover:bg-[var(--accent-soft)]'
                  : 'hover:bg-[var(--bg-subtle)]/50'
              }`}
            >
              <div className="flex items-center justify-between border-b border-[var(--border-hairline)] pb-2">
                <div>
                  <div className={`text-xs font-semibold ${hasOfficial ? 'text-[var(--holiday-text)]' : 'text-[var(--text-secondary)]'}`}>
                    {weekdayLabel}
                  </div>
                  {(settings.showImperial || settings.showGregorian || settings.showHijri) && (
                    <div className="mt-0.5 text-[11px] text-[var(--text-muted)] tabular-nums">
                      {settings.showGregorian && formatGregorianCompact(cell.iso, lang)}
                      {settings.showGregorian && settings.showHijri && ' · '}
                      {settings.showHijri && formatHijriCompact(cell.iso, lang)}
                      {settings.showImperial &&
                        (settings.showGregorian || settings.showHijri ? ' · ' : '') +
                          formatImperialCompact(cell.iso, lang)}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  {cellSymbol && (
                    <DayEventSymbolIcon kind={cellSymbol.kind} className="w-4 h-4 shrink-0" />
                  )}
                  <span
                    className={`tabular-nums inline-flex h-7 min-w-[28px] items-center justify-center rounded-lg px-1.5 text-sm font-bold ${
                      hasOfficial
                        ? isToday
                          ? 'bg-[var(--holiday-bg)] text-[var(--holiday-text)] ring-1 ring-[var(--holiday-text)]'
                          : 'text-[var(--holiday-text)]'
                        : isToday
                        ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]'
                        : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {localizeDigits(cell.jalali.jd, lang)}
                  </span>
                </div>
              </div>

              <div className="mt-2.5 flex flex-1 flex-col gap-1.5 overflow-y-auto">
                {holidays.map((h) => (
                  <div
                    key={h.id}
                    className={`flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium ${
                      h.isOfficialHoliday
                        ? 'bg-[var(--holiday-bg)] text-[var(--holiday-text)]'
                        : h.origin === 'sports'
                        ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                        : h.origin === 'great-figure'
                        ? 'bg-[var(--bg-subtle)] text-[var(--accent-secondary)]'
                        : 'bg-[var(--observance-bg)] text-[var(--observance-text)]'
                    }`}
                  >
                    <DayEventSymbolIcon
                      kind={getEventSymbolForHoliday(h)}
                      className="w-3.5 h-3.5 shrink-0"
                    />
                    <span className="truncate">{lang === 'fa' ? h.titleFa : h.titleEn}</span>
                  </div>
                ))}

                {dayOccasions.map((occ) => (
                  <div
                    key={occ.id}
                    className="flex items-center gap-1.5 rounded-md bg-[var(--accent-soft)] px-2 py-1 text-[11px] font-medium text-[var(--accent-primary)]"
                  >
                    <DayEventSymbolIcon kind="reminder" className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{lang === 'fa' ? occ.titleFa : occ.titleEn}</span>
                  </div>
                ))}

                {dayEvents.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onEditEvent(ev);
                    }}
                    className="flex flex-col items-start rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/80 p-2 text-start transition-colors hover:border-[var(--border-strong)]"
                  >
                    <div className="flex w-full items-center justify-between gap-1 text-[11px] text-[var(--text-muted)] tabular-nums">
                      <span>{localizeDigits(`${ev.startTime}–${ev.endTime}`, lang)}</span>
                      <CategoryIcon category={ev.category} className="w-3 h-3" />
                    </div>
                    <div dir="auto" className="mt-1 w-full truncate text-xs font-medium text-[var(--text-primary)]">
                      {ev.title}
                    </div>
                  </button>
                ))}

                {dayEvents.length === 0 && holidays.length === 0 && dayOccasions.length === 0 && (
                  <div className="mt-4 text-center text-[11px] text-[var(--text-muted)]">
                    —
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  // Day Timeline View
  const hours = Array.from({ length: 18 }, (_, i) => i + 6);
  const selectedEvents = eventsByDate.get(selectedIso) || [];
  const selectedJalali = isoToJalali(selectedIso);
  const selectedGregorian = parseIsoDate(selectedIso);
  const selectedOccasions =
    settings.holidayOriginsEnabled.personalEvents === false
      ? []
      : customOccasions.filter((occ) =>
          occ.calendarType === 'jalali'
            ? occ.month === selectedJalali.jm && occ.day === selectedJalali.jd
            : occ.month === selectedGregorian.gm && occ.day === selectedGregorian.gd
        );
  const selectedHolidays = getHolidaysForDate(selectedIso, settings.holidayOriginsEnabled);
  const selectedIsHoliday =
    selectedHolidays.some((h) => h.isOfficialHoliday) || isIranFridayHoliday(selectedIso);
  const selectedSymbol = resolvePrimaryDaySymbol(
    selectedHolidays,
    selectedEvents,
    selectedOccasions
  );

  return (
    <div className="hengam-themed-panel flex flex-1 flex-col overflow-hidden rounded-xl border border-[var(--border-hairline)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`text-sm font-bold tabular-nums ${
              selectedIsHoliday ? 'text-[var(--holiday-text)]' : 'text-[var(--text-primary)]'
            }`}
          >
            {localizeDigits(selectedJalali.jd, lang)}
          </span>
          {selectedSymbol && (
            <DayEventSymbolIcon kind={selectedSymbol.kind} className="w-4 h-4 shrink-0" />
          )}
          {selectedHolidays.length > 0 && (
            <span
              className={`text-xs font-medium ${
                selectedIsHoliday ? 'text-[var(--holiday-text)]' : 'text-[var(--text-secondary)]'
              }`}
            >
              {selectedHolidays.map((h) => (lang === 'fa' ? h.titleFa : h.titleEn)).join(' · ')}
            </span>
          )}
        </div>
        <div className="text-xs text-[var(--text-muted)] tabular-nums">
          {localizeDigits(selectedEvents.length, lang)} {t.eventsCount}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-hairline)]">
        {hours.map((hour) => {
          const hourPrefix = String(hour).padStart(2, '0');
          const hourEvents = selectedEvents.filter((ev) => ev.startTime.startsWith(`${hourPrefix}:`));
          return (
            <div
              key={hour}
              className="group flex min-h-[54px] items-stretch hover:bg-[var(--bg-subtle)]/40"
            >
              <div className="w-16 shrink-0 border-e border-[var(--border-hairline)] px-3 py-2 text-xs text-[var(--text-muted)] tabular-nums">
                {localizeDigits(`${hourPrefix}:00`, lang)}
              </div>
              <div className="flex flex-1 flex-wrap items-center gap-2 px-3 py-1.5">
                {hourEvents.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => onEditEvent(ev)}
                    className="flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)]"
                  >
                    <CategoryIcon category={ev.category} className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    <span dir="auto">{ev.title}</span>
                    <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
                      {localizeDigits(`${ev.startTime}–${ev.endTime}`, lang)}
                    </span>
                  </button>
                ))}
                {onQuickCreateAtHour && (
                  <button
                    type="button"
                    onClick={() => onQuickCreateAtHour(selectedIso, hour)}
                    className="ms-auto opacity-0 group-hover:opacity-100 rounded-md px-2 py-1 text-[11px] text-[var(--text-muted)] transition-opacity hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                    aria-label={t.addEvent}
                  >
                    <PlusIcon className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

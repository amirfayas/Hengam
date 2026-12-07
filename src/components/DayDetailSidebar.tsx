import React, { useMemo, useState } from 'react';
import {
  ActiveThemeId,
  AppSettings,
  CalendarEvent,
  CustomOccasion,
  DayRecord,
  RescheduleSuggestion,
  SportKind,
} from '../types/calendar';
import {
  addDaysIso,
  formatGregorianFull,
  formatHijriFull,
  formatImperialFull,
  formatJalaliFull,
  getDaysDifference,
  gregorianMonthLength,
  isoToJalali,
  jalaaliMonthLength,
  jalaliToIso,
  toIsoDate,
} from '../utils/calendars';
import { getEventSymbolForHoliday, getHolidaysForDate, isIranFridayHoliday } from '../data/holidays';
import { getGreatFiguresForDate } from '../data/greatFigures';
import { getUpcomingSportsCountdowns } from '../data/sports';
import { getDailyQuote } from '../data/quotes';
import { JALALI_MONTHS_EN, JALALI_MONTHS_FA, localizeDigits, toLatinDigits, TRANSLATIONS } from '../i18n/translations';
import {
  AnimatedPlusIcon,
  CategoryIcon,
  CheckIcon,
  CloseIcon,
  ConverterArrowsIcon,
  DayEventSymbolIcon,
  EditIcon,
  ImperialCrownIcon,
  PlusIcon,
  QuoteMarkIcon,
  SportBadgeIcon,
  ThemeEmblemIcon,
  TrashIcon,
} from './Icons';

interface DayDetailSidebarProps {
  selectedIso: string;
  todayIso: string;
  events: CalendarEvent[];
  dayRecord: DayRecord;
  customOccasions: CustomOccasion[];
  rescheduleSuggestions: RescheduleSuggestion[];
  settings: AppSettings;
  activeTheme?: ActiveThemeId;
  onAddEventClick: () => void;
  onEditEvent: (ev: CalendarEvent) => void;
  onDeleteEvent: (id: string) => void;
  onUpdateDayRecord: (dateIso: string, patch: Partial<DayRecord>) => void;
  onAddCustomOccasion: (occ: Omit<CustomOccasion, 'id'>) => void;
  onDeleteCustomOccasion: (id: string) => void;
  onApplyReschedule: (suggestion: RescheduleSuggestion) => void;
  onDismissReschedule: (eventId: string) => void;
  onSelectDate: (iso: string) => void;
  onOpenConverter: () => void;
}

export const DayDetailSidebar: React.FC<DayDetailSidebarProps> = ({
  selectedIso,
  todayIso,
  events,
  dayRecord,
  customOccasions,
  rescheduleSuggestions,
  settings,
  activeTheme,
  onAddEventClick,
  onEditEvent,
  onDeleteEvent,
  onUpdateDayRecord,
  onAddCustomOccasion,
  onDeleteCustomOccasion,
  onApplyReschedule,
  onDismissReschedule,
  onSelectDate,
  onOpenConverter,
}) => {
  const lang = settings.language;
  const t = TRANSLATIONS[lang];
  const [newTaskText, setNewTaskText] = useState('');
  const [countdownsOpen, setCountdownsOpen] = useState(false);
  const [showOccasionForm, setShowOccasionForm] = useState(false);
  const [occTitleFa, setOccTitleFa] = useState('');
  const [occTitleEn, setOccTitleEn] = useState('');
  const [occMonth, setOccMonth] = useState(() => isoToJalali(selectedIso).jm);
  const [occDay, setOccDay] = useState(() => isoToJalali(selectedIso).jd);

  const selectedJalali = isoToJalali(selectedIso);
  const holidays = getHolidaysForDate(selectedIso, settings.holidayOriginsEnabled);
  const selectedIsHoliday =
    holidays.some((h) => h.isOfficialHoliday) || isIranFridayHoliday(selectedIso);
  const greatFigures = useMemo(
    () =>
      settings.holidayOriginsEnabled.greatFigures === false
        ? []
        : getGreatFiguresForDate(selectedIso),
    [selectedIso, settings.holidayOriginsEnabled.greatFigures]
  );
  const dailyQuote = useMemo(() => getDailyQuote(todayIso), [todayIso]);

  const dayEvents = useMemo(() => {
    if (settings.holidayOriginsEnabled.personalEvents === false) return [];
    return events
      .filter((e) => e.dateIso === selectedIso)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [events, selectedIso, settings.holidayOriginsEnabled.personalEvents]);

  const countdowns = useMemo(() => {
    const list: {
      id: string;
      title: string;
      daysLeft: number;
      targetIso: string;
      isCustom: boolean;
      sportKind?: SportKind;
    }[] = [];

    const todayJ = isoToJalali(todayIso);

    if (settings.holidayOriginsEnabled.personalEvents !== false) {
      for (const occ of customOccasions) {
        let targetIso: string;
        if (occ.calendarType === 'jalali') {
          const dayThisYear = Math.min(jalaaliMonthLength(todayJ.jy, occ.month), occ.day);
          targetIso = jalaliToIso(todayJ.jy, occ.month, dayThisYear);
          if (getDaysDifference(todayIso, targetIso) < 0) {
            const dayNextYear = Math.min(jalaaliMonthLength(todayJ.jy + 1, occ.month), occ.day);
            targetIso = jalaliToIso(todayJ.jy + 1, occ.month, dayNextYear);
          }
        } else {
          const gy = Number(todayIso.slice(0, 4));
          const dayThisYear = Math.min(gregorianMonthLength(gy, occ.month), occ.day);
          targetIso = toIsoDate(gy, occ.month, dayThisYear);
          if (getDaysDifference(todayIso, targetIso) < 0) {
            const dayNextYear = Math.min(gregorianMonthLength(gy + 1, occ.month), occ.day);
            targetIso = toIsoDate(gy + 1, occ.month, dayNextYear);
          }
        }
        const diff = getDaysDifference(todayIso, targetIso);
        list.push({
          id: occ.id,
          title: lang === 'fa' ? occ.titleFa || occ.titleEn : occ.titleEn || occ.titleFa,
          daysLeft: diff,
          targetIso,
          isCustom: true,
        });
      }
    }

    let foundHolidays = 0;
    for (let offset = 0; offset <= 120 && foundHolidays < 4; offset += 1) {
      const scanIso = addDaysIso(todayIso, offset);
      const hols = getHolidaysForDate(scanIso, settings.holidayOriginsEnabled);
      for (const h of hols) {
        if (foundHolidays >= 4) break;
        if (h.isOfficialHoliday || h.id.includes('9-30') || h.id.includes('10-31')) {
          list.push({
            id: `cd-${h.id}-${scanIso}`,
            title: lang === 'fa' ? h.titleFa : h.titleEn,
            daysLeft: offset,
            targetIso: scanIso,
            isCustom: false,
            sportKind: h.sportKind,
          });
          foundHolidays += 1;
        }
      }
    }

    if (settings.holidayOriginsEnabled.sportsEvents !== false) {
      const sportsCd = getUpcomingSportsCountdowns(todayIso);
      for (const sc of sportsCd) {
        list.push({
          id: sc.id,
          title: lang === 'fa' ? sc.titleFa : sc.titleEn,
          daysLeft: sc.daysLeft,
          targetIso: sc.targetIso,
          isCustom: false,
          sportKind: sc.sportKind,
        });
      }
    }

    return list.sort((a, b) => a.daysLeft - b.daysLeft).slice(0, 8);
  }, [customOccasions, lang, settings.holidayOriginsEnabled, todayIso]);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskText.trim();
    if (!trimmed) return;
    const nextList = [
      ...dayRecord.checklist,
      { id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, text: trimmed, done: false },
    ];
    onUpdateDayRecord(selectedIso, { checklist: nextList });
    setNewTaskText('');
  };

  const toggleTask = (id: string) => {
    const nextList = dayRecord.checklist.map((item) =>
      item.id === id ? { ...item, done: !item.done } : item
    );
    onUpdateDayRecord(selectedIso, { checklist: nextList });
  };

  const deleteTask = (id: string) => {
    const nextList = dayRecord.checklist.filter((item) => item.id !== id);
    onUpdateDayRecord(selectedIso, { checklist: nextList });
  };

  const handleCreateOccasion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!occTitleFa.trim() && !occTitleEn.trim()) return;
    onAddCustomOccasion({
      titleFa: occTitleFa.trim() || occTitleEn.trim(),
      titleEn: occTitleEn.trim() || occTitleFa.trim(),
      calendarType: 'jalali',
      month: occMonth,
      day: occDay,
      category: 'custom',
    });
    setOccTitleFa('');
    setOccTitleEn('');
    setShowOccasionForm(false);
  };

  const completedTasks = dayRecord.checklist.filter((c) => c.done).length;

  return (
    <aside className="hengam-themed-panel flex w-full lg:w-[348px] xl:w-[372px] shrink-0 flex-col gap-4 rounded-xl border border-[var(--border-hairline)] p-4">
      {/* Selected Date Header */}
      <div className="border-b border-[var(--border-hairline)] pb-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-baseline gap-2 text-3xl font-bold tracking-tight tabular-nums">
              <span className={selectedIsHoliday ? 'text-[var(--holiday-text)]' : 'text-[var(--text-primary)]'}>
                {localizeDigits(selectedJalali.jd, lang)}
              </span>
              <span className="text-lg font-semibold text-[var(--text-secondary)]">
                {lang === 'fa'
                  ? JALALI_MONTHS_FA[selectedJalali.jm - 1]
                  : JALALI_MONTHS_EN[selectedJalali.jm - 1]}{' '}
                {localizeDigits(selectedJalali.jy, lang)}
              </span>
            </div>
            <div className="mt-1 text-xs text-[var(--text-secondary)]">
              {formatJalaliFull(selectedIso, lang)}
            </div>
          </div>
        </div>

        {(settings.showImperial || settings.showGregorian || settings.showHijri) && (
          <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)] tabular-nums">
            {settings.showImperial && (
              <span className="inline-flex items-center gap-1 text-[var(--text-secondary)] font-medium">
                <ImperialCrownIcon className="w-3 h-3 text-[var(--accent-primary)]" />
                <span>{formatImperialFull(selectedIso, lang)}</span>
              </span>
            )}
            {settings.showImperial && (settings.showGregorian || settings.showHijri) && (
              <span aria-hidden="true">·</span>
            )}
            {settings.showGregorian && <span>{formatGregorianFull(selectedIso, lang)}</span>}
            {settings.showGregorian && settings.showHijri && <span aria-hidden="true">·</span>}
            {settings.showHijri && <span>{formatHijriFull(selectedIso, lang)}</span>}
          </div>
        )}
      </div>

      {/* Smart Rescheduling Suggestions after conflicts/edits */}
      {rescheduleSuggestions.length > 0 && (
        <section className="space-y-2 rounded-xl border border-[var(--border-strong)] bg-[var(--accent-soft)] p-3 text-xs">
          <div className="font-semibold text-[var(--text-primary)]">
            {t.rescheduleBannerTitle}
          </div>
          <div className="space-y-2">
            {rescheduleSuggestions.map((s) => (
              <div
                key={s.eventId}
                className="flex flex-col gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span dir="auto" className="truncate font-semibold text-[var(--text-primary)]">
                    {s.eventTitle}
                  </span>
                  <span className="shrink-0 text-[11px] font-mono-tabular text-[var(--accent-primary)]">
                    {localizeDigits(`${s.suggestedStartTime}–${s.suggestedEndTime}`, lang)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {s.reason === 'rest-hours' ? t.restWarning : t.conflictWarning}
                  </span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onDismissReschedule(s.eventId)}
                      className="rounded px-2 py-0.5 text-[11px] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]"
                    >
                      {t.dismissSuggestion}
                    </button>
                    <button
                      type="button"
                      onClick={() => onApplyReschedule(s)}
                      className="rounded bg-[var(--accent-primary)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-contrast)]"
                    >
                      {t.applyReschedule}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Holidays & Observances */}
      {holidays.length > 0 && (
        <section className="space-y-2 border-b border-[var(--border-hairline)] pb-4">
          <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
            {t.holidaysAndOccasions}
          </h3>
          <div className="space-y-1.5">
            {holidays.map((h) => (
              <div
                key={h.id}
                className={`rounded-lg px-3 py-2 text-xs ${
                  h.isOfficialHoliday
                    ? 'bg-[var(--holiday-bg)] text-[var(--holiday-text)]'
                    : h.origin === 'sports'
                    ? 'bg-[var(--accent-soft)] text-[var(--text-primary)] border border-[var(--border-hairline)]'
                    : 'bg-[var(--observance-bg)] text-[var(--observance-text)]'
                }`}
              >
                <div className="flex items-center gap-2 font-semibold">
                  <DayEventSymbolIcon kind={getEventSymbolForHoliday(h)} className="w-4 h-4 shrink-0" />
                  <span>{lang === 'fa' ? h.titleFa : h.titleEn}</span>
                </div>
                <div className="mt-0.5 text-[11px] opacity-80">
                  {h.isOfficialHoliday
                    ? t.officialHoliday
                    : h.origin === 'sports'
                    ? `${t.sportsOccasion}${
                        h.descriptionFa || h.descriptionEn
                          ? ` · ${lang === 'fa' ? h.descriptionFa : h.descriptionEn}`
                          : ''
                      }`
                    : h.origin === 'great-figure'
                    ? t.greatFigureLabel
                    : h.origin === 'iran-religious'
                    ? t.religiousHoliday
                    : h.origin === 'us-official' || h.origin === 'international'
                    ? t.usInternational
                    : t.culturalOccasion}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Dedicated Great Figures Highlight */}
      {greatFigures.length > 0 && (
        <section className="space-y-2 border-b border-[var(--border-hairline)] pb-4">
          <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
            {t.greatFiguresSection}
          </h3>
          <div className="space-y-2">
            {greatFigures.map((fig) => (
              <div
                key={fig.id}
                className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-3 text-xs"
              >
                <div className="flex items-center gap-2 font-bold text-[var(--text-primary)]">
                  <DayEventSymbolIcon kind="great-figure" className="w-4 h-4 shrink-0" />
                  <span>{lang === 'fa' ? fig.nameFa : fig.nameEn}</span>
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-[var(--accent-secondary)]">
                  {lang === 'fa' ? fig.eraFa : fig.eraEn}
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  {lang === 'fa' ? fig.summaryFa : fig.summaryEn}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Day Events */}
      <section className="space-y-2.5 border-b border-[var(--border-hairline)] pb-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
            {t.eventsAndReminders}
          </h3>
          <div className="flex items-center gap-1.5">
            <span className="text-xs text-[var(--text-muted)] tabular-nums">
              {localizeDigits(dayEvents.length, lang)}
            </span>
            <button
              type="button"
              onClick={onAddEventClick}
              aria-label={t.addEvent}
              title={t.addEvent}
              className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--accent-primary)] transition-colors hover:bg-[var(--bg-hover)]"
            >
              <PlusIcon className="w-3 h-3" />
            </button>
          </div>
        </div>

        {dayEvents.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--border-hairline)] px-3 py-4 text-center">
            <p className="text-xs text-[var(--text-muted)]">{t.noEventsForDay}</p>
            <button
              type="button"
              onClick={onAddEventClick}
              className="mt-2 text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              {t.addFirstEvent}
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {dayEvents.map((ev) => (
              <div
                key={ev.id}
                className="group flex items-start justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 p-2.5 transition-colors hover:border-[var(--border-strong)]"
              >
                <div className="flex min-w-0 items-start gap-2.5">
                  <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[var(--bg-subtle)] text-[var(--accent-primary)]">
                    <CategoryIcon category={ev.category} className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div dir="auto" className="truncate text-xs font-semibold text-[var(--text-primary)]">
                      {ev.title}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] tabular-nums">
                      <span>{localizeDigits(`${ev.startTime} – ${ev.endTime}`, lang)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{t.categories[ev.category]}</span>
                    </div>
                    {ev.notes && (
                      <p dir="auto" className="mt-1 line-clamp-2 text-[11px] text-[var(--text-secondary)]">
                        {ev.notes}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1 opacity-70 group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => onEditEvent(ev)}
                    aria-label={t.edit}
                    className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  >
                    <EditIcon className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteEvent(ev.id)}
                    aria-label={t.delete}
                    className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--holiday-bg)] hover:text-[var(--holiday-text)]"
                  >
                    <TrashIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Daily Checklist */}
      <section className="space-y-2 border-b border-[var(--border-hairline)] pb-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
            {t.dailyChecklist}
          </h3>
          {dayRecord.checklist.length > 0 && (
            <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
              {localizeDigits(completedTasks, lang)} / {localizeDigits(dayRecord.checklist.length, lang)}
            </span>
          )}
        </div>

        <form onSubmit={handleAddTask} className="flex gap-1.5">
          <input
            type="text"
            dir="auto"
            value={newTaskText}
            onChange={(e) => setNewTaskText(e.target.value)}
            placeholder={t.addTaskPlaceholder}
            className="min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)] focus:outline-none"
          />
          <button
            type="submit"
            aria-label={t.addTaskPlaceholder}
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
          >
            <PlusIcon className="w-3.5 h-3.5" />
          </button>
        </form>

        {dayRecord.checklist.length > 0 && (
          <ul className="space-y-1 pt-1">
            {dayRecord.checklist.map((item) => (
              <li
                key={item.id}
                className="group flex items-center justify-between gap-2 rounded-md px-1.5 py-1 hover:bg-[var(--bg-subtle)]/60"
              >
                <button
                  type="button"
                  onClick={() => toggleTask(item.id)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-start"
                >
                  <span
                    className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                      item.done
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-contrast)]'
                        : 'border-[var(--border-strong)] bg-transparent'
                    }`}
                  >
                    {item.done && <CheckIcon className="w-2.5 h-2.5" />}
                  </span>
                  <span
                    dir="auto"
                    className={`truncate text-xs ${
                      item.done ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {item.text}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => deleteTask(item.id)}
                  aria-label={t.delete}
                  className="opacity-0 group-hover:opacity-100 rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--holiday-text)]"
                >
                  <CloseIcon className="w-3 h-3" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Daily Note */}
      <section className="space-y-2 border-b border-[var(--border-hairline)] pb-4">
        <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
          {t.dailyNote}
        </h3>
        <textarea
          dir="auto"
          rows={3}
          value={dayRecord.note}
          onChange={(e) => onUpdateDayRecord(selectedIso, { note: e.target.value })}
          placeholder={t.notePlaceholder}
          className="w-full resize-none rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--border-strong)] focus:outline-none"
        />
      </section>

      {/* Collapsible Occasion Countdowns Drawer */}
      <section className="space-y-2.5 border-b border-[var(--border-hairline)] pb-4">
        <button
          type="button"
          onClick={() => setCountdownsOpen((v) => !v)}
          aria-expanded={countdownsOpen}
          className="group flex w-full items-center justify-between gap-2 rounded-lg px-1 py-1 text-start transition-colors hover:bg-[var(--bg-subtle)]/60"
        >
          <div className="flex items-center gap-2">
            <AnimatedPlusIcon open={countdownsOpen} className="h-5 w-5" />
            <h3 className="text-xs font-semibold text-[var(--text-secondary)]">
              {t.countdowns}
            </h3>
          </div>
          <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
            {localizeDigits(countdowns.length, lang)}
          </span>
        </button>

        {countdownsOpen && (
          <div className="space-y-2.5 pt-0.5">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowOccasionForm((v) => {
                    if (!v) {
                      setOccMonth(selectedJalali.jm);
                      setOccDay(selectedJalali.jd);
                    }
                    return !v;
                  });
                }}
                className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline"
              >
                {showOccasionForm ? t.cancel : `+ ${t.addCustomOccasion}`}
              </button>
            </div>

            {showOccasionForm && (
              <form
                onSubmit={handleCreateOccasion}
                className="space-y-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-2.5"
              >
                <input
                  type="text"
                  dir="rtl"
                  value={occTitleFa}
                  onChange={(e) => setOccTitleFa(e.target.value)}
                  placeholder={t.occasionTitleFa}
                  className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none"
                />
                <input
                  type="text"
                  dir="ltr"
                  value={occTitleEn}
                  onChange={(e) => setOccTitleEn(e.target.value)}
                  placeholder={t.occasionTitleEn}
                  className="w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none"
                />
                <div className="flex gap-2">
                  <select
                    value={occMonth}
                    onChange={(e) => {
                      const nextMonth = Number(e.target.value);
                      const maxForMonth = jalaaliMonthLength(selectedJalali.jy, nextMonth);
                      setOccMonth(nextMonth);
                      setOccDay((prev) => Math.min(prev, maxForMonth));
                    }}
                    className="flex-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-xs text-[var(--text-primary)]"
                  >
                    {JALALI_MONTHS_FA.map((m, idx) => (
                      <option key={m} value={idx + 1}>
                        {lang === 'fa' ? m : JALALI_MONTHS_EN[idx]}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    inputMode="numeric"
                    dir="ltr"
                    value={localizeDigits(occDay, lang)}
                    onChange={(e) => {
                      const clean = toLatinDigits(e.target.value).replace(/\D/g, '').slice(0, 2);
                      if (!clean) return;
                      const maxForMonth = jalaaliMonthLength(selectedJalali.jy, occMonth);
                      const parsed = Number(clean) || 1;
                      setOccDay(Math.min(maxForMonth, Math.max(1, parsed)));
                    }}
                    className="w-16 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2 py-1 text-center text-xs text-[var(--text-primary)] tabular-nums"
                  />
                  <button
                    type="submit"
                    className="rounded-md bg-[var(--accent-primary)] px-3 py-1 text-xs font-medium text-[var(--accent-contrast)]"
                  >
                    {t.save}
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-1.5">
              {countdowns.map((cd) => (
                <div
                  key={cd.id}
                  className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-[var(--bg-subtle)]/60"
                >
                  <button
                    type="button"
                    onClick={() => onSelectDate(cd.targetIso)}
                    className="inline-flex min-w-0 flex-1 items-center gap-1.5 truncate text-start text-[var(--text-primary)] hover:underline"
                  >
                    {cd.sportKind && (
                      <SportBadgeIcon kind={cd.sportKind} className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span className="truncate">{cd.title}</span>
                  </button>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
                      {cd.daysLeft === 0
                        ? t.todayLabel
                        : cd.daysLeft === 1
                        ? t.tomorrow
                        : `${localizeDigits(cd.daysLeft, lang)} ${t.daysLeft}`}
                    </span>
                    {cd.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomOccasion(cd.id)}
                        aria-label={t.delete}
                        className="rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--holiday-text)]"
                      >
                        <CloseIcon className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Daily Quote from Great Thinkers */}
      <section className="space-y-2 border-b border-[var(--border-hairline)] pb-4">
        <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--text-secondary)]">
          <span className="flex items-center gap-1.5">
            <QuoteMarkIcon className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
            <h3>{t.dailyQuoteTitle}</h3>
          </span>
          {activeTheme && <ThemeEmblemIcon theme={activeTheme} className="w-3.5 h-3.5 opacity-80" />}
        </div>
        <blockquote className="hengam-themed-quote rounded-xl p-3">
          <p className="text-xs leading-relaxed text-[var(--text-primary)]">
            «{lang === 'fa' ? dailyQuote.textFa : dailyQuote.textEn}»
          </p>
          <footer className="mt-2 text-[11px] font-medium text-[var(--text-muted)]">
            — {lang === 'fa' ? dailyQuote.authorFa : dailyQuote.authorEn}
          </footer>
        </blockquote>
      </section>

      {/* 4-Calendar Date Converter Quick Launcher */}
      <button
        type="button"
        onClick={onOpenConverter}
        className="flex w-full items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/80 px-3 py-2.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
      >
        <span className="flex items-center gap-2">
          <ConverterArrowsIcon className="w-4 h-4 text-[var(--accent-primary)]" />
          <span>{t.dateConverter}</span>
        </span>
        <span className="text-[11px] text-[var(--text-muted)]">
          {lang === 'fa' ? 'شمسی · شاهنشاهی · میلادی · قمری' : 'Jalali · Imperial · Greg · Hijri'}
        </span>
      </button>
    </aside>
  );
};

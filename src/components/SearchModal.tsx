import React, { useMemo, useState } from 'react';
import { AppSettings, CalendarEvent, DayRecord } from '../types/calendar';
import { addDaysIso, formatJalaliFull, isLeapJalaaliYear, jalaliToIso } from '../utils/calendars';
import { getHolidaysForDate } from '../data/holidays';
import { localizeDigits, TRANSLATIONS } from '../i18n/translations';
import { CloseIcon, SearchIcon } from './Icons';

interface SearchModalProps {
  viewYear: number;
  events: CalendarEvent[];
  dayRecords: Record<string, DayRecord>;
  settings: AppSettings;
  onSelectDate: (iso: string) => void;
  onClose: () => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  viewYear,
  events,
  dayRecords,
  settings,
  onSelectDate,
  onClose,
}) => {
  const lang = settings.language;
  const t = TRANSLATIONS[lang];
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const items: { id: string; dateIso: string; title: string; subtitle: string }[] = [];

    // 1. Search Events
    for (const ev of events) {
      if (
        ev.title.toLowerCase().includes(q) ||
        (ev.notes && ev.notes.toLowerCase().includes(q))
      ) {
        items.push({
          id: `ev-${ev.id}`,
          dateIso: ev.dateIso,
          title: ev.title,
          subtitle: `${formatJalaliFull(ev.dateIso, lang)} · ${localizeDigits(ev.startTime, lang)}`,
        });
      }
    }

    // 2. Search Daily Notes
    for (const [dateIso, rec] of Object.entries(dayRecords)) {
      if (rec.note && rec.note.toLowerCase().includes(q)) {
        items.push({
          id: `note-${dateIso}`,
          dateIso,
          title: rec.note.slice(0, 80),
          subtitle: `${t.dailyNote} · ${formatJalaliFull(dateIso, lang)}`,
        });
      }
    }

    // 3. Search Holidays across active Jalali year
    const startOfYearIso = jalaliToIso(viewYear, 1, 1);
    const totalDaysInYear = isLeapJalaaliYear(viewYear) ? 366 : 365;
    for (let i = 0; i < totalDaysInYear; i += 1) {
      const iso = addDaysIso(startOfYearIso, i);
      const hols = getHolidaysForDate(iso, settings.holidayOriginsEnabled);
      for (const h of hols) {
        if (
          h.titleFa.toLowerCase().includes(q) ||
          h.titleEn.toLowerCase().includes(q) ||
          (h.descriptionFa && h.descriptionFa.toLowerCase().includes(q)) ||
          (h.descriptionEn && h.descriptionEn.toLowerCase().includes(q))
        ) {
          items.push({
            id: `hol-${h.id}-${iso}`,
            dateIso: iso,
            title: lang === 'fa' ? h.titleFa : h.titleEn,
            subtitle: `${h.isOfficialHoliday ? t.officialHoliday : t.culturalOccasion} · ${formatJalaliFull(iso, lang)}`,
          });
        }
      }
    }

    return items.slice(0, 25);
  }, [dayRecords, events, lang, query, settings.holidayOriginsEnabled, t.culturalOccasion, t.dailyNote, t.officialHoliday, viewYear]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 p-4 pt-16 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="hengam-themed-panel w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--border-hairline)]"
      >
        <div className="flex items-center gap-3 border-b border-[var(--border-hairline)] px-4 py-3">
          <SearchIcon className="w-4 h-4 shrink-0 text-[var(--text-muted)]" />
          <input
            type="text"
            dir="auto"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchPlaceholder}
            className="min-w-0 flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)]"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-2">
          {query.trim() && results.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--text-muted)]">
              {t.searchResultsEmpty}
            </div>
          ) : (
            results.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  onSelectDate(r.dateIso);
                  onClose();
                }}
                className="flex w-full flex-col items-start rounded-xl px-3.5 py-2.5 text-start transition-colors hover:bg-[var(--bg-subtle)]"
              >
                <span dir="auto" className="text-xs font-semibold text-[var(--text-primary)]">
                  {r.title}
                </span>
                <span className="mt-0.5 text-[11px] text-[var(--text-muted)]">{r.subtitle}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

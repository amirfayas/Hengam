import { AppSettings, CalendarEvent } from '../types/calendar';
import { getHolidaysForDate } from '../data/holidays';

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

function fromMinutes(mins: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, mins));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export interface ConflictAnalysis {
  overlappingEvents: CalendarEvent[];
  isOfficialHoliday: boolean;
  holidayTitles: string[];
  suggestedStartTime: string | null;
  suggestedEndTime: string | null;
}

export function analyzeSchedulingConflicts(
  candidate: {
    id?: string;
    dateIso: string;
    startTime: string;
    endTime: string;
  },
  existingEvents: CalendarEvent[],
  settings: AppSettings
): ConflictAnalysis {
  const startM = toMinutes(candidate.startTime);
  const endM = Math.max(startM + 15, toMinutes(candidate.endTime));
  const duration = endM - startM;

  const sameDayEvents = existingEvents
    .filter((ev) => ev.dateIso === candidate.dateIso && ev.id !== candidate.id)
    .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));

  const overlappingEvents = sameDayEvents.filter((ev) => {
    const s = toMinutes(ev.startTime);
    const e = Math.max(s + 15, toMinutes(ev.endTime));
    return startM < e && endM > s;
  });

  const holidays = getHolidaysForDate(candidate.dateIso, settings.holidayOriginsEnabled);
  const officialHolidays = holidays.filter((h) => h.isOfficialHoliday);

  let suggestedStartTime: string | null = null;
  let suggestedEndTime: string | null = null;

  if (overlappingEvents.length > 0) {
    // Search nearest free slot starting from requested time or 08:00..21:30
    const candidates: number[] = [];
    for (let t = Math.max(8 * 60, startM); t + duration <= 22 * 60; t += 30) {
      candidates.push(t);
    }
    for (let t = 8 * 60; t < startM; t += 30) {
      candidates.push(t);
    }
    for (const t of candidates) {
      const tEnd = t + duration;
      const busy = sameDayEvents.some((ev) => {
        const s = toMinutes(ev.startTime);
        const e = Math.max(s + 15, toMinutes(ev.endTime));
        return t < e && tEnd > s;
      });
      if (!busy) {
        suggestedStartTime = fromMinutes(t);
        suggestedEndTime = fromMinutes(tEnd);
        break;
      }
    }
  }

  return {
    overlappingEvents,
    isOfficialHoliday: officialHolidays.length > 0,
    holidayTitles: officialHolidays.map((h) =>
      settings.language === 'fa' ? h.titleFa : h.titleEn
    ),
    suggestedStartTime,
    suggestedEndTime,
  };
}

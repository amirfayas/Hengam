import { AppSettings, CalendarEvent, RescheduleSuggestion } from '../types/calendar';
import { getHolidaysForDate } from '../data/holidays';

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function fromMinutes(mins: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, mins));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function isTimeRangeInQuietOrRest(
  startTime: string,
  endTime: string,
  rangeStart: string,
  rangeEnd: string
): boolean {
  const s = toMinutes(startTime);
  const e = Math.max(s + 15, toMinutes(endTime));
  const rStart = toMinutes(rangeStart);
  const rEnd = toMinutes(rangeEnd);

  // Overnight wrap (e.g. 22:00 .. 07:30)
  if (rStart > rEnd) {
    return (s < rEnd && e > 0) || (s < 24 * 60 && e > rStart);
  }
  return s < rEnd && e > rStart;
}

export function isClockInQuietHours(now: Date, settings: AppSettings): boolean {
  if (!settings.quietHoursEnabled) return false;
  const cur = now.getHours() * 60 + now.getMinutes();
  const rStart = toMinutes(settings.quietHoursStart);
  const rEnd = toMinutes(settings.quietHoursEnd);
  if (rStart > rEnd) {
    return cur >= rStart || cur < rEnd;
  }
  return cur >= rStart && cur < rEnd;
}

export interface ConflictAnalysis {
  overlappingEvents: CalendarEvent[];
  restOverlap: boolean;
  isOfficialHoliday: boolean;
  holidayTitles: string[];
  suggestedStartTime: string | null;
  suggestedEndTime: string | null;
}

function findNearestFreeSlot(
  requestedStartM: number,
  duration: number,
  sameDayEvents: CalendarEvent[],
  settings: AppSettings
): { start: string; end: string } | null {
  const restEnabled = settings.restProtectionEnabled;
  const candidates: number[] = [];

  for (let t = Math.max(7 * 60, requestedStartM); t + duration <= 22 * 60; t += 30) {
    candidates.push(t);
  }
  for (let t = 7 * 60; t < requestedStartM; t += 30) {
    candidates.push(t);
  }

  for (const t of candidates) {
    const tEnd = t + duration;
    const tStartStr = fromMinutes(t);
    const tEndStr = fromMinutes(tEnd);

    if (
      restEnabled &&
      isTimeRangeInQuietOrRest(tStartStr, tEndStr, settings.restHoursStart, settings.restHoursEnd)
    ) {
      continue;
    }

    const busy = sameDayEvents.some((ev) => {
      const s = toMinutes(ev.startTime);
      const e = Math.max(s + 15, toMinutes(ev.endTime));
      return t < e && tEnd > s;
    });

    if (!busy) {
      return { start: tStartStr, end: tEndStr };
    }
  }
  return null;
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

  const restOverlap =
    settings.restProtectionEnabled &&
    isTimeRangeInQuietOrRest(
      candidate.startTime,
      candidate.endTime,
      settings.restHoursStart,
      settings.restHoursEnd
    );

  const holidays = getHolidaysForDate(candidate.dateIso, settings.holidayOriginsEnabled);
  const officialHolidays = holidays.filter((h) => h.isOfficialHoliday);

  let suggestedStartTime: string | null = null;
  let suggestedEndTime: string | null = null;

  if (overlappingEvents.length > 0 || restOverlap) {
    const slot = findNearestFreeSlot(startM, duration, sameDayEvents, settings);
    if (slot) {
      suggestedStartTime = slot.start;
      suggestedEndTime = slot.end;
    }
  }

  return {
    overlappingEvents,
    restOverlap,
    isOfficialHoliday: officialHolidays.length > 0,
    holidayTitles: officialHolidays.map((h) =>
      settings.language === 'fa' ? h.titleFa : h.titleEn
    ),
    suggestedStartTime,
    suggestedEndTime,
  };
}

export function suggestRescheduleAlternatives(
  changedEvent: CalendarEvent,
  allEvents: CalendarEvent[],
  settings: AppSettings
): RescheduleSuggestion[] {
  if (!settings.autoRescheduleSuggestions) return [];
  const sameDayOthers = allEvents
    .filter((ev) => ev.dateIso === changedEvent.dateIso && ev.id !== changedEvent.id)
    .sort((a, b) => toMinutes(a.startTime) - toMinutes(b.startTime));

  const chS = toMinutes(changedEvent.startTime);
  const chE = Math.max(chS + 15, toMinutes(changedEvent.endTime));
  const suggestions: RescheduleSuggestion[] = [];

  for (const other of sameDayOthers) {
    const oS = toMinutes(other.startTime);
    const oE = Math.max(oS + 15, toMinutes(other.endTime));
    const overlapsChanged = chS < oE && chE > oS;
    const violatesRest =
      settings.restProtectionEnabled &&
      isTimeRangeInQuietOrRest(other.startTime, other.endTime, settings.restHoursStart, settings.restHoursEnd);

    if (overlapsChanged || violatesRest) {
      const slot = findNearestFreeSlot(
        Math.max(oS, chE),
        Math.max(30, oE - oS),
        [...sameDayOthers.filter((x) => x.id !== other.id), changedEvent],
        settings
      );
      if (slot) {
        suggestions.push({
          eventId: other.id,
          eventTitle: other.title,
          dateIso: other.dateIso,
          suggestedStartTime: slot.start,
          suggestedEndTime: slot.end,
          reason: overlapsChanged ? 'overlap' : 'rest-hours',
        });
      }
    }
  }

  return suggestions;
}

import {
  AppSettings,
  CalendarEvent,
  CustomOccasion,
  GreatFigureEntry,
  GregorianDate,
  HijriDate,
  HolidayItem,
  ImperialDate,
  JalaliDate,
} from '../types/calendar';
import {
  getDaysDifference,
  getPersianWeekdayIndex,
  isoToHijri,
  isoToImperial,
  isoToJalali,
  parseIsoDate,
} from './calendars';
import { getHolidaysForDate, isIranFridayHoliday } from '../data/holidays';
import { getGreatFiguresForDate } from '../data/greatFigures';

export interface DateSnapshot {
  iso: string;
  jalali: JalaliDate;
  imperial: ImperialDate;
  gregorian: GregorianDate;
  hijri: HijriDate;
  weekdayIndex: number;
  isToday: boolean;
  daysDelta: number;
  isHoliday: boolean;
  isFriday: boolean;
  holidays: HolidayItem[];
  greatFigures: GreatFigureEntry[];
  personalEvents: CalendarEvent[];
  customOccasions: CustomOccasion[];
}

export function buildDateSnapshot(
  targetIso: string,
  todayIso: string,
  events: CalendarEvent[],
  customOccasions: CustomOccasion[],
  settings: AppSettings
): DateSnapshot {
  const jalali = isoToJalali(targetIso);
  const imperial = isoToImperial(targetIso);
  const gregorian = parseIsoDate(targetIso);
  const hijri = isoToHijri(targetIso);
  const weekdayIndex = getPersianWeekdayIndex(targetIso);
  const daysDelta = getDaysDifference(todayIso, targetIso);

  const holidays = getHolidaysForDate(targetIso, settings.holidayOriginsEnabled);
  const isFriday = isIranFridayHoliday(targetIso);
  const isHoliday = holidays.some((h) => h.isOfficialHoliday) || isFriday;

  const greatFigures =
    settings.holidayOriginsEnabled.greatFigures === false
      ? []
      : getGreatFiguresForDate(targetIso);

  const personalEvents =
    settings.holidayOriginsEnabled.personalEvents === false
      ? []
      : events
          .filter((e) => e.dateIso === targetIso)
          .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const matchedOccasions =
    settings.holidayOriginsEnabled.personalEvents === false
      ? []
      : customOccasions.filter((occ) =>
          occ.calendarType === 'jalali'
            ? occ.month === jalali.jm && occ.day === jalali.jd
            : occ.month === gregorian.gm && occ.day === gregorian.gd
        );

  return {
    iso: targetIso,
    jalali,
    imperial,
    gregorian,
    hijri,
    weekdayIndex,
    isToday: targetIso === todayIso,
    daysDelta,
    isHoliday,
    isFriday,
    holidays,
    greatFigures,
    personalEvents,
    customOccasions: matchedOccasions,
  };
}

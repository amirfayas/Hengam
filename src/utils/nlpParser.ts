import { EventCategory } from '../types/calendar';
import { JALALI_MONTHS_FA, GREGORIAN_MONTHS_EN, GREGORIAN_MONTHS_SHORT_EN, PERSIAN_DIGITS } from '../i18n/translations';
import {
  addDaysIso,
  getPersianWeekdayIndex,
  gregorianMonthLength,
  isoToJalali,
  jalaaliMonthLength,
  jalaliToIso,
  parseIsoDate,
  toIsoDate,
} from './calendars';

export interface ParsedQuickAdd {
  title: string;
  dateIso: string;
  startTime: string;
  endTime: string;
  category: EventCategory;
  detectedDate: boolean;
  detectedTime: boolean;
}

function normalizeDigits(text: string): string {
  return text.replace(/[۰-۹]/g, (d) => String(PERSIAN_DIGITS.indexOf(d)));
}

function addHourToTime(hhmm: string, minutesToAdd = 60): string {
  const [h, m] = hhmm.split(':').map(Number);
  const total = Math.min(23 * 60 + 55, h * 60 + m + minutesToAdd);
  const nh = Math.floor(total / 60);
  const nm = total % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

const FA_WEEKDAYS: { pattern: RegExp; satIndex: number }[] = [
  { pattern: /(?:^|[\s،])(یک[\s\u200c]*شنبه)(?=$|[\s،])/, satIndex: 1 },
  { pattern: /(?:^|[\s،])(دوشنبه)(?=$|[\s،])/, satIndex: 2 },
  { pattern: /(?:^|[\s،])(سه[\s\u200c]*شنبه)(?=$|[\s،])/, satIndex: 3 },
  { pattern: /(?:^|[\s،])(چهار[\s\u200c]*شنبه)(?=$|[\s،])/, satIndex: 4 },
  { pattern: /(?:^|[\s،])(پنج[\s\u200c]*شنبه)(?=$|[\s،])/, satIndex: 5 },
  { pattern: /(?:^|[\s،])(جمعه)(?=$|[\s،])/, satIndex: 6 },
  { pattern: /(?:^|[\s،])(شنبه)(?=$|[\s،])/, satIndex: 0 },
];

const EN_WEEKDAYS: { pattern: RegExp; satIndex: number }[] = [
  { pattern: /\b(?:next\s+)?saturday\b/i, satIndex: 0 },
  { pattern: /\b(?:next\s+)?sunday\b/i, satIndex: 1 },
  { pattern: /\b(?:next\s+)?monday\b/i, satIndex: 2 },
  { pattern: /\b(?:next\s+)?tuesday\b/i, satIndex: 3 },
  { pattern: /\b(?:next\s+)?wednesday\b/i, satIndex: 4 },
  { pattern: /\b(?:next\s+)?thursday\b/i, satIndex: 5 },
  { pattern: /\b(?:next\s+)?friday\b/i, satIndex: 6 },
];

function detectCategory(text: string): EventCategory {
  const lower = text.toLowerCase();
  if (/(جلسه|کار|مشتری|پروژه|تماس|ارائه|meeting|call|client|standup|sync|review|work|office)/i.test(lower)) {
    return 'work';
  }
  if (/(پزشک|دکتر|ورزش|باشگاه|دارو|دندان|سلامت|doctor|dentist|gym|workout|health|clinic)/i.test(lower)) {
    return 'health';
  }
  if (/(بانک|قسط|وام|پرداخت|فاکتور|حقوق|مالی|bank|pay|invoice|bill|tax|finance)/i.test(lower)) {
    return 'finance';
  }
  if (/(تولد|سالگرد|مهمانی|جشن|عید|birthday|anniversary|party|wedding|celebration)/i.test(lower)) {
    return 'occasion';
  }
  return 'personal';
}

export function parseQuickAddText(rawInput: string, anchorTodayIso: string): ParsedQuickAdd {
  let working = normalizeDigits(rawInput).trim();
  let dateIso = anchorTodayIso;
  let startTime = '10:00';
  let detectedDate = false;
  let detectedTime = false;

  // 1. Relative date tokens (Persian & English)
  if (/(^|\s)پس[\s‌]*فردا(\s|$)/.test(working)) {
    dateIso = addDaysIso(anchorTodayIso, 2);
    detectedDate = true;
    working = working.replace(/(^|\s)پس[\s‌]*فردا(\s|$)/g, ' ');
  } else if (/(^|\s)فردا(\s|$)/.test(working)) {
    dateIso = addDaysIso(anchorTodayIso, 1);
    detectedDate = true;
    working = working.replace(/(^|\s)فردا(\s|$)/g, ' ');
  } else if (/(^|\s)امروز(\s|$)/.test(working)) {
    dateIso = anchorTodayIso;
    detectedDate = true;
    working = working.replace(/(^|\s)امروز(\s|$)/g, ' ');
  } else if (/\bday after tomorrow\b/i.test(working)) {
    dateIso = addDaysIso(anchorTodayIso, 2);
    detectedDate = true;
    working = working.replace(/\bday after tomorrow\b/gi, ' ');
  } else if (/\btomorrow\b/i.test(working)) {
    dateIso = addDaysIso(anchorTodayIso, 1);
    detectedDate = true;
    working = working.replace(/\btomorrow\b/gi, ' ');
  } else if (/\btoday\b/i.test(working)) {
    dateIso = anchorTodayIso;
    detectedDate = true;
    working = working.replace(/\btoday\b/gi, ' ');
  }

  // 2. Explicit Jalali date: e.g. "25 آذر"
  if (!detectedDate) {
    const jToday = isoToJalali(anchorTodayIso);
    for (let idx = 0; idx < JALALI_MONTHS_FA.length; idx += 1) {
      const mName = JALALI_MONTHS_FA[idx];
      const regex = new RegExp(`(\\d{1,2})\\s+${mName}`);
      const match = working.match(regex);
      if (match) {
        const month = idx + 1;
        const year = month < jToday.jm ? jToday.jy + 1 : jToday.jy;
        const day = Math.min(jalaaliMonthLength(year, month), Math.max(1, parseInt(match[1], 10)));
        dateIso = jalaliToIso(year, month, day);
        detectedDate = true;
        working = working.replace(match[0], ' ');
        break;
      }
    }
  }

  // 3. Explicit English Gregorian date: e.g. "Dec 25" or "December 25"
  if (!detectedDate) {
    const gToday = parseIsoDate(anchorTodayIso);
    for (let idx = 0; idx < GREGORIAN_MONTHS_EN.length; idx += 1) {
      const full = GREGORIAN_MONTHS_EN[idx];
      const short = GREGORIAN_MONTHS_SHORT_EN[idx];
      const regex = new RegExp(`\\b(?:${full}|${short})\\s+(\\d{1,2})\\b`, 'i');
      const match = working.match(regex);
      if (match) {
        const month = idx + 1;
        const year = month < gToday.gm ? gToday.gy + 1 : gToday.gy;
        const day = Math.min(gregorianMonthLength(year, month), Math.max(1, parseInt(match[1], 10)));
        dateIso = toIsoDate(year, month, day);
        detectedDate = true;
        working = working.replace(match[0], ' ');
        break;
      }
    }
  }

  // 4. Weekday matching (Persian & English)
  if (!detectedDate) {
    const todaySatIdx = getPersianWeekdayIndex(anchorTodayIso);
    for (const wd of FA_WEEKDAYS) {
      if (wd.pattern.test(working)) {
        const delta = (wd.satIndex - todaySatIdx + 7) % 7;
        dateIso = addDaysIso(anchorTodayIso, delta === 0 ? 7 : delta);
        detectedDate = true;
        working = working.replace(wd.pattern, ' ');
        break;
      }
    }
  }

  if (!detectedDate) {
    const todaySatIdx = getPersianWeekdayIndex(anchorTodayIso);
    for (const wd of EN_WEEKDAYS) {
      if (wd.pattern.test(working)) {
        const delta = (wd.satIndex - todaySatIdx + 7) % 7;
        dateIso = addDaysIso(anchorTodayIso, delta === 0 ? 7 : delta);
        detectedDate = true;
        working = working.replace(wd.pattern, ' ');
        break;
      }
    }
  }

  // 5. Time matching (Persian & English)
  // Order avoids capturing stray quantities like "جلسه 25 نفره ساعت 16" as hour 25
  const enTimeRegex = /\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i;
  const faColonRegex = /(?:ساعت\s*)?(\d{1,2}):(\d{2})(?:\s*(صبح|ظهر|عصر|شب|بعدازظهر|بعد از ظهر))?/;
  const faSaatRegex = /ساعت\s*(\d{1,2})(?:\s*(صبح|ظهر|عصر|شب|بعدازظهر|بعد از ظهر))?/;
  const faMeridiemRegex = /(\d{1,2})\s*(صبح|ظهر|عصر|شب|بعدازظهر|بعد از ظهر)/;

  const applyPeriodHour = (rawHour: number, period: string): number => {
    let h = rawHour;
    if ((period === 'عصر' || period === 'شب' || period.includes('بعد')) && h < 12) {
      h += 12;
    } else if (period === 'ظهر' && h < 11) {
      h += 12;
    } else if (period === 'صبح' && h === 12) {
      h = 0;
    }
    return h;
  };

  const enMatch = working.match(enTimeRegex);
  if (enMatch) {
    let hour = parseInt(enMatch[1], 10);
    const minute = parseInt(enMatch[2] || '0', 10);
    const meridiem = enMatch[3].toLowerCase();
    if (meridiem === 'pm' && hour < 12) hour += 12;
    if (meridiem === 'am' && hour === 12) hour = 0;
    if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
      startTime = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
      detectedTime = true;
      working = working.replace(enMatch[0], ' ');
    }
  } else {
    const colonMatch = working.match(faColonRegex);
    const saatMatch = colonMatch ? null : working.match(faSaatRegex);
    const meridiemMatch = colonMatch || saatMatch ? null : working.match(faMeridiemRegex);

    if (colonMatch) {
      const hour = applyPeriodHour(parseInt(colonMatch[1], 10), colonMatch[3] || '');
      const minute = parseInt(colonMatch[2], 10);
      if (hour >= 0 && hour <= 23 && minute >= 0 && minute <= 59) {
        startTime = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
        detectedTime = true;
        working = working.replace(colonMatch[0], ' ');
      }
    } else if (saatMatch) {
      const hour = applyPeriodHour(parseInt(saatMatch[1], 10), saatMatch[2] || '');
      if (hour >= 0 && hour <= 23) {
        startTime = `${String(hour).padStart(2, '0')}:00`;
        detectedTime = true;
        working = working.replace(saatMatch[0], ' ');
      }
    } else if (meridiemMatch) {
      const hour = applyPeriodHour(parseInt(meridiemMatch[1], 10), meridiemMatch[2] || '');
      if (hour >= 0 && hour <= 23) {
        startTime = `${String(hour).padStart(2, '0')}:00`;
        detectedTime = true;
        working = working.replace(meridiemMatch[0], ' ');
      }
    }
  }

  const cleanedTitle = working
    .replace(/\s+/g, ' ')
    .replace(/^[\s،,-]+|[\s،,-]+$/g, '')
    .trim();

  return {
    title: cleanedTitle || rawInput.trim(),
    dateIso,
    startTime,
    endTime: addHourToTime(startTime, 60),
    category: detectCategory(rawInput),
    detectedDate,
    detectedTime,
  };
}

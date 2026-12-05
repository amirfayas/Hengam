import { AppSettings, EventSymbolKind, HolidayItem } from '../types/calendar';
import {
  getPersianWeekdayIndex,
  isoToHijri,
  isoToJalali,
  isLeapJalaaliYear,
  parseIsoDate,
} from '../utils/calendars';
import { getSportEventsForDate } from './sports';
import { getGreatFiguresForDate } from './greatFigures';

interface FixedHolidayDef {
  month: number;
  day: number;
  origin: HolidayItem['origin'];
  isOfficialHoliday: boolean;
  symbol?: EventSymbolKind;
  titleFa: string;
  titleEn: string;
  descriptionFa?: string;
  descriptionEn?: string;
}

// Iranian Solar Hijri (Jalali) Official & Cultural Dates
const IRAN_JALALI_DATES: FixedHolidayDef[] = [
  { month: 1, day: 1, origin: 'iran-official', isOfficialHoliday: true, symbol: 'nowruz', titleFa: 'جشن نوروز و آغاز سال نو', titleEn: 'Nowruz (Persian New Year)', descriptionFa: 'نخستین روز بهار و عید باستانی ایرانیان' },
  { month: 1, day: 2, origin: 'iran-official', isOfficialHoliday: true, symbol: 'nowruz', titleFa: 'عید نوروز', titleEn: 'Nowruz Holiday' },
  { month: 1, day: 3, origin: 'iran-official', isOfficialHoliday: true, symbol: 'nowruz', titleFa: 'عید نوروز', titleEn: 'Nowruz Holiday' },
  { month: 1, day: 4, origin: 'iran-official', isOfficialHoliday: true, symbol: 'nowruz', titleFa: 'عید نوروز', titleEn: 'Nowruz Holiday' },
  { month: 1, day: 12, origin: 'iran-official', isOfficialHoliday: true, symbol: 'holiday', titleFa: 'روز جمهوری اسلامی ایران', titleEn: 'Islamic Republic Day' },
  { month: 1, day: 13, origin: 'iran-official', isOfficialHoliday: true, symbol: 'nowruz', titleFa: 'روز طبیعت (سیزده‌بدر)', titleEn: 'Sizdah Bedar (Nature Day)' },
  { month: 2, day: 10, origin: 'iran-cultural', isOfficialHoliday: false, symbol: 'nowruz', titleFa: 'جشن گلاب‌گیری و روز خلیج فارس', titleEn: 'Persian Gulf National Day' },
  { month: 2, day: 25, origin: 'iran-cultural', isOfficialHoliday: false, symbol: 'great-figure', titleFa: 'روز بزرگداشت فردوسی و زبان فارسی', titleEn: 'Ferdowsi & Persian Language Day' },
  { month: 2, day: 28, origin: 'iran-cultural', isOfficialHoliday: false, symbol: 'great-figure', titleFa: 'روز بزرگداشت حکیم عمر خیام', titleEn: 'Omar Khayyam Day' },
  { month: 3, day: 14, origin: 'iran-official', isOfficialHoliday: true, symbol: 'mourning', titleFa: 'رحلت حضرت امام خمینی (ره)', titleEn: 'Demise of Imam Khomeini' },
  { month: 3, day: 15, origin: 'iran-official', isOfficialHoliday: true, symbol: 'mourning', titleFa: 'قیام ۱۵ خرداد', titleEn: '15 Khordad Uprising' },
  { month: 4, day: 13, origin: 'iran-cultural', isOfficialHoliday: false, symbol: 'holiday', titleFa: 'جشن تیرگان', titleEn: 'Tirgan Festival' },
  { month: 5, day: 7, origin: 'iran-cultural', isOfficialHoliday: false, symbol: 'holiday', titleFa: 'جشن امردادگان', titleEn: 'Amordadgan Festival' },
  { month: 6, day: 1, origin: 'iran-cultural', isOfficialHoliday: false, symbol: 'great-figure', titleFa: 'روز بزرگداشت ابوعلی سینا (روز پزشک)', titleEn: 'Avicenna & Physician Day' },
  { month: 6, day: 4, origin: 'iran-cultural', isOfficialHoliday: false, symbol: 'holiday', titleFa: 'جشن شهریورگان', titleEn: 'Shahrivargan Festival' },
  { month: 7, day: 10, origin: 'iran-cultural', isOfficialHoliday: false, symbol: 'halloween', titleFa: 'جشن مهرگان', titleEn: 'Mehregan (Autumn Festival)' },
  { month: 7, day: 20, origin: 'iran-cultural', isOfficialHoliday: false, symbol: 'great-figure', titleFa: 'روز بزرگداشت حافظ شیرازی', titleEn: 'Hafez Commemoration Day' },
  { month: 8, day: 7, origin: 'iran-cultural', isOfficialHoliday: false, symbol: 'great-figure', titleFa: 'روز کوروش بزرگ', titleEn: 'Cyrus the Great Day' },
  { month: 8, day: 10, origin: 'iran-cultural', isOfficialHoliday: false, symbol: 'holiday', titleFa: 'جشن آبانگان', titleEn: 'Abangan Festival' },
  { month: 9, day: 9, origin: 'iran-cultural', isOfficialHoliday: false, symbol: 'fire', titleFa: 'جشن آذرگان', titleEn: 'Azargan Festival' },
  { month: 9, day: 30, origin: 'iran-cultural', isOfficialHoliday: false, symbol: 'yalda', titleFa: 'شب یلدا (چله)', titleEn: 'Yalda Night (Winter Solstice)', descriptionFa: 'بلندترین شب سال و آیین کهن ایرانی' },
  { month: 10, day: 1, origin: 'iran-cultural', isOfficialHoliday: false, symbol: 'yalda', titleFa: 'جشن خرم‌روز (دیگان)', titleEn: 'Deygan Festival' },
  { month: 11, day: 10, origin: 'iran-cultural', isOfficialHoliday: false, symbol: 'fire', titleFa: 'جشن سده', titleEn: 'Sadeh Fire Festival' },
  { month: 11, day: 22, origin: 'iran-official', isOfficialHoliday: true, symbol: 'holiday', titleFa: 'پیروزی انقلاب اسلامی', titleEn: 'Victory of the Islamic Revolution' },
  { month: 12, day: 5, origin: 'iran-cultural', isOfficialHoliday: false, symbol: 'love', titleFa: 'جشن سپندارمذگان (روز عشق ایرانی)', titleEn: 'Sepandarmazgan (Persian Day of Love)' },
  { month: 12, day: 29, origin: 'iran-official', isOfficialHoliday: true, symbol: 'holiday', titleFa: 'روز ملی شدن صنعت نفت ایران', titleEn: 'Oil Industry Nationalization Day' },
];

// Iranian Religious Holidays & Observances (Lunar Hijri)
const IRAN_HIJRI_DATES: FixedHolidayDef[] = [
  { month: 1, day: 9, origin: 'iran-religious', isOfficialHoliday: true, symbol: 'mourning', titleFa: 'تاسوعای حسینی', titleEn: 'Tasua of Muharram' },
  { month: 1, day: 10, origin: 'iran-religious', isOfficialHoliday: true, symbol: 'mourning', titleFa: 'عاشورای حسینی', titleEn: 'Ashura' },
  { month: 2, day: 20, origin: 'iran-religious', isOfficialHoliday: true, symbol: 'mourning', titleFa: 'اربعین حسینی', titleEn: 'Arbaeen' },
  { month: 2, day: 28, origin: 'iran-religious', isOfficialHoliday: true, symbol: 'mourning', titleFa: 'رحلت پیامبر اکرم (ص) و شهادت امام حسن مجتبی (ع)', titleEn: 'Demise of Prophet Muhammad & Imam Hassan' },
  { month: 2, day: 30, origin: 'iran-religious', isOfficialHoliday: true, symbol: 'mourning', titleFa: 'شهادت امام رضا (ع)', titleEn: 'Martyrdom of Imam Reza' },
  { month: 3, day: 8, origin: 'iran-religious', isOfficialHoliday: true, symbol: 'mourning', titleFa: 'شهادت امام حسن عسکری (ع)', titleEn: 'Martyrdom of Imam Hassan Askari' },
  { month: 3, day: 17, origin: 'iran-religious', isOfficialHoliday: true, symbol: 'eid', titleFa: 'میلاد پیامبر اکرم (ص) و امام جعفر صادق (ع)', titleEn: 'Birth of Prophet Muhammad & Imam Sadeq' },
  { month: 6, day: 3, origin: 'iran-religious', isOfficialHoliday: true, symbol: 'mourning', titleFa: 'شهادت حضرت فاطمه زهرا (س)', titleEn: 'Martyrdom of Fatimah al-Zahra' },
  { month: 7, day: 13, origin: 'iran-religious', isOfficialHoliday: true, symbol: 'eid', titleFa: 'ولادت امام علی (ع) و روز پدر', titleEn: 'Birth of Imam Ali (Father’s Day)' },
  { month: 7, day: 27, origin: 'iran-religious', isOfficialHoliday: true, symbol: 'eid', titleFa: 'مبعث رسول اکرم (ص)', titleEn: 'Mab’ath (Prophetic Mission)' },
  { month: 8, day: 15, origin: 'iran-religious', isOfficialHoliday: true, symbol: 'eid', titleFa: 'ولادت حضرت مهدی (عج) — نیمه شعبان', titleEn: 'Mid-Shaban (Birth of Imam Mahdi)' },
  { month: 9, day: 19, origin: 'iran-religious', isOfficialHoliday: false, symbol: 'mourning', titleFa: 'شب قدر و ضربت خوردن امام علی (ع)', titleEn: 'Night of Qadr' },
  { month: 9, day: 21, origin: 'iran-religious', isOfficialHoliday: true, symbol: 'mourning', titleFa: 'شهادت حضرت علی (ع)', titleEn: 'Martyrdom of Imam Ali' },
  { month: 10, day: 1, origin: 'iran-religious', isOfficialHoliday: true, symbol: 'eid', titleFa: 'عید سعید فطر', titleEn: 'Eid al-Fitr' },
  { month: 10, day: 2, origin: 'iran-religious', isOfficialHoliday: true, symbol: 'eid', titleFa: 'تعطیلات عید سعید فطر', titleEn: 'Eid al-Fitr Holiday' },
  { month: 10, day: 25, origin: 'iran-religious', isOfficialHoliday: true, symbol: 'mourning', titleFa: 'شهادت امام جعفر صادق (ع)', titleEn: 'Martyrdom of Imam Sadeq' },
  { month: 12, day: 10, origin: 'iran-religious', isOfficialHoliday: true, symbol: 'eid', titleFa: 'عید سعید قربان', titleEn: 'Eid al-Adha' },
  { month: 12, day: 18, origin: 'iran-religious', isOfficialHoliday: true, symbol: 'eid', titleFa: 'عید سعید غدیر خم', titleEn: 'Eid al-Ghadir' },
];

// Fixed Gregorian US & International Dates
const US_FIXED_DATES: FixedHolidayDef[] = [
  { month: 1, day: 1, origin: 'us-official', isOfficialHoliday: true, symbol: 'christmas', titleFa: 'آغاز سال نو میلادی', titleEn: "New Year's Day" },
  { month: 2, day: 14, origin: 'international', isOfficialHoliday: false, symbol: 'love', titleFa: 'روز ولنتاین', titleEn: "Valentine's Day" },
  { month: 3, day: 17, origin: 'international', isOfficialHoliday: false, symbol: 'holiday', titleFa: 'روز سنت پاتریک', titleEn: "St. Patrick's Day" },
  { month: 6, day: 19, origin: 'us-official', isOfficialHoliday: true, symbol: 'holiday', titleFa: 'روز آزادی (Juneteenth)', titleEn: 'Juneteenth National Independence Day' },
  { month: 7, day: 4, origin: 'us-official', isOfficialHoliday: true, symbol: 'holiday', titleFa: 'روز استقلال آمریکا', titleEn: 'Independence Day (US)' },
  { month: 10, day: 31, origin: 'international', isOfficialHoliday: false, symbol: 'halloween', titleFa: 'هالوین', titleEn: 'Halloween' },
  { month: 11, day: 11, origin: 'us-official', isOfficialHoliday: true, symbol: 'holiday', titleFa: 'روز کهنه‌سربازان آمریکا', titleEn: 'Veterans Day' },
  { month: 12, day: 24, origin: 'international', isOfficialHoliday: false, symbol: 'christmas', titleFa: 'شب کریسمس (Holiday Season)', titleEn: 'Christmas Eve' },
  { month: 12, day: 25, origin: 'us-official', isOfficialHoliday: true, symbol: 'christmas', titleFa: 'عید کریسمس', titleEn: 'Christmas Day' },
  { month: 12, day: 26, origin: 'international', isOfficialHoliday: false, symbol: 'christmas', titleFa: 'باکسینگ دی (فصل تعطیلات)', titleEn: 'Boxing Day · Holiday Season' },
  { month: 12, day: 31, origin: 'international', isOfficialHoliday: false, symbol: 'christmas', titleFa: 'شب سال نو میلادی', titleEn: "New Year's Eve" },
];

// Meeus/Jones/Butcher Gregorian Easter Sunday calculation
function getEasterSunday(year: number): { month: number; day: number } {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return { month, day };
}

function getNthWeekdayOfMonth(year: number, month: number, targetJsDay: number, nth: number): number {
  if (nth > 0) {
    const firstJsDay = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
    const diff = (targetJsDay - firstJsDay + 7) % 7;
    return 1 + diff + (nth - 1) * 7;
  }
  const lastDate = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const lastJsDay = new Date(Date.UTC(year, month - 1, lastDate)).getUTCDay();
  const diff = (lastJsDay - targetJsDay + 7) % 7;
  return lastDate - diff;
}

export function getEventSymbolForHoliday(item: HolidayItem): EventSymbolKind {
  if (item.symbol) return item.symbol;
  if (item.sportKind === 'world-cup') return 'world-cup';
  if (item.sportKind === 'olympics') return 'olympics';
  if (item.sportKind === 'winter-olympics') return 'winter-olympics';
  if (item.sportKind === 'sports-day') return 'sports-day';
  if (item.origin === 'great-figure') return 'great-figure';
  if (item.isOfficialHoliday) return 'holiday';
  return 'holiday';
}

export function getHolidaysForDate(
  iso: string,
  enabledOrigins?: AppSettings['holidayOriginsEnabled']
): HolidayItem[] {
  const j = isoToJalali(iso);
  const g = parseIsoDate(iso);
  const h = isoToHijri(iso);
  const results: HolidayItem[] = [];

  const allow = (origin: HolidayItem['origin']) => {
    if (!enabledOrigins) return true;
    if (origin === 'iran-official') return enabledOrigins.iranOfficial;
    if (origin === 'iran-religious') return enabledOrigins.iranReligious;
    if (origin === 'iran-cultural') return enabledOrigins.iranCultural;
    if (origin === 'sports') return enabledOrigins.sportsEvents ?? true;
    if (origin === 'great-figure') return enabledOrigins.greatFigures ?? true;
    return enabledOrigins.usInternational;
  };

  // 1. Iranian Solar Hijri fixed dates
  for (const item of IRAN_JALALI_DATES) {
    if (item.month === j.jm && item.day === j.jd && allow(item.origin)) {
      results.push({
        id: `ir-j-${item.month}-${item.day}`,
        origin: item.origin,
        isOfficialHoliday: item.isOfficialHoliday,
        symbol: item.symbol,
        titleFa: item.titleFa,
        titleEn: item.titleEn,
        descriptionFa: item.descriptionFa,
        descriptionEn: item.descriptionEn,
      });
    }
  }

  // Chaharshanbe Suri: Last Tuesday night (Tuesday before last Wednesday of Esfand)
  if (j.jm === 12 && allow('iran-cultural')) {
    const esfandDays = isLeapJalaaliYear(j.jy) ? 30 : 29;
    const wd = getPersianWeekdayIndex(iso); // 3 = Tuesday
    if (wd === 3 && j.jd > esfandDays - 7) {
      results.push({
        id: `ir-chaharshanbe-suri-${j.jy}`,
        origin: 'iran-cultural',
        isOfficialHoliday: false,
        symbol: 'fire',
        titleFa: 'چهارشنبه‌سوری',
        titleEn: 'Chaharshanbe Suri (Festival of Fire)',
      });
    }
  }

  // 2. Iranian Lunar Hijri religious dates
  for (const item of IRAN_HIJRI_DATES) {
    if (item.month === h.hm && item.day === h.hd && allow(item.origin)) {
      results.push({
        id: `ir-h-${item.month}-${item.day}`,
        origin: item.origin,
        isOfficialHoliday: item.isOfficialHoliday,
        symbol: item.symbol,
        titleFa: item.titleFa,
        titleEn: item.titleEn,
      });
    }
  }

  // 3. US & International fixed dates
  if (allow('us-official')) {
    for (const item of US_FIXED_DATES) {
      if (item.month === g.gm && item.day === g.gd) {
        results.push({
          id: `us-g-${item.month}-${item.day}`,
          origin: item.origin,
          isOfficialHoliday: item.isOfficialHoliday,
          symbol: item.symbol,
          titleFa: item.titleFa,
          titleEn: item.titleEn,
        });
      }
    }

    if (g.gm === 1 && g.gd === getNthWeekdayOfMonth(g.gy, 1, 1, 3)) {
      results.push({
        id: `us-mlk-${g.gy}`,
        origin: 'us-official',
        isOfficialHoliday: true,
        symbol: 'holiday',
        titleFa: 'روز مارتین لوتر کینگ',
        titleEn: 'Martin Luther King Jr. Day',
      });
    }
    if (g.gm === 2 && g.gd === getNthWeekdayOfMonth(g.gy, 2, 1, 3)) {
      results.push({
        id: `us-pres-${g.gy}`,
        origin: 'us-official',
        isOfficialHoliday: true,
        symbol: 'holiday',
        titleFa: 'روز رؤسای جمهور آمریکا',
        titleEn: "Presidents' Day",
      });
    }
    if (g.gm === 5 && g.gd === getNthWeekdayOfMonth(g.gy, 5, 1, -1)) {
      results.push({
        id: `us-memorial-${g.gy}`,
        origin: 'us-official',
        isOfficialHoliday: true,
        symbol: 'holiday',
        titleFa: 'روز یادبود آمریکا',
        titleEn: 'Memorial Day',
      });
    }
    if (g.gm === 9 && g.gd === getNthWeekdayOfMonth(g.gy, 9, 1, 1)) {
      results.push({
        id: `us-labor-${g.gy}`,
        origin: 'us-official',
        isOfficialHoliday: true,
        symbol: 'holiday',
        titleFa: 'روز کارگر آمریکا',
        titleEn: 'Labor Day (US)',
      });
    }
    if (g.gm === 10 && g.gd === getNthWeekdayOfMonth(g.gy, 10, 1, 2)) {
      results.push({
        id: `us-columbus-${g.gy}`,
        origin: 'us-official',
        isOfficialHoliday: true,
        symbol: 'halloween',
        titleFa: 'روز کلمبوس (Columbus Day)',
        titleEn: 'Columbus Day',
      });
    }
    if (g.gm === 11 && g.gd === getNthWeekdayOfMonth(g.gy, 11, 4, 4)) {
      results.push({
        id: `us-thanksgiving-${g.gy}`,
        origin: 'us-official',
        isOfficialHoliday: true,
        symbol: 'halloween',
        titleFa: 'روز شکرگزاری (Thanksgiving)',
        titleEn: 'Thanksgiving Day',
      });
    }
    const easter = getEasterSunday(g.gy);
    if (g.gm === easter.month && g.gd === easter.day) {
      results.push({
        id: `intl-easter-${g.gy}`,
        origin: 'international',
        isOfficialHoliday: false,
        symbol: 'holiday',
        titleFa: 'عید پاک (Easter)',
        titleEn: 'Easter Sunday',
      });
    }
    const easterDate = new Date(Date.UTC(g.gy, easter.month - 1, easter.day - 2));
    if (g.gm === easterDate.getUTCMonth() + 1 && g.gd === easterDate.getUTCDate()) {
      results.push({
        id: `intl-goodfriday-${g.gy}`,
        origin: 'international',
        isOfficialHoliday: false,
        symbol: 'holiday',
        titleFa: 'جمعه نیک (Good Friday)',
        titleEn: 'Good Friday',
      });
    }
    if (g.gm === 12 && g.gd === 1) {
      results.push({
        id: `intl-holiday-season-start-${g.gy}`,
        origin: 'international',
        isOfficialHoliday: false,
        symbol: 'christmas',
        titleFa: 'آغاز فصل تعطیلات (Holiday Season)',
        titleEn: 'Holiday Season Begins',
      });
    }
  }

  // 4. Global Major Sports Tournaments & Observances
  if (allow('sports')) {
    const sports = getSportEventsForDate(iso).map((s) => ({
      ...s,
      symbol: getEventSymbolForHoliday(s),
    }));
    results.push(...sports);
  }

  // 5. Great Figures (Days of Remarkable People / روز بزرگان)
  if (allow('great-figure')) {
    const figs = getGreatFiguresForDate(iso);
    for (const fig of figs) {
      // Avoid duplicate line if same Persian day was already added as a cultural item
      const duplicate = results.some(
        (existing) =>
          existing.titleEn === fig.titleEn ||
          (existing.origin === 'iran-cultural' && existing.titleFa.includes(fig.nameFa.split(' ').pop() || ''))
      );
      if (!duplicate) {
        results.push({
          id: fig.id,
          origin: 'great-figure',
          isOfficialHoliday: false,
          symbol: 'great-figure',
          titleFa: fig.titleFa,
          titleEn: fig.titleEn,
          descriptionFa: `${fig.eraFa} — ${fig.summaryFa}`,
          descriptionEn: `${fig.eraEn} — ${fig.summaryEn}`,
        });
      }
    }
  }

  return results;
}

export function isIranFridayHoliday(iso: string): boolean {
  return getPersianWeekdayIndex(iso) === 6; // Friday
}

export const DAY_SYMBOL_PRIORITY: Record<EventSymbolKind, number> = {
  'world-cup': 10,
  olympics: 10,
  'winter-olympics': 10,
  'sports-day': 9,
  christmas: 8,
  nowruz: 8,
  yalda: 8,
  fire: 8,
  halloween: 7,
  love: 7,
  eid: 6,
  mourning: 6,
  'great-figure': 5,
  holiday: 4,
  reminder: 3,
};

export function resolvePrimaryDaySymbol(
  holidays: HolidayItem[],
  dayEvents: { title: string; reminderMinutes: number }[],
  dayOccasions: { titleFa: string; titleEn: string }[]
): { kind: EventSymbolKind; labelFa: string; labelEn: string } | null {
  let best: { kind: EventSymbolKind; score: number; labelFa: string; labelEn: string } | null = null;

  for (const h of holidays) {
    const kind = getEventSymbolForHoliday(h);
    const score = DAY_SYMBOL_PRIORITY[kind] ?? 1;
    if (!best || score > best.score) {
      best = { kind, score, labelFa: h.titleFa, labelEn: h.titleEn };
    }
  }

  if (dayOccasions.length > 0 && (!best || DAY_SYMBOL_PRIORITY.reminder > best.score)) {
    const occ = dayOccasions[0];
    best = {
      kind: 'reminder',
      score: DAY_SYMBOL_PRIORITY.reminder,
      labelFa: occ.titleFa,
      labelEn: occ.titleEn,
    };
  }

  if (dayEvents.length > 0 && (!best || DAY_SYMBOL_PRIORITY.reminder > best.score)) {
    const reminderEv = dayEvents.find((e) => e.reminderMinutes >= 0) || dayEvents[0];
    best = {
      kind: 'reminder',
      score: DAY_SYMBOL_PRIORITY.reminder,
      labelFa: reminderEv.title,
      labelEn: reminderEv.title,
    };
  }

  return best ? { kind: best.kind, labelFa: best.labelFa, labelEn: best.labelEn } : null;
}


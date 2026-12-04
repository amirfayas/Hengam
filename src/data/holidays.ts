import { AppSettings, HolidayItem } from '../types/calendar';
import { isoToHijri, isoToJalali, isLeapJalaaliYear, parseIsoDate, getPersianWeekdayIndex } from '../utils/calendars';
import { getSportEventsForDate } from './sports';

interface FixedHolidayDef {
  month: number;
  day: number;
  origin: HolidayItem['origin'];
  isOfficialHoliday: boolean;
  titleFa: string;
  titleEn: string;
  descriptionFa?: string;
  descriptionEn?: string;
}

// Iranian Solar Hijri (Jalali) Official & Cultural Dates
const IRAN_JALALI_DATES: FixedHolidayDef[] = [
  { month: 1, day: 1, origin: 'iran-official', isOfficialHoliday: true, titleFa: 'جشن نوروز و آغاز سال نو', titleEn: 'Nowruz (Persian New Year)', descriptionFa: 'نخستین روز بهار و عید باستانی ایرانیان' },
  { month: 1, day: 2, origin: 'iran-official', isOfficialHoliday: true, titleFa: 'عید نوروز', titleEn: 'Nowruz Holiday' },
  { month: 1, day: 3, origin: 'iran-official', isOfficialHoliday: true, titleFa: 'عید نوروز', titleEn: 'Nowruz Holiday' },
  { month: 1, day: 4, origin: 'iran-official', isOfficialHoliday: true, titleFa: 'عید نوروز', titleEn: 'Nowruz Holiday' },
  { month: 1, day: 12, origin: 'iran-official', isOfficialHoliday: true, titleFa: 'روز جمهوری اسلامی ایران', titleEn: 'Islamic Republic Day' },
  { month: 1, day: 13, origin: 'iran-official', isOfficialHoliday: true, titleFa: 'روز طبیعت (سیزده‌بدر)', titleEn: 'Sizdah Bedar (Nature Day)' },
  { month: 2, day: 10, origin: 'iran-cultural', isOfficialHoliday: false, titleFa: 'جشن گلاب‌گیری و روز خلیج فارس', titleEn: 'Persian Gulf National Day' },
  { month: 2, day: 25, origin: 'iran-cultural', isOfficialHoliday: false, titleFa: 'روز بزرگداشت فردوسی و زبان فارسی', titleEn: 'Ferdowsi & Persian Language Day' },
  { month: 2, day: 28, origin: 'iran-cultural', isOfficialHoliday: false, titleFa: 'روز بزرگداشت حکیم عمر خیام', titleEn: 'Omar Khayyam Day' },
  { month: 3, day: 14, origin: 'iran-official', isOfficialHoliday: true, titleFa: 'رحلت حضرت امام خمینی (ره)', titleEn: 'Demise of Imam Khomeini' },
  { month: 3, day: 15, origin: 'iran-official', isOfficialHoliday: true, titleFa: 'قیام ۱۵ خرداد', titleEn: '15 Khordad Uprising' },
  { month: 4, day: 13, origin: 'iran-cultural', isOfficialHoliday: false, titleFa: 'جشن تیرگان', titleEn: 'Tirgan Festival' },
  { month: 5, day: 7, origin: 'iran-cultural', isOfficialHoliday: false, titleFa: 'جشن امردادگان', titleEn: 'Amordadgan Festival' },
  { month: 6, day: 1, origin: 'iran-cultural', isOfficialHoliday: false, titleFa: 'روز بزرگداشت ابوعلی سینا (روز پزشک)', titleEn: 'Avicenna & Physician Day' },
  { month: 6, day: 4, origin: 'iran-cultural', isOfficialHoliday: false, titleFa: 'جشن شهریورگان', titleEn: 'Shahrivargan Festival' },
  { month: 7, day: 10, origin: 'iran-cultural', isOfficialHoliday: false, titleFa: 'جشن مهرگان', titleEn: 'Mehregan (Autumn Festival)' },
  { month: 7, day: 20, origin: 'iran-cultural', isOfficialHoliday: false, titleFa: 'روز بزرگداشت حافظ شیرازی', titleEn: 'Hafez Commemoration Day' },
  { month: 8, day: 7, origin: 'iran-cultural', isOfficialHoliday: false, titleFa: 'روز کوروش بزرگ', titleEn: 'Cyrus the Great Day' },
  { month: 8, day: 10, origin: 'iran-cultural', isOfficialHoliday: false, titleFa: 'جشن آبانگان', titleEn: 'Abangan Festival' },
  { month: 9, day: 9, origin: 'iran-cultural', isOfficialHoliday: false, titleFa: 'جشن آذرگان', titleEn: 'Azargan Festival' },
  { month: 9, day: 30, origin: 'iran-cultural', isOfficialHoliday: false, titleFa: 'شب یلدا (چله)', titleEn: 'Yalda Night (Winter Solstice)', descriptionFa: 'بلندترین شب سال و آیین کهن ایرانی' },
  { month: 10, day: 1, origin: 'iran-cultural', isOfficialHoliday: false, titleFa: 'جشن خرم‌روز (دیگان)', titleEn: 'Deygan Festival' },
  { month: 11, day: 10, origin: 'iran-cultural', isOfficialHoliday: false, titleFa: 'جشن سده', titleEn: 'Sadeh Fire Festival' },
  { month: 11, day: 22, origin: 'iran-official', isOfficialHoliday: true, titleFa: 'پیروزی انقلاب اسلامی', titleEn: 'Victory of the Islamic Revolution' },
  { month: 12, day: 5, origin: 'iran-cultural', isOfficialHoliday: false, titleFa: 'جشن سپندارمذگان (روز عشق ایرانی)', titleEn: 'Sepandarmazgan (Persian Day of Love)' },
  { month: 12, day: 29, origin: 'iran-official', isOfficialHoliday: true, titleFa: 'روز ملی شدن صنعت نفت ایران', titleEn: 'Oil Industry Nationalization Day' },
];

// Iranian Religious Holidays & Observances (Lunar Hijri)
const IRAN_HIJRI_DATES: FixedHolidayDef[] = [
  { month: 1, day: 9, origin: 'iran-religious', isOfficialHoliday: true, titleFa: 'تاسوعای حسینی', titleEn: 'Tasua of Muharram' },
  { month: 1, day: 10, origin: 'iran-religious', isOfficialHoliday: true, titleFa: 'عاشورای حسینی', titleEn: 'Ashura' },
  { month: 2, day: 20, origin: 'iran-religious', isOfficialHoliday: true, titleFa: 'اربعین حسینی', titleEn: 'Arbaeen' },
  { month: 2, day: 28, origin: 'iran-religious', isOfficialHoliday: true, titleFa: 'رحلت پیامبر اکرم (ص) و شهادت امام حسن مجتبی (ع)', titleEn: 'Demise of Prophet Muhammad & Imam Hassan' },
  { month: 2, day: 30, origin: 'iran-religious', isOfficialHoliday: true, titleFa: 'شهادت امام رضا (ع)', titleEn: 'Martyrdom of Imam Reza' },
  { month: 3, day: 8, origin: 'iran-religious', isOfficialHoliday: true, titleFa: 'شهادت امام حسن عسکری (ع)', titleEn: 'Martyrdom of Imam Hassan Askari' },
  { month: 3, day: 17, origin: 'iran-religious', isOfficialHoliday: true, titleFa: 'میلاد پیامبر اکرم (ص) و امام جعفر صادق (ع)', titleEn: 'Birth of Prophet Muhammad & Imam Sadeq' },
  { month: 6, day: 3, origin: 'iran-religious', isOfficialHoliday: true, titleFa: 'شهادت حضرت فاطمه زهرا (س)', titleEn: 'Martyrdom of Fatimah al-Zahra' },
  { month: 7, day: 13, origin: 'iran-religious', isOfficialHoliday: true, titleFa: 'ولادت امام علی (ع) و روز پدر', titleEn: 'Birth of Imam Ali (Father’s Day)' },
  { month: 7, day: 27, origin: 'iran-religious', isOfficialHoliday: true, titleFa: 'مبعث رسول اکرم (ص)', titleEn: 'Mab’ath (Prophetic Mission)' },
  { month: 8, day: 15, origin: 'iran-religious', isOfficialHoliday: true, titleFa: 'ولادت حضرت مهدی (عج) — نیمه شعبان', titleEn: 'Mid-Shaban (Birth of Imam Mahdi)' },
  { month: 9, day: 19, origin: 'iran-religious', isOfficialHoliday: false, titleFa: 'شب قدر و ضربت خوردن امام علی (ع)', titleEn: 'Night of Qadr' },
  { month: 9, day: 21, origin: 'iran-religious', isOfficialHoliday: true, titleFa: 'شهادت حضرت علی (ع)', titleEn: 'Martyrdom of Imam Ali' },
  { month: 10, day: 1, origin: 'iran-religious', isOfficialHoliday: true, titleFa: 'عید سعید فطر', titleEn: 'Eid al-Fitr' },
  { month: 10, day: 2, origin: 'iran-religious', isOfficialHoliday: true, titleFa: 'تعطیلات عید سعید فطر', titleEn: 'Eid al-Fitr Holiday' },
  { month: 10, day: 25, origin: 'iran-religious', isOfficialHoliday: true, titleFa: 'شهادت امام جعفر صادق (ع)', titleEn: 'Martyrdom of Imam Sadeq' },
  { month: 12, day: 10, origin: 'iran-religious', isOfficialHoliday: true, titleFa: 'عید سعید قربان', titleEn: 'Eid al-Adha' },
  { month: 12, day: 18, origin: 'iran-religious', isOfficialHoliday: true, titleFa: 'عید سعید غدیر خم', titleEn: 'Eid al-Ghadir' },
];

// Fixed Gregorian US & International Dates
const US_FIXED_DATES: FixedHolidayDef[] = [
  { month: 1, day: 1, origin: 'us-official', isOfficialHoliday: true, titleFa: 'آغاز سال نو میلادی', titleEn: "New Year's Day" },
  { month: 2, day: 14, origin: 'international', isOfficialHoliday: false, titleFa: 'روز ولنتاین', titleEn: "Valentine's Day" },
  { month: 3, day: 17, origin: 'international', isOfficialHoliday: false, titleFa: 'روز سنت پاتریک', titleEn: "St. Patrick's Day" },
  { month: 6, day: 19, origin: 'us-official', isOfficialHoliday: true, titleFa: 'روز آزادی (Juneteenth)', titleEn: 'Juneteenth National Independence Day' },
  { month: 7, day: 4, origin: 'us-official', isOfficialHoliday: true, titleFa: 'روز استقلال آمریکا', titleEn: 'Independence Day (US)' },
  { month: 10, day: 31, origin: 'international', isOfficialHoliday: false, titleFa: 'هالوین', titleEn: 'Halloween' },
  { month: 11, day: 11, origin: 'us-official', isOfficialHoliday: true, titleFa: 'روز کهنه‌سربازان آمریکا', titleEn: 'Veterans Day' },
  { month: 12, day: 24, origin: 'international', isOfficialHoliday: false, titleFa: 'شب کریسمس (Holiday Season)', titleEn: 'Christmas Eve' },
  { month: 12, day: 25, origin: 'us-official', isOfficialHoliday: true, titleFa: 'عید کریسمس', titleEn: 'Christmas Day' },
  { month: 12, day: 26, origin: 'international', isOfficialHoliday: false, titleFa: 'باکسینگ دی (فصل تعطیلات)', titleEn: 'Boxing Day · Holiday Season' },
  { month: 12, day: 31, origin: 'international', isOfficialHoliday: false, titleFa: 'شب سال نو میلادی', titleEn: "New Year's Eve" },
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
  // Last weekday of month
  const lastDate = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const lastJsDay = new Date(Date.UTC(year, month - 1, lastDate)).getUTCDay();
  const diff = (lastJsDay - targetJsDay + 7) % 7;
  return lastDate - diff;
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
    return enabledOrigins.usInternational;
  };

  // 1. Iranian Solar Hijri fixed dates
  for (const item of IRAN_JALALI_DATES) {
    if (item.month === j.jm && item.day === j.jd && allow(item.origin)) {
      results.push({
        id: `ir-j-${item.month}-${item.day}`,
        origin: item.origin,
        isOfficialHoliday: item.isOfficialHoliday,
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
    const wd = getPersianWeekdayIndex(iso); // 3 = Tuesday (سه‌شنبه)
    if (wd === 3 && j.jd > esfandDays - 7) {
      results.push({
        id: `ir-chaharshanbe-suri-${j.jy}`,
        origin: 'iran-cultural',
        isOfficialHoliday: false,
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
          titleFa: item.titleFa,
          titleEn: item.titleEn,
        });
      }
    }

    // Floating US Holidays
    // MLK Jr. Day: 3rd Monday of Jan
    if (g.gm === 1 && g.gd === getNthWeekdayOfMonth(g.gy, 1, 1, 3)) {
      results.push({
        id: `us-mlk-${g.gy}`,
        origin: 'us-official',
        isOfficialHoliday: true,
        titleFa: 'روز مارتین لوتر کینگ',
        titleEn: 'Martin Luther King Jr. Day',
      });
    }
    // Presidents' Day: 3rd Monday of Feb
    if (g.gm === 2 && g.gd === getNthWeekdayOfMonth(g.gy, 2, 1, 3)) {
      results.push({
        id: `us-pres-${g.gy}`,
        origin: 'us-official',
        isOfficialHoliday: true,
        titleFa: 'روز رؤسای جمهور آمریکا',
        titleEn: "Presidents' Day",
      });
    }
    // Memorial Day: Last Monday of May
    if (g.gm === 5 && g.gd === getNthWeekdayOfMonth(g.gy, 5, 1, -1)) {
      results.push({
        id: `us-memorial-${g.gy}`,
        origin: 'us-official',
        isOfficialHoliday: true,
        titleFa: 'روز یادبود آمریکا',
        titleEn: 'Memorial Day',
      });
    }
    // Labor Day: 1st Monday of Sep
    if (g.gm === 9 && g.gd === getNthWeekdayOfMonth(g.gy, 9, 1, 1)) {
      results.push({
        id: `us-labor-${g.gy}`,
        origin: 'us-official',
        isOfficialHoliday: true,
        titleFa: 'روز کارگر آمریکا',
        titleEn: 'Labor Day (US)',
      });
    }
    // Columbus Day / Indigenous Peoples' Day: 2nd Monday of Oct
    if (g.gm === 10 && g.gd === getNthWeekdayOfMonth(g.gy, 10, 1, 2)) {
      results.push({
        id: `us-columbus-${g.gy}`,
        origin: 'us-official',
        isOfficialHoliday: true,
        titleFa: 'روز کلمبوس (Columbus Day)',
        titleEn: 'Columbus Day',
      });
    }
    // Thanksgiving Day: 4th Thursday of Nov
    if (g.gm === 11 && g.gd === getNthWeekdayOfMonth(g.gy, 11, 4, 4)) {
      results.push({
        id: `us-thanksgiving-${g.gy}`,
        origin: 'us-official',
        isOfficialHoliday: true,
        titleFa: 'روز شکرگزاری (Thanksgiving)',
        titleEn: 'Thanksgiving Day',
      });
    }
    // Easter & Good Friday
    const easter = getEasterSunday(g.gy);
    if (g.gm === easter.month && g.gd === easter.day) {
      results.push({
        id: `intl-easter-${g.gy}`,
        origin: 'international',
        isOfficialHoliday: false,
        titleFa: 'عید پاک (Easter)',
        titleEn: 'Easter Sunday',
      });
    }
    // Good Friday (2 days before Easter)
    const easterDate = new Date(Date.UTC(g.gy, easter.month - 1, easter.day - 2));
    if (g.gm === easterDate.getUTCMonth() + 1 && g.gd === easterDate.getUTCDate()) {
      results.push({
        id: `intl-goodfriday-${g.gy}`,
        origin: 'international',
        isOfficialHoliday: false,
        titleFa: 'جمعه نیک (Good Friday)',
        titleEn: 'Good Friday',
      });
    }
    // Holiday Season start marker on Dec 1
    if (g.gm === 12 && g.gd === 1) {
      results.push({
        id: `intl-holiday-season-start-${g.gy}`,
        origin: 'international',
        isOfficialHoliday: false,
        titleFa: 'آغاز فصل تعطیلات (Holiday Season)',
        titleEn: 'Holiday Season Begins',
      });
    }
  }

  // 4. Global Major Sports Tournaments & Observances
  if (allow('sports')) {
    results.push(...getSportEventsForDate(iso));
  }

  return results;
}

export function isIranFridayHoliday(iso: string): boolean {
  return getPersianWeekdayIndex(iso) === 6; // Friday
}

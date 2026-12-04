import { HolidayItem, SportKind } from '../types/calendar';
import { addDaysIso, getDaysDifference, parseIsoDate } from '../utils/calendars';

export interface SportsTournamentDef {
  id: string;
  sportKind: SportKind;
  startIso: string; // Inclusive YYYY-MM-DD
  endIso: string; // Inclusive YYYY-MM-DD
  titleFa: string;
  titleEn: string;
  openingFa: string;
  openingEn: string;
  closingFa: string;
  closingEn: string;
  hostFa: string;
  hostEn: string;
}

export const SPORTS_TOURNAMENTS: SportsTournamentDef[] = [
  // Winter Olympic Games
  {
    id: 'winter-olympics-2026',
    sportKind: 'winter-olympics',
    startIso: '2026-02-06',
    endIso: '2026-02-22',
    titleFa: 'المپیک زمستانی ۲۰۲۶ (میلان و کورتینا)',
    titleEn: '2026 Winter Olympics (Milano Cortina)',
    openingFa: 'افتتاحیه المپیک زمستانی ۲۰۲۶ میلان و کورتینا',
    openingEn: 'Milano Cortina 2026 Winter Olympics Opening',
    closingFa: 'اختتامیه المپیک زمستانی ۲۰۲۶',
    closingEn: 'Milano Cortina 2026 Winter Olympics Closing',
    hostFa: 'ایتالیا',
    hostEn: 'Italy',
  },
  {
    id: 'winter-olympics-2030',
    sportKind: 'winter-olympics',
    startIso: '2030-02-01',
    endIso: '2030-02-17',
    titleFa: 'المپیک زمستانی ۲۰۳۰ (آلپ فرانسه)',
    titleEn: '2030 Winter Olympics (French Alps)',
    openingFa: 'افتتاحیه المپیک زمستانی ۲۰۳۰',
    openingEn: '2030 Winter Olympics Opening',
    closingFa: 'اختتامیه المپیک زمستانی ۲۰۳۰',
    closingEn: '2030 Winter Olympics Closing',
    hostFa: 'فرانسه',
    hostEn: 'France',
  },

  // FIFA World Cup & Major Global Football Tournaments
  {
    id: 'world-cup-2022',
    sportKind: 'world-cup',
    startIso: '2022-11-20',
    endIso: '2022-12-18',
    titleFa: 'جام جهانی فوتبال ۲۰۲۲',
    titleEn: '2022 FIFA World Cup',
    openingFa: 'افتتاحیه جام جهانی فوتبال ۲۰۲۲',
    openingEn: '2022 FIFA World Cup Opening',
    closingFa: 'فینال جام جهانی فوتبال ۲۰۲۲',
    closingEn: '2022 FIFA World Cup Final',
    hostFa: 'قطر',
    hostEn: 'Qatar',
  },
  {
    id: 'club-world-cup-2025',
    sportKind: 'world-cup',
    startIso: '2025-06-14',
    endIso: '2025-07-13',
    titleFa: 'جام جهانی باشگاه‌های فیفا ۲۰۲۵',
    titleEn: '2025 FIFA Club World Cup',
    openingFa: 'افتتاحیه جام جهانی باشگاه‌ها ۲۰۲۵',
    openingEn: '2025 FIFA Club World Cup Opening',
    closingFa: 'فینال جام جهانی باشگاه‌ها ۲۰۲۵',
    closingEn: '2025 FIFA Club World Cup Final',
    hostFa: 'آمریکا',
    hostEn: 'USA',
  },
  {
    id: 'world-cup-2026',
    sportKind: 'world-cup',
    startIso: '2026-06-11',
    endIso: '2026-07-19',
    titleFa: 'جام جهانی فوتبال ۲۰۲۶',
    titleEn: '2026 FIFA World Cup',
    openingFa: 'افتتاحیه جام جهانی فوتبال ۲۰۲۶',
    openingEn: '2026 FIFA World Cup Opening',
    closingFa: 'فینال جام جهانی فوتبال ۲۰۲۶',
    closingEn: '2026 FIFA World Cup Final',
    hostFa: 'آمریکا، کانادا و مکزیک',
    hostEn: 'USA, Canada & Mexico',
  },
  {
    id: 'afc-asian-cup-2027',
    sportKind: 'world-cup',
    startIso: '2027-01-07',
    endIso: '2027-02-05',
    titleFa: 'جام ملت‌های آسیا ۲۰۲۷',
    titleEn: '2027 AFC Asian Cup',
    openingFa: 'افتتاحیه جام ملت‌های آسیا ۲۰۲۷',
    openingEn: '2027 AFC Asian Cup Opening',
    closingFa: 'فینال جام ملت‌های آسیا ۲۰۲۷',
    closingEn: '2027 AFC Asian Cup Final',
    hostFa: 'عربستان سعودی',
    hostEn: 'Saudi Arabia',
  },
  {
    id: 'womens-world-cup-2027',
    sportKind: 'world-cup',
    startIso: '2027-06-24',
    endIso: '2027-07-25',
    titleFa: 'جام جهانی فوتبال زنان ۲۰۲۷',
    titleEn: "2027 FIFA Women's World Cup",
    openingFa: 'افتتاحیه جام جهانی فوتبال زنان ۲۰۲۷',
    openingEn: "2027 FIFA Women's World Cup Opening",
    closingFa: 'فینال جام جهانی فوتبال زنان ۲۰۲۷',
    closingEn: "2027 FIFA Women's World Cup Final",
    hostFa: 'برزیل',
    hostEn: 'Brazil',
  },
  {
    id: 'world-cup-2030',
    sportKind: 'world-cup',
    startIso: '2030-06-13',
    endIso: '2030-07-21',
    titleFa: 'جام جهانی فوتبال ۲۰۳۰ (صدمین سالگرد)',
    titleEn: '2030 FIFA World Cup (Centenary)',
    openingFa: 'افتتاحیه جام جهانی فوتبال ۲۰۳۰',
    openingEn: '2030 FIFA World Cup Opening',
    closingFa: 'فینال جام جهانی فوتبال ۲۰۳۰',
    closingEn: '2030 FIFA World Cup Final',
    hostFa: 'اسپانیا، پرتغال و مراکش',
    hostEn: 'Spain, Portugal & Morocco',
  },

  // Summer Olympic Games
  {
    id: 'summer-olympics-2024',
    sportKind: 'olympics',
    startIso: '2024-07-26',
    endIso: '2024-08-11',
    titleFa: 'المپیک تابستانی ۲۰۲۴ پاریس',
    titleEn: 'Paris 2024 Summer Olympics',
    openingFa: 'افتتاحیه المپیک تابستانی ۲۰۲۴ پاریس',
    openingEn: 'Paris 2024 Olympics Opening',
    closingFa: 'اختتامیه المپیک تابستانی ۲۰۲۴ پاریس',
    closingEn: 'Paris 2024 Olympics Closing',
    hostFa: 'پاریس، فرانسه',
    hostEn: 'Paris, France',
  },
  {
    id: 'summer-olympics-2028',
    sportKind: 'olympics',
    startIso: '2028-07-14',
    endIso: '2028-07-30',
    titleFa: 'المپیک تابستانی ۲۰۲۸ لس‌آنجلس',
    titleEn: 'LA 2028 Summer Olympics',
    openingFa: 'افتتاحیه المپیک تابستانی ۲۰۲۸ لس‌آنجلس',
    openingEn: 'LA 2028 Summer Olympics Opening',
    closingFa: 'اختتامیه المپیک تابستانی ۲۰۲۸ لس‌آنجلس',
    closingEn: 'LA 2028 Summer Olympics Closing',
    hostFa: 'لس‌آنجلس، آمریکا',
    hostEn: 'Los Angeles, USA',
  },
  {
    id: 'summer-olympics-2032',
    sportKind: 'olympics',
    startIso: '2032-07-23',
    endIso: '2032-08-08',
    titleFa: 'المپیک تابستانی ۲۰۳۲ بریزبن',
    titleEn: 'Brisbane 2032 Summer Olympics',
    openingFa: 'افتتاحیه المپیک تابستانی ۲۰۳۲ بریزبن',
    openingEn: 'Brisbane 2032 Olympics Opening',
    closingFa: 'اختتامیه المپیک تابستانی ۲۰۳۲',
    closingEn: 'Brisbane 2032 Olympics Closing',
    hostFa: 'بریزبن، استرالیا',
    hostEn: 'Brisbane, Australia',
  },
];

// Single-day major sports & annual observances
const ANNUAL_SPORTS_DAYS: {
  month: number;
  day: number;
  sportKind: SportKind;
  titleFa: string;
  titleEn: string;
}[] = [
  {
    month: 4,
    day: 6,
    sportKind: 'sports-day',
    titleFa: 'روز جهانی ورزش برای صلح و توسعه',
    titleEn: 'International Day of Sport',
  },
  {
    month: 6,
    day: 23,
    sportKind: 'olympics',
    titleFa: 'روز جهانی المپیک',
    titleEn: 'International Olympic Day',
  },
];

const SINGLE_SPORT_FINALS: {
  iso: string;
  sportKind: SportKind;
  titleFa: string;
  titleEn: string;
}[] = [
  {
    iso: '2025-05-31',
    sportKind: 'world-cup',
    titleFa: 'فینال لیگ قهرمانان اروپا ۲۰۲۵',
    titleEn: 'UEFA Champions League Final 2025',
  },
  {
    iso: '2026-05-30',
    sportKind: 'world-cup',
    titleFa: 'فینال لیگ قهرمانان اروپا ۲۰۲۶',
    titleEn: 'UEFA Champions League Final 2026',
  },
  {
    iso: '2027-06-05',
    sportKind: 'world-cup',
    titleFa: 'فینال لیگ قهرمانان اروپا ۲۰۲۷',
    titleEn: 'UEFA Champions League Final 2027',
  },
];

export function getSportEventsForDate(iso: string): HolidayItem[] {
  const results: HolidayItem[] = [];
  const g = parseIsoDate(iso);

  for (const tour of SPORTS_TOURNAMENTS) {
    if (iso >= tour.startIso && iso <= tour.endIso) {
      const isOpening = iso === tour.startIso;
      const isClosing = iso === tour.endIso;
      results.push({
        id: `sport-${tour.id}`,
        origin: 'sports',
        isOfficialHoliday: false,
        sportKind: tour.sportKind,
        titleFa: isOpening
          ? tour.openingFa
          : isClosing
          ? tour.closingFa
          : `${tour.titleFa}`,
        titleEn: isOpening
          ? tour.openingEn
          : isClosing
          ? tour.closingEn
          : `${tour.titleEn}`,
        descriptionFa: `${tour.hostFa} · ${tour.startIso} تا ${tour.endIso}`,
        descriptionEn: `${tour.hostEn} · ${tour.startIso} – ${tour.endIso}`,
      });
    }
  }

  for (const single of SINGLE_SPORT_FINALS) {
    if (single.iso === iso) {
      results.push({
        id: `sport-single-${single.iso}`,
        origin: 'sports',
        isOfficialHoliday: false,
        sportKind: single.sportKind,
        titleFa: single.titleFa,
        titleEn: single.titleEn,
      });
    }
  }

  for (const ann of ANNUAL_SPORTS_DAYS) {
    if (ann.month === g.gm && ann.day === g.gd) {
      results.push({
        id: `sport-annual-${ann.month}-${ann.day}`,
        origin: 'sports',
        isOfficialHoliday: false,
        sportKind: ann.sportKind,
        titleFa: ann.titleFa,
        titleEn: ann.titleEn,
      });
    }
  }

  return results;
}

export function getActiveTournamentForDate(iso: string): SportsTournamentDef | null {
  for (const tour of SPORTS_TOURNAMENTS) {
    if (iso >= tour.startIso && iso <= tour.endIso) {
      return tour;
    }
  }
  return null;
}

export function getUpcomingSportsCountdowns(
  fromIso: string,
  maxDays = 760
): {
  id: string;
  titleFa: string;
  titleEn: string;
  targetIso: string;
  daysLeft: number;
  sportKind: SportKind;
}[] {
  const items: {
    id: string;
    titleFa: string;
    titleEn: string;
    targetIso: string;
    daysLeft: number;
    sportKind: SportKind;
  }[] = [];

  for (const tour of SPORTS_TOURNAMENTS) {
    const diffStart = getDaysDifference(fromIso, tour.startIso);
    if (diffStart >= 0 && diffStart <= maxDays) {
      items.push({
        id: `sport-cd-${tour.id}`,
        titleFa: tour.openingFa,
        titleEn: tour.openingEn,
        targetIso: tour.startIso,
        daysLeft: diffStart,
        sportKind: tour.sportKind,
      });
    } else if (fromIso > tour.startIso && fromIso <= tour.endIso) {
      const diffEnd = getDaysDifference(fromIso, tour.endIso);
      items.push({
        id: `sport-cd-end-${tour.id}`,
        titleFa: tour.closingFa,
        titleEn: tour.closingEn,
        targetIso: tour.endIso,
        daysLeft: diffEnd,
        sportKind: tour.sportKind,
      });
    }
  }

  // Fallback for International Olympic Day if none of the tournaments are within window
  if (items.length === 0) {
    const g = parseIsoDate(fromIso);
    let cand = `${g.gy}-06-23`;
    if (getDaysDifference(fromIso, cand) < 0) {
      cand = `${g.gy + 1}-06-23`;
    }
    const d = getDaysDifference(fromIso, cand);
    items.push({
      id: `sport-cd-olympic-day-${cand}`,
      titleFa: 'روز جهانی المپیک',
      titleEn: 'International Olympic Day',
      targetIso: addDaysIso(cand, 0),
      daysLeft: d,
      sportKind: 'olympics',
    });
  }

  return items.sort((a, b) => a.daysLeft - b.daysLeft).slice(0, 3);
}

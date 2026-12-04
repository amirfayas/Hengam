import { ActiveThemeId, AppSettings, DynamicThemeId } from '../types/calendar';
import { getHolidaysForDate } from '../data/holidays';
import { getActiveTournamentForDate } from '../data/sports';
import { isoToJalali, parseIsoDate } from './calendars';

export interface DynamicThemeMeta {
  id: DynamicThemeId;
  isDark: boolean;
  supportsLightAndDark?: boolean;
  titleFa: string;
  titleEn: string;
  subtitleFa: string;
  subtitleEn: string;
  accentSwatch: string;
}

export const DYNAMIC_THEME_CATALOG: Record<DynamicThemeId, DynamicThemeMeta> = {
  'holiday-season': {
    id: 'holiday-season',
    isDark: false,
    supportsLightAndDark: true,
    titleFa: 'کریسمس و فصل تعطیلات',
    titleEn: 'Christmas & Holiday Season',
    subtitleFa: 'برف زمستانی، بابانوئل و سورتمه، آدم‌برفی، چراغانی و حال‌وهوای گرم کریسمس',
    subtitleEn: 'Snowfall, Santa sleigh & reindeer, snowman, festive lights & holiday warmth',
    accentSwatch: '#DC2626',
  },
  yalda: {
    id: 'yalda',
    isDark: true,
    titleFa: 'شب یلدا',
    titleEn: 'Yalda Night',
    subtitleFa: 'اناری گرم، هندوانه، دانه‌های برف و یاقوت انار و چراغانی یلدایی',
    subtitleEn: 'Pomegranate crimson night, lantern garlands & drifting winter rubies',
    accentSwatch: '#E11D48',
  },
  nowruz: {
    id: 'nowruz',
    isDark: false,
    titleFa: 'نوروز و بهار',
    titleEn: 'Nowruz & Spring',
    subtitleFa: 'شکوفه‌های معلق بهاری، هفت‌سین، ماهی قرمز و طراوت فیروزه‌ای',
    subtitleEn: 'Floating spring blossoms, Haft-Sin goldfish & fresh turquoise',
    accentSwatch: '#0F766E',
  },
  'chaharshanbe-suri': {
    id: 'chaharshanbe-suri',
    isDark: true,
    titleFa: 'چهارشنبه‌سوری',
    titleEn: 'Chaharshanbe Suri',
    subtitleFa: 'آتش‌بازی، جرقه‌های طلایی معلق و فانوس‌های گرم آخر سال',
    subtitleEn: 'Warm bonfire embers, rising golden sparks & festive lanterns',
    accentSwatch: '#EA580C',
  },
  'eid-celebration': {
    id: 'eid-celebration',
    isDark: false,
    titleFa: 'اعیاد فرخنده و مذهبی',
    titleEn: 'Festive Eids & Celebrations',
    subtitleFa: 'چراغانی زمردی و طلایی، هلال ماه و ستارگان درخشان اعیاد',
    subtitleEn: 'Luminous emerald & gold garlands, crescent lanterns & sparkles',
    accentSwatch: '#059669',
  },
  'mourning-ashura': {
    id: 'mourning-ashura',
    isDark: true,
    titleFa: 'ایام سوگواری و محرم',
    titleEn: 'Mourning & Ashura Observances',
    subtitleFa: 'فضای محترمانه، سنگ‌سیاه، نور آرام شمع و نقره‌ای',
    subtitleEn: 'Dignified obsidian charcoal & calm candle glow',
    accentSwatch: '#9F1239',
  },
  'iran-celebration': {
    id: 'iran-celebration',
    isDark: false,
    titleFa: 'جشن‌های ایرانی و ملی',
    titleEn: 'Iranian Cultural & National Days',
    subtitleFa: 'لاجوردی و زعفرانی همراه با برگ‌های پاییزی و نقش‌مایه‌های ایرانی',
    subtitleEn: 'Persian lapis & saffron with drifting leaves & cultural motifs',
    accentSwatch: '#2563EB',
  },
  'love-day': {
    id: 'love-day',
    isDark: false,
    titleFa: 'سپندارمذگان و روز عشق',
    titleEn: 'Sepandarmazgan & Valentine',
    subtitleFa: 'گلبرگ‌های لطیف رز و قلب‌های شناور روی تم ابریشمی',
    subtitleEn: 'Floating hearts & soft rose petals on silk blush',
    accentSwatch: '#DB2777',
  },
  'autumn-fest': {
    id: 'autumn-fest',
    isDark: true,
    titleFa: 'پاییز، هالوین و شکرگزاری',
    titleEn: 'Autumn, Halloween & Thanksgiving',
    subtitleFa: 'برگ‌ریزان پاییزی، کدوحلوایی، چراغ‌های کهربایی و حال‌وهوای پاییز',
    subtitleEn: 'Drifting autumn maple leaves, glowing pumpkin & warm amber lights',
    accentSwatch: '#D97706',
  },
  'world-cup': {
    id: 'world-cup',
    isDark: false,
    supportsLightAndDark: true,
    titleFa: 'جام جهانی فوتبال',
    titleEn: 'FIFA World Cup',
    subtitleFa: 'چمن ورزشگاه، جام طلایی، کنفتی جشن و هیجان مسابقات جهانی فوتبال',
    subtitleEn: 'Stadium turf, golden trophy glow, confetti & football fever',
    accentSwatch: '#16A34A',
  },
  olympics: {
    id: 'olympics',
    isDark: false,
    supportsLightAndDark: true,
    titleFa: 'المپیک تابستانی',
    titleEn: 'Summer Olympics',
    subtitleFa: 'پنج حلقه المپیک، مشعل طلایی و شکوه ورزش جهانی',
    subtitleEn: 'Olympic 5-ring emblem, golden torch & laurel glory',
    accentSwatch: '#0284C7',
  },
  'winter-olympics': {
    id: 'winter-olympics',
    isDark: false,
    supportsLightAndDark: true,
    titleFa: 'المپیک زمستانی',
    titleEn: 'Winter Olympics',
    subtitleFa: 'یخچال‌های آلپ، کریستال‌های برف و نشان المپیک زمستانی',
    subtitleEn: 'Alpine glacier frost, ice crystals & 5-ring snow crest',
    accentSwatch: '#0369A1',
  },
};

export function detectSeasonalThemeForDate(
  iso: string,
  enabledOrigins?: AppSettings['holidayOriginsEnabled']
): DynamicThemeId | null {
  const j = isoToJalali(iso);
  const g = parseIsoDate(iso);
  const holidays = getHolidaysForDate(iso, enabledOrigins);

  // 1. Chaharshanbe Suri (check before Nowruz window so it isn't shadowed in late Esfand)
  if (holidays.some((h) => h.id.startsWith('ir-chaharshanbe-suri-'))) {
    return 'chaharshanbe-suri';
  }

  // 2. Nowruz & Persian Spring Window: Esfand 25..end and Farvardin 1..15
  if ((j.jm === 12 && j.jd >= 25) || (j.jm === 1 && j.jd <= 15)) {
    return 'nowruz';
  }

  // 3. Yalda Night Window: Azar 28..30 and Dey 1..2 (takes precedence over Holiday Season during Yalda)
  if ((j.jm === 9 && j.jd >= 28) || (j.jm === 10 && j.jd <= 2)) {
    return 'yalda';
  }

  // 4. Mourning religious or national solemn dates
  const mourningIds = new Set([
    'ir-h-1-9',
    'ir-h-1-10',
    'ir-h-2-20',
    'ir-h-2-28',
    'ir-h-2-30',
    'ir-h-3-8',
    'ir-h-6-3',
    'ir-h-9-19',
    'ir-h-9-21',
    'ir-h-10-25',
    'ir-j-3-14',
    'ir-j-3-15',
  ]);
  if (holidays.some((h) => mourningIds.has(h.id))) {
    return 'mourning-ashura';
  }

  // 5. Festive Religious Eids
  const eidIds = new Set([
    'ir-h-3-17',
    'ir-h-7-13',
    'ir-h-7-27',
    'ir-h-8-15',
    'ir-h-10-1',
    'ir-h-10-2',
    'ir-h-12-10',
    'ir-h-12-18',
  ]);
  if (holidays.some((h) => eidIds.has(h.id))) {
    return 'eid-celebration';
  }

  // 6. Sepandarmazgan (Esfand 5) or Valentine's Day (Feb 14)
  if (holidays.some((h) => h.id === 'ir-j-12-5' || h.id === 'us-g-2-14')) {
    return 'love-day';
  }

  // 7. Global Major Sports Tournaments (Winter Olympics, Summer Olympics, FIFA World Cup)
  if (!enabledOrigins || enabledOrigins.sportsEvents !== false) {
    const activeTournament = getActiveTournamentForDate(iso);
    if (activeTournament) {
      if (activeTournament.sportKind === 'winter-olympics') return 'winter-olympics';
      if (activeTournament.sportKind === 'olympics') return 'olympics';
      if (activeTournament.sportKind === 'world-cup') return 'world-cup';
    }
  }

  // 8. Halloween & Thanksgiving Autumn Season: Oct 25 .. Nov 30 (if US/Intl enabled)
  if (
    (!enabledOrigins || enabledOrigins.usInternational) &&
    ((g.gm === 10 && g.gd >= 25) || g.gm === 11)
  ) {
    return 'autumn-fest';
  }

  // 9. Christmas, Holiday Season & New Year: Dec 1 .. Jan 5 (if US/Intl enabled)
  if (
    (!enabledOrigins || enabledOrigins.usInternational) &&
    (g.gm === 12 || (g.gm === 1 && g.gd <= 5))
  ) {
    return 'holiday-season';
  }

  // 10. Other Iranian cultural / national or international celebration days
  if (holidays.length > 0) {
    return 'iran-celebration';
  }

  return null;
}

export function resolveActiveTheme(
  settings: AppSettings,
  todayIso: string
): {
  activeTheme: ActiveThemeId;
  detectedDynamic: DynamicThemeId | null;
  isUsingDynamic: boolean;
  isDarkResolved: boolean;
} {
  const detectedDynamic = detectSeasonalThemeForDate(todayIso, settings.holidayOriginsEnabled);

  let activeTheme: ActiveThemeId = settings.baseTheme;
  let isUsingDynamic = false;

  if (settings.dynamicThemeOverride) {
    const isDynamic = settings.dynamicThemeOverride in DYNAMIC_THEME_CATALOG;
    const isSameDayOrLocked =
      isDynamic ||
      settings.lockDynamicTheme ||
      !settings.dynamicThemeOverrideDate ||
      settings.dynamicThemeOverrideDate === todayIso;

    if (isSameDayOrLocked) {
      activeTheme = settings.dynamicThemeOverride;
      isUsingDynamic = isDynamic;
    }
  } else if (settings.dynamicThemesEnabled && !settings.lockDynamicTheme && detectedDynamic) {
    activeTheme = detectedDynamic;
    isUsingDynamic = true;
  }

  const isDarkResolved = isThemeDark(activeTheme, settings.baseTheme === 'dark');

  return {
    activeTheme,
    detectedDynamic,
    isUsingDynamic,
    isDarkResolved,
  };
}

export function isThemeDark(themeId: ActiveThemeId, preferDarkBase = false): boolean {
  if (
    themeId === 'holiday-season' ||
    themeId === 'world-cup' ||
    themeId === 'olympics' ||
    themeId === 'winter-olympics'
  ) {
    return preferDarkBase;
  }
  return ['dark', 'yalda', 'chaharshanbe-suri', 'mourning-ashura', 'autumn-fest'].includes(themeId);
}

export function applyThemeToDom(themeId: ActiveThemeId, preferDarkBase = false): void {
  const root = document.documentElement;
  if (isThemeDark(themeId, preferDarkBase)) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  root.setAttribute('data-hengam-theme', themeId);
}

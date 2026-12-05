import {
  ActiveThemeId,
  AnimationIntensity,
  AppSettings,
  DynamicThemeId,
  EventWindowsConfig,
  LayoutDensity,
  TypographyScale,
} from '../types/calendar';
import { getHolidaysForDate } from '../data/holidays';
import { getActiveTournamentForDate } from '../data/sports';
import { getDaysDifference, isoToJalali, jalaliToIso, parseIsoDate, toIsoDate } from './calendars';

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

const DEFAULT_EVENT_WINDOWS: EventWindowsConfig = {
  holidaySeasonDays: 36,
  nowruzDays: 21,
  yaldaDays: 5,
  halloweenDays: 10,
};

function isWithinSymmetricWindow(iso: string, anchorIso: string, beforeDays: number, afterDays: number): boolean {
  const diff = getDaysDifference(anchorIso, iso);
  return diff >= -beforeDays && diff <= afterDays;
}

export function detectSeasonalThemeForDate(
  iso: string,
  enabledOrigins?: AppSettings['holidayOriginsEnabled'],
  eventWindows?: EventWindowsConfig
): DynamicThemeId | null {
  const windows = eventWindows || DEFAULT_EVENT_WINDOWS;
  const j = isoToJalali(iso);
  const g = parseIsoDate(iso);
  const holidays = getHolidaysForDate(iso, enabledOrigins);

  // 1. Chaharshanbe Suri (always checked before Nowruz window)
  if (holidays.some((h) => h.id.startsWith('ir-chaharshanbe-suri-'))) {
    return 'chaharshanbe-suri';
  }

  // 2. Nowruz & Persian Spring Window (configurable around Farvardin 1)
  const nowruzDays = Math.max(1, windows.nowruzDays);
  const nowruzBefore = Math.min(10, Math.floor((nowruzDays - 1) * 0.3));
  const nowruzAfter = Math.max(0, nowruzDays - 1 - nowruzBefore);
  const farvardinThisYear = jalaliToIso(j.jy, 1, 1);
  const farvardinNextYear = jalaliToIso(j.jy + 1, 1, 1);
  if (
    isWithinSymmetricWindow(iso, farvardinThisYear, nowruzBefore, nowruzAfter) ||
    isWithinSymmetricWindow(iso, farvardinNextYear, nowruzBefore, nowruzAfter)
  ) {
    return 'nowruz';
  }

  // 3. Yalda Night Window (configurable around Azar 30)
  const yaldaDays = Math.max(1, windows.yaldaDays);
  const yaldaBefore = Math.floor((yaldaDays - 1) / 2);
  const yaldaAfter = Math.max(0, yaldaDays - 1 - yaldaBefore);
  const yaldaAnchor = jalaliToIso(j.jy, 9, 30);
  if (isWithinSymmetricWindow(iso, yaldaAnchor, yaldaBefore, yaldaAfter)) {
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

  // 7. Global Major Sports Tournaments
  if (!enabledOrigins || enabledOrigins.sportsEvents !== false) {
    const activeTournament = getActiveTournamentForDate(iso);
    if (activeTournament) {
      if (activeTournament.sportKind === 'winter-olympics') return 'winter-olympics';
      if (activeTournament.sportKind === 'olympics') return 'olympics';
      if (activeTournament.sportKind === 'world-cup') return 'world-cup';
    }
  }

  // 8. Halloween & Thanksgiving Autumn Season (Oct 31 window + Thanksgiving week)
  if (!enabledOrigins || enabledOrigins.usInternational) {
    const hwDays = Math.max(1, windows.halloweenDays);
    const hwBefore = Math.max(0, hwDays - 2);
    const hwAfter = Math.min(2, hwDays - 1);
    const halloweenAnchor = toIsoDate(g.gy, 10, 31);
    const isThanksgivingSeason =
      (g.gm === 11 && g.gd >= 18 && g.gd <= 30) ||
      isWithinSymmetricWindow(iso, halloweenAnchor, hwBefore, hwAfter);
    if (isThanksgivingSeason) {
      return 'autumn-fest';
    }
  }

  // 9. Christmas, Holiday Season & New Year (configurable length ending Jan 5)
  if (!enabledOrigins || enabledOrigins.usInternational) {
    const hsDays = Math.max(1, windows.holidaySeasonDays);
    const hsAfter = Math.min(11, Math.max(0, Math.round(hsDays * 0.3)));
    const hsBefore = Math.max(0, hsDays - 1 - hsAfter);
    const xmasThisYear = toIsoDate(g.gy, 12, 25);
    const xmasLastYear = toIsoDate(g.gy - 1, 12, 25);
    if (
      isWithinSymmetricWindow(iso, xmasThisYear, hsBefore, hsAfter) ||
      isWithinSymmetricWindow(iso, xmasLastYear, hsBefore, hsAfter)
    ) {
      return 'holiday-season';
    }
  }

  // 10. Other Iranian cultural / national or Great Figure celebration days
  if (holidays.length > 0) {
    return 'iran-celebration';
  }

  return null;
}

export function resolvePreferredBaseDark(baseTheme: AppSettings['baseTheme']): boolean {
  if (baseTheme === 'dark') return true;
  if (baseTheme === 'light') return false;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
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
  const preferDark = resolvePreferredBaseDark(settings.baseTheme);
  const baseResolved: 'light' | 'dark' = preferDark ? 'dark' : 'light';
  const detectedDynamic = detectSeasonalThemeForDate(
    todayIso,
    settings.holidayOriginsEnabled,
    settings.eventWindows
  );

  let activeTheme: ActiveThemeId = baseResolved;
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

  const isDarkResolved = isThemeDark(activeTheme, preferDark);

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

export function applyThemeToDom(
  themeId: ActiveThemeId,
  preferDarkBase = false,
  animationIntensity: AnimationIntensity = 'full',
  typographyScale: TypographyScale = 'comfortable',
  layoutDensity: LayoutDensity = 'cozy'
): void {
  const root = document.documentElement;
  if (isThemeDark(themeId, preferDarkBase)) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  root.setAttribute('data-hengam-theme', themeId);
  root.setAttribute('data-hengam-anim', animationIntensity);
  root.setAttribute('data-hengam-type', typographyScale);
  root.setAttribute('data-hengam-density', layoutDensity);
}

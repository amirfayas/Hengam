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
import { getActiveTournamentForDate, SPORTS_TOURNAMENTS } from '../data/sports';
import {
  addDaysIso,
  getDaysDifference,
  isoToJalali,
  jalaliToIso,
  parseIsoDate,
  toIsoDate,
} from './calendars';

export interface DynamicThemeMeta {
  id: DynamicThemeId;
  isDark: boolean;
  supportsLightAndDark: boolean;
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
  'new-year': {
    id: 'new-year',
    isDark: false,
    supportsLightAndDark: true,
    titleFa: 'سال نو میلادی',
    titleEn: 'New Year Celebration',
    subtitleFa: 'آتش‌بازی طلایی و یاقوتی، درخشش شامپاین و آغاز سال نو میلادی',
    subtitleEn: 'Golden fireworks, sparkling midnight chimes & New Year festivities',
    accentSwatch: '#D97706',
  },
  yalda: {
    id: 'yalda',
    isDark: false,
    supportsLightAndDark: true,
    titleFa: 'شب یلدا',
    titleEn: 'Yalda Night',
    subtitleFa: 'اناری گرم، هندوانه، دانه‌های یاقوت انار و چراغانی یلدایی',
    subtitleEn: 'Pomegranate crimson glow, lantern garlands & drifting winter rubies',
    accentSwatch: '#E11D48',
  },
  nowruz: {
    id: 'nowruz',
    isDark: false,
    supportsLightAndDark: true,
    titleFa: 'نوروز و بهار',
    titleEn: 'Nowruz & Spring',
    subtitleFa: 'شکوفه‌های معلق بهاری، هفت‌سین، ماهی قرمز و طراوت فیروزه‌ای',
    subtitleEn: 'Floating spring blossoms, Haft-Sin goldfish & fresh turquoise',
    accentSwatch: '#0F766E',
  },
  'chaharshanbe-suri': {
    id: 'chaharshanbe-suri',
    isDark: false,
    supportsLightAndDark: true,
    titleFa: 'چهارشنبه‌سوری',
    titleEn: 'Chaharshanbe Suri',
    subtitleFa: 'آتش‌بازی، جرقه‌های طلایی معلق و فانوس‌های گرم آخر سال',
    subtitleEn: 'Warm bonfire embers, rising golden sparks & festive lanterns',
    accentSwatch: '#EA580C',
  },
  'eid-celebration': {
    id: 'eid-celebration',
    isDark: false,
    supportsLightAndDark: true,
    titleFa: 'اعیاد فرخنده و مذهبی',
    titleEn: 'Festive Eids & Celebrations',
    subtitleFa: 'چراغانی زمردی و طلایی، هلال ماه و ستارگان درخشان اعیاد',
    subtitleEn: 'Luminous emerald & gold garlands, crescent lanterns & sparkles',
    accentSwatch: '#059669',
  },
  'mourning-ashura': {
    id: 'mourning-ashura',
    isDark: true,
    supportsLightAndDark: true,
    titleFa: 'ایام سوگواری و محرم',
    titleEn: 'Mourning & Ashura Observances',
    subtitleFa: 'فضای محترمانه، سنگ‌سیاه، نور آرام شمع و نقره‌ای',
    subtitleEn: 'Dignified stone slate & calm candle glow',
    accentSwatch: '#9F1239',
  },
  'iran-celebration': {
    id: 'iran-celebration',
    isDark: false,
    supportsLightAndDark: true,
    titleFa: 'جشن‌های ایرانی و ملی',
    titleEn: 'Iranian Cultural & National Days',
    subtitleFa: 'لاجوردی و زعفرانی همراه با نقش‌مایه‌های کهن ایرانی',
    subtitleEn: 'Persian lapis & saffron with cultural celebration motifs',
    accentSwatch: '#2563EB',
  },
  'love-day': {
    id: 'love-day',
    isDark: false,
    supportsLightAndDark: true,
    titleFa: 'سپندارمذگان و ولنتاین',
    titleEn: 'Valentine & Sepandarmazgan',
    subtitleFa: 'گلبرگ‌های لطیف رز و قلب‌های شناور روی تم ابریشمی',
    subtitleEn: 'Floating hearts & soft rose petals on silk blush',
    accentSwatch: '#DB2777',
  },
  'autumn-fest': {
    id: 'autumn-fest',
    isDark: false,
    supportsLightAndDark: true,
    titleFa: 'هالوین و پاییز',
    titleEn: 'Halloween & Autumn',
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
  holidaySeasonDays: 19, // 14 days before Dec 25 (Dec 11) until 3 days before New Year (Dec 29)
  nowruzDays: 14, // Full 2 weeks of Nowruz (Farvardin 1..14)
  yaldaDays: 5, // 3 days before Azar 30 (Azar 27..Dey 1)
  halloweenDays: 9, // 7 days before Oct 31 (Oct 24..Nov 1)
};

function isWithinWindow(iso: string, anchorIso: string, beforeDays: number, afterDays: number): boolean {
  const diff = getDaysDifference(anchorIso, iso);
  return diff >= -beforeDays && diff <= afterDays;
}

const MOURNING_IDS = new Set([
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

const EID_IDS = new Set([
  'ir-h-3-17',
  'ir-h-7-13',
  'ir-h-7-27',
  'ir-h-8-15',
  'ir-h-10-1',
  'ir-h-10-2',
  'ir-h-12-10',
  'ir-h-12-18',
]);

const DEDICATED_IRAN_IDS = new Set([
  'ir-j-1-1',
  'ir-j-1-2',
  'ir-j-1-3',
  'ir-j-1-4',
  'ir-j-1-13',
  'ir-j-9-30',
  'ir-j-10-1',
  'ir-j-12-5',
]);

/**
 * Returns ALL seasonal/event themes active on a given date in priority order,
 * enabling seamless automatic theme switching and multi-event blending when occasions overlap.
 */
export function detectActiveThemesForDate(
  iso: string,
  enabledOrigins?: AppSettings['holidayOriginsEnabled'],
  eventWindows?: EventWindowsConfig
): DynamicThemeId[] {
  const windows = eventWindows || DEFAULT_EVENT_WINDOWS;
  const j = isoToJalali(iso);
  const g = parseIsoDate(iso);
  const holidays = getHolidaysForDate(iso, enabledOrigins);
  const tomorrowHolidays = getHolidaysForDate(addDaysIso(iso, 1), enabledOrigins);

  // Respectful exclusive state on religious/national mourning observances
  if (holidays.some((h) => MOURNING_IDS.has(h.id))) {
    return ['mourning-ashura'];
  }

  const active: DynamicThemeId[] = [];
  const pushUnique = (id: DynamicThemeId) => {
    if (!active.includes(id)) active.push(id);
  };

  // 1. Chaharshanbe Suri (last Wednesday eve/day of the Persian year)
  if (holidays.some((h) => h.id.startsWith('ir-chaharshanbe-suri-'))) {
    pushUnique('chaharshanbe-suri');
  }

  // 2. Yalda Night: 3 days before Azar 30 through Dey 1 (customizable via yaldaDays)
  const yaldaDays = Math.max(1, windows.yaldaDays);
  const yaldaAfter = yaldaDays >= 3 ? 1 : 0;
  const yaldaBefore = Math.max(0, yaldaDays - 1 - yaldaAfter);
  const yaldaAnchor = jalaliToIso(j.jy, 9, 30);
  if (isWithinWindow(iso, yaldaAnchor, yaldaBefore, yaldaAfter)) {
    pushUnique('yalda');
  }

  // 3. Nowruz & Persian Spring: Full 2 weeks (Farvardin 1..14 by default)
  const nowruzDays = Math.max(1, windows.nowruzDays);
  const nowruzBefore = nowruzDays <= 14 ? 0 : Math.min(10, Math.floor((nowruzDays - 1) * 0.3));
  const nowruzAfter = Math.max(0, nowruzDays - 1 - nowruzBefore);
  const farvardinThisYear = jalaliToIso(j.jy, 1, 1);
  const farvardinNextYear = jalaliToIso(j.jy + 1, 1, 1);
  if (
    !active.includes('chaharshanbe-suri') &&
    (isWithinWindow(iso, farvardinThisYear, nowruzBefore, nowruzAfter) ||
      isWithinWindow(iso, farvardinNextYear, nowruzBefore, nowruzAfter))
  ) {
    pushUnique('nowruz');
  }

  // 4. Christmas Season: 14 days before Dec 25 (Dec 11) until 3 days before New Year (Dec 29)
  // Always automatic (like Yalda and Nowruz), independent of US holiday list visibility.
  const hsDays = Math.max(1, windows.holidaySeasonDays);
  const hsAfter = hsDays >= 6 ? 4 : 0; // ends Dec 29 (3 days before Jan 1)
  const hsBefore = Math.max(0, hsDays - 1 - hsAfter);
  const xmasAnchor = toIsoDate(g.gy, 12, 25);
  if (isWithinWindow(iso, xmasAnchor, hsBefore, hsAfter)) {
    pushUnique('holiday-season');
  }

  // 5. Gregorian New Year: 2 days before Jan 1 (Dec 30..31) through 7 days after (Jan 1..8)
  const newYearThis = toIsoDate(g.gy, 1, 1);
  const newYearNext = toIsoDate(g.gy + 1, 1, 1);
  if (
    isWithinWindow(iso, newYearThis, 2, 7) ||
    isWithinWindow(iso, newYearNext, 2, 7)
  ) {
    pushUnique('new-year');
  }

  // 6. Major Global Sports Tournaments (2-day warm-up + active window)
  if (!enabledOrigins || enabledOrigins.sportsEvents !== false) {
    const activeTour =
      getActiveTournamentForDate(iso) ||
      SPORTS_TOURNAMENTS.find((tour) => isWithinWindow(iso, tour.startIso, 2, 0));
    if (activeTour) {
      if (activeTour.sportKind === 'winter-olympics') pushUnique('winter-olympics');
      else if (activeTour.sportKind === 'olympics') pushUnique('olympics');
      else if (activeTour.sportKind === 'world-cup') pushUnique('world-cup');
    } else {
      const sportHol = holidays.find((h) => h.origin === 'sports' && h.sportKind);
      if (sportHol?.sportKind === 'winter-olympics') pushUnique('winter-olympics');
      else if (sportHol?.sportKind === 'olympics') pushUnique('olympics');
      else if (sportHol?.sportKind === 'world-cup') pushUnique('world-cup');
    }
  }

  // 7. Festive Religious Eids (Eid eve + Eid day)
  if (
    holidays.some((h) => EID_IDS.has(h.id)) ||
    tomorrowHolidays.some((h) => EID_IDS.has(h.id))
  ) {
    pushUnique('eid-celebration');
  }

  // 8. Valentine's Day (4 days before Feb 14: Feb 10..15) & Sepandarmazgan (Esfand 2..6)
  const allowValentine = !enabledOrigins || enabledOrigins.usInternational !== false;
  const allowSepandar = !enabledOrigins || enabledOrigins.iranCultural !== false;
  if (
    (allowValentine && isWithinWindow(iso, toIsoDate(g.gy, 2, 14), 4, 1)) ||
    (allowSepandar && isWithinWindow(iso, jalaliToIso(j.jy, 12, 5), 3, 1))
  ) {
    pushUnique('love-day');
  }

  // 9. Halloween (7 days before Oct 31: Oct 24..Nov 1) & Thanksgiving week (Nov 21..29)
  if (!enabledOrigins || enabledOrigins.usInternational !== false) {
    const hwDays = Math.max(1, windows.halloweenDays);
    const hwAfter = hwDays >= 3 ? 1 : 0;
    const hwBefore = Math.max(0, hwDays - 1 - hwAfter);
    const halloweenAnchor = toIsoDate(g.gy, 10, 31);
    const isAutumnSeasonal =
      (g.gm === 11 && g.gd >= 21 && g.gd <= 29) ||
      isWithinWindow(iso, halloweenAnchor, hwBefore, hwAfter);
    if (isAutumnSeasonal) {
      pushUnique('autumn-fest');
    }
  }

  // 10. Iranian Cultural / National & Great Figure celebration days
  if (
    holidays.some(
      (h) =>
        (h.origin === 'iran-cultural' || h.origin === 'iran-official') &&
        !DEDICATED_IRAN_IDS.has(h.id) &&
        !h.id.startsWith('ir-chaharshanbe-suri-')
    )
  ) {
    pushUnique('iran-celebration');
  }

  return active;
}

export function detectSeasonalThemeForDate(
  iso: string,
  enabledOrigins?: AppSettings['holidayOriginsEnabled'],
  eventWindows?: EventWindowsConfig
): DynamicThemeId | null {
  const list = detectActiveThemesForDate(iso, enabledOrigins, eventWindows);
  return list[0] || null;
}

export function resolvePreferredBaseDark(baseTheme: AppSettings['baseTheme']): boolean {
  if (baseTheme === 'dark') return true;
  if (baseTheme === 'light') return false;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
}

/**
 * Returns true only when a manual theme selection (or "Default" click) should currently
 * override automatic seasonal detection: either explicitly locked, or selected today.
 * Legacy/stale overrides without a matching todayIso expire automatically so seasonal
 * themes (Christmas, Yalda, Nowruz, etc.) always resume on their own.
 */
export function isManualThemeOverrideActive(
  settings: AppSettings,
  todayIso: string
): boolean {
  if (!settings.dynamicThemeOverride) return false;
  if (settings.lockDynamicTheme) return true;
  return Boolean(
    settings.dynamicThemeOverrideDate && settings.dynamicThemeOverrideDate === todayIso
  );
}

export function resolveActiveTheme(
  settings: AppSettings,
  todayIso: string
): {
  activeTheme: ActiveThemeId;
  blendedTheme: DynamicThemeId | null;
  activeThemes: DynamicThemeId[];
  detectedDynamic: DynamicThemeId | null;
  isUsingDynamic: boolean;
  isManualOverrideActive: boolean;
  isDarkResolved: boolean;
} {
  const preferDark = resolvePreferredBaseDark(settings.baseTheme);
  const baseResolved: 'light' | 'dark' = preferDark ? 'dark' : 'light';
  const activeThemes = detectActiveThemesForDate(
    todayIso,
    settings.holidayOriginsEnabled,
    settings.eventWindows
  );
  const detectedDynamic = activeThemes[0] || null;
  const isManualOverrideActive = isManualThemeOverrideActive(settings, todayIso);

  let activeTheme: ActiveThemeId = baseResolved;
  let blendedTheme: DynamicThemeId | null = null;
  let isUsingDynamic = false;

  if (
    isManualOverrideActive &&
    (settings.dynamicThemeOverride === 'light' || settings.dynamicThemeOverride === 'dark')
  ) {
    activeTheme = baseResolved;
    blendedTheme = null;
    isUsingDynamic = false;
  } else if (
    isManualOverrideActive &&
    settings.dynamicThemeOverride &&
    settings.dynamicThemeOverride in DYNAMIC_THEME_CATALOG
  ) {
    activeTheme = settings.dynamicThemeOverride;
    isUsingDynamic = true;
  } else if (settings.dynamicThemesEnabled && activeThemes.length > 0) {
    activeTheme = activeThemes[0];
    blendedTheme = activeThemes.length > 1 ? activeThemes[1] : null;
    isUsingDynamic = true;
  }

  const isDarkResolved = isThemeDark(activeTheme, preferDark);

  return {
    activeTheme,
    blendedTheme,
    activeThemes,
    detectedDynamic,
    isUsingDynamic,
    isManualOverrideActive,
    isDarkResolved,
  };
}

export function isThemeDark(themeId: ActiveThemeId, preferDarkBase = false): boolean {
  if (themeId === 'dark') return true;
  if (themeId === 'light') return false;
  return preferDarkBase;
}

export function applyThemeToDom(
  themeId: ActiveThemeId,
  preferDarkBase = false,
  animationIntensity: AnimationIntensity = 'full',
  typographyScale: TypographyScale = 'comfortable',
  layoutDensity: LayoutDensity = 'cozy',
  blendedTheme: DynamicThemeId | null = null
): void {
  const root = document.documentElement;
  if (isThemeDark(themeId, preferDarkBase)) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  root.setAttribute('data-hengam-theme', themeId);
  if (blendedTheme && blendedTheme !== themeId) {
    root.setAttribute('data-hengam-theme-blend', blendedTheme);
  } else {
    root.removeAttribute('data-hengam-theme-blend');
  }
  root.setAttribute('data-hengam-anim', animationIntensity);
  root.setAttribute('data-hengam-type', typographyScale);
  root.setAttribute('data-hengam-density', layoutDensity);
}

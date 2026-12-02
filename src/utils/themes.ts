import { ActiveThemeId, AppSettings, DynamicThemeId } from '../types/calendar';
import { isoToJalali, parseIsoDate } from './calendars';

export interface DynamicThemeMeta {
  id: DynamicThemeId;
  isDark: boolean;
  titleFa: string;
  titleEn: string;
  subtitleFa: string;
  subtitleEn: string;
  accentSwatch: string;
}

export const DYNAMIC_THEME_CATALOG: Record<DynamicThemeId, DynamicThemeMeta> = {
  nowruz: {
    id: 'nowruz',
    isDark: false,
    titleFa: 'نوروز و بهار',
    titleEn: 'Nowruz & Spring',
    subtitleFa: 'طراوت بهاری و فیروزه‌ای برای آغاز سال نو',
    subtitleEn: 'Fresh spring emerald & turquoise for Persian New Year',
    accentSwatch: '#0F766E',
  },
  yalda: {
    id: 'yalda',
    isDark: true,
    titleFa: 'شب یلدا',
    titleEn: 'Yalda Night',
    subtitleFa: 'اناری گرم و شبی اصیل برای طولانی‌ترین شب سال',
    subtitleEn: 'Warm pomegranate crimson & midnight plum for Winter Solstice',
    accentSwatch: '#E11D48',
  },
  'autumn-fest': {
    id: 'autumn-fest',
    isDark: true,
    titleFa: 'پاییز، هالوین و تنکس‌گیوینگ',
    titleEn: 'Halloween & Thanksgiving',
    subtitleFa: 'رنگ‌بندی کهربایی و پاییزی هماهنگ با مناسبت‌های پاییز',
    subtitleEn: 'Warm amber & copper autumn mood for Halloween & Thanksgiving',
    accentSwatch: '#D97706',
  },
  'holiday-season': {
    id: 'holiday-season',
    isDark: true,
    titleFa: 'فصل تعطیلات، کریسمس و سال نو',
    titleEn: 'Christmas & Holiday Season',
    subtitleFa: 'سبز کاج زمستانی و طلایی شامپاینی برای فصل تعطیلات',
    subtitleEn: 'Winter pine & champagne gold for Christmas and New Year',
    accentSwatch: '#C89B54',
  },
};

export function detectSeasonalThemeForDate(iso: string): DynamicThemeId | null {
  const j = isoToJalali(iso);
  const g = parseIsoDate(iso);

  // 1. Nowruz & Spring: Esfand 25..end OR Farvardin 1..15
  if ((j.jm === 12 && j.jd >= 25) || (j.jm === 1 && j.jd <= 15)) {
    return 'nowruz';
  }

  // 2. Yalda window: Azar 28..30 OR Dey 1..2 (takes precedence over Holiday Season during Yalda week)
  if ((j.jm === 9 && j.jd >= 28) || (j.jm === 10 && j.jd <= 2)) {
    return 'yalda';
  }

  // 3. Halloween & Thanksgiving Autumn: Oct 25 .. Nov 30
  if ((g.gm === 10 && g.gd >= 25) || g.gm === 11) {
    return 'autumn-fest';
  }

  // 4. Christmas, Holiday Season & New Year: Dec 1 .. Jan 5
  if (g.gm === 12 || (g.gm === 1 && g.gd <= 5)) {
    return 'holiday-season';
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
} {
  const detectedDynamic = detectSeasonalThemeForDate(todayIso);

  if (settings.dynamicThemeOverride) {
    const isDynamic = settings.dynamicThemeOverride in DYNAMIC_THEME_CATALOG;
    return {
      activeTheme: settings.dynamicThemeOverride,
      detectedDynamic,
      isUsingDynamic: isDynamic,
    };
  }

  if (settings.dynamicThemesEnabled && !settings.lockDynamicTheme && detectedDynamic) {
    return {
      activeTheme: detectedDynamic,
      detectedDynamic,
      isUsingDynamic: true,
    };
  }

  return {
    activeTheme: settings.baseTheme,
    detectedDynamic,
    isUsingDynamic: false,
  };
}

export function applyThemeToDom(themeId: ActiveThemeId): void {
  const root = document.documentElement;
  const darkThemes: ActiveThemeId[] = ['dark', 'yalda', 'autumn-fest', 'holiday-season'];
  if (darkThemes.includes(themeId)) {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
  root.setAttribute('data-hengam-theme', themeId);
}

import { AppSettings, BaseThemeMode, CalendarEvent, CustomOccasion, DayRecord } from '../types/calendar';

export interface HengamPersistedState {
  settings: AppSettings;
  events: CalendarEvent[];
  dayRecords: Record<string, DayRecord>;
  customOccasions: CustomOccasion[];
  notifiedKeys: Record<string, string>; // key -> dateIso
}

const STORAGE_KEY = 'hengam_app_state_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'fa',
  baseTheme: 'light',
  dynamicThemesEnabled: true,
  dynamicThemeOverride: null,
  dynamicThemeOverrideDate: null,
  lockDynamicTheme: false,
  animationIntensity: 'full',
  desktopIconAdaptation: true,
  typographyScale: 'comfortable',
  layoutDensity: 'cozy',
  showGregorian: true,
  showHijri: true,
  showImperial: true,
  showCornerWeather: true,
  hourFormat: '24',
  showSeconds: true,
  soundEnabled: true,
  soundVolume: 0.45,
  quietHoursEnabled: true,
  quietHoursStart: '23:00',
  quietHoursEnd: '07:00',
  tempUnit: 'C',
  weatherAutoDetect: true,
  weatherCityId: 'tehran',
  holidayNotifyEve: true,
  holidayNotifyEveTime: '20:00',
  holidayNotifyDay: true,
  holidayNotifyDayTime: '08:30',
  holidayOriginsEnabled: {
    iranOfficial: true,
    iranReligious: true,
    iranCultural: true,
    usInternational: true,
    sportsEvents: true,
    greatFigures: true,
    personalEvents: true,
  },
  eventWindows: {
    holidaySeasonDays: 19,
    nowruzDays: 14,
    yaldaDays: 5,
    halloweenDays: 9,
  },
  smartQuickAddEnabled: true,
  restProtectionEnabled: true,
  restHoursStart: '22:00',
  restHoursEnd: '07:30',
  autoRescheduleSuggestions: true,
  focusMode: false,
  githubRepo: 'amirfayas/Hengam',
  autoCheckUpdates: true,
  weekStartsOnSaturday: true,
  autoBackupFrequency: 'daily',
  lastAutoBackupAt: null,
  defaultLightApplied: true,
  v2DefaultsApplied: true,
  v2ThemeWindowsApplied: true,
  v2AutoThemeFixApplied: true,
};

export function normalizePersistedState(
  parsed: Partial<HengamPersistedState> | null | undefined
): HengamPersistedState {
  if (!parsed || typeof parsed !== 'object') {
    return {
      settings: DEFAULT_SETTINGS,
      events: [],
      dayRecords: {},
      customOccasions: [],
      notifiedKeys: {},
    };
  }

  const savedRepo = parsed.settings?.githubRepo;
  const migratedRepo =
    !savedRepo || savedRepo === 'amiralmasi/hengam-calendar'
      ? 'amirfayas/Hengam'
      : savedRepo;

  const rawBase = parsed.settings?.baseTheme as string | undefined;
  const normalizedBaseTheme: BaseThemeMode =
    rawBase === 'dark' ? 'dark' : rawBase === 'auto' ? 'auto' : 'light';

  const rawOverride = parsed.settings?.dynamicThemeOverride as string | null | undefined;
  const normalizedOverride =
    rawOverride === 'paper' ? 'light' : parsed.settings?.dynamicThemeOverride ?? null;

  const mergedSettings: AppSettings = {
    ...DEFAULT_SETTINGS,
    ...(parsed.settings || {}),
    baseTheme: normalizedBaseTheme,
    dynamicThemeOverride: normalizedOverride,
    githubRepo: migratedRepo,
    holidayOriginsEnabled: {
      ...DEFAULT_SETTINGS.holidayOriginsEnabled,
      ...(parsed.settings?.holidayOriginsEnabled || {}),
      usInternational: parsed.settings?.holidayOriginsEnabled?.usInternational ?? true,
      sportsEvents: parsed.settings?.holidayOriginsEnabled?.sportsEvents ?? true,
      greatFigures: parsed.settings?.holidayOriginsEnabled?.greatFigures ?? true,
      personalEvents: parsed.settings?.holidayOriginsEnabled?.personalEvents ?? true,
    },
    eventWindows: {
      ...DEFAULT_SETTINGS.eventWindows,
      ...(parsed.settings?.eventWindows || {}),
    },
  };

  if (!parsed.settings?.v2DefaultsApplied) {
    mergedSettings.baseTheme = 'light';
    mergedSettings.dynamicThemesEnabled = true;
    mergedSettings.dynamicThemeOverride = null;
    mergedSettings.dynamicThemeOverrideDate = null;
    mergedSettings.showImperial = true;
    mergedSettings.defaultLightApplied = true;
    mergedSettings.v2DefaultsApplied = true;
  }

  if (!parsed.settings?.v2ThemeWindowsApplied) {
    mergedSettings.eventWindows = { ...DEFAULT_SETTINGS.eventWindows };
    mergedSettings.dynamicThemesEnabled = true;
    mergedSettings.dynamicThemeOverride = null;
    mergedSettings.dynamicThemeOverrideDate = null;
    mergedSettings.lockDynamicTheme = false;
    mergedSettings.v2ThemeWindowsApplied = true;
  }

  if (!parsed.settings?.v2AutoThemeFixApplied) {
    if (!mergedSettings.lockDynamicTheme) {
      mergedSettings.dynamicThemeOverride = null;
      mergedSettings.dynamicThemeOverrideDate = null;
    }
    mergedSettings.dynamicThemesEnabled = true;
    mergedSettings.v2AutoThemeFixApplied = true;
  }

  return {
    settings: mergedSettings,
    events: Array.isArray(parsed.events) ? parsed.events : [],
    dayRecords: parsed.dayRecords && typeof parsed.dayRecords === 'object' ? parsed.dayRecords : {},
    customOccasions: Array.isArray(parsed.customOccasions) ? parsed.customOccasions : [],
    notifiedKeys: parsed.notifiedKeys && typeof parsed.notifiedKeys === 'object' ? parsed.notifiedKeys : {},
  };
}

export function hasLocalPersistedState(): boolean {
  try {
    return Boolean(localStorage.getItem(STORAGE_KEY));
  } catch {
    return false;
  }
}

export function loadPersistedState(): HengamPersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return normalizePersistedState(null);
    }
    return normalizePersistedState(JSON.parse(raw) as Partial<HengamPersistedState>);
  } catch {
    return normalizePersistedState(null);
  }
}

export function savePersistedState(state: HengamPersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    const desktopBridge = (window as unknown as {
      hengamDesktop?: {
        savePortableState?: (data: HengamPersistedState) => void;
      };
    }).hengamDesktop;
    desktopBridge?.savePortableState?.(state);
  } catch {
    // ignore quota issues safely
  }
}

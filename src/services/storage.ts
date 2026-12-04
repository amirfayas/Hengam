import { AppSettings, CalendarEvent, CustomOccasion, DayRecord } from '../types/calendar';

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
  showGregorian: true,
  showHijri: true,
  hourFormat: '24',
  showSeconds: true,
  soundEnabled: true,
  soundVolume: 0.45,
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
  },
  focusMode: false,
  githubRepo: 'amirfayas/Hengam',
  autoCheckUpdates: true,
  weekStartsOnSaturday: true,
  defaultLightApplied: true,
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

  const mergedSettings: AppSettings = {
    ...DEFAULT_SETTINGS,
    ...(parsed.settings || {}),
    githubRepo: migratedRepo,
    holidayOriginsEnabled: {
      ...DEFAULT_SETTINGS.holidayOriginsEnabled,
      ...(parsed.settings?.holidayOriginsEnabled || {}),
      sportsEvents: parsed.settings?.holidayOriginsEnabled?.sportsEvents ?? true,
    },
  };

  if (!parsed.settings?.defaultLightApplied) {
    mergedSettings.baseTheme = 'light';
    mergedSettings.dynamicThemesEnabled = true;
    mergedSettings.dynamicThemeOverride = null;
    mergedSettings.dynamicThemeOverrideDate = null;
    mergedSettings.defaultLightApplied = true;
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

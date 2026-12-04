export type Language = 'fa' | 'en';
export type CalendarViewMode = 'month' | 'week' | 'day';
export type BaseThemeMode = 'light' | 'dark' | 'paper';
export type DynamicThemeId =
  | 'nowruz'
  | 'yalda'
  | 'chaharshanbe-suri'
  | 'eid-celebration'
  | 'mourning-ashura'
  | 'iran-celebration'
  | 'love-day'
  | 'autumn-fest'
  | 'holiday-season'
  | 'world-cup'
  | 'olympics'
  | 'winter-olympics';
export type ActiveThemeId = BaseThemeMode | DynamicThemeId;

export type EventCategory = 'work' | 'personal' | 'health' | 'finance' | 'occasion';
export type HolidayOrigin =
  | 'iran-official'
  | 'iran-religious'
  | 'iran-cultural'
  | 'us-official'
  | 'international'
  | 'sports';
export type SportKind = 'world-cup' | 'olympics' | 'winter-olympics' | 'sports-day';

export interface JalaliDate {
  jy: number;
  jm: number;
  jd: number;
}

export interface GregorianDate {
  gy: number;
  gm: number;
  gd: number;
}

export interface HijriDate {
  hy: number;
  hm: number;
  hd: number;
}

export interface HolidayItem {
  id: string;
  origin: HolidayOrigin;
  isOfficialHoliday: boolean;
  sportKind?: SportKind;
  titleFa: string;
  titleEn: string;
  descriptionFa?: string;
  descriptionEn?: string;
}

export interface CalendarEvent {
  id: string;
  dateIso: string; // YYYY-MM-DD Gregorian anchor
  title: string;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  category: EventCategory;
  notes?: string;
  reminderMinutes: number; // 0 = at time, 15, 30, 60, -1 = none
  createdAt: string;
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface DayRecord {
  dateIso: string;
  note: string;
  checklist: ChecklistItem[];
}

export interface CustomOccasion {
  id: string;
  titleFa: string;
  titleEn: string;
  calendarType: 'jalali' | 'gregorian';
  month: number;
  day: number;
  category: 'birthday' | 'anniversary' | 'memorial' | 'custom';
}

export type WeatherCondition =
  | 'clear-day'
  | 'clear-night'
  | 'partly-cloudy'
  | 'cloudy'
  | 'rain'
  | 'thunderstorm'
  | 'snow'
  | 'mist';

export interface WeatherData {
  cityFa: string;
  cityEn: string;
  tempC: number;
  condition: WeatherCondition;
  windKmh: number;
  humidity: number;
  updatedAt: string;
  isCached?: boolean;
}

export interface CityPreset {
  id: string;
  nameFa: string;
  nameEn: string;
  lat: number;
  lon: number;
  timezone: string;
}

export interface AppSettings {
  language: Language;
  baseTheme: BaseThemeMode;
  dynamicThemesEnabled: boolean;
  dynamicThemeOverride: ActiveThemeId | null;
  dynamicThemeOverrideDate?: string | null;
  lockDynamicTheme: boolean;
  showGregorian: boolean;
  showHijri: boolean;
  hourFormat: '24' | '12';
  showSeconds: boolean;
  soundEnabled: boolean;
  soundVolume: number; // 0..1
  tempUnit: 'C' | 'F';
  weatherAutoDetect: boolean;
  weatherCityId: string;
  customWeatherCity?: CityPreset;
  holidayNotifyEve: boolean;
  holidayNotifyEveTime: string; // HH:mm
  holidayNotifyDay: boolean;
  holidayNotifyDayTime: string; // HH:mm
  holidayOriginsEnabled: {
    iranOfficial: boolean;
    iranReligious: boolean;
    iranCultural: boolean;
    usInternational: boolean;
    sportsEvents?: boolean;
  };
  focusMode: boolean;
  githubRepo: string; // e.g. amirfayas/Hengam
  autoCheckUpdates: boolean;
  weekStartsOnSaturday: boolean;
  defaultLightApplied?: boolean;
}

export interface HengamNotification {
  id: string;
  title: string;
  message: string;
  kind: 'holiday-eve' | 'holiday-day' | 'event' | 'update' | 'info' | 'warning';
  createdAt: number;
  durationMs: number;
  releaseNotes?: string;
}

export interface UpdateManifest {
  version: string;
  shellVersion?: number;
  releaseDate: string;
  downloadUrl: string;
  sha256?: string;
  bundleUrl?: string;
  bundleSha256?: string;
  notesFa?: string;
  notesEn?: string;
}

export interface UpdateProgress {
  stage: 'downloading' | 'done' | 'error';
  version: string;
  percent: number;
}

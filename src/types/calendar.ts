export type Language = 'fa' | 'en';
export type CalendarViewMode = 'month' | 'week' | 'day';
export type BaseThemeMode = 'light' | 'dark' | 'auto';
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
  | 'new-year'
  | 'world-cup'
  | 'olympics'
  | 'winter-olympics';
export type ActiveThemeId = 'light' | 'dark' | DynamicThemeId;

export type AnimationIntensity = 'full' | 'subtle' | 'off';
export type TypographyScale = 'comfortable' | 'compact' | 'editorial';
export type LayoutDensity = 'cozy' | 'compact';

export type EventCategory = 'work' | 'personal' | 'health' | 'finance' | 'occasion';
export type HolidayOrigin =
  | 'iran-official'
  | 'iran-religious'
  | 'iran-cultural'
  | 'us-official'
  | 'international'
  | 'sports'
  | 'great-figure';

export type SportKind = 'world-cup' | 'olympics' | 'winter-olympics' | 'sports-day';

export type EventSymbolKind =
  | 'world-cup'
  | 'olympics'
  | 'winter-olympics'
  | 'sports-day'
  | 'christmas'
  | 'halloween'
  | 'nowruz'
  | 'yalda'
  | 'fire'
  | 'love'
  | 'great-figure'
  | 'holiday'
  | 'eid'
  | 'mourning'
  | 'reminder';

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

export interface ImperialDate {
  iy: number;
  im: number;
  id: number;
}

export interface GreatFigureEntry {
  id: string;
  calendar: 'jalali' | 'gregorian';
  month: number;
  day: number;
  nameFa: string;
  nameEn: string;
  titleFa: string;
  titleEn: string;
  eraFa: string;
  eraEn: string;
  summaryFa: string;
  summaryEn: string;
}

export interface HolidayItem {
  id: string;
  origin: HolidayOrigin;
  isOfficialHoliday: boolean;
  sportKind?: SportKind;
  symbol?: EventSymbolKind;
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

export interface EventWindowsConfig {
  holidaySeasonDays: number; // Days leading into Dec 25..Jan 5 window (default 36: Dec 1..Jan 5)
  nowruzDays: number; // Total days centered around Farvardin 1 (default 21: Esfand 25..Farvardin 15)
  yaldaDays: number; // Days around Azar 30 (default 5: Azar 28..Dey 2)
  halloweenDays: number; // Days around Oct 31 (default 10)
}

export interface AppSettings {
  language: Language;
  baseTheme: BaseThemeMode;
  dynamicThemesEnabled: boolean;
  dynamicThemeOverride: ActiveThemeId | null;
  dynamicThemeOverrideDate?: string | null;
  lockDynamicTheme: boolean;
  animationIntensity: AnimationIntensity;
  desktopIconAdaptation: boolean;
  typographyScale: TypographyScale;
  layoutDensity: LayoutDensity;
  showGregorian: boolean;
  showHijri: boolean;
  showImperial: boolean;
  showCornerWeather: boolean;
  hourFormat: '24' | '12';
  showSeconds: boolean;
  soundEnabled: boolean;
  soundVolume: number; // 0..1
  quietHoursEnabled: boolean;
  quietHoursStart: string; // HH:mm
  quietHoursEnd: string; // HH:mm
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
    sportsEvents: boolean;
    greatFigures: boolean;
    personalEvents: boolean;
  };
  eventWindows: EventWindowsConfig;
  smartQuickAddEnabled: boolean;
  restProtectionEnabled: boolean;
  restHoursStart: string; // HH:mm e.g. 22:00
  restHoursEnd: string; // HH:mm e.g. 07:30
  autoRescheduleSuggestions: boolean;
  focusMode: boolean;
  githubRepo: string; // e.g. amirfayas/Hengam
  autoCheckUpdates: boolean;
  weekStartsOnSaturday: boolean;
  autoBackupFrequency: BackupFrequency;
  lastAutoBackupAt?: string | null;
  defaultLightApplied?: boolean;
  v2DefaultsApplied?: boolean;
  v2ThemeWindowsApplied?: boolean;
  v2AutoThemeFixApplied?: boolean;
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
  etaSeconds?: number | null;
  downloadedBytes?: number;
  totalBytes?: number;
}

export interface RescheduleSuggestion {
  eventId: string;
  eventTitle: string;
  dateIso: string;
  suggestedStartTime: string;
  suggestedEndTime: string;
  reason: 'overlap' | 'rest-hours';
}

export type BackupFrequency = 'off' | 'hourly' | 'daily' | 'weekly';

export interface BackupSnapshotMeta {
  id: string;
  createdAt: string;
  appVersion: string;
  reason: 'auto' | 'manual' | 'pre-restore';
  eventCount: number;
  noteCount: number;
  occasionCount: number;
}


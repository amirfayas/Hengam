import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppSettings,
  CalendarEvent,
  CalendarViewMode,
  CustomOccasion,
  DayRecord,
  DynamicThemeId,
  HengamNotification,
  UpdateProgress,
  WeatherData,
} from './types/calendar';
import {
  addDaysIso,
  formatJalaliShort,
  getTodayIso,
  isoToJalali,
} from './utils/calendars';
import { getHolidaysForDate } from './data/holidays';
import {
  applyThemeToDom,
  DYNAMIC_THEME_CATALOG,
  resolveActiveTheme,
} from './utils/themes';
import { playMinimalSound } from './utils/sound';
import {
  CITY_PRESETS,
  detectCityFromTimezone,
  fetchWeatherForCity,
  formatTemperature,
  getCachedWeather,
} from './services/weather';
import { checkGithubUpdate, UpdateCheckResult } from './services/updater';
import {
  hasLocalPersistedState,
  HengamPersistedState,
  loadPersistedState,
  normalizePersistedState,
  savePersistedState,
} from './services/storage';
import { parseQuickAddText } from './utils/nlpParser';
import { analyzeSchedulingConflicts } from './utils/conflicts';
import {
  JALALI_MONTHS_EN,
  JALALI_MONTHS_FA,
  localizeDigits,
  TRANSLATIONS,
} from './i18n/translations';
import {
  CalendarDayIcon,
  CalendarMonthIcon,
  CalendarWeekIcon,
  CategoryIcon,
  ChevronIcon,
  ConverterArrowsIcon,
  HengamLogoMark,
  InfoIcon,
  LockIcon,
  MoonFocusIcon,
  MoonIcon,
  PlusIcon,
  SearchIcon,
  SettingsGearIcon,
  SunIcon,
  ThemeEmblemIcon,
  VolumeIcon,
  WeatherIcon,
} from './components/Icons';
import { CalendarGrid } from './components/CalendarGrid';
import { TodayHeroCard } from './components/TodayHeroCard';
import { DayDetailSidebar } from './components/DayDetailSidebar';
import { EventModal } from './components/EventModal';
import { SearchModal } from './components/SearchModal';
import { SettingsModal } from './components/SettingsModal';
import { AboutModal } from './components/AboutModal';
import { DateConverterModal } from './components/DateConverterModal';
import { NotificationCenter } from './components/NotificationCenter';
import { UpdateProgressBar } from './components/UpdateProgressBar';
import { FestiveAtmosphere } from './components/FestiveAtmosphere';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export default function App() {
  const initialState = useMemo(() => loadPersistedState(), []);

  const [settings, setSettings] = useState<AppSettings>(initialState.settings);
  const [events, setEvents] = useState<CalendarEvent[]>(initialState.events);
  const [dayRecords, setDayRecords] = useState<Record<string, DayRecord>>(initialState.dayRecords);
  const [customOccasions, setCustomOccasions] = useState<CustomOccasion[]>(
    initialState.customOccasions
  );
  const [notifiedKeys, setNotifiedKeys] = useState<Record<string, string>>(
    initialState.notifiedKeys
  );

  const detectedTimezone = useMemo(
    () => Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Tehran',
    []
  );

  const [now, setNow] = useState<Date>(() => new Date());
  const todayIso = useMemo(
    () => getTodayIso(detectedTimezone),
    // recalculate when date ticks over midnight
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [detectedTimezone, now.getDate(), now.getHours()]
  );

  const initialJalaliToday = useMemo(() => isoToJalali(todayIso), [todayIso]);
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [viewYear, setViewYear] = useState<number>(initialJalaliToday.jy);
  const [viewMonth, setViewMonth] = useState<number>(initialJalaliToday.jm);
  const [selectedIso, setSelectedIso] = useState<string>(todayIso);

  const [quickAddText, setQuickAddText] = useState('');
  const [weather, setWeather] = useState<WeatherData | null>(() => getCachedWeather());
  const [notifications, setNotifications] = useState<HengamNotification[]>([]);

  const [eventModalState, setEventModalState] = useState<{
    open: boolean;
    editing: CalendarEvent | null;
    defaultTime?: string;
  }>({ open: false, editing: null });
  const [searchOpen, setSearchOpen] = useState(false);
  const [converterOpen, setConverterOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [releaseNotesText, setReleaseNotesText] = useState<string | null>(null);
  const [updateProgress, setUpdateProgress] = useState<UpdateProgress | null>(null);
  const portableHydratedRef = useRef<boolean>(false);

  const lang = settings.language;
  const t = TRANSLATIONS[lang];

  // Hydrate portable desktop JSON state on launch (if moving Hengam.exe across PCs)
  useEffect(() => {
    let active = true;
    const desktopBridge = (window as unknown as {
      hengamDesktop?: {
        isDesktop?: boolean;
        loadPortableState?: () => Promise<Partial<HengamPersistedState> | null>;
      };
    }).hengamDesktop;

    if (!desktopBridge?.isDesktop || !desktopBridge.loadPortableState) {
      portableHydratedRef.current = true;
      return;
    }

    const hadLocal = hasLocalPersistedState();
    desktopBridge
      .loadPortableState()
      .then((portableData) => {
        if (!active || !portableData) return;
        const normalized = normalizePersistedState(portableData);
        const localEmpty =
          !hadLocal ||
          (events.length === 0 &&
            Object.keys(dayRecords).length === 0 &&
            customOccasions.length === 0);
        if (localEmpty) {
          setSettings(normalized.settings);
          setEvents(normalized.events);
          setDayRecords(normalized.dayRecords);
          setCustomOccasions(normalized.customOccasions);
          setNotifiedKeys(normalized.notifiedKeys);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) portableHydratedRef.current = true;
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist state changes
  useEffect(() => {
    if (!portableHydratedRef.current) return;
    savePersistedState({
      settings,
      events,
      dayRecords,
      customOccasions,
      notifiedKeys,
    });
  }, [settings, events, dayRecords, customOccasions, notifiedKeys]);

  // Sync HTML lang, dir, and title
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
    document.title = lang === 'fa' ? 'هنگام — تقویم هوشمند شمسی' : 'Hengam — Smart Persian Calendar';
  }, [lang]);

  // Resolve and apply Dynamic / Base Theme
  const { activeTheme, detectedDynamic, isUsingDynamic, isDarkResolved } = useMemo(
    () => resolveActiveTheme(settings, todayIso),
    [settings, todayIso]
  );

  useEffect(() => {
    applyThemeToDom(activeTheme, settings.baseTheme === 'dark');
  }, [activeTheme, settings.baseTheme]);

  // Live Clock Tick
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Keyboard shortcuts (Ctrl+K / Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setConverterOpen(false);
        setEventModalState({ open: false, editing: null });
        setSettingsOpen(false);
        setAboutOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const pushNotification = useCallback(
    (payload: Omit<HengamNotification, 'id' | 'createdAt' | 'durationMs'> & { durationMs?: number }) => {
      if (settings.focusMode && payload.kind !== 'update') {
        return;
      }
      const item: HengamNotification = {
        ...payload,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: Date.now(),
        durationMs: payload.durationMs ?? 6500,
      };
      setNotifications((prev) => [...prev.slice(-3), item]);
      playMinimalSound(
        payload.kind === 'update' ? 'update' : 'notify',
        settings.soundEnabled,
        settings.soundVolume,
        settings.focusMode
      );
    },
    [settings.focusMode, settings.soundEnabled, settings.soundVolume]
  );

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  // Background Weather Fetch (silent + offline cached)
  useEffect(() => {
    let active = true;
    const loadWeather = async () => {
      let targetCity =
        settings.customWeatherCity ||
        CITY_PRESETS.find((c) => c.id === settings.weatherCityId) ||
        detectCityFromTimezone(detectedTimezone);

      if (settings.weatherAutoDetect) {
        targetCity = detectCityFromTimezone(detectedTimezone);
      }

      const data = await fetchWeatherForCity(targetCity);
      if (active && data) {
        setWeather(data);
      }
    };

    loadWeather();
    const timer = window.setInterval(loadWeather, 25 * 60 * 1000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [
    detectedTimezone,
    settings.customWeatherCity,
    settings.weatherAutoDetect,
    settings.weatherCityId,
  ]);

  // Silent Background GitHub Update Check
  const runUpdateCheck = useCallback(async (): Promise<UpdateCheckResult> => {
    const res = await checkGithubUpdate(settings.githubRepo);
    const isDesktop = Boolean(
      (window as unknown as { hengamDesktop?: { isDesktop?: boolean } }).hengamDesktop?.isDesktop
    );
    if (!isDesktop && res.status === 'update-available' && res.manifest) {
      const notes =
        lang === 'fa'
          ? res.manifest.notesFa || res.manifest.notesEn
          : res.manifest.notesEn || res.manifest.notesFa;
      pushNotification({
        kind: 'update',
        title: `${t.updateCompletedTitle} (v${localizeDigits(res.manifest.version, lang)})`,
        message: t.updateCompletedBody,
        releaseNotes: notes,
        durationMs: 8000,
      });
    }
    return res;
  }, [lang, pushNotification, settings.githubRepo, t.updateCompletedBody, t.updateCompletedTitle]);

  useEffect(() => {
    if (!settings.autoCheckUpdates) return;
    const timer = window.setTimeout(() => {
      runUpdateCheck();
    }, 4500);
    const periodicTimer = window.setInterval(() => {
      runUpdateCheck();
    }, 30 * 60 * 1000);

    // Electron Portable IPC update completion & live download progress listeners
    const desktopBridge = (window as unknown as {
      hengamDesktop?: {
        onUpdateReady?: (cb: (manifest: { version: string; notesFa?: string; notesEn?: string }) => void) => () => void;
        onUpdateProgress?: (cb: (progress: UpdateProgress) => void) => () => void;
      };
    }).hengamDesktop;

    let clearProgressTimer: number | undefined;
    const unsubProgress = desktopBridge?.onUpdateProgress?.((progress) => {
      if (clearProgressTimer) {
        window.clearTimeout(clearProgressTimer);
        clearProgressTimer = undefined;
      }
      if (progress.stage === 'error') {
        setUpdateProgress(null);
        return;
      }
      setUpdateProgress(progress);
      if (progress.stage === 'done') {
        clearProgressTimer = window.setTimeout(() => {
          setUpdateProgress(null);
        }, 900);
      }
    });

    const unsub = desktopBridge?.onUpdateReady?.((manifest) => {
      const notes = lang === 'fa' ? manifest.notesFa || manifest.notesEn : manifest.notesEn || manifest.notesFa;
      pushNotification({
        kind: 'update',
        title: `${t.updateCompletedTitle} (v${localizeDigits(manifest.version, lang)})`,
        message: t.updateCompletedBody,
        releaseNotes: notes,
        durationMs: 9000,
      });
    });

    return () => {
      window.clearTimeout(timer);
      window.clearInterval(periodicTimer);
      if (clearProgressTimer) window.clearTimeout(clearProgressTimer);
      unsubProgress?.();
      unsub?.();
    };
  }, [lang, pushNotification, runUpdateCheck, settings.autoCheckUpdates, t.updateCompletedBody, t.updateCompletedTitle]);

  // Holiday Eve, Holiday Day, and Event Reminder Scheduler (30s interval, no 1s churn)
  useEffect(() => {
    const checkSchedule = () => {
      const current = new Date();
      const currentHHMM = `${pad2(current.getHours())}:${pad2(current.getMinutes())}`;
      const currentTotalMins = current.getHours() * 60 + current.getMinutes();

      // 1. Day-of Holiday Notification
      if (settings.holidayNotifyDay && currentHHMM >= settings.holidayNotifyDayTime) {
        const key = `hol-day-${todayIso}`;
        if (!notifiedKeys[key]) {
          const hols = getHolidaysForDate(todayIso, settings.holidayOriginsEnabled).filter(
            (h) => h.isOfficialHoliday || h.origin === 'iran-cultural' || h.origin === 'international'
          );
          if (hols.length > 0) {
            const titles = hols.map((h) => (lang === 'fa' ? h.titleFa : h.titleEn)).join(' · ');
            pushNotification({
              kind: 'holiday-day',
              title: t.dayNotificationTitle,
              message: titles,
              durationMs: 7500,
            });
            setNotifiedKeys((prev) => ({ ...prev, [key]: todayIso }));
          }
        }
      }

      // 2. Night-Before (Eve) Holiday Notification
      if (settings.holidayNotifyEve && currentHHMM >= settings.holidayNotifyEveTime) {
        const tomorrowIso = addDaysIso(todayIso, 1);
        const key = `hol-eve-${tomorrowIso}`;
        if (!notifiedKeys[key]) {
          const hols = getHolidaysForDate(tomorrowIso, settings.holidayOriginsEnabled).filter(
            (h) => h.isOfficialHoliday || h.id.includes('9-30') || h.id.includes('10-31')
          );
          if (hols.length > 0) {
            const titles = hols.map((h) => (lang === 'fa' ? h.titleFa : h.titleEn)).join(' · ');
            pushNotification({
              kind: 'holiday-eve',
              title: t.eveNotificationTitle,
              message: `${formatJalaliShort(tomorrowIso, lang)}: ${titles}`,
              durationMs: 7500,
            });
            setNotifiedKeys((prev) => ({ ...prev, [key]: todayIso }));
          }
        }
      }

      // 3. Personal Event Reminders
      for (const ev of events) {
        if (ev.dateIso !== todayIso || ev.reminderMinutes < 0) continue;
        const [eh, em] = ev.startTime.split(':').map(Number);
        const targetMins = eh * 60 + em - ev.reminderMinutes;
        if (Math.abs(currentTotalMins - targetMins) <= 1) {
          const key = `ev-${ev.id}-${todayIso}`;
          if (!notifiedKeys[key]) {
            pushNotification({
              kind: 'event',
              title: ev.title,
              message: `${localizeDigits(ev.startTime, lang)} · ${t.categories[ev.category]}`,
              durationMs: 7000,
            });
            setNotifiedKeys((prev) => ({ ...prev, [key]: todayIso }));
          }
        }
      }
    };

    checkSchedule();
    const timer = window.setInterval(checkSchedule, 30000);
    return () => window.clearInterval(timer);
  }, [
    events,
    lang,
    notifiedKeys,
    pushNotification,
    settings.holidayNotifyDay,
    settings.holidayNotifyDayTime,
    settings.holidayNotifyEve,
    settings.holidayNotifyEveTime,
    settings.holidayOriginsEnabled,
    t.categories,
    t.dayNotificationTitle,
    t.eveNotificationTitle,
    todayIso,
  ]);

  const updateSettings = (patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  };

  const isDarkThemeActive = isDarkResolved;

  const handleToggleLightDark = () => {
    const nextTheme = isDarkThemeActive ? 'light' : 'dark';
    const supportsDualMode =
      activeTheme in DYNAMIC_THEME_CATALOG &&
      Boolean(DYNAMIC_THEME_CATALOG[activeTheme as DynamicThemeId].supportsLightAndDark);

    if (supportsDualMode) {
      updateSettings({
        baseTheme: nextTheme,
      });
    } else {
      updateSettings({
        baseTheme: nextTheme,
        dynamicThemeOverride: detectedDynamic ? nextTheme : null,
        dynamicThemeOverrideDate: detectedDynamic ? todayIso : null,
      });
    }
    playMinimalSound('toggle', settings.soundEnabled, settings.soundVolume, settings.focusMode);
  };

  // Clock Formatting
  const formattedClock = useMemo(() => {
    let h = now.getHours();
    const m = pad2(now.getMinutes());
    const s = pad2(now.getSeconds());
    let suffix = '';
    if (settings.hourFormat === '12') {
      suffix = h >= 12 ? (lang === 'fa' ? ' ب.ظ' : ' PM') : lang === 'fa' ? ' ق.ظ' : ' AM';
      h = h % 12 || 12;
    }
    const base = settings.showSeconds ? `${pad2(h)}:${m}:${s}` : `${pad2(h)}:${m}`;
    return `${localizeDigits(base, lang)}${suffix}`;
  }, [lang, now, settings.hourFormat, settings.showSeconds]);

  // Month Navigation
  const navigatePeriod = (delta: number) => {
    playMinimalSound('nav', settings.soundEnabled, settings.soundVolume, settings.focusMode);
    if (viewMode === 'month') {
      let nextM = viewMonth + delta;
      let nextY = viewYear;
      if (nextM > 12) {
        nextM = 1;
        nextY += 1;
      } else if (nextM < 1) {
        nextM = 12;
        nextY -= 1;
      }
      setViewYear(nextY);
      setViewMonth(nextM);
    } else if (viewMode === 'week') {
      const nextIso = addDaysIso(selectedIso, delta * 7);
      setSelectedIso(nextIso);
      const j = isoToJalali(nextIso);
      setViewYear(j.jy);
      setViewMonth(j.jm);
    } else {
      const nextIso = addDaysIso(selectedIso, delta);
      setSelectedIso(nextIso);
      const j = isoToJalali(nextIso);
      setViewYear(j.jy);
      setViewMonth(j.jm);
    }
  };

  const jumpToDate = (iso: string) => {
    playMinimalSound('nav', settings.soundEnabled, settings.soundVolume, settings.focusMode);
    setSelectedIso(iso);
    const j = isoToJalali(iso);
    setViewYear(j.jy);
    setViewMonth(j.jm);
  };

  // Smart Quick-Add Live Parse Preview
  const parsedQuickAdd = useMemo(() => {
    if (!quickAddText.trim()) return null;
    const parsed = parseQuickAddText(quickAddText, todayIso);
    const conflict = analyzeSchedulingConflicts(
      { dateIso: parsed.dateIso, startTime: parsed.startTime, endTime: parsed.endTime },
      events,
      settings
    );
    return { parsed, conflict };
  }, [events, quickAddText, settings, todayIso]);

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsedQuickAdd || !quickAddText.trim()) return;
    const { parsed, conflict } = parsedQuickAdd;
    const newEvent: CalendarEvent = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: parsed.title,
      dateIso: parsed.dateIso,
      startTime: parsed.startTime,
      endTime: parsed.endTime,
      category: parsed.category,
      reminderMinutes: 15,
      createdAt: new Date().toISOString(),
    };
    setEvents((prev) => [...prev, newEvent]);
    setQuickAddText('');
    jumpToDate(parsed.dateIso);
    playMinimalSound('add', settings.soundEnabled, settings.soundVolume, settings.focusMode);

    if (conflict.overlappingEvents.length > 0) {
      pushNotification({
        kind: 'warning',
        title: t.conflictWarning,
        message: `${parsed.title} (${localizeDigits(parsed.startTime, lang)})`,
        durationMs: 5500,
      });
    }
  };

  const handleSaveEvent = (data: Omit<CalendarEvent, 'id' | 'createdAt'>, existingId?: string) => {
    if (existingId) {
      setEvents((prev) =>
        prev.map((ev) => (ev.id === existingId ? { ...ev, ...data } : ev))
      );
    } else {
      const created: CalendarEvent = {
        ...data,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      setEvents((prev) => [...prev, created]);
    }
    jumpToDate(data.dateIso);
    setEventModalState({ open: false, editing: null });
    playMinimalSound('add', settings.soundEnabled, settings.soundVolume, settings.focusMode);
  };

  const handleDeleteEvent = (id: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== id));
    playMinimalSound('toggle', settings.soundEnabled, settings.soundVolume, settings.focusMode);
  };

  const handleUpdateDayRecord = (dateIso: string, patch: Partial<DayRecord>) => {
    setDayRecords((prev) => {
      const existing = prev[dateIso] || { dateIso, note: '', checklist: [] };
      return {
        ...prev,
        [dateIso]: { ...existing, ...patch },
      };
    });
  };

  const handleAddCustomOccasion = (occ: Omit<CustomOccasion, 'id'>) => {
    setCustomOccasions((prev) => [
      ...prev,
      { ...occ, id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
    ]);
    playMinimalSound('add', settings.soundEnabled, settings.soundVolume, settings.focusMode);
  };

  const handleDeleteCustomOccasion = (id: string) => {
    setCustomOccasions((prev) => prev.filter((c) => c.id !== id));
  };

  const currentDayRecord: DayRecord = dayRecords[selectedIso] || {
    dateIso: selectedIso,
    note: '',
    checklist: [],
  };

  const triggerPreviewHolidayNotification = () => {
    const todayHols = getHolidaysForDate(todayIso, settings.holidayOriginsEnabled);
    const tomorrowIso = addDaysIso(todayIso, 1);
    const tomorrowHols = getHolidaysForDate(tomorrowIso, settings.holidayOriginsEnabled);
    const sampleTitle =
      todayHols[0]
        ? lang === 'fa'
          ? todayHols[0].titleFa
          : todayHols[0].titleEn
        : tomorrowHols[0]
        ? lang === 'fa'
          ? tomorrowHols[0].titleFa
          : tomorrowHols[0].titleEn
        : lang === 'fa'
        ? 'شب یلدا و تعطیلات پیش‌رو'
        : 'Christmas Day · Holiday Season';

    pushNotification({
      kind: 'holiday-eve',
      title: t.eveNotificationTitle,
      message: sampleTitle,
      durationMs: 7000,
    });
  };

  const monthHeading = `${
    lang === 'fa' ? JALALI_MONTHS_FA[viewMonth - 1] : JALALI_MONTHS_EN[viewMonth - 1]
  } ${localizeDigits(viewYear, lang)}`;

  return (
    <div className="relative flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Dynamic Seasonal & Occasion Visual Atmosphere */}
      <FestiveAtmosphere
        activeTheme={activeTheme}
        todayIso={todayIso}
        focusMode={settings.focusMode}
        isDark={isDarkResolved}
        language={lang}
      />

      {/* Clean 3-Zone Top Navigation Bar */}
      <header className="hengam-themed-header sticky top-0 z-30 border-b border-[var(--border-hairline)]">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 lg:gap-8 px-4 sm:px-6 py-3">
          {/* Zone 1: Brand Wordmark + Seasonal Emblem */}
          <div className="flex items-center gap-2.5 shrink-0">
            <HengamLogoMark className="w-7 h-7 text-[var(--text-primary)]" />
            <span className="text-lg font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0">
              {t.appName}
            </span>
            {activeTheme in DYNAMIC_THEME_CATALOG && (
              <span
                title={
                  lang === 'fa'
                    ? DYNAMIC_THEME_CATALOG[activeTheme as DynamicThemeId].titleFa
                    : DYNAMIC_THEME_CATALOG[activeTheme as DynamicThemeId].titleEn
                }
                className="hidden sm:inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent-primary)]"
              >
                <ThemeEmblemIcon theme={activeTheme} className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden xl:inline whitespace-nowrap">
                  {t.dynamicThemeNames[activeTheme as DynamicThemeId]}
                </span>
              </span>
            )}
          </div>

          {/* Zone 2: Clean Single-Line Navigation & View Links */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-[var(--text-secondary)]">
            <button
              type="button"
              onClick={() => setViewMode('month')}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                viewMode === 'month'
                  ? 'border-[var(--accent-primary)] text-[var(--text-primary)]'
                  : 'border-transparent hover:text-[var(--text-primary)]'
              }`}
            >
              <CalendarMonthIcon className="w-3.5 h-3.5" />
              <span>{t.monthView}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                viewMode === 'week'
                  ? 'border-[var(--accent-primary)] text-[var(--text-primary)]'
                  : 'border-transparent hover:text-[var(--text-primary)]'
              }`}
            >
              <CalendarWeekIcon className="w-3.5 h-3.5" />
              <span>{t.weekView}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('day')}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                viewMode === 'day'
                  ? 'border-[var(--accent-primary)] text-[var(--text-primary)]'
                  : 'border-transparent hover:text-[var(--text-primary)]'
              }`}
            >
              <CalendarDayIcon className="w-3.5 h-3.5" />
              <span>{t.dayView}</span>
            </button>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <SearchIcon className="w-3.5 h-3.5" />
              <span>{lang === 'fa' ? 'جستجو' : 'Search'}</span>
            </button>
            <button
              type="button"
              onClick={() => setConverterOpen(true)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ConverterArrowsIcon className="w-3.5 h-3.5" />
              <span>{t.dateConverter}</span>
            </button>
            <button
              type="button"
              onClick={() => setAboutOpen(true)}
              className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <InfoIcon className="w-3.5 h-3.5" />
              <span>{t.about}</span>
            </button>
          </nav>

          {/* Zone 3: Live Clock + Minimal Weather + Theme Toggle + Primary Action */}
          <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
            <div className="flex items-center gap-2.5 text-xs text-[var(--text-secondary)] whitespace-nowrap">
              <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                {formattedClock}
              </span>
              {weather && (
                <>
                  <span className="hidden sm:inline text-[var(--border-strong)]" aria-hidden="true">
                    ·
                  </span>
                  <span
                    className="hidden sm:inline-flex items-center gap-1.5 tabular-nums"
                    title={lang === 'fa' ? weather.cityFa : weather.cityEn}
                  >
                    <WeatherIcon condition={weather.condition} className="w-4 h-4 text-[var(--accent-primary)]" />
                    <span className="font-medium text-[var(--text-primary)]">
                      {localizeDigits(formatTemperature(weather.tempC, settings.tempUnit), lang)}°
                      {settings.tempUnit}
                    </span>
                    <span className="hidden xl:inline text-[var(--text-muted)]">
                      {t.weatherConditions[weather.condition]}
                    </span>
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={handleToggleLightDark}
              aria-label={isDarkThemeActive ? t.switchToLight : t.switchToDark}
              title={isDarkThemeActive ? t.switchToLight : t.switchToDark}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0"
            >
              {isDarkThemeActive ? (
                <SunIcon className="w-4 h-4 text-amber-400" />
              ) : (
                <MoonIcon className="w-4 h-4 text-[var(--text-primary)]" />
              )}
              <span className="hidden lg:inline">
                {isDarkThemeActive ? t.lightModeLabel : t.darkModeLabel}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label={t.settings}
              className="rounded-lg p-2 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <SettingsGearIcon className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setEventModalState({ open: true, editing: null })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 sm:px-4 py-2 text-xs font-medium text-[var(--accent-contrast)] whitespace-nowrap shrink-0 transition-opacity hover:opacity-90"
            >
              <PlusIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.addEvent}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="relative z-20 mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-4 px-4 sm:px-6 py-4">
        {/* Workspace Toolbar: Period Navigation, Dynamic Theme Control, Quick Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hengam-themed-panel flex items-center rounded-lg border border-[var(--border-hairline)] p-0.5">
              <button
                type="button"
                onClick={() => navigatePeriod(-1)}
                aria-label="Previous"
                className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                <ChevronIcon direction={lang === 'fa' ? 'right' : 'left'} className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => jumpToDate(todayIso)}
                className="px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] rounded-md whitespace-nowrap"
              >
                {t.today}
              </button>
              <button
                type="button"
                onClick={() => navigatePeriod(1)}
                aria-label="Next"
                className="rounded-md p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                <ChevronIcon direction={lang === 'fa' ? 'left' : 'right'} className="w-4 h-4" />
              </button>
            </div>

            <h1 className="text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
              {monthHeading}
            </h1>
          </div>

          {/* Mobile View Switcher + Quick Workspace Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Compact Mobile View Tabs */}
            <div className="flex md:hidden items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5 text-xs">
              {(['month', 'week', 'day'] as CalendarViewMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  className={`rounded-md px-2.5 py-1 font-medium ${
                    viewMode === mode
                      ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  {mode === 'month' ? t.monthView : mode === 'week' ? t.weekView : t.dayView}
                </button>
              ))}
            </div>

            {/* Dynamic Holiday Theme Status & Quick Revert/Lock */}
            {detectedDynamic && (
              <div className="hengam-themed-panel flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-2.5 py-1.5 text-xs">
                <ThemeEmblemIcon theme={detectedDynamic} className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline text-[var(--text-secondary)] whitespace-nowrap">
                  {isUsingDynamic
                    ? lang === 'fa'
                      ? DYNAMIC_THEME_CATALOG[detectedDynamic].titleFa
                      : DYNAMIC_THEME_CATALOG[detectedDynamic].titleEn
                    : t.baseThemes[settings.baseTheme]}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    updateSettings({
                      dynamicThemeOverride:
                        activeTheme === detectedDynamic ? settings.baseTheme : null,
                      dynamicThemeOverrideDate:
                        activeTheme === detectedDynamic ? todayIso : null,
                    })
                  }
                  className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline whitespace-nowrap"
                >
                  {activeTheme === detectedDynamic
                    ? lang === 'fa'
                      ? 'عادی'
                      : 'Normal'
                    : lang === 'fa'
                    ? 'تم مناسبت'
                    : 'Seasonal'}
                </button>
                <button
                  type="button"
                  onClick={() => updateSettings({ lockDynamicTheme: !settings.lockDynamicTheme })}
                  title={t.lockDynamicThemeLabel}
                  className="rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <LockIcon locked={settings.lockDynamicTheme} className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Focus Mode Toggle */}
            <button
              type="button"
              onClick={() => {
                updateSettings({ focusMode: !settings.focusMode });
                playMinimalSound('toggle', settings.soundEnabled, settings.soundVolume, false);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                settings.focusMode
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                  : 'hengam-themed-panel border-[var(--border-hairline)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <MoonFocusIcon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {settings.focusMode ? t.focusModeActive : t.focusMode}
              </span>
            </button>

            {/* Mute Toggle */}
            <button
              type="button"
              onClick={() => updateSettings({ soundEnabled: !settings.soundEnabled })}
              aria-label={t.soundEnabledLabel}
              className="hengam-themed-panel rounded-lg border border-[var(--border-hairline)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <VolumeIcon muted={!settings.soundEnabled} className="w-4 h-4" />
            </button>

            {/* Quick Language Switch */}
            <button
              type="button"
              onClick={() => {
                updateSettings({ language: lang === 'fa' ? 'en' : 'fa' });
                playMinimalSound('toggle', settings.soundEnabled, settings.soundVolume, settings.focusMode);
              }}
              className="hengam-themed-panel rounded-lg border border-[var(--border-hairline)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              {lang === 'fa' ? 'EN' : 'فا'}
            </button>

            {/* Mobile Search, Converter & About shortcuts */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label={t.searchPlaceholder}
              className="md:hidden hengam-themed-panel rounded-lg border border-[var(--border-hairline)] p-1.5 text-[var(--text-secondary)]"
            >
              <SearchIcon className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setConverterOpen(true)}
              aria-label={t.dateConverter}
              className="md:hidden hengam-themed-panel rounded-lg border border-[var(--border-hairline)] p-1.5 text-[var(--text-secondary)]"
            >
              <ConverterArrowsIcon className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setAboutOpen(true)}
              aria-label={t.about}
              className="md:hidden hengam-themed-panel rounded-lg border border-[var(--border-hairline)] p-1.5 text-[var(--text-secondary)]"
            >
              <InfoIcon className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Smart Natural-Language Quick-Add Bar */}
        <div className="hengam-themed-panel rounded-xl border border-[var(--border-hairline)] px-3.5 py-2.5">
          <form onSubmit={handleQuickAddSubmit} className="flex items-center gap-2.5">
            <PlusIcon className="w-4 h-4 shrink-0 text-[var(--accent-primary)]" />
            <input
              type="text"
              dir="auto"
              value={quickAddText}
              onChange={(e) => setQuickAddText(e.target.value)}
              placeholder={t.quickAddPlaceholder}
              className="min-w-0 flex-1 bg-transparent text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
            {quickAddText.trim() && (
              <button
                type="submit"
                className="rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-medium text-[var(--accent-contrast)] whitespace-nowrap shrink-0"
              >
                {t.save}
              </button>
            )}
          </form>

          {parsedQuickAdd && (
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-[var(--border-hairline)] pt-2 text-[11px] text-[var(--text-secondary)]">
              <span className="text-[var(--text-muted)]">{t.detectedPreview}</span>
              <span className="font-semibold text-[var(--text-primary)]" dir="auto">
                {parsedQuickAdd.parsed.title}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {formatJalaliShort(parsedQuickAdd.parsed.dateIso, lang)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {localizeDigits(parsedQuickAdd.parsed.startTime, lang)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <CategoryIcon category={parsedQuickAdd.parsed.category} className="w-3 h-3" />
                {t.categories[parsedQuickAdd.parsed.category]}
              </span>
              {parsedQuickAdd.conflict.overlappingEvents.length > 0 && (
                <span className="text-[var(--observance-text)] font-medium">
                  · {t.conflictWarning}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Main Responsive Workspace Split: Hero Square + Calendar Grid + Day Detail Rail */}
        <div className="flex flex-1 flex-col lg:flex-row items-stretch gap-4">
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            <TodayHeroCard
              todayIso={todayIso}
              selectedIso={selectedIso}
              events={events}
              dayRecord={dayRecords[todayIso]}
              weather={weather}
              settings={settings}
              activeTheme={activeTheme}
              onSelectToday={() => jumpToDate(todayIso)}
              onAddEventForToday={() => {
                jumpToDate(todayIso);
                setEventModalState({ open: true, editing: null });
              }}
            />

            <CalendarGrid
              viewMode={viewMode}
              viewYear={viewYear}
              viewMonth={viewMonth}
              selectedIso={selectedIso}
              todayIso={todayIso}
              events={events}
              customOccasions={customOccasions}
              settings={settings}
              activeTheme={activeTheme}
              onSelectDate={jumpToDate}
              onQuickCreateAtHour={(iso, hour) => {
                setSelectedIso(iso);
                setEventModalState({
                  open: true,
                  editing: null,
                  defaultTime: `${pad2(hour)}:00`,
                });
              }}
              onEditEvent={(ev) => setEventModalState({ open: true, editing: ev })}
            />
          </div>

          <DayDetailSidebar
            selectedIso={selectedIso}
            todayIso={todayIso}
            events={events}
            dayRecord={currentDayRecord}
            customOccasions={customOccasions}
            settings={settings}
            activeTheme={activeTheme}
            onAddEventClick={() => setEventModalState({ open: true, editing: null })}
            onEditEvent={(ev) => setEventModalState({ open: true, editing: ev })}
            onDeleteEvent={handleDeleteEvent}
            onUpdateDayRecord={handleUpdateDayRecord}
            onAddCustomOccasion={handleAddCustomOccasion}
            onDeleteCustomOccasion={handleDeleteCustomOccasion}
            onSelectDate={jumpToDate}
            onOpenConverter={() => setConverterOpen(true)}
          />
        </div>
      </main>

      {/* Modals */}
      {eventModalState.open && (
        <EventModal
          initialEvent={eventModalState.editing}
          defaultDateIso={selectedIso}
          defaultStartTime={eventModalState.defaultTime}
          existingEvents={events}
          settings={settings}
          onSave={handleSaveEvent}
          onClose={() => setEventModalState({ open: false, editing: null })}
        />
      )}

      {searchOpen && (
        <SearchModal
          viewYear={viewYear}
          events={events}
          dayRecords={dayRecords}
          settings={settings}
          onSelectDate={jumpToDate}
          onClose={() => setSearchOpen(false)}
        />
      )}

      {converterOpen && (
        <DateConverterModal
          initialIso={selectedIso}
          todayIso={todayIso}
          language={lang}
          onJumpToDate={jumpToDate}
          onClose={() => setConverterOpen(false)}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          detectedDynamic={detectedDynamic}
          activeTheme={activeTheme}
          todayIso={todayIso}
          detectedTimezone={detectedTimezone}
          onUpdateSettings={updateSettings}
          onTestHolidayNotification={triggerPreviewHolidayNotification}
          onPlaySampleSound={() =>
            playMinimalSound('add', settings.soundEnabled, settings.soundVolume, false)
          }
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {aboutOpen && (
        <AboutModal
          language={lang}
          releaseNotesModalText={releaseNotesText}
          onClose={() => {
            setAboutOpen(false);
            setReleaseNotesText(null);
          }}
        />
      )}

      {/* Subtle Unobtrusive Update Download Progress Bar */}
      <UpdateProgressBar progress={updateProgress} language={lang} />

      {/* Smooth Hover-to-Pause Fade-out Notifications */}
      <NotificationCenter
        notifications={notifications}
        language={lang}
        onDismiss={dismissNotification}
        onOpenReleaseNotes={(notes) => {
          setReleaseNotesText(notes);
          setAboutOpen(true);
        }}
      />
    </div>
  );
}

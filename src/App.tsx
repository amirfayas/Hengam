import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppSettings,
  CalendarEvent,
  CalendarViewMode,
  CustomOccasion,
  DayRecord,
  DynamicThemeId,
  HengamNotification,
  RescheduleSuggestion,
  UpdateManifest,
  UpdateProgress,
  WeatherData,
} from './types/calendar';
import {
  addDaysIso,
  formatJalaliFull,
  formatJalaliShort,
  getTodayIso,
  isoToJalali,
} from './utils/calendars';
import { getHolidaysForDate } from './data/holidays';
import {
  applyThemeToDom,
  DYNAMIC_THEME_CATALOG,
  resolveActiveTheme,
  resolvePreferredBaseDark,
} from './utils/themes';
import { playMinimalSound } from './utils/sound';
import {
  CITY_PRESETS,
  detectCityFromTimezone,
  fetchWeatherForCity,
  getCachedWeather,
} from './services/weather';
import { getEffectiveAppVersion, UpdateCheckResult } from './services/updater';
import {
  hasLocalPersistedState,
  HengamPersistedState,
  loadPersistedState,
  normalizePersistedState,
  savePersistedState,
} from './services/storage';
import {
  createBackupSnapshot,
  isBackupDue,
  LocalBackupSnapshot,
  saveBackupSnapshot,
} from './services/backup';
import { parseQuickAddText } from './utils/nlpParser';
import {
  analyzeSchedulingConflicts,
  isClockInQuietHours,
  suggestRescheduleAlternatives,
} from './utils/conflicts';
import {
  applyDesktopThemeIcon,
  checkUpdatesForPlatform,
  restartApplication,
  sendPlatformNotification,
} from './adapters/platform';
import { localizeDigits, TRANSLATIONS } from './i18n/translations';
import {
  CalendarDayIcon,
  CalendarMonthIcon,
  CalendarWeekIcon,
  CategoryIcon,
  PlusIcon,
  ThemeEmblemIcon,
  TimeTravelIcon,
} from './components/Icons';
import { TopBar } from './components/TopBar';
import { HamburgerMenu } from './components/HamburgerMenu';
import { CalendarGrid } from './components/CalendarGrid';
import { TodayHeroCard } from './components/TodayHeroCard';
import { DayLeafPopover } from './components/DayLeafPopover';
import { DayDetailSidebar } from './components/DayDetailSidebar';
import { EventModal } from './components/EventModal';
import { SearchModal } from './components/SearchModal';
import { SettingsModal, SettingsTab } from './components/SettingsModal';
import { AboutModal } from './components/AboutModal';
import { DateConverterModal } from './components/DateConverterModal';
import { TimeTravelModal } from './components/TimeTravelModal';
import { NotificationCenter } from './components/NotificationCenter';
import { RestartUpdateModal } from './components/RestartUpdateModal';
import { SupportModal } from './components/SupportModal';
import { FeedbackModal } from './components/FeedbackModal';
import { FestiveAtmosphere } from './components/FestiveAtmosphere';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function getClockPartsInTimeZone(
  date: Date,
  timeZone: string
): { hour: number; minute: number; second: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(date);
    const hour = Number(parts.find((p) => p.type === 'hour')?.value);
    const minute = Number(parts.find((p) => p.type === 'minute')?.value);
    const second = Number(parts.find((p) => p.type === 'second')?.value);
    if (Number.isFinite(hour) && Number.isFinite(minute) && Number.isFinite(second)) {
      return { hour: hour % 24, minute, second };
    }
  } catch {
    // fallback below
  }
  return {
    hour: date.getHours(),
    minute: date.getMinutes(),
    second: date.getSeconds(),
  };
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

  const selectedWeatherCity = useMemo(() => {
    if (settings.weatherAutoDetect) {
      return detectCityFromTimezone(detectedTimezone);
    }
    return (
      settings.customWeatherCity ||
      CITY_PRESETS.find((c) => c.id === settings.weatherCityId) ||
      detectCityFromTimezone(detectedTimezone)
    );
  }, [
    detectedTimezone,
    settings.customWeatherCity,
    settings.weatherAutoDetect,
    settings.weatherCityId,
  ]);

  const activeTimezone = selectedWeatherCity.timezone || detectedTimezone;

  const [now, setNow] = useState<Date>(() => new Date());
  const nowMinuteBucket = Math.floor(now.getTime() / 60000);
  const todayIso = useMemo(
    () => getTodayIso(activeTimezone),
    // recalculate across minute boundaries for half-hour / foreign timezones
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeTimezone, nowMinuteBucket]
  );

  const initialJalaliToday = useMemo(() => isoToJalali(todayIso), [todayIso]);
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [viewYear, setViewYear] = useState<number>(initialJalaliToday.jy);
  const [viewMonth, setViewMonth] = useState<number>(initialJalaliToday.jm);
  const [selectedIso, setSelectedIso] = useState<string>(todayIso);
  const [dayPopoverIso, setDayPopoverIso] = useState<string | null>(null);

  const [quickAddText, setQuickAddText] = useState('');
  const [weather, setWeather] = useState<WeatherData | null>(() =>
    getCachedWeather(selectedWeatherCity.id)
  );
  const [notifications, setNotifications] = useState<HengamNotification[]>([]);
  const [rescheduleSuggestions, setRescheduleSuggestions] = useState<RescheduleSuggestion[]>([]);

  const [menuOpen, setMenuOpen] = useState(false);
  const [eventModalState, setEventModalState] = useState<{
    open: boolean;
    editing: CalendarEvent | null;
    defaultTime?: string;
  }>({ open: false, editing: null });
  const [searchOpen, setSearchOpen] = useState(false);
  const [converterOpen, setConverterOpen] = useState(false);
  const [timeTravelOpen, setTimeTravelOpen] = useState(false);
  const [timeTravelActiveIso, setTimeTravelActiveIso] = useState<string | null>(null);
  const [settingsModalState, setSettingsModalState] = useState<{
    open: boolean;
    tab: SettingsTab;
  }>({ open: false, tab: 'general' });
  const [aboutOpen, setAboutOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [releaseNotesText, setReleaseNotesText] = useState<string | null>(null);
  const [updateProgress, setUpdateProgress] = useState<UpdateProgress | null>(null);
  const [readyUpdateManifest, setReadyUpdateManifest] = useState<UpdateManifest | null>(null);
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : false
  );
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

  const currentPersistedState: HengamPersistedState = useMemo(
    () => ({
      settings,
      events,
      dayRecords,
      customOccasions,
      notifiedKeys,
    }),
    [customOccasions, dayRecords, events, notifiedKeys, settings]
  );

  const latestStateRef = useRef<HengamPersistedState>(currentPersistedState);
  useEffect(() => {
    latestStateRef.current = currentPersistedState;
  }, [currentPersistedState]);

  // Persist state changes
  useEffect(() => {
    if (!portableHydratedRef.current) return;
    savePersistedState(currentPersistedState);
  }, [currentPersistedState]);

  // Silent periodic automatic local backup (zero popups or UI interruption)
  useEffect(() => {
    const runSilentBackupCheck = () => {
      if (!portableHydratedRef.current) return;
      const current = latestStateRef.current;
      if (!isBackupDue(current.settings.autoBackupFrequency, current.settings.lastAutoBackupAt)) {
        return;
      }
      const snap = createBackupSnapshot(current, 'auto', getEffectiveAppVersion());
      saveBackupSnapshot(snap);
      setSettings((prev) => ({
        ...prev,
        lastAutoBackupAt: snap.createdAt,
      }));
    };

    const initialTimer = window.setTimeout(runSilentBackupCheck, 6000);
    const intervalTimer = window.setInterval(runSilentBackupCheck, 15 * 60 * 1000);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalTimer);
    };
  }, [settings.autoBackupFrequency]);

  // Listen to system dark mode preference when baseTheme is 'auto'
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystemPrefersDark(mq.matches);
    onChange();
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  // Sync HTML lang, dir, and title (strictly "Hengam" on Desktop)
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'fa' ? 'rtl' : 'ltr';
    const isDesktop = Boolean(
      (window as unknown as { hengamDesktop?: { isDesktop?: boolean } }).hengamDesktop?.isDesktop
    );
    document.title = isDesktop
      ? 'Hengam'
      : lang === 'fa'
      ? 'هنگام — تقویم هوشمند زنده'
      : 'Hengam — Smart Living Calendar';
  }, [lang]);

  // Resolve and apply Dynamic / Blended / Base Theme + Windows Desktop Icon adaptation
  const { activeTheme, blendedTheme, detectedDynamic, isDarkResolved } = useMemo(
    () => {
      void systemPrefersDark;
      return resolveActiveTheme(settings, todayIso);
    },
    [settings, systemPrefersDark, todayIso]
  );

  useEffect(() => {
    const preferDark = resolvePreferredBaseDark(settings.baseTheme);
    applyThemeToDom(
      activeTheme,
      preferDark,
      settings.animationIntensity,
      settings.typographyScale,
      settings.layoutDensity,
      blendedTheme
    );
    applyDesktopThemeIcon(activeTheme, settings.desktopIconAdaptation);
  }, [
    activeTheme,
    blendedTheme,
    settings.animationIntensity,
    settings.baseTheme,
    settings.desktopIconAdaptation,
    settings.layoutDensity,
    settings.typographyScale,
    systemPrefersDark,
  ]);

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
        setMenuOpen(false);
        setSearchOpen(false);
        setConverterOpen(false);
        setTimeTravelOpen(false);
        setEventModalState({ open: false, editing: null });
        setSettingsModalState((prev) => ({ ...prev, open: false }));
        setAboutOpen(false);
        setSupportOpen(false);
        setFeedbackOpen(false);
        setReadyUpdateManifest(null);
        setDayPopoverIso(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const canPlaySound = useCallback(
    (kind: 'nav' | 'add' | 'toggle' | 'notify' | 'update', bypassQuiet = false) => {
      if (!bypassQuiet && isClockInQuietHours(new Date(), settings)) return;
      playMinimalSound(kind, settings.soundEnabled, settings.soundVolume, settings.focusMode);
    },
    [settings]
  );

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
      canPlaySound(payload.kind === 'update' ? 'update' : 'notify');
      if (payload.kind !== 'update') {
        sendPlatformNotification(payload.title, payload.message);
      }
    },
    [canPlaySound, settings.focusMode]
  );

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  // Background Weather Fetch (silent + per-city offline cached)
  useEffect(() => {
    let active = true;
    setWeather(getCachedWeather(selectedWeatherCity.id));
    const loadWeather = async () => {
      const data = await fetchWeatherForCity(selectedWeatherCity);
      if (active) {
        setWeather(data);
      }
    };

    loadWeather();
    const timer = window.setInterval(loadWeather, 25 * 60 * 1000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [selectedWeatherCity]);

  const canPlaySoundRef = useRef(canPlaySound);
  useEffect(() => {
    canPlaySoundRef.current = canPlaySound;
  }, [canPlaySound]);

  const lastUpdateCheckAtRef = useRef<number>(0);

  // Silent Background GitHub Update Check (zero intrusive error popups)
  const runUpdateCheck = useCallback(async (): Promise<UpdateCheckResult> => {
    lastUpdateCheckAtRef.current = Date.now();
    const res = await checkUpdatesForPlatform(settings.githubRepo);
    const isDesktop = Boolean(
      (window as unknown as { hengamDesktop?: { isDesktop?: boolean } }).hengamDesktop?.isDesktop
    );
    if (!isDesktop && res.status === 'update-available' && res.manifest) {
      setReadyUpdateManifest(res.manifest);
    }
    return res;
  }, [settings.githubRepo]);

  // Always listen for desktop update progress & ready events (both manual and automatic checks)
  useEffect(() => {
    const desktopBridge = (window as unknown as {
      hengamDesktop?: {
        onUpdateReady?: (cb: (manifest: UpdateManifest) => void) => () => void;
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

    const unsubReady = desktopBridge?.onUpdateReady?.((manifest) => {
      if (clearProgressTimer) {
        window.clearTimeout(clearProgressTimer);
        clearProgressTimer = undefined;
      }
      setUpdateProgress(null);
      setReadyUpdateManifest(manifest);
      canPlaySoundRef.current('update');
    });

    return () => {
      if (clearProgressTimer) window.clearTimeout(clearProgressTimer);
      unsubProgress?.();
      unsubReady?.();
    };
  }, []);

  useEffect(() => {
    if (!settings.autoCheckUpdates) return;

    const timer = window.setTimeout(() => {
      runUpdateCheck();
    }, 4500);
    const periodicTimer = window.setInterval(() => {
      runUpdateCheck();
    }, 30 * 60 * 1000);

    const handleOnline = () => {
      if (Date.now() - lastUpdateCheckAtRef.current >= 2 * 60 * 1000) {
        runUpdateCheck();
      }
    };
    const handleWakeOrFocus = () => {
      if (document.visibilityState === 'hidden') return;
      if (Date.now() - lastUpdateCheckAtRef.current >= 30 * 60 * 1000) {
        runUpdateCheck();
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('focus', handleWakeOrFocus);
    document.addEventListener('visibilitychange', handleWakeOrFocus);

    return () => {
      window.clearTimeout(timer);
      window.clearInterval(periodicTimer);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('focus', handleWakeOrFocus);
      document.removeEventListener('visibilitychange', handleWakeOrFocus);
    };
  }, [runUpdateCheck, settings.autoCheckUpdates]);

  // Holiday Eve, Holiday Day, and Event Reminder Scheduler
  useEffect(() => {
    const checkSchedule = () => {
      const clock = getClockPartsInTimeZone(new Date(), activeTimezone);
      const currentHHMM = `${pad2(clock.hour)}:${pad2(clock.minute)}`;
      const currentTotalMins = clock.hour * 60 + clock.minute;
      const tomorrowIso = addDaysIso(todayIso, 1);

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

      if (settings.holidayNotifyEve && currentHHMM >= settings.holidayNotifyEveTime) {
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

      for (const ev of events) {
        if (ev.reminderMinutes < 0) continue;
        const [eh, em] = ev.startTime.split(':').map(Number);
        if (!Number.isFinite(eh) || !Number.isFinite(em)) continue;
        const rawTargetMins = eh * 60 + em - ev.reminderMinutes;

        if (ev.dateIso === todayIso && rawTargetMins >= 0) {
          if (Math.abs(currentTotalMins - rawTargetMins) <= 1) {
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
        } else if (ev.dateIso === tomorrowIso && rawTargetMins < 0) {
          // Midnight-wrapping reminder (e.g., 00:15 event with 30m reminder fires at 23:45)
          const wrappedTargetMins = 1440 + rawTargetMins;
          if (Math.abs(currentTotalMins - wrappedTargetMins) <= 1) {
            const key = `ev-${ev.id}-${tomorrowIso}`;
            if (!notifiedKeys[key]) {
              pushNotification({
                kind: 'event',
                title: ev.title,
                message: `${formatJalaliShort(tomorrowIso, lang)} · ${localizeDigits(ev.startTime, lang)} · ${t.categories[ev.category]}`,
                durationMs: 7000,
              });
              setNotifiedKeys((prev) => ({ ...prev, [key]: todayIso }));
            }
          }
        }
      }
    };

    checkSchedule();
    const timer = window.setInterval(checkSchedule, 30000);
    return () => window.clearInterval(timer);
  }, [
    activeTimezone,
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
    updateSettings({
      baseTheme: nextTheme,
    });
    canPlaySound('toggle');
  };

  // Clock Formatting (honors active location city timezone)
  const formattedClock = useMemo(() => {
    const parts = getClockPartsInTimeZone(now, activeTimezone);
    let h = parts.hour;
    const m = pad2(parts.minute);
    const s = pad2(parts.second);
    let suffix = '';
    if (settings.hourFormat === '12') {
      suffix = h >= 12 ? (lang === 'fa' ? ' ب.ظ' : ' PM') : lang === 'fa' ? ' ق.ظ' : ' AM';
      h = h % 12 || 12;
    }
    const base = settings.showSeconds ? `${pad2(h)}:${m}:${s}` : `${pad2(h)}:${m}`;
    return `${localizeDigits(base, lang)}${suffix}`;
  }, [activeTimezone, lang, now, settings.hourFormat, settings.showSeconds]);

  // Period Navigation
  const navigatePeriod = (delta: number) => {
    canPlaySound('nav');
    setDayPopoverIso(null);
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
    canPlaySound('nav');
    setDayPopoverIso(null);
    setSelectedIso(iso);
    const j = isoToJalali(iso);
    setViewYear(j.jy);
    setViewMonth(j.jm);
  };

  const handleCalendarDayClick = (iso: string) => {
    const nextPopover = dayPopoverIso === iso ? null : iso;
    jumpToDate(iso);
    setDayPopoverIso(nextPopover);
  };

  // Smart Quick-Add Live Parse Preview (honors settings.smartQuickAddEnabled)
  const parsedQuickAdd = useMemo(() => {
    if (!quickAddText.trim()) return null;
    if (!settings.smartQuickAddEnabled) {
      const conflict = analyzeSchedulingConflicts(
        { dateIso: selectedIso, startTime: '10:00', endTime: '11:00' },
        events,
        settings
      );
      return {
        parsed: {
          title: quickAddText.trim(),
          dateIso: selectedIso,
          startTime: '10:00',
          endTime: '11:00',
          category: 'personal' as const,
        },
        conflict,
      };
    }
    const parsed = parseQuickAddText(quickAddText, todayIso);
    const conflict = analyzeSchedulingConflicts(
      { dateIso: parsed.dateIso, startTime: parsed.startTime, endTime: parsed.endTime },
      events,
      settings
    );
    return { parsed, conflict };
  }, [events, quickAddText, selectedIso, settings, todayIso]);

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
    const nextEvents = [...events, newEvent];
    setEvents(nextEvents);
    setQuickAddText('');
    jumpToDate(parsed.dateIso);
    canPlaySound('add');

    const suggestions = suggestRescheduleAlternatives(newEvent, nextEvents, settings);
    if (suggestions.length > 0) {
      setRescheduleSuggestions(suggestions);
    }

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
    let savedEvent: CalendarEvent;
    let nextEvents: CalendarEvent[];

    if (existingId) {
      const existing = events.find((e) => e.id === existingId);
      savedEvent = {
        ...(existing || { id: existingId, createdAt: new Date().toISOString() }),
        ...data,
      };
      nextEvents = events.map((ev) => (ev.id === existingId ? savedEvent : ev));
    } else {
      savedEvent = {
        ...data,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      nextEvents = [...events, savedEvent];
    }

    setEvents(nextEvents);
    jumpToDate(data.dateIso);
    setEventModalState({ open: false, editing: null });
    canPlaySound('add');

    const suggestions = suggestRescheduleAlternatives(savedEvent, nextEvents, settings);
    if (suggestions.length > 0) {
      setRescheduleSuggestions(suggestions);
    }
  };

  const handleDeleteEvent = (id: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== id));
    setRescheduleSuggestions((prev) => prev.filter((s) => s.eventId !== id));
    canPlaySound('toggle');
  };

  const handleApplyReschedule = (suggestion: RescheduleSuggestion) => {
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === suggestion.eventId
          ? {
              ...ev,
              startTime: suggestion.suggestedStartTime,
              endTime: suggestion.suggestedEndTime,
            }
          : ev
      )
    );
    setRescheduleSuggestions((prev) => prev.filter((s) => s.eventId !== suggestion.eventId));
    canPlaySound('add');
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
    canPlaySound('add');
  };

  const handleDeleteCustomOccasion = (id: string) => {
    setCustomOccasions((prev) => prev.filter((c) => c.id !== id));
  };

  const currentDayRecord: DayRecord = dayRecords[selectedIso] || {
    dateIso: selectedIso,
    note: '',
    checklist: [],
  };

  const handleRestoreFromBackup = (snapshot: LocalBackupSnapshot) => {
    const safetySnap = createBackupSnapshot(
      currentPersistedState,
      'pre-restore',
      getEffectiveAppVersion()
    );
    saveBackupSnapshot(safetySnap);

    const restored = normalizePersistedState(snapshot.state);
    setSettings({
      ...restored.settings,
      v2DefaultsApplied: true,
    });
    setEvents(restored.events);
    setDayRecords(restored.dayRecords);
    setCustomOccasions(restored.customOccasions);
    setNotifiedKeys(restored.notifiedKeys);
    setRescheduleSuggestions([]);
    canPlaySound('add');
    pushNotification({
      kind: 'event',
      title: t.backupTitle,
      message: t.restoreSuccessMsg,
      durationMs: 5000,
    });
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

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Dynamic Live Seasonal & Blended Occasion Atmosphere */}
      <FestiveAtmosphere
        activeTheme={activeTheme}
        blendedTheme={blendedTheme}
        todayIso={todayIso}
        focusMode={settings.focusMode}
        isDark={isDarkResolved}
        language={lang}
        animationIntensity={settings.animationIntensity}
      />

      {/* Clean Responsive Top Bar (Zero Horizontal Overflow) */}
      <TopBar
        viewMode={viewMode}
        viewYear={viewYear}
        viewMonth={viewMonth}
        todayIso={todayIso}
        selectedIso={selectedIso}
        isDark={isDarkThemeActive}
        settings={settings}
        activeTheme={activeTheme}
        blendedTheme={blendedTheme}
        weather={weather}
        formattedClock={formattedClock}
        menuOpen={menuOpen}
        updateProgress={updateProgress}
        onToggleMenu={() => setMenuOpen((v) => !v)}
        onNavigatePeriod={navigatePeriod}
        onJumpToday={() => {
          setTimeTravelActiveIso(null);
          jumpToDate(todayIso);
        }}
        onOpenTimeTravel={() => setTimeTravelOpen(true)}
        onToggleDarkLight={handleToggleLightDark}
        onToggleLanguage={() => {
          updateSettings({ language: lang === 'fa' ? 'en' : 'fa' });
          canPlaySound('toggle');
        }}
        onOpenSettings={() =>
          setSettingsModalState({
            open: true,
            tab: 'general',
          })
        }
        onOpenAddEvent={() => setEventModalState({ open: true, editing: null })}
      />

      {/* Reimagined Editorial Slide-over Drawer with Strictly Anchored Footer */}
      <HamburgerMenu
        open={menuOpen}
        todayIso={todayIso}
        viewMode={viewMode}
        settings={settings}
        activeTheme={activeTheme}
        blendedTheme={blendedTheme}
        onClose={() => setMenuOpen(false)}
        onSelectViewMode={(mode) => setViewMode(mode)}
        onOpenConverter={() => setConverterOpen(true)}
        onOpenTimeTravel={() => setTimeTravelOpen(true)}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenBackup={() =>
          setSettingsModalState({
            open: true,
            tab: 'backup',
          })
        }
        onOpenSupport={() => setSupportOpen(true)}
        updateProgress={updateProgress}
        onUpdateSettings={updateSettings}
        onTestHolidayNotification={triggerPreviewHolidayNotification}
        onCheckUpdates={runUpdateCheck}
        onUpdateReadyToRestart={(manifest) => setReadyUpdateManifest(manifest)}
      />

      {/* Main Content Workspace */}
      <main className="relative z-20 mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-4 px-3 sm:px-6 py-4">
        {/* Main Responsive Split: Left/Center Calendar Column + Right Day Detail Rail */}
        <div className="flex flex-1 flex-col lg:flex-row items-stretch gap-4">
          <div className="flex min-w-0 flex-1 flex-col gap-4">
            {/* Prominent Square Tear-Off Physical Paper Leaf "Today" Card at the Top */}
            <TodayHeroCard
              todayIso={todayIso}
              selectedIso={selectedIso}
              events={events}
              customOccasions={customOccasions}
              dayRecord={dayRecords[todayIso]}
              weather={weather}
              formattedClock={formattedClock}
              settings={settings}
              activeTheme={activeTheme}
              blendedTheme={blendedTheme}
              onSelectToday={() => jumpToDate(todayIso)}
              onAddEventForToday={() => {
                jumpToDate(todayIso);
                setEventModalState({ open: true, editing: null });
              }}
            />

            {/* Compact View Switch + Quiet Blended Theme Readout */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="hengam-themed-panel flex items-center rounded-xl border border-[var(--border-hairline)] p-0.5 text-xs">
                {
                  (
                    [
                      { mode: 'month', label: t.monthView, icon: CalendarMonthIcon },
                      { mode: 'week', label: t.weekView, icon: CalendarWeekIcon },
                      { mode: 'day', label: t.dayView, icon: CalendarDayIcon },
                    ] as const
                  ).map(({ mode, label, icon: Icon }) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => {
                        setViewMode(mode);
                        setDayPopoverIso(null);
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-colors ${
                        viewMode === mode
                          ? 'bg-[var(--accent-primary)] text-[var(--accent-contrast)] shadow-sm'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{label}</span>
                    </button>
                  ))
                }
              </div>

              {activeTheme in DYNAMIC_THEME_CATALOG && (
                <div className="flex items-center gap-1.5 px-1 text-xs font-medium text-[var(--text-secondary)]">
                  <ThemeEmblemIcon theme={activeTheme} className="w-3.5 h-3.5 shrink-0" />
                  {blendedTheme && (
                    <>
                      <span className="text-[10px] text-[var(--text-muted)]">×</span>
                      <ThemeEmblemIcon theme={blendedTheme} className="w-3.5 h-3.5 shrink-0" />
                    </>
                  )}
                  <span className="whitespace-nowrap">
                    {lang === 'fa'
                      ? DYNAMIC_THEME_CATALOG[activeTheme as DynamicThemeId].titleFa
                      : DYNAMIC_THEME_CATALOG[activeTheme as DynamicThemeId].titleEn}
                    {blendedTheme
                      ? ` × ${
                          lang === 'fa'
                            ? DYNAMIC_THEME_CATALOG[blendedTheme].titleFa
                            : DYNAMIC_THEME_CATALOG[blendedTheme].titleEn
                        }`
                      : ''}
                  </span>
                </div>
              )}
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
                  {parsedQuickAdd.conflict.restOverlap && (
                    <span className="text-[var(--observance-text)] font-medium">
                      · {t.restWarning}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Time Travel Active Snapshot Banner */}
            {timeTravelActiveIso && timeTravelActiveIso !== todayIso && (
              <div className="hengam-themed-panel flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--accent-primary)]/45 bg-[var(--accent-soft)]/50 px-3.5 py-2 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <TimeTravelIcon className="w-4 h-4 text-[var(--accent-primary)]" />
                  <span className="font-semibold text-[var(--text-primary)]">
                    {t.timeTravelBannerLabel}:
                  </span>
                  <span className="font-medium text-[var(--text-secondary)]">
                    {formatJalaliFull(timeTravelActiveIso, lang)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setTimeTravelOpen(true)}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)]"
                  >
                    {t.timeTravelTitle}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTimeTravelActiveIso(null);
                      jumpToDate(todayIso);
                    }}
                    className="rounded-lg bg-[var(--accent-primary)] px-3 py-1 font-semibold text-[var(--accent-contrast)] hover:opacity-90"
                  >
                    {t.timeTravelReturnToday}
                  </button>
                </div>
              </div>
            )}

            {/* Interactive Calendar Grid with Red Holidays & Cell Event Symbol Icons */}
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
              onSelectDate={handleCalendarDayClick}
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

            {/* Anchored Mini Paper-Leaf Card Directly Above Clicked Calendar Day */}
            {dayPopoverIso && viewMode !== 'day' && (
              <DayLeafPopover
                dateIso={dayPopoverIso}
                todayIso={todayIso}
                events={events}
                customOccasions={customOccasions}
                dayRecord={dayRecords[dayPopoverIso]}
                weather={weather}
                formattedClock={formattedClock}
                settings={settings}
                activeTheme={activeTheme}
                blendedTheme={blendedTheme}
                viewMode={viewMode}
                viewYear={viewYear}
                viewMonth={viewMonth}
                onClose={() => setDayPopoverIso(null)}
                onAddEventForDate={(iso) => {
                  setSelectedIso(iso);
                  setDayPopoverIso(null);
                  setEventModalState({ open: true, editing: null });
                }}
                onEditEvent={(ev) => {
                  setDayPopoverIso(null);
                  setEventModalState({ open: true, editing: ev });
                }}
              />
            )}
          </div>

          <DayDetailSidebar
            selectedIso={selectedIso}
            todayIso={todayIso}
            events={events}
            dayRecord={currentDayRecord}
            customOccasions={customOccasions}
            rescheduleSuggestions={rescheduleSuggestions}
            settings={settings}
            activeTheme={activeTheme}
            onAddEventClick={() => setEventModalState({ open: true, editing: null })}
            onEditEvent={(ev) => setEventModalState({ open: true, editing: ev })}
            onDeleteEvent={handleDeleteEvent}
            onUpdateDayRecord={handleUpdateDayRecord}
            onAddCustomOccasion={handleAddCustomOccasion}
            onDeleteCustomOccasion={handleDeleteCustomOccasion}
            onApplyReschedule={handleApplyReschedule}
            onDismissReschedule={(id) =>
              setRescheduleSuggestions((prev) => prev.filter((s) => s.eventId !== id))
            }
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

      {timeTravelOpen && (
        <TimeTravelModal
          initialIso={selectedIso}
          todayIso={todayIso}
          events={events}
          customOccasions={customOccasions}
          settings={settings}
          onActivateSnapshotInCalendar={(targetIso) => {
            setTimeTravelActiveIso(targetIso === todayIso ? null : targetIso);
            jumpToDate(targetIso);
          }}
          onReturnToToday={() => {
            setTimeTravelActiveIso(null);
            jumpToDate(todayIso);
          }}
          onClose={() => setTimeTravelOpen(false)}
        />
      )}

      {settingsModalState.open && (
        <SettingsModal
          settings={settings}
          currentState={currentPersistedState}
          detectedDynamic={detectedDynamic}
          activeTheme={activeTheme}
          todayIso={todayIso}
          detectedTimezone={activeTimezone}
          initialTab={settingsModalState.tab}
          onUpdateSettings={updateSettings}
          onRestoreState={handleRestoreFromBackup}
          onOpenConverter={() => setConverterOpen(true)}
          onTestHolidayNotification={triggerPreviewHolidayNotification}
          onPlaySampleSound={() => canPlaySound('add', true)}
          onOpenFeedback={() => {
            setSettingsModalState((prev) => ({ ...prev, open: false }));
            setFeedbackOpen(true);
          }}
          onClose={() => setSettingsModalState((prev) => ({ ...prev, open: false }))}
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

      {supportOpen && (
        <SupportModal language={lang} onClose={() => setSupportOpen(false)} />
      )}

      {feedbackOpen && (
        <FeedbackModal
          language={lang}
          activeTheme={activeTheme}
          onSubmittedSound={() => canPlaySound('add', true)}
          onClose={() => setFeedbackOpen(false)}
        />
      )}

      {/* Clean Restart App Prompt when a Silent Update is Ready */}
      {readyUpdateManifest && (
        <RestartUpdateModal
          manifest={readyUpdateManifest}
          language={lang}
          onRestartNow={() => {
            restartApplication().catch(() => {});
          }}
          onLater={() => setReadyUpdateManifest(null)}
        />
      )}

      {/* Smooth Hover-to-Pause Notifications */}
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

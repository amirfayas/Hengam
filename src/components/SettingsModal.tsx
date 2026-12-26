import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActiveThemeId,
  AnimationIntensity,
  AppSettings,
  BackupFrequency,
  BaseThemeMode,
  CityPreset,
  DynamicThemeId,
  Language,
  LayoutDensity,
  TypographyScale,
} from '../types/calendar';
import { DYNAMIC_THEME_CATALOG, isManualThemeOverrideActive } from '../utils/themes';
import { CITY_PRESETS, detectCityFromTimezone, searchCityGeocoding } from '../services/weather';
import { getEffectiveAppVersion } from '../services/updater';
import { HengamPersistedState } from '../services/storage';
import {
  createBackupSnapshot,
  listAllBackupSnapshots,
  LocalBackupSnapshot,
  parseAndValidateBackupFile,
  removeBackupSnapshot,
  saveBackupSnapshot,
  triggerBackupFileDownload,
} from '../services/backup';
import { localizeDigits, TRANSLATIONS } from '../i18n/translations';
import {
  BackupShieldIcon,
  BellIcon,
  CalendarMonthIcon,
  ChevronIcon,
  ClockIcon,
  CloseIcon,
  ConverterArrowsIcon,
  FeedbackChatIcon,
  HengamLogoMark,
  SettingsGearIcon,
  ThemeEmblemIcon,
  ThemePaletteIcon,
  TimeTravelIcon,
  TrashIcon,
} from './Icons';

const THEME_SWATCH_CLASSES: Record<DynamicThemeId, string> = {
  nowruz: 'bg-[#0F766E]',
  'chaharshanbe-suri': 'bg-[#F97316]',
  yalda: 'bg-[#E11D48]',
  'eid-celebration': 'bg-[#059669]',
  'mourning-ashura': 'bg-[#9F1239]',
  'iran-celebration': 'bg-[#2563EB]',
  'love-day': 'bg-[#DB2777]',
  'autumn-fest': 'bg-[#D97706]',
  'holiday-season': 'bg-[#C81E3A]',
  'new-year': 'bg-[#F59E0B]',
  'world-cup': 'bg-[#16A34A]',
  olympics: 'bg-[#0284C7]',
  'winter-olympics': 'bg-[#38BDF8]',
};

export type SettingsTab =
  | 'general'
  | 'calendars'
  | 'themes'
  | 'timeWeather'
  | 'smartScheduling'
  | 'notifications'
  | 'backup';

interface SettingsModalProps {
  settings: AppSettings;
  currentState: HengamPersistedState;
  detectedDynamic: DynamicThemeId | null;
  activeTheme: ActiveThemeId;
  todayIso: string;
  detectedTimezone: string;
  initialTab?: SettingsTab;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onRestoreState: (snapshot: LocalBackupSnapshot) => void;
  onOpenConverter: () => void;
  onTestHolidayNotification: () => void;
  onPlaySampleSound: () => void;
  onOpenFeedback: () => void;
  onClose: () => void;
}

interface SettingSwitchRowProps {
  label: string;
  hint?: string;
  checked: boolean;
  lang: Language;
  onToggle: (next: boolean) => void;
}

const SettingSwitchRow: React.FC<SettingSwitchRowProps> = ({
  label,
  hint,
  checked,
  lang,
  onToggle,
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onToggle(!checked)}
    className="flex w-full items-center justify-between gap-4 py-3 text-start transition-colors hover:text-[var(--text-primary)]"
  >
    <div className="min-w-0">
      <div className="text-xs font-medium text-[var(--text-primary)]">{label}</div>
      {hint && <div className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-muted)]">{hint}</div>}
    </div>
    <span
      aria-hidden="true"
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors duration-200 ${
        checked ? 'bg-[var(--accent-primary)]' : 'bg-[var(--border-strong)]'
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 rounded-full bg-[var(--bg-surface)] shadow-sm transition-transform duration-200 ${
          checked
            ? lang === 'fa'
              ? '-translate-x-[18px]'
              : 'translate-x-[18px]'
            : lang === 'fa'
            ? '-translate-x-1'
            : 'translate-x-1'
        }`}
      />
    </span>
  </button>
);

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  currentState,
  detectedDynamic,
  activeTheme,
  todayIso,
  detectedTimezone,
  initialTab = 'general',
  onUpdateSettings,
  onRestoreState,
  onOpenConverter,
  onTestHolidayNotification,
  onPlaySampleSound,
  onOpenFeedback,
  onClose,
}) => {
  const lang = settings.language;
  const t = TRANSLATIONS[lang];
  const displayVersion = getEffectiveAppVersion();

  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [cityQuery, setCityQuery] = useState('');
  const [cityResults, setCityResults] = useState<CityPreset[]>([]);
  const [searchingCity, setSearchingCity] = useState(false);
  const [citySearchAttempted, setCitySearchAttempted] = useState(false);

  const [snapshots, setSnapshots] = useState<LocalBackupSnapshot[]>([]);
  const [loadingSnapshots, setLoadingSnapshots] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<LocalBackupSnapshot | null>(null);
  const [restoreFeedback, setRestoreFeedback] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTab(initialTab);
    setMobileNavOpen(false);
  }, [initialTab]);

  const refreshSnapshots = useCallback(async () => {
    setLoadingSnapshots(true);
    try {
      const list = await listAllBackupSnapshots();
      setSnapshots(list);
    } finally {
      setLoadingSnapshots(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'backup') {
      refreshSnapshots();
    }
  }, [refreshSnapshots, tab]);

  const sections: {
    id: SettingsTab;
    label: string;
    subtitle: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    {
      id: 'general',
      label: t.settingsSections.general,
      subtitle: t.settingsSubtitles.general,
      icon: SettingsGearIcon,
    },
    {
      id: 'calendars',
      label: t.settingsSections.calendars,
      subtitle: t.settingsSubtitles.calendars,
      icon: CalendarMonthIcon,
    },
    {
      id: 'themes',
      label: t.settingsSections.themes,
      subtitle: t.settingsSubtitles.themes,
      icon: ThemePaletteIcon,
    },
    {
      id: 'timeWeather',
      label: t.settingsSections.timeWeather,
      subtitle: t.settingsSubtitles.timeWeather,
      icon: ClockIcon,
    },
    {
      id: 'smartScheduling',
      label: t.settingsSections.smartScheduling,
      subtitle: t.settingsSubtitles.smartScheduling,
      icon: TimeTravelIcon,
    },
    {
      id: 'notifications',
      label: t.settingsSections.notifications,
      subtitle: t.settingsSubtitles.notifications,
      icon: BellIcon,
    },
    {
      id: 'backup',
      label: t.settingsSections.backup,
      subtitle: t.settingsSubtitles.backup,
      icon: BackupShieldIcon,
    },
  ];

  const activeSectionMeta = sections.find((s) => s.id === tab) || sections[0];
  const ActiveSectionIcon = activeSectionMeta.icon;

  const formatTimestamp = (isoStr: string | null | undefined): string => {
    if (!isoStr) return t.neverBackedUp;
    try {
      const d = new Date(isoStr);
      if (Number.isNaN(d.getTime())) return t.neverBackedUp;
      const formatted = new Intl.DateTimeFormat(lang === 'fa' ? 'fa-IR' : 'en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(d);
      return localizeDigits(formatted, lang);
    } catch {
      return localizeDigits(isoStr.slice(0, 16).replace('T', ' '), lang);
    }
  };

  const handleCreateManualBackup = async () => {
    setFileError(null);
    setRestoreFeedback(null);
    const snap = createBackupSnapshot(currentState, 'manual', displayVersion);
    saveBackupSnapshot(snap);
    onUpdateSettings({ lastAutoBackupAt: snap.createdAt });
    await refreshSnapshots();
  };

  const handleExportJsonBackup = () => {
    setFileError(null);
    const snap = createBackupSnapshot(currentState, 'manual', displayVersion);
    triggerBackupFileDownload(snap);
  };

  const handleUploadBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFileError(null);
    setRestoreFeedback(null);
    try {
      const text = await file.text();
      const validation = parseAndValidateBackupFile(text);
      if (!validation.valid || !validation.snapshot) {
        setFileError(t.invalidBackupFileError);
        return;
      }
      setPendingRestore(validation.snapshot);
    } catch {
      setFileError(t.invalidBackupFileError);
    }
  };

  const handleConfirmRestore = async () => {
    if (!pendingRestore) return;
    const target = pendingRestore;
    setPendingRestore(null);
    setFileError(null);
    onRestoreState(target);
    setRestoreFeedback(t.restoreSuccessMsg);
    window.setTimeout(() => {
      refreshSnapshots();
    }, 150);
  };

  const handleCitySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cityQuery.trim()) return;
    setSearchingCity(true);
    setCitySearchAttempted(false);
    try {
      const res = await searchCityGeocoding(cityQuery);
      setCityResults(res);
      setCitySearchAttempted(true);
    } finally {
      setSearchingCity(false);
    }
  };

  const themePreviewIds: DynamicThemeId[] = [
    'holiday-season',
    'new-year',
    'yalda',
    'nowruz',
    'chaharshanbe-suri',
    'world-cup',
    'olympics',
    'winter-olympics',
    'eid-celebration',
    'love-day',
    'autumn-fest',
    'iran-celebration',
    'mourning-ashura',
  ];

  const isDynamicActive = activeTheme in DYNAMIC_THEME_CATALOG;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-2.5 sm:p-5 backdrop-blur-[3px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.settings}
        onClick={(e) => e.stopPropagation()}
        className="hengam-themed-panel relative flex h-[min(88vh,690px)] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] shadow-2xl"
      >
        {/* Subtle Paper Grain */}
        <div className="hengam-paper-grain pointer-events-none absolute inset-0 z-0 opacity-45" />

        {/* Modal Header */}
        <header className="relative z-10 flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/55 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--bg-surface)] shadow-sm ring-1 ring-[var(--border-hairline)]">
              <SettingsGearIcon className="h-4 w-4 text-[var(--accent-primary)]" />
            </div>
            <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">{t.settings}</h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-8 w-8 items-center justify-center rounded-full text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </header>

        {/* Body: Always Vertical Navigation Rail + Detail Workspace */}
        <div className="relative z-10 flex min-h-0 flex-1 flex-col sm:flex-row">
          {/* Desktop Vertical Sidebar Navigation (Stacked Vertically Under Each Other) */}
          <aside
            aria-label={t.settingsAllSectionsLabel}
            className="hidden sm:flex sm:w-[244px] shrink-0 flex-col border-e border-[var(--border-hairline)] bg-[var(--bg-subtle)]/35 p-3"
          >
            <nav className="flex flex-1 flex-col gap-1 overflow-y-auto">
              {sections.map((item) => {
                const Icon = item.icon;
                const isSelected = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start text-xs transition-all ${
                      isSelected
                        ? 'bg-[var(--bg-surface)] font-semibold text-[var(--text-primary)] shadow-sm ring-1 ring-[var(--border-hairline)]'
                        : 'font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]/65 hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors ${
                        isSelected
                          ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                          : 'bg-[var(--bg-subtle)]/80 text-[var(--text-muted)] group-hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1 truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="mt-3 border-t border-[var(--border-hairline)] pt-3">
              <button
                type="button"
                onClick={onOpenFeedback}
                className="flex w-full items-center gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 px-3 py-2.5 text-start text-xs font-semibold text-[var(--text-primary)] transition-all hover:border-[var(--accent-primary)]/40 hover:bg-[var(--accent-soft)]"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                  <FeedbackChatIcon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1 truncate">{t.feedbackBtn}</span>
              </button>

              <div className="mt-2.5 flex items-center justify-between px-2 text-[11px] text-[var(--text-muted)]">
                <span>{t.appName}</span>
                <span className="font-mono-tabular font-semibold text-[var(--text-secondary)]">
                  v{localizeDigits(displayVersion, lang)}
                </span>
              </div>
            </div>
          </aside>

          {/* Mobile Vertical Expandable Section Menu (Zero Horizontal Strip) */}
          <div className="sm:hidden border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/40">
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-expanded={mobileNavOpen}
              className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-start text-xs"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent-primary)]">
                  <ActiveSectionIcon className="h-4 w-4" />
                </span>
                <span className="truncate font-semibold text-[var(--text-primary)]">
                  {activeSectionMeta.label}
                </span>
              </span>
              <span className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] shrink-0">
                <span>{t.settingsAllSectionsLabel}</span>
                <ChevronIcon
                  direction="down"
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    mobileNavOpen ? 'rotate-180' : ''
                  }`}
                />
              </span>
            </button>

            {mobileNavOpen && (
              <nav className="flex flex-col gap-1 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/75 p-2.5">
                {sections.map((item) => {
                  const Icon = item.icon;
                  const isSelected = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setTab(item.id);
                        setMobileNavOpen(false);
                      }}
                      className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-start text-xs transition-colors ${
                        isSelected
                          ? 'bg-[var(--accent-soft)] font-semibold text-[var(--text-primary)]'
                          : 'font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                      }`}
                    >
                      <Icon
                        className={`h-4 w-4 shrink-0 ${
                          isSelected ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            )}
          </div>

          {/* Right/Main Detail Pane */}
          <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6 text-xs">
            {/* Section Title Header */}
            <div className="mb-5 border-b border-[var(--border-hairline)] pb-3.5">
              <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                {activeSectionMeta.label}
              </h3>
              <p className="mt-0.5 text-[11.5px] text-[var(--text-muted)]">
                {activeSectionMeta.subtitle}
              </p>
            </div>

            {/* 1. General & Appearance */}
            {tab === 'general' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-medium text-[var(--text-primary)]">{t.languageLabel}</span>
                  <div className="flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1">
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({ language: 'fa' })}
                      className={`rounded-lg px-3.5 py-1.5 font-medium transition-all ${
                        lang === 'fa'
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      فارسی (RTL)
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateSettings({ language: 'en' })}
                      className={`rounded-lg px-3.5 py-1.5 font-medium transition-all ${
                        lang === 'en'
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      English (LTR)
                    </button>
                  </div>
                </div>

                <div className="border-t border-[var(--border-hairline)] pt-5">
                  <div className="mb-2.5 font-medium text-[var(--text-primary)]">
                    {t.baseThemeLabel}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {(['light', 'dark', 'auto'] as BaseThemeMode[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            baseTheme: mode,
                            dynamicThemeOverride:
                              mode === 'auto' ? null : settings.dynamicThemeOverride,
                          })
                        }
                        className={`rounded-xl border px-3 py-2.5 text-center font-medium transition-all ${
                          settings.baseTheme === mode
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)] shadow-sm'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]/50 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        {t.baseThemes[mode]}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[var(--border-hairline)] pt-5">
                  <div>
                    <label className="mb-1.5 block font-medium text-[var(--text-primary)]">
                      {t.typographyScaleLabel}
                    </label>
                    <select
                      value={settings.typographyScale}
                      onChange={(e) =>
                        onUpdateSettings({ typographyScale: e.target.value as TypographyScale })
                      }
                      className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
                    >
                      <option value="comfortable">{t.typographyScales.comfortable}</option>
                      <option value="compact">{t.typographyScales.compact}</option>
                      <option value="editorial">{t.typographyScales.editorial}</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block font-medium text-[var(--text-primary)]">
                      {t.layoutDensityLabel}
                    </label>
                    <select
                      value={settings.layoutDensity}
                      onChange={(e) =>
                        onUpdateSettings({ layoutDensity: e.target.value as LayoutDensity })
                      }
                      className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
                    >
                      <option value="cozy">{t.layoutDensities.cozy}</option>
                      <option value="compact">{t.layoutDensities.compact}</option>
                    </select>
                  </div>
                </div>

                <div className="border-t border-[var(--border-hairline)] pt-2">
                  <SettingSwitchRow
                    label={t.weekStartLabel}
                    checked={settings.weekStartsOnSaturday}
                    lang={lang}
                    onToggle={(next) => onUpdateSettings({ weekStartsOnSaturday: next })}
                  />
                </div>
              </div>
            )}

            {/* 2. Calendars, Observances & Converter */}
            {tab === 'calendars' && (
              <div className="space-y-6">
                <div className="divide-y divide-[var(--border-hairline)]">
                  <SettingSwitchRow
                    label={t.showImperialLabel}
                    checked={settings.showImperial}
                    lang={lang}
                    onToggle={(next) => onUpdateSettings({ showImperial: next })}
                  />
                  <SettingSwitchRow
                    label={t.showGregorianLabel}
                    checked={settings.showGregorian}
                    lang={lang}
                    onToggle={(next) => onUpdateSettings({ showGregorian: next })}
                  />
                  <SettingSwitchRow
                    label={t.showHijriLabel}
                    checked={settings.showHijri}
                    lang={lang}
                    onToggle={(next) => onUpdateSettings({ showHijri: next })}
                  />
                </div>

                <div className="border-t border-[var(--border-hairline)] pt-5">
                  <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    {t.holidaySourcesLabel}
                  </div>
                  <div className="divide-y divide-[var(--border-hairline)]/75">
                    {(
                      [
                        ['iranOfficial', t.originIranOfficial],
                        ['iranCultural', t.originIranCultural],
                        ['iranReligious', t.originIranReligious],
                        ['usInternational', t.originUsInternational],
                        ['sportsEvents', t.originSportsEvents],
                        ['greatFigures', t.originGreatFigures],
                        ['personalEvents', t.originPersonalEvents],
                      ] as const
                    ).map(([key, label]) => (
                      <SettingSwitchRow
                        key={key}
                        label={label}
                        checked={settings.holidayOriginsEnabled[key] !== false}
                        lang={lang}
                        onToggle={(next) =>
                          onUpdateSettings({
                            holidayOriginsEnabled: {
                              ...settings.holidayOriginsEnabled,
                              [key]: next,
                            },
                          })
                        }
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-3 border-t border-[var(--border-hairline)] pt-5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    {t.eventWindowsLabel}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                        {t.holidaySeasonWindowLabel}
                      </label>
                      <input
                        type="number"
                        min={3}
                        max={45}
                        value={settings.eventWindows.holidaySeasonDays}
                        onChange={(e) =>
                          onUpdateSettings({
                            eventWindows: {
                              ...settings.eventWindows,
                              holidaySeasonDays: Math.min(45, Math.max(3, Number(e.target.value) || 19)),
                            },
                          })
                        }
                        className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs tabular-nums focus:border-[var(--border-strong)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                        {t.nowruzWindowLabel}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={settings.eventWindows.nowruzDays}
                        onChange={(e) =>
                          onUpdateSettings({
                            eventWindows: {
                              ...settings.eventWindows,
                              nowruzDays: Math.min(30, Math.max(1, Number(e.target.value) || 14)),
                            },
                          })
                        }
                        className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs tabular-nums focus:border-[var(--border-strong)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                        {t.yaldaWindowLabel}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={settings.eventWindows.yaldaDays}
                        onChange={(e) =>
                          onUpdateSettings({
                            eventWindows: {
                              ...settings.eventWindows,
                              yaldaDays: Math.min(10, Math.max(1, Number(e.target.value) || 5)),
                            },
                          })
                        }
                        className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs tabular-nums focus:border-[var(--border-strong)] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                        {t.halloweenWindowLabel}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={settings.eventWindows.halloweenDays}
                        onChange={(e) =>
                          onUpdateSettings({
                            eventWindows: {
                              ...settings.eventWindows,
                              halloweenDays: Math.min(20, Math.max(1, Number(e.target.value) || 9)),
                            },
                          })
                        }
                        className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs tabular-nums focus:border-[var(--border-strong)] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="border-t border-[var(--border-hairline)] pt-5">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenConverter();
                    }}
                    className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 py-2 font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
                  >
                    <ConverterArrowsIcon className="h-4 w-4 text-[var(--accent-primary)]" />
                    <span>{t.dateConverter}</span>
                  </button>
                </div>
              </div>
            )}

            {/* 3. Live Themes & Desktop Icon */}
            {tab === 'themes' && (
              <div className="space-y-6">
                <div className="space-y-3">
                  <SettingSwitchRow
                    label={t.dynamicThemesEnabledLabel}
                    checked={settings.dynamicThemesEnabled}
                    lang={lang}
                    onToggle={(next) =>
                      onUpdateSettings({
                        dynamicThemesEnabled: next,
                        dynamicThemeOverride: null,
                        dynamicThemeOverrideDate: null,
                        lockDynamicTheme: false,
                      })
                    }
                  />

                  {isManualThemeOverrideActive(settings, todayIso) && (
                    <SettingSwitchRow
                      label={t.lockDynamicThemeLabel}
                      checked={Boolean(settings.lockDynamicTheme)}
                      lang={lang}
                      onToggle={(next) =>
                        onUpdateSettings({
                          lockDynamicTheme: next,
                          dynamicThemeOverrideDate: next ? settings.dynamicThemeOverrideDate ?? todayIso : todayIso,
                        })
                      }
                    />
                  )}

                  {detectedDynamic && (
                    <div className="rounded-xl bg-[var(--bg-subtle)]/75 px-4 py-3">
                      <div className="font-semibold text-[var(--text-primary)]">
                        {t.dynamicThemeActive}:{' '}
                        {lang === 'fa'
                          ? DYNAMIC_THEME_CATALOG[detectedDynamic].titleFa
                          : DYNAMIC_THEME_CATALOG[detectedDynamic].titleEn}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                        {lang === 'fa'
                          ? DYNAMIC_THEME_CATALOG[detectedDynamic].subtitleFa
                          : DYNAMIC_THEME_CATALOG[detectedDynamic].subtitleEn}
                      </div>
                    </div>
                  )}
                </div>

                <div className="space-y-3 border-t border-[var(--border-hairline)] pt-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[var(--text-primary)]">
                      {t.previewDynamicThemeLabel}
                    </span>
                    {isManualThemeOverrideActive(settings, todayIso) && (
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            dynamicThemeOverride: null,
                            dynamicThemeOverrideDate: null,
                            lockDynamicTheme: false,
                          })
                        }
                        className="text-[11px] font-semibold text-[var(--accent-primary)] hover:underline"
                      >
                        {t.autoThemeModeBtn}
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {/* Default Hengam Theme Tile */}
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          dynamicThemeOverride: 'light',
                          dynamicThemeOverrideDate: todayIso,
                        })
                      }
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-start transition-all ${
                        !isDynamicActive
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] shadow-sm'
                          : 'border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)]'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <HengamLogoMark className="h-4 w-4 shrink-0" />
                        <span className="truncate font-medium text-[var(--text-primary)]">
                          {t.defaultThemeLabel}
                        </span>
                      </div>
                      <span className="h-3 w-3 shrink-0 rounded-full bg-[var(--accent-primary)]" />
                    </button>

                    {themePreviewIds.map((id) => {
                      const meta = DYNAMIC_THEME_CATALOG[id];
                      const isActive = activeTheme === id;
                      const isClearingOverride =
                        isManualThemeOverrideActive(settings, todayIso) &&
                        settings.dynamicThemeOverride === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() =>
                            onUpdateSettings({
                              dynamicThemeOverride: isClearingOverride ? null : id,
                              dynamicThemeOverrideDate: isClearingOverride ? null : todayIso,
                              lockDynamicTheme: isClearingOverride
                                ? false
                                : settings.lockDynamicTheme,
                            })
                          }
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-start transition-all ${
                            isActive
                              ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] shadow-sm'
                              : 'border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)]'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <ThemeEmblemIcon theme={id} className="h-4 w-4 shrink-0" />
                            <span className="truncate font-medium text-[var(--text-primary)]">
                              {lang === 'fa' ? meta.titleFa : meta.titleEn}
                            </span>
                          </div>
                          <span
                            className={`h-3 w-3 shrink-0 rounded-full ${THEME_SWATCH_CLASSES[id]}`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-4 border-t border-[var(--border-hairline)] pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="font-medium text-[var(--text-primary)]">
                      {t.animationIntensityLabel}
                    </span>
                    <select
                      value={settings.animationIntensity}
                      onChange={(e) =>
                        onUpdateSettings({
                          animationIntensity: e.target.value as AnimationIntensity,
                        })
                      }
                      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
                    >
                      <option value="full">{t.animationIntensities.full}</option>
                      <option value="subtle">{t.animationIntensities.subtle}</option>
                      <option value="off">{t.animationIntensities.off}</option>
                    </select>
                  </div>

                  <div className="border-t border-[var(--border-hairline)]/75 pt-1">
                    <SettingSwitchRow
                      label={t.desktopIconAdaptationLabel}
                      hint={t.desktopIconAdaptationHint}
                      checked={settings.desktopIconAdaptation}
                      lang={lang}
                      onToggle={(next) => onUpdateSettings({ desktopIconAdaptation: next })}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* 4. Location, Time & Weather */}
            {tab === 'timeWeather' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between rounded-xl bg-[var(--bg-subtle)]/75 px-4 py-3">
                  <span className="text-[var(--text-secondary)]">{t.timezoneLabel}</span>
                  <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                    {detectedTimezone}
                  </span>
                </div>

                <div className="space-y-2 divide-y divide-[var(--border-hairline)]">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3">
                    <span className="font-medium text-[var(--text-primary)]">{t.hourFormatLabel}</span>
                    <div className="flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1">
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ hourFormat: '24' })}
                        className={`rounded-lg px-3.5 py-1 transition-all ${
                          settings.hourFormat === '24'
                            ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-medium shadow-sm'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {t.hour24}
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateSettings({ hourFormat: '12' })}
                        className={`rounded-lg px-3.5 py-1 transition-all ${
                          settings.hourFormat === '12'
                            ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-medium shadow-sm'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {t.hour12}
                      </button>
                    </div>
                  </div>

                  <SettingSwitchRow
                    label={t.showSecondsLabel}
                    checked={settings.showSeconds}
                    lang={lang}
                    onToggle={(next) => onUpdateSettings({ showSeconds: next })}
                  />

                  <SettingSwitchRow
                    label={t.showCornerWeatherLabel}
                    checked={settings.showCornerWeather}
                    lang={lang}
                    onToggle={(next) => onUpdateSettings({ showCornerWeather: next })}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3">
                    <span className="font-medium text-[var(--text-primary)]">{t.tempUnitLabel}</span>
                    <div className="flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1">
                      {(['C', 'F'] as const).map((unit) => (
                        <button
                          key={unit}
                          type="button"
                          onClick={() => onUpdateSettings({ tempUnit: unit })}
                          className={`rounded-lg px-3.5 py-1 transition-all ${
                            settings.tempUnit === unit
                              ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-medium shadow-sm'
                              : 'text-[var(--text-secondary)]'
                          }`}
                        >
                          °{unit}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-3 border-t border-[var(--border-hairline)] pt-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="font-medium text-[var(--text-primary)]">{t.weatherCityLabel}</span>
                    <div className="flex rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            weatherAutoDetect: true,
                            customWeatherCity: undefined,
                          })
                        }
                        className={`rounded-lg px-3 py-1 transition-all ${
                          settings.weatherAutoDetect
                            ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-medium shadow-sm'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {t.weatherModeAuto}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            weatherAutoDetect: false,
                          })
                        }
                        className={`rounded-lg px-3 py-1 transition-all ${
                          !settings.weatherAutoDetect
                            ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-medium shadow-sm'
                            : 'text-[var(--text-secondary)]'
                        }`}
                      >
                        {t.weatherModeManual}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/75 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="text-[var(--text-muted)]">{t.weatherManualCityHint}</span>
                      {settings.customWeatherCity && !settings.weatherAutoDetect && (
                        <span className="font-semibold text-[var(--accent-primary)]">
                          {t.weatherActiveCityLabel}:{' '}
                          {lang === 'fa'
                            ? settings.customWeatherCity.nameFa
                            : settings.customWeatherCity.nameEn}
                        </span>
                      )}
                    </div>

                    <select
                      value={
                        settings.weatherAutoDetect
                          ? detectCityFromTimezone(detectedTimezone).id
                          : settings.customWeatherCity?.id || settings.weatherCityId
                      }
                      onChange={(e) =>
                        onUpdateSettings({
                          weatherAutoDetect: false,
                          weatherCityId: e.target.value,
                          customWeatherCity: undefined,
                        })
                      }
                      className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
                    >
                      {settings.customWeatherCity &&
                        !CITY_PRESETS.some((c) => c.id === settings.customWeatherCity?.id) && (
                          <option value={settings.customWeatherCity.id}>
                            {lang === 'fa'
                              ? settings.customWeatherCity.nameFa
                              : settings.customWeatherCity.nameEn}
                          </option>
                        )}
                      {CITY_PRESETS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {lang === 'fa' ? c.nameFa : c.nameEn}
                        </option>
                      ))}
                    </select>

                    <form onSubmit={handleCitySearch} className="flex gap-2">
                      <input
                        type="text"
                        value={cityQuery}
                        onChange={(e) => {
                          setCityQuery(e.target.value);
                          if (citySearchAttempted) setCitySearchAttempted(false);
                        }}
                        placeholder={
                          lang === 'fa'
                            ? 'جستجوی نام هر شهر در جهان (مثلاً پاریس، شیراز، برلین)...'
                            : 'Search any city worldwide...'
                        }
                        className="min-w-0 flex-1 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--border-strong)] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={searchingCity}
                        className="rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-medium text-[var(--accent-contrast)] disabled:opacity-60 whitespace-nowrap"
                      >
                        {searchingCity ? '...' : lang === 'fa' ? 'جستجو' : 'Find'}
                      </button>
                    </form>

                    {cityResults.length > 0 && (
                      <div className="divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                        {cityResults.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => {
                              onUpdateSettings({
                                weatherAutoDetect: false,
                                customWeatherCity: c,
                                weatherCityId: c.id,
                              });
                              setCityResults([]);
                              setCityQuery('');
                              setCitySearchAttempted(false);
                            }}
                            className="flex w-full items-center justify-between px-3 py-2 text-start text-xs text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                          >
                            <span className="font-medium">{c.nameEn}</span>
                            <span className="text-[11px] font-mono-tabular text-[var(--text-muted)]">
                              {c.timezone}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {citySearchAttempted && cityResults.length === 0 && (
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {t.weatherSearchNoResults}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 5. Smart Scheduling */}
            {tab === 'smartScheduling' && (
              <div className="divide-y divide-[var(--border-hairline)]">
                <SettingSwitchRow
                  label={t.smartQuickAddLabel}
                  checked={settings.smartQuickAddEnabled}
                  lang={lang}
                  onToggle={(next) => onUpdateSettings({ smartQuickAddEnabled: next })}
                />

                <div className="py-1">
                  <SettingSwitchRow
                    label={t.restProtectionLabel}
                    checked={settings.restProtectionEnabled}
                    lang={lang}
                    onToggle={(next) => onUpdateSettings({ restProtectionEnabled: next })}
                  />

                  {settings.restProtectionEnabled && (
                    <div className="mb-3 grid grid-cols-2 gap-3 rounded-xl bg-[var(--bg-subtle)]/60 p-3.5">
                      <div>
                        <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                          {t.restHoursStartLabel}
                        </label>
                        <input
                          type="time"
                          value={settings.restHoursStart}
                          onChange={(e) => onUpdateSettings({ restHoursStart: e.target.value })}
                          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 tabular-nums focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                          {t.restHoursEndLabel}
                        </label>
                        <input
                          type="time"
                          value={settings.restHoursEnd}
                          onChange={(e) => onUpdateSettings({ restHoursEnd: e.target.value })}
                          className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 tabular-nums focus:outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>

                <SettingSwitchRow
                  label={t.autoRescheduleLabel}
                  checked={settings.autoRescheduleSuggestions}
                  lang={lang}
                  onToggle={(next) => onUpdateSettings({ autoRescheduleSuggestions: next })}
                />
              </div>
            )}

            {/* 6. Sound Effects & Notifications */}
            {tab === 'notifications' && (
              <div className="space-y-6">
                <div className="divide-y divide-[var(--border-hairline)]">
                  <div>
                    <SettingSwitchRow
                      label={t.soundEnabledLabel}
                      checked={settings.soundEnabled}
                      lang={lang}
                      onToggle={(next) => onUpdateSettings({ soundEnabled: next })}
                    />

                    {settings.soundEnabled && (
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[var(--bg-subtle)]/55 px-3.5 py-2.5">
                        <span className="text-[var(--text-secondary)]">{t.soundVolumeLabel}</span>
                        <div className="flex items-center gap-3">
                          <input
                            type="range"
                            min={0.1}
                            max={1}
                            step={0.05}
                            value={settings.soundVolume}
                            onChange={(e) =>
                              onUpdateSettings({ soundVolume: Number(e.target.value) })
                            }
                            className="w-32 accent-[var(--accent-primary)]"
                          />
                          <button
                            type="button"
                            onClick={onPlaySampleSound}
                            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1 text-[11px] font-medium hover:bg-[var(--bg-hover)]"
                          >
                            {lang === 'fa' ? 'تست صدا' : 'Test'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <SettingSwitchRow
                      label={t.quietHoursLabel}
                      checked={settings.quietHoursEnabled}
                      lang={lang}
                      onToggle={(next) => onUpdateSettings({ quietHoursEnabled: next })}
                    />

                    {settings.quietHoursEnabled && (
                      <div className="mb-3 grid grid-cols-2 gap-3 rounded-xl bg-[var(--bg-subtle)]/55 p-3.5">
                        <div>
                          <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                            {t.quietHoursStartLabel}
                          </label>
                          <input
                            type="time"
                            value={settings.quietHoursStart}
                            onChange={(e) => onUpdateSettings({ quietHoursStart: e.target.value })}
                            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 tabular-nums focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                            {t.quietHoursEndLabel}
                          </label>
                          <input
                            type="time"
                            value={settings.quietHoursEnd}
                            onChange={(e) => onUpdateSettings({ quietHoursEnd: e.target.value })}
                            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 tabular-nums focus:outline-none"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-3 border-t border-[var(--border-hairline)] pt-5">
                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <SettingSwitchRow
                        label={t.holidayEveNotifyLabel}
                        checked={settings.holidayNotifyEve}
                        lang={lang}
                        onToggle={(next) => onUpdateSettings({ holidayNotifyEve: next })}
                      />
                    </div>
                    <input
                      type="time"
                      disabled={!settings.holidayNotifyEve}
                      value={settings.holidayNotifyEveTime}
                      onChange={(e) => onUpdateSettings({ holidayNotifyEveTime: e.target.value })}
                      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs tabular-nums disabled:opacity-45"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <SettingSwitchRow
                        label={t.holidayDayNotifyLabel}
                        checked={settings.holidayNotifyDay}
                        lang={lang}
                        onToggle={(next) => onUpdateSettings({ holidayNotifyDay: next })}
                      />
                    </div>
                    <input
                      type="time"
                      disabled={!settings.holidayNotifyDay}
                      value={settings.holidayNotifyDayTime}
                      onChange={(e) => onUpdateSettings({ holidayNotifyDayTime: e.target.value })}
                      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs tabular-nums disabled:opacity-45"
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={onTestHolidayNotification}
                      className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
                    >
                      {t.testHolidayNotification}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 7. Backup & Restore */}
            {tab === 'backup' && (
              <div className="space-y-5">
                <div className="flex items-start gap-3 rounded-xl bg-[var(--bg-subtle)]/75 p-4">
                  <BackupShieldIcon className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-primary)]" />
                  <div>
                    <div className="font-semibold text-[var(--text-primary)]">{t.backupTitle}</div>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--text-muted)]">
                      {t.backupSubtitle}
                    </p>
                  </div>
                </div>

                {/* Frequency Selector */}
                <div className="space-y-2">
                  <div className="font-medium text-[var(--text-primary)]">
                    {t.backupFrequencyLabel}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(['off', 'hourly', 'daily', 'weekly'] as BackupFrequency[]).map((freq) => (
                      <button
                        key={freq}
                        type="button"
                        onClick={() => onUpdateSettings({ autoBackupFrequency: freq })}
                        className={`rounded-xl border px-3 py-2 text-center font-medium transition-all ${
                          settings.autoBackupFrequency === freq
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)] shadow-sm'
                            : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        {t.backupFrequencies[freq]}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Latest Backup Stamp */}
                <div className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-4 py-3">
                  <span className="text-[var(--text-secondary)]">{t.lastBackupLabel}</span>
                  <span className="font-medium text-[var(--text-primary)] tabular-nums">
                    {formatTimestamp(settings.lastAutoBackupAt)}
                  </span>
                </div>

                {/* Manual Backup / Export / File Restore Buttons */}
                <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-hairline)] pt-4">
                  <button
                    type="button"
                    onClick={handleCreateManualBackup}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 font-semibold text-[var(--accent-contrast)] transition-opacity hover:opacity-90"
                  >
                    <BackupShieldIcon className="h-3.5 w-3.5" />
                    <span>{t.createBackupNow}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportJsonBackup}
                    className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 py-2 font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                  >
                    {t.exportBackupJson}
                  </button>

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                  >
                    {t.restoreFromFile}
                  </button>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleUploadBackupFile}
                    className="hidden"
                  />
                </div>

                {fileError && (
                  <div className="rounded-xl border border-[var(--holiday-text)]/35 bg-[var(--holiday-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--holiday-text)]">
                    {fileError}
                  </div>
                )}

                {restoreFeedback && (
                  <div className="rounded-xl border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs font-semibold text-[var(--text-primary)]">
                    {restoreFeedback}
                  </div>
                )}

                {/* Safe Restore Confirmation Preview */}
                {pendingRestore && (
                  <div className="space-y-3 rounded-2xl border-2 border-[var(--accent-primary)]/60 bg-[var(--accent-soft)]/55 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-[var(--text-primary)]">
                        {t.confirmRestoreTitle}
                      </span>
                      <span className="rounded-md bg-[var(--bg-surface)] px-2 py-0.5 font-mono-tabular text-[11px] text-[var(--text-secondary)]">
                        v{localizeDigits(pendingRestore.appVersion, lang)}
                      </span>
                    </div>

                    <p className="text-[11px] leading-relaxed text-[var(--text-secondary)]">
                      {t.confirmRestoreNote}
                    </p>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-xl bg-[var(--bg-surface)]/85 p-2.5 text-center">
                      <div>
                        <div className="text-[10px] text-[var(--text-muted)]">{t.date}</div>
                        <div className="mt-0.5 text-[11px] font-semibold text-[var(--text-primary)]">
                          {formatTimestamp(pendingRestore.createdAt)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[var(--text-muted)]">{t.eventsCount}</div>
                        <div className="mt-0.5 text-sm font-bold text-[var(--accent-primary)] tabular-nums">
                          {localizeDigits(String(pendingRestore.eventCount), lang)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[var(--text-muted)]">{t.notesLabel}</div>
                        <div className="mt-0.5 text-sm font-bold text-[var(--text-primary)] tabular-nums">
                          {localizeDigits(String(pendingRestore.noteCount), lang)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-[var(--text-muted)]">{t.occasionsLabel}</div>
                        <div className="mt-0.5 text-sm font-bold text-[var(--text-primary)] tabular-nums">
                          {localizeDigits(String(pendingRestore.occasionCount), lang)}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setPendingRestore(null)}
                        className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-1.5 font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      >
                        {t.cancel}
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmRestore}
                        className="rounded-xl bg-[var(--accent-primary)] px-4 py-1.5 font-semibold text-[var(--accent-contrast)] hover:opacity-90"
                      >
                        {t.confirmRestoreAction}
                      </button>
                    </div>
                  </div>
                )}

                {/* Saved Local Snapshots List */}
                <div className="space-y-2 border-t border-[var(--border-hairline)] pt-4">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {t.savedBackupsTitle}
                    </span>
                    {loadingSnapshots && (
                      <span className="text-[11px] text-[var(--text-muted)]">...</span>
                    )}
                  </div>

                  {snapshots.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-[var(--border-hairline)] py-5 text-center text-[11px] text-[var(--text-muted)]">
                      {t.noSavedBackups}
                    </p>
                  ) : (
                    <div className="max-h-60 space-y-2 overflow-y-auto pe-1">
                      {snapshots.map((snap) => {
                        const reasonLabel =
                          snap.reason === 'auto'
                            ? t.backupReasonAuto
                            : snap.reason === 'pre-restore'
                            ? t.backupReasonPreRestore
                            : t.backupReasonManual;
                        return (
                          <div
                            key={snap.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/75 px-3.5 py-2.5"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                    snap.reason === 'pre-restore'
                                      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                      : snap.reason === 'manual'
                                      ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)]'
                                      : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)]'
                                  }`}
                                >
                                  {reasonLabel}
                                </span>
                                <span className="font-medium text-[var(--text-primary)] tabular-nums">
                                  {formatTimestamp(snap.createdAt)}
                                </span>
                                <span className="font-mono-tabular text-[10px] text-[var(--text-muted)]">
                                  v{localizeDigits(snap.appVersion, lang)}
                                </span>
                              </div>
                              <div className="mt-1 flex flex-wrap items-center gap-2.5 text-[11px] text-[var(--text-muted)] tabular-nums">
                                <span>
                                  {localizeDigits(String(snap.eventCount), lang)} {t.eventsCount}
                                </span>
                                <span>·</span>
                                <span>
                                  {localizeDigits(String(snap.noteCount), lang)} {t.notesLabel}
                                </span>
                                <span>·</span>
                                <span>
                                  {localizeDigits(String(snap.occasionCount), lang)} {t.occasionsLabel}
                                </span>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => triggerBackupFileDownload(snap)}
                                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                              >
                                JSON
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setFileError(null);
                                  setRestoreFeedback(null);
                                  setPendingRestore(snap);
                                }}
                                className="rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-primary)] transition-colors hover:bg-[var(--accent-primary)] hover:text-[var(--accent-contrast)]"
                              >
                                {t.restoreBtn}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  removeBackupSnapshot(snap.id);
                                  refreshSnapshots();
                                }}
                                aria-label={t.delete}
                                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--holiday-bg)] hover:text-[var(--holiday-text)]"
                              >
                                <TrashIcon className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Bottom Send Feedback Action */}
        <div className="relative z-10 border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]/55 px-4 py-2.5 sm:hidden">
          <button
            type="button"
            onClick={onOpenFeedback}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--accent-primary)]/40 hover:bg-[var(--accent-soft)]"
          >
            <FeedbackChatIcon className="h-4 w-4 text-[var(--accent-primary)]" />
            <span>{t.feedbackBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

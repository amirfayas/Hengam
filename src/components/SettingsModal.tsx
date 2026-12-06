import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActiveThemeId,
  AnimationIntensity,
  AppSettings,
  BackupFrequency,
  BaseThemeMode,
  CityPreset,
  DynamicThemeId,
  LayoutDensity,
  TypographyScale,
  UpdateProgress,
} from '../types/calendar';
import { DYNAMIC_THEME_CATALOG } from '../utils/themes';
import { CITY_PRESETS, detectCityFromTimezone, searchCityGeocoding } from '../services/weather';
import {
  formatUpdateEtaText,
  getEffectiveAppVersion,
  UpdateCheckResult,
} from '../services/updater';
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
  CloseIcon,
  ConverterArrowsIcon,
  RefreshIcon,
  ThemeEmblemIcon,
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
  | 'updates'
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
  updateProgress: UpdateProgress | null;
  onCheckUpdates: () => Promise<UpdateCheckResult>;
  onUpdateReadyToRestart: (manifest: NonNullable<UpdateCheckResult['manifest']>) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  currentState,
  detectedDynamic,
  activeTheme,
  detectedTimezone,
  initialTab = 'general',
  onUpdateSettings,
  onRestoreState,
  onOpenConverter,
  onTestHolidayNotification,
  onPlaySampleSound,
  updateProgress,
  onCheckUpdates,
  onUpdateReadyToRestart,
  onClose,
}) => {
  const lang = settings.language;
  const t = TRANSLATIONS[lang];
  const displayVersion = getEffectiveAppVersion();
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [cityQuery, setCityQuery] = useState('');
  const [cityResults, setCityResults] = useState<CityPreset[]>([]);
  const [searchingCity, setSearchingCity] = useState(false);
  const [citySearchAttempted, setCitySearchAttempted] = useState(false);
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  const [updateMsg, setUpdateMsg] = useState<string | null>(null);

  const [snapshots, setSnapshots] = useState<LocalBackupSnapshot[]>([]);
  const [loadingSnapshots, setLoadingSnapshots] = useState(false);
  const [pendingRestore, setPendingRestore] = useState<LocalBackupSnapshot | null>(null);
  const [restoreFeedback, setRestoreFeedback] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setTab(initialTab);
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

  const tabs: { id: SettingsTab; label: string }[] = [
    { id: 'general', label: t.settingsSections.general },
    { id: 'calendars', label: t.settingsSections.calendars },
    { id: 'themes', label: t.settingsSections.themes },
    { id: 'timeWeather', label: t.settingsSections.timeWeather },
    { id: 'smartScheduling', label: t.settingsSections.smartScheduling },
    { id: 'notifications', label: t.settingsSections.notifications },
    { id: 'updates', label: t.settingsSections.updates },
    { id: 'backup', label: t.settingsSections.backup },
  ];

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

  const isDownloadingUpdate = updateProgress?.stage === 'downloading';

  const handleManualUpdateCheck = async () => {
    if (checkingUpdates || isDownloadingUpdate) return;
    setCheckingUpdates(true);
    setUpdateMsg(t.checkingUpdates);
    try {
      const res = await onCheckUpdates();
      if (res.status === 'up-to-date') {
        setUpdateMsg(t.upToDate);
      } else if (res.status === 'offline') {
        setUpdateMsg(t.offlineMode);
      } else if (res.status === 'update-available' && res.manifest) {
        setUpdateMsg(`${t.updateAvailable} (v${localizeDigits(res.manifest.version, lang)})`);
        onUpdateReadyToRestart(res.manifest);
      }
    } finally {
      setCheckingUpdates(false);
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="hengam-themed-panel flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)]"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-5 py-4">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">{t.settings}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        {/* 8-Section Navigation Tabs */}
        <div className="flex gap-1.5 overflow-x-auto border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/55 px-4 py-2">
          {tabs.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                tab === item.id
                  ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          {/* 1. General, Language & Appearance */}
          {tab === 'general' && (
            <>
              <div className="flex items-center justify-between gap-4">
                <span className="font-medium text-[var(--text-primary)]">{t.languageLabel}</span>
                <div className="flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ language: 'fa' })}
                    className={`rounded-md px-3 py-1 font-medium transition-colors ${
                      lang === 'fa'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    فارسی (RTL)
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ language: 'en' })}
                    className={`rounded-md px-3 py-1 font-medium transition-colors ${
                      lang === 'en'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    English (LTR)
                  </button>
                </div>
              </div>

              <div>
                <div className="mb-2 font-medium text-[var(--text-primary)]">{t.baseThemeLabel}</div>
                <div className="grid grid-cols-3 gap-2.5">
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
                      className={`rounded-xl border px-3 py-2.5 text-center font-medium transition-colors ${
                        settings.baseTheme === mode
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                      }`}
                    >
                      {t.baseThemes[mode]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-[var(--border-hairline)] pt-4">
                <div>
                  <label className="mb-1.5 block font-medium text-[var(--text-primary)]">
                    {t.typographyScaleLabel}
                  </label>
                  <select
                    value={settings.typographyScale}
                    onChange={(e) =>
                      onUpdateSettings({ typographyScale: e.target.value as TypographyScale })
                    }
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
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
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
                  >
                    <option value="cozy">{t.layoutDensities.cozy}</option>
                    <option value="compact">{t.layoutDensities.compact}</option>
                  </select>
                </div>
              </div>

              <label className="flex items-center justify-between gap-4 cursor-pointer border-t border-[var(--border-hairline)] pt-4">
                <span className="font-medium text-[var(--text-primary)]">{t.weekStartLabel}</span>
                <input
                  type="checkbox"
                  checked={settings.weekStartsOnSaturday}
                  onChange={(e) => onUpdateSettings({ weekStartsOnSaturday: e.target.checked })}
                  className="h-4 w-4 accent-[var(--accent-primary)]"
                />
              </label>
            </>
          )}

          {/* 2. Calendars, Events & Converter */}
          {tab === 'calendars' && (
            <>
              <div className="space-y-3">
                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <span className="font-medium text-[var(--text-primary)]">{t.showImperialLabel}</span>
                  <input
                    type="checkbox"
                    checked={settings.showImperial}
                    onChange={(e) => onUpdateSettings({ showImperial: e.target.checked })}
                    className="h-4 w-4 accent-[var(--accent-primary)]"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <span className="font-medium text-[var(--text-primary)]">{t.showGregorianLabel}</span>
                  <input
                    type="checkbox"
                    checked={settings.showGregorian}
                    onChange={(e) => onUpdateSettings({ showGregorian: e.target.checked })}
                    className="h-4 w-4 accent-[var(--accent-primary)]"
                  />
                </label>

                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <span className="font-medium text-[var(--text-primary)]">{t.showHijriLabel}</span>
                  <input
                    type="checkbox"
                    checked={settings.showHijri}
                    onChange={(e) => onUpdateSettings({ showHijri: e.target.checked })}
                    className="h-4 w-4 accent-[var(--accent-primary)]"
                  />
                </label>
              </div>

              <div className="space-y-2.5 border-t border-[var(--border-hairline)] pt-4">
                <div className="font-semibold text-[var(--text-primary)]">
                  {t.holidaySourcesLabel}
                </div>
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
                  <label key={key} className="flex items-center justify-between gap-4 cursor-pointer">
                    <span className="text-[var(--text-secondary)]">{label}</span>
                    <input
                      type="checkbox"
                      checked={settings.holidayOriginsEnabled[key] !== false}
                      onChange={(e) =>
                        onUpdateSettings({
                          holidayOriginsEnabled: {
                            ...settings.holidayOriginsEnabled,
                            [key]: e.target.checked,
                          },
                        })
                      }
                      className="h-4 w-4 accent-[var(--accent-primary)]"
                    />
                  </label>
                ))}
              </div>

              <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
                <div className="font-semibold text-[var(--text-primary)]">
                  {t.eventWindowsLabel}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                      className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs tabular-nums"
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
                      className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs tabular-nums"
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
                      className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs tabular-nums"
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
                      className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-[var(--border-hairline)] pt-4">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenConverter();
                  }}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 py-2 font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  <ConverterArrowsIcon className="w-4 h-4 text-[var(--accent-primary)]" />
                  <span>{t.dateConverter}</span>
                </button>
              </div>
            </>
          )}

          {/* 3. Live Themes & Desktop Icon */}
          {tab === 'themes' && (
            <>
              <div className="space-y-3">
                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <span className="font-medium text-[var(--text-primary)]">
                    {t.dynamicThemesEnabledLabel}
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.dynamicThemesEnabled}
                    onChange={(e) =>
                      onUpdateSettings({
                        dynamicThemesEnabled: e.target.checked,
                        dynamicThemeOverride: null,
                      })
                    }
                    className="h-4 w-4 accent-[var(--accent-primary)]"
                  />
                </label>

                {detectedDynamic && (
                  <div className="rounded-xl bg-[var(--bg-subtle)] px-3.5 py-2.5">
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

              <div className="space-y-2 border-t border-[var(--border-hairline)] pt-4">
                <div className="font-medium text-[var(--text-primary)]">
                  {t.previewDynamicThemeLabel}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {themePreviewIds.map((id) => {
                    const meta = DYNAMIC_THEME_CATALOG[id];
                    const isActive = activeTheme === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            dynamicThemeOverride: isActive ? null : id,
                            dynamicThemeOverrideDate: null,
                          })
                        }
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-start transition-colors ${
                          isActive
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <ThemeEmblemIcon theme={id} className="w-4 h-4 shrink-0" />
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

              <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
                <div className="flex items-center justify-between gap-4">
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
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none"
                  >
                    <option value="full">{t.animationIntensities.full}</option>
                    <option value="subtle">{t.animationIntensities.subtle}</option>
                    <option value="off">{t.animationIntensities.off}</option>
                  </select>
                </div>

                <label className="flex items-start justify-between gap-4 cursor-pointer">
                  <div>
                    <div className="font-medium text-[var(--text-primary)]">
                      {t.desktopIconAdaptationLabel}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                      {t.desktopIconAdaptationHint}
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.desktopIconAdaptation}
                    onChange={(e) => onUpdateSettings({ desktopIconAdaptation: e.target.checked })}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent-primary)]"
                  />
                </label>
              </div>
            </>
          )}

          {/* 4. Location, Time, Weather & Sync */}
          {tab === 'timeWeather' && (
            <>
              <div className="flex items-center justify-between rounded-xl bg-[var(--bg-subtle)] px-3.5 py-2.5">
                <span className="text-[var(--text-secondary)]">{t.timezoneLabel}</span>
                <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
                  {detectedTimezone}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="font-medium text-[var(--text-primary)]">{t.hourFormatLabel}</span>
                <div className="flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ hourFormat: '24' })}
                    className={`rounded-md px-3 py-1 ${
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
                    className={`rounded-md px-3 py-1 ${
                      settings.hourFormat === '12'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-medium shadow-sm'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {t.hour12}
                  </button>
                </div>
              </div>

              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <span className="font-medium text-[var(--text-primary)]">{t.showSecondsLabel}</span>
                <input
                  type="checkbox"
                  checked={settings.showSeconds}
                  onChange={(e) => onUpdateSettings({ showSeconds: e.target.checked })}
                  className="h-4 w-4 accent-[var(--accent-primary)]"
                />
              </label>

              <label className="flex items-center justify-between gap-4 cursor-pointer border-t border-[var(--border-hairline)] pt-4">
                <span className="font-medium text-[var(--text-primary)]">
                  {t.showCornerWeatherLabel}
                </span>
                <input
                  type="checkbox"
                  checked={settings.showCornerWeather}
                  onChange={(e) => onUpdateSettings({ showCornerWeather: e.target.checked })}
                  className="h-4 w-4 accent-[var(--accent-primary)]"
                />
              </label>

              <div className="flex items-center justify-between gap-4">
                <span className="font-medium text-[var(--text-primary)]">{t.tempUnitLabel}</span>
                <div className="flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1">
                  {(['C', 'F'] as const).map((unit) => (
                    <button
                      key={unit}
                      type="button"
                      onClick={() => onUpdateSettings({ tempUnit: unit })}
                      className={`rounded-md px-3 py-1 ${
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

              <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-medium text-[var(--text-primary)]">{t.weatherCityLabel}</span>
                  <div className="flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          weatherAutoDetect: true,
                          customWeatherCity: undefined,
                        })
                      }
                      className={`rounded-md px-3 py-1 transition-colors ${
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
                      className={`rounded-md px-3 py-1 transition-colors ${
                        !settings.weatherAutoDetect
                          ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-medium shadow-sm'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {t.weatherModeManual}
                    </button>
                  </div>
                </div>

                {/* Visible Manual City Selector & Global Search */}
                <div className="space-y-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5">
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
                    className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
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
                      placeholder={lang === 'fa' ? 'جستجوی نام هر شهر در جهان (مثلاً پاریس، شیراز، برلین)...' : 'Search any city worldwide...'}
                      className="min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={searchingCity}
                      className="rounded-lg bg-[var(--accent-primary)] px-3.5 py-1.5 text-xs font-medium text-[var(--accent-contrast)] disabled:opacity-60 whitespace-nowrap"
                    >
                      {searchingCity ? '...' : lang === 'fa' ? 'جستجو' : 'Find'}
                    </button>
                  </form>

                  {cityResults.length > 0 && (
                    <div className="divide-y divide-[var(--border-hairline)] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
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
            </>
          )}

          {/* 5. AI & Smart Scheduling */}
          {tab === 'smartScheduling' && (
            <>
              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <span className="font-medium text-[var(--text-primary)]">
                  {t.smartQuickAddLabel}
                </span>
                <input
                  type="checkbox"
                  checked={settings.smartQuickAddEnabled}
                  onChange={(e) => onUpdateSettings({ smartQuickAddEnabled: e.target.checked })}
                  className="h-4 w-4 accent-[var(--accent-primary)]"
                />
              </label>

              <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <span className="font-medium text-[var(--text-primary)]">
                    {t.restProtectionLabel}
                  </span>
                  <input
                    type="checkbox"
                    checked={settings.restProtectionEnabled}
                    onChange={(e) => onUpdateSettings({ restProtectionEnabled: e.target.checked })}
                    className="h-4 w-4 accent-[var(--accent-primary)]"
                  />
                </label>

                {settings.restProtectionEnabled && (
                  <div className="grid grid-cols-2 gap-3 rounded-xl bg-[var(--bg-subtle)]/60 p-3">
                    <div>
                      <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                        {t.restHoursStartLabel}
                      </label>
                      <input
                        type="time"
                        value={settings.restHoursStart}
                        onChange={(e) => onUpdateSettings({ restHoursStart: e.target.value })}
                        className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 tabular-nums"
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
                        className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 tabular-nums"
                      />
                    </div>
                  </div>
                )}
              </div>

              <label className="flex items-center justify-between gap-4 cursor-pointer border-t border-[var(--border-hairline)] pt-4">
                <span className="font-medium text-[var(--text-primary)]">
                  {t.autoRescheduleLabel}
                </span>
                <input
                  type="checkbox"
                  checked={settings.autoRescheduleSuggestions}
                  onChange={(e) => onUpdateSettings({ autoRescheduleSuggestions: e.target.checked })}
                  className="h-4 w-4 accent-[var(--accent-primary)]"
                />
              </label>
            </>
          )}

          {/* 6. Smart Sound Effects & Notifications */}
          {tab === 'notifications' && (
            <>
              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <span className="font-medium text-[var(--text-primary)]">
                  {t.soundEnabledLabel}
                </span>
                <input
                  type="checkbox"
                  checked={settings.soundEnabled}
                  onChange={(e) => onUpdateSettings({ soundEnabled: e.target.checked })}
                  className="h-4 w-4 accent-[var(--accent-primary)]"
                />
              </label>

              {settings.soundEnabled && (
                <div className="flex items-center justify-between gap-4">
                  <span className="text-[var(--text-secondary)]">{t.soundVolumeLabel}</span>
                  <div className="flex items-center gap-3">
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={settings.soundVolume}
                      onChange={(e) => onUpdateSettings({ soundVolume: Number(e.target.value) })}
                      className="w-32 accent-[var(--accent-primary)]"
                    />
                    <button
                      type="button"
                      onClick={onPlaySampleSound}
                      className="rounded-md border border-[var(--border-hairline)] px-2.5 py-1 text-[11px] hover:bg-[var(--bg-subtle)]"
                    >
                      {lang === 'fa' ? 'تست صدا' : 'Test'}
                    </button>
                  </div>
                </div>
              )}

              <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <span className="font-medium text-[var(--text-primary)]">{t.quietHoursLabel}</span>
                  <input
                    type="checkbox"
                    checked={settings.quietHoursEnabled}
                    onChange={(e) => onUpdateSettings({ quietHoursEnabled: e.target.checked })}
                    className="h-4 w-4 accent-[var(--accent-primary)]"
                  />
                </label>

                {settings.quietHoursEnabled && (
                  <div className="grid grid-cols-2 gap-3 rounded-xl bg-[var(--bg-subtle)]/60 p-3">
                    <div>
                      <label className="mb-1 block text-[11px] text-[var(--text-secondary)]">
                        {t.quietHoursStartLabel}
                      </label>
                      <input
                        type="time"
                        value={settings.quietHoursStart}
                        onChange={(e) => onUpdateSettings({ quietHoursStart: e.target.value })}
                        className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 tabular-nums"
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
                        className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1.5 tabular-nums"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
                <div className="flex items-center justify-between gap-4">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.holidayNotifyEve}
                      onChange={(e) => onUpdateSettings({ holidayNotifyEve: e.target.checked })}
                      className="h-4 w-4 accent-[var(--accent-primary)]"
                    />
                    <span className="font-medium text-[var(--text-primary)]">
                      {t.holidayEveNotifyLabel}
                    </span>
                  </label>
                  <input
                    type="time"
                    value={settings.holidayNotifyEveTime}
                    onChange={(e) => onUpdateSettings({ holidayNotifyEveTime: e.target.value })}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs tabular-nums"
                  />
                </div>

                <div className="flex items-center justify-between gap-4">
                  <label className="flex items-center gap-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.holidayNotifyDay}
                      onChange={(e) => onUpdateSettings({ holidayNotifyDay: e.target.checked })}
                      className="h-4 w-4 accent-[var(--accent-primary)]"
                    />
                    <span className="font-medium text-[var(--text-primary)]">
                      {t.holidayDayNotifyLabel}
                    </span>
                  </label>
                  <input
                    type="time"
                    value={settings.holidayNotifyDayTime}
                    onChange={(e) => onUpdateSettings({ holidayNotifyDayTime: e.target.value })}
                    className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs tabular-nums"
                  />
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onTestHolidayNotification}
                    className="rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
                  >
                    {t.testHolidayNotification}
                  </button>
                </div>
              </div>
            </>
          )}

          {/* 7. Updates (Portable EXE) */}
          {tab === 'updates' && (
            <>
              <div className="flex items-center justify-between rounded-xl bg-[var(--bg-subtle)] px-4 py-3">
                <div>
                  <div className="font-semibold text-[var(--text-primary)]">{t.versionLabel}</div>
                  <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">{t.portableReady}</div>
                </div>
                <span className="font-mono-tabular text-sm font-bold text-[var(--accent-primary)]">
                  v{localizeDigits(displayVersion, lang)}
                </span>
              </div>

              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <span className="font-medium text-[var(--text-primary)]">{t.autoUpdateLabel}</span>
                <input
                  type="checkbox"
                  checked={settings.autoCheckUpdates}
                  onChange={(e) => onUpdateSettings({ autoCheckUpdates: e.target.checked })}
                  className="h-4 w-4 accent-[var(--accent-primary)]"
                />
              </label>

              <div>
                <label className="mb-1.5 block font-medium text-[var(--text-primary)]">
                  {t.githubRepoLabel}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={settings.githubRepo}
                  onChange={(e) => onUpdateSettings({ githubRepo: e.target.value })}
                  placeholder="amirfayas/Hengam"
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 font-mono-tabular text-xs text-[var(--text-primary)]"
                />
              </div>

              <div className="space-y-2.5 border-t border-[var(--border-hairline)] pt-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={checkingUpdates || isDownloadingUpdate}
                    onClick={handleManualUpdateCheck}
                    className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-4 py-2 font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-hover)] disabled:opacity-80"
                  >
                    <RefreshIcon
                      spinning={checkingUpdates || isDownloadingUpdate}
                      className={`w-4 h-4 ${isDownloadingUpdate ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--accent-primary)]'}`}
                    />
                    <span>
                      {isDownloadingUpdate
                        ? `${t.downloadingUpdateTitle} (${localizeDigits(Math.max(0, Math.round(updateProgress.percent)), lang)}%)`
                        : checkingUpdates
                        ? t.checkingUpdates
                        : t.checkForUpdates}
                    </span>
                  </button>

                  {!isDownloadingUpdate && updateMsg && (
                    <span className="text-xs font-medium text-[var(--accent-primary)]">
                      {updateMsg}
                    </span>
                  )}
                </div>

                {isDownloadingUpdate && updateProgress && (
                  <div className="space-y-1 rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] px-3.5 py-2.5">
                    <div className="flex items-center justify-between text-[11px] font-medium text-[var(--text-primary)] tabular-nums">
                      <span>
                        {t.downloadingUpdateTitle}
                        {updateProgress.version
                          ? ` v${localizeDigits(updateProgress.version, lang)}`
                          : ''}
                      </span>
                      <span className="text-[10.5px] text-[var(--text-secondary)]">
                        {localizeDigits(Math.max(0, Math.round(updateProgress.percent)), lang)}% ·{' '}
                        {formatUpdateEtaText(updateProgress.etaSeconds, lang)}
                      </span>
                    </div>
                    <progress
                      value={Math.max(2, Math.min(100, Math.round(updateProgress.percent)))}
                      max={100}
                      className="block h-1.5 w-full appearance-none overflow-hidden rounded-full accent-emerald-600 dark:accent-emerald-400 [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-[var(--border-hairline)] [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-emerald-500 [&::-webkit-progress-value]:transition-all"
                    />
                  </div>
                )}
              </div>
            </>
          )}

          {/* 8. Automatic Local Backup & Safe Restore */}
          {tab === 'backup' && (
            <>
              <div className="flex items-start gap-3 rounded-xl bg-[var(--bg-subtle)]/75 p-3.5">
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
                      className={`rounded-xl border px-3 py-2 text-center font-medium transition-colors ${
                        settings.autoBackupFrequency === freq
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                      }`}
                    >
                      {t.backupFrequencies[freq]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Latest Backup Stamp */}
              <div className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-3.5 py-2.5">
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
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-3.5 py-2 font-semibold text-[var(--accent-contrast)] transition-opacity hover:opacity-90"
                >
                  <BackupShieldIcon className="w-3.5 h-3.5" />
                  <span>{t.createBackupNow}</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportJsonBackup}
                  className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-3.5 py-2 font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  {t.exportBackupJson}
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3.5 py-2 font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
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
                  <div className="space-y-2 max-h-60 overflow-y-auto pe-1">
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
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/75 px-3 py-2.5"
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
                              className="rounded-lg border border-[var(--accent-primary)]/40 bg-[var(--accent-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-[var(--accent-contrast)] transition-colors"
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
                              <TrashIcon className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

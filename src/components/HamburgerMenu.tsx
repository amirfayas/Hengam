import React, { useState } from 'react';
import {
  ActiveThemeId,
  AnimationIntensity,
  AppSettings,
  CalendarViewMode,
  DynamicThemeId,
  UpdateProgress,
} from '../types/calendar';
import { DYNAMIC_THEME_CATALOG, isManualThemeOverrideActive } from '../utils/themes';
import {
  formatUpdateEtaText,
  getEffectiveAppVersion,
  UpdateCheckResult,
} from '../services/updater';
import { formatJalaliFull } from '../utils/calendars';
import { localizeDigits, TRANSLATIONS } from '../i18n/translations';
import {
  BackupShieldIcon,
  BellIcon,
  CalendarDayIcon,
  CalendarMonthIcon,
  CalendarWeekIcon,
  ChevronIcon,
  CloseIcon,
  ConverterArrowsIcon,
  HengamLogoMark,
  MoonFocusIcon,
  RefreshIcon,
  SearchIcon,
  SupportHeartIcon,
  ThemeEmblemIcon,
  TimeTravelIcon,
  VolumeIcon,
} from './Icons';

interface HamburgerMenuProps {
  open: boolean;
  todayIso: string;
  viewMode: CalendarViewMode;
  settings: AppSettings;
  activeTheme: ActiveThemeId;
  blendedTheme: DynamicThemeId | null;
  onClose: () => void;
  onSelectViewMode: (mode: CalendarViewMode) => void;
  onOpenConverter: () => void;
  onOpenTimeTravel: () => void;
  onOpenSearch: () => void;
  onOpenBackup: () => void;
  onOpenSupport: () => void;
  updateProgress: UpdateProgress | null;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onTestHolidayNotification: () => void;
  onCheckUpdates: () => Promise<UpdateCheckResult>;
  onUpdateReadyToRestart: (manifest: NonNullable<UpdateCheckResult['manifest']>) => void;
}

export const HamburgerMenu: React.FC<HamburgerMenuProps> = ({
  open,
  todayIso,
  viewMode,
  settings,
  activeTheme,
  blendedTheme,
  onClose,
  onSelectViewMode,
  onOpenConverter,
  onOpenTimeTravel,
  onOpenSearch,
  onOpenBackup,
  onOpenSupport,
  updateProgress,
  onUpdateSettings,
  onTestHolidayNotification,
  onCheckUpdates,
  onUpdateReadyToRestart,
}) => {
  const lang = settings.language;
  const t = TRANSLATIONS[lang];
  const displayVersion = getEffectiveAppVersion();

  const [checking, setChecking] = useState(false);
  const [checkStatusText, setCheckStatusText] = useState<string | null>(null);

  if (!open) return null;

  const isDownloadingUpdate = updateProgress?.stage === 'downloading';

  const handleManualUpdateCheck = async () => {
    if (checking || isDownloadingUpdate) return;
    setChecking(true);
    setCheckStatusText(t.checkingUpdates);
    try {
      const res = await onCheckUpdates();
      if (res.status === 'up-to-date') {
        setCheckStatusText(`${t.upToDate} (v${localizeDigits(res.currentVersion, lang)})`);
      } else if (res.status === 'offline') {
        const hasNetwork = typeof navigator === 'undefined' ? true : navigator.onLine;
        setCheckStatusText(
          hasNetwork && res.reason ? t.updateCheckFailed : t.offlineMode
        );
      } else if (res.status === 'update-available' && res.manifest) {
        setCheckStatusText(`${t.updateAvailable} (v${localizeDigits(res.manifest.version, lang)})`);
        onUpdateReadyToRestart(res.manifest);
        onClose();
      }
    } finally {
      setChecking(false);
    }
  };

  const quickThemes: DynamicThemeId[] = [
    'holiday-season',
    'new-year',
    'yalda',
    'nowruz',
    'love-day',
    'autumn-fest',
    'world-cup',
    'winter-olympics',
  ];

  const originsList: { key: keyof AppSettings['holidayOriginsEnabled']; label: string }[] = [
    { key: 'iranOfficial', label: t.originIranOfficial },
    { key: 'iranCultural', label: t.originIranCultural },
    { key: 'iranReligious', label: t.originIranReligious },
    { key: 'usInternational', label: t.originUsInternational },
    { key: 'sportsEvents', label: t.originSportsEvents },
    { key: 'greatFigures', label: t.originGreatFigures },
    { key: 'personalEvents', label: t.originPersonalEvents },
  ];

  const isDynamicActive = activeTheme in DYNAMIC_THEME_CATALOG;
  const todayFormatted = formatJalaliFull(todayIso, lang);

  return (
    <div
      className="fixed inset-0 z-50 flex bg-black/35 backdrop-blur-[3px]"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t.menuTitle}
        onClick={(e) => e.stopPropagation()}
        className="hengam-drawer-enter relative flex h-full w-[88vw] max-w-[364px] flex-col overflow-hidden border-e border-[var(--border-hairline)] bg-[var(--paper-card-bg)] shadow-2xl"
      >
        {/* Subtle Paper Grain Layer */}
        <div className="hengam-paper-grain pointer-events-none absolute inset-0 z-0 opacity-60" />

        {/* Reimagined Editorial Masthead Header */}
        <header className="relative z-10 overflow-hidden bg-[var(--bg-subtle)]/65 px-5 pt-4 pb-3.5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-surface)] shadow-sm ring-1 ring-[var(--border-hairline)]">
                <HengamLogoMark className="w-5 h-5 text-[var(--accent-primary)]" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold tracking-tight text-[var(--text-primary)] truncate">
                  {t.appName}
                </div>
                <div className="text-[11px] text-[var(--text-muted)] truncate tabular-nums">
                  {todayFormatted}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t.close}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
            >
              <CloseIcon className="w-4 h-4" />
            </button>
          </div>

          {/* Subtle Living Atmosphere Strip (Purely Informational, Blended Automatically) */}
          {isDynamicActive && (
            <div className="mt-3 flex items-center gap-2 border-t border-[var(--border-hairline)] pt-2.5 text-[11px] font-medium text-[var(--text-primary)]">
              <span className="inline-flex items-center gap-1 shrink-0">
                <ThemeEmblemIcon theme={activeTheme} className="w-3.5 h-3.5" />
                {blendedTheme && (
                  <>
                    <span className="text-[var(--text-muted)] text-[10px]">×</span>
                    <ThemeEmblemIcon theme={blendedTheme} className="w-3.5 h-3.5" />
                  </>
                )}
              </span>
              <span className="truncate">
                {t.dynamicThemeNames[activeTheme as DynamicThemeId]}
                {blendedTheme ? ` × ${t.dynamicThemeNames[blendedTheme]}` : ''}
              </span>
            </div>
          )}

          {/* Perforated Ledger Hairline */}
          <div aria-hidden="true" className="hengam-perforation-line mt-3 h-1 w-full opacity-55" />
        </header>

        {/* Scrollable Editorial Folio Body */}
        <div className="relative z-10 flex-1 overflow-y-auto px-5 py-4 space-y-6 text-xs">
          {/* 1. Segmented View Switch */}
          <section className="space-y-2">
            <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {t.viewsSectionTitle}
            </div>
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--bg-subtle)] p-1">
              {(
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
                    onSelectViewMode(mode);
                    onClose();
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-all ${
                    viewMode === mode
                      ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </section>

          {/* 2. Craftsman Utility Rail (Clean Hairline Rows, Zero Card-Inside-Card Boxes) */}
          <section className="space-y-1">
            <div className="pb-1 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {t.toolsSectionTitle}
            </div>

            <div className="divide-y divide-[var(--border-hairline)]">
              <button
                type="button"
                onClick={() => {
                  onOpenConverter();
                  onClose();
                }}
                className="group flex w-full items-center justify-between py-2.5 px-1.5 -mx-1.5 rounded-lg text-start transition-colors hover:bg-[var(--bg-subtle)]/70"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <ConverterArrowsIcon className="w-4 h-4 shrink-0 text-[var(--accent-primary)] transition-transform duration-200 group-hover:scale-110" />
                  <span className="font-medium text-[var(--text-primary)] truncate">
                    {t.dateConverter}
                  </span>
                </span>
                <span className="flex items-center gap-1.5 text-[10.5px] font-mono-tabular text-[var(--text-muted)] shrink-0">
                  <span>4-Cal</span>
                  <ChevronIcon direction={lang === 'fa' ? 'left' : 'right'} className="w-3 h-3 opacity-60" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenTimeTravel();
                  onClose();
                }}
                className="group flex w-full items-center justify-between py-2.5 px-1.5 -mx-1.5 rounded-lg text-start transition-colors hover:bg-[var(--bg-subtle)]/70"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <TimeTravelIcon className="w-4 h-4 shrink-0 text-[var(--accent-primary)] transition-transform duration-200 group-hover:scale-110" />
                  <span className="font-medium text-[var(--text-primary)] truncate">
                    {t.timeTravelTitle}
                  </span>
                </span>
                <span className="flex items-center gap-1.5 text-[10.5px] text-[var(--text-muted)] shrink-0">
                  <span>{lang === 'fa' ? 'اسنپ‌شات' : 'Snapshot'}</span>
                  <ChevronIcon direction={lang === 'fa' ? 'left' : 'right'} className="w-3 h-3 opacity-60" />
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenSearch();
                  onClose();
                }}
                className="group flex w-full items-center justify-between py-2.5 px-1.5 -mx-1.5 rounded-lg text-start transition-colors hover:bg-[var(--bg-subtle)]/70"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <SearchIcon className="w-4 h-4 shrink-0 text-[var(--accent-primary)] transition-transform duration-200 group-hover:scale-110" />
                  <span className="font-medium text-[var(--text-primary)] truncate">
                    {t.searchTitle}
                  </span>
                </span>
                <span className="font-mono-tabular text-[10.5px] text-[var(--text-muted)] shrink-0">
                  Ctrl+K
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onOpenBackup();
                  onClose();
                }}
                className="group flex w-full items-center justify-between py-2.5 px-1.5 -mx-1.5 rounded-lg text-start transition-colors hover:bg-[var(--bg-subtle)]/70"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <BackupShieldIcon className="w-4 h-4 shrink-0 text-[var(--accent-primary)] transition-transform duration-200 group-hover:scale-110" />
                  <span className="font-medium text-[var(--text-primary)] truncate">
                    {t.backupTitle}
                  </span>
                </span>
                <ChevronIcon direction={lang === 'fa' ? 'left' : 'right'} className="w-3 h-3 text-[var(--text-muted)] opacity-60 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onTestHolidayNotification();
                  onClose();
                }}
                className="group flex w-full items-center justify-between py-2.5 px-1.5 -mx-1.5 rounded-lg text-start transition-colors hover:bg-[var(--bg-subtle)]/70"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <BellIcon className="w-4 h-4 shrink-0 text-[var(--accent-primary)] transition-transform duration-200 group-hover:scale-110" />
                  <span className="font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] truncate">
                    {t.testHolidayNotification}
                  </span>
                </span>
              </button>
            </div>
          </section>

          {/* 3. Tactile Mode & Atmosphere Controls */}
          <section className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onUpdateSettings({ focusMode: !settings.focusMode })}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2 px-2.5 text-xs font-medium transition-colors ${
                  settings.focusMode
                    ? 'bg-[var(--accent-soft)] text-[var(--accent-primary)] font-semibold'
                    : 'bg-[var(--bg-subtle)]/80 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <MoonFocusIcon className="w-3.5 h-3.5" />
                <span className="truncate">{settings.focusMode ? t.focusModeActive : t.focusMode}</span>
              </button>

              <button
                type="button"
                onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
                className={`flex flex-1 items-center justify-center gap-2 rounded-xl py-2 px-2.5 text-xs font-medium transition-colors ${
                  settings.soundEnabled
                    ? 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                    : 'bg-[var(--bg-subtle)]/50 text-[var(--text-muted)]'
                }`}
              >
                <VolumeIcon muted={!settings.soundEnabled} className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                <span className="truncate">{lang === 'fa' ? 'صدای لمسی' : 'Sounds'}</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-[var(--text-secondary)]">
                {t.animationIntensityLabel}
              </span>
              <select
                value={settings.animationIntensity}
                onChange={(e) =>
                  onUpdateSettings({ animationIntensity: e.target.value as AnimationIntensity })
                }
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] focus:outline-none"
              >
                <option value="full">{t.animationIntensities.full}</option>
                <option value="subtle">{t.animationIntensities.subtle}</option>
                <option value="off">{t.animationIntensities.off}</option>
              </select>
            </div>
          </section>

          {/* 4. Event Layers with Animated Sliding Switches */}
          <section className="space-y-1 border-t border-[var(--border-hairline)] pt-4">
            <div className="pb-1 text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {t.eventLayersTitle}
            </div>
            <div className="divide-y divide-[var(--border-hairline)]/60">
              {originsList.map((item) => {
                const checked = settings.holidayOriginsEnabled[item.key] !== false;
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    onClick={() =>
                      onUpdateSettings({
                        holidayOriginsEnabled: {
                          ...settings.holidayOriginsEnabled,
                          [item.key]: !checked,
                        },
                      })
                    }
                    className="flex w-full items-center justify-between gap-3 py-2 text-start transition-colors hover:text-[var(--text-primary)]"
                  >
                    <span className={checked ? 'text-[var(--text-primary)] font-medium' : 'text-[var(--text-muted)]'}>
                      {item.label}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors duration-200 ${
                        checked ? 'bg-[var(--accent-primary)]' : 'bg-[var(--border-strong)]'
                      }`}
                    >
                      <span
                        className={`inline-block h-3 w-3 rounded-full bg-[var(--bg-surface)] shadow-sm transition-transform duration-200 ${
                          checked
                            ? lang === 'fa'
                              ? '-translate-x-3.5'
                              : 'translate-x-3.5'
                            : lang === 'fa'
                            ? '-translate-x-0.5'
                            : 'translate-x-0.5'
                        }`}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 5. Quick Theme Palette Strip (Silent Click-to-Preview + Default Option) */}
          <section className="space-y-2.5 border-t border-[var(--border-hairline)] pt-4 pb-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {t.liveThemesTitle}
              </span>
              {isManualThemeOverrideActive(settings, todayIso) ? (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      dynamicThemeOverride: null,
                      dynamicThemeOverrideDate: null,
                      lockDynamicTheme: false,
                    })
                  }
                  className="text-[10px] font-semibold text-[var(--accent-primary)] hover:underline"
                >
                  {t.autoThemeModeBtn}
                </button>
              ) : (
                <span className="text-[10px] text-[var(--text-muted)]">
                  {t.autoThemeModeBtn}
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              <button
                type="button"
                title={t.defaultThemeSubtitle}
                onClick={() =>
                  onUpdateSettings({
                    dynamicThemeOverride: 'light',
                    dynamicThemeOverrideDate: todayIso,
                  })
                }
                className={`flex flex-col items-center gap-1 rounded-xl py-2 px-1 text-center transition-all ${
                  !isDynamicActive
                    ? 'bg-[var(--accent-soft)] text-[var(--text-primary)] ring-1 ring-[var(--accent-primary)]/40'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <HengamLogoMark className="w-4 h-4 shrink-0" />
                <span className="w-full truncate text-[9.5px] font-medium">
                  {t.defaultThemeLabel}
                </span>
              </button>

              {quickThemes.map((id) => {
                const meta = DYNAMIC_THEME_CATALOG[id];
                const isSelected = activeTheme === id || blendedTheme === id;
                const isClearingOverride =
                  isManualThemeOverrideActive(settings, todayIso) &&
                  settings.dynamicThemeOverride === id;
                return (
                  <button
                    key={id}
                    type="button"
                    title={lang === 'fa' ? meta.titleFa : meta.titleEn}
                    onClick={() =>
                      onUpdateSettings({
                        dynamicThemeOverride: isClearingOverride ? null : id,
                        dynamicThemeOverrideDate: isClearingOverride ? null : todayIso,
                        lockDynamicTheme: isClearingOverride
                          ? false
                          : settings.lockDynamicTheme,
                      })
                    }
                    className={`flex flex-col items-center gap-1 rounded-xl py-2 px-1 text-center transition-all ${
                      isSelected
                        ? 'bg-[var(--accent-soft)] text-[var(--text-primary)] ring-1 ring-[var(--accent-primary)]/40'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    <ThemeEmblemIcon theme={id} className="w-4 h-4 shrink-0" />
                    <span className="w-full truncate text-[9.5px] font-medium">
                      {lang === 'fa' ? meta.titleFa.split(' و ')[0] : meta.titleEn.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Strict Hamburger Menu Footer: Check for Updates, Support Creator, Current Version, Creator Credit */}
        <footer className="relative z-10 mt-auto space-y-2 border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]/75 px-5 py-3.5 text-xs">
          <button
            type="button"
            disabled={checking || isDownloadingUpdate}
            onClick={handleManualUpdateCheck}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)] disabled:opacity-80"
          >
            <RefreshIcon
              spinning={checking || isDownloadingUpdate}
              className={`w-4 h-4 ${isDownloadingUpdate ? 'text-emerald-600 dark:text-emerald-400' : 'text-[var(--accent-primary)]'}`}
            />
            <span>
              {isDownloadingUpdate
                ? `${t.downloadingUpdateTitle} (${localizeDigits(Math.max(0, Math.round(updateProgress.percent)), lang)}%)`
                : checking
                ? t.checkingUpdates
                : t.checkForUpdates}
            </span>
          </button>

          {isDownloadingUpdate && updateProgress ? (
            <div className="space-y-1 px-0.5">
              <progress
                value={Math.max(2, Math.min(100, Math.round(updateProgress.percent)))}
                max={100}
                className="block h-1.5 w-full appearance-none overflow-hidden rounded-full accent-emerald-600 dark:accent-emerald-400 [&::-webkit-progress-bar]:rounded-full [&::-webkit-progress-bar]:bg-[var(--border-hairline)] [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-emerald-500 [&::-webkit-progress-value]:transition-all"
              />
              <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)] tabular-nums">
                <span>
                  {updateProgress.version
                    ? `v${localizeDigits(updateProgress.version, lang)}`
                    : t.downloadingUpdateTitle}
                </span>
                <span>{formatUpdateEtaText(updateProgress.etaSeconds, lang)}</span>
              </div>
            </div>
          ) : (
            checkStatusText && (
              <div className="text-center text-[11px] font-medium text-[var(--accent-primary)]">
                {checkStatusText}
              </div>
            )
          )}

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSupport();
            }}
            className="group flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/[0.07] px-3 py-2 font-semibold text-[var(--text-primary)] transition-colors hover:border-rose-500/45 hover:bg-rose-500/[0.13]"
          >
            <SupportHeartIcon className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110" />
            <span>{t.supportCreatorBtn}</span>
          </button>

          <div className="flex items-center justify-between pt-0.5 text-[11px] text-[var(--text-secondary)]">
            <span>
              {t.versionLabel}:{' '}
              <strong className="font-mono-tabular text-[var(--text-primary)]">
                v{localizeDigits(displayVersion, lang)}
              </strong>
            </span>
            <span className="text-[var(--text-muted)]">·</span>
            <span>
              {t.creditsRole}: <strong className="text-[var(--text-primary)]">{t.creditsName}</strong>
            </span>
          </div>
        </footer>
      </aside>
    </div>
  );
};

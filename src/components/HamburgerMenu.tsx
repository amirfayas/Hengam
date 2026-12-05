import React, { useState } from 'react';
import {
  ActiveThemeId,
  AnimationIntensity,
  AppSettings,
  CalendarViewMode,
  DynamicThemeId,
} from '../types/calendar';
import { DYNAMIC_THEME_CATALOG } from '../utils/themes';
import { getEffectiveAppVersion, UpdateCheckResult } from '../services/updater';
import { localizeDigits, TRANSLATIONS } from '../i18n/translations';
import {
  BackupShieldIcon,
  BellIcon,
  CalendarDayIcon,
  CalendarMonthIcon,
  CalendarWeekIcon,
  CheckIcon,
  CloseIcon,
  ConverterArrowsIcon,
  MoonFocusIcon,
  RefreshIcon,
  SearchIcon,
  SettingsGearIcon,
  ThemeEmblemIcon,
  ThemePaletteIcon,
  TimeTravelIcon,
  VolumeIcon,
} from './Icons';

interface HamburgerMenuProps {
  open: boolean;
  viewMode: CalendarViewMode;
  settings: AppSettings;
  activeTheme: ActiveThemeId;
  detectedDynamic: DynamicThemeId | null;
  onClose: () => void;
  onSelectViewMode: (mode: CalendarViewMode) => void;
  onOpenConverter: () => void;
  onOpenTimeTravel: () => void;
  onOpenSearch: () => void;
  onOpenSettings: (initialTab?: string) => void;
  onOpenAbout: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onTestHolidayNotification: () => void;
  onCheckUpdates: () => Promise<UpdateCheckResult>;
  onUpdateReadyToRestart: (manifest: NonNullable<UpdateCheckResult['manifest']>) => void;
}

export const HamburgerMenu: React.FC<HamburgerMenuProps> = ({
  open,
  viewMode,
  settings,
  activeTheme,
  detectedDynamic,
  onClose,
  onSelectViewMode,
  onOpenConverter,
  onOpenTimeTravel,
  onOpenSearch,
  onOpenSettings,
  onOpenAbout,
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

  const handleManualUpdateCheck = async () => {
    setChecking(true);
    setCheckStatusText(t.checkingUpdates);
    const res = await onCheckUpdates();
    setChecking(false);

    if (res.status === 'up-to-date') {
      setCheckStatusText(t.upToDate);
    } else if (res.status === 'offline') {
      setCheckStatusText(t.offlineMode);
    } else if (res.status === 'update-available' && res.manifest) {
      setCheckStatusText(`${t.updateAvailable} (v${localizeDigits(res.manifest.version, lang)})`);
      onUpdateReadyToRestart(res.manifest);
      onClose();
    }
  };

  const quickThemes: DynamicThemeId[] = [
    'holiday-season',
    'nowruz',
    'yalda',
    'autumn-fest',
    'world-cup',
    'olympics',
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

  return (
    <div
      className="fixed inset-0 z-50 flex bg-black/40 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={t.menuTitle}
        onClick={(e) => e.stopPropagation()}
        className="hengam-themed-panel flex h-full w-[88vw] max-w-[356px] flex-col border-e border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-2xl"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-hairline)] px-4 py-3.5">
          <span className="text-sm font-bold text-[var(--text-primary)]">{t.menuTitle}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Menu Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5 text-xs">
          {/* 1. Calendar Views */}
          <section className="space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              {t.viewsSectionTitle}
            </div>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)]/70 p-1">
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
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 font-medium transition-colors ${
                    viewMode === mode
                      ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </section>

          {/* 2. Tools & Smart Utilities */}
          <section className="space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              {t.toolsSectionTitle}
            </div>

            <button
              type="button"
              onClick={() => {
                onOpenConverter();
                onClose();
              }}
              className="flex w-full items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-3 py-2.5 text-start font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
            >
              <span className="flex items-center gap-2">
                <ConverterArrowsIcon className="w-4 h-4 text-[var(--accent-primary)]" />
                <span>{t.dateConverter}</span>
              </span>
              <span className="text-[10px] text-[var(--text-muted)]">4-Cal</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenTimeTravel();
                onClose();
              }}
              className="flex w-full items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-3 py-2.5 text-start font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
            >
              <span className="flex items-center gap-2">
                <TimeTravelIcon className="w-4 h-4 text-[var(--accent-primary)]" />
                <span>{t.timeTravelTitle}</span>
              </span>
              <span className="text-[10px] text-[var(--text-muted)]">
                {lang === 'fa' ? 'اسنپ‌شات' : 'Snapshot'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenSearch();
                onClose();
              }}
              className="flex w-full items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-3 py-2.5 text-start font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
            >
              <span className="flex items-center gap-2">
                <SearchIcon className="w-4 h-4 text-[var(--accent-primary)]" />
                <span>{t.searchTitle}</span>
              </span>
              <kbd className="rounded border border-[var(--border-hairline)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                Ctrl+K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenSettings('backup');
                onClose();
              }}
              className="flex w-full items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)]/70 px-3 py-2.5 text-start font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
            >
              <span className="flex items-center gap-2">
                <BackupShieldIcon className="w-4 h-4 text-[var(--accent-primary)]" />
                <span className="truncate">{t.backupTitle}</span>
              </span>
              <span className="text-[10px] text-[var(--text-muted)]">JSON</span>
            </button>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => onUpdateSettings({ focusMode: !settings.focusMode })}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 font-medium transition-colors ${
                  settings.focusMode
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                    : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <MoonFocusIcon className="w-3.5 h-3.5" />
                <span>{settings.focusMode ? t.focusModeActive : t.focusMode}</span>
              </button>

              <button
                type="button"
                onClick={() => onUpdateSettings({ soundEnabled: !settings.soundEnabled })}
                className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 font-medium transition-colors ${
                  settings.soundEnabled
                    ? 'border-[var(--accent-primary)]/40 bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                    : 'border-[var(--border-hairline)] text-[var(--text-muted)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <VolumeIcon muted={!settings.soundEnabled} className="w-3.5 h-3.5" />
                <span>{lang === 'fa' ? 'صدای لمسی' : 'Sounds'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                onTestHolidayNotification();
                onClose();
              }}
              className="flex w-full items-center gap-2 rounded-xl border border-[var(--border-hairline)] px-3 py-2 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <BellIcon className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
              <span>{t.testHolidayNotification}</span>
            </button>
          </section>

          {/* 3. Event Layers */}
          <section className="space-y-2 border-t border-[var(--border-hairline)] pt-4">
            <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
              {t.eventLayersTitle}
            </div>
            <div className="space-y-1.5">
              {originsList.map((item) => {
                const checked = settings.holidayOriginsEnabled[item.key] !== false;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        holidayOriginsEnabled: {
                          ...settings.holidayOriginsEnabled,
                          [item.key]: !checked,
                        },
                      })
                    }
                    className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-start transition-colors hover:bg-[var(--bg-subtle)]"
                  >
                    <span className="text-[var(--text-primary)]">{item.label}</span>
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                        checked
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)] text-[var(--accent-contrast)]'
                          : 'border-[var(--border-strong)] bg-transparent'
                      }`}
                    >
                      {checked && <CheckIcon className="w-2.5 h-2.5" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* 4. Live Themes & Animation Intensity */}
          <section className="space-y-2.5 border-t border-[var(--border-hairline)] pt-4">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                <ThemePaletteIcon className="w-3.5 h-3.5" />
                <span>{t.liveThemesTitle}</span>
              </span>
              {settings.dynamicThemeOverride && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateSettings({
                      dynamicThemeOverride: null,
                      dynamicThemeOverrideDate: null,
                      dynamicThemesEnabled: true,
                    })
                  }
                  className="text-[11px] font-medium text-[var(--accent-primary)] hover:underline"
                >
                  {t.returnToAutoTheme}
                </button>
              )}
            </div>

            {detectedDynamic && (
              <div className="rounded-lg bg-[var(--accent-soft)] px-2.5 py-1.5 text-[11px] text-[var(--text-primary)]">
                {t.dynamicThemeActive}:{' '}
                <strong>
                  {lang === 'fa'
                    ? DYNAMIC_THEME_CATALOG[detectedDynamic].titleFa
                    : DYNAMIC_THEME_CATALOG[detectedDynamic].titleEn}
                </strong>
              </div>
            )}

            <div className="grid grid-cols-2 gap-1.5">
              {quickThemes.map((id) => {
                const meta = DYNAMIC_THEME_CATALOG[id];
                const isSelected = activeTheme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({
                        dynamicThemeOverride: isSelected ? null : id,
                        dynamicThemeOverrideDate: null,
                      })
                    }
                    className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-start text-[11px] transition-colors ${
                      isSelected
                        ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] font-semibold text-[var(--text-primary)]'
                        : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                    }`}
                  >
                    <ThemeEmblemIcon theme={id} className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{lang === 'fa' ? meta.titleFa : meta.titleEn}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[11px] text-[var(--text-secondary)]">
                {t.animationIntensityLabel}
              </span>
              <select
                value={settings.animationIntensity}
                onChange={(e) =>
                  onUpdateSettings({ animationIntensity: e.target.value as AnimationIntensity })
                }
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] text-[var(--text-primary)] focus:outline-none"
              >
                <option value="full">{t.animationIntensities.full}</option>
                <option value="subtle">{t.animationIntensities.subtle}</option>
                <option value="off">{t.animationIntensities.off}</option>
              </select>
            </div>
          </section>

          {/* 5. Open Full Settings & About */}
          <section className="space-y-2 border-t border-[var(--border-hairline)] pt-4">
            <button
              type="button"
              onClick={() => {
                onOpenSettings('general');
                onClose();
              }}
              className="group flex w-full items-center justify-between rounded-xl bg-[var(--bg-subtle)] px-3.5 py-2.5 font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)]"
            >
              <span className="flex items-center gap-2">
                <SettingsGearIcon className="w-4 h-4 text-[var(--accent-primary)]" />
                <span>{t.settings}</span>
              </span>
              <span className="text-[11px] text-[var(--text-muted)]">
                {lang === 'fa' ? '۸ بخش' : '8 Sections'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenAbout();
                onClose();
              }}
              className="flex w-full items-center justify-between rounded-xl border border-[var(--border-hairline)] px-3.5 py-2 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <span>{t.about}</span>
              <span className="text-[10px] text-[var(--text-muted)]">{t.portableReady}</span>
            </button>
          </section>
        </div>

        {/* Strict Hamburger Menu Footer: (1) Check for New Version, (2) Current Version, (3) Creator Credit */}
        <footer className="mt-auto space-y-2.5 border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)]/65 px-4 py-3.5 text-xs">
          <button
            type="button"
            disabled={checking}
            onClick={handleManualUpdateCheck}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-hover)] disabled:opacity-60"
          >
            <RefreshIcon spinning={checking} className="w-4 h-4 text-[var(--accent-primary)]" />
            <span>{checking ? t.checkingUpdates : t.checkForUpdates}</span>
          </button>

          {checkStatusText && (
            <div className="text-center text-[11px] font-medium text-[var(--accent-primary)]">
              {checkStatusText}
            </div>
          )}

          <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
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

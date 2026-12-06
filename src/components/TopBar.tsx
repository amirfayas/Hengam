import React from 'react';
import {
  ActiveThemeId,
  AppSettings,
  CalendarViewMode,
  DynamicThemeId,
  UpdateProgress,
  WeatherData,
} from '../types/calendar';
import { formatJalaliShort, isoToImperial } from '../utils/calendars';
import { DYNAMIC_THEME_CATALOG } from '../utils/themes';
import {
  GREGORIAN_MONTHS_SHORT_EN,
  JALALI_MONTHS_EN,
  JALALI_MONTHS_FA,
  localizeDigits,
  TRANSLATIONS,
} from '../i18n/translations';
import { formatTemperature } from '../services/weather';
import { formatUpdateEtaText } from '../services/updater';
import {
  ChevronIcon,
  HamburgerMorphIcon,
  HengamLogoMark,
  PlusIcon,
  SettingsGearIcon,
  SpinningGreenUpdateIcon,
  ThemeEmblemIcon,
  ThemeSunMoonIcon,
  TimeTravelIcon,
  WeatherIcon,
} from './Icons';

interface TopBarProps {
  viewMode: CalendarViewMode;
  viewYear: number;
  viewMonth: number;
  todayIso: string;
  selectedIso: string;
  isDark: boolean;
  settings: AppSettings;
  activeTheme: ActiveThemeId;
  blendedTheme?: DynamicThemeId | null;
  weather: WeatherData | null;
  formattedClock: string;
  menuOpen: boolean;
  updateProgress: UpdateProgress | null;
  onToggleMenu: () => void;
  onNavigatePeriod: (delta: number) => void;
  onJumpToday: () => void;
  onOpenTimeTravel: () => void;
  onToggleDarkLight: () => void;
  onToggleLanguage: () => void;
  onOpenSettings: () => void;
  onOpenAddEvent: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  viewMode,
  viewYear,
  viewMonth,
  todayIso: _todayIso,
  selectedIso,
  isDark,
  settings,
  activeTheme,
  blendedTheme = null,
  weather,
  formattedClock,
  menuOpen,
  updateProgress,
  onToggleMenu,
  onNavigatePeriod,
  onJumpToday,
  onOpenTimeTravel,
  onToggleDarkLight,
  onToggleLanguage,
  onOpenSettings,
  onOpenAddEvent,
}) => {
  const lang = settings.language;
  const t = TRANSLATIONS[lang];

  const primaryTitle =
    viewMode === 'day'
      ? formatJalaliShort(selectedIso, lang)
      : `${
          lang === 'fa' ? JALALI_MONTHS_FA[viewMonth - 1] : JALALI_MONTHS_EN[viewMonth - 1]
        } ${localizeDigits(viewYear, lang)}`;

  const imperialYear = isoToImperial(selectedIso).iy;
  const gregDateParts = selectedIso.split('-').map(Number);
  const gregLabel = `${GREGORIAN_MONTHS_SHORT_EN[(gregDateParts[1] || 1) - 1]} ${gregDateParts[2] || 1}, ${gregDateParts[0] || ''}`;

  const isDownloadingUpdate = updateProgress?.stage === 'downloading';
  const downloadingTooltip = isDownloadingUpdate && updateProgress
    ? `${t.downloadingUpdateTitle}${updateProgress.version ? ` v${localizeDigits(updateProgress.version, lang)}` : ''} · ${localizeDigits(Math.max(0, Math.round(updateProgress.percent)), lang)}% · ${formatUpdateEtaText(updateProgress.etaSeconds, lang)}`
    : t.updatingInProgress;

  const activeDynamicTitle =
    activeTheme in DYNAMIC_THEME_CATALOG
      ? lang === 'fa'
        ? DYNAMIC_THEME_CATALOG[activeTheme as DynamicThemeId].titleFa
        : DYNAMIC_THEME_CATALOG[activeTheme as DynamicThemeId].titleEn
      : '';
  const blendedDynamicTitle =
    blendedTheme && blendedTheme in DYNAMIC_THEME_CATALOG
      ? lang === 'fa'
        ? DYNAMIC_THEME_CATALOG[blendedTheme].titleFa
        : DYNAMIC_THEME_CATALOG[blendedTheme].titleEn
      : '';

  return (
    <header className="hengam-themed-header sticky top-0 z-30 border-b border-[var(--border-hairline)]">
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between gap-2 sm:gap-3 px-3 sm:px-6 py-2.5 overflow-x-clip">
        {/* Zone 1: Hamburger Menu + Brand + Primary Calendar Title & Navigation */}
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={onToggleMenu}
            aria-label={t.openMenu}
            aria-expanded={menuOpen}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
          >
            <HamburgerMorphIcon open={menuOpen} className="w-5 h-5" />
          </button>

          <div className="hidden sm:flex items-center gap-2 shrink-0">
            <HengamLogoMark className="w-6 h-6 text-[var(--text-primary)]" />
            <span className="text-sm font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
              {t.appName}
            </span>
          </div>

          <div className="h-4 w-px bg-[var(--border-hairline)] hidden sm:block shrink-0" />

          {/* Calendar Month/Year Title + Optional Complementary Span */}
          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <h1 className="truncate text-sm sm:text-base font-bold tracking-tight text-[var(--text-primary)]">
              {primaryTitle}
            </h1>

            {(settings.showImperial || settings.showGregorian) && (
              <span className="hidden lg:inline-flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                {settings.showImperial && (
                  <span>
                    {localizeDigits(imperialYear, lang)}
                  </span>
                )}
                {settings.showImperial && settings.showGregorian && (
                  <span aria-hidden="true">·</span>
                )}
                {settings.showGregorian && <span>{gregLabel}</span>}
              </span>
            )}

            {activeTheme in DYNAMIC_THEME_CATALOG && (
              <span
                title={
                  blendedDynamicTitle
                    ? `${activeDynamicTitle} × ${blendedDynamicTitle}`
                    : activeDynamicTitle
                }
                className="hidden xl:inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--accent-primary)] whitespace-nowrap shrink-0"
              >
                <span className="text-[var(--border-strong)]" aria-hidden="true">·</span>
                <ThemeEmblemIcon theme={activeTheme} className="w-3.5 h-3.5 shrink-0" />
                {blendedTheme && (
                  <>
                    <span className="text-[10px] text-[var(--text-muted)]">×</span>
                    <ThemeEmblemIcon theme={blendedTheme} className="w-3.5 h-3.5 shrink-0" />
                  </>
                )}
                <span>
                  {t.dynamicThemeNames[activeTheme as DynamicThemeId]}
                  {blendedTheme ? ` × ${t.dynamicThemeNames[blendedTheme]}` : ''}
                </span>
              </span>
            )}
          </div>

          {/* Quick Period Prev / Jump Today / Next */}
          <div className="ms-1 flex shrink-0 items-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 p-0.5">
            <button
              type="button"
              onClick={() => onNavigatePeriod(-1)}
              aria-label={lang === 'fa' ? 'قبلی' : 'Previous'}
              className="rounded-lg p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <ChevronIcon direction={lang === 'fa' ? 'right' : 'left'} className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onJumpToday}
              className="rounded-lg px-2 py-1 text-[11px] font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)] whitespace-nowrap"
            >
              {t.today}
            </button>
            <button
              type="button"
              onClick={() => onNavigatePeriod(1)}
              aria-label={lang === 'fa' ? 'بعدی' : 'Next'}
              className="rounded-lg p-1.5 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
            >
              <ChevronIcon direction={lang === 'fa' ? 'left' : 'right'} className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenTimeTravel}
            aria-label={t.timeTravelTitle}
            title={t.timeTravelTitle}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] hover:text-[var(--accent-primary)]"
          >
            <TimeTravelIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Zone 2: Clock + Corner Weather + Silent Download Arrow + Quick Dark/Light + Quick FA/EN + Settings + Add */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Location Clock & Compact Corner Weather Widget */}
          <div className="hidden md:flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/75 px-2.5 py-1.5 text-xs whitespace-nowrap">
            <span className="font-mono-tabular font-semibold text-[var(--text-primary)]">
              {formattedClock}
            </span>
            {settings.showCornerWeather && (
              <>
                <span className="text-[var(--border-strong)]" aria-hidden="true">·</span>
                {weather ? (
                  <span
                    className="inline-flex items-center gap-1.5 tabular-nums"
                    title={`${lang === 'fa' ? weather.cityFa : weather.cityEn} — ${t.weatherConditions[weather.condition]}`}
                  >
                    <WeatherIcon condition={weather.condition} className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    <span className="font-semibold text-[var(--text-primary)]">
                      {localizeDigits(formatTemperature(weather.tempC, settings.tempUnit), lang)}°
                      {settings.tempUnit}
                    </span>
                    <span className="hidden xl:inline text-[11px] text-[var(--text-muted)]">
                      {lang === 'fa' ? weather.cityFa : weather.cityEn}
                    </span>
                  </span>
                ) : (
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {t.weatherUnavailable}
                  </span>
                )}
              </>
            )}
          </div>

          {/* ONLY Spinning Green Arrow Indicator during silent background download */}
          {isDownloadingUpdate && (
            <span
              role="status"
              aria-label={downloadingTooltip}
              title={downloadingTooltip}
              className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-emerald-500/25 bg-emerald-500/10"
            >
              <SpinningGreenUpdateIcon className="w-4 h-4" />
            </span>
          )}

          {/* Quick Dark / Light Mode Toggle */}
          <button
            type="button"
            onClick={onToggleDarkLight}
            aria-label={isDark ? t.switchToLight : t.switchToDark}
            title={isDark ? t.switchToLight : t.switchToDark}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 px-2.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] whitespace-nowrap"
          >
            <ThemeSunMoonIcon isDark={isDark} className="w-4 h-4" />
            <span className="hidden xl:inline">
              {isDark ? t.lightModeLabel : t.darkModeLabel}
            </span>
          </button>

          {/* Quick Language Switch (FA / EN) */}
          <button
            type="button"
            onClick={onToggleLanguage}
            aria-label={t.languageLabel}
            className="inline-flex h-9 items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 px-2.5 text-xs font-bold tracking-wide text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]"
          >
            {lang === 'fa' ? 'EN' : 'FA'}
          </button>

          {/* Prominent Settings Trigger on Main Top Bar */}
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label={t.settings}
            title={t.settings}
            className="group inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]/80 px-2.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] whitespace-nowrap"
          >
            <SettingsGearIcon className="w-4 h-4 text-[var(--accent-primary)] transition-transform duration-300 group-hover:rotate-45" />
            <span className="hidden lg:inline">{t.settings}</span>
          </button>

          {/* Primary New Event CTA */}
          <button
            type="button"
            onClick={onOpenAddEvent}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-2.5 sm:px-3.5 text-xs font-semibold text-[var(--accent-contrast)] transition-opacity hover:opacity-90 whitespace-nowrap"
          >
            <PlusIcon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t.addEvent}</span>
          </button>
        </div>
      </div>
    </header>
  );
};

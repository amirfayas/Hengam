import React, { useState } from 'react';
import {
  ActiveThemeId,
  AppSettings,
  BaseThemeMode,
  CityPreset,
  DynamicThemeId,
} from '../types/calendar';
import { DYNAMIC_THEME_CATALOG } from '../utils/themes';
import { CITY_PRESETS, searchCityGeocoding } from '../services/weather';
import { APP_VERSION, UpdateCheckResult } from '../services/updater';
import { localizeDigits, TRANSLATIONS } from '../i18n/translations';
import { CloseIcon, RefreshIcon } from './Icons';

interface SettingsModalProps {
  settings: AppSettings;
  detectedDynamic: DynamicThemeId | null;
  activeTheme: ActiveThemeId;
  detectedTimezone: string;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onTestHolidayNotification: () => void;
  onTestUpdateNotification: () => void;
  onCheckUpdates: () => Promise<UpdateCheckResult>;
  onPlaySampleSound: () => void;
  onClose: () => void;
}

type SettingsTab = 'general' | 'themes' | 'timeWeather' | 'notifications' | 'updates';

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  detectedDynamic,
  activeTheme,
  detectedTimezone,
  onUpdateSettings,
  onTestHolidayNotification,
  onTestUpdateNotification,
  onCheckUpdates,
  onPlaySampleSound,
  onClose,
}) => {
  const lang = settings.language;
  const t = TRANSLATIONS[lang];
  const [tab, setTab] = useState<SettingsTab>('general');
  const [cityQuery, setCityQuery] = useState('');
  const [cityResults, setCityResults] = useState<CityPreset[]>([]);
  const [updateChecking, setUpdateChecking] = useState(false);
  const [updateResult, setUpdateResult] = useState<UpdateCheckResult | null>(null);

  const tabs: { id: SettingsTab; label: string }[] = [
    { id: 'general', label: t.settingsSections.general },
    { id: 'themes', label: t.settingsSections.themes },
    { id: 'timeWeather', label: t.settingsSections.timeWeather },
    { id: 'notifications', label: t.settingsSections.notifications },
    { id: 'updates', label: t.settingsSections.updates },
  ];

  const handleCitySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await searchCityGeocoding(cityQuery);
    setCityResults(res);
  };

  const handleCheckUpdates = async () => {
    setUpdateChecking(true);
    const res = await onCheckUpdates();
    setUpdateResult(res);
    setUpdateChecking(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] shadow-[var(--shadow-elevated)]"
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

        {/* Navigation Tabs */}
        <div className="flex gap-1 overflow-x-auto border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]/50 px-4 py-2">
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
                    فارسی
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
                    English
                  </button>
                </div>
              </div>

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

              <label className="flex items-center justify-between gap-4 cursor-pointer border-t border-[var(--border-hairline)] pt-4">
                <span className="font-medium text-[var(--text-primary)]">{t.soundEnabledLabel}</span>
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
            </>
          )}

          {tab === 'themes' && (
            <>
              <div>
                <div className="mb-2 font-medium text-[var(--text-primary)]">{t.baseThemeLabel}</div>
                <div className="grid grid-cols-3 gap-2.5">
                  {(['light', 'dark', 'paper'] as BaseThemeMode[]).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          baseTheme: mode,
                          dynamicThemeOverride: mode,
                        })
                      }
                      className={`rounded-xl border px-3 py-2.5 text-center font-medium transition-colors ${
                        activeTheme === mode
                          ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                          : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                      }`}
                    >
                      {t.baseThemes[mode]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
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

                <label className="flex items-center justify-between gap-4 cursor-pointer">
                  <span className="text-[var(--text-secondary)]">{t.lockDynamicThemeLabel}</span>
                  <input
                    type="checkbox"
                    checked={settings.lockDynamicTheme}
                    onChange={(e) => onUpdateSettings({ lockDynamicTheme: e.target.checked })}
                    className="h-4 w-4 accent-[var(--accent-primary)]"
                  />
                </label>

                {detectedDynamic && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--bg-subtle)] px-3.5 py-2.5">
                    <div>
                      <div className="font-semibold text-[var(--text-primary)]">
                        {lang === 'fa'
                          ? DYNAMIC_THEME_CATALOG[detectedDynamic].titleFa
                          : DYNAMIC_THEME_CATALOG[detectedDynamic].titleEn}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {lang === 'fa'
                          ? DYNAMIC_THEME_CATALOG[detectedDynamic].subtitleFa
                          : DYNAMIC_THEME_CATALOG[detectedDynamic].subtitleEn}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSettings({
                          dynamicThemeOverride:
                            activeTheme === detectedDynamic ? settings.baseTheme : null,
                        })
                      }
                      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                    >
                      {activeTheme === detectedDynamic
                        ? t.revertToBaseTheme
                        : t.restoreDynamicTheme}
                    </button>
                  </div>
                )}
              </div>

              <div className="border-t border-[var(--border-hairline)] pt-4">
                <div className="mb-2 font-medium text-[var(--text-primary)]">
                  {t.previewDynamicThemeLabel}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(Object.keys(DYNAMIC_THEME_CATALOG) as DynamicThemeId[]).map((id) => {
                    const meta = DYNAMIC_THEME_CATALOG[id];
                    const selected = activeTheme === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() =>
                          onUpdateSettings({
                            dynamicThemeOverride: selected ? null : id,
                          })
                        }
                        className={`flex items-center justify-between gap-2 rounded-xl border p-3 text-start transition-colors ${
                          selected
                            ? 'border-[var(--accent-primary)] bg-[var(--accent-soft)]'
                            : 'border-[var(--border-hairline)] hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        <div>
                          <div className="font-semibold text-[var(--text-primary)]">
                            {t.dynamicThemeNames[id]}
                          </div>
                          <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                            {lang === 'fa' ? meta.subtitleFa : meta.subtitleEn}
                          </div>
                        </div>
                        <span
                          className="h-4 w-4 shrink-0 rounded-full"
                          style={{ backgroundColor: meta.accentSwatch }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'timeWeather' && (
            <>
              <div className="flex items-center justify-between gap-4">
                <span className="font-medium text-[var(--text-primary)]">{t.timezoneLabel}</span>
                <span className="font-mono-tabular text-[var(--text-secondary)]">
                  {detectedTimezone}
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <span className="font-medium text-[var(--text-primary)]">{t.hourFormatLabel}</span>
                <div className="flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ hourFormat: '24' })}
                    className={`rounded-md px-3 py-1 font-medium ${
                      settings.hourFormat === '24'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {t.hour24}
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ hourFormat: '12' })}
                    className={`rounded-md px-3 py-1 font-medium ${
                      settings.hourFormat === '12'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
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

              <div className="flex items-center justify-between gap-4 border-t border-[var(--border-hairline)] pt-4">
                <span className="font-medium text-[var(--text-primary)]">{t.tempUnitLabel}</span>
                <div className="flex rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-1">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ tempUnit: 'C' })}
                    className={`rounded-md px-3 py-1 font-medium ${
                      settings.tempUnit === 'C'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    °C
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ tempUnit: 'F' })}
                    className={`rounded-md px-3 py-1 font-medium ${
                      settings.tempUnit === 'F'
                        ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    °F
                  </button>
                </div>
              </div>

              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <span className="font-medium text-[var(--text-primary)]">{t.weatherAutoLabel}</span>
                <input
                  type="checkbox"
                  checked={settings.weatherAutoDetect}
                  onChange={(e) =>
                    onUpdateSettings({
                      weatherAutoDetect: e.target.checked,
                      customWeatherCity: undefined,
                    })
                  }
                  className="h-4 w-4 accent-[var(--accent-primary)]"
                />
              </label>

              {!settings.weatherAutoDetect && (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-4">
                    <span className="font-medium text-[var(--text-primary)]">{t.weatherCityLabel}</span>
                    <select
                      value={settings.weatherCityId}
                      onChange={(e) =>
                        onUpdateSettings({
                          weatherCityId: e.target.value,
                          customWeatherCity: undefined,
                        })
                      }
                      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
                    >
                      {CITY_PRESETS.map((city) => (
                        <option key={city.id} value={city.id}>
                          {lang === 'fa' ? city.nameFa : city.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  <form onSubmit={handleCitySearch} className="flex gap-2">
                    <input
                      type="text"
                      value={cityQuery}
                      onChange={(e) => setCityQuery(e.target.value)}
                      placeholder={lang === 'fa' ? 'جستجوی شهر دلخواه (انگلیسی)...' : 'Search custom city...'}
                      className="min-w-0 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium hover:bg-[var(--bg-hover)]"
                    >
                      {lang === 'fa' ? 'جستجو' : 'Find'}
                    </button>
                  </form>

                  {cityResults.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {cityResults.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => {
                            onUpdateSettings({ customWeatherCity: c, weatherCityId: c.id });
                            setCityResults([]);
                          }}
                          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2.5 py-1 text-[11px] hover:bg-[var(--bg-hover)]"
                        >
                          {c.nameEn}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {tab === 'notifications' && (
            <>
              <div className="space-y-3">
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
              </div>

              <div className="space-y-2.5 border-t border-[var(--border-hairline)] pt-4">
                <div className="font-medium text-[var(--text-primary)]">{t.holidaySourcesLabel}</div>
                {(
                  [
                    ['iranOfficial', t.originIranOfficial],
                    ['iranReligious', t.originIranReligious],
                    ['iranCultural', t.originIranCultural],
                    ['usInternational', t.originUsInternational],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="flex items-center justify-between gap-4 cursor-pointer">
                    <span className="text-[var(--text-secondary)]">{label}</span>
                    <input
                      type="checkbox"
                      checked={settings.holidayOriginsEnabled[key]}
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

              <div className="flex flex-wrap gap-2 border-t border-[var(--border-hairline)] pt-4">
                <button
                  type="button"
                  onClick={onTestHolidayNotification}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  {t.testHolidayNotification}
                </button>
              </div>
            </>
          )}

          {tab === 'updates' && (
            <>
              <div className="flex items-center justify-between">
                <span className="font-medium text-[var(--text-primary)]">{t.versionLabel}</span>
                <span className="font-mono-tabular text-[var(--text-secondary)]">
                  v{localizeDigits(APP_VERSION, lang)}
                </span>
              </div>

              <div>
                <label className="mb-1.5 block font-medium text-[var(--text-primary)]">
                  {t.githubRepoLabel}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={settings.githubRepo}
                  onChange={(e) => onUpdateSettings({ githubRepo: e.target.value })}
                  placeholder="owner/repo"
                  className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2 font-mono-tabular text-xs text-[var(--text-primary)] focus:outline-none"
                />
              </div>

              <label className="flex items-center justify-between gap-4 cursor-pointer">
                <span className="text-[var(--text-secondary)]">{t.autoUpdateLabel}</span>
                <input
                  type="checkbox"
                  checked={settings.autoCheckUpdates}
                  onChange={(e) => onUpdateSettings({ autoCheckUpdates: e.target.checked })}
                  className="h-4 w-4 accent-[var(--accent-primary)]"
                />
              </label>

              <div className="flex flex-wrap items-center gap-2.5 border-t border-[var(--border-hairline)] pt-4">
                <button
                  type="button"
                  disabled={updateChecking}
                  onClick={handleCheckUpdates}
                  className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-xs font-medium text-[var(--accent-contrast)] hover:opacity-90 disabled:opacity-60"
                >
                  <RefreshIcon className={`w-3.5 h-3.5 ${updateChecking ? 'animate-spin' : ''}`} />
                  <span>{updateChecking ? t.checkingUpdates : t.checkForUpdates}</span>
                </button>
                <button
                  type="button"
                  onClick={onTestUpdateNotification}
                  className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-hover)]"
                >
                  {t.testUpdateNotification}
                </button>
              </div>

              {updateResult && (
                <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-secondary)]">
                  {updateResult.status === 'update-available'
                    ? `${t.updateAvailable}: v${updateResult.manifest?.version}`
                    : updateResult.status === 'up-to-date'
                    ? `${t.upToDate} (v${APP_VERSION})`
                    : t.offlineMode}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

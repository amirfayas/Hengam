import React from 'react';
import { ActiveThemeId, EventCategory, EventSymbolKind, SportKind, WeatherCondition } from '../types/calendar';

interface IconProps {
  className?: string;
}

export const HengamLogoMark: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <rect x="2" y="2" width="36" height="36" rx="9.5" fill="#162640" />
    <rect x="7.5" y="8" width="25" height="25.5" rx="4.5" fill="#FAF6EC" />
    <path d="M7.5 12.5C7.5 10.0147 9.51472 8 12 8H28C30.4853 8 32.5 10.0147 32.5 12.5V14.5H7.5V12.5Z" fill="#C82333" />
    <rect x="13" y="5.5" width="2.6" height="5.5" rx="1.3" fill="#EAB308" />
    <rect x="24.4" y="5.5" width="2.6" height="5.5" rx="1.3" fill="#EAB308" />
    <circle cx="20" cy="23.5" r="6.4" stroke="#0F766E" strokeWidth="1.7" />
    <path d="M17.3 21.3L20 23.5L23.5 21.4" stroke="#D97706" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="20" cy="23.5" r="1.25" fill="#C82333" />
  </svg>
);

export const HamburgerMorphIcon: React.FC<IconProps & { open?: boolean }> = ({
  className = 'w-5 h-5',
  open = false,
}) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d={open ? 'M6 6L18 18' : 'M4 7H20'}
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      className="transition-all duration-300"
    />
    <path
      d="M4 12H16"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      className={`transition-all duration-200 ${open ? 'opacity-0 translate-x-2' : 'opacity-100'}`}
    />
    <path
      d={open ? 'M6 18L18 6' : 'M4 17H20'}
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      className="transition-all duration-300"
    />
  </svg>
);

export const SpinningGreenUpdateIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={`hengam-spin-green text-[#16A34A] dark:text-[#22C55E] ${className}`}
    aria-hidden="true"
  >
    <path
      d="M19.5 12A7.5 7.5 0 1 1 14.3 4.85"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <path
      d="M14.5 2.4L17.8 5.1L14.2 7.5"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const ThemeSunMoonIcon: React.FC<IconProps & { isDark: boolean }> = ({
  isDark,
  className = 'w-4 h-4',
}) => (
  <span className={`relative inline-flex items-center justify-center transition-transform duration-300 ${isDark ? 'rotate-180' : 'rotate-0'}`}>
    {isDark ? (
      <svg viewBox="0 0 24 24" fill="none" className={`${className} text-amber-400`} aria-hidden="true">
        <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="1.8" />
        <path
          d="M12 2.75V4.75M12 19.25V21.25M4.75 12H2.75M21.25 12H19.25M5.46 5.46L6.88 6.88M17.12 17.12L18.54 18.54M18.54 5.46L17.12 6.88M6.88 17.12L5.46 18.54"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    ) : (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path
          d="M19.8 14.5A7.6 7.6 0 0 1 9.5 4.2A8 8 0 1 0 19.8 14.5Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    )}
  </span>
);

export const ImperialCrownIcon: React.FC<IconProps> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path
      d="M3.2 14.5L4.4 6.8L7.9 10L10 4.8L12.1 10L15.6 6.8L16.8 14.5H3.2Z"
      stroke="currentColor"
      strokeWidth="1.45"
      strokeLinejoin="round"
    />
    <path d="M4.2 16.5H15.8" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" />
  </svg>
);

export const TimeTravelIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`hengam-symbol-icon ${className}`} aria-hidden="true">
    <path
      d="M4.2 12A7.8 7.8 0 1 1 6.6 17.6"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
    />
    <path
      d="M3.2 9.4V12.6H6.4"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M12 7.8V12L15 13.8"
      stroke="var(--accent-primary)"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const BackupShieldIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`hengam-symbol-icon ${className}`} aria-hidden="true">
    <path
      d="M12 3.2L18.8 6V11.4C18.8 15.8 15.8 19.3 12 20.8C8.2 19.3 5.2 15.8 5.2 11.4V6L12 3.2Z"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
    />
    <path
      d="M9.2 12.1L11.1 14L15 9.9"
      stroke="var(--accent-primary)"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const CalendarMonthIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <rect x="2.5" y="3.5" width="15" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
    <path d="M6.5 2V5M13.5 2V5M2.5 7.5H17.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="6.5" cy="11" r="0.9" fill="currentColor" />
    <circle cx="10" cy="11" r="0.9" fill="currentColor" />
    <circle cx="13.5" cy="11" r="0.9" fill="currentColor" />
    <circle cx="6.5" cy="14" r="0.9" fill="currentColor" />
    <circle cx="10" cy="14" r="0.9" fill="currentColor" />
  </svg>
);

export const CalendarWeekIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <rect x="2.5" y="3.5" width="15" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
    <path d="M2.5 7.5H17.5M7.5 7.5V17.5M12.5 7.5V17.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

export const CalendarDayIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <rect x="2.5" y="3.5" width="15" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
    <path d="M2.5 7.5H17.5M6.5 11.5H13.5M6.5 14.2H10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const ChevronIcon: React.FC<IconProps & { direction: 'left' | 'right' | 'down' }> = ({
  className = 'w-4 h-4',
  direction,
}) => {
  const rot =
    direction === 'left' ? 'rotate-180' : direction === 'down' ? 'rotate-90' : '';
  return (
    <svg viewBox="0 0 20 20" fill="none" className={`${className} ${rot}`} aria-hidden="true">
      <path d="M7.5 4.5L13 10L7.5 15.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

export const PlusIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path d="M10 4.2V15.8M4.2 10H15.8" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);

export const AnimatedPlusIcon: React.FC<IconProps & { open?: boolean }> = ({
  className = 'w-5 h-5',
  open = false,
}) => (
  <span
    className={`relative inline-flex items-center justify-center rounded-md border transition-all duration-300 ${
      open
        ? 'border-[var(--accent-primary)]/30 bg-[var(--accent-soft)] text-[var(--accent-primary)]'
        : 'border-[var(--border-hairline)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] group-hover:border-[var(--accent-primary)]/40 group-hover:text-[var(--accent-primary)]'
    } ${className}`}
    aria-hidden="true"
  >
    <svg
      viewBox="0 0 20 20"
      fill="none"
      className={`h-3.5 w-3.5 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
        open ? 'rotate-[135deg] scale-105' : 'rotate-0 group-hover:rotate-90 group-hover:scale-110'
      }`}
    >
      <path
        d="M10 4.2V15.8M4.2 10H15.8"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  </span>
);

export const SunIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="4.2" stroke="currentColor" strokeWidth="1.75" />
    <path
      d="M12 2.75V4.75M12 19.25V21.25M4.75 12H2.75M21.25 12H19.25M5.46 5.46L6.88 6.88M17.12 17.12L18.54 18.54M18.54 5.46L17.12 6.88M6.88 17.12L5.46 18.54"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
    />
  </svg>
);

export const MoonIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M19.8 14.5A7.6 7.6 0 0 1 9.5 4.2A8 8 0 1 0 19.8 14.5Z"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const ConverterArrowsIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M7 7H19M19 7L15.5 3.5M19 7L15.5 10.5M17 17H5M5 17L8.5 13.5M5 17L8.5 20.5"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const QuoteMarkIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
    <path
      d="M10 11H6.5C5.67 11 5 10.33 5 9.5V7.5C5 6.67 5.67 6 6.5 6H9C9.55 6 10 6.45 10 7V13.2C10 15.6 8.3 17.5 5.8 18M19 11H15.5C14.67 11 14 10.33 14 9.5V7.5C14 6.67 14.67 6 15.5 6H18C18.55 6 19 6.45 19 7V13.2C19 15.6 17.3 17.5 14.8 18"
      stroke="currentColor"
      strokeWidth="1.65"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const SearchIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <circle cx="9" cy="9" r="5.5" stroke="currentColor" strokeWidth="1.6" />
    <path d="M13.2 13.2L17 17" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);

export const BellIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path d="M5.5 8.5A4.5 4.5 0 0114.5 8.5C14.5 12 16 13.5 16 13.5H4C4 13.5 5.5 12 5.5 8.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    <path d="M8.3 15.5C8.6 16.3 9.25 16.8 10 16.8C10.75 16.8 11.4 16.3 11.7 15.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

export const MoonFocusIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path d="M15.8 12.2A6.2 6.2 0 017.8 4.2A6.5 6.5 0 1015.8 12.2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
  </svg>
);

export const VolumeIcon: React.FC<IconProps & { muted?: boolean }> = ({
  className = 'w-4 h-4',
  muted = false,
}) =>
  muted ? (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M3.5 8H6.5L10.5 4.5V15.5L6.5 12H3.5V8Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M13.5 7.5L17 12.5M17 7.5L13.5 12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ) : (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path d="M3.5 8H6.5L10.5 4.5V15.5L6.5 12H3.5V8Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M13.5 7.3C14.3 8.1 14.7 9 14.7 10C14.7 11 14.3 11.9 13.5 12.7M15.7 5.3C17 6.6 17.7 8.2 17.7 10C17.7 11.8 17 13.4 15.7 14.7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );

export const ThemePaletteIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <circle cx="10" cy="10" r="7.2" stroke="currentColor" strokeWidth="1.5" />
    <path d="M10 2.8A7.2 7.2 0 0010 17.2V2.8Z" fill="currentColor" fillOpacity="0.18" />
    <circle cx="13.2" cy="8.2" r="1.1" fill="currentColor" />
    <circle cx="13.2" cy="11.8" r="1.1" fill="currentColor" />
  </svg>
);

export const SettingsGearIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`${className} transition-transform duration-300 group-hover:rotate-45`} aria-hidden="true">
    <path
      d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1.08-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1.08 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const InfoIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <circle cx="10" cy="10" r="7.2" stroke="currentColor" strokeWidth="1.5" />
    <path d="M10 9.2V13.8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="10" cy="6.6" r="0.9" fill="currentColor" />
  </svg>
);

export const CloseIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path d="M5 5L15 15M15 5L5 15" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);

export const CheckIcon: React.FC<IconProps> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path d="M4.5 10.5L8.2 14.2L15.5 6.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const TrashIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path d="M3.5 5.5H16.5M7.5 5.5V3.8H12.5V5.5M5.5 5.5L6.3 16.2H13.7L14.5 5.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const EditIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path d="M13.6 3.9L16.1 6.4L7 15.5H4.5V13L13.6 3.9Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
  </svg>
);

export const ClockIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <circle cx="10" cy="10" r="7.2" stroke="currentColor" strokeWidth="1.5" />
    <path d="M10 6V10L12.8 11.8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const RefreshIcon: React.FC<IconProps & { spinning?: boolean }> = ({
  className = 'w-4 h-4',
  spinning = false,
}) => (
  <svg
    viewBox="0 0 20 20"
    fill="none"
    className={`${className} ${spinning ? 'hengam-spin-green' : ''}`}
    aria-hidden="true"
  >
    <path d="M16.2 8.5A6.5 6.5 0 005.1 5.6L3.5 7.2M3.5 3.8V7.2H6.9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M3.8 11.5A6.5 6.5 0 0014.9 14.4L16.5 12.8M16.5 16.2V12.8H13.1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const LockIcon: React.FC<IconProps & { locked?: boolean }> = ({
  className = 'w-4 h-4',
  locked = true,
}) =>
  locked ? (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <rect x="4.5" y="9" width="11" height="8" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M7 9V6.5A3 3 0 0113 6.5V9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  ) : (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <rect x="4.5" y="9" width="11" height="8" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M7 9V6.5A3 3 0 0112.7 5.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );

export const CategoryIcon: React.FC<IconProps & { category: EventCategory }> = ({
  category,
  className = 'w-3.5 h-3.5',
}) => {
  switch (category) {
    case 'work':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <rect x="3" y="6" width="14" height="10.5" rx="2" stroke="currentColor" strokeWidth="1.5" />
          <path d="M7.2 6V4.5A1.5 1.5 0 018.7 3H11.3A1.5 1.5 0 0112.8 4.5V6" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      );
    case 'health':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path d="M10 16.5C10 16.5 3.5 12.4 3.5 7.6A3.6 3.6 0 0110 5.6A3.6 3.6 0 0116.5 7.6C16.5 12.4 10 16.5 10 16.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'finance':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <rect x="3" y="5" width="14" height="10.5" rx="2" stroke="currentColor" strokeWidth="1.5" />
          <path d="M3 8.5H17M12.5 12H14.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'occasion':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path d="M10 2.8L12.1 7.3L17 8L13.5 11.4L14.3 16.3L10 14L5.7 16.3L6.5 11.4L3 8L7.9 7.3L10 2.8Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <circle cx="10" cy="6.8" r="3" stroke="currentColor" strokeWidth="1.5" />
          <path d="M4.5 16.5C5.2 13.7 7.3 12.2 10 12.2C12.7 12.2 14.8 13.7 15.5 16.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
  }
};

export const WeatherIcon: React.FC<IconProps & { condition: WeatherCondition }> = ({
  condition,
  className = 'w-4 h-4',
}) => {
  switch (condition) {
    case 'clear-day':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <circle cx="10" cy="10" r="3.6" stroke="currentColor" strokeWidth="1.5" />
          <path d="M10 2.6V4.2M10 15.8V17.4M2.6 10H4.2M15.8 10H17.4M4.8 4.8L5.9 5.9M14.1 14.1L15.2 15.2M15.2 4.8L14.1 5.9M5.9 14.1L4.8 15.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'clear-night':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path d="M14.8 12.6A5.6 5.6 0 017.4 5.2A6 6 0 1014.8 12.6Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'partly-cloudy':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <circle cx="7.2" cy="7.2" r="2.6" stroke="currentColor" strokeWidth="1.4" />
          <path d="M7.5 15.2H14.2A2.8 2.8 0 0014.5 9.6A3.8 3.8 0 007.2 10.6A2.3 2.3 0 007.5 15.2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
    case 'rain':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path d="M5.5 12.5H14.5A2.8 2.8 0 0014.7 6.9A3.9 3.9 0 007.1 7.9A2.4 2.4 0 005.5 12.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M7.2 14.8L6.2 17M10.4 14.8L9.4 17M13.6 14.8L12.6 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    case 'snow':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path d="M5.5 12.2H14.5A2.8 2.8 0 0014.7 6.6A3.9 3.9 0 007.1 7.6A2.4 2.4 0 005.5 12.2Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <circle cx="7.2" cy="15.4" r="0.9" fill="currentColor" />
          <circle cx="10.2" cy="16.2" r="0.9" fill="currentColor" />
          <circle cx="13.2" cy="15.4" r="0.9" fill="currentColor" />
        </svg>
      );
    case 'thunderstorm':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path d="M5.5 12H14.5A2.8 2.8 0 0014.7 6.5A3.9 3.9 0 007.1 7.5A2.4 2.4 0 005.5 12Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M10.8 12L8.8 14.8H11.2L9.5 17.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'mist':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path d="M3.5 7.5H16.5M5 10.8H15M3.5 14H13.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
          <path d="M5.5 14H14.5A2.9 2.9 0 0014.7 8.2A4 4 0 006.9 9.2A2.5 2.5 0 005.5 14Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        </svg>
      );
  }
};

export const SportBadgeIcon: React.FC<IconProps & { kind: SportKind }> = ({
  kind,
  className = 'w-3.5 h-3.5',
}) => {
  switch (kind) {
    case 'world-cup':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={`hengam-symbol-icon ${className}`} aria-hidden="true">
          <circle cx="12" cy="12" r="9" fill="#FFFFFF" stroke="#15803D" strokeWidth="1.7" />
          <polygon points="12,7.2 15.2,9.6 14,13.4 10,13.4 8.8,9.6" fill="#0F172A" />
          <path
            d="M12 3V7.2M20.2 9L15.2 9.6M17.5 19L14 13.4M6.5 19L10 13.4M3.8 9L8.8 9.6"
            stroke="#0F172A"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'olympics':
      return (
        <svg viewBox="0 0 28 16" fill="none" className={`hengam-symbol-icon ${className}`} aria-hidden="true">
          <circle cx="6.2" cy="6.2" r="3.6" stroke="#0284C7" strokeWidth="1.5" />
          <circle cx="14" cy="6.2" r="3.6" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="21.8" cy="6.2" r="3.6" stroke="#DC2626" strokeWidth="1.5" />
          <circle cx="10.1" cy="9.8" r="3.6" stroke="#EAB308" strokeWidth="1.5" />
          <circle cx="17.9" cy="9.8" r="3.6" stroke="#16A34A" strokeWidth="1.5" />
        </svg>
      );
    case 'winter-olympics':
      return (
        <svg viewBox="0 0 28 18" fill="none" className={`hengam-symbol-icon ${className}`} aria-hidden="true">
          <circle cx="6.2" cy="7.5" r="3.2" stroke="#0284C7" strokeWidth="1.4" />
          <circle cx="14" cy="7.5" r="3.2" stroke="#38BDF8" strokeWidth="1.4" />
          <circle cx="21.8" cy="7.5" r="3.2" stroke="#DC2626" strokeWidth="1.4" />
          <circle cx="10.1" cy="11" r="3.2" stroke="#EAB308" strokeWidth="1.4" />
          <circle cx="17.9" cy="11" r="3.2" stroke="#16A34A" strokeWidth="1.4" />
          <path d="M14 1V4M12.5 2.5H15.5" stroke="#38BDF8" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'sports-day':
    default:
      return (
        <svg viewBox="0 0 24 24" fill="none" className={`hengam-symbol-icon ${className}`} aria-hidden="true">
          <path
            d="M7 5H17V10A5 5 0 0 1 7 10V5Z"
            stroke="#D97706"
            strokeWidth="1.7"
            fill="#FBBF24"
            fillOpacity="0.25"
          />
          <path d="M7 6.5H4.5A2 2 0 0 0 4.5 10.5H7M17 6.5H19.5A2 2 0 0 1 19.5 10.5H17" stroke="#D97706" strokeWidth="1.5" />
          <path d="M12 15V19M8.5 19H15.5" stroke="#D97706" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
  }
};

export const DayEventSymbolIcon: React.FC<IconProps & { kind: EventSymbolKind }> = ({
  kind,
  className = 'w-4 h-4',
}) => {
  switch (kind) {
    case 'world-cup':
      return <SportBadgeIcon kind="world-cup" className={className} />;
    case 'olympics':
      return <SportBadgeIcon kind="olympics" className={className} />;
    case 'winter-olympics':
      return <SportBadgeIcon kind="winter-olympics" className={className} />;
    case 'sports-day':
      return <SportBadgeIcon kind="sports-day" className={className} />;
    case 'christmas':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={`hengam-symbol-icon hengam-symbol-alive ${className}`} aria-hidden="true">
          <polygon points="10,2.5 4.8,9.8 15.2,9.8" fill="#15803D" />
          <polygon points="10,6.5 3.6,14.5 16.4,14.5" fill="#166534" />
          <rect x="8.7" y="14.5" width="2.6" height="3" rx="0.6" fill="#78350F" />
          <circle cx="10" cy="2.5" r="1.4" fill="#FBBF24" />
          <circle cx="8" cy="11.5" r="1" fill="#EF4444" />
          <circle cx="12.2" cy="12.5" r="1" fill="#38BDF8" />
        </svg>
      );
    case 'halloween':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={`hengam-symbol-icon ${className}`} aria-hidden="true">
          <rect x="9.1" y="3" width="1.8" height="2.8" rx="0.8" fill="#15803D" />
          <ellipse cx="10" cy="11.5" rx="6.2" ry="5" fill="#EA580C" />
          <ellipse cx="10" cy="11.5" rx="3.4" ry="5" fill="#F97316" />
          <circle cx="7.8" cy="10.4" r="0.9" fill="#FEF08A" />
          <circle cx="12.2" cy="10.4" r="0.9" fill="#FEF08A" />
          <path d="M7.5 13.2Q10 15 12.5 13.2" stroke="#FEF08A" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );
    case 'nowruz':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={`hengam-symbol-icon hengam-symbol-alive ${className}`} aria-hidden="true">
          <circle cx="10" cy="5.5" r="2.4" fill="#F472B6" />
          <circle cx="14.2" cy="8.5" r="2.4" fill="#FBCFE8" />
          <circle cx="12.6" cy="13.5" r="2.4" fill="#F472B6" />
          <circle cx="7.4" cy="13.5" r="2.4" fill="#FBCFE8" />
          <circle cx="5.8" cy="8.5" r="2.4" fill="#F472B6" />
          <circle cx="10" cy="10" r="1.9" fill="#F59E0B" />
        </svg>
      );
    case 'yalda':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={`hengam-symbol-icon ${className}`} aria-hidden="true">
          <path d="M7.8 5.2L9 3L10 4.4L11 3L12.2 5.2Z" fill="#E11D48" />
          <circle cx="10" cy="11.2" r="5.5" fill="#BE123C" />
          <circle cx="8.4" cy="10.2" r="0.95" fill="#FECDD3" />
          <circle cx="11.5" cy="12" r="0.95" fill="#FECDD3" />
        </svg>
      );
    case 'fire':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={`hengam-symbol-icon hengam-symbol-alive ${className}`} aria-hidden="true">
          <path d="M10 2.6C13.8 7 14 12.2 10 16.6C6 12.2 6.2 7 10 2.6Z" fill="#F97316" />
          <path d="M10 8.2C11.8 10.6 11.9 13.4 10 15.6C8.1 13.4 8.2 10.6 10 8.2Z" fill="#FDE047" />
        </svg>
      );
    case 'love':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={`hengam-symbol-icon ${className}`} aria-hidden="true">
          <path d="M10 16C10 16 4 12 4 7.7A3.4 3.4 0 0 1 10 5.8A3.4 3.4 0 0 1 16 7.7C16 12 10 16 10 16Z" fill="#EC4899" />
        </svg>
      );
    case 'great-figure':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={`hengam-symbol-icon ${className}`} aria-hidden="true">
          <rect x="4" y="4.2" width="11.5" height="12" rx="2" fill="#FEF3C7" stroke="#B45309" strokeWidth="1.35" />
          <path d="M6.8 8H12.8M6.8 11H11.2M13.5 12.2L16.5 9.2" stroke="#B45309" strokeWidth="1.35" strokeLinecap="round" />
        </svg>
      );
    case 'eid':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={`hengam-symbol-icon ${className}`} aria-hidden="true">
          <path d="M12.5 4.4A5.4 5.4 0 1 0 15.2 13.6A4.2 4.2 0 1 1 12.5 4.4Z" fill="#F59E0B" />
          <circle cx="13.5" cy="7" r="1.2" fill="#10B981" />
        </svg>
      );
    case 'mourning':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={`hengam-symbol-icon ${className}`} aria-hidden="true">
          <path d="M10 3.6C11.4 5.6 11.2 7.2 10 8C8.8 7.2 8.6 5.6 10 3.6Z" fill="#FBBF24" />
          <rect x="8.1" y="9" width="3.8" height="7.5" rx="1" fill="currentColor" fillOpacity="0.6" />
        </svg>
      );
    case 'reminder':
      return (
        <svg viewBox="0 0 20 20" fill="none" className={`hengam-symbol-icon ${className}`} aria-hidden="true">
          <path d="M6.2 8.6A3.8 3.8 0 0113.8 8.6C13.8 11.4 15 12.6 15 12.6H5C5 12.6 6.2 11.4 6.2 8.6Z" fill="#0284C7" fillOpacity="0.2" stroke="#0284C7" strokeWidth="1.4" strokeLinejoin="round" />
          <path d="M8.6 14.3C8.9 15 9.4 15.3 10 15.3C10.6 15.3 11.1 15 11.4 14.3" stroke="#0284C7" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'holiday':
    default:
      return (
        <svg viewBox="0 0 20 20" fill="none" className={`hengam-symbol-icon ${className}`} aria-hidden="true">
          <path d="M10 3.2L11.9 7.3L16.4 7.9L13.1 11L13.9 15.5L10 13.4L6.1 15.5L6.9 11L3.6 7.9L8.1 7.3L10 3.2Z" fill="#DC2626" fillOpacity="0.88" />
        </svg>
      );
  }
};

export const ThemeEmblemIcon: React.FC<IconProps & { theme: ActiveThemeId }> = ({
  theme,
  className = 'w-4 h-4',
}) => {
  switch (theme) {
    case 'holiday-season':
      return <DayEventSymbolIcon kind="christmas" className={className} />;
    case 'new-year':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={`hengam-symbol-icon hengam-symbol-alive ${className}`} aria-hidden="true">
          <path
            d="M12 2.5 L 14.3 9.2 L 21 11.5 L 14.3 13.8 L 12 20.5 L 9.7 13.8 L 3 11.5 L 9.7 9.2 Z"
            fill="#F59E0B"
          />
          <circle cx="18" cy="5.5" r="1.4" fill="#EF4444" />
          <circle cx="6" cy="18" r="1.3" fill="#38BDF8" />
        </svg>
      );
    case 'yalda':
      return <DayEventSymbolIcon kind="yalda" className={className} />;
    case 'nowruz':
      return <DayEventSymbolIcon kind="nowruz" className={className} />;
    case 'chaharshanbe-suri':
      return <DayEventSymbolIcon kind="fire" className={className} />;
    case 'eid-celebration':
      return <DayEventSymbolIcon kind="eid" className={className} />;
    case 'love-day':
      return <DayEventSymbolIcon kind="love" className={className} />;
    case 'autumn-fest':
      return <DayEventSymbolIcon kind="halloween" className={className} />;
    case 'iran-celebration':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={`hengam-symbol-icon ${className}`} aria-hidden="true">
          <circle cx="12" cy="12" r="5" fill="#F59E0B" />
          <path d="M12 3V5M12 19V21M3 12H5M19 12H21" stroke="#2563EB" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'mourning-ashura':
      return <DayEventSymbolIcon kind="mourning" className={className} />;
    case 'world-cup':
      return <SportBadgeIcon kind="world-cup" className={className} />;
    case 'olympics':
      return <SportBadgeIcon kind="olympics" className={className} />;
    case 'winter-olympics':
      return <SportBadgeIcon kind="winter-olympics" className={className} />;
    default:
      return null;
  }
};

export const SupportHeartIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`hengam-symbol-icon ${className}`} aria-hidden="true">
    <path
      d="M12 20.3C12 20.3 4.2 15.2 4.2 9.4C4.2 6.8 6.2 4.8 8.7 4.8C10.2 4.8 11.4 5.6 12 6.7C12.6 5.6 13.8 4.8 15.3 4.8C17.8 4.8 19.8 6.8 19.8 9.4C19.8 15.2 12 20.3 12 20.3Z"
      fill="#E11D48"
      fillOpacity="0.18"
      stroke="#E11D48"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <path
      d="M9 9.5C9 8.4 9.8 7.7 10.7 7.7"
      stroke="#FB7185"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
  </svg>
);

export const TetherIcon: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 36 36" fill="none" className={`hengam-symbol-icon ${className}`} aria-hidden="true">
    <circle cx="18" cy="18" r="16" fill="#26A17B" />
    <circle cx="18" cy="18" r="14.2" stroke="#FFFFFF" strokeOpacity="0.22" strokeWidth="1" />
    <path
      d="M11 10.2H25V13.4H19.7V16.1C23.1 16.3 25.6 17 25.6 18C25.6 19 23.1 19.7 19.7 19.9V26.2H16.3V19.9C12.9 19.7 10.4 19 10.4 18C10.4 17 12.9 16.3 16.3 16.1V13.4H11V10.2Z"
      fill="#FFFFFF"
    />
    <ellipse cx="18" cy="18" rx="6.2" ry="1.15" fill="#26A17B" fillOpacity="0.95" />
    <path
      d="M12.2 17.9C13.6 18.5 15.7 18.8 18 18.8C20.3 18.8 22.4 18.5 23.8 17.9"
      stroke="#FFFFFF"
      strokeWidth="1.1"
      strokeLinecap="round"
    />
  </svg>
);

export const TronIcon: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 36 36" fill="none" className={`hengam-symbol-icon ${className}`} aria-hidden="true">
    <circle cx="18" cy="18" r="16" fill="#EB0029" />
    <circle cx="18" cy="18" r="14.2" stroke="#FFFFFF" strokeOpacity="0.2" strokeWidth="1" />
    <path
      d="M9.6 11.4L26.2 14.3L16.3 26.8L9.6 11.4Z"
      stroke="#FFFFFF"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <path
      d="M9.6 11.4L18.6 16.9L26.2 14.3M18.6 16.9L16.3 26.8M22.7 11.8L26.2 14.3L18.6 16.9L22.7 11.8Z"
      stroke="#FFFFFF"
      strokeWidth="1.35"
      strokeLinejoin="round"
    />
  </svg>
);

export const CopyIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <rect x="7" y="7" width="9.5" height="9.5" rx="2" stroke="currentColor" strokeWidth="1.6" />
    <path
      d="M13 7V5.2C13 4.26 12.24 3.5 11.3 3.5H5.2C4.26 3.5 3.5 4.26 3.5 5.2V11.3C3.5 12.24 4.26 13 5.2 13H7"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

export const FeedbackChatIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path
      d="M4 5.2A2.2 2.2 0 0 1 6.2 3H13.8A2.2 2.2 0 0 1 16 5.2V11.2A2.2 2.2 0 0 1 13.8 13.4H8.8L5.2 16.5V13.4H6.2A2.2 2.2 0 0 1 4 11.2V5.2Z"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinejoin="round"
    />
    <path
      d="M7.2 7.2H12.8M7.2 9.8H10.8"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
    />
  </svg>
);

export const StarIcon: React.FC<IconProps & { filled?: boolean }> = ({
  className = 'w-4 h-4',
  filled = false,
}) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
    <path
      d="M10 2.6L12.2 7.1L17.1 7.8L13.5 11.3L14.4 16.2L10 13.9L5.6 16.2L6.5 11.3L2.9 7.8L7.8 7.1L10 2.6Z"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);

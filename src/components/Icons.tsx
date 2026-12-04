import React from 'react';
import { ActiveThemeId, EventCategory, SportKind, WeatherCondition } from '../types/calendar';

interface IconProps {
  className?: string;
}

export const HengamLogoMark: React.FC<IconProps> = ({ className = 'w-7 h-7' }) => (
  <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
    <rect x="2" y="2" width="36" height="36" rx="10" stroke="currentColor" strokeWidth="1.6" strokeOpacity="0.22" />
    <circle cx="20" cy="20" r="10.5" stroke="currentColor" strokeWidth="1.75" />
    <path d="M20 13.5V20L24.5 22.8" stroke="var(--accent-primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="20" cy="7.2" r="1.4" fill="var(--accent-primary)" />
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
  <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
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

export const RefreshIcon: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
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
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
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
        <svg viewBox="0 0 28 16" fill="none" className={className} aria-hidden="true">
          <circle cx="6.2" cy="6.2" r="3.6" stroke="#0284C7" strokeWidth="1.5" />
          <circle cx="14" cy="6.2" r="3.6" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="21.8" cy="6.2" r="3.6" stroke="#DC2626" strokeWidth="1.5" />
          <circle cx="10.1" cy="9.8" r="3.6" stroke="#EAB308" strokeWidth="1.5" />
          <circle cx="17.9" cy="9.8" r="3.6" stroke="#16A34A" strokeWidth="1.5" />
        </svg>
      );
    case 'winter-olympics':
      return (
        <svg viewBox="0 0 28 18" fill="none" className={className} aria-hidden="true">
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
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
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

export const ThemeEmblemIcon: React.FC<IconProps & { theme: ActiveThemeId }> = ({
  theme,
  className = 'w-4 h-4',
}) => {
  switch (theme) {
    case 'holiday-season':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <ellipse cx="9" cy="14" rx="5" ry="2.6" fill="#15803D" transform="rotate(-28 9 14)" />
          <ellipse cx="15" cy="14" rx="5" ry="2.6" fill="#16A34A" transform="rotate(28 15 14)" />
          <circle cx="12" cy="11" r="2.2" fill="#DC2626" />
          <circle cx="9.6" cy="13.3" r="1.8" fill="#EF4444" />
          <circle cx="14.4" cy="13.3" r="1.8" fill="#EF4444" />
          <path d="M12 3V6.5M10.2 4.8H13.8" stroke="#38BDF8" strokeWidth="1.4" strokeLinecap="round" />
        </svg>
      );
    case 'yalda':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M9 6L10.5 3.5L12 5L13.5 3.5L15 6Z" fill="#E11D48" />
          <circle cx="12" cy="13.5" r="7" fill="#BE123C" />
          <circle cx="10" cy="12" r="1.1" fill="#FECDD3" />
          <circle cx="13.8" cy="14.5" r="1.1" fill="#FECDD3" />
        </svg>
      );
    case 'nowruz':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="7" r="3" fill="#F9A8D4" />
          <circle cx="16.8" cy="10.5" r="3" fill="#FBCFE8" />
          <circle cx="15" cy="16" r="3" fill="#F9A8D4" />
          <circle cx="9" cy="16" r="3" fill="#FBCFE8" />
          <circle cx="7.2" cy="10.5" r="3" fill="#F9A8D4" />
          <circle cx="12" cy="12" r="2.2" fill="#F59E0B" />
        </svg>
      );
    case 'chaharshanbe-suri':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 3C16.5 8.5 17 14.5 12 19.5C7 14.5 7.5 8.5 12 3Z" fill="#F97316" />
          <path d="M12 9.5C14.2 12.5 14.4 16 12 18.5C9.6 16 9.8 12.5 12 9.5Z" fill="#FDE047" />
        </svg>
      );
    case 'eid-celebration':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M15.5 5.5A6.8 6.8 0 1 0 18.5 16.5A5.3 5.3 0 1 1 15.5 5.5Z" fill="#F59E0B" />
          <circle cx="16.5" cy="8.5" r="1.5" fill="#10B981" />
        </svg>
      );
    case 'love-day':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 19.5C12 19.5 4.5 14.5 4.5 9.2A4.2 4.2 0 0 1 12 6.8A4.2 4.2 0 0 1 19.5 9.2C19.5 14.5 12 19.5 12 19.5Z" fill="#EC4899" />
        </svg>
      );
    case 'autumn-fest':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <rect x="11" y="4" width="2" height="3.5" rx="1" fill="#15803D" />
          <ellipse cx="12" cy="13.5" rx="7.5" ry="5.8" fill="#EA580C" />
          <ellipse cx="12" cy="13.5" rx="4" ry="5.8" fill="#F97316" />
        </svg>
      );
    case 'iran-celebration':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <circle cx="12" cy="12" r="5" fill="#F59E0B" />
          <path d="M12 3V5M12 19V21M3 12H5M19 12H21" stroke="#2563EB" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'mourning-ashura':
      return (
        <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
          <path d="M12 4.5C13.8 7 13.6 9 12 10C10.4 9 10.2 7 12 4.5Z" fill="#FBBF24" />
          <rect x="9.5" y="11" width="5" height="9" rx="1.2" fill="#E2E8F0" />
        </svg>
      );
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

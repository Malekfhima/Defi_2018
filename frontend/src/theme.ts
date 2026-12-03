import type { TextStyle } from 'react-native';

export type DisplayMode = 'dark' | 'light' | 'low-load';

export type CockpitAlertState = 'nominal' | 'critical';

export type NavTab = 'survie' | 'paquetage' | 'audio' | 'star-cmd';

export type MissionProfileId = 'short' | 'raid';

export type PaquetageContextTab = 'paquetage' | 'protocoles';

export type TelemetryTone = 'success' | 'warning' | 'error' | 'primary';

export interface Theme {
  mode: DisplayMode;
  isDark: boolean;
  /** Mode épuré : masque la télémétrie secondaire. */
  hideSecondary: boolean;
  background: string;
  surface: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  onSurface: string;
  onSurfaceVariant: string;
  outline: string;
  outlineStrong: string;
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  success: string;
  onSuccess: string;
  successContainer: string;
  onSuccessContainer: string;
  warning: string;
  onWarning: string;
  warningContainer: string;
  onWarningContainer: string;
  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;
}

const LIGHT_THEME: Omit<Theme, 'mode' | 'hideSecondary'> = {
  isDark: false,
  background: '#F8FAFC',
  surface: '#F8FAFC',
  surfaceContainer: '#FFFFFF',
  surfaceContainerHigh: '#E2E8F0',
  onSurface: '#090D16',
  onSurfaceVariant: '#334155',
  outline: '#94A3B8',
  outlineStrong: '#090D16',
  primary: '#00687A',
  onPrimary: '#FFFFFF',
  primaryContainer: '#D8F6FF',
  onPrimaryContainer: '#003640',
  success: '#006C49',
  onSuccess: '#FFFFFF',
  successContainer: '#BEFFDB',
  onSuccessContainer: '#003824',
  warning: '#855300',
  onWarning: '#FFFFFF',
  warningContainer: '#FFDDB8',
  onWarningContainer: '#2A1700',
  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#410002',
};

const DARK_THEME: Omit<Theme, 'mode' | 'hideSecondary'> = {
  isDark: true,
  background: '#090D16',
  surface: '#090D16',
  surfaceContainer: '#131B2E',
  surfaceContainerHigh: '#1B263F',
  onSurface: '#F8FAFC',
  onSurfaceVariant: '#94A3B8',
  outline: '#243049',
  outlineStrong: '#36476B',
  primary: '#06B6D4',
  onPrimary: '#090D16',
  primaryContainer: '#003640',
  onPrimaryContainer: '#ACEDFF',
  success: '#10B981',
  onSuccess: '#090D16',
  successContainer: '#003824',
  onSuccessContainer: '#6FFBBE',
  warning: '#F59E0B',
  onWarning: '#090D16',
  warningContainer: '#472A00',
  onWarningContainer: '#FFDDB8',
  error: '#EF4444',
  onError: '#090D16',
  errorContainer: '#410002',
  onErrorContainer: '#FFB4AB',
};

export function getTheme(mode: DisplayMode): Theme {
  if (mode === 'light') return { ...LIGHT_THEME, mode, hideSecondary: false };
  if (mode === 'low-load') return { ...DARK_THEME, mode, hideSecondary: true };
  return { ...DARK_THEME, mode, hideSecondary: false };
}

export const TONE_COLOR = (theme: Theme, tone: TelemetryTone): string => {
  switch (tone) {
    case 'success':
      return theme.success;
    case 'warning':
      return theme.warning;
    case 'error':
      return theme.error;
    default:
      return theme.primary;
  }
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  section: 20,
  page: 16,
} as const;

export const radius = {
  sm: 6,
  base: 10,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
} as const;

export const fonts = {
  spaceGrotesk: 'SpaceGrotesk_700Bold',
  spaceGroteskMedium: 'SpaceGrotesk_600SemiBold',
  inter: 'Inter_400Regular',
  interMedium: 'Inter_500Medium',
  interSemiBold: 'Inter_600SemiBold',
  mono: 'JetBrainsMono_500Medium',
  monoBold: 'JetBrainsMono_700Bold',
} as const;

export const type: Record<string, TextStyle> = {
  displayLg: {
    fontFamily: fonts.spaceGrotesk,
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -0.5,
  },
  headlineLg: {
    fontFamily: fonts.spaceGrotesk,
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: -0.2,
  },
  headlineMd: {
    fontFamily: fonts.spaceGrotesk,
    fontSize: 18,
    lineHeight: 22,
  },
  titleSm: {
    fontFamily: fonts.spaceGroteskMedium,
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: 0.4,
  },
  bodyMd: {
    fontFamily: fonts.interMedium,
    fontSize: 14,
    lineHeight: 20,
  },
  bodySm: {
    fontFamily: fonts.interMedium,
    fontSize: 12,
    lineHeight: 16,
  },
  labelLg: {
    fontFamily: fonts.spaceGrotesk,
    fontSize: 13,
    lineHeight: 16,
    letterSpacing: 0.8,
  },
  labelSm: {
    fontFamily: fonts.spaceGrotesk,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 1,
  },
  monoXl: {
    fontFamily: fonts.monoBold,
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: -0.5,
  },
  monoLg: {
    fontFamily: fonts.monoBold,
    fontSize: 22,
    lineHeight: 26,
    letterSpacing: -0.25,
  },
  monoMd: {
    fontFamily: fonts.mono,
    fontSize: 15,
    lineHeight: 20,
  },
  monoSm: {
    fontFamily: fonts.mono,
    fontSize: 12,
    lineHeight: 16,
  },
};

export const tabularNums: TextStyle = { fontVariant: ['tabular-nums'] };

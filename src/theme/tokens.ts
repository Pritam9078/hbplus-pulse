import { Platform, ViewStyle } from 'react-native';
import { colors } from './colors';

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  section: 40,
} as const;

export const radii = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  card: 22,
  xl: 28,
  pill: 999,
} as const;

export const breakpoints = {
  mobile: 0,
  tablet: 768,
  desktop: 1024,
  wide: 1280,
} as const;

export const shadows = {
  card: Platform.select<ViewStyle>({
    web: {
      boxShadow: '0px 8px 24px rgba(108, 102, 210, 0.08), 0px 2px 6px rgba(26, 26, 36, 0.03)',
    } as ViewStyle,
    default: {
      shadowColor: colors.shadowTint,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.35,
      shadowRadius: 14,
      elevation: 3,
    },
  }) as ViewStyle,

  soft: Platform.select<ViewStyle>({
    web: {
      boxShadow: '0px 4px 12px rgba(108, 102, 210, 0.06)',
    } as ViewStyle,
    default: {
      shadowColor: colors.shadowTint,
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.25,
      shadowRadius: 8,
      elevation: 2,
    },
  }) as ViewStyle,

  primaryGlow: Platform.select<ViewStyle>({
    web: {
      boxShadow: '0px 8px 20px rgba(108, 102, 210, 0.28)',
    } as ViewStyle,
    default: {
      shadowColor: colors.primary,
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.28,
      shadowRadius: 12,
      elevation: 5,
    },
  }) as ViewStyle,
};

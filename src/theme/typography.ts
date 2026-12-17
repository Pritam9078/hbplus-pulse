import { Platform, TextStyle } from 'react-native';

/**
 * HB+ Pulse Typography System
 * Mirrors hbplus.fit pairing:
 * - Editorial display serif ("The Seasons" equivalent -> Cormorant Garamond)
 * - Geometric UI headings ("Gilroy" equivalent -> Plus Jakarta Sans)
 * - Clean system/body sans ("Inter")
 */
export const fontFamilies = {
  editorial: 'CormorantGaramond_700Bold',
  editorialSemiBold: 'CormorantGaramond_600SemiBold',
  heading: 'PlusJakartaSans_600SemiBold',
  headingBold: 'PlusJakartaSans_700Bold',
  headingMedium: 'PlusJakartaSans_500Medium',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemiBold: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
  fallbackSans: Platform.select({
    web: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    default: 'System',
  }),
} as const;

export const typography = {
  editorialHero: {
    fontFamily: fontFamilies.editorial,
    fontSize: 38,
    lineHeight: 44,
    letterSpacing: -0.6,
  } satisfies TextStyle,

  editorialTitle: {
    fontFamily: fontFamilies.editorial,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.4,
  } satisfies TextStyle,

  h1: {
    fontFamily: fontFamilies.headingBold,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.6,
  } satisfies TextStyle,

  h2: {
    fontFamily: fontFamilies.headingBold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.4,
  } satisfies TextStyle,

  h3: {
    fontFamily: fontFamilies.heading,
    fontSize: 17,
    lineHeight: 23,
    letterSpacing: -0.25,
  } satisfies TextStyle,

  subtitle: {
    fontFamily: fontFamilies.headingMedium,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.15,
  } satisfies TextStyle,

  body: {
    fontFamily: fontFamilies.body,
    fontSize: 14,
    lineHeight: 21,
  } satisfies TextStyle,

  bodyMedium: {
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 14,
    lineHeight: 21,
  } satisfies TextStyle,

  bodySemiBold: {
    fontFamily: fontFamilies.bodySemiBold,
    fontSize: 14,
    lineHeight: 20,
  } satisfies TextStyle,

  caption: {
    fontFamily: fontFamilies.bodyMedium,
    fontSize: 12,
    lineHeight: 16,
  } satisfies TextStyle,

  overline: {
    fontFamily: fontFamilies.headingBold,
    fontSize: 11,
    lineHeight: 14,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  } satisfies TextStyle,

  metric: {
    fontFamily: fontFamilies.headingBold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.8,
  } satisfies TextStyle,
} as const;

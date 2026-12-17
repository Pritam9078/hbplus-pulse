/**
 * HB+ Pulse Brand & UI Color Palette
 * Extracted from the HB+ light-mode mobile UI system & hbplus.fit aesthetic.
 */
export const colors = {
  // App Canvas & Surfaces
  canvas: '#F0F0F6',
  canvasAlt: '#EAEAF6',
  surface: '#FCFCFC',
  surfaceSoft: '#F6F6FC',
  surfaceHover: '#F2F1FA',

  // Primary Brand Accents (Periwinkle Violet + Aqua Cyan)
  primary: '#6C66D2',
  primaryHover: '#5B55C4',
  primaryLight: '#786CDE',
  primaryGlow: '#7E7EF6',
  primarySoft: '#EAE8FA',

  secondary: '#7EE4F0',
  secondaryDark: '#2FA4B5',
  secondarySoft: '#D8F0F6',
  secondaryTint: '#CCEAF6',

  // Secondary Soft Accent
  blush: '#F0D8EA',
  blushSoft: '#F6D8EA',

  // Text & Neutrals
  textPrimary: '#1A1A24',
  textHeading: '#242432',
  textSecondary: '#666672',
  textMuted: '#8B8B99',
  textOnPrimary: '#FFFFFF',
  textOnSecondary: '#143840',

  // Borders & Elevation Tints
  border: '#E4DEF0',
  borderSubtle: '#ECE8F5',
  divider: '#EAEAF6',
  shadowTint: '#D8D2F0',

  // Semantic Status Tokens
  success: '#15803D',
  successSoft: '#DCFCE7',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  info: '#0369A1',
  infoSoft: '#E0F2FE',
} as const;

export type ColorToken = keyof typeof colors;

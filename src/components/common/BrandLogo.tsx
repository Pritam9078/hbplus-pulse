import React, { useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Circle, Stop } from 'react-native-svg';
import { colors, fontFamilies, spacing } from '../../theme';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  variant?: 'default' | 'compact';
}

const SIZE_MAP = {
  sm: { icon: 28, title: 18, badge: 11 },
  md: { icon: 36, title: 22, badge: 12 },
  lg: { icon: 48, title: 30, badge: 14 },
} as const;

export function BrandLogo({
  size = 'md',
  showTagline = false,
  variant = 'default',
}: BrandLogoProps) {
  const dims = SIZE_MAP[size];
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const violetId = `hbViolet_${uid}`;
  const cyanId = `hbCyan_${uid}`;

  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <Svg width={dims.icon} height={dims.icon} viewBox="0 0 48 48" fill="none">
          <Defs>
            <LinearGradient id={violetId} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor={colors.primaryGlow} />
              <Stop offset="100%" stopColor={colors.primary} />
            </LinearGradient>
            <LinearGradient id={cyanId} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0%" stopColor={colors.secondary} />
              <Stop offset="100%" stopColor="#62D2E2" />
            </LinearGradient>
          </Defs>
          {/* Geometric folded ribbon mark inspired by reference brand */}
          <Path
            d="M8 10C8 8.343 9.343 7 11 7H22.5L36 16.5L22.5 24L36 31.5L22.5 41H11C9.343 41 8 39.657 8 38V10Z"
            fill={`url(#${violetId})`}
          />
          <Path
            d="M8 10C8 8.343 9.343 7 11 7H22.5L25 24L8 34V10Z"
            fill={`url(#${cyanId})`}
            opacity={0.92}
          />
          <Circle cx="39" cy="37" r="4" fill={colors.secondary} />
        </Svg>

        {variant === 'default' && (
          <View style={styles.wordmarkWrap}>
            <View style={styles.wordmarkRow}>
              <Text style={[styles.brandText, { fontSize: dims.title }]}>HB+</Text>
              <Text style={[styles.pulseText, { fontSize: dims.title }]}> Pulse</Text>
            </View>
            {showTagline && (
              <Text style={[styles.tagline, { fontSize: dims.badge }]}>
                Wellness Operations Hub
              </Text>
            )}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  wordmarkWrap: {
    justifyContent: 'center',
  },
  wordmarkRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  brandText: {
    fontFamily: fontFamilies.editorial,
    color: colors.textPrimary,
    letterSpacing: -0.4,
  },
  pulseText: {
    fontFamily: fontFamilies.headingBold,
    color: colors.primary,
    letterSpacing: -0.5,
  },
  tagline: {
    fontFamily: fontFamilies.bodyMedium,
    color: colors.textSecondary,
    marginTop: 1,
  },
});

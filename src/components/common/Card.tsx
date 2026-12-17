import React from 'react';
import { StyleProp, StyleSheet, View, ViewProps, ViewStyle } from 'react-native';
import { colors, radii, shadows, spacing } from '../../theme';

type CardVariant = 'elevated' | 'soft' | 'cyan' | 'blush';

interface CardProps extends ViewProps {
  variant?: CardVariant;
  padding?: keyof typeof spacing;
  style?: StyleProp<ViewStyle>;
}

export function Card({
  variant = 'elevated',
  padding = 'xl',
  style,
  children,
  ...rest
}: CardProps) {
  return (
    <View
      style={[
        styles.base,
        styles[variant],
        { padding: spacing[padding] },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  elevated: {
    backgroundColor: colors.surface,
    ...shadows.card,
  },
  soft: {
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.border,
  },
  cyan: {
    backgroundColor: colors.secondarySoft,
    borderColor: colors.secondaryTint,
  },
  blush: {
    backgroundColor: colors.blush,
    borderColor: colors.blushSoft,
  },
});

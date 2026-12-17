import { router } from 'expo-router';
import { Menu, X } from 'lucide-react-native';
import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { BrandLogo, Button } from '@/components/common';
import { useResponsive } from '@/hooks/useResponsive';
import { colors, fontFamilies, radii, shadows, spacing, typography } from '@/theme';
import { NAV_LINKS, type LandingSectionId } from './landingData';

interface LandingNavbarProps {
  scrolled: boolean;
  activeSection?: LandingSectionId;
  onNavigateSection: (id: LandingSectionId) => void;
}

export function LandingNavbar({
  scrolled,
  activeSection = 'home',
  onNavigateSection,
}: LandingNavbarProps) {
  const { isCompact } = useResponsive();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLinkPress = (id: LandingSectionId) => {
    setMenuOpen(false);
    onNavigateSection(id);
  };

  return (
    <View
      style={[
        styles.outer,
        scrolled && styles.outerScrolled,
        Platform.OS === 'web' ? styles.stickyWeb : null,
      ]}
    >
      <View style={[styles.inner, isCompact && styles.innerMobile]}>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="HB+ Pulse Home"
          onPress={() => handleLinkPress('home')}
          style={styles.brandPress}
        >
          <BrandLogo size="sm" showTagline />
        </Pressable>

        {!isCompact && (
          <View style={styles.navCenter} accessibilityRole="menubar">
            {NAV_LINKS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="link"
                  onPress={() => handleLinkPress(item.id)}
                  style={({ pressed }) => [
                    styles.navLink,
                    isActive && styles.navLinkActive,
                    pressed && styles.navLinkPressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.navLinkText,
                      isActive && styles.navLinkTextActive,
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        {!isCompact ? (
          <View style={styles.actions}>
            <Button
              title="Sign In"
              variant="ghost"
              size="sm"
              onPress={() => router.push('/(auth)/login')}
            />
            <Button
              title="Get Started"
              variant="primary"
              size="sm"
              onPress={() => router.push('/(auth)/signup')}
              style={styles.ctaButton}
            />
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onPress={() => setMenuOpen((prev) => !prev)}
            style={styles.hamburgerBtn}
          >
            {menuOpen ? (
              <X size={20} color={colors.textPrimary} />
            ) : (
              <Menu size={20} color={colors.textPrimary} />
            )}
          </Pressable>
        )}
      </View>

      {isCompact && menuOpen && (
        <View style={styles.mobileDrawer}>
          <View style={styles.mobileLinks}>
            {NAV_LINKS.map((item) => (
              <Pressable
                key={item.id}
                accessibilityRole="link"
                onPress={() => handleLinkPress(item.id)}
                style={styles.mobileLinkItem}
              >
                <Text
                  style={[
                    styles.mobileLinkText,
                    activeSection === item.id && styles.navLinkTextActive,
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.mobileActions}>
            <Button
              title="Sign In"
              variant="outline"
              size="md"
              fullWidth
              onPress={() => {
                setMenuOpen(false);
                router.push('/(auth)/login');
              }}
            />
            <Button
              title="Get Started"
              variant="primary"
              size="md"
              fullWidth
              onPress={() => {
                setMenuOpen(false);
                router.push('/(auth)/signup');
              }}
            />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    width: '100%',
    backgroundColor: 'rgba(240, 240, 246, 0.85)',
    borderBottomWidth: 1,
    borderBottomColor: 'transparent',
    zIndex: 50,
  },
  outerScrolled: {
    backgroundColor: 'rgba(252, 252, 252, 0.94)',
    borderBottomColor: colors.borderSubtle,
    ...shadows.soft,
  },
  stickyWeb: Platform.select({
    web: {
      position: 'sticky' as unknown as 'relative',
      top: 0,
      backdropFilter: 'blur(14px)',
      WebkitBackdropFilter: 'blur(14px)',
      transitionProperty: 'background-color, border-color, box-shadow',
      transitionDuration: '200ms',
    } as object,
    default: {},
  }),
  inner: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    paddingHorizontal: spacing.xl,
    height: 72,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.lg,
  },
  innerMobile: {
    paddingHorizontal: spacing.md,
    height: 64,
  },
  brandPress: {
    flexShrink: 0,
  },
  navCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  navLink: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
  },
  navLinkActive: {
    backgroundColor: colors.primarySoft,
  },
  navLinkPressed: {
    opacity: 0.78,
  },
  navLinkText: {
    fontFamily: fontFamilies.headingMedium,
    fontSize: 13.5,
    color: colors.textSecondary,
  },
  navLinkTextActive: {
    fontFamily: fontFamilies.headingBold,
    color: colors.primary,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  ctaButton: {
    borderWidth: 1,
    borderColor: 'rgba(126, 228, 240, 0.55)',
  },
  hamburgerBtn: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mobileDrawer: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.lg,
    gap: spacing.lg,
    ...shadows.card,
  },
  mobileLinks: {
    gap: spacing.xs,
  },
  mobileLinkItem: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
  },
  mobileLinkText: {
    ...typography.subtitle,
    color: colors.textPrimary,
  },
  mobileActions: {
    gap: spacing.sm,
  },
});

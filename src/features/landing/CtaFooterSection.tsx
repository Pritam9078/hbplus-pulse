import { router } from 'expo-router';
import { ArrowRight, CheckCircle2, X } from 'lucide-react-native';
import React, { useId, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { BrandLogo, Button, Card } from '@/components/common';
import { useResponsive } from '@/hooks/useResponsive';
import { colors, fontFamilies, radii, shadows, spacing, typography } from '@/theme';
import {
  NAV_LINKS,
  POLICY_SUMMARIES,
  type LandingSectionId,
} from './landingData';
import { RevealBlock } from './RevealBlock';

interface CtaFooterSectionProps {
  onNavigateSection: (id: LandingSectionId) => void;
}

export function CtaFooterSection({ onNavigateSection }: CtaFooterSectionProps) {
  const { isMobile } = useResponsive();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const ctaGradId = `hbCtaGrad_${uid}`;
  const [policyModal, setPolicyModal] = useState<'privacy' | 'terms' | null>(null);

  const activePolicy = policyModal ? POLICY_SUMMARIES[policyModal] : null;

  return (
    <View style={styles.wrapper}>
      {/* Gradient CTA Section */}
      <RevealBlock style={[styles.ctaOuter, isMobile && styles.ctaOuterMobile]}>
        <View style={styles.ctaCard}>
          <View style={styles.ctaGradientBg} pointerEvents="none">
            <Svg width="100%" height="100%" viewBox="0 0 1200 360" preserveAspectRatio="none">
              <Defs>
                <LinearGradient id={ctaGradId} x1="0" y1="0" x2="1" y2="1">
                  <Stop offset="0%" stopColor="#5D55C6" />
                  <Stop offset="55%" stopColor="#7165D8" />
                  <Stop offset="100%" stopColor="#4BC7D8" />
                </LinearGradient>
              </Defs>
              <Rect width="1200" height="360" fill={`url(#${ctaGradId})`} />
            </Svg>
          </View>

          <View style={[styles.ctaContent, isMobile && styles.ctaContentMobile]}>
            <Text style={[styles.ctaHeadline, isMobile && styles.ctaHeadlineMobile]}>
              Bring Your Wellness Team Together.
            </Text>
            <Text style={styles.ctaSubtitle}>
              Start with one connected workspace built to simplify wellness
              operations and empower every team member.
            </Text>
            <View style={[styles.ctaButtons, isMobile && styles.ctaButtonsMobile]}>
              <Button
                title="Get Started"
                variant="secondary"
                size="lg"
                fullWidth={isMobile}
                rightIcon={<ArrowRight size={17} color={colors.textOnSecondary} />}
                onPress={() => router.push('/(auth)/signup')}
              />
              <Button
                title="Sign In"
                variant="outline"
                size="lg"
                fullWidth={isMobile}
                onPress={() => router.push('/(auth)/login')}
                style={styles.ctaSignInBtn}
              />
            </View>
          </View>
        </View>
      </RevealBlock>

      {/* Footer */}
      <View style={[styles.footerOuter, isMobile && styles.footerOuterMobile]}>
        <View style={styles.footerContainer}>
          <View style={styles.footerTop}>
            <View style={isMobile ? styles.fullBasis : styles.footerBrandCol}>
              <BrandLogo size="md" showTagline />
              <Text style={styles.footerDesc}>
                Unified internal wellness operations hub for HB+ coaches,
                nutritionists, and operational administrators.
              </Text>
            </View>

            <View style={styles.footerLinkCols}>
              <View style={styles.linkCol}>
                <Text style={styles.linkColTitle}>Platform</Text>
                {NAV_LINKS.map((link) => (
                  <Pressable
                    key={link.id}
                    accessibilityRole="link"
                    onPress={() => onNavigateSection(link.id)}
                  >
                    <Text style={styles.footerLink}>{link.label}</Text>
                  </Pressable>
                ))}
              </View>

              <View style={styles.linkCol}>
                <Text style={styles.linkColTitle}>Workspace Access</Text>
                <Pressable
                  accessibilityRole="link"
                  onPress={() => router.push('/(auth)/login')}
                >
                  <Text style={styles.footerLink}>Sign In</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="link"
                  onPress={() => router.push('/(auth)/signup')}
                >
                  <Text style={styles.footerLink}>Sign Up</Text>
                </Pressable>
              </View>

              <View style={styles.linkCol}>
                <Text style={styles.linkColTitle}>Governance</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setPolicyModal('privacy')}
                >
                  <Text style={styles.footerLink}>Privacy Policy</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setPolicyModal('terms')}
                >
                  <Text style={styles.footerLink}>Terms of Service</Text>
                </Pressable>
              </View>
            </View>
          </View>

          <View style={styles.footerBottom}>
            <Text style={styles.copyright}>
              © 2026 HB+ Pulse. All rights reserved.
            </Text>
            <Text style={styles.domainNote}>
              Official @hbplus.fit Workspace • Supabase Auth & PostgreSQL RLS
            </Text>
          </View>
        </View>
      </View>

      {/* Clean In-App Notice Modal for Privacy / Terms (no fake external URLs) */}
      <Modal
        visible={Boolean(activePolicy)}
        transparent
        animationType="fade"
        onRequestClose={() => setPolicyModal(null)}
      >
        <View style={styles.modalOverlay}>
          <Card variant="elevated" padding="xl" style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>{activePolicy?.title}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close dialog"
                onPress={() => setPolicyModal(null)}
                style={styles.modalClose}
              >
                <X size={18} color={colors.textPrimary} />
              </Pressable>
            </View>
            <View style={styles.modalPoints}>
              {activePolicy?.points.map((point) => (
                <View key={point} style={styles.modalPointRow}>
                  <CheckCircle2 size={15} color={colors.primary} />
                  <Text style={styles.modalPointText}>{point}</Text>
                </View>
              ))}
            </View>
            <Button
              title="Close"
              variant="primary"
              fullWidth
              onPress={() => setPolicyModal(null)}
            />
          </Card>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  ctaOuter: {
    width: '100%',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: 56,
  },
  ctaOuterMobile: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xxxl,
  },
  ctaCard: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    borderRadius: radii.xl,
    overflow: 'hidden',
    position: 'relative',
    ...shadows.primaryGlow,
  },
  ctaGradientBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  ctaContent: {
    paddingVertical: 56,
    paddingHorizontal: spacing.xxxl,
    alignItems: 'center',
    gap: spacing.lg,
  },
  ctaContentMobile: {
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.lg,
  },
  ctaHeadline: {
    fontFamily: fontFamilies.editorial,
    fontSize: 40,
    lineHeight: 46,
    color: '#FFFFFF',
    textAlign: 'center',
    maxWidth: 700,
  },
  ctaHeadlineMobile: {
    fontSize: 30,
    lineHeight: 36,
  },
  ctaSubtitle: {
    ...typography.body,
    fontSize: 16,
    lineHeight: 24,
    color: 'rgba(255,255,255,0.92)',
    textAlign: 'center',
    maxWidth: 600,
  },
  ctaButtons: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  ctaButtonsMobile: {
    width: '100%',
  },
  ctaSignInBtn: {
    backgroundColor: 'rgba(255,255,255,0.96)',
    borderColor: 'transparent',
  },
  footerOuter: {
    width: '100%',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.xl,
  },
  footerOuterMobile: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xxl,
  },
  footerContainer: {
    width: '100%',
    maxWidth: 1200,
    alignSelf: 'center',
    gap: spacing.xxl,
  },
  footerTop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.xxl,
  },
  footerBrandCol: {
    flex: 1,
    minWidth: 250,
    maxWidth: 340,
    gap: spacing.md,
  },
  fullBasis: {
    width: '100%',
    gap: spacing.md,
  },
  footerDesc: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 21,
  },
  footerLinkCols: {
    flex: 1.4,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.xl,
    minWidth: 240,
  },
  linkCol: {
    minWidth: 130,
    gap: spacing.sm,
  },
  linkColTitle: {
    ...typography.overline,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  footerLink: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
  },
  footerBottom: {
    borderTopWidth: 1,
    borderTopColor: colors.divider,
    paddingTop: spacing.lg,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  copyright: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  domainNote: {
    ...typography.caption,
    color: colors.textMuted,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(26, 26, 36, 0.48)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    width: '100%',
    maxWidth: 480,
    gap: spacing.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  modalTitle: {
    ...typography.h3,
    flex: 1,
    color: colors.textPrimary,
  },
  modalClose: {
    padding: 4,
  },
  modalPoints: {
    gap: spacing.md,
  },
  modalPointRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  modalPointText: {
    ...typography.body,
    flex: 1,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});
